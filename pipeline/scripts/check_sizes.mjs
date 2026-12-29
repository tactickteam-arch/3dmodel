// Every product's real size, in the files a customer gets, against the size its maker publishes (products.json "size").
//  - the GLB (3D view, Android camera AR, headsets): every vertex, posed by the Rest clip, read straight from the file (not
//    with the gate's own code, so this is a second opinion on its "dims"). Within 5 mm of the published width, height and
//    depth in all (the gate allows 3 mm at each side: a knob, a badge or a hinge cover standing proud), standing on y = 0
//    and centred (a wall unit's back at z = 0). Parts that stand out on the real one too (cord,
//    hoses, a door in front of the cabinet: gate.json and <id>.gate.json "sticksOut") are left out and listed;
//  - each colour's iPhone file, -free copies too: the size Apple's RealityKit places it at (tools/bin/rk_materials), the
//    same as the GLB's within 1.5 mm in all three directions, cord and hoses included;
//  - the size the customer reads: a spec row "Size (W x D x H)" and the strip under Apple's AR view (banners/), the same numbers.
// The Android files are held to the GLB and the published size by check_android.mjs, the light files by check_web.mjs.
// usage: node pipeline/scripts/check_sizes.mjs <id> ... | --all   [--json <file>] [--no-apple]   (exit 1 on any failure)
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const args = process.argv.slice(2), opt = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null), json = opt("--json");
const ids = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--json");
const live = JSON.parse(fs.readFileSync(`${SITE}/products.json`, "utf8")).products.filter((p) => (args.includes("--all") ? !p.hidden : ids.includes(p.id)));
if (!live.length) { console.error("usage: node pipeline/scripts/check_sizes.mjs <id> ... | --all"); process.exit(2); }
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return {}; } };
const shared = read(`${SITE}/pipeline/entries/gate.json`);
const sticksOut = (id) => Object.keys({ ...shared["*"]?.sticksOut, ...shared[id]?.sticksOut, ...read(`${SITE}/pipeline/entries/${id}.gate.json`).sticksOut }).map((k) => new RegExp(`^(${k})$`));

// ── the GLB, read by hand ──
const TYPES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
function glb(file) {
  const b = fs.readFileSync(file), n = b.readUInt32LE(12), g = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n);
  const values = (i) => {
    const a = g.accessors[i], v = g.bufferViews[a.bufferView], T = TYPES[a.componentType], k = SIZE[a.type], step = v.byteStride || T.BYTES_PER_ELEMENT * k, at = (v.byteOffset || 0) + (a.byteOffset || 0);
    if (v.extensions || a.sparse) throw new Error(`${file}: packed positions, not read here`);
    const max = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] : 1, dv = new DataView(bin.buffer, bin.byteOffset + at);
    const get = { 5120: "getInt8", 5121: "getUint8", 5122: "getInt16", 5123: "getUint16", 5125: "getUint32", 5126: "getFloat32" }[a.componentType], out = new Float64Array(a.count * k);
    for (let i = 0; i < a.count; i++) for (let j = 0; j < k; j++) out[i * k + j] = dv[get](i * step + j * T.BYTES_PER_ELEMENT, true) / max;
    return out;
  };
  // the pose of the Rest clip, which every viewer starts from
  const rest = (g.animations || [])[0];
  if (rest?.name === "Rest") for (const c of rest.channels) {
    const o = values(rest.samplers[c.sampler].output), k = { translation: 3, rotation: 4, scale: 3 }[c.target.path];
    if (k) g.nodes[c.target.node][c.target.path] = [...o.slice(0, k)];
  }
  return { g, values };
}
const mul = (a, b) => { const o = Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
function local(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [a, b, c] = n.scale || [1, 1, 1], [p, q, r] = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0, 2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0,
    2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, p, q, r, 1];
}
const box = () => [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
const grow = (b, w) => { for (let k = 0; k < 3; k++) { if (w[k] < b[0][k]) b[0][k] = w[k]; if (w[k] > b[1][k]) b[1][k] = w[k]; } };
function measure(p) {
  const { g, values } = glb(`${SITE}${p.glb}`), out = sticksOut(p.id), all = box(), body = box(), per = new Map(), cache = new Map();
  (function walk(list, m, inside) {
    for (const i of list) {
      const n = g.nodes[i], w = mul(m, local(n)), name = n.name || "", stock = inside || !!n.extras?.stock;
      if (n.mesh !== undefined) for (const pr of g.meshes[n.mesh].primitives) {
        if (!cache.has(pr.attributes.POSITION)) cache.set(pr.attributes.POSITION, values(pr.attributes.POSITION));
        const v = cache.get(pr.attributes.POSITION), own = box();
        for (let q = 0; q < v.length; q += 3) grow(own, [w[0] * v[q] + w[4] * v[q + 1] + w[8] * v[q + 2] + w[12], w[1] * v[q] + w[5] * v[q + 1] + w[9] * v[q + 2] + w[13], w[2] * v[q] + w[6] * v[q + 1] + w[10] * v[q + 2] + w[14]]);
        grow(all, own[0]); grow(all, own[1]);
        const far = out.some((r) => r.test(name));
        if (!far && !stock) { grow(body, own[0]); grow(body, own[1]); }
        const e = per.get(name) || { b: box(), far }; grow(e.b, own[0]); grow(e.b, own[1]); per.set(name, e);
      }
      walk(n.children || [], w, stock);
    }
  })(g.scenes[g.scene || 0].nodes, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], false);
  return { all, body, per };
}

// ── the iPhone files, as Apple's engine places them ──
const apple = (f) => new Promise((ok) => {
  let out = ""; const c = spawn(`${SITE}/tools/bin/rk_materials`, [`${SITE}${f}`]);
  c.stdout.on("data", (d) => (out += d)); c.on("error", () => ok(null));
  c.on("close", () => { const m = out.match(/W ([\d.]+) x H ([\d.]+) x D ([\d.]+) cm, lowest point y = (-?[\d.]+) cm/); ok(m ? m.slice(1).map((x) => +x * 10) : null); });
});

const cm = (s) => { const m = /^([\d.]+) cm$/.exec(s || ""); return m ? +m[1] * 10 : NaN; }, f1 = (a) => a.map((x) => x.toFixed(1)).join(" x ");
const rows = [], MOST = 5;   // mm, in all
for (const p of live) {
  const want = ["w", "h", "d"].map((k) => cm(p.size?.[k])), wall = p.placement === "wall", bad = [], { all, body, per } = measure(p), M = (b) => [0, 1, 2].map((k) => (b[1][k] - b[0][k]) * 1000);
  const is = M(body), off = is.map((x, k) => x - want[k]), notes = [];
  if (want.some(Number.isNaN)) bad.push(`no published size: ${JSON.stringify(p.size)}`);
  // short of it: a listed part may be what the maker's depth is measured to (a door, an inlet), so it then counts too
  off.forEach((o, k) => {
    if (o > MOST) bad.push(`${"WHD"[k]} ${o.toFixed(1)} mm over`);
    if (o < -MOST) { const full = M(all)[k] - want[k]; if (full < -MOST) bad.push(`${"WHD"[k]} ${(-o).toFixed(1)} mm short`); else notes.push(`${"WHD"[k]} of the body ${is[k].toFixed(0)} mm, the rest is parts that stand out`); }
  });
  const low = body[0][1] * 1000, cx = (body[0][0] + body[1][0]) * 500, cz = (body[0][2] + body[1][2]) * 500, back = body[0][2] * 1000;
  if (Math.abs(low) > 2) bad.push(`lowest point ${low.toFixed(1)} mm`);
  if (Math.abs(cx) > 5) bad.push(`${cx.toFixed(1)} mm off centre`);
  if (wall ? Math.abs(back) > 2 : Math.abs(cz) > 20) bad.push(wall ? `back at ${back.toFixed(1)} mm` : `${cz.toFixed(1)} mm off centre in depth`);
  const out = [...per].filter(([, e]) => e.far).filter(([, e]) => [0, 1, 2].some((k) => (e.b[0][k] < body[0][k] - 0.003) || (e.b[1][k] > body[1][k] + 0.003))).map(([n]) => n);
  // the page's own words
  for (const [k, v] of p.specs || []) {
    const m = /^Size \(W x D x H\)$/.test(k) && /^([\d.]+) x ([\d.]+) x ([\d.]+) (mm|cm)$/.exec(v);
    if (m) { const s = m[4] === "cm" ? 10 : 1, said = [+m[1] * s, +m[3] * s, +m[2] * s]; if (said.some((x, i) => Math.abs(x - want[i]) > 0.05)) bad.push(`the page's specs say ${v}`); }
  }
  const strip = /Real size, locked: ([\d.]+) × ([\d.]+) × ([\d.]+) cm/.exec(fs.existsSync(`${SITE}/banners/${p.id}.html`) ? fs.readFileSync(`${SITE}/banners/${p.id}.html`, "utf8") : "");
  if (!strip) bad.push("no size on the strip under Apple's AR view (make_banners.mjs)");
  else if (strip.slice(1).some((x, i) => Math.abs(x * 10 - want[i]) > 0.05)) bad.push(`the strip under Apple's AR view says ${strip.slice(1).join(" × ")} cm (make_banners.mjs)`);
  rows.push({ p, want, is, off, all: M(all), low: all[0][1] * 1000, out, bad, notes });
}
if (!args.includes("--no-apple")) {
  const jobs = rows.flatMap((r) => r.p.finishes.flatMap((f) => [f.usdz, ...(r.p.placement === "wall" ? [] : [f.usdz.replace(/\.usdz$/, "-free.usdz")])]).map((f) => [r, f]));
  let k = 0, worst = 0;
  await Promise.all([...Array(5)].map(async () => { while (k < jobs.length) {
    const [r, f] = jobs[k++], s = await apple(f), name = path.basename(f);
    r.apple = (r.apple || 0) + 1;
    if (!s) { r.bad.push(`${name}: Apple's engine gives no size`); continue; }
    const d = [0, 1, 2].map((i) => Math.abs(s[i] - r.all[i])); worst = Math.max(worst, ...d);
    if (d.some((x) => x > 1.5) || Math.abs(s[3] - r.low) > 1.5) r.bad.push(`${name}: ${f1(s.slice(0, 3))} mm in Apple's engine, the GLB ${f1(r.all)} mm, lowest point ${s[3].toFixed(1)}`);
  } }));
  console.log(`${jobs.length} iPhone files placed by Apple's engine: at most ${worst.toFixed(1)} mm from the GLB`);
}
for (const r of rows) if (r.bad.length || ids.length) console.log(`${r.bad.length ? "FAIL" : "ok  "} ${r.p.id}: published ${f1(r.want)} mm, model ${f1(r.is)} mm${r.out.length ? ` without ${r.out.slice(0, 6).join(", ")}` : ""}${r.bad.length ? `: ${r.bad.join("; ")}` : ""}${r.notes.length ? ` (${r.notes.join("; ")})` : ""}`);
if (json) fs.writeFileSync(json, JSON.stringify(rows.map((r) => ({ id: r.p.id, model: r.p.model, category: r.p.category, placement: r.p.placement, published: r.want, measured: r.is, whole: r.all, sticksOut: r.out, notes: r.notes, bad: r.bad })), null, 1));
const most = (k) => Math.max(...rows.map((r) => Math.abs(r.off[k]))), failed = rows.filter((r) => r.bad.length).length;
console.log(`${rows.length} products, ${failed} failed; the model's furthest from its published size: W ${most(0).toFixed(1)}, H ${most(1).toFixed(1)}, D ${most(2).toFixed(1)} mm`);
process.exit(failed ? 1 : 0);
