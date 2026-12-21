// Whirlpool 22367: Protton NXT 250 L 2 star frost-free three-door in Alpha Steel, with Athena Steel (22364) and Gravity Black
// (22368) as colours of the same body (energy label model NDT3D25026FTE). Freezer on top, fridge in the middle (both hinged
// on the right, side pocket handles), a 34 L vegetable drawer at the bottom that pulls straight out.
// Built to Whirlpool India's published size, 560 W x 1743 H x 520 D mm (spec table and dimension pictures agree; its angled
// pictures read deeper, NOTES.md), and to its own photos of this code: the straight front (the doors, the glass panel, the
// fridge door's cap, the drawer's cap and handle trough, the feet), the 3/4 views (side pocket handles, dark sides) and the
// open photo (the inside). Whirlpool's renders draw the body 2.5% taller than published, so heights are read off them as a
// fraction of the body and laid on the published 1743 mm.
// Whirlpool publishes no manual, rear photo, door swing or inside depth for this model: the back is plain, every inside depth
// and the doors' 120 degrees are ESTIMATED. Parts: freezer door, fridge door, the EVERYDAY FRESH shelf with its food (trays),
// the vegetable drawer.
// usage: node make_whirlpool_22367.mjs <entry .json, never products.json> <tex dir> <out.glb>
import fs from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsVariants } from "@gltf-transform/extensions";
import { LGStock } from "./stock_lg.mjs";
import { THREE, mat, mesh, box, faced, group, flipV, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "whirlpool-22367";
const T = `${TEX}/whirlpool_22367`;
const T43 = `${TEX}/whirlpool_22343`;                // the shared inside prints (the same words on the same racks)

// ── size (metres): Whirlpool's 560 x 1743 x 520 mm ──
const W = 0.56, H = 1.743, D = 0.52;
const doorT = 0.045, Dc = D - doorT;                  // door thickness ESTIMATED (3/4 views)
const zBack = -D / 2, zFront = zBack + Dc;
const wall = 0.043, backT = 0.04;                     // side walls (open photo: 473 mm between them), the back ESTIMATED
// heights on Whirlpool's straight front (floor row 1168, top row 47: 1.5549 mm per px on the published height)
const cabTop = H - 0.012;
const yFreezer = 1.266;                               // freezer door, 1266-1743 mm
const frBot = 0.412, frTop = 1.259;                   // fridge door 412-1259 mm, its top 28 mm the cap
const capH = 0.028;
const dBot = 0.039, dTop = 0.406, capD = 0.031;       // the drawer front 39-406 mm, its top 31 mm the cap
const base = 0.039;                                   // the cabinet's underside, at the doors' bottom edge (feet 39 mm)
// inside heights, ESTIMATED from the open photo (floor row 1173, top row 80: 1.5947 mm per px)
const floorTop = 0.05;
const mulBot = 1.229, mulTop = 1.303;                 // the mullion: fridge ceiling, freezer floor
const fzTop = 1.697;                                  // freezer ceiling
const fzShelfTop = 1.532;
const s1 = 1.117, s2 = 0.964, s3 = 0.811, s4 = 0.689; // EVERYDAY FRESH, shelf 2, 3, 4: glass tops
const coverTop = 0.455;                               // the plate over the vegetable drawer
const vbBottom = 0.058, vbTop = 0.40;                 // the drawer's box
// door bins: floor above the door's bottom edge, end-wall height, depth out from the liner (ESTIMATED, open photos)
const BINS = {
  FridgeDoor: [
    { f: 0.04, h: 0.13, d: 0.095, print: "bigbottle", pw: 0.124 },
    { f: 0.437, h: 0.06, d: 0.09, print: "easy", pw: 0.08 },
    { f: 0.678, h: 0.06, d: 0.09, print: "easy", pw: 0.08, eggs: true },
  ],
  FreezerDoor: [{ f: 0.07, h: 0.07, d: 0.065, print: "frozen", pw: 0.08 }, { f: 0.27, h: 0.07, d: 0.065, print: "frozen", pw: 0.08 }],
};
const linerFace = 0.016;
const reach = (name) => Math.max(...BINS[name].map((b) => b.d)) + linerFace;
const frontFridge = zFront - reach("FridgeDoor") - 0.01;
const frontFreezer = zFront - reach("FreezerDoor") - 0.01;

// ── the three colours Whirlpool sells this body in (one spec table, one BEE label), Alpha Steel (the master's) first ──
const FINISHES = [
  { name: "Alpha Steel", tex: "", side: "", edge: 0xa4a6aa, top: 0x515256, grain: "hairline" },
  { name: "Athena Steel", tex: "_at", side: "_at", edge: 0xb4b6bb, top: 0x5f6065, grain: "hairline" },
  { name: "Gravity Black", tex: "_gb", side: "_gb", edge: 0x3e4045, top: 0x323336, grain: "hairline_soft", coat: [0.1, 0.5], rough: 0.62 },
];

// ── materials ──
const steelFz = mat("DoorFreezer", 0xffffff, { metal: 0.38, rough: 0.5 });
const steelFr = mat("DoorFridge", 0xffffff, { metal: 0.38, rough: 0.5 });
const steelDr = mat("DoorDrawer", 0xffffff, { metal: 0.38, rough: 0.5 });
const doorEdge = mat("DoorEdge", 0xa4a6aa, { metal: 0.38, rough: 0.5 });
const sideL = mat("SideSteelL", 0xffffff, { metal: 0.38, rough: 0.5 });
const sideR = mat("SideSteelR", 0xffffff, { metal: 0.38, rough: 0.5 });
const topPaint = mat("TopPaint", 0x515256, { metal: 0.15, rough: 0.7 });
const backPaint = mat("BackPaint", 0x4b4c50, { metal: 0.1, rough: 0.75 });
const frame = mat("FrontFrame", 0x2a2b2e, { rough: 0.6 });
const panelM = mat("TouchPanel", 0xffffff, { metal: 0.7, rough: 0.22 });
const capF = mat("FridgeCap", 0xffffff, { metal: 0.4, rough: 0.35 });
const capDr = mat("DrawerCap", 0xffffff, { metal: 0.4, rough: 0.35 });
const pocket = mat("PocketHandle", 0x111214, { rough: 0.7 });
const liner = mat("Liner", 0xf1f3f5, { rough: 0.6 });
const linerDk = mat("LinerGrey", 0xdde1e5, { rough: 0.62 });
const gasket = mat("Gasket", 0x6c7176, { rough: 0.85 });
const baseDark = mat("BaseDark", 0x1b1c1f, { rough: 0.8 });
const glass = mat("TemperedGlass", 0xa9cdd6, { rough: 0.05, opacity: 0.55, side: THREE.DoubleSide });
const glassEdge = mat("ShelfSide", 0xe8eaec, { rough: 0.45 });
const chrome = mat("ChromeTrim", 0xc4c7cb, { metal: 1, rough: 0.2 });
const clear = mat("ClearPlastic", 0xc3d0da, { rough: 0.12, opacity: 0.5, side: THREE.DoubleSide });
const clearLite = mat("ClearPlasticLight", 0xdfe7ee, { rough: 0.12, opacity: 0.26, side: THREE.DoubleSide });
const frosted = mat("Frosted", 0xe6edf1, { rough: 0.45, opacity: 0.78 });
const white = mat("WhitePlastic", 0xf6f7f8, { rough: 0.45 });
const vent = mat("Vent", 0x2a2c30, { rough: 0.7 });
const knobM = mat("Knob", 0xe9ebee, { rough: 0.4 });
const footM = mat("Foot", 0x131416, { rough: 0.7 });
const hingeM = mat("Hinge", 0xc9ccd0, { metal: 0.9, rough: 0.3 });
// prints: name -> [file, width m]; the aspect is read from the PNG
const PRINTS = {
  everyday: [`${T43}/print_everyday.png`, 0.124], arctic: [`${T43}/print_arctic.png`, 0.056], frozen: [`${T43}/print_frozen.png`, 0.08],
  easy: [`${T43}/print_easy.png`, 0.08], bigbottle: [`${T43}/print_bigbottle.png`, 0.124],
  freshflow: [`${T}/print_freshflow.png`, 0.075], coolctl: [`${T}/print_coolctl.png`, 0.0117], dialfz: [`${T}/print_dialfz.png`, 0.09],
};
const pngAspect = (f) => { const b = fs.readFileSync(f); return b.readUInt32BE(16) / b.readUInt32BE(20); };
const PR = {}, printAspect = {};
for (const [k, [f]] of Object.entries(PRINTS)) { PR[k] = mat("Print_" + k, 0xffffff, { rough: 0.5, opacity: 0.999 }); printAspect[k] = pngAspect(f); }

const root = group("Whirlpool22367");
const cab = group("Cabinet");
root.add(cab);
const plane = (name, w, h, m, x, y, z) => mesh(name, flipV(new THREE.PlaneGeometry(w, h)), m, x, y, z);
const print = (name, key, w, x, y, z, back = false) => { const p = plane(name, w, w / printAspect[key], PR[key], x, y, z); if (back) p.rotation.y = Math.PI; return p; };
const cyl = (name, rt, rb, h, m, x, y, z, seg = 16) => mesh(name, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);

// ── cabinet: dark grey painted steel outside, white inside ──
const shellH = cabTop - base, shellMid = base + shellH / 2, zMid = zBack + Dc / 2;
cab.add(faced("SideLeft", wall, shellH, Dc, [liner, sideL, topPaint, baseDark, frame, backPaint], -W / 2 + wall / 2, shellMid, zMid));
cab.add(faced("SideRight", wall, shellH, Dc, [sideR, liner, topPaint, baseDark, frame, backPaint], W / 2 - wall / 2, shellMid, zMid));
cab.add(faced("Top", W - 2 * wall, cabTop - fzTop, Dc, [liner, liner, topPaint, liner, frame, backPaint], 0, (cabTop + fzTop) / 2, zMid));
cab.add(faced("Base", W - 2 * wall, floorTop - base, Dc, [liner, liner, liner, baseDark, frame, backPaint], 0, base + (floorTop - base) / 2, zMid));
cab.add(faced("BackWall", W - 2 * wall, fzTop - floorTop, backT, [liner, liner, liner, liner, liner, backPaint], 0, (fzTop + floorTop) / 2, zBack + backT / 2));
cab.add(faced("Divider", W - 2 * wall, mulTop - mulBot, Dc - backT, [liner, liner, liner, liner, frame, liner], 0, (mulBot + mulTop) / 2, zMid + backT / 2));
// the back: plain; Whirlpool publishes no rear photo or manual for this model (no cord, plug, compressor bay or plate modelled)
// feet: front pair 36 mm in from each side (front photo, 25 mm across, 39 mm tall); the rear pair is ESTIMATED
for (const sx of [-1, 1]) {
  cab.add(cyl("FootFront", 0.0125, 0.014, base, footM, sx * (W / 2 - 0.036), base / 2, zFront - 0.04));
  cab.add(cyl("FootRear", 0.0125, 0.014, base, footM, sx * (W / 2 - 0.04), base / 2, zBack + 0.05));
}
// hinges on the right: the bottom bracket between the fridge door and the drawer, the middle hinge in the freezer/fridge gap, the top cover
cab.add(box("HingeBottom", 0.03, 0.004, 0.05, hingeM, W / 2 - 0.022, 0.409, zFront + 0.012));
cab.add(box("HingeMid", 0.028, yFreezer - frTop - 0.001, 0.036, hingeM, W / 2 - 0.02, (yFreezer + frTop) / 2, zFront + 0.009));
cab.add(box("HingeCoverTop", 0.07, H - cabTop - 0.001, 0.06, topPaint, W / 2 - 0.04, cabTop + (H - cabTop - 0.001) / 2, zFront - 0.031));

// ── inside ──
const inW = W - 2 * wall;
const zIn = zBack + backT;
const rails = (name, yTop, z0, z1) => { for (const sx of [-1, 1]) cab.add(box(name, 0.01, 0.012, z1 - z0, linerDk, sx * (inW / 2 - 0.005), yTop - 0.012, (z0 + z1) / 2)); };
// the freezer: the duct across its lower back (three vent slots along its top), two slots high on the back wall, the dial
// with its scale, the shelf, and the ARCTIC FRESH ice bank on the shelf at the left
const ductD = 0.03, ductTop = 1.452, zDuctFz = zIn + ductD;
cab.add(box("FreezerDuct", inW - 0.04, ductTop - mulTop, ductD, liner, 0, (ductTop + mulTop) / 2, zIn + ductD / 2));
for (const x of [-0.12, 0, 0.12]) cab.add(box("FreezerVent", 0.09, 0.008, 0.004, vent, x, ductTop - 0.012, zDuctFz + 0.0015));
for (const x of [0.07, 0.17]) cab.add(box("FreezerCeilVent", 0.06, 0.008, 0.004, vent, x, 1.612, zIn + 0.0015));
cab.add(cyl("FreezerDial", 0.018, 0.018, 0.012, knobM, 0, 1.363, zDuctFz + 0.006).rotateX(Math.PI / 2));
cab.add(print("PrintDialFz", "dialfz", 0.09, 0, 1.363 + 0.019 + 0.0035, zDuctFz + 0.0008));
{
  const z0 = zIn + 0.002, z1 = frontFreezer, w = inW - 0.012;
  cab.add(box("FreezerShelf", w, 0.006, z1 - 0.01 - z0, glass, 0, fzShelfTop - 0.003, (z0 + z1 - 0.01) / 2));
  cab.add(box("FreezerShelfTrim", w, 0.012, 0.01, white, 0, fzShelfTop - 0.006, z1 - 0.005));
  rails("FreezerShelfRail", fzShelfTop - 0.006, zIn, z1 - 0.01);
}
// the ice bank: a white lid over a clear box, 163 mm wide and 95 mm tall (open photo); its depth is ESTIMATED
const ibW = 0.163, ibH = 0.095, ibD = 0.2, ibX = -inW / 2 + 0.008 + ibW / 2, ibZ1 = frontFreezer - 0.012, ibZ0 = ibZ1 - ibD;
{
  const g = group("IceBank", ibX, fzShelfTop, 0), lid = 0.035, bh = ibH - lid, bz = (ibZ0 + ibZ1) / 2;
  g.add(box("IceBankFloor", ibW - 0.01, 0.004, ibD - 0.01, clear, 0, 0.002, bz));
  for (const sx of [-1, 1]) g.add(box("IceBankSide", 0.004, bh, ibD - 0.01, clear, sx * (ibW / 2 - 0.007), bh / 2, bz));
  g.add(box("IceBankFront", ibW - 0.014, bh, 0.004, clearLite, 0, bh / 2, ibZ1 - 0.007));
  g.add(box("IceBankBack", ibW - 0.014, bh, 0.004, clear, 0, bh / 2, ibZ0 + 0.007));
  g.add(box("IceBankLid", ibW, lid, ibD, white, 0, bh + lid / 2, bz));
  g.add(print("PrintArctic", "arctic", 0.056, 0, bh * 0.5, ibZ1 - 0.0045));
  cab.add(g);
}

// the fridge: the light housing hugging the ceiling (two dark windows), the air tower under it with its slots, the
// COOLING CONTROL knob, the square on the tower, and the FRESH FLOW print at the foot of the back wall
const twW = 0.2, twTop = 1.12, twBot = coverTop, zTw = zIn + 0.015;
cab.add(box("LightHousing", twW, mulBot - twTop - 0.004, 0.05, liner, 0, (mulBot - 0.004 + twTop) / 2, zIn + 0.025));
for (const sx of [-1, 1]) cab.add(box("HousingWindow", 0.013, 0.013, 0.002, vent, sx * 0.055, 1.17, zIn + 0.051));
cab.add(box("AirTower", twW, twTop - twBot, 0.015, liner, 0, (twTop + twBot) / 2, zIn + 0.0075));
for (const y of [0.93, 0.77]) for (const sx of [-1, 1]) cab.add(box("TowerVent", 0.035, 0.006, 0.003, vent, sx * 0.055, y, zTw + 0.0015));
cab.add(cyl("CoolingKnob", 0.016, 0.016, 0.012, knobM, 0, 1.036, zTw + 0.006).rotateX(Math.PI / 2));
cab.add(print("PrintCooling", "coolctl", 0.0117, 0, 1.0, zTw + 0.0008));
cab.add(box("TowerSquare", 0.05, 0.05, 0.003, linerDk, 0, 0.70, zTw + 0.0015));
cab.add(print("PrintFreshFlow", "freshflow", 0.075, 0, 0.482, zIn + 0.0007));

// what comes out (FridgeTrays): the EVERYDAY FRESH shelf with its food
const trays = group("FridgeTrays");
cab.add(trays);
function glassShelf(parent, name, yTop, trimH, label) {
  const z0 = zTw + 0.002, z1 = frontFridge, w = inW - 0.014;
  parent.add(box(name, w, 0.006, z1 - 0.01 - z0, glass, 0, yTop - 0.003, (z0 + z1 - 0.01) / 2));
  for (const sx of [-1, 1]) parent.add(box(name + "Side", 0.008, 0.014, z1 - z0, glassEdge, sx * (w / 2 - 0.004), yTop - 0.007, (z0 + z1) / 2));
  parent.add(box(name + "Trim", w, trimH, 0.01, chrome, 0, yTop - trimH / 2 + 0.002, z1 - 0.005));
  if (label) parent.add(print("PrintEveryday", "everyday", 0.124, 0, yTop - trimH / 2 + 0.002, z1 + 0.0007));
  rails(name + "Rail", yTop - 0.006, zIn, z1 - 0.01);
}
glassShelf(trays, "Shelf1", s1, 0.026, true);
glassShelf(cab, "Shelf2", s2, 0.012, false);
glassShelf(cab, "Shelf3", s3, 0.012, false);
glassShelf(cab, "Shelf4", s4, 0.012, false);
// the plate over the vegetable drawer (fixed): frosted, with its front lip
{
  const z0 = zTw + 0.002, z1 = frontFridge, w = inW - 0.014;
  cab.add(box("DrawerCover", w, 0.006, z1 - 0.012 - z0, frosted, 0, coverTop - 0.003, (z0 + z1 - 0.012) / 2));
  cab.add(box("DrawerCoverFront", w, 0.016, 0.012, white, 0, coverTop - 0.008, z1 - 0.006));
  rails("DrawerCoverRail", coverTop - 0.006, zIn, z1 - 0.01);
}
// behind the drawer: the bay's back (the compressor side), so an open drawer shows a wall and not the outside
const vbZ0 = -0.10, vbZ1 = zFront - 0.002;
cab.add(box("DrawerBayBack", inW, coverTop - 0.006 - floorTop, vbZ0 - 0.005 - zIn, liner, 0, (coverTop - 0.006 + floorTop) / 2, (zIn + vbZ0 - 0.005) / 2));

// the vegetable drawer (VegDrawer; FzBox* are the names qa_bounds reads): box walls in clear plastic and the front, a steel
// panel with its cap and the handle trough painted on it
const pw = W - 0.002, bw = pw - 0.1;
const drawer = group("VegDrawer");
root.add(drawer);
{
  const vbW = inW - 0.016, vbD = vbZ1 - vbZ0, vbZc = (vbZ0 + vbZ1) / 2, hh = vbTop - vbBottom;
  drawer.add(box("FzBoxFloor", vbW, 0.004, vbD, clear, 0, vbBottom + 0.002, vbZc));
  drawer.add(box("FzBoxBack", vbW, hh, 0.004, clear, 0, vbBottom + hh / 2, vbZ0 + 0.002));
  drawer.add(box("FzBoxL", 0.004, hh, vbD, clear, -vbW / 2 + 0.002, vbBottom + hh / 2, vbZc));
  drawer.add(box("FzBoxR", 0.004, hh, vbD, clear, vbW / 2 - 0.002, vbBottom + hh / 2, vbZc));
  drawer.add(box("FzBoxFront", vbW, hh - 0.012, 0.004, clearLite, 0, vbBottom + (hh - 0.012) / 2, vbZ1 - 0.002));
  drawer.add(box("FzBoxRim", vbW + 0.006, 0.012, 0.008, frosted, 0, vbTop - 0.006, vbZ1 - 0.002));
  const lowH = dTop - dBot - capD;
  drawer.add(mesh("DrawerPanel", flipV(new THREE.BoxGeometry(pw, lowH, doorT)), [doorEdge, doorEdge, doorEdge, doorEdge, steelDr, liner], 0, dBot + lowH / 2, zFront + doorT / 2));
  drawer.add(mesh("DrawerCapBand", flipV(new THREE.BoxGeometry(pw, capD, doorT)), [doorEdge, doorEdge, doorEdge, doorEdge, capDr, liner], 0, dBot + lowH + capD / 2, zFront + doorT / 2));
  drawer.add(box("DrawerGasket", pw - 0.02, 0.014, 0.004, gasket, 0, dBot + lowH + capD / 2, zFront - 0.002));
}

// ── groceries (stock_lg.mjs, food.mjs) ──
const stock = LGStock({ T3: `${TEX}/lg_glt3426`, TF: `${TEX}/food`, BR: `${TEX}/brands`, BRT: `${TEX}/brands/small` });
const vbFloor = vbBottom + 0.004;
const vbWin = inW - 0.016;
stock.shelves(trays, {
  zIn1: zIn, inW, inD: frontFridge - zIn, s1: s1 - 0.0025, s2: s2 - 0.0025, s3: s3 - 0.0025, fz: vbFloor, fit: true,
  vz0: vbZ0 + 0.02, vk: 0.7,
  shelfB: { hw: inW / 2 - 0.03, z0: zTw + 0.02, z1: frontFridge - 0.015 },
  drawerB: { hw: vbWin / 2 - 0.014, z0: vbZ0 + 0.02, z1: vbZ1 - 0.008, y0: vbFloor },
  drawerCeil: coverTop - 0.012 - vbFloor,
});
for (const n of ["Shelf2Stock", "Shelf3Stock"]) { const g = trays.getObjectByName(n); trays.remove(g); cab.add(g); }
{ const g = trays.getObjectByName("FreshZoneStock"); trays.remove(g); g.name = "DrawerStock"; drawer.add(g); }
stock.freezer(cab, { fit: true, zIn1: zIn, floor: mulTop, top: fzShelfTop + 0.0005, box: { hw: inW / 2 - 0.03, z0: zDuctFz + 0.02, z1: frontFreezer - 0.02 } });

root.updateMatrixWorld(true);
const bbox = (o) => new THREE.Box3().setFromObject(o);
function row(items, x0, x1, z0) {
  const bs = items.map(bbox), w = bs.reduce((s, b) => s + b.max.x - b.min.x, 0), gap = (x1 - x0 - w) / (items.length + 1);
  if (gap < 0.006) console.warn(`row: ${items.map((o) => o.name)} leave ${(gap * 1000).toFixed(0)} mm between them`);
  let x = x0 + gap, dep = 0;
  items.forEach((o, i) => { const b = bs[i]; o.position.x += x - b.min.x; o.position.z += z0 - b.min.z; x += b.max.x - b.min.x + gap; dep = Math.max(dep, b.max.z - b.min.z); });
  return dep;
}
const kids = (g, name) => g.children.filter((o) => o.name === name);
const drop = (...os) => os.forEach((o) => o && o.parent && o.parent.remove(o));
// this cabinet is only 0.52 m deep, so each shelf is about 0.26 m deep: lay a shelf's items in rows across it, in the order
// given, and leave out what no longer fits in depth (reported)
function pack(items, hw, z0, zMax, gapZ = 0.012) {
  root.updateMatrixWorld(true);
  const bs = new Map(items.map((o) => [o, bbox(o)]));
  const w = (o) => bs.get(o).max.x - bs.get(o).min.x, dp = (o) => bs.get(o).max.z - bs.get(o).min.z;
  const rows = [[]];
  let rw = 0;
  for (const o of items) {
    if (rows.at(-1).length && rw + w(o) + 0.01 > 2 * hw) { rows.push([]); rw = 0; }
    rows.at(-1).push(o); rw += w(o) + 0.01;
  }
  let z = z0;
  for (const r of rows) {
    const dep = Math.max(...r.map(dp));
    if (z + dep > zMax) { console.warn(`pack: no room for ${r.map((o) => o.name)} (${((z + dep - zMax) * 1000).toFixed(0)} mm too deep)`); drop(...r); continue; }
    row(r, -hw, hw, z);
    z += dep + gapZ;
  }
}
{
  const g = cab.getObjectByName("Shelf2Stock"), hw = inW / 2 - 0.03, z0 = zTw + 0.02, zMax = frontFridge - 0.015;
  drop(g.getObjectByName("RnrBiryani"));
  pack(["CoconutHalf", "WatermelonHalf", "NandhanaPalace", "NandhanaPalace2"].map((n) => g.getObjectByName(n)).filter(Boolean), hw, z0, zMax);
}
{
  const g = cab.getObjectByName("Shelf3Stock"), hw = inW / 2 - 0.03, z0 = zTw + 0.02, zMax = frontFridge - 0.015;
  const [a0, a1, a2] = kids(g, "Apple"), [o0] = kids(g, "Orange"), [, l1] = kids(g, "Lemon");
  pack([g.getObjectByName("Bananas"), g.getObjectByName("Grapes"), l1, a0, a1, o0, a2].filter(Boolean), hw, z0, zMax);
  g.children.slice().forEach((o) => { if (o.isObject3D && ![a0, a1, a2, o0, l1, g.getObjectByName("Bananas"), g.getObjectByName("Grapes")].includes(o)) drop(o); });
}
{
  const g = trays.getObjectByName("Shelf1Stock"), hw = inW / 2 - 0.03, zMax = frontFridge - 0.015;
  drop(g.getObjectByName("Tiffin"), g.getObjectByName("IdBatterPouch1"), g.getObjectByName("MastiButtermilk"), g.getObjectByName("RnrBiryaniBox"));
  stock.fresh0(trays, { y: s1, z: 0 });
  root.updateMatrixWorld(true);
  const f = trays.getObjectByName("F0Stock"), [c0, c1] = kids(f, "AmulMastiCup");
  f.name = "FreshZoneStock";                         // the EVERYDAY FRESH shelf: its food moves out with the trays
  drop(f.getObjectByName("AmulButter2"), f.getObjectByName("AmulCheese"), kids(f, "AmulMastiCup")[2]);
  pack([f.getObjectByName("AmulButter1"), c0, c1, ...g.children.filter((o) => o.isObject3D)].filter(Boolean), hw, zIn + 0.06, zMax);
  console.log("shelf1 leftover:", g.children.map((o) => o.name).join(","));
}
{ // the frozen packs on the freezer shelf: one pile to the right of the ice bank
  const g = cab.getObjectByName("OnFreezerShelf");
  const fz = drawer.getObjectByName("DrawerStock");
  for (const n of ["Drumstick", "Potato", "Tomato", "LadiesFinger", "GreenChilli"]) drop(...kids(fz, n));
  { // the drawer is shallow, so more onions rest on its floor at the right, where the heap was left out
    const on = kids(fz, "Onion")[0];
    [[0.125, 0.16], [0.182, 0.065], [0.182, -0.04]].forEach(([x, z], i) => { const o = on.clone(); o.position.set(x, on.position.y, z); o.rotation.y = 0.7 * (i + 1); fz.add(o); });
  }
  drop(...kids(cab.getObjectByName("FreezerStock"), "ViswasParotta"), ...kids(cab.getObjectByName("FreezerStock"), "NityaParotta"));
  const pile = ["ViswasParotta2", "AmulPaneer", "FreshoGreenPeas2"].map((n) => g.getObjectByName(n));
  const x0 = ibX + ibW / 2 + 0.015, x1 = inW / 2 - 0.02, xm = (x0 + x1) / 2, zb = zIn + 0.03;
  let top = null;
  pile.forEach((o, i) => {
    const b = bbox(o);
    o.position.x += xm + [0, 0.008, -0.006][i] - (b.min.x + b.max.x) / 2;
    o.position.z += zb + [0, 0.01, 0.004][i] - b.min.z;
    if (top != null) o.position.y += top - b.min.y;
    top = (top ?? b.min.y) + (b.max.y - b.min.y);
  });
}

// ── doors: hinged on the right, the fronts in each colour ──
const inside = (dep) => [-pw / 2 - bw / 2 + 0.004, -pw / 2 + bw / 2 - 0.004, -(linerFace + dep / 2)];
const EGGS = [0, 1, 2, 3, 4, 5].map((i) => -pw / 2 - bw / 2 + 0.004 + 0.03 + i * 0.045);
function doorInside(pivot, name, h) {
  pivot.add(box(name + "GasketT", pw - 0.02, 0.014, 0.014, gasket, -pw / 2, h - 0.012, -0.007));
  pivot.add(box(name + "GasketB", pw - 0.02, 0.014, 0.014, gasket, -pw / 2, 0.012, -0.007));
  pivot.add(box(name + "GasketL", 0.014, h - 0.02, 0.014, gasket, -pw + 0.012, h / 2, -0.007));
  pivot.add(box(name + "GasketR", 0.014, h - 0.02, 0.014, gasket, -0.012, h / 2, -0.007));
  pivot.add(box(name + "Liner", pw - 0.05, h - 0.05, 0.012, liner, -pw / 2, h / 2, -0.01));
  BINS[name].forEach((b, i) => {
    const zc = -linerFace - b.d / 2, zl = -linerFace - b.d;
    pivot.add(box(`${name}Bin${i}Floor`, bw, 0.004, b.d, clear, -pw / 2, b.f + 0.002, zc));
    pivot.add(box(`${name}Bin${i}Lip`, bw, b.h * 0.8, 0.004, clear, -pw / 2, b.f + b.h * 0.4, zl + 0.002));
    pivot.add(box(`${name}Bin${i}Rim`, bw, 0.007, 0.005, frosted, -pw / 2, b.f + b.h * 0.8 - 0.0035, zl + 0.0025));
    for (const sx of [-1, 1]) pivot.add(box(`${name}Bin${i}End`, 0.004, b.h, b.d, clear, -pw / 2 + sx * (bw / 2 - 0.002), b.f + b.h / 2, zc));
    pivot.add(print(`${name}Bin${i}Print`, b.print, b.pw, -pw / 2, b.f + b.h * 0.4, zl - 0.0007, true));
    if (b.eggs) for (const x of EGGS) { const c = mesh("EggCup", new THREE.SphereGeometry(0.02, 12, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), clear, x, b.f, zc); c.scale.y = 0.7; pivot.add(c); }
  });
}
// a side pocket handle: the dark slot in the door's left edge (3/4 views; its height read as a share of each door)
const pocketSlot = (pivot, name, y0, y1) => pivot.add(box(name, 0.004, y1 - y0, 0.012, pocket, -pw + 0.0015, (y0 + y1) / 2, doorT * 0.55));
// the glass panel: 95.2 x 227 mm from the freezer door's top edge down, centred, bottom corners r 3.5 mm
function panelPlane(w, h, r) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, h / 2); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2);
  const g = new THREE.ShapeGeometry(s, 6), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, (h / 2 - p.getY(i)) / h);
  return g;
}
const freezerDoor = group("FreezerDoor", W / 2, yFreezer, zFront);
{
  const h = H - yFreezer;
  freezerDoor.add(mesh("FreezerPanel", flipV(new THREE.BoxGeometry(pw, h, doorT)), [doorEdge, doorEdge, doorEdge, doorEdge, steelFz, liner], -pw / 2, h / 2, doorT / 2));
  freezerDoor.add(mesh("TouchPanelGlass", panelPlane(0.0952, 0.227, 0.0035), panelM, -pw / 2, h - 0.1135, doorT + 0.0007));
  pocketSlot(freezerDoor, "PocketHandleFreezer", 1.298 - yFreezer, 1.495 - yFreezer);
  doorInside(freezerDoor, "FreezerDoor", h);
}
const fridgeDoor = group("FridgeDoor", W / 2, frBot, zFront);
{
  const h = frTop - frBot, lowH = h - capH;
  fridgeDoor.add(mesh("FridgePanel", flipV(new THREE.BoxGeometry(pw, lowH, doorT)), [doorEdge, doorEdge, doorEdge, doorEdge, steelFr, liner], -pw / 2, lowH / 2, doorT / 2));
  fridgeDoor.add(mesh("FridgeCapBand", flipV(new THREE.BoxGeometry(pw, capH, doorT)), [doorEdge, doorEdge, doorEdge, doorEdge, capF, liner], -pw / 2, lowH + capH / 2, doorT / 2));
  pocketSlot(fridgeDoor, "PocketHandleFridge", 1.022 - frBot, 1.221 - frBot);
  doorInside(fridgeDoor, "FridgeDoor", h);
}
{ // what sits in the door bins, so it swings out with the door
  const F = BINS.FridgeDoor, Z = BINS.FreezerDoor;
  stock.doorFridge(fridgeDoor, { fit: true, eggY: F[2].f, eggX: EGGS, eggDY: 0, eggTurn: Math.PI / 2, jarY: F[1].f, botY: F[0].f, canY: null, deps: { egg: F[2].d, jar: F[1].d, bottle: F[0].d }, inside });
  stock.doorFreezer(freezerDoor, { fit: true, b1: Z[1].f, b2: Z[0].f, dep: Math.min(Z[0].d, Z[1].d), inside });
}
root.add(freezerDoor, fridgeDoor);

const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
{ // the cauliflower's tilted leaves: bake their tilt into their geometry so qa_fit measures the real extent
  for (const host of [trays, drawer]) host.traverse((c) => {
    if (c.name !== "Cauliflower") return;
    for (const m of c.children) if (m.isMesh && (m.rotation.x || m.rotation.z)) {
      m.updateMatrix(); m.geometry = m.geometry.clone().applyMatrix4(m.matrix);
      m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
    }
  });
}
fs.mkdirSync(OUT.replace(/\/[^/]*$/, ""), { recursive: true });
const used = new Set();
root.traverse((o) => o.material && [].concat(o.material).forEach((m) => used.add(m.name)));
const only = (t) => Object.fromEntries(Object.entries(t).filter(([k]) => used.has(k)));
await exportGLB(root, clips, OUT, only({
  DoorFreezer: `${T}/door_freezer.jpg`,
  DoorFridge: `${T}/door_fridge.jpg`,
  DoorDrawer: `${T}/door_drawer.jpg`,
  SideSteelL: `${T}/side_l.jpg`,
  SideSteelR: `${T}/side_r.jpg`,
  TouchPanel: `${T}/panel.jpg`,
  FridgeCap: `${T}/cap_fridge.jpg`,
  DrawerCap: `${T}/cap_drawer.jpg`,
  ...Object.fromEntries(Object.entries(PRINTS).map(([k, [f]]) => ["Print_" + k, f])),
  ...stock.textures(),
}), { dir: `${TEX}/grain`, materials: {
  DoorFreezer: { type: "hairline", dir: "h", clearcoat: [0.6, 0.3] },
  DoorFridge: { type: "hairline", dir: "h", clearcoat: [0.6, 0.3] },
  DoorDrawer: { type: "hairline", dir: "h", clearcoat: [0.6, 0.3] },
  DoorEdge: { type: "hairline_soft", dir: "h" },
  SideSteelL: { type: "peel_soft" }, SideSteelR: { type: "peel_soft" }, TopPaint: { type: "peel_soft" }, BackPaint: { type: "peel_soft" },
} });

// ── the colours as material variants (KHR_materials_variants), Alpha Steel first ──
{
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.readBinary(new Uint8Array(fs.readFileSync(OUT)));
  const ext = doc.createExtension(KHRMaterialsVariants);
  const vs = FINISHES.map((f) => ext.createVariant(f.name));
  const lin = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  const texs = new Map();
  const tex = (file) => {
    const bytes = fs.readFileSync(file);
    const same = doc.getRoot().listTextures().find((t) => t.getImage() && Buffer.compare(Buffer.from(t.getImage()), bytes) === 0);
    if (same) return same;
    if (!texs.has(file)) texs.set(file, doc.createTexture(file.split("/").pop().replace(/\.\w+$/, "")).setImage(new Uint8Array(fs.readFileSync(file))).setMimeType(file.endsWith(".png") ? "image/png" : "image/jpeg"));
    return texs.get(file);
  };
  const mats = doc.getRoot().listMaterials(), named = (n) => mats.find((m) => m.getName() === n);
  const SET = {
    DoorFreezer: (m, f) => m.setBaseColorTexture(tex(`${T}/door_freezer${f.tex}.jpg`)),
    DoorFridge: (m, f) => m.setBaseColorTexture(tex(`${T}/door_fridge${f.tex}.jpg`)),
    DoorDrawer: (m, f) => m.setBaseColorTexture(tex(`${T}/door_drawer${f.tex}.jpg`)),
    DoorEdge: (m, f) => m.setBaseColorFactor([...lin(f.edge), 1]),
    SideSteelL: (m, f) => m.setBaseColorTexture(tex(`${T}/side_l${f.side}.jpg`)),
    SideSteelR: (m, f) => m.setBaseColorTexture(tex(`${T}/side_r${f.side}.jpg`)),
    TopPaint: (m, f) => m.setBaseColorFactor([...lin(f.top), 1]),
  };
  const GRAINED = ["DoorFreezer", "DoorFridge", "DoorDrawer"];
  const alt = {};
  for (const [name, set] of Object.entries(SET)) {
    const b = named(name);
    if (!b) throw new Error(`no material ${name}`);
    alt[name] = FINISHES.map((f, i) => {
      if (!i) return b;
      const m = b.clone().setName(`${name}${f.name.replace(/\s+/g, "")}`);
      set(m, f);
      if (GRAINED.includes(name) && f.grain !== FINISHES[0].grain) {
        m.setNormalTexture(tex(`${TEX}/grain/${f.grain}_n.jpg`)); m.getNormalTextureInfo().setTexCoord(1);
      }
      if (GRAINED.includes(name) && f.rough) m.setRoughnessFactor(f.rough);
      const coat = b.getExtension("KHR_materials_clearcoat");
      if (GRAINED.includes(name) && f.coat && coat) m.setExtension("KHR_materials_clearcoat", coat.clone().setClearcoatFactor(f.coat[0]).setClearcoatRoughnessFactor(f.coat[1]));
      return m;
    });
  }
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    const list0 = alt[p.getMaterial()?.getName()];
    if (!list0) continue;
    const list = ext.createMappingList();
    list0.forEach((mm, i) => list.addMapping(ext.createMapping().setMaterial(mm).addVariant(vs[i])));
    p.setExtension("KHR_materials_variants", list);
  }
  fs.writeFileSync(OUT, await io.writeBinary(doc));
  console.log(OUT, (fs.statSync(OUT).size / 1048576).toFixed(2) + " MB with", FINISHES.length, "colours");
}
