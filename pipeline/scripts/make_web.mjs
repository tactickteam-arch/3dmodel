// Makes each product's two light web files from its full GLB, and the manifest the pages read them through.
//
//   models/<id>.glb  (the full file: AR, downloads, the gate; never touched here)
//     → models/web/<id>.<hash>.glb   the product page, room view, headsets and Chrome WebXR
//     → models/show/<id>.<hash>.glb  the showroom: a few hundred KB, fixed parts merged, stock dropped
//     → models/manifest.json         { web: { <id>: [hash, bytes, source id] }, show: { ... } }
//
// What changes (and what must not):
//   - Geometry: Meshopt compression (EXT_meshopt_compression) on 16-bit quantized positions and texture coordinates
//     (KHR_mesh_quantization). Quantizing puts its scale and offset on the mesh's own node, or on a new child of a
//     node that is animated or has children, so a part's own node (its hinge, the thing xr.js and the showroom turn)
//     keeps exactly its translation and rotation: check_web.mjs proves it for every file.
//   - Pictures: WebP (EXT_texture_webp) at the pixel size they have now, each at the lowest quality that still
//     matches its source (PSNR and worst-pixel limits below), lossless or the original picture when that is smaller.
//   - Everything else is kept as it is: node, mesh and material names, extras, the stock tags, KHR_materials_variants,
//     every animation clip. One exception, a fridge's back (pipeline/scripts/web_backs.json, below).
//   The show file also drops the fridge's food (one empty node tagged `stock` stays, so the showroom still offers
//     Fill, which loads the web file), merges the fixed meshes that share a material inside each moving part and the
//     body, and holds pictures of at most 1024 px (showroom.js TEX_MAX on phones and headsets).
//
// The name carries the file's content hash, so a file is never served stale and can be cached for ever. A product
// that is not in the manifest (new, not yet processed) falls back to its full GLB on every page.
//
// usage: node pipeline/scripts/make_web.mjs <id> ...        make (or refresh) these products, then models/manifest.json
//        node pipeline/scripts/make_web.mjs --all           every models/*.glb (skips unchanged ones)
//        --force   remake even when the source and this script's version are unchanged
//        --only web|show   make one kind
//        --check   write nothing; exit 1 if a product's files are missing or stale
//        --manifest [--tracked] [--keep-stale] [<id> ...]   rewrite models/manifest.json from the files on disk; with --tracked
//                  only from the files git has plus those of the ids named (what a ship script uses: another product's
//                  files, made but not shipped yet, don't get into the commit through the manifest)
//        --jobs N  pictures encoded N at a time (default 4)
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const B3D = `${SITE}/pipeline/build3d`;
const req = createRequire(`${B3D}/package.json`);
const load = (name) => import(req.resolve(name));
const { NodeIO, PropertyType, Logger, VertexLayout } = await load("@gltf-transform/core");
const { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP, KHRMaterialsVariants } = await load("@gltf-transform/extensions");
const { quantize, reorder, prune, dedup, listTextureSlots } = await load("@gltf-transform/functions");
const sharp = (await load("sharp")).default;
const { MeshoptEncoder, MeshoptDecoder } = await load("meshoptimizer");

// bump when the way files are made changes: every product is then remade
export const GEN_VERSION = 12;
// bump when the picture encoder changes (cached encodes are kept by picture, limits and this)
const TEX_VERSION = 3;
export const MANIFEST = `${SITE}/models/manifest.json`;
const OUT = { web: `${SITE}/models/web`, show: `${SITE}/models/show` };
// how well a picture must match its source: PSNR over the colour channels (dB) and the 99.9th percentile of the
// per-channel error (levels of 255). Pictures that carry data (normals, roughness) are held tighter than colour.
// stock: the fridge's food and packs, small photos that are only a few centimetres across on screen
// The data pictures are the grain's normal and roughness maps. At the 4 degree close-up a lossy file that is only
// 40 dB from its source shows blocks in brushed steel (seen 22 Dec 2026), so they are held tighter than colour; noise
// compresses poorly, so most of them stay the original JPEG, which is smaller than any WebP that close.
const LIMITS = {
  color: { psnr: 41, p999: 20 },
  data: { psnr: 54, p999: 4 },
  stock: { psnr: 35, p999: 36 },
};
const LIMITS_SHOW = { color: { psnr: 37, p999: 28 }, data: { psnr: 34, p999: 30 }, stock: { psnr: 37, p999: 30 } };
// the showroom's pictures: the colour ones (print, labels) up to 1024 px, the grain and other data pictures to 512
const SHOW_MAX = { color: 1024, data: 512, stock: 512 };
// and no more than this many pixels per metre of the picture's real size (a 1 m door is 1024 px at most anyway)
const SHOW_DENSITY = { color: 1500, data: 800, stock: 1000 };
const COLOR_SLOTS = /^(baseColor|emissive|sheenColor|specularColor|attenuation)/i;
const sha = (b, n = 10) => crypto.createHash("sha1").update(b).digest("hex").slice(0, n);

// ── fridge backs: in the light files only ──
// A fridge's back faces away from the page's studio key light, which lights it at about 0.7 of its colour, so a back
// made from the maker's rear photo reads mid grey on the product page and in the showroom, where Quick Look (RealityKit)
// shows it within 10% of the photo. For each product in web_backs.json the web and show files give that one material
// metal 0, roughness 0.6, and its own rear photo as its self-light at `strength` (the same picture, so no extra bytes):
// the photo then shows at about the maker's tone and its darks (the compressor bay, grommets, the coil) stay dark,
// where a flat grey would wash them out. The full GLB, its USDZ and its Android files keep the physical material
// (Quick Look, Scene Viewer); Chrome WebXR shows the web file. check_web.mjs checks the lift is exactly this.
const BACKS_FILE = JSON.parse(fs.readFileSync(`${SITE}/pipeline/scripts/web_backs.json`, "utf8"));
const BACKS = BACKS_FILE.products;
export function backLift(id) {
  const e = BACKS[id];
  if (!e) return null;
  const k = BACKS_FILE.strength;
  return { material: e.material, metal: 0, rough: 0.6, emissive: [k, k, k] };
}

// ── pictures ──
const texCache = path.join(SITE, ".work/perf/texcache");
fs.mkdirSync(texCache, { recursive: true });

async function rgba(input, resize) {
  let s = sharp(input, { failOn: "none" });
  if (resize) s = s.resize(resize.w, resize.h, { kernel: "lanczos3", fit: "fill" });
  const { data, info } = await s.toColourspace("srgb").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}
// PSNR over r, g, b of the pixels that are not clear, and the 99.9th percentile of the absolute error
function compare(a, b) {
  const hist = new Uint32Array(256);
  let se = 0, n = 0, aerr = 0;
  for (let i = 0; i < a.length; i += 4) {
    aerr = Math.max(aerr, Math.abs(a[i + 3] - b[i + 3]));
    if (a[i + 3] === 0) continue;
    for (let k = 0; k < 3; k++) { const d = a[i + k] - b[i + k]; se += d * d; hist[Math.abs(d)]++; }
    n += 3;
  }
  const mse = n ? se / n : 0;
  let acc = 0, p999 = 0;
  const cut = n * 0.999;
  for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= cut) { p999 = v; break; } }
  return { psnr: mse === 0 ? 99 : 10 * Math.log10((255 * 255) / mse), p999, alpha: aerr };
}
const passes = (c, lim) => c.psnr >= lim.psnr && c.p999 <= lim.p999 && c.alpha <= 10 && (!lim.detail || c.detail >= lim.detail);
// how much fine detail is left: the variance of a Laplacian over the grey picture, light file over source. A lossy codec
// that smooths a printed picture's grain scores below 1 (rr20c1823cr's flower print at the 4 degree close-up was 0.89).
function lapVar(rgbaBuf, w, h) {
  const g = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = 0.299 * rgbaBuf[i * 4] + 0.587 * rgbaBuf[i * 4 + 1] + 0.114 * rgbaBuf[i * 4 + 2];
  let s = 0, s2 = 0, n = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]; s += l; s2 += l * l; n++; }
  return s2 / n - (s / n) ** 2;
}

// The smallest of: the picture as it is (when not resized), lossless WebP, near-lossless WebP and lossy WebP at the
// lowest quality that still passes the limits, whichever passes and is smallest.
async function encodeTexture(buf, { kind, maxSide, lim, keepRgbUnderAlpha }) {
  const meta = await sharp(buf, { failOn: "none" }).metadata();
  let { width: w, height: h } = meta;
  let resize = null;
  if (maxSide && Math.max(w, h) > maxSide) {
    const k = maxSide / Math.max(w, h);
    resize = { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
    w = resize.w; h = resize.h;
  }
  // a colour picture of the web file (the showroom's are seen from further off) must also keep its fine detail unless it is small
  if (kind === "color" && !maxSide && w * h >= 150000) lim = { ...lim, detail: 0.93 };
  const key = sha(Buffer.concat([buf, Buffer.from(JSON.stringify([TEX_VERSION, kind, maxSide, lim, keepRgbUnderAlpha]))]), 20);
  const cached = path.join(texCache, key);
  if (fs.existsSync(cached + ".webp")) return { data: fs.readFileSync(cached + ".webp"), mime: "image/webp", w, h, note: fs.readFileSync(cached + ".txt", "utf8") };
  if (fs.existsSync(cached + ".orig")) return { data: buf, mime: meta.format === "png" ? "image/png" : "image/jpeg", w, h, note: "kept" };
  const ref = await rgba(buf, resize);
  const hasAlpha = (() => { for (let i = 3; i < ref.data.length; i += 4) if (ref.data[i] !== 255) return true; return false; })();
  const base = () => { let s = sharp(buf, { failOn: "none" }); if (resize) s = s.resize(resize.w, resize.h, { kernel: "lanczos3", fit: "fill" }); s = s.toColourspace("srgb"); return hasAlpha ? s.ensureAlpha() : s.removeAlpha(); };
  const refLap = lim.detail ? lapVar(ref.data, ref.w, ref.h) : 0;
  const test = async (out) => { const d = await rgba(out); const c = compare(ref.data, d.data); if (lim.detail) c.detail = refLap > 1e-9 ? lapVar(d.data, d.w, d.h) / refLap : 1; return c; };
  const cands = [];
  if (!resize) cands.push({ data: buf, note: "kept", orig: true });
  const exact = hasAlpha && keepRgbUnderAlpha;
  // lossless and near-lossless: for pictures drawn in flat colours they are smaller than any lossy file that passes
  // (a JPEG's artifacts make it a poor candidate for either, so only small ones and drawn pictures, PNGs, try them)
  const tryLossless = meta.format !== "jpeg" || w * h <= 40000;
  for (const [name, opts] of tryLossless ? [["lossless", { lossless: true, effort: 6, exact }], ["near80", { nearLossless: true, quality: 80, effort: 6, exact }]] : []) {
    const out = await base().webp(opts).toBuffer();
    if (out.length < (cands[0]?.data.length ?? Infinity)) {
      const c = await test(out);
      if (passes(c, lim)) cands.push({ data: out, note: name });
    }
  }
  // lossy: binary search on quality
  let lo = 45, hi = 99, best = null;
  while (lo <= hi) {
    const q = (lo + hi) >> 1;
    const out = await base().webp({ quality: q, effort: 5, smartSubsample: true, alphaQuality: 100, exact }).toBuffer();
    const c = await test(out);
    if (passes(c, lim)) { best = { data: out, note: `q${q}` }; hi = q - 1; } else lo = q + 1;
  }
  if (best) cands.push(best);
  if (!cands.length) { // nothing passed: the best lossy file (a picture of noise, or one that is all edges)
    const out = await base().webp({ quality: 95, effort: 5, smartSubsample: true, alphaQuality: 100, exact }).toBuffer();
    cands.push({ data: out, note: "q95*" });
  }
  cands.sort((a, b) => a.data.length - b.data.length);
  const win = cands[0];
  if (win.orig) { fs.writeFileSync(cached + ".orig", ""); return { data: buf, mime: meta.format === "png" ? "image/png" : "image/jpeg", w, h, note: "kept" }; }
  fs.writeFileSync(cached + ".webp", win.data);
  fs.writeFileSync(cached + ".txt", win.note);
  return { data: win.data, mime: "image/webp", w, h, note: win.note };
}

async function pool(items, jobs, fn) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(jobs, items.length) }, async () => { while (next < items.length) { const i = next++; await fn(items[i], i); } }));
}

// How big each picture is on the product, in metres per texture width and height: for every triangle that shows it, the
// 3D length of its u and v steps (the columns of the map from texture space to space), weighted by the triangle's area,
// and the largest over everything that uses the picture. A sticker 9 cm wide on a 1500 px picture, or a grain tile a
// few centimetres across, doesn't need the pixels a door-sized print does in the showroom.
function pictureSizes(doc) {
  const out = new Map();
  const slots = (m) => [[m.getBaseColorTexture(), m.getBaseColorTextureInfo()], [m.getMetallicRoughnessTexture(), m.getMetallicRoughnessTextureInfo()], [m.getNormalTexture(), m.getNormalTextureInfo()], [m.getEmissiveTexture(), m.getEmissiveTextureInfo()], [m.getOcclusionTexture(), m.getOcclusionTextureInfo()]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const w = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      const mat = prim.getMaterial(), pos = prim.getAttribute("POSITION");
      if (!mat || !pos) continue;
      const idx = prim.getIndices(), n = idx ? idx.getCount() : pos.getCount();
      const used = slots(mat).filter(([t]) => t);
      for (const m of prim.getExtension("KHR_materials_variants")?.listMappings() || []) used.push(...slots(m.getMaterial()).filter(([t]) => t));
      if (!used.length) continue;
      const P = [0, 0, 0], world = (i) => { pos.getElement(i, P); return [w[0] * P[0] + w[4] * P[1] + w[8] * P[2] + w[12], w[1] * P[0] + w[5] * P[1] + w[9] * P[2] + w[13], w[2] * P[0] + w[6] * P[1] + w[10] * P[2] + w[14]]; };
      for (const [tex, info] of used) {
        const uv = prim.getAttribute(`TEXCOORD_${info.getTexCoord()}`);
        if (!uv) continue;
        let su = 0, sv = 0, area = 0;
        const step = Math.max(1, Math.floor(n / 3 / 4000)) * 3; // at most about 4000 triangles of each mesh
        const A = [0, 0], B = [0, 0], C = [0, 0];
        for (let t = 0; t + 2 < n; t += step) {
          const i0 = idx ? idx.getScalar(t) : t, i1 = idx ? idx.getScalar(t + 1) : t + 1, i2 = idx ? idx.getScalar(t + 2) : t + 2;
          const p0 = world(i0), p1 = world(i1), p2 = world(i2);
          uv.getElement(i0, A); uv.getElement(i1, B); uv.getElement(i2, C);
          const e1 = [B[0] - A[0], B[1] - A[1]], e2 = [C[0] - A[0], C[1] - A[1]], d = e1[0] * e2[1] - e1[1] * e2[0];
          if (Math.abs(d) < 1e-12) continue;
          const E1 = sub(p1, p0), E2 = sub(p2, p0);
          // J = [E1 E2] · inverse([e1 e2]): column 0 is the 3D step of one texture width, column 1 of one height
          const ju = [(E1[0] * e2[1] - E2[0] * e1[1]) / d, (E1[1] * e2[1] - E2[1] * e1[1]) / d, (E1[2] * e2[1] - E2[2] * e1[1]) / d];
          const jv = [(-E1[0] * e2[0] + E2[0] * e1[0]) / d, (-E1[1] * e2[0] + E2[1] * e1[0]) / d, (-E1[2] * e2[0] + E2[2] * e1[0]) / d];
          const cx = E1[1] * E2[2] - E1[2] * E2[1], cy = E1[2] * E2[0] - E1[0] * E2[2], cz = E1[0] * E2[1] - E1[1] * E2[0];
          const a = Math.hypot(cx, cy, cz) / 2;
          su += a * Math.hypot(...ju); sv += a * Math.hypot(...jv); area += a;
        }
        if (!area) continue;
        const cur = out.get(tex) || { u: 0, v: 0 };
        out.set(tex, { u: Math.max(cur.u, su / area), v: Math.max(cur.v, sv / area) });
      }
    }
  }
  return out;
}

async function recodeTextures(doc, { maxSide, density, limits, jobs, log }) {
  const root = doc.getRoot();
  const sizes = density ? pictureSizes(doc) : null;
  // pictures only the fridge's stock uses
  const isStock = (n) => { for (let p = n; p; p = p.getParentNode()) if (p.getExtras()?.stock) return true; return false; };
  const used = new Map(); // material → true when only stock meshes use it
  for (const n of root.listNodes()) {
    const mesh = n.getMesh();
    if (!mesh) continue;
    for (const pr of mesh.listPrimitives()) { const m = pr.getMaterial(); if (m) used.set(m, (used.get(m) ?? true) && isStock(n)); }
  }
  const stockTex = new Map();
  for (const m of root.listMaterials()) {
    const only = used.get(m) === true;
    const ts = [m.getBaseColorTexture(), m.getMetallicRoughnessTexture(), m.getNormalTexture(), m.getEmissiveTexture(), m.getOcclusionTexture()].filter(Boolean);
    for (const t of ts) stockTex.set(t, (stockTex.get(t) ?? true) && only);
  }
  const webp = doc.createExtension(EXTTextureWebP).setRequired(true);
  const alphaModes = new Map(); // a texture → true when an opaque material uses it (its colour under clear pixels shows)
  for (const m of root.listMaterials()) for (const t of [m.getBaseColorTexture(), m.getEmissiveTexture()]) if (t && m.getAlphaMode() === "OPAQUE") alphaModes.set(t, true);
  const textures = root.listTextures();
  const results = new Array(textures.length);
  await pool(textures, jobs, async (t, i) => {
    const slots = [...new Set(listTextureSlots(t))];
    let kind = slots.length && !slots.some((s) => COLOR_SLOTS.test(s)) ? "data" : "color";
    if (stockTex.get(t)) kind = "stock";
    let side = maxSide ? maxSide[kind] : 0;
    const sz = sizes?.get(t);
    if (side && sz) { // no more pixels than `density` per metre of the picture's real size
      const [w, h] = t.getSize();
      const k = Math.min(1, Math.max((density[kind] * sz.u) / w, (density[kind] * sz.v) / h));
      side = Math.min(side, Math.max(64, Math.ceil(Math.max(w, h) * k)));
    }
    const r = await encodeTexture(Buffer.from(t.getImage()), { kind, maxSide: side, lim: limits[kind], keepRgbUnderAlpha: !!alphaModes.get(t) });
    results[i] = r;
  });
  textures.forEach((t, i) => {
    const r = results[i];
    t.setImage(new Uint8Array(r.data)).setMimeType(r.mime);
    if (r.mime === "image/webp") t.setURI(""); // GLB: embedded
  });
  if (!textures.some((t) => t.getMimeType() === "image/webp")) webp.dispose();
  log?.(`pictures ${textures.length}: ${[...new Set(results.map((r) => r.note.replace(/\d+$/, "")))].join(",")}`);
}

// ── the show file: stock out, fixed meshes merged ──
const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function mul(a, b) { // column-major a*b
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
function inv(m) {
  const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
  const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
  let d = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  d = 1 / d;
  return [(a11 * b11 - a12 * b10 + a13 * b09) * d, (a02 * b10 - a01 * b11 - a03 * b09) * d, (a31 * b05 - a32 * b04 + a33 * b03) * d, (a22 * b04 - a21 * b05 - a23 * b03) * d,
    (a12 * b08 - a10 * b11 - a13 * b07) * d, (a00 * b11 - a02 * b08 + a03 * b07) * d, (a32 * b02 - a30 * b05 - a33 * b01) * d, (a20 * b05 - a22 * b02 + a23 * b01) * d,
    (a10 * b10 - a11 * b08 + a13 * b06) * d, (a01 * b08 - a00 * b10 - a03 * b06) * d, (a30 * b04 - a31 * b02 + a33 * b00) * d, (a21 * b02 - a20 * b04 - a23 * b00) * d,
    (a11 * b07 - a10 * b09 - a12 * b06) * d, (a00 * b09 - a01 * b07 + a02 * b06) * d, (a31 * b01 - a30 * b03 - a32 * b00) * d, (a20 * b03 - a21 * b01 + a22 * b00) * d];
}
const det3 = (m) => m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]);

function dropSubtree(node) {
  for (const c of node.listChildren()) dropSubtree(c);
  const m = node.getMesh();
  node.setMesh(null);
  if (m && !m.listParents().some((x) => x.propertyType === "Node")) { for (const pr of m.listPrimitives()) pr.dispose(); m.dispose(); }
  node.dispose();
}

function showFile(doc, { moverNames }) {
  const root = doc.getRoot();
  const scene = root.listScenes()[0];
  // 1. the stock: out, leaving one empty tagged node so the showroom knows to offer "Fill the fridge"
  const stock = root.listNodes().filter((n) => n.getExtras()?.stock);
  const top = stock.filter((n) => { for (let p = n.getParentNode(); p; p = p.getParentNode()) if (p.getExtras()?.stock) return false; return true; });
  if (top.length) {
    for (const n of top) dropSubtree(n);
    scene.addChild(doc.createNode("StockMarker").setExtras({ stock: true }));
  }
  // 2. the moving nodes: every node an animation drives, and the parts' own nodes by name
  const movers = new Set(root.listAnimations().flatMap((a) => a.listChannels().map((c) => c.getTargetNode())).filter(Boolean));
  for (const n of root.listNodes()) if (moverNames.has(n.getName())) movers.add(n);
  const r = mergeFixed(doc, movers);
  return r;
}

// Fixed meshes that share an owner (the nearest node in `movers` above them, else the scene), material and vertex layout,
// merged into one mesh each: `accept(node)` says which meshes may be merged.
function mergeFixed(doc, movers, accept = () => true) {
  const root = doc.getRoot();
  const scene = root.listScenes()[0];
  const ownerOf = (node) => { for (let p = node.getParentNode(); p; p = p.getParentNode()) if (movers.has(p)) return p; return null; };
  // 3. fixed meshes sharing an owner, material and layout, into one
  const groups = new Map();
  const sig = (prim) => {
    const v = prim.getExtension("KHR_materials_variants");
    const maps = v ? v.listMappings().map((m) => `${m.getMaterial()?.getName()}:${m.listVariants().map((x) => x.getName()).sort().join("+")}`).sort().join("|") : "";
    return maps;
  };
  const stats = { before: 0, after: 0 };
  for (const node of root.listNodes()) {
    const mesh = node.getMesh();
    if (!mesh || node.listChildren().length || movers.has(node) || !accept(node)) continue;
    const prims = mesh.listPrimitives();
    stats.before += prims.length;
    if (prims.length !== 1) continue;
    const prim = prims[0];
    if (prim.getMode() !== 4 || !prim.getIndices() || prim.listTargets().length || node.getSkin() || node.getWeights()?.length) continue;
    const owner = ownerOf(node);
    const ownerWorld = owner ? owner.getWorldMatrix() : I4;
    const local = mul(inv(ownerWorld), node.getWorldMatrix());
    if (det3(local) <= 0) continue;
    const layout = prim.listSemantics().sort().map((s) => `${s}:${prim.getAttribute(s).getElementSize()}`).join(",");
    const alpha = prim.getMaterial()?.getAlphaMode();
    const key = `${owner ? owner.getName() + "#" + root.listNodes().indexOf(owner) : "-"}|${prim.getMaterial() ? root.listMaterials().indexOf(prim.getMaterial()) : "-"}|${sig(prim)}|${layout}|${alpha}`;
    if (!groups.has(key)) groups.set(key, { owner, items: [] });
    groups.get(key).items.push({ node, prim, local });
  }
  let n = 0;
  for (const { owner, items } of groups.values()) {
    if (items.length < 2) continue;
    const t = items[0].prim;
    const sems = t.listSemantics();
    let nv = 0, ni = 0;
    for (const { prim } of items) { nv += prim.getAttribute("POSITION").getCount(); ni += prim.getIndices().getCount(); }
    const out = Object.fromEntries(sems.map((s) => [s, new Float32Array(nv * t.getAttribute(s).getElementSize())]));
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let vo = 0, io2 = 0;
    for (const { prim, local } of items) {
      const m = local, count = prim.getAttribute("POSITION").getCount();
      // normals go by the inverse transpose of the upper 3x3
      const im = inv(m), nrm = [im[0], im[4], im[8], im[1], im[5], im[9], im[2], im[6], im[10]]; // (M^-1)^T, row-major reading of column-major im
      for (const s of sems) {
        const a = prim.getAttribute(s), es = a.getElementSize(), dst = out[s], el = new Array(es).fill(0);
        for (let i = 0; i < count; i++) {
          a.getElement(i, el);
          const o = (vo + i) * es;
          if (s === "POSITION") { dst[o] = m[0] * el[0] + m[4] * el[1] + m[8] * el[2] + m[12]; dst[o + 1] = m[1] * el[0] + m[5] * el[1] + m[9] * el[2] + m[13]; dst[o + 2] = m[2] * el[0] + m[6] * el[1] + m[10] * el[2] + m[14]; }
          else if (s === "NORMAL" || s === "TANGENT") {
            const x = s === "NORMAL" ? nrm[0] * el[0] + nrm[1] * el[1] + nrm[2] * el[2] : m[0] * el[0] + m[4] * el[1] + m[8] * el[2];
            const y = s === "NORMAL" ? nrm[3] * el[0] + nrm[4] * el[1] + nrm[5] * el[2] : m[1] * el[0] + m[5] * el[1] + m[9] * el[2];
            const z = s === "NORMAL" ? nrm[6] * el[0] + nrm[7] * el[1] + nrm[8] * el[2] : m[2] * el[0] + m[6] * el[1] + m[10] * el[2];
            const l = Math.hypot(x, y, z) || 1;
            dst[o] = x / l; dst[o + 1] = y / l; dst[o + 2] = z / l;
            if (es === 4) dst[o + 3] = el[3];
          } else for (let k = 0; k < es; k++) dst[o + k] = el[k];
        }
      }
      const ia = prim.getIndices().getArray();
      for (let i = 0; i < ia.length; i++) idx[io2 + i] = ia[i] + vo;
      vo += count; io2 += ia.length;
    }
    const p = doc.createPrimitive().setMode(4).setMaterial(t.getMaterial());
    for (const s of sems) {
      const src = t.getAttribute(s);
      p.setAttribute(s, doc.createAccessor().setType(src.getType()).setArray(out[s]));
    }
    p.setIndices(doc.createAccessor().setType("SCALAR").setArray(idx));
    const v = t.getExtension("KHR_materials_variants");
    if (v) {
      const ext = doc.createExtension(KHRMaterialsVariants);
      const np = ext.createMappingList();
      for (const mp of v.listMappings()) { const nm = ext.createMapping().setMaterial(mp.getMaterial()); for (const x of mp.listVariants()) nm.addVariant(x); np.addMapping(nm); }
      p.setExtension("KHR_materials_variants", np);
    }
    const mesh = doc.createMesh(`merged${n}`).addPrimitive(p);
    const holder = doc.createNode(`merged${n}`).setMesh(mesh);
    (owner || scene).addChild(holder);
    n++;
    stats.after++;
    for (const { node } of items) { const m = node.getMesh(); node.setMesh(null); node.dispose(); if (m && m.listParents().filter((x) => x.propertyType === "Node").length === 0) { for (const pr of m.listPrimitives()) pr.dispose(); m.dispose(); } }
  }
  return { merged: n, groups: groups.size, meshesBefore: stats.before };
}

// ── geometry ──
// bits kept per value. Positions go by each mesh's own bounding box (16 bits is 0.03 mm on a 2 m body); the showroom
// is seen from further away, so its files keep less.
const BITS = {
  web: { quantizePosition: 16, quantizeNormal: 12, quantizeTexcoord: 16, quantizeColor: 8, quantizeGeneric: 14 },
  show: { quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12, quantizeColor: 8, quantizeGeneric: 12 },
};
// Texture coordinates outside 0..1 (the grain tiles) can't be quantized to integers without a texture transform, so they
// stay floats. Rounded to a power-of-two step they are still floats but their low bytes are all zero, which the codec
// takes for nothing. 2^-14 is a quarter of a pixel on a 4096 picture; the showroom's pictures are smaller.
function roundTiledUVs(doc, step) {
  const done = new Set();
  for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) for (const sem of prim.listSemantics()) {
    const a = prim.getAttribute(sem);
    if (!sem.startsWith("TEXCOORD_") || done.has(a) || a.getComponentType() !== 5126) continue;
    done.add(a);
    const mn = a.getMin([]), mx = a.getMax([]);
    if (mn.every((v) => v >= 0) && mx.every((v) => v <= 1)) continue; // quantize() takes these
    const arr = a.getArray(), out = new Float32Array(arr.length);
    for (let i = 0; i < arr.length; i++) out[i] = Math.round(arr[i] / step) * step;
    a.setArray(out);
  }
}
async function compressGeometry(doc, kind) {
  await MeshoptEncoder.ready;
  roundTiledUVs(doc, kind === "show" ? 1 / 4096 : 1 / 16384);
  await doc.transform(
    reorder({ encoder: MeshoptEncoder, target: "size" }),
    quantize({ ...BITS[kind], quantizationVolume: "mesh", cleanup: true }),
  );
  const ext = doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  // one buffer view per kind of attribute for the whole file, not one per mesh: a fridge's 500 meshes would
  // otherwise carry 500 views of JSON, and the codec compresses one long run better than many short ones
  const prewrite = ext.prewrite.bind(ext);
  ext.prewrite = (context, type) => { context.accessorUsageGroupedByParent.delete("ARRAY_BUFFER"); return prewrite(context, type); };
}

function ioFor() {
  return new NodeIO().setLogger(new Logger(Logger.Verbosity.SILENT)).setVertexLayout(VertexLayout.SEPARATE).registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
}

// One product, one kind of file → { data (Buffer), notes }
export async function buildFile(srcFile, kind, { moverNames = new Set(), jobs = 4, log, srcId = "", lift = null } = {}) {
  await MeshoptEncoder.ready; await MeshoptDecoder.ready;
  const io = ioFor();
  const doc = await io.read(srcFile);
  const notes = [];
  const lg = (s) => { notes.push(s); log?.(s); };
  if (lift) { // a fridge's back (web_backs.json, above)
    const ms = doc.getRoot().listMaterials().filter((m) => m.getName() === lift.material);
    if (ms.length !== 1) throw new Error(`web_backs.json: ${ms.length} materials named "${lift.material}" in ${srcFile}`);
    const photo = ms[0].getBaseColorTexture();
    if (!photo) throw new Error(`web_backs.json: "${lift.material}" in ${srcFile} has no picture to light it by`);
    ms[0].setMetallicFactor(lift.metal).setRoughnessFactor(lift.rough).setEmissiveFactor(lift.emissive).setEmissiveTexture(photo);
    const a = ms[0].getBaseColorTextureInfo(), b = ms[0].getEmissiveTextureInfo();
    b.setTexCoord(a.getTexCoord()).setWrapS(a.getWrapS()).setWrapT(a.getWrapT()).setMagFilter(a.getMagFilter()).setMinFilter(a.getMinFilter());
    lg(`back lifted (${lift.material})`);
  }
  if (kind === "show") {
    const r = showFile(doc, { moverNames });
    await doc.transform(prune({ propertyTypes: [PropertyType.MESH, PropertyType.ACCESSOR, PropertyType.MATERIAL, PropertyType.TEXTURE], keepLeaves: true, keepAttributes: true, keepIndices: true, keepSolidTextures: true })); // (a plain-colour picture stays a picture: prune would fold it into the material's colour, the same look but not the same material)
    lg(`merged ${r.meshesBefore} meshes into ${doc.getRoot().listMeshes().length}`);
  }
  await doc.transform(dedup({ propertyTypes: [PropertyType.TEXTURE], keepUniqueNames: true }));
  await recodeTextures(doc, { maxSide: kind === "show" ? SHOW_MAX : 0, density: kind === "show" ? SHOW_DENSITY : null, limits: kind === "show" ? LIMITS_SHOW : LIMITS, jobs, log: lg });
  await compressGeometry(doc, kind);
  // 8 significant digits are plenty (a micron on a 2 m product) and keep the JSON short: quantizing gives every
  // mesh node a scale and offset written out in full
  const r8 = (a) => a.map((v) => (v === 0 ? 0 : Number(v.toPrecision(8))));
  for (const n of doc.getRoot().listNodes()) {
    if (n.getMatrix && n.getTranslation()) { n.setTranslation(r8(n.getTranslation())); n.setRotation(r8(n.getRotation())); n.setScale(r8(n.getScale())); }
  }
  doc.getRoot().setExtras({ ...doc.getRoot().getExtras(), s3dSrc: srcId }); // what make_web's manifest reads back
  const data = Buffer.from(await io.writeBinary(doc));
  return { data, notes };
}

// ── manifest and files ──
// The manifest is made from the files themselves: <id>.<hash>.glb in models/web and models/show, each holding in its
// glTF extras the hash of the full GLB (and this script's version) it was made from. So it can never disagree with
// them, and two people making different products can't overwrite each other's entry. A file whose GLB has changed since is left
// out of the manifest (dropStale), so a rebuilt GLB is served in full until its light files are made again. On disk each product is
// [hash, bytes, source id] (modelload.js reads the first two); in here { h, b, s }.
const FILE = /^(.+)\.([0-9a-f]{10})\.glb$/;
function sourceOf(file) {
  const fd = fs.openSync(file, "r"), head = Buffer.alloc(20);
  try {
    fs.readSync(fd, head, 0, 20, 0);
    const json = Buffer.alloc(head.readUInt32LE(12));
    fs.readSync(fd, json, 0, json.length, 20);
    return JSON.parse(json.toString("utf8")).extras?.s3dSrc || null;
  } finally { fs.closeSync(fd); }
}
// what is on disk (or, with `tracked`, what git has, plus the ids in `plus`): { web: { id: { h, b, s } }, show: ... }
export function scan({ tracked = false, plus = [] } = {}) {
  const out = { web: {}, show: {} };
  let ok = null;
  if (tracked) {
    ok = new Set(execFileSync("git", ["ls-files", "models/web", "models/show"], { cwd: SITE, encoding: "utf8", maxBuffer: 1 << 26 }).split("\n").filter(Boolean).map((f) => `${SITE}/${f}`));
  }
  for (const kind of ["web", "show"]) {
    if (!fs.existsSync(OUT[kind])) continue;
    const newest = {};
    for (const f of fs.readdirSync(OUT[kind])) {
      const m = FILE.exec(f);
      if (!m) continue;
      const full = `${OUT[kind]}/${f}`;
      if (ok && !ok.has(full) && !plus.includes(m[1])) continue;
      const t = fs.statSync(full).mtimeMs;
      if (!newest[m[1]] || t > newest[m[1]].t) newest[m[1]] = { t, h: m[2], f: full };
    }
    for (const [id, n] of Object.entries(newest)) out[kind][id] = { h: n.h, b: fs.statSync(n.f).size, s: sourceOf(n.f) };
  }
  return out;
}
export const readManifest = () => scan();
// A file made from a GLB that has changed since (its hash isn't the one the file holds) is left out of the manifest, so the
// pages fall back to the full GLB instead of showing the old product; `keepStale` keeps them.
export function dropStale(m) {
  const dropped = [];
  for (const kind of ["web", "show"]) for (const [id, e] of Object.entries(m[kind])) {
    const src = `${SITE}/models/${id}.glb`;
    if (!fs.existsSync(src) || e.s !== sourceId(id, src)) { delete m[kind][id]; dropped.push(`${kind}/${id}`); }
  }
  return dropped;
}
export function writeManifest(m = scan(), { keepStale = false } = {}) {
  if (!keepStale) { const d = dropStale(m); if (d.length) console.log(`left out of the manifest, made from an older GLB or script version (the pages use the full GLB until make_web.mjs is run for them): ${d.join(", ")}`); }
  const down = (o) => Object.fromEntries(Object.keys(o).sort().map((id) => [id, [o[id].h, o[id].b, o[id].s]]));
  const text = JSON.stringify({ version: 1, web: down(m.web), show: down(m.show) }, null, 0).replace(/("web"|"show"):\{/g, "\n$1:{").replace(/\],"/g, "],\n\"") + "\n";
  if (!fs.existsSync(MANIFEST) || fs.readFileSync(MANIFEST, "utf8") !== text) fs.writeFileSync(MANIFEST, text);
}
const srcHash = (file) => sha(fs.readFileSync(file), 12);
// what a light file is made from: the full GLB, this script's version, and the product's back lift if it has one
const sourceId = (id, src) => srcHash(src) + "." + GEN_VERSION + (BACKS[id] ? ".b" + sha(JSON.stringify(backLift(id)), 4) : "");

// the part nodes products.json names (xr.js and the showroom find them by name), for any product that has an entry
function moverNamesOf(id) {
  try {
    const own = `${SITE}/pipeline/entries/${id}.json`; // a product not yet in products.json has its entry here
    const cat = JSON.parse(fs.readFileSync(fs.existsSync(own) ? own : `${SITE}/products.json`, "utf8")).products;
    const p = cat.find((x) => x.id === id);
    const names = new Set();
    for (const part of p?.parts || []) { if (part.node) names.add(part.node); for (const a of part.also || []) if (a.node) names.add(a.node); }
    return names;
  } catch { return new Set(); }
}

export async function makeProduct(id, { kinds = ["web", "show"], force = false, jobs = 4, log } = {}) {
  const src = `${SITE}/models/${id}.glb`;
  if (!fs.existsSync(src)) throw new Error(`models/${id}.glb not found`);
  const man = scan();
  const sh = sourceId(id, src);
  const results = {};
  for (const kind of kinds) {
    const have = man[kind][id];
    if (!force && have && have.s === sh && fs.existsSync(`${OUT[kind]}/${id}.${have.h}.glb`)) { results[kind] = { skipped: true, ...have }; continue; }
    const t0 = Date.now();
    const { data, notes } = await buildFile(src, kind, { moverNames: moverNamesOf(id), jobs, srcId: sh, lift: backLift(id), log: log && ((s) => log(`${id} ${kind}: ${s}`)) });
    const h = sha(data, 10);
    fs.mkdirSync(OUT[kind], { recursive: true });
    for (const f of fs.readdirSync(OUT[kind])) if (f.startsWith(`${id}.`) && /^[0-9a-f]{10}\.glb$/.test(f.slice(id.length + 1))) fs.unlinkSync(`${OUT[kind]}/${f}`); // older versions of this product's file
    fs.writeFileSync(`${OUT[kind]}/${id}.${h}.glb`, data);
    writeManifest();
    results[kind] = { h, b: data.length, s: sh, ms: Date.now() - t0, notes };
  }
  return results;
}

// files in models/ that the manifest doesn't list, and entries whose file or source has changed
export function check(ids) {
  const man = scan(), bad = [];
  const onDisk = fs.existsSync(MANIFEST) ? fs.readFileSync(MANIFEST, "utf8") : "";
  for (const id of ids) {
    const src = `${SITE}/models/${id}.glb`;
    const sh = fs.existsSync(src) ? sourceId(id, src) : null;
    for (const kind of ["web", "show"]) {
      const e = man[kind][id];
      if (!e) bad.push(`${id}: no ${kind} file in the manifest`);
      else if (!fs.existsSync(`${OUT[kind]}/${id}.${e.h}.glb`)) bad.push(`${id}: ${kind} file ${e.h} is missing`);
      else if (sh && e.s !== sh) bad.push(`${id}: ${kind} file is older than models/${id}.glb (run make_web.mjs ${id})`);
    }
  }
  for (const kind of ["web", "show"]) for (const id of Object.keys(man[kind])) if (!fs.existsSync(`${SITE}/models/${id}.glb`)) bad.push(`${id}: has a ${kind} file but models/${id}.glb is gone`);
  return bad;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const flag = (f) => args.includes(f);
  const val = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : null; };
  const skip = new Set([val("--only"), val("--jobs")].filter(Boolean));
  const ids0 = args.filter((a) => !a.startsWith("--") && !skip.has(a));
  const all = fs.readdirSync(`${SITE}/models`).filter((f) => f.endsWith(".glb")).map((f) => f.slice(0, -4));
  const ids = flag("--all") ? all : ids0;
  if (!ids.length && !flag("--manifest")) { console.error("usage: make_web.mjs <id> ...|--all [--force] [--only web|show] [--check] [--jobs N] | --manifest [--tracked] [<id> ...]"); process.exit(2); }
  if (flag("--manifest")) { // rewrite models/manifest.json from the files; --tracked: only what git has, plus the ids named
    writeManifest(flag("--tracked") ? scan({ tracked: true, plus: ids0 }) : scan(), { keepStale: flag("--keep-stale") });
    const m = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
    console.log(`models/manifest.json: ${Object.keys(m.web).length} web and ${Object.keys(m.show).length} show files`);
    process.exit(0);
  }
  if (flag("--check")) {
    const bad = check(ids);
    console.log(bad.length ? bad.join("\n") : `${ids.length} products: web and show files are current`);
    process.exit(bad.length ? 1 : 0);
  }
  const kinds = val("--only") ? [val("--only")] : ["web", "show"];
  let done = 0;
  for (const id of ids) {
    const r = await makeProduct(id, { kinds, force: flag("--force"), jobs: +(val("--jobs") || 4), log: flag("--verbose") ? console.log : null });
    const full = fs.statSync(`${SITE}/models/${id}.glb`).size;
    console.log(`${String(++done).padStart(3)}/${ids.length} ${id}: full ${(full / 1e6).toFixed(2)} MB` + kinds.map((k) => ` | ${k} ${r[k].skipped ? "unchanged" : ""} ${(r[k].b / 1e6).toFixed(3)} MB${r[k].ms ? ` ${(r[k].ms / 1000).toFixed(1)}s` : ""}`).join(""));
  }
}
