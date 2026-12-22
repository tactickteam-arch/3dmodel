// LG P8035SRAZA: 8 kg semi-automatic twin tub in Burgundy. VERIFIED: 810 W x 980 H x 480 D mm (LG's page), the BEE label
// (LG's gallery image 2). The shapes are read off LG's photos (front g1, 3/4 g4, top DZ-3 lids shut and DZ-4 lids open, sides
// DZ-9/10, back DZ-11); the photos are not metrically consistent, so every height but the overall one is ESTIMATED (+-10 mm):
// see private/research/lg_p8035/NOTES.md.
//   y = 0 floor, +z front, metres. The wash tub on the left, the spin tub on the right, the console across the back.
import fs from "node:fs";
import { THREE, mat, mesh, box, group, flipV, inward, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "lg-p8035sraza";
const T = `${TEX}/lg_p8035`;

// ── colours: LG's photos under studio light (g1: the base 70/30/25, the body 228/228/226; g3: the lids 40-77/15-26/17-30), set so
// the gate's renders match them (first renders came out ~1.6x too light on the burgundy) ──
const bodyM = mat("Body", 0xf1f1ef, { rough: 0.42 });
const baseM = mat("Base", 0x3a1612, { rough: 0.38 });
const bandM = mat("Band", 0x3c1014, { rough: 0.2 });
const deckM = mat("Deck", 0x3a1013, { rough: 0.3 });
// the lids: smoked, glossy, see-through burgundy (g1, g3, DZ-3). Metal so the room's reflections take the plastic's own colour: as
// plain gloss they mirrored the studio's overhead light as a white haze (114/95/96 seen from above, against LG's 58/30/30 at the
// console's brightness in DZ-3); 0.85 opaque, so from above the pulsator and the spin tub's fan show through as in DZ-3
// (tuned 19 Dec against g1, g3 and DZ-3 at their own angles). Their front skirts carry LG's view through them (LidFront, below).
const lidEdgeM = mat("LidEdge", 0x2c070b, { metal: 0.85, rough: 0.12, side: THREE.DoubleSide });
const lidTopM = mat("LidTop", 0x34080d, { metal: 0.85, rough: 0.1, opacity: 0.85, side: THREE.DoubleSide });     // the wash and spin windows
const lidEndM = mat("LidEnd", 0xf1f1ef, { rough: 0.35, side: THREE.DoubleSide });                    // the lids' white ends (g1, g4)
const tubM = mat("Tub", 0xdedfe0, { rough: 0.4 });
const basketM = mat("Basket", 0xc2b39e, { rough: 0.5 });                                               // DZ-4: beige
const rimM = mat("BasketRim", 0xf0eee8, { rough: 0.4 });
const darkM = mat("Dark", 0x1b1b1d, { rough: 0.8 });
const knobM = mat("Knob", 0xf4f4f4, { rough: 0.3 });
const gripM = mat("Grip", 0xc9cacd, { metal: 0.35, rough: 0.25 });
const chromeM = mat("Chrome", 0xd4d6da, { metal: 1, rough: 0.15 });
const coverM = mat("SafetyCover", 0xe9e9ec, { rough: 0.05, opacity: 0.35, side: THREE.DoubleSide });   // g4: clear
const fanM = mat("Fan", 0xb9b9be, { rough: 0.3 });
const tex = (n, o = {}) => mat(n, 0xffffff, { rough: 0.45, ...o });

const root = group("LGP8035");
const cab = group("Cabinet");
root.add(cab);

// ── plan outlines and lofts ──
// a rounded rectangle in plan, (x, z) points, the corners' radii [back-left, back-right, front-right, front-left]
function rrect(x0, x1, z0, z1, [rBL, rBR, rFR, rFL], n = 8) {
  const pts = [];
  const arc = (cx, cz, r, a0, a1) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); } };
  arc(x0 + rBL, z0 + rBL, rBL, -Math.PI / 2, -Math.PI);
  arc(x0 + rFL, z1 - rFL, rFL, Math.PI, Math.PI / 2);
  arc(x1 - rFR, z1 - rFR, rFR, Math.PI / 2, 0);
  arc(x1 - rBR, z0 + rBR, rBR, 0, -Math.PI / 2);
  return pts;
}
// points on an ellipse arc about (cx, cz), radii rx x rz, from angle a0 to a1 (the same formula wherever an arc is shared, so
// the points match to the last bit)
const arcPts = (cx, cz, rx, rz, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + rx * Math.cos(a), cz + rz * Math.sin(a)]; });
// rrect with elliptical corners ([rx, rz] each, order back-left, back-right, front-right, front-left) and `ns` extra points along
// each straight side; with ns = 0 it has the same point count and order as rrect, so the two loft together
function erect(x0, x1, z0, z1, [cBL, cBR, cFR, cFL], n = 8, ns = 0) {
  const side = (ax, az, bx, bz) => Array.from({ length: ns }, (_, i) => [ax + (bx - ax) * (i + 1) / (ns + 1), az + (bz - az) * (i + 1) / (ns + 1)]);
  const a1 = arcPts(x0 + cBL[0], z0 + cBL[1], cBL[0], cBL[1], -Math.PI / 2, -Math.PI, n);
  const a2 = arcPts(x0 + cFL[0], z1 - cFL[1], cFL[0], cFL[1], Math.PI, Math.PI / 2, n);
  const a3 = arcPts(x1 - cFR[0], z1 - cFR[1], cFR[0], cFR[1], Math.PI / 2, 0, n);
  const a4 = arcPts(x1 - cBR[0], z0 + cBR[1], cBR[0], cBR[1], 0, -Math.PI / 2, n);
  const last = (a) => a[a.length - 1];
  return [...a1, ...side(...last(a1), ...a2[0]), ...a2, ...side(...last(a2), ...a3[0]), ...a3, ...side(...last(a3), ...a4[0]), ...a4,
    ...side(...last(a4), ...a1[0])];
}
const inset = (x0, x1, z0, z1, r, d, n) => rrect(x0 + d, x1 - d, z0 + d, z1 - d, r.map((v) => Math.max(v - d, 0.002)), n);
const PB = (w, d, rb, rf = rb) => rrect(-w / 2, w / 2, -d / 2, d / 2, [rb, rb, rf, rf]);
const at = (pts, y) => pts.map(([x, z]) => [x, typeof y === "function" ? y(x, z) : y, z]);
// a band through rings of [x, y, z] points (closed loops, all the same length), its faces looking out; `pick` puts a quad in
// the second material when it returns true
function loft(rings, pick = null) {
  const n = rings[0].length, pos = [], idx = [[], []];
  for (const r of rings) for (let i = 0; i <= n; i++) pos.push(...r[i % n]);
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) {
    const a = k * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1;
    const g = pick && [a, b, c, d].every((v) => pick(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2])) ? 1 : 0;
    idx[g].push(a, b, c, c, b, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex([...idx[0], ...idx[1]]);
  if (pick) { g.addGroup(0, idx[0].length, 0); g.addGroup(idx[0].length, idx[1].length, 1); }
  g.computeVertexNormals();
  // the frontmost point of the first ring must face +z
  let f = 0;
  for (let i = 1; i < n; i++) if (rings[0][i][2] > rings[0][f][2]) f = i;
  if (g.attributes.normal.getZ(f) < 0) inward(g);
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2).fill(0.5), 2));
  return g;
}
// a flat or sloped cap over a plan outline (holes: plan outlines or circles), facing up (or down)
function cap(pts, y, holes = [], down = false) {
  const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const h of holes) {
    const p = new THREE.Path();
    if (h.r) p.absarc(h.x, -h.z, h.r, 0, Math.PI * 2, true);
    else { p.moveTo(h[0][0], -h[0][1]); for (const [x, z] of h.slice(1)) p.lineTo(x, -z); }
    s.holes.push(p);
  }
  const g = new THREE.ShapeGeometry(s, 48);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, typeof y === "function" ? y(p.getX(i), p.getZ(i)) : y);
  g.computeVertexNormals();
  if ((g.attributes.normal.getY(0) > 0) === down) inward(g);
  return g;
}
// a surface of revolution about a vertical axis from (r, y) points; `out` = its first segment's face looks away from the axis
function ylathe(name, prof, m, out = true, seg = 72) {
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const n = g.attributes.normal, p = g.attributes.position;
  const radial = p.getX(0) * n.getX(0) + p.getZ(0) * n.getZ(0);
  const dy = prof[1][1] - prof[0][1], dr = prof[1][0] - prof[0][0];
  const faceOut = Math.abs(dy) >= Math.abs(dr) ? radial > 0 : n.getY(0) > 0;
  if (faceOut !== out) inward(g);
  return mesh(name, g, m);
}
const disc = (name, r, m, x, y, z, seg = 72) => {
  const g = new THREE.CircleGeometry(r, seg);
  g.rotateX(-Math.PI / 2);
  flipV(g);
  return mesh(name, g, m, x, y, z);
};

// ── the cabinet: the burgundy base (a lip at its top), the white body widening upward, the burgundy band, the white deck side ──
// (g1: the body 756 wide at its foot, 798 at the band; DZ-9: the base's top 285 mm up, the band 724-750, the deck side to 800)
const B1 = PB(0.756, 0.441, 0.05), LIP = PB(0.766, 0.451, 0.055);
// the deck's and the band's front corners are wide, shallow arcs (ESTIMATED, LG's top photos DZ-3 and DZ-4: the outline leaves the
// side about 65 mm short of the front and meets the front about 110 mm in from the side), where the body below keeps its round ones
const DCR = [0.115, 0.07];
const W1 = PB(0.798, 0.468, 0.055), BAND = erect(-0.403, 0.403, -0.238, 0.238, [[0.058, 0.058], [0.058, 0.058], DCR, DCR]),
  DECK = erect(-0.403, 0.403, -0.239, 0.239, [[0.022, 0.022], [0.022, 0.022], DCR, DCR]);
const Y_LIP = 0.285, Y_BAND = 0.724, Y_DECK = 0.80;
cab.add(mesh("BodyShell", loft([at(B1, Y_LIP + 0.014), at(W1, Y_BAND - 0.002)]), bodyM));
cab.add(mesh("Band", loft([at(W1, Y_BAND - 0.002), at(BAND, Y_BAND), at(BAND, 0.75), at(DECK, 0.752)]), bandM));
cab.add(mesh("DeckSide", loft([at(DECK, 0.752), at(DECK, Y_DECK)]), bodyM));

// ── the base (ESTIMATED, read off LG's front g1, sides DZ-9/DZ-10 and back DZ-11, which agree within ~10 mm): the upper base
// narrows from the lip (756 x 441) to a step 100 mm up (741 x 405), where it overhangs the plinth by 5 mm at the sides and 10 mm
// front and back; the plinth (731 wide at the step, 718 at the floor, 385 deep, its front and back upright: DZ-9) stands on four
// corner feet, 107 mm along the front and back (g1, DZ-11: their inner edges 250 mm either side of the middle), 85 mm (front)
// and 116 mm (back) along the sides (DZ-9). Between the feet it is cut away 30 mm high on the sides and back (DZ-9, DZ-11); on
// the front its edge is a wave of 12 lobes 38 mm apart (g1: the lobes' bottoms 26 mm up, the arches between them 36 mm, the edge
// back at mid height by each foot).
// Fine vertical grooves 38 mm apart run down the front (g1: the white body's rib pitch), each over an arch, so every rib ends in
// a lobe. LG's four unidirectional wheels sit inside the base, out of sight in every photo. ──
const Y_STEP = 0.10, Y_CUT = 0.030, Y_UNDER = 0.045, FOOT_X = 0.25, FOOT_ZF = 0.105, FOOT_ZB = -0.074;
const PITCH = 0.038, LOBE = { mid: 0.031, amp: 0.005 }, GROOVE = 0.00045, RIBS_X = 0.2285;
const wave = (x) => Math.abs(x) <= 0.228 ? LOBE.mid - LOBE.amp * Math.cos((2 * Math.PI * (x - PITCH / 2)) / PITCH)
  : LOBE.mid + LOBE.amp * Math.cos((Math.PI * (Math.abs(x) - 0.228)) / (2 * (FOOT_X - 0.228)));
const groove = (x) => Math.abs(x) > RIBS_X ? 0 : GROOVE * Math.max(0, 1 - Math.abs(x - PITCH * Math.round(x / PITCH)) / (PITCH / 10));
// the plan samples every ring of the base shares, so its lofts line up: ten to a rib across the front, sparse elsewhere, a close
// pair at each foot's edge
const near = (v, list, d) => list.some((u) => Math.abs(u - v) < d);
const pairs = (vals) => vals.flatMap((v) => [v - 0.0004, v + 0.0004]);
const XF = [...Array.from({ length: 167 }, (_, j) => +((j - 83) * PITCH / 10).toFixed(5)).filter((x) => !near(Math.abs(x), [FOOT_X], 0.0015)), ...pairs([-FOOT_X, FOOT_X])].sort((a, b) => a - b);
const XB = [...Array.from({ length: 31 }, (_, j) => +(-0.30 + j * 0.02).toFixed(3)), ...pairs([-FOOT_X, FOOT_X])].sort((a, b) => b - a);
const ZS = [...Array.from({ length: 31 }, (_, j) => +(-0.15 + j * 0.01).toFixed(3)).filter((z) => !near(z, [FOOT_ZF, FOOT_ZB], 0.003)), ...pairs([FOOT_ZB, FOOT_ZF])].sort((a, b) => a - b);
// one ring of the base: a rounded rectangle w x d (corner radius r) through the shared samples, as [x, z, where] (f front, s side,
// b back, c corner), in rrect's order
function baseRing(w, d, r, n = 8) {
  const x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2, pts = [];
  const arc = (cx, cz, a0, a1) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + r * Math.cos(a), cz + r * Math.sin(a), "c"]); } };
  arc(x0 + r, z0 + r, -Math.PI / 2, -Math.PI);
  for (const z of ZS) pts.push([x0, z, "s"]);
  arc(x0 + r, z1 - r, Math.PI, Math.PI / 2);
  for (const x of XF) pts.push([x, z1, "f"]);
  arc(x1 - r, z1 - r, Math.PI / 2, 0);
  for (const z of [...ZS].reverse()) pts.push([x1, z, "s"]);
  arc(x1 - r, z0 + r, 0, -Math.PI / 2);
  for (const x of XB) pts.push([x, z0, "b"]);
  return pts;
}
// the plinth's lower edge: on the floor under the feet, the cut-out's top between them
const edgeY = (x, z, w) => w === "c" ? 0 : w === "f" ? (Math.abs(x) >= FOOT_X ? 0 : wave(x)) : w === "b" ? (Math.abs(x) >= FOOT_X ? 0 : Y_CUT)
  : (z >= FOOT_ZF || z <= FOOT_ZB ? 0 : Y_CUT);
const ring3 = (R, y, ribs = false) => R.map(([x, z, w]) => [x, typeof y === "function" ? y(x, z, w) : y, w === "f" && ribs ? z - groove(x) : z]);
// a loft whose faces look along `dir` at ring k's frontmost point (loft's own test only knows outer walls)
function loftAs(rings, k, dir) {
  const g = loft(rings), n = rings[0].length, nr = g.attributes.normal;
  let f = 0;
  for (let i = 1; i < n; i++) if (rings[k][i][2] > rings[k][f][2]) f = i;
  const v = k * (n + 1) + f;
  if (nr.getX(v) * dir[0] + nr.getY(v) * dir[1] + nr.getZ(v) * dir[2] < 0) inward(g);
  return g;
}
const R_UB = baseRing(0.741, 0.405, 0.045), R_UBI = baseRing(0.735, 0.399, 0.042), R_LIP = baseRing(0.766, 0.451, 0.055);
const R_B1 = baseRing(0.756, 0.441, 0.05), R_PT = baseRing(0.731, 0.385, 0.04), R_PB = baseRing(0.718, 0.385, 0.038);
const R_PI = baseRing(0.710, 0.377, 0.034);       // the plinth's inner face, 4 mm in
const baseInM = mat("BaseInside", 0x1e0b0a, { rough: 0.85 });   // the base's shell inside, in its own shadow
// the upper base (grooved down its front) and the lip at its top
cab.add(mesh("Base", loft([ring3(R_UB, Y_STEP + 0.003, true), ring3(R_B1, Y_LIP - 0.002, true), ring3(R_LIP, Y_LIP), ring3(R_LIP, Y_LIP + 0.012), ring3(R_B1, Y_LIP + 0.014)]), baseM));
// the step: the upper base's rounded lower edge, then its underside over the plinth
cab.add(mesh("BaseStep", loftAs([ring3(R_UB, Y_STEP + 0.003, true), ring3(R_UBI, Y_STEP), ring3(R_PT, Y_STEP)], 2, [0, -1, 0]), baseM));
// the plinth's outer wall, down to the floor under the feet and to the cut-outs between them
cab.add(mesh("Plinth", loftAs([ring3(R_PT, Y_STEP, true), ring3(R_PB, edgeY, true)], 0, [0, 0, 1]), baseM));
// its 4 mm lower rim and the inner face up to the underside, which closes the base
cab.add(mesh("PlinthRim", loftAs([ring3(R_PB, edgeY, true), ring3(R_PI, edgeY), ring3(R_PI, Y_UNDER)], 2, [0, 0, -1]), baseInM));
cab.add(mesh("Underside", cap(PB(0.710, 0.377, 0.034), Y_UNDER, [], true), darkM));

// the openings in the burgundy deck (DZ-4): the wash tub's on the left, the spin tub's round one on the right
const WO = rrect(-0.37, 0.035, -0.095, 0.215, [0.05, 0.05, 0.05, 0.05]);
const WC = { x: -0.13, z: 0.07 }, SC = { x: 0.216, z: 0.068 };
cab.add(mesh("Deck", cap(DECK, Y_DECK, [WO, { x: SC.x, z: SC.z, r: 0.135 }]), deckM));
// the wash tub: the opening's wall, a ledge, the tub and the Roller Jet pulsator (DZ-4, centre and three rollers)
{
  const g = loft([at(WO, Y_DECK), at(WO, 0.765)]);
  inward(g);
  cab.add(mesh("WashWell", g, tubM));
  cab.add(mesh("WashLedge", cap(WO, 0.765, [{ x: WC.x, z: WC.z, r: 0.137 }]), tubM));
  const t = ylathe("WashTub", [[0.137, 0.765], [0.137, 0.43], [0.127, 0.415]], tubM, false);
  t.position.set(WC.x, 0, WC.z);
  cab.add(t);
  cab.add(disc("Pulsator", 0.128, tex("Pulsator"), WC.x, 0.416, WC.z));
}
// the spin tub: a burgundy well, the basket's white rim, its beige wall and floor (DZ-4)
{
  const w = ylathe("SpinWell", [[0.135, Y_DECK], [0.135, 0.772], [0.118, 0.772]], deckM, false);
  w.position.set(SC.x, 0, SC.z);
  cab.add(w);
  const r = ylathe("BasketRim", [[0.131, 0.772], [0.131, 0.782], [0.125, 0.789], [0.116, 0.786]], rimM, true);
  r.position.set(SC.x, 0, SC.z);
  cab.add(r);
  const b = ylathe("BasketWall", [[0.116, 0.786], [0.116, 0.53]], basketM, false);
  b.position.set(SC.x, 0, SC.z);
  cab.add(b);
  cab.add(disc("BasketFloor", 0.116, tex("BasketFloor"), SC.x, 0.53, SC.z));
}

// ── the console across the back: white, its burgundy face sloping ~40 deg (ESTIMATED from DZ-3, DZ-9 and g1), the back rim the
// highest point at 980 mm (LG's height) ──
const CON = { zf: -0.115, yf: 0.875, zt: -0.196, yt: 0.943, x0: -0.398, x1: 0.398 };
{
  const s = new THREE.Shape();
  s.moveTo(CON.zf, Y_DECK - 0.002); s.lineTo(CON.zf, CON.yf); s.lineTo(CON.zt, CON.yt);
  s.quadraticCurveTo(-0.201, 0.977, -0.218, 0.98);
  s.quadraticCurveTo(-0.238, 0.98, -0.2385, 0.962);
  s.lineTo(-0.2385, Y_DECK - 0.002); s.lineTo(CON.zf, Y_DECK - 0.002);
  const g = new THREE.ExtrudeGeometry(s, { depth: CON.x1 - CON.x0, bevelEnabled: false, curveSegments: 8 });
  g.rotateY(-Math.PI / 2);
  root.add(mesh("Console", g, bodyM, CON.x1, 0, 0));
}
// the face's frame: u across (+x) from its middle, v down the slope from its top edge, n out of the face
const FACE = JSON.parse(fs.readFileSync(`${T}/console.json`, "utf8"));
const FW = (FACE.face[2] - FACE.face[0]) / 1000, FH = (FACE.face[3] - FACE.face[1]) / 1000;
const slope = new THREE.Vector3(0, CON.yf - CON.yt, CON.zf - CON.zt).normalize();
const nrm = new THREE.Vector3(0, -slope.z, slope.y);
if (nrm.y < 0) nrm.negate();
const faceAt = (umm, vmm, lift = 0) => new THREE.Vector3(umm / 1000, CON.yt, CON.zt).addScaledVector(slope, vmm / 1000).addScaledVector(nrm, lift);
const faceQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), slope.clone().negate(), nrm));
{
  const p = mesh("ConsoleFace", flipV(new THREE.PlaneGeometry(FW, FH)), tex("ConsoleFace", { rough: 0.25 }));
  p.position.copy(faceAt(0, FH * 500, 0.0012));
  p.quaternion.copy(faceQ);
  root.add(p);
  // the four knobs (DZ-3: white dials 49.6 mm across, a grey grip along the slope; g1: they stand ~45 mm off the face)
  const upQ = (o, at) => {
    o.position.copy(at);
    o.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), nrm));
    const lz = new THREE.Vector3(0, 0, 1).applyQuaternion(o.quaternion);
    o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(nrm, Math.atan2(lz.clone().cross(slope).dot(nrm), lz.dot(slope))));
  };
  for (const [u, v] of FACE.knobs) {
    const k = group("Knob");
    upQ(k, faceAt(u, v, 0));
    k.add(ylathe("KnobDial", [[FACE.knobR / 1000 - 0.001, -0.001], [FACE.knobR / 1000 - 0.001, 0.010], [FACE.knobR / 1000 - 0.004, 0.014], [0, 0.014]], knobM, true, 48));
    k.add(mesh("KnobGrip", new THREE.BoxGeometry(0.012, 0.03, 0.046), gripM, 0, 0.014 + 0.015 - 0.001, 0));
    root.add(k);
  }
  // the Water Selector's slide button and the inlet nozzle (DZ-3, g1), white
  const sb = group("WaterSelector");
  upQ(sb, faceAt(FACE.slideButton[0], FACE.slideButton[1], 0));
  sb.add(mesh("SlideButton", new THREE.CylinderGeometry(0.0085, 0.0095, 0.012, 24), knobM, 0, 0.005, 0));
  root.add(sb);
  const nz = group("Nozzle");
  upQ(nz, faceAt(FACE.nozzle[0], FACE.nozzle[1], 0));
  nz.add(mesh("NozzleBody", new THREE.CylinderGeometry(0.007, 0.009, 0.026, 20), knobM, 0, 0.012, 0));
  root.add(nz);
}

// ── the lids: LG's are smooth domes (g1, g3, DZ-3, DZ-9). Each is a translucent burgundy shell that rises from the level of the white
// end pieces (Yw) at its front and outer edges to a crown about 75 mm higher, rolling over like a quarter ellipse (DZ-9: the front
// rolls down over the last ~85 mm in a near-circular arc; the sides roll in ~50 mm), with a big sweeping arc at each outer front
// corner (DZ-3: the lid's outline leaves the side about 210 mm short of the front and meets the front about 140 mm in from the
// side). The white end pieces fill what is left to the body's outline: flat on top at Yw, widening round the front corners to
// ~80 mm (g1: ~135 mm across the front face). The two lids meet at the split as one continuous dome. All of it ESTIMATED from the
// photos (+-10 mm; the photos are not metrically consistent, see NOTES.md). ──
const LZ0 = -0.113, LZ1 = 0.241, XO = 0.405, XL = 0.36, SPLIT = 0.05;      // 810 wide over the lids, the lids' own outline 720
const RX = 0.14, RZ = 0.21;                // the lids' outer front corner arcs
const WX = 0.117, WZ = 0.072;             // the white ends' outer front corner arcs (2 mm outside the deck's)
const Yw = 0.815, YE = 0.825;              // the lids' edge, and the white ends' top (a 10 mm step up from the lid)
const R_FRONT = 0.085, R_SIDE = 0.06;      // how far in the roll reaches (DZ-9, DZ-3)
const NC = 14, NS = 6;                     // samples per corner arc, extra points along each straight side
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
// the crown's height along the lid: the console's foot level at the hinge (so the lid can swing back past the console: the top may
// rise from the hinge at 45 deg at most), rising to ~892 mm and easing down a little towards the front
const crown = (z) => 0.875 + 0.012 * smooth((z - LZ0) / 0.08) - 0.006 * smooth((z - 0.03) / 0.2);
// the lids' common outline on its front and outer sides (not the back, which meets the console, nor the split): a polyline, each
// segment with its inward normal, to measure the distance to the nearest edge
const EDGE = (() => {
  const pts = [[-XL, LZ0], ...arcPts(-XL + RX, LZ1 - RZ, RX, RZ, Math.PI, Math.PI / 2, 40), ...arcPts(XL - RX, LZ1 - RZ, RX, RZ, Math.PI / 2, 0, 40), [XL, LZ0]];
  return pts.slice(0, -1).map((a, i) => {
    const b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    return { a, dx, dz, L, nx: dz / L, nz: -dx / L };
  }).filter((e) => e.L > 1e-9);
})();
// the distance from (x, z) to the nearest roll edge, and that edge's roll width
function edgeDist(x, z) {
  let best = 1e9, R = R_SIDE;
  for (const e of EDGE) {
    const t = Math.min(1, Math.max(0, ((x - e.a[0]) * e.dx + (z - e.a[1]) * e.dz) / (e.L * e.L)));
    const d = Math.hypot(x - e.a[0] - t * e.dx, z - e.a[1] - t * e.dz);
    if (d < best) { best = d; R = R_SIDE + (R_FRONT - R_SIDE) * e.nz * e.nz; }
  }
  return [best, R];
}
// the lid's top at (x, z)
const lidY = (x, z) => { const [d, R] = edgeDist(x, z); return Yw + (crown(z) - Yw) * Math.sin(Math.PI / 2 * Math.min(1, d / R)); };
// the lid's lower edge (the front skirt runs down over the deck side to the band, g1)
const ybot = (x, z) => Y_DECK + 0.001 - 0.049 * smooth((z - 0.17) / 0.06);
// the rings of a lid's top, from its outline in to its middle, closer together near the edge where the roll is
const SCALES = [1, 0.985, 0.96, 0.93, 0.895, 0.855, 0.81, 0.76, 0.705, 0.645, 0.58, 0.51, 0.44, 0.36, 0.28, 0.2, 0.12, 0.05, 0];
// the white end piece's plan: the body's outline side (outer path) and the lid's arc (inner path), from the back to the front
// (sgn -1 on the left, +1 on the right). Both end at the front edge, the outer at the white's own corner, the inner at the lid's.
function endPaths(sgn) {
  const f = (x) => sgn * x;
  const along = (a, b, k) => Array.from({ length: k }, (_, i) => [a[0] + (b[0] - a[0]) * (i + 1) / (k + 1), a[1] + (b[1] - a[1]) * (i + 1) / (k + 1)]);
  const A = [f(XL), LZ0], B = [f(XO), LZ0], C = [f(XO), LZ1 - WZ];
  const arcO = sgn < 0 ? arcPts(-XO + WX, LZ1 - WZ, WX, WZ, Math.PI, Math.PI / 2, NC) : arcPts(XO - WX, LZ1 - WZ, WX, WZ, Math.PI / 2, 0, NC).reverse();
  const E = sgn < 0 ? [-XL + RX, LZ1] : [XL - RX, LZ1];
  const outer = [A, B, ...along(B, C, 6), ...arcO, ...along(arcO[arcO.length - 1], E, 3), E];
  // the lid's own arc: from the front edge round to where the lid's side starts (the same samples as the lid's outline)
  const arcL = sgn < 0 ? arcPts(-XL + RX, LZ1 - RZ, RX, RZ, Math.PI, Math.PI / 2, NC) : arcPts(XL - RX, LZ1 - RZ, RX, RZ, Math.PI / 2, 0, NC).reverse();
  const inner = sgn < 0 ? [...arcL].reverse() : [...arcL].reverse();     // front edge -> side
  const S = [f(XL), LZ1 - RZ];
  return { outer, inner: [...inner, ...along(S, A, 4), A] };
}
// a lid: its top (the dome), its rim (the wall round the outline, down to ybot) and, on its outer end, its white end piece
function lid(name, pivot, xs, outerLeft) {
  const gr = group(name, ...pivot);
  const inner = group(`${name}Geo`, -pivot[0], -pivot[1], -pivot[2]);
  const [xa, xb] = xs, small = [0.004, 0.004], big = [RX, RZ];
  const P = erect(xa, xb, LZ0, LZ1, outerLeft ? [[0.005, 0.005], small, small, big] : [small, [0.005, 0.005], big, small], NC, NS);
  const cx = P.reduce((a, p) => a + p[0], 0) / P.length, cz = P.reduce((a, p) => a + p[1], 0) / P.length;
  const rings = SCALES.map((s) => at(P.map(([x, z]) => [cx + (x - cx) * s, cz + (z - cz) * s]), lidY));
  const top = loftAs(rings, 1, [0, 1, 0]);
  inner.add(mesh(`${name}Top`, top, lidTopM));
  inner.add(mesh(`${name}Rim`, loft([at(P, ybot), at(P, lidY)]), lidEdgeM));
  const { outer, inner: lidArc } = endPaths(outerLeft ? -1 : 1);
  // the white end: flat on top, its wall down to the lid's lower edge round the outer path
  const poly = [...outer.slice(0, -1), ...lidArc.slice(0, -1)], sg = outerLeft ? -1 : 1;
  inner.add(mesh(`${name}End`, cap(poly, YE), lidEndM));
  // and the step from the white end down to the lid's edge, facing the lid
  inner.add(mesh(`${name}EndStep`, strip(lidArc.map(([x, z]) => [x, YE, z]), lidArc.map(([x, z]) => [x, lidY(x, z), z]), [sg * (XO - 0.01), 0.8, 0]), lidEndM));
  inner.add(mesh(`${name}EndWall`, strip(outer.map(([x, z]) => [x, YE, z]), outer.map(([x, z]) => [x, ybot(x, z), z]), [(xa + xb) / 2, 0.8, (LZ0 + LZ1) / 2]), lidEndM));
  gr.add(inner);
  root.add(gr);
  return [gr, inner];
}
// a wall between two open paths of [x, y, z] points (top, bottom), its faces looking away from `inside`
function strip(top, bot, inside) {
  const n = top.length, pos = [], idx = [];
  for (let i = 0; i < n; i++) pos.push(...top[i], ...bot[i]);
  for (let i = 0; i < n - 1; i++) { const a = 2 * i, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, c, b, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const k = Math.floor(n / 2), nr = g.attributes.normal;
  const out = (top[k][0] - inside[0]) * nr.getX(2 * k) + (top[k][2] - inside[2]) * nr.getZ(2 * k);
  if (out < 0) inward(g);
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2).fill(0.5), 2));
  return g;
}
// the wash lid: hinged at its left end, low by the band (g4, DZ-4: it folds over and hangs down the left side), so its
// skirt swings out and never into the body
const [washLid, washGeo] = lid("WashLid", [-XO, 0.752, 0], [-XL, SPLIT - 0.0015], true);
// the spin lid: hinged along its back edge at the console's foot (g4: it stands up), the WindJetDry badge on it (DZ-3: a
// chrome ring 190 mm across, its centre 225 mm right of the middle, 30 mm in front of it)
const [spinLid, spinGeo] = lid("SpinLid", [0, CON.yf, LZ0], [SPLIT + 0.0015, XL], false);
const BADGE = { x: 0.225, z: 0.03, r: 0.095, h: 0.007 };
// the lid's top under the badge, and how it slopes
const badgeY = lidY(BADGE.x, BADGE.z), badgeTilt = Math.atan2(lidY(BADGE.x, BADGE.z - 0.01) - lidY(BADGE.x, BADGE.z + 0.01), 0.02);
{
  const b = group("WindJetDry", BADGE.x, badgeY - 0.003, BADGE.z);
  b.rotation.x = badgeTilt;
  b.add(ylathe("BadgeRing", [[BADGE.r, 0], [BADGE.r, BADGE.h - 0.002], [BADGE.r - 0.003, BADGE.h]], chromeM, true, 72));
  b.add(disc("BadgeFace", BADGE.r - 0.003, tex("WindJetDry", { rough: 0.3 }), 0, BADGE.h, 0));
  spinGeo.add(b);
}
// each lid's front skirt as LG's photo shows it through the smoked plastic (g1): the row of dark cells between the lid's inner ribs,
// over its lighter lip; redrawn by tex_lg_p8035.py (lidfront) from g1's own colours, on a flat face 0.9 mm off the skirt, from the
// skirt's foot by the band (752 mm) to its top edge (815 mm). One picture: the wash lid's front on top, the spin lid's below.
const lidFrontM = tex("LidFront", { rough: 0.3 });
// (only the straight part of the front: the lids' corners sweep back from it, and LG's cells stop at its white ends too)
// texture x range of each picture: the wash lid's -357.3 .. 44.5 mm, the spin lid's 55.5 .. 357.5 mm (the picture's 1208 of 1607 px)
for (const [gr, x0, x1, v0, v1, u0, u1] of [[washGeo, -(XL - RX), 0.0445, 0, 248 / 504, (-(XL - RX) + 0.3573) / 0.4018, 1],
  [spinGeo, 0.0555, XL - RX, 256 / 504, 1, 0, (1208 / 1607) * (XL - RX - 0.0555) / 0.302]]) {
  const g = flipV(new THREE.PlaneGeometry(x1 - x0, 0.0625));
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
  gr.add(mesh("LidFront", g, lidFrontM, (x0 + x1) / 2, 0.7525 + 0.03125, LZ1 + 0.0009));
}
// the spin tub's clear inner lid under the spin lid, with its fan grille (g4), hinged at the back of the spin opening
const COV = { x0: SC.x - 0.15, x1: SC.x + 0.15, z0: SC.z - 0.152, z1: SC.z + 0.148, y: Y_DECK + 0.004 };
const cover = group("SpinInnerLid", 0, COV.y, COV.z0);
{
  const inner = group("SpinInnerLidGeo", 0, -COV.y, -COV.z0);
  const P = rrect(COV.x0, COV.x1, COV.z0, COV.z1, [0.02, 0.02, 0.02, 0.02]);
  inner.add(mesh("CoverPlate", cap(P, COV.y + 0.002), coverM));
  inner.add(mesh("CoverEdge", loft([at(P, COV.y), at(P, COV.y + 0.002)]), coverM));
  const fan = group("Fan", SC.x, COV.y - 0.014, SC.z);       // under the plate, in the spin well when shut
  fan.add(ylathe("FanRing", [[0.1, 0], [0.1, 0.012], [0.094, 0.012], [0.094, 0.001]], fanM, true, 64));
  fan.add(ylathe("FanHub", [[0.024, 0], [0.024, 0.014], [0, 0.016]], fanM, true, 32));
  for (let i = 0; i < 6; i++) {
    const bl = mesh("FanBlade", new THREE.BoxGeometry(0.072, 0.002, 0.026), fanM, 0, 0.007, 0);
    const a = (i * Math.PI) / 3;
    bl.position.set(Math.cos(a) * 0.059, 0.007, -Math.sin(a) * 0.059);
    bl.rotation.set(0.5, a, 0, "YXZ");
    fan.add(bl);
  }
  inner.add(fan);
  cover.add(inner);
}
spinLid.parent.add(cover);

// ── the energy label: this model's own BEE label (LG's gallery image 2, "Model No.: P8035SRAZA"), redrawn at 12 px/mm, a die-cut
// sticker with an arched top, 0.8 mm proud, where g1 has it: its centre 219 mm right of the middle, its top at the band ──
const zFront = (y) => (0.441 + (0.468 - 0.441) * (y - Y_LIP - 0.014) / (Y_BAND - 0.002 - Y_LIP - 0.014)) / 2;
{
  const geo = JSON.parse(fs.readFileSync(`${T}/label_geo.json`, "utf8"));
  const lw = geo.w_mm / 1000, lh = geo.h_mm / 1000, ary = geo.arch_ry_mm / 1000;
  const sh = new THREE.Shape();
  sh.moveTo(-lw / 2, -lh); sh.lineTo(lw / 2, -lh); sh.lineTo(lw / 2, -ary);
  sh.absellipse(0, -ary, lw / 2, ary, 0, Math.PI, false);
  sh.lineTo(-lw / 2, -lh);
  const g = new THREE.ShapeGeometry(sh, 32);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + lw / 2) / lw, -pos.getY(i) / lh);
  const top = Y_BAND - 0.003 - geo.top_below_band_mm / 1000;
  const l = mesh("EnergyLabel", g, mat("EnergyLabel", 0xffffff, { rough: 0.45, opacity: 0.999 }), geo.cx_mm / 1000, top, zFront(top) + 0.0008);
  l.rotation.x = Math.atan2(0.468 - 0.441, 2 * (Y_BAND - Y_LIP - 0.016));
  cab.add(l);
}
// ── the back (DZ-11, straightened): the white body's service cover and stickers, the base's cord exit, drain outlet and plug
// holder; each on the flat between the rounded corners (the texture's outer 7 % is those corners) ──
function backQuad(name, y0, y1, w0, w1, d0, d1, r0, r1, m, v0 = 0, v1 = 1) {
  const pts = [], uvs = [];
  const zb = (d) => -d / 2 - 0.0015;
  const e0 = w0 / 2 - r0, e1 = w1 / 2 - r1, u0 = r0 / w0, u1 = r1 / w1;
  // seen from behind: the photo's left is +x
  pts.push(e1, y1, zb(d1), -e1, y1, zb(d1), -e0, y0, zb(d0), e0, y0, zb(d0));
  uvs.push(u1, v0, 1 - u1, v0, 1 - u0, v1, u0, v1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  if (g.attributes.normal.getZ(0) > 0) inward(g);
  cab.add(mesh(name, g, m));
}
backQuad("BackBody", Y_LIP + 0.014, Y_BAND - 0.002, 0.756, 0.798, 0.441, 0.468, 0.05, 0.055, tex("BackBody", { rough: 0.45 }));
// the base's back picture (DZ-11 from the lip down to the cut-out) in two: above the step (its shadow line 71 % down the picture)
// on the upper base, below it on the plinth
const backBaseM = tex("BackBase", { rough: 0.4 }), V_STEP = 0.713;
backQuad("BackBase", Y_STEP + 0.003, Y_LIP - 0.002, 0.741, 0.756, 0.405, 0.441, 0.045, 0.05, backBaseM, 0, V_STEP);
backQuad("BackPlinth", Y_CUT, Y_STEP - 0.002, 0.7219, 0.7307, 0.385, 0.385, 0.0386, 0.04, backBaseM, V_STEP + 0.004, 1);

// ── parts, the hotspots' anchors, export ──
const parts = productParts(PRODUCTS, ID);
root.updateMatrixWorld(true);
const v3 = (v) => v.toArray().map((n) => +n.toFixed(4));
console.log("hotspots: pulsator", [WC.x, 0.4175, WC.z], "badge", v3(new THREE.Vector3(BADGE.x, badgeY + BADGE.h - 0.002, BADGE.z)), "badge normal", v3(new THREE.Vector3(0, Math.cos(badgeTilt), Math.sin(badgeTilt))),
  "wash knob", v3(faceAt(FACE.knobs[1][0], FACE.knobs[1][1], 0.03)), "normal", v3(nrm), "base front z at 0.16", +((0.405 + (0.441 - 0.405) * (0.16 - Y_STEP - 0.003) / (Y_LIP - Y_STEP - 0.005)) / 2).toFixed(4));
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
await exportGLB(root, clips, OUT, {
  ConsoleFace: `${T}/console.jpg`, LidFront: `${T}/lid_front.jpg`, Pulsator: `${T}/pulsator.jpg`, BasketFloor: `${T}/basket.jpg`, WindJetDry: `${T}/disc.jpg`,
  EnergyLabel: `${T}/label.jpg`, BackBody: `${T}/back_body.jpg`, BackBase: `${T}/back_base.jpg`,
}, { dir: `${TEX}/grain`, materials: {
  // Grain (BENCHMARK.md section 10): the white body and the burgundy base the soft peel of LG's moulded plastic; nothing on the
  // glossy lids, the band, the prints or the labels
  Body: { type: "peel_soft" }, Base: { type: "peel_soft" },
} });
