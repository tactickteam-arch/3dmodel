// Godrej Eon Velvet 600 L side-by-side refrigerator (RS EON VELVET 646C RIT; the sheet and the master say 646 L), in Godrej's
// three colours as material variants (KHR_materials_variants): Opera Rose (first: white freezer door, rose fridge door), Opera
// Black and Opera Blue. Built to Godrej's published size, 910 W x 1770 H x 730 D mm ("1.77m X 91.00cm X 73.00cm"), and
// Godrej's gallery photos of the three pages (straight fronts, 3/4 views, both doors open empty and stocked, the control
// panel): the freezer on the left behind a 375 mm door, the fridge on the right behind a 490 mm door, a dark grip channel
// between them, the control panel printed on the fridge door's upper left. Inside: two glass shelves and three drawers in the
// freezer (the Movable Ice Maker in the middle one), two glass shelves, the twin vegetable trays and the dark convertible
// zone box in the fridge; four bins on each door. The fridge's shelves, trays and zone box lift out (FridgeTrays); the freezer
// drawers slide out (FreezerDrawer). Every inside size is ESTIMATED from photos at 0.5 px per mm (NOTES.md); Godrej shows no
// rear, so the back is plain. Built from make_haier_hes690.mjs (same layout).
// usage: node make_godrej_velvet.mjs <entry .json, never products.json> <tex dir> <out.glb>
import fs from "node:fs";
import { THREE, mat, mesh, box, group, flipV, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";
import { Food } from "./food.mjs";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsVariants, KHRMaterialsClearcoat } from "@gltf-transform/extensions";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "godrej-eonvelvet-646c";
const T = `${TEX}/godrej_velvet`;

// ── the colours (sampled on each colour's Godrej front and 3/4 photos): the first is the model's own materials ──
const COLOURS = [
  { name: "Opera Rose", key: "rose", fz: 0xf3f3f2, fr: 0xe2b8aa, edge: 0x8a8a8c, side: 0x8a8988, logo: "logo_dark.png", panel: "panel_light.png" },
  { name: "Opera Black", key: "black", fz: 0x050506, fr: 0x050506, edge: 0x6e6e70, side: 0x6f6d6b, logo: "logo_white.png", panel: "panel_dark.png" },
  { name: "Opera Blue", key: "blue", fz: 0x0b1530, fr: 0x0b1530, edge: 0x6e6e70, side: 0x6c6c70, logo: "logo_white.png", panel: "panel_dark.png" },
];
const C0 = COLOURS[0];

// ── size (metres): Godrej's 910 x 1770 x 730 mm (VERIFIED); everything else read off Godrej's photos (ESTIMATED) ──
const W = 0.910, H = 1.770, D = 0.730;
const xo = W / 2;
const zBack = -D / 2;
const zCab = zBack + 0.665;           // the cabinet's front: doors 53 mm thick
const zDb = zCab + 0.012;
const zDf = D / 2;
const zPiv = zDb + 0.02, pivX = xo - 0.012;
const zF = zDf - zPiv, zB = zDb - zPiv;
const yD0 = 0.072, yD1 = H, doorH = yD1 - yD0;
const yBot = 0.070, yTop = 1.762;
const xIn = xo - 0.045;
const mul0 = -0.074, mul1 = -0.034;
const yCeil = 1.737, yFloor = 0.120;
const zIn = zBack + 0.06;
const FZ = { x0: -xIn, x1: mul0 }, FR = { x0: mul1, x1: xIn };
for (const c of [FZ, FR]) { c.cx = (c.x0 + c.x1) / 2; c.hw = (c.x1 - c.x0) / 2; }
const fzEdge = -0.062, frEdge = -0.040;   // the doors' facing edges (front photo: a 40 mm grip channel between the faces)
const SH = [1.455, 1.222], cover = 0.985;
const fzDr = [[0.700, 0.965], [0.455, 0.685], [0.165, 0.440]], frDr = [[0.700, 0.965], [0.455, 0.685]], zoneY = [0.150, 0.440];
const linerFace = zCab - 0.016;
const BINS = {
  FreezerDoor: { d: 0.09, at: [[1.477, 0.085], [1.089, 0.095], [0.702, 0.095], [0.428, 0.085]] },
  FridgeDoor: { d: 0.09, at: [[1.477, 0.085], [1.089, 0.095], [0.702, 0.095], [0.428, 0.085]] },
};
const fzFront = linerFace - BINS.FreezerDoor.d - 0.01, frFront = linerFace - BINS.FridgeDoor.d - 0.01;
const slotY = [0.55 - yD0, 1.35 - yD0], slotZ = [zF - 0.022, zF - 0.007], slotD = 0.022;

// ── materials ──
// Graphite Black: Haier's photo on the faces (its colour), a steel film under a light clear coat (tuned on renders against
// Haier's photos as ratios to the white backdrop, NOTES.md); the Shiny Silver variant swaps the photo and the colours below
const doorFzM = mat("DoorFreezer", C0.fz, { metal: 0, rough: 0.12 });
const doorFrM = mat("DoorFridge", C0.fr, { metal: 0, rough: 0.12 });
const channelM = mat("ChannelFace", 0x464b5c, { metal: 0.35, rough: 0.5 });
const doorEdge = mat("DoorEdge", C0.edge, { metal: 0.3, rough: 0.4 });
const recess = mat("Recess", 0x141518, { rough: 0.7 });
const trimM = mat("TrimSilver", 0xc9ccd1, { metal: 0.9, rough: 0.25 });
const dispM = mat("DisplayGlass", 0x0b0b0d, { metal: 0.6, rough: 0.15 });
const zoneM = mat("ZoneBoxSteel", 0x4a4d52, { metal: 0.8, rough: 0.4 });
const printDisp = mat("print_display", 0xffffff, { rough: 0.4, opacity: 0.999 });
const logoM = mat("GodrejLogo", 0xffffff, { rough: 0.45, opacity: 0.999 });
const doorBack = mat("DoorLiner", 0xeef0f2, { rough: 0.55 });
// sides and top: near-black paint on Graphite Black (3/4 photos about 49 grey), mid grey on Shiny Silver
const sidePaint = mat("SidePaint", C0.side, { metal: 0.3, rough: 0.45 });
const topPaint = mat("TopPaint", C0.side, { metal: 0.45, rough: 0.5 });
const frameM = mat("CabFrame", C0.side, { metal: 0.3, rough: 0.55 });
const hingeM = mat("HingeCover", 0xb9bcc1, { metal: 0.7, rough: 0.35 });
const rearM = mat("RearPlate", 0xffffff, { metal: 0.05, rough: 0.6 });
const bayM = mat("Bay", 0xffffff, { metal: 0.05, rough: 0.6 });
const bayDark = mat("BayDark", 0x1a1b1e, { rough: 0.8 });
const boxM = mat("TopBox", 0xb4b8be, { metal: 0.5, rough: 0.45 });
const liner = mat("Liner", 0xf1f3f5, { rough: 0.6 });
const linerSide = mat("LinerSide", 0xe4e8ec, { rough: 0.65 });
const linerGrey = mat("LinerGrey", 0xd3d7dc, { rough: 0.6 });
const seamShade = mat("SeamShade", 0x1c1d21, { rough: 0.85 });
const gasket = mat("Gasket", 0x2c2e33, { rough: 0.85 });
const ventGrey = mat("VentGrey", 0xa9aeb5, { rough: 0.6 });
const barBlack = mat("BarBlack", 0x0e0e10, { rough: 0.4 });
const clear = mat("ClearPlastic", 0xc3d0da, { rough: 0.12, opacity: 0.5, side: THREE.DoubleSide });
const clearLight = mat("ClearPlasticLight", 0xdfe7ee, { rough: 0.12, opacity: 0.26, side: THREE.DoubleSide });
const clearRib = mat("ClearRib", 0xeef3f7, { rough: 0.3 });
const glass = mat("TemperedGlass", 0xa9cdd6, { rough: 0.05, opacity: 0.55, side: THREE.DoubleSide });
const glassRim = mat("ShelfRim", 0xe3e7ea, { rough: 0.45 });
const edgeGreen = mat("GlassEdge", 0x7fa7b0, { rough: 0.3 });
const tabGrey = mat("ShelfTab", 0x9a9fa6, { rough: 0.5 });
const white = mat("WhitePlastic", 0xf6f7f8, { rough: 0.45 });
const lightM = mat("Led", 0xffffff, { emissive: 0xf4f8ff, emissiveIntensity: 1.5 });
const footM = mat("Foot", 0x131416, { rough: 0.7 });
const cordM = mat("Cord", 0x1d1e20, { rough: 0.6 });
const plugM = mat("Plug", 0x2a2b2e, { rough: 0.5 });
const pinM = mat("Pin", 0xc4c7cb, { metal: 0.9, rough: 0.3 });
const P = (n) => mat("print_" + n, 0xffffff, { rough: 0.6, opacity: 0.999 });
const printDeo = P("deofresh"), printMcBar = P("magiccooling_bar"), printZone = P("magiczone"), printMc = P("magiccooling");
const printFreeze = P("freezebox"), printFresh = P("freshbox"), printIce = P("icemaker");

// ── small builders ──
const cyl = (name, rt, rb, h, m, x, y, z, seg = 14) => mesh(name, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);
const plane = (name, w, h, m, x, y, z) => mesh(name, flipV(new THREE.PlaneGeometry(w, h)), m, x, y, z);
// a box from corner to corner, its geometry in its parent's frame (so the grain's box projection runs on unbroken across
// neighbouring pieces)
const span = (name, x0, x1, y0, y1, z0, z1, m) => mesh(name, flipV(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), m);
function joined(name, boxes, m) {
  const geos = boxes.map(([x0, x1, y0, y1, z0, z1]) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  return mesh(name, mergeGeometries(geos), m);
}
// a face's uv: u across [u0, u1] and v from the top (t) to the bottom (b), on the faces looking out along +z
function frontUV(m, u0, u1, t, b) {
  const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, uv = m.geometry.attributes.uv;
  for (let i = 0; i < p.count; i++) if (n.getZ(i) > 0.5) uv.setXY(i, (p.getX(i) + m.position.x - u0) / (u1 - u0), (t - (p.getY(i) + m.position.y)) / (t - b));
  return m;
}

const root = group("GodrejEonVelvet");
const cab = group("Cabinet");
root.add(cab);
// ── cabinet shell ──
cab.add(span("SideLeft", -xo, -xIn, yBot, yTop, zBack + 0.004, zCab, [linerSide, sidePaint, topPaint, footM, frameM, sidePaint]));
cab.add(span("SideRight", xIn, xo, yBot, yTop, zBack + 0.004, zCab, [sidePaint, linerSide, topPaint, footM, frameM, sidePaint]));
cab.add(span("Top", -xIn, xIn, yCeil, yTop, zBack + 0.004, zCab, [liner, liner, topPaint, liner, frameM, topPaint]));
cab.add(span("Base", -xIn, xIn, yBot, yFloor, zBack + 0.004, zCab, [liner, liner, liner, footM, liner, footM]));
cab.add(span("BackWall", -xIn, xIn, yFloor, yCeil, zBack + 0.004, zIn, liner));
cab.add(span("RearPanel", -xo, xo, yBot, yTop, zBack, zBack + 0.004, sidePaint));   // Godrej shows no rear: plain, in the side colour
cab.add(span("Mullion", mul0, mul1, yFloor, yCeil, zIn, zCab, liner));
// the grip channel between the doors is dark on Godrej's front: the face of the cabinet behind it
cab.add(span("ChannelBack", fzEdge + 0.002, frEdge - 0.002, yBot + 0.004, yTop - 0.004, zCab, zCab + 0.001, seamShade));
for (const s of [-1, 1]) {   // the hinge covers on the top's outer front corners, the levelling feet and the rear rollers
  cab.add(span("HingeCover", s > 0 ? xo - 0.075 : -xo + 0.003, s > 0 ? xo - 0.003 : -xo + 0.075, yTop, yTop + 0.006, zCab - 0.06, zDb, hingeM));
  cab.add(cyl("FootFront", 0.03, 0.032, yBot, footM, s * (xo - 0.055), yBot / 2, zCab - 0.05, 20));
  cab.add(cyl("FootRear", 0.03, 0.032, yBot, footM, s * (xo - 0.055), yBot / 2, zBack + 0.08, 20));
}
// ── inside, fixed: the light bars, the fridge's round fan cover (open photo), the vents ──
for (const [c, name] of [[FZ, "Freezer"], [FR, "Fridge"]]) {
  cab.add(span(name + "Led", c.cx - c.hw * 0.55, c.cx + c.hw * 0.55, yCeil - 0.012, yCeil - 0.004, zIn, zIn + 0.02, lightM));
  cab.add(span(name + "Duct", c.cx - c.hw * 0.7, c.cx + c.hw * 0.7, 1.50, 1.70, zIn, zIn + 0.04, [linerSide, linerSide, liner, liner, liner, liner]));
  cab.add(joined(name + "Vents", [1.455, 1.222].map((y) => [c.cx - 0.06, c.cx + 0.06, y - 0.05, y - 0.044, zIn, zIn + 0.004]), ventGrey));
}
{ const fan = cyl("FanCover", 0.05, 0.05, 0.01, linerGrey, FR.cx + 0.025, 1.603, zIn + 0.045, 28); fan.rotation.x = Math.PI / 2; cab.add(fan);
  const hub = cyl("FanHub", 0.012, 0.012, 0.012, white, FR.cx + 0.025, 1.603, zIn + 0.049, 16); hub.rotation.x = Math.PI / 2; cab.add(hub); }
for (const [c, front] of [[FZ, fzFront], [FR, frFront]]) for (const y of [...SH, cover]) for (const s of [-1, 1]) {
  const x = s < 0 ? c.x0 : c.x1;
  cab.add(span("SideLedge", s < 0 ? x : x - 0.006, s < 0 ? x + 0.006 : x, y - 0.019, y - 0.007, zIn + 0.01, front - 0.03, linerSide));
}

// ── shelves, covers and drawers ──
function shelf(parent, name, c, y, front) {
  const g = group(name), x0 = c.x0, x1 = c.x1;
  g.add(span(name + "Glass", x0 + 0.004, x1 - 0.004, y - 0.003, y + 0.003, zIn + 0.012, front - 0.012, glass));
  g.add(span(name + "Rim", x0 + 0.004, x1 - 0.004, y - 0.003, y + 0.011, front - 0.012, front, glassRim));
  g.add(span(name + "Edge", x0 + 0.004, x1 - 0.004, y - 0.005, y - 0.003, front - 0.003, front, edgeGreen));
  g.add(span(name + "Tab", c.cx - 0.03, c.cx + 0.03, y - 0.012, y - 0.0055, front - 0.008, front + 0.0012, tabGrey));
  g.add(span(name + "RimBack", x0 + 0.004, x1 - 0.004, y - 0.003, y + 0.007, zIn + 0.012, zIn + 0.022, glassRim));
  g.add(span(name + "RailL", x0 + 0.004, x0 + 0.014, y - 0.007, y + 0.007, zIn + 0.012, front - 0.012, glassRim));
  g.add(span(name + "RailR", x1 - 0.014, x1 - 0.004, y - 0.007, y + 0.007, zIn + 0.012, front - 0.012, glassRim));
  parent.add(g);
}
function drawer(parent, name, c, [y0, y1], front) {
  const g = group(name + "Box"), zb = zIn + 0.012, x0 = c.x0 + 0.006, x1 = c.x1 - 0.006;
  g.add(span(name + "Floor", x0, x1, y0 - 0.004, y0, zb, front, clear));
  g.add(span(name + "Back", x0, x1, y0, y1, zb, zb + 0.004, clearLight));
  g.add(span(name + "WallL", x0, x0 + 0.004, y0, y1, zb + 0.004, front - 0.004, clear));
  g.add(span(name + "WallR", x1 - 0.004, x1, y0, y1, zb + 0.004, front - 0.004, clear));
  g.add(span(name + "Front", x0, x1, y0, y1, front - 0.004, front, clearLight));
  g.add(span(name + "Rim", x0, x1, y1 - 0.01, y1, front - 0.004, front + 0.004, clearRib));
  g.add(span(name + "FootRim", x0, x1, y0 - 0.004, y0 + 0.008, front - 0.004, front + 0.004, clearRib));
  parent.add(g);
  return { x0, x1, y0, y1, front };
}
// the glass over a lower drawer with its grey front rail (open photo: the band between the two drawers)
function drawerCover(parent, name, c, yG, yRail, front) {
  const g = group(name);
  g.add(span(name + "Glass", c.x0 + 0.004, c.x1 - 0.004, yG - 0.003, yG + 0.003, zIn + 0.012, front - 0.02, glass));
  g.add(span(name + "Rail", c.x0 + 0.004, c.x1 - 0.004, yRail, yG + 0.003, front - 0.02, front, linerGrey));
  parent.add(g);
}

// freezer: two shelves, the glass cover over the drawers; three drawers slide out together (FreezerDrawer)
for (const [i, y] of SH.entries()) shelf(cab, `FzShelf${i + 1}`, FZ, y, fzFront);
shelf(cab, "FzCover", FZ, cover, fzFront);
const fzDrawer = group("FreezerDrawer");
cab.add(fzDrawer);
const fzD = fzDr.map((r, i) => drawer(fzDrawer, `FreezeBox${i + 1}`, FZ, r, fzFront));
// the Movable Ice Maker: a clear tray of cubes standing in the middle drawer (open photo)
{
  const g = group("IceMaker", FZ.cx, fzDr[1][0] + 0.003, 0), zf = fzFront - 0.03, zb = zf - 0.27;
  g.add(span("IceTrayBase", -0.07, 0.07, 0, 0.012, zb, zf, white));
  g.add(span("IceTrayBox", -0.07, 0.07, 0.012, 0.055, zb, zf, clear));
  const cube = new THREE.BoxGeometry(0.026, 0.024, 0.026);
  for (let i = 0; i < 12; i++) { const c = mesh("IceCube", cube, clearRib, -0.05 + (i % 4) * 0.033, 0.026, zf - 0.03 - Math.floor(i / 4) * 0.06); c.rotation.y = 0.3 * i; g.add(c); }
  fzDrawer.add(g);
}
// fridge: everything that lifts out (two shelves, the cover, the twin vegetable trays, the convertible zone box) is one part
const trays = group("FridgeTrays");
cab.add(trays);
for (const [i, y] of SH.entries()) shelf(trays, `FrShelf${i + 1}`, FR, y, frFront);
shelf(trays, "FrCover", FR, cover, frFront);
const frD = frDr.map((r, i) => drawer(trays, `FreshBox${i + 1}`, FR, r, frFront));
{ // the convertible zone: a dark steel box with a small control mark on its face (open photo)
  const x0 = FR.x0 + 0.006, x1 = FR.x1 - 0.006, zb = zIn + 0.012;
  trays.add(span("ZoneBox", x0, x1, zoneY[0], zoneY[1], zb, frFront - 0.004, zoneM));
  trays.add(span("ZoneBoxFace", x0, x1, zoneY[0], zoneY[1], frFront - 0.004, frFront, zoneM));
}
// ── stock: vegetarian South Indian food, eggs, juices, water and soft drinks (the fitting helpers of the LG 650 L) ──
const food = Food({ brandDir: `${TEX}/brands/small` });
const man = {};
{
  const raw = JSON.parse(fs.readFileSync(`${TEX}/brands/manifest.json`, "utf8"));
  const list = Array.isArray(raw) ? raw : raw.items ?? Object.entries(raw).map(([name, v]) => ({ name, ...v }));
  for (const it of list) man[it.name ?? it.file.replace(/\.jpg$/, "")] = it;
}
const labelMats = {};
const brand = (k) => (labelMats["br_" + k] ||= mat("br_" + k, 0xffffff, { rough: 0.5 }));
const sz = (k, d = [100, 100, 30]) => (man[k]?.real_size_mm ?? d).map((v) => v / 1000);
const asp = (k, d = 1) => man[k]?.aspect ?? d;
const tag = food.tag;
const arcFor = (w, r) => 2 * Math.asin(Math.min(0.98, w / (2 * r)));
const wrap = (name, r, h, m, x, y, z, arc = 2.6) => mesh(name, flipV(new THREE.CylinderGeometry(r + 0.0009, r + 0.0009, h, 16, 1, true, -arc / 2, arc)), m, x, y, z);
const K = {
  cup: mat("CurdCup", 0xf4f6f8, { rough: 0.45 }), steel: mat("KitchenSteel", 0xc4c8cc, { metal: 0.95, rough: 0.28 }), steelDark: mat("KitchenSteelDark", 0x8e9296, { metal: 0.9, rough: 0.35 }),
  amber: mat("GlassAmber", 0xc9892b, { rough: 0.12, opacity: 0.88 }), goldLid: mat("GoldLid", 0xd1a43a, { metal: 0.8, rough: 0.3 }), jarGreen: mat("JarGreen", 0xe2b830, { rough: 0.2, opacity: 0.95 }),
  butter: mat("ButterWrap", 0xffd24a, { rough: 0.5 }), cheese: mat("CheeseBlock", 0xf1c765, { rough: 0.5 }),
  iceWhite: mat("IceCreamTub", 0xf1f0ec, { rough: 0.5 }), iceLid: mat("IceCreamLidRim", 0xe8e6e0, { rough: 0.5 }),
  tinNavy: mat("TinNavy", 0x0d1b3e, { metal: 0.55, rough: 0.35 }), tinGold: mat("TinGold", 0xc9a23a, { metal: 0.85, rough: 0.3 }),
  eggTray: mat("EggTray", 0xf2f4f6, { rough: 0.5 }),
};
function cupWithLid(name, key, r, h) {
  const g = group(name);
  g.add(cyl(name + "Body", r, r * 0.9, h, K.cup, 0, h / 2, 0));
  const top = new THREE.CircleGeometry(r * 1.02, 24); flipV(top);
  g.add(mesh(name + "LidPrint", top, brand(key), 0, h + 0.0022, 0).rotateX(-Math.PI / 2));
  g.add(cyl(name + "LidRim", r * 1.04, r * 1.04, 0.003, K.cup, 0, h - 0.0005, 0));
  return tag(g);
}
function brandJar(name, key, r, h, glassM, lidM) {
  const g = group(name), lh = Math.min(h * 0.8, sz(key, [95, 50, 95])[1]);
  g.add(cyl(name + "Glass", r, r, h, glassM, 0, h / 2, 0, 16));
  g.add(cyl(name + "Lid", r, r, 0.016, lidM, 0, h + 0.008, 0, 16));
  g.add(wrap(name + "Label", r, lh, brand(key), 0, h * 0.5, 0, arcFor(asp(key, 1.2) * lh, r)));
  return tag(g);
}
function paperTub(name, key, r, h) {
  const g = group(name), lh = Math.min(h * 0.8, sz(key, [105, 52, 105])[1]);
  g.add(cyl(name + "Body", r, r * 0.9, h, K.cup, 0, h / 2, 0, 18));
  g.add(cyl(name + "Lid", r * 1.04, r * 1.04, 0.012, K.cup, 0, h + 0.004, 0, 18));
  g.add(wrap(name + "Label", r, lh, brand(key), 0, h * 0.5, 0, arcFor(asp(key, 2) * lh, r)));
  return tag(g);
}
function tin(name, key, r, h) {
  const g = group(name);
  g.add(cyl(name + "Body", r, r * 0.97, h, K.tinNavy, 0, h / 2, 0, 24));
  g.add(cyl(name + "Rim", r * 1.02, r * 1.02, 0.008, K.tinGold, 0, h + 0.002, 0, 24));
  const top = new THREE.CircleGeometry(r * 0.98, 32); flipV(top);
  g.add(mesh(name + "LidArt", top, brand(key), 0, h + 0.0062, 0).rotateX(-Math.PI / 2));
  return tag(g);
}
function tiffin(name) {
  const g = group(name);
  for (let i = 0; i < 3; i++) { g.add(cyl("TiffinTier", 0.062, 0.062, 0.036, K.steel, 0, 0.018 + i * 0.036, 0, 16)); g.add(cyl("TiffinRim", 0.064, 0.064, 0.004, K.steelDark, 0, 0.036 + i * 0.036, 0, 16)); }
  g.add(cyl("TiffinKnob", 0.01, 0.01, 0.014, K.steelDark, 0, 0.115, 0, 10));
  g.add(box("TiffinBarL", 0.004, 0.14, 0.004, K.steelDark, -0.067, 0.07, 0)); g.add(box("TiffinBarR", 0.004, 0.112, 0.004, K.steelDark, 0.067, 0.056, 0));
  return tag(g);
}
const brick = (name, key, w, h, d, m) => {
  const g = group(name);
  g.add(box(name + "Body", w, h, d, m, 0, h / 2, 0));
  g.add(plane(name + "Print", w * 0.97, d * 0.97, brand(key), 0, h + 0.0007, 0).rotateX(-Math.PI / 2));
  return tag(g);
};
function iceTub(name, key, w, h, d) {
  const g = group(name);
  g.add(box(name + "Body", w, h, d, K.iceWhite, 0, h / 2, 0));
  g.add(box(name + "Rim", w + 0.006, 0.006, d + 0.006, K.iceLid, 0, h - 0.002, 0));
  g.add(plane(name + "Lid", w * 0.94, d * 0.94, brand(key), 0, h + 0.002, 0).rotateX(-Math.PI / 2));
  return tag(g);
}
const pouch = (name, key, up = false, k = 1) => { const [w, h, d] = sz(key); return food.sachet(name, key + ".jpg", 0, 0, 0, 1, { W: w * k, D: h * k, T: Math.max(0.014, d * 0.62 * k), upright: up }); };
const carton = (name, key, seed = 1) => { const [w, h, d] = sz(key, [64, 190, 40]); return food.carton(name, key + ".jpg", 0, 0, 0, seed, { W: w, H: h, D: d }); };
function petBrand(name, key, r, h, liquid, cap, opacity = 0.93) {
  const lh = key === "bisleri_label" ? 0.05 : 0.08;
  return food.petBottle(name, r, h, liquid, cap, 0, 0, 0, brand(key), lh, opacity, arcFor(asp(key, 1.2) * lh, r), 0.095);
}
// eggs standing in a white egg tray (Haier's stocked photo: eggs in the fridge door's top bin)
function eggTray(name, n) {
  const g = group(name), w = n * 0.046 + 0.006;
  g.add(box(name + "Base", w, 0.012, 0.05, K.eggTray, 0, 0.006, 0));
  for (let i = 0; i < n; i++) { const e = food.egg("Egg" + i, -w / 2 + 0.026 + i * 0.046, 0.004, 0, i + 1); e.userData.stock = false; g.add(e); }
  return tag(g);
}
const face = (o) => { o.rotation.y = Math.PI; return o; };

// fitting (BENCHMARK.md section 13), as the LG 650 L: every group an item sits in is only moved, never turned
const worldBox = (o) => { o.updateWorldMatrix(true, true); return new THREE.Box3().setFromObject(o); };
const groupY = (o) => (o.parent ? o.parent.getWorldPosition(new THREE.Vector3()).y : 0);
const measure = (o) => { const b = worldBox(o); if (o.parent) { const p = o.parent.getWorldPosition(new THREE.Vector3()); b.min.sub(p); b.max.sub(p); } return b; };
function lineUp(objs, x0, x1, z, { middle = false } = {}) {
  const bs = objs.map(measure);
  const total = bs.reduce((s, b) => s + b.max.x - b.min.x, 0);
  if (total > x1 - x0) console.warn(`lineUp: ${objs.map((o) => o.name).join(", ")} need ${(total * 1000).toFixed(0)} mm, the tray has ${((x1 - x0) * 1000).toFixed(0)}`);
  const gap = Math.max(0, (x1 - x0 - total) / (objs.length + 1));
  let x = x0 + gap;
  objs.forEach((o, i) => {
    const b = bs[i];
    o.position.x += x - b.min.x;
    o.position.z += middle ? z - (b.min.z + b.max.z) / 2 : z - b.min.z;
    x += b.max.x - b.min.x + gap;
  });
  return Math.max(...bs.map((b) => b.max.z - b.min.z));
}
const _ray = new THREE.Raycaster(), DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0);
const meshesOf = (o) => { const m = []; o.traverse((c) => c.isMesh && m.push(c)); return m; };
const pointsOf = (meshes, n = 1000) => meshes.flatMap((m) => {
  const p = m.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / n)), out = [];
  for (let i = 0; i < p.count; i += step) out.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld));
  return out;
});
const overXZ = (a, b) => a.max.x > b.min.x && a.min.x < b.max.x && a.max.z > b.min.z && a.min.z < b.max.z;
function dropOnto(o, placed) {
  const floorY = groupY(o), b = worldBox(o), own = meshesOf(o), hits = [];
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
      const m = measure(o), y = (m.min.y + m.max.y) / 2;
      const fits = m.max.y <= ceil;
      if (!best || (fits && !best.fits) || (fits === best.fits && (steady && !best.steady || steady === best.steady && y < best.y - 0.001)))
        best = { x: o.position.x, y, z: o.position.z, py: o.position.y, steady, fits };
    }
    o.position.set(best.x, best.py, best.z);
    if (!best.fits) { left.push(o); o.removeFromParent(); continue; }
    if (!best.steady) tipped.push(o.name);
    const meshes = meshesOf(o);
    o.updateWorldMatrix(true, true);
    placed.push({ box: worldBox(o), meshes, pts: pointsOf(meshes) });
  }
  if (left.length) console.warn(`settle: no room for ${left.map((o) => o.name).join(", ")}`);
  if (tipped.length) console.warn(`settle: no steady spot for ${tipped.join(", ")}`);
}
function tray(parent, name, cx, y, B, rows, after) {
  const g = group(name, cx, y, 0);
  parent.add(g);
  let z = B.z0;
  for (const row of rows) { row.forEach((o) => g.add(o)); z += lineUp(row, -B.hw, B.hw, z) + 0.012; }
  if (z - 0.012 > B.z1) console.warn(`${name}: its rows need ${((z - 0.012 - B.z0) * 1000).toFixed(0)} mm of depth, the shelf has ${((B.z1 - B.z0) * 1000).toFixed(0)}`);
  after?.(g);
  settle(g.children.slice());
  return g;
}
const HEAP = ["Drumstick", "Cabbage", "Cauliflower", "Onion", "Potato", "Brinjal", "Capsicum", "Carrot", "Tomato", "LadiesFinger", "Coriander", "CurryLeaves", "GreenChilli", "AmulVanillaMagic", "AmulRajbhog", "FreshoGreenPeas", "ViswasParotta", "NityaParotta", "AmulPaneer"];
function heap(parent, name, cx, dr, items) {
  const g = group(name, cx, dr.y0, 0);
  parent.add(g);
  const B = { hw: (dr.x1 - dr.x0) / 2 - 0.012, z0: zIn + 0.03, z1: dr.front - 0.012 };
  items.forEach((o) => g.add(o));
  settle(items.slice().sort((a, b) => HEAP.indexOf(a.name.replace(/\d+$/, "")) - HEAP.indexOf(b.name.replace(/\d+$/, ""))), { tries: 30, spread: 0.08, bounds: B, ceil: dr.ceil - dr.y0 });
  return g;
}
const ring = (n, cx, cz, r, k) => [...Array(n)].map((_, i) => [cx + Math.cos(i * 2.4 + k) * r * Math.sqrt(i / n), cz + Math.sin(i * 2.4 + k) * r * Math.sqrt(i / n)]);
const at = (o, x, z) => { o.position.x = x; o.position.z = z; return o; };


// ── stock (Godrej's stocked photo: tubs and packs in the freezer, dishes and bottles on the fridge shelves, vegetables and
// fruit in the twin trays, eggs and bottles on the doors) ──
{
  const B = { hw: FR.hw - 0.02, z0: zIn + 0.03, z1: frFront - 0.0125 };
  const milk = pouch("NandiniMilk", "nandini_toned_milk");
  tray(trays, "Shelf1Stock", FR.cx, SH[0] + 0.003, { ...B, z0: zIn + 0.065 }, [
    [tiffin("Tiffin"), pouch("IdBatterPouch", "id_batter", true, 0.85), carton("MastiButtermilk", "amul_masti_buttermilk", 4)],
    [milk],
  ], (g) => ["aavin_milk", "amul_taaza_pouch"].forEach((k, i) => g.add(at(pouch(i ? "AmulTaazaPouch" : "AavinMilk", k), milk.position.x, milk.position.z))));
  tray(trays, "FrShelf2Stock", FR.cx, SH[1] + 0.003, B, [
    [food.coconutHalf("CoconutHalf", 0, 0, 0, 1), food.melonHalf("WatermelonHalf", 0, 0, 0, 1)],
    [paperTub("NandhanaPalace", "nandana_tub_wrap", 0.0525, 0.075), paperTub("NandhanaPalace2", "nandana_tub_wrap", 0.0525, 0.075), tin("RnrBiryani", "rnr_tin_lid", 0.06, 0.06)],
  ]);
  tray(trays, "FrCoverStock", FR.cx, cover + 0.003, { ...B, z0: zIn + 0.075 }, [
    [brick("AmulButter1", "amul_butter", 0.085, 0.032, 0.055, K.butter), brick("AmulCheese", "amul_cheese_slices", 0.12, 0.03, 0.12, K.cheese)],
    [1, 2, 3].map((i) => cupWithLid("AmulMastiCup" + i, "amul_masti_dahi_lid", 0.04, 0.05)).concat([pouch("AmulPaneerFr", "amul_paneer", false, 0.8)]),
  ]);
  const v = [];
  for (let i = 0; i < 5; i++) v.push(at(food.carrot("Carrot", 0, 0, 0, i + 1), -0.15 + i * 0.03, -0.2));
  for (let i = 0; i < 3; i++) { const b = at(food.brinjal("Brinjal", 0, 0, 0, i + 1), -0.05 + i * 0.07, -0.15); b.rotation.y = Math.PI / 2; v.push(b); }
  for (let i = 0; i < 4; i++) v.push(at(food.drumstick("Drumstick", 0, 0, 0, i + 1), 0.08 + i * 0.022, -0.24));
  for (let i = 0; i < 8; i++) v.push(at(food.okra("LadiesFinger", 0, 0, 0, i + 1), 0.11 + (i % 4) * 0.022, -0.05 + Math.floor(i / 4) * 0.02));
  ["green", "red", "yellow"].forEach((k, i) => v.push(at(food.capsicum("Capsicum", 0, 0, 0, k, i + 1), -0.15 + i * 0.075, 0.0)));
  ring(8, 0.0, -0.02, 0.1, 3).forEach(([x, z], i) => v.push(at(food.tomato("Tomato", 0, 0, 0, i + 1), x, z)));
  for (let i = 0; i < 10; i++) v.push(at(food.chilli("GreenChilli", 0, 0, 0, i + 1), 0.05 + i * 0.006, -0.08));
  v.push(at(food.herb("Coriander", 0, 0, 0, "coriander", 1), -0.1, -0.24));
  v.push(at(food.herb("CurryLeaves", 0, 0, 0, "curry", 2), 0.0, -0.22));
  heap(trays, "FreshZoneStock", FR.cx, { ...frD[0], ceil: cover - 0.003 - 0.012 }, v);
  const w = [];
  w.push(at(food.cabbage("Cabbage", 0, 0, 0, 1), -0.12, -0.2));
  w.push(at(food.cauliflower("Cauliflower", 0, 0, 0, 1), 0.1, -0.2));
  for (let i = 0; i < 8; i++) w.push(at(food.onion("Onion", 0, 0, 0, i + 1), -0.15 + (i % 4) * 0.07, -0.05 + Math.floor(i / 4) * 0.07));
  for (let i = 0; i < 6; i++) w.push(at(food.potato("Potato", 0, 0, 0, i + 1), 0.05 + (i % 3) * 0.06, -0.02 + Math.floor(i / 3) * 0.06));
  heap(trays, "FrDrawerLowStock", FR.cx, { ...frD[1], ceil: frDr[0][0] - 0.008 - 0.012 }, w);
}
{
  const B = { hw: FZ.hw - 0.02, z0: zIn + 0.03, z1: fzFront - 0.0125 };
  tray(cab, "FzShelf1Stock", FZ.cx, SH[0] + 0.003, { ...B, z0: zIn + 0.065 }, [[iceTub("AmulVanillaMagic", "amul_vanilla_magic_lid", 0.16, 0.085, 0.16), pouch("FreshoGreenPeas", "fresho_green_peas", false, 0.5)]]);
  tray(cab, "FzShelf2Stock", FZ.cx, SH[1] + 0.003, B, [[pouch("ViswasParotta", "viswas_parotta", false, 0.75)], [pouch("NityaParotta", "nitya_parotta", false, 0.75)]]);
  const u = [];
  u.push(at(iceTub("AmulVanillaMagic2", "amul_vanilla_magic_lid", 0.16, 0.085, 0.16), -0.06, -0.15));
  u.push(at(iceTub("AmulRajbhog", "amul_rajbhog_lid", 0.16, 0.085, 0.16), 0.0, 0.0));
  heap(fzDrawer, "FzDrawerUpStock", FZ.cx, { ...fzD[0], ceil: cover - 0.003 - 0.012 }, u);
  const f = [];
  f.push(at(pouch("ViswasParotta2", "viswas_parotta", false, 0.8), 0.03, -0.05));
  f.push(at(pouch("AmulPaneer2", "amul_paneer", false, 0.8), 0.0, 0.02));
  heap(fzDrawer, "FzDrawerBotStock", FZ.cx, { ...fzD[2], ceil: fzDr[1][0] - 0.008 - 0.012 }, f);
}

// ── doors: the freezer hinged on the left, the fridge on the right ──
// a non-indexed geometry's triangles sorted into material groups by pick(group, centroid) -> material index
function regroup(geo, pick) {
  const src = geo.attributes, n = src.position.count / 3, groups = geo.groups.length ? geo.groups : [{ start: 0, count: n * 3, materialIndex: 0 }];
  const tri = [];
  for (const gr of groups) for (let t = gr.start / 3; t < (gr.start + gr.count) / 3; t++) {
    const c = new THREE.Vector3();
    for (let k = 0; k < 3; k++) c.add(new THREE.Vector3().fromBufferAttribute(src.position, 3 * t + k));
    tri.push([pick(gr.materialIndex, c.multiplyScalar(1 / 3)), t]);
  }
  tri.sort((a, b) => a[0] - b[0]);
  const out = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(src)) {
    const arr = new a.array.constructor(a.array.length);
    tri.forEach(([, t], i) => arr.set(a.array.subarray(3 * t * a.itemSize, 3 * (t + 1) * a.itemSize), 3 * i * a.itemSize));
    out.setAttribute(k, new THREE.BufferAttribute(arr, a.itemSize));
  }
  let s = 0;
  while (s < tri.length) { let e = s; while (e < tri.length && tri[e][0] === tri[s][0]) e++; out.addGroup(3 * s, 3 * (e - s), tri[s][0]); s = e; }
  return out;
}
// a door body from x0 to x1 (door space), with a grip slot in its x1 side (sx 1) or x0 side (sx -1); the photo on its front
// spans u0 to u1 and the door's height. The face is one 5 mm skin across the whole door, so no joint runs down it (a joint
// between two boxes on the face showed the dark slot walls through it as a 1-pixel line); behind it the body and the side
// strip, the strip cut through by the slot (a hole with rounded ends, as both 3/4 photos show), its walls dark
function body(g, name, x0, x1, sx, F, u0, u1) {
  const [ys0, ys1] = slotY, [zs0, zs1] = slotZ, h = doorH, E = doorEdge, R = recess, Bk = doorBack, tS = 0.005;
  const xs = sx > 0 ? x1 - slotD : x0 + slotD;
  const [bx0, bx1] = sx > 0 ? [x0, xs] : [xs, x1];
  const ex0 = sx > 0 ? xs : x0;
  g.add(frontUV(span(name + "Face", x0, x1, 0, h, zF - tS, zF, [E, E, E, E, F, E]), u0, u1, h, 0));
  // (its face to the strip is DoorEdge too, the slot's floor: headless Chrome's software renderer lets edge-on faces behind a
  // closed door win a sample, and a dark face there drew a dark line down the door)
  g.add(span(name + "Body", bx0, bx1, 0, h, zB, zF - tS, [E, E, E, E, E, Bk]));
  // the strip's outline in (u = -z, y), the slot a hole in it, extruded across x
  const r = (zs1 - zs0) / 2, uA = -zs1, uB = -zs0, uc = (uA + uB) / 2;
  const sh = new THREE.Shape();
  sh.moveTo(-(zF - tS), 0); sh.lineTo(-zB, 0); sh.lineTo(-zB, h); sh.lineTo(-(zF - tS), h); sh.lineTo(-(zF - tS), 0);
  const hole = new THREE.Path();
  hole.moveTo(uA, ys0 + r); hole.lineTo(uA, ys1 - r); hole.absarc(uc, ys1 - r, r, Math.PI, 0, true);
  hole.lineTo(uB, ys0 + r); hole.absarc(uc, ys0 + r, r, 0, Math.PI, true);
  sh.holes.push(hole);
  let geo = new THREE.ExtrudeGeometry(sh, { depth: slotD, bevelEnabled: false, curveSegments: 10 }).rotateY(Math.PI / 2).translate(ex0, 0, 0);
  // caps (the side face and the inner face) DoorEdge; walls: the back DoorLiner, the slot Recess, the rest DoorEdge
  geo = regroup(geo, (gi, c) => (gi === 0 ? 0 : Math.abs(c.z - zB) < 1e-5 ? 1 : c.z > zs0 - 1e-4 && c.z < zs1 + 1e-4 && c.y > ys0 - 1e-4 && c.y < ys1 + 1e-4 ? 2 : 0));
  g.add(mesh(name + "SlotSide", geo, [E, Bk, R]));
}
// a door's moulded liner block, x0..x1, y0..y1 at the door's back (zb), its face at zl inset by d on every side (a moulding's
// draft, as the HRT-683): square sides sat edge-on to the straight-on camera, and headless Chrome's software renderer let some
// of their samples through the closed door as thin light lines
function linerBlock(name, x0, x1, y0, y1, zl, zb, d, m) {
  const A = [[x0 + d, y0 + d, zl], [x1 - d, y0 + d, zl], [x1 - d, y1 - d, zl], [x0 + d, y1 - d, zl]], Bq = [[x0, y0, zb], [x1, y0, zb], [x1, y1, zb], [x0, y1, zb]];
  const quads = [[A[1], A[0], A[3], A[2]], [A[0], A[1], Bq[1], Bq[0]], [A[1], A[2], Bq[2], Bq[1]], [A[2], A[3], Bq[3], Bq[2]], [A[3], A[0], Bq[0], Bq[3]]];
  const pos = [];
  for (const [a, b, c, e] of quads) pos.push(...a, ...b, ...c, ...a, ...c, ...e);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  geo.computeVertexNormals();
  return mesh(name, geo, m);
}
// the gasket round the opening, the liner block inside it and the bins standing on the liner's face (door space)
// how far from its hinge a door bin may reach on the door's free side: a deep bin's far corner swings towards the middle
// by up to 2 cm before it leaves the opening, so the bins stop where that swing clears the mullion (2 mm to spare), as the
// real door opens past it. xm: the mullion's face from the hinge, zc: the cabinet's front, zs: the bin's depths (door frame)
function clearReach(xm, zc, zs, angle = 120) {
  let lo = 0, hi = xm;
  for (let k = 0; k < 40; k++) {
    const r = (lo + hi) / 2;
    let ok = true;
    for (let a = 0; a <= angle && ok; a += 0.5) {
      const t = a * Math.PI / 180;
      for (const z of zs) if (z * Math.cos(t) + r * Math.sin(t) < zc && r * Math.cos(t) - z * Math.sin(t) > xm) ok = false;
    }
    if (ok) lo = r; else hi = r;
  }
  return lo;
}
function doorInside(g, name, c, lim = {}) {
  const L = (x) => x - g.position.x, y0 = yFloor - yD0, y1 = yCeil - yD0, zg0 = zB - 0.0115, zl = linerFace - zPiv;
  // the gasket band is 18 mm wide, but never past the door's own edge (lim, world x): the fridge door's band stopped 9 mm
  // under the freezer door and caught its grip slot as the door began to open. It runs up to the cabinet's top and down to
  // the door's own bottom edge, so the 15 mm gap behind the doors is closed there too (from the side, low down, the floor
  // showed through it under the bottom band)
  const ox0 = Math.max(L(c.x0) - 0.018, lim.x0 != null ? L(lim.x0) + 0.0005 : -1), ox1 = Math.min(L(c.x1) + 0.018, lim.x1 != null ? L(lim.x1) - 0.0005 : 1), oy0 = 0.0005, oy1 = yTop - yD0 - 0.0005;
  g.add(span(name + "GasketT", ox0, ox1, y1, oy1, zg0, zB, gasket));
  g.add(span(name + "GasketB", ox0, ox1, oy0, y0, zg0, zB, gasket));
  g.add(span(name + "GasketL", ox0, L(c.x0), y0, y1, zg0, zB, gasket));
  g.add(span(name + "GasketR", L(c.x1), ox1, y0, y1, zg0, zB, gasket));
  g.add(linerBlock(name + "Liner", L(c.x0) + 0.004, L(c.x1) - 0.004, y0 + 0.004, y1 - 0.004, zl, zB, 0.008, doorBack));
  const B = BINS[name], out = [];
  // the fridge door's bins stop 33 mm in from the opening's hinge side (ESTIMATED), so with the door open the trays slide
  // their full 240 mm out past the bins' hinge ends
  let bx0 = L(c.x0) + 0.016, bx1 = L(c.x1) - (g.position.x > 0 ? 0.033 : 0.016);
  { const zs = [zl, zl - B.d], zc = zCab - zPiv + 0.001;
    if (g.position.x < 0) bx1 = Math.min(bx1, clearReach(L(c.x1) - 0.002, zc, zs));
    else bx0 = Math.max(bx0, -clearReach(-L(c.x0) - 0.002, zc, zs)); }
  B.at.forEach(([fy, h], i) => {
    const f = fy - yD0, za = zl, zb = zl - B.d;
    g.add(span(`${name}Bin${i}Floor`, bx0, bx1, f, f + 0.004, zb, za, clear));
    g.add(span(`${name}Bin${i}Lip`, bx0 + 0.004, bx1 - 0.004, f + 0.004, f + h - 0.008, zb, zb + 0.004, clear));
    g.add(span(`${name}Bin${i}Rim`, bx0, bx1, f + h - 0.008, f + h, zb, zb + 0.006, clearRib));
    g.add(span(`${name}Bin${i}EndL`, bx0, bx0 + 0.004, f + 0.004, f + h, zb, za, clear));
    g.add(span(`${name}Bin${i}EndR`, bx1 - 0.004, bx1, f + 0.004, f + h, zb, za, clear));
    out.push({ x0: bx0 + 0.008, x1: bx1 - 0.008, zm: zl - B.d / 2, y: f + 0.004 });
  });
  return out;
}
const row = (g, inside, items) => { items.forEach((o) => { face(o); o.position.y = inside.y; g.add(o); }); lineUp(items, inside.x0, inside.x1, inside.zm, { middle: true }); };

const freezerDoor = group("FreezerDoor", -pivX, yD0, zPiv);
{
  const L = (x) => x + pivX;
  body(freezerDoor, "FreezerDoor", L(-xo), L(fzEdge), 1, doorFzM, L(-xo), L(fzEdge));
  // Godrej's script, 50 mm wide, 266 mm left of the middle, 98 mm under the door's top (front photo)
  { const b = fs.readFileSync(`${T}/logo_dark.png`);
    freezerDoor.add(plane("GodrejLogoDecal", 0.05, 0.05 * b.readUInt32BE(20) / b.readUInt32BE(16), logoM, L(-0.266), H - 0.098 - yD0, zF + 0.0004)); }
  const bins = doorInside(freezerDoor, "FreezerDoor", FZ, { x1: fzEdge });
  const packs = [["fresho_green_peas", "viswas_parotta", "amul_paneer"], ["nitya_parotta", "fresho_green_peas", "amul_paneer"], ["viswas_parotta", "amul_paneer", "fresho_green_peas"], ["amul_paneer", "nitya_parotta", "fresho_green_peas"]];
  bins.forEach((b, i) => row(freezerDoor, b, packs[i].map((k, j) => pouch(`FzPack${j}`, k, true, 0.5))));
}
const fridgeDoor = group("FridgeDoor", pivX, yD0, zPiv);
{
  const L = (x) => x - pivX;
  body(fridgeDoor, "FridgeDoor", L(frEdge), L(xo), -1, doorFrM, L(frEdge), L(xo));
  // the control panel printed on the glass: 52 x 216 mm (the close-up's proportions), its middle 88 mm right of the cabinet's middle (front photo), its top 163 mm under the door's top
  fridgeDoor.add(plane("DisplayPrint", 0.052, 0.216, printDisp, L(0.088), H - 0.163 - 0.108 - yD0, zF + 0.0004));
  // the long dark grip bar down the fridge door's inner edge (Godrej's front and 3/4 photos), 14 mm wide, 6 mm proud (ESTIMATED)
  fridgeDoor.add(mesh("GripBar", new THREE.BoxGeometry(0.014, 1.05, 0.002), mat("GripBar", 0x0c0c0e, { metal: 0.5, rough: 0.25 }), L(frEdge) + 0.012, 0.45 - yD0 + 0.525, zF - 0.0002));
  const bins = doorInside(fridgeDoor, "FridgeDoor", FR, { x0: frEdge });
  row(fridgeDoor, bins[0], [eggTray("EggTray", 8)]);
  row(fridgeDoor, bins[1], [carton("RealMango", "real_mango", 2), carton("RealMixedFruit", "real_mixed_fruit", 1), carton("AmulTaaza", "amul_taaza_carton", 3), pouch("NandiniGhee", "nandini_ghee_pouch", true, 0.7)]);
  row(fridgeDoor, bins[2], [petBrand("Coke", "coke_label", 0.036, 0.3, 0x2a1408, 0xc42b22), petBrand("Fanta", "fanta_label", 0.036, 0.3, 0xe8820e, 0xe07a12),
    petBrand("ThumsUp", "thumsup_label", 0.036, 0.3, 0x2a1408, 0x1b3a8c), petBrand("Bisleri", "bisleri_label", 0.0345, 0.265, 0xcfe9f7, 0x1a6fb0, 0.6)]);
  row(fridgeDoor, bins[3], [brandJar("MothersPickle", "mothers_mango_pickle", 0.036, 0.07, K.jarGreen, K.goldLid), brandJar("MothersPickle2", "mothers_mango_pickle", 0.036, 0.07, K.jarGreen, K.goldLid),
    brandJar("AavinGhee", "aavin_ghee_jar", 0.034, 0.07, K.amber, K.goldLid), pouch("SakthiSambar", "sakthi_sambar_powder", true, 0.8)]);
}
root.add(freezerDoor, fridgeDoor);
// every mesh written without an index (the extruded and stock shapes) gets one, its repeated corners shared: the same
// triangles, normals and texture places, in less of the file (as the Samsung RS76CG8113)
{
  const done = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.geometry.index) return;
    if (!done.has(o.geometry)) done.set(o.geometry, mergeVertices(o.geometry, 1e-6));
    o.geometry = done.get(o.geometry);
  });
}
const parts = productParts(PRODUCTS, ID);
// what a slide may travel with its door open (the LG 650 L's check): points 1 cm apart through every mesh of the open door,
// tested against each sliding mesh's box
{
  const AXY = new THREE.Vector3(0, 1, 0);
  for (const p of parts.filter((q) => q.slide)) {
    const outer = parts.find((q) => q.key === p.needs), dn = root.getObjectByName(outer.node), sn = root.getObjectByName(p.node);
    const q0 = dn.quaternion.clone();
    dn.quaternion.setFromAxisAngle(AXY, THREE.MathUtils.degToRad(outer.angle));
    root.updateMatrixWorld(true);
    const pts = [];
    dn.traverse((c) => {
      if (!c.isMesh) return;
      c.geometry.computeBoundingBox();
      const b = c.geometry.boundingBox, n = [0, 1, 2].map((k) => Math.max(1, Math.ceil((b.max.getComponent(k) - b.min.getComponent(k)) / 0.01)));
      for (let i = 0; i <= n[0]; i++) for (let j = 0; j <= n[1]; j++) for (let k = 0; k <= n[2]; k++)
        pts.push(new THREE.Vector3(b.min.x + (b.max.x - b.min.x) * i / n[0], b.min.y + (b.max.y - b.min.y) * j / n[1], b.min.z + (b.max.z - b.min.z) * k / n[2]).applyMatrix4(c.matrixWorld));
    });
    const own = []; sn.traverse((c) => c.isMesh && own.push(new THREE.Box3().setFromObject(c)));
    dn.quaternion.copy(q0); root.updateMatrixWorld(true);
    let max = 1;
    for (const a of own) for (const v of pts) if (v.x > a.min.x - 0.002 && v.x < a.max.x + 0.002 && v.y > a.min.y - 0.002 && v.y < a.max.y + 0.002 && v.z >= a.max.z - 0.001) max = Math.min(max, v.z - a.max.z);
    console.log(`slide ${p.key}: ${p.slide[2]} m set, ${max.toFixed(3)} m before it meets the open ${outer.key} door`);
  }
}
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
const used = new Set();
root.traverse((o) => o.material && [].concat(o.material).forEach((m) => used.add(m.name)));
const only = (t) => Object.fromEntries(Object.entries(t).filter(([k]) => used.has(k)));

await exportGLB(root, clips, OUT, only({
  print_display: `${T}/${C0.panel}`, GodrejLogo: `${T}/${C0.logo}`,
  ...food.textures(`${TEX}/food`),
  ...Object.fromEntries(Object.keys(labelMats).map((n) => [n, `${TEX}/brands/small/${n.slice(3)}.jpg`])),
}), { dir: `${TEX}/grain`, materials: { SidePaint: { type: "peel_soft" }, TopPaint: { type: "peel_soft" } } });

// ── the clear coat on the glass doors, and the colours as material variants ──
{
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.readBinary(new Uint8Array(fs.readFileSync(OUT)));
  const ext = doc.createExtension(KHRMaterialsVariants);
  const coatExt = doc.getRoot().listExtensionsUsed().find((e) => e.extensionName === "KHR_materials_clearcoat") || doc.createExtension(KHRMaterialsClearcoat);
  const lin = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  const vs = COLOURS.map((c) => ext.createVariant(c.name));
  const mats = doc.getRoot().listMaterials(), texs = new Map();
  const tex = (file) => { if (!texs.has(file)) texs.set(file, doc.createTexture(file.split("/").pop().replace(/\.\w+$/, "")).setImage(new Uint8Array(fs.readFileSync(file))).setMimeType("image/png")); return texs.get(file); };
  const get = (name) => { const m = mats.find((x) => x.getName() === name); if (!m) throw new Error("no material " + name); return m; };
  for (const n of ["DoorFreezer", "DoorFridge"]) get(n).setExtension("KHR_materials_clearcoat", coatExt.createClearcoat().setClearcoatFactor(1).setClearcoatRoughnessFactor(0.04));
  const alt = {};
  const variantsOf = (name, make) => { const base = get(name); alt[name] = COLOURS.map((c, i) => (i === 0 ? base : make(base.clone().setName(`${name}_${c.key}`), c))); };
  variantsOf("DoorFreezer", (m, c) => m.setBaseColorFactor([...lin(c.fz), 1]));
  variantsOf("DoorFridge", (m, c) => m.setBaseColorFactor([...lin(c.fr), 1]));
  variantsOf("DoorEdge", (m, c) => m.setBaseColorFactor([...lin(c.edge), 1]));
  for (const n of ["SidePaint", "TopPaint", "CabFrame"]) variantsOf(n, (m, c) => m.setBaseColorFactor([...lin(c.side), 1]));
  variantsOf("GodrejLogo", (m, c) => m.setBaseColorTexture(tex(`${T}/${c.logo}`)));
  variantsOf("print_display", (m, c) => m.setBaseColorTexture(tex(`${T}/${c.panel}`)));
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    const list0 = alt[p.getMaterial()?.getName()];
    if (!list0) continue;
    const list = ext.createMappingList();
    list0.forEach((mm, i) => list.addMapping(ext.createMapping().setMaterial(mm).addVariant(vs[i])));
    p.setExtension("KHR_materials_variants", list);
  }
  fs.writeFileSync(OUT, await io.writeBinary(doc));
  console.log(OUT, (fs.statSync(OUT).size / 1048576).toFixed(2) + " MB with", COLOURS.length, "colours");
}
