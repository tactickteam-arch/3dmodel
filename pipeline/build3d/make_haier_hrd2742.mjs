// Haier HRD-2742CMKA-N, 253 L 2 star direct-cool single door with the printed flower door and the external handle, in the
// two colours Haier India sells this body in: Marine Karen (HRD-2742CMKA-N, the one in Sangeetha's item master, the
// default) and Red Karen (HRD-2742CRKA-N). One body, so one GLB with the colours as KHR_materials_variants.
// Built to Haier India's published size, 560 W x 1540 H x 620 D mm (both colours' pages). Haier's 1200 px fronts are drawn
// 5-6% wider than the published size; the Red Karen's open photo is not (its cabinet 317 px wide and 842 px from the floor
// to the cabinet top at 0.56 px per mm), so heights inside were read off that photo and the print is fitted to the door's
// real size. Every number and how it was got is in the private research notes (NOTES.md).
// What it is: a cabinet on four black feet (the right front one under the bottom hinge bracket); one printed steel door
// hinged on the right with an arched top under a silver cap, the chrome bar handle on its left and the round lock under
// it; inside, the freezer box across the top behind a frosted flap with its grip on the left (so hinged on the right),
// the control panel with the dial right of it, vent slots over it, the chiller tray under it, three toughened glass
// shelves, the vegetable case (FRESHBOX) under its glass cover; in the door the top pocket (the egg tray in it), two half
// pockets under a moulded rib, two BOTTLEGUARD pockets and the bottle pocket.
// The shelves, the chiller tray and the vegetable case come out with their food (FridgeTrays).
// usage: node make_haier_hrd2742.mjs <entry .json, never products.json> <tex dir> <out.glb>
import fs from "node:fs";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsVariants, KHRMaterialsClearcoat } from "@gltf-transform/extensions";
import { THREE, mat, mesh, box, faced, group, flipV, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";
import { LGStock } from "./stock_lg.mjs";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "haier-hrd-2742cmka-n";
const T = `${TEX}/haier_hrd2742`;
const C = JSON.parse(fs.readFileSync(`${T}/colours.json`, "utf8"));

// ── size (metres) ──
const W = 0.560, H = 1.540, D = 0.620;                 // Haier India: 560 x 620 x 1540 mm (W x D x H)
const zB = -D / 2;
const hBar = 0.016, hGap = 0.016;                      // the handle's bar and its gap off the door (ESTIMATED, close-up g04)
const zFace = D / 2 - hBar - hGap;                     // the door's face: the published depth is taken to hold the handle
const T_ = 0.05;                                       // the door, 50 mm (ESTIMATED, 3/4 views)
const zDoor = zFace - T_;                              // the door's back
const zFront = zDoor - 0.006;                          // the cabinet's front (a 6 mm gasket gap, ESTIMATED)
const cabBot = 0.046, cabTop = 1.500;                  // the cabinet on its feet; its top (open photo: 1486-1520 mm)
const doorBot = 0.048;                                 // the door's foot (front: row 1007, 48 mm up)
const doorEdge = 1.519, doorCrown = 1.539;             // the door's top at its sides and at its middle: an arch (fronts)
const wall = 0.035, inW = W - 2 * wall;                // open photo: the liner's walls; the cavity 490 mm wide
const floorIn = 0.078, ceil = 1.466;                   // the cavity's floor and ceiling (open photo)
const zIn = zB + 0.05;                                 // the cavity's back (ESTIMATED: a 50 mm back wall)
const bayTop = 0.37, bayD = 0.12;                      // the compressor bay (rear photo: open to 370 mm; its depth ESTIMATED)
const stepTop = bayTop + 0.03, stepZ = zB + bayD + 0.03;   // the hump the bay makes in the cavity's back (ESTIMATED)
// inside, off the Red Karen's empty open photo (g05): heights up from the floor, across from the middle
const fbBot = 1.203, fbTop = 1.44, fbX0 = -0.228, fbX1 = 0.23;    // the freezer box
const flX0 = -0.222, flX1 = 0.166, flY0 = 1.212, flY1 = 1.414;    // its frosted flap
const pnX0 = 0.168;                                    // the control panel, right of the flap
const ctBot = 1.1, ctTop = 1.16;                       // the chiller tray
const s1 = 0.918, s2 = 0.721, s3 = 0.543;              // the three glass shelves' tops
const coverY = 0.35;                                   // the vegetable case's glass cover
const vbBot = floorIn + 0.004, vbTop = coverY - 0.0185;   // the vegetable case (its top under the cover's front band)
// the door: its liner stands 25 mm into the cabinet; the pockets hang off it (open photo g05 and close-up g08: floors and
// wall heights, up from the floor; depths ESTIMATED). Kept as heights over the door's foot.
const pw = W - 0.002;
const linerFace = 0.025;
const at = (y) => y - doorBot;
const BK = {
  top: { y: at(1.316), d: 0.08, h: 0.072 },
  half: { y: at(1.111), d: 0.075, h: 0.084 },          // two side by side
  bg1: { y: at(0.759), d: 0.09, h: 0.11 },              // BOTTLEGUARD
  bg2: { y: at(0.334), d: 0.095, h: 0.13 },             // BOTTLEGUARD
  bottle: { y: at(0.09), d: 0.095, h: 0.1 },
};
const zLiner = zDoor - linerFace;
const frontFridge = zLiner - BK.bottle.d - 0.012;      // shelves and boxes stop short of the deepest pocket
const fbZ1 = zLiner - BK.top.d - 0.03;                 // the freezer box's front, 30 mm short of the top pocket
const ctZ1 = zLiner - BK.half.d - 0.012;               // the chiller tray's front, short of the half pockets

// ── the colours ──
// door: the print (door_<slug>.jpg); edge: the door's painted sides; side, top: the cabinet. Read off each colour's
// photos by tex_haier_hrd2742.py.
const rgb = (a) => (a[0] << 16) | (a[1] << 8) | a[2];
const FIN = [["marine_karen", "Marine Karen", "HRD-2742CMKA-N"], ["red_karen", "Red Karen", "HRD-2742CRKA-N"]].map(([slug, name, code]) => {
  const c = C.colours[slug];
  return { slug, name, variant: name, code, edge: rgb(c.side), side: rgb(c.side), top: rgb(c.side) };
});
const F0 = FIN[0];
const DOOR = { metal: 0.25, rough: 0.42, coat: [0.35, 0.18] };   // printed steel under a gloss film (photos: soft highlights)

// ── materials ──
const doorFace = mat("DoorFace", 0xffffff, { metal: DOOR.metal, rough: DOOR.rough });
const doorEdgeM = mat("DoorEdge", F0.edge, { metal: 0.3, rough: 0.45 });
const capM = mat("DoorCap", 0xc9ccd0, { metal: 0.7, rough: 0.28 });          // the silver cap over the door's top (fronts)
const sidePaint = mat("SidePaint", F0.side, { metal: 0.3, rough: 0.45 });
const topPaint = mat("TopPaint", F0.top, { metal: 0.15, rough: 0.6 });
const markM = mat("HaierMark", 0xffffff, { rough: 0.45, opacity: 0.999 });
const printM = mat("Print_pockets", 0xffffff, { rough: 0.4, opacity: 0.999 });
const printFb = mat("Print_freshbox", 0xffffff, { rough: 0.4, opacity: 0.999 });
const rearM = mat("RearPlate", 0xffffff, { metal: 0.3, rough: 0.55 });
const bayM = mat("Bay", 0xffffff, { rough: 0.7 });
const bayDark = mat("BayDark", 0x141518, { rough: 0.85 });
const chrome = mat("Chrome", 0xd4d7db, { metal: 1, rough: 0.14 });
const dark = mat("DarkPlastic", 0x1d1e21, { rough: 0.7 });
const footM = mat("Foot", 0x151617, { rough: 0.75 });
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
// the door's top: an arch from `he` at its sides to `hc` in the middle, its corners rounded r (the fronts: the cap rises
// 16-23 mm from its ends to its middle)
function archY(x, w, he, hc, r) {
  const a = (u) => he + (hc - he) * (1 - (u / (w / 2)) ** 2);
  const ax = Math.abs(x), xc = w / 2 - r;
  if (ax <= xc) return a(ax);
  const dx = ax - xc;
  return a(xc) - (r - Math.sqrt(Math.max(0, r * r - dx * dx)));
}
function doorOutline(w, he, hc, r, lift = 0) {
  const s = new THREE.Shape(), n = 48;
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0);
  for (let i = 0; i <= n; i++) { const x = (w / 2) * Math.cos((Math.PI * i) / n); s.lineTo(x, archY(x, w, he, hc, r) + lift); }
  s.lineTo(-w / 2, 0);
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

const root = group("HaierHRD2742");
const cab = group("Cabinet");
root.add(cab);

// ── feet: black round feet at the front corners, the right one under the bottom hinge's bracket (fronts, open photo); the
// rear pair hidden under the back (not in any photo; the same feet, ESTIMATED) ──
{
  const rF = 0.0125, xF = W / 2 - 0.03, zF = zFront - 0.03, brTop = cabBot, brBot = 0.04;
  cab.add(cyl("FootFrontL", rF, rF + 0.001, cabBot, footM, -xF, cabBot / 2, zF, 20));
  cab.add(cyl("FootFrontR", rF, rF + 0.001, brBot, footM, xF, brBot / 2, zF, 20));
  cab.add(cyl("FootScrewR", 0.005, 0.005, brTop - brBot + 0.002, chrome, xF, (brTop + brBot) / 2, zF, 12));
  for (const sx of [-1, 1]) cab.add(cyl("FootRear", rF, rF + 0.001, cabBot, footM, sx * xF, cabBot / 2, zB + 0.035, 20));
  // the bottom hinge: a silver bracket under the cabinet's right front corner, its pin up into the door (fronts)
  cab.add(box("HingeBottom", 0.05, 0.005, zFace - zFront + 0.03, chrome, W / 2 - 0.027, brBot + 0.0025, (zFront - 0.03 + zFace) / 2));
  cab.add(box("BasePlate", W - 0.01, 0.004, zFront - zB - 0.01, dark, 0, cabBot + 0.002, (zFront + zB) / 2));
}

// ── cabinet shell ──
const shellH = cabTop - cabBot, shellMid = cabBot + shellH / 2, Dc = zFront - zB, zMid = (zFront + zB) / 2;
// each side wall is one box, its upright faces split at the cavity's ceiling; the inner face above it takes the top's paint
function sideWall(name, mats, inner, x) {
  const g = new THREE.BoxGeometry(wall, shellH, Dc, 1, 2, 1), q = g.attributes.position, cut = ceil - shellMid;
  for (let i = 0; i < q.count; i++) if (Math.abs(q.getY(i)) < 1e-9) q.setY(i, cut);
  const k = g.groups[inner];
  g.groups.splice(inner, 1, { start: k.start, count: 6, materialIndex: 6 }, { start: k.start + 6, count: 6, materialIndex: k.materialIndex });
  return mesh(name, g, [...mats, topPaint], x, shellMid, zMid);
}
// (their back ends painted: the side panels fold round the back, a coloured edge beside the rear plate and the bay, rear photo)
cab.add(sideWall("SideLeft", [linerSide, sidePaint, topPaint, dark, sidePaint, sidePaint], 0, -W / 2 + wall / 2));
cab.add(sideWall("SideRight", [sidePaint, linerSide, topPaint, dark, sidePaint, sidePaint], 1, W / 2 - wall / 2));
cab.add(faced("Top", inW, cabTop - ceil, Dc, [topPaint, topPaint, topPaint, liner, sidePaint, dark], 0, (cabTop + ceil) / 2, zMid));
cab.add(faced("Base", inW, floorIn - cabBot, zFront - stepZ, [liner, liner, liner, dark, liner, dark], 0, cabBot + (floorIn - cabBot) / 2, (zFront + stepZ) / 2));
cab.add(faced("BackWall", inW, ceil - stepTop, zIn - zB - 0.003, [liner, liner, liner, liner, liner, dark], 0, (ceil + stepTop) / 2, (zIn + zB + 0.003) / 2));
cab.add(faced("Hump", inW, stepTop - bayTop, stepZ - zB - 0.003, [liner, liner, liner, bayDark, liner, dark], 0, (stepTop + bayTop) / 2, (stepZ + zB + 0.003) / 2));
cab.add(faced("HumpFront", inW, bayTop - floorIn, 0.03, [liner, liner, liner, liner, liner, bayDark], 0, (bayTop + floorIn) / 2, stepZ - 0.015));
// under the bay: the base behind the hump
cab.add(box("BayFloor", inW, 0.004, bayD - 0.008, bayDark, 0, cabBot + 0.006, zB + 0.008 + (bayD - 0.008) / 2));
// the back: Haier's rear photo of the Red Karen (the embossed back), 3.2 mm narrower than the body so the exporter's 0.8 mm
// separation keeps the published width
cab.add(mesh("RearPlate", flipV(new THREE.BoxGeometry(W - 0.0032, cabTop - bayTop - 0.0016, 0.003)), [dark, dark, dark, dark, dark, rearM], 0, (cabTop + bayTop) / 2, zB + 0.0015));
// the open bay: the compressor and its tray photographed on its back wall, dark walls and ceiling
{
  const bw = W - 2 * wall, bh = bayTop - cabBot - 0.008;
  cab.add(mesh("BayBack", flipV(new THREE.BoxGeometry(bw, bh, 0.01)), [liner, liner, liner, liner, liner, bayM], 0, cabBot + 0.008 + bh / 2, zB + bayD + 0.005));
  cab.add(box("BayCeiling", bw, 0.006, bayD, bayDark, 0, bayTop - 0.003, zB + bayD / 2));
}
// the top hinge on the right: a dark cover on the cabinet's top behind the door (open photo; its size ESTIMATED)
cab.add(box("HingeCoverTop", 0.06, 0.012, 0.05, hingeM, W / 2 - 0.035, cabTop + 0.006, zFront - 0.03));
// the power cord: Haier's rear photo shows its wiring in the bay; the cord is coiled and tied inside the open bay with the
// plug hung under it, all within the body (route and coil ESTIMATED, as the other single doors); cord 8 mm, plug 45 x 42 x 16 mm
{
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const x0 = W / 2 - 0.06, cx = W / 2 - 0.11, cy = 0.25, rr = 0.04, cz = zB + 0.03, pitch = 0.008;
  const pts = [V(x0, 0.33, zB + bayD - 0.005), V(x0 - 0.01, 0.305, zB + 0.07), V(cx + 0.012, cy + rr + 0.004, cz - 0.002)];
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
// the vent slots over the box: two groups of three (open photo)
cab.add(mesh("VentSlots", mergeGeometries([-1, 1].flatMap((sx) => [0, 1, 2].map((i) => new THREE.BoxGeometry(0.044, 0.005, 0.002).translate(sx * 0.11 + (i - 1) * 0.052, (ceil + fbTop) / 2, fbZ1 + 0.001)))), dark));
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
  // the control panel: white, the dial (36 mm across) near its top (open photo; its two stickers, unreadable in every
  // photo, are left off)
  const pcx = (pnX0 + fbX1) / 2;
  cab.add(box("ControlPanel", fbX1 - pnX0, h, d, white, pcx, (fbBot + fbTop) / 2, zc));
  const k = cyl("TempDial", 0.018, 0.018, 0.012, white, 0.2, 1.375, fbZ1 + 0.007, 32);
  k.rotation.x = Math.PI / 2;
  cab.add(k);
  const kr = cyl("TempDialRing", 0.0215, 0.0215, 0.004, linerDk, 0.2, 1.375, fbZ1 + 0.002, 32);
  kr.rotation.x = Math.PI / 2;
  cab.add(kr);
  cab.add(box("DialRib", 0.004, 0.022, 0.005, linerDk, 0.2, 1.375, fbZ1 + 0.0145));
}
// the flap: frosted, its grip a textured band down its left side, so it swings open on its right edge (open photos g05,
// g08; no photo shows it open: ESTIMATED)
const flap = group("FreezerFlap");
cab.add(flap);
{
  const zF = fbZ1 + 0.006, x0 = flX0, x1 = flX1, y0 = flY0, y1 = flY1, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  flap.add(box("FlapPanel", x1 - x0 - 0.008, y1 - y0 - 0.008, 0.003, flapM, cx, cy, zF - 0.0015));
  flap.add(box("FlapRimT", x1 - x0, 0.006, 0.008, frosted, cx, y1 - 0.003, zF - 0.002));
  flap.add(box("FlapRimB", x1 - x0, 0.006, 0.008, frosted, cx, y0 + 0.003, zF - 0.002));
  flap.add(box("FlapRimL", 0.006, y1 - y0 - 0.012, 0.008, frosted, x0 + 0.003, cy, zF - 0.002));
  flap.add(box("FlapRimR", 0.006, y1 - y0 - 0.012, 0.008, frosted, x1 - 0.003, cy, zF - 0.002));
  // the grip: a frosted band 36 mm wide down the left, 10 to 190 mm up the flap (g05: x -213..-150 mm with its frame)
  flap.add(box("FlapGrip", 0.036, 0.17, 0.006, frosted, x0 + 0.03, cy, zF + 0.003));
  // pivot on its right edge, at its face
  const pivot = new THREE.Vector3(x1, cy, zF);
  for (const c of flap.children) c.position.sub(pivot);
  flap.position.copy(pivot);
}
// the drain spout on the back wall under the freezer box, left of the middle (open photo)
cab.add(box("DrainCup", 0.03, 0.045, 0.025, white, -0.11, 1.07, zIn + 0.0125));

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
// the chiller tray: clear, across the cavity under the freezer box, a frosted grille along its front (open photo)
const ctZ0 = zIn + 0.012, ctW = inW - 0.012, ctX = 0, ctZ = (ctZ0 + ctZ1) / 2;
{
  const hh = ctTop - ctBot;
  trays.add(box("ChillFloor", ctW, 0.004, ctZ1 - ctZ0, clear, ctX, ctBot + 0.002, ctZ));
  for (const sx of [-1, 1]) trays.add(box("ChillSide", 0.004, hh, ctZ1 - ctZ0, clear, ctX + sx * (ctW / 2 - 0.002), ctBot + hh / 2, ctZ));
  trays.add(box("ChillBack", ctW, hh, 0.004, clear, ctX, ctBot + hh / 2, ctZ0 + 0.002));
  trays.add(box("ChillFront", ctW, hh * 0.7, 0.005, clearLight, ctX, ctBot + hh * 0.35 + hh * 0.3, ctZ1 - 0.0025));
  trays.add(box("ChillGrille", ctW - 0.04, hh * 0.28, 0.006, frosted, ctX, ctBot + hh * 0.14, ctZ1 - 0.003));
  for (const sx of [-1, 1]) cab.add(box("ChillRunner", 0.006, 0.006, ctZ1 - ctZ0, linerDk, ctX + sx * (ctW / 2 + 0.002), ctBot - 0.003, ctZ));
}
// the vegetable case's glass cover with its frosted front, and the case (FzBox* are the names qa_bounds reads); the case
// stops at the hump over the compressor bay; FRESHBOX printed on its front, left of the middle (close-up g10)
{
  // it rests from the hump's front to the front (the hump rises past it at the back)
  const bd = frontFridge - 0.004 - stepZ - 0.001;
  cab.add(box("CrisperCover", inW - 0.012, 0.005, bd, glass, 0, coverY - 0.0025, stepZ + 0.001 + bd / 2));
  cab.add(box("CrisperCoverBand", inW - 0.012, 0.018, 0.012, frosted, 0, coverY - 0.009, frontFridge - 0.006));
  rails("CrisperCoverRail", coverY - 0.006, stepZ + 0.001, frontFridge - 0.012);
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
  const fw = C["freshbox.png"].mm[0] / 1000, fh = C["freshbox.png"].mm[1] / 1000;
  // FRESHBOX: 95 mm of print from 31% across the front, its middle 53% down it (g10)
  trays.add(plane("PrintFreshbox", fw, fh, printFb, -vbW / 2 + 0.31 * vbW + fw / 2 - 0.004, vbTop - 0.53 * hh, vbZ1 + 0.0008));
}

// ── stock: vegetarian South Indian food, eggs, juices, water and soft drinks (stock_lg.mjs, food.mjs) ──
stock.shelves(trays, {
  zIn1: zIn, inW, inD: frontFridge - zIn, s1: s1 - 0.0005, s2: s2 - 0.0005, s3: s3 - 0.0005, fz: vbBot + 0.004, fit: true, vz0: vbZ0 + 0.02, vk: 0.5,
  shelfB: { hw: inW / 2 - 0.03, z0: zIn + 0.022, z1: frontFridge - 0.015 },
  drawerB: { hw: vbW / 2 - 0.014, z0: vbZ0 + 0.02, z1: vbZ1 - 0.008, y0: vbBot + 0.004 },
  drawerCeil: coverY - 0.005 - 0.01 - (vbBot + 0.004),
});
const bbox = (o) => { o.updateWorldMatrix(true, true); return new THREE.Box3().setFromObject(o); };
if (process.env.H27_DUMP) for (const n of ["Shelf1Stock", "Shelf2Stock", "Shelf3Stock", "FreshZoneStock"]) {
  const g = trays.getObjectByName(n);
  console.log(n, g.children.map((o) => { const b = bbox(o), s = b.getSize(new THREE.Vector3()); return `${o.name} ${(s.x * 1000).toFixed(0)}x${(s.y * 1000).toFixed(0)}x${(s.z * 1000).toFixed(0)}`; }).join("; "));
}
const drop = (...os) => os.forEach((o) => o?.parent?.remove(o));
const kids = (g, name) => g.children.filter((o) => o.name === name);
const dep = (o) => { const b = bbox(o); return b.max.z - b.min.z; };
function row(items, x0, x1, z0) {
  const bs = items.map(bbox), w = bs.reduce((s, b) => s + b.max.x - b.min.x, 0), gap = (x1 - x0 - w) / (items.length + 1);
  if (gap < 0.006) console.warn(`row: ${items.map((o) => o.name)} leave ${(gap * 1000).toFixed(0)} mm between them`);
  let x = x0 + gap, d = 0;
  items.forEach((o, i) => { const b = bs[i]; o.position.x += x - b.min.x; o.position.z += z0 - b.min.z; x += b.max.x - b.min.x + gap; d = Math.max(d, b.max.z - b.min.z); });
  return d;
}
const only = (g, keep, why) => { const k = new Set(keep.filter(Boolean)); const gone = g.children.filter((o) => !k.has(o)); if (gone.length) console.log(`not on ${g.name} (${why}): ${gone.map((o) => o.name).join(", ")}`); drop(...gone); };
{
  // the shelves are 319 mm deep to their rims (the door's bottle pocket stands in front of them): one deep row at the
  // back and a shallower one in front where there is room; the rest of stock_lg's layout is left out
  const hw = inW / 2 - 0.03, zb = zIn + 0.025;
  { // top shelf (170 mm clear under the chiller tray): the tiffin, the milk pouches and the buttermilk at the back; the
    // biryani box in front of the tiffin, the batter pouch in front of the milk
    const g = trays.getObjectByName("Shelf1Stock");
    const [tf, milk, bm, bx, bp] = ["Tiffin", "NandiniMilk", "MastiButtermilk", "RnrBiryaniBox", "IdBatterPouch1"].map((n) => g.getObjectByName(n));
    const pile = ["AavinMilk", "AmulTaazaPouch"].map((n) => g.getObjectByName(n)).filter(Boolean), m0 = milk.position.clone();
    only(g, [tf, milk, ...pile, bm, bx, bp], "no room on a 319 mm shelf");
    row([tf, milk, bm], -hw, hw, zb);
    const d = milk.position.clone().sub(m0);
    pile.forEach((o) => o.position.add(d));
    row([bx], -hw, bbox(milk).min.x, zb + dep(tf) + 0.008);
    row([bp], bbox(milk).min.x - 0.004, hw, zb + dep(milk) + 0.008);
  }
  { // middle shelf: the coconut and the two sweet boxes at the back, the biryani tin in front of the sweets
    const g = trays.getObjectByName("Shelf2Stock");
    const [c, a, b, t] = ["CoconutHalf", "NandhanaPalace", "NandhanaPalace2", "RnrBiryani"].map((n) => g.getObjectByName(n));
    only(g, [a, b, c, t], "no room on a 319 mm shelf");
    row([c, a, b], -hw, hw, zb);
    row([t], bbox(a).min.x, bbox(b).max.x, zb + dep(a) + 0.008);
  }
  { // bottom shelf: bananas and curd at the back; grapes, an orange, an apple and two lemons in front
    const g = trays.getObjectByName("Shelf3Stock");
    const small = (l) => l.slice().sort((p, q) => dep(p) - dep(q))[0];
    const a1 = small(kids(g, "Apple")), o1 = small(kids(g, "Orange")), le = kids(g, "Lemon");
    const [bn, dh, gr] = ["Bananas", "AmulMastiDahi", "Grapes"].map((n) => g.getObjectByName(n));
    only(g, [bn, dh, gr, a1, o1, ...le], "no room on a 319 mm shelf");
    const d1 = row([bn, dh], -hw, hw, zb);
    row([gr, o1, a1, ...le], -hw, hw, zb + d1 + 0.008);
  }
}
{
  const shw = inW / 2 - 0.03;
  const over = { Shelf1Stock: ctBot - 0.012, Shelf2Stock: s1 - 0.0145 - 0.01, Shelf3Stock: s2 - 0.0145 - 0.01 };
  for (const [n, top] of Object.entries(over)) leaveOut(trays.getObjectByName(n), [B3(-1, 0, frontFridge - 0.014, 1, 2, 1), B3(-1, 0, -1, -shw - 0.003, 2, 1), B3(shw + 0.003, 0, -1, 1, 2, 1), B3(-1, top, -1, 1, 3, 1), B3(-1, 0, -1, 1, 3, zIn + 0.02)], `too tall for ${n}'s space, or past its sides, front or back`);
}
// the vegetable case is about 230 mm deep and 460 mm wide inside (it stops at the hump over the compressor), too small for
// stock_lg's heap: one layer from the heap's own vegetables, the cauliflower, two onions and a tomato at the back, a
// brinjal and a carrot in front of the onions, two chillies in front of the cauliflower
{
  const v = trays.getObjectByName("FreshZoneStock");
  trays.getObjectByName("Cauliflower")?.traverse((m) => {
    if (!m.isMesh) return;
    m.updateMatrix(); m.geometry = m.geometry.clone().applyMatrix4(m.matrix);
    m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
  });
  const pick = (n, i) => kids(v, n)[i];
  const cauli = pick("Cauliflower", 0), back = [pick("Onion", 0), pick("Onion", 1), pick("Tomato", 0)].filter(Boolean);
  const brin = pick("Brinjal", 0), car = kids(v, "Carrot").sort((p, q) => dep(p) - dep(q))[0];
  const chi = [pick("GreenChilli", 0), pick("GreenChilli", 1)].filter(Boolean);
  const keep = new Set([cauli, ...back, brin, car, ...chi].filter(Boolean));
  const gone = v.children.filter((o) => !keep.has(o)), count = {};
  gone.forEach((o) => (count[o.name] = (count[o.name] || 0) + 1));
  drop(...gone);
  console.log(`left out of the vegetable case (one layer only): ${Object.entries(count).map(([k, n]) => `${n} ${k}`).join(", ")}`);
  const x0 = -vbW / 2 + 0.008, x1 = vbW / 2 - 0.008, zb = vbZ0 + 0.008;
  row([cauli, ...back].filter(Boolean), x0, x1, zb);
  const xr = bbox(cauli).max.x, dB = Math.max(...back.map(dep));
  const dBr = row([brin], xr, x1, zb + dB + 0.008);
  if (car) row([car], xr, x1, zb + dB + 0.008 + dBr + 0.008);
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
  // the box is 372 mm wide and 210 mm tall inside: the two tubs stacked at the back left with the peas beside them, the
  // two parotta packs standing in front
  if (f) {
    const [va, rb, pe, vi, ni] = ["AmulVanillaMagic", "AmulRajbhog", "FreshoGreenPeas", "ViswasParotta", "NityaParotta"].map((n) => f.getObjectByName(n));
    const x0 = fbX0 + wt + 0.004, x1 = pnX0 - wt - 0.004, z0 = zIn + 0.022;
    const r0 = rb.position.clone().sub(va.position);
    const d1 = row([va, pe], x0, x1, z0);
    rb.position.copy(va.position).add(r0);
    for (const o of [vi, ni]) o.position.y = pe.position.y;
    row([vi, ni], x0, x1, z0 + d1 + 0.01);
  }
  cab.getObjectByName("OnFreezerShelf")?.removeFromParent();
  leaveOut(f, [B3(-1, fbTop - wt - 0.008, -1, 1, 3, 1), B3(-1, 0, fbZ1 - 0.012, 1, 3, 1), B3(pnX0 - wt - 0.003, 0, -1, 1, 3, 1), B3(-1, 0, -1, fbX0 + wt + 0.003, 3, 1)], "past the freezer box");
}

// ── the door: hinged on the right; printed steel, its top an arch under a silver cap; the chrome bar handle on its left
// and the round lock under it; the Haier mark centred near its top ──
const fridgeDoor = group("FridgeDoor", W / 2, doorBot, zDoor);
{
  const he = doorEdge - doorBot, hc = doorCrown - doorBot, rC = 0.012;
  const out = doorOutline(pw, he, hc, rC);
  const add = (o) => { o.position.x -= pw / 2; fridgeDoor.add(o); return o; };
  add(mesh("DoorSides", sidesOf(out, T_), doorEdgeM));
  add(mesh("DoorPrint", flat(out, pw, hc).translate(0, 0, T_), doorFace));
  add(mesh("DoorBack", flipFaces(flat(out, pw, hc)), linerSide));
  // the cap: a silver band 12 mm deep along the arch, 1.5 mm proud of the face and over the top (fronts, 3/4 views)
  {
    const s = new THREE.Shape(), n = 48, w = pw + 0.002;
    const X = (i) => -(w / 2) * Math.cos((Math.PI * i) / n);
    for (let i = 0; i <= n; i++) { const x = X(i); const y = archY(x, w, he + 0.001, hc + 0.001, rC); i ? s.lineTo(x, y) : s.moveTo(x, y); }
    for (let i = n; i >= 0; i--) { const x = X(i); s.lineTo(x, archY(x, w, he, hc, rC) - 0.012); }
    // 1.5 mm proud: past defight.mjs's 1.2 mm look, which would otherwise lift the whole print in front of it
    const g = new THREE.ExtrudeGeometry(s, { depth: T_ + 0.0025, bevelEnabled: false }).translate(0, 0, -0.001);
    add(mesh("DoorCap", g, capM));
  }
  // the Haier mark: 61 mm wide, its middle 84 mm under the crown, on the door's middle (both fronts)
  const lw = 0.061 * C.logo.padded[0] / C.logo.inner[0], lh = lw * C.logo.padded[1] / C.logo.padded[0];
  add(plane("HaierMarkDecal", lw, lh, markM, 0, hc - 0.084, T_ + 0.0008));
  // the handle: a chrome bar 36 mm wide and 392 mm long, from 1052 to 1444 mm up, its middle 227 mm left of the door's
  // middle (front g01), 16 mm off the door on a post at each end (close-up g04; depth ESTIMATED)
  {
    const hx = -0.227, y0 = 1.052 - doorBot, y1 = 1.444 - doorBot, ym = (y0 + y1) / 2;
    const bar = new RoundedBoxGeometry(0.036, y1 - y0, hBar, 3, 0.007).translate(hx, ym, T_ + hGap + hBar / 2);
    const posts = [y0 + 0.02, y1 - 0.02].map((y) => new RoundedBoxGeometry(0.03, 0.034, hGap + 0.004, 2, 0.006).translate(hx, y, T_ + (hGap + 0.004) / 2 - 0.002));
    add(mesh("Handle", mergeGeometries([bar, ...posts].map((g) => g.toNonIndexed())), chrome));
    // the lock under it: a chrome ring 22 mm across, 1020 mm up, its key slot dark (front g01)
    const l = cyl("DoorLock", 0.011, 0.011, 0.004, chrome, hx, 1.02 - doorBot, T_ + 0.002, 24);
    l.rotation.x = Math.PI / 2;
    add(l);
    add(box("LockKeyhole", 0.0022, 0.009, 0.0012, dark, hx, 1.02 - doorBot, T_ + 0.0046));
  }
  // inside: the gasket ring, the liner the pockets hang on
  const ly0 = floorIn - doorBot + 0.004, ly1 = ceil - doorBot - 0.004;
  fridgeDoor.add(box("GasketT", pw - 0.04, 0.016, 0.008, gasket, -pw / 2, ly1 + 0.012, -0.0035));
  fridgeDoor.add(box("GasketB", pw - 0.04, 0.016, 0.008, gasket, -pw / 2, ly0 - 0.012, -0.0035));
  fridgeDoor.add(box("GasketL", 0.016, ly1 - ly0 + 0.04, 0.008, gasket, -pw + 0.028, (ly0 + ly1) / 2, -0.0035));
  fridgeDoor.add(box("GasketR", 0.016, ly1 - ly0 + 0.04, 0.008, gasket, -0.028, (ly0 + ly1) / 2, -0.0035));
  fridgeDoor.add(box("DoorLiner", inW - 0.03, ly1 - ly0 - 0.02, linerFace - 0.008, liner, -pw / 2, (ly0 + ly1) / 2, -0.008 - (linerFace - 0.008) / 2));
}
// the pockets: the top one, two half pockets, the two BOTTLEGUARD pockets, the bottle pocket
const bkW = inW - 0.05, ribW = 0.022, half = (bkW - ribW) / 2, hx = (ribW + half) / 2;   // hx: a half pocket's middle off the door's
const addPocket = (n, w, b, x) => { const k = pocket(n, w, b.d, b.h); k.position.x = x; k.position.y = b.y; fridgeDoor.add(k); return k; };
addPocket("TopPocket", bkW, BK.top, -pw / 2);
addPocket("HalfPocketHinge", half, BK.half, -pw / 2 + hx);
addPocket("HalfPocketFree", half, BK.half, -pw / 2 - hx);
// the lower pockets stop 12 mm shorter at the hinge end (ESTIMATED), so with the door at its stop the trays slide straight
// out past them
const lowW = bkW - 0.012, lowX = -pw / 2 - 0.006;
const bgPockets = [addPocket("BottleGuardPocket", lowW, BK.bg1, lowX), addPocket("BottleGuardPocketLow", lowW, BK.bg2, lowX)];
addPocket("BottlePocket", lowW, BK.bottle, lowX);
// BOTTLEGUARD | and the two-bottle icon on both pockets' lips, from 24% across, 63% down the lip (close-up g08)
{
  const fw = C["bottleguard.png"].mm[0] / 1000, fh = C["bottleguard.png"].mm[1] / 1000;
  for (const k of bgPockets) {
    const b = k.name === "BottleGuardPocket" ? BK.bg1 : BK.bg2, lipH = b.h * 0.85;
    const p = plane("PrintBottleguard", fw, fh, printM, lowW / 2 - 0.24 * lowW - fw / 2, lipH * 0.37, -b.d - 0.0008);
    p.rotation.y = Math.PI;   // it faces into the fridge, the way the lip does
    k.add(p);
  }
}
// the moulded rib down the middle of the liner between the top pocket and the half pockets (open photo)
fridgeDoor.add(box("DoorRib", ribW, BK.top.y - BK.half.y - 0.004, 0.04, liner, -pw / 2, (BK.top.y + BK.half.y) / 2 + 0.002, -linerFace - 0.02));
// the egg tray: in the top pocket on the hinge side (close-up g08: the eggs' cups at that end); three eggs, and three
// more beside them
const eggX = [-0.045, 0, 0.045].map((d) => -pw / 2 + bkW / 2 - 0.08 + d);
fridgeDoor.add(box("EggCupsRib", 0.27, 0.006, 0.05, clearRib, -pw / 2 + bkW / 2 - 0.08 - 0.0675, BK.top.y + 0.007, -linerFace - BK.top.d / 2));
{
  const inside = (dep) => [lowX - lowW / 2 + 0.006, lowX + lowW / 2 - 0.006, -(linerFace + dep / 2)];
  const deps = { egg: BK.top.d, jar: BK.bg1.d, bottle: BK.bg2.d, can: BK.bottle.d };
  stock.doorFridge(fridgeDoor, { fit: true, eggY: BK.top.y, eggX, jarY: BK.bg1.y, botY: BK.bg2.y, canY: BK.bottle.y, deps, inside });
  // what is taller than its pocket's space (to the pocket over it, less 1 cm) is left out
  const tops = [[BK.bg1.y, BK.half.y - 0.01], [BK.bg2.y, BK.bg1.y - 0.01], [BK.bottle.y, BK.bg2.y - 0.01], [BK.top.y, ceil - doorBot - 0.03]];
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
  // the lower BOTTLEGUARD pocket takes five of stock_lg's six bottles and cartons (416 mm inside): the mixed-fruit carton
  // is left out and the rest lined up again across it
  const inPocket = (y) => fridgeDoor.children.filter((o) => (o.isGroup || o.isMesh) && !/Pocket|Gasket|Door|Handle|Lock|Haier|Rib/.test(o.name) && Math.abs(new THREE.Box3().setFromObject(o).applyMatrix4(inv).min.y - y) < 0.02);
  drop(fridgeDoor.getObjectByName("RealMixedFruit"));
  console.log("left out of the lower BOTTLEGUARD pocket (416 mm inside): RealMixedFruit");
  const low = inPocket(BK.bg2.y);
  if (low.length) row(low, W / 2 + lowX - lowW / 2 + 0.006, W / 2 + lowX + lowW / 2 - 0.006, zDoor - linerFace - BK.bg2.d + 0.008);
}
{ for (const e of fridgeDoor.children.filter((o) => o.name === "Egg")) { const c = e.clone(); c.position.x -= 0.135; fridgeDoor.add(c); } }
// the half pockets (75 mm deep: too shallow for the jars): the sambar powder and ghee pouches in the hinge-side one, two
// cans in the other (copies of the door's own)
{
  const copy = (n, k) => { const o = fridgeDoor.getObjectByName(n); if (!o) return null; const c = o.clone(); c.name = n + k; fridgeDoor.add(c); return c; };
  const cans = fridgeDoor.children.filter((o) => o.name === "Can").slice(0, 2).map((o) => { const c = o.clone(); c.name = "CanHalf"; fridgeDoor.add(c); return c; });
  const sets = [[[copy("SakthiSambar", "Half"), copy("NandiniGhee", "Half")].filter(Boolean), hx], [cans, -hx]];
  const z0 = zDoor - linerFace - BK.half.d + 0.006;
  for (const [items, dx] of sets) {
    for (const c of items) { const b = bbox(c); c.position.y += doorBot + BK.half.y + 0.0045 - b.min.y; }
    const xm = W / 2 - pw / 2 + dx;
    row(items, xm - half / 2 + 0.006, xm + half / 2 - 0.006, z0);
  }
}
root.add(fridgeDoor);

const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
const textures = { DoorFace: `${T}/door_${F0.slug}.jpg`, RearPlate: `${T}/rear.jpg`, Bay: `${T}/bay.jpg`, HaierMark: `${T}/logo.png`, Print_pockets: `${T}/bottleguard.png`, Print_freshbox: `${T}/freshbox.png` };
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
