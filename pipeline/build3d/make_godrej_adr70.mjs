// Godrej WTEON ADR+ 70 5.0, 7 kg 5 star fully automatic top-load washing machine, Graphite Grey.
// ESTIMATED build (owner's rule of 20 Dec 2026: Godrej shows no page, manual or gallery for this code). Followed:
//   1. Sangeetha's listing 21653: its size (56.5 W x 56.5 D x 91 H cm), the three pictures (front, the Turbo 6 pulsator, a 3/4
//      lifestyle shot) and its spec lines. The body, the panel's place and size, the lid, the pulsator and the colour come from them;
//      heights are read off the front picture as fractions of its height and laid on 910 mm (the picture draws the body taller
//      for its width than the listing's size does).
//   2. For what those pictures do not show (the back, the cord and plug, the water inlet and drain outlet, the drum's steel, the
//      well's shape, the lid's swing) the closest Godrej top-load Godrej shows: the Eon Valor 8 kg (make_godrej_val80.mjs). Its
//      cabinet has a rear console where this one has a front console, so only its back, drum and well are followed.
//   3. The panel's words and icons are too small to read in Sangeetha's pictures: left off (keys and display are shapes).
// Every figure comes from Sangeetha's listing or Godrej's sibling page; nothing else is invented (NOTES.md).
// usage: node make_godrej_adr70.mjs <entry.json> <tex dir> <out.glb>
import { THREE, mat, mesh, box, group, flipV, inward, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";
import { mergeVertices, mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import fs from "node:fs";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "godrej-wteon-adr-70-5-0-fdun-gpgr";
const T = `${TEX}/godrej_adr70`;
const TV = `${TEX}/godrej_val80`;                   // the Valor's back, drum and cord (the closest Godrej top-load shown)

// ── size (metres); z runs front (+) to back (-), xf is the distance from the front edge ──
const W = 0.565, H = 0.910, D = 0.565;
const zF = D / 2, zB = -D / 2;
const xz = (xf) => zF - xf;
const CB = 0.050, PL0 = 0.030;                     // the cabinet's lower edge; the recessed plinth's underside
const J = 0.800;                                   // the cabinet's top edge (the front picture is a view from above, so its rows over-read the heights: fitted to the 910 mm)
const TC = 0.880;                                  // the cover's top beside the lid (the lid frame stands 30 mm above it)
const DECK = 0.850;                                // the well's floor round the tub ring
// the front console: a sloped deck from the front edge up to the cover (front picture rows 148-190, 3/4 picture)
const CF = 0.0, CT = 0.13, CY0 = 0.835, CY1 = TC;
const SLOPE = Math.atan2(CY1 - CY0, CT - CF), CS = Math.cos(SLOPE), SN = Math.sin(SLOPE);
const SLEN = Math.hypot(CY1 - CY0, CT - CF);
const GW = 0.330, GH = 0.068, G1 = SLEN - 0.034, G0 = G1 - GH;     // the panel glass on it (front picture: about 330 mm across)
const GZ = 0.0035;
const OPEN = { x: 0.225, f0: 0.175, f1: 0.545, r: 0.035 };           // the opening under the lid
const drumR = 0.185, RC = 0.36, zc = xz(RC);                          // drum: 7 kg, under the opening's centre
const RH = 0.158, RL = 0.142;
const drumTop = DECK - 0.026, drumFloor = 0.40, drumDepth = drumTop - drumFloor;
const PIV = [TC + 0.002, 0.548];                    // the lid's hinge axis: height, distance from the front
const LX = 0.250;                                   // the lid's half-width
const LTOP = 0.910;                                 // the lid's top (the listing's 91 cm)

// ── materials ──
const bodyM = mat("Body", 0x373837, { metal: 0.4, rough: 0.45 });                 // Graphite Grey: the front picture reads 55 of 255
const coverM = mat("TopCover", 0x3a3b3c, { metal: 0.4, rough: 0.4 });
const shellM = mat("ConsoleShell", 0x2a2b2c, { metal: 0.4, rough: 0.4 });
const plinthM = mat("Plinth", 0x1b1b1d, { rough: 0.75 });
const footM = mat("Foot", 0x151516, { rough: 0.8 });
const backM = mat("BackPanel", 0xffffff, { rough: 0.6, metal: 0.2 });
const glassPanelM = mat("PanelGlass", 0x060607, { rough: 0.06 });
const edgeM = mat("PanelEdge", 0x1d1e20, { rough: 0.3, metal: 0.3 });
const btnM = mat("Button", 0x2a2a2c, { rough: 0.35 });
const ledM = mat("Display", 0x0d1812, { rough: 0.15 });
const chromeM = mat("Chrome", 0xc9cbce, { metal: 0.9, rough: 0.22 });
const lidGlassM = mat("LidGlass", 0xa7a9ac, { rough: 0.25, metal: 0.1, opacity: 0.82, side: THREE.DoubleSide });   // frosted (3/4 picture)
const lidFrameM = mat("LidFrame", 0x2a2b2d, { rough: 0.4, metal: 0.2 });
const hingeM = mat("Hinge", 0x1a1a1c, { rough: 0.45 });
const wellM = mat("WellGrey", 0x1d1e20, { rough: 0.5, side: THREE.DoubleSide });
const ringM = mat("TubRing", 0xd8d9db, { rough: 0.4, side: THREE.DoubleSide });
const drumM = mat("SteelDrum", 0xffffff, { rough: 0.32, metal: 0.55, side: THREE.DoubleSide });
const pulsM = mat("Pulsator", 0xc9cacd, { rough: 0.4, metal: 0.2 });
const holeM = mat("PulsatorHole", 0x1a1a1c, { rough: 0.6 });
const capM = mat("PulsatorCap", 0x9fbfe0, { rough: 0.3 });
const cordM = mat("Cord", 0x161617, { rough: 0.6 });
const plugM = mat("Plug", 0x161617, { rough: 0.5 });
const inletM = mat("Inlet", 0x2a2a2c, { rough: 0.5 });
const outletM = mat("Outlet", 0xe9e9ea, { rough: 0.45 });
const recessM = mat("HandleRecess", 0x0e0e0f, { rough: 0.7 });

const cyl = (name, rt, rb, h, m, x, y, z, seg = 24) => mesh(name, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);

// A plan shape stood up between two surfaces (make_lg_t12.mjs's prism): the shape (x, xf - zF) is extruded upward, then every
// vertex is lifted to its place between bot(x, xf) and top(x, xf). caps picks the caps to keep.
function prism(name, shape, bot, top, material, { bev = 0, caps = ["top", "bottom"], curve = 8, segs = 2 } = {}) {
  const t0 = 0.02;
  const g0 = new THREE.ExtrudeGeometry(shape, { depth: t0, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelOffset: -bev, bevelSegments: segs, curveSegments: curve });
  const pos = g0.attributes.position, nor = g0.attributes.normal, uv = g0.attributes.uv;
  const P = [], N = [], U = [];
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
      N.push(nor.getX(k), nor.getZ(k), -nor.getY(k));
      U.push(uv.getX(k), uv.getY(k));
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
  const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false, curveSegments: 6 });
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

const root = group("GodrejEonAdr70");
const cab = group("Cabinet");
root.add(cab);

// ── base: four levelling feet and the recessed black plinth ──
cab.add(prism("Plinth", roundRect(new THREE.Shape(), -W / 2 + 0.012, W / 2 - 0.012, 0.012, D - 0.012, 0.015, 0.006), flat(PL0), flat(CB + 0.002), plinthM, { caps: ["bottom"] }));
for (const sx of [-1, 1]) for (const xf of [0.032, D - 0.032]) cab.add(cyl("Foot", 0.019, 0.021, PL0, footM, sx * (W / 2 - 0.04), PL0 / 2, xz(xf), 20));

// ── cabinet: Graphite Grey, rounded upright corners ──
cab.add(prism("CabinetBody", roundRect(new THREE.Shape(), -W / 2, W / 2, 0, D, 0.024, 0.009), flat(CB), flat(J), bodyM, { caps: ["bottom"], curve: 10 }));
// the side handle recesses (Godrej's Valor has one on each side, toward the front on the left and toward the back on the right;
// the front picture shows a dark notch at the top left): ESTIMATED from the Valor
for (const [sx, xf] of [[-1, 0.15], [1, D - 0.15]]) cab.add(box("HandleRecess", 0.004, 0.034, 0.09, recessM, sx * (W / 2 - 0.0015), 0.66, xz(xf)));
// the back: the Valor's rear photo, straightened, the cord and plug painted out (they are modelled below)
{
  const p = mesh("BackDecal", flipV(new THREE.PlaneGeometry(0.561, TC - 0.045)), backM, 0, (TC + 0.045) / 2, zB - 0.0009);
  p.rotation.y = Math.PI;
  cab.add(p);
}

// ── top cover: from the cabinet's top edge to 835 mm behind the console, the opening for the lid in it ──
{
  const s = roundRect(new THREE.Shape(), -W / 2 - 0.0005, W / 2 + 0.0005, CT, D + 0.0005, 0.0, 0.0095);
  s.holes.push(roundRect(new THREE.Path(), -OPEN.x, OPEN.x, OPEN.f0, OPEN.f1, OPEN.r, OPEN.r));
  cab.add(prism("TopCover", s, flat(J - 0.003), flat(TC), coverM, { caps: ["top"], curve: 10 }));
}
// ── the console: the sloped front deck with the panel glass, the display and the keys ──
{
  const prof = [[CF, J - 0.003], [CF, CY0], [CT, CY1], [CT, J - 0.003]];
  cab.add(sideSlab("Console", prof, W + 0.001, shellM));
  const onPanel = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, SN, -CS), new THREE.Vector3(0, CS, SN)).setPosition(0, CY0, xz(CF));
  const r = 0.008, sh = new THREE.Shape();
  sh.moveTo(-GW / 2 + r, G0); sh.lineTo(GW / 2 - r, G0); sh.absarc(GW / 2 - r, G0 + r, r, -Math.PI / 2, 0, false);
  sh.lineTo(GW / 2, G1 - r); sh.absarc(GW / 2 - r, G1 - r, r, 0, Math.PI / 2, false);
  sh.lineTo(-GW / 2 + r, G1); sh.absarc(-GW / 2 + r, G1 - r, r, Math.PI / 2, Math.PI, false);
  sh.lineTo(-GW / 2, G0 + r); sh.absarc(-GW / 2 + r, G0 + r, r, Math.PI, 1.5 * Math.PI, false);
  const gg = new THREE.ShapeGeometry(sh, 10);
  gg.translate(0, 0, GZ);
  {
    const ex = new THREE.ExtrudeGeometry(sh, { depth: GZ, bevelEnabled: false, curveSegments: 10 });
    const side = ex.groups.find((g) => g.materialIndex === 1);
    const e = new THREE.BufferGeometry();
    for (const k of ["position", "normal"]) { const a = ex.attributes[k]; e.setAttribute(k, new THREE.Float32BufferAttribute(a.array.slice(side.start * 3, (side.start + side.count) * 3), 3)); }
    cab.add(mesh("PanelEdge", e.applyMatrix4(onPanel), edgeM));
  }
  cab.add(mesh("PanelGlass", gg.applyMatrix4(onPanel), glassPanelM));
  // the display window and the keys (shapes only: the words and icons are not readable in the listing's pictures; ESTIMATED layout)
  const dis = new THREE.PlaneGeometry(0.07, 0.022); dis.translate(-0.075, G1 - 0.024, GZ + 0.0004);
  cab.add(mesh("DisplayWindow", dis.applyMatrix4(onPanel), ledM));
  const discs = [], sides = [], rings = [];
  const key = (x, s, rr) => {
    const t = new THREE.CircleGeometry(rr, 36); t.translate(x, s, GZ + 0.0018); discs.push(t.applyMatrix4(onPanel));
    const c = new THREE.CylinderGeometry(rr, rr, 0.0018, 36, 1, true); c.rotateX(Math.PI / 2); c.translate(x, s, GZ + 0.0009); sides.push(c.applyMatrix4(onPanel));
    const g = new THREE.TorusGeometry(rr + 0.0004, 0.0007, 8, 40); g.scale(1, 1, 1.4); g.translate(x, s, GZ + 0.0009); rings.push(g.applyMatrix4(onPanel));
  };
  for (let i = 0; i < 7; i++) key(-0.135 + i * 0.03, G0 + 0.022, 0.0075);
  key(0.105, G1 - 0.026, 0.0095); key(0.14, G1 - 0.026, 0.0095);
  cab.add(mesh("KeyDiscs", mergeGeometries(discs), btnM));
  cab.add(mesh("KeySides", mergeGeometries(sides), btnM));
  cab.add(mesh("KeyRings", mergeGeometries(rings), chromeM));
}

// ── the well: grey walls down to the deck, the light grey tub ring, the stainless steel drum, the Turbo 6 pulsator ──
{
  const s = roundRect(new THREE.Shape(), -OPEN.x, OPEN.x, OPEN.f0, OPEN.f1, OPEN.r, OPEN.r);
  const h = new THREE.Path(); h.absarc(0, RC - zF, RH, 0, Math.PI * 2, true); s.holes.push(h);
  const g = new THREE.ShapeGeometry(s, 16);
  g.rotateX(-Math.PI / 2);
  cab.add(mesh("Deck", g, wellM, 0, DECK, 0));
  // the well's walls from the cover down to the deck (the opening's outline, facing in)
  {
    const o = roundRect(new THREE.Shape(), -OPEN.x, OPEN.x, OPEN.f0, OPEN.f1, OPEN.r, OPEN.r).getPoints(8);
    const P = [];
    for (let i = 0; i < o.length - 1; i++) { const a = o[i], b = o[i + 1]; P.push(a.x, TC, -a.y, b.x, TC, -b.y, b.x, DECK, -b.y, a.x, TC, -a.y, b.x, DECK, -b.y, a.x, DECK, -a.y); }
    const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); wg.computeVertexNormals();
    cab.add(mesh("WellWall", wg, wellM));
  }
  const ring = new THREE.LatheGeometry([[drumR, -0.026], [RL, -0.024], [RL - 0.002, -0.018], [RL, -0.010], [RH - 0.004, 0.002], [RH, 0.0015]].map(([r, y]) => new THREE.Vector2(r, y)), 96);
  cab.add(mesh("TubRing", ring, ringM, 0, DECK, zc));
  const dg = new THREE.CylinderGeometry(drumR, drumR, drumDepth, 96, 1, true);
  const duv = dg.attributes.uv;
  const uRep = 12, vRep = drumDepth / ((2 * Math.PI * drumR) / uRep);
  for (let i = 0; i < duv.count; i++) duv.setXY(i, duv.getX(i) * uRep, 1 - duv.getY(i) * vRep);
  inward(dg);
  cab.add(mesh("SteelDrum", dg, drumM, 0, drumTop - drumDepth / 2, zc));
  const fl = new THREE.CircleGeometry(drumR, 72); fl.rotateX(-Math.PI / 2);
  cab.add(mesh("DrumFloor", fl, pulsM, 0, drumFloor, zc));
  // the Turbo 6 pulsator (Sangeetha's picture): a light grey dish with six lobes, each with a cluster of holes and slanted
  // grooves, a round centre button
  const RP = 0.165;
  const dish = new THREE.LatheGeometry([[0, 0.016], [0.04, 0.0155], [0.11, 0.009], [RP, 0.003], [RP + 0.004, 0]].map(([r, y]) => new THREE.Vector2(r, y)), 72);
  cab.add(mesh("Pulsator", dish, pulsM, 0, drumFloor, zc));
  const ridges = [], holes = [];
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    const g = new THREE.BoxGeometry(RP - 0.04, 0.007, 0.006);
    g.translate((RP + 0.04) / 2, 0.0095, 0); g.rotateY(-a);
    ridges.push(g.toNonIndexed());
    for (const [r, off] of [[0.075, 0.0], [0.1, -0.012], [0.1, 0.012], [0.125, -0.006], [0.125, 0.018]]) {
      const ha = a + 0.18 + off / r * 1.0;
      const c = new THREE.CircleGeometry(0.0045, 12); c.rotateX(-Math.PI / 2); c.translate(r * Math.cos(ha), 0.0115 - 0.0045 * (r / RP) * 0.5, -r * Math.sin(ha));
      holes.push(c);
    }
  }
  cab.add(mesh("PulsatorRidges", mergeGeometries(ridges), pulsM, 0, drumFloor, zc));
  cab.add(mesh("PulsatorHoles", mergeGeometries(holes), holeM, 0, drumFloor + 0.001, zc));
  const cc = new THREE.SphereGeometry(0.021, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2); cc.scale(1, 0.55, 1);
  cab.add(mesh("PulsatorCap", cc, capM, 0, drumFloor + 0.015, zc));
}

// ── lid: hinged at its back edge; frosted toughened glass in a dark frame, its top at 910 mm ──
const lid = group("Lid", 0, PIV[0], xz(PIV[1]));
{
  const add = (m) => { m.position.y -= PIV[0]; m.position.z -= xz(PIV[1]); lid.add(m); return m; };
  const LF = OPEN.f0 - 0.012, LB = PIV[1] - 0.003, gT = 0.006, yTop = LTOP;
  const mid = xz((LF + LB) / 2), dep = LB - LF;
  add(box("LidGlass", 2 * LX, gT, dep, lidGlassM, 0, yTop - gT / 2, mid));
  // the frame: a skirt round the glass from the cover up to it, and a border on top of it
  const hh = yTop - gT - (PIV[0]);
  for (const sx of [-1, 1]) add(box("LidSkirtSide", 0.006, yTop - PIV[0], dep, lidFrameM, sx * (LX - 0.003), (yTop + PIV[0]) / 2, mid));
  add(box("LidSkirtFront", 2 * LX, yTop - PIV[0], 0.006, lidFrameM, 0, (yTop + PIV[0]) / 2, xz(LF + 0.003)));
  add(box("LidSkirtBack", 2 * LX, yTop - PIV[0], 0.006, lidFrameM, 0, (yTop + PIV[0]) / 2, xz(LB - 0.003)));
  for (const sx of [-1, 1]) add(box("LidBorderSide", 0.034, 0.003, dep, lidFrameM, sx * (LX - 0.017), yTop - 0.0015, mid));
  add(box("LidBorderFront", 2 * LX, 0.003, 0.034, lidFrameM, 0, yTop - 0.0015, xz(LF + 0.017)));
  add(box("LidBorderBack", 2 * LX, 0.003, 0.034, lidFrameM, 0, yTop - 0.0015, xz(LB - 0.017)));
  for (const sx of [-1, 1]) {
    const b = cyl("HingeBarrel", 0.0055, 0.0055, 0.035, hingeM, sx * 0.17, PIV[0], xz(PIV[1]), 16);
    b.rotation.z = Math.PI / 2;
    add(b);
  }
}
root.add(lid);
for (const sx of [-1, 1]) cab.add(box("HingeBracket", 0.03, 0.005, 0.016, hingeM, sx * 0.17, TC + 0.0025 + 0.0008, xz(PIV[1] - 0.002)));

// ── the back: the power cord with its 3-pin plug, the water inlet, the drain outlet (the Valor's back, scaled to this cabinet) ──
{
  const CORD = JSON.parse(fs.readFileSync(`${TV}/cord.json`, "utf8"));
  const sx = (x) => x * (W / 0.542), sy = (y) => y * (TC / 0.893);
  const cp = CORD.cord.map(([x, y]) => new THREE.Vector3(sx(x), sy(y), zB - 0.0055));
  cp.unshift(new THREE.Vector3(cp[0].x - 0.004, cp[0].y + 0.01, zB - 0.003));
  cab.add(mesh("PowerCord", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cp, false, "centripetal"), 120, 0.0045, 8, false), cordM));
  const [px, py] = CORD.plug;
  const tri = new THREE.Shape();
  tri.moveTo(-0.019, -0.027); tri.lineTo(0.019, -0.027); tri.quadraticCurveTo(0.024, -0.027, 0.022, -0.02);
  tri.lineTo(0.004, 0.024); tri.quadraticCurveTo(0, 0.029, -0.004, 0.024);
  tri.lineTo(-0.022, -0.02); tri.quadraticCurveTo(-0.024, -0.027, -0.019, -0.027);
  const pg = new THREE.ExtrudeGeometry(tri, { depth: 0.020, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2, curveSegments: 6 });
  pg.rotateY(Math.PI);
  cab.add(mesh("Plug", pg, plugM, sx(px), sy(py) + 0.006, zB - 0.002));
  cab.add(cyl("InletValve", 0.012, 0.012, 0.016, inletM, 0.047, sy(0.849), zB - 0.008, 24).rotateX(Math.PI / 2));
  cab.add(cyl("HoseOutlet", 0.013, 0.013, 0.02, outletM, -0.045, 0.08, zB - 0.010, 24).rotateX(Math.PI / 2));
}

const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
await exportGLB(root, clips, OUT, { BackPanel: `${TV}/back.jpg`, SteelDrum: `${TV}/drum.jpg` }, { dir: `${TEX}/grain`, materials: {
  Body: { type: "peel_soft" }, TopCover: { type: "peel_soft" }, ConsoleShell: { type: "peel_soft" }, Plinth: { type: "peel_strong" },
} });
