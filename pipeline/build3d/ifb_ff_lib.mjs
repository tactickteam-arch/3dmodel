// IFB top-mount frost-free double doors (IFBFF-291BIBCT / 291BIBS 241 L, IFBFF-315AIBST 265 L, IFBFF-383AIBST 331 L): the one
// body IFB builds in three heights (1544 / 1652 / 1780 mm; 594 mm wide, 670 deep, 730 for the 331 L). Each product's
// make_ifb_ff<size>.mjs gives this its numbers; everything below is read off IFB's own photos of those codes and the
// 10-in-1 Convertible user manual (door swing 135 degrees, right hinge, installation clearances).
//  - the front: IFB's straight front photo of each colour cut into the two doors at 1 px/mm (tex_ifb_ff.py), the freezer door
//    540 mm tall with the black handle band along its foot, the fridge door below with the hinge strip at its top; IFB's own logo
//    file and the band's words are redrawn sharp as flat decals 0.9 mm off the face.
//  - the inside: counted and placed from IFB's open-door photo of each size (shelves, crisper, air duct with SURROUND COOL
//    dial and Active Deodorizer, freezer panel with the CONVERTIBLE knob, twist ice maker, door bins). The manual's figure names
//    every part. All inside heights are ESTIMATED (read off the photo at the cabinet's own scale); depths are ESTIMATED.
//  - IFB publishes no rear photo: the back is plain, with the power cord the manual says is tied at the back and a 3-pin plug.
import fs from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsVariants } from "@gltf-transform/extensions";
import { LGStock } from "./stock_lg.mjs";
import { THREE, mat, mesh, box, faced, group, flipV, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";

export async function build(cfg) {
  const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
  const ID = cfg.id;
  const T = `${TEX}/ifb_ff`;
  const mm = (v) => v / 1000;

  // ── size (metres): IFB's published W x H x D ──
  const W = 0.594, H = cfg.H, D = cfg.D;
  const doorT = 0.05, Dc = D - doorT;                   // door thickness ESTIMATED
  const zBack = -D / 2, zFront = zBack + Dc;
  const wall = 0.04, backT = 0.045;                     // ESTIMATED
  const base = 0.03;                                    // IFB's photos: the doors stop 30 mm over the floor
  const cabTop = H - 0.012;
  const FZ = 0.540;                                     // the freezer door's height (the band's foot, front photos: 538-540 mm from the top)
  const yFzBot = H - FZ, frTop = yFzBot - 0.0015, frBot = base;
  const fzFloor = H - 0.488, fzTop = H - 0.047, frCeil = fzFloor - 0.088;
  const floorTop = 0.085;
  const SH = cfg.shelves, coverTop = cfg.coverTop, crBottom = cfg.crisperBottom;
  const linerFace = 0.016;
  const BINS = cfg.bins;
  const reach = (name) => Math.max(...BINS[name].map((b) => b.d)) + linerFace;
  const frontFridge = zFront - reach("FridgeDoor") - 0.01;
  const frontFreezer = zFront - reach("FreezerDoor") - 0.01;
  const FINISHES = cfg.finishes;
  const F0 = FINISHES[0];

  // ── materials ──
  const mDoorFz = mat("DoorFreezer", 0xffffff, { metal: F0.glass ? 0 : 0.38, rough: 0.5 });
  const mDoorFr = mat("DoorFridge", 0xffffff, { metal: F0.glass ? 0 : 0.38, rough: 0.5 });
  const doorEdge = mat("DoorEdge", F0.edge, { metal: 0.38, rough: 0.5 });
  const sideL = mat("SideSteelL", F0.side, { metal: 0.1, rough: 0.55 });
  const sideR = mat("SideSteelR", F0.side, { metal: 0.1, rough: 0.55 });
  const topPaint = mat("TopPaint", F0.top, { metal: 0.15, rough: 0.7 });
  const backPaint = mat("BackPaint", 0x5a5b5d, { metal: 0.1, rough: 0.75 });
  const frame = mat("FrontFrame", 0x1d1e21, { rough: 0.6 });
  const liner = mat("Liner", 0xf1f3f5, { rough: 0.6 });
  const linerDk = mat("LinerGrey", 0xdde1e5, { rough: 0.62 });
  const gasket = mat("Gasket", 0x6c7176, { rough: 0.85 });
  const baseDark = mat("BaseDark", 0x1b1c1f, { rough: 0.8 });
  const glass = mat("TemperedGlass", 0xa9cdd6, { rough: 0.05, opacity: 0.55, side: THREE.DoubleSide });
  const glassEdge = mat("ShelfSide", 0xe8eaec, { rough: 0.45 });
  const clear = mat("ClearPlastic", 0xc3d0da, { rough: 0.12, opacity: 0.5, side: THREE.DoubleSide });
  const clearLite = mat("ClearPlasticLight", 0xdfe7ee, { rough: 0.12, opacity: 0.26, side: THREE.DoubleSide });
  const frosted = mat("Frosted", 0xe6edf1, { rough: 0.45, opacity: 0.78 });
  const white = mat("WhitePlastic", 0xf6f7f8, { rough: 0.45 });
  const vent = mat("Vent", 0x2a2c30, { rough: 0.7 });
  const footM = mat("Foot", 0x131416, { rough: 0.7 });
  const hingeM = mat("Hinge", 0xc9ccd0, { metal: 0.9, rough: 0.3 });
  const lockM = mat("Lock", 0x101113, { rough: 0.5 });
  const cordM = mat("Cord", 0x16171a, { rough: 0.6 });
  const plugM = mat("Plug", 0x2a2b2e, { rough: 0.5 });
  const pinM = mat("PlugPin", 0xb9bcc0, { metal: 1, rough: 0.3 });
  const knobM = mat("Knob", 0xf4f5f6, { rough: 0.35 });
  const lightM = mat("LedLight", 0xfff7e0, { rough: 0.4, emissive: 0xfff2cc, emissiveIntensity: 0.4 });
  const DEC = {};
  for (const k of ["logo", "fz_tru", "fz_conv", "fz_smart", "surround", "deodorizer", "healthy", "convertible", "twist", "icecube", "xlbottle", "utility"]) DEC[k] = mat("Print_" + k, 0xffffff, { rough: 0.5, opacity: 0.999 });
  const ASPECT = { logo: 45 / 15.35, fz_tru: 70 / 10, fz_conv: 58 / 10, fz_smart: 64 / 10, surround: 104 / 84, deodorizer: 1, healthy: 176 / 48, convertible: 96 / 78, twist: 52 / 22, icecube: 60 / 14, xlbottle: 112 / 24, utility: 64 / 16 };

  const root = group(cfg.node);
  const cab = group("Cabinet");
  root.add(cab);
  const plane = (name, w, h, m, x, y, z) => mesh(name, flipV(new THREE.PlaneGeometry(w, h)), m, x, y, z);
  const print = (name, key, w, x, y, z, back = false) => { const p = plane(name, w, w / ASPECT[key], DEC[key], x, y, z); if (back) p.rotation.y = Math.PI; return p; };
  const cyl = (name, rt, rb, h, m, x, y, z, seg = 16) => mesh(name, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);

  // ── cabinet ──
  const shellH = cabTop - base, shellMid = base + shellH / 2, zMid = zBack + Dc / 2;
  cab.add(faced("SideLeft", wall, shellH, Dc, [liner, sideL, topPaint, baseDark, frame, backPaint], -W / 2 + wall / 2, shellMid, zMid));
  cab.add(faced("SideRight", wall, shellH, Dc, [sideR, liner, topPaint, baseDark, frame, backPaint], W / 2 - wall / 2, shellMid, zMid));
  cab.add(faced("Top", W - 2 * wall, cabTop - fzTop, Dc, [liner, liner, topPaint, liner, frame, backPaint], 0, (cabTop + fzTop) / 2, zMid));
  const sillTop = 0.07, zSill = frontFridge;
  cab.add(faced("Base", W - 2 * wall, floorTop - base, zSill - zBack, [liner, liner, liner, baseDark, liner, backPaint], 0, base + (floorTop - base) / 2, (zBack + zSill) / 2));
  cab.add(faced("BaseSill", W - 2 * wall, sillTop - base, zFront - zSill, [liner, liner, liner, baseDark, frame, liner], 0, base + (sillTop - base) / 2, (zSill + zFront) / 2));
  cab.add(faced("BackWall", W - 2 * wall, fzTop - floorTop, backT, [liner, liner, liner, liner, liner, backPaint], 0, (fzTop + floorTop) / 2, zBack + backT / 2));
  cab.add(faced("Divider", W - 2 * wall, fzFloor - frCeil, Dc - backT, [liner, liner, liner, liner, frame, liner], 0, (frCeil + fzFloor) / 2, zMid + backT / 2));
  // feet: IFB's front photos show a round black levelling foot near each front corner (about 38 mm across, 30 mm tall); the
  // manual: "two levelling legs under each front corner". The rear ones are ESTIMATED (not shown).
  for (const sx of [-1, 1]) cab.add(cyl("FootFront", 0.019, 0.02, base, footM, sx * (W / 2 - 0.037), base / 2, zFront - 0.05));
  for (const sx of [-1, 1]) cab.add(cyl("FootRear", 0.016, 0.017, base, footM, sx * (W / 2 - 0.045), base / 2, zBack + 0.06));
  // hinges on the right: the bottom bracket by the right foot, the middle hinge's plates in the doors' gap, the top cover
  cab.add(box("HingeBottom", 0.03, 0.007, 0.07, hingeM, W / 2 - 0.022, base - 0.0035, zFront + 0.012));
  cab.add(box("HingeMid", 0.034, 0.016, 0.03, hingeM, W / 2 - 0.02, yFzBot - 0.0075, zFront + 0.008));
  cab.add(box("HingeCoverTop", 0.07, H - cabTop - 0.001, 0.06, topPaint, W / 2 - 0.04, cabTop + (H - cabTop - 0.001) / 2, zFront - 0.031));
  // the power cord the manual says is tied at the back, and its Indian 3-pin plug (route and sizes ESTIMATED)
  {
    const pts = [[-0.2, 0.42], [-0.215, 0.34], [-0.205, 0.24], [-0.16, 0.17], [-0.1, 0.12], [-0.02, 0.105]].map(([x, y]) => new THREE.Vector3(x, y, zBack - 0.006));
    cab.add(mesh("PowerCord", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 90, 0.004, 6, false), cordM));
    const sh = new THREE.Shape(), w = 0.045, h = 0.042, r = 0.012;
    sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - r, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    sh.lineTo(w / 2, h / 2 - r); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); sh.lineTo(-w / 2 + r, h / 2);
    sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); sh.lineTo(-w / 2, -h / 2 + r); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    const plug = mesh("Plug", new THREE.ExtrudeGeometry(sh, { depth: 0.016, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2, curveSegments: 8 }), plugM, -0.01, 0.105, zBack - 0.006);
    plug.rotation.y = Math.PI;
    cab.add(plug);
    for (const [dx, dy] of [[0, 0.0105], [-0.0095, -0.0065], [0.0095, -0.0065]]) {
      const pin = cyl("PlugPin", 0.0026, 0.0026, 0.016, pinM, -0.01 + dx, 0.105 + dy, zBack - 0.006 - 0.016 - 0.008, 10);
      pin.rotation.x = Math.PI / 2; cab.add(pin);
    }
  }

  // ── inside ──
  const inW = W - 2 * wall;
  const zIn = zBack + backT;
  const rails = (name, yTop, z0, z1) => { for (const sx of [-1, 1]) cab.add(box(name, 0.01, 0.012, z1 - z0, linerDk, sx * (inW / 2 - 0.005), yTop - 0.012, (z0 + z1) / 2)); };
  // the freezer: the plenum panel on its back wall with four slots, the CONVERTIBLE knob and print, a shelf, the twist ice maker, a vent grille at the floor
  const panD = 0.014, zPan = zIn + panD;
  cab.add(box("FreezerPanel", 0.44, fzTop - 0.03 - (fzFloor + 0.2), panD, liner, 0, ((fzTop - 0.03) + (fzFloor + 0.2)) / 2, zIn + panD / 2));
  for (const [x, y] of [[-0.1, 0.319], [0.088, 0.319], [-0.1, 0.267], [0.088, 0.267]]) cab.add(box("FreezerSlot", 0.06, 0.008, 0.003, vent, x, fzFloor + y, zPan + 0.0015));
  cab.add(print("PrintConvertible", "convertible", 0.096, 0, fzFloor + 0.269, zPan + 0.0008));
  { const k = cyl("FreezerKnob", 0.0205, 0.0205, 0.011, knobM, 0, fzFloor + 0.281, zPan + 0.0055, 24); k.rotation.x = Math.PI / 2; cab.add(k); }
  cab.add(box("FreezerVentGrille", 0.1, 0.03, 0.004, vent, 0.12, fzFloor + 0.018, zIn + 0.002));
  const fzShelfTop = fzFloor + 0.205;
  {
    const z0 = zIn + 0.002, z1 = frontFreezer, w = inW - 0.012;
    cab.add(box("FreezerShelf", w, 0.006, z1 - 0.01 - z0, glass, 0, fzShelfTop - 0.003, (z0 + z1 - 0.01) / 2));
    cab.add(box("FreezerShelfTrim", w, 0.012, 0.01, white, 0, fzShelfTop - 0.006, z1 - 0.005));
    rails("FreezerShelfRail", fzShelfTop - 0.006, zIn, z1 - 0.01);
  }
  // the twist ice maker: a removable tray under a lid with the TWIST handle (its own part, slides out with the freezer door open)
  const icW = 0.156, icD = 0.2, icH = 0.118, icX = -inW / 2 + 0.066 + icW / 2, icZ1 = frontFreezer - 0.012, icZ0 = icZ1 - icD;
  const iceTray = group("IceTwister", icX, fzFloor, 0);
  {
    const g = iceTray, bz = (icZ0 + icZ1) / 2, bh = 0.07;
    g.add(box("IceTrayFloor", icW - 0.01, 0.004, icD - 0.01, clear, 0, 0.002, bz));
    for (const sx of [-1, 1]) g.add(box("IceTraySide", 0.004, bh, icD - 0.01, clear, sx * (icW / 2 - 0.007), bh / 2, bz));
    g.add(box("IceTrayFront", icW - 0.014, bh, 0.004, clearLite, 0, bh / 2, icZ1 - 0.007));
    g.add(box("IceTrayBack", icW - 0.014, bh, 0.004, clear, 0, bh / 2, icZ0 + 0.007));
    g.add(box("IceTrayLid", icW, icH - bh, icD * 0.82, white, 0, bh + (icH - bh) / 2, icZ0 + icD * 0.41));
    g.add(print("PrintTwist", "twist", 0.062, 0, bh + (icH - bh) / 2 + 0.002, icZ0 + icD * 0.82 + 0.0008));
    g.add(print("PrintIceCube", "icecube", 0.066, 0, bh * 0.45, icZ1 - 0.0048));
    cab.add(g);
  }

  // the fridge: the air duct down the middle of the back wall (SURROUND COOL), its knob, vents and the Active Deodorizer badge
  const ductW = 0.2, ductTop = frCeil, ductBot = coverTop + 0.03, zDuct = zIn + 0.011;
  cab.add(box("AirDuct", ductW, ductTop - ductBot, 0.022, liner, 0, (ductTop + ductBot) / 2, zIn + 0.011));
  for (const sy of SH) for (const sx of [-1, 1]) cab.add(box("DuctVent", 0.035, 0.007, 0.003, vent, sx * 0.055, sy + 0.022, zDuct + 0.0125));
  const sTop = cfg.surroundY, kY = sTop - 0.039;
  cab.add(print("PrintSurround", "surround", 0.104, 0, sTop - 0.035, zDuct + 0.0118));
  {
    const k = cyl("FridgeKnob", 0.0125, 0.0125, 0.012, knobM, 0, kY, zDuct + 0.017, 24);
    k.rotation.x = Math.PI / 2; cab.add(k);
  }
  cab.add(print("PrintDeodorizer", "deodorizer", 0.058, 0, cfg.deodY, zDuct + 0.0118));
  cab.add(box("LedLight", 0.06, 0.006, 0.03, lightM, 0, frCeil - 0.003, zIn + 0.06));

  // what comes out (FridgeTrays): the Slide 'N' Store top shelf and the crisper, with their food
  const trays = group("FridgeTrays");
  cab.add(trays);
  function glassShelf(parent, name, yTop, trimH) {
    const z0 = zIn + 0.024, z1 = frontFridge, w = inW - 0.014;
    parent.add(box(name, w, 0.006, z1 - 0.01 - z0, glass, 0, yTop - 0.003, (z0 + z1 - 0.01) / 2));
    for (const sx of [-1, 1]) parent.add(box(name + "Side", 0.008, 0.014, z1 - z0, glassEdge, sx * (w / 2 - 0.004), yTop - 0.007, (z0 + z1) / 2));
    parent.add(box(name + "Trim", w, trimH, 0.01, glassEdge, 0, yTop - trimH / 2 + 0.002, z1 - 0.005));
    rails(name + "Rail", yTop - 0.006, zIn, z1 - 0.01);
  }
  SH.forEach((y, i) => glassShelf(i === 0 ? trays : cab, "Shelf" + (i + 1), y, i === 0 ? 0.018 : 0.012));
  { // the crisper cover (fixed): a frosted plate
    const z0 = zIn + 0.024, z1 = frontFridge, w = inW - 0.014;
    cab.add(box("CrisperCover", w, 0.006, z1 - 0.012 - z0, frosted, 0, coverTop - 0.003, (z0 + z1 - 0.012) / 2));
    cab.add(box("CrisperCoverFront", w, 0.016, 0.012, white, 0, coverTop - 0.008, z1 - 0.006));
    rails("CrisperCoverRail", coverTop - 0.006, zIn, z1 - 0.01);
  }
  const vbW = inW - 0.016, vbZ0 = zIn + 0.03, vbZ1 = frontFridge, vbD = vbZ1 - vbZ0, vbZ = (vbZ0 + vbZ1) / 2, vbTop = coverTop - 0.012, vbBottom = crBottom;
  {
    const hh = vbTop - vbBottom;
    trays.add(box("FzBoxFloor", vbW, 0.004, vbD, clear, 0, vbBottom + 0.002, vbZ));
    trays.add(box("FzBoxBack", vbW, hh, 0.004, clear, 0, vbBottom + hh / 2, vbZ0 + 0.002));
    trays.add(box("FzBoxL", 0.004, hh, vbD, clear, -vbW / 2 + 0.002, vbBottom + hh / 2, vbZ));
    trays.add(box("FzBoxR", 0.004, hh, vbD, clear, vbW / 2 - 0.002, vbBottom + hh / 2, vbZ));
    trays.add(box("FzBoxFront", vbW, hh - 0.012, 0.004, clearLite, 0, vbBottom + (hh - 0.012) / 2, vbZ1 - 0.002));
    trays.add(box("FzBoxRim", vbW + 0.006, 0.012, 0.008, frosted, 0, vbTop - 0.006, vbZ1 - 0.002));
    trays.add(print("PrintHealthy", "healthy", 0.176, 0, cfg.healthyY, vbZ1 + 0.0008));
  }

  // ── groceries (stock_lg.mjs, food.mjs) ──
  const stock = LGStock({ T3: `${TEX}/lg_glt3426`, TF: `${TEX}/food`, BR: `${TEX}/brands`, BRT: `${TEX}/brands/small` });
  const vbFloor = vbBottom + 0.004;
  const [h1, h2, h3] = cfg.stockShelves.map((i) => SH[i]);
  stock.shelves(trays, {
    zIn1: zIn, inW, inD: frontFridge - zIn, s1: h1 - 0.0025, s2: h2 - 0.0025, s3: h3 - 0.0025, fz: vbFloor, fit: true,
    vz0: vbZ0 + 0.02, vk: 0.7,
    shelfB: { hw: inW / 2 - 0.03, z0: zIn + 0.045, z1: frontFridge - 0.015 },
    drawerB: { hw: vbW / 2 - 0.014, z0: vbZ0 + 0.02, z1: vbZ1 - 0.008, y0: vbFloor },
    drawerCeil: coverTop - 0.006 - 0.01 - vbFloor,
  });
  for (const n of ["Shelf2Stock", "Shelf3Stock"]) { const g = trays.getObjectByName(n); trays.remove(g); cab.add(g); }
  stock.freezer(cab, { fit: true, zIn1: zIn, floor: fzFloor, top: fzShelfTop + 0.0005, box: { hw: inW / 2 - 0.03, z0: zPan + 0.02, z1: frontFreezer - 0.02 } });

  // ── doors: hinged on the right ──
  const pw = W - 0.002, bw = pw - 0.1;
  // each stocked bin's inner x range by its depth (the depths of the stocked bins differ); a bin's x0..x1 run from the hinge side (0) to the free edge (1)
  const binX = new Map();
  for (const k of ["egg", "jar", "bottle", "can"]) { const b = BINS.FridgeDoor[cfg.stockBins[k]]; binX.set(b.d, [-pw * (b.x1 ?? 0.95) + 0.012, -pw * (b.x0 ?? 0.05) - 0.012]); }
  const inside = (dep) => { const r = binX.get(dep) || [-pw / 2 - bw / 2 + 0.004, -pw / 2 + bw / 2 - 0.004]; return [r[0], r[1], -(linerFace + dep / 2)]; };
  function doorInside(pivot, name, h) {
    pivot.add(box(name + "GasketT", pw - 0.02, 0.014, 0.014, gasket, -pw / 2, h - 0.012, -0.007));
    pivot.add(box(name + "GasketB", pw - 0.02, 0.014, 0.014, gasket, -pw / 2, 0.012, -0.007));
    pivot.add(box(name + "GasketL", 0.014, h - 0.02, 0.014, gasket, -pw + 0.012, h / 2, -0.007));
    pivot.add(box(name + "GasketR", 0.014, h - 0.02, 0.014, gasket, -0.012, h / 2, -0.007));
    pivot.add(box(name + "Liner", pw - 0.05, h - 0.05, 0.012, liner, -pw / 2, h / 2, -0.01));
    BINS[name].forEach((b, i) => {
      const x0 = b.x0 ?? 0.05, x1 = b.x1 ?? 0.95;                 // across the door, 0 at the hinge side to 1 at the free edge
      const cx = -pw * (x0 + x1) / 2, bwid = pw * (x1 - x0) - 0.012;
      const zc = -linerFace - b.d / 2, zl = -linerFace - b.d;
      pivot.add(box(`${name}Bin${i}Floor`, bwid, 0.004, b.d, clear, cx, b.f + 0.002, zc));
      pivot.add(box(`${name}Bin${i}Lip`, bwid, b.h * 0.8, 0.004, clear, cx, b.f + b.h * 0.4, zl + 0.002));
      pivot.add(box(`${name}Bin${i}Rim`, bwid, 0.007, 0.005, frosted, cx, b.f + b.h * 0.8 - 0.0035, zl + 0.0025));
      for (const sx of [-1, 1]) pivot.add(box(`${name}Bin${i}End`, 0.004, b.h, b.d, clear, cx + sx * (bwid / 2 - 0.002), b.f + b.h / 2, zc));
      if (b.cover) {              // the dairy zone's flap: a clear lid sloping down to the bin's front
        const lid = box(`${name}Bin${i}Cover`, bwid - 0.01, 0.003, b.d * 0.9, clearLite, cx, b.f + b.h + 0.012, zc);
        lid.rotation.x = 0.18; pivot.add(lid);
        for (const sx of [-1, 1]) pivot.add(box(`${name}Bin${i}CoverEnd`, 0.004, b.h * 0.55, b.d * 0.85, clearLite, cx + sx * (bwid / 2 - 0.002), b.f + b.h + 0.0, zc - 0.004));
      }
      if (b.print) pivot.add(print(`${name}Bin${i}Print`, b.print, b.pw, cx, b.f + b.h * 0.4, zl - 0.0007, true));
      if (b.eggs) for (let e = 0; e < 6; e++) { const c = mesh("EggCup", new THREE.SphereGeometry(0.02, 12, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), clear, cx + (e - 2.5) * 0.0465, b.f, zc); c.scale.y = 0.7; pivot.add(c); }
    });
  }
  const freezerDoor = group("FreezerDoor", W / 2, yFzBot, zFront);
  {
    const h = H - yFzBot;
    freezerDoor.add(mesh("FreezerPanel", flipV(new THREE.BoxGeometry(pw, h, doorT)), [doorEdge, doorEdge, doorEdge, doorEdge, mDoorFz, liner], -pw / 2, h / 2, doorT / 2));
    // IFB mark (centre of the 45 mm logo: x 296.5, y cfg.logoY mm from the top), the band's words (right end at 565 mm, centre 516.5 mm)
    freezerDoor.add(print("IfbLogo", "logo", 0.045, -pw + mm(cfg.logoX ?? 296.5), h - mm(cfg.logoY), doorT + 0.0009));
    const fzKey = cfg.fzPrint, fzW = { fz_tru: 70, fz_conv: 58, fz_smart: 64 }[fzKey], fzEnd = { fz_tru: 67.5, fz_conv: 54.5, fz_smart: 62 }[fzKey];
    freezerDoor.add(print("BandText", fzKey, mm(fzW), -pw + mm(565 - fzEnd + fzW / 2), h - mm(516.5), doorT + 0.0009));
    doorInside(freezerDoor, "FreezerDoor", h);
  }
  const fridgeDoor = group("FridgeDoor", W / 2, frBot, zFront);
  {
    const h = frTop - frBot;
    fridgeDoor.add(mesh("FridgePanel", flipV(new THREE.BoxGeometry(pw, h, doorT)), [doorEdge, doorEdge, doorEdge, doorEdge, mDoorFr, liner], -pw / 2, h / 2, doorT / 2));
    if (cfg.lock) { const lk = mesh("Lock", new THREE.CylinderGeometry(0.0045, 0.0045, 0.003, 16), lockM, -pw + 0.0012, h - 0.036, doorT * 0.5); lk.rotation.z = Math.PI / 2; fridgeDoor.add(lk); }
    doorInside(fridgeDoor, "FridgeDoor", h);
  }
  { // what sits in the door bins, so it swings out with the door
    const F = BINS.FridgeDoor, Z = BINS.FreezerDoor, ix = cfg.stockBins;
    stock.doorFridge(fridgeDoor, { fit: true, eggY: F[ix.egg].f, eggX: [0, 1, 2, 3, 4, 5].map((e) => -pw * (F[ix.egg].x0 + F[ix.egg].x1) / 2 + (e - 2.5) * 0.0465), eggDY: 0, eggTurn: Math.PI / 2, jarY: F[ix.jar].f, botY: F[ix.bottle].f, canY: F[ix.can].f,
      deps: { egg: F[ix.egg].d, jar: F[ix.jar].d, bottle: F[ix.bottle].d, can: F[ix.can].d }, inside });
    stock.doorFreezer(freezerDoor, { fit: true, b1: Z[1].f, b2: Z[0].f, dep: Math.min(Z[0].d, Z[1].d), inside });
  }
  root.add(freezerDoor, fridgeDoor);
  // items that don't fit this size's trays are left out (never scaled): cfg.drops = [[group, item name, [indexes among same-named, or all]]]
  for (const [g, name, idx] of cfg.drops || []) {
    const grp = root.getObjectByName(g);
    const list = grp.children.filter((o) => o.name === name);
    if (!list.length) console.warn(`drop: no ${name} in ${g}`);
    list.forEach((o, i) => { if (!idx || idx.includes(i)) grp.remove(o); });
  }

  const parts = productParts(PRODUCTS, ID);
  const clips = stateClips(root, parts);
  saveZones(PRODUCTS, ID, root, parts);
  { const c = trays.getObjectByName("Cauliflower"); if (c) for (const m of c.children) if (m.isMesh && (m.rotation.x || m.rotation.z)) { m.updateMatrix(); m.geometry = m.geometry.clone().applyMatrix4(m.matrix); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1); } }
  const used = new Set();
  root.traverse((o) => o.material && [].concat(o.material).forEach((m) => used.add(m.name)));
  const only = (t) => Object.fromEntries(Object.entries(t).filter(([k]) => used.has(k)));
  const m0 = F0.model;
  await exportGLB(root, clips, OUT, only({
    DoorFreezer: `${T}/door_fz_${m0}.jpg`,
    DoorFridge: `${T}/door_fr_${m0}.jpg`,
    ...Object.fromEntries(Object.keys(DEC).filter((k) => !k.startsWith("fz_") || k === cfg.fzPrint).map((k) => ["Print_" + k, `${T}/print_${k}.png`])),
    ...stock.textures(),
  }), { dir: `${TEX}/grain`, materials: {
    DoorFreezer: { type: "hairline", dir: "h", clearcoat: [0.6, 0.3] },
    DoorFridge: { type: "hairline", dir: "h", clearcoat: [0.6, 0.3] },
    DoorEdge: { type: "hairline_soft", dir: "h" },
    SideSteelL: { type: "peel_soft" }, SideSteelR: { type: "peel_soft" }, TopPaint: { type: "peel_soft" }, BackPaint: { type: "peel_soft" },
  } });

  // ── colours as material variants (KHR_materials_variants), the sheet's colour first, and the grain of a printed-glass first colour ──
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.readBinary(new Uint8Array(fs.readFileSync(OUT)));
  const mats = doc.getRoot().listMaterials(), named = (n) => mats.find((m) => m.getName() === n);
  const lin = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  const texs = new Map();
  const tex = (file) => {
    const bytes = fs.readFileSync(file);
    const same = doc.getRoot().listTextures().find((t) => t.getImage() && Buffer.compare(Buffer.from(t.getImage()), bytes) === 0);
    if (same) return same;
    if (!texs.has(file)) texs.set(file, doc.createTexture(file.split("/").pop().replace(/\.\w+$/, "")).setImage(new Uint8Array(bytes)).setMimeType(file.endsWith(".png") ? "image/png" : "image/jpeg"));
    return texs.get(file);
  };
  const strip = (m, f) => {          // a printed-glass door: no brushing, a glossy clear coat
    m.setNormalTexture(null); m.setMetallicRoughnessTexture(null);
    m.setMetallicFactor(0); m.setRoughnessFactor(f.rough);
    const coat = m.getExtension("KHR_materials_clearcoat");
    if (coat) coat.setClearcoatFactor(f.coat[0]).setClearcoatRoughnessFactor(f.coat[1]);
  };
  if (FINISHES.length > 1) {
    const ext = doc.createExtension(KHRMaterialsVariants);
    const vs = FINISHES.map((f) => ext.createVariant(f.name));
    const SET = {
      DoorFreezer: (m, f) => m.setBaseColorTexture(tex(`${T}/door_fz_${f.model}.jpg`)),
      DoorFridge: (m, f) => m.setBaseColorTexture(tex(`${T}/door_fr_${f.model}.jpg`)),
      DoorEdge: (m, f) => m.setBaseColorFactor([...lin(f.edge), 1]),
      SideSteelL: (m, f) => m.setBaseColorFactor([...lin(f.side), 1]),
      SideSteelR: (m, f) => m.setBaseColorFactor([...lin(f.side), 1]),
      TopPaint: (m, f) => m.setBaseColorFactor([...lin(f.top), 1]),
    };
    const GRAINED = ["DoorFreezer", "DoorFridge"];
    const alt = {};
    for (const [name, set] of Object.entries(SET)) {
      const b = named(name);
      if (!b) throw new Error(`no material ${name}`);
      alt[name] = FINISHES.map((f, i) => {
        if (!i) return b;
        const m = b.clone().setName(`${name}${f.name.replace(/\s+/g, "")}`);
        set(m, f);
        if (GRAINED.includes(name)) { if (f.glass) strip(m, f); else { m.setMetallicFactor(0.38); m.setRoughnessFactor(f.rough); } }
        return m;
      });
      if (GRAINED.includes(name) && F0.glass) strip(b, F0);      // after the others copied the brushing from it
    }
    for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
      const list0 = alt[p.getMaterial()?.getName()];
      if (!list0) continue;
      const list = ext.createMappingList();
      list0.forEach((mm2, i) => list.addMapping(ext.createMapping().setMaterial(mm2).addVariant(vs[i])));
      p.setExtension("KHR_materials_variants", list);
    }
  } else if (F0.glass) { for (const n of ["DoorFreezer", "DoorFridge"]) strip(named(n), F0); }
  fs.writeFileSync(OUT, await io.writeBinary(doc));
  console.log(OUT, (fs.statSync(OUT).size / 1048576).toFixed(2) + " MB with", FINISHES.length, "colours");
}
