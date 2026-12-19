// Godrej Eon Velvet WTEON VLVT 80 5.0 FDTS MTBK, 8 kg top-load washing machine with an inbuilt heater, Metallic Black.
// Built to the size on Sangeetha's listing 21364, 102 x 54 x 56.5 cm (H x W x D; Godrej's page gives no size), and to
// Godrej's own gallery for this code (918 x 1028 px renders): the straight front photo gives every height and width
// (0.675 px/mm, it is taken level: the cabinet's sides stay 364 px apart all the way down), the back photo the back, the
// cord and the outlets, the panel close-up the rear control panel's print (redrawn sharp by tex_godrej_vlvt80.py), the
// 3/4, high-front and lid-open photos the top cover's shoulders, the curved lid with its chrome garnish and the side
// grips, the drum photo the tub ring, drum, pulsator and the Magic Lint Filter, the detergent photo the flip-lid drawer.
// Godrej gives no side view or drawing: the lid's curve, the panel's slope and everything inside are read off the
// photos and fitted to the published size, ESTIMATED (private/research/godrej_vlvt80/NOTES.md).
// The category's builder this is copied from is make_godrej_rhn10.mjs (the same family's rear-panel top loader).
// usage: node make_godrej_vlvt80.mjs <entry.json> <tex dir> <out.glb>
import { THREE, mat, mesh, group, flipV, inward, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";
import { uvDecals } from "./decal_curved.mjs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsClearcoat } from "@gltf-transform/extensions";
import fs from "node:fs";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "godrej-wteon-vlvt-80-5-0-fdts-mtbk";
const T = `${TEX}/godrej_vlvt80`;

// ── size (metres); z runs front (+) to back (-), xf is the distance from the front edge ──
const W = 0.54, D = 0.565, H = 1.02;
const zF = D / 2, zB = -D / 2;
const xz = (xf) => zF - xf;
const FOOT = 0.038, BT = 0.820;                // the feet's height (the cabinet's underside), the grey cabinet's top seam
const R = 0.012;                               // the cabinet's rounded vertical corners
const CAP = 0.874;                             // the black top cover's front band: its top edge (front photo row 266)
// the band: rings from the seam up to CAP, pulled in at the front (its rounded nose) and a little at the sides
const COVER = [[BT, 0, 0], [0.838, 0.001, 0.0005], [0.852, 0.003, 0.0015], [0.863, 0.007, 0.003], [0.870, 0.011, 0.005], [CAP, 0.016, 0.007]];
// the lid: from 20 mm behind the front to its hinge at 445 mm; its top curves up from the band (879 mm) to the chrome
// garnish's line (930 mm at 62 mm back, front photo row 230), then rises gently to 953 mm at the hinge
const LF = 0.020, LB = 0.445;
function lidTop(xf) {
  if (xf <= 0.062) { const t = Math.min(1, Math.max(0, (0.062 - xf) / 0.042)); return 0.8795 + 0.0505 * Math.sqrt(1 - t * t); }
  return 0.930 + (Math.min(xf, LB) - 0.062) * (0.953 - 0.930) / (LB - 0.062);
}
// the top's half-width where the lid meets the cover's shoulders: 494 mm across at the front, 452 at the hinge
const hw = (xf) => 0.247 + (Math.min(Math.max(xf, LF), LB) - LF) * (0.226 - 0.247) / (LB - LF);
// the rear control panel: its glass slopes up at 30.6 deg from the trim at its front edge (959 mm, front photo row 211)
// to the 1020 mm top
const panelY = (xf) => Math.min(H, 0.957 + (xf - 0.448) * 0.590);
// the lid's half-width in plan: 1.5 mm inside the shoulders, its front corners rounded 30 mm (the shoulders follow it)
const RF = 0.03;
const lidHalf = (xf) => {
  const h = hw(xf) - 0.0015, d = LF + RF - Math.max(xf, LF);
  return d > 0 ? h - RF + Math.sqrt(Math.max(0, RF * RF - d * d)) : h;
};
const topAt = (xf) => (xf <= LB ? lidTop(xf) + 0.0005 : panelY(xf));
const GL = { x: 0.2215, f0: 0.450, f1: 0.553 };   // the panel glass, 443 mm across
// the opening under the lid, the tub ring and drum under it
const OPEN = { x: 0.212, f0: 0.060, f1: 0.425, r: 0.04 };
const RC = 0.2425, zc = xz(RC);
const RING_O = 0.200, DECK_R = 0.190, DECK = CAP - 0.022, SHELF = CAP - 0.050, WELL_BOT = CAP - 0.060;
const drumR = 0.18, drumTop = SHELF - 0.005, drumFloor = 0.42;
const PIV = [0.953, LB];                       // the lid's hinge: height, distance from the front
const FLAP = { x: 0.142, f0: 0.348, f1: 0.421, y: 0.9055 };   // the detergent drawer's flip lid (hinged at its back edge)

// ── materials ──
// Metallic Black: Godrej's renders read sRGB 77-81 on the evenly lit front, 85-95 on the lit 3/4 sides
const bodyM = mat("Body", 0x464445, { metal: 0.38, rough: 0.42 });
const backM = mat("Back", 0xffffff, { metal: 0.2, rough: 0.55 });
const backTopM = mat("BackTop", 0xffffff, { metal: 0.2, rough: 0.55 });
const coverM = mat("Cover", 0x1e1e20, { metal: 0.3, rough: 0.32 });        // the black top cover (gloss plastic)
const plinthM = mat("Plinth", 0x1b1b1c, { rough: 0.8 });
const footM = mat("Foot", 0x151516, { rough: 0.85 });
const gripM = mat("Grip", 0x252526, { rough: 0.6 });
const fritM = mat("LidFrit", 0x08080a, { rough: 0.08 });                  // the lid glass's black printed border
const windowM = mat("LidWindow", 0x16171a, { rough: 0.06, opacity: 0.93, side: THREE.DoubleSide });   // tinted toughened glass
const lidSideM = mat("LidEdge", 0x141415, { rough: 0.3 });
const lidUnderM = mat("LidFrame", 0x19191a, { rough: 0.5 });
const chromeM = mat("Chrome", 0xc6c8cb, { metal: 1, rough: 0.18 });
const panelM = mat("PanelGlass", 0xffffff, { rough: 0.08 });
const glassEdgeM = mat("GlassEdge", 0x101112, { rough: 0.1 });
const wellM = mat("Well", 0x1d1d1f, { rough: 0.6 });
const ringM = mat("TubRing", 0xeceeef, { rough: 0.38 });
const drumM = mat("Drum", 0xffffff, { metal: 0.45, rough: 0.35 });
const drumFloorM = mat("DrumFloor", 0xc9cacb, { metal: 0.3, rough: 0.4 });
const pulsM = mat("Pulsator", 0xffffff, { metal: 0.15, rough: 0.38 });
const capM = mat("PulsatorCap", 0x9fa4e0, { rough: 0.35 });
const filterM = mat("LintFilter", 0xffffff, { rough: 0.5 });
const filterSideM = mat("LintFilterSide", 0xd6d7db, { rough: 0.5 });
const boxM = mat("DetergentBox", 0x1c1c1e, { rough: 0.45 });
const boxCapM = mat("DetergentCap", 0x3a3b3d, { rough: 0.5 });
const capTextM = mat("CapPrint", 0xffffff, { rough: 0.5, opacity: 0.999 });
const flapM = mat("ClearPlastic", 0xc3d0da, { rough: 0.12, opacity: 0.5, side: THREE.DoubleSide });
const cordM = mat("Cord", 0x18181a, { rough: 0.55 });
const plugM = mat("PlugBody", 0x1c1c1e, { rough: 0.5 });
const inletM = mat("Inlet", 0x2a2a2c, { rough: 0.5 });
const brassM = mat("Brass", 0xc9a24a, { metal: 0.85, rough: 0.35 });
const drainM = mat("Drain", 0xe6e6e4, { rough: 0.5 });

// ── geometry helpers (from make_godrej_rhn10.mjs) ──
// a rounded rectangle in plan, [x, z] points running counter-clockwise (x right, z toward the front)
function rrect(x0, x1, z0, z1, [rFR, rFL, rBL, rBR], seg = 8) {
  const pts = [];
  const arc = (cx, cz, r, a0) => {
    if (r <= 0) { pts.push([cx, cz]); return; }
    for (let i = 0; i <= seg; i++) { const a = a0 + (i / seg) * Math.PI / 2; pts.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); }
  };
  arc(x1 - rFR, z1 - rFR, rFR, 0);
  arc(x0 + rFL, z1 - rFL, rFL, Math.PI / 2);
  arc(x0 + rBL, z0 + rBL, rBL, Math.PI);
  arc(x1 - rBR, z0 + rBR, rBR, 1.5 * Math.PI);
  return pts;
}
// a surface that bends only front to back, built in bands across: between xf = f0 and f1, from outer(xf) = [xl, xr]
// minus hole(xf) (null where there is none), at height y(xf); faces up (or down with down = true)
function bandSurface(name, outer, hole, f0, f1, y, m, { step = 0.004, down = false, keep = "outside", uv = null } = {}) {
  const tris = [];
  const F = []; for (let f = f0; f < f1 - 1e-9; f += step) F.push(f); F.push(f1);
  for (let i = 0; i < F.length - 1; i++) {
    const a = F[i], b = F[i + 1];
    const oa = outer(a), ob = outer(b);
    if (!oa || !ob) continue;
    const ha = hole ? hole(a) : null, hb = hole ? hole(b) : null;
    const quad = (xa0, xa1, xb0, xb1) => {
      const P = (x, f) => [x, y(f), xz(f)];
      tris.push([P(xa0, a), P(xb0, b), P(xa1, a)], [P(xa1, a), P(xb0, b), P(xb1, b)]);
    };
    if (keep === "inside") { if (ha && hb) quad(ha[0], ha[1], hb[0], hb[1]); continue; }
    if (ha && hb) { quad(oa[0], ha[0], ob[0], hb[0]); quad(ha[1], oa[1], hb[1], ob[1]); }
    else quad(oa[0], oa[1], ob[0], ob[1]);
  }
  return triMesh(name, tris, m, () => new THREE.Vector3(0, down ? -1 : 1, 0), uv || ((p) => [p[0], -p[2]]));
}
const area = (p) => p.reduce((s, [x, z], i) => { const [x2, z2] = p[(i + 1) % p.length]; return s + x * z2 - x2 * z; }, 0) / 2;
const yAt = (y, x, z) => (typeof y === "function" ? y(x, z) : y);

// A slab between two heights (numbers or functions of x, z) over a plan outline with holes: top, walls and underside,
// each with its own material (null leaves that face out). Top UVs from uvTop(x, z) (default: metres).
function prism(name, outline, holes, y0, y1, { top = null, side = null, bottom = null, uvTop = null } = {}) {
  const out = [];
  const add = (pos, nor, uv, m, suffix) => {
    if (!m || !pos.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    out.push([g, m, suffix]);
  };
  const contour = area(outline) > 0 ? outline : [...outline].reverse();
  const hs = holes.map((h) => (area(h) > 0 ? [...h].reverse() : h));
  const all = [contour, ...hs].flat();
  const tris = THREE.ShapeUtils.triangulateShape(contour.map(([x, z]) => new THREE.Vector2(x, z)), hs.map((h) => h.map(([x, z]) => new THREE.Vector2(x, z))));
  for (const [face, m, up, suffix] of [[y1, top, 1, ""], [y0, bottom, -1, "Under"]]) {
    if (!m) continue;
    const pos = [], nor = [], uv = [];
    for (const t of tris) {
      const P = t.map((k) => all[k]);
      const V = P.map(([x, z]) => new THREE.Vector3(x, yAt(face, x, z), z));
      const n = new THREE.Vector3().subVectors(V[1], V[0]).cross(new THREE.Vector3().subVectors(V[2], V[0])).normalize();
      const order = n.y * up > 0 ? [0, 1, 2] : [0, 2, 1];
      if (n.y * up < 0) n.negate();
      for (const k of order) {
        pos.push(V[k].x, V[k].y, V[k].z); nor.push(n.x, n.y, n.z);
        uv.push(...(uvTop && up > 0 ? uvTop(V[k].x, V[k].z) : [V[k].x, -V[k].z]));
      }
    }
    add(pos, nor, uv, m, suffix);
  }
  if (side) {
    const pos = [], nor = [], uv = [];
    for (const loop of [contour, ...hs]) {
      const n = loop.length;
      const en = loop.map(([xa, za], i) => { const [xb, zb] = loop[(i + 1) % n]; const L = Math.hypot(xb - xa, zb - za) || 1; return [(zb - za) / L, -(xb - xa) / L]; });
      const pn = en.map((b, i) => { const a = en[(i - 1 + n) % n]; return a[0] * b[0] + a[1] * b[1] > 0.7 ? new THREE.Vector3(a[0] + b[0], 0, a[1] + b[1]).normalize() : null; });
      let s = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const [xa, za] = loop[i], [xb, zb] = loop[j];
        const L = Math.hypot(xb - xa, zb - za);
        const e = new THREE.Vector3(en[i][0], 0, en[i][1]);
        const nA = pn[i] || e, nB = pn[j] || e;
        const A0 = [xa, yAt(y0, xa, za), za], A1 = [xa, yAt(y1, xa, za), za], B0 = [xb, yAt(y0, xb, zb), zb], B1 = [xb, yAt(y1, xb, zb), zb];
        const fn = new THREE.Vector3(...B0).sub(new THREE.Vector3(...A0)).cross(new THREE.Vector3(...A1).sub(new THREE.Vector3(...A0)));
        const quad = fn.dot(e) < 0 ? [[A0, nA, s], [A1, nA, s], [B0, nB, s + L], [B0, nB, s + L], [A1, nA, s], [B1, nB, s + L]]
          : [[A0, nA, s], [B0, nB, s + L], [A1, nA, s], [A1, nA, s], [B0, nB, s + L], [B1, nB, s + L]];
        for (const [p, nn, u] of quad) { pos.push(...p); nor.push(nn.x, nn.y, nn.z); uv.push(u, p[1]); }
        s += L;
      }
    }
    add(pos, nor, uv, side, "Side");
  }
  return out.map(([g, m, suffix]) => mesh(name + suffix, g, m));
}
function flipTris(g) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i += 3) for (const a of [p, uv]) {
    const t = [a.getX(i + 1), a.getY(i + 1), a.itemSize > 2 ? a.getZ(i + 1) : 0];
    if (a.itemSize > 2) { a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2)); a.setXYZ(i + 2, ...t); }
    else { a.setXY(i + 1, a.getX(i + 2), a.getY(i + 2)); a.setXY(i + 2, t[0], t[1]); }
  }
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
}
// a triangle list -> mesh, each triangle wound so its face normal points along `want(p)` (a vector function)
function triMesh(name, tris, m, want, uvOf = (p) => [p[0], p[1]]) {
  const pos = [], uv = [];
  for (const [a, b, c] of tris) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), C = new THREE.Vector3(...c);
    const n = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(C, A));
    const mid = A.clone().add(B).add(C).multiplyScalar(1 / 3);
    const ord = n.dot(want(mid)) >= 0 ? [a, b, c] : [a, c, b];
    for (const p of ord) { pos.push(...p); uv.push(...uvOf(p)); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return mesh(name, g, m);
}
// a ring strip round a circle (centre cx, cz) out to a plan outline, at height y, facing up
function ringToOutline(name, cx, cz, r, outline, y, m, seg = 128) {
  const hit = (dx, dz) => {
    let best = Infinity;
    for (let i = 0; i < outline.length; i++) {
      const [x1, z1] = outline[i], [x2, z2] = outline[(i + 1) % outline.length];
      const ex = x2 - x1, ez = z2 - z1, den = dx * ez - dz * ex;
      if (Math.abs(den) < 1e-12) continue;
      const t = ((x1 - cx) * ez - (z1 - cz) * ex) / den, s = ((x1 - cx) * dz - (z1 - cz) * dx) / den;
      if (t > 0 && s >= 0 && s <= 1) best = Math.min(best, t);
    }
    return best;
  };
  const tris = [];
  const P = [];
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
    const ro = hit(dx, dz), ri = Math.min(r, ro);
    P.push([[cx + dx * ri, y, cz + dz * ri], [cx + dx * ro, y, cz + dz * ro]]);
  }
  for (let i = 0; i < seg; i++) { const [a0, a1] = P[i], [b0, b1] = P[i + 1]; tris.push([a0, b0, a1], [a1, b0, b1]); }
  return triMesh(name, tris, m, () => new THREE.Vector3(0, 1, 0), (p) => [p[0], -p[2]]);
}
const latheM = (name, prof, m, cx, cz, seg = 96) => mesh(name, new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg), m, cx, 0, cz);
const addAll = (parent, ms) => { for (const m of [ms].flat()) parent.add(m); };

const root = group("GodrejVLVT80");
const cab = group("Cabinet");
root.add(cab);

// ── base: four feet under the cabinet (front photo: 46 mm round, 38 mm tall, centres 231 mm either side) ──
for (const sx of [-1, 1]) for (const z of [0.236, -0.236]) cab.add(mesh("Foot", new THREE.CylinderGeometry(0.021, 0.023, FOOT + 0.002, 20), footM, sx * 0.231, (FOOT + 0.002) / 2, z));
addAll(cab, prism("Plinth", rrect(-W / 2 + 0.01, W / 2 - 0.01, zB + 0.01, zF - 0.012, [0.012, 0.012, 0.012, 0.012]), [], FOOT - 0.006, FOOT + 0.004, { side: plinthM, bottom: plinthM }));

// ── the cabinet: plain painted front and sides with rounded corners, the back from Godrej's back photo ──
{
  const y0 = FOOT, bh = BT - y0, yc = (y0 + BT) / 2;
  cab.add(mesh("Front", new THREE.PlaneGeometry(W - 2 * R, bh), bodyM, 0, yc, zF));
  const bk = mesh("Back", flipV(new THREE.PlaneGeometry(W - 2 * R, bh)), backM, 0, yc, zB);
  bk.rotation.y = Math.PI; cab.add(bk);
  for (const sx of [1, -1]) {
    const s = mesh(sx > 0 ? "SideR" : "SideL", new THREE.PlaneGeometry(D - 2 * R, bh), bodyM, sx * W / 2, yc, 0);
    s.rotation.y = sx * Math.PI / 2; cab.add(s);
  }
  for (const [x, z, a] of [[W / 2 - R, zF - R, 0], [-W / 2 + R, zF - R, 1.5 * Math.PI], [-W / 2 + R, zB + R, Math.PI], [W / 2 - R, zB + R, 0.5 * Math.PI]])
    cab.add(mesh("Corner", new THREE.CylinderGeometry(R, R, bh, 6, 1, true, a, Math.PI / 2), bodyM, x, yc, z));
  addAll(cab, prism("Underside", rrect(-W / 2, W / 2, zB, zF, [R, R, R, R]), [], y0, y0, { bottom: plinthM }));
  // the side grips: a dark pocket in a raised rim, 95 x 28 mm, 545 mm up; the left one 110 mm behind the front, the
  // right one 470 mm (the 3/4 and lid-open photos show them so)
  for (const [sx, xf] of [[-1, 0.11], [1, 0.47]]) {
    const g = group(sx > 0 ? "GripR" : "GripL", sx * W / 2, 0.545, xz(xf));
    g.rotation.y = sx * Math.PI / 2;
    const outer = rrect(-0.0475, 0.0475, -0.014, 0.014, [0.014, 0.014, 0.014, 0.014], 6).map(([x, y]) => [x, -y]);
    const inner = rrect(-0.0435, 0.0435, -0.010, 0.010, [0.010, 0.010, 0.010, 0.010], 6).map(([x, y]) => [x, -y]);
    // drawn in the (x, y) plane facing +z, then turned to face out of the side
    const rim = prism("GripRim", outer, [inner], 0, 0.0015, { top: bodyM, side: bodyM });
    const pocket = prism("GripPocket", inner, [], 0, 0.0009, { top: gripM });
    for (const m of [...rim, ...pocket]) { m.geometry.rotateX(Math.PI / 2); m.geometry.rotateZ(Math.PI); g.add(m); }
    cab.add(g);
  }
}

// ── the black top cover: its band (a loft of rounded rings), the deck round the opening, the shoulders up to the lid
//    and the panel, the panel housing's top and the rear face ──
const coverTopOutline = (() => { const [, f, s] = COVER[COVER.length - 1]; return rrect(-W / 2 + s, W / 2 - s, zB, zF - f, [R, R, R, R], 6); })();
const opening = rrect(-OPEN.x, OPEN.x, xz(OPEN.f1), xz(OPEN.f0), [OPEN.r, OPEN.r, OPEN.r, OPEN.r]);
{
  const rings = COVER.map(([y, f, s]) => rrect(-W / 2 + s, W / 2 - s, zB, zF - f, [R, R, R, R], 6).map(([x, z]) => [x, y, z]));
  const n = rings[0].length, pos = [], idx = [];
  for (const r of rings) for (const p of r) pos.push(...p);
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) {
    const a = k * n + i, b = k * n + ((i + 1) % n), c = a + n, d = b + n;
    idx.push(a, b, c, c, b, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const p0 = new THREE.Vector3().fromArray(pos, 0), nrm = new THREE.Vector3().fromBufferAttribute(g.attributes.normal, 0);
  if (nrm.dot(new THREE.Vector3(p0.x, 0, p0.z)) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); g.computeVertexNormals(); }
  const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push(pos[i], pos[i + 1]);
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  cab.add(mesh("CoverBand", g, coverM));
  // the deck at the band's top, open over the well
  addAll(cab, prism("CoverDeck", coverTopOutline, [opening], CAP, CAP, { top: coverM }));
  // the shoulders: from the band's top edge (x = +-0.263) up and in to the lid's edge, then the panel's, front to back
  // the band's top outline at each xf (its front corners are rounded R): the shoulders' outer edge sits on it
  const [, fC, sC] = COVER[COVER.length - 1];
  const xo = (xf) => { const d = Math.max(fC + R - xf, xf - (D - R)); return W / 2 - sC - R + (d > 0 ? Math.sqrt(Math.max(0, R * R - d * d)) : R); };
  const F0 = [0.016, LF, LB, D];
  for (let xf = 0.016; xf < 0.03; xf += 0.002) F0.push(xf);
  for (let xf = D - R; xf < D; xf += 0.002) F0.push(xf);
  for (let xf = LF; xf < LF + RF; xf += 0.0025) F0.push(xf);
  for (let xf = 0.02; xf < D; xf += 0.005) F0.push(xf);
  const F = [...new Set(F0.map((v) => +v.toFixed(5)))].sort((a, b) => a - b);
  const at = (xf) => [xf > LB ? GL.x + 0.0045 : lidHalf(xf) + 0.0015, topAt(xf)];
  for (const sx of [-1, 1]) {
    const tris = [];
    for (let i = 0; i < F.length - 1; i++) {
      const [h0, y0] = at(F[i]), [h1, y1] = at(F[i + 1]);
      const A = [sx * xo(F[i]), CAP, xz(F[i])], B = [sx * h0, y0, xz(F[i])], C = [sx * xo(F[i + 1]), CAP, xz(F[i + 1])], Dd = [sx * h1, y1, xz(F[i + 1])];
      tris.push([A, B, C], [C, B, Dd]);
    }
    cab.add(triMesh(sx > 0 ? "ShoulderR" : "ShoulderL", tris, coverM, () => new THREE.Vector3(sx, 1, 0)));
    // its front end, a 6 mm sliver over the band's corner, closed
    const [hE, yE] = at(F[0]);
    cab.add(triMesh("ShoulderEnd", [[[sx * xo(F[0]), CAP, xz(F[0])], [sx * hE, yE, xz(F[0])], [sx * hE, CAP, xz(F[0])]]], coverM, () => new THREE.Vector3(0, 0, 1)));
    // its inner wall beside the lid, down into the well (seen with the lid open)
    const wall = [];
    for (let i = 0; i < F.length - 1 && F[i] < LB; i++) {
      const f0 = Math.max(F[i], LF), f1 = Math.min(F[i + 1], LB);
      if (f1 <= f0) continue;
      const h0 = lidHalf(f0) + 0.0015, h1 = lidHalf(f1) + 0.0015;
      const A = [sx * h0, WELL_BOT, xz(f0)], B = [sx * h0, topAt(f0), xz(f0)], C = [sx * h1, WELL_BOT, xz(f1)], Dd = [sx * h1, topAt(f1), xz(f1)];
      wall.push([A, B, C], [C, B, Dd]);
    }
    cab.add(triMesh("ShoulderWall", wall, coverM, () => new THREE.Vector3(-sx, 0, 0)));
  }
  // the front end of the shoulders (a sliver at the band's corner) is closed by the lid's lip; the housing's front face
  // over the well's back wall, seen with the lid open
  const hf = hw(LB);
  cab.add(triMesh("HousingFront", [[[-hf, WELL_BOT, xz(LB)], [hf, WELL_BOT, xz(LB)], [-hf, panelY(LB), xz(LB)]], [[hf, WELL_BOT, xz(LB)], [hf, panelY(LB), xz(LB)], [-hf, panelY(LB), xz(LB)]]], coverM, () => new THREE.Vector3(0, 0, 1)));
  // the housing's top round the panel glass, the chrome trim at the glass's front edge
  const housing = rrect(-hf, hf, zB, xz(LB), [0, 0, 0, 0], 6);
  const glassPlan = rrect(-GL.x, GL.x, xz(GL.f1), xz(GL.f0), [0.003, 0.003, 0.03, 0.03], 8);
  const pY = (x, z) => panelY(zF - z);
  addAll(cab, prism("HousingTop", housing, [glassPlan], pY, pY, { top: coverM }));
  addAll(cab, prism("PanelTrim", rrect(-GL.x, GL.x, xz(GL.f0 - 0.0005), xz(LB + 0.0005), [0, 0, 0, 0]), [], (x, z) => pY(x, z) + 0.0004, (x, z) => pY(x, z) + 0.0012, { top: chromeM, side: chromeM }));
  addAll(cab, prism("PanelEdge", glassPlan, [], (x, z) => pY(x, z) - 0.002, (x, z) => pY(x, z) + 0.0006, { side: glassEdgeM }));
  // the rear face of the shoulders and housing over the band's back: the black plate from the back photo
  const back = [[-W / 2, BT], [W / 2, BT], [xo(D), CAP], [GL.x + 0.0045, H], [-(GL.x + 0.0045), H], [-xo(D), CAP]];
  const tris = [[back[0], back[1], back[2]], [back[0], back[2], back[5]], [back[5], back[2], back[3]], [back[5], back[3], back[4]]].map((t) => t.map(([x, y]) => [x, y, zB - 0.0008]));
  cab.add(triMesh("BackTop", tris, backTopM, () => new THREE.Vector3(0, 0, -1), (p) => [Math.min(1, Math.max(0, (W / 2 - R - p[0]) / (W - 2 * R))), Math.min(1, Math.max(0, (H - p[1]) / (H - BT)))]));
}
// the panel glass's face: its print's 443 mm across, its 120 mm down the slope from the back edge (v = 0 at the image's top)
let panelTex = {};
{
  const glassPlan = rrect(-GL.x, GL.x, xz(GL.f1), xz(GL.f0), [0.003, 0.003, 0.03, 0.03], 8);
  const glass = prism("PanelGlass", glassPlan, [], (x, z) => panelY(zF - z) + 0.0006, (x, z) => panelY(zF - z) + 0.0006, {
    top: panelM, uvTop: (x, z) => [(x + GL.x) / (2 * GL.x), (GL.f1 - (zF - z)) / (GL.f1 - GL.f0)],
  })[0];
  cab.add(glass);
  panelTex = uvDecals(glass, `${T}/decals.json`, (n) => mat(n, 0xffffff, { rough: 0.16, opacity: 0.999 }), { cell: [0.003, 0.004], clip: true });
}

// ── the well, the tub ring, the drum, the pulsator, the lint filter ──
{
  const walls = prism("WellWall", opening, [], WELL_BOT, CAP, { side: wellM })[0];
  flipTris(walls.geometry); walls.name = "WellWall"; cab.add(walls);
  cab.add(ringToOutline("Deck", 0, zc, DECK_R, opening, DECK, wellM));
  cab.add(ringToOutline("DeckShelf", 0, zc, RING_O - 0.001, opening, SHELF, wellM));
  // the white tub ring: a rolled lip (drum photo), under the deck at its outer edge
  cab.add(latheM("TubRing", [[RING_O, SHELF - 0.003], [RING_O, DECK - 0.0005], [0.193, DECK - 0.0003], [0.186, DECK - 0.002], [0.181, DECK - 0.006],
    [0.176, DECK - 0.009], [0.172, DECK - 0.015], [0.172, DECK - 0.022], [0.177, DECK - 0.027], [drumR, drumTop]], ringM, 0, zc));
  const dg = new THREE.CylinderGeometry(drumR, drumR, drumTop - drumFloor, 72, 1, true);
  const duv = dg.attributes.uv, uRep = Math.round((2 * Math.PI * drumR) / 0.07), vRep = (drumTop - drumFloor) / 0.07;
  for (let i = 0; i < duv.count; i++) duv.setXY(i, duv.getX(i) * uRep, (1 - duv.getY(i)) * vRep);
  inward(dg);
  cab.add(mesh("Drum", dg, drumM, 0, (drumTop + drumFloor) / 2, zc));
  const PR = 0.152, TR = PR * 270 / 261;       // the pulsator, and the texture's reach (its crop runs a little past the rim)
  const fl = new THREE.RingGeometry(PR - 0.002, drumR + 0.001, 72, 1);
  fl.rotateX(-Math.PI / 2);
  cab.add(mesh("DrumFloor", fl, drumFloorM, 0, drumFloor, zc));
  const pg = new THREE.LatheGeometry([[PR, drumFloor + 0.001], [0.13, drumFloor + 0.008], [0.09, drumFloor + 0.018], [0.045, drumFloor + 0.026], [0.0, drumFloor + 0.028]].map(([r, y]) => new THREE.Vector2(r, y)), 72);
  const pp = pg.attributes.position, puv = pg.attributes.uv;
  for (let i = 0; i < pp.count; i++) puv.setXY(i, 0.5 + pp.getX(i) / (2 * TR), 0.5 + pp.getZ(i) / (2 * TR));
  cab.add(mesh("Pulsator", pg, pulsM, 0, 0, zc));
  cab.add(mesh("PulsatorHub", new THREE.CylinderGeometry(0.016, 0.018, 0.008, 24), capM, 0, drumFloor + 0.030, zc));
  // Magic Lint Filter: the lavender cartridge on the drum's back wall (drum photo)
  const rr = drumR - 0.0095;
  const f = mesh("LintFilter", flipV(new THREE.BoxGeometry(0.052, 0.15, 0.012)), [filterSideM, filterSideM, filterSideM, filterSideM, filterM, filterSideM], 0, drumTop - 0.11, zc - rr);
  cab.add(f);
}

// ── the detergent drawer: a dark tray hanging at the well's back under the panel, its clear flip lid hinged at the back ──
{
  const x = FLAP.x + 0.003, f0 = FLAP.f0 - 0.003, f1 = FLAP.f1 + 0.001, y0 = 0.858, y1 = FLAP.y - 0.0015;
  const outerB = rrect(-x, x, xz(f1), xz(f0), [0.008, 0.008, 0.002, 0.002], 4);
  const innerB = rrect(-x + 0.003, x - 0.003, xz(f1) + 0.003, xz(f0) - 0.003, [0.006, 0.006, 0.001, 0.001], 4);
  addAll(cab, prism("DetergentBox", outerB, [innerB], y0, y1, { top: boxM, side: boxM, bottom: boxM }));
  addAll(cab, prism("DetergentFloor", innerB, [], y0 + 0.003, y0 + 0.003, { top: boxM }));
  // its divider and the softener cap at its right end (the detergent photo)
  addAll(cab, prism("DetergentDivider", rrect(0.058, 0.061, xz(f1) + 0.003, xz(f0) - 0.003, [0, 0, 0, 0]), [], y0 + 0.003, y1 - 0.004, { top: boxM, side: boxM }));
  addAll(cab, prism("DetergentCap", rrect(0.075, 0.125, xz(f1) + 0.012, xz(f0) - 0.014, [0.004, 0.004, 0.004, 0.004], 3), [], y0 + 0.003, y1 - 0.006, { top: boxCapM, side: boxCapM }));
  // the cap's moulded "DO NOT / OPEN", 0.8 mm over its top (cap_text.png, read from the front)
  const capTop = y1 - 0.006, cx0 = 0.077, cx1 = 0.123, cf0 = f0 + 0.016, cf1 = f1 - 0.014;
  const cg = new THREE.PlaneGeometry(cx1 - cx0, cf1 - cf0);
  cg.rotateX(-Math.PI / 2);
  cab.add(mesh("DetergentCapPrint", cg, capTextM, (cx0 + cx1) / 2, capTop + 0.0008, xz((cf0 + cf1) / 2)));
  // its hanger to the housing's front face
  addAll(cab, prism("DetergentHanger", rrect(-x + 0.02, x - 0.02, xz(LB), xz(f1), [0, 0, 0, 0]), [], y1 - 0.012, y1, { top: boxM, side: boxM, bottom: boxM }));
}
const flap = group("DetergentFlap", 0, FLAP.y, xz(FLAP.f1));
{
  const zr = (xf) => FLAP.f1 - xf;     // flap-local z: from the hinge toward the front
  const plate = rrect(-FLAP.x, FLAP.x, zr(FLAP.f1), zr(FLAP.f0), [0.007, 0.007, 0.002, 0.002], 4);
  addAll(flap, prism("DetergentFlapPlate", plate, [], -0.0015, 0.0015, { top: flapM, side: flapM, bottom: flapM }));
  // its finger tab at the front, in the middle (the drum photo)
  addAll(flap, prism("DetergentFlapTab", rrect(-0.012, 0.012, zr(FLAP.f0) - 0.004, zr(FLAP.f0) + 0.006, [0.003, 0.003, 0, 0], 3), [], -0.0015, 0.0015, { top: boxM, side: boxM, bottom: boxM }));
}
root.add(flap);

// ── the lid: curved tinted glass on a black frame, its black printed border, the chrome garnish across its front ──
const lid = group("Lid", 0, PIV[0], xz(PIV[1]));
let lidTex = {};
{
  // the lid's plan: the trapezoid 1.5 mm inside the shoulders, its front corners rounded 30 mm; the window 34 mm in from
  // its sides, from 85 to 385 mm back, corners 22 mm
  const WR = 0.022, W0 = 0.085, W1 = 0.385;
  const outer = (xf) => (xf < LF - 1e-9 || xf > LB + 1e-9 ? null : [-lidHalf(xf), lidHalf(xf)]);
  const hole = (xf) => {
    if (xf < W0 - 1e-9 || xf > W1 + 1e-9) return null;
    const h = hw(xf) - 0.034;
    const d = Math.max(W0 + WR - xf, xf - (W1 - WR));
    const half = d > 0 ? h - WR + Math.sqrt(Math.max(0, WR * WR - d * d)) : h;
    return [-half, half];
  };
  // the outline as points: down the right side, round the front, up the left (for the side walls)
  const side = []; for (let f = LF; f <= LB + 1e-9; f += 0.004) side.push(f);
  if (side[side.length - 1] < LB) side.push(LB);
  const fine = []; for (let f = LF; f < LF + RF; f += 0.0025) fine.push(f);
  const F = [...new Set([...fine, ...side].map((v) => +v.toFixed(5)))].sort((a, b) => a - b);
  const out = [...F.map((f) => [outer(f)[1], xz(f)]), ...[...F].reverse().map((f) => [outer(f)[0], xz(f)])];
  const WF = []; for (let f = W0; f <= W1 + 1e-9; f += 0.004) WF.push(f);
  for (let f = W0; f < W0 + WR; f += 0.002) WF.push(f);
  for (let f = W1 - WR; f < W1; f += 0.002) WF.push(f);
  const WFs = [...new Set(WF.map((v) => +v.toFixed(5)))].sort((a, b) => a - b);
  const win = [...WFs.map((f) => [hole(f)[1], xz(f)]), ...[...WFs].reverse().map((f) => [hole(f)[0], xz(f)])];
  const lidBotF = (xf) => Math.max(CAP + 0.0005, lidTop(xf) - 0.018);
  const lidBot = (x, z) => lidBotF(zF - z);
  const top = (x, z) => lidTop(zF - z);
  const uvL = (p) => [(p[0] + 0.247) / 0.494, (LB - (zF - p[2])) / 0.425];
  const parts = [
    bandSurface("LidFrit", outer, hole, LF, LB, lidTop, fritM, { uv: uvL }),
    bandSurface("LidWindow", outer, hole, W0, W1, lidTop, windowM, { keep: "inside", step: 0.004, uv: uvL }),
    bandSurface("LidFrameUnder", outer, hole, LF, LB, lidBotF, lidUnderM, { down: true }),
    ...prism("LidBody", out, [win], lidBot, (x, z) => top(x, z) - 0.0008, { side: lidSideM }),
  ];
  const tmp = group("LidTmp");                    // built where it stands, then moved under the hinge
  for (const m of parts) tmp.add(m);
  const winMesh = parts.find((m) => m.name === "LidWindow");
  const lm = {};
  lidTex = uvDecals(winMesh, `${T}/decals_lid.json`, (n) => (lm[n] = mat(n, 0xffffff, { rough: 0.3, opacity: 0.999 })), { cell: [0.004, 0.004], clip: true });
  // the chrome garnish: a 3.6 mm rod half sunk in the glass along the top of the curve, bowed 4 mm toward the front
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const x = -0.2 + 0.4 * i / 40, xf = 0.058 - 0.004 * (1 - (x / 0.2) ** 2);
    pts.push(new THREE.Vector3(x, lidTop(xf) + 0.0006, xz(xf)));
  }
  const gar = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.0018, 8, false);
  tmp.add(mesh("Garnish", gar, chromeM));
  // everything (the decals uvDecals put beside the window included) into the lid group, its pivot at the hinge
  for (const m of [...tmp.children]) {
    tmp.remove(m);
    m.geometry.translate(0, -PIV[0], -xz(PIV[1]));
    lid.add(m);
  }
}
root.add(lid);

// ── the back: the mains cord as the back photo lays it, its plug clipped on the back cover, the inlet, the drain ──
{
  // back photo points (mm): x across (the machine's own +x is on the photo's left), y up from the floor
  const CORD = [[226, 904], [181, 895], [54, 895], [-87, 896], [-197, 895], [-216, 874], [-208, 802], [-197, 683], [-183, 534],
    [-166, 385], [-146, 265], [-115, 176], [-66, 134], [-5, 137], [47, 176], [80, 236], [97, 295], [102, 330]];
  const pts = CORD.map(([x, y]) => new THREE.Vector3(x / 1000, y / 1000, zB - 0.0055));
  cab.add(mesh("PowerCord", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 160, 0.004, 8, false), cordM));
  // the 3-pin plug, pins up, clipped on the cover at (102, 358) mm: 42 x 67 mm
  const [px, py] = [0.102, 0.358];
  for (const m of prism("Plug", rrect(px - 0.021, px + 0.021, zB - 0.030, zB - 0.004, [0.008, 0.008, 0.008, 0.008], 3), [], py - 0.034, py + 0.033, { top: plugM, side: plugM, bottom: plugM })) { m.name = "Plug"; cab.add(m); }
  const inlet = mesh("InletValve", new THREE.CylinderGeometry(0.012, 0.014, 0.022, 20), inletM, 0.005, 0.934, zB - 0.011);
  inlet.rotation.x = Math.PI / 2; cab.add(inlet);
  const thr = mesh("InletThread", new THREE.CylinderGeometry(0.0105, 0.0105, 0.012, 20), brassM, 0.005, 0.934, zB - 0.027);
  thr.rotation.x = Math.PI / 2; cab.add(thr);
  const dr = mesh("DrainHose", new THREE.CylinderGeometry(0.014, 0.016, 0.03, 20), drainM, -0.044, 0.069, zB - 0.009);
  dr.rotation.x = Math.PI / 2; cab.add(dr);
}

const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
let meshes = 0; root.traverse((o) => { if (o.isMesh) meshes++; });
console.log("meshes", meshes);
await exportGLB(root, clips, OUT, {
  Back: `${T}/back.jpg`, BackTop: `${T}/back_top.jpg`, PanelGlass: `${T}/panel.jpg`, Drum: `${T}/drum.jpg`,
  Pulsator: `${T}/pulsator.jpg`, LintFilter: `${T}/filter.jpg`, CapPrint: `${T}/cap_text.png`,
  ...panelTex, ...lidTex,
}, { dir: `${TEX}/grain`, materials: {
  // Grain (BENCHMARK.md section 10): the painted cabinet the soft peel, the moulded plinth and well the strong one, none on
  // the glass, the print or the gloss black cover
  Body: { type: "peel_soft" }, Back: { type: "peel_soft" }, BackTop: { type: "peel_soft" },
  Plinth: { type: "peel_strong" }, Well: { type: "peel_strong" },
} });
// the clear coat on the glass (exportGLB's coat comes only with a grain, and glass has none)
{
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.readBinary(new Uint8Array(fs.readFileSync(OUT)));
  const ext = doc.getRoot().listExtensionsUsed().find((e) => e.extensionName === "KHR_materials_clearcoat") || doc.createExtension(KHRMaterialsClearcoat);
  const coat = { LidWindow: [0.45, 0.08], LidFrit: [0.45, 0.08], PanelGlass: [1.0, 0.04], Cover: [0.6, 0.12] };
  const glass = doc.getRoot().listMaterials().filter((m) => coat[m.getName()]);
  if (glass.length !== 4) throw new Error("glass materials not found");
  for (const m of glass) m.setExtension("KHR_materials_clearcoat", ext.createClearcoat().setClearcoatFactor(coat[m.getName()][0]).setClearcoatRoughnessFactor(coat[m.getName()][1]));
  fs.writeFileSync(OUT, await io.writeBinary(doc));
  console.log(`clear coat on ${glass.map((m) => m.getName())}`);
}
