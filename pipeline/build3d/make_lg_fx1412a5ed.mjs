// LG FX1412A5ED, 12 kg front load with AI Direct Drive and ezDispense, Essence Graphite.
// Built to LG's published size (LG India's spec table for FX1412A5ED): W 600, H 850, D 565 mm for the cabinet, D' 615 mm to
// the front of the door, D'' 1100 mm with the door open at 90 degrees, 70 kg. The cabinet is LG's 600 x 850 x 565 platform of
// the FHP1410Z5M (make_lg_fhp1410.mjs): this model's front photo laid over that model's at scale puts the strip's seam, the
// drawer's width, the dial, the door ring, the filter cover and the feet in the same places, so that builder's measured
// layout is kept and checked on this model's own photos (front.jpg 1.1867 px/mm across, 1.1794 up, left edge x 649.5, floor
// y 1169):
//   the control strip is one black glass sheet from 750.4 mm to the top (seam y 284), the drawer face 214.6 mm wide (x 904);
//   the dial: a silver knob 60 mm across in a dark well 71 mm across, centred 3.8 mm right of the middle, 805 mm up;
//   the door ring 522 mm across (x 697-1315.5, y 308.5-926.5), centred 0.4 mm right of the middle, 467 mm up, with a thin
//   chrome rim, a gloss black band and the tinted window from r 190 mm in (its grey bezel ring in the photo);
//   the energy label 69 mm wide, its centre 260 mm right of the middle, its top 748 mm up (labels via add_label.mjs);
//   the filter cover 150 x 105 mm centred 195 mm right of the middle, 85 mm up, no notch.
// The back is this model's own (DZ-12): its tub plate, bolts, hose route (from the fitting at the bottom right, up the right,
// round the white hanger, over the top, down the left into the U holder), the cord with its tied loop and the plug are
// traced into rear_paths.json by tex_lg_fx1412a5ed.py. The sides are DZ-10 / DZ-11 (five ribs, a 45 mm front frame).
// The drawer is ezDispense: two auto-dosing tanks under a light blue lid with white caps (gallery 10). Every number is tagged
// in private/research/lg_fx1412a5ed/NOTES.md.
// usage: node make_lg_fx1412a5ed.mjs <entries json> <tex dir> <out.glb>
import fs from "node:fs";
import { THREE, mat, mesh, box, group, lathe, flipV, inward, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "lg-fx1412a5ed";
const T = `${TEX}/lg_fx1412a5ed`;

// ── size (metres) ──
const W = 0.6, H = 0.85, D = 0.565;                       // LG India's spec table (VERIFIED)
const zF = D / 2, zB = -D / 2;
const yb = 0.0205;                                        // the cabinet's lower edge (DZ-12 22 mm, front.jpg 16 mm: the FHP1410's 20.5 kept)
const lid0 = 0.819;                                       // the top lid's lower edge on the sides and back (DZ-10: 31 mm deep)
const strip0 = 0.7504, stripTop = 0.8495;                 // the control strip (front.jpg: the glass's seam at y 284 -> 750.4 mm; it reaches the top)
const stripMid = (stripTop + strip0) / 2, stripH = stripTop - strip0;
const drawerW = 0.2146;                                   // the drawer face (front.jpg x 649.5-904: 214.5 mm)
const wrap = 0.045;                                       // the front frame wraps 45 mm round the sides (DZ-10 x 1343-1404 at 1.362 px/mm)
const edgeR = 0.005;                                      // its vertical edges are rounded (front.jpg: the highlight 3-4 px in)
const cx = 0.0004, cy = 0.467;                            // the door's centre (front.jpg: the ring at x 697-1315.5, y 308.5-926.5)
const doorR = 0.261;                                      // the door ring (front.jpg: 521 mm across, 524 mm up)
const lipR = 0.247;                                       // the opening in the front plate: the seat's raised lip (the FHP1410's; open.jpg agrees)
const flapC = { x: 0.196, y: 0.0857, w: 0.1486, h: 0.1041 }; // the filter cover's groove (front.jpg: 150 x 105 mm at 195 / 85 mm)

// ── materials ──
const frontM = mat("Front", 0x2a2a2d, { metal: 0.3, rough: 0.45 });   // Essence Graphite (front.jpg plate 46-50)
const frontEdge = mat("FrontEdge", 0x2a2a2d, { metal: 0.3, rough: 0.45 });
const stripEdge = mat("StripEdge", 0x121214, { metal: 0.1, rough: 0.2 });   // the glass strip's edge
const sideR = mat("SideR", 0xffffff, { metal: 0.25, rough: 0.5 });
const sideL = mat("SideL", 0xffffff, { metal: 0.25, rough: 0.5 });
const rearM = mat("Rear", 0xffffff, { rough: 0.6 });
const panelM = mat("Panel", 0xffffff, { metal: 0.1, rough: 0.16 });        // black glass with its print
const drawerM = mat("DrawerFace", 0xffffff, { metal: 0.1, rough: 0.16 });
const topM = mat("TopPlate", 0x1b1b1d, { metal: 0.2, rough: 0.5 });        // DZ-10: the lid reads 37
const bodyDark = mat("BodyDark", 0x2e2e30, { rough: 0.6 });
const dark = mat("Dark", 0x0b0c0d, { rough: 0.8 });
const pocketM = mat("Pocket", 0x0c0c0e, { metal: 0.3, rough: 0.3 });     // front.jpg: the handle recess reads black
const lipM = mat("PocketLip", 0x8a8c90, { rough: 0.3, metal: 0.4 });    // its bright top lip
const trayM = mat("TrayWhite", 0xf1f3f5, { rough: 0.5 });
const trayFloor = mat("TrayFloor", 0xc9ced3, { rough: 0.6 });
const trayBlue = mat("TrayBlue", 0x4a86e0, { rough: 0.3 });
const chrome = mat("Chrome", 0xc4c7cb, { metal: 1, rough: 0.2 });
const knobSkirt = mat("KnobSkirt", 0xb9bbbf, { metal: 0.9, rough: 0.28 });  // the knob's silver side
const wellM = mat("DialWell", 0x0e0e10, { metal: 0.3, rough: 0.3 });       // the dark ring round the knob
const knobTop = mat("KnobTop", 0xffffff, { metal: 0.6, rough: 0.35 });
const seatM = mat("DoorSeat", 0x2e2f32, { metal: 0.3, rough: 0.45, side: THREE.DoubleSide });
const seatLip = mat("SeatLip", 0x45474b, { metal: 0.5, rough: 0.3, side: THREE.DoubleSide });
const gasketM = mat("Gasket", 0x8a8e93, { rough: 0.85, side: THREE.DoubleSide });
const doorIn = mat("DoorInner", 0x1c1c1f, { metal: 0.25, rough: 0.45, side: THREE.DoubleSide });   // open.jpg: the door's back is black
const ringBlack = mat("DoorBlack", 0x050506, { metal: 0.3, rough: 0.14, side: THREE.DoubleSide });
const coverM = mat("DoorCover", 0x040405, { metal: 0.2, rough: 0.06, side: THREE.DoubleSide });   // the glass cover, printed black round the window
const trimM = mat("DoorTrim", 0xc4c7cb, { metal: 1, rough: 0.18, side: THREE.DoubleSide });       // the thin chrome rim (front.jpg)
const bezelM = mat("DoorBezel", 0x8a8e94, { metal: 0.7, rough: 0.3, side: THREE.DoubleSide });
const glass = mat("DoorGlass", 0x07080a, { rough: 0.03, opacity: 0.2, side: THREE.DoubleSide });   // a light tint: front.jpg shows the drum bright through it (window ring r 60-150 mm reads 97)
const bowl = mat("GlassBowl", 0x9a9ea2, { rough: 0.05, opacity: 0.1, side: THREE.DoubleSide });
const drum = mat("Drum", 0xffffff, { metal: 0.85, rough: 0.28 });
const lifterM = mat("DrumLifter", 0xffffff, { metal: 0.85, rough: 0.24 });
const steel = mat("Steel", 0xb9bcc0, { metal: 0.9, rough: 0.3 });
const hingeM = mat("Hinge", 0xa9acb0, { metal: 0.8, rough: 0.3 });
const backGrey = mat("DrumBack", 0x45474b, { metal: 0.85, rough: 0.35 });
const footM = mat("Foot", 0xa3a6ab, { metal: 0.7, rough: 0.35 });
const filterM = mat("FilterCap", 0x8d9096, { rough: 0.55 });
const bayM = mat("Bay", 0x101113, { rough: 0.75 });
const hoseM = mat("Hose", 0xffffff, { rough: 0.7 });
const cordM = mat("Cord", 0x3a3c40, { rough: 0.6 });                      // DZ-12: dark grey
const plugM = mat("Plug", 0x7d8084, { rough: 0.55 });
const boltM = mat("Bolt", 0xaeb2b7, { metal: 0.9, rough: 0.3 });
const rubberM = mat("Rubber", 0x151618, { rough: 0.9 });
const blueM = mat("InletCap", 0x2c78d8, { rough: 0.5 });
const clipM = mat("HoseClip", 0xd9dbdd, { rough: 0.5 });

const root = group("LGFX1412A5ED");
const cab = group("Cabinet");
root.add(cab);

// ── cabinet: the top lid, ribbed sides, the front frame's rounded edges and wrap, base and back ──
const t = 0.006;
cab.add(box("Top", W, H - lid0, D - wrap, topM, 0, (H + lid0) / 2, zB + (D - wrap) / 2));
{
  const sh = lid0 - yb, sd = D - wrap - 0.001;
  cab.add(mesh("SideLeft", flipV(new THREE.BoxGeometry(t, sh, sd)), [bodyDark, sideL, bodyDark, bodyDark, bodyDark, bodyDark], -W / 2 + t / 2, yb + sh / 2, zB + sd / 2));
  cab.add(mesh("SideRight", flipV(new THREE.BoxGeometry(t, sh, sd)), [sideR, bodyDark, bodyDark, bodyDark, bodyDark, bodyDark], W / 2 - t / 2, yb + sh / 2, zB + sd / 2));
  for (const s of [-1, 1]) {
    // the front frame below the strip: a rounded vertical edge (radius 14 mm) and its wrap back to the side panel
    const g = new THREE.CylinderGeometry(edgeR, edgeR, strip0 - yb, 10, 1, true, s > 0 ? 0 : -Math.PI / 2, Math.PI / 2);
    cab.add(mesh("FrontEdgeRound", g, frontEdge, s * (W / 2 - edgeR), (strip0 + yb) / 2, zF - edgeR));
    const lw = wrap - edgeR;
    cab.add(box("FrontWrap", 0.002, strip0 - yb, lw, frontEdge, s * (W / 2 - 0.001), (strip0 + yb) / 2, zF - edgeR - lw / 2));
    // beside the strip: the strip's own frame, plain
    cab.add(box("StripWrap", 0.002, stripTop - strip0 - 0.001, wrap - 0.001, stripEdge, s * (W / 2 - 0.0015), stripMid - 0.0005, zF - wrap / 2 - 0.0005));
  }
  cab.add(box("StripCap", W - 0.003, 0.0015, wrap - 0.001, stripEdge, 0, stripTop - 0.00075, zF - wrap / 2 - 0.0005));
}
// a dark strip under the top plate's rear edge, inside the cabinet: the joint between the top plate and the back shows this,
// not the hollow cabinet and the room behind it (handover pass 21 Nov: a see-through slit from above and behind)
cab.add(box("RearSeamBacker", W - 2 * t - 0.002, 0.001, 0.03, dark, 0, lid0 - 0.002, zB + 0.016));
cab.add(box("Base", W - 2 * t, 0.004, D - 0.01, dark, 0, yb + 0.002, 0));
cab.add(box("SeamBacker", W - 2 * t, 0.012, 0.002, dark, 0, strip0, zF - 0.012));
{ // the back: LG's rear photo (hose and cord painted out) from the cabinet's lower edge up to the lid
  const g = new THREE.PlaneGeometry(W, lid0 - yb);
  const uv = g.attributes.uv, pos = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + W / 2) / W, (H - (pos.getY(i) + (lid0 + yb) / 2)) / H);
  const back = mesh("BackPanel", g, rearM, 0, (lid0 + yb) / 2, zB - 0.0005);
  back.rotation.y = Math.PI;
  cab.add(back);
}
// four levelling feet: a silver pad, a hex nut and the threaded stem (the FHP1410's, front_mz: centres x -280.0 / +275.1, pads 34 mm
// across; DZ-10 / DZ-11: the front pair about 55 mm behind the front, the back pair 27 mm in from the back, ESTIMATED)
for (const [fx, fz] of [[-0.280, zF - 0.055], [0.2751, zF - 0.055], [-0.280, zB + 0.027], [0.2751, zB + 0.027]]) {
  const f = group("Foot", fx, 0, fz);
  f.add(mesh("FootPad", new THREE.CylinderGeometry(0.0165, 0.017, 0.006, 24), footM, 0, 0.003, 0));
  f.add(mesh("FootNut", new THREE.CylinderGeometry(0.0115, 0.0115, 0.006, 6), footM, 0, 0.009, 0));
  f.add(mesh("FootThread", new THREE.CylinderGeometry(0.0055, 0.0055, yb - 0.012, 12), steel, 0, 0.012 + (yb - 0.012) / 2, 0));
  cab.add(f);
}

// ── the rear fittings, traced from LG's rear photo DZ-12 into rear_paths.json (crop px -> metres; the photo's left is the machine's +x side) ──
const rp = JSON.parse(fs.readFileSync(`${T}/rear_paths.json`, "utf8"));
const PPM = rp.px_per_mm;
const rx = (px) => W / 2 - (px - rp.x0) / PPM / 1000;
const ry = (py) => H - (py - rp.y0) / PPM / 1000;
const mm = (px) => px / PPM / 1000;
const plateDepth = 0.012;
{ // the raised tub plate (rounded rectangle), its outer face the rear photo's plate; 12 mm proud (ESTIMATED)
  const [x0, y0, x1, y1] = rp.plate;
  const w = mm(x1 - x0), h = mm(y1 - y0), r = 0.034;
  const sh = new THREE.Shape();
  sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - r, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  sh.lineTo(w / 2, h / 2 - r); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); sh.lineTo(-w / 2 + r, h / 2);
  sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); sh.lineTo(-w / 2, -h / 2 + r); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const g = new THREE.ExtrudeGeometry(sh, { depth: plateDepth, bevelEnabled: false, curveSegments: 10 });
  g.rotateY(Math.PI);
  g.translate(rx((x0 + x1) / 2), ry((y0 + y1) / 2), zB - 0.0005);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (W / 2 - pos.getX(i)) / W, (H - pos.getY(i)) / H);
  cab.add(mesh("TubPlate", g, rearM));
}
const zOver = (px, py) => {
  const [x0, y0, x1, y1] = rp.plate;
  return px > x0 + 6 && px < x1 - 6 && py > y0 + 6 && py < y1 - 6 ? zB - plateDepth : zB;
};
for (const [px, py, pr] of rp.bolts) { // the four transit bolts: rubber ring, cap, hex head (their rings measured on DZ-12)
  const bx = rx(px), by = ry(py), R = mm(pr), z0 = zOver(px, py);
  const ring = mesh("BoltRing", new THREE.CylinderGeometry(R, R, 0.005, 24), rubberM, bx, by, z0 - 0.0025); ring.rotation.x = Math.PI / 2; cab.add(ring);
  const cap = mesh("BoltCap", new THREE.CylinderGeometry(R * 0.78, R * 0.78, 0.009, 24), boltM, bx, by, z0 - 0.0075); cap.rotation.x = Math.PI / 2; cab.add(cap);
  const head = mesh("BoltHead", new THREE.CylinderGeometry(R * 0.5, R * 0.5, 0.006, 6), boltM, bx, by, z0 - 0.0135); head.rotation.x = Math.PI / 2; cab.add(head);
}
// The traced routes carry the tracer's wobble: resample every 2 px, smooth with a Gaussian of sigmaPx, thin to one point
// every everyPx, keep both ends.
function smoothRoute(P, sigmaPx, everyPx) {
  const dist = [0];
  for (let i = 1; i < P.length; i++) dist.push(dist[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = dist[dist.length - 1], R = [];
  for (let sPx = 0, j = 0; sPx < L; sPx += 2) {
    while (j < P.length - 2 && dist[j + 1] < sPx) j++;
    const u = (sPx - dist[j]) / Math.max(1e-9, dist[j + 1] - dist[j]);
    R.push([P[j][0] + u * (P[j + 1][0] - P[j][0]), P[j][1] + u * (P[j + 1][1] - P[j][1])]);
  }
  R.push(P[P.length - 1]);
  const sig = sigmaPx / 2, K = Math.ceil(3 * sig), wts = [];
  for (let k = -K; k <= K; k++) wts.push(Math.exp(-0.5 * (k / sig) ** 2));
  const sm = R.map((_, i) => {
    let sx = 0, sy = 0, sw = 0;
    for (let k = -K; k <= K; k++) {
      const q = R[Math.min(R.length - 1, Math.max(0, i + k))], w = wts[k + K];
      sx += q[0] * w; sy += q[1] * w; sw += w;
    }
    return [sx / sw, sy / sw];
  });
  const step = Math.max(1, Math.round(everyPx / 2)), out = sm.filter((_, i) => i % step === 0);
  out[0] = R[0]; out.push(R[R.length - 1]);
  return out;
}
const hoseCtrl = smoothRoute(rp.hose, 8, 24), hoseR = rp.hose_d_mm / 2000, zH = zB - hoseR - 0.0015;
{ // drain hose: ribbed grey, about 26 mm across its ribs (DZ-12: 39 px on the left, 34 px on the right at 1.3725 px/mm), one
  // rib every 4.3 mm. Its route is the photo's centre line: from its fitting at the bottom right, up the machine's left side
  // (the photo's right), round the white hanger, over the top and down the other side into its U holder.
  const xLim = W / 2 - hoseR - 0.0005;
  const pts = hoseCtrl.map(([px, py]) => new THREE.Vector3(Math.max(-xLim, Math.min(xLim, rx(px))), ry(py), zH));
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const len = curve.getLength();
  const g = new THREE.TubeGeometry(curve, Math.round(len / 0.008), hoseR, 10, false);
  const uv = g.attributes.uv, ribs = len / 0.0043;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * ribs);
  cab.add(mesh("DrainHose", g, hoseM));
  // the grey fitting the hose starts from, standing upright at the bottom (DZ-12 x 1344-1385, y 986-1029)
  const [fx0, fy0, fx1, fy1] = rp.hose_fit;
  const fit = mesh("HoseFitting", new THREE.CylinderGeometry(mm(fx1 - fx0) / 2, mm(fx1 - fx0) / 2, mm(fy1 - fy0), 20), plugM, Math.max(-xLim, Math.min(xLim, rx((fx0 + fx1) / 2))), ry((fy0 + fy1) / 2), zH);
  cab.add(fit);
  const e = pts[pts.length - 1];
  cab.add(mesh("HoseEnd", new THREE.SphereGeometry(hoseR, 12, 8), hoseM, e.x, e.y, e.z));
  // the holder the hose end sits in: a light grey U round it (DZ-12 x 623-679, y 1008-1089); how far it stands off is ESTIMATED
  const [hx0, hy0, hx1, hy1] = rp.holder;
  const hw = mm(hx1 - hx0) / 2, hh = mm(hy1 - hy0) / 2, rim = 0.0045;
  const loop = (sh, a, b) => {
    sh.absarc(0, b - a, a, 0, Math.PI, false); sh.absarc(0, -(b - a), a, Math.PI, 2 * Math.PI, false);
  };
  const ring = new THREE.Shape(); loop(ring, hw, hh);
  const hole = new THREE.Path(); loop(hole, hw - rim, hh - rim); ring.holes.push(hole);
  const hg = new THREE.ExtrudeGeometry(ring, { depth: 0.03, bevelEnabled: false, curveSegments: 12 });
  cab.add(mesh("HoseHolder", hg, clipM, rx((hx0 + hx1) / 2), ry((hy0 + hy1) / 2), zB - 0.03));
  // the two white clips that hold the hose to the back, one each side (DZ-12: centre, width, height in px)
  for (const [px, py, w, h] of rp.clips) cab.add(box("HoseClip", mm(w), mm(h), 2 * hoseR + 0.004, clipM, Math.max(-xLim, Math.min(xLim, rx(px))), ry(py), zH));
  // the white hanger the hose runs round at the top (DZ-12: 88 px across), a disc behind the hose
  const [nx, ny, nr] = rp.hanger;
  const hang = mesh("HoseHanger", new THREE.CylinderGeometry(mm(nr), mm(nr), 0.012, 32), clipM, rx(nx), ry(ny), zB - 0.006);
  hang.rotation.x = Math.PI / 2;
  cab.add(hang);
}
{ // the power cord: from its grommet at the top left of the photo along the top above the hose to a white tie, where a loop
  // of it hangs tied (DZ-12: about 120 mm across); then under the hose to the other side, down inside the hose and through
  // a tie by the lower bolt to the plug. Where it crosses the drain hose it lies on it, as in the photo.
  const cordR = 0.0045;
  const overHose = (px, py) => {
    let best = Infinity;
    for (let i = 1; i < hoseCtrl.length; i++) {
      const [ax, ay] = hoseCtrl[i - 1], [bx, by] = hoseCtrl[i], vx = bx - ax, vy = by - ay;
      const u = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy || 1)));
      best = Math.min(best, Math.hypot(px - ax - u * vx, py - ay - u * vy));
    }
    const d = mm(best), reach = hoseR + cordR;
    return d < reach ? zH - Math.sqrt(reach * reach - d * d) : Infinity;
  };
  const run = (list, dz = 0.0045) => {
    const q = smoothRoute(list, 12, 16), z = q.map(([px, py]) => Math.min(zOver(px, py) - dz, overHose(px, py)));
    const zs = z.map((_, i) => Math.min(...z.slice(Math.max(0, i - 3), i + 4)));
    return q.map(([px, py], i) => {
      const win = zs.slice(Math.max(0, i - 2), i + 3);
      return new THREE.Vector3(rx(px), ry(py), win.reduce((a, b) => a + b, 0) / win.length);
    });
  };
  const tube = (name, pts) => cab.add(mesh(name, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 110, cordR, 6, false), cordM));
  tube("CordRun", run(rp.cord));
  const loopPts = run(rp.loop, 0.0075);
  tube("CordLoop", loopPts);
  const [tx, ty] = rp.loop[0];
  cab.add(mesh("CordTie", new THREE.BoxGeometry(0.008, 0.016, 0.006), mat("Tie", 0xf2f2f2, { rough: 0.6 }), rx(tx), ry(ty), loopPts[0].z - 0.003));
  const [gx, gy] = rp.grommet;
  cab.add(mesh("Grommet", new THREE.TorusGeometry(0.0095, 0.0035, 8, 24), plugM, rx(gx), ry(gy), zB - 0.0035));
  const [px, py] = rp.plug;
  const ps = new THREE.Shape();
  ps.moveTo(0, 0.027); ps.bezierCurveTo(0.012, 0.021, 0.027, -0.008, 0.026, -0.017); ps.quadraticCurveTo(0, -0.032, -0.026, -0.017);
  ps.bezierCurveTo(-0.027, -0.008, -0.012, 0.021, 0, 0.027);
  const pg = new THREE.ExtrudeGeometry(ps, { depth: 0.014, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 3, curveSegments: 14 });
  const plug = mesh("Plug", pg, plugM, rx(px), ry(py) - 0.002, zB - 0.004);
  plug.rotation.y = Math.PI;
  cab.add(plug);
  const [ix, iy] = rp.inlet;                                    // the water inlet: a grey seat and its blue cap
  const seatI = mesh("InletSeat", new THREE.CylinderGeometry(0.0115, 0.0115, 0.008, 20), plugM, rx(ix), ry(iy), zB - 0.004); seatI.rotation.x = Math.PI / 2; cab.add(seatI);
  const capI = mesh("InletCap", new THREE.CylinderGeometry(0.0078, 0.0078, 0.012, 20), blueM, rx(ix), ry(iy), zB - 0.012); capI.rotation.x = Math.PI / 2; cab.add(capI);
}

// ── front plate (20.5 -> 750 mm, between the rounded edges): the door opening and the pump-filter cut-out ──
const plateTop = strip0 - 0.0008, plateH = plateTop - yb, pw2 = W / 2 - edgeR;
{
  const s = new THREE.Shape();
  s.moveTo(-pw2, 0); s.lineTo(pw2, 0); s.lineTo(pw2, plateH); s.lineTo(-pw2, plateH); s.lineTo(-pw2, 0);
  const hole = new THREE.Path(); hole.absarc(cx, cy - yb, lipR, 0, Math.PI * 2, true); s.holes.push(hole);
  const r = 0.009, x0 = flapC.x - flapC.w / 2 + 0.001, x1 = flapC.x + flapC.w / 2 - 0.001, y0 = flapC.y - flapC.h / 2 - yb + 0.001, y1 = flapC.y + flapC.h / 2 - yb - 0.001;
  const cut = new THREE.Path();
  cut.moveTo(x0 + r, y0); cut.lineTo(x1 - r, y0); cut.quadraticCurveTo(x1, y0, x1, y0 + r); cut.lineTo(x1, y1 - r); cut.quadraticCurveTo(x1, y1, x1 - r, y1);
  cut.lineTo(x0 + r, y1); cut.quadraticCurveTo(x0, y1, x0, y1 - r); cut.lineTo(x0, y0 + r); cut.quadraticCurveTo(x0, y0, x0 + r, y0);
  s.holes.push(cut);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false, curveSegments: 96 });
  cab.add(mesh("FrontMain", g, [frontM, bodyDark], 0, yb, zF - 0.004));
}
// the door seat: a raised lip round the opening, then a shallow dish down to the gasket, 18 mm deep (the FHP1410's, ESTIMATED
// from its sg3; this model's open.jpg shows the same black seat and light grey gasket)
const dishZ = (r) => -0.002 - (0.236 - r) * (0.014 / 0.052);
{
  const seat = group("DoorSeatRing", cx, cy, zF);
  seat.add(lathe("SeatLip", [[lipR, -0.004], [lipR, 0.0], [0.2445, 0.0015], [0.240, 0.0008], [0.236, -0.002]], seatLip, 96));
  seat.add(lathe("SeatDish", [[0.236, -0.002], [0.184, -0.016], [0.180, -0.020]], seatM, 96));
  cab.add(seat);
}
// the gasket: light grey rubber (DZ-4, sg3), a rolled lip from r 180 to 154 mm folding back into the drum
{
  const g = lathe("GasketRing", [[0.180, -0.020], [0.177, -0.017], [0.169, -0.014], [0.159, -0.016], [0.154, -0.024], [0.155, -0.042],
    [0.163, -0.062], [0.185, -0.087], [0.210, -0.100]], gasketM, 72);
  g.position.set(cx, cy, zF);
  cab.add(g);
}
// the hinge (sg3, DZ-4): a chrome bracket on the seat at the left with two arms reaching forward into the door's back to
// the pivot. The closed door hides it. The lock slot is at the right of the opening (sg3).
const pivotL = doorR - 0.009;                             // the pivot 9 mm inside the ring's edge (ESTIMATED)
const pivotZ = zF + 0.022;                                // 22 mm in front of the plate, inside the closed door (ESTIMATED)
const hingeX = cx - 0.2038;
cab.add(box("HingePlate", 0.023, 0.143, 0.004, hingeM, hingeX, cy + 0.0016, zF + dishZ(0.2038) + 0.0022));
const armY = [cy + 0.0411, cy - 0.0419];
for (const hy of armY) {
  const z0 = zF + dishZ(0.2038) + 0.004, z1 = pivotZ - 0.002, xa = hingeX + 0.0063, xb = cx - pivotL;
  cab.add(box("HingePlate", xa - xb, 0.012, z1 - z0, hingeM, (xa + xb) / 2, hy, (z0 + z1) / 2));
}
const lockX = 0.205;
cab.add(box("LockSlot", 0.013, 0.024, 0.006, dark, cx + lockX, cy, zF + dishZ(lockX) + 0.0025));
// the pump-filter housing behind the cover: a dark box, the drain plug and the round filter cap with its grip (manual)
{
  const g = group("PumpBay", flapC.x, flapC.y, zF);
  // 3 mm wider and taller than the front's opening, so the gap round the cover shows the bay, not the hollow cabinet (21 Nov)
  g.add(mesh("BayBox", inward(new THREE.BoxGeometry(flapC.w + 0.004, flapC.h + 0.004, 0.07)), bayM, 0, 0, -0.039));
  const fc = mesh("FilterCap", new THREE.CylinderGeometry(0.0285, 0.0285, 0.026, 36), filterM, 0.014, -0.006, -0.036); fc.rotation.x = Math.PI / 2; g.add(fc);
  g.add(box("FilterGrip", 0.052, 0.009, 0.007, steel, 0.014, -0.006, -0.0215));
  const dp = mesh("DrainPlug", new THREE.CylinderGeometry(0.0085, 0.0085, 0.02, 16), mat("DrainPlugM", 0x2a2b2e, { rough: 0.5 }), -0.043, 0.026, -0.034); dp.rotation.x = Math.PI / 2; g.add(dp);
  const hose = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.043, 0.026, -0.044), new THREE.Vector3(-0.045, 0.012, -0.054), new THREE.Vector3(-0.036, -0.012, -0.059)]);
  g.add(mesh("PlugHose", new THREE.TubeGeometry(hose, 14, 0.004, 8, false), mat("PlugHoseM", 0x1b1c1e, { rough: 0.7 })));
  cab.add(g);
}
// the cover: a lid hinged along its lower edge, opening forward and down (manual p.?), in the front's own finish (front.jpg:
// a plain rounded rectangle in a thin groove, x 1148-1326.5, y 1006.5-1130.4: the FHP1410's place and size)
{
  const f = group("FilterFlap", flapC.x, flapC.y - flapC.h / 2 + 0.0015, zF - 0.0035);
  const lw = flapC.w / 2 - 0.0016, lh = flapC.h - 0.0032, r = 0.0085;
  const sh = new THREE.Shape();
  sh.moveTo(-lw + r, 0); sh.lineTo(lw - r, 0); sh.quadraticCurveTo(lw, 0, lw, r); sh.lineTo(lw, lh - r); sh.quadraticCurveTo(lw, lh, lw - r, lh);
  sh.lineTo(-lw + r, lh); sh.quadraticCurveTo(-lw, lh, -lw, lh - r); sh.lineTo(-lw, r); sh.quadraticCurveTo(-lw, 0, -lw + r, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: false, curveSegments: 6 });
  f.add(mesh("FlapLid", g, [frontM, bodyDark], 0, 0.0001, 0));
  root.add(f);
}

// ── the control strip: one black glass sheet right of the drawer with the panel's print (the display, the power and start
// keys are touch keys under the glass: print, no relief), and the dial ──
{
  const x0 = -W / 2 + drawerW + 0.0004, pw = W / 2 - x0, h = stripH - 0.0016;
  cab.add(mesh("ControlStrip", flipV(new THREE.BoxGeometry(pw, h, 0.010)), [stripEdge, stripEdge, stripEdge, stripEdge, panelM, stripEdge], x0 + pw / 2, stripMid, zF - 0.005));
}
// the dial (front.jpg: the knob x 974.7-1045.3, y 182.1-254.6, centre 3.8 mm right of the middle and 805.2 mm up, 60 mm
// across; the dark well round it 71 mm across): a brushed silver knob with a spun top; its height ESTIMATED (16 mm, the
// 3/4 photos)
{
  const k = group("Dial", 0.0038, 0.8052, zF);
  k.add(lathe("DialRing", [[0.0355, 0], [0.0352, 0.0010], [0.0340, 0.0014], [0.0310, 0.0010], [0.0300, 0.0006]], wellM, 64));
  k.add(lathe("KnobSkirt", [[0.0298, 0.0006], [0.0300, 0.0120], [0.0296, 0.0148], [0.0288, 0.0158]], knobSkirt, 64));
  k.add(lathe("KnobEdge", [[0.0288, 0.0158], [0.0284, 0.0161], [0.0280, 0.0161]], chrome, 64));
  k.add(mesh("KnobTop", new THREE.CircleGeometry(0.0282, 64), knobTop, 0, 0, 0.0161));
  cab.add(k);
}

// ── detergent drawer: LG's glass face with its handle recess (front.jpg x 706-872, y 235-273: 140 x 32 mm, centred 117.6 mm
// from the left edge, 775.8 mm up), and behind it the ezDispense tray (gallery 10): two auto-dosing tanks under a light blue
// lid with a white cap each at the front, the main-wash opening between them ──
const dX = -W / 2 + drawerW / 2 - 0.0004, dY = stripMid;
const drawer = group("Drawer", dX, dY, zF);
{
  const dw = drawerW - 0.0008, hw = dw / 2, hh = (stripH - 0.0016) / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh); s.lineTo(hw, -hh); s.lineTo(hw, hh); s.lineTo(-hw, hh); s.lineTo(-hw, -hh);
  const pw = 0.140, ph = 0.032, pcx = 0.1176 - drawerW / 2 + 0.0004, pcy = 0.7758 - stripMid, r = 0.006;
  const cut = new THREE.Path();
  cut.moveTo(pcx - pw / 2 + r, pcy - ph / 2); cut.lineTo(pcx + pw / 2 - r, pcy - ph / 2); cut.quadraticCurveTo(pcx + pw / 2, pcy - ph / 2, pcx + pw / 2, pcy - ph / 2 + r);
  cut.lineTo(pcx + pw / 2, pcy + ph / 2 - r); cut.quadraticCurveTo(pcx + pw / 2, pcy + ph / 2, pcx + pw / 2 - r, pcy + ph / 2);
  cut.lineTo(pcx - pw / 2 + r, pcy + ph / 2); cut.quadraticCurveTo(pcx - pw / 2, pcy + ph / 2, pcx - pw / 2, pcy + ph / 2 - r);
  cut.lineTo(pcx - pw / 2, pcy - ph / 2 + r); cut.quadraticCurveTo(pcx - pw / 2, pcy - ph / 2, pcx - pw / 2 + r, pcy - ph / 2);
  s.holes.push(cut);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false, curveSegments: 6 });
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + drawerW / 2 - 0.0004) / drawerW, (pos.getY(i) * -1 + stripH / 2) / stripH);
  g.translate(0, 0, -0.012);
  drawer.add(mesh("DrawerFace", g, [drawerM, pocketM]));
  // the recess: dark inside, a bright lip along its top (front.jpg shows the highlight there) and a grip at each end
  drawer.add(mesh("PocketInside", inward(new THREE.BoxGeometry(pw - 0.002, ph - 0.002, 0.016)), pocketM, pcx, pcy, -0.02));
  drawer.add(box("PocketLip", pw - 0.014, 0.0024, 0.008, lipM, pcx, pcy + ph / 2 - 0.0028, -0.0165));
  drawer.add(box("PocketGripL", 0.006, ph - 0.008, 0.004, lipM, pcx - pw / 2 + 0.005, pcy, -0.0125));
  drawer.add(box("PocketGripR", 0.006, ph - 0.008, 0.004, lipM, pcx + pw / 2 - 0.005, pcy, -0.0125));
  // the ezDispense tray behind the face (gallery 10, sizes ESTIMATED): a light blue body as wide as the drawer, the two tanks'
  // lids left and right with a white screw cap each near the front, the main-wash opening between them with a white grid,
  // and a white instruction strip along its front edge
  const trayW = drawerW - 0.012, trayH = stripH - 0.03, trayL = 0.26, tz0 = -0.032, z1 = tz0 - trayL, zc = tz0 - trayL / 2, wt = 0.003, y0 = -0.004;
  const blue = mat("TrayBlueLidM", 0xa6c9ee, { rough: 0.35 }), cap = mat("TankCap", 0xf3f4f5, { rough: 0.45 });
  drawer.add(box("TrayFloor", trayW, wt, trayL, trayFloor, 0, y0 - trayH / 2 + wt / 2, zc));
  drawer.add(box("TrayWallL", wt, trayH, trayL, blue, -trayW / 2 + wt / 2, y0, zc));
  drawer.add(box("TrayWallR", wt, trayH, trayL, blue, trayW / 2 - wt / 2, y0, zc));
  drawer.add(box("TrayWallBack", trayW, trayH, wt, blue, 0, y0, z1 + wt / 2));
  const tankW = trayW * 0.36, midW = trayW - 2 * tankW;
  for (const sx of [-1, 1]) {
    const tx = sx * (trayW / 2 - tankW / 2);
    drawer.add(box("TankLid", tankW - wt, 0.003, trayL - 0.004, blue, tx, y0 + trayH / 2 - 0.0015, zc));
    drawer.add(box("TankWall", wt, trayH, trayL, blue, tx - sx * (tankW / 2), y0, zc));
    const c = mesh("TankCap", new THREE.CylinderGeometry(0.019, 0.019, 0.006, 32), cap, tx, y0 + trayH / 2 + 0.002, tz0 - 0.034);
    drawer.add(c);
    drawer.add(box("TankCapGrip", 0.026, 0.004, 0.005, cap, tx, y0 + trayH / 2 + 0.006, tz0 - 0.034));
  }
  for (let i = 0; i < 4; i++) drawer.add(box(`MainGrid${i}`, midW - 2 * wt, 0.003, 0.003, trayM, 0, y0 + trayH / 2 - 0.012, tz0 - 0.05 - i * 0.02));
  drawer.add(box("TrayStrip", trayW - 0.004, 0.001, 0.012, trayM, 0, y0 + trayH / 2 - 0.0005, tz0 - 0.008));
}
cab.add(drawer);
cab.add(mesh("DrawerBay", inward(new THREE.BoxGeometry(drawerW - 0.004, stripH - 0.006, 0.31)), dark, -W / 2 + drawerW / 2, stripMid, zF - 0.157));

// ── the stainless drum behind the gasket (DZ-4, sg3). LG's spec table: "Drum Lifter: Stainless Steel Slim Lifter"; the
// photos show three perforated steel lifters rising from the perforated wall, curving from the front lip to the back. Each
// rises to 120 mm at the back over 45 degrees either side of its centre and to 50 mm over 32 degrees at the front, after a
// 35 mm ramp (ESTIMATED from DZ-4 / sg3). Lifters carry the same perforated steel as the wall. The drum's radius and depth
// are not published: 250 mm and 340 mm (ESTIMATED; its back stands 120 mm in front of the cabinet's back for the motor). ──
const drumR = 0.25, drumDepth = 0.34, drumZ = zF - 0.105 - drumDepth / 2;
{
  const deg = THREE.MathUtils.degToRad, lifters = [270, 30, 150].map(deg);
  const hF = 0.05, hB = 0.12, wF = deg(32), wB = deg(45), ramp = 0.035;
  const zFront = drumZ + drumDepth / 2, NA = 120, a0 = deg(210);
  const ringsZ = [0, 0.008, 0.016, 0.026, 0.04, 0.07, 0.11, 0.16, 0.22, 0.28, drumDepth], NZ = ringsZ.length - 1;
  const radius = (phi, d) => {
    const s = d / drumDepth, rf = Math.min(1, d / ramp), up = rf * rf * (3 - 2 * rf);
    const h = (hF + (hB - hF) * s) * up, w = wF + (wB - wF) * s;
    let bump = 0;
    for (const a of lifters) {
      const u = Math.abs(Math.atan2(Math.sin(phi - a), Math.cos(phi - a))) / w;
      if (u < 1) bump = Math.max(bump, Math.cos((Math.PI / 2) * u * u));
    }
    return drumR - h * bump;
  };
  const SECN = NA / 3, Q = 0.6, TB = Math.sqrt((2 / Math.PI) * Math.acos(0.5));
  const colPhi = (i, d) => {
    const k = Math.min(2, Math.floor(i / SECN)), s = ((i - k * SECN) / SECN) * 2 - 1, w = wF + (wB - wF) * (d / drumDepth);
    const half = deg(60), lif = TB * w, m = Math.abs(s);
    const off = m <= Q ? (m / Q) * lif : lif + ((m - Q) / (1 - Q)) * (half - lif);
    return a0 + deg(60) + k * deg(120) + Math.sign(s) * off;
  };
  const P = [];
  for (let j = 0; j <= NZ; j++) {
    const z = zFront - ringsZ[j], ring = [];
    for (let i = 0; i <= NA; i++) {
      const phi = i === NA ? a0 + Math.PI * 2 : colPhi(i, ringsZ[j]), r = radius(phi, ringsZ[j]);
      ring.push([cx + r * Math.cos(phi), cy + r * Math.sin(phi), z]);
    }
    P.push(ring);
  }
  const len = (A, B) => Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
  const SEC = NA / 3, arcs = P.map((ring) => { const c = [0]; for (let i = 1; i <= NA; i++) c.push(c[i - 1] + len(ring[i], ring[i - 1])); return c; });
  const U = Math.round((3 * arcs[0][SEC]) / 0.16) / 3;
  const down = [Array(NA + 1).fill(0)];
  for (let j = 1; j <= NZ; j++) down.push(P[j].map((p, i) => down[j - 1][i] + len(p, P[j - 1][i])));
  const pos = [], uv = [], idx = [], idxL = [];
  for (let k = 0; k < 3; k++) {
    const base = pos.length / 3;
    for (let j = 0; j <= NZ; j++) for (let i = k * SEC; i <= (k + 1) * SEC; i++) {
      const c = arcs[j], crest = c[k * SEC + SEC / 2];
      pos.push(...P[j][i]);
      uv.push(k * U + U / 2 + (c[i] - crest) / 0.16, down[j][i] / 0.08);
    }
    const row = SEC + 1;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < SEC; i++) {
      const A = base + j * row + i, B = A + 1, C = A + row, Dd = C + 1;
      const s = ((i + 0.5) / SEC) * 2 - 1;
      (Math.abs(s) < Q && ringsZ[j] >= 0.008 ? idxL : idx).push(A, B, C, B, Dd, C);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex([...idx, ...idxL]);
  g.addGroup(0, idx.length, 0);
  g.addGroup(idx.length, idxL.length, 1);
  g.computeVertexNormals();
  cab.add(mesh("DrumShell", g, [drum, lifterM]));
}
cab.add(mesh("DrumBack", new THREE.CircleGeometry(drumR, 64), backGrey, cx, cy, drumZ - drumDepth / 2 + 0.002));
cab.add(mesh("DrumHub", new THREE.CylinderGeometry(0.024, 0.026, 0.01, 40), mat("DrumBoss", 0xd8d9db, { rough: 0.45 }), cx, cy, drumZ - drumDepth / 2 + 0.007).rotateX(Math.PI / 2));
cab.add(lathe("DrumLip", [[0.208, 0], [drumR, -0.005]], steel).translateX(cx).translateY(cy).translateZ(zF - 0.100));

// ── the door: hinged on the left, its pivot 9 mm inside the ring and 22 mm in front of the plate (ESTIMATED, as the
// FHP1410's: the far edge 1098 mm from the back at 90 degrees, against LG's D'' 1100 mm); it opens 135 degrees (open.jpg: the
// far edge 647 mm left of the middle, seen from the camera; ESTIMATED). The front stands 50 mm proud of the cabinet (D' 615
// against D 565 mm, VERIFIED). The face is the tempered-glass cover (LG: "Black Tinted Tempered Glass Cover"): a thin chrome
// rim at its edge, gloss black to r 190 mm, then the tinted window (front.jpg: the bezel's grey ring at r 190 mm). ──
const pivotX = cx - pivotL;
const door = group("Door", pivotX, cy, pivotZ);
const dc = group("DoorCentre", pivotL, 0, zF + 0.040 - pivotZ);
dc.add(lathe("DoorInnerRing", [[0.170, -0.038], [doorR - 0.0005, -0.038]], doorIn, 96));
dc.add(lathe("DoorRim", [[doorR - 0.0005, -0.038], [doorR, -0.024], [doorR - 0.0002, -0.010]], ringBlack, 96));
dc.add(lathe("DoorTrim", [[doorR - 0.0002, -0.010], [doorR - 0.0008, -0.004], [doorR - 0.0024, -0.0005], [doorR - 0.0048, 0.0012]], trimM, 96));
dc.add(lathe("DoorCover", [[doorR - 0.0048, 0.0012], [0.245, 0.0032], [0.225, 0.0052], [0.205, 0.0064], [0.190, 0.0072]], coverM, 96));
dc.add(lathe("DoorGlass", [[0.190, 0.0072], [0.13, 0.0088], [0.065, 0.0098], [0.0, 0.0101]], glass, 72));
// behind the window's edge, the bowl's grey bezel runs back to the inner ring (front.jpg: a lighter ring at r 190 mm)
dc.add(lathe("DoorBezel", [[0.190, 0.0060], [0.186, 0.002], [0.178, -0.012], [0.170, -0.038]], bezelM, 96));
dc.add(lathe("DoorBowl", [[0.170, -0.038], [0.160, -0.046], [0.145, -0.058], [0.115, -0.074], [0.065, -0.086], [0.0, -0.090]], bowl, 72));
// the latch hook on the door's back at the far side, opposite the lock slot (sg3)
dc.add(box("DoorHook", 0.012, 0.024, 0.016, mat("DoorHookM", 0xc9cbce, { rough: 0.45 }), lockX, 0, -0.046));
door.add(dc);
for (const hy of armY) {
  door.add(box("DoorHingeArm", 0.018, 0.02, 0.01, hingeM, 0.009, hy - cy, -0.009));
  dc.add(box("DoorSlot", 0.016, 0.014, 0.002, dark, -0.229, hy - cy, -0.0392));
}
{ // the dark pull recess on the back of the ring at the far edge, a little above the middle (sg3: about 26 x 120 mm)
  const a = THREE.MathUtils.degToRad(28), r = 0.233;
  const p = box("DoorPull", 0.026, 0.12, 0.006, mat("DoorPullM", 0x1a1b1d, { rough: 0.5 }), r * Math.cos(a), r * Math.sin(a), -0.040);
  p.rotation.z = a;
  dc.add(p);
}
root.add(door);

const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
// Grain: the Essence Graphite front frame is a smooth matte paint in LG's photos (no brushing seen), like the ribbed sides and
// the top lid: soft peel. No grain on the glass strip, the drawer's glass face or the label.
const grain = { dir: `${TEX}/grain`, materials: {
  Front: { type: "peel_soft" }, FrontEdge: { type: "peel_soft" },
  SideL: { type: "peel_soft" }, SideR: { type: "peel_soft" }, TopPlate: { type: "peel_soft" },
} };
await exportGLB(root, clips, OUT, {
  SideL: `${T}/side_l.jpg`, SideR: `${T}/side_r.jpg`, Rear: `${T}/rear.jpg`,
  Panel: `${T}/panel.jpg`, DrawerFace: `${T}/drawer.jpg`, KnobTop: `${T}/knob_top.jpg`,
  Drum: `${T}/drum.jpg`, DrumLifter: `${T}/drum.jpg`, Hose: `${T}/hose.jpg`,
}, grain);
// the parts that stand in front of the published cabinet depth, with LG's own figures (read by the gate)
fs.writeFileSync(new URL(`../entries/${ID}.gate.json`, import.meta.url), JSON.stringify({ sticksOut: {
  "Door[A-Z]\\w*|Knob[A-Z]\\w*|DialRing|Flap[A-Z]\\w*|LockSlot|HingePlate": "LG India gives D 565 mm for the cabinet and D' 615 mm to the door (spec table for FX1412A5ED). The door, its hinge and lock, the dial and the filter flap stand in front of the cabinet.",
} }, null, 2) + "\n");
