// LG GLB3426BEBM.ABMZEBN, 340 L frost-free bottom-freezer refrigerator, Black Mirror glass doors, one colour.
// Size from LG's page and drawing: 600 W x 1720 H x 710 D mm (owner's manual MFL72145202: A 600, B 1720, C 710).
// The bottom-mount layout of make_haier_hrb495x.mjs (fridge door on top, freezer door below, both hinged on the right, the
// trays and the freezer drawer sliding out) with this LG's parts, measured on LG's photos of this model (the straight front
// 2010x1334-1-v at 0.5314 px per mm, the open photo 2010-06, the top photo 2010-11) and the manual's interior figure:
//   - front (VERIFIED on the front photo, floor row 1123): fridge door from 669 mm to the top, freezer door 32-665 mm, its
//     pocket grip a black band 621-660 mm with a bright 4 mm trim above it (665), the LG mark at the top left;
//   - the fridge door has a vertical pocket in its left edge, 290-530 mm above the door's foot (open photo 2010-06);
//   - inside (ESTIMATED off the open photo, +-3 cm): ceiling grille Door Cooling+ and the LED over the top, the display strip on
//     the header (words as in the top photo), two glass shelves with the wine rack under the top one, the Metal Fresh back wall,
//     two stacked Fresh Zone drawers on a glass cover, the freezer's Convertible word, ice maker on the freezer shelf and one
//     transparent freezer drawer under it; three door baskets (manual figure: egg tray basket on top) and a plain freezer door;
//   - the doors open to 126 degrees (read off the manual's dimension drawing, ESTIMATED).
// usage: node make_lg_glb3426.mjs <entry .json, never products.json> <tex dir> <out.glb>
import fs from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsClearcoat, KHRMaterialsSpecular } from "@gltf-transform/extensions";
import { LGStock } from "./stock_lg.mjs";
import { THREE, mat, mesh, box, faced, group, flipV, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ENTRY = JSON.parse(fs.readFileSync(PRODUCTS, "utf8")).products[0];
const ID = ENTRY.id;
const T = `${TEX}/lg_glb3426`;

// ── size (metres): LG's 600 x 1720 x 710 mm ──
const W = 0.600, H = 1.720, D = 0.710;
const doorT = 0.045, Dc = D - doorT;                  // door thickness ESTIMATED (3/4 photos); the pocket grip is the front-most part
const panT = doorT - 0.006;                           // the glass face sits 6 mm behind the grip's front (ESTIMATED)
const zBack = -D / 2, zFront = zBack + Dc;
const zPlate = zBack;
const wall = 0.036, backT = 0.05;                     // inside width 528 mm on the open photo; the back's insulation ESTIMATED
// heights on LG's straight front (floor row 1123, 0.5314 px per mm)
const base = 0.030;                                   // the cabinet's underside
const cabTop = H - 0.008;
const frBot = 0.669, frTop = H;                       // the fridge door
const fzBot = 0.032, fzTop = 0.665;                   // the freezer door, with its bright 4 mm trim at the top
const bandTop = 0.660, bandBot = 0.621;               // the black pocket grip
const GRIP = { y0: 0.29, y1: 0.53, w: 0.03, d: 0.018 };   // the pocket in the fridge door's left edge (open photo, ESTIMATED)
// inside heights, ESTIMATED off the open photo (front plane 0.565 px per mm) and the manual's figure
const frCeil = 1.664, frFloor = 0.697, fzCeil = 0.617, fzFloor = 0.085;
const s1 = 1.446, s2 = 1.272;                         // the two glass shelves
const s3 = 1.090;                                     // the glass cover over the top Fresh Zone drawer
const fbBottom = 0.890, fbTop = 1.066;                // top Fresh Zone drawer
const sCover = 0.886;                                 // the cover over the lower drawer
const vbBottom = 0.708, vbTop = 0.864;                // lower Fresh Zone drawer
const fzShelfTop = 0.372;                             // freezer glass shelf
const drBottom = 0.105, drTop = 0.350;                // freezer drawer
const BINS = [                                        // fridge door baskets, floor above the door's foot: low, middle (tall), top
  { f: 0.23, h: 0.07, d: 0.085, eggs: true }, { f: 0.40, h: 0.11, d: 0.095 }, { f: 0.80, h: 0.075, d: 0.085 },
];
const linerFace = 0.016;
const relief = 0.02;
const frontFridge = zFront - Math.max(...BINS.map((b) => b.d)) - linerFace - 0.01;
const frontFreezer = zFront - relief - linerFace - 0.01;

// ── materials ──
const GLASS = { metal: 1.0, rough: 0.25 };
const doorFz = mat("DoorFreezer", 0x141416, GLASS);
const doorFr = mat("DoorFridge", 0x141416, GLASS);
const doorEdge = mat("DoorEdge", 0x1d1e21, { metal: 0.3, rough: 0.45 });
const gripM = mat("PocketGrey", 0x26272a, { metal: 0.3, rough: 0.45 });
const bandM = mat("PocketBand", 0x1a1b1d, { metal: 0.15, rough: 0.45 });
const trimM = mat("SilverLip", 0xb4b5b7, { metal: 0.8, rough: 0.3 });
const sidePaint = mat("SidePaint", 0x2e2f33, { metal: 0.3, rough: 0.5 });
const topPaint = mat("TopPaint", 0x2c2d30, { metal: 0.15, rough: 0.7 });
const frontDark = mat("FrontFrame", 0x1a1b1d, { rough: 0.6 });
const frontEdge = mat("FrontEdge", 0xe4e6e9, { rough: 0.55 });
const rearM = mat("RearPlate", 0xffffff, { metal: 0.3, rough: 0.55 });
const logoM = mat("LgMark", 0xffffff, { rough: 0.5, opacity: 0.999 });
const liner = mat("Liner", 0xf1f3f5, { rough: 0.6 });
const linerDk = mat("LinerGrey", 0xdde1e5, { rough: 0.62 });
const metalFresh = mat("MetalFresh", 0xa4a7ab, { metal: 0.5, rough: 0.45 });
const gasket = mat("Gasket", 0x1f2023, { rough: 0.85 });
const baseDark = mat("BaseDark", 0x1b1c1f, { rough: 0.8 });
const glass = mat("TemperedGlass", 0xa9cdd6, { rough: 0.05, opacity: 0.55, side: THREE.DoubleSide });
const glassRim = mat("ShelfRim", 0xe9ecee, { rough: 0.45 });
const edgeGreen = mat("GlassEdge", 0x7fa7b0, { rough: 0.3 });
const clear = mat("ClearPlastic", 0xc3d0da, { rough: 0.12, opacity: 0.5, side: THREE.DoubleSide });
const clearLite = mat("ClearPlasticLight", 0xdfe7ee, { rough: 0.12, opacity: 0.26, side: THREE.DoubleSide });
const frosted = mat("Frosted", 0xe6edf1, { rough: 0.45, opacity: 0.78 });
const white = mat("WhitePlastic", 0xf6f7f8, { rough: 0.45 });
const wireM = mat("WineRackWire", 0xc4c7cb, { metal: 0.9, rough: 0.25 });
const lightM = mat("Led", 0xffffff, { emissive: 0xf4f8ff, emissiveIntensity: 1.5 });
const ice = mat("IceCube", 0xe3f4ff, { rough: 0.08, opacity: 0.72 });
const footM = mat("Foot", 0x131416, { rough: 0.7 });
const hingeM = mat("Hinge", 0xc9ccd0, { metal: 0.9, rough: 0.3 });
const grilleM = mat("CoolingGrille", 0xffffff, { rough: 0.5 });
const printCool = mat("PrintCooling", 0xffffff, { rough: 0.5, opacity: 0.999 });
const printMetal = mat("PrintMetalFresh", 0xffffff, { rough: 0.5, opacity: 0.999 });
const printFresh = mat("PrintFreshZone", 0xffffff, { rough: 0.5, opacity: 0.999 });
const printConv = mat("PrintConvertible", 0xffffff, { rough: 0.5, opacity: 0.999 });
const printDispL = mat("PrintDisplayL", 0xffffff, { rough: 0.4, opacity: 0.999 });
const printDispR = mat("PrintDisplayR", 0xffffff, { rough: 0.4, opacity: 0.999 });

const root = group("LGGLB3426");
const cab = group("Cabinet");
root.add(cab);
// the printed words are drawn at 12 px per mm (tex_lg_glb3426.py): a decal's size in metres is its PNG's size / 12000
const png = (f) => { const b = fs.readFileSync(`${T}/${f}`); return [b.readUInt32BE(16) / 12000, b.readUInt32BE(20) / 12000]; };
const plane = (name, w, h, m, x, y, z) => mesh(name, flipV(new THREE.PlaneGeometry(w, h)), m, x, y, z);
const cyl = (name, rt, rb, h, m, x, y, z, seg = 16) => mesh(name, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);
function slab(name, [x0, x1], [y0, y1], [z0, z1], mats, { frame = null, drop = [] } = {}) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  flipV(g);
  if (frame) {
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 16; i < 20; i++) uv.setXY(i, (p.getX(i) - frame[0]) / (frame[1] - frame[0]), 1 - (p.getY(i) - frame[2]) / (frame[3] - frame[2]));
  }
  if (drop.length) {
    const idx = g.index.array, keep = [];
    g.clearGroups();
    for (let f = 0; f < 6; f++) {
      if (drop.includes(f)) continue;
      g.addGroup(keep.length, 6, f);
      keep.push(...idx.slice(f * 6, f * 6 + 6));
    }
    g.setIndex(keep);
  }
  return mesh(name, g, mats);
}

// ── cabinet: black painted steel outside, white inside ──
const shellH = cabTop - base, shellMid = base + shellH / 2, cD = zFront - zPlate - 0.004, zMid = (zFront + zPlate + 0.004) / 2;
cab.add(faced("SideLeft", wall, shellH, cD, [liner, sidePaint, topPaint, baseDark, sidePaint, sidePaint], -W / 2 + wall / 2, shellMid, zMid));
cab.add(faced("SideRight", wall, shellH, cD, [sidePaint, liner, topPaint, baseDark, sidePaint, sidePaint], W / 2 - wall / 2, shellMid, zMid));
// the header above the fridge opening is a black panel carrying the display strip (LG's top photo)
cab.add(faced("Top", W - 2 * wall, cabTop - frCeil, cD, [liner, liner, topPaint, liner, frontDark, topPaint], 0, (cabTop + frCeil) / 2, zMid));
cab.add(faced("Base", W - 2 * wall, fzFloor - base, cD, [liner, liner, liner, baseDark, frontDark, baseDark], 0, base + (fzFloor - base) / 2, zMid));
cab.add(faced("BackWall", W - 2 * wall, frCeil - fzFloor, backT - 0.0045, [liner, liner, liner, liner, liner, liner], 0, (frCeil + fzFloor) / 2, zBack + backT - (backT - 0.0045) / 2));
cab.add(faced("Divider", W - 2 * wall, frFloor - fzCeil, zFront - (zBack + backT), [liner, liner, liner, liner, frontEdge, liner], 0, (fzCeil + frFloor) / 2, (zFront + zBack + backT) / 2));
cab.add(mesh("RearPlate", flipV(new THREE.BoxGeometry(W, shellH, 0.004)), [sidePaint, sidePaint, topPaint, baseDark, liner, rearM], 0, shellMid, zPlate + 0.002));
// feet: two adjustable at the front (front photo), two rollers at the back (ESTIMATED: rear photo shows round pads)
for (const sx of [-1, 1]) {
  cab.add(cyl("FootFront", 0.016, 0.018, base, footM, sx * (W / 2 - 0.04), base / 2, zFront - 0.05));
  cab.add(cyl("FootRear", 0.017, 0.018, base, footM, sx * (W / 2 - 0.05), base / 2, zPlate + 0.06));
}
// hinges on the right: the bracket at the bottom, the silver one between the doors (open photo 2010-10), the cover on top
cab.add(box("HingeBottom", 0.036, 0.006, 0.05, hingeM, W / 2 - 0.03, base - 0.003, zFront + 0.01));
cab.add(box("HingeMid", 0.04, 0.003, 0.04, hingeM, W / 2 - 0.03, (fzTop + frBot) / 2, zFront + 0.015));
cab.add(box("HingeCoverTop", 0.07, H - cabTop - 0.001, 0.05, topPaint, W / 2 - 0.04, cabTop + (H - cabTop - 0.001) / 2, zFront - 0.026));
// the display strip: white words on the header's front, behind the shut door (LG's top photo; manual's panel figure)
{
  const [lw, lh] = png("print_display_l.png"), [rw, rh] = png("print_display_r.png");
  const yS = cabTop - 0.0125;
  cab.add(plane("PrintDisplayLDecal", lw, lh, printDispL, -0.090, yS, zFront + 0.0007));
  cab.add(plane("PrintDisplayRDecal", rw, rh, printDispR, 0.180, yS, zFront + 0.0007));
}

// ── inside ──
const inW = W - 2 * wall;
const zIn = zBack + backT;
const rails = (name, yTop, z0, z1) => { for (const sx of [-1, 1]) cab.add(box(name, 0.01, 0.012, z1 - z0, linerDk, sx * (inW / 2 - 0.005), yTop - 0.012, (z0 + z1) / 2)); };
// the fridge: Door Cooling+ grille and the LED strip on the ceiling (LG's top photo: the grille 395 mm wide, the LED 155 mm), the
// metal back wall (LG's Metal Fresh duct) with its word, and the strip's grille print
{
  const zg = zFront - 0.11;
  cab.add(plane("CoolingGrille", 0.395, 0.014, grilleM, 0, frCeil - 0.0007, zg).rotateX(Math.PI / 2));
  const [cw, ch] = png("print_coolingplus.png");
  cab.add(plane("PrintCoolingDecal", cw, ch, printCool, 0, frCeil - 0.0014, zg).rotateX(Math.PI / 2));
  cab.add(box("FridgeLed", 0.155, 0.004, 0.007, lightM, 0, frCeil - 0.002, zFront - 0.19));
  cab.add(plane("MetalFreshWall", 0.40, 0.49, metalFresh, 0, 1.345, zIn + 0.0012));
  const [mw, mh] = png("print_metalfresh.png");
  cab.add(plane("PrintMetalFreshDecal", mw, mh, printMetal, 0, 1.352, zIn + 0.0021));
}

const trays = group("FridgeTrays");
cab.add(trays);
function glassShelf(name, yTop) {
  const z0 = zIn + 0.002, z1 = frontFridge, w = inW - 0.014;
  trays.add(box(name, w, 0.006, z1 - 0.012 - z0, glass, 0, yTop - 0.003, (z0 + z1 - 0.012) / 2));
  trays.add(box(name + "Rim", w, 0.016, 0.012, glassRim, 0, yTop - 0.006, z1 - 0.006));
  trays.add(box(name + "Edge", w, 0.004, 0.003, edgeGreen, 0, yTop - 0.012, z1 + 0.0015));
  rails(name + "Rail", yTop - 0.006, zIn, z1 - 0.01);
}
glassShelf("Shelf1", s1);
glassShelf("Shelf2", s2);
// the wine rack: a wavy wire in five valleys hung under the top shelf (open photos, manual figure 3); bottles lie along it front to back
{
  const z0 = zIn + 0.03, z1 = frontFridge - 0.035, x0 = -0.2, x1 = 0.2, yc = s1 - 0.045, A = 0.014, n = 5;
  const wave = (z) => {
    const pts = [];
    for (let i = 0; i <= 40; i++) { const u = i / 40, x = x0 + u * (x1 - x0); pts.push(new THREE.Vector3(x, yc - A * Math.cos(2 * Math.PI * n * u) - A, z)); }
    return new THREE.CatmullRomCurve3(pts);
  };
  for (const z of [z0, (z0 + z1) / 2, z1]) trays.add(mesh("WineRackWave", new THREE.TubeGeometry(wave(z), 80, 0.0016, 5, false), wireM));
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) / n * (x1 - x0), y = yc - 2 * A - 0.0005;
    trays.add(cyl("WineRackRod", 0.0016, 0.0016, z1 - z0, wireM, x, y, (z0 + z1) / 2).rotateX(Math.PI / 2));
  }
  for (const x of [x0, x1]) trays.add(cyl("WineRackHook", 0.0016, 0.0016, 0.03, wireM, x, yc + 0.012, (z0 + z1) / 2));   // the wire's end rising to the shelf
}
{ // the glass cover over the top Fresh Zone drawer, with a frosted front rim
  const z0 = zIn + 0.002, z1 = frontFridge, w = inW - 0.014;
  trays.add(box("Shelf3Cover", w, 0.006, z1 - 0.014 - z0, glass, 0, s3 - 0.003, (z0 + z1 - 0.014) / 2));
  trays.add(box("Shelf3CoverFront", w, 0.02, 0.014, frosted, 0, s3 - 0.01, z1 - 0.007));
  rails("Shelf3Rail", s3 - 0.006, zIn, z1 - 0.01);
}
{ // the cover over the lower drawer
  const z0 = zIn + 0.002, z1 = frontFridge, w = inW - 0.014;
  trays.add(box("VegCover", w, 0.006, z1 - 0.014 - z0, glass, 0, sCover - 0.003, (z0 + z1 - 0.014) / 2));
  trays.add(box("VegCoverFront", w, 0.02, 0.014, frosted, 0, sCover - 0.01, z1 - 0.007));
  rails("VegCoverRail", sCover - 0.006, zIn, z1 - 0.01);
}
// the lower Fresh Zone drawer (FzBox* are the names qa_bounds reads) and the one above it ("FruitBox*": its stock is the fruit)
const vbW = inW - 0.016, vbZ0 = zIn + 0.01, vbZ1 = frontFridge, vbD = vbZ1 - vbZ0, vbZ = (vbZ0 + vbZ1) / 2;
{
  const hh = vbTop - vbBottom;
  trays.add(box("FzBoxFloor", vbW, 0.004, vbD, clear, 0, vbBottom + 0.002, vbZ));
  trays.add(box("FzBoxBack", vbW, hh, 0.004, clear, 0, vbBottom + hh / 2, vbZ0 + 0.002));
  trays.add(box("FzBoxL", 0.004, hh, vbD, clear, -vbW / 2 + 0.002, vbBottom + hh / 2, vbZ));
  trays.add(box("FzBoxR", 0.004, hh, vbD, clear, vbW / 2 - 0.002, vbBottom + hh / 2, vbZ));
  trays.add(box("FzBoxFront", vbW, hh - 0.012, 0.004, clearLite, 0, vbBottom + (hh - 0.012) / 2, vbZ1 - 0.002));
  trays.add(box("FzBoxRim", vbW + 0.006, 0.012, 0.008, frosted, 0, vbTop - 0.006, vbZ1 - 0.002));
  trays.add(box("FzBoxFootRim", vbW, 0.01, 0.008, frosted, 0, vbBottom + 0.005, vbZ1 - 0.002));
  const [fw, fh] = png("print_freshzone.png");
  trays.add(plane("PrintFreshZoneLower", fw, fh, printFresh, 0, vbBottom + hh * 0.55, vbZ1 + 0.0007));
}
{
  const hh = fbTop - fbBottom;
  trays.add(box("FruitBoxFloor", vbW, 0.004, vbD, clear, 0, fbBottom + 0.002, vbZ));
  trays.add(box("FruitBoxBack", vbW, hh, 0.004, clear, 0, fbBottom + hh / 2, vbZ0 + 0.002));
  trays.add(box("FruitBoxL", 0.004, hh, vbD, clear, -vbW / 2 + 0.002, fbBottom + hh / 2, vbZ));
  trays.add(box("FruitBoxR", 0.004, hh, vbD, clear, vbW / 2 - 0.002, fbBottom + hh / 2, vbZ));
  trays.add(box("FruitBoxFront", vbW, hh - 0.012, 0.004, clearLite, 0, fbBottom + (hh - 0.012) / 2, vbZ1 - 0.002));
  trays.add(box("FruitBoxRim", vbW + 0.006, 0.012, 0.008, frosted, 0, fbTop - 0.006, vbZ1 - 0.002));
  const [fw, fh] = png("print_freshzone.png");
  trays.add(plane("PrintFreshZoneUpper", fw, fh, printFresh, 0, fbBottom + hh * 0.5, vbZ1 + 0.0007));
}

// the freezer: Convertible on the back wall (open photo), the glass shelf across it, the ice maker on the shelf at the front
// left (ESTIMATED 177 x 170 mm, 83 mm in from the left wall: open photo), and the transparent drawer under the shelf
{
  const z0 = zIn + 0.002, z1 = frontFreezer, w = inW - 0.012;
  cab.add(box("FreezerShelf", w, 0.006, z1 - 0.009 - z0, glass, 0, fzShelfTop - 0.003, (z0 + z1 - 0.009) / 2));
  cab.add(box("FreezerShelfRim", w, 0.016, 0.009, frosted, 0, fzShelfTop - 0.006, z1 - 0.0045));
  rails("FreezerShelfRail", fzShelfTop - 0.006, zIn, z1 - 0.01);
  const [cw, ch] = png("print_convertible.png");
  cab.add(plane("PrintConvertibleDecal", cw, ch, printConv, -0.09, 0.59, zIn + 0.0007));
}
const icW = 0.177, icH = 0.17, icD = 0.2, icX = -inW / 2 + 0.083 + icW / 2, icZ1 = frontFreezer - 0.015, icZ0 = icZ1 - icD;
const iceM = group("IceMaker", icX, fzShelfTop, 0);
{
  const bh = 0.06, bz = icZ1 - icD / 2;
  iceM.add(box("IceBinFloor", icW - 0.008, 0.004, icD, clear, 0, 0.002, bz));
  for (const sx of [-1, 1]) iceM.add(box("IceBinSide", 0.004, bh, icD, clear, sx * (icW / 2 - 0.006), bh / 2, bz));
  iceM.add(box("IceBinBack", icW - 0.016, bh, 0.004, clear, 0, bh / 2, icZ0 + 0.002));
  iceM.add(box("IceBinFront", icW - 0.016, bh, 0.004, clear, 0, bh / 2, icZ1 - 0.002));
  iceM.add(box("IceHousing", icW, icH - bh, icD, white, 0, bh + (icH - bh) / 2, bz));
  iceM.add(box("IceLever", 0.07, 0.01, 0.012, frosted, 0, icH - 0.02, icZ1 + 0.006));
  const cube = new THREE.BoxGeometry(0.022, 0.018, 0.022);
  for (let i = 0; i < 8; i++) {
    const c = mesh("IceCube", cube, ice, -0.055 + (i % 4) * 0.037, 0.014, icZ1 - 0.05 - Math.floor(i / 4) * 0.07 - (i % 2) * 0.012);
    c.rotation.set(0.15 * (i % 3), 0.5 * i, 0.1 * (i % 4));
    { c.updateMatrix(); const cb = cube.clone().applyMatrix4(c.matrix); cb.computeBoundingBox(); if (cb.boundingBox.min.y < 0.005) c.position.y += 0.005 - cb.boundingBox.min.y; }
    iceM.add(c);
  }
}
cab.add(iceM);
const drawer = group("FreezerDrawer");
cab.add(drawer);
const drW = inW - 0.016, drZ0 = zIn + 0.01, drZ1 = frontFreezer, drD = drZ1 - drZ0, drZ = (drZ0 + drZ1) / 2;
{
  const hh = drTop - drBottom;
  drawer.add(box("DrawerFloor", drW, 0.004, drD, clear, 0, drBottom + 0.002, drZ));
  drawer.add(box("DrawerBack", drW, hh, 0.004, clear, 0, drBottom + hh / 2, drZ0 + 0.002));
  for (const sx of [-1, 1]) drawer.add(box("DrawerSide", 0.004, hh, drD, clear, sx * (drW / 2 - 0.002), drBottom + hh / 2, drZ));
  drawer.add(box("DrawerFront", drW, hh - 0.012, 0.004, clearLite, 0, drBottom + (hh - 0.012) / 2, drZ1 - 0.002));
  drawer.add(box("DrawerRim", drW + 0.006, 0.012, 0.008, frosted, 0, drTop - 0.006, drZ1 - 0.002));
}

// ── groceries (stock_lg.mjs, food.mjs): vegetarian South Indian food, eggs, juices, water and soft drinks ──
const stock = LGStock({ T3: `${TEX}/lg_glt3426`, TF: `${TEX}/food`, BR: `${TEX}/brands`, BRT: `${TEX}/brands/small` });
const vbFloor = vbBottom + 0.004, drFloor = drBottom + 0.004;
stock.shelves(trays, {
  zIn1: zIn, inW, inD: frontFridge - zIn, s1: s1 - 0.0025, s2: s2 - 0.0025, s3: fbBottom + 0.004 - 0.0025, fz: vbFloor, fit: true,
  vz0: vbZ0 + 0.03, vk: 1.15,
  shelfB: { hw: inW / 2 - 0.03, z0: zIn + 0.02, z1: frontFridge - 0.015 },
  drawerB: { hw: vbW / 2 - 0.014, z0: vbZ0 + 0.02, z1: vbZ1 - 0.008, y0: vbFloor },
  drawerCeil: sCover - 0.02 - 0.01 - vbFloor,
});
stock.freezer(drawer, { fit: true, zIn1: zIn, floor: drFloor, top: fzShelfTop + 0.0005, box: { hw: drW / 2 - 0.014, z0: drZ0 + 0.015, z1: drZ1 - 0.012 } });
cab.add(drawer.getObjectByName("OnFreezerShelf"));

root.updateMatrixWorld(true);
const bbox = (o) => new THREE.Box3().setFromObject(o);
function row(items, x0, x1, z0) {
  const bs = items.map(bbox), w = bs.reduce((s, b) => s + b.max.x - b.min.x, 0), gap = (x1 - x0 - w) / (items.length + 1);
  if (gap < 0.006) console.warn(`row: ${items.map((o) => o.name)} leave ${(gap * 1000).toFixed(0)} mm between them`);
  let x = x0 + gap, dep = 0;
  items.forEach((o, i) => {
    const b = bs[i];
    o.position.x += x - b.min.x; o.position.z += z0 - b.min.z;
    x += b.max.x - b.min.x + gap; dep = Math.max(dep, b.max.z - b.min.z);
  });
  return dep;
}
const kids = (g, name) => g.children.filter((o) => o.name === name);
const drop = (...os) => os.forEach((o) => o.parent.remove(o));
const wbox = (o) => { o.updateWorldMatrix(true, true); return new THREE.Box3().setFromObject(o); };
const _ray = new THREE.Raycaster(), DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0);
const meshesOf = (o) => { const m = []; o.traverse((c) => c.isMesh && m.push(c)); return m; };
const pointsOf = (meshes, n = 1000) => meshes.flatMap((m) => {
  const p = m.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / n)), out = [];
  for (let i = 0; i < p.count; i += step) out.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld));
  return out;
});
const overXZ = (a, b) => a.max.x > b.min.x && a.min.x < b.max.x && a.max.z > b.min.z && a.min.z < b.max.z;
const gpos = (o) => o.parent.getWorldPosition(new THREE.Vector3());
const measure = (o) => { const b = wbox(o), p = gpos(o); b.min.sub(p); b.max.sub(p); return b; };
function dropOnto(o, placed) {
  const floorY = gpos(o).y, b = wbox(o), own = meshesOf(o), hits = [];
  const near = placed.filter((q) => overXZ(q.box, b)), under = near.flatMap((q) => q.meshes);
  for (const p of pointsOf(own)) {
    let d = p.y - floorY, floor = true;
    if (under.length) { _ray.set(p, DOWN); const h = _ray.intersectObjects(under, false)[0]; if (h && h.distance < d) { d = h.distance; floor = false; } }
    hits.push([d, p.x, p.z, floor]);
  }
  for (const q of near) for (const p of q.pts) {
    if (p.x < b.min.x || p.x > b.max.x || p.z < b.min.z || p.z > b.max.z) continue;
    _ray.set(p, UP);
    const h = _ray.intersectObjects(own, false)[0];
    if (h) hits.push([h.distance, p.x, p.z]);
  }
  let drop = Infinity;
  for (const h of hits) drop = Math.min(drop, h[0]);
  const touch = hits.filter((h) => h[0] - drop < 0.004), c = b.getCenter(new THREE.Vector3()), mx = 0.15 * (b.max.x - b.min.x), mz = 0.15 * (b.max.z - b.min.z);
  const xs = touch.map((h) => h[1]), zs = touch.map((h) => h[2]);
  const steady = touch.some((h) => h[3]) || (Math.min(...xs) - mx <= c.x && c.x <= Math.max(...xs) + mx && Math.min(...zs) - mz <= c.z && c.z <= Math.max(...zs) + mz);
  return { drop, steady };
}
function settle(items, { tries = 1, spread = 0, bounds = null, ceil = Infinity, seed = 7 } = {}) {
  let r = seed;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const placed = [], left = [], tipped = [];
  for (const o of items) {
    const x0 = o.position.x, z0 = o.position.z;
    let best = null;
    for (let t = 0; t < tries; t++) {
      o.position.x = x0 + (t ? rnd() * spread : 0);
      o.position.z = z0 + (t ? rnd() * spread : 0);
      if (bounds) {
        const m = measure(o);
        o.position.x += Math.max(0, -bounds.hw - m.min.x) - Math.max(0, m.max.x - bounds.hw);
        o.position.z += Math.max(0, bounds.z0 - m.min.z) - Math.max(0, m.max.z - bounds.z1);
      }
      o.position.y += 1 - measure(o).min.y;
      const { drop, steady } = dropOnto(o, placed);
      o.position.y -= drop;
      const m = measure(o), y = (m.min.y + m.max.y) / 2, fits = m.max.y <= ceil;
      if (!best || (fits && !best.fits) || (fits === best.fits && (steady && !best.steady || steady === best.steady && y < best.y - 0.001)))
        best = { x: o.position.x, y, z: o.position.z, py: o.position.y, steady, fits };
    }
    o.position.set(best.x, best.py, best.z);
    if (!best.fits) { left.push(o.name); o.removeFromParent(); continue; }
    if (!best.steady) { tipped.push(o.name); o.removeFromParent(); continue; }
    const meshes = meshesOf(o);
    o.updateWorldMatrix(true, true);
    placed.push({ box: wbox(o), meshes, pts: pointsOf(meshes) });
  }
  if (left.length) console.warn(`settle: no room for ${left.join(", ")}`);
  if (tipped.length) console.warn(`settle: no steady spot, left out: ${tipped.join(", ")}`);
}
{
  const v = trays.getObjectByName("FreshZoneStock"), B = { hw: vbW / 2 - 0.014, z0: vbZ0 + 0.02, z1: vbZ1 - 0.008 };
  const HEAP = ["Drumstick", "Cabbage", "Cauliflower", "Onion", "Potato", "Brinjal", "Capsicum", "Carrot", "Tomato", "LadiesFinger", "Coriander", "CurryLeaves", "GreenChilli"];
  settle(v.children.slice().sort((a, b) => HEAP.indexOf(a.name) - HEAP.indexOf(b.name)), { tries: 30, spread: 0.08, bounds: B, ceil: sCover - 0.02 - 0.01 - vbFloor, seed: 11 });
}
{ // the packs on the freezer shelf: two behind the ice maker, the paneer beside it
  const g = cab.getObjectByName("OnFreezerShelf"), hw = inW / 2 - 0.03;
  const d1 = row([g.getObjectByName("ViswasParotta2"), g.getObjectByName("FreshoGreenPeas2")], -hw, hw, zIn + 0.03);
  row([g.getObjectByName("AmulPaneer")], icX + icW / 2 + 0.01, hw, zIn + 0.03 + d1 + 0.015);
}
{ // the fruit in the top drawer in two rows
  const g = trays.getObjectByName("Shelf3Stock"), hw = vbW / 2 - 0.014, z0 = vbZ0 + 0.012;
  const [a0, a1, a2, a3, a4] = kids(g, "Apple"), [o0, o1, o2] = kids(g, "Orange"), [l0, l1] = kids(g, "Lemon");
  drop(a1, a4, o1, o2, l1);
  const d1 = row([g.getObjectByName("Bananas"), g.getObjectByName("Grapes"), g.getObjectByName("AmulMastiDahi")], -hw, hw, z0);
  row([a0, o0, a2, l0, a3], -hw, hw, z0 + d1 + 0.03);
}
{ // the herbs lie flat on the lower drawer's floor
  const g = trays.getObjectByName("FreshZoneStock");
  root.updateMatrixWorld(true);
  for (const o of [...kids(g, "Coriander"), ...kids(g, "CurryLeaves")]) {
    const lo = new THREE.Box3().setFromObject(o, true).min.y;
    if (lo < vbFloor + 0.001) o.position.y += vbFloor + 0.001 - lo;
  }
}

// ── doors: hinged on the right, black glass fronts ──
const pw = W - 0.002, bw = pw - 0.1;
const inside = (dep) => [-pw / 2 - bw / 2 + 0.004, -pw / 2 + bw / 2 - 0.004, -(linerFace + dep / 2)];
const EGGS = [0, 1, 2, 3, 4, 5].map((i) => -pw / 2 + bw / 2 - 0.004 - 0.03 - i * 0.05);
function gaskets(pivot, name, h) {
  const t = 0.02;
  pivot.add(box(name + "GasketT", pw - 0.02, t, 0.014, gasket, -pw / 2, h - t / 2 - 0.004, -0.007));
  pivot.add(box(name + "GasketB", pw - 0.02, t, 0.014, gasket, -pw / 2, t / 2 + 0.004, -0.007));
  pivot.add(box(name + "GasketL", t, h - 0.02, 0.014, gasket, -pw + t / 2 + 0.002, h / 2, -0.007));
  pivot.add(box(name + "GasketR", t, h - 0.02, 0.014, gasket, -t / 2 - 0.002, h / 2, -0.007));
  pivot.add(box(name + "Liner", pw - 0.05, h - 0.05, 0.012, liner, -pw / 2, h / 2, -0.01));
}
const fridgeDoor = group("FridgeDoor", W / 2, frBot, zFront);
{
  const h = frTop - frBot, g = GRIP, gz0 = panT / 2 - g.w / 2, gz1 = panT / 2 + g.w / 2, xg = -pw + g.d, frame = [-pw, 0, 0, h];
  const E = doorEdge;
  fridgeDoor.add(slab("FridgePanelLow", [-pw, 0], [0, g.y0], [0, panT], [E, E, gripM, E, doorFr, liner], { frame }));
  fridgeDoor.add(slab("FridgePanelHigh", [-pw, 0], [g.y1, h], [0, panT], [E, E, E, gripM, doorFr, liner], { frame }));
  fridgeDoor.add(slab("FridgePanelMid", [xg, 0], [g.y0, g.y1], [0, panT], [E, gripM, E, E, doorFr, liner], { frame, drop: [2, 3] }));
  fridgeDoor.add(slab("FridgeGripFront", [-pw, xg], [g.y0, g.y1], [gz1, panT], [E, E, E, E, doorFr, gripM], { frame, drop: [0, 2, 3] }));
  fridgeDoor.add(slab("FridgeGripBack", [-pw, xg], [g.y0, g.y1], [0, gz0], [E, E, E, E, gripM, liner], { drop: [0, 2, 3] }));
  // the bright trim along the door's foot (front photo, row 768-770)
  fridgeDoor.add(box("FridgeTrim", pw - 0.004, 0.004, 0.01, trimM, -pw / 2, 0.002, panT - 0.005));
  // the LG mark, 61 mm from the left edge and 45 mm down (front photo)
  const lmW = 0.054, lmH = lmW * 160 / 349;
  fridgeDoor.add(plane("LgMarkDecal", lmW, lmH, logoM, -pw + 0.061, h - 0.045, panT + 0.0007));
  gaskets(fridgeDoor, "FridgeDoor", h);
  BINS.forEach((b, i) => {
    const zc = -linerFace - b.d / 2, zl = -linerFace - b.d, nm = `FridgeDoorBin${i}`;
    fridgeDoor.add(box(nm + "Floor", bw, 0.004, b.d, clear, -pw / 2, b.f + 0.002, zc));
    fridgeDoor.add(box(nm + "Lip", bw, b.h * 0.8, 0.004, clear, -pw / 2, b.f + b.h * 0.4, zl + 0.002));
    fridgeDoor.add(box(nm + "Rim", bw, 0.007, 0.005, frosted, -pw / 2, b.f + b.h * 0.8 - 0.0035, zl + 0.0025));
    for (const sx of [-1, 1]) fridgeDoor.add(box(nm + "End", 0.004, b.h, b.d, clear, -pw / 2 + sx * (bw / 2 - 0.002), b.f + b.h / 2, zc));
    if (b.eggs) for (const x of EGGS) { const c = mesh("EggCup", new THREE.SphereGeometry(0.02, 12, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), clear, x, b.f, zc); c.scale.y = 0.7; fridgeDoor.add(c); }
  });
}
// the freezer door: black glass, the black pocket grip band along its top (rounded at the front) under a bright trim
const freezerDoor = group("FreezerDoor", W / 2, fzBot, zFront);
{
  const h = fzTop - fzBot, faceH = bandBot - fzBot, bandH = bandTop - bandBot, trimH = fzTop - bandTop;
  const E = doorEdge;
  freezerDoor.add(mesh("FreezerPanel", flipV(new THREE.BoxGeometry(pw, faceH, panT)), [E, E, E, E, doorFz, liner], -pw / 2, faceH / 2, panT / 2));
  const sb = doorT - 0.004;
  freezerDoor.add(mesh("PocketBand", new THREE.BoxGeometry(pw, bandH, sb), [E, E, bandM, E, bandM, liner], -pw / 2, faceH + bandH / 2, sb / 2));
  const round = mesh("PocketBandFace", new THREE.CylinderGeometry(bandH / 2, bandH / 2, pw - 0.003, 24, 1, false, -Math.PI / 2, Math.PI), bandM, -pw / 2, faceH + bandH / 2, sb);
  round.rotation.z = Math.PI / 2; round.scale.set(1, 1, 0.0035 / (bandH / 2));
  freezerDoor.add(round);
  freezerDoor.add(mesh("FreezerTrim", new THREE.BoxGeometry(pw, trimH, panT), [trimM, trimM, trimM, trimM, trimM, liner], -pw / 2, faceH + bandH + trimH / 2, panT / 2));
  gaskets(freezerDoor, "FreezerDoor", h);
  const rw = pw - 0.09, rh = h - 0.1, rz = -linerFace - relief / 2;
  freezerDoor.add(box("FreezerDoorPanel", rw, rh, relief + 0.001, liner, -pw / 2, h / 2, rz + 0.0005));
  for (const f of [0.27, 0.5, 0.73]) freezerDoor.add(box("FreezerDoorRib", rw - 0.06, 0.008, 0.005, linerDk, -pw / 2, h / 2 - rh / 2 + f * rh, -linerFace - relief - 0.002));
}
// the 4 mm gap between the doors: a dark fin on each door so the white mullion behind it doesn't show as a bright line
{
  const mid = (fzTop + frBot) / 2, ov = 0.0002, fin = 0.008, K = Array(6).fill(baseDark);
  freezerDoor.add(slab("SeamFinFreezer", [-pw + 0.002, -0.002], [fzTop - fzBot - 0.001, mid + ov - fzBot], [0.002, 0.002 + fin], K));
  fridgeDoor.add(slab("SeamFinFridge", [-pw + 0.002, -0.002], [mid - ov - frBot, 0.001], [0.012, 0.012 + fin], K));
}
{ // what sits in the door baskets: eggs in the low one, bottles in the middle, jars in the top one
  const [b0, b1, b2] = BINS;
  stock.doorFridge(fridgeDoor, { fit: true, eggY: b0.f, eggX: EGGS, eggDY: 0, eggTurn: Math.PI / 2, jarY: b2.f, botY: b1.f, canY: null, deps: { egg: b0.d, jar: b2.d, bottle: b1.d }, inside });
}
root.add(fridgeDoor, freezerDoor);

const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
root.traverse((o) => {
  if (o.name !== "Cauliflower" && o.name !== "Cabbage") return;
  for (const m of o.children) if (m.isMesh && (m.rotation.x || m.rotation.z)) {
    m.updateMatrix();
    m.geometry = m.geometry.clone().applyMatrix4(m.matrix);
    m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
  }
});
root.updateMatrixWorld(true);
const herbs = [];
root.traverse((o) => (o.name === "Coriander" || o.name === "CurryLeaves") && herbs.push(o));
for (const g of herbs) {
  const inv = g.matrixWorld.clone().invert(), ms = [];
  g.traverse((m) => m.isMesh && ms.push(m));
  for (const m of ms) {
    m.geometry = m.geometry.clone().applyMatrix4(inv.clone().multiply(m.matrixWorld));
    m.removeFromParent(); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
    g.add(m);
  }
  g.children.filter((c) => !c.isMesh).forEach((c) => g.remove(c));
}
const used = new Set();
root.traverse((o) => o.material && [].concat(o.material).forEach((m) => used.add(m.name)));
const only = (t) => Object.fromEntries(Object.entries(t).filter(([k]) => used.has(k)));
// Grain: the glass doors and every print get none; the black painted sides take the full peel (LG's photos show the fine
// leather-like texture on the sides and the header), the top the soft one
await exportGLB(root, clips, OUT, only({
  DoorFreezer: `${T}/door_bm.jpg`,
  DoorFridge: `${T}/door_bm.jpg`,
  LgMark: `${T}/lgmark_light.png`,
  RearPlate: `${T}/rear.jpg`,
  CoolingGrille: `${T}/print_coolinggrille.jpg`,
  PrintCooling: `${T}/print_coolingplus.png`,
  PrintMetalFresh: `${T}/print_metalfresh.png`,
  PrintFreshZone: `${T}/print_freshzone.png`,
  PrintConvertible: `${T}/print_convertible.png`,
  PrintDisplayL: `${T}/print_display_l.png`,
  PrintDisplayR: `${T}/print_display_r.png`,
  ...stock.textures(),
}), { dir: `${TEX}/grain`, materials: {
  SidePaint: { type: "peel" }, TopPaint: { type: "peel_soft" }, FrontFrame: { type: "peel" },
} });

// ── the glass's clear coat on both door fronts (as the LG 650 L's Black Mirror: metal 1 on a near-black tile under a full coat
// with a low roughness; KHR_materials_specular 0 so the colour layer adds no second reflection). Quick Look gets it as
// UsdPreviewSurface clearcoat ──
{
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.readBinary(new Uint8Array(fs.readFileSync(OUT)));
  const coatExt = doc.createExtension(KHRMaterialsClearcoat), specExt = doc.createExtension(KHRMaterialsSpecular);
  for (const m of doc.getRoot().listMaterials()) if (/^Door(Freezer|Fridge)$/.test(m.getName())) {
    m.setExtension("KHR_materials_clearcoat", coatExt.createClearcoat().setClearcoatFactor(1.0).setClearcoatRoughnessFactor(0.04));
    m.setExtension("KHR_materials_specular", specExt.createSpecular().setSpecularFactor(0));
  }
  fs.writeFileSync(OUT, await io.writeBinary(doc));
  console.log(OUT, (fs.statSync(OUT).size / 1048576).toFixed(2) + " MB, Black Mirror");
}
