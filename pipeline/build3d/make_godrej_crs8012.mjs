// Godrej Eon Cresta WFEON CRS 8012 5.0 FKEDM, front-load washer, 8 kg, 1200 rpm, in Metallic Black (MTBK, Sangeetha listing 21714,
// item code WFEON CRS 8012 5.0), Candy Grey (CNGR) and Glacier White (GLWH) as material variants: Godrej gives all three
// 596 W x 554 D x 840 H mm and 64.6 kg, one body in three colours.
// The cabinet is the one the live Eon Regalis 8 kg stands in (make_godrej_rgl8014.mjs): the same outer size, door seat, gasket,
// drum, lock boss, pump-filter flap and rear (Godrej's Cresta open-door and rear photos lie on the Regalis's within 1-3 mm). Its
// front is its own, measured on Godrej's and Sangeetha's photos of this model (tex_godrej_crs8012.py, layout.json): a painted
// panel band with the detergent drawer at the left over a finger recess, the programme knob in the middle of the band with the
// programme names round it, the display window, six raised keys; a door with a ring in the colour of each finish round a dark
// tinted window, cut on the right by the door's D-shaped handle, hinged on the left. Every word re-set sharp at 12 px per mm.
// No user manual of the Cresta is published: the door's angle, the knob's height and the key height are ESTIMATED from the photos.
// The flap stays shut (no photo shows it open). The drain hose is not modelled: no photo shows how it is routed.
// usage: node make_godrej_crs8012.mjs <products.json> <tex dir> <out.glb>
import fs from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsVariants } from "@gltf-transform/extensions";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { THREE, mat, mesh, box, group, lathe, frontWithHoles, inward, stateClips, exportGLB, productParts, saveZones, tidyJSON } from "./lib.mjs";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "godrej-wfeon-crs-8012-5-0-fkedm-mtbk";
const T = `${TEX}/godrej_crs8012`;
const L = JSON.parse(fs.readFileSync(`${T}/layout.json`, "utf8"));
const COL = JSON.parse(fs.readFileSync(`${T}/colours.json`, "utf8"));
const DEC = JSON.parse(fs.readFileSync(`${T}/decals.json`, "utf8"));
// the colours, the sheet's first: each one's paints read off its own Godrej front photo (colours.json)
const FINISHES = [{ name: "Metallic Black", c: "mtbk" }, { name: "Candy Grey", c: "cngr" }, { name: "Glacier White", c: "glwh" }];
const hex = (s) => parseInt(s.slice(1), 16);
const C0 = COL.mtbk;

// ── size (metres) ──
const W = 0.596, H = 0.84, D = 0.554;                        // Godrej: 596 x 554 x 840 mm (W x D x H), all three colours
const zF = D / 2, zB = -D / 2;
const feet = L.feet, bandBot = L.band_bot, bandTop = H - 0.003;
const cx = L.door.x, cy = L.door.y, ringR = L.door.r, glassR = L.door.glass, chordX = L.door.chord, seatR = L.door.dish;
const ox = L.open.x - cx, oy = L.open.y - cy, gasketR = L.open.gasket;
const doorFront = 0.040;                                      // the door's glass stands about 40 mm proud (as the Regalis's, same shell)
// It swings on the left (Godrej's open-door photos) about a pin 20 mm in from the ring's edge and 16 mm in front of the body; the
// front open-door photo puts its far edge at about 107 degrees (ESTIMATED): 105.
const hingeX = cx - ringR + 0.02, hingeZ = zF + 0.016;
const flap = L.flap, knob = L.knob;

// ── materials ──
const paint = mat("Paint", hex(C0.front), { rough: 0.42 });   // the cabinet's painted steel (front, top)
const sideL = mat("SideL", 0xffffff, { rough: 0.42 });
const sideR = mat("SideR", 0xffffff, { rough: 0.42 });
const drawerM = mat("DrawerPaint", hex(C0.drawer), { rough: 0.3 });   // the band's plastic reads lighter than the steel in every photo
const panelM = mat("PanelPaint", hex(C0.panel), { rough: 0.3 });
const backM = mat("Back", 0xffffff, { rough: 0.6 });
const dark = mat("Dark", 0x0b0c0e, { rough: 0.8 });
const trayM = mat("TrayWhite", 0xe9e9ec, { rough: 0.5 });
const trayIn = mat("TrayInner", 0xd2d4d8, { rough: 0.6 });
const blueM = mat("SoftenerInsert", 0xc6c8e4, { rough: 0.45 });   // the pale lilac siphon insert, "PUSH" / "MAX" (drawer photos)
const skirtM = mat("KnobSkirt", 0x1d1e21, { rough: 0.55 });   // the knurled dark skirt (close-ups)
const bezelM = mat("KnobBezel", 0xc9ccd0, { metal: 1, rough: 0.16 });   // its chrome ring
const capM = mat("KnobCap", hex(C0.panel), { rough: 0.28 });  // the cap in the band's colour
const ringM = mat("DoorRing", hex(C0.ring), { rough: 0.3 });
const handleM = mat("DoorHandle", hex(C0.handle), { rough: 0.3 });
const doorBack = mat("DoorBack", 0x8e8f93, { rough: 0.55, side: THREE.DoubleSide });   // the door's grey inner frame (open photos)
const tint = mat("DoorTint", 0x121416, { metal: 0.1, rough: 0.04, opacity: 0.9, side: THREE.DoubleSide });   // near black (photos)
const bowl = mat("GlassBowl", 0x3a4046, { rough: 0.1, opacity: 0.14, side: THREE.DoubleSide });
const hookM = mat("DoorHook", 0xb9bdc2, { metal: 0.9, rough: 0.3 });
const gasket = mat("Gasket", 0x55565b, { rough: 0.85 });
const drum = mat("Drum", 0x9a9ea3, { metal: 0.9, rough: 0.24 });
const steel = mat("Steel", 0xc4c8cc, { metal: 1, rough: 0.18 });
const drumBack = mat("DrumBack", 0x5b5e63, { metal: 0.9, rough: 0.24 });
const footM = mat("Foot", 0x26272a, { rough: 0.6 });
const slotM = mat("LockSlotFace", 0x0d0e10, { rough: 0.7 });
const hingeM = mat("Hinge", 0x7d7e82, { metal: 0.4, rough: 0.45 });
const cordM = mat("Cord", 0x111214, { rough: 0.55 });
const valveM = mat("InletValve", 0xd8d8d6, { rough: 0.5 });
const dispM = mat("DisplayGlass", 0xffffff, { metal: 0.3, rough: 0.22 });
const inkMats = {};
const ink = (name) => (inkMats[name] ||= mat(name, 0xffffff, { rough: 0.45, opacity: 0.999 }));
const orangeM = mat("PrintOrange", 0xffffff, { rough: 0.45, opacity: 0.999 });

const root = group("GodrejCRS8012");
const cab = group("Cabinet");
root.add(cab);

// ── cabinet: the Regalis's (no two faces share a plane: the top plate overhangs the sides by 0.5 mm; the sides stop 0.5 mm under
// it and 1.5 mm behind the front; the back panel sits 1.5 mm inside the sides) ──
const t = 0.012, topT = 0.012, sideY0 = feet + 0.0008, sideY1 = H - topT - 0.0005, sideZ0 = zB + 0.0015, sideZ1 = zF - 0.0015;
const sideGeo = (left) => {
  const g = new THREE.BoxGeometry(t, sideY1 - sideY0, sideZ1 - sideZ0), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  // side_<c>.jpg runs from the front (u 0) to the back, as Godrej's 3/4 photo shows the right wall; the left wall carries the
  // same pressing mirrored (Godrej's 3/4 open-door photos), so on its outer face (-x) u runs the other way
  if (left) for (let i = 4; i < 8; i++) uv.setX(i, 1 - uv.getX(i));
  return g;
};
cab.add(mesh("SideLeft", sideGeo(true), [dark, sideL, paint, paint, paint, paint], -W / 2 + 0.0005 + t / 2, (sideY0 + sideY1) / 2, (sideZ0 + sideZ1) / 2));
cab.add(mesh("SideRight", sideGeo(false), [sideR, dark, paint, paint, paint, paint], W / 2 - 0.0005 - t / 2, (sideY0 + sideY1) / 2, (sideZ0 + sideZ1) / 2));
cab.add(mesh("Top", new RoundedBoxGeometry(W, topT, D - 0.003, 2, 0.004), paint, 0, H - topT / 2, -0.0015));
cab.add(box("Base", W - 2 * t - 0.002, t, D - 0.03, dark, 0, feet + 0.0015 + t / 2, 0));
{ // the back: Godrej's rear photo of this model (Candy Grey), in each colour's paint
  const bh = sideY1 - sideY0, g = new THREE.BoxGeometry(W - 2 * t - 0.002, bh, 0.004), uv = g.attributes.uv;
  for (let i = 20; i < 24; i++) uv.setY(i, 1 - uv.getY(i));
  for (let i = 20; i < 24; i++) uv.setX(i, 0.0218 + uv.getX(i) * 0.9564);   // the picture spans the full 596 mm; this panel 2 x 13 mm less
  cab.add(mesh("BackPanel", g, [dark, dark, dark, dark, dark, backM], 0, sideY0 + bh / 2, zB + 0.0035));
}
{ // four hexagonal feet, 39 mm across (Sangeetha's front photo), as far in at the back
  const g = new THREE.CylinderGeometry(0.0195, 0.0195, feet, 6);
  for (const [fx, fz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) cab.add(mesh("Foot", g, footM, fx * L.feet_x[1], feet / 2, fz * (D / 2 - 0.04)));
}
// the rear's parts, from Godrej's rear photo (0.8842 px per mm, the cabinet's middle at column 459.5, the floor at row 886; seen
// from behind, so the photo's left is the cabinet's right). The four transit bolts and the drain outlet stay in the print only.
const rX = (px) => -(px - 459.5) / 884.2, rY = (py) => (886 - py) / 884.2;
{ // the mains cord: out of its grommet at the top left, a rectangular loop clipped to the back, up to the plug at the top right
  const pts = [[230, 202], [265, 202], [265, 325], [588, 325], [588, 202], [612, 196], [630, 196]].map(([px, py]) => new THREE.Vector3(rX(px), rY(py), zB - 0.006));
  const path = new THREE.CurvePath();
  for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
  cab.add(mesh("Cord", new THREE.TubeGeometry(path, 60, 0.0035, 8, false), cordM));
  cab.add(mesh("Plug", new RoundedBoxGeometry(0.046, 0.05, 0.024, 2, 0.006), cordM, rX(648), rY(198), zB - 0.014));
  cab.add(mesh("InletValve", new THREE.CylinderGeometry(0.012, 0.012, 0.022, 20), valveM, rX(656), rY(234), zB - 0.011).rotateX(Math.PI / 2));
}

// ── the front below the band, its paint, with the door's seat cut out ──
const mainFront = frontWithHoles("FrontMain", W - 0.003, bandBot - feet, [{ x: cx, y: cy - feet, r: seatR }], paint, 0.010);
mainFront.position.set(0, feet, zF - 0.010);
cab.add(mainFront);
// the seat: the Regalis's (Godrej's Cresta open-door photo shows the same dish, bead and gasket); depths ESTIMATED
const floorR = 0.241, floorZ = -0.008;
cab.add(lathe("DoorSeat", [[seatR, 0.0], [seatR - 0.002, -0.004], [floorR + 0.002, -0.0075], [floorR, floorZ]], paint).translateX(cx).translateY(cy).translateZ(zF));
{
  const s = new THREE.Shape(); s.absarc(0, 0, floorR, 0, Math.PI * 2, false);
  const hole = new THREE.Path(); hole.absarc(ox, oy, gasketR, 0, Math.PI * 2, true); s.holes.push(hole);
  const m = mesh("SeatFloor", new THREE.ShapeGeometry(s, 72), paint);
  m.position.set(cx, cy, zF + floorZ);
  cab.add(m);
}
{ // the lock's boss right of the opening, with the latch's slot (open-door photos)
  cab.add(mesh("LatchBoss", new RoundedBoxGeometry(0.042, 0.08, 0.012, 3, 0.008), paint, L.latch.x, L.latch.y, zF + floorZ));
  cab.add(box("LatchSlot", 0.017, 0.02, 0.002, slotM, L.latch.x + 0.002, L.latch.y + 0.001, zF + floorZ + 0.0055));
}
for (const dy of [0.085, -0.115]) {   // the hinge's two arms, hidden behind the door when it is shut
  const x0 = cx - 0.215, x1 = hingeX - 0.004;
  cab.add(box("DoorHingeArm", x0 - x1, 0.02, 0.012 - floorZ, hingeM, (x0 + x1) / 2, cy + dy, zF + (floorZ + 0.012) / 2));
}

// ── the gasket and the drum ──
const gx = cx + ox, gy = cy + oy;
cab.add(lathe("GasketRing", [[gasketR + 0.002, floorZ - 0.001], [gasketR, floorZ + 0.0015], [gasketR - 0.006, floorZ + 0.001], [gasketR - 0.013, -0.016],
  [gasketR - 0.017, -0.03], [gasketR - 0.013, -0.045], [gasketR - 0.016, -0.06], [0.17, -0.075]], gasket).translateX(gx).translateY(gy).translateZ(zF));
const drumR = 0.235, drumDepth = 0.30, drumZ = zF - 0.075 - drumDepth / 2;   // not published: ESTIMATED to fit the cabinet
{
  const g = inward(new THREE.CylinderGeometry(drumR, drumR, drumDepth, 72, 1, true));
  g.rotateX(Math.PI / 2);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 15, 1 - uv.getY(i));
  cab.add(mesh("DrumShell", g, drum, gx, gy, drumZ));
}
cab.add(mesh("DrumBack", new THREE.CircleGeometry(drumR, 64), drumBack, gx, gy, drumZ - drumDepth / 2 + 0.002));
cab.add(lathe("DrumLip", [[drumR, 0], [0.17, 0.012]], steel).translateX(gx).translateY(gy).translateZ(drumZ + drumDepth / 2));
for (let i = 0; i < 3; i++) {   // three broad lifters, one straight up, and ribs up the back to the hub (open-door photos)
  const a = Math.PI / 2 + (i / 3) * Math.PI * 2;
  const lifter = mesh(`Lifter${i}`, new RoundedBoxGeometry(0.075, 0.045, drumDepth - 0.03, 2, 0.016), steel, gx + Math.cos(a) * (drumR - 0.018), gy + Math.sin(a) * (drumR - 0.018), drumZ + 0.01);
  lifter.rotation.z = a + Math.PI / 2;
  cab.add(lifter);
  const arm = mesh(`DrumArm${i}`, new RoundedBoxGeometry(0.06, drumR - 0.05, 0.03, 2, 0.012), steel, gx + Math.cos(a) * (drumR / 2 + 0.01), gy + Math.sin(a) * (drumR / 2 + 0.01), drumZ - drumDepth / 2 + 0.012);
  arm.rotation.z = a - Math.PI / 2;
  cab.add(arm);
}
cab.add(mesh("DrumHub", new THREE.CylinderGeometry(0.036, 0.04, 0.03, 40), drumBack, gx, gy, drumZ - drumDepth / 2 + 0.016).rotateX(Math.PI / 2));

// ── the pump-filter flap, bottom right: a round cover just proud of the front with its finger notch at the top (front photos) ──
cab.add(lathe("FlapDisc", [[flap.r, -0.0005], [flap.r, 0.0006], [flap.r - 0.0012, 0.0011], [0, 0.0011]], paint, 64).translateX(flap.x).translateY(flap.y).translateZ(zF));
cab.add(mesh("FlapNotch", new RoundedBoxGeometry(0.014, 0.0045, 0.002, 2, 0.0009), dark, flap.x, flap.y + flap.r - 0.0042, zF + 0.0007));

// ── the panel band ──
const [dx0, dx1] = L.drawer, [lx0, lx1] = L.legs, gt = L.grip_top, px0 = L.panel.x0, faceBot = L.panel.face_bot;
cab.add(box("BandSeam", px0 - dx1 - 0.0016, bandTop - bandBot - 0.002, 0.004, dark, (dx1 + px0) / 2, (bandBot + bandTop) / 2, zF - 0.016));
{ // the control panel: its face from 744.7 mm up, its underside sloping back down to the band's foot (the photos' dark lip)
  const s = new THREE.Shape([[-0.02, bandBot], [-0.010, bandBot], [0, faceBot], [0, bandTop - 0.003], [-0.003, bandTop], [-0.02, bandTop]].map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: W / 2 - 0.0015 - px0, bevelEnabled: false });
  g.rotateY(-Math.PI / 2);
  cab.add(mesh("ControlPanel", g, panelM, W / 2 - 0.0015, 0, zF));
}
// the display window: black glass 0.8 mm proud, its print (display.jpg) on its face
{
  const [wx0, wx1, wy0, wy1] = L.window;
  const g = new THREE.BoxGeometry(wx1 - wx0, wy1 - wy0, 0.004), uv = g.attributes.uv;
  for (let i = 16; i < 20; i++) uv.setY(i, 1 - uv.getY(i));   // the front face: v 0 at the picture's top row (glTF)
  cab.add(mesh("DisplayWindow", g, [dark, dark, dark, dark, dispM, dark], (wx0 + wx1) / 2, (wy0 + wy1) / 2, zF - 0.0012));
}
// the six keys: raised rounded pads in the panel's colour, 1.8 mm proud (ESTIMATED), each with its mark on top
const KT = DEC.keytops;
for (const [k, [x0, x1, y0, y1]] of Object.entries(KT.keys)) {
  const kx0 = x0 / 1000, kx1 = x1 / 1000, ky0 = y0 / 1000, ky1 = y1 / 1000;
  cab.add(mesh(`Key_${k}`, new RoundedBoxGeometry(kx1 - kx0, ky1 - ky0, 0.0046, 2, 0.0016), panelM, (kx0 + kx1) / 2, (ky0 + ky1) / 2, zF + 0.0018 - 0.0023));
  const [c0, c1] = KT.cells[k], w = (kx1 - kx0) - 0.0016, h = (ky1 - ky0) - 0.0016;
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, p = g.attributes.position;
  // keytops.png: each mark in its cell [c0, c1] mm across, drawn from the strip's foot (sheet y 0..h) under a 17 mm strip; v 0 = top row
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (c0 + (p.getX(i) / w + 0.5) * (c1 - c0)) / KT.width, (KT.height - (p.getY(i) + h / 2) * 1000) / KT.height);
  cab.add(mesh(`KeyMark_${k}`, g, ink("KeyMarks"), (kx0 + kx1) / 2, (ky0 + ky1) / 2, zF + 0.0026));
}
// the programme knob: a dark knurled skirt, a chrome ring and a cap, 24 mm out of the panel (ESTIMATED from the close-ups)
{
  const k = group("Knob", knob.x, knob.y, zF);
  k.add(mesh("KnobSkirt", new THREE.CylinderGeometry(knob.skirt - 0.001, knob.skirt, 0.017, 60), skirtM, 0, 0, 0.0085).rotateX(Math.PI / 2));
  k.add(lathe("KnobBezel", [[knob.skirt - 0.001, 0.017], [knob.bezel + 0.0005, 0.0205], [knob.bezel - 0.001, 0.0235], [knob.cap, 0.0225]], bezelM, 60));
  k.add(lathe("KnobCap", [[knob.cap, 0.0225], [knob.cap * 0.6, 0.0238], [0, 0.024]], capM, 60));
  cab.add(k);
}
// the finger recess under the drawer: a dark ledge so no slit opens into the cabinet (Regalis), and the bay the drawer slides in
cab.add(box("GripLedge", lx1 - lx0, 0.003, 0.0093, dark, (lx0 + lx1) / 2, bandBot - 0.0017, zF - 0.0102 - 0.0093 / 2));
const openFront = (g) => {
  const f = g.groups[4], idx = Array.from(g.index.array);
  g.setIndex([...idx.slice(0, f.start), ...idx.slice(f.start + f.count)]);
  g.clearGroups();
  return g;
};
cab.add(mesh("DrawerBay", openFront(inward(new THREE.BoxGeometry(dx1 - dx0, H - topT - 0.001 - bandBot - 0.0008, 0.27))), dark, (dx0 + dx1) / 2, (bandBot + 0.0008 + H - topT - 0.001) / 2, zF - 0.02 - 0.135));

// ── the drawer: its face on a leg at the left over the finger recess (front photos; drawer photos), the tray behind it: a
// compartment at each side and the lilac softener insert between them. Tray sizes ESTIMATED. ──
const dX = (dx0 + dx1) / 2, dY = (bandBot + bandTop) / 2;
const drawer = group("Drawer", dX, dY, zF);
{
  const top = bandTop;
  const s = new THREE.Shape([[dx0, bandBot], [lx0, bandBot], [lx0, gt], [dx1, gt], [dx1, top], [dx0, top]].map(([x, y]) => new THREE.Vector2(x - dX, y - dY)));
  drawer.add(mesh("DrawerFace", new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), drawerM, 0, 0, -0.02));
  drawer.add(box("DrawerGripBack", dx1 - lx0, gt - bandBot, 0.003, dark, (lx0 + dx1) / 2 - dX, (gt + bandBot) / 2 - dY, -0.0185));
  const tw = 0.18, th = 0.07, tl = 0.25, z1 = -0.02 - tl, zc = -0.02 - tl / 2, wt = 0.0025, y0 = 0.0;
  drawer.add(box("TrayFloor", tw, wt, tl, trayIn, 0, y0 - th / 2 + wt / 2, zc));
  drawer.add(box("TrayWallL", wt, th, tl, trayM, -tw / 2 + wt / 2, y0, zc));
  drawer.add(box("TrayWallR", wt, th, tl, trayM, tw / 2 - wt / 2, y0, zc));
  drawer.add(box("TrayWallBack", tw, th, wt, trayM, 0, y0, z1 + wt / 2));
  drawer.add(box("TrayWallFront", tw, th * 0.8, wt, trayM, 0, y0 - th * 0.1, -0.0205 - wt / 2));
  for (const x of [-0.028, 0.028]) drawer.add(box("TrayDivider", wt, th * 0.85, tl - 0.006, trayM, x, y0 - th * 0.075, zc));
  drawer.add(mesh("SoftenerInsert", new RoundedBoxGeometry(0.05, th * 0.75, tl * 0.75, 2, 0.006), blueM, 0, y0 - th * 0.1, z1 + wt + tl * 0.375 + 0.004));
}
cab.add(drawer);

// ── the print at 12 px per mm (tex_godrej_crs8012.py): flat decals 0.9 mm in front of the paint (the drawer's on the drawer), the
// orange icons 0.8 mm further out; the ink takes each finish's colour (white on the dark and grey, dark grey on the white) ──
const decal = (key, name, material, z) => {
  const d = DEC[key], [x0, x1, y0, y1] = d.rect.map((v) => v / 1000);
  const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / (x1 - x0) + 0.5, 0.5 - p.getY(i) / (y1 - y0));   // v = 0 at the top row
  const m = mesh(name, g, material, (x0 + x1) / 2, (y0 + y1) / 2, zF + z);
  if (d.drawer) { m.position.sub(new THREE.Vector3(dX, dY, zF)); drawer.add(m); } else cab.add(m);
};
decal("drawer", "PrintDecal_drawer", ink("Print_drawer"), 0.0009);
decal("prog", "PrintDecal_prog", ink("Print_prog"), 0.0009);
decal("keys", "PrintDecal_keys", ink("Print_keys"), 0.0009);
decal("isense", "PrintDecal_isense", ink("Print_isense"), 0.0009);
decal("icons", "PrintDecal_icons", orangeM, 0.0017);

// ── the door: a ring in each finish's colour round a dark tinted window, the D-shaped handle on the right (the ring's inside cut
// by a vertical chord 184.6 mm right of the centre), the grey inner frame and the clear bowl behind ──
const door = group("Door", hingeX, cy, hingeZ);
const dc = group("DoorCentre", cx - hingeX, 0, zF - hingeZ);
{
  // the bevel grows the outline by 3 mm all round: the ring is drawn 3 mm in from its edges, so it comes out at the photo's sizes
  const bv = 0.003, gR = glassR + bv, chX = chordX + bv, ys0 = Math.sqrt(gR * gR - chX * chX);
  const ys = Math.sqrt(glassR * glassR - chordX * chordX);
  const ring = new THREE.Shape(); ring.absarc(0, 0, ringR - bv, 0, Math.PI * 2, false);
  const win = new THREE.Path(); win.absarc(0, 0, gR, Math.asin(ys0 / gR), Math.PI * 2 - Math.asin(ys0 / gR), false); win.lineTo(chX, ys0);
  ring.holes.push(win);
  // the ring stands 30 mm deep, its front edge rounded (photos: a soft edge round the window)
  dc.add(mesh("DoorRing", new THREE.ExtrudeGeometry(ring, { depth: 0.026, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 1, curveSegments: 40 }), ringM, 0, 0, bv));
  const hd = new THREE.Shape(); hd.moveTo(chordX + 0.002, -ys + 0.004); hd.absarc(0, 0, glassR - 0.0015, -Math.asin((ys - 0.004) / glassR), Math.asin((ys - 0.004) / glassR), false); hd.lineTo(chordX + 0.002, ys - 0.004);
  dc.add(mesh("DoorHandle", new THREE.ExtrudeGeometry(hd, { depth: 0.031, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1, curveSegments: 16 }), handleM, 0, 0, 0.004));
}
dc.add(lathe("DoorBackFrame", [[0.16, -0.006], [0.2, -0.003], [ringR - 0.004, 0.0035]], doorBack));
dc.add(lathe("DoorTint", [[glassR + 0.001, 0.028], [0.2, 0.031], [0.12, 0.035], [0.0, doorFront - 0.003]], tint));
dc.add(lathe("DoorBowl", [[0.162, 0.0055], [0.156, -0.02], [0.142, -0.045], [0.112, -0.065], [0.06, -0.078], [0.0, -0.08]], bowl).translateX(ox).translateY(oy));
dc.add(box("DoorHook", 0.012, 0.016, 0.022, hookM, L.latch.x - cx + 0.002, oy, -0.008));
door.add(dc);
root.add(door);

const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
fs.writeFileSync(new URL(`../entries/${ID}.gate.json`, import.meta.url), tidyJSON({ sticksOut: {
  "Door[A-Z]\\w*": "Godrej gives 596 x 554 x 840 mm (its pages for all three colours; Sangeetha's listing). The door's ring and window stand in front of the 554 mm cabinet, about 40 mm, as on the Eon Regalis, whose manual's dimension drawing (page 26) draws the 554 mm along the cabinet's side; the Cresta's photos show the same door depth.",
  "Cord|Plug|InletValve": "The mains cord, its plug and the inlet valve stand on the back, behind the 554 mm cabinet Godrej gives (Godrej's rear photo of this model).",
  "Knob\\w*": "The programme knob stands about 24 mm out of the panel (Godrej's close-ups), in front of the 554 mm cabinet Godrej gives.",
} }));
// Grain (BENCHMARK 10): the painted steel gets the gentle peel; none on the band (it carries the print), the door, glass or decals.
const grain = { dir: `${TEX}/grain`, materials: { Paint: { type: "peel_soft" }, SideL: { type: "peel_soft" }, SideR: { type: "peel_soft" } } };
const texs = {
  SideL: `${T}/side_mtbk.jpg`, SideR: `${T}/side_mtbk.jpg`, Back: `${T}/back_mtbk.jpg`, Drum: `${T}/drum.jpg`, DisplayGlass: `${T}/display.jpg`,
  PrintOrange: `${T}/icons_org.png`, KeyMarks: `${T}/keytops.png`,
};
for (const k of ["drawer", "prog", "keys", "isense"]) texs[`Print_${k}`] = `${T}/${DEC[k].file}`;
await exportGLB(root, clips, OUT, texs, grain);

// ── the colours as material variants (KHR_materials_variants), Metallic Black first: each finish its own paints, side and rear
// pictures and ink colour ──
{
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.readBinary(new Uint8Array(fs.readFileSync(OUT)));
  const ext = doc.createExtension(KHRMaterialsVariants);
  const vs = FINISHES.map((f) => ext.createVariant(f.name));
  const lin = (s) => { const c = hex(s); return [(c >> 16) & 255, (c >> 8) & 255, c & 255].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); };
  const texCache = new Map();
  const tex = (file) => {
    if (!texCache.has(file)) texCache.set(file, doc.createTexture(file.split("/").pop().replace(/\.\w+$/, "")).setImage(new Uint8Array(fs.readFileSync(file))).setMimeType(file.endsWith(".png") ? "image/png" : "image/jpeg"));
    return texCache.get(file);
  };
  const mats = doc.getRoot().listMaterials(), named = (n) => mats.find((m) => m.getName() === n);
  const inkTex = (file) => (m, f) => m.setBaseColorTexture(tex(`${T}/${f.c === "glwh" ? file.replace(".png", "_dk.png") : file}`));
  const factor = (key) => (m, f) => m.setBaseColorFactor([...lin(COL[f.c][key]), m.getBaseColorFactor()[3]]);
  const SET = {
    Paint: factor("front"), DrawerPaint: factor("drawer"), PanelPaint: factor("panel"), KnobCap: factor("panel"),
    DoorRing: factor("ring"), DoorHandle: factor("handle"),
    SideL: (m, f) => m.setBaseColorTexture(tex(`${T}/side_${f.c}.jpg`)),
    SideR: (m, f) => m.setBaseColorTexture(tex(`${T}/side_${f.c}.jpg`)),
    Back: (m, f) => m.setBaseColorTexture(tex(`${T}/back_${f.c}.jpg`)),
    // the ink is in the pictures (Apple's renderer ignores a factor on a picture): light for the dark colours, dark for the white
    KeyMarks: inkTex("keytops.png"), Print_drawer: inkTex(DEC.drawer.file), Print_prog: inkTex(DEC.prog.file), Print_keys: inkTex(DEC.keys.file), Print_isense: inkTex(DEC.isense.file),
  };
  const alt = {};
  for (const [name, set] of Object.entries(SET)) {
    const b = named(name);
    if (!b) throw new Error(`no material ${name}`);
    alt[name] = FINISHES.map((f, i) => {
      if (!i) { if (!["SideL", "SideR", "Back", "KeyMarks"].includes(name) && !name.startsWith("Print_")) set(b, f); return b; }
      const m = b.clone().setName(`${name}${f.name.replace(/\s+/g, "")}`);
      set(m, f);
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
