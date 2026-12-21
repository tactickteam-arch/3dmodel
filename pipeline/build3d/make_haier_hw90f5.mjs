// Haier HW90-IM14F5PBKU1, "F5 Series" 9 kg front-load washer, 1400 rpm, Black (Sangeetha listing 21270, item code HW90-IM14F5PBKU1).
// ESTIMATED LOOK (owner's estimating rule, 20 Dec 2026): Haier's page for the model (HW90-IM14F5BKU1) and Sangeetha's listing show
// Haier's renders of the sister 10 kg HW100-IM14F5BKU1 (every picture on the 9 kg page is a file of that name). The 9 kg is built
// from them: a black glass panel with the drawer's section at the left (Haier mark, STEAM and 525 DRUM badges, HaiSmart), the
// display with its eight picture keys, a raised steel dial with the 14 programmes round it; a recessed strip with the drawer's
// slot and the AI POWER INVERTER plate; a black door ring with tinted glass hinged on the left; the 525 mm drum; the round
// pump-filter cover; the side walls' pressed arches and the back, from the side and back renders.
// SIZE: Haier India's page and its shop give 600 W x 500 D x 850 H mm for this model and for the 10 kg, Sangeetha's listing 85 x 50 x 60 cm.
// That 500 is followed as the cabinet's depth, the door standing 20 mm in front of it (ESTIMATED from the side render). Haier's
// own side render of the body measures about 600 mm deep (643 px at 1.07 px per mm); the published figure is used as the rule says,
// so the side's pressed arches are squeezed 17% along the depth.
// The detergent drawer slides out (drawer_open.jpg: two compartments, the right one with a blue insert); its tray's depth is ESTIMATED.
// Every position comes from tex_haier_hw90f5.py (layout.json).
// usage: node make_haier_hw90f5.mjs <products.json> <tex dir> <out.glb>
import fs from "node:fs";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { THREE, mat, mesh, box, faced, group, lathe, frontWithHoles, flipV, inward, stateClips, exportGLB, productParts, saveZones, tidyJSON } from "./lib.mjs";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "haier-hw90-im14f5pbku1";
const T = `${TEX}/haier_hw90f5`;
const L = JSON.parse(fs.readFileSync(`${T}/layout.json`, "utf8"));

// ── size (metres) ──
const W = 0.600, H = 0.85;                                   // Haier: 600 x 500 x 850 mm (W x D x H)
const Dc = L.d_cab;                                           // the cabinet, 573 mm: the door stands 27 mm in front of it (ESTIMATED)
const zB = -Dc / 2, zF = zB + Dc, cz = (zF + zB) / 2;       // the cabinet's 500 mm centred; the door stands 20 mm further out in front
const feet = L.feet;                                          // 12 mm: ESTIMATED, the feet's height under the cabinet in the front photo
const panelBot = L.panel_bot, stripBot = L.strip_bot;         // the panel 771-850 mm, the recessed strip 737-771 mm (front photo)
const cx = L.door.x, cy = L.door.y, ringR = L.door.rim;       // door centre 450 mm up; its silver rim 268.7 mm (front photo)
// The door seat (this model's open-door photo open_front.jpg, and the closed front: seat edge 280 mm, rim 268.7 mm): the painted front ends at 280 mm
// from the door's centre, a steep wall to 273 mm, then a shallow dish to the gasket's lip at 202.5 mm. Radii measured +-3 mm;
// the depths (6 mm, 20 mm) ESTIMATED from the shading.
const seatR = 0.280, gasketR = 0.195;
const DISH = [[seatR, 0.0], [0.2765, -0.0035], [0.273, -0.006], [0.25, -0.009], [0.225, -0.0132], [0.205, -0.018], [gasketR, -0.02]];
const dishZ = (r) => { for (let i = 1; i < DISH.length; i++) if (r >= DISH[i][0]) { const [r0, z0] = DISH[i - 1], [r1, z1] = DISH[i]; return z1 + (z0 - z1) * (r - r1) / (r0 - r1); } return DISH[DISH.length - 1][1]; };
// The door stands 27 mm proud (ESTIMATED: Haier's F11 of the same door gives 593 mm, 620 mm with the door). It swings on the left
// about a pin 16 mm in from its rim's left edge and 14 mm in front of the body: where this model's open-door photo
// (open_front.jpg) puts its hinge-side edge, inside the cabinet's left edge with the door at 126 degrees (ESTIMATED).
const doorFront = 0.020, hingeX = cx - ringR + 0.016, hingeZ = zF + 0.014;
const flap = L.flap;

// ── materials ──
const front = mat("Front", 0xffffff, { rough: 0.45 });
const sideL = mat("SideL", 0xffffff, { rough: 0.48 });
const sideR = mat("SideR", 0xffffff, { rough: 0.48 });
const bodyDark = mat("BodyDark", 0x26272b, { rough: 0.48 });    // the paint, as the front photo shows it where it is evenly lit
const topM = mat("TopPlate", 0x1f2024, { rough: 0.55 });
const backM = mat("Back", 0xffffff, { rough: 0.7 });             // no photo of the back: the body's paint, plain
const panelM = mat("Panel", 0xffffff, { rough: 0.22 });         // the dark panel, a soft sheen in Haier's photos; the print is panel.jpg
const stripM = mat("Strip", 0xffffff, { rough: 0.45 });
const frameM = mat("PanelFrame", 0x3a3c41, { metal: 0.5, rough: 0.32 });   // the panel's edge, dark grey with a lit rim in the photos
const knobM = mat("Knob", 0xb4b8be, { metal: 0.9, rough: 0.28 });   // the dial's body, near black with a sheen (panel_angle.jpg)
const knobTop = mat("KnobTop", 0xffffff, { metal: 0.5, rough: 0.32 });
const trayM = mat("TrayWhite", 0xe9ecee, { rough: 0.5 });
const trayIn = mat("TrayInner", 0xd2d6da, { rough: 0.6 });
const insertM = mat("TraySoftenerInsert", 0x2f8fd8, { rough: 0.4 });             // its face, knob_top.jpg
const dark = mat("Dark", 0x0b0c0e, { rough: 0.8 });
const silver = mat("DoorRimBlack", 0x0e0f12, { metal: 0.2, rough: 0.2 });     // the door's silver rim, as this model's photos show it
const doorIn = mat("DoorInner", 0x0c0d0f, { metal: 0.2, rough: 0.28 });   // the black ring of the door, inside the glass (open-door photos)
const tint = mat("DoorTint", 0x121417, { metal: 0.1, rough: 0.04, opacity: 0.62, side: THREE.DoubleSide });   // the door's dark tinted glass, as this model's photos show it
const bowl = mat("GlassBowl", 0x30363c, { rough: 0.12, opacity: 0.12, side: THREE.DoubleSide });   // the clear inner layer
const hookM = mat("DoorHook", 0xb9bdc2, { metal: 0.9, rough: 0.3 });   // the latch: a short bright bar (open_front.jpg)
const gasket = mat("Gasket", 0x2b2d31, { rough: 0.85 });         // the gasket, dark grey in this model's open-door photos
const drum = mat("Drum", 0x8c9095, { metal: 0.9, rough: 0.24 });   // the drum reads dark in the photos (no light reaches it): a darker steel
const steel = mat("Steel", 0xc4c8cc, { metal: 1, rough: 0.18 });
const drumBack = mat("DrumBack", 0x4f5257, { metal: 0.9, rough: 0.24 });
const footM = mat("Foot", 0x2a2b2e, { rough: 0.6 });             // the feet are dark in the photos
const slotM = mat("LockSlotFace", 0x0d0e10, { rough: 0.7 });
const hingeM = mat("Hinge", 0x26282c, { metal: 0.4, rough: 0.45 });   // dark brackets in the open-door photos

const root = group("HaierHW90F5");
const cab = group("Cabinet");
root.add(cab);

// ── cabinet: the sides carry the pressed relief of Haier's 3/4 photos; the back is plain ──
// No two faces share a plane: the sides start 0.8 mm above the front's bottom edge and stop 1.5 mm under the top plate and
// 1.5 mm behind the front; the top sits 1.5 mm inside the sides and 3 mm behind the front; the panel stops 2.5 mm under the top.
const t = 0.012, sideY0 = feet + 0.0008, sideY1 = H - 0.0015, sideZ1 = zF - 0.0015;
const sideGeo = () => flipV(new THREE.BoxGeometry(t, sideY1 - sideY0, sideZ1 - zB));
cab.add(mesh("SideLeft", sideGeo(), [dark, sideL, bodyDark, bodyDark, bodyDark, bodyDark], -W / 2 + t / 2, (sideY0 + sideY1) / 2, (zB + sideZ1) / 2));
cab.add(mesh("SideRight", sideGeo(), [sideR, dark, bodyDark, bodyDark, bodyDark, bodyDark], W / 2 - t / 2, (sideY0 + sideY1) / 2, (zB + sideZ1) / 2));
// the top plate; its front edge, above the panel, is the panel frame's top rim
cab.add(faced("Top", W - 0.003, 0.014, Dc - 0.0045, [topM, topM, topM, dark, frameM, topM], 0, H - 0.007, cz - 0.00075));   // 1.5 mm inside the back too
cab.add(box("Base", W - 2 * t - 0.001, t, (zF - 0.0105) - (zB + 0.0045), dark, 0, feet + 0.0015 + t / 2, ((zF - 0.0105) + (zB + 0.0045)) / 2));   // between the front and the back panel
const backH = H - 0.014 - feet - 0.002;
cab.add(mesh("BackPanel", new THREE.BoxGeometry(W - 2 * t - 0.001, backH, 0.004), [dark, dark, dark, dark, dark, backM], 0, feet + 0.001 + backH / 2, zB + 0.002));
{ // four round feet, 36 mm across, centred 270 mm either side (front photo); 40 mm from the front and back (ESTIMATED)
  const g = new THREE.CylinderGeometry(0.018, 0.018, feet, 20);
  for (const [fx, fz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) cab.add(mesh("Foot", g, footM, fx * 0.2695, feet / 2, cz + fz * (Dc / 2 - 0.04)));
}

// ── the front below the strip: Haier's own paint (front.jpg) with the door seat cut out, 10 mm deep so its top edge is the
// strip recess's floor ──
const mainFront = frontWithHoles("FrontMain", W - 0.003, stripBot - feet, [{ x: cx, y: cy - feet, r: seatR }], front, 0.010);   // 1.5 mm inside the sides' faces
mainFront.position.set(0, feet, zF - 0.010);
cab.add(mainFront);
{ // the seat's wall and dish, mapped like the front so the paint runs on without a seam
  const m = lathe("DoorSeat", DISH, front);
  const pos = m.geometry.attributes.position, uv = m.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + cx + W / 2) / W, 1 - (pos.getY(i) + cy - feet) / (stripBot - feet));
  m.position.set(cx, cy, zF);
  cab.add(m);
}
{ // the door lock's slot in the dish at the right, 224 mm from the door's centre, 13 x 9 mm (open-door photos; ESTIMATED +-3 mm)
  const r = 0.224;
  const s = faced("LockSlot", 0.009, 0.013, 0.002, [dark, dark, dark, dark, slotM, dark], cx + r, cy, zF + dishZ(r) + 0.0006);
  s.rotation.y = -Math.atan2(dishZ(r + 0.01) - dishZ(r - 0.01), 0.02);
  cab.add(s);
}
// the two hinge arms that come out of the dish at the left and reach the door's edge (open34.jpg): 201 mm left of the door's
// centre, 78 mm above and 124 mm below it; 18 mm tall (ESTIMATED). Hidden behind the door's black ring when it is shut.
for (const dy of [0.078, -0.124]) {
  const x0 = cx - 0.201, x1 = cx - Math.sqrt(0.262 ** 2 - dy ** 2), z0 = dishZ(Math.hypot(0.201, dy)) - 0.004;
  cab.add(box("HingeArm", x0 - x1, 0.018, 0.0008 - z0, hingeM, (x0 + x1) / 2, cy + dy, zF + (z0 + 0.0008) / 2));
}

// ── the glass touch panel: Haier's print set again sharp (panel.jpg), with a notch for the drawer's glass at the left ──
const g0 = 0.0008;                                            // the gap round the drawer
const dr = { x0: L.drawer[0] + 0.0003, x1: L.drawer[1] - 0.0003, y0: panelBot + 0.0005, y1: L.glass[3] };   // the drawer's glass face
const lip = { x0: L.lip[0], x1: L.lip[1], y0: stripBot + 0.0005, y1: panelBot - 0.0005 };          // its ribbed grip under it
{
  const xl = -W / 2 + 0.002, xr = W / 2 - 0.002, yt = H - 0.003, nx0 = dr.x0 - g0, nx1 = dr.x1 + g0, ny1 = dr.y1 + g0;
  const s = new THREE.Shape([[xl, panelBot], [nx0, panelBot], [nx0, ny1], [nx1, ny1], [nx1, panelBot], [xr, panelBot], [xr, yt], [xl, yt]].map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false });
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + W / 2) / W, (H - pos.getY(i)) / (H - panelBot));
  cab.add(mesh("ControlPanel", g, [panelM, frameM], 0, 0, zF - 0.02));
}
// the strip under the panel, 8 mm back (ESTIMATED from the 3/4 photos): left and right of the drawer's grip, its face strip.jpg
const stripFace = (name, x0, x1, y0, y1, z, depth, m = stripM) => {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, depth), uv = g.attributes.uv;
  for (let i = 16; i < 20; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, (x0 + u * (x1 - x0) + W / 2) / W, (panelBot - (y0 + v * (y1 - y0))) / (panelBot - stripBot));
  }
  return mesh(name, g, [bodyDark, bodyDark, bodyDark, bodyDark, m, bodyDark], (x0 + x1) / 2, (y0 + y1) / 2, z - depth / 2);
};
cab.add(stripFace("StripLeft", -W / 2 + 0.0015, lip.x0 - g0, stripBot, panelBot, zF - 0.008, 0.004));
cab.add(stripFace("StripRight", L.drawer[1] + g0, W / 2 - 0.0015, stripBot, panelBot, zF - 0.008, 0.004));
// the DIRECT MOTION plate, standing 4 mm out of the strip (its outline from the panel photo; the height ESTIMATED)
cab.add(stripFace("VentPlate", L.plate[0], L.plate[2], L.plate[1], L.plate[3], zF - 0.004, 0.006));
// the dark bay behind the drawer's face (its tray is drawer_open.jpg's); shallow, closing the gaps round it
const bay = { x0: dr.x0 - g0 + 0.0005, x1: dr.x1 + g0 - 0.0005, y0: stripBot + 0.0008, y1: dr.y1 + g0 - 0.0005 };
cab.add(mesh("DrawerBay", inward(new THREE.BoxGeometry(bay.x1 - bay.x0, bay.y1 - bay.y0, 0.27)), dark, (bay.x0 + bay.x1) / 2, (bay.y0 + bay.y1) / 2, zF - 0.0105 - 0.135));

// the drawer's face (the left section of the panel, Haier's mark and badges in the print) and its ribbed grip in the strip
const dX = (dr.x0 + dr.x1) / 2, dY = 0.791;
const drawer = group("Drawer", dX, dY, zF);
{
  const g = new THREE.BoxGeometry(dr.x1 - dr.x0, dr.y1 - dr.y0, 0.02), uv = g.attributes.uv;
  for (let i = 16; i < 20; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, (dr.x0 + u * (dr.x1 - dr.x0) + W / 2) / W, (H - (dr.y0 + v * (dr.y1 - dr.y0))) / (H - panelBot));
  }
  drawer.add(mesh("DrawerFace", g, [frameM, frameM, frameM, frameM, panelM, dark], 0, (dr.y0 + dr.y1) / 2 - dY, -0.0103));
  const grip = stripFace("DrawerGrip", lip.x0, lip.x1, lip.y0, lip.y1, -0.0075, 0.012);
  grip.position.x -= dX; grip.position.y -= dY;
  drawer.add(grip);
  // the tray behind the face (drawer_open.jpg): a big open compartment at the left, a narrower one at the right with the blue
  // softener insert standing in its back half; sizes ESTIMATED from the close-up
  const tw = dr.x1 - dr.x0 - 0.03, th = 0.07, tl = 0.2, z1 = -0.02 - tl, zc = -0.02 - tl / 2, wt = 0.0025, y0 = -0.004;
  const split = -tw / 2 + tw * 0.62;
  drawer.add(box("TrayFloor", tw, wt, tl, trayIn, 0, y0 - th / 2 + wt / 2, zc));
  drawer.add(box("TrayWallL", wt, th, tl, trayM, -tw / 2 + wt / 2, y0, zc));
  drawer.add(box("TrayWallR", wt, th, tl, trayM, tw / 2 - wt / 2, y0, zc));
  drawer.add(box("TrayWallBack", tw, th, wt, trayM, 0, y0, z1 + wt / 2));
  drawer.add(box("TrayWallFront", tw, th * 0.78, wt, trayM, 0, y0 - th * 0.09, -0.0205 - wt / 2));
  drawer.add(box("TrayDivider", wt, th * 0.9, tl, trayM, split, y0 - th * 0.05, zc));
  drawer.add(box("SoftenerInsert", tw - (split - (-tw / 2)) - 2 * wt - 0.012, th * 0.8, tl * 0.55, insertM, (split + tw / 2) / 2, y0 - th * 0.1, z1 + wt + tl * 0.55 / 2 + 0.004));
}
cab.add(drawer);
// the dial: a raised round knob, 56.8 mm across (the panel photo), standing 12 mm proud (ESTIMATED from the angled close-up,
// panel_angle.jpg), its edge rounded; its face carries the four-diamond mark (knob_top.jpg)
{
  const r = L.knob.r, h = 0.012;
  cab.add(lathe("KnobBody", [[r - 0.0006, 0], [r, 0.0008], [r, h - 0.0015], [r - 0.0015, h]], knobM, 64).translateX(L.knob.x).translateY(L.knob.y).translateZ(zF));
  const cap = mesh("KnobFace", new THREE.CircleGeometry(r - 0.0015, 64), knobTop, L.knob.x, L.knob.y, zF + h);
  cab.add(cap);
}
// the print sharp: the panel's and the strip's print drawn again at 12 px per mm (the texture script's --hi) and cut into
// pieces (decals.json: the drawer's section, the display with the programme pictures, the keys, the DIRECT MOTION plate), each on a
// plane 0.9 mm in front of its face over the same rectangle of that face's UVs, so it lands exactly on panel.jpg's or
// strip.jpg's own print
const printTex = {};
for (const [key, d] of Object.entries(JSON.parse(fs.readFileSync(`${T}/decals.json`, "utf8")))) {
  const [u0, v0, u1, v1] = d.rect;
  const x0 = -W / 2 + u0 * W, x1 = -W / 2 + u1 * W;
  const [top, span] = d.face === "plate" ? [panelBot, panelBot - stripBot] : [H, H - panelBot];
  const y1 = top - v0 * span, y0 = top - v1 * span;
  // faces: the panel's glass at zF, the plate's at zF - 4 mm, the drawer's glass 0.3 mm behind the drawer's origin (zF)
  const [parent, ox, oy, z] = d.face === "drawer" ? [drawer, dX, dY, -0.0003 + 0.0025] : [cab, 0, 0, (d.face === "plate" ? zF - 0.004 : zF) + 0.0009];
  const m = mat(`Print_${key}`, 0xffffff, { rough: d.face === "plate" ? 0.45 : 0.22 });   // as the face under it (Strip, Panel)
  parent.add(mesh(`PrintDecal_${key}`, flipV(new THREE.PlaneGeometry(x1 - x0, y1 - y0)), m, (x0 + x1) / 2 - ox, (y0 + y1) / 2 - oy, z));
  printTex[`Print_${key}`] = `${T}/${d.file}`;
}

// ── the gasket and the 525 mm Super Drum ──
// the gasket: its lip over the dish's inner edge, a fold, then back to the drum (open-door photos)
const gasketRing = lathe("GasketRing", [[gasketR + 0.003, -0.0215], [gasketR, -0.0185], [0.197, -0.0175], [0.191, -0.022], [0.19, -0.03], [0.194, -0.04], [0.19, -0.05], [0.186, -0.062], [0.184, -0.075]], gasket);
gasketRing.position.set(cx, cy, zF);
cab.add(gasketRing);
// "SUPERDRUM-525" (the feature image on Sangeetha's listing of this model): 262.5 mm radius, VERIFIED; its depth ESTIMATED
const drumR = 0.2625, drumDepth = 0.35, drumZ = zF - 0.087 - drumDepth / 2;
{
  const g = inward(new THREE.CylinderGeometry(drumR, drumR, drumDepth, 72, 1, true));
  g.rotateX(Math.PI / 2);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 17, 1 - uv.getY(i));    // drum.jpg: a 96 mm strip, 17 round the drum
  cab.add(mesh("DrumShell", g, drum, cx, cy, drumZ));
}
cab.add(mesh("DrumBack", new THREE.CircleGeometry(drumR, 64), drumBack, cx, cy, drumZ - drumDepth / 2 + 0.002));
cab.add(lathe("DrumLip", [[drumR, 0], [0.184, 0.012]], steel).translateX(cx).translateY(cy).translateZ(drumZ + drumDepth / 2));
// three broad lifters along the wall and up the back to the hub, a Y with one arm straight up (open_front.jpg)
for (let i = 0; i < 3; i++) {
  const a = Math.PI / 2 + (i / 3) * Math.PI * 2;
  const lifter = mesh(`Lifter${i}`, new RoundedBoxGeometry(0.07, 0.04, drumDepth - 0.03, 2, 0.014), steel, cx + Math.cos(a) * (drumR - 0.016), cy + Math.sin(a) * (drumR - 0.016), drumZ + 0.01);
  lifter.rotation.z = a + Math.PI / 2;
  cab.add(lifter);
  const arm = mesh(`DrumArm${i}`, new RoundedBoxGeometry(0.06, drumR - 0.05, 0.03, 2, 0.012), steel, cx + Math.cos(a) * (drumR / 2 + 0.01), cy + Math.sin(a) * (drumR / 2 + 0.01), drumZ - drumDepth / 2 + 0.012);
  arm.rotation.z = a - Math.PI / 2;
  cab.add(arm);
}
cab.add(mesh("DrumHub", new THREE.CylinderGeometry(0.036, 0.04, 0.03, 40), drumBack, cx, cy, drumZ - drumDepth / 2 + 0.016).rotateX(Math.PI / 2));

// ── the pump-filter cover, bottom right: a round cover just proud of the front, its finger notch at the top in the front's
// print (front.jpg). Haier shows it shut only, so it does not open. ──
{
  const r = flap.r;
  const m = lathe("FlapDisc", [[r, -0.0005], [r, 0.0006], [r - 0.0012, 0.0011], [0, 0.0011]], front, 64);
  const pos = m.geometry.attributes.position, uv = m.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + flap.x + W / 2) / W, 1 - (pos.getY(i) + flap.y - feet) / (stripBot - feet));
  m.position.set(flap.x, flap.y, zF);
  cab.add(m);
}

// ── the door: hinged on the left; a silver rim, a dark tinted outer glass over a black ring, and a clear inner bowl ──
// Radii from the front photo: rim 261.5-267.7 mm; the black ring's inner edge 190 mm (open34.jpg). Profiles from the body front.
const door = group("Door", hingeX, cy, hingeZ);
const dc = group("DoorCentre", cx - hingeX, 0, zF - hingeZ);
// the black ring meets the rim where the rim starts (0.262, 0.002), so no slit opens between them at the back
dc.add(lathe("DoorInner", [[0.262, 0.009], [0.19, 0.009], [0.19, 0.003], [0.262, 0.002]], doorIn));
dc.add(lathe("DoorRim", [[0.262, 0.002], [ringR, 0.0035], [ringR, 0.012], [0.2655, 0.0175], [0.2615, 0.0185]], silver));
dc.add(lathe("DoorTint", [[0.2615, 0.0185], [0.24, 0.0188], [0.2, 0.0192], [0.12, 0.0197], [0.0, doorFront]], tint));
dc.add(lathe("DoorBowl", [[0.19, 0.003], [0.182, -0.02], [0.165, -0.05], [0.13, -0.075], [0.07, -0.088], [0.0, -0.09]], bowl));
// the latch on the door's black ring at its free side, which goes into the lock slot, between two round black studs
// (open_front.jpg: a short bright bar 212-224 mm from the centre; its size ESTIMATED)
dc.add(box("DoorHook", 0.012, 0.005, 0.016, hookM, 0.22, 0, -0.005));
for (const dy of [0.02, -0.02]) dc.add(mesh("DoorStud", new THREE.CylinderGeometry(0.005, 0.005, 0.004, 16), doorIn, 0.22, dy, 0.001).rotateX(Math.PI / 2));
door.add(dc);
root.add(door);

const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
// The door stands 20 mm in front of the published 500 mm cabinet: the gate's sticksOut note says so
fs.writeFileSync(new URL(`../entries/${ID}.gate.json`, import.meta.url), JSON.stringify({ sticksOut: { "Door[A-Z]\\w*": "Haier's page and shop give 600 x 500 x 850 mm (W x D x H) for this model and for the 10 kg F5, Sangeetha's listing 85 x 50 x 60 cm; that 500 is the cabinet's depth. The door's ring and glass stand about 20 mm in front of it (ESTIMATED from Haier's side render of the F5: 22 px at 1.07 px per mm).", "Knob[A-Z]\\w*": "The dial stands about 12 mm out of the panel (Haier's angled close-up of the F5 panel shows it raised; the height ESTIMATED), in front of the 500 mm cabinet." } }, null, 2) + "\n");
// Grain (BENCHMARK.md section 10). Haier names the colour "Black"; its photos show a smooth painted cabinet, so the painted faces get the gentle peel. No grain on the glass panel and the strip, which carry the print,
// nor on the silver rim, the glass, the drum or the tray.
const grain = { dir: `${TEX}/grain`, materials: {
  Front: { type: "peel_soft" }, SideL: { type: "peel_soft" }, SideR: { type: "peel_soft" }, BodyDark: { type: "peel_soft" },
  TopPlate: { type: "peel_soft" },
} };
await exportGLB(root, clips, OUT, {
  Front: `${T}/front.jpg`, SideL: `${T}/side_l.jpg`, SideR: `${T}/side_r.jpg`, Panel: `${T}/panel.jpg`, Strip: `${T}/strip.jpg`, Drum: `${T}/drum.jpg`, KnobTop: `${T}/knob_top.jpg`, Back: `${T}/back.jpg`, ...printTex,
}, grain);
