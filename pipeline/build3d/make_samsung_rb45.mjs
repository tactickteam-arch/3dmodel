// Samsung RB45DG6005B1TL, 458 L bottom-mount refrigerator with Bespoke AI, Black DOI. An earlier product list called it "415 L";
// Samsung India's page for this exact code sells it as 458 L (freezer 168 L, fridge 290 L), and that is what is built (NOTES.md).
// Built to Samsung India's published size for this code, 759 W x 1780 H x 711 D mm (the page's "75.90 cm x 1.78 m x 71.10 cm",
// the manual's table RB45**), and to Samsung's photos of it: fridge on top (290 L), freezer below (168 L), both doors hinged on
// the right (the fridge to 115 degrees, the freezer to 120: the manual's clearance table), a flat dark front with the SAMSUNG
// wordmark near the top of the fridge door and the model's own BEE label at the top right of it.
// Inside, as the open-door photos and the manual's "Refrigerator at a glance" show them: in the fridge two tempered-glass
// shelves, the Fresh Box (a vegetable drawer with a clear lid that carries food) and five pockets on the door (two staggered
// pairs and a wide one at the bottom); in the freezer a fixed shelf with the Twist Ice Maker at its left, and two drawers.
// The manual says the shelves lift out and the drawers slide out, so the fridge's shelves and Fresh Box are one part
// (FridgeTrays), and each freezer drawer is its own (the parts limit of 5 leaves the ice tray fixed). Stocked for a south Indian
// kitchen (stock_lg.mjs, fit: true).
// usage: node make_samsung_rb45.mjs <entry .json, never products.json> <tex dir> <out.glb>
import fs from "node:fs";
import { LGStock } from "./stock_lg.mjs";
import { THREE, mat, mesh, box, faced, group, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "samsung-rb45dg6005b1tl";
const T = `${TEX}/samsung_rb45`;

// ── size (metres) ──
const W = 0.759, H = 1.78, D = 0.711;                  // Samsung India: 75.90 cm x 1.78 m x 71.10 cm
const doorT = 0.05, Dc = D - doorT;                    // door thickness: the RT45's (ESTIMATED; Samsung's depth without door is 626 mm)
const zBack = -D / 2, zFront = zBack + Dc;
const wall = 0.03, feet = 0.033, floorTop = 0.08;
// on Samsung's straight-on front (0.659 px per mm, top row 240, floor row 1413 under the feet): the freezer door from 50 mm up
// (row 1380) to 761 mm, a 12 mm gap with a bright trim line, the fridge door from 773 mm to the top (ESTIMATED, NOTES.md)
const doorBottom = 0.05, fzDoorTop = 0.761, frDoorBottom = 0.773;
const freezerH = fzDoorTop - doorBottom, fridgeH = H - frDoorBottom;
const yDiv = (fzDoorTop + frDoorBottom) / 2;
// heights inside, ESTIMATED from the empty open-door photo (g_open_frz_550420431: the cabinet's front plane 0.666 px per mm,
// top row 254, feet row 1420): the freezer's ceiling 755 mm, the mullion up to 843, the shelves' tops 1500 / 1220, the Fresh
// Box 847-1044 (its lid carries food), the freezer's fixed shelf 515, its drawers 310-490 and 95-285 (NOTES.md)
const fzCeil = 0.755, frFloor = 0.843;
const s1 = 1.50, s2 = 1.22, fbLid = 1.044, fbBottom = 0.847, fbTop = 1.040;
const shelfFz = 0.515;                                         // the freezer's fixed shelf (under the ice maker)
const D1 = { top: 0.49, bottom: 0.30 }, D2 = { top: 0.285, bottom: 0.095 };
// the five door pockets, ESTIMATED on the open-door photo as fractions of the fridge door's height (1007 mm): two staggered pairs
// and a wide one under them, their floors lifted 30-60 mm from the photo's reading so the stock's 311 mm bottles and 133 mm
// pouches clear the pocket above (the photo's juice bottles are 250 mm). x0..x1 across the door from its free edge (0) to the hinge edge (1)
const pw = W - 0.002, bw = pw - 0.13;
const linerFace = 0.016;                                      // the door liner's face, behind the door's back edge
const BINS = [
  { f: 0.28, h: 0.11, d: 0.10, x0: 0.03, x1: pw - 0.03, key: "wide" },                    // the wide bottle pocket (ESTIMATED: its floor reads 0.28-0.29 m on the open-door photo; was 0.22 until 22 Dec 2026, which put it through the Fresh Box's lid)
  { f: 0.61, h: 0.09, d: 0.085, x0: 0.02, x1: 0.395, key: "jar" },                         // second row, free-edge side (jars); 10 mm higher on 22 Dec 2026 so the 311 mm bottles under it keep their clearance
  { f: 0.55, h: 0.09, d: 0.06, x0: 0.405, x1: pw - 0.02, key: "r2" },                      // second row, hinge side, a little lower
  { f: 0.76, h: 0.08, d: 0.06, x0: 0.02, x1: 0.395, key: "l1" },                           // top row, free-edge side
  { f: 0.79, h: 0.08, d: 0.06, x0: 0.405, x1: pw - 0.02, key: "r1" },                      // top row, hinge side, a little higher
];
const reach = Math.max(...BINS.map((b) => b.d)) + linerFace;
const frontFridge = zFront - reach - 0.01;                    // shelves, the Fresh Box and its lid
const frontFreezer = zFront - 0.03;                           // the freezer's shelf and drawers (the door's liner has no pockets)

// ── materials ──
const flipV = (geo) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); return geo; };
const body = mat("Body", 0x4d4f53, { metal: 0.22, rough: 0.5 });
const topSkin = mat("TopSkin", 0x4a4c50, { metal: 0.1, rough: 0.75 });   // the top: painted like the sides (ESTIMATED, no photo shows it)
// Black DOI: a smooth dark film: no normal map, no clear coat, roughness 0.75 (the brief's dark-colour recipe, as the RT80's)
const freezerFront = mat("FreezerFront", 0xffffff, { metal: 0.15, rough: 0.75 });
const fridgeFront = mat("FridgeFront", 0xffffff, { metal: 0.15, rough: 0.75 });
const doorEdge = mat("DoorEdge", 0x45474b, { metal: 0.3, rough: 0.45 });     // the doors' edges: dark grey on the 3/4 views
const markM = mat("SamsungMark", 0xffffff, { rough: 0.5, opacity: 0.999 });
const recess = mat("Recess", 0x0c0d0f, { rough: 0.6 });
const liner = mat("Liner", 0xdfe2e5, { rough: 0.72, emissive: 0x7d8186, emissiveIntensity: 0.55 });
const glass = mat("Glass", 0xcfe3ea, { rough: 0.05, opacity: 0.45 });
const binMat = mat("Bin", 0xcfe0ea, { rough: 0.15, opacity: 0.62 });
const frosted = mat("Frosted", 0xe6edf1, { rough: 0.45, opacity: 0.78 });
const gasket = mat("Gasket", 0xb8bcc0, { rough: 0.85 });
const light = mat("Light", 0xffffff, { emissive: 0xf4f8ff, emissiveIntensity: 1.4 });
const backPrint = mat("BackFridge", 0xffffff, { rough: 0.7, opacity: 0.999 });
const freshPrint = mat("FreshBoxPrint", 0xffffff, { rough: 0.5, opacity: 0.999 });
const railGrey = mat("Rail", 0xdfe2e6, { rough: 0.5 });
const clearLite = mat("ClearLight", 0xdfe7ee, { rough: 0.12, opacity: 0.3, side: THREE.DoubleSide });
const iceWhite = mat("IceMakerWhite", 0xf1f3f5, { rough: 0.45 });
const iceGrip = mat("IceGrip", 0xe4e7ea, { rough: 0.4 });
const white = mat("DrawerWhite", 0xf3f4f6, { rough: 0.45 });
const back = mat("Back", 0x96999d, { metal: 0.3, rough: 0.7 });
const foot = mat("Foot", 0x141518, { rough: 0.7 });
const plinthM = mat("Plinth", 0xb4b7bb, { metal: 0.5, rough: 0.5 });
const sidePaint = mat("SidePaint", 0xffffff, { metal: 0.3, rough: 0.5 });
const ventMat = mat("SideVent", 0x2a2c30, { metal: 0.2, rough: 0.6 });
const rearMat = mat("Rear", 0xffffff, { metal: 0.35, rough: 0.55 });
const bayMat = mat("Bay", 0xffffff, { rough: 0.7 });
const bayDark = mat("BayDark", 0x0f1012, { rough: 0.85 });
const cordMat = mat("Cord", 0x3d4044, { rough: 0.6 });
const plugMat = mat("Plug", 0x2f3135, { rough: 0.5 });
const pinMat = mat("Pin", 0xb7bbc0, { metal: 0.9, rough: 0.3 });
const silver = mat("Silver", 0xc9ccd0, { metal: 0.9, rough: 0.25 });

// rear: the cord path and bay position are read off Samsung's rear photo by tex_samsung_rb45.py
const rp = JSON.parse(fs.readFileSync(`${T}/cord_path.json`, "utf8"));
const bayTop = rp.bay_top, bayD = 0.15;       // the compressor bay opens at the rear, up to 231 mm; its depth is ESTIMATED (the RT45's, a little less)

const root = group("SamsungRB45");
const cab = group("Cabinet");
root.add(cab);

// ── cabinet: dark painted metal outside, white inside ──
const shellH = H - feet, shellMid = feet + shellH / 2, zMid = zBack + Dc / 2;
cab.add(faced("SideLeft", wall, shellH, Dc, [liner, sidePaint, topSkin, body, body, body], -W / 2 + wall / 2, shellMid, zMid));
cab.add(faced("SideRight", wall, shellH, Dc, [sidePaint, liner, topSkin, body, body, body], W / 2 - wall / 2, shellMid, zMid));
cab.add(faced("Top", W - 2 * wall, wall, Dc, [body, body, topSkin, liner, body, body], 0, H - wall / 2, zMid));
cab.add(faced("Base", W - 2 * wall, floorTop - feet, Dc, [body, body, liner, body, body, body], 0, feet + (floorTop - feet) / 2, zMid));
const wallH = H - wall - bayTop;
cab.add(faced("BackWall", W - 2 * wall, wallH, wall, [liner, liner, liner, liner, liner, back], 0, bayTop + wallH / 2, zBack + 0.004 + wall / 2));
// outer back: Samsung's grey dimpled panel above the compressor bay (flush with the 711 mm depth)
const rearH = H - bayTop;
// 3.2 mm narrower and 1.6 mm shorter: the exporter moves overlapping surfaces 0.8 mm apart, and this keeps the model at the published 759 x 1780 mm
cab.add(mesh("RearPanel", flipV(new THREE.BoxGeometry(W - 0.0032, rearH - 0.0032, 0.004)), [back, back, back, back, back, rearMat], 0, bayTop + rearH / 2, zBack + 0.002));
// the open compressor bay below it: dark walls, ceiling and floor, and the photographed machinery on its back wall
const bayH = bayTop - floorTop, bayW = W - 2 * wall;
cab.add(faced("BayCeiling", bayW, 0.01, bayD, [bayDark, bayDark, liner, bayDark, bayDark, bayDark], 0, bayTop + 0.005, zBack + bayD / 2));
cab.add(box("BayFloor", bayW, 0.004, bayD, bayDark, 0, floorTop + 0.002, zBack + bayD / 2));
cab.add(box("BaySideL", 0.004, bayH - 0.0012, bayD, bayDark, -bayW / 2 + 0.002, floorTop + (bayH - 0.0012) / 2, zBack + bayD / 2));
cab.add(box("BaySideR", 0.004, bayH - 0.0012, bayD, bayDark, bayW / 2 - 0.002, floorTop + (bayH - 0.0012) / 2, zBack + bayD / 2));
cab.add(mesh("BayBack", flipV(new THREE.BoxGeometry(bayW, bayH, 0.012)), [liner, liner, liner, liner, liner, bayMat], 0, floorTop + bayH / 2, zBack + bayD + 0.006));
{ // power cord down the back to its plug (cord 7 mm: 5 px at 0.73 px per mm on the rear photo; plug 45 x 42 x 20 mm, ESTIMATED
  // from the photo's round 41 mm plug with its strain relief)
  // The rear photo shows the plug clipped to the back just above the compressor bay. Clipped there it stands proud of the back
  // and shows past the back edge from either side at eye level, which the brief rules out (cords and plugs never visible from
  // the front, 3/4 or side), so the plug hangs 35 mm down inside the open bay instead, its pins short of the back's plane, and
  // the cord follows the photo's route to the bay's top edge, then turns in to the plug
  const [px] = rp.plug, py = bayTop - 0.035, plugIn = 0.045;
  const last = rp.cord[rp.cord.length - 1];
  const pts = [...rp.cord.map(([x, y]) => new THREE.Vector3(x, y, zBack - 0.004)),
    new THREE.Vector3(last[0] + 0.008, bayTop - 0.007, zBack - 0.006),
    new THREE.Vector3(px - 0.004, bayTop - 0.012, zBack + 0.02),
    new THREE.Vector3(px, py + 0.024, zBack + plugIn - 0.012)];
  cab.add(mesh("PowerCord", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 140, rp.cord_d / 2, 6, false), cordMat));
  const sh = new THREE.Shape(), w = 0.045, h = 0.042, r = 0.012;
  sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - r, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  sh.lineTo(w / 2, h / 2 - r); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); sh.lineTo(-w / 2 + r, h / 2);
  sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); sh.lineTo(-w / 2, -h / 2 + r); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const plug = mesh("Plug", new THREE.ExtrudeGeometry(sh, { depth: 0.016, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2, curveSegments: 8 }), plugMat, px, py, zBack - 0.004 + plugIn);
  plug.rotation.y = Math.PI;
  cab.add(plug);
  for (const [dx, dy] of [[0, 0.0105], [-0.0095, -0.0065], [0.0095, -0.0065]]) {
    const pin = mesh("PlugPin", new THREE.CylinderGeometry(0.0026, 0.0026, 0.016, 10), pinMat, px + dx, py + dy, zBack - 0.004 + plugIn - 0.016 - 0.008);
    pin.rotation.x = Math.PI / 2; cab.add(pin);
  }
}
{ // the louvred vent low on the left side at the back (Samsung's side view: a 143 mm square plate, 45 mm in from the back and
  // 45 mm above the base, with 12 slats; ESTIMATED off the photo at 0.69 px per mm)
  // a thin plate 0.6 mm proud of the side with its slots 0.8 mm proud of that, so the body stays within the published 759 mm
  const vz0 = zBack + 0.045, vz1 = vz0 + 0.143, vy0 = 0.078, vy1 = 0.221, x = -W / 2 - 0.0003;
  cab.add(box("SideVentFrame", 0.0006, vy1 - vy0, vz1 - vz0, ventMat, x, (vy0 + vy1) / 2, (vz0 + vz1) / 2));
  for (let i = 0; i < 12; i++) {
    const y = vy0 + 0.014 + i * ((vy1 - vy0 - 0.028) / 11);
    cab.add(box("SideVentSlat", 0.0008, 0.0032, vz1 - vz0 - 0.03, recess, x - 0.0007, y, (vz0 + vz1) / 2));
  }
}
// the mullion between the freezer's ceiling and the fridge's floor
cab.add(box("Divider", W - 2 * wall, frFloor - fzCeil, Dc - wall, liner, 0, (fzCeil + frFloor) / 2, zMid + wall / 2));
// the middle hinge sits in the gap between the doors
cab.add(box("CenterHinge", 0.07, frDoorBottom - fzDoorTop - 0.001, 0.034, silver, W / 2 - 0.05, yDiv, zFront + 0.004));
cab.add(box("DividerTrim", W - 2 * wall, 0.008, 0.004, recess, 0, yDiv, zFront - 0.001));   // the gap between the doors reads dark on Samsung's front
cab.add(box("Plinth", W - 0.03, doorBottom - feet - 0.002, 0.012, plinthM, 0, feet + (doorBottom - feet) / 2, zFront - 0.008));   // the silver strip under the doors
for (const [fx, fz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
  cab.add(mesh("Foot", new THREE.CylinderGeometry(0.017, 0.019, feet, 20), foot, fx * (W / 2 - 0.045), feet / 2, zMid + fz * (Dc / 2 - 0.035)));
}

// ── inside ──
const inW = W - 2 * wall - 0.006;                          // between the side ribs
const xIn = W / 2 - wall;                                  // the inner side walls
const zIn = zBack + 0.004 + wall;                          // the inner face of the back wall
const zDuct = zIn + 0.004;                                 // the front of the flat back-wall print
// ribs on the side walls that the shelves rest on (fixed: they stay when the trays come out)
const rails = (name, yTop, z0, z1, m = railGrey) => { for (const sx of [-1, 1]) cab.add(box(name, 0.012, 0.03, z1 - z0, m, sx * (inW / 2 - 0.004 + 0.002), yTop - 0.015, (z0 + z1) / 2)); };
cab.add(box("FridgeLed", 0.2, 0.008, 0.05, light, 0, H - wall - 0.004, zIn + 0.22));
// the print on the fridge's back wall: "All-Around Cooling", vents and the small square grille (a flat decal)
cab.add(mesh("FridgeBackPrint", flipV(new THREE.PlaneGeometry(0.30, 0.45)), backPrint, 0, 1.415, zIn + 0.0008));

// the parts that come out (FridgeTrays): two glass shelves, the Fresh Box and its lid, with their food
const trays = group("FridgeTrays");
cab.add(trays);
function glassShelf(name, yTop, z0) {                    // a tempered-glass shelf with its thin white front rim
  const z1 = frontFridge, w = inW - 0.014;
  trays.add(box(name, w, 0.006, z1 - 0.009 - z0, glass, 0, yTop - 0.003, (z0 + z1 - 0.009) / 2));
  trays.add(box(name + "Rim", w, 0.012, 0.009, frosted, 0, yTop - 0.004, z1 - 0.0045));
  rails(name + "Rail", yTop - 0.006, zIn, z1 - 0.01);
}
glassShelf("Shelf1", s1, zDuct + 0.002);
glassShelf("Shelf2", s2, zDuct + 0.002);
{ // the Fresh Box's clear lid: it carries food (Samsung's photo), with its frosted low front
  const z0 = zIn + 0.002, z1 = frontFridge, w = inW - 0.014;
  trays.add(box("VegShelf", w, 0.006, z1 - 0.012 - z0, clearLite, 0, fbLid - 0.003, (z0 + z1 - 0.012) / 2));
  trays.add(box("VegShelfFrontLow", w, 0.018, 0.012, frosted, 0, fbLid - 0.008, z1 - 0.006));
  rails("VegShelfRail", fbLid - 0.006, zIn, z1 - 0.01);
}
// the Fresh Box: one wide clear drawer, "Fresh Box" and its three icons printed on its front. (qa_bounds.mjs reads the "FzBox"
// names for the vegetable drawer.)
const bbW = 0.64, bbZ0 = zIn + 0.02, bbZ1 = frontFridge, bbD = bbZ1 - bbZ0, bbZ = (bbZ0 + bbZ1) / 2;
const bbBottom = fbBottom, bbTop = fbTop;
{
  const hh = bbTop - bbBottom;
  trays.add(box("FzBoxFloor", bbW, 0.004, bbD, binMat, 0, bbBottom + 0.002, bbZ));
  trays.add(box("FzBoxBack", bbW, hh, 0.004, binMat, 0, bbBottom + hh / 2, bbZ0 + 0.002));
  trays.add(box("FzBoxL", 0.004, hh, bbD, binMat, -bbW / 2 + 0.002, bbBottom + hh / 2, bbZ));
  trays.add(box("FzBoxR", 0.004, hh, bbD, binMat, bbW / 2 - 0.002, bbBottom + hh / 2, bbZ));
  trays.add(box("FzBoxFront", bbW, hh - 0.012, 0.004, clearLite, 0, bbBottom + (hh - 0.012) / 2, bbZ1 - 0.002));
  trays.add(box("FzBoxRim", bbW + 0.01, 0.012, 0.008, frosted, 0, bbTop - 0.006, bbZ1 - 0.002));
  trays.add(box("FzBoxFootRim", bbW, 0.01, 0.008, frosted, 0, bbBottom + 0.005, bbZ1 - 0.002));
  trays.add(mesh("PrintFreshBox", flipV(new THREE.PlaneGeometry(0.09, 0.022)), freshPrint, 0, bbBottom + 0.1, bbZ1 + 0.0003));
}

// ── groceries (stock_lg.mjs, food.mjs): vegetarian South Indian food, eggs, juices, water and soft drinks ──
const stock = LGStock({ T3: `${TEX}/lg_glt3426`, TF: `${TEX}/food`, BR: `${TEX}/brands`, BRT: `${TEX}/brands/small` });
const bbFloor = bbBottom + 0.004;
// stock_lg.mjs stocks three shelves: its first set (the tallest: cartons, the tiffin, batter) goes on the second shelf here
// (280 mm to the top shelf), its second (coconut, melon, tins) on the top shelf (250 mm under the ceiling), its third (fruit) on the
// Fresh Box's lid (170 mm under the second shelf); the vegetables go in the Fresh Box
stock.shelves(trays, {
  // stock_lg.mjs stands the food 3 mm over the height it is given (the LG 343 L's glass centres): give it each top less 2.5 mm
  zIn1: zIn, inW, inD: frontFridge - zIn, s1: s2 - 0.0025, s2: s1 - 0.0025, s3: fbLid - 0.0025, fz: bbFloor, fit: true,
  vz0: bbZ0 + 0.02, vk: 0.9 * (bbD - 0.04) / 0.454,
  shelfB: { hw: inW / 2 - 0.03, z0: zDuct + 0.02, z1: frontFridge - 0.015 },
  drawerB: { hw: bbW / 2 - 0.014, z0: bbZ0 + 0.02, z1: bbZ1 - 0.008, y0: bbFloor },
  drawerCeil: bbTop - 0.012 - bbFloor, // the heap stays under the Fresh Box's rim
});
// qa_bounds.mjs measures each item by its meshes' corner boxes: the coriander's tilted leaves put that box under the drawer's
// floor although its lowest vertex rests on it; lifted 2.5 mm (as the RT80's)
{ const c = trays.getObjectByName("Coriander"); if (c) c.position.y += 0.0025; }

// ── freezer inside: the fixed shelf with the Twist Ice Maker's housing at its left, and two drawers ──
{
  const z0 = zDuct + 0.002, z1 = frontFreezer, w = inW - 0.014;
  cab.add(box("FreezerShelf", w, 0.006, z1 - 0.009 - z0, clearLite, 0, shelfFz - 0.003, (z0 + z1 - 0.009) / 2));
  cab.add(box("FreezerShelfRim", w, 0.022, 0.009, frosted, 0, shelfFz - 0.009, z1 - 0.0045));
  rails("FreezerShelfRail", shelfFz - 0.006, zIn, z1 - 0.01);
}
// the Twist Ice Maker: a white housing 170 mm wide and 160 mm tall (photo, ESTIMATED) at the shelf's front left, its front 5 cm
// behind the freezer door's liner; a grip lozenge on its face
{
  const icX = -0.157, icW = 0.17, icH = 0.16, icD = 0.2, icZ1 = frontFreezer - 0.05, icZ0 = icZ1 - icD, zc = (icZ0 + icZ1) / 2, y0 = shelfFz;
  cab.add(box("IceHousingTop", icW, 0.008, icD, iceWhite, icX, y0 + icH - 0.004, zc));
  for (const sx of [-1, 1]) cab.add(box("IceHousingSide", 0.005, icH - 0.008, icD, iceWhite, icX + sx * (icW / 2 - 0.0025), y0 + (icH - 0.008) / 2, zc));
  cab.add(box("IceHousingBack", icW - 0.01, icH - 0.008, 0.005, iceWhite, icX, y0 + (icH - 0.008) / 2, icZ0 + 0.0025));
  cab.add(box("IceHousingFront", icW - 0.01, 0.06, 0.006, iceWhite, icX, y0 + icH - 0.034, icZ1 - 0.003));
  cab.add(box("IceGrip", 0.07, 0.012, 0.008, iceGrip, icX, y0 + icH - 0.04, icZ1 + 0.004));
}
// the two drawers: white frames with clear fronts, each with its food, sliding on the cabinet's side rails
function drawer(name, spec, zBackLimit) {
  const g = group(name, 0, 0, 0);
  const w = inW - 0.03, z1 = frontFreezer - 0.012, z0 = zBackLimit, d = z1 - z0, zc = (z0 + z1) / 2, yb = spec.bottom, yt = spec.top, hh = yt - yb;
  g.add(box(name + "Floor", w, 0.004, d, binMat, 0, yb + 0.002, zc));
  g.add(box(name + "Back", w, hh, 0.004, binMat, 0, yb + hh / 2, z0 + 0.002));
  for (const sx of [-1, 1]) g.add(box(name + "Side", 0.004, hh, d, binMat, sx * (w / 2 - 0.002), yb + hh / 2, zc));
  g.add(box(name + "Front", w, hh - 0.012, 0.004, clearLite, 0, yb + (hh - 0.012) / 2, z1 - 0.002));
  g.add(box(name + "Rim", w + 0.01, 0.014, 0.01, white, 0, yt - 0.007, z1 - 0.003));
  g.add(box(name + "Grip", 0.16, 0.02, 0.012, white, 0, yt - 0.026, z1 + 0.003));
  for (const sx of [-1, 1]) cab.add(box(name + "Rail", 0.012, 0.012, d - 0.04, railGrey, sx * (inW / 2 - 0.004 + 0.002), yb + 0.02, zc - 0.02));
  cab.add(g);
  return { g, w, z0: z0 + 0.012, z1: z1 - 0.012, floor: yb + 0.004, top: yt };
}
const dr1 = drawer("FreezerDrawer1", D1, zIn + 0.03), dr2 = drawer("FreezerDrawer2", D2, zBack + bayD + 0.025);   // the lower drawer stops in front of the compressor bay
// the freezer's food: the ice-cream tubs and standing packs in the top drawer; packs lying in the bottom one
for (const [dr, keep] of [[dr1, "FreezerStock"], [dr2, "OnFreezerShelf"]]) {
  stock.freezer(dr.g, { fit: true, zIn1: zIn, floor: dr.floor, top: dr.floor, box: { hw: dr.w / 2 - 0.02, z0: dr.z0, z1: dr.z1 } });
  for (const n of ["FreezerStock", "OnFreezerShelf"]) if (n !== keep) dr.g.getObjectByName(n)?.removeFromParent();
}

// ── doors: hinged on the right; the photo-textured front, dark edges ──
// the inside of a door pocket: its x range between the end walls, and the middle of a depth dep in front of the liner
const bin = (key) => BINS.find((b) => b.key === key);
const inside = (dep) => {
  const b = bin(dep === 0.10 ? "wide" : "jar");            // the stock's bottle row goes in the wide pocket, its jar row (and its unused egg row) in the second row's free-edge pocket
  return [-pw + b.x0 + 0.004, -pw + b.x1 - 0.004, -(linerFace + dep / 2)];
};
function door(name, y0, h, frontMat) {
  const pivot = group(name, W / 2, y0, zFront);
  const geo = flipV(new THREE.BoxGeometry(pw, h, doorT));
  pivot.add(mesh(name + "Panel", geo, [doorEdge, doorEdge, doorEdge, doorEdge, frontMat, liner], -pw / 2, h / 2, doorT / 2));
  if (name === "FridgeDoor") {
    // SAMSUNG in light ink, 66 mm wide, in the middle, 131 mm under the top (Samsung's front photo)
    pivot.add(mesh("SamsungMarkDecal", flipV(new THREE.PlaneGeometry(0.066, 0.066 * 74 / 480)), markM, -pw / 2, h - 0.131, doorT + 0.0006));
  }
  // inside: gasket, liner and pockets standing on the liner's face
  pivot.add(box(name + "Gasket", pw - 0.018, h - 0.018, 0.008, gasket, -pw / 2, h / 2, -0.004));
  // the liner's plug stays inside the door's opening, 3 mm clear of its floor and ceiling
  const [oLo, oHi] = name === "FreezerDoor" ? [floorTop, fzCeil] : [frFloor, H - wall];
  const lo = Math.max(0.035, oLo - y0 + 0.003), hi = Math.min(h - 0.035, oHi - y0 - 0.003);
  pivot.add(box(name + "Liner", pw - 0.07, hi - lo, 0.012, liner, -pw / 2, (lo + hi) / 2, -0.01));
  if (name === "FridgeDoor") {
    BINS.forEach((b, i) => {
      const w = b.x1 - b.x0, xc = -pw + (b.x0 + b.x1) / 2, zc = -linerFace - b.d / 2, zl = -linerFace - b.d;
      pivot.add(box(`${name}Bin${i}Floor`, w, 0.004, b.d, binMat, xc, b.f + 0.002, zc));
      pivot.add(box(`${name}Bin${i}Lip`, w, b.h - 0.004, 0.004, binMat, xc, b.f + (b.h - 0.004) / 2, zl + 0.002));
      pivot.add(box(`${name}Bin${i}Rim`, w, 0.007, 0.005, frosted, xc, b.f + b.h - 0.0035, zl + 0.0025));
      for (const sx of [-1, 1]) pivot.add(box(`${name}Bin${i}End`, 0.004, b.h, b.d, binMat, xc + sx * (w / 2 - 0.002), b.f + b.h / 2, zc));
    });
  } else {
    // the freezer door's liner carries moulded horizontal ribs, as in Samsung's open-door photo
    for (let i = 1; i <= 7; i++) pivot.add(box(`${name}Rib`, pw - 0.1, 0.004, 0.004, gasket, -pw / 2, i * h / 8, -0.017));
  }
  return pivot;
}
const fridgeDoor = door("FridgeDoor", frDoorBottom, fridgeH, fridgeFront);
const freezerDoor = door("FreezerDoor", doorBottom, freezerH, freezerFront);
{ // what sits in the door pockets, so it swings out with the door: jars in the second row's free-edge pocket, bottles in the wide one
  const wd = bin("wide"), jr = bin("jar");
  stock.doorFridge(fridgeDoor, { fit: true, eggY: 0, eggX: [], eggDY: 0, jarY: jr.f, botY: wd.f, canY: null, deps: { egg: 0.06, jar: jr.d, bottle: wd.d }, inside });
}
root.add(fridgeDoor, freezerDoor);

const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
// Grain: Samsung names the colour Black DOI and shows a smooth dark film with fine horizontal brushing in its light (the
// texture carries Samsung's own photo's bands); no normal map on the doors (as the RT80's Black DOI). The painted sides and top
// get the soft peel. Prints: no grain.
await exportGLB(root, clips, OUT, {
  FreezerFront: `${T}/door_freezer.jpg`,
  FridgeFront: `${T}/door_fridge.jpg`,
  SamsungMark: `${T}/mark.png`,
  BackFridge: `${T}/back_fridge.png`,
  FreshBoxPrint: `${T}/freshbox_print.png`,
  SidePaint: `${T}/side_paint.jpg`,
  Rear: `${T}/rear.jpg`,
  Bay: `${T}/bay.jpg`,
  ...stock.textures(),
}, { dir: `${TEX}/grain`, materials: {
  SidePaint: { type: "peel_soft" }, TopSkin: { type: "peel_soft" },
} });
