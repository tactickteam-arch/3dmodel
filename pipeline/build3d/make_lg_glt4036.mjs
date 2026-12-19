// LG GLT4036TVPZ.DPZZEBN, 398 L double-door refrigerator, Shiny Steel.
// Built to LG's published size, 700 W x 1760 H x 680 D mm (LG's page, "700 x 680 x 1760", and its owner's manual
// MFL72036801, type a: 700 x 1760 x 680), from LG's gallery pictures of this model (front, energy label, 3/4, open,
// stocked): freezer on top (90 L) with the touch display on its door, a spun-steel "Convertible" plate on its back wall,
// a clear shelf (LG: no tempered-glass shelf in the freezer) and the moving manual ice maker hanging under it on the left;
// fridge below (308 L) with a pull-out Fresh 0 Zone tray ("Fish & Meat"), the spun-steel Hygiene Fresh plate, the Door
// Cooling+ duct with its two round outlets on the left wall, three glass shelves (LG's specs say 2: its own open pictures
// show 3, so 3 are built) and the Fresh Zone drawer under its glass cover; 2 baskets in the freezer door (LG's specs say 1:
// its pictures show 2) and LG's "2 Full + 2 Half" in the fridge door; both doors hinged on the right; LG's horizontal
// black pocket grip across the top of the fridge door with the bright strip under it. Heights are read off LG's front
// picture (1.516 mm a pixel up) and open picture DZ-06 (1.548 mm a pixel); the private research notes give each number
// and how it was measured. LG publishes no rear picture and the manual draws no back, so the back is plain (ESTIMATED).
// The shelves, the Fresh 0 Zone tray, the drawer and its glass cover lift out, so they are one part (FridgeTrays).
// Stocked for a south Indian kitchen. usage: node make_lg_glt4036.mjs <products.json> <tex dir> <out.glb>
import fs from "node:fs";
import { THREE, mat, mesh, box, faced, group, flipV, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";
import { LGStock } from "./stock_lg.mjs";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "lg-glt4036tvpz";
const T = `${TEX}/lg_glt4036`, T3 = `${TEX}/lg_glt3426`;

// ── size (metres) ──
const W = 0.700, H = 1.760, D = 0.680;
const doorT = 0.045, Dc = D - doorT;
const zBack = -D / 2, zFront = zBack + Dc;
const wall = 0.036, feet = 0.022;
const inW = W - 2 * wall, zIn1 = zBack + 0.06, inD = zFront - zIn1;
// vertical layout on LG's front picture (floor row 1248, 1.516 mm a pixel up): the freezer door's foot 1.205; on the
// fridge door a thin lip 1.200-1.192, the black pocket grip 1.192-1.162, the bright strip 1.162-1.148, then the panel
// down to its foot 0.026. Inside on DZ-06 (cabinet top row 102, floor 1239, 1.548 mm a pixel): the freezer floor lip
// 1.276-1.263, its shelf 1.455, the fridge ceiling 1.195.
const fy0 = 1.255, fy1 = H - 0.07;           // freezer cavity floor (under its lip, 60 mm over the fridge ceiling) and ceiling
const gy0 = 0.078, gy1 = 1.195;              // fridge cavity floor and ceiling
const fzBot = 1.205;                         // freezer door bottom edge
const frTop = 1.200, frLow = 0.026;          // fridge door top (with its lip) and bottom
const bandTop = 1.192, bandBot = 1.162;      // the black pocket grip
const stripBot = 1.148;                      // the bright strip under the grip
// With the door shut its baskets reach 105 mm into the cabinet (the bottle basket), so the shelves end 1 cm short of
// them, and the drawer and the freezer shelf short of the baskets in front of them
const shelfFront = zFront - 0.115, drawerFront = zFront - 0.116, fzShelfFront = zFront - 0.09;
// heights in the fridge, measured on DZ-06 (about +-2 cm): the three glass shelves, the Fresh Zone drawer's glass cover,
// the drawer, the Fresh 0 Zone tray, the Hygiene Fresh plate
const s1 = 0.808, s2 = 0.636, s3 = 0.495, sCover = 0.395;
const fzFloor = 0.095, fzTop = 0.386, f0Floor = 1.02, hygY = 0.902;
const fzShelfY = 1.455;

// ── materials ──
const steelDoorF = mat("DoorFreezer", 0xd6d6d6, { metal: 0.38, rough: 0.5 });
const steelDoorR = mat("DoorFridge", 0xd6d6d6, { metal: 0.38, rough: 0.5 });
const sideSteel = mat("SideSteel", 0xd2d2d2, { metal: 0.38, rough: 0.5 });
const sideSteelL = mat("SideSteelL", 0xd2d2d2, { metal: 0.38, rough: 0.5 });
// the doors' edges and the cabinet front lip: the Shiny Steel grey of the door faces (162-170 on the front picture)
const steelEdge = mat("SteelEdge", 0xa4a5a7, { metal: 0.2, rough: 0.6 });
const topSteel = mat("TopSteel", 0x9c9da0, { metal: 0.15, rough: 0.7 });
const black = mat("GripBlack", 0x151516, { rough: 0.5 });
const silverLip = mat("SilverLip", 0xb4b5b7, { metal: 0.8, rough: 0.3 });
// the bright strip under the pocket grip (silver on LG's front picture and its 3/4 picture DZ-05)
const gripStrip = mat("GripStrip", 0xe2e4e7, { metal: 0.6, rough: 0.28 });
const slotBlack = mat("SlotBlack", 0x111214, { rough: 0.8 });
const labelM = mat("LabelBEE", 0xffffff, { rough: 0.5, opacity: 0.999 });
const logoM = mat("LgMark", 0xffffff, { rough: 0.5, opacity: 0.999 });
// the back: LG publishes no rear picture of this model and its manual draws none, so it is plain and dark (ESTIMATED)
const backM = mat("Back", 0x2f3033, { rough: 0.8 });
const displayM = mat("Display", 0xffffff, { rough: 0.25, opacity: 0.999 });
const liner = mat("Liner", 0xf1f3f5, { rough: 0.6 });
const linerSide = mat("LinerSide", 0xe4e8ec, { rough: 0.65 });
const linerDk = mat("LinerGrey", 0xcfd3d8, { rough: 0.6 });
const gasket = mat("Gasket", 0x6c7176, { rough: 0.85 });
const plinth = mat("Plinth", 0x1a1b1d, { rough: 0.8 });
const clear = mat("ClearPlastic", 0xc3d0da, { rough: 0.12, opacity: 0.5, side: THREE.DoubleSide });
const clearLight = mat("ClearPlasticLight", 0xdfe7ee, { rough: 0.12, opacity: 0.26, side: THREE.DoubleSide });
const clearRib = mat("ClearRib", 0xffffff, { rough: 0.3, opacity: 0.92 });
const glass = mat("TemperedGlass", 0xa9cdd6, { rough: 0.05, opacity: 0.55, side: THREE.DoubleSide });
const glassRim = mat("ShelfRim", 0xe3e7ea, { rough: 0.45 });
const edgeGreen = mat("GlassEdge", 0x7fa7b0, { rough: 0.3 });
const white = mat("WhitePlastic", 0xf6f7f8, { rough: 0.45 });
const wire = mat("WireGrey", 0x4a4d52, { metal: 0.6, rough: 0.4 });
const ice = mat("IceCube", 0xe3f4ff, { rough: 0.08, opacity: 0.72 });
const lightM = mat("Led", 0xffffff, { emissive: 0xf4f8ff, emissiveIntensity: 1.5 });
const footM = mat("Foot", 0x131416, { rough: 0.7 });
const hingeM = mat("Hinge", 0xc9ccd0, { metal: 0.9, rough: 0.3 });
const plateConv = mat("PlateConvertible", 0xffffff, { metal: 0.5, rough: 0.4 });
const plateHyg = mat("PlateHygiene", 0xffffff, { metal: 0.5, rough: 0.4 });
const greyPlastic = mat("GreyPlastic", 0xa9adb2, { rough: 0.5 });
const ventDark = mat("VentSlot", 0x6f747b, { rough: 0.7 });
const printF0 = mat("print_fresh0", 0xffffff, { rough: 0.6, opacity: 0.999 });
const printFz = mat("print_freshzone", 0xffffff, { rough: 0.6, opacity: 0.999 });
// food, kitchenware
const F = {
  egg: mat("Egg", 0xd9b98c, { rough: 0.55 }), eggCream: mat("EggCream", 0xe9d8b8, { rough: 0.55 }),
  tubWhite: mat("TubWhite", 0xf7f7f4, { rough: 0.5 }), lidBlue: mat("LidBlue", 0x2f6fb4, { rough: 0.4 }), lidWhite: mat("LidWhite", 0xe9ebee, { rough: 0.5 }),
  steel: mat("KitchenSteel", 0xc4c8cc, { metal: 0.95, rough: 0.28 }), steelDark: mat("KitchenSteelDark", 0x8e9296, { metal: 0.9, rough: 0.35 }),
  amber: mat("GlassAmber", 0xc9892b, { rough: 0.12, opacity: 0.88 }), goldLid: mat("GoldLid", 0xd1a43a, { metal: 0.8, rough: 0.3 }),
  brownGlass: mat("GlassBrown", 0x4a2a16, { rough: 0.12, opacity: 0.94 }), redGlass: mat("GlassRed", 0x992c20, { rough: 0.15, opacity: 0.92 }),
  waterBottle: mat("WaterBottle", 0xcfe9f7, { rough: 0.1, opacity: 0.55 }), waterCap: mat("WaterCap", 0x2f6fb4, { rough: 0.4 }),
  cola: mat("ColaLiquid", 0x3a1f10, { rough: 0.15, opacity: 0.93 }), colaCap: mat("ColaCap", 0xc42b22, { rough: 0.4 }),
  canRed: mat("CanRed", 0xb82a20, { metal: 0.25, rough: 0.4 }), canGreen: mat("CanGreen", 0x218a40, { metal: 0.25, rough: 0.4 }), canGold: mat("CanGold", 0xd89a1f, { metal: 0.25, rough: 0.4 }), canOrange: mat("CanOrange", 0xe07a12, { metal: 0.25, rough: 0.4 }), canBlack: mat("CanBlack", 0x1a1a1e, { metal: 0.25, rough: 0.4 }), fanta: mat("FantaLiquid", 0xe8820e, { rough: 0.15, opacity: 0.93 }), fantaCap: mat("FantaCap", 0xe07a12, { rough: 0.4 }),
  carrot: mat("Carrot", 0xe8791f, { rough: 0.55 }), drumstick: mat("Drumstick", 0x5e7f3a, { rough: 0.6 }), brinjal: mat("Brinjal", 0x4a2255, { rough: 0.3 }),
  okra: mat("LadiesFinger", 0x6aa23a, { rough: 0.55 }), tomato: mat("Tomato", 0xc9372c, { rough: 0.4 }), chilli: mat("GreenChilli", 0x3f8a2a, { rough: 0.45 }),
  leaf: mat("CurryLeaf", 0x2f7a2d, { rough: 0.6 }), coriander: mat("Coriander", 0x5aa543, { rough: 0.65 }), banana: mat("Banana", 0xe8c93a, { rough: 0.5 }),
  coconutShell: mat("CoconutShell", 0x6b4426, { rough: 0.8 }), coconutFlesh: mat("CoconutFlesh", 0xf6f3ea, { rough: 0.5 }),
  lemon: mat("Lemon", 0xe9d63a, { rough: 0.5 }), onion: mat("Onion", 0x9e4a63, { rough: 0.5 }),
  butter: mat("ButterWrap", 0xffd24a, { rough: 0.5 }), cheese: mat("CheeseBlock", 0xf1c765, { rough: 0.5 }), cupWhite: mat("CurdCup", 0xf4f6f8, { rough: 0.5 }),
  sachet: mat("MilkSachet", 0xe8f1fb, { rough: 0.35 }), sachetCurd: mat("CurdSachet", 0xd2e4f7, { rough: 0.35 }),
  coconutPack: mat("GratedCoconutPack", 0xf1f3f6, { rough: 0.4 }), icecream: mat("IceCreamTub", 0x7b4528, { rough: 0.5 }),
  meat: mat("MeatPack", 0xc94a4a, { rough: 0.4 }), soup: mat("SambarVessel", 0xb26a22, { rough: 0.45 }),
};
const labelMats = {};
const lbl = (name) => (labelMats[name] ||= mat(name, 0xffffff, { rough: 0.5 }));
const stock = LGStock({ T3, TF: `${TEX}/food`, BR: `${TEX}/brands`, BRT: `${TEX}/brands/small` });

// ── small builders ──
const cyl = (name, rt, rb, h, m, x, y, z, seg = 12) => mesh(name, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);
const sph = (name, r, m, x, y, z, sx = 1, sy = 1, sz = 1, seg = 9) => { const o = mesh(name, new THREE.SphereGeometry(r, seg, Math.max(5, Math.round(seg * 0.7))), m, x, y, z); o.scale.set(sx, sy, sz); return o; };
// a printed label wrapped round a cylinder's front (arc in radians), so it follows the curve instead of cutting through it
function band(name, r, h, arc, m, x, y, z) {
  const g = new THREE.CylinderGeometry(r + 0.0009, r + 0.0009, h, 18, 1, true, -arc / 2, arc);
  return mesh(name, flipV(g), m, x, y, z);
}
const plane = (name, w, h, m, x, y, z) => mesh(name, flipV(new THREE.PlaneGeometry(w, h)), m, x, y, z);
// a stocked tub with a printed label on its front
function tub(name, r, h, bodyM, lidM, labelName, x, y, z) {
  const g = group(name, x, y, z);
  g.add(cyl(name + "Body", r, r * 0.92, h, bodyM, 0, h / 2, 0, 14));
  g.add(cyl(name + "Lid", r * 1.03, r * 1.03, 0.012, lidM, 0, h + 0.006, 0, 14));
  if (labelName) g.add(band(name + "Label", r * 0.96, h * 0.6, 1.9, lbl(labelName), 0, h * 0.5, 0));
  return g;
}
function jar(name, r, h, glassM, lidM, labelName, x, y, z) {
  const g = group(name, x, y, z);
  g.add(cyl(name + "Glass", r, r, h, glassM, 0, h / 2, 0, 14));
  g.add(cyl(name + "Lid", r * 1.02, r * 1.02, 0.014, lidM, 0, h + 0.007, 0, 14));
  if (labelName) g.add(band(name + "Label", r, h * 0.55, 1.9, lbl(labelName), 0, h * 0.5, 0));
  return g;
}
function bottle(name, r, h, liquidM, capM, x, y, z) {
  const g = group(name, x, y, z);
  g.add(cyl(name + "Body", r, r, h * 0.7, liquidM, 0, h * 0.35, 0, 16));
  g.add(cyl(name + "Shoulder", r * 0.38, r, h * 0.18, liquidM, 0, h * 0.79, 0, 16));
  g.add(cyl(name + "Neck", r * 0.38, r * 0.38, h * 0.08, liquidM, 0, h * 0.92, 0, 12));
  g.add(cyl(name + "Cap", r * 0.42, r * 0.42, h * 0.05, capM, 0, h * 0.975, 0, 12));
  return g;
}
const can = (name, m, x, y, z) => { const g = group(name, x, y, z); g.add(cyl(name + "Body", 0.0333, 0.0333, 0.122, m, 0, 0.061, 0, 14)); g.add(cyl(name + "Top", 0.0285, 0.0333, 0.008, F.steel, 0, 0.126, 0, 14)); return g; };
// a sachet: a flat pillow of milk or curd lying down, with its printed face up
function sachet(name, m, labelName, x, y, z, rotY = 0) {
  const g = group(name, x, y, z); g.rotation.y = rotY;
  g.add(mesh(name + "Body", new THREE.BoxGeometry(0.15, 0.028, 0.105), m, 0, 0.014, 0));
  g.add(plane(name + "Label", 0.11, 0.07, lbl(labelName), 0, 0.0285, 0).rotateX(-Math.PI / 2));
  return g;
}
function egg(name, x, y, z) { const e = sph(name, 0.0215, F.egg, x, y, z, 1, 1.28, 1); return e; }
// a clear door basket, open at the top; origin at its floor, its back on the face of the door's liner (10 mm in)
function basket(name, w, dep, h, y, front = true) {
  const g = group(name, 0, y, -0.01);
  g.add(box(name + "Floor", w, 0.004, dep, clear, 0, 0.002, -dep / 2));
  g.add(box(name + "Back", w, h, 0.004, clear, 0, h / 2, -0.002));
  if (front) g.add(box(name + "Lip", w, h * 0.85, 0.004, clear, 0, h * 0.425, -dep + 0.002));
  g.add(box(name + "EndL", 0.004, h, dep, clear, -w / 2 + 0.002, h / 2, -dep / 2));
  g.add(box(name + "EndR", 0.004, h, dep, clear, w / 2 - 0.002, h / 2, -dep / 2));
  g.add(box(name + "Rim", w, 0.006, 0.006, clearRib, 0, h - 0.003, -dep + 0.003));
  return g;
}

const root = group("LGGLT4036");
const cab = group("Cabinet");
root.add(cab);

// ── cabinet shell ──
const sideH = H - feet, sideMid = feet + sideH / 2, zMid = zBack + Dc / 2;
cab.add(mesh("SideLeft", flipV(new THREE.BoxGeometry(wall, sideH, Dc)), [linerSide, sideSteelL, topSteel, plinth, sideSteelL, sideSteelL], -W / 2 + wall / 2, sideMid, zMid));
cab.add(mesh("SideRight", flipV(new THREE.BoxGeometry(wall, sideH, Dc)), [sideSteel, linerSide, topSteel, plinth, sideSteel, sideSteel], W / 2 - wall / 2, sideMid, zMid));
cab.add(faced("Top", inW, 0.045, Dc, [topSteel, topSteel, topSteel, liner, topSteel, topSteel], 0, H - 0.0225, zMid));
cab.add(faced("Divider", inW, fy0 - gy1, inD, [liner, liner, liner, liner, liner, liner], 0, (fy0 + gy1) / 2, zIn1 + inD / 2));
cab.add(faced("Base", inW, gy0 - feet, Dc, [liner, liner, liner, liner, liner, liner], 0, feet + (gy0 - feet) / 2, zMid));
cab.add(box("Kickplate", inW, 0.026, 0.012, plinth, 0, feet + 0.013, zFront - 0.006));
cab.add(faced("BackFreezer", inW, fy1 - fy0, 0.012, [linerDk, linerDk, linerDk, linerDk, linerDk, linerDk], 0, (fy0 + fy1) / 2, zIn1 + 0.006));
cab.add(faced("BackFridge", inW, gy1 - gy0, 0.012, [liner, liner, liner, liner, liner, liner], 0, (gy0 + gy1) / 2, zIn1 + 0.006));
// the back: a plain dark plate (no rear picture or drawing of this model is published)
{
  const rh = H - 0.075, ry = 0.075 + rh / 2;
  cab.add(mesh("BackPanel", flipV(new THREE.BoxGeometry(W, rh, 0.004)), [backM, backM, backM, backM, backM, backM], 0, ry, zBack + 0.002));
}
// feet: two adjustable at the front, two rollers at the back
for (const fx of [-1, 1]) {
  cab.add(cyl("FootFront", 0.016, 0.018, feet, footM, fx * (W / 2 - 0.04), feet / 2, zFront - 0.05));
  cab.add(cyl("Roller", 0.017, 0.017, 0.018, footM, fx * (W / 2 - 0.04), 0.017, zBack + 0.06).rotateZ(Math.PI / 2));
}
// hinge on the right: a bright block between the doors, and a dark cover on top
cab.add(box("HingeMid", 0.034, 0.05, 0.018, hingeM, W / 2 - 0.02, (fzBot + frTop) / 2 + 0.002, zFront + 0.006));
cab.add(box("HingeCoverTop", 0.07, 0.01, 0.045, plinth, W / 2 - 0.045, H - 0.005, zFront - 0.02));
// no power cord drawn: nothing published shows where it hangs

// ── freezer inside ──
const xL = -inW / 2, xR = inW / 2;
cab.add(box("FreezerLedL", 0.1, 0.006, 0.014, lightM, -0.1, fy1 - 0.006, zIn1 + 0.05));
cab.add(box("FreezerLedR", 0.1, 0.006, 0.014, lightM, 0.1, fy1 - 0.006, zIn1 + 0.05));
// cold-air grille across the top of the back wall (DZ-06: a band of slots about 1.61-1.63 m, 0.36 m wide), and the
// return slots at the foot of the back wall
for (let i = 0; i < 4; i++) cab.add(box("FreezerGrille", 0.36, 0.004, 0.008, linerDk, 0, 1.612 + i * 0.006, zIn1 + 0.0145));
cab.add(box("FreezerGrilleBack", 0.36, 0.026, 0.004, slotBlack, 0, 1.621, zIn1 + 0.0122));
for (let i = 0; i < 5; i++) cab.add(box("FreezerVent", 0.09, 0.004, 0.008, plinth, 0.085, fy0 + 0.014 + i * 0.012, zIn1 + 0.0145));
// the spun-steel "Convertible" plate on the back wall (DZ-06: about 168 x 76 mm, centred, its middle at 1.532 m)
cab.add(plane("PlateConvertible", 0.168, 0.076, plateConv, 0, 1.532, zIn1 + 0.0125));
// under the shelf on the right, the air guide: a grey strip over a black slot (DZ-06)
cab.add(box("AirGuide", 0.12, 0.012, 0.01, white, 0.16, fzShelfY - 0.022, zIn1 + 0.017));
cab.add(box("AirGuideSlot", 0.1, 0.008, 0.004, slotBlack, 0.16, fzShelfY - 0.036, zIn1 + 0.0142));
// the freezer shelf across the cavity, with a metal front rail: clear on LG's open pictures, and not tempered glass in LG's
// specs, so clear plastic
{
  const y = fzShelfY, g = group("FreezerShelf", 0, y, 0), bd = fzShelfFront - 0.005 - zIn1 - 0.02;
  g.add(box("FzShelfClear", inW - 0.012, 0.005, bd, clear, 0, 0, zIn1 + bd / 2 + 0.02));
  g.add(box("FzShelfRimF", inW - 0.008, 0.012, 0.01, glassRim, 0, 0.004, fzShelfFront - 0.005));
  g.add(box("FzShelfRimB", inW - 0.008, 0.01, 0.008, glassRim, 0, 0.003, zIn1 + 0.03));
  g.add(box("FzShelfRailL", 0.008, 0.012, bd, glassRim, xL + 0.01, 0.003, zIn1 + bd / 2 + 0.02));
  g.add(box("FzShelfRailR", 0.008, 0.012, bd, glassRim, xR - 0.01, 0.003, zIn1 + bd / 2 + 0.02));
  cab.add(g);
}
// the ice maker's housing: a white frame the tray and bucket slide in and out of
// its pieces are drawn at the 343 L's heights and moved up 110 mm (icDY), the shelf's own height over the 343 L's
// its face sits under the shelf's front, behind the reach of the freezer door's lower basket (1.273 m, 80 mm in)
const icX = -0.2, icW = 0.17, icZ = zFront - 0.092, icDY = 0.11;
cab.add(box("IceHousingTop", icW + 0.01, 0.006, 0.2, white, icX, 1.317 + icDY, icZ - 0.1));
cab.add(box("IceHousingSideL", 0.005, 0.14, 0.2, white, icX - icW / 2 - 0.0025, 1.247 + icDY, icZ - 0.1));
cab.add(box("IceHousingSideR", 0.005, 0.14, 0.2, white, icX + icW / 2 + 0.0025, 1.247 + icDY, icZ - 0.1));

// ── fridge inside ──
// the trays that lift out (LG's manual): Fresh 0 Zone, the three shelves and the vegetable drawer, with their food
const trays = group("FridgeTrays");
cab.add(trays);
cab.add(box("FridgeLed", 0.2, 0.006, 0.016, lightM, 0, gy1 - 0.006, zFront - 0.15));
// Fresh 0 Zone: a pull-out tray at the top, a clear box on side rails with LG's printed words on its lip
{
  const g = group("Fresh0Zone", 0, f0Floor, 0), bw = inW - 0.012, bd = 0.37, bh = 0.125, zc = zIn1 + bd / 2 + 0.012;
  g.add(box("F0Floor", bw, 0.004, bd, clear, 0, 0, zc));
  g.add(box("F0Back", bw, bh, 0.004, clearLight, 0, bh / 2, zIn1 + 0.014));
  g.add(box("F0SideL", 0.004, bh, bd, clear, -bw / 2, bh / 2, zc));
  g.add(box("F0SideR", 0.004, bh, bd, clear, bw / 2, bh / 2, zc));
  g.add(box("F0FrontLow", bw, 0.05, 0.004, clearLight, 0, 0.025, zc + bd / 2));
  g.add(box("F0FrontHigh", bw - 0.02, 0.07, 0.004, clearLight, 0, 0.09, zc + bd / 2 - 0.004));
  g.add(box("F0Rim", bw, 0.008, 0.01, clearRib, 0, bh - 0.003, zc + bd / 2 - 0.004));
  g.add(box("F0Handle", 0.18, 0.012, 0.014, clearRib, 0, 0.05, zc + bd / 2 + 0.006));
  g.add(plane("PrintFresh0", 0.17, 0.0378, printF0, 0, 0.077, zc + bd / 2 - 0.0015));
  trays.add(g);
  // butter, paneer, curd cups and a cheese block on its floor
  stock.fresh0(trays, { y: f0Floor + 0.002, z: zc + 0.03 });
}
// the spun-steel Hygiene Fresh plate on the back wall (DZ-06: about 168 x 76 mm, its middle 15 mm right of centre)
cab.add(plane("PlateHygiene", 0.168, 0.076, plateHyg, 0.015, hygY, zIn1 + 0.0125));
// the Door Cooling+ duct on the left wall (DZ-06: 0.72-0.967 m) with its two round outlets at 0.938 and 0.758 m; its place
// front to back is estimated from perspective (near the front, like the 441 L's)
const dcZ = zFront - 0.13;
cab.add(box("DoorCoolingDuct", 0.003, 0.247, 0.06, greyPlastic, xL + 0.0015, 0.8435, dcZ));
for (const sy of [0.938, 0.758]) cab.add(cyl("DoorCoolingOutlet", 0.017, 0.017, 0.0015, ventDark, xL + 0.0038, sy, dcZ, 20).rotateZ(Math.PI / 2));
// three tempered-glass shelves with white rims, and the Fresh Zone drawer
function shelf(name, y) {
  const g = group(name, 0, y, 0), bd = shelfFront - 0.0085 - zIn1 - 0.014;
  g.add(box(name + "Glass", inW - 0.01, 0.006, bd, glass, 0, 0, zIn1 + bd / 2 + 0.014));
  g.add(box(name + "Rim", inW - 0.01, 0.014, 0.012, glassRim, 0, 0.004, shelfFront - 0.0085));
  g.add(box(name + "Edge", inW - 0.01, 0.004, 0.003, edgeGreen, 0, -0.002, shelfFront - 0.0015));
  g.add(box(name + "RimBack", inW - 0.01, 0.01, 0.01, glassRim, 0, 0.002, zIn1 + 0.02));
  g.add(box(name + "RailL", 0.01, 0.014, bd, glassRim, xL + 0.012, 0, zIn1 + bd / 2 + 0.014));
  g.add(box(name + "RailR", 0.01, 0.014, bd, glassRim, xR - 0.012, 0, zIn1 + bd / 2 + 0.014));
  trays.add(g);
}
shelf("Shelf1", s1);
shelf("Shelf2", s2);
shelf("Shelf3", s3);
// Fresh Zone: a glass cover over a big clear drawer with LG's printed words on its front (both lift out)
const fzD = drawerFront - zIn1 - 0.016, fzW = inW - 0.02, fzC = zIn1 + fzD / 2 + 0.016;
{
  const g = group("FreshZoneCover", 0, 0, 0), bd = fzD;
  g.add(box("FzGlassCover", inW - 0.01, 0.006, bd, glass, 0, sCover, fzC));
  g.add(box("FzCoverRim", inW - 0.01, 0.012, 0.012, glassRim, 0, sCover + 0.003, drawerFront - 0.002));
  trays.add(g);
}
{
  const g = group("FreshZone", 0, 0, 0), bd = fzD, bw = fzW, zc = fzC;
  const bh = fzTop - fzFloor, ym = (fzFloor + fzTop) / 2;
  g.add(box("FzBoxFloor", bw, 0.004, bd, clear, 0, fzFloor, zc));
  g.add(box("FzBoxBack", bw, bh, 0.004, clear, 0, ym, zIn1 + 0.018));
  g.add(box("FzBoxL", 0.004, bh, bd, clear, -bw / 2, ym, zc));
  g.add(box("FzBoxR", 0.004, bh, bd, clear, bw / 2, ym, zc));
  // its front stands lower than its sides (top 0.35 m on DZ-06, the cover 4.5 cm above it)
  const frontTop = 0.35;
  g.add(box("FzBoxFront", bw, frontTop - fzFloor, 0.004, clearLight, 0, (fzFloor + frontTop) / 2, zc + bd / 2));
  g.add(box("FzBoxRim", bw, 0.008, 0.008, clearRib, 0, frontTop, zc + bd / 2));
  g.add(box("FzBoxFootRim", bw, 0.008, 0.008, clearRib, 0, fzFloor + 0.003, zc + bd / 2));
  g.add(plane("PrintFreshZone", 0.17, 0.0442, printFz, 0, 0.245, zc + bd / 2 + 0.0023));
  trays.add(g);
}

// ── stock: vegetarian South Indian food, eggs, juices, water and soft drinks (stock_lg.mjs, food.mjs) ──
stock.shelves(trays, {
  zIn1, inW, inD, s1, s2, s3, fz: fzFloor + 0.002, fit: true, vk: 0.8,
  shelfB: { hw: inW / 2 - 0.03, z0: zIn1 + 0.034, z1: shelfFront - 0.015 },
  drawerB: { hw: fzW / 2 - 0.014, z0: zIn1 + 0.04, z1: drawerFront - 0.006, y0: fzFloor + 0.002 },
  drawerCeil: sCover - 0.003 - 0.01 - (fzFloor + 0.002), // the heap stays 1 cm under the drawer's glass cover
});
stock.freezer(cab, { fit: true, zIn1, floor: fy0, top: fzShelfY + 0.0025, box: { hw: inW / 2 - 0.03, z0: zIn1 + 0.03, z1: icZ - 0.21 } });

// ── ice maker: the tray unit and the bucket slide out together (a real part) ──
const ic = group("IceMaker", icX, 0, icZ);
{
  ic.add(mesh("IceFace", new THREE.BoxGeometry(icW, 0.06, 0.03), white, 0, 1.288, -0.015));
  ic.add(box("IceFaceSlot", 0.08, 0.008, 0.004, plinth, 0, 1.304, 0.001));
  ic.add(box("IceFaceGrip", 0.08, 0.012, 0.01, white, 0, 1.272, 0.004));
  ic.add(box("IceTrayBody", icW - 0.012, 0.045, 0.17, white, 0, 1.29, -0.115));
  ic.add(box("IceBucketFloor", icW - 0.01, 0.004, 0.17, clear, 0, 1.18, -0.115));
  ic.add(box("IceBucketFront", icW - 0.01, 0.07, 0.004, clear, 0, 1.215, -0.032));
  ic.add(box("IceBucketL", 0.004, 0.07, 0.17, clear, -(icW - 0.01) / 2, 1.215, -0.115));
  ic.add(box("IceBucketR", 0.004, 0.07, 0.17, clear, (icW - 0.01) / 2, 1.215, -0.115));
  ic.add(box("IceBucketHandle", 0.07, 0.008, 0.01, clearRib, 0, 1.248, -0.028));
  const cube = new THREE.BoxGeometry(0.03, 0.025, 0.03);
  for (let i = 0; i < 16; i++) {
    const c = mesh("IceCube", cube, ice, -0.055 + (i % 4) * 0.037 + (Math.floor(i / 4) % 2) * 0.012, 1.196 + Math.floor(i / 8) * 0.024, -0.06 - Math.floor((i % 8) / 4) * 0.055 - (i % 3) * 0.012);
    c.rotation.set(0.2 * (i % 3), 0.5 * i, 0.15 * (i % 4));
    ic.add(c);
  }
}
cab.add(ic);
// the ice maker hangs under the freezer shelf: its pieces are moved down, not the group (a group below the floor's
// level made the Apple file's bounds reach 5 cm under the floor)
for (const c of ic.children) c.position.y += icDY;

// ── doors: hinged on the right, no handles, black pocket grip on the fridge door ──
const pw = W - 0.004;
// the inside of a door basket of width w: its x range between the end walls, and the middle of a depth dep
const inside = (w) => (dep) => [-pw / 2 - w / 2 + 0.004, -pw / 2 + w / 2 - 0.004, -(0.01 + dep / 2)];
function doorShell(name, y0, h, parts) { const g = group(name, W / 2, y0, zFront); parts(g); return g; }
const freezerDoor = doorShell("FreezerDoor", fzBot, H - fzBot, (g) => {
  const h = H - fzBot;
  g.add(mesh("FzPanel", flipV(new THREE.BoxGeometry(pw, h, doorT)), [steelEdge, steelEdge, topSteel, steelEdge, steelDoorF, liner], -pw / 2, h / 2, doorT / 2));
  // on LG's front picture: the LG mark 52 mm wide, its middle 63 mm in from the left edge and 45 mm down; the touch
  // display 54 x 156 mm, centred across, its middle at 1.505 m; the energy label 33 mm in from the right edge and 20 mm
  // down, made 90 mm wide (the standard fridge label: on the picture it reads 114 mm, which no BEE label is)
  g.add(plane("LgMarkDecal", 0.052, 0.0239, logoM, -pw + 0.063, h - 0.045, doorT + 0.0006));
  g.add(plane("DisplayDecal", 0.054, 0.156, displayM, -pw / 2, 1.505 - fzBot, doorT + 0.0006));
  g.add(plane("BeeLabelDecal", 0.090, 0.1676, labelM, -0.078, h - 0.020 - 0.0838, doorT + 0.0006));
  // inside: gasket frame, liner, two baskets
  g.add(box("FzGasketT", pw - 0.02, 0.014, 0.014, gasket, -pw / 2, h - 0.012, -0.007));
  g.add(box("FzGasketB", pw - 0.02, 0.014, 0.014, gasket, -pw / 2, 0.012, -0.007));
  g.add(box("FzGasketL", 0.014, h - 0.02, 0.014, gasket, -pw + 0.012, h / 2, -0.007));
  g.add(box("FzGasketR", 0.014, h - 0.02, 0.014, gasket, -0.012, h / 2, -0.007));
  g.add(box("FzLiner", pw - 0.05, h - 0.05, 0.012, liner, -pw / 2, h / 2, -0.004));
  // floors on DZ-06's door: 1.52 and 1.273 m
  const fb1 = 1.52 - fzBot, fb2 = 1.273 - fzBot;
  const b1 = basket("FzBasket1", pw - 0.1, 0.07, 0.065, fb1, true); b1.position.x = -pw / 2; g.add(b1);
  const b2 = basket("FzBasket2", pw - 0.1, 0.07, 0.065, fb2, true); b2.position.x = -pw / 2; g.add(b2);
  // frozen peas, parotta and paneer in the baskets (small packs)
  stock.doorFreezer(g, { fit: true, b1: fb1, b2: fb2, dep: 0.07, inside: inside(pw - 0.1) });
});
const fridgeDoor = doorShell("FridgeDoor", frLow, frTop - frLow, (g) => {
  const h = frTop - frLow, lowH = stripBot - frLow, stripH = bandBot - stripBot, bandH = bandTop - bandBot, lipH = frTop - bandTop;
  const yBand = lowH + stripH;
  g.add(mesh("FrPanelLow", flipV(new THREE.BoxGeometry(pw, lowH, doorT)), [steelEdge, steelEdge, steelEdge, steelEdge, steelDoorR, liner], -pw / 2, lowH / 2, doorT / 2));
  // the bright strip under the grip, the black pocket (recessed 16 mm, with its two end caps) and the thin lip on top
  g.add(mesh("GripStripBar", new THREE.BoxGeometry(pw, stripH, doorT), [steelEdge, steelEdge, gripStrip, steelEdge, gripStrip, liner], -pw / 2, lowH + stripH / 2, doorT / 2));
  g.add(mesh("FrLip", new THREE.BoxGeometry(pw, lipH, doorT), [steelEdge, steelEdge, topSteel, steelEdge, silverLip, liner], -pw / 2, yBand + bandH + lipH / 2, doorT / 2));
  g.add(box("GripBand", pw - 0.02, bandH, doorT - 0.016, black, -pw / 2, yBand + bandH / 2, (doorT - 0.016) / 2));
  for (const sx of [-1, 1]) g.add(box("GripEnd", 0.012, bandH, doorT, black, -pw / 2 + sx * (pw / 2 - 0.006), yBand + bandH / 2, doorT / 2));
  // inside: gasket, liner, four baskets
  g.add(box("FrGasketT", pw - 0.02, 0.014, 0.014, gasket, -pw / 2, h - 0.012, -0.007));
  g.add(box("FrGasketB", pw - 0.02, 0.014, 0.014, gasket, -pw / 2, 0.012, -0.007));
  g.add(box("FrGasketL", 0.014, h - 0.02, 0.014, gasket, -pw + 0.012, h / 2, -0.007));
  g.add(box("FrGasketR", 0.014, h - 0.02, 0.014, gasket, -0.012, h / 2, -0.007));
  g.add(box("FrLiner", pw - 0.05, h - 0.05, 0.012, liner, -pw / 2, h / 2, -0.004));
  // LG's "2 Full + 2 Half": the floors measured on DZ-06's door, two low ("half", about 62 mm tall) baskets at the top
  // (the eggs in the first) and two tall ("full", about 140 mm) ones at the foot, each door-wide on LG's open pictures
  const eggY = 0.976 - frLow, jarY = 0.772 - frLow, botY = 0.379 - frLow, canY = 0.111 - frLow;
  const bE = basket("EggBasket", pw - 0.12, 0.075, 0.062, eggY, true); bE.position.x = -pw / 2; g.add(bE);
  const bJ = basket("JarBasket", pw - 0.12, 0.085, 0.062, jarY, true); bJ.position.x = -pw / 2; g.add(bJ);
  const bB = basket("BottleBasket", pw - 0.12, 0.095, 0.14, botY, true); bB.position.x = -pw / 2; g.add(bB);
  const bC = basket("CanBasket", pw - 0.12, 0.08, 0.14, canY, true); bC.position.x = -pw / 2; g.add(bC);
  // eggs in the egg basket's cups, then jars, bottles and cans (stock_lg.mjs)
  g.add(box("EggCupsRib", pw - 0.14, 0.006, 0.05, clearRib, -pw / 2, eggY + 0.006, -0.047));
  stock.doorFridge(g, { fit: true, eggY, jarY, botY, canY, deps: { egg: 0.075, jar: 0.085, bottle: 0.095, can: 0.08 }, inside: inside(pw - 0.12) });
});
root.add(freezerDoor, fridgeDoor);

const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
const textures = {
  DoorFreezer: `${T}/door_freezer.jpg`, DoorFridge: `${T}/door_fridge.jpg`, SideSteel: `${T}/side.jpg`, SideSteelL: `${T}/side.jpg`,
  LabelBEE: `${T}/label.png`, LgMark: `${T}/lgmark.png`, Display: `${T}/display.png`, PlateConvertible: `${T}/plate_convertible.jpg`, PlateHygiene: `${T}/plate_hygiene.jpg`,
  print_fresh0: `${T}/print_fresh0.png`, print_freshzone: `${T3}/print_freshzone.png`,
};
Object.assign(textures, stock.textures());
// Grain (BENCHMARK.md section 10). LG lists the door as Shiny Steel on PET: a printed brushed-steel look whose lines run
// up and down (LG's front and 3/4 pictures) under a clear glossy film, so the hairline up with a clear coat. The sides are
// smooth factory paint: the soft peel.
await exportGLB(root, clips, OUT, textures, { dir: `${TEX}/grain`, materials: {
  DoorFreezer: { type: "hairline", dir: "v", clearcoat: [0.6, 0.12] },
  DoorFridge: { type: "hairline", dir: "v", clearcoat: [0.6, 0.12] },
  SideSteel: { type: "peel_soft" }, SideSteelL: { type: "peel_soft" }, TopSteel: { type: "peel_soft" },
} });
