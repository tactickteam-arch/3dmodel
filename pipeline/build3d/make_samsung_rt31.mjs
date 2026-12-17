// Samsung RT31H4522S8/HL, 301 L double door (Digital Inverter, Convertible 5-in-1), in its four colours: Elegant Inox
// (RT31H4522S8/HL, the client's code, first), Refined Inox (RT31H4522S9/HL), Black DOI (RT31H4522B1/HL) and Luxe Black
// (RT31H4522BX/HL): one body, the colours as KHR_materials_variants (each colour's own door fronts, door edges, SAMSUNG
// mark and BEE label; Samsung India's spec tables for the four codes are the same but for the colour, NOTES.md).
// Built to Samsung India's published size, 600 W x 1630 H x 672 D mm, and Samsung's own photos of these codes (the
// straight-on fronts, the 3/4 views, the open doors, the close-ups of the display, the Big Box and the bottle bin, the
// rear). Copied from make_samsung_rt28.mjs: the RT28C body (555 mm) is the same design one size down, with the chrome
// lip along the freezer door's foot carrying the Digital Inverter badge, the handle pocket in the fridge door's top under
// it, the Tall Bottle Guard bin, two small bins side by side, the Movable (twist) Ice Maker, and the Big Box under its
// cover with the MoistFresh Zone plate. What is this model's own:
// - the size, and the doors: the fridge door 42-1060 mm, the freezer door 1068-1630 mm, the cabinet's top 11 mm under
//   the doors' (the 3/4 views); both doors hinged on the right and opening 135 degrees (ESTIMATED: Samsung's manual for
//   this code, DA68-03374C, gives 135 degrees for its 602 mm row and no row for this code; the open-door photo's door
//   reads about 136 degrees from its width);
// - the external display on the freezer door (80 x 130 mm, the manual's drawing, tex_samsung_rt31.py), the SAMSUNG
//   mark, the code's own BEE label (2026-28 series, 237 units a year) and the Digital Inverter badge on the lip;
// - inside: three shelves in the fridge and no Fresh Room, the Twin Cooling Plus panels with their badges on the back
//   walls, the Deodorizing Filter's badge and the lamp under it, a clear plastic shelf in the freezer; the bins at the
//   heights the open-door photo shows (a top bin, the two small bins, the Tall Bottle Guard bin, two on the freezer door).
// The shelves, the cover and the Big Box come out (FridgeTrays); the ice tray slides out with its bin (IceMaker).
// Stocked for a south Indian kitchen (stock_lg.mjs, fit: true, BENCHMARK.md section 13).
// usage: node make_samsung_rt31.mjs <entry .json, never products.json> <tex dir> <out.glb>
import fs from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsVariants } from "@gltf-transform/extensions";
import { LGStock } from "./stock_lg.mjs";
import { THREE, mat, mesh, box, faced, group, flipV, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "samsung-rt31h4522s8hl";
const T = `${TEX}/samsung_rt31`;
// the colours, in the entry's order: each door edge's grey read off Samsung's 3/4 view of that colour, on the freezer
// door's right edge (the doors' steel wraps round the edges)
const FIN = [
  { name: "Elegant Inox", slug: "elegant-inox", edge: 0x68696e },
  { name: "Refined Inox", slug: "refined-inox", edge: 0x67696f },
  { name: "Black DOI", slug: "black-doi", edge: 0x35363a },
  { name: "Luxe Black", slug: "luxe-black", edge: 0x36373a },
];

// ── size (metres) ──
const W = 0.600, H = 1.630, D = 0.672;                 // 60.00 cm x 1.63 m x 67.20 cm (Samsung India, each code)
const cabTop = H - 0.011;                              // the cabinet's top, 11 mm under the doors' (3/4 views, ESTIMATED)
const seal = 0.018, doorT = 0.042;                     // gasket and liner 18 mm, the door's body 42 mm (ESTIMATED: the 3/4
                                                       // views show the door's edge about 60 mm deep)
// along the freezer door's foot a chrome lip 17 mm tall reaching 3 mm below it, 3 mm proud; in the fridge door's top the
// handle pocket 34 mm deep; both from 71 to 532 mm from the free (left) edge (the straight-on front, 0.658 px per mm)
const LIP = { x0: 0.071, x1: 0.532, h: 0.017, drop: 0.003, proud: 0.003 }, POCKET = { x0: 0.071, x1: 0.532, h: 0.034, dep: 0.028 };
const Dc = D - seal - doorT - LIP.proud;               // the cabinet without the doors: 609 mm (ESTIMATED)
const zBack = -D / 2, zFront = zBack + Dc;
const wall = 0.03, base = 0.03, floorTop = 0.064;      // the underside 30 mm up (the front's feet), the fridge's floor
const frBot = 0.042, frTop = 1.060, fzBot = 1.068;     // the doors (the straight-on front: rows 1141, 484 and 477)
const yGap = (frTop + fzBot) / 2;
// inside, ESTIMATED (NOTES.md), off the open-door photo s8_open_551000940: the cabinet's front 0.709 px per mm, the
// freezer's rows at 0.677 and the fridge's at 0.720 px per mm, the door's own rows at 0.743
const fzCeil = 1.040, fzFloor = 1.106, fzTop = 1.600;  // fridge ceiling; freezer floor and ceiling
const fzShelfTop = 1.393;                              // the freezer's plastic shelf
const s1 = 0.870, s2 = 0.722, s3 = 0.506, sCover = 0.358; // the three shelves' tops, the Big Box cover's top
const bbBottom = 0.078, bbTop = 0.344;                 // the Big Box
// door bins: floor above the door's bottom edge, end-wall height, depth out from the liner (ESTIMATED: the open-door
// photo, the depths from the end walls' width)
const BINS = {
  FridgeDoor: [{ f: 0.335, h: 0.09, d: 0.095, tall: true }, { f: 0.632, h: 0.055, d: 0.06, twin: true }, { f: 0.862, h: 0.05, d: 0.10 }],
  FreezerDoor: [{ f: 0.05, h: 0.065, d: 0.085 }, { f: 0.258, h: 0.06, d: 0.075 }],
};
const linerFace = 0.012;                               // the door liner's face, 12 mm inside the cabinet's front
const reach = (name) => Math.max(...BINS[name].map((b) => b.d)) + linerFace;
const frontFridge = zFront - reach("FridgeDoor") - 0.01;   // shelves, cover and Big Box end here
const frontFreezer = zFront - reach("FreezerDoor") - 0.01;

// ── materials ──
const sidePaint = mat("SidePaint", 0xffffff, { metal: 0.3, rough: 0.5 });       // dark grey (photo texture)
const topPaint = mat("TopPaint", 0x3f4145, { metal: 0.15, rough: 0.7 });        // the top: the sides' paint (ESTIMATED, no photo shows it)
const frame = mat("CabinetFrame", 0x55575b, { metal: 0.2, rough: 0.55 });       // the front frame round the openings (open-door photo)
const freezerFront = mat("FreezerFront", 0xffffff, { metal: 0.15, rough: 0.35 });
const fridgeFront = mat("FridgeFront", 0xffffff, { metal: 0.15, rough: 0.35 });
const doorEdge = mat("DoorEdge", FIN[0].edge, { metal: 0.3, rough: 0.45 });
const chrome = mat("ChromeLip", 0xb4b7bc, { metal: 0.7, rough: 0.25 });       // the freezer door's lip (as the RT28's)
const groove = mat("LipGroove", 0x2a2c30, { rough: 0.6 });
const pocketMat = mat("Pocket", 0x16171a, { metal: 0.3, rough: 0.25 });        // the handle pocket: glossy black
const ribMat = mat("PocketRib", 0x3a3c40, { metal: 0.3, rough: 0.35 });        // its two ribs read lighter on the front
const pr = (n) => mat(n, 0xffffff, { rough: 0.5, opacity: 0.999 });
const markM = pr("SamsungMark"), badgeM = pr("BadgePrint"), labelM = pr("LabelBEE");
const dispM = mat("DisplayPanel", 0xffffff, { rough: 0.15, opacity: 0.999 });
const liner = mat("Liner", 0xdfe2e5, { rough: 0.72, emissive: 0x7d8186, emissiveIntensity: 0.55 });
const glass = mat("Glass", 0xcfe3ea, { rough: 0.05, opacity: 0.45 });
const binMat = mat("Bin", 0xcfe0ea, { rough: 0.15, opacity: 0.62 });
const frosted = mat("Frosted", 0xe6edf1, { rough: 0.45, opacity: 0.78 });
const clearLite = mat("ClearLight", 0xdfe7ee, { rough: 0.12, opacity: 0.3, side: THREE.DoubleSide });
const gasket = mat("Gasket", 0x8d9196, { rough: 0.85 });
const light = mat("Light", 0xffffff, { emissive: 0xf4f8ff, emissiveIntensity: 1.4 });
const backFz = mat("BackFreezer", 0xffffff, { rough: 0.7 }), backFr = mat("BackFridge", 0xffffff, { rough: 0.7 });
const bigBoxPrint = pr("BigBoxPrint"), icePrint = pr("IceMakerPrint"), tallPrint = pr("TallBottlePrint"), moistPrint = pr("MoistFreshPrint");
const railGrey = mat("Rail", 0xdfe2e6, { rough: 0.5 });
const white = mat("WhitePlastic", 0xf1f3f5, { rough: 0.45 });
const iceGrip = mat("IceGrip", 0xe4e7ea, { rough: 0.4 });
const iceCube = mat("IceCube", 0xe3f4ff, { rough: 0.08, opacity: 0.72 });
const grille = mat("Grille", 0xbfc3c8, { rough: 0.6 });
const foot = mat("Foot", 0x18191d, { rough: 0.7 });
const plinth = mat("Plinth", 0x2a2b2e, { rough: 0.6 });                         // the dark band under the doors
const rearMat = mat("Rear", 0xffffff, { metal: 0.05, rough: 0.6 });             // the rear photo reads light silver: little metal
const bayMat = mat("Bay", 0xffffff, { rough: 0.7 });
const baseRear = mat("BaseRear", 0xffffff, { metal: 0.05, rough: 0.6 });
const bayDark = mat("BayDark", 0x0f1012, { rough: 0.85 });
const silver = mat("Silver", 0xc9ccd0, { metal: 0.9, rough: 0.25 });

const rp = JSON.parse(fs.readFileSync(`${T}/cord_path.json`, "utf8"));
const bayTop = rp.bay_top, bayD = 0.15;      // the compressor bay opens at the rear up to 255 mm (rear photo); its depth ESTIMATED

const root = group("SamsungRT31");
const cab = group("Cabinet");
root.add(cab);
const plane = (name, w, h, m, x, y, z) => mesh(name, flipV(new THREE.PlaneGeometry(w, h)), m, x, y, z);
const cyl = (name, rt, rb, h, m, x, y, z, seg = 20) => mesh(name, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);

// ── cabinet: dark grey painted steel outside, white inside, the front frame grey ──
const shellH = cabTop - base, shellMid = base + shellH / 2, zMid = zBack + Dc / 2;
cab.add(faced("SideLeft", wall, shellH, Dc - 0.0013, [liner, sidePaint, topPaint, foot, frame, sidePaint], -W / 2 + wall / 2, shellMid, zMid + 0.00065));
cab.add(faced("SideRight", wall, shellH, Dc - 0.0013, [sidePaint, liner, topPaint, foot, frame, sidePaint], W / 2 - wall / 2, shellMid, zMid + 0.00065));
cab.add(faced("Top", W - 2 * wall, cabTop - fzTop, Dc - 0.0013, [liner, liner, topPaint, liner, frame, topPaint], 0, (cabTop + fzTop) / 2, zMid + 0.00065));
cab.add(faced("Base", W - 2 * wall, floorTop - base, Dc - bayD - 0.012, [liner, liner, liner, foot, plinth, foot], 0, base + (floorTop - base) / 2, zFront - (Dc - bayD - 0.012) / 2));
const wallH = fzTop - bayTop;
cab.add(faced("BackWall", W - 2 * wall, wallH, wall, [liner, liner, liner, liner, liner, rearMat], 0, bayTop + wallH / 2, zBack + 0.004 + wall / 2));
// the rear: Samsung's dimpled silver panel above the compressor bay, 3.2 mm narrower and 1.6 mm shorter than the body so
// the exporter's 0.8 mm separation keeps the published width (as on the RT28)
const rearH = cabTop - bayTop;
cab.add(mesh("RearPanel", flipV(new THREE.BoxGeometry(W - 0.0032, rearH - 0.0032, 0.004)), [foot, foot, foot, foot, foot, rearMat], 0, bayTop + rearH / 2, zBack + 0.002));
// the sides and the top stop 1.3 mm short of the rear panel's back and the bay 3 mm inside it, so the exporter's separation of
// touching faces (1.2 mm) leaves them alone and the depth stays the published 672 mm. The open bay: dark walls and ceiling, the photographed compressor and tray on its back wall, the grey base plate under
// it. Samsung's rear photo shows no power cord: none is modelled (NOTES.md)
const bayH = bayTop - base, bayW = W - 2 * wall;
cab.add(faced("BayCeiling", bayW, 0.01, bayD - 0.003, [bayDark, bayDark, liner, bayDark, bayDark, bayDark], 0, bayTop + 0.005, zBack + 0.003 + (bayD - 0.003) / 2));
cab.add(box("BayFloor", bayW, 0.004, bayD - 0.003, bayDark, 0, base + 0.002, zBack + 0.003 + (bayD - 0.003) / 2));
for (const sx of [-1, 1]) cab.add(box("BaySide", 0.004, bayH - 0.0012, bayD - 0.003, bayDark, sx * (bayW / 2 - 0.002), base + (bayH - 0.0012) / 2, zBack + 0.003 + (bayD - 0.003) / 2));
cab.add(mesh("BayBack", flipV(new THREE.BoxGeometry(bayW, bayH, 0.012)), [liner, liner, liner, liner, liner, bayMat], 0, base + bayH / 2, zBack + bayD + 0.006));
cab.add(mesh("BasePlateRear", flipV(new THREE.BoxGeometry(W - 0.004, base - 0.004, 0.004)), [foot, foot, foot, foot, foot, baseRear], 0, 0.002 + (base - 0.004) / 2, zBack + 0.002));
cab.add(faced("Divider", W - 2 * wall, fzFloor - fzCeil, Dc - wall - 0.004, [liner, liner, liner, liner, frame, liner], 0, (fzCeil + fzFloor) / 2, zMid + (wall + 0.004) / 2));
// hinges on the right: the middle one in the doors' gap (open-door photo: silver, two pins), the bottom bracket over the
// right foot, the top one's dark cover on the cabinet's top behind the freezer door (open-door photo), under the doors' top
cab.add(box("HingeMid", 0.03, fzBot - frTop - 0.002, 0.05, silver, W / 2 - 0.022, yGap, zFront + 0.026));
cab.add(box("HingeBottom", 0.036, 0.008, 0.06, silver, W / 2 - 0.03, base + 0.004, zFront + 0.025));
cab.add(box("HingeCoverTop", 0.07, H - 0.002 - cabTop, 0.06, foot, W / 2 - 0.045, cabTop + (H - 0.002 - cabTop) / 2, zFront - 0.035));
// the feet: two adjustable front feet 45 mm in from the sides (the straight-on front), two at the back (ESTIMATED)
cab.add(cyl("FootFrontL", 0.019, 0.021, base, foot, -W / 2 + 0.045, base / 2, zFront - 0.03));
cab.add(cyl("FootFrontR", 0.019, 0.021, base, foot, W / 2 - 0.045, base / 2, zFront - 0.03));
for (const sx of [-1, 1]) cab.add(cyl("FootRear", 0.017, 0.019, base, foot, sx * (W / 2 - 0.045), base / 2, zBack + 0.05));

// ── inside ──
const inW = W - 2 * wall;
const zIn = zBack + 0.004 + wall;                     // the back wall's inner face
const zDuct = zIn + 0.012;                            // the front of the raised back-wall panels
const rails = (name, yTop, z0, z1) => { for (const sx of [-1, 1]) cab.add(box(name, 0.01, 0.012, z1 - z0, railGrey, sx * (inW / 2 - 0.005), yTop - 0.012, (z0 + z1) / 2)); };
const backWall = (name, x0, x1, y0, y1, m) =>
  cab.add(mesh(name, flipV(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.012)), [liner, liner, liner, liner, m, liner], (x0 + x1) / 2, (y0 + y1) / 2, zIn + 0.006));
// the raised Twin Cooling Plus panels, at the sizes tex_samsung_rt31.py drew them, moved 25 mm left: the open-door
// photo's camera stands 25 cm right of the cabinet's middle, which shifts the back wall right in it (NOTES.md)
backWall("FreezerDuct", -0.230, 0.220, 1.140, 1.585, backFz);
backWall("FridgeDuct", -0.145, 0.145, 0.470, 1.020, backFr);
// the lamp under the Deodorizing Filter's badge (the panel's drawing: 152 x 16 mm)
cab.add(box("FridgeLamp", 0.152, 0.016, 0.003, light, -0.004, 0.53, zDuct + 0.0015));

// ── the parts that come out (FridgeTrays): the three shelves, the cover and the Big Box, with their food ──
const trays = group("FridgeTrays");
cab.add(trays);
const tw = inW - 0.012;
function shelf(name, yTop) {                          // a shelf with its thin frosted front rim, in front of the back-wall panel
  const z0 = zDuct + 0.002, z1 = frontFridge;
  trays.add(box(name, tw, 0.006, z1 - 0.009 - z0, glass, 0, yTop - 0.003, (z0 + z1 - 0.009) / 2));
  trays.add(box(name + "Rim", tw, 0.012, 0.009, frosted, 0, yTop - 0.004, z1 - 0.0045));
  rails(name + "Rail", yTop - 0.006, zIn, z1 - 0.01);
}
shelf("Shelf1", s1);
shelf("Shelf2", s2);
shelf("Shelf3", s3);
{ // the Big Box cover: a plate with a frosted front 16 mm tall; the MoistFresh Zone plate lies on it, its back 120 mm
  // behind the front (Samsung's close-up s8_bigbox_551000950)
  const z0 = zIn + 0.002, z1 = frontFridge;
  trays.add(box("VegCover", tw, 0.006, z1 - 0.012 - z0, glass, 0, sCover - 0.003, (z0 + z1 - 0.012) / 2));
  trays.add(box("VegCoverFront", tw, 0.016, 0.012, frosted, 0, sCover - 0.008, z1 - 0.006));
  const p = plane("PrintMoistFresh", 0.14, 0.036, moistPrint, -0.01, sCover + 0.0006, z1 - 0.12 + 0.018);
  p.rotation.x = -Math.PI / 2;
  trays.add(p);
  rails("VegCoverRail", sCover - 0.006, zIn, z1 - 0.01);
}
// the Big Box (FzBox* are the names qa_bounds reads): one clear drawer, "Big Box" and three fruit icons on its front; it
// stops short of the compressor bay's step at the back; its sides 2 mm inside the cover rails, so they slide past them
const bbW = inW - 0.024, bbZ0 = zBack + bayD + 0.012 + 0.012, bbZ1 = frontFridge, bbD = bbZ1 - bbZ0, bbZ = (bbZ0 + bbZ1) / 2;
{
  const hh = bbTop - bbBottom;
  trays.add(box("FzBoxFloor", bbW, 0.004, bbD, binMat, 0, bbBottom + 0.002, bbZ));
  trays.add(box("FzBoxBack", bbW, hh, 0.004, binMat, 0, bbBottom + hh / 2, bbZ0 + 0.002));
  trays.add(box("FzBoxL", 0.004, hh, bbD, binMat, -bbW / 2 + 0.002, bbBottom + hh / 2, bbZ));
  trays.add(box("FzBoxR", 0.004, hh, bbD, binMat, bbW / 2 - 0.002, bbBottom + hh / 2, bbZ));
  trays.add(box("FzBoxFront", bbW, hh - 0.012, 0.004, clearLite, 0, bbBottom + (hh - 0.012) / 2, bbZ1 - 0.002));
  trays.add(box("FzBoxRim", bbW + 0.006, 0.012, 0.008, frosted, 0, bbTop - 0.006, bbZ1 - 0.002));
  trays.add(box("FzBoxFootRim", bbW, 0.01, 0.008, frosted, 0, bbBottom + 0.005, bbZ1 - 0.002));
  // the print: 170 x 100 mm, its middle 205 mm up (the open-door photo: "Big Box" at row 1077, the icons at 1100)
  trays.add(plane("PrintBigBox", 0.17, 0.10, bigBoxPrint, 0, 0.205, bbZ1 + 0.0003));
}

// ── groceries (stock_lg.mjs, food.mjs): vegetarian South Indian food, eggs, juices, water and soft drinks ──
const stock = LGStock({ T3: `${TEX}/lg_glt3426`, TF: `${TEX}/food`, BR: `${TEX}/brands`, BRT: `${TEX}/brands/small` });
const bbFloor = bbBottom + 0.004;
stock.shelves(trays, {
  // stock_lg.mjs stands the food 3 mm over the height it is given: give it each top less 2.5 mm
  zIn1: zIn, inW, inD: frontFridge - zIn, s1: s1 - 0.0025, s2: s2 - 0.0025, s3: s3 - 0.0025, fz: bbFloor, fit: true,
  vz0: bbZ0 + 0.02, vk: 0.8 * (bbD - 0.04) / 0.454,
  shelfB: { hw: inW / 2 - 0.03, z0: zDuct + 0.018, z1: frontFridge - 0.013 },
  drawerB: { hw: bbW / 2 - 0.009, z0: bbZ0 + 0.02, z1: bbZ1 - 0.008, y0: bbFloor },
  drawerCeil: sCover - 0.006 - 0.01 - bbFloor,      // the heap stays 1 cm under the cover
});

// ── freezer inside: the clear plastic shelf, the Movable Ice Maker at the front left, the grille along the floor's front ──
{
  const z0 = zDuct + 0.002, z1 = frontFreezer, w = inW - 0.016;
  cab.add(box("FreezerShelf", w, 0.006, z1 - 0.009 - z0, clearLite, 0, fzShelfTop - 0.003, (z0 + z1 - 0.009) / 2));
  cab.add(box("FreezerShelfRim", w, 0.02, 0.009, frosted, 0, fzShelfTop - 0.008, z1 - 0.0045));
  rails("FreezerShelfRail", fzShelfTop - 0.006, zIn, z1 - 0.01);
}
// the Movable Ice Maker (open-door photo: 190 mm wide, its left side 45 mm in from the wall, 185 mm tall): a white
// housing; the ice tray (its white front with the pill-shaped grip) and the clear bin under it, "Movable Ice Maker" on the
// bin, slide out together
const icW = 0.19, icX = -inW / 2 + 0.045 + icW / 2, icH = 0.185, icD = 0.2, icZ1 = frontFreezer - 0.015, icZ0 = icZ1 - icD;
{
  const y0 = fzFloor, zc = (icZ0 + icZ1) / 2;
  cab.add(box("IceHousingTop", icW, 0.008, icD, white, icX, y0 + icH - 0.004, zc));
  for (const sx of [-1, 1]) cab.add(box("IceHousingSide", 0.005, icH - 0.008, icD, white, icX + sx * (icW / 2 - 0.0025), y0 + (icH - 0.008) / 2, zc));
  cab.add(box("IceHousingBack", icW - 0.01, icH - 0.008, 0.005, white, icX, y0 + (icH - 0.008) / 2, icZ0 + 0.0025));
  // the floor grille 1.6 mm high, so the ice bin, its floor 2 mm up, slides out over it
  for (let i = 0; i < 12; i++) cab.add(box("FloorGrille", 0.03, 0.0016, 0.005, grille, -0.204 + i * 0.037, fzFloor + 0.0008, frontFreezer - 0.008));
}
const ice = group("IceMaker", icX, fzFloor, 0);
{
  const iw = icW - 0.012, zf = icZ1;
  ice.add(box("IceTrayFace", iw, 0.062, 0.006, white, 0, 0.145, zf - 0.003));
  ice.add(box("IceTrayGrip", 0.062, 0.019, 0.006, iceGrip, 0, 0.145, zf + 0.003));
  ice.add(box("IceTrayBody", iw - 0.004, 0.03, icD - 0.03, white, 0, 0.148, zf - 0.006 - (icD - 0.03) / 2));
  const bd = icD - 0.02, bz = zf - bd / 2, bh = 0.104;
  ice.add(box("IceBinFloor", iw, 0.004, bd, binMat, 0, 0.004, bz));
  ice.add(box("IceBinFront", iw, bh, 0.004, clearLite, 0, 0.002 + bh / 2, zf - 0.002));
  ice.add(box("IceBinRim", iw, 0.01, 0.01, frosted, 0, 0.002 + bh - 0.005, zf - 0.005));
  for (const sx of [-1, 1]) ice.add(box("IceBinSide", 0.004, bh, bd, binMat, sx * (iw / 2 - 0.002), 0.002 + bh / 2, bz));
  ice.add(box("IceBinBack", iw - 0.008, bh, 0.004, binMat, 0, 0.002 + bh / 2, zf - bd + 0.002));
  // "Movable Ice Maker" on the bin's front, its middle 75 mm up (open-door photo)
  ice.add(plane("PrintIceMaker", 0.12, 0.0192, icePrint, 0, 0.075, zf + 0.0006));
  const cube = new THREE.BoxGeometry(0.028, 0.024, 0.028);
  for (let i = 0; i < 14; i++) {
    const c = mesh("IceCube", cube, iceCube, -0.055 + (i % 4) * 0.036 + (Math.floor(i / 4) % 2) * 0.012, 0.022 + Math.floor(i / 8) * 0.023, zf - 0.04 - Math.floor((i % 8) / 4) * 0.06 - (i % 3) * 0.012);
    c.rotation.set(0.2 * (i % 3), 0.5 * i, 0.15 * (i % 4));
    // each tipped cube rests on the bin's floor (its top 6 mm up) instead of dipping through it
    c.updateMatrix();
    const cb = new THREE.Box3().setFromBufferAttribute(cube.attributes.position).applyMatrix4(c.matrix);
    if (cb.min.y < 0.0065) c.position.y += 0.0065 - cb.min.y;
    ice.add(c);
  }
}
cab.add(ice);
stock.freezer(cab, { fit: true, zIn1: zIn, floor: fzFloor, top: fzShelfTop + 0.0005, box: { hw: inW / 2 - 0.03, z0: zDuct + 0.02, z1: icZ0 - 0.01 } });

// The Big Box is 313 mm deep at its floor (it stops at the compressor bay's step) and the drumsticks are 340 mm long, so
// they lie across it at the back and the heap is dropped in again around them: stock_lg.mjs's own method, as the RT28
// builder does
root.updateMatrixWorld(true);
const kids = (g, name) => g.children.filter((o) => o.name === name);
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
  let dropBy = Infinity;
  for (const h of hits) dropBy = Math.min(dropBy, h[0]);
  const touch = hits.filter((h) => h[0] - dropBy < 0.004), c = b.getCenter(new THREE.Vector3()), mx = 0.15 * (b.max.x - b.min.x), mz = 0.15 * (b.max.z - b.min.z);
  const xs = touch.map((h) => h[1]), zs = touch.map((h) => h[2]);
  const steady = touch.some((h) => h[3]) || (Math.min(...xs) - mx <= c.x && c.x <= Math.max(...xs) + mx && Math.min(...zs) - mz <= c.z && c.z <= Math.max(...zs) + mz);
  return { drop: dropBy, steady };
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
      const { drop: dy, steady } = dropOnto(o, placed);
      o.position.y -= dy;
      const m = measure(o), y = (m.min.y + m.max.y) / 2, fits = m.max.y <= ceil;
      if (!best || (fits && !best.fits) || (fits === best.fits && (steady && !best.steady || steady === best.steady && y < best.y - 0.001)))
        best = { x: o.position.x, y, z: o.position.z, py: o.position.y, steady, fits };
    }
    o.position.set(best.x, best.py, best.z);
    if (!best.fits) { left.push(o.name); o.removeFromParent(); continue; }
    if (!best.steady) tipped.push(o.name);
    const meshes = meshesOf(o);
    o.updateWorldMatrix(true, true);
    placed.push({ box: wbox(o), meshes, pts: pointsOf(meshes) });
  }
  if (left.length) console.warn(`settle: no room for ${left.join(", ")}`);
  if (tipped.length) console.warn(`settle: no steady spot for ${tipped.join(", ")}`);
}
{
  // the food's bounds stay where they were before the box was narrowed 10 mm (5 mm clear of each wall), so it settles as before
  const v = trays.getObjectByName("FreshZoneStock"), drawerB = { hw: bbW / 2 - 0.009, z0: bbZ0 + 0.02, z1: bbZ1 - 0.008 };
  const c = v.getObjectByName("Cauliflower");
  if (c) for (const m of c.children) if (m.isMesh && (m.rotation.x || m.rotation.z)) {
    m.updateMatrix();
    m.geometry = m.geometry.clone().applyMatrix4(m.matrix);
    m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
  }
  kids(v, "Drumstick").forEach((o, i) => { o.rotation.y += Math.PI / 2; o.position.set(0.02 * (i % 2 ? 1 : -1), 0, drawerB.z0 + 0.02 + i * 0.024); });
  const HEAP = ["Drumstick", "Cabbage", "Cauliflower", "Onion", "Potato", "Brinjal", "Capsicum", "Carrot", "Tomato", "LadiesFinger", "Coriander", "CurryLeaves", "GreenChilli"];
  settle(v.children.slice().sort((a, b) => HEAP.indexOf(a.name) - HEAP.indexOf(b.name)), { tries: 30, spread: 0.08, bounds: drawerB, ceil: sCover - 0.016 - 0.01 - bbFloor });
}

// ── doors: hinged on the right; each colour's face, the chrome lip along the freezer door's foot, the handle pocket in
// the fridge door's top ──
root.updateMatrixWorld(true);
const bbox = (o) => new THREE.Box3().setFromObject(o);
const drop = (...os) => os.forEach((o) => o && o.parent && o.parent.remove(o));
const pw = W - 0.002, bw = pw - 0.1;
const inside = (dep) => [-pw / 2 - bw / 2 + 0.004, -pw / 2 + bw / 2 - 0.004, -(linerFace + dep / 2)];
const partX = -pw / 2;                                 // the two small bins meet at the door's middle (open-door photo)
const EGGS = [0, 1, 2, 3].flatMap((i) => [-pw / 2 - 0.03 - i * 0.05, -pw / 2 + 0.03 + i * 0.05]);
const z0Door = seal, zFace = seal + doorT;             // the door body's back and its face, from the cabinet's front
// a box of the door's body whose front face shows its own part of the door's picture (door frame: x -pw..0, y 0..h)
function piece(name, x0, x1, y0, y1, z0, z1, mats, h) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 16; i < 20; i++) uv.setXY(i, (p.getX(i) + pw) / pw, (h - p.getY(i)) / h);
  return mesh(name, g, mats);
}
function door(name, y0, h, frontMat, openLo, openHi) {
  const pivot = group(name, W / 2, y0, zFront);
  const E = doorEdge, F = frontMat, L = liner, K = pocketMat;
  if (name === "FridgeDoor") {
    // the body under the pocket band, the band either side of the pocket, and the pocket's back wall, with its two ribs
    // 161 and 214 mm from the free edge (the straight-on front)
    const yb = h - POCKET.h, xa = -pw + POCKET.x0, xb = -pw + POCKET.x1;
    pivot.add(piece(name + "Panel", -pw, 0, 0, yb, z0Door, zFace, [E, E, K, E, F, L], h));
    pivot.add(piece(name + "BandL", -pw, xa, yb, h, z0Door, zFace, [K, E, E, E, F, L], h));
    pivot.add(piece(name + "BandR", xb, 0, yb, h, z0Door, zFace, [E, K, E, E, F, L], h));
    pivot.add(piece(name + "PocketBack", xa, xb, yb, h, z0Door, zFace - POCKET.dep, [K, K, E, K, K, L], h));
    for (const x of [0.161, 0.214]) pivot.add(box(name + "PocketRib", 0.005, POCKET.h - 0.002, POCKET.dep - 0.004, ribMat, -pw + x, yb + (POCKET.h - 0.002) / 2, zFace - POCKET.dep + (POCKET.dep - 0.004) / 2));
  } else {
    pivot.add(piece(name + "Panel", -pw, 0, 0, h, z0Door, zFace, [E, E, E, E, F, L], h));
    // the chrome lip along the foot: rounded top corners, 3 mm proud, reaching 3 mm below the door; a dark line over it
    const lw = LIP.x1 - LIP.x0, lh = LIP.h + LIP.drop, r = 0.005, sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.lineTo(lw, 0); sh.lineTo(lw, lh - r); sh.quadraticCurveTo(lw, lh, lw - r, lh); sh.lineTo(r, lh); sh.quadraticCurveTo(0, lh, 0, lh - r); sh.lineTo(0, 0);
    pivot.add(mesh(name + "Lip", new THREE.ExtrudeGeometry(sh, { depth: LIP.proud + 0.004, bevelEnabled: false, curveSegments: 6 }), chrome, -pw + LIP.x0, -LIP.drop, zFace - 0.004));
    pivot.add(box(name + "LipGroove", lw - 2 * r, 0.0012, 0.0012, groove, -pw + (LIP.x0 + LIP.x1) / 2, LIP.h - LIP.drop + 0.0012, zFace + 0.0004));
    // the Digital Inverter badge at the lip's right end: 72 x 10 mm, 456 to 528 mm from the free edge
    pivot.add(plane("BadgeDecal", 0.072, 0.010, badgeM, -pw + 0.492, lh / 2 - LIP.drop, zFace + LIP.proud + 0.0006));
    // the front's prints (the straight-on front, 0.658 px per mm): the SAMSUNG mark 52 mm wide, its middle 108 mm below the
    // top; the display 80 x 130 mm, 161 to 291 mm below the top; both centred; the BEE label 113 mm wide, its right edge
    // 59 mm in from the hinge edge and its top 116 mm below the top
    pivot.add(plane("SamsungMarkDecal", 0.052, 0.052 * 74 / 480, markM, -pw / 2, h - 0.108, zFace + 0.0006));
    pivot.add(plane("DisplayDecal", 0.08, 0.13, dispM, -pw / 2, h - 0.226, zFace + 0.0006));
    const lh2 = 0.113 * 2465 / 1356;
    pivot.add(plane("BeeLabelDecal", 0.113, lh2, labelM, -0.059 - 0.0565, h - 0.116 - lh2 / 2, zFace + 0.0006));
  }
  // behind it: the gasket ring, the liner (inside the cabinet's opening) and the bins on the liner's face
  const g = 0.016;
  for (const [n, w, hh, x, yy] of [["T", pw - 0.02, g, -pw / 2, h - 0.01 - g / 2], ["B", pw - 0.02, g, -pw / 2, 0.01 + g / 2], ["L", g, h - 0.02 - 2 * g, -pw + 0.01 + g / 2, h / 2], ["R", g, h - 0.02 - 2 * g, -0.01 - g / 2, h / 2]])
    pivot.add(box(name + "Gasket" + n, w, hh, seal - 0.002, gasket, x, yy, seal / 2));
  const lo = Math.max(0.035, openLo - y0 + 0.004), hi = Math.min(h - 0.035, openHi - y0 - 0.004);
  pivot.add(box(name + "Liner", pw - 0.07, hi - lo, linerFace + seal - 0.002, liner, -pw / 2, (lo + hi) / 2, (seal - 0.002 - linerFace) / 2));
  BINS[name].forEach((b, i) => {
    const zc = -linerFace - b.d / 2, zl = -linerFace - b.d;
    pivot.add(box(`${name}Bin${i}Floor`, bw, 0.004, b.d, binMat, -pw / 2, b.f + 0.002, zc));
    pivot.add(box(`${name}Bin${i}Lip`, bw, b.h - 0.004, 0.004, binMat, -pw / 2, b.f + (b.h - 0.004) / 2, zl + 0.002));
    pivot.add(box(`${name}Bin${i}Rim`, bw, 0.007, 0.005, frosted, -pw / 2, b.f + b.h - 0.0035, zl + 0.0025));
    for (const sx of [-1, 1]) pivot.add(box(`${name}Bin${i}End`, 0.004, b.h, b.d, binMat, -pw / 2 + sx * (bw / 2 - 0.002), b.f + b.h / 2, zc));
    if (b.twin) {
      pivot.add(box(`${name}Bin${i}Part`, 0.008, b.h, b.d, binMat, partX, b.f + b.h / 2, zc));
      for (const x of EGGS) { const c = mesh("EggCup", new THREE.SphereGeometry(0.02, 12, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), binMat, x, b.f, zc); c.scale.y = 0.25; pivot.add(c); }
    }
    if (b.tall) {
      // "Tall Bottle Guard" on its front, facing into the cabinet with the door shut (it faces the room with the door open):
      // 120 x 18 mm, its middle 45 mm up the lip and 40 % of the bin's width from its hinge end (open-door photo)
      const t = plane("PrintTallBottle", 0.12, 0.018, tallPrint, -pw / 2 + bw / 2 - 0.4 * bw, b.f + 0.045, zl - 0.0006);
      t.rotation.y = Math.PI;
      pivot.add(t);
    }
  });
  return pivot;
}
const fridgeDoor = door("FridgeDoor", frBot, frTop - frBot, fridgeFront, floorTop, fzCeil);
const freezerDoor = door("FreezerDoor", fzBot, H - fzBot, freezerFront, fzFloor, fzTop);
// the fridge door's inner face: two embossed panels, between the small bins and the Tall Bottle Guard and under it (photo)
fridgeDoor.add(box("FridgeDoorEmboss", bw - 0.04, 0.11, 0.004, liner, -pw / 2, 0.495, -linerFace - 0.002));
fridgeDoor.add(box("FridgeDoorEmbossLow", bw - 0.04, 0.27, 0.004, liner, -pw / 2, 0.165, -linerFace - 0.002));
{ // what sits in the door bins, so it swings out with the door: the jars in the top bin, the eggs in both small bins, the
  // water and the cartons in the Tall Bottle Guard bin (the 2 L soft drinks don't fit under the small bins: left out)
  const F = BINS.FridgeDoor, Z = BINS.FreezerDoor;
  stock.doorFridge(fridgeDoor, { fit: true, eggY: F[1].f, eggX: EGGS, eggDY: 0, eggTurn: Math.PI / 2, jarY: F[2].f, botY: F[0].f, canY: null, deps: { egg: F[1].d, jar: F[2].d, bottle: F[0].d }, inside });
  stock.doorFreezer(freezerDoor, { fit: true, b1: Z[1].f, b2: Z[0].f, dep: Math.min(Z[0].d, Z[1].d), inside });
  drop(...["Coke", "Fanta"].map((n) => fridgeDoor.getObjectByName(n)));
  fridgeDoor.updateMatrixWorld(true);
  const local = (o) => { const b = bbox(o), inv = new THREE.Matrix4().copy(fridgeDoor.matrixWorld).invert(); return b.applyMatrix4(inv); };
  const water = fridgeDoor.getObjectByName("Bisleri");
  const ws = [water, (() => { const c = water.clone(); c.name = "Bisleri2"; fridgeDoor.add(c); return c; })(),
    ...["RealMango", "RealMixedFruit", "AmulTaaza"].map((n) => fridgeDoor.getObjectByName(n))].filter(Boolean);
  fridgeDoor.updateMatrixWorld(true);
  const [x0, x1, zb] = inside(F[0].d), bs = ws.map(local);
  const w = bs.reduce((s, b) => s + b.max.x - b.min.x, 0), gap = (x1 - x0 - w) / (ws.length + 1);
  let x = x0 + gap;
  ws.forEach((o, i) => { const b = bs[i]; o.position.x += x - b.min.x; o.position.z += zb - (b.min.z + b.max.z) / 2; x += b.max.x - b.min.x + gap; });
}
root.add(fridgeDoor, freezerDoor);

const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
// Grain: the doors' face gets the soft horizontal hairline (Samsung's photos of all four colours show horizontal
// brushing); the painted sides and top the soft peel (ESTIMATED: Samsung publishes no material). Prints, decals and the
// lip carry none.
const used = new Set();
root.traverse((o) => o.material && [].concat(o.material).forEach((m) => used.add(m.name)));
const only = (t) => Object.fromEntries(Object.entries(t).filter(([k]) => used.has(k)));
await exportGLB(root, clips, OUT, only({
  FreezerFront: `${T}/door_freezer_${FIN[0].slug}.jpg`,
  FridgeFront: `${T}/door_fridge_${FIN[0].slug}.jpg`,
  SamsungMark: `${T}/mark_${FIN[0].slug}.png`,
  LabelBEE: `${T}/label_${FIN[0].slug}.png`,
  BadgePrint: `${T}/inverter_badge.png`,
  DisplayPanel: `${T}/display.png`,
  BackFreezer: `${T}/back_freezer.png`,
  BackFridge: `${T}/back_fridge.png`,
  BigBoxPrint: `${T}/bigbox_print.png`,
  IceMakerPrint: `${T}/icemaker_print.png`,
  TallBottlePrint: `${T}/tall_bottle_print.png`,
  MoistFreshPrint: `${T}/moistfresh_print.png`,
  SidePaint: `${T}/side_paint.jpg`,
  Rear: `${T}/rear.jpg`,
  Bay: `${T}/bay.jpg`,
  BaseRear: `${T}/base_rear.jpg`,
  ...stock.textures(),
}), { dir: `${TEX}/grain`, materials: {
  FreezerFront: { type: "hairline_soft", dir: "h" }, FridgeFront: { type: "hairline_soft", dir: "h" },
  SidePaint: { type: "peel_soft" }, TopPaint: { type: "peel_soft" },
} });

// ── the other colours as KHR_materials_variants: each colour's own door fronts, edges, mark and label ──
{
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.read(OUT);
  const R = doc.getRoot();
  const byName = (n) => R.listMaterials().find((m) => m.getName() === n);
  const image = (file, name) => R.listTextures().find((t) => t.getName() === name) ||
    doc.createTexture(name).setImage(new Uint8Array(fs.readFileSync(file))).setMimeType(file.endsWith(".png") ? "image/png" : "image/jpeg");
  const varExt = doc.createExtension(KHRMaterialsVariants);
  const hex = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map((v) => Math.pow(v, 2.2));
  const TEXOF = { FreezerFront: "door_freezer_%.jpg", FridgeFront: "door_fridge_%.jpg", SamsungMark: "mark_%.png", LabelBEE: "label_%.png" };
  const VARY = [...Object.keys(TEXOF), "DoorEdge"];
  const base = Object.fromEntries(VARY.map((n) => [n, byName(n)]));
  for (const n of VARY) if (!base[n]) throw new Error(`no material ${n}`);
  for (const n of Object.keys(TEXOF)) base[n].getBaseColorTexture().setName(`${n}_${FIN[0].slug}`);
  base.DoorEdge.setBaseColorFactor([...hex(FIN[0].edge), 1]);
  const mats = FIN.map((f, i) => Object.fromEntries(VARY.map((n) => {
    if (i === 0) return [n, base[n]];
    const m = base[n].clone().setName(`${n}_${f.slug}`);
    if (TEXOF[n]) m.setBaseColorTexture(image(`${T}/${TEXOF[n].replace("%", f.slug)}`, `${n}_${f.slug}`));
    else m.setBaseColorFactor([...hex(f.edge), 1]);
    return [n, m];
  })));
  const variants = FIN.map((f) => varExt.createVariant(f.name));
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
  fs.writeFileSync(OUT, await io.writeBinary(doc));
  console.log(`variants: ${FIN.map((f) => f.name).join(", ")}; ${mapped} primitives mapped;`, (fs.statSync(OUT).size / 1048576).toFixed(2), "MB");
}
