// Lloyd GLWT705ETRMB, Estello Executive 7 kg fully automatic top-load washing machine, Tinted Black. Size 542 W x 930 H x 552
// D mm (Lloyd's page and Sangeetha: "54.2 cm X 55.2 cm x 93 cm"). Lloyd and Sangeetha carry ONE picture of this model (a
// front render from above), so: the front, the console strip, the lid and the stance come from that picture; the sides, the
// back, the lid-open view and the inside are ESTIMATED from Lloyd's Neo Executive GLWT705NORIG (same 54.2 x 55.2 x 93 cm body,
// and Lloyd's lid-open and drum pictures of it) and the Estello+ H GLWT805EHPMB (private/research/lloyd_glwt705/NOTES.md).
// usage: node make_lloyd_glwt705.mjs <entry.json> <tex dir> <out.glb>
import { THREE, mat, mesh, box, group, flipV, inward, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";
import fs from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsClearcoat } from "@gltf-transform/extensions";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "lloyd-glwt705etrmb";
const T = `${TEX}/lloyd_glwt705`;

// ── size (metres); z runs front (+) to back (-), xf is the distance from the front edge ──
const W = 0.542, H = 0.930, D = 0.552;
const zF = D / 2, zB = -D / 2;
const xz = (xf) => zF - xf;
const plinthTop = 0.035, cabTop = 0.72;                        // ESTIMATED off Lloyd's front picture, scaled to the published height
const STRIP0 = 0.805, STRIP1 = 0.849, SX = 0.062;              // the console strip: front edge 805 mm, rising to 849 mm at the lid
const LT = 0.020;                                              // the lid's thickness
const LID0 = SX, LID1 = 0.525, LW = 0.252;                     // lid front and back edges, half width
const lidTop = (xf) => 0.852 + 0.10 * (xf - LID0);             // the lid's top rises a little to the back, to 898 mm; the rim behind it stands higher, at 930 mm (Lloyd's front picture)
const seat = (xf) => lidTop(xf) - LT;
const WELL = { x: 0.215, f0: 0.09, f1: 0.50, r: 0.06 };        // the opening under the lid
const floorY = 0.78;                                           // the tub cover round the tub opening
const tubR = 0.175, tubXf = 0.30, dz = xz(tubXf);
const drumR = 0.19, drumTop = floorY - 0.04, drumDepth = 0.38, drumFloor = drumTop - drumDepth;
const RIM = 0.538;                                             // the rear rim behind the lid starts here

// ── materials ──
const bodyM = mat("Body", 0x222320, { metal: 0.2, rough: 0.5 });
const frontM = mat("BodyFront", 0xffffff, { metal: 0.2, rough: 0.5 });
const sideL = mat("SideL", 0xffffff, { metal: 0.2, rough: 0.5 });
const sideR = mat("SideR", 0xffffff, { metal: 0.2, rough: 0.5 });
const coverM = mat("TopCover", 0x161616, { rough: 0.28 });
const plinthM = mat("Plinth", 0x232323, { rough: 0.7 });
const conM = mat("Console", 0x121214, { rough: 0.3 });
const lidFrame = mat("LidFrame", 0x151515, { rough: 0.3 });
const trimM = mat("Trim", 0xc4c6c9, { metal: 0.85, rough: 0.22 });
const footM = mat("Foot", 0x151516, { rough: 0.8 });
const glassM = mat("LidGlass", 0x2a2f32, { rough: 0.04, metal: 0.0, opacity: 0.8, side: THREE.DoubleSide });
const tubCover = mat("TubCover", 0x2c2b2d, { rough: 0.4 });
const wellM = mat("WellWall", 0x1c1c1c, { rough: 0.5, side: THREE.DoubleSide });
const tubGrey = mat("TubRing", 0x5c5e62, { rough: 0.45, side: THREE.DoubleSide });
const drumM = mat("SteelDrum", 0xffffff, { metal: 0.6, rough: 0.32, side: THREE.DoubleSide });
const baseM = mat("DrumBase", 0x9fa2a6, { metal: 0.5, rough: 0.35 });
const pulsM = mat("Pulsator", 0xd2d5d9, { rough: 0.4, side: THREE.DoubleSide });
const finM = mat("PulsatorFin", 0x8fb7d8, { rough: 0.4 });
const holeM = mat("Hole", 0x060606, { rough: 0.9 });
const pocketM = mat("HandlePocket", 0x101010, { rough: 0.6, side: THREE.DoubleSide });

const cyl = (name, rt, rb, h, m, x, y, z, seg = 24) => mesh(name, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);

// a side profile (points [xf, y]) extruded across a width w, centred on x = 0
function sideSlab(name, pts, w, material, steps = 1) {
  const s = new THREE.Shape();
  pts.forEach(([xf, y], i) => (i ? s.lineTo(xf, y) : s.moveTo(xf, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, steps });
  g.rotateY(Math.PI / 2);
  g.translate(-w / 2, 0, zF);
  return mesh(name, g, material);
}

// a rounded rectangle seen from above, in shape coordinates (x, xf - zF)
function roundRect(p, x0, x1, f0, f1, rf, rb) {
  const Y0 = f0 - zF, Y1 = f1 - zF;
  p.moveTo(x0 + rf, Y0);
  p.lineTo(x1 - rf, Y0); p.absarc(x1 - rf, Y0 + rf, rf, -Math.PI / 2, 0, false);
  p.lineTo(x1, Y1 - rb); p.absarc(x1 - rb, Y1 - rb, rb, 0, Math.PI / 2, false);
  p.lineTo(x0 + rb, Y1); p.absarc(x0 + rb, Y1 - rb, rb, Math.PI / 2, Math.PI, false);
  p.lineTo(x0, Y0 + rf); p.absarc(x0 + rf, Y0 + rf, rf, Math.PI, 1.5 * Math.PI, false);
  return p;
}

// the lid's outline: square back corners, the front corners cut at 45 degrees (Lloyd's console close-up and side pictures)
function lidShape(p, hw, f0, f1, ch) {
  const Y0 = f0 - zF, Y1 = f1 - zF;
  p.moveTo(-hw + ch, Y0); p.lineTo(hw - ch, Y0); p.lineTo(hw, Y0 + ch); p.lineTo(hw, Y1); p.lineTo(-hw, Y1); p.lineTo(-hw, Y0 + ch);
  p.closePath();
  return p;
}

// A plan shape stood up between two heights that each follow the side profile: bot(xf) and top(xf) (from the reference
// builder): the bevel is kept inside the outline, so the part is exactly as big as its outline.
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
  return mesh(name, mergeVertices(g, 1e-6), material);
}
const root = group("LloydGLWT705");
const cab = group("Cabinet");
root.add(cab);

// ── base: the plinth (set 8 mm in) and four round levelling feet (Lloyd's front picture shows two) ──
{
  const s = roundRect(new THREE.Shape(), -W / 2 + 0.008, W / 2 - 0.008, 0.008, D - 0.008, 0.01, 0.01);
  cab.add(prism("Plinth", s, () => 0.008, () => plinthTop, plinthM, { caps: ["bottom"] }));
  for (const sx of [-1, 1]) for (const xf of [0.05, 0.5]) cab.add(cyl("Foot", 0.017, 0.019, 0.008, footM, sx * 0.215, 0.004, xz(xf), 20));
}

// ── cabinet: the matte metal body; its front and sides carry the picture's charcoal ──
{
  const R = 0.012;
  const s = roundRect(new THREE.Shape(), -W / 2, W / 2, 0, D, R, R);
  const cb = prism("CabinetShell", s, () => plinthTop, () => cabTop, bodyM, { caps: [] });
  { const g = cb.geometry, p = g.attributes.position, idx = g.index.array, keep = [];
    for (let i = 0; i < idx.length; i += 3) {
      const v = [idx[i], idx[i + 1], idx[i + 2]];
      if (v.every((k) => p.getZ(k) > zF - 1e-5) || v.every((k) => p.getX(k) > W / 2 - 1e-5) || v.every((k) => p.getX(k) < -W / 2 + 1e-5)) continue;
      keep.push(...v);
    }
    g.setIndex(keep); }
  cab.add(cb);
  const h = cabTop - plinthTop;
  cab.add(mesh("FrontDecal", new THREE.PlaneGeometry(W - 2 * R + 0.002, h), frontM, 0, plinthTop + h / 2, zF + 0.0003));
  // hand-grip pockets and a pressed panel in each side (ESTIMATED from the Estello+ H's side pictures: no picture shows this side)
  const pw = 0.042, ph = 0.085, pd = 0.014, PY = 0.42;
  const POCKETS = [{ sx: -1, m: sideL, xf: 0.08 }, { sx: 1, m: sideR, xf: D - 0.08 }];
  for (const { sx, m, xf } of POCKETS) {
    const PZ = xz(xf);
    const L = D - 2 * R + 0.002, sh = new THREE.Shape();
    sh.moveTo(-L / 2, -h / 2); sh.lineTo(L / 2, -h / 2); sh.lineTo(L / 2, h / 2); sh.lineTo(-L / 2, h / 2); sh.closePath();
    const cx = sx < 0 ? PZ : -PZ;
    sh.holes.push(roundRect(new THREE.Path(), cx - pw / 2, cx + pw / 2, zF + (PY - plinthTop - h / 2) - ph / 2, zF + (PY - plinthTop - h / 2) + ph / 2, 0.008, 0.008));
    const g = new THREE.ShapeGeometry(sh, 6);
    const ps = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) { const u = (ps.getX(i) + L / 2) / L; uv.setXY(i, sx < 0 ? u : 1 - u, (ps.getY(i) + h / 2) / h); }
    const pl = mesh("SideDecal", g, m, sx * (W / 2 + 0.0003), plinthTop + h / 2, 0);
    pl.rotation.y = sx * Math.PI / 2;
    cab.add(pl);
    const pk = new THREE.Group(); pk.name = "HandlePocket";
    pk.add(box("PocketBack", 0.002, ph, pw, pocketM, sx * (W / 2 - pd), 0, 0));
    const wx = sx * (W / 2 - pd / 2 + 0.00015), wd = pd + 0.0003;
    for (const sy of [-1, 1]) { const w = mesh("PocketWall", new THREE.PlaneGeometry(wd, pw), pocketM, wx, sy * ph / 2, 0); w.rotation.x = Math.PI / 2; pk.add(w); }
    for (const sz of [-1, 1]) pk.add(mesh("PocketWall", new THREE.PlaneGeometry(wd, ph), pocketM, wx, 0, sz * pw / 2));
    pk.position.set(0, PY, PZ);
    cab.add(pk);
  }
}

// ── the glossy black top cover: a band round the top (its front 805 mm high, rounded shoulders), its upper face under the
// lid, open over the tub, with a rim behind the lid ──
{
  const well = () => roundRect(new THREE.Path(), -WELL.x, WELL.x, WELL.f0, WELL.f1, WELL.r, WELL.r);
  const s = roundRect(new THREE.Shape(), -W / 2, W / 2, 0, D, 0.03, 0.03); s.holes.push(well());
  const coverTop = (xf) => (xf < LID0 ? STRIP0 - 0.005 : seat(xf));
  cab.add(prism("TopCover", s, () => cabTop - 0.008, coverTop, coverM, { caps: ["top"], bev: 0.008, curve: 8 }));
  const wsh = roundRect(new THREE.Shape(), -WELL.x, WELL.x, WELL.f0, WELL.f1, WELL.r, WELL.r);
  const wg = new THREE.ExtrudeGeometry(wsh, { depth: 0.02, bevelEnabled: false });
  const P = [], pos = wg.attributes.position;
  for (const gr of wg.groups) if (gr.materialIndex === 1) for (let i = gr.start; i < gr.start + gr.count; i++) {
    const X = pos.getX(i), Y = pos.getY(i), Z = pos.getZ(i);
    const xf = zF + Y;
    P.push(X, Z > 0.01 ? seat(xf) - 0.001 : floorY, -Y);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  cab.add(mesh("WellWall", g, wellM));
  // the rim behind the lid: its front face is set back to 538 mm so the lid's rear edge swings into the gap as it opens
  const rim = sideSlab("Rim", [[RIM, seat(RIM) - 0.004], [RIM, 0.923], [RIM + 0.008, H - 0.001], [D - 0.012, H], [D - 0.002, H - 0.012], [D, H - 0.03], [D, seat(RIM) - 0.004]], W - 0.024, coverM, 1);
  cab.add(rim);
}

// ── inside (ESTIMATED: Lloyd's Neo Executive pictures show a punched steel drum and a pulsator with four curved fins; the
// Novante's and Estello+ H's lid-open views give the tub cover and ring) ──
{
  const fs2 = new THREE.Shape();
  roundRect(fs2, -WELL.x, WELL.x, WELL.f0, WELL.f1, WELL.r, WELL.r);
  const hole = new THREE.Path(); hole.absarc(0, tubXf - zF, tubR, 0, Math.PI * 2, true); fs2.holes.push(hole);
  const fg = new THREE.ShapeGeometry(fs2, 48);
  fg.rotateX(-Math.PI / 2);
  cab.add(mesh("TubCover", fg, tubCover, 0, floorY, 0));
  const ring = new THREE.LatheGeometry([[tubR + 0.004, 0.0], [tubR, -0.004], [tubR - 0.002, -0.016], [tubR + 0.006, -0.03], [drumR, -0.04], [drumR, -0.046]].map(([r, y]) => new THREE.Vector2(r, y)), 72);
  cab.add(mesh("TubRing", ring, tubGrey, 0, floorY, dz));
  const g = new THREE.CylinderGeometry(drumR, drumR, drumDepth, 72, 1, true);
  const uv = g.attributes.uv;
  const uRep = (2 * Math.PI * drumR) / 0.028, vRep = drumDepth / 0.028;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uRep, 1 - uv.getY(i) * vRep);
  inward(g);
  cab.add(mesh("SteelDrum", g, drumM, 0, drumTop - drumDepth / 2, dz));
  const fl = new THREE.CircleGeometry(drumR + 0.003, 72); fl.rotateX(-Math.PI / 2);
  cab.add(mesh("DrumFloor", fl, baseM, 0, drumFloor, dz));
  const PR = 0.16;
  const dish = new THREE.LatheGeometry([[0.0, 0.04], [0.035, 0.038], [0.1, 0.022], [0.15, 0.008], [PR, 0.0]].map(([r, y]) => new THREE.Vector2(r, y)), 64);
  cab.add(mesh("Pulsator", dish, pulsM, 0, drumFloor + 0.002, dz));
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const fin = box("PulsatorFin", 0.075, 0.016, 0.04, finM, Math.cos(a) * 0.095, drumFloor + 0.002 + 0.028, dz + Math.sin(a) * 0.095);
    fin.rotation.y = -a; fin.rotation.z = 0.2; cab.add(fin);
  }
  cab.add(cyl("PulsatorHub", 0.03, 0.034, 0.016, pulsM, 0, drumFloor + 0.002 + 0.046, dz, 32));
}

// ── lid: a dark frame round a big tinted window, rising to the back, hinged at its back edge; a silver strip along its front
// edge (Lloyd's front picture; the frame's border widths are ESTIMATED from it and from the Neo Executive's lid-open picture) ──
const PIV = [seat(LID1) + 0.004, LID1];
const lid = group("Lid", 0, PIV[0], xz(PIV[1]));
{
  const s = lidShape(new THREE.Shape(), LW, LID0, LID1, 0.03);
  const BS = 0.038, BF = 0.03, BB = 0.04;
  s.holes.push(roundRect(new THREE.Path(), -LW + BS, LW - BS, LID0 + BF, LID1 - BB, 0.012, 0.012));
  const fr = prism("LidFrame", s, (xf) => seat(xf) + 0.0015, (xf) => lidTop(xf) - 0.002, lidFrame, { bev: 0.0025, curve: 4 });
  fr.geometry.translate(0, -PIV[0], -xz(PIV[1]));
  lid.add(fr);
  const gs = roundRect(new THREE.Shape(), -LW + BS - 0.002, LW - BS + 0.002, LID0 + BF - 0.002, LID1 - BB + 0.002, 0.012, 0.012);
  const gl = prism("LidGlass", gs, (xf) => lidTop(xf) - 0.0065, (xf) => lidTop(xf) - 0.0035, glassM, { curve: 6 });
  gl.geometry.translate(0, -PIV[0], -xz(PIV[1]));
  lid.add(gl);
  const tl = 2 * (LW - 0.02);
  const tr = box("LidTrim", tl, 0.006, 0.0032, trimM, 0, lidTop(LID0) - 0.004 - PIV[0], xz(LID0) + 0.0008 - xz(PIV[1]));
  lid.add(tr);
}
root.add(lid);

// ── the console strip in front of the lid: a sloped glossy face carrying the print ──
const printTex = {};
{
  const sx = SX;
  const ANG = Math.atan2(STRIP1 - STRIP0, SX), c = Math.cos(ANG), s = Math.sin(ANG);
  const prof = [[0, cabTop - 0.008], [0, STRIP0], [SX, STRIP1], [SX, cabTop - 0.008]];
  const sl = sideSlab("Console", prof, W - 0.024, conM, 1);
  cab.add(sl);
  const FWm = 0.5, FHm = Math.hypot(SX, STRIP1 - STRIP0);
  const pg = group("PanelPlane", 0, STRIP0 + (FHm / 2) * s, xz((FHm / 2) * c));
  pg.rotation.x = -(Math.PI / 2 - ANG);
  pg.position.y += 0.0013 * c; pg.position.z += 0.0013 * s;
  for (const [key, d] of Object.entries(JSON.parse(fs.readFileSync(`${T}/decals.json`, "utf8")))) {
    const [u0, v0, u1, v1] = d.rect;
    const dm = mesh(`PrintDecal_${key}`, flipV(new THREE.PlaneGeometry((u1 - u0) * FWm, (v1 - v0) * FHm)), mat(`Print_${key}`, 0xffffff, { rough: 0.45 }),
      -FWm / 2 + ((u0 + u1) / 2) * FWm, FHm / 2 - ((v0 + v1) / 2) * FHm, 0.0009);
    pg.add(dm);
    printTex[`Print_${key}`] = `${T}/${d.file}`;
  }
  root.add(pg);
}

const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
await exportGLB(root, clips, OUT, {
  SideL: `${T}/side.jpg`, SideR: `${T}/side.jpg`, BodyFront: `${T}/front.jpg`, ...printTex,
  SteelDrum: `${T}/drum.jpg`,
}, { dir: `${TEX}/grain`, materials: {
  // Grain (BENCHMARK 10): the powder-coated cabinet the soft peel; the moulded cover, console and plinth the soft and strong
  // peel; nothing on the lid glass or the prints
  Body: { type: "peel_soft" }, BodyFront: { type: "peel_soft" }, SideL: { type: "peel_soft" }, SideR: { type: "peel_soft" },
  Plinth: { type: "peel_strong" },
} });

// the toughened glass lid gets a clear coat (as the Novante's builder)
{
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.readBinary(new Uint8Array(fs.readFileSync(OUT)));
  const coatExt = doc.getRoot().listExtensionsUsed().find((e) => e.extensionName === "KHR_materials_clearcoat") || doc.createExtension(KHRMaterialsClearcoat);
  doc.getRoot().listMaterials().find((m) => m.getName() === "LidGlass").setExtension("KHR_materials_clearcoat", coatExt.createClearcoat().setClearcoatFactor(0.3).setClearcoatRoughnessFactor(0.1));
  fs.writeFileSync(OUT, await io.writeBinary(doc));
  console.log(OUT, (fs.statSync(OUT).size / 1048576).toFixed(2) + " MB");
}
