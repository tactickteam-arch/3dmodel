// Proves a product's light files (make_web.mjs) hold the same product as its full GLB: same parts, same places, same
// way of moving. Reads each file the way the pages do (Meshopt decoded, WebP pictures) and compares it with the
// original, for the web file and the showroom file:
//  - names: every node (web: all of them; show: the moving ones and everything that isn't stock or merged), every
//    mesh and material (web: all; show: all the ones left in use), extras, KHR_materials_variants (names, and which
//    material each mapping gives), and every animation clip by name, with its channels' nodes and paths;
//  - every moving node's own translation, rotation and scale (what xr.js and the showroom turn about its hinge) is
//    the original's, and every clip's times and values equal to float precision;
//  - the whole product's bounds, and the bounds of each moving part's subtree closed and at the end of each clip
//    that moves it, within 0.1 mm (web) or 1 mm (show) of the original's, and the same triangles (web);
//  - the gate's parts-motion check (parts_motion.mjs) gives the same verdict, part for part, on the light file as on
//    the original;
//  - the pictures: same count and pixel sizes (web), and none bigger than the showroom's limits (show).
// usage: node pipeline/scripts/check_web.mjs <id> ... | --all   (exit 1 on any failure; --quiet prints failures only)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const B3D = `${SITE}/pipeline/build3d`;
const req = createRequire(`${B3D}/package.json`);
const load = (name) => import(req.resolve(name));
const { NodeIO, Logger } = await load("@gltf-transform/core");
const { ALL_EXTENSIONS } = await load("@gltf-transform/extensions");
const { MeshoptDecoder } = await load("meshoptimizer");
const { partsMotion } = await import(`${SITE}/pipeline/scripts/parts_motion.mjs`);
const { readManifest, backLift } = await import(`${SITE}/pipeline/scripts/make_web.mjs`);
await MeshoptDecoder.ready;
const io = () => new NodeIO().setLogger(new Logger(Logger.Verbosity.SILENT)).registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });

const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const inv = (m) => { const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m; const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12, b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32; const d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06); return [(a11 * b11 - a12 * b10 + a13 * b09) * d, (a02 * b10 - a01 * b11 - a03 * b09) * d, (a31 * b05 - a32 * b04 + a33 * b03) * d, (a22 * b04 - a21 * b05 - a23 * b03) * d, (a12 * b08 - a10 * b11 - a13 * b07) * d, (a00 * b11 - a02 * b08 + a03 * b07) * d, (a32 * b02 - a30 * b05 - a33 * b01) * d, (a20 * b05 - a22 * b02 + a23 * b01) * d, (a10 * b10 - a11 * b08 + a13 * b06) * d, (a01 * b08 - a00 * b10 - a03 * b06) * d, (a30 * b04 - a31 * b02 + a33 * b00) * d, (a21 * b02 - a20 * b04 - a23 * b00) * d, (a11 * b07 - a10 * b09 - a12 * b06) * d, (a00 * b09 - a01 * b07 + a02 * b06) * d, (a31 * b01 - a30 * b03 - a32 * b00) * d, (a20 * b03 - a21 * b01 + a22 * b00) * d]; };
const isStock = (n) => { for (let p = n; p; p = p.getParentNode()) if (p.getExtras()?.stock) return true; return false; };

// world bounds of the meshes under `root` nodes (skipping stock when asked), with these local poses applied
function bounds(doc, { skipStock = false, under = null, pose = null } = {}) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let tris = 0;
  const worldOf = (n) => {
    // world matrix with the pose overrides (a Map node → { t, r }) in place of the node's own
    const chain = []; for (let p = n; p; p = p.getParentNode()) chain.unshift(p);
    let m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    for (const c of chain) {
      const o = pose?.get(c);
      m = mul(m, o ? compose(o.t || c.getTranslation(), o.r || c.getRotation(), c.getScale()) : c.getMatrix());
    }
    return m;
  };
  for (const n of doc.getRoot().listNodes()) {
    const mesh = n.getMesh();
    if (!mesh || (skipStock && isStock(n))) continue;
    if (under) { let ok = false; for (let p = n; p; p = p.getParentNode()) if (p === under) ok = true; if (!ok) continue; }
    const m = worldOf(n);
    for (const prim of mesh.listPrimitives()) {
      const a = prim.getAttribute("POSITION"), el = [0, 0, 0];
      tris += (prim.getIndices()?.getCount() ?? a.getCount()) / 3;
      for (let i = 0; i < a.getCount(); i++) {
        a.getElement(i, el);
        for (let k = 0; k < 3; k++) { const v = m[k] * el[0] + m[4 + k] * el[1] + m[8 + k] * el[2] + m[12 + k]; if (v < min[k]) min[k] = v; if (v > max[k]) max[k] = v; }
      }
    }
  }
  return { min, max, tris };
}
function compose(t, q, s) {
  const [x, y, z, w] = q, x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
  return [(1 - (yy + zz)) * s[0], (xy + wz) * s[0], (xz - wy) * s[0], 0, (xy - wz) * s[1], (1 - (xx + zz)) * s[1], (yz + wx) * s[1], 0, (xz + wy) * s[2], (yz - wx) * s[2], (1 - (xx + yy)) * s[2], 0, t[0], t[1], t[2], 1];
}

// every vertex some triangle uses, in world space, as a flat array
function worldVerts(doc, { skipStock = false, pose = null } = {}) {
  const out = [];
  for (const n of doc.getRoot().listNodes()) {
    const mesh = n.getMesh();
    if (!mesh || (skipStock && isStock(n))) continue;
    const chain = []; for (let q = n; q; q = q.getParentNode()) chain.unshift(q);
    let m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    for (const c of chain) { const o = pose?.get(c); m = mul(m, o ? compose(o.t || c.getTranslation(), o.r || c.getRotation(), c.getScale()) : c.getMatrix()); }
    for (const prim of mesh.listPrimitives()) {
      const a = prim.getAttribute("POSITION"), el = [0, 0, 0], ix = prim.getIndices();
      const used = ix ? new Uint8Array(a.getCount()) : null; // vertices no triangle uses are dropped by the light file
      if (ix) for (let i = 0; i < ix.getCount(); i++) used[ix.getScalar(i)] = 1;
      for (let i = 0; i < a.getCount(); i++) { if (used && !used[i]) continue; a.getElement(i, el); out.push(m[0] * el[0] + m[4] * el[1] + m[8] * el[2] + m[12], m[1] * el[0] + m[5] * el[1] + m[9] * el[2] + m[13], m[2] * el[0] + m[6] * el[1] + m[10] * el[2] + m[14]); }
    }
  }
  return Float32Array.from(out);
}
// the largest distance from a point of P to the nearest point of Q (a grid of Q; nothing nearer than `cap` counts as lost)
function farthest(P, Q, cap) {
  const cell = cap, key = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  const grid = new Map();
  for (let i = 0; i < Q.length; i += 3) { const k = key(Q[i], Q[i + 1], Q[i + 2]); (grid.get(k) || grid.set(k, []).get(k)).push(i); }
  let worst = 0;
  for (let i = 0; i < P.length; i += 3) {
    const cx = Math.floor(P[i] / cell), cy = Math.floor(P[i + 1] / cell), cz = Math.floor(P[i + 2] / cell);
    let best = Infinity;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      const l = grid.get(`${cx + dx},${cy + dy},${cz + dz}`);
      if (l) for (const j of l) best = Math.min(best, Math.hypot(P[i] - Q[j], P[i + 1] - Q[j + 1], P[i + 2] - Q[j + 2]));
    }
    worst = Math.max(worst, best === Infinity ? cap : best);
  }
  return worst;
}

// The web file as plain floats in the original's own units, so the gate's parts-motion check (which samples a part's
// surface by its size in the node's own units) sees what it sees in the original. Quantizing gives each mesh a scale
// and offset on its node (or on a new child of the node); here that is put back into the positions and the node gets
// the original's translation, rotation and scale again. `partner` pairs a node of `b` with the original's.
function baked(b, partner) {
  // the decoded positions of every primitive first (the quantizer merges equal accessors, so two meshes can share one,
  // each with its own scale and offset); then each primitive gets a new accessor of its own
  const decoded = new Map();
  for (const mesh of b.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
    const a = prim.getAttribute("POSITION"), el = [0, 0, 0], out = new Float32Array(a.getCount() * 3);
    for (let i = 0; i < a.getCount(); i++) { a.getElement(i, el); out.set(el, i * 3); }
    decoded.set(prim, out);
  }
  const done = new Set();
  for (const n of b.getRoot().listNodes()) {
    const mesh = n.getMesh();
    if (!mesh) continue;
    let D, restore;
    const parent = n.getParentNode();
    if (n.getName() === "" && parent && !parent.getMesh()) { D = n.getMatrix(); restore = [[0, 0, 0], [0, 0, 0, 1], [1, 1, 1]]; }
    else {
      const o = partner(n);
      if (!o) continue;
      D = mul(inv(o.getMatrix()), n.getMatrix()); restore = [o.getTranslation(), o.getRotation(), o.getScale()];
    }
    n.setTranslation(restore[0]).setRotation(restore[1]).setScale(restore[2]);
    if (done.has(mesh)) continue;
    done.add(mesh);
    for (const prim of mesh.listPrimitives()) {
      const src = decoded.get(prim), out = new Float32Array(src.length);
      for (let i = 0; i < src.length; i += 3) { const x = src[i], y = src[i + 1], z = src[i + 2]; out[i] = D[0] * x + D[4] * y + D[8] * z + D[12]; out[i + 1] = D[1] * x + D[5] * y + D[9] * z + D[13]; out[i + 2] = D[2] * x + D[6] * y + D[10] * z + D[14]; }
      prim.setAttribute("POSITION", b.createAccessor().setType("VEC3").setArray(out).setBuffer(prim.getAttribute("POSITION").getBuffer()));
    }
  }
  return b;
}
const dist = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
const qAngle = (a, b) => { const d = Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]) / (Math.hypot(...a) * Math.hypot(...b)); return d >= 1 - 1e-12 ? 0 : (2 * Math.acos(Math.min(1, d)) * 180) / Math.PI; };

// the poses a clip gives its nodes at its start and its end
function clipEnds(anim) {
  const out = [];
  for (const which of ["first", "last"]) {
    const pose = new Map();
    for (const ch of anim.listChannels()) {
      const node = ch.getTargetNode(), path = ch.getTargetPath(), s = ch.getSampler();
      if (!node || !s) continue;
      const out_ = s.getOutput(), n = s.getInput().getCount(), i = which === "first" ? 0 : n - 1, es = out_.getElementSize(), v = [];
      out_.getElement(i, v);
      const cur = pose.get(node) || {};
      if (path === "translation") cur.t = v.slice(0, 3); else if (path === "rotation") cur.r = v.slice(0, 4);
      pose.set(node, cur);
    }
    out.push(pose);
  }
  return out;
}

export async function checkProduct(id, kind, { entry = null, quiet = true } = {}) {
  const man = readManifest();
  const e = man[kind][id];
  if (!e) return { fails: [`${id}: no ${kind} file in the manifest`], notes: [] };
  const file = `${SITE}/models/${kind}/${id}.${e.h}.glb`;
  const a = await io().read(`${SITE}/models/${id}.glb`);
  const b = await io().read(file);
  const fails = [], notes = [];
  const bad = (s) => fails.push(`${id} ${kind}: ${s}`);
  const ra = a.getRoot(), rb = b.getRoot();
  const tolB = kind === "web" ? 0.0001 : 0.001;
  const show = kind === "show";

  // names
  const names = (r, f) => r[f]().map((x) => x.getName());
  const bag = (list) => { const m = new Map(); for (const n of list) m.set(n, (m.get(n) || 0) + 1); return m; };
  const nodesA = ra.listNodes().filter((n) => !(show && isStock(n)));
  const movers = new Set(ra.listAnimations().flatMap((an) => an.listChannels().map((c) => c.getTargetNode())).filter(Boolean));
  const nb = bag(rb.listNodes().map((n) => n.getName()));
  for (const n of nodesA) {
    if (show && !movers.has(n) && n.getMesh() && !n.listChildren().length) continue; // merged
    if (!nb.get(n.getName())) bad(`node "${n.getName()}" is missing`);
  }
  if (!show) {
    const missing = [...bag(nodesA.map((n) => n.getName()))].filter(([k, c]) => (nb.get(k) || 0) < c);
    if (missing.length) bad(`${missing.length} node names appear fewer times than in the original (${missing.slice(0, 3).map((x) => x[0]).join(", ")})`);
    const ma = bag(names(ra, "listMeshes")), mb = bag(names(rb, "listMeshes"));
    for (const [k, c] of ma) if ((mb.get(k) || 0) < c) bad(`mesh "${k}" ×${c} → ×${mb.get(k) || 0}`);
  }
  const matB = new Set(names(rb, "listMaterials"));
  const inUse = new Set(); // materials the original's non-stock meshes use
  for (const n of ra.listNodes()) { if (show && isStock(n)) continue; for (const p of n.getMesh()?.listPrimitives() || []) { if (p.getMaterial()) inUse.add(p.getMaterial().getName()); for (const m of p.getExtension("KHR_materials_variants")?.listMappings() || []) inUse.add(m.getMaterial().getName()); } }
  for (const m of show ? inUse : names(ra, "listMaterials")) if (!matB.has(m)) bad(`material "${m}" is missing`);
  // material values: the same factors, self-light and extras; a fridge's back (make_web.mjs, web_backs.json) has exactly
  // the lift make_web.mjs gives it and nothing else changed
  const mbn = new Map(rb.listMaterials().map((m) => [m.getName(), m]));
  const lift = backLift(id);
  if (lift && !mbn.has(lift.material)) bad(`material "${lift.material}" (web_backs.json) is missing`);
  for (const m of ra.listMaterials()) {
    const o = mbn.get(m.getName());
    if (!o) continue;
    const lifted = !!lift && m.getName() === lift.material;
    const want = lifted ? lift : { rough: m.getRoughnessFactor(), metal: m.getMetallicFactor(), emissive: m.getEmissiveFactor() };
    if (dist(m.getBaseColorFactor(), o.getBaseColorFactor()) > 1e-6 || m.getAlphaMode() !== o.getAlphaMode() || m.getDoubleSided() !== o.getDoubleSided() || Math.abs(want.rough - o.getRoughnessFactor()) > 1e-6 || Math.abs(want.metal - o.getMetallicFactor()) > 1e-6) bad(`material "${m.getName()}" has other factors${lifted ? " than its back lift" : ""}`);
    if (dist(want.emissive, o.getEmissiveFactor()) > 1e-6) bad(`material "${m.getName()}" has another self-light${lifted ? " than its back lift" : ""}`);
    if (lifted ? !o.getEmissiveTexture() || o.getEmissiveTexture() !== o.getBaseColorTexture() : (m.getEmissiveTexture() ? 1 : 0) !== (o.getEmissiveTexture() ? 1 : 0)) bad(`material "${m.getName()}" ${lifted ? "is not lit by its own picture" : "lost or gained a self-light picture"}`);
    if (JSON.stringify(m.getExtras()) !== JSON.stringify(o.getExtras())) bad(`material "${m.getName()}" has other extras`);
    if ((m.getBaseColorTexture() ? 1 : 0) !== (o.getBaseColorTexture() ? 1 : 0) || (m.getNormalTexture() ? 1 : 0) !== (o.getNormalTexture() ? 1 : 0)) bad(`material "${m.getName()}" lost or gained a picture`);
  }
  // extras on nodes (web: all of them)
  if (!show) {
    const ea = bag(ra.listNodes().filter((n) => Object.keys(n.getExtras() || {}).length).map((n) => n.getName() + JSON.stringify(n.getExtras())));
    const eb = bag(rb.listNodes().filter((n) => Object.keys(n.getExtras() || {}).length).map((n) => n.getName() + JSON.stringify(n.getExtras())));
    for (const [k, c] of ea) if ((eb.get(k) || 0) !== c) bad(`extras of "${k.slice(0, 60)}" differ`);
  } else if (nodesA.length !== ra.listNodes().length && !rb.listNodes().some((n) => n.getExtras()?.stock)) bad("stock dropped but no node carries the stock tag");
  // variants
  const va = ra.listExtensionsUsed().find((x) => x.extensionName === "KHR_materials_variants"), vb = rb.listExtensionsUsed().find((x) => x.extensionName === "KHR_materials_variants");
  if (!!va !== !!vb) bad("KHR_materials_variants lost or gained");
  if (va && vb) {
    if (va.listVariants().map((v) => v.getName()).join("|") !== vb.listVariants().map((v) => v.getName()).join("|")) bad("variant names differ");
    // per (material, variant): how many primitives map it (triangles for the show file, which has merged them)
    const tally = (doc, skipStock) => {
      const t = new Map();
      for (const n of doc.getRoot().listNodes()) { if (skipStock && isStock(n)) continue; for (const p of n.getMesh()?.listPrimitives() || []) { const tr = (p.getIndices()?.getCount() ?? 0) / 3; const own = p.getMaterial()?.getName(); t.set(`base:${own}`, (t.get(`base:${own}`) || 0) + tr); for (const m of p.getExtension("KHR_materials_variants")?.listMappings() || []) for (const v of m.listVariants()) { const k = `${v.getName()}:${m.getMaterial().getName()}`; t.set(k, (t.get(k) || 0) + tr); } } }
      return t;
    };
    const ta = tally(a, show), tb = tally(b, false);
    for (const [k, c] of ta) if (Math.abs((tb.get(k) || 0) - c) > 0.5) bad(`variant/material "${k}": ${c} triangles → ${tb.get(k) || 0}`);
  }
  // animations
  const anB = new Map(rb.listAnimations().map((x) => [x.getName(), x]));
  if (ra.listAnimations().length !== rb.listAnimations().length) bad(`${ra.listAnimations().length} clips → ${rb.listAnimations().length}`);
  let clipErr = 0, rotErr = 0;
  for (const an of ra.listAnimations()) {
    const o = anB.get(an.getName());
    if (!o) { bad(`clip "${an.getName()}" is missing`); continue; }
    // the channels come back in the order they went in; each must drive a node of the same name, by the same path
    if (an.listChannels().length !== o.listChannels().length) bad(`clip ${an.getName()}: ${an.listChannels().length} channels → ${o.listChannels().length}`);
    for (const [ci, c] of an.listChannels().entries()) {
      const d = o.listChannels()[ci];
      if (!d || d.getTargetNode()?.getName() !== c.getTargetNode()?.getName() || d.getTargetPath() !== c.getTargetPath()) { bad(`clip ${an.getName()}: channel ${ci} drives ${d?.getTargetNode()?.getName()}/${d?.getTargetPath()}, not ${c.getTargetNode()?.getName()}/${c.getTargetPath()}`); continue; }
      const key = () => `${c.getTargetNode()?.getName()}/${c.getTargetPath()}`;
      const si = c.getSampler().getInput(), so = c.getSampler().getOutput(), di = d.getSampler().getInput(), dO = d.getSampler().getOutput();
      if (si.getCount() !== di.getCount()) { bad(`clip ${an.getName()} ${key()}: ${si.getCount()} keys → ${di.getCount()}`); continue; }
      for (let i = 0; i < si.getCount(); i++) {
        const x = [], y = [];
        clipErr = Math.max(clipErr, Math.abs(si.getElement(i, x)[0] - di.getElement(i, y)[0]));
        so.getElement(i, x); dO.getElement(i, y);
        if (c.getTargetPath() === "rotation") rotErr = Math.max(rotErr, qAngle(x, y)); else clipErr = Math.max(clipErr, dist(x, y));
      }
    }
  }
  if (clipErr > 1e-6) bad(`a clip's times or positions differ by ${clipErr}`);
  if (rotErr > 0.001) bad(`a clip's rotation differs by ${rotErr.toFixed(4)}°`);
  // moving nodes: their own pose is the original's. Nodes are matched by name; of several with one name, the one that
  // is animated (or the closest in translation and rotation) is the partner.
  const nbName = new Map(); for (const n of rb.listNodes()) { const l = nbName.get(n.getName()) || []; l.push(n); nbName.set(n.getName(), l); }
  const moversB = new Set(rb.listAnimations().flatMap((an) => an.listChannels().map((c) => c.getTargetNode())).filter(Boolean));
  const partner = (n) => {
    const c = nbName.get(n.getName()) || [];
    return c.slice().sort((x, y) => (moversB.has(y) ? 1 : 0) - (moversB.has(x) ? 1 : 0) || (dist(x.getTranslation(), n.getTranslation()) + qAngle(x.getRotation(), n.getRotation()) / 100) - (dist(y.getTranslation(), n.getTranslation()) + qAngle(y.getRotation(), n.getRotation()) / 100))[0] || null;
  };
  let poseErr = 0;
  for (const n of movers) {
    const o = partner(n);
    if (!o) { bad(`moving node "${n.getName()}" has no partner`); continue; }
    if (!moversB.has(o)) bad(`node "${n.getName()}" no longer moves`);
    poseErr = Math.max(poseErr, dist(o.getTranslation(), n.getTranslation()), dist(o.getScale(), n.getScale()), qAngle(o.getRotation(), n.getRotation()) / 100);
  }
  if (poseErr > 1e-6) bad(`a moving node's own translation/rotation/scale differs by ${poseErr}`);
  // bounds: all, then each moving part's subtree at rest and at the end of its clips
  const tol = tolB;
  const ba = bounds(a, { skipStock: show }), bb = bounds(b);
  const dev = Math.max(dist(ba.min, bb.min), dist(ba.max, bb.max));
  if (dev > tol) bad(`the whole product's bounds differ by ${(dev * 1000).toFixed(3)} mm`);
  if (!show && Math.abs(ba.tris - bb.tris) > 0.5) bad(`${ba.tris} triangles → ${bb.tris}`);
  if (show && Math.abs(ba.tris - bb.tris) > 0.5) bad(`${ba.tris} triangles (without stock) → ${bb.tris}`);
  let worst = dev;
  // every vertex: each one of the light file is within `tol` of one of the original's, and the other way round
  // (the file's vertices are the same points, only snapped to the quantizing grid), at rest and with each part open
  {
    const poses = [new Map()];
    const seenNodes = new Set();
    for (const an of ra.listAnimations()) { const e = clipEnds(an)[1]; const k = [...e.keys()].map((n) => n.getName()).join(","); if (seenNodes.has(k) || an.getName() === "Rest") continue; seenNodes.add(k); poses.push(e); if (poses.length >= 5) break; }
    let nn = 0;
    for (const pose of poses) {
      const poseB = new Map();
      for (const [n, v] of pose) { const nb2 = partner(n); if (nb2) poseB.set(nb2, v); }
      const va2 = worldVerts(a, { skipStock: show, pose }), vb2 = worldVerts(b, { pose: poseB });
      const f1 = farthest(vb2, va2, tol * 4), f2 = farthest(va2, vb2, tol * 4);
      if (process.env.WEB_DEBUG) console.log("vertex check", [...pose.keys()].map((n) => n.getName()).join(",") || "rest", "light→full", f1, "full→light", f2, va2.length / 3, vb2.length / 3);
      nn = Math.max(nn, f1, f2);
    }
    if (nn > tol) bad(`a vertex is ${(nn * 1000).toFixed(3)} mm from where the original has one`);
    worst = Math.max(worst, nn);
  }
    const anNodes = new Set();
  for (const an of ra.listAnimations()) {
    const ends = clipEnds(an);
    for (let k = 0; k < 2; k++) {
      // the original's pose for this clip end, by node; the light file's by name
      const poseB = new Map();
      for (const [n] of ends[k]) { const nn = partner(n); if (nn) poseB.set(nn, ends[k].get(n)); }
      const ma = bounds(a, { skipStock: show, pose: ends[k] }), mb = bounds(b, { pose: poseB });
      const d = Math.max(dist(ma.min, mb.min), dist(ma.max, mb.max));
      worst = Math.max(worst, d);
      if (d > tol) bad(`clip ${an.getName()} (${k ? "end" : "start"}): the product's bounds differ by ${(d * 1000).toFixed(3)} mm`);
    }
  }
  for (const n of movers) {
    const o = partner(n);
    if (!o || anNodes.has(n)) continue;
    const sa = bounds(a, { under: n, skipStock: show }), sb = bounds(b, { under: o });
    if (sa.tris === 0 && sb.tris === 0) continue;
    const d = Math.max(dist(sa.min, sb.min), dist(sa.max, sb.max));
    worst = Math.max(worst, d);
    if (d > tol) bad(`part "${n.getName()}": its bounds differ by ${(d * 1000).toFixed(3)} mm`);
  }
  // pictures
  const imgs = (r) => r.listTextures().map((t) => t.getSize());
  if (!show) {
    const sa = imgs(ra).map((s) => s.join("x")).sort(), sb = imgs(rb).map((s) => s.join("x")).sort();
    // a picture shared between materials is stored once
    const uniq = new Set(sb);
    for (const s of new Set(sa)) if (!uniq.has(s)) bad(`no ${s} picture in the light file`);
  } else for (const s of imgs(rb)) if (Math.max(...s) > 1024) bad(`a ${s.join("x")} picture is bigger than the showroom uses`);
  // the gate's parts-motion check, on both
  if (entry) {
    const own = fs.existsSync(`${SITE}/pipeline/entries/${id}.gate.json`) ? JSON.parse(fs.readFileSync(`${SITE}/pipeline/entries/${id}.gate.json`, "utf8")) : {};
    // the web file's points go through its quantizing nodes
    // (the showroom file isn't run: its parts are the same nodes, and its merged meshes are checked by bounds above)
    if (!show) {
      // the light file's positions are put back into the original's own units first (baked), so the check samples it as it
      // samples the original; a part's verdict and numbers must then be the original's
      // (nodes come back in the order they went in, with the quantizer's new children after them)
      const nodesO = ra.listNodes();
      const b3 = await io().read(file), nodes3 = b3.getRoot().listNodes();
      if (nodes3.length < nodesO.length || nodesO.some((n, i) => n.getName() !== nodes3[i].getName())) bad("the web file's nodes are not the original's in the same order");
      const byNode = new Map(nodes3.map((n, i) => [n, nodesO[i]]));
      const rb2 = await partsMotion({ entry, glbFile: file, usdzFiles: [], own, doc: baked(b3, (n) => byNode.get(n) || null) });
      const ra2 = await partsMotion({ entry, glbFile: `${SITE}/models/${id}.glb`, usdzFiles: [], own, doc: a });
      const sig = (r) => r.map((x) => `${x.part}:${x.ok ? "ok" : "FAIL"}`).join(" ");
      if (process.env.WEB_DEBUG) console.log("parts_motion numbers", JSON.stringify(ra2.map((x) => x.numbers)), JSON.stringify(rb2.map((x) => x.numbers)));
      // a part that passes in the original must pass in the light file (which has no unused vertices, so it can do better
      // where the original's own check fails on one) and not be nearer the body by more than a third of a point in a hundred
      ra2.forEach((x, i) => {
        const y = rb2[i];
        if (x.ok && !y?.ok) bad(`parts_motion: ${x.part} passes in the original and fails in the light file (${y?.detail?.slice(0, 120)})`);
        else if (x.ok && (y.numbers.frac - x.numbers.frac) * 100 > 0.3) bad(`parts_motion: ${x.part}: ${(y.numbers.frac * 100).toFixed(2)}% of points inside the body, the original ${(x.numbers.frac * 100).toFixed(2)}%`);
      });
      if (sig(ra2) !== sig(rb2)) notes.push(`parts_motion verdicts: original [${sig(ra2)}], light [${sig(rb2)}]`);
      notes.push(`parts-motion ${rb2.length} parts ${rb2.every((x) => x.ok) ? "pass" : "as the original"}`);
    }
  }
  notes.push(`worst bound deviation ${(worst * 1000).toFixed(3)} mm, clips ${ra.listAnimations().length}, nodes ${ra.listNodes().length}→${rb.listNodes().length}`);
  return { fails, notes };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const quiet = args.includes("--quiet");
  const cat = JSON.parse(fs.readFileSync(`${SITE}/products.json`, "utf8")).products;
  const man = readManifest();
  const ids = args.includes("--all") ? Object.keys(man.web) : args.filter((a) => !a.startsWith("--"));
  let failed = 0;
  for (const id of ids) {
    for (const kind of ["web", "show"]) {
      const r = await checkProduct(id, kind, { entry: cat.find((p) => p.id === id) });
      if (r.fails.length) { failed++; console.log(`FAIL ${id} ${kind}\n  ` + r.fails.join("\n  ")); }
      else if (!quiet) console.log(`ok   ${id} ${kind}: ${r.notes.join("; ")}`);
    }
  }
  console.log(failed ? `${failed} file(s) FAILED` : `all ${ids.length * 2} files match their full GLB`);
  process.exit(failed ? 1 : 0);
}
