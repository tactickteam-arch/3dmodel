// Whirlpool 73638: "215 IMPC ROY 5S INV RADIANT STEEL" (Sangeetha's master row), the Icemagic Powercool 192 L 5 star inverter
// single door with the base drawer, in Radiant Steel (73638, the master's) with Wine Blossom (73640) and Purple Blossom
// (73796) as colours of the same body (Whirlpool's own pages for those two: 54.3 W x 136 H x 62 D cm, label DAS19256ITIMC).
// ESTIMATED: Whirlpool shows no page, photo or label for 73638 itself and no open-door photo of this body in any colour, so
//   - the body is the 184 L Icemagic Powercool's (make_whirlpool_73598.mjs: the same 54.3 x 62 cm footprint, base stand,
//     drawer, door with its handle pocket, lock, badge and mark; Whirlpool's 73640 front, set beside the 73598's at the
//     same millimetres, shows the same door), 57 mm taller: the door's features keep their distance from its top, and the
//     inside (freezer box, MILK ZONE, shelves, crisper, door racks) is stretched to the taller cabinet;
//   - Radiant Steel's film, the sides, stand, caps and the pocket's moulding follow how Whirlpool styles its steel single
//     doors of this family (Imperial Steel, 73596), at the tone of Whirlpool's own Radiant Steel front (73694);
//   - the energy label DAS19256ITIMC is shown only on the two Blossom colours, whose pages carry it; Whirlpool names no label
//     for 73638, so Radiant Steel has none (label waits for a store photo).
// Whirlpool publishes no manual, rear photo or door swing: the back is plain, the door's 115 degrees and the flap's left hinge
// are ESTIMATED. Parts and stock as the 73598 (trays come out with their food; the base drawer holds onions and potatoes).
// usage: node make_whirlpool_73638.mjs <entry .json, never products.json> <tex dir> <out.glb>
import fs from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsVariants } from "@gltf-transform/extensions";
import { LGStock } from "./stock_lg.mjs";
import { THREE, mat, mesh, box, faced, group, flipV, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "whirlpool-73638";
const T = `${TEX}/whirlpool_73638`;
const TS = `${TEX}/whirlpool_73598`;                 // the shared marks and prints (the same door, the same racks)
const C = JSON.parse(fs.readFileSync(`${T}/colours.json`, "utf8"));

// ── size (metres) ──
const W = 0.543, Wc = 0.535, H = 1.360, D = 0.620;
const doorT = 0.048, gap = 0.01;                      // the door and the gasket gap (ESTIMATED, 3/4 views)
// the door's face 4.5 mm behind the front, so the pocket's moulding and the lock come to the published 620 mm
const zBack = -D / 2, zDoor = D / 2 - 0.0045 - doorT, zFront = zDoor - gap;   // the door's back at 260 mm, the cabinet's front at 250
const Dc = zFront - zBack;                            // the cabinet: 560 mm
const standTop = 0.156, doorBot = 0.160, cabTop = H - 0.007;
// the 73598 body is 1303 mm: its inside is stretched to this taller cabinet, its door features keep their distance from the top
const SC = (H - standTop) / (1.303 - standTop), SD = (H - doorBot) / (1.303 - doorBot), DH = H - 1.303;
const sy = (y) => standTop + (y - standTop) * SC;
const capT = 0.03, capB = 0.011;                      // the door's top and bottom caps (steel front: 30 and 11 mm)
const faceBot = doorBot + capB, faceTop = H - capT;   // the printed face: 171-1273 mm
const wall = 0.03, backT = 0.045;                     // ESTIMATED (open photo: the opening 490 mm across at its flange)
const floorTop = 0.2, ceil = sy(1.258);                   // the cavity (open photo)
const fbBot = sy(1.041), fbTop = sy(1.252);                   // the freezer box
const mzBot = sy(0.933), mzTop = sy(1.006);                   // the MILK ZONE tray
const s1 = sy(0.796), s2 = sy(0.554);                         // the two glass shelves
const sCover = sy(0.45);                                  // the crisper cover's top
const vbBottom = sy(0.206), vbTop = sy(0.443);                // the crisper
// door racks: floor above the door's bottom edge, lip height, depth (open photo; depths ESTIMATED)
const BINS = [
  { f: 0.972 * SD, h: 0.06, d: 0.08, eggs: true, print: "easyrack" },
  { f: 0.798 * SD, h: 0.06, d: 0.09, print: "easyrack" },
  { f: 0.408 * SD, h: 0.075, d: 0.1, print: "bottlerack" },
  { f: 0.065 * SD, h: 0.06, d: 0.09, print: "masalabin" },
];
const linerFace = 0.016;
const frontFridge = zDoor - linerFace - Math.max(...BINS.map((b) => b.d)) - 0.0075;   // 7.5 mm behind the deepest rack
const inW = Wc - 2 * wall;
const zIn = zBack + backT;

// ── the finishes (colours.json: each read off its own photos; tuned on the renders, NOTES.md) ──
const hexOf = (c) => (c[0] << 16) | (c[1] << 8) | c[2];
const lift = (c, k) => c.map((v) => Math.min(255, Math.round(v * k)));
// k: the sides' lift, kp: the plastic parts' (stand, caps, door edge), kq: the pocket's moulding, its recess and its
// inner wall; each set so the renders match the maker's fronts and 3/4 views
const FIN = [
  { name: "Radiant Steel", slug: "radiant_steel", code: "73638", swatch: "#8d9195", door: { metal: 0.35, rough: 0.42 }, k: 0.9, kp: 0.7, kq: [0.62, 0.32, 0.5] },
  { name: "Wine Blossom", slug: "wine_blossom", code: "73640", swatch: "#6a1c2c", door: { metal: 0, rough: 0.3 }, k: 1.0, kp: 1.0, kq: [1.0, 0.7, 1.25] },
  { name: "Purple Blossom", slug: "purple_blossom", code: "73796", swatch: "#3a1f5c", door: { metal: 0, rough: 0.3 }, k: 1.0, kp: 1.0, kq: [1.0, 0.7, 1.25] },
].map((f) => {
  const c = C.finishes[f.slug], { k, kp, kq } = f;
  return { ...f, side: hexOf(lift(c.side, k)), top: hexOf(lift(c.side, k * 0.95)), stand: hexOf(lift(c.stand, kp)), cap: hexOf(lift(c.cap, kp)),
    capB: hexOf(lift(c.capB, kp)), edge: hexOf(lift(c.cap, kp)),
    pocket: hexOf(lift(c.pocket, kq[0])), recess: hexOf(lift(c.pocket, kq[1])), wall: hexOf(lift(c.pocket, kq[2])) };
});
const F0 = FIN[0];

// ── materials ──
const sidePaint = mat("SidePaint", F0.side, { metal: 0.3, rough: 0.45 });
const topPaint = mat("TopPaint", F0.top, { metal: 0.15, rough: 0.6 });
const backPaint = mat("BackPaint", 0x2a2b2e, { metal: 0.1, rough: 0.7 });
const standM = mat("StandPlastic", F0.stand, { rough: 0.5 });
const capM = mat("DoorCap", F0.cap, { rough: 0.4 });
const capBM = mat("DoorCapBottom", F0.capB, { rough: 0.45 });
const doorEdge = mat("DoorEdge", F0.edge, { rough: 0.4 });
const pocketM = mat("PocketMoulding", F0.pocket, { rough: 0.45 });
const recessM = mat("PocketRecess", F0.recess, { rough: 0.8 });
const recessWallM = mat("PocketRecessWall", F0.wall, { rough: 0.45 });
const printM = mat("DoorFace", 0xffffff, { metal: F0.door.metal, rough: F0.door.rough });
const logoM = mat("WhirlpoolMark", 0xffffff, { rough: 0.35, opacity: 0.999 });
const badgeM = mat("Badge", 0xffffff, { rough: 0.4, opacity: 0.999 });
const chrome = mat("Chrome", 0xeceef0, { metal: 0.35, rough: 0.2 });   // the grip and the lock read near white in every photo
const liner = mat("Liner", 0xf1f3f5, { rough: 0.6 });
const linerDk = mat("LinerGrey", 0xdde1e5, { rough: 0.62 });
const gasket = mat("Gasket", 0x8d9196, { rough: 0.85 });
const baseDark = mat("BaseDark", 0x1b1c1f, { rough: 0.8 });
const glass = mat("TemperedGlass", 0xa9cdd6, { rough: 0.05, opacity: 0.55, side: THREE.DoubleSide });
const white = mat("WhitePlastic", 0xf6f7f8, { rough: 0.45 });
const clear = mat("ClearPlastic", 0xc3d0da, { rough: 0.12, opacity: 0.5, side: THREE.DoubleSide });
const clearLite = mat("ClearPlasticLight", 0xdfe7ee, { rough: 0.12, opacity: 0.26, side: THREE.DoubleSide });
const frosted = mat("Frosted", 0xe6edf1, { rough: 0.45, opacity: 0.78 });
const vent = mat("Vent", 0x2a2c30, { rough: 0.7 });
const eggTrayM = mat("EggTray", 0xb9c6d6, { rough: 0.35, opacity: 0.85 });   // the egg tray in the top rack (open photo: grey-blue)
const pinM = mat("Hinge", 0xc9ccd0, { metal: 0.9, rough: 0.3 });
const lockRing = mat("LockRing", 0xa9adb2, { metal: 0.3, rough: 0.35 });
const slotM = mat("LockSlot", 0x202124, { rough: 0.6 });
const meshM = mat("LampCover", 0xd9dde1, { rough: 0.5 });
const drawerBin = mat("DrawerBasket", 0x55575c, { rough: 0.6 });
const PR = {};
for (const k of Object.keys(C.prints)) PR[k.slice(6)] = mat("Print_" + k.slice(6), 0xffffff, { rough: 0.5, opacity: 0.999 });
const aspect = Object.fromEntries(Object.entries(C.prints).map(([k, v]) => [k.slice(6), v]));
const comb = mat("Honeycomb", 0xffffff, { rough: 0.2, opacity: 0.999, side: THREE.DoubleSide });

const root = group("Whirlpool73638");
const cab = group("Cabinet");
root.add(cab);
const plane = (name, w, h, m, x, y, z) => mesh(name, flipV(new THREE.PlaneGeometry(w, h)), m, x, y, z);
const print = (name, key, w, x, y, z, back = false) => { const p = plane(name, w, w / aspect[key], PR[key], x, y, z); if (back) p.rotation.y = Math.PI; return p; };
const cyl = (name, rt, rb, h, m, x, y, z, seg = 18) => mesh(name, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);

// ── the base stand: its sides, back and deck, the lip along its top, the four feet; its front is the drawer ──
const stand = group("BaseStand");
cab.add(stand);
const zStandFront = D / 2 - 0.006, zStandBack = zBack + 0.004;   // the stand's front 6 mm behind the door's face (3/4 views)
const sw = 0.539, sT = 0.012, footH = 0.025, footW = 0.045, lipH = 0.01;
{
  const sd = zStandFront - zStandBack, zc = (zStandFront + zStandBack) / 2;
  for (const sx of [-1, 1]) stand.add(box("StandSide", sT, standTop - footH, sd, standM, sx * (sw / 2 - sT / 2), footH + (standTop - footH) / 2, zc));
  stand.add(box("StandBack", sw - 2 * sT - 0.002, standTop - footH, sT, standM, 0, footH + (standTop - footH) / 2, zStandBack + sT / 2));
  stand.add(box("StandDeck", sw - 2 * sT, 0.008, sd - sT, standM, 0, standTop - 0.004, zc - sT / 2));
  stand.add(box("StandLip", sw, lipH, 0.02, standM, 0, standTop - lipH / 2, zStandFront - 0.01));
  // the front legs: the stand's corners come down past the drawer to the floor
  for (const sx of [-1, 1]) {
    stand.add(box("StandLeg", footW, standTop - lipH, 0.03, standM, sx * (sw / 2 - footW / 2), (standTop - lipH) / 2, zStandFront - 0.015));
    stand.add(box("Foot", footW + 0.002, footH, 0.045, standM, sx * (W / 2 - (footW + 0.002) / 2), footH / 2, zStandFront - 0.0225));
    stand.add(box("FootRear", footW + 0.002, footH, 0.045, standM, sx * (W / 2 - (footW + 0.002) / 2), footH / 2, zStandBack + 0.0225));
  }
}
// the drawer: its front between the legs with the long grip along its top (front: 340 mm wide), the dark basket behind it
const drawer = group("BaseDrawer");
cab.add(drawer);
// the front's bottom edge 22 mm above the floor and its top 3 mm under the stand's lip (Imperial Steel front photo)
const drX = sw / 2 - footW - 0.002, drBot = 0.0225, drTop = standTop - lipH - 0.002, drT = 0.018, gripW = 0.34, gripY = 0.118;
{
  const zf = zStandFront - 0.002 - drT / 2;
  drawer.add(box("DrawerFront", 2 * drX, gripY - drBot, drT, standM, 0, (drBot + gripY) / 2, zf));
  for (const sx of [-1, 1]) drawer.add(box("DrawerFrontUpper", drX - gripW / 2, drTop - gripY, drT, standM, sx * (gripW / 2 + (drX - gripW / 2) / 2), (gripY + drTop) / 2, zf));
  drawer.add(box("DrawerGripBack", gripW, drTop - gripY, 0.006, standM, 0, (gripY + drTop) / 2, zf - drT / 2 - 0.003));
  drawer.add(box("DrawerGripLip", gripW - 0.002, 0.006, drT + 0.006, standM, 0, drTop - 0.0035, zf - 0.003));
  const bw = 2 * drX - 0.02, bd = 0.44, z1 = zf - drT / 2, z0 = z1 - bd, fl = drBot + 0.006, ht = 0.1;
  drawer.add(box("DrawerBinFloor", bw, 0.004, bd, drawerBin, 0, fl, (z0 + z1) / 2));
  for (const sx of [-1, 1]) drawer.add(box("DrawerBinSide", 0.004, ht, bd, drawerBin, sx * (bw / 2 - 0.002), fl + ht / 2, (z0 + z1) / 2));
  drawer.add(box("DrawerBinBack", bw, ht, 0.004, drawerBin, 0, fl + ht / 2, z0 + 0.002));
}

// ── the cabinet: painted steel outside, white inside ──
const shellH = cabTop - standTop, shellMid = standTop + shellH / 2, zMid = zBack + Dc / 2;
cab.add(faced("SideLeft", wall, shellH, Dc, [liner, sidePaint, topPaint, baseDark, sidePaint, backPaint], -Wc / 2 + wall / 2, shellMid, zMid));
cab.add(faced("SideRight", wall, shellH, Dc, [sidePaint, liner, topPaint, baseDark, sidePaint, backPaint], Wc / 2 - wall / 2, shellMid, zMid));
cab.add(faced("Top", Wc - 2 * wall, cabTop - ceil, Dc, [liner, liner, topPaint, liner, sidePaint, backPaint], 0, (cabTop + ceil) / 2, zMid));
cab.add(faced("Base", Wc - 2 * wall, floorTop - standTop - 0.008, Dc, [liner, liner, liner, baseDark, sidePaint, backPaint], 0, standTop + 0.008 + (floorTop - standTop - 0.008) / 2, zMid));
cab.add(faced("BackWall", Wc - 2 * wall, ceil - floorTop, backT, [liner, liner, liner, liner, liner, backPaint], 0, (ceil + floorTop) / 2, zBack + backT / 2));
// the hinges: the cover on the cabinet's top at the right (front photos: level with the door's top), the bottom bracket
// under the door's right corner on the stand
cab.add(box("HingeCoverTop", 0.06, H - cabTop - 0.001, 0.06, capM, Wc / 2 - 0.03, cabTop + (H - cabTop - 0.001) / 2, zFront - 0.03));
cab.add(box("HingeBottom", 0.04, 0.0025, zDoor + 0.03 - (zFront - 0.02), pinM, Wc / 2 - 0.02, standTop + 0.00125, (zDoor + 0.03 + zFront - 0.02) / 2));

// ── inside ──
const rails = (parent, name, yTop, z0, z1) => { for (const sx of [-1, 1]) parent.add(box(name, 0.01, 0.012, z1 - z0, linerDk, sx * (inW / 2 - 0.005), yTop - 0.012, (z0 + z1) / 2)); };
// the freezer box against the right wall, its flap on the left part, the dial and the lamp's grille on the strip right of it
const fbX0 = -0.2115, fbX1 = inW / 2, fbD = 0.3, fbZ1 = zIn + fbD, flX1 = 0.192, wt = 0.01;
{
  const w = fbX1 - fbX0, xc = (fbX0 + fbX1) / 2, h = fbTop - fbBot, zc = zIn + fbD / 2;
  cab.add(box("FreezerBoxTop", w, wt, fbD, white, xc, fbTop - wt / 2, zc));
  cab.add(box("FreezerBoxFloor", w, wt, fbD, white, xc, fbBot + wt / 2, zc));
  cab.add(box("FreezerBoxLeft", wt, h - 2 * wt, fbD, white, fbX0 + wt / 2, (fbBot + fbTop) / 2, zc));
  cab.add(box("FreezerBoxStrip", fbX1 - flX1, h - 2 * wt, fbD, white, (flX1 + fbX1) / 2, (fbBot + fbTop) / 2, zc));
  cab.add(box("FreezerBoxBand", flX1 - fbX0 - wt, 0.022, 0.012, white, (fbX0 + wt + flX1) / 2, fbTop - wt - 0.011, fbZ1 - 0.006));
  for (let i = 0; i < 7; i++) cab.add(box("FreezerVent", 0.04, 0.007, 0.002, vent, fbX0 + 0.035 + i * 0.056, fbTop - wt - 0.011, fbZ1 + 0.001));
  // the cooling control dial (open photo: 'COOLING CONTROLS' under it; its scale is too small to read, so left plain)
  cab.add(cyl("ThermostatKnob", 0.015, 0.015, 0.014, white, 0.217, sy(1.169), fbZ1 + 0.007, 28).rotateX(Math.PI / 2));
  cab.add(cyl("KnobRing", 0.018, 0.018, 0.003, linerDk, 0.217, sy(1.169), fbZ1 + 0.0015, 28).rotateX(Math.PI / 2));
  cab.add(box("KnobGrip", 0.004, 0.024, 0.005, linerDk, 0.217, sy(1.169), fbZ1 + 0.0165));
  cab.add(box("LampCover", 0.03, 0.04, 0.006, meshM, 0.217, sy(1.069), fbZ1 + 0.003));
}
// the flap: clear, FAST ICE on it, hinged on its left edge (ESTIMATED: its frame is on the box's left in the open photo)
const flap = group("FreezerFlap", fbX0 + wt, 0, fbZ1);
{
  const w = flX1 - fbX0 - wt, y0 = fbBot + wt, y1 = fbTop - wt - 0.022;
  flap.add(box("FlapPanel", w, y1 - y0, 0.004, clear, w / 2, (y0 + y1) / 2, 0.002));
  flap.add(box("FlapFrameL", 0.014, y1 - y0, 0.008, frosted, 0.007, (y0 + y1) / 2, 0.004));
  flap.add(box("FlapGrip", 0.012, 0.05, 0.012, frosted, w - 0.008, (y0 + y1) / 2, 0.006));
  flap.add(print("PrintFastIce", "fastice", 0.075, w / 2, y0 + (y1 - y0) * 0.4, 0.0047));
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
// the MILK ZONE tray under the freezer box: clear, its print on the front
const ctZ0 = zIn + 0.02, ctZ1 = fbZ1 + 0.015, ctW = inW - 0.02, ctZ = (ctZ0 + ctZ1) / 2;
{
  const hh = mzTop - mzBot - 0.008;
  trays.add(box("ChillFloor", ctW, 0.004, ctZ1 - ctZ0, clear, 0, mzBot + 0.002, ctZ));
  for (const sx of [-1, 1]) trays.add(box("ChillSide", 0.004, hh, ctZ1 - ctZ0, clear, sx * (ctW / 2 - 0.002), mzBot + hh / 2, ctZ));
  trays.add(box("ChillBack", ctW, hh, 0.004, clear, 0, mzBot + hh / 2, ctZ0 + 0.002));
  trays.add(box("ChillFront", ctW, hh, 0.004, clearLite, 0, mzBot + hh / 2, ctZ1 - 0.002));
  trays.add(box("ChillRim", ctW, 0.008, 0.008, frosted, 0, mzBot + hh - 0.004, ctZ1 - 0.004));
  trays.add(print("PrintMilkZone", "milkzone", 0.085, 0, mzBot + hh * 0.55, ctZ1 + 0.0007));
  for (const sx of [-1, 1]) cab.add(box("ChillRunner", 0.012, 0.008, ctZ1 - ctZ0, linerDk, sx * (inW / 2 - 0.006), mzTop - 0.002, ctZ));
}
// the crisper cover: clear with the honeycomb, its front band
{
  const z0 = zIn + 0.002, z1 = frontFridge, w = inW - 0.014;
  cab.add(box("CrisperCover", w, 0.005, z1 - 0.014 - z0, clearLite, 0, sCover - 0.0025, (z0 + z1 - 0.014) / 2));
  cab.add(plane("HoneycombDecal", w - 0.02, z1 - 0.03 - z0, comb, 0, sCover + 0.0007, (z0 + z1 - 0.014) / 2).rotateX(-Math.PI / 2));
  cab.add(box("CrisperCoverBand", w, 0.02, 0.014, frosted, 0, sCover - 0.01, z1 - 0.007));
  rails(cab, "CrisperCoverRail", sCover - 0.005, zIn, z1 - 0.01);
}
// the crisper (FzBox* are the names qa_bounds reads)
const vbW = inW - 0.016, vbZ0 = zIn + 0.01, vbZ1 = frontFridge, vbD = vbZ1 - vbZ0, vbZ = (vbZ0 + vbZ1) / 2;
{
  const hh = vbTop - vbBottom;
  trays.add(box("FzBoxFloor", vbW, 0.004, vbD, clear, 0, vbBottom + 0.002, vbZ));
  trays.add(box("FzBoxBack", vbW, hh, 0.004, clear, 0, vbBottom + hh / 2, vbZ0 + 0.002));
  trays.add(box("FzBoxL", 0.004, hh, vbD, clear, -vbW / 2 + 0.002, vbBottom + hh / 2, vbZ));
  trays.add(box("FzBoxR", 0.004, hh, vbD, clear, vbW / 2 - 0.002, vbBottom + hh / 2, vbZ));
  trays.add(box("FzBoxFront", vbW, hh - 0.012, 0.004, clearLite, 0, vbBottom + (hh - 0.012) / 2, vbZ1 - 0.002));
  trays.add(box("FzBoxRim", vbW + 0.006, 0.012, 0.008, frosted, 0, vbTop - 0.006, vbZ1 - 0.002));
  trays.add(print("PrintVeggie", "veggie", 0.13, 0, vbBottom + 0.1, vbZ1 + 0.0007));
}

// ── groceries (stock_lg.mjs, food.mjs) ──
const stock = LGStock({ T3: `${TEX}/lg_glt3426`, TF: `${TEX}/food`, BR: `${TEX}/brands`, BRT: `${TEX}/brands/small` });
const vbFloor = vbBottom + 0.004;
stock.shelves(trays, {
  zIn1: zIn, inW, inD: frontFridge - zIn, s1: s1 - 0.0025, s2: s2 - 0.0025, s3: sCover, fz: vbFloor, fit: true,
  vz0: vbZ0 + 0.02, vk: 0.65,
  shelfB: { hw: inW / 2 - 0.03, z0: zIn + 0.02, z1: frontFridge - 0.015 },
  drawerB: { hw: vbW / 2 - 0.014, z0: vbZ0 + 0.02, z1: vbZ1 - 0.008, y0: vbFloor },
  drawerCeil: sCover - 0.005 - 0.01 - vbFloor,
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
{ // the top shelf has 137 mm under the milk tray: the tiffin and the batter pouch are too tall; butter and curd cups go in
  // the milk tray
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
{ // on the crisper cover (98 mm under the second shelf): the apples, oranges and lemons; the bananas, grapes and curd go
  const g = cab.getObjectByName("Shelf3Stock");
  const [a0, a1, a2, a3, a4] = kids(g, "Apple"), [o0, o1, o2] = kids(g, "Orange"), [l0, l1] = kids(g, "Lemon");
  drop(g.getObjectByName("AmulMastiDahi"), g.getObjectByName("Bananas"), g.getObjectByName("Grapes"), a3, a4, o2, l1);
  const d1 = row([a0, a1, a2, o0], -hw, hw, z0);
  row([o1, l0], -hw, hw, z0 + d1 + 0.03);
}
// the crisper: the curry leaves find no steady spot in its heap, so they stay out
drop(trays.getObjectByName("FreshZoneStock").getObjectByName("CurryLeaves"));
{ // the freezer box is 380 mm wide inside the flap: the two tubs stacked and the peas beside them
  const f = cab.getObjectByName("FreezerStock");
  drop(f.getObjectByName("ViswasParotta"), f.getObjectByName("NityaParotta"), cab.getObjectByName("OnFreezerShelf"));
  const t0 = f.getObjectByName("AmulVanillaMagic"), t1 = f.getObjectByName("AmulRajbhog"), peas = f.getObjectByName("FreshoGreenPeas");
  row([t0, peas], fbX0 + wt + 0.012, flX1 - 0.012, zIn + 0.03);
  t1.position.x = t0.position.x; t1.position.z = t0.position.z;
}

// ── the door: hinged on the right, caps at its top and bottom, the face between them, the handle pocket on the left ──
const pw = Wc - 0.001, dh = H - doorBot;
const L = { x0: 0.058, x1: 0.150, y0: 0.873 + DH, y1: 1.165 + DH, cx: 0.093, cy: 0.924 + DH, r: 0.012 };        // the pocket's moulding (steel front)
const O = { x0: 0.063, x1: 0.146, y0: 0.883 + DH, y1: 1.131 + DH, cx: 0.098, cy: 0.935 + DH, r: 0.008 };        // its opening
function pocketShape(P, inset = 0) {   // door-local (x from the door's hinge side: -pw + mm), the bottom-left corner cut
  const x0 = -pw + P.x0 + inset, x1 = -pw + P.x1 - inset, y0 = P.y0 - doorBot + inset, y1 = P.y1 - doorBot - inset, r = P.r;
  const cx = -pw + P.cx, cy = P.cy - doorBot;
  const s = new THREE.Path();
  s.moveTo(x0, y1 - r); s.lineTo(x0, cy); s.lineTo(cx, y0); s.lineTo(x1 - r, y0);
  s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1);
  s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r);
  return s;
}
function inset(path, d) {   // a convex outline moved d inward along each corner's bisector
  const p = path.getPoints(6); if (p[0].distanceTo(p[p.length - 1]) < 1e-6) p.pop();
  let area = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; area += a.x * b.y - b.x * a.y; }
  const s = Math.sign(area);
  return p.map((c, i) => {
    const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length];
    const e1 = new THREE.Vector2().subVectors(c, a).normalize(), e2 = new THREE.Vector2().subVectors(b, c).normalize();
    const n1 = new THREE.Vector2(-e1.y * s, e1.x * s), n2 = new THREE.Vector2(-e2.y * s, e2.x * s), m = n1.clone().add(n2).normalize();
    return c.clone().addScaledVector(m, d / Math.max(0.3, m.dot(n1)));
  });
}
const fridgeDoor = group("FridgeDoor", Wc / 2 - 0.0005, doorBot, zDoor);
{
  // the body: the outline with the pocket's opening through it (its walls are the pocket's), liner caps, edges per finish
  const outline = new THREE.Shape();
  outline.moveTo(-pw, 0); outline.lineTo(0, 0); outline.lineTo(0, dh); outline.lineTo(-pw, dh); outline.lineTo(-pw, 0);
  const hole = pocketShape(O);
  outline.holes.push(hole);
  fridgeDoor.add(mesh("DoorBody", new THREE.ExtrudeGeometry(outline, { depth: doorT, bevelEnabled: false, curveSegments: 6 }), [liner, doorEdge]));
  // the printed face between the caps, with the moulding's outline cut out
  const fs_ = new THREE.Shape();
  const fy0 = faceBot - doorBot, fy1 = faceTop - doorBot;
  fs_.moveTo(-pw, fy0); fs_.lineTo(0, fy0); fs_.lineTo(0, fy1); fs_.lineTo(-pw, fy1); fs_.lineTo(-pw, fy0);
  fs_.holes.push(pocketShape(L));
  const face = new THREE.ShapeGeometry(fs_, 6), p = face.attributes.position, uv = face.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + pw) / pw, (fy1 - p.getY(i)) / (fy1 - fy0));
  fridgeDoor.add(mesh("DoorPrintFace", face, printM, 0, 0, doorT + 0.0007));
  // the caps: 30 mm at the top, 11 mm at the bottom, 1 mm proud of the face
  fridgeDoor.add(box("DoorCapTop", pw, capT, doorT + 0.002, capM, -pw / 2, dh - capT / 2, doorT / 2 + 0.0005));
  fridgeDoor.add(box("DoorCapBottom", pw, capB, doorT + 0.002, capBM, -pw / 2, capB / 2, doorT / 2 + 0.0005));
  // the pocket: its moulding (a ring 2 mm proud of the face), the dark recess 26 mm deep, the chrome grip on its left
  const ring = new THREE.Shape(pocketShape(L).getPoints(6));
  const Oin = inset(pocketShape(O), 0.0015);
  ring.holes.push(new THREE.Path([...Oin, Oin[0]]));
  fridgeDoor.add(mesh("PocketMoulding", new THREE.ExtrudeGeometry(ring, { depth: 0.002, bevelEnabled: false, curveSegments: 6 }), pocketM, 0, 0, doorT));
  const rd = 0.026, pts = [...Oin, Oin[0]];
  const wallG = new THREE.BufferGeometry(), pos = [];
  for (let i = 0; i < pts.length - 1; i++) {   // the recess's walls, facing into the pocket
    const a = pts[i], b = pts[i + 1];
    pos.push(a.x, a.y, doorT, b.x, b.y, doorT, b.x, b.y, doorT - rd, a.x, a.y, doorT, b.x, b.y, doorT - rd, a.x, a.y, doorT - rd);
  }
  wallG.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  wallG.computeVertexNormals();
  {   // the walls' winding faces the pocket's middle: flip it if the first face points out
    const cxm = -pw + (O.x0 + O.x1) / 2, cym = (O.y0 + O.y1) / 2 - doorBot, n = wallG.attributes.normal;
    const mx = (pos[0] + pos[3]) / 2, my = (pos[1] + pos[4]) / 2;
    if (n.getX(0) * (cxm - mx) + n.getY(0) * (cym - my) < 0) {
      const q = wallG.attributes.position.array;
      for (let i = 0; i < q.length; i += 9) for (let k = 0; k < 3; k++) { const t = q[i + 3 + k]; q[i + 3 + k] = q[i + 6 + k]; q[i + 6 + k] = t; }
      wallG.computeVertexNormals();
    }
  }
  fridgeDoor.add(mesh("PocketRecessWall", wallG, recessWallM));
  fridgeDoor.add(mesh("PocketRecessBack", new THREE.ShapeGeometry(new THREE.Shape(Oin), 6), recessM, 0, 0, doorT - rd + 0.0005));
  // the chrome grip: the bar down the pocket's left (steel front: 63-93 mm across, 920-1131 mm up), its foot cut with the corner
  const gx0 = -pw + 0.064, gx1 = -pw + 0.093, gy1 = 1.13 + DH - doorBot, gy0 = 0.935 + DH - doorBot;
  const gs = new THREE.Shape();
  gs.moveTo(gx0, gy1); gs.lineTo(gx0, gy0); gs.lineTo(gx1, gy0 - 0.044); gs.lineTo(gx1, gy1); gs.lineTo(gx0, gy1);
  fridgeDoor.add(mesh("PocketGrip", new THREE.ExtrudeGeometry(gs, { depth: 0.014, bevelEnabled: false }), chrome, 0, 0, doorT - 0.016));
  // the badge on the moulding over the opening, the mark, the lock
  const bw = 0.062;   // its ink: 75-134 mm from the door's left edge, 1132-1159 mm up (Belita fronts)
  fridgeDoor.add(plane("BadgeDecal", bw, bw / C.badge_aspect, badgeM, -pw + 0.1056, 1.1465 + DH - doorBot, doorT + 0.0027));
  fridgeDoor.add(plane("WhirlpoolMarkDecal", 0.065, 0.065 / C.logo_aspect, logoM, 0.007 - (Wc / 2 - 0.0005), 1.135 + DH - doorBot, doorT + 0.0014));
  // the lock (steel front, 2.5 px/mm): a grey bezel 28 mm across, the white face 22 mm, the key cylinder 8 mm
  const lx = -pw + 0.0586, ly = 0.857 + DH - doorBot;
  fridgeDoor.add(cyl("LockBezel", 0.014, 0.014, 0.003, lockRing, lx, ly, doorT + 0.001, 32).rotateX(Math.PI / 2));
  fridgeDoor.add(cyl("Lock", 0.011, 0.011, 0.003, chrome, lx, ly, doorT + 0.002, 32).rotateX(Math.PI / 2));
  fridgeDoor.add(cyl("LockCylinder", 0.004, 0.004, 0.001, lockRing, lx, ly, doorT + 0.0036, 20).rotateX(Math.PI / 2));
  fridgeDoor.add(plane("LockSlot", 0.0016, 0.0045, slotM, lx, ly, doorT + 0.0042));
  // inside: the gasket in the gap, the liner, the racks
  fridgeDoor.add(box("GasketT", pw - 0.04, 0.014, gap, gasket, -pw / 2, dh - 0.02, -gap / 2));
  fridgeDoor.add(box("GasketB", pw - 0.04, 0.014, gap, gasket, -pw / 2, 0.02, -gap / 2));
  fridgeDoor.add(box("GasketL", 0.014, dh - 0.04, gap, gasket, -pw + 0.021, dh / 2, -gap / 2));
  fridgeDoor.add(box("GasketR", 0.014, dh - 0.04, gap, gasket, -0.021, dh / 2, -gap / 2));
  fridgeDoor.add(box("DoorLiner", pw - 0.07, dh - 0.07, 0.012, liner, -pw / 2, dh / 2, -0.01));
}
const bwid = pw - 0.1;
const inside = (dep) => [-pw / 2 - bwid / 2 + 0.004, -pw / 2 + bwid / 2 - 0.004, -(linerFace + dep / 2)];
const EGGS = [0, 1, 2, 3, 4, 5].map((i) => -pw / 2 - bwid / 2 + 0.004 + 0.03 + i * 0.045);
BINS.forEach((b, i) => {
  const zc = -linerFace - b.d / 2, zl = -linerFace - b.d;
  fridgeDoor.add(box(`DoorBin${i}Floor`, bwid, 0.004, b.d, clear, -pw / 2, b.f + 0.002, zc));
  fridgeDoor.add(box(`DoorBin${i}Lip`, bwid, b.h * 0.8, 0.004, clear, -pw / 2, b.f + b.h * 0.4, zl + 0.002));
  fridgeDoor.add(box(`DoorBin${i}Rim`, bwid, 0.007, 0.005, frosted, -pw / 2, b.f + b.h * 0.8 - 0.0035, zl + 0.0025));
  for (const sx of [-1, 1]) fridgeDoor.add(box(`DoorBin${i}End`, 0.004, b.h, b.d, clear, -pw / 2 + sx * (bwid / 2 - 0.002), b.f + b.h / 2, zc));
  fridgeDoor.add(print(`PrintRack${i}`, b.print, 0.07, -pw / 2 - bwid / 2 + 0.06, b.f + b.h * 0.45, zl - 0.0007, true));
  // the egg tray's cups in the rack's floor (grey-blue in the open photo), as on the 207 L
  if (b.eggs) for (const x of EGGS) { const c = mesh("EggCup", new THREE.SphereGeometry(0.02, 12, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), eggTrayM, x, b.f, zc); c.scale.y = 0.7; fridgeDoor.add(c); }
});
stock.doorFridge(fridgeDoor, { fit: true, eggY: BINS[0].f, eggX: EGGS, eggDY: 0, eggTurn: Math.PI / 2, jarY: BINS[1].f, botY: BINS[2].f, canY: BINS[3].f,
  deps: { egg: BINS[0].d, jar: BINS[1].d, bottle: BINS[2].d, can: BINS[3].d }, inside });
root.add(fridgeDoor);
{ // the bottle rack takes the bottles but not the milk carton
  drop(fridgeDoor.getObjectByName("AmulTaaza"));
  root.updateMatrixWorld(true);
  const items = ["Coke", "Fanta", "Bisleri", "RealMango", "RealMixedFruit"].map((n) => fridgeDoor.getObjectByName(n)).filter(Boolean);
  const [x0, x1] = inside(BINS[2].d).map((v) => v + fridgeDoor.position.x), bs = items.map(bbox), w = bs.reduce((t, b) => t + b.max.x - b.min.x, 0), gp = (x1 - x0 - w) / (items.length + 1);
  let x = x0 + gp;
  items.forEach((o, i) => { o.position.x += x - bs[i].min.x; x += bs[i].max.x - bs[i].min.x + gp; });
}
// the base drawer: onions on the left, potatoes on the right, one layer at its front (copies of the crisper's own)
{
  const fz = trays.getObjectByName("FreshZoneStock");
  const on = fz.children.filter((o) => o.name === "Onion"), po = fz.children.filter((o) => o.name === "Potato");
  const zf = zStandFront - 0.002 - drT, fl = drBot + 0.006 + 0.002;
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
  place(on, "Onion", [-0.16, -0.07], [zf - 0.08, zf - 0.16]);
  place(po, "Potato", [0.07, 0.16], [zf - 0.08, zf - 0.16]);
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
  DoorFace: `${T}/door_${F0.slug}.jpg`, WhirlpoolMark: `${TS}/logo_light.png`, Badge: `${TS}/badge.png`, Honeycomb: `${TS}/honeycomb.png`,
  ...Object.fromEntries(Object.keys(PR).map((k) => ["Print_" + k, `${TS}/print_${k}.png`])),
  ...stock.textures(),
};
{ const used = new Set(); root.traverse((o) => o.isMesh && [].concat(o.material).forEach((m) => used.add(m.name))); for (const k of Object.keys(textures)) if (!used.has(k)) delete textures[k]; }
// Grain: the printed doors are glossy film (no grain; the steel finish's own photo carries its brush lines); the painted
// sides and top a soft peel, the stand's plastic a soft peel. The decals carry none.
await exportGLB(root, clips, OUT, textures, { dir: `${TEX}/grain`, materials: {
  SidePaint: { type: "peel_soft" }, TopPaint: { type: "peel_soft" }, BackPaint: { type: "peel_soft" }, StandPlastic: { type: "peel_soft" },
} });

// ── the finishes as KHR_materials_variants ──
{
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.read(OUT);
  const R = doc.getRoot();
  const byName = (n) => R.listMaterials().find((m) => m.getName() === n);
  const varExt = doc.createExtension(KHRMaterialsVariants);
  const hex = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map((v) => Math.pow(v, 2.2));
  const VARY = ["DoorFace", "DoorEdge", "DoorCap", "DoorCapBottom", "SidePaint", "TopPaint", "StandPlastic", "PocketMoulding", "PocketRecess", "PocketRecessWall"];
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
      if (n === "PocketMoulding") m.setBaseColorFactor([...hex(f.pocket), 1]);
      if (n === "PocketRecessWall") m.setBaseColorFactor([...hex(f.wall), 1]);
      if (n === "PocketRecess") m.setBaseColorFactor([...hex(f.recess), 1]);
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
  console.log("finish colours", JSON.stringify(FIN.map((f) => ({ n: f.slug, side: f.side.toString(16), stand: f.stand.toString(16), cap: f.cap.toString(16), pocket: f.pocket.toString(16) }))));
}
