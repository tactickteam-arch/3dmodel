// Every sliding part (trays, drawers, ice makers) clears the doors it needs open, all the way out.
//
// A part that slides out (products.json `slide`) with a door open (`needs`) must not pass through that door's bins,
// lips, ends or panels at any point of its way: the page, the room, the headsets and Quick Look all show it sliding out
// in front of the open door. parts_motion.mjs only counts points deep inside closed volumes, so a 4 mm bin wall or lip
// crossing a crisper's side was never caught; this check is for exactly that.
//
// How: the doors it needs are posed open at their entry angles (closed rotation x axis-angle, as xr.js and showroom.js);
// every mesh under them is one piece, taken as its own box in its own frame (1 mm inset, so pieces that only touch
// don't count). The sliding part's surfaces are sampled every 3 mm (its food, `stock`, left out, as the page opens
// empty) and moved along the slide in 10 % steps; any sample inside any piece at any step fails the part. The door's own
// food is left out too (it only shows after "Fill the fridge"); WITH_STOCK=1 counts it.
//
// usage: node pipeline/scripts/slide_clear.mjs [ids...]   (every product on show without ids; exit 1 on a clash)
//        GLB=<file> ENTRY=<products.json-like file>        check one id against another GLB / entry (while fixing)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const req = createRequire(`${SITE}/pipeline/build3d/package.json`);
const { NodeIO } = await import(req.resolve("@gltf-transform/core"));
const { ALL_EXTENSIONS } = await import(req.resolve("@gltf-transform/extensions"));
const THREE = await import(req.resolve("three"));

const STEP = 0.003, INSET = 0.001, STEPS = 10;
const AX = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
const world = (n) => new THREE.Matrix4().fromArray(n.getWorldMatrix());
const under = (n, fn) => { fn(n); for (const c of n.listChildren()) under(c, fn); };
const stocky = (n) => { for (let p = n; p; p = p.getParentNode?.() || null) if (p.getExtras()?.stock) return true; return false; };

export async function slideClear({ entry, glbFile, doc = null, withStock = !!process.env.WITH_STOCK }) {
  const slides = (entry.parts || []).filter((q) => q.slide && q.needs);
  if (!slides.length) return [];
  doc ||= await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(glbFile);
  const nodes = doc.getRoot().listNodes(), byName = (n) => nodes.find((x) => x.getName() === n);
  const out = [];
  for (const sp of slides) {
    const needs = [].concat(sp.needs).map((k) => entry.parts.find((q) => q.key === k)).filter((q) => q && q.axis && byName(q.node));
    const sn = byName(sp.node);
    const head = `${sp.key} (${sp.node}, slide ${JSON.stringify(sp.slide)} m, with ${[].concat(sp.needs).join(" + ")} open at ${needs.map((d) => `${d.angle}°`).join(" / ")})`;
    if (!sn) { out.push({ part: sp.key, ok: false, detail: `${head}: node not in the GLB` }); continue; }
    if (!needs.length) { out.push({ part: sp.key, ok: true, detail: `${head}: needs no door that turns` }); continue; }
    const v = new THREE.Vector3();
    const saved = needs.map((d) => { const dn = byName(d.node), q0 = dn.getRotation(); dn.setRotation(new THREE.Quaternion(...q0).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...AX[d.axis]), d.angle * Math.PI / 180)).toArray()); return [dn, q0]; });
    try {
      const pieces = [];
      for (const d of needs) under(byName(d.node), (n) => {
        const m = n.getMesh(); if (!m || (!withStock && stocky(n))) return;
        const b = new THREE.Box3(), W = world(n), wb = new THREE.Box3();
        for (const pr of m.listPrimitives()) { const a = pr.getAttribute("POSITION"); for (let i = 0; i < a.getCount(); i++) { v.fromArray(a.getElement(i, [])); b.expandByPoint(v); wb.expandByPoint(v.clone().applyMatrix4(W)); } }
        b.expandByScalar(-INSET); if (b.isEmpty()) return;
        pieces.push({ name: n.getName(), lo: b.min.toArray(), hi: b.max.toArray(), inv: W.clone().invert().elements, wlo: wb.min.toArray(), whi: wb.max.toArray() });
      });
      const xs = [], names = [], nameIx = [];
      under(sn, (n) => {
        const m = n.getMesh(); if (!m || stocky(n)) return;
        const W = world(n), ni = names.push(n.getName()) - 1;
        for (const pr of m.listPrimitives()) {
          const a = pr.getAttribute("POSITION"), ix = pr.getIndices(), V = (i) => new THREE.Vector3(...a.getElement(i, [])).applyMatrix4(W);
          const cnt = ix ? ix.getCount() : a.getCount(), at = (k) => (ix ? ix.getScalar(k) : k);
          for (let k = 0; k + 2 < cnt; k += 3) {
            const A = V(at(k)), B = V(at(k + 1)), C = V(at(k + 2)), N = Math.max(1, Math.ceil(Math.max(A.distanceTo(B), A.distanceTo(C), B.distanceTo(C)) / STEP));
            for (let i = 0; i <= N; i++) for (let j = 0; j <= N - i; j++) { const u = i / N, w = j / N, o = 1 - u - w; xs.push(A.x * o + B.x * u + C.x * w, A.y * o + B.y * u + C.y * w, A.z * o + B.z * u + C.z * w); nameIx.push(ni); }
          }
        }
      });
      const X = Float64Array.from(xs), NP = nameIx.length, PN = sn.getParentNode?.() || null;
      const sv = new THREE.Vector3(...sp.slide), s = sv.clone().transformDirection(PN ? world(PN) : new THREE.Matrix4()).multiplyScalar(sv.length());
      let worst = { n: 0 }; const hits = new Map();
      for (let step = 1; step <= STEPS; step++) {
        const t = step / STEPS, ox = s.x * t, oy = s.y * t, oz = s.z * t;
        for (const pc of pieces) {
          const [l0, l1, l2] = pc.wlo, [h0, h1, h2] = pc.whi, e = pc.inv; let n = 0, first = -1;
          for (let i = 0; i < NP; i++) {
            const x = X[3 * i] + ox, y = X[3 * i + 1] + oy, z = X[3 * i + 2] + oz;
            if (x < l0 || x > h0 || y < l1 || y > h1 || z < l2 || z > h2) continue;
            const lx = e[0] * x + e[4] * y + e[8] * z + e[12], ly = e[1] * x + e[5] * y + e[9] * z + e[13], lz = e[2] * x + e[6] * y + e[10] * z + e[14];
            if (lx > pc.lo[0] && lx < pc.hi[0] && ly > pc.lo[1] && ly < pc.hi[1] && lz > pc.lo[2] && lz < pc.hi[2]) { n++; if (first < 0) first = nameIx[i]; }
          }
          if (n) { const k = `${names[first]} through ${pc.name}`; const h = hits.get(k); if (!h || n > h.n) hits.set(k, { n, t: step * 10 }); }
          if (n > worst.n) worst = { n, t: step * 10 };
        }
      }
      const list = [...hits].sort((a, b) => b[1].n - a[1].n);
      out.push({ part: sp.key, ok: !list.length, numbers: { worst: worst.n, at: worst.t, samples: NP, pieces: pieces.length },
        detail: list.length ? `${head}: goes through the open door: ${list.slice(0, 4).map(([k, h]) => `${k} (${h.n} points at ${h.t}% out)`).join("; ")}${list.length > 4 ? `; ${list.length - 4} more` : ""}`
          : `${head}: clears the open door all the way out (${NP} points, ${pieces.length} door pieces)` });
    } finally { for (const [dn, q0] of saved) dn.setRotation(q0); }
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const ids = process.argv.slice(2);
  const cat = JSON.parse(fs.readFileSync(process.env.ENTRY || `${SITE}/products.json`, "utf8")).products;
  const list = ids.length ? ids.map((id) => cat.find((p) => p.id === id) || (() => { throw new Error(`${id} not found`); })()) : cat.filter((p) => !p.hidden);
  let bad = 0, n = 0;
  for (const p of list) {
    const res = await slideClear({ entry: p, glbFile: process.env.GLB || `${SITE}/models/${p.id}.glb` });
    for (const r of res) { n++; if (!r.ok) bad++; if (!r.ok || ids.length) console.log(`${r.ok ? "PASS" : "FAIL"} ${p.id} ${r.detail}`); }
  }
  console.log(`${n} sliding parts, ${bad} go through an open door`);
  process.exit(bad ? 1 : 0);
}
