// Haier HWM80-310BKN, 8 kg fully automatic top-load washing machine (310 series), black.
// Built to Haier's size, 520 W x 930 H x 540 D mm (Haier India's page for HWM80-310BKN, "Dimensions WxDxH (mm) 520*540*930";
// Sangeetha's listing says 93 x 54 x 52 cm), and to Haier's own gallery for this body (the six 1200 px renders that Haier
// India's HWM80-310BKN page and Haier's HWM80-310BK page show): front-above with the lid shut, lid up, 3/4 front-right,
// back, 3/4 front-left, and the top seen from the front. Haier's renders are drawn about 870 mm tall to 520 mm wide (front
// and back views alike); every height read off them is scaled to the published 930 mm (ESTIMATED, see NOTES.md).
// The front is bowed like the 306 series' (an arc of about 1.52 m radius, ESTIMATED off the top-front render). The top
// cover's front deck, which carries the control panel, is a plane sloping 22 degrees (its print rows are straight in
// Haier's photo); behind it the top cover rises 9 degrees to the back and the lid lies on it, in front of a band that runs
// across the back at the machine's full height.
// usage: node make_haier_hwm80_310.mjs <entry.json> <tex dir> <out.glb>
import { THREE, mat, mesh, box, group, inward, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import fs from "node:fs";
import { uvDecal } from "./decal_curved.mjs";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = "haier-hwm80-310bkn";
const T = `${TEX}/haier_hwm80_310`;

// ── size (metres): x across, y up, z front (+) to back (-); d is the distance back from the front edge at the middle ──
const W = 0.52, H = 0.93, D = 0.54;
const zF = D / 2, zB = -D / 2;
const R = 1.52;                                   // the front's bow (plan radius)
const sag = (x) => (x * x) / (2 * R);
const plinthBot = 0.013, plinthTop = 0.077, S = 0.735;   // the plinth's underside and top, the cabinet's top (the seam)
const RC = 0.02, RB = 0.012;                      // plan corner radii, front and back

// the top cover's upper surface: the panel deck (plane P1, 22 degrees) from its front edge back to the crease at d 0.105,
// then the plane P2 rising 9 degrees to the back; the lid lies on P2
const A1 = Math.tan((22 * Math.PI) / 180), A2 = Math.tan((9 * Math.PI) / 180);
const dDF = 0.010, yDF = 0.788, dC = 0.105;
const P1 = (d) => yDF + (d - dDF) * A1;
const P2 = (d) => P1(dC) + (d - dC) * A2;
// the band across the back, behind the lid (Haier's high 3/4, 3/4 front-right and top-front views show it behind the lid's
// vents): its front face rises from P2 at d 0.503, rounds over and runs flat at the machine's full height to the back
// (ESTIMATED: 37 mm deep, standing 18 mm over the lid's back edge; it ends before the back corners' rounding starts)
const BAND = [[0.503, P2(0.503)], [0.507, H - 0.006], [0.510, H - 0.0017], [0.515, H]];
const bandY = (d) => {
  for (let k = 1; k < BAND.length; k++) if (d <= BAND[k][0]) { const [d0, y0] = BAND[k - 1], [d1, y1] = BAND[k]; return y0 + ((y1 - y0) * (d - d0)) / (d1 - d0); }
  return H;
};
const topY = (d) => (d < dC ? P1(d) : d <= BAND[0][0] ? P2(d) : bandY(d));
const RT = 0.01;                                  // the radius of the top cover's rounded upper edge

// the panel texture's plane coordinates (tex_haier_hwm80_310.py): u = x in mm, w = mm down the deck from the lid's front
// edge at the middle (d 0.073); the texture spans u -260..260, w -13..68
const dL0 = 0.073, COS1 = Math.cos(Math.atan(A1));
const wOf = (d) => ((dL0 - d) / COS1) * 1000;
const deckUV = (x, d) => [(x * 1000 + 260) / 520, (wOf(d) + 13) / 81];
const dPanelBack = dL0 + (0.013 * COS1);          // w = -13 mm: where the panel texture ends, under the lid

// ── materials ──
const bodyM = mat("Body", 0x232427, { metal: 0.35, rough: 0.36 });                 // black PCM cabinet (Haier's renders)
const coverM = mat("TopCover", 0x1d1e21, { metal: 0.2, rough: 0.33 });
const black = mat("BlackPlastic", 0x111113, { rough: 0.3 });
const plinthM = mat("Plinth", 0x161618, { rough: 0.7 });
const footM = mat("Foot", 0x101112, { rough: 0.8 });
const panelM = mat("PanelFace", 0xffffff, { rough: 0.24 });
const lidM = mat("LidFrame", 0x1b1c1f, { rough: 0.32 });
const glassM = mat("LidGlass", 0x060607, { rough: 0.08, opacity: 0.93, side: THREE.DoubleSide });
const wellM = mat("Well", 0x111214, { rough: 0.5 });
const tubM = mat("TubCover", 0x5c5f63, { rough: 0.55 });          // mid grey (Haier's lid-up render)
const drumM = mat("PillowDrum", 0xffffff, { metal: 0.3, rough: 0.35, side: THREE.DoubleSide });
const baseM = mat("DrumBase", 0x3a3b3e, { rough: 0.45 });
const pulsM = mat("Pulsator", 0x2e2f32, { rough: 0.4 });
const boxM = mat("DetergentBox", 0x060607, { rough: 0.45 });
const grooveM = mat("Groove", 0x202124, { metal: 0.35, rough: 0.38 });
const handleM = mat("HandleInsert", 0x141517, { rough: 0.45 });
const ventM = mat("Vent", 0x030304, { rough: 0.8 });
const hingeM = mat("Hinge", 0x2a2b2e, { rough: 0.4 });
const rearM = mat("RearPlate", 0xd3d5d8, { metal: 0.2, rough: 0.55 });
const greyM = mat("GreyFitting", 0x8c8e92, { metal: 0.3, rough: 0.45 });
const screwM = mat("Screw", 0x9fa2a6, { metal: 0.7, rough: 0.35 });

const cyl = (name, rt, rb, h, m, x, y, z, seg = 24) => mesh(name, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);

// ── plan outlines ──
// the cabinet's: [x, z] round the bowed front, rounded corners, flat sides and back (as make_haier_hwm70es5.mjs)
function outline(inset = 0, n = 24) {
  const w = W / 2 - inset, zb = zB + inset, rc = RC, rb = RB;
  const zf = (x) => zF - inset - sag(x);
  const pts = [];
  const xs = w - rc;
  for (let i = 0; i <= n; i++) { const x = -xs + (2 * xs * i) / n; pts.push([x, zf(x)]); }
  const zc = zf(xs) - rc;
  for (let i = 1; i <= 6; i++) { const a = (Math.PI / 2) * (1 - i / 6); pts.push([xs + rc * Math.cos(a), zc + rc * Math.sin(a)]); }
  for (let i = 0; i <= 6; i++) { const a = -(Math.PI / 2) * (i / 6); pts.push([w - rb + rb * Math.cos(a), zb + rb + rb * Math.sin(a)]); }
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 - (Math.PI / 2) * (i / 6); pts.push([-w + rb + rb * Math.cos(a), zb + rb + rb * Math.sin(a)]); }
  for (let i = 0; i < 6; i++) { const a = Math.PI + (Math.PI / 2) * (i / 6); pts.push([-xs + rc * Math.cos(a), zc - rc * Math.sin(a)]); }
  return pts;
}
// the top cover's: the same shape, its sides cut at fixed depths (the crease among them) so its sloping top edge follows
// the two planes exactly; every inset has the same points in the same order. Sections are tagged for the panel face.
const SIDE_D = [0.065, dPanelBack, dC, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, ...BAND.map(([d]) => d)];
function outline2(inset = 0, n = 40) {
  const w = W / 2 - inset, zb = zB + inset, rc = RC, rb = RB;
  const zf = (x) => zF - inset - sag(x);
  const pts = [];
  const xs = w - rc;
  for (let i = 0; i <= n; i++) { const x = -xs + (2 * xs * i) / n; pts.push([x, zf(x), "front"]); }
  const zc = zf(xs) - rc;
  for (let i = 1; i <= 8; i++) { const a = (Math.PI / 2) * (1 - i / 8); pts.push([xs + rc * Math.cos(a), zc + rc * Math.sin(a), "front"]); }
  for (const d of SIDE_D) pts.push([w, zF - d, "side"]);
  for (let i = 0; i <= 6; i++) { const a = -(Math.PI / 2) * (i / 6); pts.push([w - rb + rb * Math.cos(a), zb + rb + rb * Math.sin(a), "back"]); }
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 - (Math.PI / 2) * (i / 6); pts.push([-w + rb + rb * Math.cos(a), zb + rb + rb * Math.sin(a), "back"]); }
  for (const d of [...SIDE_D].reverse()) pts.push([-w, zF - d, "side"]);
  for (let i = 0; i < 8; i++) { const a = Math.PI + (Math.PI / 2) * (i / 8); pts.push([-xs + rc * Math.cos(a), zc - rc * Math.sin(a), "front"]); }
  return pts;
}
// a vertical strip along a polyline of [x, z] from y0 to y1, faces outward (away from cx, cz) or inward
function ribbon(name, pts, y0, y1, m, { closed = false, inwardFace = false, centre = [0, 0] } = {}) {
  const P = [], N = [], U = [];
  const list = closed ? [...pts, pts[0]] : pts;
  const Y0 = typeof y0 === "function" ? y0 : () => y0, Y1 = typeof y1 === "function" ? y1 : () => y1;
  let len = 0;
  for (let i = 0; i < list.length - 1; i++) {
    const [ax, az] = list[i], [bx, bz] = list[i + 1];
    let nx = bz - az, nz = -(bx - ax);
    const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    const mx = (ax + bx) / 2 - centre[0], mz = (az + bz) / 2 - centre[1];
    if ((nx * mx + nz * mz < 0) !== inwardFace) { nx = -nx; nz = -nz; }
    const seg = Math.hypot(bx - ax, bz - az);
    const a = [ax, Y0(ax, az), az, len], b = [bx, Y0(bx, bz), bz, len + seg], c = [bx, Y1(bx, bz), bz, len + seg], d = [ax, Y1(ax, az), az, len];
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const tri = nn[0] * nx + nn[2] * nz > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c];
    for (const v of tri) { P.push(v[0], v[1], v[2]); N.push(nx, 0, nz); U.push(v[3] / 0.2, v[1] / 0.2); }
    len += seg;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  return mesh(name, mergeVertices(g, 1e-7), m);
}
// a flat plate from a plan outline ([x, z] points) with holes, facing up (or down), at height y or on a height function
function plate(name, pts, holes, y, m, { down = false, uvFn = null } = {}) {
  const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
  const g = new THREE.ShapeGeometry(s, 4);
  g.rotateX(-Math.PI / 2);
  if (down) { g.rotateX(Math.PI); g.scale(1, 1, -1); inward(g); for (let i = 0; i < g.attributes.normal.count; i++) g.attributes.normal.setXYZ(i, 0, -1, 0); }
  const p = g.attributes.position;
  if (typeof y === "function") { for (let i = 0; i < p.count; i++) p.setY(i, y(p.getX(i), p.getZ(i))); g.computeVertexNormals(); y = 0; }
  if (uvFn) { const u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, ...uvFn(p.getX(i), p.getZ(i))); }
  return mesh(name, g, m, 0, y, 0);
}
// a band between two closed rings of [x, y, z] points with the same count, facing away from the inside point
function band(name, A, B, m, inside) {
  const P = [], N = [];
  for (let k = 0; k < A.length; k++) {
    const a = A[k], b = A[(k + 1) % A.length], c = B[(k + 1) % B.length], d = B[k];
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const mid = [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4, (a[2] + b[2] + c[2] + d[2]) / 4];
    const out = nn[0] * (mid[0] - inside[0]) + nn[1] * (mid[1] - inside[1]) + nn[2] * (mid[2] - inside[2]) > 0;
    const tri = out ? [a, b, c, a, c, d] : [a, c, b, a, d, c];
    if (!out) nn = nn.map((v) => -v);
    const l = Math.hypot(...nn) || 1; nn = nn.map((v) => v / l);
    for (const v of tri) { P.push(...v); N.push(...nn); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  return mesh(name, mergeVertices(g, 1e-7), m);
}
const rrect = (x0, x1, z0, z1, r, n = 6) => {           // a plan rounded rectangle, z0 front (larger z), z1 back
  const p = [];
  const arc = (cx, cz, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + (Math.PI / 2) * (i / n); p.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); } };
  arc(x1 - r, z0 - r, 0); arc(x0 + r, z0 - r, Math.PI / 2); arc(x0 + r, z1 + r, Math.PI); arc(x1 - r, z1 + r, 1.5 * Math.PI);
  return p;
};
const circle = (cx, cz, r, n = 48) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cz + r * Math.sin((i / n) * 2 * Math.PI)]);

const root = group("HaierHWM80310");
const cab = group("Cabinet");
root.add(cab);

// ── base: the black plinth (ESTIMATED 13-77 mm off Haier's front and back views) on four small round feet near the
// corners (front view: 22 mm across, 13 mm tall, 228 mm either side of the middle) ──
{
  const o = outline(0.0015);
  cab.add(ribbon("Plinth", o, plinthBot, plinthTop, plinthM, { closed: true }));
  cab.add(plate("PlinthUnder", o, [], plinthBot, plinthM, { down: true }));
  for (const sx of [-1, 1]) for (const back of [false, true]) {
    const x = sx * 0.228, z = back ? zB + 0.032 : zF - 0.032 - sag(x);
    cab.add(cyl(back ? "FootFixed" : "FootAdjustable", 0.011, 0.011, plinthBot, footM, x, plinthBot / 2, z, 20));
  }
}

// ── cabinet: the bowed front, its corners and the back as one wrap, 1 mm inside the top cover's outline; the two sides
// flat panels with their grooves and handle (Haier's 3/4 views: the right side has the long groove at the front, the short
// groove and the handle above it at the back; the left side the same turned round, as on the 306 series) ──
const CI = 0.001;
const SIDE = {
  long: { w: 0.065, y0: 0.12, y1: 0.70, d: 0.135 },
  short: { w: 0.065, y0: 0.18, y1: 0.49, d: 0.45 },
  handle: { w: 0.072, h: 0.058, y: 0.548, d: 0.455 },
};
{
  const o = outline(CI);
  const WS = W / 2 - CI;
  const right = []; for (let i = 0; i < o.length; i++) if (Math.abs(o[i][0] - WS) < 1e-6) right.push(i);
  const left = []; for (let i = 0; i < o.length; i++) if (Math.abs(o[i][0] + WS) < 1e-6) left.push(i);
  const rf = Math.min(...right), lb = Math.max(...left);
  const front = [...o.slice(lb), ...o.slice(0, rf + 1)];
  const rb = Math.max(...right), lf = Math.min(...left);
  const back = o.slice(rb, lf + 1);
  cab.add(ribbon("CabinetFront", front, plinthTop - 0.002, S, bodyM, { centre: [0, 0.05] }));
  cab.add(ribbon("CabinetBack", back, plinthTop - 0.002, S, bodyM, { centre: [0, 0.05] }));
  const zFront = o[rf][1], zBack = o[rb][1];
  for (const sx of [1, -1]) {
    const dz = (d) => (sx > 0 ? zF - d : zB + d);
    const pill = (g) => {
      const p = [], r = g.w / 2, cz = dz(g.d), n = 10;
      for (let i = 0; i <= n; i++) { const a = Math.PI + (Math.PI * i) / n; p.push([cz + r * Math.cos(a), g.y0 + r + r * Math.sin(a)]); }
      for (let i = 0; i <= n; i++) { const a = (Math.PI * i) / n; p.push([cz + r * Math.cos(a), g.y1 - r + r * Math.sin(a)]); }
      return p;
    };
    const hd = SIDE.handle, hz = dz(hd.d);
    const hole = [[hz - hd.w / 2, hd.y - hd.h / 2], [hz + hd.w / 2, hd.y - hd.h / 2], [hz + hd.w / 2, hd.y + hd.h / 2], [hz - hd.w / 2, hd.y + hd.h / 2]];
    const holes = [pill(SIDE.long), pill(SIDE.short), hole];
    const map = ([z, y]) => new THREE.Vector2(sx > 0 ? -z : z, y);
    const s = new THREE.Shape([[zFront, plinthTop - 0.002], [zBack, plinthTop - 0.002], [zBack, S], [zFront, S]].map(map));
    for (const h of holes) s.holes.push(new THREE.Path(h.map(map)));
    const g = new THREE.ShapeGeometry(s, 6);
    g.rotateY(sx * Math.PI / 2);
    cab.add(mesh("CabinetSide", g, bodyM, sx * WS, 0, 0));
    // the pockets behind the holes: walls 9 mm deep (grooves) and 26 mm (handle), and a floor
    const pocket = (name, pts, depth, m) => {
      const P = [], N = [];
      const cz = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
      for (let i = 0; i < pts.length; i++) {
        const [az, ay] = pts[i], [bz, by] = pts[(i + 1) % pts.length];
        const mz = (az + bz) / 2, my = (ay + by) / 2;
        let nz = -(by - ay), ny = bz - az; const l = Math.hypot(nz, ny) || 1; nz /= l; ny /= l;
        if (nz * (cz - mz) + ny * (cy - my) < 0) { nz = -nz; ny = -ny; }
        const x0 = sx * WS, x1 = sx * (WS - depth);
        const A = [x0, ay, az], B = [x0, by, bz], C = [x1, by, bz], Dd = [x1, ay, az];
        const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [Dd[0] - A[0], Dd[1] - A[1], Dd[2] - A[2]];
        const nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
        const tri = nn[1] * ny + nn[2] * nz > 0 ? [A, B, C, A, C, Dd] : [A, C, B, A, Dd, C];
        for (const v of tri) { P.push(...v); N.push(0, ny, nz); }
      }
      const gw = new THREE.BufferGeometry();
      gw.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      gw.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
      cab.add(mesh(name, gw, m));
      const gf = new THREE.ShapeGeometry(new THREE.Shape(pts.map(map)), 6);
      gf.rotateY(sx * Math.PI / 2);
      cab.add(mesh(name + "Floor", gf, m, sx * (WS - depth), 0, 0));
    };
    pocket("Groove", pill(SIDE.long), 0.006, grooveM);
    pocket("Groove", pill(SIDE.short), 0.006, grooveM);
    pocket("HandlePocket", hole, 0.026, handleM);
    const fr = new THREE.Shape([[hz - hd.w / 2 - 0.007, hd.y - hd.h / 2 - 0.007], [hz + hd.w / 2 + 0.007, hd.y - hd.h / 2 - 0.007], [hz + hd.w / 2 + 0.007, hd.y + hd.h / 2 + 0.007], [hz - hd.w / 2 - 0.007, hd.y + hd.h / 2 + 0.007]].map(map));
    fr.holes.push(new THREE.Path(hole.map(map)));
    const gfr = new THREE.ShapeGeometry(fr);
    gfr.rotateY(sx * Math.PI / 2);
    cab.add(mesh("HandleFrame", gfr, handleM, sx * (WS + 0.0004), 0, 0));
    cab.add(box("HandleGrip", 0.02, 0.012, hd.w, handleM, sx * (WS - 0.012), hd.y + hd.h / 2 - 0.006, hz));
  }
}

// ── the back (Haier's back view): two light grey cover plates, the upper one just under the seam (324 x 100 mm), the lower
// ribbed one (351 x 530 mm), screws beside them, a round grey cap at the right; sizes ESTIMATED off the view ──
{
  const zb = zB + CI;
  cab.add(box("RearPlate", 0.324, 0.1, 0.0012, rearM, 0.01, 0.678, zb - 0.0006));
  for (const [y, w] of [[0.71, 0.29], [0.66, 0.2]]) cab.add(box("RearPlateRib", w, 0.022, 0.0012, rearM, y > 0.7 ? 0.01 : -0.005, y, zb - 0.0016));
  cab.add(box("RearPlate", 0.351, 0.53, 0.0012, rearM, 0.0085, 0.357, zb - 0.0006));
  for (let i = 0; i < 8; i++) cab.add(box("RearPlateRib", 0.3, 0.026, 0.0012, rearM, 0.0085, 0.56 - i * 0.058, zb - 0.0016));
  for (let i = 0; i < 5; i++) cab.add(box("RearPlateRib", 0.05, 0.016, 0.0012, rearM, -0.128 + i * 0.068, 0.115, zb - 0.0016));
  for (const x of [-0.175, 0.19]) for (const y of [0.62, 0.66, 0.7, 0.4, 0.13]) {
    cab.add(cyl("Screw", 0.003, 0.003, 0.0012, screwM, x, y, zb - 0.0006, 10).rotateX(Math.PI / 2));
  }
  cab.add(cyl("GreyFitting", 0.012, 0.012, 0.0012, greyM, 0.198, 0.357, zb - 0.0006, 20).rotateX(Math.PI / 2));
  // two small grey fittings low on the plinth's back
  for (const x of [-0.13, 0.117]) cab.add(box("GreyFitting", 0.018, 0.04, 0.0015, greyM, x, 0.04, zB + 0.0015 - 0.0008));
}

// ── top cover: a skirt from the seam up to a rounded upper edge (radius 10 mm), the panel deck, the top behind it with the
// well opening; the skirt stands 1 mm outside the cabinet, its underside closed ──
const WELL = { x: 0.21, d0: 0.11, d1: 0.49, r: 0.08 };
const tubD = (WELL.d0 + WELL.d1) / 2, tubZ = zF - tubD;
let panelFace;
{
  const o0 = outline2(0), oR = outline2(RT);
  const tOf = (i) => topY(zF - oR[i][1]);           // the top's height at the inner edge of the rounding
  // the rounded upper edge: a quarter circle from the skirt (inset 0, y = top - RT) to the top (inset RT, y = top)
  const rings = [0, 30, 60, 90].map((deg) => {
    const a = (deg * Math.PI) / 180, ins = RT - RT * Math.cos(a), o = outline2(ins);
    return o.map(([x, z], i) => [x, tOf(i) - RT + RT * Math.sin(a), z]);
  });
  for (let k = 0; k < 3; k++) cab.add(band("TopCoverEdge", rings[k], rings[k + 1], coverM, [0, 0.5, 0]));
  // the skirt: from the seam to the start of the rounding, point by point
  const skirtTop = rings[0];
  const P = [], N = [];
  for (let k = 0; k < o0.length; k++) {
    const a = skirtTop[k], b = skirtTop[(k + 1) % o0.length];
    const A = [a[0], S, a[2]], B = [b[0], S, b[2]], C = [b[0], b[1], b[2]], Dd = [a[0], a[1], a[2]];
    let nx = b[2] - a[2], nz = -(b[0] - a[0]); const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    if (nx * (a[0] + b[0]) + nz * (a[2] + b[2] - 0.1) < 0) { nx = -nx; nz = -nz; }
    const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [Dd[0] - A[0], Dd[1] - A[1], Dd[2] - A[2]];
    const nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const tri = nn[0] * nx + nn[2] * nz > 0 ? [A, B, C, A, C, Dd] : [A, C, B, A, Dd, C];
    for (const v of tri) { P.push(...v); N.push(nx, 0, nz); }
  }
  const gs = new THREE.BufferGeometry();
  gs.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  gs.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  cab.add(mesh("TopCoverSkirt", mergeVertices(gs, 1e-7), coverM));
  // the skirt's underside: the 1 mm ledge over the cabinet's top edge, closed
  cab.add(plate("TopCoverSeat", o0.map(([x, z]) => [x, z]), [outline(CI)], S, coverM, { down: true }));

  // the panel deck: a grid from the rounding's inner edge (the front and its corners) back to w = -13 mm, on P1, carrying
  // the panel texture in the deck's own plane coordinates
  const front = oR.filter((p) => p[2] === "front");
  // order left to right: the left corner arc comes last in the outline
  const iL = oR.findIndex((p) => p[2] === "front" && p[0] < 0 && oR.indexOf(p) > oR.length / 2);
  const cols = [...oR.slice(iL).map(([x, z]) => [x, zF - z]), ...front.slice(0, front.length - (oR.length - iL)).map(([x, z]) => [x, zF - z])];
  // (the outermost columns stand on the sides, x = +-0.25, from the corner arcs' ends back to the panel's back line)
  const m = 6, PP = [], UV = [], I = [];
  const colsAll = cols;
  for (let i = 0; i < colsAll.length; i++) {
    const [x, d0] = colsAll[i];
    for (let j = 0; j <= m; j++) {
      const d = d0 + (dPanelBack - d0) * (j / m);
      PP.push(x, P1(d), zF - d); UV.push(...deckUV(x, d));
    }
  }
  for (let i = 0; i < colsAll.length - 1; i++) for (let j = 0; j < m; j++) {
    const a = i * (m + 1) + j, b = a + m + 1, c = a + 1, d = b + 1;
    I.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(PP, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(Math.floor(PP.length / 6)) < 0) { g.setIndex(I.map((v, k) => I[k - (k % 3) + [0, 2, 1][k % 3]])); g.computeVertexNormals(); }
  panelFace = mesh("PanelFace", g, panelM);
  cab.add(panelFace);
  // the deck's strip under the lid, from the panel's back line to the crease, still on P1
  const xS = W / 2 - RT;
  cab.add(plate("TopCoverDeck", [[-xS, zF - dPanelBack], [xS, zF - dPanelBack], [xS, zF - dC], [-xS, zF - dC]], [], (x, z) => P1(zF - z), coverM));
  // the top behind the crease, on P2, with the well opening
  const iBack = oR.map((p, i) => [p, i]).filter(([p]) => p[2] !== "front" && zF - p[1] >= dC - 1e-9);
  const rear = iBack.map(([p]) => [p[0], p[1]]).filter(([, z]) => zF - z <= BAND[0][0] + 1e-9);
  const well = rrect(-WELL.x, WELL.x, zF - WELL.d0, zF - WELL.d1, WELL.r, 8);
  // the outline from the right side's crease point round the back to the left side's
  const startR = rear.findIndex(([x, z]) => x > 0 && Math.abs(zF - z - dC) < 1e-9);
  const ordered = [...rear.slice(startR), ...rear.slice(0, startR)];
  cab.add(plate("TopCoverTop", ordered, [well], (x, z) => P2(zF - z), coverM));
  // the band behind the lid: its rounded front face across the top, then its flat top to the back
  {
    const xR = W / 2 - RT, PP = [], UV = [], I = [];
    BAND.forEach(([d, y]) => { PP.push(-xR, y, zF - d, xR, y, zF - d); UV.push(-xR / 0.2, d / 0.2, xR / 0.2, d / 0.2); });
    for (let k = 0; k < BAND.length - 1; k++) { const a = 2 * k; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(PP, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2));
    g.setIndex(I);
    g.computeVertexNormals();
    if (g.attributes.normal.getZ(0) < 0) { g.setIndex(I.map((v, k) => I[k - (k % 3) + [0, 2, 1][k % 3]])); g.computeVertexNormals(); }
    cab.add(mesh("TopCoverBandFace", g, coverM));
    const bt = oR.filter((p) => p[2] !== "front" && zF - p[1] >= BAND[BAND.length - 1][0] - 1e-9).map(([x, z]) => [x, z]);
    cab.add(plate("TopCoverBand", bt, [], H, coverM));
  }
  // the well: black walls down to the grey tub cover
  const wy = 0.775;
  cab.add(ribbon("WellWall", well, wy, (x, z) => P2(zF - z), wellM, { closed: true, inwardFace: true, centre: [0, tubZ] }));
  cab.add(plate("TubCover", well, [circle(0, tubZ, 0.175, 72)], wy, tubM));
  // the Oceanus Wave tub cover: three wave steps down to the drum's opening (Haier's lid-up render)
  const steps = [[0.175, 0.0], [0.171, -0.007], [0.161, -0.009], [0.157, -0.016], [0.147, -0.018], [0.143, -0.025], [0.133, -0.027], [0.128, -0.0375]];
  const lg = new THREE.LatheGeometry(steps.map(([r, y]) => new THREE.Vector2(r, y)), 96);
  cab.add(mesh("TubWave", lg, tubM, 0, wy, tubZ));
  // a small round cap on the tub cover at the back (the lid-up render)
  cab.add(cyl("TubCap", 0.006, 0.007, 0.004, tubM, 0, wy + 0.002, tubZ - 0.182, 20));
  // the Pillow Drum: an inward cylinder with the pillow texture, its rim under the wave steps, its floor and the pulsator
  const drumR = 0.2, drumTop = wy - 0.037, drumDepth = 0.38, drumFloor = drumTop - drumDepth;
  const dg = new THREE.CylinderGeometry(drumR, drumR, drumDepth, 72, 1, true);
  const uv = dg.attributes.uv;
  const uRep = Math.round((2 * Math.PI * drumR) / 0.124), vRep = drumDepth / 0.124;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uRep, 1 - uv.getY(i) * vRep);
  inward(dg);
  cab.add(mesh("PillowDrum", dg, drumM, 0, drumTop - drumDepth / 2, tubZ));
  const rim = new THREE.RingGeometry(0.127, drumR, 72); rim.rotateX(-Math.PI / 2);
  cab.add(mesh("DrumRim", rim, baseM, 0, drumTop - 0.0005, tubZ));
  const fl = new THREE.CircleGeometry(drumR, 64); fl.rotateX(-Math.PI / 2);
  cab.add(mesh("DrumFloor", fl, baseM, 0, drumFloor, tubZ));
  const PR = 0.15;
  const dish = new THREE.LatheGeometry([[PR, 0.0], [0.145, 0.005], [0.1, 0.016], [0.04, 0.024], [0.0, 0.026]].map(([r, y]) => new THREE.Vector2(r, y)), 64);
  cab.add(mesh("Pulsator", dish, pulsM, 0, drumFloor + 0.002, tubZ));
  // the detergent box: a dark panel on the well's back wall, right of the middle (the lid-up render)
  const by = P2(WELL.d1) - 0.012 - 0.025;
  cab.add(box("DetergentBox", 0.11, 0.05, 0.002, boxM, 0.085, by, zF - WELL.d1 + 0.0015));
}

// the control panel's print at 12 px per mm (tex_haier_hwm80_310.py: the same drawing again, in two halves), laid 0.9 mm
// over the deck and clipped to it
let printTex = {};
for (const [k, d] of Object.entries(JSON.parse(fs.readFileSync(`${T}/decals.json`, "utf8")))) {
  if (!d.file) continue;
  uvDecal(panelFace, d.rect, mat(`Print_${k}`, 0xffffff, { rough: 0.24 }), { name: `PrintDecal_${k}`, clip: true, nu: Math.ceil(0.52 * (d.rect[2] - d.rect[0]) / 0.006), nv: 30 });
  printTex[`Print_${k}`] = `${T}/${d.file}`;
}

// ── lid: a black frame round a large tinted glass window, lying on the top 1.5 mm over it, 27 mm thick at the front and
// 23 mm at the back, where it stops 4 mm short of the band (its back edge 912 mm, 18 mm under the band's top); a lip hangs
// at its front edge over the deck; its back strip carries two groups of vent slots, and underneath two hinge leaves and
// four round bosses (Haier's lid-up and top views). It turns on its top back edge (ESTIMATED: the hinges sit at the band;
// turning there keeps the lid clear of the band and inside the machine's depth) ──
const LID = { x: 0.243, dF: dL0, dB: 0.499, yB: H - 0.018, r: 0.022 };
const lidFront = (x) => LID.dF + (x * x) / (2 * 10);   // its front edge: a flat arc
const lidBot = (d) => P2(d) + 0.0015;
const lidTop = (d) => P2(d) + 0.027 + ((d - LID.dF) / (LID.dB - LID.dF)) * (LID.yB - P2(LID.dB) - 0.027);
const PIV = [LID.yB, LID.dB];
const lid = group("Lid", 0, PIV[0], zF - PIV[1]);
{
  const n = 30, pts = [];
  // plan outline: front arc (left to right), front-right corner, right side, back, left side, front-left corner
  const rc = LID.r;
  for (let i = 0; i <= n; i++) { const x = -(LID.x - rc) + (2 * (LID.x - rc) * i) / n; pts.push([x, zF - lidFront(x)]); }
  const zc = zF - lidFront(LID.x - rc) - rc;
  for (let i = 1; i <= 6; i++) { const a = (Math.PI / 2) * (1 - i / 6); pts.push([LID.x - rc + rc * Math.cos(a), zc + rc * Math.sin(a)]); }
  pts.push([LID.x, zF - LID.dB + 0.006], [LID.x - 0.006, zF - LID.dB], [-LID.x + 0.006, zF - LID.dB], [-LID.x, zF - LID.dB + 0.006]);
  for (let i = 0; i < 6; i++) { const a = Math.PI + (Math.PI / 2) * (i / 6); pts.push([-LID.x + rc + rc * Math.cos(a), zc - rc * Math.sin(a)]); }
  const win = rrect(-0.222, 0.222, zF - 0.112, zF - 0.44, 0.016);
  const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  s.holes.push(new THREE.Path(win.map(([x, z]) => new THREE.Vector2(x, -z))));
  const t = 0.03, bv = 0.003;
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelSize: bv, bevelThickness: bv, bevelOffset: -bv, bevelSegments: 2, curveSegments: 6 });
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const d = zF - p.getZ(i), f = (p.getY(i) + bv) / (t + 2 * bv);
    p.setY(i, lidBot(d) + f * (lidTop(d) - lidBot(d)));
  }
  g.computeVertexNormals();
  g.translate(0, -PIV[0], -(zF - PIV[1]));
  lid.add(mesh("LidFrame", g, lidM));
  // the glass window, 3 mm under the frame's top
  const gw = plate("LidWindow", rrect(-0.224, 0.224, zF - 0.11, zF - 0.442, 0.016), [], (x, z) => lidTop(zF - z) - 0.003, glassM);
  gw.geometry.translate(0, -PIV[0], -(zF - PIV[1]));
  lid.add(gw);
  // the front lip: hangs from the lid's underside down to 1.5 mm over the deck, 6 mm deep behind the front edge
  {
    const lp = [];
    const xl = LID.x - LID.r;
    for (let i = 0; i <= n; i++) { const x = -xl + (2 * xl * i) / n; lp.push([x, zF - lidFront(x) - 0.0004]); }
    for (let i = n; i >= 0; i--) { const x = -xl + (2 * xl * i) / n; lp.push([x, zF - lidFront(x) - 0.0064]); }
    const ls = new THREE.Shape(lp.map(([x, z]) => new THREE.Vector2(x, -z)));
    const lg = new THREE.ExtrudeGeometry(ls, { depth: 1, bevelEnabled: false, curveSegments: 4 });
    lg.rotateX(-Math.PI / 2);
    const q = lg.attributes.position;
    for (let i = 0; i < q.count; i++) { const d = zF - q.getZ(i); q.setY(i, q.getY(i) > 0.5 ? lidBot(d) + 0.002 : P1(d) + 0.0015); }
    lg.computeVertexNormals();
    lg.translate(0, -PIV[0], -(zF - PIV[1]));
    lid.add(mesh("LidLip", lg, lidM));
  }
  // vents: two groups of 31 slanted slots on the back strip (Haier's top view: x -227..-52 mm and +55..+225 mm), on top
  // and underneath
  const vd = 0.4705, ang = Math.atan(A2 + (LID.yB - P2(LID.dB) - 0.027) / (LID.dB - LID.dF));
  for (const [x0, x1] of [[-0.227, -0.052], [0.055, 0.225]]) {
    const nS = 31;
    for (let i = 0; i < nS; i++) {
      const x = x0 + ((x1 - x0) * (i + 0.5)) / nS;
      for (const under of [false, true]) {
        const y = under ? lidBot(vd) - 0.0003 : lidTop(vd) + 0.0003;
        const v = box("Vent", 0.0022, 0.0008, 0.010, ventM, x, y - PIV[0], zF - vd - (zF - PIV[1]));
        v.rotation.order = "YXZ"; v.rotation.x = ang; v.rotation.y = 0.35; lid.add(v);
      }
    }
  }
  // underneath the back strip: two hinge leaves and four round bosses, 1 mm proud (inside the 1.5 mm over the top)
  for (const [x0, x1] of [[-0.238, -0.19], [0.115, 0.165]]) {
    const hz = 0.487, h = box("Hinge", x1 - x0, 0.0013, 0.022, hingeM, (x0 + x1) / 2, lidBot(hz) - 0.00035 - PIV[0], zF - hz - (zF - PIV[1]));
    h.rotation.x = Math.atan(A2); lid.add(h);
  }
  for (const x of [-0.232, -0.045, 0.045, 0.232]) {
    const c = cyl("Boss", 0.006, 0.006, 0.0013, hingeM, x, lidBot(0.459) - 0.00035 - PIV[0], zF - 0.459 - (zF - PIV[1]), 20);
    c.rotation.x = Math.atan(A2); lid.add(c);
  }
}
root.add(lid);

// ── the back of the top cover: the water inlet (a round boss with its grey thread) at the left and the round recess at the
// right (Haier's back view) ──
{
  const yR = 0.8;
  cab.add(cyl("InletBoss", 0.02, 0.02, 0.0022, coverM, -0.12, yR, zB - 0.0006, 28).rotateX(Math.PI / 2));
  cab.add(cyl("InletThread", 0.0095, 0.0095, 0.0012, greyM, -0.12, yR, zB - 0.0021, 20).rotateX(Math.PI / 2));
  cab.add(cyl("RearRecess", 0.02, 0.02, 0.0012, wellM, 0.135, yR + 0.004, zB - 0.0006 + 0.0, 28).rotateX(Math.PI / 2));
}

const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
await exportGLB(root, clips, OUT, {
  PanelFace: `${T}/panel.jpg`, PillowDrum: `${T}/drum.jpg`, ...printTex,
}, { dir: `${TEX}/grain`, materials: {
  // Grain: the PCM cabinet and the top cover get the soft peel, the moulded plinth the strong peel; nothing on the panel
  // print, the glass or the gloss lid
  Body: { type: "peel_soft" }, TopCover: { type: "peel_soft" }, Plinth: { type: "peel_strong" },
} });
