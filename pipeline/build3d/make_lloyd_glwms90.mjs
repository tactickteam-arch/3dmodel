// Lloyd GLWMS90HVGEX, ElanteXL 9 kg 5 star semi-automatic (twin-tub) washing machine, grey and orange.
// Built to Lloyd's size, 830 W x 1035 H x 500 D mm (Lloyd's page: "83 cm x 50 cm x 103.5 cm"; Sangeetha writes 103 cm),
// from Lloyd's and Sangeetha's own pictures of this model (pipeline/sources/photos/lloyd_glwms90/): front.jpg (straight on,
// 1.035 px/mm), side.jpg (the right side, 1.04 px/mm), rear.jpg (0.82 px/mm), console.jpg, three_quarter.jpg. Every size
// Lloyd doesn't publish is read off those pictures and is ESTIMATED (private/research/lloyd_glwms90/NOTES.md).
// Two lids, each its own button: the wash lid (left) and the spin lid (right), both toughened tinted glass, hinged at their
// back edges under the console (the four black hinge tabs under the knobs in Lloyd's close-up).
// usage: node make_lloyd_glwms90.mjs <entry.json> <tex dir> <out.glb>
import { THREE, mat, mesh, box, group, flipV, inward, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";
import fs from "node:fs";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "lloyd-glwms90hvgex";
const T = `${TEX}/lloyd_glwms90`;

const W = 0.83, H = 1.035, D = 0.5;
const zF = D / 2, zB = -D / 2;
const xz = (xf) => zF - xf;
// heights off the straight front (1.035 px/mm, floor at 1127 px): base 43-276 mm, grey body to 797, top cover to the deck
const BASE0 = 0.043, BASE1 = 0.276, BODY1 = 0.797, DECK = 0.91;
const REAR0 = 0.40, REARY = 0.95, ORANGE0 = 0.875;               // the orange rear rim (rear.jpg: 0.875 to 0.95 m)
const LID0 = 0.035, LID1 = 0.345, SPLIT = 0.05;                   // lids: front and back edges, the seam between them
const WASH = { x: -0.175, xf: 0.19, r: 0.165 }, SPIN = { x: 0.225, xf: 0.19, r: 0.11 };
const SLOPE = (65 * Math.PI) / 180, FXF = 0.355;                  // the console face: 65 deg, its foot 355 mm back

const greyM = mat("Body", 0x302f38, { rough: 0.55 });
const frontM = mat("BodyFront", 0xffffff, { rough: 0.55 });
const sideM = mat("BodySide", 0xffffff, { rough: 0.55 });
const baseM = mat("Base", 0x1a181a, { rough: 0.35 });
const baseFrontM = mat("BaseFront", 0xffffff, { rough: 0.35 });
const blackM = mat("BlackGloss", 0x0e0d0f, { rough: 0.18 });
const orangeM = mat("Orange", 0xe0741a, { rough: 0.35 });
const consoleM = mat("ConsoleFace", 0xffffff, { metal: 0.6, rough: 0.22 });   // gloss black panel: m 0.6-0.75 (rule book)
const glassM = mat("LidGlass", 0x15161b, { rough: 0.05, metal: 0.2, opacity: 0.86, side: THREE.DoubleSide });
const knobM = mat("Knob", 0x1d1e23, { rough: 0.3 });
const knobTop = mat("KnobTop", 0xffffff, { rough: 0.3 });
const tubM = mat("Tub", 0x6a6f77, { rough: 0.5, side: THREE.DoubleSide });
const pulsM = mat("Pulsator", 0x8a8f97, { rough: 0.45 });
const basketM = mat("SpinBasket", 0x8f959d, { rough: 0.4, side: THREE.DoubleSide });
const wheelM = mat("Wheel", 0xe57a1e, { rough: 0.4 });
const hubM = mat("WheelHub", 0x1b1b1d, { rough: 0.6 });
const footM = mat("Foot", 0x141414, { rough: 0.8 });
const rearM = mat("Rear", 0xffffff, { rough: 0.6 });
const cordM = mat("Cord", 0xb7b9bd, { rough: 0.6 });
const plugM = mat("Plug", 0x2a2b2e, { rough: 0.5 });
const pinM = mat("Pin", 0xb7bbc0, { metal: 0.9, rough: 0.3 });
const slotM = mat("Slot", 0x050505, { rough: 0.9 });

const cyl = (name, rt, rb, h, m, x, y, z, seg = 24) => mesh(name, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);

function roundRect(p, x0, x1, f0, f1, r0, r1 = r0) {
  const Y0 = f0 - zF, Y1 = f1 - zF;
  p.moveTo(x0 + r0, Y0);
  p.lineTo(x1 - r0, Y0); p.absarc(x1 - r0, Y0 + r0, r0, -Math.PI / 2, 0, false);
  p.lineTo(x1, Y1 - r1); p.absarc(x1 - r1, Y1 - r1, r1, 0, Math.PI / 2, false);
  p.lineTo(x0 + r1, Y1); p.absarc(x0 + r1, Y1 - r1, r1, Math.PI / 2, Math.PI, false);
  p.lineTo(x0, Y0 + r0); p.absarc(x0 + r0, Y0 + r0, r0, Math.PI, 1.5 * Math.PI, false);
  return p;
}
// a plan shape stood up between y0 and y1 (caps: which of top/bottom to keep), indexed
function slab(name, shape, y0, y1, material, caps = ["top", "bottom"], curve = 10) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false, curveSegments: curve });
  g.rotateX(-Math.PI / 2);                       // (x, y, z) -> (x, z, -y): shape y = xf - zF lands at z = zF - xf, depth up
  g.translate(0, y0, 0);
  const p = g.attributes.position, P = [];
  for (const gr of g.groups) for (let i = gr.start; i < gr.start + gr.count; i += 3) {
    if (gr.materialIndex === 0) {
      const yc = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
      if (!caps.includes(yc > (y0 + y1) / 2 ? "top" : "bottom")) continue;
    }
    for (let k = i; k < i + 3; k++) P.push(p.getX(k), p.getY(k), p.getZ(k));
  }
  const g2 = new THREE.BufferGeometry();
  g2.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  const m = mergeVertices(g2, 1e-6); m.computeVertexNormals();
  return mesh(name, m, material);
}
// drop the flat walls a picture decal replaces: triangles wholly on the plane z = zf (front), x = +-xs (sides) or z = zb
function dropWalls(m, { front, back, sides }) {
  const g = m.geometry, p = g.attributes.position, idx = g.index.array, keep = [];
  for (let i = 0; i < idx.length; i += 3) {
    const v = [idx[i], idx[i + 1], idx[i + 2]];
    if (front != null && v.every((k) => p.getZ(k) > front - 1e-5)) continue;
    if (back != null && v.every((k) => p.getZ(k) < back + 1e-5)) continue;
    if (sides != null && (v.every((k) => p.getX(k) > sides - 1e-5) || v.every((k) => p.getX(k) < -sides + 1e-5))) continue;
    keep.push(...v);
  }
  g.setIndex(keep);
  return m;
}
// a rounded edge as one smooth band: rounded-rectangle outlines stepped in along a quarter circle, each joined to the next
// (rings: [[y, inset], ...]); every outline has the same points, so the band is a loft, not stairs
function roundBand(name, rings, x0, x1, f0, f1, r, material) {
  const outl = rings.map(([y, ins]) => roundRect(new THREE.Shape(), x0 + ins, x1 - ins, f0 + ins, f1 - ins, Math.max(0.004, r - ins)).getPoints(6).map((p) => [p.x, y, -p.y]));
  const P = [];
  for (let k = 0; k < outl.length - 1; k++) {
    const A = outl[k], B = outl[k + 1], n = Math.min(A.length, B.length);
    for (let i = 0; i < n; i++) {
      const a0 = A[i], a1 = A[(i + 1) % n], b0 = B[i], b1 = B[(i + 1) % n];
      P.push(...a0, ...b0, ...a1, ...a1, ...b0, ...b1);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  const m = mergeVertices(g, 1e-7); m.computeVertexNormals();
  // wind outward: check one triangle against the direction from the middle
  const q = m.attributes.position, ix = m.index.array, a = new THREE.Vector3().fromBufferAttribute(q, ix[0]), b = new THREE.Vector3().fromBufferAttribute(q, ix[1]), c = new THREE.Vector3().fromBufferAttribute(q, ix[2]);
  const nrm = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
  if (nrm.dot(new THREE.Vector3(a.x, 0, a.z)) + nrm.y * (rings[rings.length - 1][0] > rings[0][0] ? 1 : -1) * 0 < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; m.computeVertexNormals(); }
  return mesh(name, m, material);
}
const plane = (name, w, h, m, x, y, z, ry = 0) => { const p = mesh(name, new THREE.PlaneGeometry(w, h), m, x, y, z); p.rotation.y = ry; return p; };

const root = group("LloydGLWMS90");
const cab = group("Cabinet");
root.add(cab);

// ── the black base, its supports: the two orange wheels at the front left (Lloyd's front and 3/4 pictures: centres 400
// and 160 mm left of the middle, ~48 mm across) and black feet under the right front and the back (ESTIMATED: the side
// and back pictures show the base reaching down to the floor there) ──
{
  const R = 0.1, hw = 0.398, hd = 0.232, RB = 0.06;              // corners r 100 mm; the bottom edge rounds over 60 mm
  const m = slab("BaseShell", roundRect(new THREE.Shape(), -hw, hw, 0.018, D - 0.018, R), BASE0 + RB, BASE1, baseM, ["top"]);
  const rb = [0, 1, 2, 3, 4, 5, 6].map((i) => { const a = (i / 6) * Math.PI / 2; return [BASE0 + RB - RB * Math.sin(a), RB * (1 - Math.cos(a))]; });
  dropWalls(m, { front: zF - 0.018 });
  cab.add(m);
  cab.add(roundBand("BaseRound", rb, -hw, hw, 0.018, D - 0.018, R, baseM));
  { const last = rb[rb.length - 1][1]; const fg = new THREE.ShapeGeometry(roundRect(new THREE.Shape(), -hw + last, hw - last, 0.018 + last, D - 0.018 - last, R - last), 6);
    fg.rotateX(Math.PI / 2); cab.add(mesh("BaseFloor", fg, baseM, 0, BASE0, 0)); }
  cab.add(plane("BaseFrontDecal", 2 * (hw - R) + 0.002, BASE1 - BASE0 - RB, baseFrontM, 0, (BASE0 + RB + BASE1) / 2, zF - 0.018 + 0.0003));
  for (const x of [-0.398, -0.16]) {
    const wg = new THREE.Group(); wg.name = "Wheel";
    const w = cyl("WheelTyre", 0.024, 0.024, 0.026, wheelM, 0, 0, 0, 28); w.rotation.z = Math.PI / 2; wg.add(w);
    const hb = cyl("WheelHub", 0.009, 0.009, 0.028, hubM, 0, 0, 0, 16); hb.rotation.z = Math.PI / 2; wg.add(hb);
    wg.add(box("WheelFork", 0.03, 0.022, 0.02, footM, 0, 0.026, 0));
    wg.position.set(x === -0.398 ? -0.378 : x, 0.024, zF - 0.05);
    cab.add(wg);
  }
  for (const [x, f] of [[0.32, 0.1], [0.32, 0.4], [-0.32, 0.4]]) cab.add(cyl("Foot", 0.02, 0.022, BASE0 + 0.002, footM, x, BASE0 / 2, xz(f), 20));
  // the two upright slots low on each side (side.jpg, three_quarter.jpg)
  for (const sx of [-1, 1]) for (const f of [0.18, 0.29]) cab.add(plane("SideSlot", 0.006, 0.2, slotM, sx * (hw + 0.0009), 0.15, xz(f), sx * Math.PI / 2));
}

// ── the grey body with its upright ribs (pictures on the flat front and sides), the handle grips high on each side ──
{
  const R = 0.1, hw = 0.405, f0 = 0.014, f1 = D - 0.014;
  const m = slab("BodyShell", roundRect(new THREE.Shape(), -hw, hw, f0, f1, R), BASE1, BODY1, greyM, []);
  dropWalls(m, { front: zF - f0, back: zB + f0, sides: hw });
  cab.add(m);
  const h = BODY1 - BASE1, yc = (BASE1 + BODY1) / 2;
  cab.add(plane("BodyFrontDecal", 2 * (hw - R) + 0.002, h, frontM, 0, yc, zF - f0 + 0.0003));
  for (const sx of [-1, 1]) cab.add(plane("BodySideDecal", f1 - f0 - 2 * R + 0.002, h, sideM, sx * (hw + 0.0003), yc, 0, sx * Math.PI / 2));
  // the back: Sangeetha's picture of it, from 0.02 to 0.875 m over the flat back (base and body)
  // (the picture runs 0.02 to 0.875 m; laid from the base's foot at 0.043, 2.7% shorter)
  const rp = mesh("RearDecal", new THREE.PlaneGeometry(2 * (hw - R), ORANGE0 - BASE0), rearM, 0, (BASE0 + ORANGE0) / 2, zB + f0 - 0.0006); rp.rotation.y = Math.PI; cab.add(rp);
  // the grips (side.jpg: 143-340 mm back, 760-813 mm up, standing ~15 mm out)
  for (const sx of [-1, 1]) {
    const g = box("SideGrip", 0.009, 0.05, 0.2, blackM, sx * (hw + 0.0045), 0.783, xz(0.24));
    cab.add(g);
  }
}

// ── the black gloss top cover with the deck, open over the two tubs; the orange rim along the back ──
{
  const hw = 0.415, R = 0.105;
  const deck = roundRect(new THREE.Shape(), -hw, hw, 0, REAR0, R, 0.001);
  for (const t of [WASH, SPIN]) { const hp = new THREE.Path(); hp.absarc(t.x, t.xf - zF, t.r, 0, Math.PI * 2, true); deck.holes.push(hp); }
  cab.add(slab("TopCover", deck, BODY1, DECK - 0.022, blackM, ["bottom"], 48));       // (the band above takes it to the deck)
  // the rounded top edge: three steps in
  // the rim's top edge rounds over 22 mm (Lloyd's pictures): one smooth band, then the deck with the tubs' openings
  const rt = [0, 1, 2, 3, 4, 5, 6].map((i) => { const a = (i / 6) * Math.PI / 2; return [DECK - 0.022 + 0.022 * Math.sin(a), 0.022 * (1 - Math.cos(a))]; });
  cab.add(roundBand("TopCoverRound", rt, -hw, hw, 0, REAR0 + 0.022, R, blackM));
  const dk = roundRect(new THREE.Shape(), -hw + 0.022, hw - 0.022, 0.022, REAR0, R - 0.022, 0.001);
  for (const t of [WASH, SPIN]) { const hp = new THREE.Path(); hp.absarc(t.x, t.xf - zF, t.r, 0, Math.PI * 2, true); dk.holes.push(hp); }
  const dg = new THREE.ShapeGeometry(dk, 48); dg.rotateX(-Math.PI / 2);
  { const q = dg.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i)); }
  cab.add(mesh("Deck", dg, blackM, 0, DECK, 0));
  const rr = roundRect(new THREE.Shape(), -hw, hw, REAR0, D, 0.001, R);
  cab.add(slab("RearRimBlack", rr, BODY1, ORANGE0, blackM, ["bottom"]));
  cab.add(slab("RearRim", rr, ORANGE0, REARY, orangeM));
}

// ── the tubs under the lids: the wash tub with its pulsator, the spin tub with its basket (shape ESTIMATED: no picture of
// this model's inside; Lloyd's page gives the stainless steel mesh filter at the bottom of the wash tub) ──
{
  for (const [t, depth] of [[WASH, 0.42], [SPIN, 0.44]]) {
    const g = new THREE.CylinderGeometry(t.r - 0.0015, t.r * 0.96, depth, 96, 1, true); inward(g);   // just inside the deck's round opening
    cab.add(mesh(t === WASH ? "WashTub" : "SpinTub", g, tubM, t.x, DECK - 0.016 - depth / 2, xz(t.xf)));
    const fl = new THREE.CircleGeometry(t.r * 0.96 + 0.002, 56); fl.rotateX(-Math.PI / 2);
    cab.add(mesh("TubFloor", fl, tubM, t.x, DECK - 0.016 - depth, xz(t.xf)));
  }
  const dish = new THREE.LatheGeometry([[0, 0.03], [0.03, 0.028], [0.09, 0.012], [0.12, 0.0]].map(([r, y]) => new THREE.Vector2(r, y)), 48);
  cab.add(mesh("Pulsator", dish, pulsM, WASH.x, DECK - 0.016 - 0.42 + 0.002, xz(WASH.xf)));
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const v = box("PulsatorVane", 0.07, 0.012, 0.01, pulsM, WASH.x + Math.cos(a) * 0.06, DECK - 0.016 - 0.42 + 0.022, xz(WASH.xf) + Math.sin(a) * 0.06);
    v.rotation.y = -a; cab.add(v);
  }
  const bg = new THREE.CylinderGeometry(0.095, 0.095, 0.36, 48, 1, true); inward(bg);
  cab.add(mesh("SpinBasket", bg, basketM, SPIN.x, DECK - 0.04 - 0.18, xz(SPIN.xf)));
}

// ── the console: its face (Lloyd's close-up, made square) at 65 deg from level, its foot on the deck 355 mm back, its
// outline in the face's own plane (frame mm: x across from the machine's middle, v down the face from the dial centres),
// pushed straight back 80 mm; face black, its ends, top and back orange ──
const printTex = {};
const FX0 = -180, FX1 = 330, FV0 = -72, FV1 = 66;
const cs = Math.cos(SLOPE), sn = Math.sin(SLOPE);
const facePt = (u, v) => { const s = (FV1 - v) / 1000; return new THREE.Vector3(u / 1000, DECK + 0.001 + s * sn, xz(FXF + s * cs)); };
{
  const sh = new THREE.Shape();
  const pts = [[-180, 66], [330, 66], [330, -48], [318, -64], [300, -72], [-30, -72], [-48, -66], [-62, -56], [-130, 6], [-180, 60]];
  pts.forEach(([u, v], i) => (i ? sh.lineTo(u / 1000, -v / 1000) : sh.moveTo(u / 1000, -v / 1000)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false });
  // shape (u, -v) -> face plane; extrusion (+z) -> straight back (-z world)
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 1000, v = -p.getY(i) * 1000, d = p.getZ(i);
    const q = facePt(u, v);
    p.setXYZ(i, q.x, q.y, q.z - d);
  }
  const idx = [];
  for (const gr of g.groups) for (let i = gr.start; i < gr.start + gr.count; i += 3) idx.push(i, i + 2, i + 1);
  const g2 = new THREE.BufferGeometry(); g2.setAttribute("position", p); g2.setIndex(idx);
  // groups: 0 = the two caps (the face and its copy at the back), 1 = the walls
  const capN = g.groups[0].count;
  g2.addGroup(0, capN, 0); g2.addGroup(capN, idx.length - capN, 1);
  g2.computeVertexNormals();
  cab.add(mesh("Console", g2, [blackM, blackM]));
  // its right end and its back are orange (Lloyd's side and back pictures): plates 0.6 mm out on each
  const endQ = [facePt(330, 66), facePt(330, -48), facePt(318, -64), facePt(300, -72)];
  { const P = [], back = 0.08;
    for (let i = 0; i < endQ.length - 1; i++) {
      const a0 = endQ[i], a1 = endQ[i + 1];
      if (Math.abs(a0.x - 0.33) < 1e-6 && Math.abs(a1.x - 0.33) < 1e-6) {
        const v = [[a0.x, a0.y, a0.z], [a1.x, a1.y, a1.z], [a1.x, a1.y, a1.z - back], [a0.x, a0.y, a0.z - back]].map(([x, y, z]) => [x + 0.0006, y, z]);
        P.push(...v[0], ...v[2], ...v[1], ...v[0], ...v[3], ...v[2]);
      }
    }
    const eg = new THREE.BufferGeometry(); eg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); eg.computeVertexNormals();
    cab.add(mesh("ConsoleEnd", eg, orangeM)); }
  { const bg = new THREE.ShapeGeometry(sh, 4), q = bg.attributes.position;
    for (let i = 0; i < q.count; i++) { const f = facePt(q.getX(i) * 1000, -q.getY(i) * 1000); q.setXYZ(i, f.x, f.y, f.z - 0.0806); }
    const ix = bg.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
    bg.computeVertexNormals();
    cab.add(mesh("ConsoleBack", bg, orangeM)); }
  // the print face: the outline again, 1.2 mm in front of the housing's face, UVs over the face's frame
  const fg = new THREE.ShapeGeometry(sh, 4);
  const fp = fg.attributes.position, fu = fg.attributes.uv;
  for (let i = 0; i < fp.count; i++) {
    const u = fp.getX(i) * 1000, v = -fp.getY(i) * 1000;
    fu.setXY(i, (u - FX0) / (FX1 - FX0), 1 - (v - FV0) / (FV1 - FV0));
    const q = facePt(u, v);
    fp.setXYZ(i, q.x, q.y + 0.0012 * cs, q.z + 0.0012 * sn);
  }
  fg.computeVertexNormals();
  cab.add(mesh("ConsoleFace", fg, consoleM));
  // the print decals at 10 px/mm, 0.9 mm further out, each over its own rectangle of the face's frame
  for (const [key, d] of Object.entries(JSON.parse(fs.readFileSync(`${T}/decals.json`, "utf8")))) {
    const [u0, v0, u1, v1] = d.rect;
    const U = (t) => FX0 + t * (FX1 - FX0), V = (t) => FV0 + t * (FV1 - FV0);
    const corners = [[U(u0), V(v1)], [U(u1), V(v1)], [U(u0), V(v0)], [U(u1), V(v0)]].map(([u, v]) => facePt(u, v));
    const dg = new THREE.BufferGeometry();
    const off = new THREE.Vector3(0, 0.0021 * cs, 0.0021 * sn);
    dg.setAttribute("position", new THREE.Float32BufferAttribute(corners.flatMap((c) => [c.x + off.x, c.y + off.y, c.z + off.z]), 3));
    dg.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
    dg.setIndex([0, 1, 2, 2, 1, 3]); dg.computeVertexNormals();
    cab.add(mesh(`PrintDecal_${key}`, dg, mat(`Print_${key}`, 0xffffff, { metal: 0.6, rough: 0.22 })));
    printTex[`Print_${key}`] = `${T}/${d.file}`;
  }
  // the four knobs: a round seat and an upright bar 13 x 51 mm standing 16 mm off the face, a short two-legged pointer
  const n = new THREE.Vector3(0, cs, sn), up = new THREE.Vector3(0, sn, -cs);
  for (const [u, v] of [[-44.5, -4.6], [35.9, -4.5], [111.7, -4.3], [193.3, -4.9]]) {
    const k = new THREE.Group(); k.name = "Knob";
    const c = facePt(u, v);
    k.position.copy(c);
    k.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), up, n));
    const seat = cyl("KnobSeat", 0.016, 0.017, 0.004, knobM, 0, 0, 0.004, 32); seat.rotation.x = Math.PI / 2; k.add(seat);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.051, 0.016), [knobM, knobM, knobM, knobM, knobTop, knobM]);
    bar.name = "KnobBar"; bar.position.set(0, 0.0115, 0.0105); k.add(bar);
    k.add(box("KnobPointer", 0.003, 0.018, 0.008, knobM, -0.0035, -0.022, 0.008));
    k.add(box("KnobPointer", 0.003, 0.018, 0.008, knobM, 0.0035, -0.022, 0.008));
    cab.add(k);
    // the hinge tab under each knob, at the face's foot (Lloyd's close-up)
    const f = facePt(u, 66);
    cab.add(box("HingeTab", 0.014, 0.022, 0.01, blackM, u / 1000, DECK + 0.012, xz(0.361)));
  }
}

// ── the inlet tap at the back left, on the orange rim (front.jpg, three_quarter.jpg): orange body, black valve ──
{
  cab.add(cyl("InletBody", 0.016, 0.018, 0.02, orangeM, -0.3, REARY + 0.01, xz(0.43), 24));
  cab.add(cyl("InletStem", 0.006, 0.006, 0.05, orangeM, -0.3, REARY + 0.045, xz(0.43), 12));
  cab.add(cyl("InletValve", 0.008, 0.009, 0.03, knobM, -0.282, REARY + 0.035, xz(0.43), 16));
}

// ── the cord and its plug, clipped on the back (rear.jpg: plug in its holder at the panel's left middle as seen from
// behind, the cord looping up to the top right) ──
{
  const cp = [[0.16, 0.86], [0.2, 0.7], [0.12, 0.5], [-0.05, 0.42], [-0.15, 0.3], [-0.2, 0.08]].map(([x, y]) => new THREE.Vector3(x, y, zB + 0.008));
  cab.add(mesh("PowerCord", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cp, false, "centripetal"), 60, 0.0035, 6, false), cordM));
  cab.add(box("Plug", 0.04, 0.045, 0.02, plugM, 0.2, 0.5, zB + 0.004));
}

// ── the lids: wash (left) and spin (right), tinted toughened glass with a black rim, hinged at their back edges ──
function lid(name, x0, x1) {
  const g = group(name, (x0 + x1) / 2, DECK + 0.005, xz(LID1));
  const w = x1 - x0, d = LID1 - LID0;
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, d); s.lineTo(-w / 2, d); s.closePath();
  const hole = new THREE.Path(); hole.moveTo(-w / 2 + 0.012, 0.012); hole.lineTo(-w / 2 + 0.012, d - 0.012); hole.lineTo(w / 2 - 0.012, d - 0.012); hole.lineTo(w / 2 - 0.012, 0.012); hole.closePath();
  s.holes.push(hole);
  const fr = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false, curveSegments: 4 });
  fr.rotateX(Math.PI / 2); fr.translate(0, 0.004, 0);           // shape y (toward the front) -> +z; 8 mm thick from -4 to +4 mm
  g.add(mesh(`${name}Rim`, fr, blackM));
  const gl = box(`${name}Glass`, w - 0.003, 0.004, d - 0.003, glassM, 0, 0.007, d / 2);   // over the rim, 1 mm clear of it
  g.add(gl);
  return g;
}
const washLid = lid("WashLid", -0.385, SPLIT - 0.002);
const spinLid = lid("SpinLid", SPLIT + 0.002, 0.385);
root.add(washLid, spinLid);

const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
await exportGLB(root, clips, OUT, {
  BodyFront: `${T}/body_front.jpg`, BodySide: `${T}/body_side.jpg`, BaseFront: `${T}/base_front.jpg`, Rear: `${T}/rear.jpg`,
  ConsoleFace: `${T}/console.jpg`, KnobTop: `${T}/knob.jpg`, ...printTex,
}, { dir: `${TEX}/grain`, materials: {
  Body: { type: "peel_soft" }, BodyFront: { type: "peel_soft" }, BodySide: { type: "peel_soft" }, Base: { type: "peel_soft" },
  BaseFront: { type: "peel_soft" }, Orange: { type: "peel_soft" }, Foot: { type: "peel_strong" },
} });
console.log(OUT, (fs.statSync(OUT).size / 1048576).toFixed(2) + " MB");
