// Godrej Edge Marvel single doors, direct cool: RD EMARVEL 207BN (184 L, Steel finish, on legs) and RD EMARVEL 230DN (207 L, Wine
// finish, on a wine-coloured moulded plinth, no chrome). One builder, two bodies, chosen by the entry's id.
// Godrej shows no page for either code. Built from its closest sibling pages (owner's rule of 20 Dec 2026, NOTES.md):
//   230DN: the 230CN / 230EN pages (207 L, 1.42 m x 57.5 cm x 66.4 cm, plinth body), Fusion Wine front, open picture, rear.
//   207BN: the 207CN page (184 L, 1.19 m x 57.5 cm x 66.4 cm, body on legs), its open pictures and rear; the Steel door is
//          Godrej's Fossil Steel front (the only Edge Marvel steel picture) fitted to this body's door.
// The door is curved ("seamless curved door design"), hinged on the right, a chrome handle on its left edge. Inside, read off
// the open pictures (heights ESTIMATED from them): a freezer box with seven vent slots over it and a thermostat dial, a wire rack
// under it with a drain spout, two glass shelves, a covered vegetable tray, and four door pockets.
// usage: node make_godrej_emarvel.mjs <entry .json, never products.json> <tex dir> <out.glb>
import fs from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsClearcoat } from "@gltf-transform/extensions";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { THREE, mat, mesh, box, faced, group, flipV, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";
import { LGStock } from "./stock_lg.mjs";

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = JSON.parse(fs.readFileSync(PRODUCTS, "utf8")).products[0].id;
const T = `${TEX}/godrej_emarvel`;
const C = JSON.parse(fs.readFileSync(`${T}/colours.json`, "utf8"));

// heights are metres up from the floor, read off Godrej's open pictures (ESTIMATED); bins: y = floor above the door's foot
const VARS = {
  "godrej-rd-emarvel-207bn": {
    H: 1.19, plinth: false, legs: 0.049, doorBot: 0.053, floorIn: 0.101, ceil: 1.153, finish: "steel", handle: { w0: 0.0364, w1: 0.0285, l: 0.356, x: 0.017, top: 0.0417, pr: 0.018, ks: 4, flute: 0 },
    fbBot: 0.907, fbTop: 1.101, rackBot: 0.823, rackTop: 0.891, drainY: 0.771, s1: 0.691, s2: 0.502, coverY: 0.337, logoY: 0.081,
    BK: { top: { y: 0.969, d: 0.085, h: 0.064 }, jar: { y: 0.817, d: 0.085, h: 0.063 }, big: { y: 0.373, d: 0.10, h: 0.105 }, bottle: { y: 0.055, d: 0.10, h: 0.115 } },
    rear: "rear_207.jpg", rearH: 1103,
  },
  "godrej-rd-emarvel-230dn": {
    H: 1.42, plinth: true, legs: 0, doorBot: 0.184, floorIn: 0.200, ceil: 1.385, finish: "wine", handle: { w0: 0.031, w1: 0.0255, l: 0.370, x: 0.0182, top: 0.0545, pr: 0.022, ks: 6, flute: 0.0011 },
    fbBot: 1.102, fbTop: 1.326, rackBot: 1.012, rackTop: 1.090, drainY: 0.952, s1: 0.860, s2: 0.649, coverY: 0.458, logoY: 0.081,
    BK: { top: { y: 1.049, d: 0.085, h: 0.078 }, jar: { y: 0.882, d: 0.085, h: 0.072 }, big: { y: 0.385, d: 0.10, h: 0.114 }, bottle: { y: 0.014, d: 0.10, h: 0.125 } },
    rear: "rear_230.jpg", rearH: 1305,
  },
};
const V = VARS[ID];
if (!V) throw new Error(`no variant for ${ID}`);
const STEEL = V.finish === "steel";

// ── size (metres): Godrej publishes 575 x 664 x (1190 | 1420) mm for the 207CN / 230CN, the sibling bodies ──
const W = 0.575, H = V.H, D = 0.664;
const zB = -D / 2;
const pr = V.handle.pr;                                // the handle stands this far off the door: its front is the published depth
const T_ = 0.058;                                      // the door's thickness at its middle (ESTIMATED: Godrej's 54 mm PUF)
const zFace = D / 2 - pr, zDoor = zFace - T_;
const zFront = zDoor - 0.008;                          // the cabinet's front (an 8 mm gasket gap, ESTIMATED)
const cabBot = V.plinth ? 0 : V.legs;
const standTop = V.plinth ? 0.180 : V.legs;            // the plinth's top / the cabinet's underside
const cabTop = H - 0.008;
const doorBot = V.doorBot, doorTop = H, dh = doorTop - doorBot;
const wall = 0.032, inW = W - 2 * wall;
const floorIn = V.floorIn, ceil = V.ceil;
const zIn = zB + 0.05;
const bayTop = 0.25, bayD = 0.12;                      // the compressor bay (the rear picture: the lowest 18 % of the body)
const stepTop = bayTop + 0.03, stepZ = zB + bayD + 0.03;
const { fbBot, fbTop, rackBot, rackTop, s1, s2, coverY } = V;
const s3 = coverY;                                     // the vegetable tray's cover is the third place things stand
const fbX0 = -inW / 2 + 0.077 * inW, fbX1 = -inW / 2 + 0.967 * inW;
const vbBot = floorIn + 0.004, vbTop = coverY - 0.0185;
const pw = W - 0.002;
const linerFace = 0.025;
const BK = V.BK;
const zLiner = zDoor - linerFace;
const frontFridge = zLiner - Math.max(BK.big.d, BK.bottle.d) - 0.012;
const fbZ1 = zLiner - BK.top.d - 0.03;

// ── colours (sampled off Godrej's pictures by tex_godrej_emarvel.py) ──
const rgb = (a) => (a[0] << 16) | (a[1] << 8) | a[2];
const COL = C[V.finish];

// ── materials ──
const doorFace = mat("DoorFace", 0xffffff, STEEL ? { metal: 0.2, rough: 0.5 } : { metal: 0.0, rough: 0.95 });
const doorEdge = mat("DoorEdge", rgb(COL.side), { metal: 0.15, rough: 0.55 });
const sidePaint = mat("SidePaint", rgb(COL.side), { metal: 0.3, rough: 0.45 });
const topPaint = mat("TopPaint", rgb(COL.side), { metal: 0.15, rough: 0.6 });
const plinthM = mat("Plinth", rgb(COL.plinth), { metal: 0.1, rough: 0.4 });
const markM = mat("GodrejLogo", 0xffffff, { rough: 0.45, opacity: 0.999 });
const rearM = mat("RearPlate", 0xffffff, { metal: 0.3, rough: 0.55 });
const bayM = mat("Bay", 0xffffff, { rough: 0.7 });
const bayDark = mat("BayDark", 0x141518, { rough: 0.85 });
const chrome = mat("Chrome", 0xd4d7db, { metal: 1, rough: 0.14 });
const handleM = mat("HandleChrome", 0xeceef2, { metal: 1, rough: 0.07 });
const plinthDark = mat("PlinthRecess", rgb(COL.plinth.map((v) => Math.round(v * 0.38))), { metal: 0.1, rough: 0.5 });
const legM = mat("HandleLeg", STEEL ? 0x15161a : rgb(COL.side.map((v) => Math.round(v * 0.55))), { rough: 0.6 });
const chillerM = mat("ChillerTray", 0xb9c2cc, { rough: 0.15, opacity: 0.55, side: THREE.DoubleSide });
const blueM = mat("CrisperBlue", 0x9fc6f2, { rough: 0.12, opacity: 0.5, side: THREE.DoubleSide });
const blueRim = mat("CrisperBlueRim", 0xa9cdf6, { rough: 0.2, opacity: 0.85, side: THREE.DoubleSide });
const hingeM = mat("FlapHinge", 0xb3b7bd, { metal: 0.8, rough: 0.35 });
const dark = mat("DarkPlastic", 0x1d1e21, { rough: 0.7 });
// the inside reads lavender-white in Godrej's open picture (back wall 225, 235, 254; side walls 210, 223, 254; ceiling band 246, 252, 254)
const liner = mat("Liner", 0xe8f0fd, { rough: 0.6 });
const linerTop = mat("LinerTop", 0xf3f9fe, { rough: 0.6 });
const linerBack = mat("LinerBack", 0xffffff, { rough: 0.6 });
const linerSide = mat("LinerSide", 0xcfddfb, { rough: 0.65 });
const linerDk = mat("LinerGrey", 0xd5d9de, { rough: 0.6 });
const gasket = mat("Gasket", 0xd9ccb8, { rough: 0.85 });
const white = mat("WhitePlastic", 0xf6f7f8, { rough: 0.45 });
const clear = mat("ClearPlastic", 0xd3e0ea, { rough: 0.12, opacity: 0.5, side: THREE.DoubleSide });
const clearLight = mat("ClearPlasticLight", 0xe3ebf2, { rough: 0.12, opacity: 0.26, side: THREE.DoubleSide });
const clearRib = mat("ClearRib", 0xeef4fa, { rough: 0.3, opacity: 0.92 });
const frosted = mat("Frosted", 0xe6eef6, { rough: 0.45, opacity: 0.8 });
const glass = mat("TemperedGlass", 0xa9cdd6, { rough: 0.05, opacity: 0.55, side: THREE.DoubleSide });
const glassRim = mat("ShelfRim", 0xe3e7ea, { rough: 0.45 });
const evapM = mat("FreezerWall", 0xdfe3e8, { metal: 0.3, rough: 0.45 });
const cordM = mat("Cord", 0x2b2d31, { rough: 0.6 });
const plugM = mat("Plug", 0x2f3135, { rough: 0.5 });
const pinM = mat("Pin", 0xb7bbc0, { metal: 0.9, rough: 0.3 });
const stock = LGStock({ T3: `${TEX}/lg_glt3426`, TF: `${TEX}/food`, BR: `${TEX}/brands`, BRT: `${TEX}/brands/small` });

// ── small builders ──
const cyl = (name, rt, rb, h, m, x, y, z, seg = 16) => mesh(name, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);
const plane = (name, w, h, m, x, y, z) => mesh(name, flipV(new THREE.PlaneGeometry(w, h)), m, x, y, z);
function leaveOut(grp, keep, why) {
  if (!grp) return;
  grp.updateMatrixWorld(true);
  const out = [];
  for (const c of [...grp.children]) if (keep.some((k) => new THREE.Box3().setFromObject(c).intersectsBox(k))) { out.push(c.name); c.removeFromParent(); }
  if (out.length) console.log(`left out (${why}): ${out.join(", ")}`);
}
const B3 = (x0, y0, z0, x1, y1, z1) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
// a clear door pocket, open at the top; origin at its floor's middle on the face of the door's liner
function pocket(name, w, dep, h) {
  const g = group(name, 0, 0, -linerFace);
  g.add(box(name + "Floor", w, 0.004, dep, clear, 0, 0.002, -dep / 2));
  g.add(box(name + "Lip", w, h * 0.85, 0.004, clear, 0, h * 0.425, -dep + 0.002));
  g.add(box(name + "EndL", 0.004, h, dep, clear, -w / 2 + 0.002, h / 2, -dep / 2));
  g.add(box(name + "EndR", 0.004, h, dep, clear, w / 2 - 0.002, h / 2, -dep / 2));
  g.add(box(name + "Rim", w, 0.007, 0.006, clearRib, 0, h * 0.85 - 0.0035, -dep + 0.003));
  return g;
}
// a mesh from triangles given as point triples, each turned to face `want`; flat UVs from `uvOf`
function tris(name, list, m, uvOf) {
  const pos = [], uv = [];
  for (const [a, b, c, want] of list) {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    const t = n.dot(want) < 0 ? [a, c, b] : [a, b, c];
    for (const p of t) { pos.push(p.x, p.y, p.z); const u = uvOf ? uvOf(p) : [0, 0]; uv.push(u[0], u[1]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return mesh(name, g, m);
}

// a prism standing on the floor plan `pts` ([x, z] pairs), from height y0 to y1
function prism(name, pts, y0, y1, m) {
  const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);                    // shape (x, y, depth) -> (x, depth, -y)
  g.translate(0, y0, 0);
  return mesh(name, g, m);
}
// a closed solid swept along `path` ([y, z, ny, nz] points with their outward normals) over `rings` of [fraction across, offset
// along the normal] pairs; `width(i)` is the width at path point i, `xc` the centre line. Faces are flat, so every facet catches the light
function sweep(name, path, ring, width, xc, m) {
  const R = path.map((q, i) => ring.map(([f, o]) => new THREE.Vector3(xc + f * width(i), q[0] + q[2] * o, q[1] + q[3] * o)));
  const cen = R.map((r) => r.reduce((a, v) => a.add(v), new THREE.Vector3()).multiplyScalar(1 / r.length));
  const tan = path.map((_, j) => {
    const p0 = path[Math.max(j - 1, 0)], p1 = path[Math.min(j + 1, path.length - 1)];
    return new THREE.Vector3(0, p1[0] - p0[0], p1[1] - p0[1]).normalize();
  });
  const pos = [], nor = [];
  const push = (p, n) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); };
  // the side normal of ring edge i at ring j: flat across the section, smooth along the path
  const edgeN = (j, i) => {
    const i2 = (i + 1) % ring.length, e = R[j][i2].clone().sub(R[j][i]);
    const n = new THREE.Vector3().crossVectors(e, tan[j]).normalize();
    const mid = R[j][i].clone().add(R[j][i2]).multiplyScalar(0.5).sub(cen[j]);
    return n.dot(mid) < 0 ? n.negate() : n;
  };
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < ring.length; i++) {
    const i2 = (i + 1) % ring.length, a = R[j][i], b = R[j][i2], c = R[j + 1][i2], d = R[j + 1][i];
    const n0 = edgeN(j, i), n1 = edgeN(j + 1, i);
    const tri = (p, q, r, np, nq, nr) => {
      const g = new THREE.Vector3().crossVectors(q.clone().sub(p), r.clone().sub(p)), want = np.clone().add(nq).add(nr);
      if (g.dot(want) < 0) { push(p, np); push(r, nr); push(q, nq); } else { push(p, np); push(q, nq); push(r, nr); }
    };
    tri(a, b, c, n0, n0, n1); tri(a, c, d, n0, n1, n1);
  }
  for (const [j, sg] of [[0, -1], [R.length - 1, 1]]) {
    const n = tan[j].clone().multiplyScalar(sg);
    for (let i = 1; i < ring.length - 1; i++) {
      const p = R[j][0], q = R[j][i], r = R[j][i + 1], g = new THREE.Vector3().crossVectors(q.clone().sub(p), r.clone().sub(p));
      if (g.dot(n) < 0) { push(p, n); push(r, n); push(q, n); } else { push(p, n); push(q, n); push(r, n); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
  return mesh(name, g, m);
}

const root = group("GodrejEdgeMarvel");
const cab = group("Cabinet");
root.add(cab);

// ── underneath: legs (207) or the moulded wine plinth (230) ──
{
  const xF = W / 2 - 0.05;
  if (!V.plinth) {
    for (const [n, x, z] of [["LegFrontL", -xF, zFront - 0.05], ["LegFrontR", xF, zFront - 0.05], ["LegRearL", -xF, zB + 0.05], ["LegRearR", xF, zB + 0.05]])
      cab.add(cyl(n, 0.02, 0.025, V.legs, dark, x, V.legs / 2, z, 20));
  } else {
    const zPl = zDoor + T_ - 0.03;                    // the plinth's front 30 mm behind the door's face (3/4 view, ESTIMATED)
    // Godrej's wine pictures (front_wine, iso_wine, open_230): the base is the body's own wine, a moulded pedestal whose front bows
    // forward and has a recess across its upper part (slanted at both ends) with a slim curved lip hanging at its top. No chrome.
    const pb = 0.010, yS = 0.105, hx = W / 2 - 0.006, bow = 0.010, rec = 0.016, NP = 48;
    const zBow = (x) => zPl - bow * Math.pow(x / hx, 2);
    const tRec = (x) => Math.min(1, Math.max(0, (0.245 - Math.abs(x)) / 0.045));
    const zUp = (x) => (zPl - rec) * tRec(x) + zBow(x) * (1 - tRec(x));
    const outline = (fz) => {
      const pts = [[-hx, zB], [hx, zB]];
      for (const sg of [1, -1]) {
        const cs = sg === 1 ? [[hx, 0.028], [hx - 0.004, 0.011], [hx - 0.012, 0.003]] : [[-(hx - 0.012), 0.003], [-(hx - 0.004), 0.011], [-hx, 0.028]];
        if (sg === 1) for (const [x, d] of cs) pts.push([x, fz(x) - d]);
        else {
          for (let i = NP - 1; i >= 1; i--) { const x = -hx + (2 * hx * i) / NP; if (Math.abs(x) <= hx - 0.012) pts.push([x, fz(x)]); }
          for (const [x, d] of cs) pts.push([x, fz(x) - d]);
        }
      }
      return pts;
    };
    cab.add(prism("PlinthLower", outline(zBow), pb, yS, plinthM));
    cab.add(prism("PlinthUpper", outline(zUp), yS, standTop, plinthM));
    cab.add(box("PlinthRecess", 0.40, standTop - yS - 0.004, 0.0012, plinthDark, 0, (standTop + yS) / 2, zPl - rec + 0.0008));
    cab.add(prism("PlinthLip", [[-0.215, zPl - rec + 0.0008], [0.215, zPl - rec + 0.0008], [0.197, zPl - 0.003], [-0.197, zPl - 0.003]], standTop - 0.016, standTop - 0.004, plinthM));
    for (const sx of [-1, 1]) for (const [n, z] of [["FootFront", zPl - 0.04], ["FootRear", zB + 0.04]]) cab.add(cyl(n, 0.016, 0.018, pb, dark, sx * (W / 2 - 0.04), pb / 2, z, 16));
  }
  cab.add(box("BasePlate", W - 0.01, 0.004, zFront - zB - 0.01, dark, 0, standTop + 0.002, (zFront + zB) / 2));
}

// ── cabinet shell ──
const shellH = cabTop - standTop, shellMid = standTop + shellH / 2, Dc = zFront - zB, zMid = (zFront + zB) / 2;
function sideWall(name, mats, inner, x) {
  const g = new THREE.BoxGeometry(wall, shellH, Dc, 1, 2, 1), q = g.attributes.position, cut = ceil - shellMid;
  for (let i = 0; i < q.count; i++) if (Math.abs(q.getY(i)) < 1e-9) q.setY(i, cut);
  const k = g.groups[inner];
  g.groups.splice(inner, 1, { start: k.start, count: 6, materialIndex: 6 }, { start: k.start + 6, count: 6, materialIndex: k.materialIndex });
  return mesh(name, g, [...mats, topPaint], x, shellMid, zMid);
}
cab.add(sideWall("SideLeft", [linerSide, sidePaint, topPaint, dark, sidePaint, dark], 0, -W / 2 + wall / 2));
cab.add(sideWall("SideRight", [sidePaint, linerSide, topPaint, dark, sidePaint, dark], 1, W / 2 - wall / 2));
cab.add(faced("Top", inW, cabTop - ceil, Dc, [topPaint, topPaint, topPaint, linerTop, sidePaint, dark], 0, (cabTop + ceil) / 2, zMid));
cab.add(faced("Base", inW, floorIn - standTop, zFront - stepZ, [liner, liner, liner, dark, liner, dark], 0, standTop + (floorIn - standTop) / 2, (zFront + stepZ) / 2));
cab.add(mesh("BackWall", flipV(new THREE.BoxGeometry(inW, ceil - stepTop, zIn - zB - 0.003)), [liner, liner, liner, liner, linerBack, dark], 0, (ceil + stepTop) / 2, (zIn + zB + 0.003) / 2));
cab.add(faced("Hump", inW, stepTop - bayTop, stepZ - zB - 0.003, [liner, liner, liner, bayDark, liner, dark], 0, (stepTop + bayTop) / 2, (stepZ + zB + 0.003) / 2));
cab.add(faced("HumpFront", inW, bayTop - floorIn, 0.03, [liner, liner, liner, liner, liner, bayDark], 0, (bayTop + floorIn) / 2, stepZ - 0.015));
// the back: Godrej's rear picture (the sheet with its wire condenser), 3.2 mm narrower than the body (exporter separation)
cab.add(mesh("RearPlate", flipV(new THREE.BoxGeometry(W - 0.0032, cabTop - bayTop - 0.0016, 0.003)), [dark, dark, dark, dark, dark, rearM], 0, (cabTop + bayTop) / 2, zB + 0.0015));
{
  const bw = W - 2 * wall, bh = bayTop - standTop - 0.008;
  cab.add(mesh("BayBack", flipV(new THREE.BoxGeometry(bw, bh, 0.01)), [liner, liner, liner, liner, liner, bayM], 0, standTop + 0.008 + bh / 2, zB + bayD + 0.005));
  cab.add(box("BayCeiling", bw, 0.006, bayD, bayDark, 0, bayTop - 0.003, zB + bayD / 2));
}
// hinges on the right: the cover on the cabinet's top behind the door and the bottom bracket in the gap under the door
cab.add(box("HingeCoverTop", 0.05, 0.005, 0.04, topPaint, W / 2 - 0.035, cabTop + 0.0025, zFront - 0.03));   // low, in the body colour: Godrej's open pictures show only a small pin there
cab.add(box("HingeBottom", 0.04, 0.004, 0.05, hingeM, W / 2 - 0.022, doorBot - 0.0035, zFront + 0.02));
// the power cord: from the connector into a tied coil hung inside the open bay, the plug under it (route and coil ESTIMATED)
{
  const P3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const x0 = W / 2 - 0.054, cx = W / 2 - 0.1, cy = bayTop - 0.1, rr = 0.04, cz = zB + 0.03, pitch = 0.008;
  const pts = [P3(x0, bayTop - 0.04, zB + bayD - 0.005), P3(x0 - 0.01, bayTop - 0.065, zB + 0.07), P3(cx + 0.012, cy + rr + 0.004, cz - 0.002)];
  for (let i = 0; i <= 36; i++) { const t = i / 12, a = Math.PI / 2 + 2 * Math.PI * t; pts.push(P3(cx + rr * Math.cos(a), cy + rr * Math.sin(a), cz + pitch * t)); }
  const py = cy - rr - 0.03, pz = cz + 3 * pitch / 2;
  pts.push(P3(cx + 0.004, cy - rr - 0.012, pz), P3(cx, py + 0.004, pz));
  cab.add(mesh("PowerCord", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 260, 0.004, 6, false), cordM));
  cab.add(box("CordTie", 0.006, 0.014, 0.034, white, cx, cy - rr, cz + 1.5 * pitch));
  const sh = new THREE.Shape(), w = 0.045, h = 0.042, r = 0.012;
  sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - r, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  sh.lineTo(w / 2, h / 2 - r); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); sh.lineTo(-w / 2 + r, h / 2);
  sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); sh.lineTo(-w / 2, -h / 2 + r); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const plug = mesh("Plug", new THREE.ExtrudeGeometry(sh, { depth: 0.016, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2, curveSegments: 8 }), plugM, cx, py, pz);
  plug.rotation.x = Math.PI / 2;
  cab.add(plug);
  for (const [dx, dz] of [[0, 0.0105], [-0.0095, -0.0065], [0.0095, -0.0065]]) cab.add(cyl("PlugPin", 0.0026, 0.0026, 0.016, pinM, cx + dx, py - 0.016 - 0.002 - 0.008, pz + dz, 10));
}

// ── inside: the vent plate with its seven slots, the freezer box (open at the front, as the pictures show it) with its dial ──
const wt = 0.008;
cab.add(box("VentPlate", inW, ceil - fbTop, fbZ1 - zIn, white, 0, (ceil + fbTop) / 2, (fbZ1 + zIn) / 2));
cab.add(mesh("VentSlots", mergeGeometries([...Array(7)].map((_, i) => new THREE.BoxGeometry(0.032, 0.005, 0.002).translate(-0.195 + i * 0.065, (ceil + fbTop) / 2, fbZ1 + 0.001))), dark));
{
  const zc = (zIn + fbZ1) / 2, d = fbZ1 - zIn, h = fbTop - fbBot, cxb = (fbX0 + fbX1) / 2;
  cab.add(box("FreezerBoxFloor", fbX1 - fbX0, wt, d, white, cxb, fbBot + wt / 2, zc));
  for (const [n, x] of [["FreezerBoxL", fbX0 + wt / 2], ["FreezerBoxR", fbX1 - wt / 2]]) cab.add(box(n, wt, h, d, clearLight, x, (fbBot + fbTop) / 2, zc));
  cab.add(box("FreezerBack", fbX1 - fbX0 - 2 * wt, h - wt, 0.004, evapM, cxb, (fbBot + fbTop + wt) / 2, zIn + 0.002));
  cab.add(box("FreezerFloorPlate", fbX1 - fbX0 - 2 * wt, 0.003, d - 0.03, evapM, cxb, fbBot + wt + 0.0015, zc - 0.01));
  cab.add(box("FreezerFrameTop", fbX1 - fbX0, 0.008, 0.012, white, cxb, fbTop - 0.004, fbZ1 - 0.006));
  cab.add(box("FreezerFrameBot", fbX1 - fbX0, 0.012, 0.012, white, cxb, fbBot + 0.006, fbZ1 - 0.006));
}
// the freezer flap (open_230, loaded_207 and their close-ups): a white frame round a clear window, a small hinge on its left edge, a
// grip recess at its lower right and the round thermostat button on the frame's right-hand column; it opens on its LEFT hinges (the
// 90 degrees is ESTIMATED; the picture shows it shut, so the swing is read from the hinge side only)
const flap = group("FreezerFlap");
cab.add(flap);
{
  const zF = fbZ1 + 0.006, x0 = fbX0, x1 = fbX1, y0 = fbBot, y1 = fbTop, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const fd = 0.010, zc = zF - 0.003, barH = 0.022, lw = 0.016, rw = 0.075, colX = x1 - rw / 2;
  flap.add(box("FlapFrameT", x1 - x0, barH, fd, white, cx, y1 - barH / 2, zc));
  flap.add(box("FlapFrameB", x1 - x0, barH, fd, white, cx, y0 + barH / 2, zc));
  flap.add(box("FlapFrameL", lw, y1 - y0 - 2 * barH, fd, white, x0 + lw / 2, cy, zc));
  flap.add(box("FlapFrameR", rw, y1 - y0 - 2 * barH, fd, white, colX, cy, zc));
  flap.add(box("FlapWindow", x1 - x0 - lw - rw + 0.004, y1 - y0 - 2 * barH + 0.004, 0.003, clearLight, (x0 + lw + x1 - rw) / 2, cy, zc));
  // the hinge pieces on the left edge (grey metal, as the close-ups show)
  for (const [n, f] of [["FlapHingeLow", 0.32], ["FlapHingeHigh", 0.8]]) flap.add(box(n, 0.008, 0.017, 0.012, hingeM, x0 - 0.002, y0 + f * (y1 - y0), zc));
  // the grip recess at the lower right: a pale pocket in a raised border
  const gy = y0 + barH + 0.034;
  flap.add(box("FlapGripBorder", 0.046, 0.060, 0.002, white, colX, gy, zF + 0.002 + 0.001));
  flap.add(box("FlapGripPocket", 0.036, 0.050, 0.002, linerDk, colX, gy, zF + 0.002 + 0.0016));
  const kd = cyl("TempDial", 0.017, 0.017, 0.008, white, colX, y1 - barH - 0.034, zF + 0.002 + 0.004, 28);
  kd.rotation.x = Math.PI / 2;
  flap.add(kd);
  const kr = cyl("TempDialRing", 0.0185, 0.0185, 0.002, linerDk, colX, y1 - barH - 0.034, zF + 0.002 + 0.001, 28);
  kr.rotation.x = Math.PI / 2;
  flap.add(kr);
  const pivot = new THREE.Vector3(x0, cy, zF);
  for (const c of flap.children) c.position.sub(pivot);
  flap.position.copy(pivot);
}
// under the freezer box (open_230, loaded_207 and the close-ups): a clear grey chiller tray with a moulded loop handle on its front,
// riding on a wire basket frame (two rails, cross rods and a front rod)
{
  const z0 = zIn + 0.02, z1 = frontFridge - 0.012, gs = [];
  const rodW = inW - 0.03;
  for (const sx of [-1, 1]) gs.push(new THREE.BoxGeometry(0.005, 0.005, z1 - z0).translate(sx * (rodW / 2), rackBot + 0.004, (z0 + z1) / 2));
  for (let i = 0; i < 9; i++) gs.push(new THREE.BoxGeometry(rodW, 0.003, 0.003).translate(0, rackBot + 0.004, z0 + i * (z1 - z0) / 8));
  for (const sx of [-1, 1]) gs.push(new THREE.BoxGeometry(0.003, 0.016, 0.003).translate(sx * (rodW / 2), rackBot + 0.012, z1 - 0.002));
  cab.add(mesh("WireRack", mergeGeometries(gs), chrome));
  for (const sx of [-1, 1]) cab.add(box("RackLug", 0.008, 0.008, z1 - z0, linerDk, sx * (inW / 2 - 0.004), rackBot, (z0 + z1) / 2));
  const tw = rodW - 0.012, tz0 = z0 + 0.01, tz1 = z1 - 0.004, tD = tz1 - tz0, tzm = (tz0 + tz1) / 2, tb = rackBot + 0.0075, th = Math.min(0.046, rackTop - rackBot - 0.026);
  cab.add(box("ChillerFloor", tw, 0.003, tD, chillerM, 0, tb + 0.0015, tzm));
  cab.add(box("ChillerBack", tw, th, 0.003, chillerM, 0, tb + th / 2, tz0 + 0.0015));
  for (const sx of [-1, 1]) cab.add(box("ChillerSide", 0.003, th, tD, chillerM, sx * (tw / 2 - 0.0015), tb + th / 2, tzm));
  cab.add(box("ChillerFront", tw, th * 0.72, 0.003, chillerM, 0, tb + th * 0.36, tz1 - 0.0015));
  cab.add(box("ChillerRim", tw, 0.004, 0.006, frosted, 0, tb + th - 0.002, tz0 + 0.003));
  // the moulded loop handle at the front's middle
  const hh = rackTop - tb - th * 0.72 - 0.004;
  for (const sx of [-1, 1]) cab.add(box("ChillerGripPost", 0.005, hh, 0.005, frosted, sx * 0.058, tb + th * 0.72 + hh / 2, tz1 + 0.0005));
  cab.add(box("ChillerGripBar", 0.121, 0.005, 0.005, frosted, 0, tb + th * 0.72 + hh - 0.0025, tz1 + 0.0005));
}
// the drain spout on the back wall under the rack, left of the middle
cab.add(box("DrainCup", 0.03, 0.04, 0.025, white, -0.085, V.drainY + 0.02, zIn + 0.0125));

// ── what comes out (FridgeTrays): the two glass shelves, the vegetable tray's cover and the tray ──
const trays = group("FridgeTrays");
cab.add(trays);
function rails(name, yTop, z0, z1) { for (const sx of [-1, 1]) cab.add(box(name, 0.01, 0.01, z1 - z0, linerDk, sx * (inW / 2 - 0.005), yTop - 0.01 - 0.0035, (z0 + z1) / 2)); }
function shelf(name, y) {
  const g = group(name, 0, y, 0), bd = frontFridge - 0.0085 - zIn - 0.012;
  g.add(box(name + "Glass", inW - 0.012, 0.006, bd, glass, 0, -0.003, zIn + bd / 2 + 0.012));
  g.add(box(name + "Rim", inW - 0.012, 0.014, 0.012, glassRim, 0, -0.004, frontFridge - 0.006));
  g.add(box(name + "RimBack", inW - 0.012, 0.01, 0.01, glassRim, 0, -0.006, zIn + 0.017));
  trays.add(g);
  rails(name + "Rail", y - 0.006, zIn, frontFridge - 0.012);
}
shelf("Shelf1", s1);
shelf("Shelf2", s2);
{
  const bd = frontFridge - 0.004 - zIn - 0.004;
  cab.add(box("CrisperCover", inW - 0.012, 0.005, bd, glass, 0, coverY - 0.0025, zIn + 0.004 + bd / 2));
  cab.add(box("CrisperCoverBand", inW - 0.012, 0.018, 0.012, frosted, 0, coverY - 0.009, frontFridge - 0.006));
  rails("CrisperCoverRail", coverY - 0.006, zIn, frontFridge - 0.012);
}
const vbW = inW - 0.016, vbZ0 = stepZ + 0.008, vbZ1 = frontFridge, vbD = vbZ1 - vbZ0, vbZ = (vbZ0 + vbZ1) / 2;
// the vegetable drawer (open_230): clear blue, with a moulded grip pocket pressed back into the middle of its front
{
  const hh = vbTop - vbBot, pd = 0.008, fz = vbZ1 - 0.004;
  trays.add(box("FzBoxFloor", vbW, 0.004, vbD, blueM, 0, vbBot + 0.002, vbZ));
  trays.add(box("FzBoxBack", vbW, hh, 0.004, blueM, 0, vbBot + hh / 2, vbZ0 + 0.002));
  trays.add(box("FzBoxL", 0.004, hh, vbD, blueM, -vbW / 2 + 0.002, vbBot + hh / 2, vbZ));
  trays.add(box("FzBoxR", 0.004, hh, vbD, blueM, vbW / 2 - 0.002, vbBot + hh / 2, vbZ));
  trays.add(box("FzBoxRim", vbW + 0.006, 0.012, 0.008, blueRim, 0, vbTop - 0.006, vbZ1 - 0.002));
  // front wall with the trapezoid pocket cut out: 17 cm wide at the bottom, 13 cm at the top, up to 38 % of the wall below its rim
  const yb = 0.014, yt = (hh - 0.012) * 0.62, wb = 0.085, wt2 = 0.065;
  const outer = new THREE.Shape([[-vbW / 2, 0], [vbW / 2, 0], [vbW / 2, hh - 0.012], [-vbW / 2, hh - 0.012]].map(([x, y]) => new THREE.Vector2(x, y)));
  outer.holes.push(new THREE.Path([[-wb, yb], [wb, yb], [wt2, yt], [-wt2, yt]].map(([x, y]) => new THREE.Vector2(x, y))));
  const fg = new THREE.ExtrudeGeometry(outer, { depth: 0.004, bevelEnabled: false, curveSegments: 1 });
  trays.add(mesh("FzBoxFront", fg, blueM, 0, vbBot, fz));
  const P3 = (x, y, z) => new THREE.Vector3(x, vbBot + y, z);
  const zb = fz - pd, ctr = P3(0, (yb + yt) / 2, fz - pd / 2);
  const F = [P3(-wb, yb, fz), P3(wb, yb, fz), P3(wt2, yt, fz), P3(-wt2, yt, fz)], Bk = [P3(-wb, yb, zb), P3(wb, yb, zb), P3(wt2, yt, zb), P3(-wt2, yt, zb)];
  const list = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, mid = F[i].clone().add(F[j]).add(Bk[i]).add(Bk[j]).multiplyScalar(0.25), want = mid.sub(ctr);
    list.push([F[i], F[j], Bk[j], want], [F[i], Bk[j], Bk[i], want]);
  }
  list.push([Bk[0], Bk[1], Bk[2], new THREE.Vector3(0, 0, -1)], [Bk[0], Bk[2], Bk[3], new THREE.Vector3(0, 0, -1)]);
  trays.add(tris("FzBoxGrip", list, blueM));
}

// ── stock: vegetarian South Indian food, eggs, juices, water and soft drinks (stock_lg.mjs, food.mjs) ──
stock.shelves(trays, {
  zIn1: zIn, inW, inD: frontFridge - zIn, s1: s1 - 0.0005, s2: s2 - 0.0005, s3: s3 - 0.0005, fz: vbBot + 0.004, fit: true, vz0: vbZ0 + 0.02, vk: 0.5,
  shelfB: { hw: inW / 2 - 0.03, z0: zIn + 0.022, z1: frontFridge - 0.015 },
  drawerB: { hw: vbW / 2 - 0.014, z0: vbZ0 + 0.02, z1: vbZ1 - 0.016, y0: vbBot + 0.004 },
  drawerCeil: coverY - 0.005 - 0.01 - (vbBot + 0.004),
});
const bbox = (o) => { o.updateWorldMatrix(true, true); return new THREE.Box3().setFromObject(o); };
function row(items, x0, x1, z0, minGap = 0.006) {
  items = items.filter(Boolean);
  let bs = items.map(bbox), w = bs.reduce((s, b) => s + b.max.x - b.min.x, 0), gap = (x1 - x0 - w) / (items.length + 1);
  while (items.length > 1 && gap < minGap) {
    const o = items.pop(); bs.pop(); o.removeFromParent();
    console.log(`left out (no room in its row): ${o.name}`);
    w = bs.reduce((s, b) => s + b.max.x - b.min.x, 0); gap = (x1 - x0 - w) / (items.length + 1);
  }
  let x = x0 + gap, dep = 0;
  items.forEach((o, i) => { const b = bs[i]; o.position.x += x - b.min.x; o.position.z += z0 - b.min.z; x += b.max.x - b.min.x + gap; dep = Math.max(dep, b.max.z - b.min.z); });
  return dep;
}
const kids = (g, name) => g.children.filter((o) => o.name === name);
const drop = (...os) => os.forEach((o) => o?.parent?.remove(o));
{
  const hw = inW / 2 - 0.025, zb0 = zIn + 0.027, zEnd0 = frontFridge - 0.014;
  const pack = (g, names, pileOf = {}, zb = zb0, zEnd = zEnd0, hwx = hw) => {
    const items = names.map((n) => (typeof n === "string" ? g.getObjectByName(n) : n)).filter(Boolean);
    const piles = Object.entries(pileOf).map(([k, v]) => [g.getObjectByName(k), v.map((n) => g.getObjectByName(n)).filter(Boolean)]);
    const keep = new Set([...items, ...piles.flatMap(([, v]) => v)]);
    const gone = g.children.filter((o) => !keep.has(o));
    if (gone.length) console.log(`not on ${g.name} (no room): ${gone.map((o) => o.name).join(", ")}`);
    drop(...gone);
    const rows = []; let cur = [], w = 0;
    for (const o of items) {
      const b = bbox(o), ow = b.max.x - b.min.x;
      if (cur.length && w + ow + 0.006 * (cur.length + 2) > 2 * hwx) { rows.push(cur); cur = []; w = 0; }
      cur.push(o); w += ow;
    }
    if (cur.length) rows.push(cur);
    let z = zb;
    const at = new Map(piles.map(([m]) => [m, m.position.clone()]));
    for (const r of rows) {
      const d = Math.max(...r.map((o) => { const b = bbox(o); return b.max.z - b.min.z; }));
      if (z + d > zEnd) { for (const o of r) { console.log(`left out (no room on ${g.name}): ${o.name}`); drop(o); } continue; }
      row(r, -hwx, hwx, z); z += d + 0.006;
    }
    for (const [m, v] of piles) { const dl = m.position.clone().sub(at.get(m)); v.forEach((o) => o.position.add(dl)); }
  };
  const g3x = trays.getObjectByName("Shelf3Stock");
  const protos = [...kids(g3x, "Orange"), ...kids(g3x, "Apple"), ...kids(g3x, "Lemon"), ...kids(g3x, "Apple")];
  let ci = 0;
  const extra = (g, k) => Array.from({ length: k }, () => { const o = protos[ci++ % protos.length].clone(); o.name += "X"; o.rotation.y += ci * 0.9; g.add(o); return o; });
  const g1 = trays.getObjectByName("Shelf1Stock"), g2 = trays.getObjectByName("Shelf2Stock");
  const mv = (from, to, ns) => ns.map((n) => from.getObjectByName(n)).filter(Boolean).forEach((o) => { o.removeFromParent(); to.add(o); });
  // the low things (milk, the take-away tubs, the sweets) on the first shelf, under the wire rack; the tall ones on the second;
  // the fruit on the tray's cover (Godrej's loaded picture stands a bowl and melons there)
  mv(g1, g2, ["Tiffin", "IdBatterPouch1", "MastiButtermilk", "RnrBiryaniBox"]);
  mv(g2, g1, ["NandhanaPalace", "NandhanaPalace2"]);
  pack(g1, ["NandiniMilk", "NandhanaPalace", "NandhanaPalace2", ...extra(g1, 14)], { NandiniMilk: ["AavinMilk"] });
  pack(g2, ["Tiffin", "MastiButtermilk", "IdBatterPouch1", "RnrBiryani", "RnrBiryaniBox", "CoconutHalf", "WatermelonHalf", ...extra(g2, 18)]);
  pack(g3x, [...kids(g3x, "Orange"), ...kids(g3x, "Apple"), ...kids(g3x, "Lemon"), "Bananas", "Grapes", "AmulMastiDahi", ...extra(g3x, 14)]);
}
{
  const shw = inW / 2 - 0.03;
  const over = { Shelf1Stock: rackBot - 0.012, Shelf2Stock: s1 - 0.0145 - 0.01, Shelf3Stock: s2 - 0.0145 - 0.01 };
  for (const [n, top] of Object.entries(over)) leaveOut(trays.getObjectByName(n), [B3(-1, 0, frontFridge - 0.014, 1, 2, 1), B3(-1, 0, -1, -shw - 0.003, 2, 1), B3(shw + 0.003, 0, -1, 1, 2, 1), B3(-1, top, -1, 1, 3, 1)], `too tall for ${n}'s space, or past its sides or front`);
}
trays.getObjectByName("Cauliflower")?.traverse((m) => {
  if (!m.isMesh) return;
  m.updateMatrix(); m.geometry = m.geometry.clone().applyMatrix4(m.matrix);
  m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
});
// the vegetable tray: one layer from the heap's own vegetables (the tray stops at the hump over the compressor bay)
{
  const v = trays.getObjectByName("FreshZoneStock");
  const pick = (n, i) => kids(v, n)[i];
  const cauli = pick("Cauliflower", 0), caps = [pick("Capsicum", 0), pick("Onion", 1)].filter(Boolean), on = pick("Onion", 0);
  const tom = [0, 1, 2].map((i) => pick("Tomato", i)).filter(Boolean), car = pick("Carrot", 0), chi = [pick("GreenChilli", 7), pick("GreenChilli", 4)].filter(Boolean);
  const keep = new Set([cauli, ...caps, on, ...tom, car, ...chi].filter(Boolean));
  const gone = v.children.filter((o) => !keep.has(o)), count = {};
  gone.forEach((o) => (count[o.name] = (count[o.name] || 0) + 1));
  drop(...gone);
  console.log(`left out of the vegetable tray (one layer only): ${Object.entries(count).map(([k, n]) => `${n} ${k}`).join(", ")}`);
  const dep = (o) => { const b = bbox(o); return b.max.z - b.min.z; };
  const x0 = -vbW / 2 + 0.006, x1 = vbW / 2 - 0.006, zb = vbZ0 + 0.008;
  row([cauli, ...caps, on].filter(Boolean), x0, x1, zb);
  const xr = bbox(cauli).max.x, dCO = Math.max(...[...caps, on].filter(Boolean).map(dep));
  const dT = row(tom, xr, x1, zb + dCO + 0.008);
  if (car) row([car], xr, x1, zb + dCO + 0.008 + dT + 0.008);
  row(chi, x0, xr, zb + dep(cauli) + 0.008);
  for (const o of keep) { const b = bbox(o); o.position.y += vbBot + 0.004 + 0.0005 - b.min.y; }
  leaveOut(v, [B3(-1, 0, -1, 1, 3, vbZ0 + 0.004), B3(-1, 0, vbZ1 - 0.012, 1, 3, 1), B3(-1, coverY - 0.005 - 0.01, -1, 1, 3, 1)], "past the vegetable tray's back, or into its grip pocket at the front, or under 1 cm from its cover");
}
// the freezer box: the tubs and the frozen packs across its floor
{
  const fzX = (fbX0 + fbX1) / 2;
  stock.freezer(cab, { fit: true, zIn1: zIn, floor: fbBot + wt + 0.003, top: fbTop, box: { hw: (fbX1 - fbX0 - 2 * wt) / 2 - 0.012, z0: zIn + 0.02, z1: fbZ1 - 0.02 } });
  const f = cab.getObjectByName("FreezerStock");
  if (f) f.position.x += fzX;
  if (f) {
    const [va, rb] = ["AmulVanillaMagic", "AmulRajbhog"].map((n) => f.getObjectByName(n));
    if (va && rb) rb.position.y = va.position.y;
    const x0 = fbX0 + wt + 0.004, x1 = fbX1 - wt - 0.004;
    const d1 = row([va, rb].filter(Boolean), x0, x1, zIn + 0.02);
    const tall = ["FreshoGreenPeas", "NityaParotta"].map((n) => f.getObjectByName(n)).filter(Boolean);
    if (tall.length) { console.log(`left out (taller than the freezer box): ${tall.map((o) => o.name).join(", ")}`); drop(...tall); }
    const packs = ["ViswasParotta"].map((n) => f.getObjectByName(n)).filter(Boolean);
    for (const o of packs) o.position.y = va.position.y;
    if (packs.length) row(packs, x0, x1, zIn + 0.02 + d1 + 0.01);
  }
  cab.getObjectByName("OnFreezerShelf")?.removeFromParent();
  leaveOut(f, [B3(-1, fbTop - wt - 0.008, -1, 1, 3, 1), B3(-1, 0, fbZ1 - 0.012, 1, 3, 1), B3(fbX1 - wt - 0.003, 0, -1, 1, 3, 1), B3(-1, 0, -1, fbX0 + wt + 0.003, 3, 1)], "past the freezer box");
}

// ── the door: hinged on the right, curved (its front rolls back at both edges and at the top), a chrome handle on its left edge,
// Godrej's script near its top. Door-local: x from -pw (free edge) to 0 (hinge), y up from its foot, z 0 at its back ──
const fridgeDoor = group("FridgeDoor", W / 2, doorBot, zDoor);
const sag = 0.016, Te = T_ - sag, rTop = 0.03, rrTop = 0.012;
const surfZ = (x) => Te + sag * (1 - Math.pow(Math.abs((x + pw / 2) / (pw / 2)), 4));   // the front surface's height at door-local x
{
  const NX = 49, rows = [];
  rows.push([0, 0]);
  rows.push([dh - rTop, 0]);
  for (let k = 1; k <= 8; k++) { const th = (k / 8) * Math.PI / 2; rows.push([dh - rTop + rTop * Math.sin(th), rrTop * (1 - Math.cos(th))]); }
  const us = Array.from({ length: NX }, (_, i) => Math.sin((i / (NX - 1) - 0.5) * Math.PI));
  const P = rows.map(([y, dz]) => us.map((u) => new THREE.Vector3(u * pw / 2 - pw / 2, y, surfZ(u * pw / 2 - pw / 2) - dz)));
  const pos = [], uv = [], idx = [];
  P.forEach((r) => r.forEach((p) => { pos.push(p.x, p.y, p.z); uv.push((p.x + pw) / pw, (dh - p.y) / dh); }));
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < NX - 1; i++) {
    const a = j * NX + i, b = a + 1, c = a + NX + 1, d = a + NX;
    idx.push(a, b, c, a, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  fridgeDoor.add(mesh("DoorPrint", g, doorFace));
  // the edges: left and right walls, the rolled top and the foot, the back
  const list = [], ZF = new THREE.Vector3(0, 0, 1);
  const back = (p) => new THREE.Vector3(p.x, p.y, 0);
  for (let j = 0; j < rows.length - 1; j++) for (const [i, want] of [[0, new THREE.Vector3(-1, 0, 0)], [NX - 1, new THREE.Vector3(1, 0, 0)]]) {
    const a = P[j][i], b = P[j + 1][i];
    list.push([back(a), back(b), b, want], [back(a), b, a, want]);
  }
  const top = rows.length - 1;
  for (let i = 0; i < NX - 1; i++) {
    const a = P[top][i], b = P[top][i + 1];
    list.push([a, b, back(b), new THREE.Vector3(0, 1, 0)], [a, back(b), back(a), new THREE.Vector3(0, 1, 0)]);
    const c = P[0][i], d = P[0][i + 1];
    list.push([c, d, back(d), new THREE.Vector3(0, -1, 0)], [c, back(d), back(c), new THREE.Vector3(0, -1, 0)]);
  }
  fridgeDoor.add(tris("DoorSides", list, doorEdge));
  const bl = new THREE.Vector3(-pw, 0, 0), br = new THREE.Vector3(0, 0, 0), tr = new THREE.Vector3(0, dh, 0), tl = new THREE.Vector3(-pw, dh, 0);
  fridgeDoor.add(tris("DoorBack", [[bl, br, tr, new THREE.Vector3(0, 0, -1)], [bl, tr, tl, new THREE.Vector3(0, 0, -1)]], linerSide));
  // Godrej's script: 54 mm wide on a 60 x 30 mm picture, centred 81 mm under the door's top (measured on front_wine and front_steel);
  // the door's picture has its own script painted out, so this sharp one is the only one
  fridgeDoor.add(plane("GodrejLogoDecal", 0.060, 0.030, markM, -pw / 2, dh - V.logoY, T_ + 0.0008));
  // the handle (front_wine, front_steel, iso_wine, iso_steel): a slim tapered chrome blade standing `pr` off the door, its front
  // faceted so each facet catches the light, its top bending back into the door in a rounded bridge, a dark plastic leg behind its
  // left edge. Measured on the pictures: offset from the door's left edge, widths at top and bottom, length, distance under the top.
  {
    const h = V.handle, yt = dh - h.top, yb = yt - h.l, bt = 0.009, R = 0.03;
    const xL = -pw + h.x, xcn = xL + h.w0 / 2, zf = T_ + h.pr, zm = zf - bt / 2, yc = yt - R - bt / 2;
    const path = [[yb, zm, 0, 1], [yc, zm, 0, 1]];
    for (let k = 1; k <= 16; k++) { const th = (k / 16) * Math.PI / 2; path.push([yc + R * Math.sin(th), zm - R + R * Math.cos(th), Math.sin(th), Math.cos(th)]); }
    path.push([yc + R, zm - R - 0.012, 1, 0]);
    const ring = [];
    for (let i = 0; i <= h.ks; i++) { const f = -0.5 + i / h.ks; ring.push([f, bt / 2 - 0.003 * Math.pow(2 * f, 2) + (i % 2 === 0 ? h.flute : -h.flute)]); }
    ring.push([0.5, -bt / 2], [-0.5, -bt / 2]);
    fridgeDoor.add(sweep("HandleBlade", path, ring, (i) => (i === 0 ? h.w1 : h.w0), xcn, handleM));
    const lx = xL + 0.0055, zs = surfZ(lx), zLo = zs - 0.003, zHi = zf - bt + 0.001;
    fridgeDoor.add(box("HandleLeg", 0.009, yc - yb - 0.004, zHi - zLo, legM, lx, (yb + 0.004 + yc) / 2, (zLo + zHi) / 2));
  }
  // inside: the gasket ring (cream, as the open pictures show it) and the liner the pockets hang on
  const ly0 = floorIn - doorBot + 0.004, ly1 = ceil - doorBot - 0.004;
  fridgeDoor.add(box("GasketT", pw - 0.04, 0.016, 0.008, gasket, -pw / 2, ly1 + 0.012, -0.0035));
  fridgeDoor.add(box("GasketB", pw - 0.04, 0.016, 0.008, gasket, -pw / 2, ly0 - 0.012, -0.0035));
  fridgeDoor.add(box("GasketL", 0.016, ly1 - ly0 + 0.04, 0.008, gasket, -pw + 0.028, (ly0 + ly1) / 2, -0.0035));
  fridgeDoor.add(box("GasketR", 0.016, ly1 - ly0 + 0.04, 0.008, gasket, -0.028, (ly0 + ly1) / 2, -0.0035));
  fridgeDoor.add(box("DoorLiner", inW - 0.03, ly1 - ly0 - 0.02, linerFace - 0.008, liner, -pw / 2, (ly0 + ly1) / 2, -0.008 - (linerFace - 0.008) / 2));
}
// the four pockets (open pictures: two shallow, a taller one for bottles and jugs, the lowest for bottles); 12 mm short at the
// hinge end (ESTIMATED), so with the door at its stop the trays slide straight out past them
const bkW = inW - 0.05, lowW = bkW - 0.012, lowX = -pw / 2 - 0.006;
const addPocket = (n, b) => { const k = pocket(n, lowW, b.d, b.h); k.position.x = lowX; k.position.y = b.y; fridgeDoor.add(k); };
addPocket("TopPocket", BK.top);
addPocket("JarPocket", BK.jar);
addPocket("BigPocket", BK.big);
addPocket("BottlePocket", BK.bottle);
{
  const inside = (dep) => [lowX - lowW / 2 + 0.006, lowX + lowW / 2 - 0.006, -(linerFace + dep / 2)];
  const eggX = [-0.15, -0.1, -0.05, 0, 0.05, 0.1, 0.15].map((d) => lowX + d);
  const deps = { egg: BK.top.d, jar: BK.jar.d, bottle: BK.big.d, can: BK.bottle.d };
  stock.doorFridge(fridgeDoor, { fit: true, eggY: BK.top.y, eggX, jarY: BK.jar.y, botY: BK.big.y, canY: BK.bottle.y, deps, inside });
  const tops = [[BK.top.y, ceil - doorBot - 0.03], [BK.jar.y, BK.top.y - 0.01], [BK.big.y, BK.jar.y - 0.01], [BK.bottle.y, BK.big.y - 0.01]];
  fridgeDoor.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(fridgeDoor.matrixWorld).invert();
  const out = [];
  for (const o of [...fridgeDoor.children]) {
    if (!o.isGroup && !o.isMesh) continue;
    if (/Pocket|Gasket|Door|Handle|Godrej/.test(o.name)) continue;
    const b = new THREE.Box3().setFromObject(o).applyMatrix4(inv);
    const t = tops.find(([f]) => Math.abs(b.min.y - f) < 0.02);
    if (t && b.max.y > t[1]) { out.push(o.name); o.removeFromParent(); }
  }
  if (out.length) console.log(`left out (taller than its pocket's space): ${out.join(", ")}`);
  drop(fridgeDoor.getObjectByName("RealMixedFruit"));
  const inPocket = (y) => fridgeDoor.children.filter((o) => (o.isGroup || o.isMesh) && !/Pocket|Gasket|Door|Handle|Godrej/.test(o.name) && Math.abs(new THREE.Box3().setFromObject(o).applyMatrix4(inv).min.y - y) < 0.02);
  for (const b of [BK.top, BK.jar, BK.big, BK.bottle]) {
    const it = inPocket(b.y);
    if (it.length) row(it, W / 2 + lowX - lowW / 2 + 0.006, W / 2 + lowX + lowW / 2 - 0.006, zDoor - linerFace - b.d + 0.006, 0.002);
  }
}
root.add(fridgeDoor);

const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
const textures = { DoorFace: `${T}/door_${V.finish}.jpg`, LinerBack: `${T}/liner_back_${V.finish}.png`, RearPlate: `${T}/${V.rear}`, Bay: `${T}/bay.jpg`, GodrejLogo: `${T}/logo.png` };
Object.assign(textures, stock.textures());
{ const used = new Set(); root.traverse((o) => o.isMesh && [].concat(o.material).forEach((m) => used.add(m.name))); for (const k of Object.keys(textures)) if (!used.has(k)) delete textures[k]; }
// Grain (BENCHMARK 10): the Steel door is brushed across, under a light clear coat; the Wine door is a printed film with no grain
// (its clear coat is added after the export: a thin sharp one over a near-matt base, because the old 0.8 / 0.1 coat over rough 0.28 washed
// a broad milky band over the print; Godrej's wine door is deep, with only small glints at its edges); the painted sides, top and the door's edge a soft peel
const grain = { SidePaint: { type: "peel_soft" }, TopPaint: { type: "peel_soft" }, DoorEdge: { type: "peel_soft" } };
if (STEEL) grain.DoorFace = { type: "hairline_soft", dir: "h", clearcoat: [0.35, 0.2] };
await exportGLB(root, clips, OUT, textures, { dir: `${TEX}/grain`, materials: grain });
if (!STEEL) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.readBinary(new Uint8Array(fs.readFileSync(OUT)));
  const ext = doc.getRoot().listExtensionsUsed().find((e) => e.extensionName === "KHR_materials_clearcoat") || doc.createExtension(KHRMaterialsClearcoat);
  const m = doc.getRoot().listMaterials().find((x) => x.getName() === "DoorFace");
  if (!m) throw new Error("DoorFace not found");
  m.setExtension("KHR_materials_clearcoat", ext.createClearcoat().setClearcoatFactor(0.12).setClearcoatRoughnessFactor(0.02));
  fs.writeFileSync(OUT, await io.writeBinary(doc));
}
console.log(OUT, (fs.statSync(OUT).size / 1048576).toFixed(2), "MB");
