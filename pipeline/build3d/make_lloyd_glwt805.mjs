// Lloyd GLWT805EHPMB, Estello+ H 8 kg fully automatic top-load washing machine with in-built heater, Mid Black (the
// catalogue's name; Lloyd's pictures show a dark grey body, which is what is built). Size 542 W x 1010 H x 552 D mm (Lloyd's page
// and Sangeetha: "54.2 cm X 55.2 cm x 101 cm"). Built from Lloyd's pictures of this model (pipeline/sources/photos/lloyd_glwt805/).
// Everything those pictures don't show (the lid's angle, the tub and drum, the back) is ESTIMATED from Lloyd's Novante
// GLWT855N12CB, the closest Lloyd top-load with a lid-open picture (private/research/lloyd_glwt805/NOTES.md).
// usage: node make_lloyd_glwt805.mjs <entry.json> <tex dir> <out.glb>
import { THREE, mat, mesh, box, group, flipV, inward, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";
import fs from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsClearcoat } from "@gltf-transform/extensions";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "lloyd-glwt805ehpmb";
const T = `${TEX}/lloyd_glwt805`;

// ── size (metres); z runs front (+) to back (-), xf is the distance from the front edge ──
const W = 0.542, H = 1.010, D = 0.552;
const zF = D / 2, zB = -D / 2;
const xz = (xf) => zF - xf;
const plinthTop = 0.071, cabTop = 0.864;                       // Lloyd's front picture: plinth 72 mm, grey body to 864 mm (ESTIMATED, scaled to the published height)
const LT = 0.018;                                              // the lid's thickness
const lidTop = (xf) => 0.930 + 0.045 * xf;                     // front edge 930 mm; the top rises a little to the back
const seat = (xf) => lidTop(xf) - LT;
const LID0 = 0.012, LID1 = 0.395, LW = 0.255;                  // lid front and back edges, half width
const WELL = { x: 0.215, f0: 0.04, f1: 0.375, r: 0.045 };      // the opening under the lid
const floorY = 0.865;                                          // the tub cover round the tub opening
const tubR = 0.16, tubXf = 0.205, dz = xz(tubXf);
const drumR = 0.175, drumTop = floorY - 0.04, drumDepth = 0.40, drumFloor = drumTop - drumDepth;
// the console: a sloped face on a hump behind the lid (ESTIMATED off Lloyd's front and 3/4 pictures)
const CON0 = 0.412, ANG = (39 * Math.PI) / 180, CY0 = 0.9475;
const FACE = (H - 0.002 - CY0) / Math.sin(ANG);                // along the slope, to a top at 1008 mm
const HW0 = 0.236, HWT = 0.2025;                                // the hump's half width at its foot and at its top (Lloyd's front picture)
const hwAt = (t) => HW0 - (HW0 - HWT) * Math.min(1, Math.max(0, t)) ** 0.8;

// ── materials ──
const bodyM = mat("Body", 0x575856, { metal: 0.38, rough: 0.42 });
const frontM = mat("BodyFront", 0xffffff, { metal: 0.38, rough: 0.42 });
const sideL = mat("SideL", 0xffffff, { metal: 0.38, rough: 0.42 });
const sideR = mat("SideR", 0xffffff, { metal: 0.38, rough: 0.42 });
const coverM = mat("TopCover", 0x222222, { rough: 0.38 });
const plinthM = mat("Plinth", 0x232323, { rough: 0.7 });
const conM = mat("Console", 0x1e1e20, { rough: 0.32 });
const lidFrame = mat("LidFrame", 0x202020, { rough: 0.35 });
const trimM = mat("Trim", 0xc4c6c9, { metal: 0.85, rough: 0.25 });
const footM = mat("Foot", 0x151516, { rough: 0.8 });
const glassM = mat("LidGlass", 0x040405, { rough: 0.06, metal: 0.0, opacity: 0.95, side: THREE.DoubleSide });
const panelM = mat("PanelFace", 0x1a1a1c, { metal: 0.3, rough: 0.45 });
const tubCover = mat("TubCover", 0x2c2b2d, { rough: 0.4 });
const wellM = mat("WellWall", 0x242424, { rough: 0.5, side: THREE.DoubleSide });
const tubGrey = mat("TubRing", 0x5c5e62, { rough: 0.45, side: THREE.DoubleSide });
const drumM = mat("SteelDrum", 0xffffff, { metal: 0.6, rough: 0.32, side: THREE.DoubleSide });
const baseM = mat("DrumBase", 0x9fa2a6, { metal: 0.5, rough: 0.35 });
const pulsM = mat("Pulsator", 0xc9ccd0, { rough: 0.4, side: THREE.DoubleSide });
const finM = mat("PulsatorFin", 0x2a2b2e, { rough: 0.45 });
const holeM = mat("Hole", 0x060606, { rough: 0.9 });
const pocketM = mat("HandlePocket", 0x202020, { rough: 0.6, side: THREE.DoubleSide });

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
const root = group("LloydGLWT805");
const cab = group("Cabinet");
root.add(cab);

// ── base: the plinth in the cover's colour (Lloyd's front: 72 mm, set 8 mm in) and four levelling feet ──
{
  const s = roundRect(new THREE.Shape(), -W / 2 + 0.008, W / 2 - 0.008, 0.008, D - 0.008, 0.01, 0.01);
  cab.add(prism("Plinth", s, () => 0.008, () => plinthTop, plinthM, { caps: ["bottom"] }));
  for (const sx of [-1, 1]) for (const xf of [0.05, 0.5]) cab.add(cyl("Foot", 0.017, 0.019, 0.008, footM, sx * 0.215, 0.004, xz(xf), 20));
}

// ── cabinet: the metal body, rounded upright corners; its front and sides carry the picture's grey ──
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
  // a hand-grip pocket in each side at mid height: the left one near the front, the right one near the back (Lloyd's 3/4
  // pictures; ESTIMATED place and size)
  const pw = 0.042, ph = 0.085, pd = 0.014, PY = 0.5;
  const POCKETS = [{ sx: -1, m: sideL, xf: 0.08 }, { sx: 1, m: sideR, xf: D - 0.08 }];
  for (const { sx, m, xf } of POCKETS) {
    const PZ = xz(xf);
    const L = D - 2 * R + 0.002, sh = new THREE.Shape();
    sh.moveTo(-L / 2, -h / 2); sh.lineTo(L / 2, -h / 2); sh.lineTo(L / 2, h / 2); sh.lineTo(-L / 2, h / 2); sh.closePath();
    // the side decal's local x is world z on the left side and -z on the right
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

// ── top cover: the black band round the top, its upper face under the lid, open over the tub ──
{
  const well = () => roundRect(new THREE.Path(), -WELL.x, WELL.x, WELL.f0, WELL.f1, WELL.r, WELL.r);
  const s = roundRect(new THREE.Shape(), -W / 2, W / 2, 0, D, 0.012, 0.012); s.holes.push(well());
  cab.add(prism("TopCover", s, () => cabTop - 0.008, seat, coverM, { caps: ["top"], bev: 0.008, curve: 8 }));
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
}

// ── inside (ESTIMATED from the Novante's lid-open pictures): the tub cover, the grey ring, the steel drum, the pulsator ──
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
  const PR = 0.15;
  const dish = new THREE.LatheGeometry([[0.0, 0.04], [0.035, 0.038], [0.1, 0.022], [0.14, 0.008], [PR, 0.0]].map(([r, y]) => new THREE.Vector2(r, y)), 64);
  cab.add(mesh("Pulsator", dish, pulsM, 0, drumFloor + 0.002, dz));
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const fin = box("PulsatorFin", 0.07, 0.02, 0.042, finM, Math.cos(a) * 0.09, drumFloor + 0.002 + 0.03, dz + Math.sin(a) * 0.09);
    fin.rotation.y = -a; fin.rotation.z = 0.2; cab.add(fin);
  }
  cab.add(cyl("PulsatorHub", 0.028, 0.032, 0.016, finM, 0, drumFloor + 0.002 + 0.046, dz, 32));
}

// ── lid: flush on the cover, hinged at its back edge; a dark rim and tinted toughened glass over nearly all of it, with a
// silver strip along its front edge (Lloyd's front and 3/4 pictures) ──
const PIV = [seat(LID1) + 0.003, LID1];
const lid = group("Lid", 0, PIV[0], xz(PIV[1]));
{
  const s = lidShape(new THREE.Shape(), LW, LID0, LID1, 0.026);
  s.holes.push(roundRect(new THREE.Path(), -LW + 0.024, LW - 0.024, LID0 + 0.03, LID1 - 0.024, 0.01, 0.01));
  const fr = prism("LidFrame", s, (xf) => seat(xf) + 0.0015, (xf) => lidTop(xf) - 0.002, lidFrame, { bev: 0.0025, curve: 4 });
  fr.geometry.translate(0, -PIV[0], -xz(PIV[1]));
  lid.add(fr);
  const gs = lidShape(new THREE.Shape(), LW - 0.002, LID0 + 0.002, LID1 - 0.002, 0.025);
  const gl = prism("LidGlass", gs, (xf) => lidTop(xf) - 0.002, lidTop, glassM, { curve: 4 });
  gl.geometry.translate(0, -PIV[0], -xz(PIV[1]));
  lid.add(gl);
  // the silver strip along the front edge, a little short of each side
  const tl = 2 * (LW - 0.03);
  lid.add(box("LidTrim", tl, 0.004, 0.0024, trimM, 0, lidTop(LID0) - 0.004 - PIV[0], xz(LID0) + 0.0008 - xz(PIV[1])));
}
root.add(lid);

// ── the console: a hump behind the lid, narrowing to its top; its sloped face carries the print ──
const printTex = {};
{
  const c = Math.cos(ANG), s = Math.sin(ANG);
  const top = [CON0 + FACE * c, CY0 + FACE * s];
  // the housing is set back to 0.445 under its face's foot: the lid's rear rim swings into that recess as it opens
  const prof = [[0.445, seat(0.445) - 0.004], [0.445, CY0 - 0.012], [CON0 + 0.002, CY0 - 0.004], [CON0, CY0], top,
    [top[0] + 0.006, H - 0.0006], [top[0] + 0.014, H], [top[0] + 0.024, H - 0.0008], [D - 0.004, H - 0.03], [D, H - 0.045], [D, seat(0.445) - 0.004]];
  const sl = sideSlab("Console", prof, 2 * HW0, conM, 24);
  const pos = sl.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y <= CY0 + 0.001) continue;
    pos.setX(i, pos.getX(i) * (hwAt((y - CY0) / (H - CY0)) / HW0));
  }
  sl.geometry.computeVertexNormals();
  cab.add(sl);
  // the face's glass: a trapezoid in the slope's own plane, 1.3 mm over the housing's face
  const PW = 0.44, PH = FACE;
  const tFoot = 0, tTop = (top[1] - CY0) / (H - CY0);
  const hb = hwAt(tFoot), ht = hwAt(tTop);
  const sh = new THREE.Shape();
  sh.moveTo(-hb, -PH / 2); sh.lineTo(hb, -PH / 2); sh.lineTo(ht, PH / 2); sh.lineTo(-ht, PH / 2); sh.closePath();
  const pg0 = new THREE.ShapeGeometry(sh, 1);
  { const p = pg0.attributes.position, u = pg0.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (p.getX(i) + hb) / (2 * hb), (p.getY(i) + PH / 2) / PH); }
  const pg = group("PanelPlane", 0, CY0 + (PH / 2) * s, xz(CON0 + (PH / 2) * c));
  pg.rotation.x = -(Math.PI / 2 - ANG);
  pg.position.y += 0.0013 * c; pg.position.z += 0.0013 * s;
  pg.add(mesh("PanelFace", pg0, panelM));
  // the print: drawn at 10 px/mm (tex_lloyd_glwt805.py), over the face's 472 x 96 mm frame (the weave at its two ends is part of the print), 0.9 mm out
  const FWm = 0.472, FHm = 0.096;
  for (const [key, d] of Object.entries(JSON.parse(fs.readFileSync(`${T}/decals.json`, "utf8")))) {
    const [u0, v0, u1, v1] = d.rect;
    // the piece's rectangle cut to the face's trapezoid (Sutherland-Hodgman against the two slanted edges), its picture mapped by position
    const xl = -FWm / 2 + u0 * FWm, xr = -FWm / 2 + u1 * FWm, yt = FHm / 2 - v0 * FHm, yb = FHm / 2 - v1 * FHm;
    let poly = [[xl, yb], [xr, yb], [xr, yt], [xl, yt]];
    const clip = (poly, inside, cut) => {
      const out = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length], ia = inside(a), ib = inside(b);
        if (ia) out.push(a);
        if (ia !== ib) out.push(cut(a, b));
      }
      return out;
    };
    const edge = (sgn) => {
      const f = ([x, y]) => sgn * x - (hb + (ht - hb) * ((y + PH / 2) / PH));           // <= 0 inside
      return [(p) => f(p) <= 0, (a, b) => { const fa = f(a), fb = f(b), t = fa / (fa - fb); return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]; }];
    };
    for (const sg of [-1, 1]) { const [ins, cut] = edge(sg); poly = clip(poly, ins, cut); }
    const shp = new THREE.Shape(); poly.forEach(([x, y], i) => (i ? shp.lineTo(x, y) : shp.moveTo(x, y))); shp.closePath();
    const dg = new THREE.ShapeGeometry(shp, 1);
    { const p = dg.attributes.position, u = dg.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (p.getX(i) - xl) / (xr - xl), 1 - (p.getY(i) - yb) / (yt - yb)); }
    const dm = mesh(`PrintDecal_${key}`, dg, mat(`Print_${key}`, 0xffffff, { rough: 0.45 }), 0, 0, 0.0009);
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
  // Grain (BENCHMARK 10): the painted metal cabinet the soft peel; the dark moulded cover, console and plinth the soft and
  // strong peel; nothing on the lid glass, the panel glass or the prints
  Body: { type: "peel_soft" }, BodyFront: { type: "peel_soft" }, SideL: { type: "peel_soft" }, SideR: { type: "peel_soft" },
  TopCover: { type: "peel_soft" }, Console: { type: "peel_soft" }, Plinth: { type: "peel_strong" },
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
