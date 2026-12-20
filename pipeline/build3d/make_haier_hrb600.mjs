// Haier Lumiere 520 L four-door ("4 Door Side By Side" on Haier's pages, "French Door Refrigerators (4 Door)" in their
// specs) frost-free refrigerator, built as two products from one builder, chosen by the entry's id:
//   haier-hrb-600kgu1  HRB-600KGU1, Black Glass, Haier's "Classic" panel printed on the glass, Wi-Fi, a GARDENFRESH fruit
//                      box under the third shelf (Haier's photos; 7 drawers in Haier's specs)
//   haier-hrb-600is    HRB-600IS, Inox Steel, the "Basic" panel in a black glass window, no fruit box (6 drawers)
// Built to Haier's published size, 830 W x 1900 H x 635 D mm (Haier India's pages, "830*635*1900"), the T-door user manual
// Haier links from both pages (cabinet 560 mm deep without its doors; 995 mm deep with the doors at 90 deg and 953 mm at
// their maximum opening, so about 115 deg) and Haier's galleries of each code (straight fronts, both 3/4 views, every door open, the
// display close-ups). Four doors, each on its own button: the two French doors over the fridge (each opens alone), the
// freezer door (left) and the convertible door (right) below, plus the two FRESHZONE drawers (FridgeTrays: they span both
// French doors, so they need both open). Inside, as the open photos show: the DAYLIGHT LED bar, MAGIC COOLING on the back
// wall, three glass shelves (the fruit box under the third on the Black Glass), the glass cover over the two FRESHZONE
// drawers; the freezer's twist ice maker over its tray and two FREEZEZONE drawers; the convertible's tray and two
// MAGICZONE drawers; three racks on each French door, none on the lower doors. Every height inside is ESTIMATED off the
// open photo (NOTES.md). Stocked for a south Indian kitchen (vegetarian, the LG GV-B23 / Whirlpool 22461 fitting).
// usage: node make_haier_hrb600.mjs <entry .json, never products.json> <tex dir> <out.glb>
import fs from "node:fs";
import { THREE, mat, mesh, box, group, flipV, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";
import { Food } from "./food.mjs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsClearcoat, KHRMaterialsSpecular } from "@gltf-transform/extensions";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = JSON.parse(fs.readFileSync(PRODUCTS, "utf8")).products[0].id;
const KIND = { "haier-hrb-600kgu1": "kg", "haier-hrb-600is": "is" }[ID];
if (!KIND) throw new Error(`not a Lumiere id: ${ID}`);
const T = `${TEX}/haier_hrb600`;

// ── size (metres): Haier's 830 x 1900 x 635 mm; the manual's 560 mm cabinet; the rest read off Haier's photos ──
const W = 0.83, H = 1.9, D = 0.635;
const zBack = -D / 2;
const zF0 = D / 2;                 // door fronts
const doorT = 0.065;               // door body; with the 10 mm gasket the manual's 75 mm (635 - 560)
const zDoor = zF0 - doorT;         // door back face
const zCab = zBack + 0.56;         // cabinet front: the manual's 560 mm
const eH = 0.004, zPiv = zDoor + 0.006, ANG = 115; // hinge axis 4 mm inside each side; doors open 115 deg (the manual's
// space plan: 995 mm deep with the doors at 90 deg, 953 mm at their maximum, so each door turns about 25 deg past square:
// ESTIMATED from those two figures)
const xOut = W / 2, xIn = 0.375;   // outer sides; inner walls (open photo: 746 mm across the liner at the front)
const yBot = 0.026, yTop = 1.89;   // cabinet bottom (the doors' foot, front photo) and top (open photo: 10 mm under the doors)
// front photo kg_front (0.424 px/mm across, 0.4205 up; door top row 100.5, floor row 899.5): the French doors 816 mm to the
// top, their foot an undercut grip 14 mm tall; the lower doors from 26 mm, their face to 774, the light lip 774-785 and the
// recess channel 785-812 above it; a 4 mm gap
const yU0 = 0.816, yG1 = 0.83, yL0 = 0.026, yL1 = 0.774, yLip = 0.785, yB1 = 0.812;
const gap = 0.005;                 // each door's edge 5 mm from the middle: a 10 mm seam (front x 498-502)
// open photo kg_open (0.396 px/mm up on the cabinet front, floor row 870): ceilings, shelves, the mullion, the drawers
const yCeil = 1.843, yFrFloor = 0.859, yRail0 = 0.783, yFzFloor = 0.076;
const sh1 = 1.654, sh2 = 1.449, sh3 = 1.288, shC = 1.09;
const zIn1 = zBack + 0.06;         // the inner back wall (ESTIMATED)
const zStep = zIn1 + 0.17, yStep = 0.24; // the step over the compressor bay behind the bottom drawers (ESTIMATED)
const div = 0.017;                 // the divider between freezer and convertible (open photo: 34 mm)
const dykeU = 0.035, dykeL = 0.03, bDep = 0.095;  // door liners and rack depth (ESTIMATED)
const frFront = zDoor - dykeU - bDep - 0.01;      // shelves and drawers stop 1 cm short of the shut doors' racks
const fzFront = zDoor - dykeL - 0.012;            // the lower doors carry no racks (open photo, manual)
const FZL = { x0: -xIn, x1: -div }, FZR = { x0: div, x1: xIn };
// the finishes: black glass as the Whirlpool 22461's (a deep base under a glass coat, no reflection of its own), Inox as
// brushed steel under a light coat (the 328 L's Nickel Steel recipe)
const GLASS = { metal: 0, rough: 0.6, coat: [1, 0.05] };
const STEEL = { metal: 0.38, rough: 0.6, coat: [0.3, 0.3] };

// ── materials ──
const doorU = KIND === "kg" ? mat("DoorUpper", 0x0b0b0c, { metal: GLASS.metal, rough: GLASS.rough }) : mat("DoorUpper", 0xffffff, { metal: STEEL.metal, rough: STEEL.rough });
const doorL = KIND === "kg" ? mat("DoorLower", 0x0b0b0c, { metal: GLASS.metal, rough: GLASS.rough }) : mat("DoorLower", 0xffffff, { metal: STEEL.metal, rough: STEEL.rough });
const doorEdge = mat("DoorEdge", KIND === "kg" ? 0x18191b : 0x45464a, { metal: 0.3, rough: 0.45 });   // the doors' edges (3/4 photos)
const gripM = mat("GripEdge", KIND === "kg" ? 0x76787c : 0x8c8e92, { metal: 0.4, rough: 0.4 });      // the French doors' undercut grip (front: a lit band)
const lipM = mat("HandleLip", 0xd9dbde, { metal: 0.45, rough: 0.3 });                                  // the lower doors' light lip (front: 254)
const channelM = mat("HandleChannel", 0x3e3f42, { metal: 0.2, rough: 0.55 });                          // its recess (front 57-84)
const doorBack = mat("DoorLiner", 0xeef0f2, { rough: 0.55 });
const sideSteel = mat("SideSteel", KIND === "kg" ? 0x2a2b2e : 0x3d3e41, { metal: 0.3, rough: 0.5 });  // dark grey painted sides (3/4 photos)
const topSteel = mat("TopSteel", KIND === "kg" ? 0x2a2b2d : 0x3b3c3f, { metal: 0.15, rough: 0.7 });
const frameM = mat("CabFrame", 0x1e1f21, { metal: 0.2, rough: 0.6 });
const rearM = mat("RearPanel", 0xffffff, { metal: 0.3, rough: 0.55 });                                // Haier's rear photo
const darkM = mat("HingeDark", 0x1f2022, { rough: 0.6 });
const pinM = mat("Pin", 0xc4c7cb, { metal: 0.9, rough: 0.3 });
const hingeM = mat("HingeSilver", 0xb9bcc0, { metal: 0.85, rough: 0.3 });
const markM = mat("HaierMark", 0xffffff, { rough: 0.35, opacity: 0.999 });
const magicM = mat("PrintMagic", 0xffffff, { rough: 0.35, opacity: 0.999 });
const displayM = KIND === "kg" ? mat("DisplayPrint", 0xffffff, { rough: 0.3, opacity: 0.999 }) : mat("DisplayGlass", 0xffffff, { rough: 0.5 });
const liner = mat("Liner", 0xf1f3f5, { rough: 0.6 });
const linerSide = mat("LinerSide", 0xe4e8ec, { rough: 0.65 });
const linerGrey = mat("LinerGrey", 0xd3d7dc, { rough: 0.6 });
const gasket = mat("Gasket", 0x2c2e31, { rough: 0.85 });
const ventBlack = mat("VentBlack", 0x1c1d20, { rough: 0.7 });
const clear = mat("ClearPlastic", 0xc3d0da, { rough: 0.12, opacity: 0.5, side: THREE.DoubleSide });
const clearLight = mat("ClearPlasticLight", 0xdfe7ee, { rough: 0.12, opacity: 0.26, side: THREE.DoubleSide });
const clearRib = mat("ClearRib", 0xeef3f7, { rough: 0.3 });
const glass = mat("TemperedGlass", 0xa9cdd6, { rough: 0.05, opacity: 0.55, side: THREE.DoubleSide });
const shelfTrim = mat("ShelfTrim", 0xe6e9ec, { rough: 0.4 });
const edgeGreen = mat("GlassEdge", 0x7fa7b0, { rough: 0.3 });
const white = mat("WhitePlastic", 0xf6f7f8, { rough: 0.45 });
const lightM = mat("Led", 0xffffff, { emissive: 0xf4f8ff, emissiveIntensity: 1.5 });
const footM = mat("Foot", 0x131416, { rough: 0.7 });
const print = (n) => mat(n, 0xffffff, { rough: 0.6, opacity: 0.999 });
const printCool = print("print_cooling"), printDay = print("print_daylight"), printGarden = print("print_garden");
const printFresh = print("print_freshzone"), printFreeze = print("print_freezezone"), printMagicZ = print("print_magiczone");
// ── small builders ──
const cyl = (name, rt, rb, h, m, x, y, z, seg = 14) => mesh(name, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);
const plane = (name, w, h, m, x, y, z) => mesh(name, flipV(new THREE.PlaneGeometry(w, h)), m, x, y, z);
const span = (name, x0, x1, y0, y1, z0, z1, m) => mesh(name, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
// the doors' inside parts lean 2 degrees in plan, their backs toward the hinge, so no side is seen exactly edge-on through
// a shut door (the LG GV-B23's lesson: headless Chrome drew such sides as thin light lines)
const LEAN = Math.tan(THREE.MathUtils.degToRad(2));
function lean(o, dir) {
  o.traverse((c) => {
    if (!c.isMesh) return;
    const pos = c.geometry.attributes.position;
    c.geometry.computeBoundingBox();
    const zf = c.geometry.boundingBox.max.z;
    for (let i = 0; i < pos.count; i++) pos.setX(i, pos.getX(i) + dir * LEAN * (zf - pos.getZ(i)));
    pos.needsUpdate = true;
    c.geometry.computeVertexNormals();
  });
  return o;
}
function rrect(u0, u1, v0, v1, r, sh = new THREE.Shape()) {
  sh.moveTo(u0 + r, v0); sh.lineTo(u1 - r, v0); sh.quadraticCurveTo(u1, v0, u1, v0 + r); sh.lineTo(u1, v1 - r);
  sh.quadraticCurveTo(u1, v1, u1 - r, v1); sh.lineTo(u0 + r, v1); sh.quadraticCurveTo(u0, v1, u0, v1 - r); sh.lineTo(u0, v0 + r);
  sh.quadraticCurveTo(u0, v0, u0 + r, v0);
  return sh;
}


const root = group(KIND === "kg" ? "HaierHRB600KGU1" : "HaierHRB600IS");
const cab = group("Cabinet");
root.add(cab);
const png = (f) => { const b = fs.readFileSync(`${T}/${f}`); return [b.readUInt32BE(16) / 12000, b.readUInt32BE(20) / 12000]; };

// ── cabinet shell: dark grey painted sides and top (3/4 photos), the white liner inside ──
for (const s of [-1, 1]) {
  cab.add(span(s > 0 ? "SideRight" : "SideLeft", s > 0 ? xIn : -xOut, s > 0 ? xOut : -xIn, yBot, yTop, zBack + 0.004, zCab,
    s > 0 ? [sideSteel, linerSide, topSteel, footM, frameM, rearM] : [linerSide, sideSteel, topSteel, footM, frameM, rearM]));
}
cab.add(span("Top", -xIn, xIn, yCeil, yTop, zBack + 0.004, zCab, [topSteel, topSteel, topSteel, liner, frameM, rearM]));
cab.add(span("MidRail", -xIn, xIn, yRail0, yFrFloor, zIn1, zCab, [liner, liner, liner, liner, liner, liner]));
// a dark band on the rail's face behind the 4 mm gap between the door pairs: the white rail lit through the gap showed as a
// light line (the Whirlpool 22461's lesson)
cab.add(span("MidRailGapBand", -xIn, xIn, yB1 - 0.006, yU0 + 0.006, zCab + 0.0002, zCab + 0.0008, frameM));
cab.add(span("Base", -xIn, xIn, yBot, yFzFloor, zIn1 + 0.1, zCab, [liner, liner, liner, footM, footM, liner]));
cab.add(span("BackWall", -xIn, xIn, yStep, yCeil, zBack + 0.012, zIn1, [liner, liner, liner, liner, liner, rearM]));
cab.add(span("DividerFz", -div, div, yFzFloor, yRail0, zIn1, zCab, [linerSide, linerSide, liner, liner, liner, liner]));
cab.add(span("CompressorStep", -xIn, xIn, yFzFloor - 0.002, yStep, zIn1 - 0.002, zStep, liner));
// the back: Haier's rear photo of the Lumiere body (the embossed plate and the covered compressor bay with its two vent
// grilles) on a 4 mm plate across the whole back; no cord shows on it, so none is modelled
cab.add(mesh("RearPlate", flipV(new THREE.BoxGeometry(W, yTop - yBot, 0.004)), [sideSteel, sideSteel, topSteel, footM, liner, rearM], 0, (yTop + yBot) / 2, zBack + 0.002));
cab.add(span("BayFill", -xIn, xIn, yBot, yStep, zBack + 0.004, zIn1 - 0.002, footM));
// the round dark grille low on each side near the back (both 3/4 photos of every Lumiere colour; size and place ESTIMATED
// off kg_34_a and kg_34_b: about 64 mm across, its middle 85 mm up and 75 mm from the back)
// (a flat disc 0.8 mm thick, 0.6 mm off the side: standing proud it made the body 5.6 mm too wide in RealityKit)
for (const s of [-1, 1]) cab.add(cyl("SideVent", 0.032, 0.032, 0.0008, ventBlack, s * (xOut + 0.0004), 0.085, zBack + 0.075, 32).rotateZ(Math.PI / 2));
// hinges: the top ones behind the doors' top corners (the doors stand 10 mm over the cabinet), the middle ones in the
// gap between the door pairs at the outer corners, the lower brackets with the front feet under them (front photo: the
// brackets 337-403 mm out, the feet r 16.5 mm at 383 mm)
for (const s of [-1, 1]) {
  const xa = s > 0 ? xOut - 0.07 : -xOut, xb = s > 0 ? xOut : -xOut + 0.07;
  cab.add(span("HingeTop", xa, xb, yTop, H - 0.004, zCab - 0.06, zCab, darkM));
  cab.add(span("HingeTopArm", xa + 0.012, xb - 0.012, yTop + 0.002, H - 0.006, zCab, zDoor - 0.003, darkM));
  cab.add(span("HingeMidArm", s > 0 ? xOut - 0.07 : -xOut + 0.003, s > 0 ? xOut - 0.003 : -xOut + 0.07, yB1 + 0.0008, yU0 - 0.0008, zCab, zPiv + 0.01, darkM));
  cab.add(cyl("HingeMidPin", 0.0035, 0.0035, yU0 - yB1 - 0.0004, pinM, s * (xOut - eH), (yB1 + yU0) / 2, zPiv, 14));
  cab.add(span("HingeLow", s > 0 ? 0.337 : -0.403, s > 0 ? 0.403 : -0.337, 0.013, yL0 - 0.001, zCab - 0.05, zPiv + 0.02, darkM));
  cab.add(cyl("FootFront", 0.0165, 0.0175, 0.013, footM, s * 0.383, 0.0065, zCab - 0.03, 18));
  cab.add(cyl("FootRear", 0.0165, 0.0175, yBot, footM, s * 0.38, yBot / 2, zBack + 0.06, 18));
}

// ── inside, fixed ──
// the DAYLIGHT bar across the fridge ceiling's front (open photo and Haier's close-up kg_daylight: a white bar with the
// word on its face and the light under it; about 300 mm long: ESTIMATED)
{
  const z1 = zCab - 0.05, z0 = z1 - 0.03;
  cab.add(span("DaylightBar", -0.15, 0.15, yCeil - 0.018, yCeil, z0, z1, white));
  cab.add(span("DaylightLed", -0.14, 0.14, yCeil - 0.0195, yCeil - 0.018, z0 + 0.004, z1 - 0.004, lightM));
  const [dw, dh] = png("print_daylight.png");
  cab.add(plane("DaylightDecal", dw, dh, printDay, 0, yCeil - 0.009, z1 + 0.0007));
}
// MAGIC COOLING (ALL FRESH under it) printed on the back wall between the first two shelves (open photo)
{ const [cw, ch] = png("print_cooling.png"); cab.add(plane("MagicCoolingDecal", cw, ch, printCool, 0, (sh1 + sh2) / 2 + 0.01, zIn1 + 0.0007)); }
// shelf supports in the side walls
for (const y of [sh1, sh2, sh3, shC]) for (const s of [-1, 1]) cab.add(span("SideLedge", s < 0 ? -xIn : xIn - 0.008, s < 0 ? -xIn + 0.008 : xIn, y - 0.02, y - 0.0075, zIn1 + 0.02, frFront - 0.03, linerSide));
function shelf(parent, name, x0, x1, y, front) {
  const g = group(name, 0, 0, 0);
  g.add(span(name + "Glass", x0 + 0.004, x1 - 0.004, y - 0.003, y + 0.003, zIn1 + 0.006, front - 0.01, glass));
  g.add(span(name + "Trim", x0 + 0.004, x1 - 0.004, y - 0.006, y + 0.006, front - 0.01, front, shelfTrim));
  g.add(span(name + "Edge", x0 + 0.004, x1 - 0.004, y - 0.005, y - 0.003, zIn1 + 0.006, zIn1 + 0.014, edgeGreen));
  g.add(span(name + "RailL", x0 + 0.004, x0 + 0.012, y - 0.007, y - 0.003, zIn1 + 0.014, front - 0.01, linerGrey));
  g.add(span(name + "RailR", x1 - 0.012, x1 - 0.004, y - 0.007, y - 0.003, zIn1 + 0.014, front - 0.01, linerGrey));
  parent.add(g);
}
shelf(cab, "FrShelf1", -xIn, xIn, sh1, frFront);
shelf(cab, "FrShelf2", -xIn, xIn, sh2, frFront);
shelf(cab, "FrShelf3", -xIn, xIn, sh3, frFront);
shelf(cab, "CrisperCover", -xIn, xIn, shC, frFront);

// a clear box: floor at y0 (its top), walls to y1, between x0 and x1, from zb to `front`; a rib along its top and the print
// on its front
function drawer(parent, name, x0, x1, y0, y1, front, { zb = zIn1 + 0.012, printM = null, pw = 0, ph = 0, py = 0, leanIn = 0 } = {}) {
  const g = group(name + "Box", 0, 0, 0);
  g.add(span(name + "Floor", x0, x1, y0 - 0.004, y0, zb, front, clear));
  g.add(span(name + "Back", x0, x1, y0, y1, zb, zb + 0.004, clearLight));
  const wl = g.add(span(name + "WallL", x0, x0 + 0.004, y0, y1, zb + 0.004, front - 0.004, clear)).children.at(-1);
  const wr = g.add(span(name + "WallR", x1 - 0.004, x1, y0, y1, zb + 0.004, front - 0.004, clear)).children.at(-1);
  if (leanIn) lean(leanIn > 0 ? wr : wl, leanIn);
  g.add(span(name + "Front", x0, x1, y0, y1, front - 0.004, front, clearLight));
  g.add(span(name + "Rim", x0, x1, y1 - 0.008, y1, front - 0.004, front + 0.002, clearRib));
  if (printM) g.add(plane(name + "Print", pw, ph, printM, (x0 + x1) / 2, py, front + 0.0007));
  parent.add(g);
  return g;
}
// the Black Glass's GARDENFRESH fruit box under the third shelf (its open photo; the Inox's has none, and Haier gives it
// 6 drawers against the Black Glass's 7)
const fbY0 = 1.14, fbY1 = sh3 - 0.012;
if (KIND === "kg") { const [gw, gh] = png("print_garden.png"); drawer(cab, "FruitBox", -0.3, 0.3, fbY0, fbY1, frFront, { zb: zIn1 + 0.08, printM: printGarden, pw: gw, ph: gh, py: 1.225 }); }
// the two FRESHZONE drawers under the glass cover (open photo: 871-1075 mm, the word at 1018), both slide out with their
// food (FridgeTrays), needing both French doors open
const crY0 = yFrFloor + 0.012, crY1 = shC - 0.015;
const CRL = { x0: -xIn + 0.008, x1: -0.004 }, CRR = { x0: 0.004, x1: xIn - 0.008 };
const trays = group("FridgeTrays");
cab.add(trays);
{ const [fw, fh] = png("print_freshzone.png"); for (const [c, nm] of [[CRL, "CrisperL"], [CRR, "CrisperR"]]) drawer(trays, nm, c.x0, c.x1, crY0, crY1, frFront, { printM: printFresh, pw: fw, ph: fh, py: 1.018 }); }
// freezer (left): the twist ice maker on its tray at the top left, two FREEZEZONE drawers; convertible (right): its tray
// with the vent box at the back, two MAGICZONE drawers (open photo: trays at 620 mm, drawers 374-601 and 96-354 mm, the
// words at 497 and 240 mm)
const tY0 = 0.62, d1Y0 = 0.374, d1Y1 = 0.601, d2Y0 = 0.096, d2Y1 = 0.354;
{
  const [zw, zh] = png("print_freezezone.png"), [mw, mh] = png("print_magiczone.png");
  for (const [c, nm, leanIn, pm, pw, ph] of [[FZL, "Fz", 1, printFreeze, zw, zh], [FZR, "Cv", -1, printMagicZ, mw, mh]]) {
    const x0 = c.x0 + 0.008, x1 = c.x1 - 0.008;
    cab.add(span(nm + "TopTray", x0, x1, tY0 - 0.006, tY0, zIn1 + 0.01, fzFront - 0.01, glass));
    cab.add(span(nm + "TopTrayTrim", x0, x1, tY0 - 0.012, tY0, fzFront - 0.01, fzFront, shelfTrim));
    drawer(cab, nm + "Drawer1", x0, x1, d1Y0, d1Y1, fzFront, { printM: pm, pw, ph, py: 0.497, leanIn });
    drawer(cab, nm + "Drawer2", x0, x1, d2Y0, d2Y1, fzFront, { zb: zStep + 0.01, printM: pm, pw, ph, py: 0.24, leanIn });
  }
}
{ // the twist ice maker: a white housing with two round twist trays at its front and their knobs (open photo: 175 mm
  // across, 660-745 mm; depth ESTIMATED), its bin under it
  const xc = FZL.x0 + 0.02 + 0.0875, z1 = fzFront - 0.03, z0 = z1 - 0.24;
  const g = group("IceTwister", 0, 0, 0);
  g.add(span("IceBinFloor", xc - 0.0825, xc + 0.0825, tY0, tY0 + 0.004, z0, z1, clear));
  for (const [a, b] of [[xc - 0.0825, xc - 0.0785], [xc + 0.0785, xc + 0.0825]]) g.add(span("IceBinSide", a, b, tY0 + 0.004, 0.66, z0, z1, clear));
  g.add(span("IceBinFront", xc - 0.0825, xc + 0.0825, tY0 + 0.004, 0.66, z1 - 0.004, z1, clearLight));
  g.add(span("IceTwisterBody", xc - 0.0875, xc + 0.0875, 0.664, 0.745, z0, z1, white));
  for (const dx of [-0.042, 0.042]) {
    g.add(cyl("IceTwistTray", 0.033, 0.033, 0.008, linerGrey, xc + dx, 0.703, z1 + 0.004, 24).rotateX(Math.PI / 2));
    g.add(cyl("IceTwisterKnob", 0.012, 0.012, 0.012, white, xc + dx, 0.703, z1 + 0.014, 14).rotateX(Math.PI / 2));
  }
  cab.add(g);
}
cab.add(span("CvVentBox", FZR.x0 + 0.03, FZR.x1 - 0.03, 0.70, yRail0 - 0.004, zIn1, zIn1 + 0.05, white));
// ── stock: vegetarian South Indian food, juices, water and soft drinks (the fitting helpers of the LG GV-B23's builder) ──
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
const face = (o) => { o.rotation.y = Math.PI; return o; };

// fitting (BENCHMARK.md section 13): every group an item sits in is only moved, never turned
const worldBox = (o) => { o.updateWorldMatrix(true, true); return new THREE.Box3().setFromObject(o); };
const groupY = (o) => (o.parent ? o.parent.getWorldPosition(new THREE.Vector3()).y : 0);
const measure = (o) => { const b = worldBox(o); if (o.parent) { const p = o.parent.getWorldPosition(new THREE.Vector3()); b.min.sub(p); b.max.sub(p); } return b; };
function lineUp(objs, x0, x1, z, { middle = false } = {}) {
  const bs = objs.map(measure);
  const total = bs.reduce((s, b) => s + b.max.x - b.min.x, 0);
  if (total > x1 - x0) console.warn(`lineUp: ${objs.map((o) => o.name).join(", ")} need ${(total * 1000).toFixed(0)} mm, the tray has ${((x1 - x0) * 1000).toFixed(0)}`);
  const g = Math.max(0, (x1 - x0 - total) / (objs.length + 1));
  let x = x0 + g;
  objs.forEach((o, i) => {
    const b = bs[i];
    o.position.x += x - b.min.x;
    o.position.z += middle ? z - (b.min.z + b.max.z) / 2 : z - b.min.z;
    x += b.max.x - b.min.x + g;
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
const HEAP = ["Drumstick", "Cabbage", "Cauliflower", "Onion", "Potato", "Brinjal", "Capsicum", "Carrot", "Tomato", "LadiesFinger", "Coriander", "CurryLeaves", "GreenChilli", "FreshoGreenPeas", "ViswasParotta", "NityaParotta", "AmulPaneer"];
function heap(parent, name, cx, dr, items) {
  const g = group(name, cx, dr.y0, 0);
  parent.add(g);
  const B = { hw: (dr.x1 - dr.x0) / 2 - 0.012, z0: (dr.zb ?? zIn1) + 0.03, z1: dr.front - 0.012 };
  items.forEach((o) => g.add(o));
  settle(items.slice().sort((a, b) => HEAP.indexOf(a.name.replace(/\d+$/, "")) - HEAP.indexOf(b.name.replace(/\d+$/, ""))), { tries: 30, spread: 0.08, bounds: B, ceil: dr.ceil - dr.y0 });
  return g;
}
const ring = (n, cx, cz, r, k) => [...Array(n)].map((_, i) => [cx + Math.cos(i * 2.4 + k) * r * Math.sqrt(i / n), cz + Math.sin(i * 2.4 + k) * r * Math.sqrt(i / n)]);
const at = (o, x, z) => { o.position.x = x; o.position.z = z; return o; };

// the fridge: batter, buttermilk, coconut and milk on the top shelf, the tiffin, melon and tubs on the second, curd, butter
// and cheese on the third; fruit on the crisper cover (Inox) or in the fruit box (Black Glass); vegetables in the right
// FRESHZONE drawer and onions and potatoes in the left
{
  const SH = { hw: xIn - 0.02, z0: zIn1 + 0.02, z1: frFront - 0.0125 };
  // the shelves are 338 mm deep (a 560 mm cabinet with racks on the doors): two shallow rows on each
  tray(cab, "FrShelf1Stock", 0, sh1 + 0.003, SH, [
    [pouch("IdBatterPouch", "id_batter", true, 0.85), carton("MastiButtermilk", "amul_masti_buttermilk", 4), food.coconutHalf("CoconutHalf", 0, 0, 0, 1)],
  ]);
  tray(cab, "FrShelf2Stock", 0, sh2 + 0.003, SH, [
    [tiffin("Tiffin"), tin("RnrBiryani", "rnr_tin_lid", 0.075, 0.06), paperTub("NandhanaPalace", "nandana_tub_wrap", 0.0525, 0.075)],
    [paperTub("NandhanaPalace2", "nandana_tub_wrap", 0.0525, 0.075)],
  ]);
  tray(cab, "FrShelf3Stock", 0, sh3 + 0.003, SH, [
    [1, 2, 3].map((i) => cupWithLid("AmulMastiCup" + i, "amul_masti_dahi_lid", 0.04, 0.05)),
    [brick("AmulButter1", "amul_butter", 0.085, 0.032, 0.055, K.butter), brick("AmulCheese", "amul_cheese_slices", 0.12, 0.03, 0.12, K.cheese)],
  ]);
  const fruit = () => [food.bananaBunch("Bananas", 0, 0, 0, 5, 1), food.grapes("Grapes", 0, 0, 0, 1), food.lemon("Lemon", 0, 0, 0, 1),
    ...[1, 2].map((i) => food.apple("Apple", 0, 0, 0, i)), ...[3, 4].map((i) => food.orange("Orange", 0, 0, 0, i))];
  if (KIND === "kg") {
    const f = fruit().map((o, i) => at(o, -0.2 + (i % 4) * 0.13, -0.08 + Math.floor(i / 4) * 0.12));
    heap(cab, "FruitBoxStock", 0, { x0: -0.3, x1: 0.3, y0: fbY0, zb: zIn1 + 0.08, front: frFront, ceil: sh3 - 0.006 - 0.004 }, f);
  } else {
    const f = fruit();
    tray(cab, "CrisperCoverStock", 0, shC + 0.003, SH, [f.slice(0, 3), f.slice(3)]);
  }
  // the FRESHZONE drawers slide out (FridgeTrays). The right one's stock is split in two groups, "FreshZoneStock" (the
  // heap) and "Shelf1Stock" (the herbs and chillies on top): the trays page test finds both by name (as the LG GV-B23)
  const ceil = shC - 0.006 - 0.003;
  const v = [];
  for (let i = 0; i < 4; i++) v.push(at(food.carrot("Carrot", 0, 0, 0, i + 1), -0.13 + i * 0.03, -0.16));
  for (let i = 0; i < 6; i++) v.push(at(food.okra("LadiesFinger", 0, 0, 0, i + 1), 0.06 + (i % 3) * 0.025, 0.02 + Math.floor(i / 3) * 0.025));
  ["green", "green"].forEach((k, i) => v.push(at(food.capsicum("Capsicum", 0, 0, 0, k, i + 1), -0.1 + i * 0.09, 0.07)));
  ring(4, -0.08, 0.0, 0.06, 3).forEach(([x, z], i) => v.push(at(food.tomato("Tomato", 0, 0, 0, i + 1), x, z)));
  v.push(at(food.cauliflower("Cauliflower", 0, 0, 0, 1), 0.1, -0.12));
  for (let i = 0; i < 6; i++) v.push(at(food.chilli("GreenChilli", 0, 0, 0, i + 1), 0.1 + i * 0.006, 0.09));
  v.push(at(food.herb("Coriander", 0, 0, 0, "coriander", 1), -0.08, -0.24));
  const fz = heap(trays, "FreshZoneStock", (CRR.x0 + CRR.x1) / 2, { ...CRR, y0: crY0, front: frFront, ceil }, v);
  const top = group("Shelf1Stock", fz.position.x, fz.position.y, fz.position.z);
  trays.add(top);
  for (const o of fz.children.filter((c) => /^(Coriander|CurryLeaves|GreenChilli)/.test(c.name))) top.add(o);
  const w = [];
  for (let i = 0; i < 6; i++) w.push(at(food.onion("Onion", 0, 0, 0, i + 1), -0.1 + (i % 3) * 0.08, -0.2 + Math.floor(i / 3) * 0.07));
  for (let i = 0; i < 4; i++) w.push(at(food.potato("Potato", 0, 0, 0, i + 1), -0.1 + (i % 2) * 0.08, 0.0 + Math.floor(i / 2) * 0.06));
  for (let i = 0; i < 3; i++) w.push(at(food.potato("Potato", 0, 0, 0, i + 5), 0.08 + (i % 2) * 0.06, -0.02 + i * 0.05));
  heap(trays, "CrisperLStock", (CRL.x0 + CRL.x1) / 2, { ...CRL, y0: crY0, front: frFront, ceil }, w);
}
// the freezer: ice cream beside the ice maker on its tray, frozen packs in the two drawers; the convertible: cans on its
// tray, curd, paneer and butter in its upper drawer, parotta and peas in the lower
{
  const x0 = FZL.x0 + 0.008, x1 = FZL.x1 - 0.008, cx = (x0 + x1) / 2;
  const icx = FZL.x0 + 0.02 + 0.175 + 0.01;
  tray(cab, "FzTopTrayStock", (icx + x1) / 2, tY0, { hw: (x1 - icx) / 2 - 0.006, z0: zIn1 + 0.03, z1: fzFront - 0.0125 }, [
    [iceTub("AmulVanillaMagic", "amul_vanilla_magic_lid", 0.125, 0.085, 0.125)],
    [iceTub("AmulRajbhog", "amul_rajbhog_lid", 0.125, 0.085, 0.125)],
  ]);
  const f = [];
  f.push(at(pouch("FreshoGreenPeas", "fresho_green_peas", false, 0.9), -0.05, -0.08));
  f.push(at(pouch("ViswasParotta", "viswas_parotta", false, 0.8), 0.03, 0.02));
  f.push(at(pouch("NityaParotta", "nitya_parotta", false, 0.8), -0.03, -0.02));
  f.push(at(pouch("AmulPaneer", "amul_paneer", false, 0.8), 0.0, 0.1));
  heap(cab, "FzDrawer1Stock", cx, { x0, x1, y0: d1Y0, front: fzFront, ceil: tY0 - 0.006 - 0.004 }, f);
  const g = [];
  g.push(at(pouch("FreshoGreenPeas2", "fresho_green_peas", false, 0.9), -0.04, -0.02));
  g.push(at(pouch("ViswasParotta2", "viswas_parotta", false, 0.8), 0.04, 0.04));
  g.push(at(pouch("FreshoGreenPeas3", "fresho_green_peas", false, 0.9), 0.02, -0.05));
  heap(cab, "FzDrawer2Stock", cx, { x0, x1, y0: d2Y0, front: fzFront, zb: zStep + 0.01, ceil: d1Y0 - 0.006 - 0.004 }, g);
}
{
  const x0 = FZR.x0 + 0.008, x1 = FZR.x1 - 0.008, cx = (x0 + x1) / 2;
  const cans = [[0x1b2d72, "thumsup_can", 0.105], [0xb82a20, "coke_label", 0.06], [0x1b2d72, "thumsup_can", 0.105], [0xb82a20, "coke_label", 0.06]];
  tray(cab, "CvTopTrayStock", cx, tY0, { hw: (x1 - x0) / 2 - 0.02, z0: zIn1 + 0.07, z1: fzFront - 0.03 }, [
    cans.map(([col, key, lh]) => food.can("Can", col, 0, 0, 0, brand(key), arcFor(asp(key, 1) * lh, 0.033), lh)),
  ]);
  tray(cab, "CvDrawer1Stock", cx, d1Y0, { hw: (x1 - x0) / 2 - 0.02, z0: zIn1 + 0.03, z1: fzFront - 0.0125 }, [
    [1, 2, 3].map((i) => cupWithLid("AmulMastiCupCv" + i, "amul_masti_dahi_lid", 0.04, 0.05)),
    [pouch("AmulPaneerCv", "amul_paneer", false, 0.8), brick("AmulButter2", "amul_butter", 0.085, 0.032, 0.055, K.butter)],
  ]);
  const f = [];
  f.push(at(pouch("NityaParotta2", "nitya_parotta", false, 0.8), -0.03, 0.0));
  f.push(at(pouch("FreshoGreenPeas4", "fresho_green_peas", false, 0.9), 0.04, -0.05));
  f.push(at(pouch("AmulPaneer2", "amul_paneer", false, 0.8), 0.0, 0.1));
  heap(cab, "CvDrawer2Stock", cx, { x0, x1, y0: d2Y0, front: fzFront, zb: zStep + 0.01, ceil: d1Y0 - 0.006 - 0.004 }, f);
}
// ── doors: four. Each is a box with the colour's front (its own part of a whole-front texture, so a print or the light
// across the pair stays where Whirlpool's photo has it), dark edges and the white liner behind ──
const uvFront = (g, cx, cy, yA, yB) => {
  // BoxGeometry's +z face is vertices 16-19: u across the whole front (W), v down this region (yB at the top); the box
  // is centred on (cx, cy) in world x and y
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 16; i < 20; i++) uv.setXY(i, (pos.getX(i) + cx + W / 2) / W, (yB - pos.getY(i) - cy) / (yB - yA));
  return g;
};
// a door hinged at its outer side s (-1 left, +1 right); the group sits on the hinge axis, parts are given in world x, z
function door(name, s, ya, yb, build) {
  const xH = s * (xOut - eH);
  const g = group(name, xH, 0, zPiv);
  const ls = (nm, x0, x1, y0, y1, z0, z1, m) => { const o = lean(span(nm, x0 - xH, x1 - xH, y0, y1, z0 - zPiv, z1 - zPiv, m), s); g.add(o); return o; };
  const sp = (nm, x0, x1, y0, y1, z0, z1, m) => { const o = span(nm, x0 - xH, x1 - xH, y0, y1, z0 - zPiv, z1 - zPiv, m); g.add(o); return o; };
  // a dark fin in the seam at the hinge's depth, where neither door gains on the other as it swings (the LG GV-B23's
  // method): the left door's to 0.5 mm right of the middle, the right door's from 0.7 mm; behind the 10 mm seam it
  // reads dark grey, as Whirlpool's front shows
  const fin = s < 0 ? [-gap - 0.001, 0.0005, zPiv - 0.0025, zPiv + 0.0025] : [0.0007, gap + 0.001, zPiv - 0.0025, zPiv + 0.0025];
  sp(name + "SeamFin", fin[0], fin[1], ya + 0.004, yb - 0.004, fin[2], fin[3], ventBlack);
  build(g, { xH, ls, sp, X: (x) => x - xH, Z: (z) => z - zPiv });
  return g;
}
function gaskets(ls, xs0, xs1, xh0, xh1, yb0, yt1) {
  const z0 = zCab + 0.0005, z1 = zDoor;
  const lo = Math.min(xs0, xh0), hi = Math.max(xs1, xh1);
  ls("GasketTop", lo, hi, yt1 - 0.016, yt1, z0, z1, gasket);
  ls("GasketBottom", lo, hi, yb0, yb0 + 0.016, z0, z1, gasket);
  ls("GasketSeam", xs0, xs1, yb0 + 0.016, yt1 - 0.016, z0, z1, gasket);
  ls("GasketHinge", xh0, xh1, yb0 + 0.016, yt1 - 0.016, z0, z1, gasket);
}
const zDykeU = zDoor - dykeU, zDykeL = zDoor - dykeL;
// a door basket: floor, ends and lip in clear plastic, the rib along its top. No back: it would lie on the dyke's face
// (and each see-through piece is its own mesh twice over in the Apple file, so the budget goes to the ones seen)
function basket(g, xH, name, x0, x1, y, dep, h, zD) {
  zD -= zPiv;
  const b = group(name, (x0 + x1) / 2 - xH, y, zD), w = x1 - x0;
  b.add(box(name + "Floor", w, 0.004, dep, clear, 0, 0.002, -dep / 2));
  b.add(box(name + "Lip", w, h * 0.85, 0.004, clear, 0, h * 0.425, -dep + 0.002));
  b.add(box(name + "EndL", 0.004, h, dep - 0.008, clear, -w / 2 + 0.002, h / 2, -dep / 2));
  b.add(box(name + "EndR", 0.004, h, dep - 0.008, clear, w / 2 - 0.002, h / 2, -dep / 2));
  b.add(box(name + "Rim", w, 0.006, 0.006, clearRib, 0, h - 0.003, -dep + 0.003));
  for (const c of b.children) lean(c, Math.sign(xH));
  g.add(b);
  return { x0: x0 - xH + 0.006, x1: x1 - xH - 0.006, zm: zD - dep / 2, y: y + 0.004 };
}
const row = (g, inside, items) => { items.forEach((o) => { face(o); o.position.y = inside.y; g.add(o); }); lineUp(items, inside.x0, inside.x1, inside.zm, { middle: true }); };
const mx = (s, a, b) => (s > 0 ? [a, b] : [-b, -a]);   // an x span given for the right door, mirrored for the left

// the French doors: the colour's front over 830-1900 mm and the undercut grip along their foot (816-830 mm: its face 12 mm
// back, lit on Haier's front); three racks on each (open photo: floors 1700, 1435 and 1120 mm, the lowest tall for
// bottles); on the right door the Haier wordmark (63 mm, its right end 60 mm in, 87 mm under the top) and the display
// (Black Glass: the print on the glass, 52.5 x 106.6 mm; Inox: its black glass window, 66 x 128 mm, 1.5 mm proud; both
// about 65-70 mm right of the middle, their middle 210 mm under the top: kg_front, is_front)
const UPPER_BASK = [[1.70, 0.07], [1.435, 0.075], [1.12, 0.11]];
function fridgeDoor(name, s) {
  return door(name, s, yU0, H, (g, { xH, ls, sp }) => {
    const xa = s > 0 ? gap : -xOut, xb = s > 0 ? xOut : -gap;
    g.add(mesh(name + "Body", uvFront(new THREE.BoxGeometry(xb - xa, H - yG1, doorT), (xa + xb) / 2, (yG1 + H) / 2, yG1, H), [doorEdge, doorEdge, doorEdge, doorEdge, doorU, doorBack], (xa + xb) / 2 - xH, (yG1 + H) / 2, (zDoor + zF0) / 2 - zPiv));
    sp(name + "Grip", xa + 0.0005, xb - 0.0005, yU0, yG1, zDoor, zF0 - 0.012, [doorEdge, doorEdge, gripM, doorEdge, gripM, doorBack]);
    gaskets(ls, ...mx(s, 0.012, 0.028), ...mx(s, 0.39, 0.406), yU0 + 0.006, yTop - 0.004);
    ls("DoorLinerPlate", ...mx(s, 0.028, 0.39), yU0 + 0.022, yTop - 0.02, zDoor - 0.002, zDoor - 0.0002, doorBack);
    ls("FrDoorDyke", ...mx(s, 0.035, 0.345), yFrFloor + 0.012, 1.80, zDoor - dykeU, zDoor - 0.002, doorBack);   // over the mullion, not into it
    const bs = UPPER_BASK.map(([y, h], i) => basket(g, xH, `FrBasket${s < 0 ? "L" : "R"}${i + 1}`, ...mx(s, 0.04, 0.34), y, bDep, h, zDoor - dykeU));
    fill[s](g, bs, xH);
  });
}
const fill = {
  "-1": (g, bs) => {
    row(g, bs[0], [brandJar("MothersPickle", "mothers_mango_pickle", 0.036, 0.07, K.jarGreen, K.goldLid), brandJar("MothersPickle2", "mothers_mango_pickle", 0.036, 0.07, K.jarGreen, K.goldLid),
      brandJar("AavinGhee", "aavin_ghee_jar", 0.034, 0.07, K.amber, K.goldLid)]);
    row(g, bs[1], [carton("MastiButtermilk2", "amul_masti_buttermilk", 4), pouch("SakthiSambar", "sakthi_sambar_powder", true, 0.8), brandJar("AavinGhee2", "aavin_ghee_jar", 0.034, 0.07, K.amber, K.goldLid)]);
    row(g, bs[2], [1, 2, 3].map((i) => petBrand("Coke" + i, "coke_label", 0.036, 0.24, 0x2a1408, 0xc42b22)));
  },
  "1": (g, bs, xH) => {
    const [lw, lh] = png("logo.png");
    g.add(plane("HaierMarkDecal", lw, lh, markM, xOut - 0.06 - lw / 2 - xH, H - 0.087, zF0 + 0.0007 - zPiv));
    if (KIND === "kg") { const [dw, dh] = png("display_kg.png"); g.add(plane("DisplayDecal", dw, dh, displayM, 0.07 - xH, H - 0.21, zF0 + 0.0007 - zPiv)); }
    else g.add(mesh("Display", flipV(new THREE.BoxGeometry(0.066, 0.128, 0.0015)), [displayM, displayM, displayM, displayM, displayM, doorBack], 0.061 - xH, H - 0.211, zF0 + 0.00075 - zPiv));
    const e = bs[0];
    const et = group("EggTray", (e.x0 + e.x1) / 2, e.y, e.zm);
    et.add(box("EggTrayBody", 0.25, 0.012, 0.07, K.eggTray, 0, 0.006, 0));
    g.add(et);
    for (let i = 0; i < 5; i++) { const o = food.egg("Egg", (e.x0 + e.x1) / 2 - 0.1 + i * 0.05, e.y + 0.012, e.zm, i + 1); g.add(o); }
    row(g, bs[1], [carton("RealMango2", "real_mango", 2), carton("AmulTaaza2", "amul_taaza_carton", 3), carton("RealMango3", "real_mango", 2)]);
    row(g, bs[2], [petBrand("Bisleri", "bisleri_label", 0.0345, 0.265, 0xcfe9f7, 0x1a6fb0, 0.6), petBrand("Bisleri2", "bisleri_label", 0.0345, 0.265, 0xcfe9f7, 0x1a6fb0, 0.6),
      petBrand("Bisleri3", "bisleri_label", 0.0345, 0.265, 0xcfe9f7, 0x1a6fb0, 0.6)]);
  },
};
const fridgeDoorL = fridgeDoor("LeftFridgeDoor", -1);
const fridgeDoorR = fridgeDoor("RightFridgeDoor", 1);

// the lower doors: the colour's front from 26 to 774 mm, the light lip along its top (774-785 mm, a rounded bar) and the
// recess channel over it (785-812 mm, 25 mm deep) across the whole door (kg_front); no racks inside (the open photos and
// the manual): the liner with its raised frame; MAGICCONVERTIBLE on the right one (130 mm, its right end 21 mm in, its
// foot 742 mm up)
function lowerDoor(name, s) {
  return door(name, s, yL0, yB1, (g, { xH, ls, sp }) => {
    const xa = s > 0 ? gap : -xOut, xb = s > 0 ? xOut : -gap;
    g.add(mesh(name + "Body", uvFront(new THREE.BoxGeometry(xb - xa, yL1 - yL0, doorT), (xa + xb) / 2, (yL0 + yL1) / 2, yL0, yL1), [doorEdge, doorEdge, doorEdge, doorEdge, doorL, doorBack], (xa + xb) / 2 - xH, (yL0 + yL1) / 2, (zDoor + zF0) / 2 - zPiv));
    sp(name + "Lip", xa + 0.0005, xb - 0.0005, yL1, yLip, zDoor, zF0 - 0.0035, [doorEdge, doorEdge, lipM, doorEdge, lipM, doorBack]);
    const lipH = yLip - yL1, round = mesh(name + "LipFace", new THREE.CylinderGeometry(lipH / 2, lipH / 2, xb - xa - 0.003, 20, 1, false, -Math.PI / 2, Math.PI), lipM, (xa + xb) / 2 - xH, (yL1 + yLip) / 2, zF0 - 0.0035 - zPiv);
    round.rotation.z = Math.PI / 2; round.scale.set(1, 1, 0.0032 / (lipH / 2));
    g.add(round);
    sp(name + "Channel", xa + 0.0005, xb - 0.0005, yLip, yB1, zDoor, zF0 - 0.025, [doorEdge, doorEdge, channelM, doorEdge, channelM, doorBack]);
    gaskets(ls, ...mx(s, 0.012, 0.028), ...mx(s, 0.39, 0.406), yL0 + 0.009, yB1 - 0.012);
    ls("DoorLinerPlate", ...mx(s, 0.028, 0.39), yL0 + 0.025, yB1 - 0.028, zDoor - 0.002, zDoor - 0.0002, doorBack);
    ls("FzDoorDyke", ...mx(s, 0.06, 0.345), yL0 + 0.045, yB1 - 0.05, zDoor - dykeL, zDoor - 0.002, doorBack);
    if (s > 0) { const [mw, mh] = png(`print_magic_${KIND}.png`); g.add(plane("PrintMagicDecal", mw, mh, magicM, xOut - 0.021 + 0.0004 - mw / 2 - xH, 0.742 - 0.0004 + mh / 2, zF0 + 0.0007 - zPiv)); }
  });
}
const freezerDoor = lowerDoor("FreezerDoor", -1);
const convertDoor = lowerDoor("ConvertibleDoor", 1);
root.add(fridgeDoorL, fridgeDoorR, freezerDoor, convertDoor);
const parts = productParts(PRODUCTS, ID);
// the doors open 115 degrees: how far they reach across and forward
{
  const AXY = new THREE.Vector3(0, 1, 0), doors = [[fridgeDoorL, -ANG], [fridgeDoorR, ANG], [freezerDoor, -ANG], [convertDoor, ANG]];
  for (const [d, a] of doors) d.quaternion.setFromAxisAngle(AXY, THREE.MathUtils.degToRad(a));
  root.updateMatrixWorld(true);
  const bb = new THREE.Box3();
  for (const [d] of doors) bb.union(new THREE.Box3().setFromObject(d.getObjectByName(d.name + "Body")));
  console.log(`doors open ${ANG} deg: ${((bb.max.x - bb.min.x) * 1000).toFixed(0)} mm across, ${((bb.max.z - zBack) * 1000).toFixed(0)} mm deep`);
  for (const [d] of doors) d.quaternion.identity();
  root.updateMatrixWorld(true);
}
// what a slide may travel with its doors open: the open doors' baskets and food stand in front of the cabinet
{
  const AXY = new THREE.Vector3(0, 1, 0);
  for (const p of parts.filter((q) => q.slide)) {
    const outers = parts.filter((q) => [].concat(p.needs).includes(q.key));
    const moved = outers.flatMap((o) => [[o.node, o.angle], ...(o.also || []).map((a) => [a.node, a.angle])]).map(([n, a]) => [root.getObjectByName(n), a]);
    const sn = root.getObjectByName(p.node);
    for (const [dn, a] of moved) dn.quaternion.setFromAxisAngle(AXY, THREE.MathUtils.degToRad(a));
    root.updateMatrixWorld(true);
    const pts = [];
    for (const [dn] of moved) dn.traverse((c) => {
      if (!c.isMesh) return;
      c.geometry.computeBoundingBox();
      const b = c.geometry.boundingBox, n = [0, 1, 2].map((k) => Math.max(1, Math.ceil((b.max.getComponent(k) - b.min.getComponent(k)) / 0.01)));
      for (let i = 0; i <= n[0]; i++) for (let j = 0; j <= n[1]; j++) for (let k = 0; k <= n[2]; k++)
        pts.push(new THREE.Vector3(b.min.x + (b.max.x - b.min.x) * i / n[0], b.min.y + (b.max.y - b.min.y) * j / n[1], b.min.z + (b.max.z - b.min.z) * k / n[2]).applyMatrix4(c.matrixWorld));
    });
    const own = []; sn.traverse((c) => c.isMesh && own.push(new THREE.Box3().setFromObject(c)));
    for (const [dn] of moved) dn.quaternion.identity();
    root.updateMatrixWorld(true);
    let m = 1;
    for (const a of own) for (const v of pts) if (v.x > a.min.x - 0.002 && v.x < a.max.x + 0.002 && v.y > a.min.y - 0.002 && v.y < a.max.y + 0.002 && v.z >= a.max.z - 0.001) m = Math.min(m, v.z - a.max.z);
    console.log(`slide ${p.key}: ${p.slide[2]} m set, ${m.toFixed(3)} m before it meets the open ${outers.map((o) => o.key).join(" and ")} doors`);
  }
}
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
const textures = {
  ...(KIND === "is" ? { DoorUpper: `${T}/door_is_up.jpg`, DoorLower: `${T}/door_is_low.jpg`, DisplayGlass: `${T}/display_is.jpg` } : { DisplayPrint: `${T}/display_kg.png` }),
  HaierMark: `${T}/logo.png`, PrintMagic: `${T}/print_magic_${KIND}.png`, RearPanel: `${T}/rear.jpg`,
  print_cooling: `${T}/print_cooling.png`, print_daylight: `${T}/print_daylight.png`, print_garden: `${T}/print_garden.png`,
  print_freshzone: `${T}/print_freshzone.png`, print_freezezone: `${T}/print_freezezone.png`, print_magiczone: `${T}/print_magiczone.png`,
  ...food.textures(`${TEX}/food`),
  ...Object.fromEntries(Object.keys(labelMats).map((n) => [n, `${TEX}/brands/small/${n.slice(3)}.jpg`])),
};
const used = new Set();
root.traverse((o) => o.material && [].concat(o.material).forEach((m) => used.add(m.name)));
const only = (t) => Object.fromEntries(Object.entries(t).filter(([k]) => used.has(k)));
// Grain (BENCHMARK.md section 10): Inox is brushed steel, the hairline running down the doors under a light coat; glass
// has none. The painted sides and top: the soft peel
await exportGLB(root, clips, OUT, only(textures), { dir: `${TEX}/grain`, materials: {
  ...(KIND === "is" ? { DoorUpper: { type: "hairline", dir: "v", clearcoat: STEEL.coat }, DoorLower: { type: "hairline", dir: "v", clearcoat: STEEL.coat } } : {}),
  SideSteel: { type: "peel_soft" }, TopSteel: { type: "peel_soft" },
} });
// Black Glass: the glass coat over the black base (clear coat 1 at 0.05, the base's own reflection off), as the Whirlpool
// 22461's glass
if (KIND === "kg") {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.readBinary(new Uint8Array(fs.readFileSync(OUT)));
  const cc = doc.createExtension(KHRMaterialsClearcoat), sp = doc.createExtension(KHRMaterialsSpecular);
  for (const n of ["DoorUpper", "DoorLower"]) {
    const m = doc.getRoot().listMaterials().find((q) => q.getName() === n);
    m.setExtension("KHR_materials_clearcoat", cc.createClearcoat().setClearcoatFactor(GLASS.coat[0]).setClearcoatRoughnessFactor(GLASS.coat[1]))
      .setExtension("KHR_materials_specular", sp.createSpecular().setSpecularFactor(0));
  }
  fs.writeFileSync(OUT, await io.writeBinary(doc));
}
console.log(OUT, (fs.statSync(OUT).size / 1048576).toFixed(2) + " MB", KIND);
