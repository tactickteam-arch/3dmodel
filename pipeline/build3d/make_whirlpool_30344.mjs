// Whirlpool ACE XL 11 kg semi-automatic (twin-tub) washing machine with the Dynamix detergent dispenser, item code 30344,
// Graphite Grey (one colour). Built to Whirlpool's published width and depth, 940 W x 570 D mm, and its spec table's height
// 956 mm (Whirlpool India's page for 30344; Sangeetha's listing and Whirlpool's size picture say 102 cm, which the photos'
// own geometry and the 100.2 cm packing box rule out: see private/research/whirlpool_30344/NOTES.md), from Whirlpool's pictures
// (pipeline/sources/photos/whirlpool_30344):
//   top.jpg           the plan: the D-shaped left end, the wash lid, the spin lid, the console, the handles and the back tabs
//   console_top.jpg   the console and its print (tex_whirlpool_30344.py), the spin lid, the water selector
//   front.jpg, three_quarter.jpg, left_end.jpg, right_end.jpg   the heights, the ribs, the base band, wheels and feet
//   tub_inside.jpg, tub_dispenser.jpg   the dark tub, the Dynamix dispenser column, the impeller
// Two lids, each its own button, as the family's 30350: the round wash lid hinges at its left edge (the lug there) and folds
// over to the left; the spin lid hinges at its back edge, in front of the console, and stands upright.
// usage: node make_whirlpool_30344.mjs <entry.json> <tex dir> <out.glb>
import fs from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsClearcoat } from "@gltf-transform/extensions";
import { THREE, mat, mesh, box, group, inward, flipV, stateClips, exportGLB, productParts, saveZones, tidyJSON } from "./lib.mjs";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "whirlpool-30344";
const T = `${TEX}/whirlpool_30344`;
const mm = (v) => v / 1000;

// ── the colour (Whirlpool's photos of it, the plain body under studio light, raised ~15 % for the light's fall-off) ──
const FINISHES = [{ name: "Graphite Grey", body: 0x555557 }];

// ── sizes (metres). VERIFIED: 940 W (body 888 + the left lug 30 + the right handle 22), 570 D (body 549 + back tabs 21),
// 956 H (Whirlpool's spec table). Plan read off top.jpg (0.937 px/mm), heights ESTIMATED off front.jpg, left_end.jpg and
// right_end.jpg (the cameras look down about 16 deg, so a band's height is its height in the picture over cos 16 deg). ──
const X = (xmm) => -0.44 + mm(xmm);              // mm from the body's left end (the D's leftmost point)
const Zb = (zmm) => -0.2745 + mm(zmm);           // mm from the deck's back edge
const Y0 = 0.045;                                // the body's underside (front.jpg: the wheels show 40-50 mm below it) ESTIMATED
const BASE = 0.235;                              // the base band's top, where the body steps in (front.jpg, right_end.jpg) ESTIMATED
const DECK = 0.865;                              // the top deck (right_end.jpg: the end wall's top, front.jpg), +-20 mm ESTIMATED
const XR = X(888);                               // the body's right end; the handle stands out 22 mm more
const ZH = 0.2745;                               // half the body's depth
const WASH = { x: X(265), z: 0, lidR: 0.240 };   // the wash lid: 478 mm across (top.jpg)
const SPIN = { x0: X(536), x1: X(877), z0: Zb(126), z1: Zb(535) };     // the spin lid (top.jpg, console_top.jpg)
const WELL = { x0: X(552), x1: X(861), z0: Zb(146), z1: Zb(500) };
const CON = { x0: X(530), x1: X(885), zf: Zb(126), yf: 0.8895, zt: Zb(14), yt: 0.949 };   // the console and its sloped face (27 deg, as the knob rings' 0.89)
const FACE = { w: 0.335, h: 0.131 };             // the printed face (tex_whirlpool_30344.py)

const bodyM = mat("Body", FINISHES[0].body, { rough: 0.34 });
const glassM = mat("LidGlass", 0x222226, { metal: 0.2, rough: 0.06 });          // the wash lid: smoked grey glass (front.jpg)
const spinM = mat("SpinGlass", 0x0e0e10, { metal: 0.2, rough: 0.05 });          // the spin lid: black glass (console_top.jpg)
const spinStripM = mat("SpinStrip", 0xd2d2d6, { metal: 0.1, rough: 0.2 });      // its bright front edge (top.jpg, three_quarter.jpg)
const gripM = mat("Grip", 0xf2f2f4, { rough: 0.32 });                           // the knobs' white wands
const dialM = mat("Dial", 0x2a2a2c, { rough: 0.4 });
const panelM = mat("ConsolePanel", 0x2d2d2f, { rough: 0.3 });                   // the console's dark printed panel
const whiteM = mat("White", 0xc6c6ca, { rough: 0.45 });                         // the dispenser column
const tubM = mat("TubDark", 0x1c1c1e, { rough: 0.5 });                          // the tub inside (tub_inside.jpg: near black)
const tyreM = mat("Tyre", 0x1a1a1c, { rough: 0.8 });
const darkM = mat("Dark", 0x141416, { rough: 0.7 });
const decal = (n) => { const m = mat(n, 0xffffff, { rough: 0.4 }); m.alphaTest = 0.5; return m; };

const root = group("Whirlpool30344");
const cab = group("Cabinet");
root.add(cab);

// ── the body: a loft through plan outlines (a D at the left, a rounded right end), the base band set in under a step ──
function outline(cxD, zh, xR, rc) {
  const pts = [];
  const seg = (a, b, n) => { for (let i = 0; i < n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
  const arc = (cx, cz, r, a0, a1, n) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); } };
  const xm = (cxD + xR - rc) / 2;
  seg([xm, -zh], [xR - rc, -zh], 6);
  arc(xR - rc, -zh + rc, rc, -Math.PI / 2, 0, 6);
  seg([xR, -zh + rc], [xR, zh - rc], 8);
  arc(xR - rc, zh - rc, rc, 0, Math.PI / 2, 6);
  seg([xR - rc, zh], [cxD, zh], 12);
  arc(cxD, 0, zh, Math.PI / 2, Math.PI * 1.5, 48);
  seg([cxD, -zh], [xm, -zh], 6);
  return pts;
}
const cxD = X(274.5);
const RINGS = [
  [Y0, outline(cxD + 0.016, ZH - 0.014, XR - 0.016, 0.026)],
  [BASE - 0.004, outline(cxD + 0.012, ZH - 0.010, XR - 0.012, 0.026)],
  [BASE + 0.004, outline(cxD + 0.004, ZH - 0.003, XR - 0.004, 0.03)],
  [DECK, outline(cxD, ZH, XR, 0.03)],
];
function loftBand(a, b) {
  const [ya, pa] = a, [yb, pb] = b, n = pa.length;
  const pos = [], idx = [];
  for (let i = 0; i <= n; i++) { const p = pa[i % n], q = pb[i % n]; pos.push(p[0], ya, p[1], q[0], yb, q[1]); }
  for (let i = 0; i < n; i++) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // the outlines run clockwise seen from above: make the faces look outward (the front wall's normal must point to +z)
  let k = 0;
  for (let i = 1; i < n; i++) if (pa[i][1] > pa[k][1]) k = i;
  if (g.attributes.normal.getZ(2 * k) < 0) inward(g);
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((n + 1) * 4).fill(0.5), 2));
  return g;
}
for (let i = 0; i < RINGS.length - 1; i++) cab.add(mesh(`Shell${i}`, loftBand(RINGS[i], RINGS[i + 1]), bodyM));
// the underside
{
  const s = new THREE.Shape(RINGS[0][1].map(([x, z]) => new THREE.Vector2(x, z)));
  const g = new THREE.ShapeGeometry(s);
  g.rotateX(Math.PI / 2);
  if (g.attributes.normal.getY(0) > 0) inward(g);
  cab.add(mesh("Underside", g, darkM, 0, Y0, 0));
}
// the deck, with the wash collar's and the spin well's holes
const rr = (x0, z0, x1, z1, r, path) => {
  const s = path ? new THREE.Path() : new THREE.Shape();
  // in the deck's shape plane (x, -z)
  const y0 = -z1, y1 = -z0;
  s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r);
  s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r);
  s.quadraticCurveTo(x0, y0, x0 + r, y0);
  return s;
};
const COLLAR_R = 0.254;
{
  const s = new THREE.Shape(RINGS[3][1].map(([x, z]) => new THREE.Vector2(x, -z)));
  const h1 = new THREE.Path(); h1.absarc(WASH.x, -WASH.z, COLLAR_R, 0, Math.PI * 2, true); s.holes.push(h1);
  s.holes.push(rr(WELL.x0, WELL.z0, WELL.x1, WELL.z1, 0.02, true));
  const g = new THREE.ShapeGeometry(s, 48);
  g.rotateX(-Math.PI / 2);
  if (g.attributes.normal.getY(0) < 0) inward(g);
  const d = mesh("Deck", g, bodyM);
  d.position.y = DECK;
  cab.add(d);
}
// a surface of revolution about a vertical axis from (r, y) points; `out` = the first segment's face looks away from the axis
function ylathe(name, prof, m, out = true, seg = 96) {
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  // LatheGeometry's faces: test the first segment's normal against the radial direction
  const n = g.attributes.normal, p = g.attributes.position;
  const radial = p.getX(0) * n.getX(0) + p.getZ(0) * n.getZ(0);
  const dy = prof[1][1] - prof[0][1], dr = prof[1][0] - prof[0][0];
  const faceOut = Math.abs(dy) >= Math.abs(dr) ? radial > 0 : n.getY(0) > 0;
  if (faceOut !== out) inward(g);
  return mesh(name, g, m);
}
// the wash collar (grey, as the deck) and the dark tub: up the collar's outside, over its lip, down the funnel and wall, across the floor
{
  const c = ylathe("WashCollar", [[COLLAR_R, DECK], [COLLAR_R, DECK + 0.018], [COLLAR_R - 0.004, DECK + 0.022], [0.226, DECK + 0.022], [0.219, DECK + 0.012]], bodyM, true);
  c.position.set(WASH.x, 0, WASH.z);
  cab.add(c);
  const t = ylathe("WashTub", [[0.219, DECK + 0.012], [0.208, DECK - 0.03], [0.200, 0.40], [0.185, 0.372], [0.16, 0.366]], tubM, false);
  t.position.set(WASH.x, 0, WASH.z);
  cab.add(t);
  // the impeller (tub_inside.jpg: dark dish, light hexagonal pads and vane arms), a plan drawn by tex_whirlpool_30344.py
  const ig = new THREE.CircleGeometry(0.16, 96);
  ig.rotateX(-Math.PI / 2);
  flipV(ig);
  cab.add(mesh("Impeller", ig, mat("ImpellerTex", 0xffffff, { rough: 0.45 }), WASH.x, 0.369, WASH.z));
  // its hub with the moulded "ace" (tub_inside.jpg), 1.3 mm over the dish
  const hg = new THREE.CircleGeometry(0.03, 64);
  hg.rotateX(-Math.PI / 2);
  flipV(hg);
  cab.add(mesh("ImpellerHub", hg, mat("HubTex", 0xffffff, { rough: 0.5 }), WASH.x, 0.369 + 0.0013, WASH.z));
  // the Dynamix dispenser column on the tub's back wall (tub_dispenser.jpg): light grey frame, blue DETERGENT cup at the top,
  // dark filter panels below it, as the photos show them
  const disp = group("Dispenser", WASH.x, 0, WASH.z - 0.2045);
  disp.add(box("DispenserChannel", 0.058, 0.33, 0.012, whiteM, 0, 0.585, 0));
  disp.add(box("DispenserFilter", 0.036, 0.11, 0.0015, darkM, 0, 0.50, 0.0068));
  disp.add(box("DispenserMesh", 0.036, 0.06, 0.0015, darkM, 0, 0.66, 0.0068));
  const cup = new THREE.BoxGeometry(0.058, 0.026, 0.02);
  const cupM = mat("CupSide", 0x31a6dc, { rough: 0.35 });
  disp.add(mesh("DetergentCup", cup, [cupM, cupM, cupM, cupM, mat("Detergent", 0xffffff, { rough: 0.35 }), cupM], 0, 0.745, 0.011));
  cab.add(disp);
}
// the spin well (inward walls) with the spin basket and its cap: no photo of this model shows the spin tub, so it is drawn plain
{
  const ring = rr(WELL.x0, WELL.z0, WELL.x1, WELL.z1, 0.02, false).getPoints(48).map((v) => [v.x, -v.y]);
  if (ring.length && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1]) ring.pop();
  const g = loftBand([0.44, ring], [DECK, ring]);
  inward(g);
  cab.add(mesh("SpinWell", g, tubM));
  const fl = new THREE.ShapeGeometry(rr(WELL.x0, WELL.z0, WELL.x1, WELL.z1, 0.02, false), 48);
  fl.rotateX(-Math.PI / 2);
  if (fl.attributes.normal.getY(0) < 0) inward(fl);
  cab.add(mesh("SpinWellFloor", fl, tubM, 0, 0.44, 0));
  const bx = X(706), bz = Zb(323);
  const basket = ylathe("SpinBasket", [[0.125, DECK - 0.11], [0.125, DECK - 0.052], [0.12, DECK - 0.047]], whiteM, true, 72);
  basket.position.set(bx, 0, bz);
  cab.add(basket);
  const cg = new THREE.CircleGeometry(0.12, 72);
  cg.rotateX(-Math.PI / 2);
  cab.add(mesh("SpinCap", cg, whiteM, bx, DECK - 0.047, bz));
}
// the front's vertical ribs (front.jpg, three_quarter.jpg: ~12 mm wide, ~95 mm apart), 2 mm proud; the first run onto the D's curve,
// so each rib is built over the wall it lies on
function rib(a, b, y0, y1, h = 0.003) {
  const N = 16, pos = [], idx = [];
  const at = (xmm, y) => {
    const c = cxD + 0.010 * (DECK - y) / (DECK - (BASE + 0.004));          // the D's centre leans in with the taper
    const x = X(xmm);
    if (x >= c) return [[x, ZH], [0, 1]];
    const dx = x - c, z = Math.sqrt(Math.max(0, ZH * ZH - dx * dx));
    return [[x, z], [dx / ZH, z / ZH]];
  };
  const quad = (p0, p1, p2, p3) => { const k = pos.length / 3; pos.push(...p0, ...p1, ...p2, ...p3); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const P = (xmm, y, off) => { const [[x, z], [nx, nz]] = at(xmm, y); return [x + nx * off, y, z + nz * off]; };
  for (let i = 0; i < N; i++) {
    const u0 = a + (b - a) * i / N, u1 = a + (b - a) * (i + 1) / N;
    quad(P(u0, y0, h), P(u1, y0, h), P(u1, y1, h), P(u0, y1, h));                    // the face
    quad(P(u0, y1, h), P(u1, y1, h), P(u1, y1, -0.001), P(u0, y1, -0.001));          // the top
    quad(P(u1, y0, h), P(u0, y0, h), P(u0, y0, -0.001), P(u1, y0, -0.001));          // the bottom
  }
  quad(P(a, y0, -0.001), P(a, y0, h), P(a, y1, h), P(a, y1, -0.001));                // the ends
  quad(P(b, y0, h), P(b, y0, -0.001), P(b, y1, -0.001), P(b, y1, h));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (g.attributes.normal.getZ(0) < 0) inward(g);
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2).fill(0.5), 2));
  return g;
}
for (const c of [55, 120, 190, 280, 372, 466, 566, 660, 756]) cab.add(mesh("Rib", rib(c - 6, c + 6, BASE + 0.014, DECK - 0.075, 0.002), bodyM));
// the right end's five ribs (right_end.jpg), 3 mm proud, at 133, 209, 294, 371 and 444 mm from the back
for (const z of [133, 209, 294, 371, 444]) cab.add(box("RibEnd", 0.002, DECK - 0.075 - BASE - 0.014, 0.012, bodyM, XR + 0.0005, (DECK - 0.075 + BASE + 0.014) / 2, Zb(z)));
// the back tabs (top.jpg: small lugs along the back edge, 21 mm deep, which bring the depth to 570)
for (const [xc, w] of [[253, 14], [376, 20], [488, 14], [660, 30]]) cab.add(box("BackTab", mm(w), 0.014, 0.021, bodyM, X(xc), DECK - 0.002, -ZH - 0.0105 + 0.0005));
// the right-hand handle (top.jpg, right_end.jpg: 347 mm long, 22 mm out, a bar under the deck's edge)
cab.add(box("Handle", 0.022, 0.04, mm(347), bodyM, XR + 0.011 - 0.0005, DECK - 0.034, Zb(99 + 173.5)));
// the left lug (top.jpg, left_end.jpg: 118 mm long, 30 mm out): the wash lid's hinge, at the D's leftmost point
cab.add(box("HingeLug", 0.03, 0.03, 0.118, bodyM, X(-15) + 0.0005, DECK - 0.03, 0));
// wheels at the right end, front and back (front.jpg, three_quarter.jpg: ~130 mm across, 30 mm wide, ESTIMATED), feet at the left end
for (const z of [0.205, -0.205]) {
  const w = new THREE.CylinderGeometry(0.065, 0.065, 0.03, 48);
  w.rotateX(Math.PI / 2);
  cab.add(mesh("Wheel", w, tyreM, X(750), 0.065, z));
  const h = new THREE.CylinderGeometry(0.04, 0.04, 0.034, 32);
  h.rotateX(Math.PI / 2);
  cab.add(mesh("WheelHub", h, bodyM, X(750), 0.065, z));
}
for (const z of [0.17, -0.17]) cab.add(mesh("Foot", new THREE.CylinderGeometry(0.025, 0.027, Y0 + 0.004, 32), darkM, X(175), (Y0 + 0.004) / 2, z));
// the water level selector behind the wash lid (console_top.jpg, top.jpg): a round collar, a dark core and a lever
{
  const sx = X(456), sz = Zb(67);
  cab.add(mesh("SelectorCollar", new THREE.CylinderGeometry(0.028, 0.03, 0.012, 40), bodyM, sx, DECK + 0.006, sz));
  cab.add(mesh("SelectorCore", new THREE.CylinderGeometry(0.011, 0.012, 0.022, 28), darkM, sx, DECK + 0.017, sz));
  cab.add(box("SelectorLever", 0.008, 0.012, 0.024, bodyM, sx, DECK + 0.014, sz + 0.016));
}

// ── the console: its side profile extruded across, the sloped dark face carrying the print and the four knobs ──
{
  const s = new THREE.Shape();
  s.moveTo(CON.zf, DECK - 0.002); s.lineTo(CON.zf, CON.yf); s.lineTo(CON.zt, CON.yt);
  s.quadraticCurveTo(Zb(2), CON.yt + 0.006, Zb(2), CON.yt - 0.004);
  s.lineTo(Zb(2), DECK - 0.002); s.lineTo(CON.zf, DECK - 0.002);
  const g = new THREE.ExtrudeGeometry(s, { depth: CON.x1 - CON.x0, bevelEnabled: false, curveSegments: 6 });
  g.rotateY(-Math.PI / 2);
  const con = mesh("Console", g, bodyM, CON.x1, 0, 0);
  root.add(con);
  const slope = new THREE.Vector3(0, CON.yf - CON.yt, CON.zf - CON.zt).normalize();      // down the face
  const n = new THREE.Vector3(0, -slope.z, slope.y).multiplyScalar(-1);
  if (n.y < 0) n.multiplyScalar(-1);
  const faceX0 = X(542);
  const at = (u, v, lift = 0) => new THREE.Vector3(faceX0 + u, CON.yt, CON.zt).addScaledVector(slope, v).addScaledVector(n, lift);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), slope.clone().negate(), n));
  for (const [name, lift, mt] of [["ConsolePanelFace", 0.0008, panelM], ["ConsolePrint", 0.0018, decal("ConsolePrint")]]) {
    const fp = flipV(new THREE.PlaneGeometry(FACE.w, FACE.h));
    const m = mesh(name, fp, mt);
    m.position.copy(at(FACE.w / 2, FACE.h / 2, lift));
    m.quaternion.copy(q);
    root.add(m);
  }
  // the knobs: a dark dial and a white wand standing off it (console_top.jpg: wand 13 x 52 mm; its height ESTIMATED)
  for (const u of [39.6, 122.6, 207.7, 291.5].map(mm)) {
    const k = group("Knob");
    k.position.copy(at(u, mm(64.6), 0));
    k.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n));
    const lz = new THREE.Vector3(0, 0, 1).applyQuaternion(k.quaternion);
    const ang = Math.atan2(lz.clone().cross(slope).dot(n), lz.dot(slope));
    k.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(n, ang));
    k.add(ylathe("KnobDial", [[0.0235, -0.002], [0.0235, 0.008], [0.0218, 0.0105], [0.0, 0.0105]], dialM, true, 64));
    const grip = new THREE.BoxGeometry(0.0135, 0.018, 0.054);
    k.add(mesh("KnobGrip", grip, gripM, 0, 0.0105 + 0.009 - 0.0005, 0));
    root.add(k);
  }
}

// ── the wash lid: hinged at its left edge, it folds up and over to the left ──
const washLid = group("WashLid", WASH.x - WASH.lidR - 0.002, DECK + 0.0245, WASH.z);
{
  const c = group("WashLidCentre", WASH.lidR + 0.002, 0, 0);
  const R = WASH.lidR;
  c.add(ylathe("WashLidRim", [[R - 0.0265, 0.0205], [R - 0.025, 0.025], [R - 0.003, 0.025], [R, 0.0205], [R, 0.004], [R - 0.003, 0.0], [0.0, 0.0]], bodyM, false, 96));
  const gg = new THREE.CircleGeometry(R - 0.0262, 96);
  gg.rotateX(-Math.PI / 2);
  c.add(mesh("WashLidGlass", gg, glassM, 0, 0.0205, 0));
  // the Whirlpool wordmark (front.jpg, three_quarter.jpg: ~165 mm wide, behind and right of the lid's centre as the 30350's)
  const lg = flipV(new THREE.PlaneGeometry(0.165, 0.057));
  lg.rotateX(-Math.PI / 2);
  c.add(mesh("WashLidLogo", lg, decal("LidLogo"), 0.04, 0.0205 + 0.0013, -0.09));
  washLid.add(c);
}
root.add(washLid);

// ── the spin lid: hinged at its back edge in front of the console, it stands up ──
const spinLid = group("SpinLid", 0, DECK + 0.019, SPIN.z0);
{
  const w = SPIN.x1 - SPIN.x0, d = SPIN.z1 - SPIN.z0, cx = (SPIN.x0 + SPIN.x1) / 2;
  spinLid.add(box("SpinLidFrame", w, 0.0135, d, bodyM, cx, -0.019 + 0.003 + 0.00675, d / 2));
  spinLid.add(box("SpinLidGlass", w - 0.006, 0.0025, d - 0.024, spinM, cx, -0.00125, (d - 0.024) / 2 + 0.003));
  spinLid.add(box("SpinLidStrip", w - 0.006, 0.0025, 0.012, spinStripM, cx, -0.00125, d - 0.021 + 0.006));
  // "ace XL" (console_top.jpg: 84 mm wide, centred 160 mm from the lid's left, 275 mm from its back)
  const lg = flipV(new THREE.PlaneGeometry(0.09, 0.018));
  lg.rotateX(-Math.PI / 2);
  spinLid.add(mesh("SpinLidLogo", lg, decal("SpinLogo"), SPIN.x0 + 0.17, 0.0013, 0.275));
}
root.add(spinLid);

// centre the whole model on z: the body is 549 deep and the back tabs add 21 mm behind it (570 in all)
for (const c of root.children) c.position.z += 0.0105;
const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
fs.writeFileSync(new URL(`../entries/${ID}.gate.json`, import.meta.url), tidyJSON({ sticksOut: {} }));
await exportGLB(root, clips, OUT, {
  ConsolePrint: `${T}/console_print.png`, LidLogo: `${T}/lid_logo.png`, SpinLogo: `${T}/spin_logo.png`,
  ImpellerTex: `${T}/impeller.jpg`, HubTex: `${T}/hub.jpg`, Detergent: `${T}/detergent.jpg`,
}, { dir: `${TEX}/grain`, materials: { Body: { type: "peel_soft" } } });

// ── the two glass lids get a clear coat ──
{
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.read(OUT);
  const R = doc.getRoot();
  const byName = (n) => R.listMaterials().find((m) => m.getName() === n);
  const coatExt = R.listExtensionsUsed().find((e) => e.extensionName === "KHR_materials_clearcoat") || doc.createExtension(KHRMaterialsClearcoat);
  for (const n of ["LidGlass", "SpinGlass", "SpinStrip"]) byName(n).setExtension("KHR_materials_clearcoat", coatExt.createClearcoat().setClearcoatFactor(1).setClearcoatRoughnessFactor(0.03));
  fs.writeFileSync(OUT, await io.writeBinary(doc));
  console.log((fs.statSync(OUT).size / 1048576).toFixed(2), "MB");
}
