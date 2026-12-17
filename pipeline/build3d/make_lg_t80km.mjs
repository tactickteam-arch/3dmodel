// LG T80KMOB1Z (8 kg) and T90KMOB1Z (9 kg), fully automatic top-load washing machines, Onyx Black, a tempered glass lid
// printed with gold flowers. One cabinet for both: LG India's spec pages give 540 W x 904 H x 585 D mm for each, and LG's owner's
// manual MFL72021940 (T80KM* / T90KM* / T10KM*) the same, with D' 560 and the lid open 1209 mm high (LG's page: 1205).
// LG's own gallery of T80KMOB1Z gives the rest: the side photos (DZ-13 / DZ-14, 1.247 px/mm) the profile: a gloss Onyx Black
// cabinet on four feet, the top cover from 770.6 mm, the glass lid rising from 814.8 mm at the front to 852.4 at its hinge
// (404.6 mm back), and behind it the console, its face sloping up 30 degrees to a gold-edged top at 904 mm; the straight-down
// photos the panel (DZ-12), the deck and the tub ring (DZ-09), the drum and its pulsator (DZ-10); gallery 4 the detergent drawer.
// The panel's print is the manual's drawing placed on the face and redrawn at 12 px/mm (tex_lg_t80km.py); what differs between
// the two models (the capacity on the panel, the energy label) comes from pipeline/tex/lg_<t80km|t90km>/.
// Helpers from make_lg_tx310.mjs (prism, sideSlab, roundRect, the flat print decals). Every size LG does not publish is read
// off LG's photos and marked ESTIMATED.
// usage: node make_lg_t80km.mjs <entry.json> <tex dir> <out.glb>
import { THREE, mat, mesh, box, group, flipV, inward, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import fs from "node:fs";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = JSON.parse(fs.readFileSync(PRODUCTS, "utf8")).products[0].id;
const MODEL = { "lg-t80kmob1z": "t80km", "lg-t90kmob1z": "t90km" }[ID];
if (!MODEL) throw new Error(`make_lg_t80km.mjs builds lg-t80kmob1z and lg-t90kmob1z, not ${ID}`);
const T = `${TEX}/lg_t80km`;            // the body: sides, back, lid print, deck, drum
const TM = `${TEX}/lg_${MODEL}`;        // this model's panel print and energy label

// ── size (metres); z runs front (+) to back (-), xf is the distance from the front edge ──
const W = 0.54, H = 0.904, D = 0.585;
const zF = D / 2;
const xz = (xf) => zF - xf;
const BODY = 0.542;                    // the cabinet's back (DZ-13: 541-543 mm); the inlet's bracket reaches 562 (LG's D' 560), its fitting 585
const FT = 0.023;                      // the cabinet's lower edge (DZ-13); the plinth and the feet below it
const J = 0.7706;                      // the seam between the cabinet and the top cover (DZ-13)
const lidTop = (xf) => 0.8148 + (xf - 0.004) * 0.094;    // the lid's top: 814.8 mm at the front, 852.4 at 404 mm (DZ-13)
const LID_T = 0.010;                   // the lid's thickness (DZ-13: its front lip 10 mm)
const GLASS_T = 0.0035;                // the glass over the lid's frame (ESTIMATED)
const LID0 = 0.003, LID1 = 0.404;      // the lid's front and back edges
const LX = W / 2 - 0.0015;             // the lid's half width
const tc = (xf) => lidTop(xf) - LID_T - 0.0012;           // the top cover under the lid
// the console: its face from (404.6, 847.6) mm up 102 mm of slope at 30 degrees (DZ-13; the panel's print is 540 x 102 mm), a
// gold edge 5 mm on, a rounded top at 904 mm, the back straight down at 542 mm
const SL = (30 * Math.PI) / 180, PS = 0.102, TRIM = 0.005;
const C0 = [0.4046, 0.8476], C1 = [C0[0] + PS * Math.cos(SL), C0[1] + PS * Math.sin(SL)];
const C2 = [C1[0] + TRIM * Math.cos(SL), C1[1] + TRIM * Math.sin(SL)];
const OPEN = { x: 0.255, f0: 0.016, f1: 0.398, r: 0.035 };  // the opening under the lid (DZ-09)
const DECK = 0.765;                   // the deck round the tub ring (ESTIMATED: 40-75 mm under the lid seat)
const ringR = 0.189, lipR = 0.155;    // the tub ring's outer edge and its lip (DZ-09: 375 and 309 mm across)
const RC = 0.069 + ringR, zc = xz(RC); // the tub ring's centre (DZ-09: its front edge 69 mm from the front)
const drumR = 0.185, drumTop = DECK - 0.04, drumFloor = 0.325, drumDepth = drumTop - drumFloor;   // ESTIMATED under the ring
const PIV = [lidTop(LID1) + 0.0005, LID1 - 0.0005];   // the lid's hinge axis at its back top edge: height, distance from the front

// ── materials ──
// Onyx Black: a deep gloss black (LG's photos: the front sRGB 4-10 under the studio light, its highlights 90-180)
const bodyM = mat("Body", 0x0b0b0c, { rough: 0.16, metal: 0.1 });
const sideL = mat("SideL", 0xffffff, { rough: 0.2 });
const sideR = mat("SideR", 0xffffff, { rough: 0.2 });
const coverM = mat("TopCover", 0x0a0a0b, { rough: 0.18, metal: 0.1 });
const consoleM = mat("Console", 0x0a0a0b, { rough: 0.18, metal: 0.1 });
const panelM = mat("PanelFace", 0xffffff, { rough: 0.12 });
const goldM = mat("GoldTrim", 0xc49a62, { metal: 0.9, rough: 0.3 });     // the lid's front edge and the console's top edge (gallery 1)
const baseM = mat("Base", 0x141415, { rough: 0.7 });
const footM = mat("Foot", 0x1a1a1b, { rough: 0.6 });
const backM = mat("BackPanel", 0xffffff, { rough: 0.55 });
const labelM = mat("EnergyLabel", 0xffffff, { rough: 0.45, opacity: 0.999 });
const lidM = mat("LidFrame", 0x08080a, { rough: 0.2, metal: 0.2 });
const glassM = mat("LidGlass", 0x050506, { metal: 0.6, rough: 0.1, opacity: 0.72, side: THREE.DoubleSide });  // DZ-08: the tub ring dim through the shut lid; gallery 4: the console through the open one
const printM = mat("LidPrint", 0xffffff, { metal: 0.6, rough: 0.3, opacity: 0.999, side: THREE.DoubleSide });
const deckM = mat("Deck", 0xffffff, { rough: 0.2 });
const wellM = mat("WellWall", 0x0c0c0d, { rough: 0.2, side: THREE.DoubleSide });
const ringM = mat("TubRing", 0xc8cacd, { rough: 0.4, side: THREE.DoubleSide });   // light grey, DZ-09 sRGB 205-225
const drumM = mat("EmbossDrum", 0xffffff, { rough: 0.3, metal: 0.4, side: THREE.DoubleSide });
const pulsM = mat("Pulsator", 0xffffff, { rough: 0.45 });
const filterM = mat("LintFilter", 0xffffff, { rough: 0.45 });
const bleachM = mat("BleachLid", 0xffffff, { rough: 0.15 });
const drawerM = mat("Drawer", 0x101013, { rough: 0.3 });
const detM = mat("DrawerFace", 0xffffff, { rough: 0.3 });
const bracketM = mat("RearBracket", 0x1a1a1b, { rough: 0.5 });
const threadM = mat("InletFitting", 0xd9d4c4, { rough: 0.45 });

const cyl = (name, rt, rb, h, m, x, y, z, seg = 24) => mesh(name, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);

// A plan shape stood up between two surfaces, bot(x, xf) and top(x, xf) (make_lg_t12.mjs's prism).
function prism(name, shape, bot, top, material, { bev = 0, caps = ["top", "bottom"], curve = 8, uvf = null, segs = 2 } = {}) {
  const t0 = 0.02;
  const g0 = new THREE.ExtrudeGeometry(shape, { depth: t0, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelOffset: -bev, bevelSegments: segs, curveSegments: curve });
  const pos = g0.attributes.position, nor = g0.attributes.normal, uv = g0.attributes.uv;
  const P = [], N = [], U = [];
  const e = 1e-4;
  const grad = (f, x, xf) => [(f(x + e, xf) - f(x - e, xf)) / (2 * e), (f(x, xf + e) - f(x, xf - e)) / (2 * e)];
  for (const gr of g0.groups) for (let i = gr.start; i < gr.start + gr.count; i += 3) {
    if (gr.materialIndex === 0) {
      const zc0 = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
      if (!caps.includes(zc0 > t0 / 2 ? "top" : "bottom")) continue;
    }
    for (let k = i; k < i + 3; k++) {
      const X = pos.getX(k), Y = pos.getY(k), Z = pos.getZ(k);
      const xf = zF + Y, f = (Z + bev) / (t0 + 2 * bev);
      const yb = bot(X, xf), yt = top(X, xf);
      P.push(X, yb + f * (yt - yb), -Y);
      let n = [nor.getX(k), nor.getZ(k), -nor.getY(k)];
      if (Math.abs(n[1]) > 0.98) {
        const s = Math.sign(n[1]);
        const [gx, gf] = grad(s > 0 ? top : bot, X, xf);
        const v = [-gx * s, s, gf * s], l = Math.hypot(...v);
        n = v.map((c) => c / l);
      }
      N.push(...n);
      U.push(...(uvf ? uvf(X, xf) : [uv.getX(k), uv.getY(k)]));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  return mesh(name, mergeVertices(g, 1e-6), material);
}
const flat = (h) => () => h;

// a side profile (points [xf, y]) extruded across a width w, centred on x = 0
function sideSlab(name, pts, w, material) {
  const sh = new THREE.Shape();
  pts.forEach(([xf, y], i) => (i ? sh.lineTo(xf, y) : sh.moveTo(xf, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false });
  g.rotateY(Math.PI / 2);
  g.translate(-w / 2, 0, zF);
  return mesh(name, mergeVertices(g, 1e-6), material);
}

// a rounded rectangle seen from above, in shape coordinates (x, xf - zF), front corners rf, back corners rb
function roundRect(p, x0, x1, f0, f1, rf, rb) {
  const Y0 = f0 - zF, Y1 = f1 - zF;
  p.moveTo(x0 + rf, Y0);
  p.lineTo(x1 - rf, Y0); if (rf) p.absarc(x1 - rf, Y0 + rf, rf, -Math.PI / 2, 0, false);
  p.lineTo(x1, Y1 - rb); if (rb) p.absarc(x1 - rb, Y1 - rb, rb, 0, Math.PI / 2, false);
  p.lineTo(x0 + rb, Y1); if (rb) p.absarc(x0 + rb, Y1 - rb, rb, Math.PI / 2, Math.PI, false);
  p.lineTo(x0, Y0 + rf); if (rf) p.absarc(x0 + rf, Y0 + rf, rf, Math.PI, 1.5 * Math.PI, false);
  return p;
}
// a flat shape lying at height y, its points (x, xf); uvf(x, xf) gives its texture coordinates
function flatShape(name, shape, y, material, uvf = null, curve = 24) {
  const g = new THREE.ShapeGeometry(shape, curve);
  const pos = g.attributes.position, uv = g.attributes.uv;
  if (uvf) for (let i = 0; i < uv.count; i++) uv.setXY(i, ...uvf(pos.getX(i), pos.getY(i) + zF));
  g.rotateX(-Math.PI / 2);
  // rotateX(-90) puts the shape's y (xf - zF) on -z: z = zF - xf, as wanted
  return mesh(name, g, material, 0, y, 0);
}

const root = group(ID === "lg-t80kmob1z" ? "LGT80KM" : "LGT90KM");
const cab = group("Cabinet");
root.add(cab);

// ── base: a dark plinth under the cabinet, 17 mm in at the front, and four levelling feet (DZ-13: 40 and 502 mm from the
// front; DZ-15: 231 mm each side of the middle) ──
cab.add(prism("Base", roundRect(new THREE.Shape(), -0.262, 0.262, 0.017, BODY - 0.012, 0.01, 0.01), flat(0.008), flat(FT + 0.001), baseM, { caps: ["bottom"] }));
for (const sx of [-1, 1]) for (const xf of [0.04, 0.502]) cab.add(cyl("Foot", 0.017, 0.018, 0.012, footM, sx * 0.231, 0.006, xz(xf), 20));

// ── cabinet: gloss Onyx Black, rounded corners; the sides carry LG's side photos (three embossed panels, the grips) ──
const RCAB = 0.012;
cab.add(prism("Cabinet", roundRect(new THREE.Shape(), -W / 2, W / 2, 0, BODY, RCAB, RCAB), flat(FT), flat(J), bodyM, { caps: ["bottom"] }));
{
  const S0 = 0.023, S1 = 0.770, d = BODY - 2 * RCAB, h = S1 - S0;    // side_l / side_r.jpg cover 23 -> 770 mm, 0 -> 542 mm
  for (const [sx, m] of [[-1, sideL], [1, sideR]]) {
    const g = flipV(new THREE.PlaneGeometry(d, h));
    const uv = g.attributes.uv;
    // the textures run from the front (column 0) to the back; on the left side the plane's u runs from the back
    for (let i = 0; i < uv.count; i++) { const u = RCAB / BODY + uv.getX(i) * (d / BODY); uv.setX(i, sx > 0 ? u : 1 - u); }
    const p = mesh(sx > 0 ? "SideRight" : "SideLeft", g, m, sx * (W / 2 + 0.0006), S0 + h / 2, xz(BODY / 2));
    p.rotation.y = (sx * Math.PI) / 2;
    cab.add(p);
  }
}
// the energy label: this model's own BEE label, redrawn at 12 px/mm, a die-cut sticker with an arched top, 0.8 mm proud, where
// gallery 1 has it: centre 207 mm right of the middle, its top 730 mm up (ESTIMATED off gallery 1, +-3 mm)
{
  const geo = JSON.parse(fs.readFileSync(`${TM}/label_geo.json`, "utf8"));
  const lw = geo.w_mm / 1000, lh = geo.h_mm / 1000, ary = geo.arch_ry_mm / 1000;
  const sh = new THREE.Shape();
  sh.moveTo(-lw / 2, -lh); sh.lineTo(lw / 2, -lh); sh.lineTo(lw / 2, -ary);
  sh.absellipse(0, -ary, lw / 2, ary, 0, Math.PI, false);
  sh.lineTo(-lw / 2, -lh);
  const g = new THREE.ShapeGeometry(sh, 32);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + lw / 2) / lw, -pos.getY(i) / lh);
  cab.add(mesh("EnergyLabel", g, labelM, 0.207, 0.730, zF + 0.0008));
}
// the back: LG's back photo, straightened (rear.jpg: rows from 875 mm down to 23 mm, columns from the machine's right), over
// the cabinet's back and the console's
const REAR_V = (h) => (0.875 - h) / (0.875 - 0.023);
{
  const w = W - 2 * RCAB, y0 = FT + 0.001, y1 = 0.875;
  const g = flipV(new THREE.PlaneGeometry(w, y1 - y0));
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, RCAB / W + uv.getX(i) * (w / W), REAR_V(y1 - uv.getY(i) * (y1 - y0)));
  const p = mesh("BackDecal", g, backM, 0, (y0 + y1) / 2, xz(BODY) - 0.0006);
  p.rotation.y = Math.PI;
  cab.add(p);
}
// the back of the top cover stands off the cabinet's back at 766-794 mm up, to 562 mm (DZ-13; LG's D' 560), across the recess
// for the inlet (DZ-15: 390 mm, ESTIMATED); the cold water inlet's threaded fitting reaches LG's 585 mm (DZ-13), 33 mm right of
// the middle, 788 mm up (DZ-15)
{
  cab.add(box("RearBracket", 0.39, 0.028, 0.562 - BODY, bracketM, -0.0075, 0.78, xz((BODY + 0.562) / 2)));
  cab.add(cyl("InletThread", 0.0115, 0.0115, D - 0.562, threadM, 0.033, 0.788, xz((0.562 + D) / 2), 24).rotateX(Math.PI / 2));
}

// ── top cover: from the seam up under the lid, open over the tub ──
{
  const s = roundRect(new THREE.Shape(), -W / 2, W / 2, 0, C0[0] + 0.004, RCAB, 0);
  s.holes.push(roundRect(new THREE.Path(), -OPEN.x, OPEN.x, OPEN.f0, OPEN.f1, OPEN.r, OPEN.r));
  cab.add(prism("TopCover", s, flat(J), (x, xf) => tc(xf), coverM, { caps: ["top"], curve: 10 }));
}
// the console: the sloped face, the gold edge, the rounded top, the back straight down (DZ-13 profile). It stands 0.5 mm in from
// the cabinet's sides; its last 12 mm round the cabinet's back corners (DZ-15)
const CW = W - 0.001;
const PROF = [[C0[0], J], [C0[0], C0[1]], [C1[0], C1[1]], [C2[0], C2[1]], [0.503, 0.9032], [0.512, H], [0.527, 0.9037], [0.535, 0.9015],
  [0.5395, 0.897], [0.5415, 0.889], [BODY, 0.878], [BODY, J]];
const profH = (xf) => {
  for (let i = 2; i < PROF.length - 1; i++) {
    const [a, b] = [PROF[i - 1], PROF[i]];
    if (xf >= a[0] && xf <= b[0]) return a[1] + ((xf - a[0]) / Math.max(1e-9, b[0] - a[0])) * (b[1] - a[1]);
  }
  return 0.878;
};
{
  const XB = BODY - RCAB + 0.003;
  cab.add(sideSlab("Console", [...PROF.filter(([xf]) => xf < XB), [XB, profH(XB)], [XB, J]], CW, consoleM));
  const s = roundRect(new THREE.Shape(), -CW / 2, CW / 2, BODY - RCAB, BODY, 0, RCAB - 0.0005);
  cab.add(prism("ConsoleBack", s, flat(J), (x, xf) => profH(xf), consoleM, { caps: ["top"], curve: 8 }));
  // under the 0.5 mm step at each side, a strip closes the cabinet's open top
  // (no face toward the side photo's plane: it would lie 1 mm inside it and flicker, and the photo hides it anyway)
  for (const sx of [-1, 1]) {
    const g = new THREE.BoxGeometry(0.0025, 0.0006, BODY - RCAB - C0[0]);
    const outer = g.groups[sx > 0 ? 0 : 1], idx = Array.from(g.index.array);
    g.setIndex(idx.filter((_, i) => i < outer.start || i >= outer.start + outer.count));
    g.clearGroups();
    cab.add(mesh("SeamSeal", g, coverM, sx * (W / 2 - 0.00175), J - 0.0006, xz((C0[0] + BODY - RCAB) / 2)));
  }
  // the gold edge: a band 5 mm up the slope, 0.6 mm proud of the face (gallery 1, DZ-13)
  const n = [-Math.sin(SL), Math.cos(SL)], t = 0.0006;
  cab.add(sideSlab("ConsoleTrim", [C1, C2, [C2[0] + n[0] * t, C2[1] + n[1] * t], [C1[0] + n[0] * t, C1[1] + n[1] * t]], CW - 0.001, goldM));
}

// ── the control panel: the console's face printed with panel.jpg, the print sharp in pieces 0.9 mm over it ──
const printTex = {};
const onFace = (x, s, h) => new THREE.Vector3(x, C0[1] + s * Math.sin(SL) + h * Math.cos(SL), xz(C0[0] + s * Math.cos(SL) - h * Math.sin(SL)));
{
  const pg = group("PanelPlane", 0, 0, 0);
  pg.position.copy(onFace(0, PS / 2, 0.0006));
  const PW = W - 0.003;
  pg.add(mesh("PanelFace", flipV(new THREE.PlaneGeometry(PW, PS)), panelM, 0, 0, 0));
  for (const [key, d] of Object.entries(JSON.parse(fs.readFileSync(`${TM}/decals.json`, "utf8")))) {
    const [u0, v0, u1, v1] = d.rect;
    pg.add(mesh(`PrintDecal_${key}`, flipV(new THREE.PlaneGeometry((u1 - u0) * PW, (v1 - v0) * PS)), mat(`Print_${key}`, 0xffffff, { rough: 0.12, opacity: 0.999 }),
      -PW / 2 + ((u0 + u1) / 2) * PW, PS / 2 - ((v0 + v1) / 2) * PS, 0.0009));
    printTex[`Print_${key}`] = `${TM}/${d.file}`;
  }
  // the plane stands in x-y; turn it so its +y runs up the slope and its +z out of the face
  pg.rotation.set(-(Math.PI / 2 - SL), 0, 0);
  cab.add(pg);
}

// ── the well: black walls down to the deck (LG's photo of the deck, straight down), the light grey tub ring, the embossed
// drum, the pulsator, the lint filter and the bleach cup ──
const dg = JSON.parse(fs.readFileSync(`${T}/deck_geo.json`, "utf8"));
{
  const wall = roundRect(new THREE.Shape(), -OPEN.x, OPEN.x, OPEN.f0, OPEN.f1, OPEN.r, OPEN.r);
  const ix = OPEN.x - 0.003, i0 = OPEN.f0 + 0.003, i1 = OPEN.f1 - 0.003, ir = OPEN.r - 0.003;
  wall.holes.push(roundRect(new THREE.Path(), -ix, ix, i0, i1, ir, ir));
  cab.add(prism("WellWall", wall, flat(DECK - 0.002), (x, xf) => tc(xf) - 0.0005, wellM, { caps: ["top"] }));
  // the deck: the opening less the tub ring's circle. The ring passes under the well's back wall, so the outline follows the
  // circle's front from where it meets the back edge (no hole crossing the outline)
  const xb = Math.sqrt(ringR ** 2 - (i1 - RC) ** 2), a0 = Math.atan2(i1 - RC, xb);
  const s = new THREE.Shape(), Y = (xf) => xf - zF;
  s.moveTo(xb, Y(i1));
  s.lineTo(ix - ir, Y(i1)); s.absarc(ix - ir, Y(i1 - ir), ir, Math.PI / 2, 0, true);
  s.lineTo(ix, Y(i0 + ir)); s.absarc(ix - ir, Y(i0 + ir), ir, 0, -Math.PI / 2, true);
  s.lineTo(-ix + ir, Y(i0)); s.absarc(-ix + ir, Y(i0 + ir), ir, -Math.PI / 2, -Math.PI, true);
  s.lineTo(-ix, Y(i1 - ir)); s.absarc(-ix + ir, Y(i1 - ir), ir, Math.PI, Math.PI / 2, true);
  s.lineTo(-xb, Y(i1));
  // round the ring's front: in shape coordinates the front is at smaller xf, so the arc runs through angle -90 degrees
  s.absarc(0, Y(RC), ringR, Math.PI - a0, 2 * Math.PI + a0, false);
  const [cx0, cy0, cx1, cy1] = dg.crop;
  cab.add(flatShape("Deck", s, DECK, deckM, (x, xf) => [(dg.cx + x * 1000 * dg.ppm - cx0) / (cx1 - cx0), (dg.front_y - xf * 1000 * dg.ppm - cy0) / (cy1 - cy0)], 48));
  // the tub ring: a wide light grey collar, its lip turned down into the drum
  const ring = new THREE.LatheGeometry([[ringR + 0.002, 0.0005], [0.18, -0.003], [lipR + 0.006, -0.01], [lipR, -0.016], [lipR + 0.004, -0.026], [drumR + 0.001, -0.04]].map(([r, y]) => new THREE.Vector2(r, y)), 96);
  cab.add(mesh("TubRing", ring, ringM, 0, DECK, zc));
  // the drum wall, inward-facing: LG's embossed drum, a tile from DZ-10's right wall, 12 round
  const dw = new THREE.CylinderGeometry(drumR, drumR, drumDepth, 96, 1, true);
  const duv = dw.attributes.uv;
  const uRep = 12, vRep = drumDepth / (((2 * Math.PI * drumR) / uRep) * (330 / 248));
  for (let i = 0; i < duv.count; i++) duv.setXY(i, duv.getX(i) * uRep, 1 - duv.getY(i) * vRep);
  inward(dw);
  cab.add(mesh("EmbossDrum", dw, drumM, 0, drumTop - drumDepth / 2, zc));
  // the floor and the pulsator, mapped straight down with DZ-10: pulsator.jpg's 400 px half width holds the 372 px rim
  const PR = 0.145, RM = (PR * 400) / 372;
  const planar = (geo) => {
    const p = geo.attributes.position, u = geo.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, 0.5 + p.getX(i) / (2 * RM), 0.5 + p.getZ(i) / (2 * RM));
    return geo;
  };
  const fl = new THREE.CircleGeometry(drumR + 0.003, 96); fl.rotateX(-Math.PI / 2);
  cab.add(mesh("DrumFloor", planar(fl), pulsM, 0, drumFloor, zc));
  const dish = new THREE.LatheGeometry([[0, 0.03], [0.018, 0.0295], [0.06, 0.02], [0.12, 0.008], [PR, 0.002], [PR + 0.003, 0]].map(([r, y]) => new THREE.Vector2(r, y)), 96);
  cab.add(mesh("Pulsator", planar(dish), pulsM, 0, drumFloor, zc));
  // the lint filter on the drum wall at the back left (DZ-10, gallery 4)
  {
    const a = (-140 * Math.PI) / 180, w = 0.05, hgt = 0.17;
    const p = mesh("LintFilter", flipV(new THREE.PlaneGeometry(w, hgt)), filterM, Math.cos(a) * (drumR - 0.012), drumTop - 0.02 - hgt / 2, zc + Math.sin(a) * (drumR - 0.012));
    p.rotation.y = -Math.PI / 2 - a;              // facing the drum's axis
    p.add(box("LintFilterBack", w, hgt, 0.01, drawerM, 0, 0, -0.0055));
    cab.add(p);
  }
  // the bleach cup at the front left of the deck (DZ-09): a rounded triangle lid, 4 mm proud, its words on top (bleach_top.jpg)
  {
    const B = JSON.parse(fs.readFileSync(`${T}/bleach_geo.json`, "utf8"));
    const r = 0.008, A = [-0.2083, 0.1496], Bf = [-0.2083, 0.0724], Cr = [-0.1335, 0.0724];
    const sh = new THREE.Shape(), Y = (xf) => xf - zF;
    // corners rounded by r: the front-left right angle, the front-right and back-left sharp ends
    sh.moveTo(Bf[0], Y(Bf[1] + r));
    sh.absarc(Bf[0] + r, Y(Bf[1] + r), r, Math.PI, 1.5 * Math.PI, false);
    sh.lineTo(Cr[0] - r * 0.6, Y(Cr[1]));
    sh.quadraticCurveTo(Cr[0] + r * 0.4, Y(Cr[1]), Cr[0] - r * 0.2, Y(Cr[1] + r * 0.9));
    sh.lineTo(A[0] + r * 0.9, Y(A[1] - r * 0.2));
    sh.quadraticCurveTo(A[0], Y(A[1] + r * 0.4), A[0], Y(A[1] - r * 0.6));
    sh.lineTo(Bf[0], Y(Bf[1] + r));
    const uvf = (x, xf) => [(x * 1000 - B.x0) / (B.x1 - B.x0), (B.f1 - xf * 1000) / (B.f1 - B.f0)];
    cab.add(prism("BleachLid", sh, flat(DECK - 0.001), flat(DECK + 0.004), bleachM, { bev: 0.0015, segs: 2, caps: ["top"], uvf, curve: 10 }));
  }
}

// ── detergent drawer: in the well's back wall under the console, over the back of the tub ring; it slides out toward the front
// (gallery 4: about 170 mm wide, a little left of the middle; ESTIMATED) ──
const DET = { w: 0.17, x: -0.045, h: 0.034, z: xz(OPEN.f1 - 0.004) };
const det = group("DetergentDrawer", DET.x, DECK + 0.004, DET.z);
{
  det.add(mesh("DrawerFace", flipV(new THREE.BoxGeometry(DET.w, DET.h, 0.006)), [drawerM, drawerM, drawerM, drawerM, detM, drawerM], 0, DET.h / 2, -0.003));
  const tz = -0.006 - 0.06;
  det.add(box("DrawerTray", DET.w - 0.006, 0.003, 0.12, drawerM, 0, 0.0015, tz));
  for (const x of [-DET.w / 2 + 0.003, DET.w / 2 - 0.003]) det.add(box("DrawerWall", 0.003, 0.03, 0.12, drawerM, x, 0.015, tz));
  det.add(box("DrawerWall", DET.w - 0.006, 0.03, 0.003, drawerM, 0, 0.015, tz - 0.0585));
  det.add(box("DrawerWall", 0.003, 0.026, 0.11, drawerM, -0.02, 0.013, tz));      // the two cups: powder (left), liquid (right)
}
cab.add(det);

// ── lid: hinged at its back top edge; tempered glass over a black frame with a large window, the glass printed with LG's gold
// flowers (lid_print.png, from DZ-08), a gold edge along its front (gallery 1) ──
const lid = group("Lid", 0, PIV[0], xz(PIV[1]));
{
  const lg = JSON.parse(fs.readFileSync(`${T}/lid_geo.json`, "utf8"));
  const sl = Math.atan(0.094);
  const outline = () => roundRect(new THREE.Shape(), -LX, LX, LID0, LID1, 0.01, 0.004);
  const fr = outline();
  fr.holes.push(roundRect(new THREE.Path(), -LX + 0.035, LX - 0.035, LID0 + 0.035, LID1 - 0.055, 0.02, 0.02));   // ESTIMATED (galleries 3, 5)
  const fm = prism("LidFrame", fr, (x, xf) => lidTop(xf) - LID_T, (x, xf) => lidTop(xf) - GLASS_T, lidM, { bev: 0.002, segs: 1 });
  const gl = prism("LidGlass", outline(), (x, xf) => lidTop(xf) - GLASS_T, (x, xf) => lidTop(xf), glassM, { caps: ["top"], curve: 6 });
  // the print: lid_print.png covers x +-269 mm, xf 3 -> 404 mm, its rows from the back
  const pw = 2 * lg.x_mm / 1000, pd = (lg.f1_mm - lg.f0_mm) / 1000, pxf = (lg.f0_mm + lg.f1_mm) / 2000;
  const pr = mesh("LidPrint", flipV(new THREE.PlaneGeometry(pw, pd / Math.cos(sl))), printM, 0, lidTop(pxf) + 0.0004, xz(pxf));
  pr.rotation.x = -Math.PI / 2 + sl;
  // the gold edge: 4 mm high along the lid's front, at its foot
  const ge = box("LidGoldEdge", 2 * LX - 0.012, 0.004, 0.0016, goldM, 0, lidTop(LID0) - LID_T + 0.002, xz(LID0) + 0.0008);
  for (const m of [fm, gl, pr, ge]) { m.position.y -= PIV[0]; m.position.z -= xz(PIV[1]); lid.add(m); }
}
root.add(lid);

// ── the lid's opening: LG gives 1205 mm high with the lid open (the manual: 1209). The entry's angle is checked here: the
// height it gives and how far the open lid would pass into the console (must be 0) ──
const parts = productParts(PRODUCTS, ID);
{
  const prof = [];
  for (let xf = LID0; xf <= LID1 + 1e-9; xf += 0.005) for (const y of [lidTop(xf), lidTop(xf) - LID_T]) prof.push([y - PIV[0], xz(xf) - xz(PIV[1])]);
  const faceH = (xf) => (xf < C0[0] ? -1 : xf < C1[0] ? C0[1] + (xf - C0[0]) * Math.tan(SL) : xf < BODY ? H : -1);
  const deg = parts.find((p) => p.node === "Lid").angle;
  for (const d of [deg, -100, -105, -108, -110, -112, -115]) {
    const a = (d * Math.PI) / 180;
    let h = 0, pen = 0, back = 0;
    for (const [vy, vz] of prof) {
      const y = PIV[0] + vy * Math.cos(a) - vz * Math.sin(a), zz = xz(PIV[1]) + vy * Math.sin(a) + vz * Math.cos(a), xf = zF - zz;
      h = Math.max(h, y);
      pen = Math.max(pen, faceH(xf) - y);
      back = Math.max(back, xf);
    }
    console.log(`lid open ${d} deg: ${(h * 1000).toFixed(1)} mm high (LG: 1205, manual 1209), ${(pen * 1000).toFixed(1)} mm into the console, reaches ${(back * 1000).toFixed(1)} mm back`);
  }
}

const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
fs.writeFileSync(new URL(`../entries/${ID}.gate.json`, import.meta.url), JSON.stringify({
  sticksOut: "Inlet\\w*",
  why: "LG's D 585 mm is to the water inlet's fitting at the back; the cabinet's back is at 542 mm and the top cover's back stands off it to 562 mm (the manual's D' 560).",
}, null, 2) + "\n");
await exportGLB(root, clips, OUT, {
  SideL: `${T}/side_l.jpg`, SideR: `${T}/side_r.jpg`, BackPanel: `${T}/rear.jpg`, PanelFace: `${TM}/panel.jpg`, ...printTex,
  EnergyLabel: `${TM}/label.jpg`, Deck: `${T}/deck.jpg`, EmbossDrum: `${T}/drum.jpg`, Pulsator: `${T}/pulsator.jpg`,
  LintFilter: `${T}/filter.jpg`, DrawerFace: `${T}/drawer_face.jpg`, LidPrint: `${T}/lid_print.png`, BleachLid: `${T}/bleach_top.jpg`,
}, { dir: `${TEX}/grain`, materials: {
  // Grain (BENCHMARK.md section 10): the gloss Onyx Black cabinet, top cover and console the soft peel; the matt plinth the strong
  // peel; nothing on the panel print, the lid's glass and print, the label or the photo-textured sides
  Body: { type: "peel_soft" }, TopCover: { type: "peel_soft" }, Console: { type: "peel_soft" }, Base: { type: "peel_strong" },
} });
