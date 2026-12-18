// Whirlpool 73698: Vitamagic Pro 192 L 3 star direct-cool single door with the base drawer, auto defrost, Alpha Steel-Y
// (energy label model DAS19236FAGVMC), and the same body in Gravity Black (73845). One body (one BEE model, one size,
// the same parts), so one GLB with the finishes as KHR_materials_variants.
// Built to Whirlpool India's published size, 543 W x 1362 H x 618 D mm. Whirlpool's renders of this body draw it taller
// for its width than that, so heights are read off them as fractions of the height and laid on 1362 mm; widths are read
// across at the door's 540 mm (NOTES.md has every number and how it was got).
// What it is: a black cabinet on Whirlpool's black base stand, whose front is a drawer with a chrome lip under a dark
// grip slot; one flat steel door hinged on the right with a black cap at its top and a thin cap at its bottom; at the top
// of the door the control housing: the black glass touch panel (the Whirlpool mark, FLEXICOOL with ECO, MEDIUM and HIGH,
// FAST FORWARD ICE, the 6th Sense VitaMagic pro mark), a dark band and the chrome VitaMagic bar standing proud under it,
// which is the door's handle; the lock on the door's left side. Inside (Whirlpool's open photos of 73698): the freezer
// box at the top behind a clear AUTO DEFROST flap, the lamp and the sensor on the strip right of it; the MAGIC CHILL tray
// under it, two toughened glass shelves, the crisper's glass cover and the GARDEN FRESH crisper with its round zeolite
// pod; in the door the EASY RACK with the egg tray, the small tray under it, the BIG BOTTLE RACK, the BOTTLE RACK and the
// MASALA BIN (Whirlpool: 5 door pockets).
// Whirlpool publishes no manual, rear photo or door swing for it: the back is plain and the door's 115 degrees, the
// flap's left hinge and its 90 degrees are ESTIMATED.
// The top shelf, the MAGIC CHILL tray and the crisper come out with their food (FridgeTrays). Stocked for a south Indian
// kitchen (stock_lg.mjs, fit: true); the base drawer holds onions and potatoes.
// usage: node make_whirlpool_73698.mjs <entry .json, never products.json> <tex dir> <out.glb>
import fs from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsVariants } from "@gltf-transform/extensions";
import { LGStock } from "./stock_lg.mjs";
import { THREE, mat, mesh, box, faced, group, flipV, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "whirlpool-73698";
const T = `${TEX}/whirlpool_73698`;
const C = JSON.parse(fs.readFileSync(`${T}/colours.json`, "utf8"));

// ── size (metres) ──
const W = 0.543, Wc = 0.540, H = 1.362, D = 0.618;
const doorT = 0.05, gap = 0.01;                       // the door and the gasket gap (ESTIMATED, 3/4 views)
const barOut = 0.005;                                 // the VitaMagic bar stands 5 mm proud of the door's face (3/4 views)
const zBack = -D / 2, zFace = D / 2 - 0.0008 - barOut, zDoor = zFace - doorT, zFront = zDoor - gap;
const Dc = zFront - zBack;                            // the cabinet
const standTop = 0.147, doorBot = 0.149, cabTop = 1.354;
const capT = 0.016, capB = 0.011;                     // the door's top cap (1346-1362 mm) and bottom cap (149-160 mm)
const faceBot = doorBot + capB, faceTop = H - capT;   // the steel face: 160-1346 mm
// the control housing: 52-488 mm from the door's left edge, from 1210 mm up to the top cap; inside it the glass panel
// (1282-1346), the dark band and the VitaMagic bar (1214-1247), inset 8 mm from the housing's sides
const HX0 = 0.052, HX1 = 0.488, HY0 = 1.210, HY1 = faceTop, GY0 = 1.282, BY0 = 1.214, BY1 = 1.247, rd = 0.014;
const wall = 0.032, backT = 0.045;                    // ESTIMATED
const floorTop = 0.2, ceil = 1.31;                    // the cavity (open photo)
const fbBot = 1.078, fbTop = 1.30;                    // the freezer box
const mzBot = 0.996, mzTop = 1.062;                   // the MAGIC CHILL tray
const s1 = 0.86, s2 = 0.68;                           // the two glass shelves
const sCover = 0.478;                                 // the crisper cover's top
const vbBottom = 0.205, vbTop = 0.43;                 // the crisper
// door racks: floor above the door's bottom edge, lip height, depth (open photo; depths ESTIMATED). The MASALA BIN's
// floor is put 3 mm over the cabinet's floor (the photo draws it 23 mm lower, where it would meet the cabinet's base).
const BINS = [
  { f: 1.013, h: 0.06, d: 0.08, eggs: true, print: "easyrack", pw: 0.075 },
  { f: 0.912, h: 0.045, d: 0.065, part: [0.035, 0.33] },   // the small tray under it, on the hinge side
  { f: 0.588, h: 0.075, d: 0.1, print: "bigbottlerack", pw: 0.1 },
  { f: 0.259, h: 0.075, d: 0.1, print: "bottlerack", pw: 0.08 },
  { f: 0.056, h: 0.07, d: 0.09, print: "masalabin", pw: 0.075 },
];
const linerFace = 0.016;
const frontFridge = zDoor - linerFace - Math.max(...BINS.map((b) => b.d)) - 0.0075;   // 7.5 mm behind the deepest rack
const inW = Wc - 2 * wall;
const zIn = zBack + backT;

// ── the finishes (colours.json: each read off its own photos; tuned on the renders, NOTES.md) ──
const hexOf = (c) => (c[0] << 16) | (c[1] << 8) | c[2];
const lift = (c, k) => c.map((v) => Math.min(255, Math.round(v * k)));
const FIN = [
  { name: "Alpha Steel", slug: "alpha_steel", code: "73698", swatch: "#a4a8ac", door: { metal: 0.35, rough: 0.42 }, k: 1.0, kp: 1.0, ks: 0.6 },
  { name: "Gravity Black", slug: "gravity_black", code: "73845", swatch: "#26272a", door: { metal: 0.3, rough: 0.45 }, k: 1.0, kp: 1.0 },
].map((f) => {
  const c = C.finishes[f.slug], { k, kp } = f;
  return { ...f, side: hexOf(lift(c.side, k)), top: hexOf(lift(c.side, k * 0.95)), stand: hexOf(lift(c.stand, f.ks ?? kp)), cap: hexOf(lift(c.cap, kp)),
    capB: hexOf(lift(c.capB, kp)), edge: hexOf(lift(c.edge, kp)) };
});
const F0 = FIN[0];

// ── materials ──
const sidePaint = mat("SidePaint", F0.side, { metal: 0.3, rough: 0.45 });
const topPaint = mat("TopPaint", F0.top, { metal: 0.15, rough: 0.6 });
const backPaint = mat("BackPaint", 0x2a2b2e, { metal: 0.1, rough: 0.7 });
const standM = mat("StandPlastic", F0.stand, { rough: 0.22 });
const capM = mat("DoorCap", F0.cap, { rough: 0.35 });
const capBM = mat("DoorCapBottom", F0.capB, { metal: 0.3, rough: 0.4 });
const doorEdge = mat("DoorEdge", F0.edge, { metal: 0.3, rough: 0.42 });
const printM = mat("DoorFace", 0xffffff, { metal: F0.door.metal, rough: F0.door.rough });
const housingM = mat("HousingBlack", 0x141518, { rough: 0.35 });
const glassBlack = mat("PanelGlass", 0x0c0d0f, { metal: 0.1, rough: 0.08 });   // the touch panel's black glass
const stripM = mat("VitaMagicBar", 0xffffff, { metal: 0.3, rough: 0.25 });
// the panel's prints, redrawn at 12 px per mm (tex_whirlpool_73698.py); colours.json "decals": [w, h, cx, cy] in mm from
// the housing's (or the bar's) top left
const DEC = {};
for (const k of ["mark", "keys", "sense", "bartext"]) DEC[k] = mat("Decal_" + k, 0xffffff, { rough: 0.3, opacity: 0.999 });
const chrome = mat("Chrome", 0xdfe2e5, { metal: 0.6, rough: 0.2 });
const liner = mat("Liner", 0xf1f3f5, { rough: 0.6 });
const linerDk = mat("LinerGrey", 0xdde1e5, { rough: 0.62 });
const gasket = mat("Gasket", 0x8d9196, { rough: 0.85 });
const baseDark = mat("BaseDark", 0x1b1c1f, { rough: 0.8 });
const slotDark = mat("SlotDark", 0x0e0f11, { rough: 0.7 });
const glass = mat("TemperedGlass", 0xa9cdd6, { rough: 0.05, opacity: 0.55, side: THREE.DoubleSide });
const white = mat("WhitePlastic", 0xf6f7f8, { rough: 0.45 });
const clear = mat("ClearPlastic", 0xc3d0da, { rough: 0.12, opacity: 0.5, side: THREE.DoubleSide });
const clearLite = mat("ClearPlasticLight", 0xdfe7ee, { rough: 0.12, opacity: 0.26, side: THREE.DoubleSide });
const frosted = mat("Frosted", 0xe6edf1, { rough: 0.45, opacity: 0.78 });
const silverTrim = mat("SilverTrim", 0xc9cdd2, { metal: 0.5, rough: 0.3 });   // the MAGIC CHILL tray's front (open photo: silver)
const eggTrayM = mat("EggTray", 0xe9edf0, { rough: 0.35, opacity: 0.9 });     // the egg tray (open photo: white)
const pinM = mat("Hinge", 0x2a2b2e, { metal: 0.5, rough: 0.4 });
const lockM = mat("LockBody", 0xb9bcc0, { metal: 0.6, rough: 0.3 });
const slotM = mat("LockSlot", 0x202124, { rough: 0.6 });
const lampM = mat("LampCover", 0xf3e3a6, { rough: 0.4, emissive: 0xf3e3a6, emissiveIntensity: 0.35 });   // warm in the open photo
const drawerBin = mat("DrawerBasket", 0x2c2d30, { rough: 0.6 });
const PR = {};
for (const k of Object.keys(C.prints)) PR[k.slice(6)] = mat("Print_" + k.slice(6), 0xffffff, { rough: 0.5, opacity: 0.999 });
const aspect = Object.fromEntries(Object.entries(C.prints).map(([k, v]) => [k.slice(6), v]));

const root = group("Whirlpool73698");
const cab = group("Cabinet");
root.add(cab);
const plane = (name, w, h, m, x, y, z) => mesh(name, flipV(new THREE.PlaneGeometry(w, h)), m, x, y, z);
const print = (name, key, w, x, y, z, back = false) => { const p = plane(name, w, w / aspect[key], PR[key], x, y, z); if (back) p.rotation.y = Math.PI; return p; };
const cyl = (name, rt, rb, h, m, x, y, z, seg = 18) => mesh(name, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);

// ── the base stand: its sides, back and deck, the corner legs and the feet; its front is the drawer ──
const stand = group("BaseStand");
cab.add(stand);
const zStandFront = zFace - 0.004, zStandBack = zBack + 0.004;   // the stand's front 4 mm behind the door's face (3/4 views)
// front: the corner pieces 58 mm across, the feet 43 mm across and 25 mm tall, the deck's front edge 4 mm over the slot
const sw = 0.541, sT = 0.012, footH = 0.025, footW = 0.043, cornerW = 0.058, deckT = 0.004, slotTop = standTop - deckT;
{
  const sd = zStandFront - zStandBack, zc = (zStandFront + zStandBack) / 2;
  for (const sx of [-1, 1]) stand.add(box("StandSide", sT, standTop - footH, sd, standM, sx * (sw / 2 - sT / 2), footH + (standTop - footH) / 2, zc));
  stand.add(box("StandBack", sw - 2 * sT - 0.002, standTop - footH, sT, standM, 0, footH + (standTop - footH) / 2, zStandBack + sT / 2));
  stand.add(box("StandDeck", sw - 2 * sT, deckT, sd - sT, standM, 0, standTop - deckT / 2, zc + sT / 2));
  for (const sx of [-1, 1]) {
    stand.add(box("StandLeg", cornerW - sT, slotTop - footH, 0.03, standM, sx * (sw / 2 - sT - (cornerW - sT) / 2), footH + (slotTop - footH) / 2, zStandFront - 0.015));
    stand.add(box("Foot", footW, footH, 0.045, standM, sx * (W / 2 - footW / 2), footH / 2, zStandFront - 0.0225));
    stand.add(box("FootRear", footW, footH, 0.045, standM, sx * (W / 2 - footW / 2), footH / 2, zStandBack + 0.0225));
  }
}
// the drawer: its front between the corner pieces from 22 mm up to the chrome lip at 105-111 mm, the dark grip slot
// over it up to the deck (alpha front: 111-143 mm), the basket behind
const drawer = group("BaseDrawer");
cab.add(drawer);
const drX = sw / 2 - cornerW - 0.001, drBot = 0.022, lipY0 = 0.105, lipY1 = 0.111, drT = 0.018, drTop = slotTop - 0.001;
{
  const zf = zStandFront - 0.001 - drT / 2;
  drawer.add(box("DrawerFront", 2 * drX, lipY0 - drBot, drT, standM, 0, (drBot + lipY0) / 2, zf));
  drawer.add(box("DrawerLip", 2 * drX, lipY1 - lipY0, drT, chrome, 0, (lipY0 + lipY1) / 2, zf));
  drawer.add(box("DrawerGripBack", 2 * drX - 0.004, drTop - lipY1, 0.006, slotDark, 0, (lipY1 + drTop) / 2, zf - drT / 2 - 0.02));
  drawer.add(box("DrawerGripFloor", 2 * drX - 0.004, 0.004, 0.02, slotDark, 0, lipY1 - 0.002, zf - drT / 2 - 0.01));
  const bw = 2 * drX - 0.02, bd = 0.44, z1 = zf - drT / 2 - 0.023, z0 = z1 - bd, fl = 0.019, ht = drTop - fl;
  drawer.add(box("DrawerBinFloor", bw, 0.004, bd, drawerBin, 0, fl + 0.002, (z0 + z1) / 2));
  for (const sx of [-1, 1]) drawer.add(box("DrawerBinSide", 0.004, ht, bd, drawerBin, sx * (bw / 2 - 0.002), fl + ht / 2, (z0 + z1) / 2));
  drawer.add(box("DrawerBinBack", bw, ht, 0.004, drawerBin, 0, fl + ht / 2, z0 + 0.002));
  drawer.add(box("DrawerBinFront", bw, lipY1 - fl, 0.004, drawerBin, 0, fl + (lipY1 - fl) / 2, z1 - 0.002));
}

// ── the cabinet: black painted steel outside, white inside ──
const shellH = cabTop - standTop, shellMid = standTop + shellH / 2, zMid = zBack + Dc / 2;
cab.add(faced("SideLeft", wall, shellH, Dc, [liner, sidePaint, topPaint, baseDark, sidePaint, backPaint], -Wc / 2 + wall / 2, shellMid, zMid));
cab.add(faced("SideRight", wall, shellH, Dc, [sidePaint, liner, topPaint, baseDark, sidePaint, backPaint], Wc / 2 - wall / 2, shellMid, zMid));
cab.add(faced("Top", Wc - 2 * wall, cabTop - ceil, Dc, [liner, liner, topPaint, liner, sidePaint, backPaint], 0, (cabTop + ceil) / 2, zMid));
cab.add(faced("Base", Wc - 2 * wall, floorTop - standTop - 0.002, Dc, [liner, liner, liner, baseDark, sidePaint, backPaint], 0, standTop + 0.002 + (floorTop - standTop - 0.002) / 2, zMid));
cab.add(faced("BackWall", Wc - 2 * wall, ceil - floorTop, backT, [liner, liner, liner, liner, liner, backPaint], 0, (ceil + floorTop) / 2, zBack + backT / 2));
// the lock's catch on the cabinet's left front edge (open photo: two dots at the door lock's height)
for (const dy of [-0.007, 0.007]) cab.add(cyl("LockCatch", 0.0022, 0.0022, 0.002, slotM, -Wc / 2 + 0.008, 0.93 + dy, zFront + 0.001, 12).rotateX(Math.PI / 2));
// the hinges: the cover on the cabinet's top at the right (3/4 views: level with the door's top), the bottom bracket
// under the door's right corner on the stand
cab.add(box("HingeCoverTop", 0.06, H - cabTop - 0.001, 0.06, capM, Wc / 2 - 0.03, cabTop + (H - cabTop - 0.001) / 2, zFront - 0.03));
cab.add(box("HingeBottom", 0.04, 0.0016, zDoor + 0.03 - (zFront - 0.02), pinM, Wc / 2 - 0.02, standTop + 0.0008, (zDoor + 0.03 + zFront - 0.02) / 2));

// ── inside ──
const rails = (parent, name, yTop, z0, z1) => { for (const sx of [-1, 1]) parent.add(box(name, 0.01, 0.012, z1 - z0, linerDk, sx * (inW / 2 - 0.005), yTop - 0.012, (z0 + z1) / 2)); };
// the freezer box across the top, its flap on the left part, the sensor and the lamp on the strip right of it
const fbX0 = -inW / 2 + 0.0265, fbX1 = inW / 2, fbD = 0.29, fbZ1 = zIn + fbD, flX1 = 0.17, wt = 0.01;
{
  const w = fbX1 - fbX0, xc = (fbX0 + fbX1) / 2, h = fbTop - fbBot, zc = zIn + fbD / 2;
  cab.add(box("FreezerBoxTop", w, wt, fbD, white, xc, fbTop - wt / 2, zc));
  cab.add(box("FreezerBoxFloor", w, wt, fbD, white, xc, fbBot + wt / 2, zc));
  cab.add(box("FreezerBoxLeft", wt, h - 2 * wt, fbD, white, fbX0 + wt / 2, (fbBot + fbTop) / 2, zc));
  cab.add(box("FreezerBoxStrip", fbX1 - flX1, h - 2 * wt, fbD, white, (flX1 + fbX1) / 2, (fbBot + fbTop) / 2, zc));
  cab.add(box("FreezerBoxBand", flX1 - fbX0 - wt, 0.016, 0.012, white, (fbX0 + wt + flX1) / 2, fbTop - wt - 0.008, fbZ1 - 0.006));
  cab.add(box("Sensor", 0.022, 0.022, 0.004, linerDk, (flX1 + fbX1) / 2, 1.217, fbZ1 + 0.002));
  cab.add(box("LampCover", 0.03, 0.036, 0.006, lampM, (flX1 + fbX1) / 2, 1.117, fbZ1 + 0.003));
}
// the flap: clear, AUTO DEFROST on it and white slats across it, hinged on its left edge (ESTIMATED)
const flap = group("FreezerFlap", fbX0 + wt, 0, fbZ1);
{
  const w = flX1 - fbX0 - wt, y0 = fbBot + wt, y1 = fbTop - wt - 0.016;
  flap.add(box("FlapPanel", w, y1 - y0, 0.004, clear, w / 2, (y0 + y1) / 2, 0.002));
  flap.add(box("FlapFrameL", 0.012, y1 - y0, 0.007, frosted, 0.006, (y0 + y1) / 2, 0.0035));
  flap.add(box("FlapFrameR", 0.012, y1 - y0, 0.007, frosted, w - 0.006, (y0 + y1) / 2, 0.0035));
  for (let i = 0; i < 7; i++) {
    const y = y0 + 0.02 + i * (y1 - y0 - 0.04) / 6;
    if (Math.abs(y - (y0 + (y1 - y0) * 0.55)) < 0.016) continue;   // the print's line
    flap.add(box("FlapSlat", w - 0.03, 0.003, 0.002, frosted, w / 2, y, 0.005));
  }
  flap.add(print("PrintAutoDefrost", "autodefrost", 0.07, w / 2, y0 + (y1 - y0) * 0.55, 0.0047));
}
cab.add(flap);

const trays = group("FridgeTrays");
cab.add(trays);
function glassShelf(parent, name, yTop) {
  const z0 = zIn + 0.002, z1 = frontFridge, w = inW - 0.014;
  parent.add(box(name, w, 0.006, z1 - 0.012 - z0, glass, 0, yTop - 0.003, (z0 + z1 - 0.012) / 2));
  parent.add(box(name + "Trim", w, 0.014, 0.012, clearLite, 0, yTop - 0.006, z1 - 0.006));
  for (const sx of [-1, 1]) parent.add(box(name + "Side", 0.008, 0.012, z1 - z0, white, sx * (w / 2 - 0.004), yTop - 0.006, (z0 + z1) / 2));
  rails(cab, name + "Rail", yTop - 0.006, zIn, z1 - 0.01);
}
glassShelf(trays, "Shelf1", s1);
glassShelf(cab, "Shelf2", s2);
// the MAGIC CHILL tray under the freezer box: clear, a silver front with its print
const ctZ0 = zIn + 0.02, ctZ1 = fbZ1 + 0.015, ctW = inW - 0.02, ctZ = (ctZ0 + ctZ1) / 2;
{
  const hh = mzTop - mzBot - 0.008;
  trays.add(box("ChillFloor", ctW, 0.004, ctZ1 - ctZ0, clear, 0, mzBot + 0.002, ctZ));
  for (const sx of [-1, 1]) trays.add(box("ChillSide", 0.004, hh, ctZ1 - ctZ0, clear, sx * (ctW / 2 - 0.002), mzBot + hh / 2, ctZ));
  trays.add(box("ChillBack", ctW, hh, 0.004, clear, 0, mzBot + hh / 2, ctZ0 + 0.002));
  trays.add(box("ChillFront", ctW, hh - 0.022, 0.004, clearLite, 0, mzBot + (hh - 0.022) / 2, ctZ1 - 0.002));
  trays.add(box("ChillFrontBand", ctW, 0.022, 0.006, silverTrim, 0, mzBot + hh - 0.011, ctZ1 - 0.003));
  trays.add(print("PrintMagicChill", "magicchill", 0.075, 0, mzBot + hh - 0.011, ctZ1 + 0.0007));
  for (const sx of [-1, 1]) cab.add(box("ChillRunner", 0.012, 0.008, ctZ1 - ctZ0, linerDk, sx * (inW / 2 - 0.006), mzTop - 0.002, ctZ));
}
// the crisper cover: glass in a grey frame
{
  const z0 = zIn + 0.002, z1 = frontFridge, w = inW - 0.014;
  cab.add(box("CrisperCover", w - 0.03, 0.005, z1 - 0.03 - z0, glass, 0, sCover - 0.0025, (z0 + z1 - 0.014) / 2));
  for (const sx of [-1, 1]) cab.add(box("CrisperCoverFrame", 0.015, 0.008, z1 - 0.014 - z0, linerDk, sx * (w / 2 - 0.0075), sCover - 0.004, (z0 + z1 - 0.014) / 2));
  cab.add(box("CrisperCoverBand", w, 0.02, 0.014, linerDk, 0, sCover - 0.01, z1 - 0.007));
  rails(cab, "CrisperCoverRail", sCover - 0.008, zIn, z1 - 0.01);
}
// the crisper (FzBox* are the names qa_bounds reads), its zeolite pod on the front's left
const vbW = inW - 0.016, vbZ0 = zIn + 0.01, vbZ1 = frontFridge, vbD = vbZ1 - vbZ0, vbZ = (vbZ0 + vbZ1) / 2;
{
  const hh = vbTop - vbBottom;
  trays.add(box("FzBoxFloor", vbW, 0.004, vbD, clear, 0, vbBottom + 0.002, vbZ));
  trays.add(box("FzBoxBack", vbW, hh, 0.004, clear, 0, vbBottom + hh / 2, vbZ0 + 0.002));
  trays.add(box("FzBoxL", 0.004, hh, vbD, clear, -vbW / 2 + 0.002, vbBottom + hh / 2, vbZ));
  trays.add(box("FzBoxR", 0.004, hh, vbD, clear, vbW / 2 - 0.002, vbBottom + hh / 2, vbZ));
  trays.add(box("FzBoxFront", vbW, hh - 0.012, 0.004, clearLite, 0, vbBottom + (hh - 0.012) / 2, vbZ1 - 0.002));
  trays.add(box("FzBoxRim", vbW + 0.006, 0.012, 0.008, frosted, 0, vbTop - 0.006, vbZ1 - 0.002));
  trays.add(print("PrintGardenFresh", "gardenfresh", 0.1, -0.02, vbBottom + hh * 0.62, vbZ1 + 0.0007));
  trays.add(cyl("ZeolitePod", 0.022, 0.022, 0.016, white, -0.16, vbBottom + hh * 0.42, vbZ1 - 0.012, 28).rotateX(Math.PI / 2));
  trays.add(box("ZeoliteTag", 0.036, 0.012, 0.002, linerDk, -0.16, vbBottom + hh * 0.42 + 0.036, vbZ1 - 0.005));
}

// ── groceries (stock_lg.mjs, food.mjs) ──
const stock = LGStock({ T3: `${TEX}/lg_glt3426`, TF: `${TEX}/food`, BR: `${TEX}/brands`, BRT: `${TEX}/brands/small` });
const vbFloor = vbBottom + 0.004;
stock.shelves(trays, {
  zIn1: zIn, inW, inD: frontFridge - zIn, s1: s1 - 0.0025, s2: s2 - 0.0025, s3: sCover - 0.003, fz: vbFloor, fit: true,
  vz0: vbZ0 + 0.02, vk: 0.65,
  shelfB: { hw: inW / 2 - 0.03, z0: zIn + 0.02, z1: frontFridge - 0.015 },
  drawerB: { hw: vbW / 2 - 0.014, z0: vbZ0 + 0.02, z1: vbZ1 - 0.021, y0: vbFloor },
  drawerCeil: sCover - 0.022 - vbFloor,
});
for (const n of ["Shelf2Stock", "Shelf3Stock"]) { const g = trays.getObjectByName(n); trays.remove(g); cab.add(g); }
stock.freezer(cab, { fit: true, zIn1: zIn, floor: fbBot + wt, top: fbTop, box: { hw: (flX1 - fbX0) / 2 - 0.03, z0: zIn + 0.02, z1: fbZ1 - 0.02 } });

root.updateMatrixWorld(true);
const bbox = (o) => new THREE.Box3().setFromObject(o);
function row(items, x0, x1, z0) {
  const bs = items.map(bbox), w = bs.reduce((s, b) => s + b.max.x - b.min.x, 0), gp = (x1 - x0 - w) / (items.length + 1);
  if (gp < 0.006) console.warn(`row: ${items.map((o) => o.name)} leave ${(gp * 1000).toFixed(0)} mm between them`);
  let x = x0 + gp, dep = 0;
  items.forEach((o, i) => { const b = bs[i]; o.position.x += x - b.min.x; o.position.z += z0 - b.min.z; x += b.max.x - b.min.x + gp; dep = Math.max(dep, b.max.z - b.min.z); });
  return dep;
}
const kids = (g, name) => g.children.filter((o) => o.name === name);
const drop = (...os) => os.forEach((o) => o && o.parent.remove(o));
const hw = inW / 2 - 0.03, z0 = zIn + 0.02;
{ // the top shelf has 128 mm under the MAGIC CHILL tray: the tiffin and the batter pouch are too tall; butter and curd
  // cups go in the tray
  const g = trays.getObjectByName("Shelf1Stock");
  drop(g.getObjectByName("Tiffin"), g.getObjectByName("IdBatterPouch1"));
  stock.fresh0(trays, { y: mzBot + 0.004, z: 0 });
  root.updateMatrixWorld(true);
  const f = trays.getObjectByName("F0Stock"), [c0, c1, c2] = kids(f, "AmulMastiCup");
  drop(f.getObjectByName("AmulButter2"), f.getObjectByName("AmulCheese"));
  row([f.getObjectByName("AmulButter1"), c0, c1, c2], -ctW / 2 + 0.01, ctW / 2 - 0.01, ctZ0 + 0.02);
}
{
  const g = cab.getObjectByName("Shelf2Stock");
  drop(g.getObjectByName("RnrBiryani"));
  const d1 = row([g.getObjectByName("CoconutHalf"), g.getObjectByName("WatermelonHalf")], -hw, hw, z0);
  row([g.getObjectByName("NandhanaPalace"), g.getObjectByName("NandhanaPalace2")], -hw, hw, z0 + d1 + 0.03);
}
{ // on the crisper cover (194 mm under the second shelf): the grapes, apples, oranges and lemons, as Whirlpool's stocked
  // photo puts fruit there
  const g = cab.getObjectByName("Shelf3Stock");
  const [a0, a1, a2, a3, a4] = kids(g, "Apple"), [o0, o1, o2] = kids(g, "Orange"), [l0, l1] = kids(g, "Lemon");
  drop(g.getObjectByName("AmulMastiDahi"), g.getObjectByName("Bananas"), a3, a4, o2, l1);
  const d1 = row([o0, g.getObjectByName("Grapes"), a0, a1], -hw, hw, z0);
  row([o1, a2, l0], -hw, hw, z0 + d1 + 0.03);
}
// the crisper: the curry leaves find no steady spot in its heap, so they stay out
drop(trays.getObjectByName("FreshZoneStock").getObjectByName("CurryLeaves"));
{ // the freezer box is 370 mm wide inside the flap: the two tubs stacked and the peas beside them
  const f = cab.getObjectByName("FreezerStock");
  drop(f.getObjectByName("ViswasParotta"), f.getObjectByName("NityaParotta"), cab.getObjectByName("OnFreezerShelf"));
  const t0 = f.getObjectByName("AmulVanillaMagic"), t1 = f.getObjectByName("AmulRajbhog"), peas = f.getObjectByName("FreshoGreenPeas");
  row([t0, peas], fbX0 + wt + 0.012, flX1 - 0.012, zIn + 0.03);
  t1.position.x = t0.position.x; t1.position.z = t0.position.z;
}

// ── the door: hinged on the right, the top cap, the steel face with the control housing cut into its top, the bottom cap ──
const pw = Wc - 0.001, dh = H - doorBot;
const fridgeDoor = group("FridgeDoor", Wc / 2 - 0.0005, doorBot, zDoor);
{
  const hx0 = -pw + HX0, hx1 = -pw + HX1, hy0 = HY0 - doorBot, fy0 = faceBot - doorBot, fy1 = faceTop - doorBot;
  // the body: full thickness round the housing, the housing's floor rd behind the face
  const rect = new THREE.Shape();
  rect.moveTo(-pw, 0); rect.lineTo(0, 0); rect.lineTo(0, dh); rect.lineTo(-pw, dh); rect.lineTo(-pw, 0);
  fridgeDoor.add(mesh("DoorBody", new THREE.ExtrudeGeometry(rect, { depth: doorT - rd, bevelEnabled: false }), [liner, doorEdge]));
  const u = new THREE.Shape();   // the front rd of the door: the outline with the housing's notch
  u.moveTo(-pw, 0); u.lineTo(0, 0); u.lineTo(0, dh); u.lineTo(hx1, dh); u.lineTo(hx1, hy0); u.lineTo(hx0, hy0); u.lineTo(hx0, dh); u.lineTo(-pw, dh); u.lineTo(-pw, 0);
  fridgeDoor.add(mesh("DoorFront", new THREE.ExtrudeGeometry(u, { depth: rd, bevelEnabled: false }), [doorEdge, doorEdge], 0, 0, doorT - rd));
  // the steel face between the caps, round the housing
  const fs_ = new THREE.Shape();
  fs_.moveTo(-pw, fy0); fs_.lineTo(0, fy0); fs_.lineTo(0, fy1); fs_.lineTo(hx1, fy1); fs_.lineTo(hx1, hy0); fs_.lineTo(hx0, hy0); fs_.lineTo(hx0, fy1); fs_.lineTo(-pw, fy1); fs_.lineTo(-pw, fy0);
  const face = new THREE.ShapeGeometry(fs_, 2), p = face.attributes.position, uv = face.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + pw) / pw, (fy1 - p.getY(i)) / (fy1 - fy0));
  fridgeDoor.add(mesh("DoorSteelFace", face, printM, 0, 0, doorT + 0.0007));
  // the caps: 16 mm black at the top (over the housing too), 11 mm at the bottom, 1 mm proud of the face
  fridgeDoor.add(box("DoorCapTop", pw, capT, doorT + 0.002, capM, -pw / 2, dh - capT / 2, doorT / 2 + 0.0005));
  fridgeDoor.add(box("DoorCapBottom", pw, capB, doorT + 0.002, capBM, -pw / 2, capB / 2, doorT / 2 + 0.0005));
  // the housing: black walls lining the notch, a 3 mm bezel round it at the face, the glass 3 mm behind the face, the
  // dark band at the housing's floor, the VitaMagic bar standing proud
  const hw_ = hx1 - hx0, hcx = (hx0 + hx1) / 2, hh_ = fy1 - hy0, bz = doorT - rd;
  for (const sx of [-1, 1]) fridgeDoor.add(box("HousingWall", 0.002, hh_, rd, housingM, hcx + sx * (hw_ / 2 - 0.001), hy0 + hh_ / 2, bz + rd / 2));
  fridgeDoor.add(box("HousingWallBottom", hw_ - 0.004, 0.002, rd, housingM, hcx, hy0 + 0.001, bz + rd / 2));
  for (const sx of [-1, 1]) fridgeDoor.add(box("HousingBezel", 0.003, hh_, 0.0015, housingM, hcx + sx * (hw_ / 2 - 0.0015), hy0 + hh_ / 2, doorT + 0.00075));
  fridgeDoor.add(box("HousingBezelBottom", hw_ - 0.006, 0.003, 0.0015, housingM, hcx, hy0 + 0.0015, doorT + 0.00075));
  const iw = hw_ - 0.004, gz = doorT - 0.003, gy0 = GY0 - doorBot;
  // the glass: black, its front 3 mm behind the door's face, a chrome line along its foot; the prints 0.9 mm off it
  fridgeDoor.add(box("PanelGlassBody", iw, fy1 - gy0, gz - bz - 0.001, glassBlack, hcx, (gy0 + fy1) / 2, bz + (gz - bz - 0.001) / 2 + 0.0005));
  fridgeDoor.add(box("PanelChromeLine", iw - 0.012, 0.0012, 0.0008, chrome, hcx, gy0 + 0.0009, gz - 0.0001));
  fridgeDoor.add(plane("PanelBand", iw, gy0 - hy0 - 0.002, housingM, hcx, (hy0 + 0.002 + gy0) / 2, bz + 0.0007));
  const hsx = hw_ / 0.438;   // the close-up's housing is 438 mm across
  for (const k of ["mark", "keys", "sense"]) {
    const [w, h, cx, cy] = C.decals[k];
    fridgeDoor.add(plane("PanelPrint_" + k, (w / 1000) * hsx, h / 1000, DEC[k], hx0 + (cx / 1000) * hsx, fy1 - cy / 1000, gz - 0.0005 + 0.0009));
  }
  // the bar: 423 mm across, 33 mm tall, its front 5 mm proud of the face, strip.jpg on its front
  const by0 = BY0 - doorBot, by1 = BY1 - doorBot, bw_ = 0.423, bzf = doorT + barOut;
  fridgeDoor.add(box("VitaMagicBarBody", bw_, by1 - by0, bzf - bz - 0.002, chrome, hcx, (by0 + by1) / 2, bz + 0.001 + (bzf - bz - 0.002) / 2));
  fridgeDoor.add(plane("VitaMagicBarFace", bw_, by1 - by0, stripM, hcx, (by0 + by1) / 2, bzf));
  { const [w, h, cx, cy] = C.decals.bartext; fridgeDoor.add(plane("VitaMagicBarWords", w / 1000, h / 1000, DEC.bartext, hcx - bw_ / 2 + cx / 1000, by1 - cy / 1000, bzf + 0.0009)); }
  // the lock on the door's left side (3/4 views: a small light square 930 mm up), its key slot
  fridgeDoor.add(box("SideLock", 0.002, 0.016, 0.013, lockM, -pw - 0.001, 0.93 - doorBot, doorT / 2));
  fridgeDoor.add(plane("SideLockSlot", 0.003, 0.008, slotM, -pw - 0.0021, 0.93 - doorBot, doorT / 2).rotateY(-Math.PI / 2));
  // inside: the gasket in the gap, the liner, the racks
  fridgeDoor.add(box("GasketT", pw - 0.04, 0.014, gap, gasket, -pw / 2, dh - 0.02, -gap / 2));
  fridgeDoor.add(box("GasketB", pw - 0.04, 0.014, gap, gasket, -pw / 2, 0.02, -gap / 2));
  fridgeDoor.add(box("GasketL", 0.014, dh - 0.04, gap, gasket, -pw + 0.021, dh / 2, -gap / 2));
  fridgeDoor.add(box("GasketR", 0.014, dh - 0.04, gap, gasket, -0.021, dh / 2, -gap / 2));
  fridgeDoor.add(box("DoorLiner", pw - 0.07, dh - 0.07, 0.012, liner, -pw / 2, dh / 2, -0.01));
}
const bwid = pw - 0.1;
const inside = (dep) => [-pw / 2 - bwid / 2 + 0.004, -pw / 2 + bwid / 2 - 0.004, -(linerFace + dep / 2)];
const EGGS = [0, 1, 2, 3, 4, 5].map((i) => -pw / 2 - bwid / 2 + 0.03 + i * 0.045);   // the egg tray on the free side
BINS.forEach((b, i) => {
  const zc = -linerFace - b.d / 2, zl = -linerFace - b.d;
  const [bx0, bx1] = b.part ? [-b.part[1], -b.part[0]] : [-pw / 2 - bwid / 2, -pw / 2 + bwid / 2], bw = bx1 - bx0, bx = (bx0 + bx1) / 2;
  fridgeDoor.add(box(`DoorBin${i}Floor`, bw, 0.004, b.d, clear, bx, b.f + 0.002, zc));
  fridgeDoor.add(box(`DoorBin${i}Lip`, bw, b.h * 0.8, 0.004, clear, bx, b.f + b.h * 0.4, zl + 0.002));
  fridgeDoor.add(box(`DoorBin${i}Rim`, bw, 0.007, 0.005, frosted, bx, b.f + b.h * 0.8 - 0.0035, zl + 0.0025));
  for (const sx of [-1, 1]) fridgeDoor.add(box(`DoorBin${i}End`, 0.004, b.h, b.d, clear, bx + sx * (bw / 2 - 0.002), b.f + b.h / 2, zc));
  if (b.print) fridgeDoor.add(print(`PrintRack${i}`, b.print, b.pw, -pw + 0.16, b.f + b.h * 0.45, zl - 0.0007, true));
  // the egg tray's cups in the rack's floor
  if (b.eggs) for (const x of EGGS) { const c = mesh("EggCup", new THREE.SphereGeometry(0.02, 12, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), eggTrayM, x, b.f, zc); c.scale.y = 0.7; fridgeDoor.add(c); }
});
// eggs in the EASY RACK, jars in the BIG BOTTLE RACK, bottles in the BOTTLE RACK, cans in the MASALA BIN
stock.doorFridge(fridgeDoor, { fit: true, eggY: BINS[0].f, eggX: EGGS, eggDY: 0, eggTurn: Math.PI / 2, jarY: BINS[2].f, botY: BINS[3].f, canY: BINS[4].f,
  deps: { egg: BINS[0].d, jar: BINS[2].d, bottle: BINS[3].d, can: BINS[4].d }, inside });
root.add(fridgeDoor);
{ // the bottle rack takes the bottles but not the milk carton
  drop(fridgeDoor.getObjectByName("AmulTaaza"));
  root.updateMatrixWorld(true);
  const items = ["Coke", "Fanta", "Bisleri", "RealMango", "RealMixedFruit"].map((n) => fridgeDoor.getObjectByName(n)).filter(Boolean);
  const [x0, x1] = inside(BINS[3].d).map((v) => v + fridgeDoor.position.x), bs = items.map(bbox), w = bs.reduce((t, b) => t + b.max.x - b.min.x, 0), gp = (x1 - x0 - w) / (items.length + 1);
  let x = x0 + gp;
  items.forEach((o, i) => { o.position.x += x - bs[i].min.x; x += bs[i].max.x - bs[i].min.x + gp; });
}
// the base drawer: onions on the left, potatoes on the right, one layer at its front (copies of the crisper's own)
{
  const fz = trays.getObjectByName("FreshZoneStock");
  const on = fz.children.filter((o) => o.name === "Onion"), po = fz.children.filter((o) => o.name === "Potato");
  const zf = zStandFront - 0.001 - drT - 0.023, fl = 0.019 + 0.004;
  const place = (src, name, xs, zs) => {
    let k = 0;
    for (const z of zs) for (const x of xs) {
      const o = src[k++ % src.length].clone();
      o.name = name; o.position.set(x, 0, z); o.rotation.y = 0.7 * k;
      drawer.add(o);
      o.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(o);
      o.position.y += fl + 0.0005 - b.min.y;
    }
  };
  place(on, "Onion", [-0.135, -0.045], [zf - 0.08, zf - 0.16]);
  place(po, "Potato", [0.045, 0.135], [zf - 0.08, zf - 0.16]);
}

const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
{ // bake tilted leaves (as the 207 L) so qa_fit measures the real extent
  const c = trays.getObjectByName("Cauliflower");
  if (c) for (const m of c.children) if (m.isMesh && (m.rotation.x || m.rotation.z)) {
    m.updateMatrix(); m.geometry = m.geometry.clone().applyMatrix4(m.matrix);
    m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
  }
}
const textures = {
  DoorFace: `${T}/door_${F0.slug}.jpg`, VitaMagicBar: `${T}/bar.jpg`,
  ...Object.fromEntries(Object.keys(DEC).map((k) => ["Decal_" + k, `${T}/${k}.png`])),
  ...Object.fromEntries(Object.keys(PR).map((k) => ["Print_" + k, `${T}/print_${k}.png`])),
  ...stock.textures(),
};
{ const used = new Set(); root.traverse((o) => o.isMesh && [].concat(o.material).forEach((m) => used.add(m.name))); for (const k of Object.keys(textures)) if (!used.has(k)) delete textures[k]; }
// Grain: the steel door's own photo carries its brush lines; the painted sides and top a soft peel, the stand's
// glossy plastic none. The decals carry none.
await exportGLB(root, clips, OUT, textures, { dir: `${TEX}/grain`, materials: {
  SidePaint: { type: "peel_soft" }, TopPaint: { type: "peel_soft" }, BackPaint: { type: "peel_soft" },
} });

// ── the finishes as KHR_materials_variants ──
{
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.read(OUT);
  const R = doc.getRoot();
  const byName = (n) => R.listMaterials().find((m) => m.getName() === n);
  const varExt = doc.createExtension(KHRMaterialsVariants);
  const hex = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map((v) => Math.pow(v, 2.2));
  const VARY = ["DoorFace", "DoorEdge", "DoorCap", "DoorCapBottom", "SidePaint", "TopPaint", "StandPlastic"];
  const base = Object.fromEntries(VARY.map((n) => [n, byName(n)]));
  for (const n of VARY) if (!base[n]) throw new Error(`no material ${n}`);
  const mats = FIN.map((f, i) => {
    const out = {};
    for (const n of VARY) {
      if (i === 0) { out[n] = base[n]; continue; }
      const m = base[n].clone().setName(`${n}_${f.slug}`);
      if (n === "DoorFace") {
        const t = doc.createTexture(`DoorFace_${f.slug}`).setImage(new Uint8Array(fs.readFileSync(`${T}/door_${f.slug}.jpg`))).setMimeType("image/jpeg");
        m.setBaseColorTexture(t).setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(f.door.metal).setRoughnessFactor(f.door.rough);
      }
      if (n === "DoorEdge") m.setBaseColorFactor([...hex(f.edge), 1]);
      if (n === "DoorCap") m.setBaseColorFactor([...hex(f.cap), 1]);
      if (n === "DoorCapBottom") m.setBaseColorFactor([...hex(f.capB), 1]);
      if (n === "SidePaint") m.setBaseColorFactor([...hex(f.side), 1]);
      if (n === "TopPaint") m.setBaseColorFactor([...hex(f.top), 1]);
      if (n === "StandPlastic") m.setBaseColorFactor([...hex(f.stand), 1]);
      out[n] = m;
    }
    return out;
  });
  const variants = FIN.map((f) => varExt.createVariant(f.name));
  let mapped = 0;
  for (const me of R.listMeshes()) for (const p of me.listPrimitives()) {
    const n = VARY.find((k) => p.getMaterial() === base[k]);
    if (!n) continue;
    const list = varExt.createMappingList();
    FIN.forEach((f, i) => list.addMapping(varExt.createMapping().setMaterial(mats[i][n]).addVariant(variants[i])));
    p.setExtension("KHR_materials_variants", list);
    mapped++;
  }
  fs.writeFileSync(OUT, await io.writeBinary(doc));
  console.log(`variants: ${FIN.map((f) => f.name).join(", ")}; ${mapped} primitives mapped;`, (fs.statSync(OUT).size / 1048576).toFixed(2), "MB");
  console.log("finish colours", JSON.stringify(FIN.map((f) => ({ n: f.slug, side: f.side.toString(16), stand: f.stand.toString(16), cap: f.cap.toString(16), edge: f.edge.toString(16) }))));
}
