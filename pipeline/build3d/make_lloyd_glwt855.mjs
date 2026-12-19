// Lloyd GLWT855N12CB, Novante IOT 8.5 kg fully automatic top-load washing machine, in Copper Blush and (GLWT855N12SS)
// Satin Steel. Built to Lloyd's size, 550 W x 1027 H x 572 D mm (Lloyd's page for GLWT855N12SS: "55.0 cm X 57.2 cm x
// 102.7 cm"; the GLWT855N12CB page and Sangeetha write the height "1027 cm"), and to Lloyd's own pictures of this model
// (pipeline/sources/photos/lloyd_glwt855/). Every size Lloyd doesn't publish is read off those pictures and is ESTIMATED
// (private/research/lloyd_glwt855/NOTES.md).
// usage: node make_lloyd_glwt855.mjs <entry.json> <tex dir> <out.glb>
import { THREE, mat, mesh, box, group, flipV, inward, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";
import fs from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsVariants, KHRMaterialsClearcoat } from "@gltf-transform/extensions";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "lloyd-glwt855n12cb";
const T = `${TEX}/lloyd_glwt855`;

// The two colours of this body (Lloyd's pages and catalogue p.4): the cabinet takes the colour; the top cover, the plinth
// and the console are a warm dark brown-grey on Copper Blush and a cool dark grey on Satin Steel; the lid's trim strip and
// the hinge rings are copper on Copper Blush and silver on Satin Steel (Lloyd's pictures of each). Colours sampled off
// those pictures, less the viewer's lift (about 0.82)
const FINISHES = [
  { name: "Copper Blush", body: 0x826b67, cover: 0x302a2a, plinth: 0x3a3434, trim: 0xd29a83, suf: "cb" },
  { name: "Satin Steel", body: 0x8c8c8a, cover: 0x3c3c3e, plinth: 0x403f41, trim: 0xc4c6c9, suf: "ss" },
];

// ── size (metres); z runs front (+) to back (-), xf is the distance from the front edge ──
const W = 0.55, H = 1.027, D = 0.572;
const zF = D / 2, zB = -D / 2;
const xz = (xf) => zF - xf;
const plinthTop = 0.072, cabTop = 0.776;                       // Lloyd's lid-open front: plinth 9.4% and cabinet top 100% of 0.776
const seat = (xf) => 0.880 + 0.05 * Math.min(xf, 0.452);       // the top cover's upper face, under the lid
const LT = 0.022;                                              // the lid's thickness at its rim
const lidTop = (xf) => seat(xf) + LT;
const LID0 = 0.012, LID1 = 0.446, LW = 0.262;                  // lid front and back edges, half width
const WELL = { x: 0.226, f0: 0.05, f1: 0.43, r: 0.045 };       // the opening under the lid
const floorY = 0.858;                                          // the tub cover round the tub opening
const tubR = 0.19, tubXf = 0.245, dz = xz(tubXf);
const drumR = 0.205, drumTop = floorY - 0.04, drumDepth = 0.42, drumFloor = drumTop - drumDepth;
// the console: its sloped face rises from the lid's back edge (ESTIMATED off Lloyd's 3/4 and front pictures)
const CON0 = 0.455, ANG = (55 * Math.PI) / 180, CY0 = 0.934;
const FACE = 0.112;                                            // along the slope, glass 98 mm + rims
const BOW = 0.013;                                             // the console's top edge is 13 mm lower at each end than in the middle

// ── materials ──
const bodyM = mat("Body", 0x826b67, { metal: 0.38, rough: 0.42 });
const frontM = mat("BodyFront", 0xffffff, { metal: 0.38, rough: 0.42 });
const sideL = mat("SideL", 0xffffff, { metal: 0.38, rough: 0.42 });
const sideR = mat("SideR", 0xffffff, { metal: 0.38, rough: 0.42 });
const coverM = mat("TopCover", 0x302a2a, { rough: 0.38 });
const plinthM = mat("Plinth", 0x3a3434, { rough: 0.7 });
const conM = mat("Console", 0x302a2a, { rough: 0.32 });
const lidFrame = mat("LidFrame", 0x2e2828, { rough: 0.35 });
const trimM = mat("Trim", 0xd29a83, { metal: 0.75, rough: 0.28 });
const ringM = mat("HingeRing", 0xd29a83, { metal: 0.75, rough: 0.25 });
const footM = mat("Foot", 0x151516, { rough: 0.8 });
const glassM = mat("LidGlass", 0x040405, { rough: 0.05, metal: 0.2, opacity: 0.95, side: THREE.DoubleSide });
const panelM = mat("PanelFace", 0xffffff, { metal: 0.7, rough: 0.22 });
const tubCover = mat("TubCover", 0x2c2b2d, { rough: 0.4 });
const wellM = mat("WellWall", 0x2f2b2b, { rough: 0.5, side: THREE.DoubleSide });
const tubGrey = mat("TubRing", 0x5c5e62, { rough: 0.45, side: THREE.DoubleSide });
const drumM = mat("HexDrum", 0xffffff, { metal: 0.6, rough: 0.32, side: THREE.DoubleSide });
const baseM = mat("DrumBase", 0x9fa2a6, { metal: 0.5, rough: 0.35 });
const pulsM = mat("Pulsator", 0xc9ccd0, { rough: 0.4, side: THREE.DoubleSide });
const finM = mat("PulsatorFin", 0x2a2b2e, { rough: 0.45 });
const filterM = mat("LintFilter", 0x1e1f22, { rough: 0.55 });
const detBlack = mat("DetergentBox", 0x18181a, { rough: 0.25 });
const detFace = mat("DetergentFace", 0xffffff, { rough: 0.3 });
const capM = mat("JetCap", 0xffffff, { rough: 0.25 });
const badgeM = mat("Badge", 0xffffff, { metal: 0.3, rough: 0.3 });
const holeM = mat("Hole", 0x060606, { rough: 0.9 });
const pocketM = mat("HandlePocket", 0x2c2626, { rough: 0.6, side: THREE.DoubleSide });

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

const root = group("LloydGLWT855");
const cab = group("Cabinet");
root.add(cab);

// ── base: the plinth in the cover's colour (Lloyd's front: 72 mm, flush with the cabinet) and four levelling feet ──
{
  const s = roundRect(new THREE.Shape(), -W / 2 + 0.002, W / 2 - 0.002, 0.002, D - 0.002, 0.01, 0.01);
  cab.add(prism("Plinth", s, () => 0.008, () => plinthTop, plinthM, { caps: ["bottom"] }));
  for (const sx of [-1, 1]) for (const xf of [0.045, 0.52]) cab.add(cyl("Foot", 0.017, 0.019, 0.008, footM, sx * 0.215, 0.004, xz(xf), 20));
}

// ── cabinet: the metal body, rounded upright corners; its front and sides carry the colour's own picture ──
{
  const R = 0.012;
  const s = roundRect(new THREE.Shape(), -W / 2, W / 2, 0, D, R, R);
  const cb = prism("CabinetShell", s, () => plinthTop, () => cabTop, bodyM, { caps: [] });
  // the flat front and sides are the colour's own pictures (below), laid exactly where the walls were: the walls go
  { const g = cb.geometry, p = g.attributes.position, idx = g.index.array, keep = [];
    for (let i = 0; i < idx.length; i += 3) {
      const v = [idx[i], idx[i + 1], idx[i + 2]];
      if (v.every((k) => p.getZ(k) > zF - 1e-5) || v.every((k) => p.getX(k) > W / 2 - 1e-5) || v.every((k) => p.getX(k) < -W / 2 + 1e-5)) continue;
      keep.push(...v);
    }
    g.setIndex(keep); }
  cab.add(cb);
  const h = cabTop - plinthTop;
  // 1 mm wider each side than the flat front and 0.3 mm out: its edges lie just in front of the corners' first curve (no seam, no flicker)
  cab.add(mesh("FrontDecal", new THREE.PlaneGeometry(W - 2 * R + 0.002, h), frontM, 0, plinthTop + h / 2, zF + 0.0003));
  // the handle pocket in the left side, near the front at mid height (Lloyd's 3/4 picture open_34.jpg; ESTIMATED): a hole
  // in the left side's picture and a 14 mm deep pocket behind it
  const pw = 0.042, ph = 0.085, pd = 0.014, PY = 0.5, PZ = xz(0.08);
  for (const [sx, m] of [[-1, sideL], [1, sideR]]) {
    const L = D - 2 * R + 0.002, sh = new THREE.Shape();
    sh.moveTo(-L / 2, -h / 2); sh.lineTo(L / 2, -h / 2); sh.lineTo(L / 2, h / 2); sh.lineTo(-L / 2, h / 2); sh.closePath();
    // (roundRect's second axis is f - zF: the hole's centre at the pocket's height above the side's middle)
    if (sx < 0) sh.holes.push(roundRect(new THREE.Path(), PZ - pw / 2, PZ + pw / 2, zF + (PY - plinthTop - h / 2) - ph / 2, zF + (PY - plinthTop - h / 2) + ph / 2, 0.008, 0.008));
    const g = new THREE.ShapeGeometry(sh, 6);
    const ps = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) { const u = (ps.getX(i) + L / 2) / L; uv.setXY(i, sx < 0 ? u : 1 - u, (ps.getY(i) + h / 2) / h); }
    const pl = mesh("SideDecal", g, m, sx * (W / 2 + 0.0003), plinthTop + h / 2, 0);     // 0.3 mm out: its 1 mm overlap clears the corners' curve
    pl.rotation.y = sx * Math.PI / 2;
    cab.add(pl);
  }
  const pk = new THREE.Group(); pk.name = "HandlePocket";
  pk.add(box("PocketBack", 0.002, ph, pw, pocketM, -W / 2 + pd, 0, 0));
  // the walls are single sheets (two-sided), standing out to the side's picture: no face of theirs lies in its plane
  const wx = -W / 2 + pd / 2 - 0.00015, wd = pd + 0.0003;
  for (const sy of [-1, 1]) { const w = mesh("PocketWall", new THREE.PlaneGeometry(wd, pw), pocketM, wx, sy * ph / 2, 0); w.rotation.x = Math.PI / 2; pk.add(w); }
  for (const sz of [-1, 1]) pk.add(mesh("PocketWall", new THREE.PlaneGeometry(wd, ph), pocketM, wx, 0, sz * pw / 2));
  pk.position.set(0, PY, PZ);
  cab.add(pk);
}

// ── top cover: the dark band round the top, its upper face under the lid, open over the tub; a round hole near the front
// of each side (Lloyd's side pictures) ──
{
  const well = () => roundRect(new THREE.Path(), -WELL.x, WELL.x, WELL.f0, WELL.f1, WELL.r, WELL.r);
  const s = roundRect(new THREE.Shape(), -W / 2, W / 2, 0, D, 0.012, 0.012); s.holes.push(well());
  // the band's top edges are rounded (Lloyd's side pictures): the prism's bevel, kept inside the outline
  // it starts 8 mm down inside the cabinet, so the bevel's lower round stays hidden behind the cabinet's walls
  cab.add(prism("TopCover", s, () => cabTop - 0.008, seat, coverM, { caps: ["top"], bev: 0.008, curve: 8 }));
  // the well's walls from the cover's top down to the tub cover
  const wsh = roundRect(new THREE.Shape(), -WELL.x, WELL.x, WELL.f0, WELL.f1, WELL.r, WELL.r);
  const wg = new THREE.ExtrudeGeometry(wsh, { depth: 0.02, bevelEnabled: false });
  const P = [], pos = wg.attributes.position;
  for (const gr of wg.groups) if (gr.materialIndex === 1) for (let i = gr.start; i < gr.start + gr.count; i++) {
    const X = pos.getX(i), Y = pos.getY(i), Z = pos.getZ(i);
    const xf = zF + Y;
    P.push(X, Z > 0.01 ? seat(xf) - 0.001 : floorY, -Y);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  cab.add(mesh("WellWall", g, wellM));                          // two-sided (wellM): seen from inside the well
  for (const sx of [-1, 1]) {
    const hole = cyl("CoverHole", 0.003, 0.003, 0.002, holeM, sx * (W / 2 + 0.0004), cabTop + 0.06, xz(0.035), 16);
    hole.rotation.z = Math.PI / 2; cab.add(hole);
  }
}

// ── inside: the tub cover, the grey balancer ring, the Hexamax drum, the pulsator, the lint filter ──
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
  const uRep = 10, vRep = drumDepth / ((2 * Math.PI * drumR) / uRep) / 0.866;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uRep, 1 - uv.getY(i) * vRep);
  inward(g);
  cab.add(mesh("HexDrum", g, drumM, 0, drumTop - drumDepth / 2, dz));
  const fl = new THREE.CircleGeometry(drumR + 0.003, 72); fl.rotateX(-Math.PI / 2);
  cab.add(mesh("DrumFloor", fl, baseM, 0, drumFloor, dz));
  // the Dual Power Pulsator: a light dish with four dark raised fins and small ribs between them (Lloyd's drum art)
  const PR = 0.16;
  const dish = new THREE.LatheGeometry([[0.0, 0.04], [0.035, 0.038], [0.1, 0.022], [0.15, 0.008], [PR, 0.0]].map(([r, y]) => new THREE.Vector2(r, y)), 64);
  cab.add(mesh("Pulsator", dish, pulsM, 0, drumFloor + 0.002, dz));
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const fin = box("PulsatorFin", 0.075, 0.02, 0.045, finM, Math.cos(a) * 0.095, drumFloor + 0.002 + 0.03, dz + Math.sin(a) * 0.095);
    fin.rotation.y = -a; fin.rotation.z = 0.2; cab.add(fin);
  }
  cab.add(cyl("PulsatorHub", 0.03, 0.034, 0.016, finM, 0, drumFloor + 0.002 + 0.046, dz, 32));
  // the Dual Flow Lint Filter on the back of the drum wall
  const lf = box("LintFilter", 0.075, 0.13, 0.012, filterM, 0, drumTop - 0.13, dz - drumR + 0.008);
  cab.add(lf);
}

// ── the detergent case at the back of the tub cover and the two blue jet caps beside it (Lloyd's lid-open pictures) ──
{
  const dc = group("DetergentCase", 0, floorY, xz(0.405));
  const tilt = (72 * Math.PI) / 180;
  const fh = 0.048, fw = 0.15;
  const face = mesh("DetFace", flipV(new THREE.BoxGeometry(fw, fh, 0.006)), [detBlack, detBlack, detBlack, detBlack, detFace, detBlack], 0, 0, 0);
  face.position.set(0, (fh / 2) * Math.sin(tilt) + 0.002, 0.012 - (fh / 2) * Math.cos(tilt));
  face.rotation.x = -(Math.PI / 2 - tilt);
  dc.add(face);
  dc.add(box("DetBody", fw, fh * Math.sin(tilt), 0.03, detBlack, 0, (fh * Math.sin(tilt)) / 2 + 0.001, -0.016));
  cab.add(dc);
  for (const sx of [-1, 1]) {
    const cg = new THREE.SphereGeometry(0.019, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2); cg.scale(1, 0.55, 1);
    const u = cg.attributes.uv, p = cg.attributes.position;
    for (let i = 0; i < u.count; i++) u.setXY(i, 0.5 + p.getX(i) / 0.04, 0.5 - p.getZ(i) / 0.04);
    cab.add(mesh("JetCap", cg, capM, sx * 0.112, floorY + 0.001, xz(0.39)));
  }
}

// ── lid: hinged at its back edge on the axis through the two hinge rings; a dark rim, the tinted toughened glass over
// nearly all of it, and the trim strip along its front and sides ──
const PIV = [0.913, 0.442];
const lid = group("Lid", 0, PIV[0], xz(PIV[1]));
{
  // the rim is a frame round the glass: from below (lid open) the glass shows inside a 24 mm border (Lloyd's lid-open front)
  const s = lidShape(new THREE.Shape(), LW, LID0, LID1, 0.026);
  s.holes.push(roundRect(new THREE.Path(), -LW + 0.024, LW - 0.024, LID0 + 0.03, LID1 - 0.024, 0.01, 0.01));
  const fr = prism("LidFrame", s, (xf) => seat(xf) + 0.0015, (xf) => lidTop(xf) - 0.002, lidFrame, { bev: 0.0025, curve: 4 });
  fr.geometry.translate(0, -PIV[0], -xz(PIV[1]));
  lid.add(fr);
  // the glass: a sheet over the whole lid, 2 mm thick, its edge 2 mm inside the rim (Lloyd's close-up)
  const gs = lidShape(new THREE.Shape(), LW - 0.002, LID0 + 0.002, LID1 - 0.002, 0.025);
  const gl = prism("LidGlass", gs, (xf) => lidTop(xf) - 0.002, lidTop, glassM, { curve: 4 });
  gl.geometry.translate(0, -PIV[0], -xz(PIV[1]));
  lid.add(gl);
  // the trim: a 3 mm strip along the rim's top outer edge, front and both sides back to the hinge
  const tr = [[-LW + 0.026, LID0], [LW - 0.026, LID0], [LW, LID0 + 0.026], [LW, LID1 - 0.012]];
  const pts = [[-LW, LID1 - 0.012], [-LW, LID0 + 0.026], ...tr];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, f0] = pts[i], [x1, f1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, f1 - f0), mf = (f0 + f1) / 2;
    const b = box("LidTrim", len + 0.002, 0.003, 0.0022, trimM, (x0 + x1) / 2, lidTop(mf) - 0.0035 - PIV[0], xz(mf) - xz(PIV[1]));
    b.rotation.order = "YXZ";
    b.rotation.y = -Math.atan2(f1 - f0, x1 - x0);
    // stand it just proud of the rim, outward
    const nx = (f1 - f0) / len, nf = -(x1 - x0) / len;
    b.position.x += nx * 0.0008; b.position.z -= nf * 0.0008;
    lid.add(b);
  }
}
root.add(lid);

// ── the console: the housing behind the lid, its sloped face carrying the glass panel ──
const printTex = {};
{
  const c = Math.cos(ANG), s = Math.sin(ANG);
  const top = [CON0 + FACE * c, CY0 + FACE * s];
  // under the face's lower lip the housing is set back to 0.472: the lid's rear rim swings back into that recess as it
  // opens (it turns about the hinge rings' axis), so it never reaches the housing
  const prof = [[0.472, seat(0.472) - 0.004], [0.472, CY0 - 0.012], [CON0 + 0.002, CY0 - 0.004], [CON0, CY0], top,
    [top[0] + 0.006, H - 0.0006], [top[0] + 0.014, H], [top[0] + 0.024, H - 0.0008], [D - 0.004, H - 0.03], [D, H - 0.045], [D, seat(0.472) - 0.004]];
  const hw = 0.255;
  const sl = sideSlab("Console", prof, 2 * hw, conM, 24);
  // the arched top: every point above the lid line moves down the slope by the bow at its x, scaled by how high it is
  const pos = sl.geometry.attributes.position, dir = new THREE.Vector3(0, s, -c);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (y <= CY0 + 0.001) continue;
    const t = Math.min(1, (y - CY0) / (H - CY0));
    const b = BOW * (x / hw) ** 2 * t;
    pos.setXYZ(i, x - 0, y - dir.y * b, z - dir.z * b);
  }
  sl.geometry.computeVertexNormals();
  cab.add(sl);
  // the panel: the glass's outline in its own plane, 1.3 mm over the housing's face (frame 475 x 110 mm, u across, v down)
  const PW = 0.475, PH = 0.11;
  const gtop = (xm) => { const t = Math.min(1, Math.abs(xm - 240) / 215); return 2.3 + 14.5 * t * t; };
  const sh = new THREE.Shape();
  const toP = (xm, ym) => [xm / 1000 - PW / 2, PH / 2 - ym / 1000];       // frame mm -> plane coords (x right, y up)
  const r = 6;
  sh.moveTo(...toP(r, 105.5));
  sh.lineTo(...toP(475 - r, 105.5)); sh.quadraticCurveTo(...toP(475, 105.5), ...toP(475, 105.5 - r));
  sh.lineTo(...toP(475, gtop(475) + 8)); sh.quadraticCurveTo(...toP(475, gtop(475)), ...toP(467, gtop(467)));
  for (let xm = 460; xm >= 15; xm -= 15) sh.lineTo(...toP(xm, gtop(xm)));
  sh.quadraticCurveTo(...toP(0, gtop(0)), ...toP(0, gtop(0) + 8));
  sh.lineTo(...toP(0, 105.5 - r)); sh.quadraticCurveTo(...toP(0, 105.5), ...toP(r, 105.5));
  const pg0 = new THREE.ShapeGeometry(sh, 6);
  { const p = pg0.attributes.position, u = pg0.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (p.getX(i) + PW / 2) / PW, (p.getY(i) + PH / 2) / PH); }
  // its centre: 55 mm up the slope from the lid line (the glass starts 3 mm up and runs 105.5 mm at its middle)
  const pg = group("PanelPlane", 0, CY0 + 0.0535 * s, xz(CON0 + 0.0535 * c));
  pg.rotation.x = -(Math.PI / 2 - ANG);
  pg.position.y += 0.0013 * c; pg.position.z += 0.0013 * s;
  pg.add(mesh("PanelFace", pg0, panelM));
  // the print: pieces drawn at 10 px/mm (tex_lloyd_glwt855.py), each over its own rectangle of the panel's frame, 0.9 mm out
  for (const [key, d] of Object.entries(JSON.parse(fs.readFileSync(`${T}/decals.json`, "utf8")))) {
    const [u0, v0, u1, v1] = d.rect;
    const dm = mesh(`PrintDecal_${key}`, flipV(new THREE.PlaneGeometry((u1 - u0) * PW, (v1 - v0) * PH)), mat(`Print_${key}`, 0xffffff, { rough: 0.12 }),
      -PW / 2 + ((u0 + u1) / 2) * PW, PH / 2 - ((v0 + v1) / 2) * PH, 0.0009);
    pg.add(dm);
    printTex[`Print_${key}`] = `${T}/${d.file}`;
  }
  root.add(pg);
  // the two hinge rings at the ends of the lid's axis, each with the Novante badge (Lloyd's close-up and side pictures)
  for (const sx of [-1, 1]) {
    const rg = new THREE.Group(); rg.name = "HingeRing";
    const ro = cyl("HingeRingRim", 0.025, 0.025, 0.009, ringM, 0, 0, 0, 40); ro.rotation.z = Math.PI / 2; rg.add(ro);
    const fc = new THREE.CircleGeometry(0.0235, 40);
    const face = mesh("BadgeFace", fc, badgeM, sx * 0.0047, 0, 0); face.rotation.y = sx * Math.PI / 2; rg.add(face);
    rg.position.set(sx * (W / 2 - 0.0045 - 0.0005), PIV[0], xz(PIV[1]));
    cab.add(rg);
  }
}

const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
await exportGLB(root, clips, OUT, {
  SideL: `${T}/side_cb.jpg`, SideR: `${T}/side_cb.jpg`, BodyFront: `${T}/front_cb.jpg`, PanelFace: `${T}/panel.jpg`, ...printTex,
  HexDrum: `${T}/drum.jpg`, DetergentFace: `${T}/detergent.jpg`, JetCap: `${T}/jetcap.jpg`, Badge: `${T}/badge.jpg`,
}, { dir: `${TEX}/grain`, materials: {
  // Grain (BENCHMARK 10): the painted metal cabinet the soft peel (Satin Steel swaps in the soft hairline below); the dark
  // moulded cover, console and plinth the soft and strong peel; nothing on the panel glass, the lid glass or the prints
  Body: { type: "peel_soft" }, BodyFront: { type: "peel_soft" }, SideL: { type: "peel_soft" }, SideR: { type: "peel_soft" },
  TopCover: { type: "peel_soft" }, Console: { type: "peel_soft" }, Plinth: { type: "peel_strong" },
} });

// ── the colours as material variants, Copper Blush first ──
{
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
  // the toughened glass lid gets a clear coat (as make_whirlpool_30350.mjs); the console glass is gloss black as the rule book
  // gives it (metal 0.7, rough 0.22: plain black mirrors the room and reads pale grey)
  const coatExt = doc.getRoot().listExtensionsUsed().find((e) => e.extensionName === "KHR_materials_clearcoat") || doc.createExtension(KHRMaterialsClearcoat);
  named("LidGlass").setExtension("KHR_materials_clearcoat", coatExt.createClearcoat().setClearcoatFactor(0.3).setClearcoatRoughnessFactor(0.1));
  const SET = {
    Body: (m, f) => m.setBaseColorFactor([...lin(f.body), 1]),
    BodyFront: (m, f) => m.setBaseColorTexture(tex(`${T}/front_${f.suf}.jpg`)),
    SideL: (m, f) => m.setBaseColorTexture(tex(`${T}/side_${f.suf}.jpg`)),
    SideR: (m, f) => m.setBaseColorTexture(tex(`${T}/side_${f.suf}.jpg`)),
    TopCover: (m, f) => m.setBaseColorFactor([...lin(f.cover), 1]),
    Console: (m, f) => m.setBaseColorFactor([...lin(f.cover), 1]),
    Plinth: (m, f) => m.setBaseColorFactor([...lin(f.plinth), 1]),
    Trim: (m, f) => m.setBaseColorFactor([...lin(f.trim), 1]),
    HingeRing: (m, f) => m.setBaseColorFactor([...lin(f.trim), 1]),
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
