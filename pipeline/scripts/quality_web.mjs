// Renders each product's full GLB and its light web file (make_web.mjs) at the same views, and measures what changed:
// the default view, a front view, the 4 degree close-up of two feature spots (the printed panel text), each part
// open, and, for a fridge, the food in place (the compare page shows it filled). Per view: PSNR against the original
// and the ratio of fine detail (the variance of the Laplacian), which is below 1 when the picture is softer. Writes
// a contact sheet per product (original | light | difference x8) and a table.
//   node pipeline/scripts/quality_web.mjs <base url> <out dir> <id> ...     (PORT: the browser's debugging port)
// The base url serves the site, with pipeline/testpages mounted at /__test (pipeline/scripts/serve.mjs <site> <port> <testpages>).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { launch, sleep } from "./cdp.mjs";

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const req = createRequire(`${SITE}/pipeline/build3d/package.json`);
const sharp = (await import(req.resolve("sharp"))).default;
const [base, out, ...ids] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const W = 900, H = 900;
const cat = (await (await fetch(`${base}/products.json`)).json()).products;
const man = await (await fetch(`${base}/models/manifest.json`)).json();
const b = await launch({ profile: `${out}/prof`, port: +(process.env.PORT || 10410) });
await b.viewport(W, H);

const deg = (r) => (r * 180) / Math.PI;
const spot = (h) => { // a feature spot's close-up: looking at it along its normal
  const [nx, ny, nz] = h.normal;
  return { target: h.pos.map((v) => v.toFixed(4)).join("m ") + "m", orbit: `${deg(Math.atan2(nx, nz)).toFixed(1)}deg ${deg(Math.acos(Math.max(-1, Math.min(1, ny)))).toFixed(1)}deg 2.6m`, fov: "4deg" };
};
async function render(file, v, png) {
  const q = new URLSearchParams({ src: file, orbit: v.orbit, w: W, h: H, anim: v.anim || "" });
  if (v.fov) { q.set("fov", v.fov); q.set("target", v.target); }
  await b.go(`${base}/__test/compare.html?${q}`);
  if (!(await b.waitFor("window.__ready === true", 60000))) throw new Error(`${file} ${v.name}: not ready`);
  await sleep(1500);
  await b.shot(png, { x: 0, y: 0, width: W, height: H, scale: 1 });
}
const raw = async (f) => { const { data, info } = await sharp(f).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height }; };
const lapVar = (g, w, h) => { let s = 0, s2 = 0, n = 0; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]; s += l; s2 += l * l; n++; } return s2 / n - (s / n) ** 2; };
async function measure(fa, fb) {
  const A = await raw(fa), B = await raw(fb);
  let se = 0; const n = A.data.length;
  for (let i = 0; i < n; i++) { const d = A.data[i] - B.data[i]; se += d * d; }
  const gray = async (f) => (await sharp(f).greyscale().raw().toBuffer({ resolveWithObject: true }));
  const ga = await gray(fa), gb = await gray(fb);
  const la = lapVar(ga.data, ga.info.width, ga.info.height), lb = lapVar(gb.data, gb.info.width, gb.info.height);
  return { psnr: se ? 10 * Math.log10((255 * 255) / (se / n)) : 99, detail: lb / la };
}
async function sheet(rows, png) {
  const T = 300, labelH = 0;
  const cells = [];
  for (const [i, r] of rows.entries()) {
    const A = await sharp(r.a).resize(T, T).raw().toBuffer(), B = await sharp(r.b).resize(T, T).raw().toBuffer();
    const D = Buffer.alloc(A.length);
    for (let k = 0; k < A.length; k++) D[k] = Math.min(255, Math.abs(A[k] - B[k]) * 8);
    const Dpng = await sharp(D, { raw: { width: T, height: T, channels: A.length / (T * T) } }).png().toBuffer();
    cells.push({ input: await sharp(r.a).resize(T, T).png().toBuffer(), left: 0, top: i * (T + labelH) }, { input: await sharp(r.b).resize(T, T).png().toBuffer(), left: T, top: i * (T + labelH) }, { input: Dpng, left: 2 * T, top: i * (T + labelH) });
  }
  await sharp({ create: { width: 3 * T, height: rows.length * (T + labelH), channels: 3, background: "#fff" } }).composite(cells).png().toFile(png);
}

const table = [];
let failed = 0;
for (const id of ids) {
  const p = cat.find((x) => x.id === id);
  const e = man.web[id];
  if (!p || !e) { console.log(`skip ${id}: not in the catalogue or manifest`); continue; }
  const full = `/models/${id}.glb`, light = `web:${id}`;
  const parts = p.parts || [], bits = (on) => parts.map((q) => (on.includes(q.key) ? 1 : 0)).join("");
  const [th, ph] = p.orbit.split(" ");
  const views = [{ name: "default", orbit: p.orbit }, { name: "front", orbit: `0deg 82deg auto` }];
  const hs = p.hotspots || [];
  // close-ups at 4 degrees (the product page's closest zoom): the front's upper middle (a washer's panel, a fridge's
  // top door, an AC's grille) and its upper right, where the energy label and print sit; then the first feature spot
  const cmv = (s) => parseFloat(s) / 100, sz = { w: cmv(p.size.w), h: cmv(p.size.h), d: cmv(p.size.d) };
  const wall = p.placement === "wall", z = wall ? sz.d : sz.d / 2;
  for (const [name, x, y] of [["front, upper middle", 0, 0.9], ["front, upper right", 0.3, 0.8], ["front, middle", -0.15, 0.55]]) views.push({ name: `close-up ${name}`, ...spot({ pos: [x * sz.w, y * sz.h, z], normal: [0, 0, 1] }) });
  if (hs[0]) views.push({ name: `close-up ${hs[0].title}`, ...spot(hs[0]) });
  for (const q of parts.slice(0, 4)) {
    const outer = parts.filter((o) => [].concat(q.needs || []).includes(o.key)).map((o) => o.key);
    views.push({ name: `${q.key} open`, orbit: p.orbit.replace(/^[-\d.]+deg/, "-20deg").replace(/ \d+%$/, " 118%"), anim: `S${bits(outer)}_${bits([...outer, q.key])}` });
  }
  if (p.category === "Refrigerator") views.push({ name: "stocked fridge, side", orbit: "-70deg 82deg 130%" });
  const rows = [];
  for (const [i, v] of views.entries()) {
    const fa = `${out}/${id}-${i}-full.png`, fb = `${out}/${id}-${i}-web.png`;
    await render(full, v, fa);
    await render(light, v, fb);
    const m = await measure(fa, fb);
    const bad = m.psnr < 38 || m.detail < 0.97;
    if (bad) failed++;
    table.push({ id, view: v.name, psnr: +m.psnr.toFixed(1), detail: +m.detail.toFixed(3), bad });
    console.log(`${bad ? "LOOK " : "ok   "} ${id} ${v.name}: PSNR ${m.psnr.toFixed(1)} dB, detail ${m.detail.toFixed(3)}`);
    rows.push({ a: fa, b: fb });
  }
  await sheet(rows, `${out}/sheet-${id}.png`);
}
fs.writeFileSync(`${out}/quality.json`, JSON.stringify(table, null, 1));
console.log(b.logs.filter((l) => /EXC|rror/i.test(l)).slice(0, 5).join("\n"));
console.log(`${table.length} views, ${failed} flagged (PSNR under 38 dB or detail under 0.97)`);
b.close();
process.exit(failed ? 1 : 0);
