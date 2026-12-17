// Haier HWD120-DM14F17BKU1, F17 front-load washer dryer, 12 kg wash / 7 kg dry, 1400 rpm, Direct Motion Motor, Black.
// Built to Haier India's published size for this model, 595 W x 850 H x 610 D mm ("595*610*850", Haier India's page for the
// model), and to Haier's own 13 gallery photos of it: the straight-on front, the band close-up, the 3/4 views from both
// sides, the door open, the drawer pulled out, the straight-on right side and the straight-on back (tex_haier_hwd120f17.py
// measures every position on them and writes layout.json).
// Front: a gold bar along the top edge; under it the band: the Smart Dosing drawer's brushed face with the Haier mark at the
// left, the Smart Tilt Screen (black glass, its touch screen showing the Favorite programmes) hinged at its top edge so its
// foot swings out (Haier: "Three adjustable angles – 5°, 15° and 25°"; here it opens to 25°), the FRESH AIR SYSTEM plate
// under it, and the right panel with the power key. Bright folded edges down both sides. Below, the brushed dark grey front
// with the door seat, the door (a champagne silver rim round a wide black ring and a smoked window, a clear inner bowl
// behind), hinged on the left, the dark grey gasket, the 525 mm drum ("Superdrum-525"), and the round pump-filter cover bottom
// right (shut: no photo shows it open, BENCHMARK 7).
// Sides: the side photo's pressed relief (the waves round a big rounded panel), the front frame's return 58 mm deep, a round
// grille on the band's right side only (Haier's left 3/4 photo shows none). Top: a cover with a raised inner panel; its lip
// stands 31 mm behind the back cover over the drain hose (Haier's side photo: the 610 mm is the front face to the back
// cover). Back: Haier's back photo (relief, bolt holes as photographed: the bolts are out in Haier's render), the grey ribbed
// drain hose along its photographed path (from its grommet low at the right, seen from the front, up that side, along
// under the top cover's lip and down the left side to its end at mid height), its bracket, the water inlet, a white cap,
// the grey caps low down, and the cord's grommet with the cord (Haier's render shows the grommet with the cord cut off:
// the cord's run on the floor and its plug ESTIMATED, as on the 929 series).
// usage: node make_haier_hwd120f17.mjs <products.json> <tex dir> <out.glb>
import fs from "node:fs";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { THREE, mat, mesh, box, faced, group, lathe, frontWithHoles, flipV, inward, stateClips, exportGLB, productParts, saveZones, tidyJSON } from "./lib.mjs";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "haier-hwd120-dm14f17bku1";
const T = `${TEX}/haier_hwd120f17`;
const L = JSON.parse(fs.readFileSync(`${T}/layout.json`, "utf8"));

// ── size (metres) ──
const W = 0.595, H = 0.85, D = 0.61;                         // Haier India: 595 x 610 x 850 mm (W x D x H)
const zF = D / 2, zB = -D / 2;
const feet = L.feet;                                          // 13.1 mm: the front's bottom edge in the front photo (ESTIMATED)
const sideBot = L.side_bot, topBot = L.top_bot;               // the side and back covers 22-821 mm; the top cover 821-850
const mainTop = L.main_top, faceBot = L.face_bot, faceTop = L.face_top, barBot = L.bar_bot;
const EDGE = L.edge, WF = L.wf;                               // the folded edges, 3.5 mm; the main front 587.6 mm between them
const cx = L.door.x, cy = L.door.y, ringR = L.door.rim, rimIn = L.door.rim_in, seatR = L.door.seat;
const gR = 0.18;                                              // the door's clear window: the black ring ends 175-190 mm from the centre in the front photo (ESTIMATED +-6 mm)
// The door seat: the front ends at the dark groove 277 mm from the door's centre; a shallow dish runs in to the gasket's
// lip at 202.5 mm (the open-door photo; the depths ESTIMATED from the shading, as on the F11 washer dryer, whose open-door
// photos show the same seat)
const gasketR = 0.2025;
const DISH = [[seatR, 0.0], [seatR - 0.0035, -0.0035], [seatR - 0.007, -0.006], [0.25, -0.009], [0.225, -0.0132], [0.205, -0.018], [gasketR, -0.02]];
const dishZ = (r) => { for (let i = 1; i < DISH.length; i++) if (r >= DISH[i][0]) { const [r0, z0] = DISH[i - 1], [r1, z1] = DISH[i]; return z1 + (z0 - z1) * (r - r1) / (r0 - r1); } return DISH[DISH.length - 1][1]; };
// The door's glass stands 18 mm proud (Haier's side photo: column 186 against the front face's 203 at 0.899 px/mm). It
// swings on the left about a pin 16 mm in from its rim's left edge and 12 mm in front of the body, to 126 degrees: Haier's
// straight-on open-door photo shows its inside face 318 mm wide out of 538 (ESTIMATED).
const doorFront = 0.018, hingeX = cx - ringR + 0.016, hingeZ = zF + 0.012;
const flap = L.flap;

// ── materials ──
const front = mat("Front", 0xffffff, { metal: 0.3, rough: 0.42 });     // front.jpg: Haier's photo of the brushed dark grey front
const bandFace = mat("BandFace", 0x4a4e55, { metal: 0.3, rough: 0.4 });   // the drawer's and the right panel's brushed faces
const sideM = mat("Side", 0xffffff, { rough: 0.45 });            // side.jpg: the pressed side cover (the left one mirrored)
const bodyDark = mat("BodyDark", 0x2b2e33, { rough: 0.45 });
const topM = mat("TopCover", 0x2c2f34, { rough: 0.5 });
const backM = mat("Back", 0xffffff, { rough: 0.6 });             // back.jpg: Haier's back photo
const gold = mat("GoldTrim", 0xc8b496, { metal: 0.5, rough: 0.35 });   // the champagne gold bar along the top (front photo: 190/174/149)
const rimM = mat("DoorRimTrim", 0xc0b6a8, { metal: 0.85, rough: 0.25 });   // the door's rim: bright champagne silver (front photo, 258-269 mm out)
const edgeM = mat("FrontEdge", 0xa9adb3, { metal: 0.85, rough: 0.3 });  // the bright folded edges down the front's sides
const screenM = mat("Screen", 0xffffff, { rough: 0.12 });        // black glass over the touch screen (screen.jpg)
const housingM = mat("ScreenHousing", 0x111215, { rough: 0.4 });
const plateM = mat("Plate", 0xffffff, { metal: 0.3, rough: 0.38 });     // plate.jpg: the FRESH AIR SYSTEM plate and its vent slits
const dark = mat("Dark", 0x0b0c0e, { rough: 0.8 });
const trayM = mat("TrayWhite", 0xf1f2f4, { rough: 0.5 });        // the tray and the tanks, white (drawer photo)
const trayIn = mat("TrayInner", 0xdadde1, { rough: 0.6 });
const lidM = mat("TrayLids", 0xffffff, { rough: 0.45 });         // tray.jpg: the two tanks' lids with their print
const capM = mat("DosingCap", 0x3d8de0, { rough: 0.35 });        // the round blue cap between them (drawer photo)
const doorRing = mat("DoorRing", 0x0b0c0f, { rough: 0.22 });     // the door's wide black ring (every photo)
const tint = mat("DoorTint", 0x121417, { metal: 0.1, rough: 0.04, opacity: 0.55, side: THREE.DoubleSide });   // the smoked outer glass: the drum reads dark through it (front photo)
const bowl = mat("GlassBowl", 0x30363c, { rough: 0.12, opacity: 0.12, side: THREE.DoubleSide });   // the clear inner bowl (open-door photo)
const hookM = mat("DoorHook", 0xb9bdc2, { metal: 0.9, rough: 0.3 });
const gasket = mat("Gasket", 0x2b2d31, { rough: 0.85 });         // dark grey (open-door photo)
const drum = mat("Drum", 0xa8acb0, { metal: 0.9, rough: 0.24 });
const steel = mat("Steel", 0xc4c8cc, { metal: 1, rough: 0.18 });
const drumBack = mat("DrumBack", 0x4f5257, { metal: 0.9, rough: 0.24 });
const footM = mat("Foot", 0x1d1e21, { rough: 0.7 });
const slotM = mat("LockSlotFace", 0xd8dadd, { rough: 0.5 });     // the lock's slot: a light frame (open-door photo)
const hingeM = mat("Hinge", 0xa9adb3, { metal: 0.85, rough: 0.35 });   // the hinge plates are silver (open-door photo)
const hoseM = mat("Hose", 0xffffff, { rough: 0.7 });             // hose.jpg: grey and ribbed (back photo)
const greyM = mat("GrommetGrey", 0x9a9da1, { rough: 0.55 });     // the grommet rings and caps, light grey (back photo)
const whiteM = mat("BackCapWhite", 0xdfe1e3, { rough: 0.45 });
const valveM = mat("InletValve", 0xc9ccd0, { metal: 0.6, rough: 0.35 });   // the inlet: silver-white (back photo)
const cordM = mat("Cord", 0x2a2c30, { rough: 0.6 });             // UNVERIFIED colour: Haier's render shows no cord
const plugM = mat("PlugBody", 0x2f3135, { rough: 0.5 });          // UNVERIFIED colour
const pinM = mat("PlugPin", 0xb9b4a4, { metal: 0.9, rough: 0.3 });

const root = group("HaierHWD120F17");
const cab = group("Cabinet");
root.add(cab);

// ── the sides: thin covers with the side photo's pressing (front frame return included), 22-821 mm ──
const t = 0.003, sideY1 = topBot - 0.0005, sideZ1 = zF - 0.0033;
const sideGeo = () => {
  const g = new THREE.BoxGeometry(t, sideY1 - sideBot, sideZ1 - zB), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const z = p.getZ(i) + (zB + sideZ1) / 2, y = p.getY(i) + (sideBot + sideY1) / 2;
    uv.setXY(i, (zF - z) / D, (topBot - y) / (topBot - sideBot));
  }
  return g;
};
cab.add(mesh("SideLeft", sideGeo(), [bodyDark, sideM, bodyDark, bodyDark, bodyDark, bodyDark], -W / 2 + t / 2, (sideBot + sideY1) / 2, (zB + sideZ1) / 2));
cab.add(mesh("SideRight", sideGeo(), [sideM, bodyDark, bodyDark, bodyDark, bodyDark, bodyDark], W / 2 - t / 2, (sideBot + sideY1) / 2, (zB + sideZ1) / 2));
// the band's sides above the covers, the front 66 mm
// (the covers' tops stand 1.3 mm under the raised panel's, so nothing lies within the export's z-fight reach and the top stays at 850)
const bandD = L.top_z0, yTop = H - 0.0013;
for (const s of [-1, 1]) cab.add(box(s < 0 ? "SideBandLeft" : "SideBandRight", t, barBot - sideY1, bandD - 0.0033, bodyDark, s * (W / 2 - t / 2), (sideY1 + barBot) / 2, zF - 0.0033 - (bandD - 0.0033) / 2));
// the round grille on the band's right side (vent.jpg, the photo's own)
{
  const v = L.vent, m = mat("VentGrille", 0xffffff, { rough: 0.5 });
  const g = new THREE.CircleGeometry(v.r + 0.002, 40);
  cab.add(mesh("VentGrille", g, m, W / 2 + 0.0009, v.y, zF - v.z).rotateY(Math.PI / 2));
  var ventTex = { VentGrille: `${T}/vent.jpg` };
}
// ── the top: the cover from behind the band to its lip over the back, a raised inner panel on it (Haier's photo from above) ──
const coverZ0 = zF - bandD - 0.0002;
cab.add(box("Top", W - 0.001, yTop - topBot - 0.0005, coverZ0 - zB, topM, 0, (topBot + 0.0005 + yTop) / 2, (coverZ0 + zB) / 2));
cab.add(box("TopLip", W - 0.0016, yTop - topBot - 0.0011, L.lip, topM, 0, (topBot + 0.0008 + yTop - 0.0003) / 2, zB - L.lip / 2));
cab.add(box("TopInset", W - 0.056, H - yTop, coverZ0 - zB - 0.05, topM, 0, (yTop + H) / 2, (coverZ0 - 0.022 + zB + 0.028) / 2));
// the band's top behind the gold bar, and the gold bar along the front's top edge (843-850 mm, full width)
cab.add(box("BandTop", W - 0.001, yTop - barBot - 0.0005, bandD - 0.0085, bodyDark, 0, (barBot + 0.0005 + yTop) / 2, zF - 0.0085 - (bandD - 0.0085) / 2));
cab.add(faced("GoldBar", W - 0.0012, H - 0.0003 - barBot, 0.008, [gold, gold, gold, dark, gold, dark], 0, (barBot + H - 0.0003) / 2, zF - 0.004));
// the back cover (back.jpg, laid as the photo has it: seen from behind, its left is the machine's right)
{
  const bh = sideY1 - sideBot, g = new THREE.BoxGeometry(W - 2 * t - 0.001, bh, 0.004), p = g.attributes.position, uv = g.attributes.uv, y0 = sideBot + bh / 2;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (W / 2 - p.getX(i)) / W, (topBot - (p.getY(i) + y0)) / (topBot - sideBot));
  cab.add(mesh("BackPanel", g, [dark, dark, dark, dark, dark, backM], 0, y0, zB + 0.002));
}
cab.add(box("Base", W - 0.008, sideBot - feet + 0.001, D - 0.016, dark, 0, (feet + 0.0005 + sideBot + 0.0015) / 2, 0));
{ // four feet, 38 mm across (front photo), 266 mm each side of the centre, 45 mm in from the front and back (ESTIMATED)
  const g = new THREE.CylinderGeometry(0.019, 0.019, feet, 24);
  for (const fx of L.feet_x) for (const fz of [1, -1]) cab.add(mesh("Foot", g, footM, fx, feet / 2, fz * (D / 2 - 0.045)));
}

// ── the front: the bright folded edges, the main front with the door seat, the band ──
{
  const r = EDGE, h = barBot - feet;
  for (const s of [-1, 1]) {
    const g = new THREE.CylinderGeometry(r, r, h, 8, 1, true, s > 0 ? 0 : 1.5 * Math.PI, Math.PI / 2);
    cab.add(mesh(s < 0 ? "FrontEdgeLeft" : "FrontEdgeRight", g, edgeM, s * (W / 2 - r), feet + h / 2, zF - r));
  }
}
const mainFront = frontWithHoles("FrontMain", WF, mainTop - feet, [{ x: cx, y: cy - feet, r: seatR }], front, 0.010);
mainFront.position.set(0, feet, zF - 0.010);
cab.add(mainFront);
const frontUV = (x, y) => [(x + WF / 2) / WF, 1 - (y - feet) / (mainTop - feet)];
{ // the seat's dish, mapped like the front so the paint runs on without a seam
  const m = lathe("DoorSeat", DISH, front);
  const pos = m.geometry.attributes.position, uv = m.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ...frontUV(pos.getX(i) + cx, pos.getY(i) + cy));
  m.position.set(cx, cy, zF);
  cab.add(m);
}
{ // the door lock's slot in the dish at the right, 221 mm from the door's centre (open-door photo), 13 x 9 mm (ESTIMATED)
  const r = 0.221;
  const s = faced("LockSlot", 0.009, 0.013, 0.002, [dark, dark, dark, dark, slotM, dark], cx + r, cy, zF + dishZ(r) + 0.0006);
  s.rotation.y = -Math.atan2(dishZ(r + 0.01) - dishZ(r - 0.01), 0.02);
  cab.add(s);
}
// the hinge: two silver plates in the dish at the left, out to the door's edge (open-door photo: about 100 mm above and below
// the door's centre line; sizes ESTIMATED). Behind the door's black ring when it is shut.
for (const dy of [0.1, -0.1]) {
  const x0 = cx - 0.208, x1 = hingeX + 0.004, z0 = dishZ(Math.hypot(0.208, dy)) - 0.003;
  cab.add(box("HingeArm", x0 - x1, 0.018, 0.0008 - z0, hingeM, (x0 + x1) / 2, cy + dy, zF + (z0 + 0.0008) / 2));
}
// the pump-filter cover: a round cover just proud of the front, its grip mark near the top (front photo). Shut only.
{
  const r = flap.r;
  const m = lathe("FlapDisc", [[r, -0.0005], [r, 0.0006], [r - 0.0012, 0.0011], [0, 0.0011]], front, 64);
  const pos = m.geometry.attributes.position, uv = m.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ...frontUV(pos.getX(i) + flap.x, pos.getY(i) + flap.y));
  m.position.set(flap.x, flap.y, zF);
  cab.add(m);
  cab.add(mesh("FlapDot", new THREE.CylinderGeometry(0.0025, 0.0025, 0.0008, 16).rotateX(Math.PI / 2), edgeM, L.flap_dot[0], L.flap_dot[1], zF + 0.0013));
}

// the band's dark back, 4 mm behind the faces, with the drawer's and the screen's openings cut out
const g0 = 0.0008;
const [dx0, dx1] = L.drawer, [sx0, sx1, sy0, sy1] = L.screen, [rx0, rx1] = L.right, [px0, px1, py0, py1] = L.plate;
const dOpen = { x0: dx0 - g0, x1: dx1 + g0, y0: faceBot - g0, y1: faceTop + g0 };
const sOpen = { x0: sx0 - g0, x1: sx1 + g0, y0: py0 - 0.0005, y1: sy1 + g0 };
{
  const s = new THREE.Shape([[-WF / 2, mainTop - 0.0005], [WF / 2, mainTop - 0.0005], [WF / 2, barBot + 0.0005], [-WF / 2, barBot + 0.0005]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const o of [dOpen, sOpen]) s.holes.push(new THREE.Path([[o.x0, o.y0], [o.x0, o.y1], [o.x1, o.y1], [o.x1, o.y0]].map(([x, y]) => new THREE.Vector2(x, y))));
  cab.add(mesh("BandBack", new THREE.ShapeGeometry(s), dark, 0, 0, zF - 0.004));
}
// the dark bays behind the openings: the drawer's to 295 mm deep, the screen's 60 mm
cab.add(mesh("DrawerBay", inward(new THREE.BoxGeometry(dOpen.x1 - dOpen.x0 - 0.001, dOpen.y1 - dOpen.y0 - 0.001, 0.29)), dark, (dOpen.x0 + dOpen.x1) / 2, (dOpen.y0 + dOpen.y1) / 2, zF - 0.0045 - 0.145));
cab.add(mesh("ScreenBay", inward(new THREE.BoxGeometry(sOpen.x1 - sOpen.x0 - 0.001, sOpen.y1 - sOpen.y0 - 0.001, 0.056)), dark, (sOpen.x0 + sOpen.x1) / 2, (sOpen.y0 + sOpen.y1) / 2, zF - 0.0045 - 0.028));
// the right panel: a brushed face 3 mm proud of the band's back, the power key's icon on it
cab.add(faced("RightPanel", rx1 - rx0, faceTop - faceBot, 0.003, [dark, dark, dark, dark, bandFace, dark], (rx0 + rx1) / 2, (faceBot + faceTop) / 2, zF - 0.0015));
// the FRESH AIR SYSTEM plate under the screen, 6 mm back (plate.jpg: the vent slits over the silver plate)
{
  const g = new THREE.BoxGeometry(px1 - px0 - 0.001, py1 - py0, 0.004), uv = g.attributes.uv;
  for (let i = 16; i < 20; i++) uv.setXY(i, uv.getX(i), 1 - uv.getY(i));
  cab.add(mesh("Plate", g, [dark, dark, dark, dark, plateM, dark], (px0 + px1) / 2, (py0 + py1) / 2, zF - 0.008));
}

// ── decals: the print as its own planes 0.9 mm off their faces (logo.png, power.png: 12 px per mm, 6 px margin) ──
const decalTex = {};
const decal = (parent, name, file, [x0, y0, x1, y1], z, ox = 0, oy = 0) => {
  const pad = 6 / 12000, m = mat(name, 0xffffff, { rough: 0.45, opacity: 0.999 });
  parent.add(mesh(name, flipV(new THREE.PlaneGeometry(x1 - x0 + 2 * pad, y1 - y0 + 2 * pad)), m, (x0 + x1) / 2 - ox, (y0 + y1) / 2 - oy, z));
  decalTex[name] = `${T}/${file}`;
};
decal(cab, "PowerIcon", "power.png", L.power, zF + 0.0009);

// ── the Smart Dosing drawer: its brushed face (15 mm thick) with the Haier mark; the Auto Dose tray behind it as Haier's
// photo shows it: the fabric softener's tank at the left and the liquid detergent's at the right under their printed lids,
// the round blue cap where they meet at the back, an open compartment behind the detergent's (MAX), a flat top behind
// the softener's. Sizes ESTIMATED from the photo (tray 176 x 270 mm, 66 mm tall). ──
const dX = (dx0 + dx1) / 2, dY = (faceBot + faceTop) / 2;
const drawer = group("Drawer", dX, dY, zF);
{
  drawer.add(faced("DrawerFace", dx1 - dx0, faceTop - faceBot, 0.015, [dark, dark, dark, dark, bandFace, dark], 0, 0, -0.0075));
  decal(drawer, "LogoDecal", "logo.png", L.logo, 0.0009, dX, dY);
  const tw = 0.176, th = 0.066, tl = 0.27, yT = 0.816 - dY, yc = yT - th / 2, z0 = -0.016, z1 = z0 - tl, wt = 0.0025;
  drawer.add(box("TrayFloor", tw, wt, tl, trayIn, 0, yT - th + wt / 2, (z0 + z1) / 2));
  drawer.add(box("TrayWallL", wt, th, tl, trayM, -tw / 2 + wt / 2, yc, (z0 + z1) / 2));
  drawer.add(box("TrayWallR", wt, th, tl, trayM, tw / 2 - wt / 2, yc, (z0 + z1) / 2));
  drawer.add(box("TrayWallBack", tw - 2 * wt, th, wt, trayM, 0, yc, z1 + wt / 2));
  // the two tanks under their lids, the front 118 mm: the lids' tops carry tray.jpg (the image's top is the back)
  const lidL = 0.118, lz = z0 - lidL / 2, tankH = th - 0.004;
  {
    const g = new THREE.BoxGeometry(tw - 2 * wt - 0.001, tankH, lidL), uv = g.attributes.uv, p = g.attributes.position;
    for (let i = 8; i < 12; i++) uv.setXY(i, (p.getX(i) + (tw - 2 * wt) / 2) / (tw - 2 * wt), (p.getZ(i) + lidL / 2) / lidL);
    drawer.add(mesh("TrayTanks", g, [trayM, trayM, lidM, trayIn, trayM, trayM], 0, yT - 0.002 - tankH / 2, lz));
  }
  drawer.add(mesh("DosingCap", new THREE.CylinderGeometry(0.024, 0.024, 0.005, 40), capM, 0.0, yT - 0.0015, z0 - lidL - 0.004));
  drawer.add(mesh("DosingCapRing", new THREE.CylinderGeometry(0.029, 0.029, 0.003, 40), trayM, 0.0, yT - 0.0025, z0 - lidL - 0.004));
  // behind: the softener's side closed by a flat top, the detergent's side an open compartment (its floor and walls)
  const bz0 = z0 - lidL - 0.001, bl = bz0 - (z1 + wt), bw = (tw - 2 * wt) / 2 - 0.001;
  drawer.add(box("TrayBackTop", bw, wt, bl - 0.034, trayM, -bw / 2 - 0.0005, yT - 0.002 - wt / 2, bz0 - 0.034 - (bl - 0.034) / 2));
  drawer.add(box("TrayBackFill", bw, tankH - wt, bl - 0.034, trayIn, -bw / 2 - 0.0005, yT - 0.002 - wt - (tankH - wt) / 2, bz0 - 0.034 - (bl - 0.034) / 2));
  drawer.add(box("TrayDivider", wt, th - 0.006, bl, trayM, 0, yc - 0.003, bz0 - bl / 2));
}
cab.add(drawer);

// ── the Smart Tilt Screen: black glass 6 mm thick over a dark housing, hinged along its top edge; it tilts its foot out ──
const sW = sx1 - sx0, sH = sy1 - sy0;
const screen = group("ScreenFlap", (sx0 + sx1) / 2, sy1, zF);
{
  const g = new THREE.BoxGeometry(sW, sH, 0.006), uv = g.attributes.uv;
  for (let i = 16; i < 20; i++) uv.setXY(i, uv.getX(i), 1 - uv.getY(i));
  screen.add(mesh("ScreenGlass", g, [housingM, housingM, housingM, housingM, screenM, housingM], 0, -sH / 2, -0.003));
  screen.add(box("ScreenHousing", sW - 0.008, sH - 0.008, 0.016, housingM, 0, -sH / 2, -0.006 - 0.008));
}
cab.add(screen);

// ── the gasket and the 525 mm drum ──
const gasketRing = lathe("GasketRing", [[gasketR + 0.003, -0.0215], [gasketR, -0.0185], [0.197, -0.0175], [0.191, -0.022], [0.19, -0.03], [0.194, -0.04], [0.19, -0.05], [0.186, -0.062], [0.184, -0.075]], gasket);
gasketRing.position.set(cx, cy, zF);
cab.add(gasketRing);
// "The 525 mm drum" (Haier India, Superdrum-525): 262.5 mm radius, VERIFIED; its depth ESTIMATED
const drumR = 0.2625, drumDepth = 0.35, drumZ = zF - 0.087 - drumDepth / 2;
{
  const g = inward(new THREE.CylinderGeometry(drumR, drumR, drumDepth, 72, 1, true));
  g.rotateX(Math.PI / 2);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 17, 1 - uv.getY(i));
  cab.add(mesh("DrumShell", g, drum, cx, cy, drumZ));
}
cab.add(mesh("DrumBack", new THREE.CircleGeometry(drumR, 64), drumBack, cx, cy, drumZ - drumDepth / 2 + 0.002));
cab.add(lathe("DrumLip", [[drumR, 0], [0.184, 0.012]], steel).translateX(cx).translateY(cy).translateZ(drumZ + drumDepth / 2));
// three broad lifters along the wall and up the back to the hub, a Y with one arm straight up (open-door photo)
for (let i = 0; i < 3; i++) {
  const a = Math.PI / 2 + (i / 3) * Math.PI * 2;
  const lifter = mesh(`Lifter${i}`, new RoundedBoxGeometry(0.07, 0.04, drumDepth - 0.03, 2, 0.014), steel, cx + Math.cos(a) * (drumR - 0.016), cy + Math.sin(a) * (drumR - 0.016), drumZ + 0.01);
  lifter.rotation.z = a + Math.PI / 2;
  cab.add(lifter);
  const arm = mesh(`DrumArm${i}`, new RoundedBoxGeometry(0.06, drumR - 0.05, 0.03, 2, 0.012), steel, cx + Math.cos(a) * (drumR / 2 + 0.01), cy + Math.sin(a) * (drumR / 2 + 0.01), drumZ - drumDepth / 2 + 0.012);
  arm.rotation.z = a - Math.PI / 2;
  cab.add(arm);
}
cab.add(mesh("DrumHub", new THREE.SphereGeometry(0.036, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), steel, cx, cy, drumZ - drumDepth / 2 + 0.01).rotateX(Math.PI / 2));

// ── the door: hinged on the left; a champagne silver rim, a wide glossy black ring, a smoked window, a clear bowl behind ──
const door = group("Door", hingeX, cy, hingeZ);
const dc = group("DoorCentre", cx - hingeX, 0, zF - hingeZ);
dc.add(lathe("DoorRim", [[rimIn, 0.002], [ringR - 0.002, 0.002], [ringR, 0.004], [ringR, 0.010], [ringR - 0.003, 0.0128], [rimIn, 0.0128], [rimIn, 0.010]], rimM));
dc.add(lathe("DoorRing", [[gR, 0.002], [rimIn, 0.002], [rimIn, 0.011], [gR + 0.01, 0.0126], [gR, 0.0126], [gR - 0.002, 0.002]], doorRing));
dc.add(lathe("DoorTint", [[rimIn, 0.0129], [0.23, 0.0137], [0.2, 0.0147], [0.14, 0.0162], [0.07, 0.0174], [0.0, doorFront]], tint));
dc.add(lathe("DoorBowl", [[0.178, 0.002], [0.172, -0.02], [0.158, -0.05], [0.125, -0.075], [0.07, -0.088], [0.0, -0.09]], bowl));
// the latch on the free side, between two round studs; the hinge bracket on the hinge side (open-door photo)
dc.add(box("DoorHook", 0.012, 0.005, 0.016, hookM, 0.222, 0, -0.005));
for (const dy of [0.02, -0.02]) dc.add(mesh("DoorStud", new THREE.CylinderGeometry(0.005, 0.005, 0.004, 16), doorRing, 0.222, dy, 0.0).rotateX(Math.PI / 2));
door.add(dc);
root.add(door);

// ── the back (Haier's back photo, tex_haier_hwd120f17.py): the drain hose (20 mm, grey, ribbed) along its path, 0.5 mm off
// the back cover and under the top cover's lip; its grommet, bracket and end sleeve; the inlet; the caps; the cord ──
{
  const tube = (name, pts, r, m, radial, perM = 110) => {
    const c = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    const g = new THREE.TubeGeometry(c, Math.max(8, Math.round(c.getLength() * perM)), r, radial, false);
    cab.add(mesh(name, g, m));
    return { c, g };
  };
  const rd = 0.010, zD = zB - 0.0005 - rd, yMax = topBot - rd - 0.002;
  // kept 3 mm inside the sides (the photo puts it at the very edge; +-5 mm), so it never widens the machine
  const xMax = W / 2 - rd - 0.003;
  const dr = tube("DrainHose", L.hose.map(([x, y]) => new THREE.Vector3(Math.max(-xMax, Math.min(xMax, x)), Math.min(y, yMax), zD)), rd, hoseM, 12);
  { const uv = dr.g.attributes.uv, n = dr.c.getLength() / 0.0043; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * n); }
  { // its end at mid height: a grey sleeve 38 mm long (photo)
    const p = dr.c.getPointAt(1);
    cab.add(mesh("HoseEnd", new THREE.CylinderGeometry(rd + 0.0015, rd + 0.0015, 0.038, 16), greyM, p.x, p.y - 0.017, p.z));
  }
  // the grey grommet ring the hose goes in by, low at the machine's right (photo: 60 mm across)
  { const [gx, gy] = L.hose[0]; cab.add(lathe("HoseGrommet", [[0.03, 0], [0.03, 0.0025], [0.0285, 0.004], [rd + 0.001, 0.004]], greyM, 40).rotateY(Math.PI).translateX(-gx).translateY(gy).translateZ(-zB)); }
  // the silver bracket across the hose high at the machine's right (photo; 55 x 8 mm)
  { const [bx, by] = L.bracket; cab.add(box("HoseBracket", 0.055, 0.008, 0.0025, hingeM, bx - 0.012, by, zB - 2 * rd - 0.0018)); }
  // the inlet: a silver-white valve 28 mm across with its nozzle (photo; depth ESTIMATED)
  { const [ix, iy] = L.inlet; cab.add(mesh("InletValve", new THREE.CylinderGeometry(0.014, 0.014, 0.008, 32), valveM, ix, iy, zB - 0.004).rotateX(Math.PI / 2));
    cab.add(mesh("InletNozzle", new THREE.CylinderGeometry(0.0085, 0.0085, 0.016, 24), valveM, ix, iy, zB - 0.012).rotateX(Math.PI / 2)); }
  // a white cap high at the machine's right (photo), 2.5 mm proud
  { const [qx, qy] = L.back_cap; cab.add(mesh("BackCap", new THREE.CylinderGeometry(0.012, 0.012, 0.0025, 28), whiteM, qx, qy, zB - 0.00125).rotateX(Math.PI / 2)); }
  // the grey caps low at each side and the cord's grommet beside the left one (seen from the front), 28-32 mm across (photo)
  for (const [gx, gy] of [L.cap_r, L.cap_l]) cab.add(mesh("Grommet", new THREE.CylinderGeometry(0.014, 0.014, 0.005, 24), greyM, gx, gy, zB - 0.0025).rotateX(Math.PI / 2));
  const [gx, gy] = L.grommet;
  cab.add(mesh("CordGrommet", new THREE.CylinderGeometry(0.016, 0.017, 0.006, 24), greyM, gx, gy, zB - 0.003).rotateX(Math.PI / 2));
  // the power cord (8 mm): out of its grommet, down to the floor and a short way along it toward the middle to its Indian
  // 3-pin plug lying on its side (run and plug ESTIMATED: Haier's render cuts the cord at the grommet)
  const rc = 0.004, yF = rc + 0.0005;
  tube("PowerCord", [[gx, gy, zB - 0.005], [gx, gy - 0.006, zB - 0.012], [gx + 0.004, 0.022, zB - 0.02], [gx + 0.02, yF, zB - 0.026],
    [gx + 0.06, yF, zB - 0.03], [gx + 0.1, yF, zB - 0.03]].map(([x, y, z]) => new THREE.Vector3(x, y, z)), rc, cordM, 8)
    .g.attributes.position.array.forEach((v, i, a) => { if (i % 3 === 1 && v < 0.0003) a[i] = 0.0003; });   // lies on the floor, never under it
  const px0 = gx + 0.1, zP = zB - 0.03;
  cab.add(mesh("CordRelief", new THREE.CylinderGeometry(0.0055, 0.0075, 0.022, 14).rotateZ(-Math.PI / 2), plugM, px0 + 0.011, 0.0075, zP));
  cab.add(mesh("Plug", new RoundedBoxGeometry(0.042, 0.025, 0.045, 2, 0.004), plugM, px0 + 0.022 + 0.021, 0.0125, zP));
  for (const [dz, dy, r, len] of [[0, 0.006, 0.0026, 0.021], [-0.0095, -0.0045, 0.002, 0.016], [0.0095, -0.0045, 0.002, 0.016]])
    cab.add(mesh("PlugPin", new THREE.CylinderGeometry(r, r, len, 10).rotateZ(-Math.PI / 2), pinM, px0 + 0.064 + len / 2, 0.0125 + dy, zP + dz));
}

const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
// what stands past the published depth (STANDARD section 8)
fs.writeFileSync(new URL(`../entries/${ID}.gate.json`, import.meta.url), tidyJSON({ sticksOut: {
  "Door[A-Z]\\w*": "Haier India gives 595 x 610 x 850 mm (W x D x H); its straight-on side photo of this model shows the door's glass 18 mm in front of the front face (ESTIMATED from the photo at its 850 mm height).",
  "TopLip": "Haier's straight-on side photo of this model shows the top cover reaching about 31 mm behind the back cover, over the drain hose; the 610 mm is the front face to the back cover (606 mm in the photo at its 850 mm height).",
} }));
// Grain (BENCHMARK.md section 10): the front and the band's faces are brushed across (Haier's close-ups), so they get the
// soft horizontal hairline; the painted covers the gentle peel. None on the screen, the plate, the gold, the door or the tray.
const grain = { dir: `${TEX}/grain`, materials: {
  Front: { type: "hairline_soft", dir: "h" }, BandFace: { type: "hairline_soft", dir: "h" },
  Side: { type: "peel_soft" }, BodyDark: { type: "peel_soft" }, TopCover: { type: "peel_soft" }, Back: { type: "peel_soft" },
} };
await exportGLB(root, clips, OUT, {
  Front: `${T}/front.jpg`, Side: `${T}/side.jpg`, Back: `${T}/back.jpg`, Screen: `${T}/screen.jpg`, Plate: `${T}/plate.jpg`,
  TrayLids: `${T}/tray.jpg`, Drum: `${T}/drum.jpg`, Hose: `${T}/hose.jpg`, ...ventTex, ...decalTex,
}, grain);
