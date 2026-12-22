// Godrej Edge Rio WS EDGE RIO 100 5.0, 10 kg 5 star semi-automatic (twin-tub) washing machine, Slate Grey (its one colour).
// Built to Godrej's published size, 920 W x 1060 H x 565 D mm (Godrej's page; Sangeetha's listing 21658 gives "106 x 92 x 56.5
// (W x H x D)" with the labels swapped: the photos agree with Godrej, the front being narrower than tall), from Godrej's own
// pictures and Sangeetha's front photo (pipeline/sources/photos/godrej_rio100; private/research/godrej_rio100/NOTES.md):
//   front.jpg         the heights and widths at 0.948 px/mm: the fluted body, the plinth seam, the deck, the chrome bars, the knobs
//   three_quarter.jpg, lids_up.jpg   the two flat glass lids on the deck, the raised control strip behind them, the hinges at the back
//   knobs.jpg         the control strip and its print (tex_godrej_rio100.py)
//   wash_tub.jpg, spin_tub.jpg   the pulsator, the spin tub and its own inner cover
// Three parts, each its own button: the wash lid and the spin lid hinge at their back edge and stand up (about upright, lids_up.jpg);
// the spin tub's inner cover hinges at its back and can only be lifted once the spin lid is up.
// Everything not published is measured off those photos and scaled to the published size; ESTIMATED ones are listed in NOTES.md.
// usage: node make_godrej_rio100.mjs <entry.json> <tex dir> <out.glb>
import fs from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsClearcoat } from "@gltf-transform/extensions";
import { THREE, mat, mesh, box, group, inward, flipV, stateClips, exportGLB, productParts, saveZones, tidyJSON } from "./lib.mjs";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "godrej-ws-edge-rio-100-5-0";
const T = `${TEX}/godrej_rio100`;

const BODY_HEX = 0x2c2c2e;       // Slate Grey: the plain body in the photos is 54-62 grey; the studio lights the front about 1.4 x, so 0x40 read 81 and this reads the photo's 56 (22 Dec) ESTIMATED

// ── sizes (metres). VERIFIED: W 920 (deck 904 + 2 side tabs of 8), H 1060, D 565 (Godrej). The rest read off the photos. ──
const HZ = 0.2812;               // half the deck's depth; the lids' bars stand 2.5 mm out in front of it, making 565 in all
const HXD = 0.452;               // half the deck's width (front.jpg: 904 mm)
const HXB = 0.433;               // half the body's width below the deck (front.jpg: 866 mm)
const HZB = 0.270;               // half the body's depth ESTIMATED
const Y0 = 0.06;                 // the body's underside; the feet stand under it (front.jpg: the bottom notch 61 mm)
const SEAM = 0.327;              // the plinth band's top (front.jpg row 738)
const DECKB = 0.909;             // the deck's lower edge (front.jpg row 186)
const DECK = 0.937;              // the deck's top = the lids' underside ESTIMATED
const LIDT = 0.035;              // the lids' thickness ESTIMATED
const HINGE_Z = -0.10;           // the lids' back edge, their hinge line ESTIMATED
const ZB = -HZ;                  // the deck's back edge (the body's back)
const WASH = { x0: -0.440, x1: 0.052, wx: -0.225, wr: 0.16, wz: 0.095 };   // lid and tub of the wash side ESTIMATED
const SPIN = { x0: 0.058, x1: 0.440, wx: 0.245, wr: 0.145, wz: 0.095 };
const CON = { x0: -0.42, x1: 0.42, zf: ZB + 0.105, yf: 0.981, zt: ZB + 0.02, yt: 1.0438 };   // the control strip
const FACE = { w: 0.84, h: 0.100 };
const KNOB_U = [178, 278, 364, 467, 566].map((v) => v / 1000);

const bodyM = mat("Body", BODY_HEX, { rough: 0.38 });
const grooveM = mat("Groove", 0x161617, { rough: 0.8 });
const footM = mat("Foot", 0x151516, { rough: 0.8 });
const frameM = mat("LidFrame", 0x2a2b2e, { rough: 0.35 });
const glassM = mat("LidGlass", 0x0c0d0e, { metal: 0.2, rough: 0.05 });
const underM = mat("LidUnder", 0x9a9da1, { rough: 0.55 });
const paneM = mat("LidPane", 0x111213, { rough: 0.2 });
const chromeM = mat("Chrome", 0xdcdee1, { metal: 1, rough: 0.16 });
const dialM = mat("KnobDial", 0x141415, { rough: 0.35 });
const tubM = mat("TubDark", 0x151516, { rough: 0.45 });
const basketM = mat("SpinBasket", 0xb0b3b7, { rough: 0.5 });
const coverM = mat("CoverGrey", 0xa9acb0, { rough: 0.4 });
const hingeM = mat("Hinge", 0x1b1c1e, { rough: 0.6 });
const decal = (n) => { const m = mat(n, 0xffffff, { rough: 0.4 }); m.alphaTest = 0.5; return m; };

const root = group("GodrejRio100");
const cab = group("Cabinet");
root.add(cab);

// ── the body: rings of rounded rectangles stacked up, the plinth band a few mm proud of the upper body ──
function rrPts(hx, hz, r, n = 6) {
  const pts = [];
  const arc = (cx, cz, a0) => { for (let i = 0; i < n; i++) { const a = a0 + (i / n) * (Math.PI / 2); pts.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); } };
  arc(hx - r, hz - r, 0);                // front right (z+ is the front)
  arc(-hx + r, hz - r, Math.PI / 2);     // front left
  arc(-hx + r, -hz + r, Math.PI);        // back left
  arc(hx - r, -hz + r, 1.5 * Math.PI);   // back right
  return pts;
}
function loftBand(ya, pa, yb, pb) {
  const n = pa.length, pos = [], idx = [];
  for (let i = 0; i <= n; i++) { const p = pa[i % n], q = pb[i % n]; pos.push(p[0], ya, p[1], q[0], yb, q[1]); }
  for (let i = 0; i < n; i++) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  let k = 0;
  for (let i = 1; i < n; i++) if (pa[i][1] > pa[k][1]) k = i;
  if (g.attributes.normal.getZ(2 * k) < 0) inward(g);   // the front wall's normal must point to +z
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((n + 1) * 4).fill(0.5), 2));
  return g;
}
const RINGS = [
  [Y0, rrPts(0.424, 0.264, 0.05)],
  [Y0 + 0.012, rrPts(0.437, 0.273, 0.05)],
  [SEAM - 0.003, rrPts(0.437, 0.273, 0.05)],
  [SEAM + 0.003, rrPts(HXB + 0.001, HZB + 0.001, 0.05)],
  [DECKB - 0.002, rrPts(HXB, HZB, 0.05)],
  [DECKB + 0.004, rrPts(HXD, HZ, 0.05)],
  [DECK, rrPts(HXD, HZ, 0.05)],
];
for (let i = 0; i < RINGS.length - 1; i++) cab.add(mesh(`Shell${i}`, loftBand(RINGS[i][0], RINGS[i][1], RINGS[i + 1][0], RINGS[i + 1][1]), bodyM));
// the underside
{
  const g = new THREE.ShapeGeometry(new THREE.Shape(RINGS[0][1].map(([x, z]) => new THREE.Vector2(x, z))));
  g.rotateX(Math.PI / 2);
  if (g.attributes.normal.getY(0) > 0) inward(g);
  cab.add(mesh("Underside", g, footM, 0, Y0, 0));
}
// the deck's top with a round opening for each tub
function ylathe(name, prof, m, out = true, seg = 72) {
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const n = g.attributes.normal, p = g.attributes.position;
  const radial = p.getX(0) * n.getX(0) + p.getZ(0) * n.getZ(0);
  const dy = prof[1][1] - prof[0][1], dr = prof[1][0] - prof[0][0];
  const faceOut = Math.abs(dy) >= Math.abs(dr) ? radial > 0 : n.getY(0) > 0;
  if (faceOut !== out) inward(g);
  return mesh(name, g, m);
}
{
  const s = new THREE.Shape(RINGS[6][1].map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const w of [WASH, SPIN]) { const h = new THREE.Path(); h.absarc(w.wx, -w.wz, w.wr, 0, Math.PI * 2, true); s.holes.push(h); }
  const g = new THREE.ShapeGeometry(s, 48);
  g.rotateX(-Math.PI / 2);
  if (g.attributes.normal.getY(0) < 0) inward(g);
  cab.add(mesh("Deck", g, bodyM, 0, DECK, 0));
}
// the deck's two side tabs (front.jpg: the widest points, 920 mm across)
for (const sx of [-1, 1]) for (const z of [0.16, -0.16]) cab.add(box("SideTab", 0.008, 0.03, 0.07, bodyM, sx * (HXD + 0.004), DECKB + 0.015, z));
// the front's vertical flutes (front.jpg: ten dark lines 346, 286, 208, 130, 49 mm left and 47, 129, 210, 284, 346 mm right of the centre)
for (const xmm of [-346, -286, -208, -130, -49, 47, 129, 210, 284, 346]) {
  cab.add(box("Flute", 0.0035, 0.55, 0.0008, grooveM, xmm / 1000, 0.61, HZB + 0.0022));
  cab.add(box("Flute", 0.0035, 0.247, 0.0008, grooveM, xmm / 1000, 0.1985, 0.273 + 0.0022));   // on the plinth band, which stands 3 mm proud
}
// the sides' flutes: a close run of lines at the back half, as three_quarter.jpg and lids_up.jpg show them
for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) {
  cab.add(box("FluteSide", 0.0008, 0.55, 0.0035, grooveM, sx * (HXB + 0.0022), 0.61, 0.2 - i * 0.045));
  cab.add(box("FluteSide", 0.0008, 0.247, 0.0035, grooveM, sx * (0.437 + 0.0022), 0.1985, 0.2 - i * 0.045));
}
// the feet: four low blocks under the body, the two at the front the corner legs (front.jpg)
for (const sx of [-1, 1]) for (const z of [0.2, -0.2]) cab.add(box("Foot", 0.09, Y0 + 0.004, 0.08, footM, sx * 0.375, (Y0 + 0.004) / 2, z));

// ── the tubs, seen through the deck's openings ──
{
  const WT = ylathe("WashTub", [[WASH.wr, DECK], [WASH.wr - 0.004, DECK - 0.04], [WASH.wr - 0.02, 0.52], [0.0, 0.5]], tubM, false);
  WT.position.set(WASH.wx, 0, WASH.wz);
  cab.add(WT);
  const ig = new THREE.CircleGeometry(0.132, 72);
  ig.rotateX(-Math.PI / 2);
  flipV(ig);
  cab.add(mesh("Impeller", ig, mat("ImpellerTex", 0xffffff, { rough: 0.4, metal: 0.3 }), WASH.wx, 0.506, WASH.wz));
  const ST = ylathe("SpinTub", [[SPIN.wr, DECK], [SPIN.wr - 0.006, DECK - 0.03], [SPIN.wr - 0.006, 0.46], [0.0, 0.46]], basketM, false);
  ST.position.set(SPIN.wx, 0, SPIN.wz);
  cab.add(ST);
  const ring = new THREE.RingGeometry(SPIN.wr - 0.006, SPIN.wr + 0.002, 72);
  ring.rotateX(-Math.PI / 2);
  cab.add(mesh("SpinTubRim", ring, tubM, SPIN.wx, DECK - 0.0005, SPIN.wz));
}

// ── the control strip: its side profile extruded across, the sloped face carrying the print and the five knobs ──
{
  const s = new THREE.Shape();
  s.moveTo(CON.zf, DECK - 0.002); s.lineTo(CON.zf, CON.yf); s.lineTo(CON.zt, CON.yt);
  s.lineTo(ZB + 0.004, CON.yt - 0.004);
  s.lineTo(ZB + 0.004, DECK - 0.002); s.lineTo(CON.zf, DECK - 0.002);
  const g = new THREE.ExtrudeGeometry(s, { depth: CON.x1 - CON.x0, bevelEnabled: false, curveSegments: 6 });
  g.rotateY(-Math.PI / 2);
  root.add(mesh("Console", g, bodyM, CON.x1, 0, 0));
  const slope = new THREE.Vector3(0, CON.yf - CON.yt, CON.zf - CON.zt).normalize();      // down the face
  const n = new THREE.Vector3(0, -slope.z, slope.y).multiplyScalar(-1);
  if (n.y < 0) n.multiplyScalar(-1);
  const at = (u, v, lift = 0) => new THREE.Vector3(CON.x0 + u, CON.yt, CON.zt).addScaledVector(slope, v).addScaledVector(n, lift);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), slope.clone().negate(), n));
  const pw = FACE.w / 3;
  for (let i = 0; i < 3; i++) {
    const m = mesh(`ConsolePrint${i}`, flipV(new THREE.PlaneGeometry(pw, FACE.h)), decal(`Print${i}`));
    m.position.copy(at(pw * (i + 0.5), FACE.h / 2, 0.0013));
    m.quaternion.copy(q);
    root.add(m);
  }
  // the knobs (knobs.jpg, front.jpg): a black dial 58 mm across and a chrome lever bar standing off it; heights ESTIMATED
  for (const u of KNOB_U) {
    const k = group("Knob");
    k.position.copy(at(u, 0.040, 0));
    k.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n));
    const lz = new THREE.Vector3(0, 0, 1).applyQuaternion(k.quaternion);
    const ang = Math.atan2(lz.clone().cross(slope).dot(n), lz.dot(slope));
    k.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(n, ang));
    k.add(ylathe("KnobDial", [[0.029, -0.002], [0.029, 0.010], [0.026, 0.0135], [0.0, 0.0135]], dialM, true, 48));
    k.add(mesh("KnobLever", new THREE.BoxGeometry(0.012, 0.022, 0.040), chromeM, 0, 0.0135 + 0.011 - 0.0005, 0));
    root.add(k);
  }
}

// ── the two lids: hollow glass lids on the deck, each hinged on its back edge; a chrome bar along the front ──
function lid(name, key, x0, x1, barX0, barX1) {
  const w = x1 - x0, d = HZ - HINGE_Z, cx = (x0 + x1) / 2;
  const g = group(name, cx, DECK + 0.007, HINGE_Z);          // the hinge: 7 mm up the lid's thickness, on its back edge
  const y0 = -0.007, y1 = LIDT - 0.007;                       // the lid's underside and top, in the hinge's frame
  g.add(box("LidTop", w, 0.004, d, frameM, 0, y1 - 0.002, d / 2));
  g.add(box("LidGlass", w - 0.05, 0.002, d - 0.05, glassM, 0, y1 + 0.0005, d / 2));
  g.add(box("LidUnder", w, 0.003, d, underM, 0, y0 + 0.0015, d / 2));
  g.add(box("LidPane", w - 0.05, 0.0005, d - 0.05, paneM, 0, y0 - 0.00025, d / 2));
  g.add(box("LidFront", w, LIDT, 0.008, frameM, 0, (y0 + y1) / 2, d - 0.004));
  g.add(box("LidBack", w, LIDT, 0.008, frameM, 0, (y0 + y1) / 2, 0.004));
  g.add(box("LidLeft", 0.008, LIDT, d, frameM, -w / 2 + 0.004, (y0 + y1) / 2, d / 2));
  g.add(box("LidRight", 0.008, LIDT, d, frameM, w / 2 - 0.004, (y0 + y1) / 2, d / 2));
  // the chrome bar along the front edge (front.jpg: rows 143-151, from 284 mm left to 55 mm right of the centre on the wash lid)
  g.add(box("LidBar", barX1 - barX0, 0.011, 0.008, chromeM, (barX0 + barX1) / 2 - cx, 0.0095 - 0.007, d - 0.0015));
  // the hinge blocks behind the lid
  for (const sx of [-1, 1]) cab.add(box("Hinge", 0.04, 0.02, 0.03, hingeM, cx + sx * (w / 2 - 0.07), DECK + 0.0095, HINGE_Z - 0.016));
  return g;
}
root.add(lid("WashLid", "wash", WASH.x0, WASH.x1, -0.284, 0.050));
root.add(lid("SpinLid", "spin", SPIN.x0, SPIN.x1, 0.062, 0.273));

// ── the spin tub's own inner cover: a light grey disc lying in the opening, hinged on its back edge (spin_tub.jpg) ──
{
  const R = SPIN.wr - 0.004;
  const cover = group("SpinCover", SPIN.wx, DECK - 0.006, SPIN.wz - R);
  const disc = new THREE.CylinderGeometry(R, R, 0.005, 64);
  cover.add(mesh("SpinCoverDisc", disc, coverM, 0, 0.0025, R));
  cover.add(mesh("SpinCoverHub", new THREE.CylinderGeometry(0.03, 0.03, 0.004, 32), mat("CoverHub", 0xb9bcc0, { rough: 0.4 }), 0, 0.007, R));
  cover.add(box("SpinCoverTab", 0.05, 0.003, 0.02, coverM, 0, 0.002, 2 * R + 0.008));
  root.add(cover);
}

{ root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(root); console.log('bbox mm', [b.min, b.max, b.max.clone().sub(b.min)].map((v) => [v.x, v.y, v.z].map((n) => (n * 1000).toFixed(1)).join(' ')).join(' | ')); }
const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
fs.writeFileSync(new URL(`../entries/${ID}.gate.json`, import.meta.url), tidyJSON({ sticksOut: {} }));
await exportGLB(root, clips, OUT, {
  Print0: `${T}/print_0.png`, Print1: `${T}/print_1.png`, Print2: `${T}/print_2.png`, ImpellerTex: `${T}/impeller.jpg`,
}, { dir: `${TEX}/grain`, materials: { Body: { type: "peel_soft" } } });

// ── the glass lids and the inner cover get a clear coat ──
{
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.read(OUT);
  const R = doc.getRoot();
  const byName = (n) => R.listMaterials().find((m) => m.getName() === n);
  const coatExt = R.listExtensionsUsed().find((e) => e.extensionName === "KHR_materials_clearcoat") || doc.createExtension(KHRMaterialsClearcoat);
  for (const n of ["LidGlass", "CoverGrey"]) byName(n).setExtension("KHR_materials_clearcoat", coatExt.createClearcoat().setClearcoatFactor(1).setClearcoatRoughnessFactor(0.04));
  fs.writeFileSync(OUT, await io.writeBinary(doc));
  console.log((fs.statSync(OUT).size / 1048576).toFixed(2), "MB");
}
