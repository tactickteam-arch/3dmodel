// Samsung WA80F08B3BTL (8 kg, Black Caviar) and WA80F10B3NTL (10 kg, Brushed Navy; and WA80F10B3BTL, Black Caviar): top-load
// washing machines with AI Wash, an internal heater (Hygiene Steam), Super Speed and a door lock. One builder for both: the
// product comes from the entry it is given (CFG below).
// Built to Samsung's sizes: 540 W x 988 H x 568 D mm (8 kg) and 540 W x 1008 H x 568 D mm (10 kg) (Samsung India's spec pages
// and the user manual DC68-04429E-05, which gives both), and to Samsung's own galleries for these codes. The body is the
// WA80F08S2CTL's and WA80F08E2CTL's (make_samsung_wa80.mjs, make_samsung_wa80e2.mjs): Samsung's galleries for the codes carry
// the same side, three-quarter and drum pictures. These codes differ in: their control panel (Hygiene Steam and Stain Wash
// keys, a door-lock lamp: tex_samsung_wa80b3.py); a chrome strip along the lid's front edge ("Tempered Glass + Chrome deco");
// a clearer lid glass; an STS (stainless steel) Dual Storm pulsator with six broad vanes and a chrome hub; the blue dome cap
// right of the detergent box (as the S2); and the door lock's dark plate on the panel housing's face, seen with the lid open.
// The 10 kg is 20 mm taller (the manual): Samsung's 10 kg pictures are the 8 kg's, recoloured, so where the 20 mm go can't be
// seen; it is put in the cabinet's straight walls (ESTIMATED). Every size not published by Samsung is measured off Samsung's
// side photo, scaled to the published height and depth (private/research/samsung_wa80/NOTES.md, private/research/samsung_wa80b3/NOTES.md).
// usage: node make_samsung_wa80b3.mjs <entry.json> <tex dir> <out.glb>
import { THREE, mat, mesh, box, faced, group, flipV, inward, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";
import fs from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsVariants } from "@gltf-transform/extensions";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = JSON.parse(fs.readFileSync(PRODUCTS, "utf8")).products[0].id;

// the colours Samsung sells each code in (Samsung India's pages for WA80F08B3BTL, WA80F10B3NTL and WA80F10B3BTL): the cabinet,
// its sides and the top cover take the colour; on Brushed Navy the tub cover and the detergent box are navy too (Samsung's
// lid-open pictures of it), on Black Caviar they are black. Colours sampled off Samsung's pictures at the same pixels as the
// Deep Charcoal WA80F08S2CTL's (50, 50, 53) and scaled by the ratio (ESTIMATED, NOTES.md). Samsung's renders show no grain on
// Brushed Navy at their size: it gets the cabinet's soft peel, as the others.
const CFG = {
  "samsung-wa80f08b3btl": { slug: "samsung_wa80b3", H: 0.988, finishes: [
    { name: "Black Caviar", body: 0x242325, top: 0x1b1b1d, tub: 0x18181a, det: 0x0c0c0e, suf: "" }] },
  "samsung-wa80f10b3ntl": { slug: "samsung_wa80b3_10", H: 1.008, finishes: [
    { name: "Brushed Navy", body: 0x212834, top: 0x191e27, tub: 0x1f2632, det: 0x12161c, suf: "" },
    { name: "Black Caviar", body: 0x242325, top: 0x1b1b1d, tub: 0x18181a, det: 0x0c0c0e, suf: "_bc" }] },
}[ID];
if (!CFG) throw new Error(`make_samsung_wa80b3.mjs builds samsung-wa80f08b3btl and samsung-wa80f10b3ntl, not ${ID}`);
const T = `${TEX}/${CFG.slug}`;
const FINISHES = CFG.finishes, F0 = FINISHES[0];

// ── size (metres); z runs front (+) to back (-), xf is the distance from the front edge ──
const W = 0.54, H = CFG.H, D = 0.568;
const EX = H - 0.988;                                          // the 10 kg's extra 20 mm, in the cabinet's walls (ESTIMATED)
const zF = D / 2, zB = -D / 2;
const xz = (xf) => zF - xf;
const plinthTop = 0.0994, cabTop = 0.805 + EX;
const HX = 0.411;                                              // the control panel's housing starts here
const seat = (xf) => 0.8632 + EX + 0.0752 * Math.min(xf, HX);       // top of the top cover: the lid sits on it
const crease = (xf) => 0.8446 + EX + 0.0789 * xf;                   // the step along the top cover's side
const lidTop = (xf) => 0.8819 + EX + 0.1286 * xf;                   // the lid's upper surface
const LID0 = 0.009, LID1 = 0.409;                              // lid front and back edges
const WELL = { x: 0.236, f0: 0.045, f1: 0.405, r: 0.04 };       // the opening under the lid
const floorY = 0.838 + EX;                                          // the black tub cover round the tub opening
const tubR = 0.178, tubXf = 0.225, dz = xz(tubXf);             // the round opening into the tub
const drumR = 0.2, drumTop = floorY - 0.046, drumDepth = 0.43 + EX, drumFloor = drumTop - drumDepth;

// ── materials ──
const bodyM = mat("Body", F0.body, { rough: 0.5 });              // the first colour, as its side texture
const sideL = mat("SideL", 0xffffff, { rough: 0.5 });
const sideR = mat("SideR", 0xffffff, { rough: 0.5 });
const coverM = mat("TopCover", F0.top, { rough: 0.5 });
const black = mat("BlackPlastic", 0x141416, { rough: 0.38 });
const plinthM = mat("Plinth", 0x1b1b1d, { rough: 0.75 });
const footM = mat("Foot", 0x101112, { rough: 0.8 });
const glassM = mat("LidGlass", 0x08090b, { rough: 0.05, opacity: 0.84, side: THREE.DoubleSide });   // lighter than the E2's (0.88): Samsung's photos of these codes show the drum and pulsator through it, darkened (ESTIMATED)
const panelM = mat("PanelFace", 0xffffff, { rough: 0.18 });
const ringM = mat("PowerRing", 0x9a9ba0, { rough: 0.3 });
const tubCover = mat("TubCover", F0.tub, { rough: 0.35 });
const tubGrey = mat("TubGrey", 0x9a9ca2, { rough: 0.45, side: THREE.DoubleSide });
const drumM = mat("DiamondDrum", 0xffffff, { rough: 0.35, metal: 0.25, side: THREE.DoubleSide });
const baseM = mat("DrumBase", 0xd6d8dc, { rough: 0.45 });
const pulsM = mat("Pulsator", 0xffffff, { rough: 0.26, metal: 0.45, side: THREE.DoubleSide });   // brushed steel: the texture carries its grey
const vaneM = mat("PulsatorVane", 0xb5b9be, { rough: 0.25, metal: 0.45 });   // a shade darker than the dish, as in the photo
const chrome = mat("Chrome", 0xc9ccd1, { metal: 1, rough: 0.16 });
const filterM = mat("MagicFilter", 0xffffff, { rough: 0.5 });
const filterFrame = mat("FilterFrame", 0x96989d, { rough: 0.5 });
const detBlack = mat("DetergentBox", F0.det, { rough: 0.2 });
const detM = mat("DetergentFace", 0xffffff, { rough: 0.35 });
const blueM = mat("BluePlastic", 0x5f8fcf, { rough: 0.3 });
const detBlackLock = mat("DoorLock", 0x0b0b0c, { rough: 0.22 });
const hose = mat("DrainHose", 0x2b2c2f, { rough: 0.6 });
const cordM = mat("Cord", 0x2a2b2e, { rough: 0.6 });
const plugM = mat("Plug", 0x2c2d30, { rough: 0.5 });
const pinM = mat("Pin", 0xb7bbc0, { metal: 0.9, rough: 0.3 });

const cyl = (name, rt, rb, h, m, x, y, z, seg = 24) => mesh(name, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);

// a side profile (points [xf, y]) extruded across a width w, centred on x = 0 (from the reference builder)
function sideSlab(name, pts, w, material) {
  const s = new THREE.Shape();
  pts.forEach(([xf, y], i) => (i ? s.lineTo(xf, y) : s.moveTo(xf, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
  g.rotateY(Math.PI / 2);                  // shape x (the distance from the front) now runs toward -z, the extrusion along +x
  g.translate(-w / 2, 0, zF);
  return mesh(name, g, material);
}

// a rounded rectangle seen from above, in shape coordinates (x, xf - zF), front corners rf, back corners rb
function roundRect(p, x0, x1, f0, f1, rf, rb) {
  const Y0 = f0 - zF, Y1 = f1 - zF;
  p.moveTo(x0 + rf, Y0);
  p.lineTo(x1 - rf, Y0); p.absarc(x1 - rf, Y0 + rf, rf, -Math.PI / 2, 0, false);
  p.lineTo(x1, Y1 - rb); p.absarc(x1 - rb, Y1 - rb, rb, 0, Math.PI / 2, false);
  p.lineTo(x0 + rb, Y1); p.absarc(x0 + rb, Y1 - rb, rb, Math.PI / 2, Math.PI, false);
  p.lineTo(x0, Y0 + rf); p.absarc(x0 + rf, Y0 + rf, rf, Math.PI, 1.5 * Math.PI, false);
  return p;
}

// A plan shape stood up between two heights that each follow the side profile: bot(xf) and top(xf). The shape is extruded
// upward, then every vertex is lifted to its place between the two. The bevel is kept inside the outline (bevelOffset = -bevel),
// so the bevelled part is exactly as big as its outline (the WA70 lid had grown by its bevel). caps picks the caps to keep.
function prism(name, shape, bot, top, material, { bev = 0, caps = ["top", "bottom"], curve = 8 } = {}) {
  const t0 = 0.02;
  const g0 = new THREE.ExtrudeGeometry(shape, { depth: t0, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelOffset: -bev, bevelSegments: 2, curveSegments: curve });
  const pos = g0.attributes.position, nor = g0.attributes.normal, uv = g0.attributes.uv;
  const P = [], N = [], U = [];
  const slope = (f, xf) => (f(xf + 1e-4) - f(xf - 1e-4)) / 2e-4;
  for (const gr of g0.groups) for (let i = gr.start; i < gr.start + gr.count; i += 3) {
    if (gr.materialIndex === 0) {
      const zc = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
      if (!caps.includes(zc > t0 / 2 ? "top" : "bottom")) continue;
    }
    for (let k = i; k < i + 3; k++) {
      const X = pos.getX(k), Y = pos.getY(k), Z = pos.getZ(k);
      const xf = zF + Y, f = (Z + bev) / (t0 + 2 * bev);
      const yb = bot(xf), yt = top(xf);
      P.push(X, yb + f * (yt - yb), -Y);
      // walls keep their (horizontal) normals; caps lean with the slope they now follow
      let n = [nor.getX(k), nor.getZ(k), -nor.getY(k)];
      if (Math.abs(n[1]) > 0.98) {
        const b = n[1] > 0 ? slope(top, xf) : slope(bot, xf);
        const s = Math.sign(n[1]), l = Math.hypot(1, b);
        n = [0, s / l, (s * b) / l];
      }
      N.push(...n);
      U.push(uv.getX(k), uv.getY(k));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  return mesh(name, mergeVertices(g, 1e-6), material);        // indexed: shared corners stored once (the Apple file's size)
}

const root = group("SamsungWA80B3");
const cab = group("Cabinet");
root.add(cab);

// ── base: the black plinth (taller skirt at the front with a notch in the middle) and four levelling feet ──
// the plinth stands 6-9 mm inside the cabinet's sides; its side ends 39 mm above the floor, the front skirt 16 mm, the rear 43 mm
cab.add(sideSlab("Plinth", [[0.007, plinthTop], [0.007, 0.031], [0.128, 0.031], [0.128, 0.039], [0.497, 0.039], [0.502, 0.043], [0.561, 0.043], [0.561, plinthTop]], W - 0.014, plinthM));
for (const sx of [-1, 1]) cab.add(box("PlinthSkirt", 0.12, 0.015, 0.121, plinthM, sx * 0.203, 0.0235, xz(0.0675)));
cab.add(box("PlinthBase", W - 0.044, 0.015, 0.369, plinthM, 0, 0.0315, xz(0.3125)));
for (const sx of [-1, 1]) {
  cab.add(cyl("Foot", 0.018, 0.018, 0.016, footM, sx * 0.222, 0.008, xz(0.051), 20));                  // front feet under the skirt
  cab.add(cyl("Foot", 0.019, 0.019, 0.021, footM, sx * 0.222, 0.0105, xz(0.521), 20));                 // rear feet: a foot and a collar
  cab.add(cyl("FootCollar", 0.016, 0.016, 0.022, footM, sx * 0.222, 0.032, xz(0.521), 20));
}

// ── cabinet: Deep Charcoal, rounded corners; the side panels' relief is Samsung's side photo, laid on each side ──
{
  const s = roundRect(new THREE.Shape(), -W / 2, W / 2, 0, D, 0.011, 0.011);
  cab.add(prism("Cabinet", s, () => plinthTop, () => cabTop, bodyM, { caps: [] }));
  const R = 0.011, d = D - 2 * R, h = cabTop - plinthTop - 0.002;
  for (const [sx, m] of [[-1, sideL], [1, sideR]]) {
    const g = flipV(new THREE.PlaneGeometry(d, h));
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, R / D + uv.getX(i) * (d / D));          // the photo covers the full depth
    const p = mesh("SideDecal", g, m, sx * (W / 2 + 0.0006), plinthTop + 0.001 + h / 2, 0);
    p.rotation.y = sx * Math.PI / 2;
    cab.add(p);
  }
  // each colour's own energy label goes on with add_label.mjs (pipeline/entries/<id>.label.json)
}

// ── top cover: a full-width band up to the crease, a slightly narrower band above it up to the lid seat, both open over the tub ──
{
  const well = () => roundRect(new THREE.Path(), -WELL.x, WELL.x, WELL.f0, WELL.f1, WELL.r, WELL.r);
  const low = roundRect(new THREE.Shape(), -W / 2, W / 2, 0, D, 0.011, 0.011); low.holes.push(well());
  cab.add(prism("TopCoverLow", low, () => cabTop, crease, coverM, { caps: ["top"] }));
  const high = roundRect(new THREE.Shape(), -0.264, 0.264, 0.004, 0.562, 0.009, 0.009); high.holes.push(well());
  cab.add(prism("TopCoverHigh", high, crease, seat, coverM, { caps: ["top"] }));
}

// ── the well: the black tub cover with the round tub opening, the grey tub ring, the diamond drum and everything in it ──
{
  const fs = new THREE.Shape();
  fs.moveTo(-WELL.x, -(WELL.f1 - WELL.f0) / 2); fs.lineTo(WELL.x, -(WELL.f1 - WELL.f0) / 2); fs.lineTo(WELL.x, (WELL.f1 - WELL.f0) / 2); fs.lineTo(-WELL.x, (WELL.f1 - WELL.f0) / 2); fs.closePath();
  const hole = new THREE.Path(); hole.absarc(0, tubXf - (WELL.f0 + WELL.f1) / 2, tubR, 0, Math.PI * 2, true); fs.holes.push(hole);
  const fg = new THREE.ShapeGeometry(fs, 64);
  fg.rotateX(-Math.PI / 2);
  cab.add(mesh("TubCover", fg, tubCover, 0, floorY, xz((WELL.f0 + WELL.f1) / 2)));
  // tub ring: the light-grey balancer collar from the opening down to the drum
  const ring = new THREE.LatheGeometry([[0.184, 0.001], [0.178, -0.003], [0.177, -0.012], [0.185, -0.028], [drumR, -0.04], [drumR, -0.047]].map(([r, y]) => new THREE.Vector2(r, y)), 72);
  cab.add(mesh("TubRing", ring, tubGrey, 0, floorY, dz));
  // drum wall, inward-facing: the 2nd Diamond pattern, six tiles round, square tiles
  const g = new THREE.CylinderGeometry(drumR, drumR, drumDepth, 72, 1, true);
  const uv = g.attributes.uv;
  const uRep = 6, vRep = drumDepth / ((2 * Math.PI * drumR) / uRep);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uRep, 1 - uv.getY(i) * vRep);
  inward(g);
  cab.add(mesh("DiamondDrum", g, drumM, 0, drumTop - drumDepth / 2, dz));
  // drum floor: a light ring with twelve raised nubs round the pulsator
  // 3 mm wider than the drum and 72-sided: a 64-sided floor at drumR left hairline slits to the background at the wall
  const fl = new THREE.CircleGeometry(drumR + 0.003, 72); fl.rotateX(-Math.PI / 2);
  cab.add(mesh("DrumFloor", fl, baseM, 0, drumFloor, dz));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    const n = box("FloorNub", 0.026, 0.03, 0.022, baseM, Math.cos(a) * 0.174, drumFloor + 0.015, dz + Math.sin(a) * 0.174);
    n.rotation.y = -a; cab.add(n);
  }
  // the STS Dual Storm pulsator (Samsung's photo of WA80F08B3BTL's pulsator, seen from above): a brushed steel dish (its
  // holes are the texture), six broad vanes, narrow at the hub and widest at the rim, at 0, 60 ... 300 degrees between the
  // six groups of holes, and a chrome hub. The vanes' height and the hub's size are ESTIMATED (the photo is from straight above).
  const PR = 0.15;
  const dprof = [[0.0, 0.032], [0.03, 0.031], [0.09, 0.02], [0.14, 0.006], [PR, 0.0]];
  const dish = new THREE.LatheGeometry(dprof.map(([r, y]) => new THREE.Vector2(r, y)), 64);
  { const p = dish.attributes.position, u = dish.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0.5 + p.getX(i) / (2 * PR), 0.5 + p.getZ(i) / (2 * PR)); }
  cab.add(mesh("Pulsator", dish, pulsM, 0, drumFloor + 0.002, dz));
  const dishY = (r) => { for (let i = 1; i < dprof.length; i++) if (r <= dprof[i][0]) { const [r0, y0] = dprof[i - 1], [r1, y1] = dprof[i]; return y0 + ((r - r0) / (r1 - r0)) * (y1 - y0); } return 0; };
  // each vane a rounded ridge from under the hub to the dish's rim: 18 mm wide at the hub, 63 mm at the rim (the photo's), 11 mm
  // tall at its ends and 16 mm in the middle, closing steeply at the rim (and under the hub); its foot follows the dish's curve.
  // The photo shows each vane clear to the rim (a ridge that faded out toward the rim read as a short petal).
  const R0 = 0.012, R1 = 0.142, VH = 0.016, NT = 28, NS = 14;
  const vw = (t) => 0.018 + 0.045 * (1 - (1 - t) ** 2);
  const vh = (t) => VH * (0.7 + 0.3 * Math.sin(Math.PI * t)) * Math.min(1, t / 0.08, (1 - t) / 0.1) ** 0.5;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3, P = [], U = [], I = [];
    for (let it = 0; it <= NT; it++) for (let is = 0; is <= NS; is++) {
      const t = it / NT, sv = -1 + (2 * is) / NS, x = R0 + t * (R1 - R0), z = (sv * vw(t)) / 2;
      P.push(x, dishY(Math.hypot(x, z)) - 0.001 + vh(t) * (1 - sv * sv) ** 0.6, z);
      U.push(t, (sv + 1) / 2);
    }
    for (let it = 0; it < NT; it++) for (let is = 0; is < NS; is++) {
      const p = it * (NS + 1) + is, q = p + NS + 1;
      I.push(p, p + 1, q, p + 1, q + 1, q);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I); g.computeVertexNormals();
    const v = mesh("PulsatorVane", g, vaneM, 0, drumFloor + 0.002, dz);
    v.rotation.y = -a;
    cab.add(v);
  }
  cab.add(cyl("PulsatorHub", 0.02, 0.022, 0.012, chrome, 0, drumFloor + 0.002 + 0.032 + 0.004, dz, 32));
  const hc = new THREE.SphereGeometry(0.016, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2); hc.scale(1, 0.35, 1);
  cab.add(mesh("PulsatorHub", hc, chrome, 0, drumFloor + 0.002 + 0.032 + 0.01, dz));
  // Magic Filter on one side of the drum wall (honeycomb mesh in a grey frame); a plain moulded panel on the opposite side
  const mf = mesh("MagicFilter", flipV(new THREE.BoxGeometry(0.014, 0.2, 0.075)), [filterFrame, filterM, filterFrame, filterFrame, filterFrame, filterFrame], drumR - 0.009, drumTop - 0.135, dz);
  cab.add(mf);
  cab.add(box("DrumPanel", 0.01, 0.4, 0.07, baseM, -drumR + 0.007, drumTop - drumDepth / 2 - 0.01, dz));
  // fabric softener cup on the rim of the drum (front right in Samsung's lid-open photo)
  const sc = box("SoftenerCup", 0.034, 0.008, 0.02, blueM, Math.cos(0.75) * 0.183, floorY - 0.012, dz + Math.sin(0.75) * 0.183);
  sc.rotation.y = -0.75 - Math.PI / 2; cab.add(sc);
  // the bleach compartment's blue dome cap and the dark knob beside it, on the tub cover right of the detergent box (Samsung's
  // lid-open pictures of these codes: as the S2's)
  cab.add(cyl("BleachRing", 0.031, 0.031, 0.006, detBlack, 0.144, floorY + 0.003, xz(0.37), 32));
  const bc = new THREE.SphereGeometry(0.022, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2); bc.scale(1, 0.85, 1);
  cab.add(mesh("BleachCap", bc, blueM, 0.144, floorY + 0.005, xz(0.37)));
  const kn = new THREE.SphereGeometry(0.012, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  cab.add(mesh("TubKnob", kn, detBlack, 0.212, floorY + 0.001, xz(0.37)));
  // the detergent box's housing: a shelf over the back of the opening and a hood the drawer slides under
  cab.add(box("DetShelf", 0.196, 0.002, 0.075, detBlack, 0, floorY + 0.0005, xz(0.3675)));
  // the hood is a shell, its top and its two sides, open at the front and back: the drawer's cups and impellers slide out
  // of it (a solid block had them cutting through its front face as the drawer opened, gate check parts-motion). From
  // outside it looks as the block did; the drawer's sloped face covers its open front when shut.
  cab.add(box("DetHood", 0.196, 0.003, 0.045, detBlack, 0, floorY + 0.004 + 0.0515 - 0.0015, xz(0.3825)));
  for (const sx of [-1, 1]) cab.add(box("DetHood", 0.003, 0.0515, 0.045, detBlack, sx * (0.098 - 0.0015), floorY + 0.004 + 0.02575, xz(0.3825)));
}

// ── lid: hinged at its back edge, a black frame round a large tinted glass window; it sits 2 mm over the top cover ──
const PIV = [0.9335 + EX, LID1];
const lid = group("Lid", 0, PIV[0], xz(PIV[1]));
{
  const s = roundRect(new THREE.Shape(), -0.258, 0.258, LID0, LID1, 0.022, 0.006);
  s.holes.push(roundRect(new THREE.Path(), -0.233, 0.233, 0.049, 0.4, 0.008, 0.008));
  // the frame's underside reaches 2.5 mm into the top cover (hidden there): a lid 2 mm over the cover left a slit along both sides
  // that showed the background through from the side; the frame's bevel still draws the lid line. 1.5 mm left pinholes along the open lid's side edge. Opening lifts it clear at once.
  const fr = prism("LidFrame", s, (xf) => seat(xf) - 0.0025, lidTop, black, { bev: 0.003, curve: 5 });
  fr.geometry.translate(0, -PIV[0], -xz(PIV[1]));
  lid.add(fr);
  // the tempered glass: one sloped pane just under the frame's top
  const slope = Math.atan(0.1286), f0 = 0.046, f1 = 0.403, wxf = (f0 + f1) / 2;
  const pane = mesh("LidWindow", new THREE.PlaneGeometry(0.472, (f1 - f0) / Math.cos(slope)), glassM, 0, lidTop(wxf) - 0.0025 - PIV[0], xz(wxf) - xz(PIV[1]));
  pane.rotation.x = -Math.PI / 2 + slope;
  lid.add(pane);
  // the chrome strip along the lid's top front edge, round its front corners and a little way back each side, thinning to
  // nothing at its ends (Samsung's three-quarter and front pictures of these codes: "Tempered Glass + Chrome deco"). Its
  // section is ESTIMATED: a 1.6 mm bead on the frame's bevelled edge.
  {
    const ins = 0.0012, X = 0.258 - ins, F = LID0 + ins, R = 0.022 - ins, back = 0.03;
    const plan = [[-X, F + R + back]];
    for (let k = 0; k <= 8; k++) { const t = Math.PI + (k / 8) * (Math.PI / 2); plan.push([-X + R + R * Math.cos(t), F + R + R * Math.sin(t)]); }
    for (let k = 0; k <= 8; k++) { const t = 1.5 * Math.PI + (k / 8) * (Math.PI / 2); plan.push([X - R + R * Math.cos(t), F + R + R * Math.sin(t)]); }
    plan.push([X, F + R + back]);
    const pts = plan.map(([x, f]) => new THREE.Vector3(x, lidTop(f) - ins - PIV[0], xz(f) - xz(PIV[1])));
    const path = new THREE.CatmullRomCurve3(pts, false, "centripetal", 0);
    const SEG = 160, RAD = 8;
    const tg = new THREE.TubeGeometry(path, SEG, 0.0016, RAD, false);
    const p = tg.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const u = Math.floor(k / (RAD + 1)) / SEG, c = path.getPointAt(u);
      const taper = Math.min(1, u / 0.06, (1 - u) / 0.06);
      p.setXYZ(k, c.x + (p.getX(k) - c.x) * taper, c.y + (p.getY(k) - c.y) * taper, c.z + (p.getZ(k) - c.z) * taper);
    }
    tg.computeVertexNormals();
    lid.add(mesh("LidChrome", tg, chrome));
  }
}
root.add(lid);

const printTex = {};
// ── rear control panel: the black housing behind the lid, the panel glass on its slope (Samsung's own layout) ──
{
  const prof = [[HX, 0.87], [HX, 0.9345], [0.5073, 0.9864], [0.5125, 0.988], [0.551, 0.941], [0.5555, 0.914], [0.5641, 0.898], [0.566, 0.888], [0.566, 0.87]].map(([xf, y]) => [xf, y + EX]);
  cab.add(sideSlab("PanelHousing", prof, 0.524, black));
  // the door lock: a dark rounded plate in the middle of the housing's front face, seen with the lid open (Samsung's lid-open
  // pictures of these codes; the E2 and S2 have none). About 80 x 24 mm, measured against the lid's width (ESTIMATED).
  {
    const s = new THREE.Shape(), w = 0.08, h = 0.024, r = 0.005;
    s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.absarc(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0, false);
    s.lineTo(w / 2, h / 2 - r); s.absarc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2, false);
    s.lineTo(-w / 2 + r, h / 2); s.absarc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(-w / 2, -h / 2 + r); s.absarc(-w / 2 + r, -h / 2 + r, r, Math.PI, 1.5 * Math.PI, false);
    cab.add(mesh("DoorLock", new THREE.ShapeGeometry(s, 6), detBlackLock, 0, 0.905 + EX, xz(HX) + 0.0004));
  }
  const p0 = [HX, 0.9345 + EX], p1 = [0.5073, 0.9864 + EX];
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
  const pg = group("PanelPlane", 0, (p0[1] + p1[1]) / 2, xz((p0[0] + p1[0]) / 2));
  pg.rotation.x = ang;                      // tilted up toward the back, its face toward the shopper
  pg.position.y += 0.0013 * Math.cos(ang); pg.position.z += 0.0013 * Math.sin(ang);
  const face = mesh("PanelFace", flipV(new THREE.PlaneGeometry(0.505, len)), panelM, 0, 0, 0);
  face.rotation.x = -Math.PI / 2;
  pg.add(face);
  // the print sharp: the panel drawn again at 12 px/mm (tex_samsung_wa80b3.py --hi), its inked part laid in pieces on planes 0.9 mm
  // over the face, each over the same rectangle of the face's UVs (decals.json), so it lands exactly on panel.jpg's own print
  for (const [key, d] of Object.entries(JSON.parse(fs.readFileSync(`${T}/decals.json`, "utf8")))) {
    const [u0, v0, u1, v1] = d.rect;
    const dm = mesh(`PrintDecal_${key}`, flipV(new THREE.PlaneGeometry((u1 - u0) * 0.505, (v1 - v0) * len)), mat(`Print_${key}`, 0xffffff, { rough: 0.18 }),
      -0.505 / 2 + ((u0 + u1) / 2) * 0.505, 0.0009, -(len / 2 - ((v0 + v1) / 2) * len));
    dm.rotation.x = -Math.PI / 2;
    pg.add(dm);
    printTex[`Print_${key}`] = `${T}/${d.file}`;
  }
  // the Washing Cycles ring, raised (0.8 mm over the print decals): photo px (787.0, 473.5), radii 89.3-92.2 px, at 3.80 px/mm on a panel 1920 x 416 px from y 268
  const mm = 3.8, u = (787.0 - 960) / mm / 1000, v = (473.5 - (268 + 208)) / mm / 1000 * (len / 0.1095);
  const ring = mesh("PowerRing", new THREE.RingGeometry(89.3 / mm / 1000, 92.2 / mm / 1000, 72), ringM, u, 0.0017, v);
  ring.rotation.x = -Math.PI / 2; pg.add(ring);
  root.add(pg);
}

// ── detergent box: a drawer at the back of the tub cover, a sloped gloss face, two cups with blue BubbleStorm impellers ──
const det = group("DetergentBox", 0, floorY + 0.0025, xz(0.37));     // 1 mm over the shelf
{
  const tilt = (70 * Math.PI) / 180;                      // the 66 mm face leans back 20 degrees, its lip just over the hood
  const fh = 0.066, fz = 0.035;                            // the face's lower edge, 35 mm in front of the drawer's centre
  const face = mesh("DetFace", flipV(new THREE.BoxGeometry(0.18, fh, 0.006)), [detBlack, detBlack, detBlack, detBlack, detM, detBlack], 0, 0, 0);
  face.position.set(0, (fh / 2) * Math.sin(tilt), fz - (fh / 2) * Math.cos(tilt));
  face.rotation.x = -(Math.PI / 2 - tilt);
  det.add(face);
  // the tray behind the face (hidden under the hood when shut): floor, walls and the divider between the two cups
  // (deep cups, as in Samsung's photo of the open box; the walls end 13 mm in front of the centre, behind the face)
  const tz = -0.016;
  det.add(box("DetTray", 0.172, 0.003, 0.058, detBlack, 0, 0.0015, tz));
  for (const sx of [-1, 0, 1]) det.add(box("DetWall", 0.003, 0.047, 0.058, detBlack, sx * 0.0845, 0.0265, tz));
  det.add(box("DetWall", 0.172, 0.047, 0.003, detBlack, 0, 0.0265, tz - 0.0275));
  for (const sx of [-1, 1]) {
    // the BubbleStorm impeller stands on a post near the rim of its cup, six pitched blades round a hub
    det.add(cyl("Impeller", 0.006, 0.006, 0.039, blueM, sx * 0.043, 0.0225, tz, 14));
    det.add(cyl("Impeller", 0.009, 0.009, 0.008, blueM, sx * 0.043, 0.04, tz, 16));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const b = box("Impeller", 0.022, 0.003, 0.009, blueM, sx * 0.043 + Math.cos(a) * 0.016, 0.04, tz + Math.sin(a) * 0.016);
      b.rotation.order = "YXZ"; b.rotation.y = -a; b.rotation.x = 0.5; det.add(b);
    }
  }
}
cab.add(det);

// ── the back: the water inlet valve at the top, the power cord with its 3-pin plug, the drain hose (from the manual's drawing) ──
{
  cab.add(box("InletValve", 0.05, 0.047, 0.012, black, 0.19, 0.8565 + EX, zB - 0.0032));
  for (let i = 0; i < 4; i++) cab.add(box("InletRib", 0.054, 0.003, 0.004, black, 0.19, 0.84 + EX + i * 0.011, zB - 0.0105));
  cab.add(cyl("InletThread", 0.011, 0.011, 0.016, black, 0.19, 0.8 + EX, zB - 0.004, 18).rotateX(Math.PI / 2));
  const cp = [[0.215, 0.3], [0.238, 0.22], [0.224, 0.14], [0.17, 0.12], [0.1, 0.115]].map(([x, y]) => new THREE.Vector3(x, y, zB - 0.006));
  cab.add(mesh("PowerCord", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cp, false, "centripetal"), 70, 0.004, 6, false), cordM));
  cab.add(mesh("Plug", new THREE.BoxGeometry(0.045, 0.042, 0.02), plugM, 0.095, 0.115, zB - 0.016));
  for (const [dx, dy] of [[0, 0.0105], [-0.0095, -0.0065], [0.0095, -0.0065]]) cab.add(cyl("PlugPin", 0.0026, 0.0026, 0.016, pinM, 0.095 + dx, 0.115 + dy, zB - 0.034, 10).rotateX(Math.PI / 2));
  const hp = [[0.2, 0.13], [0.232, 0.085], [0.226, 0.035], [0.17, 0.0135], [0.09, 0.0125]].map(([x, y]) => new THREE.Vector3(x, y, zB - 0.016));
  cab.add(mesh("DrainHose", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hp, false, "centripetal"), 60, 0.0105, 10, false), hose));
}

const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
await exportGLB(root, clips, OUT, {
  SideL: `${T}/side_l.jpg`, SideR: `${T}/side.jpg`, PanelFace: `${T}/panel.jpg`, ...printTex,
  DiamondDrum: `${T}/drum.jpg`, Pulsator: `${T}/pulsator.jpg`, DetergentFace: `${T}/detergent.jpg`, MagicFilter: `${T}/filter.jpg`,
}, { dir: `${TEX}/grain`, materials: {
  // Grain (BENCHMARK.md section 10): painted cabinet, sides and top cover get the soft peel; the black lid frame
  // and panel housing are smooth gloss plastic in Samsung's photos (the strong peel read as pebbled leather): the soft peel too;
  // the matt moulded plinth the strong peel; nothing on the panel glass or the label, which carry print
  Body: { type: "peel_soft" }, SideL: { type: "peel_soft" }, SideR: { type: "peel_soft" }, TopCover: { type: "peel_soft" },
  BlackPlastic: { type: "peel_soft" }, Plinth: { type: "peel_strong" },
} });

// ── the colours as material variants (KHR_materials_variants), the first colour as built: each other colour gets its own copy
// of the cabinet, top cover, side, tub cover and detergent box materials (as make_samsung_wa80bg.mjs does). One colour: none ──
if (FINISHES.length > 1) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.readBinary(new Uint8Array(fs.readFileSync(OUT)));
  const ext = doc.createExtension(KHRMaterialsVariants);
  const vs = FINISHES.map((f) => ext.createVariant(f.name));
  const lin = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  const texs = new Map();
  const tex = (file) => {
    if (!texs.has(file)) texs.set(file, doc.createTexture(file.split("/").pop().replace(/\.\w+$/, "")).setImage(new Uint8Array(fs.readFileSync(file))).setMimeType(file.endsWith(".png") ? "image/png" : "image/jpeg"));
    return texs.get(file);
  };
  const mats = doc.getRoot().listMaterials(), named = (n) => mats.find((m) => m.getName() === n);
  const SET = {
    Body: (m, f) => m.setBaseColorFactor([...lin(f.body), 1]),
    TopCover: (m, f) => m.setBaseColorFactor([...lin(f.top), 1]),
    SideL: (m, f) => m.setBaseColorTexture(tex(`${T}/side_l${f.suf}.jpg`)),
    SideR: (m, f) => m.setBaseColorTexture(tex(`${T}/side${f.suf}.jpg`)),
    TubCover: (m, f) => m.setBaseColorFactor([...lin(f.tub), 1]),
    DetergentBox: (m, f) => m.setBaseColorFactor([...lin(f.det), 1]),
  };
  const alt = {};
  for (const [name, set] of Object.entries(SET)) {
    const b = named(name);
    if (!b) throw new Error(`no material ${name}`);
    alt[name] = FINISHES.map((f, i) => {
      if (!i) return b;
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
