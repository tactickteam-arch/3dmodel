// Haier HRD-2112CPSA-N, 190 L 2 star direct-cool single door with the printed flower door and the recess handle (a chrome
// strip down its left), in the two colours Haier India shows on this body: Purple Sienna (HRD-2112CPSA-N, the one in
// Sangeetha's item master, the default) and Teal Sienna (HRD-2112CTSA-N). One body, so one GLB with the colours as
// KHR_materials_variants. Built to Haier India's published size, 530 W x 1218 H x 628 D mm.
// ESTIMATED from sister models (owner's rule of 20 Dec 2026, NOTES.md): Haier shows this model only from the front and the
// back. The door, its print, handle, mark, feet, back and open bay are read off those two pictures (both colours). The
// sides and the door's edge are taken from the dark navy edge Haier's rear photos show on both colours, and the door's
// thickness from Haier's 3/4 views of the HRD-2103BNSA-P, the 190 L of the same published size (530 x 628 x 1218 mm). The
// inside is the 190 L HRD-2103PRIA / HRD-2103PMG-P's (Haier shows those open), minus the base drawer and stand: their door is
// as tall as this one (1173 mm against 1168), so the cabinet's top part, its shelves and the door's pockets are theirs, put
// 92 mm lower, the vegetable case standing near the floor as on the other direct-cool single doors. Their door's egg tray is
// kept (Haier's page for this model names no egg tray, and does not say there is none). Copied from make_haier_hrd2103pria.mjs and changed.
// usage: node make_haier_hrd2112.mjs <entry .json, never products.json> <tex dir> <out.glb>
import fs from "node:fs";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsVariants, KHRMaterialsClearcoat } from "@gltf-transform/extensions";
import { THREE, mat, mesh, box, faced, group, flipV, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";
import { LGStock } from "./stock_lg.mjs";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "haier-hrd-2112cpsa-n";
const T = `${TEX}/haier_hrd2112`;
const C = JSON.parse(fs.readFileSync(`${T}/colours.json`, "utf8"));

// ── size (metres) ──
const W = 0.530, H = 1.218, D = 0.628;                 // Haier India: 530 x 628 x 1218 mm (W x D x H)
const zB = -D / 2;
const hOut = 0.006;                                    // the chrome handle strip stands 6 mm off the door (ESTIMATED: recess handle, no side photo)
const T_ = 0.085;                                      // the door (ESTIMATED: the 3/4 views of the HRD-2103BNSA-P, same published size: 90 mm)
const zFace = D / 2 - hOut;                            // the door's face; the strip stands out to the published depth
const zDoor = zFace - T_;                              // the door's back
const zFront = zDoor - 0.008;                          // the cabinet's front (an 8 mm gasket gap, ESTIMATED as the 2103 family)
const cabBot = 0.046, cabTop = 1.208;                  // the cabinet on its feet; its top 10 mm under the door's
const standTop = cabBot, standBackTop = cabBot + 0.008;
const doorBot = 0.050, doorTop = H, dh = doorTop - doorBot;   // the door's foot (front: the feet are 45 px of 1105, 50 mm)
const wall = 0.028, inW = W - 2 * wall;                // the HRD-2103's cavity: 474 mm wide
const SH = 0.092;                                      // the HRD-2103's inside, put this much lower (its ceiling 1285 -> 1193 mm)
const floorIn = 0.088, ceil = 1.285 - SH;              // the cavity's floor and ceiling
const zIn = zB + 0.05;                                 // the cavity's back (ESTIMATED: a 50 mm back wall)
const bayTop = 0.27, bayD = 0.12;                      // the compressor bay (rear photo: open to 270 mm; its depth ESTIMATED)
const stepTop = bayTop + 0.03, stepZ = zB + bayD + 0.03;   // the hump the bay makes in the cavity's back (ESTIMATED)
// inside: the HRD-2103PMG-P's open photo (Haier, 190 L), heights up from the floor, lowered by SH
const fbBot = 1.081 - SH, fbTop = 1.264 - SH, fbX0 = -0.225, fbX1 = 0.221;   // the freezer box
const flX0 = -0.191, flX1 = 0.171, flY0 = 1.104 - SH, flY1 = 1.240 - SH;     // its frosted flap
const pnX0 = 0.171;                                    // the control panel, right of the flap
const ctBot = 1.009 - SH, ctTop = 1.078 - SH;          // the chiller tray
const s1 = 0.858 - SH, s2 = 0.732 - SH, s3 = 0.604 - SH;   // the three glass shelves' tops
const coverY = 0.443 - SH;                             // the vegetable case's cover
const vbBot = floorIn + 0.004, vbTop = coverY - 0.0185;   // the vegetable case (its top just under the cover's 18 mm front band)
// the door: its liner stands 25 mm into the cabinet; the pockets hang off it (the 190 L's open door: floors and heights up
// from the door's foot; depths ESTIMATED)
const pw = W - 0.002, rC = 0.012;                      // the door's top corners rounded 12 mm
const linerFace = 0.025;
const BK = {
  top: { y: 1.016, d: 0.08, h: 0.094 },
  half: { y: 0.836, d: 0.07, h: 0.056 },               // two side by side on the rib
  halfL: { y: 0.662, d: 0.07, h: 0.054 },              // one, on the hinge side
  big: { y: 0.316, d: 0.10, h: 0.133 },                // ESTIMATED from the open-door photo; 14 mm lower (22 Dec 2026) so its top is under the lowest glass shelf, which slid through its hinge-side end
  bottle: { y: 0.048, d: 0.09, h: 0.121 },
};
const zLiner = zDoor - linerFace;
const frontFridge = zLiner - BK.bottle.d - 0.012;      // shelves and boxes stop short of the deepest pocket
const fbZ1 = zLiner - BK.top.d - 0.03;                 // the freezer box's front, 30 mm short of the top pocket
const ctZ1 = zLiner - BK.half.d - 0.012;               // the chiller tray's front, short of the half pockets

// ── the colours: the print (door_<slug>.jpg) and the navy edge Haier's rear photos show on both ──
const rgb = (a) => (a[0] << 16) | (a[1] << 8) | a[2];
const FIN = [["purple_sienna", "Purple Sienna", "HRD-2112CPSA-N"], ["teal_sienna", "Teal Sienna", "HRD-2112CTSA-N"]].map(([slug, name, code]) => {
  const c = C.colours[slug];
  return { slug, name, variant: name, code, edge: rgb(c.edge), side: rgb(c.side), top: rgb(c.side) };
});
const F0 = FIN[0];
const DOOR = { metal: 0.25, rough: 0.42, coat: [0.35, 0.18] };   // printed steel under a gloss film (the HRD-2742's)

// ── materials ──
const doorFace = mat("DoorFace", 0xffffff, { metal: DOOR.metal, rough: DOOR.rough });
const doorEdge = mat("DoorEdge", F0.edge, { metal: 0.3, rough: 0.45 });
const sidePaint = mat("SidePaint", F0.side, { metal: 0.3, rough: 0.45 });
const topPaint = mat("TopPaint", F0.top, { metal: 0.15, rough: 0.6 });
const footM = mat("Foot", rgb(C.foot), { rough: 0.6 });
const markM = mat("HaierMark", 0xffffff, { rough: 0.45, opacity: 0.999 });
const flapPrint = mat("Print_freezer", 0xffffff, { rough: 0.4, opacity: 0.999 });
const rearM = mat("RearPlate", 0xffffff, { metal: 0.3, rough: 0.55 });
const bayM = mat("Bay", 0xffffff, { rough: 0.7 });
const bayDark = mat("BayDark", 0x141518, { rough: 0.85 });
const chrome = mat("Chrome", 0xd4d7db, { metal: 1, rough: 0.14 });
const dark = mat("DarkPlastic", 0x1d1e21, { rough: 0.7 });
const hingeM = mat("HingeCover", 0x2a2b2e, { rough: 0.55 });
const liner = mat("Liner", 0xf1f3f5, { rough: 0.6 });
const linerSide = mat("LinerSide", 0xe4e8ec, { rough: 0.65 });
const linerDk = mat("LinerGrey", 0xd5d9de, { rough: 0.6 });
const gasket = mat("Gasket", 0x8d9196, { rough: 0.85 });
const white = mat("WhitePlastic", 0xf6f7f8, { rough: 0.45 });
const clear = mat("ClearPlastic", 0xd3e0ea, { rough: 0.12, opacity: 0.5, side: THREE.DoubleSide });
const clearLight = mat("ClearPlasticLight", 0xe3ebf2, { rough: 0.12, opacity: 0.26, side: THREE.DoubleSide });
const clearRib = mat("ClearRib", 0xeef4fa, { rough: 0.3, opacity: 0.92 });
const flapM = mat("FlapClear", 0xe4e9ee, { rough: 0.35, opacity: 0.62, side: THREE.DoubleSide });   // frosted (open photo)
const frosted = mat("Frosted", 0xe6eef6, { rough: 0.45, opacity: 0.8 });
const glass = mat("TemperedGlass", 0xa9cdd6, { rough: 0.05, opacity: 0.55, side: THREE.DoubleSide });
const glassRim = mat("ShelfRim", 0xe3e7ea, { rough: 0.45 });
const lampM = mat("LedLamp", 0xffffff, { emissive: 0xf4f8ff, emissiveIntensity: 1.5 });
const evapM = mat("FreezerWall", 0xdfe3e8, { metal: 0.3, rough: 0.45 });
const cordM = mat("Cord", 0x2b2d31, { rough: 0.6 });
const plugM = mat("Plug", 0x2f3135, { rough: 0.5 });
const pinM = mat("Pin", 0xb7bbc0, { metal: 0.9, rough: 0.3 });
const stock = LGStock({ T3: `${TEX}/lg_glt3426`, TF: `${TEX}/food`, BR: `${TEX}/brands`, BRT: `${TEX}/brands/small` });

// ── small builders ──
const cyl = (name, rt, rb, h, m, x, y, z, seg = 16) => mesh(name, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);
const plane = (name, w, h, m, x, y, z) => mesh(name, flipV(new THREE.PlaneGeometry(w, h)), m, x, y, z);
function flipFaces(geo) {
  if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]);
  const idx = geo.index;
  for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i + 1); idx.setX(i + 1, idx.getX(i + 2)); idx.setX(i + 2, a); }
  const n = geo.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return geo;
}
function leaveOut(grp, keep, why) {
  if (!grp) return;
  grp.updateMatrixWorld(true);
  const out = [];
  for (const c of [...grp.children]) if (keep.some((k) => new THREE.Box3().setFromObject(c).intersectsBox(k))) { out.push(c.name); c.removeFromParent(); }
  if (out.length) console.log(`left out (${why}): ${out.join(", ")}`);
}
const B3 = (x0, y0, z0, x1, y1, z1) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
// a rounded-top outline, centred on x, from y 0 to h (counter-clockwise)
function topRounded(w, h, r) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - r); s.quadraticCurveTo(w / 2, h, w / 2 - r, h);
  s.lineTo(-w / 2 + r, h); s.quadraticCurveTo(-w / 2, h, -w / 2, h - r); s.lineTo(-w / 2, 0);
  return s;
}
// a shape's flat face with UVs over its box (glTF: v down from the top)
function flat(shape, w, h, seg = 8) {
  const g = new THREE.ShapeGeometry(shape, seg), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, (h - p.getY(i)) / h);
  return g;
}
// only the sides of a shape pushed back `depth` (its caps are made apart)
function sidesOf(shape, depth, seg = 8) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: seg }), s = g.groups[1], out = new THREE.BufferGeometry();
  for (const k of ["position", "normal", "uv"]) { const a = g.attributes[k]; out.setAttribute(k, new THREE.Float32BufferAttribute(a.array.slice(s.start * a.itemSize, (s.start + s.count) * a.itemSize), a.itemSize)); }
  return out;
}
// a rounded-ended slot, w x h, lying in its own x-y plane
function pill(w, h) {
  const r = Math.min(w, h) / 2, s = new THREE.Shape();
  s.moveTo(-w / 2, -h / 2 + r); s.absarc(0, -h / 2 + r, r, Math.PI, 2 * Math.PI, false); s.lineTo(w / 2, h / 2 - r); s.absarc(0, h / 2 - r, r, 0, Math.PI, false); s.lineTo(-w / 2, -h / 2 + r);
  return new THREE.ShapeGeometry(s, 8);
}
// a clear door pocket, open at the top; origin at its floor's middle on the face of the door's liner
function pocket(name, w, dep, h) {
  const g = group(name, 0, 0, -linerFace);
  g.add(box(name + "Floor", w, 0.004, dep, clear, 0, 0.002, -dep / 2));
  g.add(box(name + "Lip", w, h * 0.85, 0.004, clear, 0, h * 0.425, -dep + 0.002));
  g.add(box(name + "EndL", 0.004, h, dep, clear, -w / 2 + 0.002, h / 2, -dep / 2));
  g.add(box(name + "EndR", 0.004, h, dep, clear, w / 2 - 0.002, h / 2, -dep / 2));
  g.add(box(name + "Rim", w, 0.007, 0.006, clearRib, 0, h * 0.85 - 0.0035, -dep + 0.003));
  return g;
}

const root = group("HaierHRD2353");
const cab = group("Cabinet");
root.add(cab);

// ── feet: grey round feet at the front corners, the right one under the bottom hinge's bracket; the rear pair hidden under
// the back (Haier's front and 3/4 views show the front pair; the rear pair ESTIMATED as the same feet) ──
{
  const rF = 0.0125, xF = W / 2 - 0.03, zF = zFront - 0.03, brTop = cabBot, brBot = 0.04;
  cab.add(cyl("FootFrontL", rF, rF + 0.001, cabBot, footM, -xF, cabBot / 2, zF, 20));
  cab.add(cyl("FootFrontR", rF, rF + 0.001, brBot, footM, xF, brBot / 2, zF, 20));
  cab.add(cyl("FootScrewR", 0.005, 0.005, brTop - brBot + 0.002, chrome, xF, (brTop + brBot) / 2, zF, 12));
  for (const sx of [-1, 1]) cab.add(cyl("FootRear", rF, rF + 0.001, cabBot, footM, sx * xF, cabBot / 2, zB + 0.035, 20));
  cab.add(box("BasePlate", W - 0.01, 0.004, zFront - zB - 0.01, dark, 0, cabBot + 0.002, (zFront + zB) / 2));
  cab.add(box("BayFloor", inW, 0.004, bayD - 0.008, bayDark, 0, cabBot + 0.006, zB + 0.008 + (bayD - 0.008) / 2));
}

// ── cabinet shell ──
const shellH = cabTop - standTop, shellMid = standTop + shellH / 2, Dc = zFront - zB, zMid = (zFront + zB) / 2;
// each side wall is one box, its upright faces split at the cavity's ceiling; the inner face above it takes the top's paint
function sideWall(name, mats, inner, x) {
  const g = new THREE.BoxGeometry(wall, shellH, Dc, 1, 2, 1), q = g.attributes.position, cut = ceil - shellMid;
  for (let i = 0; i < q.count; i++) if (Math.abs(q.getY(i)) < 1e-9) q.setY(i, cut);
  const k = g.groups[inner];
  g.groups.splice(inner, 1, { start: k.start, count: 6, materialIndex: 6 }, { start: k.start + 6, count: 6, materialIndex: k.materialIndex });
  return mesh(name, g, [...mats, topPaint], x, shellMid, zMid);
}
cab.add(sideWall("SideLeft", [linerSide, sidePaint, topPaint, dark, sidePaint, dark], 0, -W / 2 + wall / 2));
cab.add(sideWall("SideRight", [sidePaint, linerSide, topPaint, dark, sidePaint, dark], 1, W / 2 - wall / 2));
cab.add(faced("Top", inW, cabTop - ceil, Dc, [topPaint, topPaint, topPaint, liner, sidePaint, dark], 0, (cabTop + ceil) / 2, zMid));
cab.add(faced("Base", inW, floorIn - standTop, zFront - stepZ, [liner, liner, liner, dark, liner, dark], 0, standTop + (floorIn - standTop) / 2, (zFront + stepZ) / 2));
cab.add(faced("BackWall", inW, ceil - stepTop, zIn - zB - 0.003, [liner, liner, liner, liner, liner, dark], 0, (ceil + stepTop) / 2, (zIn + zB + 0.003) / 2));
cab.add(faced("Hump", inW, stepTop - bayTop, stepZ - zB - 0.003, [liner, liner, liner, bayDark, liner, dark], 0, (stepTop + bayTop) / 2, (stepZ + zB + 0.003) / 2));
cab.add(faced("HumpFront", inW, bayTop - floorIn, 0.03, [liner, liner, liner, liner, liner, bayDark], 0, (bayTop + floorIn) / 2, stepZ - 0.015));
// the back: Haier's rear photo (the embossed back), 3.2 mm narrower than the body so the exporter's 0.8 mm separation
// keeps the published width
cab.add(mesh("RearPlate", flipV(new THREE.BoxGeometry(W - 0.0032, cabTop - bayTop - 0.0016, 0.003)), [dark, dark, dark, dark, dark, rearM], 0, (cabTop + bayTop) / 2, zB + 0.0015));
// the open bay: the compressor and its tray photographed on its back wall, dark walls and ceiling
{
  const bw = W - 2 * wall, bh = bayTop - standBackTop;
  cab.add(mesh("BayBack", flipV(new THREE.BoxGeometry(bw, bh, 0.01)), [liner, liner, liner, liner, liner, bayM], 0, standBackTop + bh / 2, zB + bayD + 0.005));
  cab.add(box("BayCeiling", bw, 0.006, bayD, bayDark, 0, bayTop - 0.003, zB + bayD / 2));
}
// hinges on the right: the cover on the cabinet's top behind the door (3/4 views; its size ESTIMATED) and the bottom
// bracket in the gap under the door's right corner
cab.add(box("HingeCoverTop", 0.06, 0.010, 0.05, hingeM, W / 2 - 0.035, cabTop + 0.005, zFront - 0.03));
cab.add(box("HingeBottom", 0.04, 0.004, 0.075, chrome, W / 2 - 0.022, doorBot - 0.004, zFront + 0.036));
// the power cord: Haier's rear photo shows it coiled at the bay's side (the fridge's right seen from the front); it runs
// from the connector into a tied coil of three loops hung inside the open bay, the plug under it, all within the body
// (route and coil ESTIMATED); cord 8 mm, plug 45 x 42 x 16 mm
{
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const x0 = W / 2 - 0.054, cx = W / 2 - 0.1, cy = 0.2, rr = 0.04, cz = zB + 0.03, pitch = 0.008;
  const pts = [V(x0, bayTop - 0.04, zB + bayD - 0.005), V(x0 - 0.01, bayTop - 0.065, zB + 0.07), V(cx + 0.012, cy + rr + 0.004, cz - 0.002)];
  for (let i = 0; i <= 36; i++) { const t = i / 12, a = Math.PI / 2 + 2 * Math.PI * t; pts.push(V(cx + rr * Math.cos(a), cy + rr * Math.sin(a), cz + pitch * t)); }
  const py = cy - rr - 0.03, pz = cz + 3 * pitch / 2;
  pts.push(V(cx + 0.004, cy - rr - 0.012, pz), V(cx, py + 0.004, pz));
  cab.add(mesh("PowerCord", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 260, 0.004, 6, false), cordM));
  cab.add(box("CordTie", 0.006, 0.014, 0.034, white, cx, cy - rr, cz + 1.5 * pitch));
  const sh = new THREE.Shape(), w = 0.045, h = 0.042, r = 0.012;
  sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - r, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  sh.lineTo(w / 2, h / 2 - r); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); sh.lineTo(-w / 2 + r, h / 2);
  sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); sh.lineTo(-w / 2, -h / 2 + r); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const plug = mesh("Plug", new THREE.ExtrudeGeometry(sh, { depth: 0.016, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2, curveSegments: 8 }), plugM, cx, py, pz);
  plug.rotation.x = Math.PI / 2;
  cab.add(plug);
  for (const [dx, dz] of [[0, 0.0105], [-0.0095, -0.0065], [0.0095, -0.0065]]) cab.add(cyl("PlugPin", 0.0026, 0.0026, 0.016, pinM, cx + dx, py - 0.016 - 0.002 - 0.008, pz + dz, 10));
}

// ── inside: the vent plate, the freezer box, its flap, the control panel ──
const wt = 0.008;
cab.add(box("VentPlate", inW, ceil - fbTop, fbZ1 - zIn, white, 0, (ceil + fbTop) / 2, (fbZ1 + zIn) / 2));
// six vent slots over the box (open photo)
cab.add(mesh("VentSlots", mergeGeometries([...Array(6)].map((_, i) => new THREE.BoxGeometry(0.026, 0.005, 0.002).translate(-0.17 + i * 0.062, (ceil + fbTop) / 2, fbZ1 + 0.001))), dark));
{
  const zc = (zIn + fbZ1) / 2, d = fbZ1 - zIn, h = fbTop - fbBot;
  cab.add(box("FreezerBoxFloor", fbX1 - fbX0, wt, d, white, (fbX0 + fbX1) / 2, fbBot + wt / 2, zc));
  for (const [n, x] of [["FreezerBoxL", fbX0 + wt / 2], ["FreezerBoxR", pnX0 - wt / 2]]) cab.add(box(n, wt, h, d, white, x, (fbBot + fbTop) / 2, zc));
  cab.add(box("FreezerBack", pnX0 - fbX0 - 2 * wt, h - wt, 0.004, evapM, (fbX0 + pnX0) / 2, (fbBot + fbTop + wt) / 2, zIn + 0.002));
  cab.add(box("FreezerFloorPlate", pnX0 - fbX0 - 2 * wt, 0.003, d - 0.03, evapM, (fbX0 + pnX0) / 2, fbBot + wt + 0.0015, zc - 0.01));
  // the frame round the flap
  cab.add(box("FreezerFrameL", flX0 - fbX0, h, 0.012, white, (fbX0 + flX0) / 2, (fbBot + fbTop) / 2, fbZ1 - 0.006));
  cab.add(box("FreezerFrameTop", pnX0 - flX0, fbTop - flY1, 0.012, white, (flX0 + pnX0) / 2, (fbTop + flY1) / 2, fbZ1 - 0.006));
  cab.add(box("FreezerFrameBot", pnX0 - flX0, flY0 - fbBot, 0.012, white, (flX0 + pnX0) / 2, (fbBot + flY0) / 2, fbZ1 - 0.006));
  // the control panel: white, the dial at the top (36 mm across), the LED lamp under it (open photo; its sticker,
  // unreadable in every photo, is left off)
  const pcx = (pnX0 + fbX1) / 2;
  cab.add(box("ControlPanel", fbX1 - pnX0, h, d, white, pcx, (fbBot + fbTop) / 2, zc));
  const k = cyl("TempDial", 0.018, 0.018, 0.012, white, 0.196, fbBot + 0.12, fbZ1 + 0.007, 32);
  k.rotation.x = Math.PI / 2;
  cab.add(k);
  const kr = cyl("TempDialRing", 0.0185, 0.0185, 0.004, linerDk, 0.196, fbBot + 0.12, fbZ1 + 0.002, 32);
  kr.rotation.x = Math.PI / 2;
  cab.add(kr);
  cab.add(box("DialRib", 0.004, 0.022, 0.005, linerDk, 0.196, fbBot + 0.12, fbZ1 + 0.0145));
  cab.add(box("LampHousing", 0.036, 0.05, 0.006, white, 0.197, fbBot + 0.036, fbZ1 + 0.003));
  cab.add(box("LedLampCover", 0.03, 0.044, 0.002, lampM, 0.197, fbBot + 0.036, fbZ1 + 0.007));
}
// the flap: frosted, hinged along its top (it lifts up), FREEZEZONE printed on it left of the middle and a dark grip tab
// at its foot (open photo)
const flap = group("FreezerFlap");
cab.add(flap);
{
  const zF = fbZ1 + 0.006, x0 = flX0, x1 = flX1, y0 = flY0, y1 = flY1, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  flap.add(box("FlapPanel", x1 - x0 - 0.008, y1 - y0 - 0.008, 0.003, flapM, cx, cy, zF - 0.0015));
  flap.add(box("FlapRimT", x1 - x0, 0.006, 0.008, frosted, cx, y1 - 0.003, zF - 0.002));
  flap.add(box("FlapRimB", x1 - x0, 0.006, 0.008, frosted, cx, y0 + 0.003, zF - 0.002));
  flap.add(box("FlapRimL", 0.006, y1 - y0 - 0.012, 0.008, frosted, x0 + 0.003, cy, zF - 0.002));
  flap.add(box("FlapRimR", 0.006, y1 - y0 - 0.012, 0.008, frosted, x1 - 0.003, cy, zF - 0.002));
  const fw = C.flap.mm[0] / 1000 * C.flap.padded[0] / (C.flap.padded[0] - 2 * C.flap.pad), fh = fw * C.flap.padded[1] / C.flap.padded[0];
  flap.add(plane("PrintFreeze", fw, fh, flapPrint, 0.009, cy - 0.003, zF + 0.0008));
  flap.add(box("FlapTab", 0.05, 0.01, 0.008, dark, cx, y0 + 0.008, zF + 0.004));
  // pivot on its top edge, at its face
  const pivot = new THREE.Vector3(0, y1, zF);
  for (const c of flap.children) c.position.sub(pivot);
  flap.position.copy(pivot);
}
// the drain spout on the back wall at the left (the HRD-2103PMG-P open photo: 909-958 mm, lowered)
cab.add(box("DrainCup", 0.03, 0.049, 0.025, white, -0.08, 0.9335 - SH, zIn + 0.0125));

// ── what comes out (FridgeTrays): the chiller tray, the glass shelves and the vegetable case ──
const trays = group("FridgeTrays");
cab.add(trays);
function rails(name, yTop, z0, z1) { for (const sx of [-1, 1]) cab.add(box(name, 0.01, 0.01, z1 - z0, linerDk, sx * (inW / 2 - 0.005), yTop - 0.01 - 0.0035, (z0 + z1) / 2)); }
function shelf(name, y) {
  const g = group(name, 0, y, 0), bd = frontFridge - 0.0085 - zIn - 0.012;
  g.add(box(name + "Glass", inW - 0.012, 0.006, bd, glass, 0, -0.003, zIn + bd / 2 + 0.012));
  g.add(box(name + "Rim", inW - 0.012, 0.014, 0.012, glassRim, 0, -0.004, frontFridge - 0.006));
  g.add(box(name + "RimBack", inW - 0.012, 0.01, 0.01, glassRim, 0, -0.006, zIn + 0.017));
  trays.add(g);
  rails(name + "Rail", y - 0.006, zIn, frontFridge - 0.012);
}
shelf("Shelf1", s1);
shelf("Shelf2", s2);
shelf("Shelf3", s3);
// the chiller tray: clear, across the cavity under the freezer box, its grip bar across the front
const ctZ0 = zIn + 0.012, ctW = inW - 0.012, ctX = 0, ctZ = (ctZ0 + ctZ1) / 2;
{
  const hh = ctTop - ctBot;
  trays.add(box("ChillFloor", ctW, 0.004, ctZ1 - ctZ0, clear, ctX, ctBot + 0.002, ctZ));
  for (const sx of [-1, 1]) trays.add(box("ChillSide", 0.004, hh, ctZ1 - ctZ0, clear, ctX + sx * (ctW / 2 - 0.002), ctBot + hh / 2, ctZ));
  trays.add(box("ChillBack", ctW, hh, 0.004, clear, ctX, ctBot + hh / 2, ctZ0 + 0.002));
  trays.add(box("ChillFront", ctW, hh * 0.7, 0.005, clearLight, ctX, ctBot + hh * 0.35, ctZ1 - 0.0025));
  trays.add(box("ChillGrip", 0.16, 0.006, 0.012, frosted, ctX, ctBot + hh * 0.7, ctZ1 - 0.002));
  for (const sx of [-1, 1]) cab.add(box("ChillRunner", 0.006, 0.006, ctZ1 - ctZ0, linerDk, ctX + sx * (ctW / 2 + 0.002), ctBot - 0.003, ctZ));
}
// the vegetable case's cover with its frosted front, and the case (FzBox* are the names qa_bounds reads); the case stops
// at the hump over the compressor bay
{
  const bd = frontFridge - 0.004 - zIn - 0.004;
  cab.add(box("CrisperCover", inW - 0.012, 0.005, bd, glass, 0, coverY - 0.0025, zIn + 0.004 + bd / 2));
  cab.add(box("CrisperCoverBand", inW - 0.012, 0.018, 0.012, frosted, 0, coverY - 0.009, frontFridge - 0.006));
  rails("CrisperCoverRail", coverY - 0.006, zIn, frontFridge - 0.012);
}
const vbW = inW - 0.016, vbZ0 = stepZ + 0.008, vbZ1 = frontFridge, vbD = vbZ1 - vbZ0, vbZ = (vbZ0 + vbZ1) / 2;
{
  const hh = vbTop - vbBot;
  trays.add(box("FzBoxFloor", vbW, 0.004, vbD, clear, 0, vbBot + 0.002, vbZ));
  trays.add(box("FzBoxBack", vbW, hh, 0.004, clear, 0, vbBot + hh / 2, vbZ0 + 0.002));
  trays.add(box("FzBoxL", 0.004, hh, vbD, clear, -vbW / 2 + 0.002, vbBot + hh / 2, vbZ));
  trays.add(box("FzBoxR", 0.004, hh, vbD, clear, vbW / 2 - 0.002, vbBot + hh / 2, vbZ));
  trays.add(box("FzBoxFront", vbW, hh - 0.012, 0.004, clearLight, 0, vbBot + (hh - 0.012) / 2, vbZ1 - 0.002));
  trays.add(box("FzBoxRim", vbW + 0.006, 0.012, 0.008, frosted, 0, vbTop - 0.006, vbZ1 - 0.002));
  trays.add(box("FzBoxGrip", 0.2, 0.012, 0.01, frosted, 0, vbTop - 0.04, vbZ1 + 0.003));
}

// ── stock: vegetarian South Indian food, eggs, juices, water and soft drinks (stock_lg.mjs, food.mjs) ──
stock.shelves(trays, {
  zIn1: zIn, inW, inD: frontFridge - zIn, s1: s1 - 0.0005, s2: s2 - 0.0005, s3: s3 - 0.0005, fz: vbBot + 0.004, fit: true, vz0: vbZ0 + 0.02, vk: 0.5,
  shelfB: { hw: inW / 2 - 0.03, z0: zIn + 0.022, z1: frontFridge - 0.015 },
  drawerB: { hw: vbW / 2 - 0.014, z0: vbZ0 + 0.02, z1: vbZ1 - 0.008, y0: vbBot + 0.004 },
  drawerCeil: coverY - 0.005 - 0.01 - (vbBot + 0.004),
});
const bbox = (o) => { o.updateWorldMatrix(true, true); return new THREE.Box3().setFromObject(o); };
if (process.env.H21_DUMP) for (const n of ["Shelf1Stock", "Shelf2Stock", "Shelf3Stock", "FreshZoneStock"]) {
  const g = trays.getObjectByName(n);
  console.log(n, g.children.map((o) => { const b = bbox(o), s = b.getSize(new THREE.Vector3()); return `${o.name} ${(s.x * 1000).toFixed(0)}x${(s.y * 1000).toFixed(0)}x${(s.z * 1000).toFixed(0)}`; }).join("; "));
}
function row(items, x0, x1, z0, minGap = 0.006) {
  items = items.filter(Boolean);
  let bs = items.map(bbox), w = bs.reduce((s, b) => s + b.max.x - b.min.x, 0), gap = (x1 - x0 - w) / (items.length + 1);
  // (the cavity is narrower here than the HRD-2103's: the last of a row that leaves under 6 mm between its items is left out)
  while (items.length > 1 && gap < minGap) {
    const o = items.pop(); bs.pop(); o.removeFromParent();
    console.log(`left out (no room in its row): ${o.name}`);
    w = bs.reduce((s, b) => s + b.max.x - b.min.x, 0); gap = (x1 - x0 - w) / (items.length + 1);
  }
  let x = x0 + gap, dep = 0;
  items.forEach((o, i) => { const b = bs[i]; o.position.x += x - b.min.x; o.position.z += z0 - b.min.z; x += b.max.x - b.min.x + gap; dep = Math.max(dep, b.max.z - b.min.z); });
  return dep;
}
const kids = (g, name) => g.children.filter((o) => o.name === name);
const drop = (...os) => os.forEach((o) => o?.parent?.remove(o));
{
  // this body's shelves are deeper (about 325 mm to their rims) and its cavity narrower than the HRD-2103's: each shelf's
  // stock is packed in rows from the back, as many items as the shelf takes (rows 6 mm apart), the rest left out
  const hw = inW / 2 - 0.025, zb0 = zIn + 0.027, zEnd0 = frontFridge - 0.014;
  const pack = (g, names, pileOf = {}, zb = zb0, zEnd = zEnd0, hwx = hw) => {
    const items = names.map((n) => (typeof n === "string" ? g.getObjectByName(n) : n)).filter(Boolean);
    const piles = Object.entries(pileOf).map(([k, v]) => [g.getObjectByName(k), v.map((n) => g.getObjectByName(n)).filter(Boolean)]);
    const keep = new Set([...items, ...piles.flatMap(([, v]) => v)]);
    const gone = g.children.filter((o) => !keep.has(o));
    if (gone.length) console.log(`not on ${g.name} (no room): ${gone.map((o) => o.name).join(", ")}`);
    drop(...gone);
    const rows = []; let cur = [], w = 0;
    for (const o of items) {
      const b = bbox(o), ow = b.max.x - b.min.x;
      if (cur.length && w + ow + 0.006 * (cur.length + 2) > 2 * hwx) { rows.push(cur); cur = []; w = 0; }
      cur.push(o); w += ow;
    }
    if (cur.length) rows.push(cur);
    let z = zb;
    const at = new Map(piles.map(([m]) => [m, m.position.clone()]));
    for (const r of rows) {
      const d = Math.max(...r.map((o) => { const b = bbox(o); return b.max.z - b.min.z; }));
      if (z + d > zEnd) { for (const o of r) { console.log(`left out (no room on ${g.name}): ${o.name}`); drop(o); } continue; }
      row(r, -hwx, hwx, z); z += d + 0.006;
    }
    for (const [m, v] of piles) { const dl = m.position.clone().sub(at.get(m)); v.forEach((o) => o.position.add(dl)); }
  };
    // spare room on a shelf takes more of the shelf's own fruit (copies of its oranges, apples and lemons, as the loaded pictures show)
  const g3x = trays.getObjectByName("Shelf3Stock");
  const protos = [...kids(g3x, "Orange"), ...kids(g3x, "Apple"), ...kids(g3x, "Lemon"), ...kids(g3x, "Apple")];
  let ci = 0;
  const extra = (g, k) => Array.from({ length: k }, () => { const o = protos[ci++ % protos.length].clone(); o.name += "X"; o.rotation.y += ci * 0.9; g.add(o); return o; });
  {
    // (evenly spaced here: 139 mm clear over the first shelf, 102 over the second and third)
    const g1 = trays.getObjectByName("Shelf1Stock"), g2 = trays.getObjectByName("Shelf2Stock");
    const mv = (from, to, ns) => ns.map((n) => from.getObjectByName(n)).filter(Boolean).forEach((o) => { o.removeFromParent(); to.add(o); });
    mv(g2, g1, ["RnrBiryaniBox"]);
    mv(g1, g2, ["NandhanaPalace", "NandhanaPalace2", "CoconutHalf", "WatermelonHalf", "RnrBiryani"]);
    pack(g1, ["NandiniMilk", "MastiButtermilk", "RnrBiryaniBox", "Tiffin", ...extra(g1, 5)], { NandiniMilk: ["AavinMilk", "AmulTaazaPouch"] });
    pack(g2, ["NandhanaPalace", "NandhanaPalace2", "CoconutHalf", "RnrBiryani", "WatermelonHalf", ...extra(g2, 9)]);
  }
  { // the cover over the vegetable case is a fourth place to stand things (Haier's loaded picture of its 215 L stands a fruit
    // bowl on it): the bananas, the grapes, the dahi and apples stand there, the rest of the fruit on the bottom shelf
    const g = trays.getObjectByName("Shelf3Stock"), cg = group("CoverStock", 0, coverY - 0.0005, 0);
    cab.add(cg);
    for (const o of ["AmulMastiDahi", "Grapes", ...kids(g, "Apple").slice(0, 2), "Bananas"].map((n) => (typeof n === "string" ? g.getObjectByName(n) : n)).filter(Boolean)) { o.removeFromParent(); cg.add(o); }
    pack(cg, [...cg.children, ...extra(cg, 5)], {}, stepZ + 0.012, frontFridge - 0.016);
    pack(g, [...kids(g, "Orange"), ...kids(g, "Apple"), ...kids(g, "Lemon"), ...extra(g, 6)]);
  }
}
{
  const shw = inW / 2 - 0.03;
  const over = { Shelf1Stock: ctBot - 0.012, Shelf2Stock: s1 - 0.0145 - 0.01, Shelf3Stock: s2 - 0.0145 - 0.01 };
  for (const [n, top] of Object.entries(over)) leaveOut(trays.getObjectByName(n), [B3(-1, 0, frontFridge - 0.014, 1, 2, 1), B3(-1, 0, -1, -shw - 0.003, 2, 1), B3(shw + 0.003, 0, -1, 1, 2, 1), B3(-1, top, -1, 1, 3, 1)], `too tall for ${n}'s space, or past its sides or front`);
}
trays.getObjectByName("Cauliflower")?.traverse((m) => {
  if (!m.isMesh) return;
  m.updateMatrix(); m.geometry = m.geometry.clone().applyMatrix4(m.matrix);
  m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
});
// the vegetable case is about 200 mm deep and 460 mm wide inside (it stops at the hump over the compressor), too small for
// stock_lg's heap: one layer is laid out from the heap's own vegetables, the cauliflower, a capsicum and onions at the
// back, the tomatoes and a carrot in front, chillies by the cauliflower
const vegSrc = {};
{
  const v = trays.getObjectByName("FreshZoneStock");
  for (const n of ["Onion", "Potato"]) vegSrc[n] = kids(v, n);
  const pick = (n, i) => kids(v, n)[i];
  const cauli = pick("Cauliflower", 0), caps = [pick("Capsicum", 0), pick("Onion", 1)].filter(Boolean), on = pick("Onion", 0);
  const tom = [0, 1, 2].map((i) => pick("Tomato", i)).filter(Boolean), car = pick("Carrot", 0), chi = [pick("GreenChilli", 7), pick("GreenChilli", 4)].filter(Boolean);
  const keep = new Set([cauli, ...caps, on, ...tom, car, ...chi].filter(Boolean));
  const gone = v.children.filter((o) => !keep.has(o)), count = {};
  gone.forEach((o) => (count[o.name] = (count[o.name] || 0) + 1));
  drop(...gone);
  console.log(`left out of the vegetable case (one layer only): ${Object.entries(count).map(([k, n]) => `${n} ${k}`).join(", ")}`);
  const dep = (o) => { const b = bbox(o); return b.max.z - b.min.z; };
  const x0 = -vbW / 2 + 0.006, x1 = vbW / 2 - 0.006, zb = vbZ0 + 0.008;
  row([cauli, ...caps, on].filter(Boolean), x0, x1, zb);
  const xr = bbox(cauli).max.x, dCO = Math.max(...[...caps, on].filter(Boolean).map(dep));
  const dT = row(tom, xr, x1, zb + dCO + 0.008);
  if (car) row([car], xr, x1, zb + dCO + 0.008 + dT + 0.008);
  row(chi, x0, xr, zb + dep(cauli) + 0.008);
  for (const o of keep) { const b = bbox(o); o.position.y += vbBot + 0.004 + 0.0005 - b.min.y; }
  leaveOut(v, [B3(-1, 0, -1, 1, 3, vbZ0 + 0.004), B3(-1, 0, vbZ1 - 0.006, 1, 3, 1), B3(-1, coverY - 0.005 - 0.01, -1, 1, 3, 1)], "past the vegetable case's back or front, or under 1 cm from its cover");
}
// the chiller tray: butter, cheese and curd cups
stock.fresh0(trays, { y: ctBot + 0.004, z: ctZ, bx: -0.15, cx: 0.07, ex: -0.04 });
leaveOut(trays.getObjectByName("F0Stock"), [B3(-1, fbBot - 0.006, -1, 1, 3, 1), B3(-1, 0, ctZ1 - 0.008, 1, 3, 1)], "too tall for the chiller tray");
// the freezer box: the tubs and the frozen packs across its floor
const fzX = (fbX0 + pnX0) / 2;
stock.freezer(cab, { fit: true, zIn1: zIn, floor: fbBot + wt + 0.003, top: fbTop, box: { hw: (pnX0 - fbX0 - 2 * wt) / 2 - 0.012, z0: zIn + 0.02, z1: fbZ1 - 0.02 } });
{
  const f = cab.getObjectByName("FreezerStock");
  if (f) f.position.x += fzX;
  // the box is 156 mm tall inside, too low for stock_lg's two stacked tubs: the tubs stand side by side at the back, the
  // frozen packs in front of them
  if (f) {
    const [va, rb] = ["AmulVanillaMagic", "AmulRajbhog"].map((n) => f.getObjectByName(n));
    if (va && rb) rb.position.y = va.position.y;
    const x0 = fbX0 + wt + 0.004, x1 = pnX0 - wt - 0.004;
    const d1 = row([va, rb].filter(Boolean), x0, x1, zIn + 0.02);
    // (the peas and the Nitya pack stand 181 and 162 mm tall: no room; the Viswas pack, 136 mm, stands in front)
    const tall = ["FreshoGreenPeas", "NityaParotta"].map((n) => f.getObjectByName(n)).filter(Boolean);
    if (tall.length) console.log(`left out (taller than the freezer box): ${tall.map((o) => o.name).join(", ")}`);
    drop(...tall);
    const packs = ["ViswasParotta"].map((n) => f.getObjectByName(n)).filter(Boolean);
    for (const o of packs) o.position.y = va.position.y;
    if (packs.length) row(packs, x0, x1, zIn + 0.02 + d1 + 0.01);
  }
  cab.getObjectByName("OnFreezerShelf")?.removeFromParent();
  leaveOut(f, [B3(-1, fbTop - wt - 0.008, -1, 1, 3, 1), B3(-1, 0, fbZ1 - 0.012, 1, 3, 1), B3(pnX0 - wt - 0.003, 0, -1, 1, 3, 1), B3(-1, 0, -1, fbX0 + wt + 0.003, 3, 1)], "past the freezer box");
}

// ── the door: hinged on the right; printed steel, flat, its top corners rounded 12 mm; the Haier mark near its top; the
// recess handle a chrome strip down its left side (no lock: Haier lists none) ──
const fridgeDoor = group("FridgeDoor", W / 2, doorBot, zDoor);
{
  const out = topRounded(pw, dh, rC);
  const add = (o) => { o.position.x -= pw / 2; fridgeDoor.add(o); return o; };
  add(mesh("DoorSides", sidesOf(out, T_), doorEdge));
  add(mesh("DoorPrint", flat(out, pw, dh).translate(0, 0, T_), doorFace));
  add(mesh("DoorBack", flipFaces(flat(out, pw, dh)), linerSide));
  // the Haier mark: 50 mm wide, its middle 87 mm below the top, on the door's middle (front: ink x 579-624 of a door 362-840)
  const lw = 0.050 * C.logo.padded[0] / C.logo.inner[0], lh = lw * C.logo.padded[1] / C.logo.padded[0];
  add(plane("HaierMarkDecal", lw, lh, markM, 0, dh - 0.087, T_ + 0.0008));
  // the handle: a chrome strip 33 mm wide and 400 mm long, its middle 54 mm in from the left edge, from 98 to 498 mm under the
  // top (front), in a dark frame 3 mm wider; the strip 6 mm proud (ESTIMATED: no photo shows its depth)
  {
    const hx = -pw / 2 + 0.054, y1 = dh - 0.098, y0 = dh - 0.498, ym = (y0 + y1) / 2;
    add(box("HandleFrame", 0.039, y1 - y0 + 0.006, 0.0025, dark, hx, ym, T_ + 0.00125));
    add(mesh("Handle", new RoundedBoxGeometry(0.033, y1 - y0, hOut - 0.001, 3, 0.0025).translate(hx, ym, T_ + 0.0025 + (hOut - 0.001) / 2 - 0.0005), chrome));
  }
  // inside: the gasket ring, the liner the pockets hang on
  const ly0 = floorIn - doorBot + 0.004, ly1 = ceil - doorBot - 0.004;
  fridgeDoor.add(box("GasketT", pw - 0.04, 0.016, 0.008, gasket, -pw / 2, ly1 + 0.012, -0.0035));
  fridgeDoor.add(box("GasketB", pw - 0.04, 0.016, 0.008, gasket, -pw / 2, ly0 - 0.012, -0.0035));
  fridgeDoor.add(box("GasketL", 0.016, ly1 - ly0 + 0.04, 0.008, gasket, -pw + 0.028, (ly0 + ly1) / 2, -0.0035));
  fridgeDoor.add(box("GasketR", 0.016, ly1 - ly0 + 0.04, 0.008, gasket, -0.028, (ly0 + ly1) / 2, -0.0035));
  fridgeDoor.add(box("DoorLiner", inW - 0.03, ly1 - ly0 - 0.02, linerFace - 0.008, liner, -pw / 2, (ly0 + ly1) / 2, -0.008 - (linerFace - 0.008) / 2));
}
// the pockets: the top one, two half pockets on the rib, one half pocket on the hinge side, the big one, the bottle one
const bkW = inW - 0.05, ribW = 0.02, half = (bkW - ribW) / 2, hx = (ribW + half) / 2;   // hx: a half pocket's middle off the door's
const addPocket = (n, w, b, x) => { const k = pocket(n, w, b.d, b.h); k.position.x = x; k.position.y = b.y; fridgeDoor.add(k); };
addPocket("TopPocket", bkW, BK.top, -pw / 2);
addPocket("HalfPocketHinge", half, BK.half, -pw / 2 + hx);
addPocket("HalfPocketFree", half, BK.half, -pw / 2 - hx);
addPocket("HalfPocketLow", half, BK.halfL, -pw / 2 + hx);
// the big and bottle pockets stop 12 mm shorter at the hinge end (ESTIMATED), so with the door at its stop the trays slide
// straight out past them
const lowW = bkW - 0.012, lowX = -pw / 2 - 0.006;
addPocket("BigPocket", lowW, BK.big, lowX);
addPocket("BottlePocket", lowW, BK.bottle, lowX);
// the moulded rib down the middle of the liner, from 600 to 1000 mm up the door, its foot cut on the slant (open photo)
{
  const y0 = 0.6, y1 = 1.0, dep = 0.04, s = new THREE.Shape();
  s.moveTo(0, y0 + 0.04); s.lineTo(dep, y0); s.lineTo(dep, y1); s.lineTo(0, y1); s.lineTo(0, y0 + 0.04);
  const g = new THREE.ExtrudeGeometry(s, { depth: ribW, bevelEnabled: false }).rotateY(Math.PI / 2);   // the outline's x along -z
  g.translate(-pw / 2 - ribW / 2, 0, -linerFace);
  fridgeDoor.add(mesh("DoorRib", g, liner));
}
// the egg tray sits in the two half pockets (Haier: "Egg Tray: Yes"; where, ESTIMATED): three eggs in each
const eggX = [-0.055, 0, 0.055].map((d) => -pw / 2 + hx + d);
fridgeDoor.add(box("EggCupsRib", half - 0.02, 0.006, 0.05, clearRib, -pw / 2 + hx, BK.half.y + 0.007, -linerFace - BK.half.d / 2));
fridgeDoor.add(box("EggCupsRib", half - 0.02, 0.006, 0.05, clearRib, -pw / 2 - hx, BK.half.y + 0.007, -linerFace - BK.half.d / 2));
{
  const inside = (dep) => [lowX - lowW / 2 + 0.006, lowX + lowW / 2 - 0.006, -(linerFace + dep / 2)];
  // the door: eggs in the two half pockets, the jars and pouches in the top pocket, the bottles and cartons in the big one,
  // the cans in the bottle pocket (the BIS door's pockets: where each thing stands is ESTIMATED)
  const deps = { egg: BK.half.d, jar: BK.top.d, bottle: BK.big.d, can: BK.bottle.d };
  stock.doorFridge(fridgeDoor, { fit: true, eggY: BK.half.y, eggX, jarY: BK.top.y, botY: BK.big.y, canY: BK.bottle.y, deps, inside });
  // what is taller than its pocket's space (to the pocket over it, less 1 cm) is left out
  const tops = [[BK.top.y, ceil - doorBot - 0.03], [BK.big.y, Math.min(BK.halfL.y - 0.01, 0.595)], [BK.bottle.y, BK.big.y - 0.01]];   // (the rib starts at 600 mm)
  fridgeDoor.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(fridgeDoor.matrixWorld).invert();
  const out = [];
  for (const o of [...fridgeDoor.children]) {
    if (!o.isGroup && !o.isMesh) continue;
    if (/Pocket|Gasket|Door|Handle|Lock|Haier|Egg(Cups)?Rib/.test(o.name)) continue;
    const b = new THREE.Box3().setFromObject(o).applyMatrix4(inv);
    const t = tops.find(([f]) => Math.abs(b.min.y - f) < 0.02);
    if (t && b.max.y > t[1]) { out.push(o.name); o.removeFromParent(); }
  }
  if (out.length) console.log(`left out (taller than its pocket's space): ${out.join(", ")}`);
  // the big pocket takes five of stock_lg's six bottles and cartons (the mixed-fruit carton is left out); each pocket's
  // things are lined up again across it
  drop(fridgeDoor.getObjectByName("RealMixedFruit"));
  const inPocket = (y) => fridgeDoor.children.filter((o) => (o.isGroup || o.isMesh) && !/Pocket|Gasket|Door|Handle|Lock|Haier|Rib/.test(o.name) && Math.abs(new THREE.Box3().setFromObject(o).applyMatrix4(inv).min.y - y) < 0.02);
  for (const b of [BK.top, BK.big, BK.bottle]) {
    const it = inPocket(b.y);
    if (it.length) row(it, W / 2 + lowX - lowW / 2 + 0.006, W / 2 + lowX + lowW / 2 - 0.006, zDoor - linerFace - b.d + 0.006, 0.002);
  }
}
// the lower half pocket on the hinge side (under the rib): the sambar powder and ghee pouches and two cans, copies of the door's own
{
  const copy = (n, k) => { const o = fridgeDoor.getObjectByName(n); if (!o) return null; const c = o.clone(); c.name = n + k; fridgeDoor.add(c); return c; };
  const items = [copy("SakthiSambar", "Half"), copy("NandiniGhee", "Half") || copy("SakthiSambar2", "Half")].filter(Boolean);
  for (const c of items) { const b = bbox(c); c.position.y += doorBot + BK.halfL.y + 0.0045 - b.min.y; }
  const xm = W / 2 - pw / 2 + hx;
  row(items, xm - half / 2 + 0.014, xm + half / 2 - 0.014, zDoor - linerFace - BK.halfL.d + 0.03, 0.002);
}
// the other half pocket holds eggs too (copies of the door's own)
for (const e of fridgeDoor.children.filter((o) => o.name === "Egg")) { const c = e.clone(); c.position.x -= 2 * hx; fridgeDoor.add(c); }
root.add(fridgeDoor);


const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
const textures = { DoorFace: `${T}/door_${F0.slug}.jpg`, RearPlate: `${T}/rear.jpg`, Bay: `${T}/bay.jpg`, HaierMark: `${T}/logo.png`, Print_freezer: `${T}/flap.png` };
Object.assign(textures, stock.textures());
{ const used = new Set(); root.traverse((o) => o.isMesh && [].concat(o.material).forEach((m) => used.add(m.name))); for (const k of Object.keys(textures)) if (!used.has(k)) delete textures[k]; }
// Grain: the painted cabinet and the door's painted sides a soft peel; the print none
await exportGLB(root, clips, OUT, textures, { dir: `${TEX}/grain`, materials: {
  SidePaint: { type: "peel_soft" }, TopPaint: { type: "peel_soft" }, DoorEdge: { type: "peel_soft" },
} });

// ── the colours as KHR_materials_variants; the print gets its gloss coat ──
{
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.read(OUT);
  const R = doc.getRoot();
  const byName = (n) => R.listMaterials().find((m) => m.getName() === n);
  const texCache = new Map();
  const image = (file, name) => {
    if (!texCache.has(file)) texCache.set(file, R.listTextures().find((t) => t.getName() === name) ||
      doc.createTexture(name).setImage(new Uint8Array(fs.readFileSync(file))).setMimeType(file.endsWith(".png") ? "image/png" : "image/jpeg"));
    return texCache.get(file);
  };
  const coatExt = R.listExtensionsUsed().find((e) => e.extensionName === "KHR_materials_clearcoat") || doc.createExtension(KHRMaterialsClearcoat);
  const varExt = doc.createExtension(KHRMaterialsVariants);
  const hex = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map((v) => Math.pow(v, 2.2));
  const VARY = ["DoorFace", "DoorEdge", "SidePaint", "TopPaint"];
  const base = Object.fromEntries(VARY.map((n) => [n, byName(n)]));
  for (const n of VARY) if (!base[n]) throw new Error(`no material ${n}`);
  base.DoorFace.getBaseColorTexture().setName("DoorFace_" + F0.slug);
  const coat = (m, c) => m.setExtension("KHR_materials_clearcoat", c ? coatExt.createClearcoat().setClearcoatFactor(c[0]).setClearcoatRoughnessFactor(c[1]) : null);
  const mats = FIN.map((f, i) => {
    const out = {};
    for (const n of VARY) {
      const m = i === 0 ? base[n] : base[n].clone().setName(`${n}_${f.slug}`);
      if (n === "DoorFace") {
        m.setBaseColorTexture(image(`${T}/door_${f.slug}.jpg`, `DoorFace_${f.slug}`)).setBaseColorFactor([1, 1, 1, 1]);
        m.setMetallicFactor(DOOR.metal).setRoughnessFactor(DOOR.rough);
        m.setNormalTexture(null); m.setMetallicRoughnessTexture(null);
        coat(m, DOOR.coat);
      }
      if (n === "DoorEdge") m.setBaseColorFactor([...hex(f.edge), 1]);
      if (n === "SidePaint") m.setBaseColorFactor([...hex(f.side), 1]);
      if (n === "TopPaint") m.setBaseColorFactor([...hex(f.top), 1]);
      out[n] = m;
    }
    return out;
  });
  const variants = FIN.map((f) => varExt.createVariant(f.variant));
  let mapped = 0;
  for (const node of R.listNodes()) {
    const me = node.getMesh();
    if (!me) continue;
    for (const p of me.listPrimitives()) {
      const n = VARY.find((k) => p.getMaterial() === base[k]);
      if (!n) continue;
      const list = varExt.createMappingList();
      FIN.forEach((f, i) => list.addMapping(varExt.createMapping().setMaterial(mats[i][n]).addVariant(variants[i])));
      p.setExtension("KHR_materials_variants", list);
      mapped++;
    }
  }
  for (const t of R.listTextures()) if (!t.listParents().some((p) => p.propertyType === "Material")) t.dispose();
  fs.writeFileSync(OUT, await io.writeBinary(doc));
  console.log(`variants: ${FIN.map((f) => f.variant).join(", ")}; ${mapped} primitives mapped;`, (fs.statSync(OUT).size / 1048576).toFixed(2), "MB");
}
