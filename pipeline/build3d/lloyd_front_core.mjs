// Lloyd front-load washing machines (Tru Auto Dos 9 kg GLWF903TAGGB, Tru Slim 7 kg GLWF703TSGGB): one body, 59.5 W x 85.0 H cm,
// at 60.0 / 47.0 cm deep (Lloyd's pages). Config comes from the thin make_lloyd_glwf<model>.mjs that imports this file.
// Built from Lloyd's own pictures of these models on havells.com (the 903's straight-on picture gives the front's layout; the 703's
// own 3/4 pictures show the same body and panel) and the numbers on their pages. What is measured and what is ESTIMATED is
// in private/research/lloyd_glwf903/NOTES.md and lloyd_glwf703/NOTES.md.
import fs from "node:fs";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsClearcoat } from "@gltf-transform/extensions";
import { THREE, mat, mesh, box, group, lathe, inward, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";

const CFG = globalThis.LLOYD;
const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
const ID = CFG.id;
const T = `${TEX}/${CFG.slug}`;
const L = JSON.parse(fs.readFileSync(`${T}/layout.json`, "utf8"));
L.feet_x = 0.272;

const W = L.W, H = L.H, D = L.D;
const PROUD = 0.003;                                           // the strip stands 3 mm in front of the front panels (ESTIMATED, 3/4 pictures)
const zFF = D / 2, zF = zFF - PROUD, zB = -D / 2;
const feet = L.feet;
const SX = W / 2 - 0.0025;                                     // the side skins sit 2.5 mm inside the strip's ends
const rc = 0.008;                                              // the front's rounded vertical edges
const door = { x: L.door.x, y: L.door.y, rim: L.door.r, chrome_in: L.door.glass };
const seatR = 0.2505, gasketR = 0.163;                         // the door seat's groove (just inside the ring) and the gasket's lip (ESTIMATED as the IFB's)
const drumR = 0.255, drumDepth = CFG.drumDepth, drumZ = zF - 0.095 - drumDepth / 2;   // tub 51 cm (Lloyd's pages); depth from the stated drum volume
const stripBot = L.strip.y0, stripTop = L.strip.y1, bandBot = L.band.y0, bandTop = L.band.y1;
const chinBot = bandTop;                                       // the front texture's top (front.jpg runs from here to the feet)
const bodyTop = H - 0.012;

// ── materials ──
const hexOf = (c) => (c[0] << 16) | (c[1] << 8) | c[2];
const STEEL = hexOf(L.steel);
const mocha = mat("Front", STEEL, { rough: 0.5 });
const sideM = mat("Side", hexOf(L.steel.map((v) => Math.round(v * 0.45))), { rough: 0.55 });   // the sides are a darker, matt metal in Lloyd's pictures
const topM = mat("TopPlate", STEEL, { rough: 0.45 });
const rearM = mat("Rear", hexOf(L.steel.map((v) => Math.round(v * 0.5))), { rough: 0.6 });
const flapM = mat("FlapFace", STEEL, { rough: 0.5 });
const panelM = mat("Panel", 0xffffff, { rough: 0.3 });
const fascia = mat("Fascia", 0x38393b, { rough: 0.3 });          // the strip's edges and the plain dark parts
const dark = mat("Dark", 0x0b0b0c, { rough: 0.8 });
const chrome = mat("Chrome", 0xd2d5d9, { metal: 1, rough: 0.14 });
const knobSide = mat("KnobSide", 0xc9ccd0, { metal: 1, rough: 0.22 });
const knobTop = mat("KnobTop", 0xffffff, { metal: 0.7, rough: 0.3 });
const doorBlack = mat("DoorBlack", 0x0f0d0c, { rough: 0.08 });
const tint = mat("DoorGlass", 0x070809, { rough: 0.05, opacity: 0.92, side: THREE.DoubleSide });
const bowl = mat("GlassBowl", 0x23282d, { rough: 0.05, opacity: 0.12, side: THREE.DoubleSide });
const doorIn = mat("DoorInner", 0x4a4b4e, { metal: 0.3, rough: 0.5 });   // the door's back is dark grey (Lloyd's open-door pictures)
const hingeM = mat("Hinge", 0x7a7c80, { metal: 0.8, rough: 0.4 });
const gasket = mat("Gasket", 0x4a4c50, { rough: 0.85 });
const drum = mat("Drum", 0xffffff, { metal: 0.75, rough: 0.3 });
const steel = mat("Steel", 0xb9bcc0, { metal: 0.9, rough: 0.28 });
const trayWall = mat("TrayWall", 0xe8e9ea, { rough: 0.45 });
const bayGrey = mat("PumpBay", 0x3c3e42, { rough: 0.6 });
const filterM = mat("FilterCap", 0x55585d, { rough: 0.5 });
const footM = mat("Foot", 0x2c2d30, { rough: 0.6 });
const hoseM = mat("Hose", 0xffffff, { rough: 0.7 });
const inletM = mat("InletHoseFace", 0xb9bcc0, { rough: 0.55 });
const nutBlue = mat("InletNutFace", 0x2a63c8, { rough: 0.4 });
const cordM = mat("CordFace", 0x2a2b2e, { rough: 0.6 });
const plugM = mat("PlugFace", 0x2f3033, { rough: 0.5 });
const pinM = mat("PlugPinFace", 0xb4b8bd, { metal: 0.9, rough: 0.3 });
const boltM = mat("BoltFace", 0xaeb2b7, { metal: 0.9, rough: 0.3 });
const capM = mat("BoltCapFace", 0x1c1d1f, { rough: 0.7 });

const root = group(CFG.root);
const cab = group("Cabinet");
root.add(cab);

// helpers: a flat outline extruded toward +z with a soft edge, mapped onto a texture box (x0..x1, y0..y1 in metres)
function slab(name, outline, holes, depth, bevel, mats, uvBox, zFront) {
  const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4 });
  if (uvBox) {
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) - uvBox.x0) / (uvBox.x1 - uvBox.x0), (uvBox.y1 - p.getY(i)) / (uvBox.y1 - uvBox.y0));
  }
  return mesh(name, g, mats, 0, 0, zFront - depth + bevel);
}
// a rounded rectangle as a list of points, optionally only some corners rounded (tl, tr, br, bl), shrunk by `inset`
function rrect(x0, y0, x1, y1, r, corners = [1, 1, 1, 1], inset = 0, seg = 4) {
  x0 += inset; y0 += inset; x1 -= inset; y1 -= inset;
  const pts = [];
  const arc = (cx, cy, a0, on) => {
    if (!on) { pts.push([cx + Math.cos(a0 + Math.PI / 4) * r * Math.SQRT2, cy + Math.sin(a0 + Math.PI / 4) * r * Math.SQRT2]); return; }
    for (let i = 0; i <= seg; i++) { const a = a0 + (i / seg) * Math.PI / 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  };
  arc(x1 - r, y0 + r, -Math.PI / 2, corners[2]);       // bottom right
  arc(x1 - r, y1 - r, 0, corners[1]);                  // top right
  arc(x0 + r, y1 - r, Math.PI / 2, corners[0]);        // top left
  arc(x0 + r, y0 + r, Math.PI, corners[3]);            // bottom left
  return pts;
}
// a pressed-in panel in a side: a pill-shaped dish whose walls slope in by gIn over its depth gD, built in place on the side
// `side` (+1 right, -1 left) behind the side's 2 mm skin, every face turned to be seen from outside
function dish(side, zc) {
  const xo = side * (SX - 0.002), xi = side * (SX - 0.002 - gD);
  const outer = stadium(zc, gY0, gY1, gW, 12), inner = stadium(zc, gY0 + gIn, gY1 - gIn, gW - 2 * gIn, 12);
  const pos = [], tri = (a, b, c, want) => {
    const n = new THREE.Vector3().crossVectors(new THREE.Vector3().subVectors(b, a), new THREE.Vector3().subVectors(c, a));
    (n.dot(want) >= 0 ? [a, b, c] : [a, c, b]).forEach((v) => pos.push(v.x, v.y, v.z));
  };
  const out = new THREE.Vector3(side, 0, 0), cy = (gY0 + gY1) / 2;
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    const O0 = new THREE.Vector3(xo, outer[i][1], outer[i][0]), O1 = new THREE.Vector3(xo, outer[j][1], outer[j][0]);
    const I0 = new THREE.Vector3(xi, inner[i][1], inner[i][0]), I1 = new THREE.Vector3(xi, inner[j][1], inner[j][0]);
    const toward = new THREE.Vector3(0, Math.max(Math.min(cy, gY1 - gW / 2), gY0 + gW / 2) - outer[i][1], zc - outer[i][0]);   // toward the pill's axis
    const want = toward.lengthSq() > 0 ? toward.normalize().add(out) : out;
    tri(O0, O1, I1, want); tri(O0, I1, I0, want);
  }
  const fl = THREE.ShapeUtils.triangulateShape(inner.map(([u, v]) => new THREE.Vector2(u, v)), []);
  for (const [a, b, c] of fl) tri(...[a, b, c].map((k) => new THREE.Vector3(xi, inner[k][1], inner[k][0])), out);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[2 * i] = side * p.getZ(i); uv[2 * i + 1] = p.getY(i); }   // metres, as the side's own
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}
const stadium = (zc, y0, y1, w, seg = 10) => {        // a vertical pill in the side's (z, y) plane
  const r = w / 2, pts = [];
  for (let i = 0; i <= seg; i++) { const a = Math.PI + (i / seg) * Math.PI; pts.push([zc + Math.cos(a) * r, y1 - r - Math.sin(a) * r]); }
  for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI; pts.push([zc + Math.cos(a) * r, y0 + r - Math.sin(a) * r]); }
  return pts;
};

// front.jpg runs from the chin (v 0) down to the feet (v 1), as frontWithHoles maps the front; every textured mocha part on the
// front takes its v from its own height (y0: where its geometry's origin stands)
const frontV = (g, y0) => {
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, (chinBot - (p.getY(i) + y0)) / (chinBot - feet));
  return g;
};


// ── cabinet body: mocha sides with three pressed grooves each, top plate, back, base, rounded front edges ──
const GROOVES = CFG.pills.map((f) => zF - f * (zF - zB));   // five pressed-in pills on each side (Lloyd's 3/4 pictures); places ESTIMATED
const gY0 = 0.07, gY1 = 0.79, gW = CFG.pillW, gD = 0.006, gIn = 0.006;    // 720 mm tall, 6 mm deep, walls sloping in 6 mm (ESTIMATED)
for (const side of [1, -1]) {
  const outline = [[zB, feet], [zF - rc, feet], [zF - rc, bodyTop], [zB, bodyTop]].map(([z, y]) => [side * z, y]);
  const holes = GROOVES.map((zc) => stadium(zc, gY0, gY1, gW, 12).map(([z, y]) => [side * z, y]));
  const s = new THREE.Shape(outline.map(([u, v]) => new THREE.Vector2(u, v)));
  // a hole must wind the other way from its outline, or ExtrudeGeometry turns its walls into the skin and the background
  // shows through a 2 mm sliver along each pressed panel (the left side did, 21 Nov 2026)
  const cw = THREE.ShapeUtils.isClockWise(outline.map(([u, v]) => new THREE.Vector2(u, v)));
  for (const h of holes) {
    const hv = h.map(([u, v]) => new THREE.Vector2(u, v));
    if (THREE.ShapeUtils.isClockWise(hv) === cw) hv.reverse();
    s.holes.push(new THREE.Path(hv));
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.002, bevelEnabled: false, curveSegments: 8 });
  g.rotateY(-side * Math.PI / 2);
  cab.add(mesh(side > 0 ? "SideRight" : "SideLeft", g, sideM, side * SX, 0, 0));
  for (const zc of GROOVES) cab.add(mesh(side > 0 ? "GrooveRight" : "GrooveLeft", dish(side, zc), sideM));
}
for (const side of [1, -1]) {  // the rounded front edges, from the feet to the chin
  const g = frontV(new THREE.CylinderGeometry(rc, rc, chinBot - feet, 8, 1, true, side > 0 ? 0 : -Math.PI / 2, Math.PI / 2), (feet + chinBot) / 2);
  cab.add(mesh("FrontEdge", g, mocha, side * (SX - rc), (feet + chinBot) / 2, zF - rc));
}
// top plate: a silver plate, its front edge flush with the strip (Lloyd's pictures show a 10 mm silver band above the strip); seam near the back
const topY = H - 0.0015, tz0 = zFF + 0.0005, tz1 = zB + 0.12;
cab.add(new THREE.Mesh(new RoundedBoxGeometry(2 * SX + 0.002, 0.012, tz0 - tz1 - 0.001, 2, 0.002), topM).translateX(0).translateY(topY - 0.006).translateZ((tz0 + tz1) / 2 - 0.0005));
cab.children[cab.children.length - 1].name = "TopPlate";
{ const m = new THREE.Mesh(new RoundedBoxGeometry(2 * SX + 0.002, 0.012, tz1 - zB - 0.0015, 2, 0.002), topM); m.name = "TopRear"; m.position.set(0, topY - 0.0065, (tz1 + zB) / 2 - 0.00075); cab.add(m); }
cab.add(box("TopSeam", 2 * SX - 0.004, 0.006, 0.004, dark, 0, topY - 0.009, tz1 - 0.0008));
cab.add(box("Base", 2 * SX - 0.006, 0.006, zF - zB - 0.02, dark, 0, feet + 0.003, (zF + zB) / 2));
// the back: the panel 3 mm inside the sides' rear edge, so the pressed cover and service panel IFB's drawing shows (manual
// p.20) stand out to the published depth and no further
const backZ = zB + 0.004;
cab.add(box("BackPanel", 2 * SX - 0.0044, bodyTop - feet, 0.003, rearM, 0, (bodyTop + feet) / 2, backZ + 0.0015));
{
  const plate = (name, x0, y0, x1, y1, r, z, d) => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(rrect(x0, y0, x1, y1, r, [1, 1, 1, 1], 0.0015).map(([x, y]) => new THREE.Vector2(x, y))), { depth: d - 0.002, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.0015, bevelSegments: 1 });
    g.rotateY(Math.PI);
    cab.add(mesh(name, g, rearM, 0, 0, z - 0.001));
  };
  plate("RearCover", -0.255, 0.615, 0.255, 0.83, 0.03, backZ, 0.002);        // the upper rear cover (ESTIMATED from the drawing)
  plate("RearPanel", -0.185, 0.07, 0.185, 0.57, 0.035, backZ, 0.002);        // the service panel
  plate("RearPanelInner", -0.15, 0.1, 0.15, 0.54, 0.02, backZ - 0.002, 0.002);
}
// four transit bolts with their spacers (manual p.20: two under the upper cover, two low at the sides)
for (const [bx, by] of [[-0.215, 0.6], [0.215, 0.6], [-0.215, 0.22], [0.215, 0.22]]) {
  cab.add(mesh("BoltCap", new THREE.CylinderGeometry(0.019, 0.019, 0.008, 24), capM, bx, by, backZ - 0.004).rotateX(Math.PI / 2));
  cab.add(mesh("BoltHead", new THREE.CylinderGeometry(0.0085, 0.0085, 0.008, 6), boltM, bx, by, backZ - 0.012).rotateX(Math.PI / 2));
}
{ // the water inlet valve at the top (manual p.20 and p.22), with IFB's supplied hose connected: light grey, blue nuts
  const vx = -0.209, vy = 0.765;
  cab.add(mesh("InletValve", new THREE.CylinderGeometry(0.012, 0.012, 0.022, 18), plugM, vx, vy, backZ - 0.011).rotateX(Math.PI / 2));
  cab.add(mesh("InletNut", new THREE.CylinderGeometry(0.0145, 0.0145, 0.02, 6), nutBlue, vx, vy, backZ - 0.03).rotateX(Math.PI / 2));
  const pts = [[vx, vy, backZ - 0.04], [vx - 0.005, vy - 0.06, backZ - 0.03], [vx + 0.02, 0.55, backZ - 0.016], [vx + 0.05, 0.42, backZ - 0.016],
    [vx + 0.11, 0.36, backZ - 0.016], [vx + 0.17, 0.4, backZ - 0.016], [vx + 0.17, 0.47, backZ - 0.02]].map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const c = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  cab.add(mesh("InletHose", new THREE.TubeGeometry(c, 60, 0.0085, 10, false), inletM));
  const e = c.getPointAt(1), t = c.getTangentAt(1);
  const nut = mesh("InletNut", new THREE.CylinderGeometry(0.0145, 0.0145, 0.022, 6), nutBlue, e.x + t.x * 0.008, e.y + t.y * 0.008, e.z);
  nut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), t);
  cab.add(nut);
}
{ // the drain hose from its outlet at the top, down the left of the back to its curved end guide (manual p.20, p.22)
  const hx = -0.12, hy = 0.75;
  cab.add(box("HoseBracket", 0.04, 0.03, 0.012, plugM, hx, hy, backZ - 0.006));
  const pts = [[hx, hy, backZ - 0.03], [hx - 0.06, hy - 0.02, backZ - 0.024], [-0.245, 0.66, backZ - 0.016], [-0.262, 0.5, backZ - 0.014],
    [-0.262, 0.3, backZ - 0.014], [-0.25, 0.16, backZ - 0.016], [-0.215, 0.11, backZ - 0.03], [-0.185, 0.14, backZ - 0.045]].map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const c = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const g = new THREE.TubeGeometry(c, 110, 0.011, 10, false);
  const uv = g.attributes.uv, ribs = c.getLength() / 0.0045;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * ribs);
  cab.add(mesh("DrainHose", g, hoseM));
  const e = c.getPointAt(1), t = c.getTangentAt(1);
  const end = mesh("HoseEnd", new THREE.CylinderGeometry(0.0125, 0.0125, 0.03, 16), plugM, e.x + t.x * 0.015, e.y + t.y * 0.015, e.z + t.z * 0.015);
  end.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), t);
  cab.add(end);
}
{ // the power cord from the top right of the back, down the side to the Indian 3-pin plug (manual p.20, p.24: 16 A, 3 pin)
  const gx = 0.245, gy = 0.8;
  cab.add(box("Grommet", 0.016, 0.022, 0.006, dark, gx, gy, backZ - 0.003));
  const pts = [[gx, gy, backZ - 0.006], [gx + 0.01, gy - 0.04, backZ - 0.008], [0.262, 0.62, backZ - 0.006], [0.264, 0.48, backZ - 0.006],
    [0.255, 0.4, backZ - 0.012], [0.235, 0.36, backZ - 0.02]].map(([x, y, z]) => new THREE.Vector3(x, y, z));   // the plug hangs clear of the lower bolt
  const c = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  cab.add(mesh("CordRun", new THREE.TubeGeometry(c, 60, 0.0035, 8, false), cordM));
  const e = c.getPointAt(1);
  cab.add(mesh("CordRelief", new THREE.CylinderGeometry(0.005, 0.0065, 0.022, 12), plugM, e.x, e.y - 0.011, e.z));
  const py = e.y - 0.022 - 0.024;
  cab.add(mesh("Plug", new RoundedBoxGeometry(0.04, 0.048, 0.026, 2, 0.005), plugM, e.x, py, e.z));
  // Indian 3-pin: the earth pin thicker, above the two in a triangle (pins point down; ESTIMATED layout)
  [[0, 0.0045, 0.006, 0.026], [-0.0095, 0.0035, -0.006, 0.02], [0.0095, 0.0035, -0.006, 0.02]].forEach(([dx, r, dz, len]) =>
    cab.add(mesh("PlugPin", new THREE.CylinderGeometry(r, r, len, 10), pinM, e.x + dx, py - 0.024 - len / 2, e.z + dz)));
}
for (const [fx, fz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {  // adjustable feet with their lock nuts (manual p.21)
  const x = fx * L.feet_x, z = fz > 0 ? zF - 0.05 : zB + 0.05;
  cab.add(mesh("Foot", new THREE.CylinderGeometry(0.016, 0.017, feet * 0.55, 20), footM, x, feet * 0.275, z));
  cab.add(mesh("FootNut", new THREE.CylinderGeometry(0.012, 0.012, feet * 0.45, 6), footM, x, feet * 0.775, z));
}


// ── the front: body colour from the feet to the strip's foot, with the round door seat and the service flap cut out; the upper band
// (the drawer's face at the left, a plain panel at the right) in the same colour ──
const fw = 2 * (SX - rc), fb = L.flap;
function frontPanel() {
  const s = new THREE.Shape();
  const y1 = bandBot;      // the lower front ends under the band
  s.moveTo(-fw / 2, 0); s.lineTo(fw / 2, 0); s.lineTo(fw / 2, y1 - feet); s.lineTo(-fw / 2, y1 - feet); s.lineTo(-fw / 2, 0);
  const c = new THREE.Path(); c.absarc(door.x, door.y - feet, seatR, 0, Math.PI * 2, true); s.holes.push(c);
  const f = new THREE.Path();
  const x0 = fb.x0, x1 = fb.x1, y0 = fb.y0 - feet, yy1 = fb.y1 - feet;
  f.moveTo(x0, y0); f.lineTo(x0, yy1); f.lineTo(x1, yy1); f.lineTo(x1, y0); f.lineTo(x0, y0);
  s.holes.push(f);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false, curveSegments: 72 });
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, (chinBot - (pos.getY(i) + feet)) / (chinBot - feet));
  return mesh("FrontMain", geo, mocha);
}
{ const f = frontPanel(); f.position.set(0, feet, zF - 0.004); cab.add(f); }
cab.add(lathe("SeatGroove", [[seatR - 0.0003, 0.0002], [seatR - 0.0003, -0.005], [0.2405, -0.005], [0.2405, -0.0025]], dark).translateX(door.x).translateY(door.y).translateZ(zF));
{
  const seat = lathe("DoorSeat", [[0.2405, -0.0025], [0.225, -0.0045], [0.205, -0.008], [0.185, -0.012], [0.172, -0.0155], [0.1635, -0.0185]], mocha);
  frontV(seat.geometry, door.y);
  cab.add(seat.translateX(door.x).translateY(door.y).translateZ(zF));
}
cab.add(box("HingePlate", 0.03, 0.2, 0.004, hingeM, door.x - 0.21, door.y, zF - 0.009));
for (const dy of [0.08, -0.08]) cab.add(mesh("HingeScrew", new THREE.CylinderGeometry(0.0035, 0.0035, 0.002, 10), steel, door.x - 0.21, door.y + dy, zF - 0.006).rotateX(Math.PI / 2));
cab.add(box("LockSlot", 0.016, 0.018, 0.004, dark, door.x + 0.205, door.y + 0.0155, zF - 0.0085));
{ // the plain panel right of the drawer, in the upper band
  const x0 = L.drawer.x1 + 0.0012, x1 = W / 2 - 0.0035;
  const g = new THREE.BoxGeometry(x1 - x0, bandTop - bandBot - 0.0012, 0.006), uv = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, (chinBot - (p.getY(i) + (bandTop + bandBot) / 2)) / (chinBot - feet));
  cab.add(mesh("BandPanel", g, mocha, (x0 + x1) / 2, (bandTop + bandBot) / 2, zF - 0.003));
}
// the hinge plate in the dish at the left, with its two screws, and the lock's slot at the right (open-door photo)
cab.add(box("HingePlate", 0.03, 0.2, 0.004, hingeM, door.x - 0.21, door.y, zF - 0.009));
for (const dy of [0.08, -0.08]) cab.add(mesh("HingeScrew", new THREE.CylinderGeometry(0.0035, 0.0035, 0.002, 10), steel, door.x - 0.21, door.y + dy, zF - 0.006).rotateX(Math.PI / 2));
cab.add(box("LockSlot", 0.016, 0.018, 0.004, dark, door.x + 0.205, door.y + 0.0155, zF - 0.0085));
// the gasket: its lip over the dish's inner edge, then two folds back to the drum
const gasketRing = lathe("GasketRing", [[gasketR + 0.003, -0.019], [gasketR, -0.0125], [0.156, -0.0105], [0.149, -0.013], [0.144, -0.025], [0.141, -0.038], [0.147, -0.05], [0.142, -0.063], [0.137, -0.088]], gasket);
gasketRing.position.set(door.x, door.y, zF);
cab.add(gasketRing);
{ // the stainless drum with its holes, three wide lifters, its back and hub
  const g = inward(new THREE.CylinderGeometry(drumR, drumR, drumDepth, 72, 1, true));
  g.rotateX(Math.PI / 2);
  const uv = g.attributes.uv, uRep = (2 * Math.PI * drumR) / 0.3, vRep = drumDepth / 0.15;   // drum.jpg is a 300 x 150 mm tile
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uRep, 1 - uv.getY(i) * vRep);
  cab.add(mesh("DrumShell", g, drum, door.x, door.y, drumZ));
  const bg = new THREE.CircleGeometry(drumR, 64), buv = bg.attributes.uv;     // the perforated back, the same tile as the shell
  for (let i = 0; i < buv.count; i++) buv.setXY(i, buv.getX(i) * 2 * drumR / 0.3, 1 - buv.getY(i) * 2 * drumR / 0.15);
  cab.add(mesh("DrumBack", bg, drum, door.x, door.y, drumZ - drumDepth / 2 + 0.002));
  // the hub is a low dome, and the three lifters (55 mm tall, ESTIMATED) carry on across the back as ribs that meet at the hub
  // (IFB's open-door photo)
  const backZ0 = drumZ - drumDepth / 2 + 0.002;
  const hub = new THREE.SphereGeometry(0.048, 32, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  hub.rotateX(Math.PI / 2); hub.scale(1, 1, 0.55);
  cab.add(mesh("DrumHub", hub, steel, door.x, door.y, backZ0 + 0.012));
  const lifters = [], ribs = [];
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i / 3) * Math.PI * 2;
    const sh = new THREE.Shape([[-0.045, 0], [0.045, 0], [0.03, 0.03], [0.014, 0.05], [-0.014, 0.05], [-0.03, 0.03]].map(([x, y]) => new THREE.Vector2(x, y)));
    const lg = new THREE.ExtrudeGeometry(sh, { depth: drumDepth - 0.04, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2 });
    lg.translate(0, 0, -(drumDepth - 0.04) / 2);
    lg.rotateZ(a + Math.PI / 2); lg.translate(Math.cos(a) * (drumR - 0.004), Math.sin(a) * (drumR - 0.004), 0);
    lifters.push(lg);
    const rs = new THREE.Shape([[-0.016, 0.045], [0.016, 0.045], [0.04, drumR - 0.01], [-0.04, drumR - 0.01]].map(([x, y]) => new THREE.Vector2(x, y)));
    const rg = new THREE.ExtrudeGeometry(rs, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 });
    rg.rotateZ(a - Math.PI / 2);
    ribs.push(rg);
  }
  cab.add(mesh("Lifters", mergeGeometries(lifters), steel, door.x, door.y, drumZ));
  cab.add(mesh("DrumRibs", mergeGeometries(ribs), steel, door.x, door.y, backZ0 + 0.004));
}

// ── the control strip: the dark band across the top with the printed panel (two 12 px per mm halves laid 0.9 mm in front of the
// strip's own 6 px per mm texture) and the dial ──
const su = { x0: -W / 2, x1: W / 2, y0: stripBot, y1: stripTop };
const bev = 0.0015;
cab.add(slab("ControlStrip", rrect(-W / 2 + 0.0025, stripBot, W / 2 - 0.0025, stripTop, 0.003, [0, 0, 0, 0], bev), [], 0.03, bev, [panelM, fascia], { x0: L.strip.x0, x1: L.strip.x1, y0: stripBot, y1: stripTop }, zFF));
const hiDecals = JSON.parse(fs.readFileSync(`${T}/decals.json`, "utf8")), hiTex = {};
for (const [key, d] of Object.entries(hiDecals)) {
  const [r0, , r2] = d.rect, w = (r2 - r0) * (L.strip.x1 - L.strip.x0), h = stripTop - stripBot;
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, 0.5 - p.getY(i) / h);
  cab.add(mesh(`PrintDecal_${key}`, g, mat(`Print_${key}`, 0xffffff, { rough: 0.3 }), L.strip.x0 + (r0 + (r2 - r0) / 2) * (L.strip.x1 - L.strip.x0), (stripBot + stripTop) / 2, zFF + 0.0009));
  hiTex[`Print_${key}`] = `${T}/${d.file}`;
}
{ // the dial: a flat silver disc with a chrome skirt (Lloyd's pictures: 65 mm across, standing about 12 mm; height ESTIMATED)
  const k = group("Dial", L.knob.x, L.knob.y, zFF);
  const r = L.knob.r;
  k.add(lathe("KnobBase", [[r + 0.0012, 0], [r + 0.0012, 0.0015], [r, 0.002]], dark, 64));
  k.add(lathe("KnobSide", [[r, 0.0015], [r, 0.0105], [r - 0.0008, 0.0122], [r - 0.002, 0.0128]], knobSide, 64));
  const top = new THREE.CircleGeometry(r - 0.002, 64);
  top.computeVertexNormals();
  k.add(mesh("KnobTop", top, knobTop, 0, 0, 0.0128));
  cab.add(k);
}

// ── the detergent drawer: in the upper band at the left, its face the body colour with the big dark scoop (Lloyd's front picture);
// behind it a plain white three-well tray (Lloyd shows the drawer shut only: the insides are ESTIMATED) ──
const drawer = group("Drawer");
const dr = L.drawer, gr = L.grip, dw = dr.x1 - dr.x0;
{
  const x0 = dr.x0, x1 = dr.x1, y0 = dr.y0, y1 = dr.y1;
  const face = new THREE.Shape(rrect(x0, y0, x1, y1, 0.003, [0, 0, 0, 0], 0).map(([x, y]) => new THREE.Vector2(x, y)));
  face.holes.push(new THREE.Path(rrect(gr.x0, gr.y0, gr.x1, gr.y1, 0.004, [1, 1, 1, 1], 0).reverse().map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(face, { depth: 0.008, bevelEnabled: false, curveSegments: 6 });
  const pp = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, (chinBot - pp.getY(i)) / (chinBot - feet));
  drawer.add(mesh("DrawerFace", g, mocha, 0, 0, zF - 0.007));
  // the scoop: a dark pocket behind the opening, a lighter lip at its top edge
  drawer.add(mesh("GripPocket", inward(new THREE.BoxGeometry(gr.x1 - gr.x0, gr.y1 - gr.y0, 0.03)), dark, (gr.x0 + gr.x1) / 2, (gr.y0 + gr.y1) / 2, zF - 0.007 - 0.015));
  const tw = dw - 0.016, th = (y1 - y0) - 0.004, tl = 0.2, tx = (x0 + x1) / 2, ty = (y0 + y1) / 2, zc = zF - 0.036 - tl / 2, wt = 0.0025;
  drawer.add(box("TrayFloor", tw, wt, tl, trayWall, tx, ty - th / 2 + wt / 2, zc));
  drawer.add(box("TrayWallL", wt, th, tl, trayWall, tx - tw / 2 + wt / 2, ty, zc));
  drawer.add(box("TrayWallR", wt, th, tl, trayWall, tx + tw / 2 - wt / 2, ty, zc));
  drawer.add(box("TrayWallBack", tw, th, wt, trayWall, tx, ty, zc - tl / 2 + wt / 2));
  drawer.add(box("TrayWallFront", tw, th, wt, trayWall, tx, ty, zc + tl / 2 - wt / 2));
  for (const f of [0.34, 0.66]) drawer.add(box("TrayDivider", wt, th * 0.9, tl * 0.96, trayWall, tx - tw / 2 + tw * f, ty - th * 0.05, zc));
}
cab.add(drawer);
// the drawer's bay, behind the face: kept inside the side skins, with a dark frame so an open drawer never shows a gap
{
  const bx0 = -SX + 0.004, bx1 = L.drawer.x1 - 0.004, by0 = dr.y0 + 0.002, by1 = dr.y1 - 0.002;
  cab.add(mesh("DrawerBay", inward(new THREE.BoxGeometry(bx1 - bx0, by1 - by0, 0.27)), dark, (bx0 + bx1) / 2, (by0 + by1) / 2, zF - 0.008 - 0.135));
}

// ── the service flap: a rectangle at the lower right; the pump-filter recess behind it. Hinge side and swing ESTIMATED (no picture
// shows it open): hinged at its lower edge, falls forward ──
const fcx = (fb.x0 + fb.x1) / 2, fcy = (fb.y0 + fb.y1) / 2, fwid = fb.x1 - fb.x0, fhei = fb.y1 - fb.y0;
{
  const g = group("PumpBay", fcx, fcy, zF);
  g.add(box("PumpHousing", fwid - 0.002, fhei - 0.002, 0.03, bayGrey, 0, 0, -0.016));
  g.add(mesh("FilterCap", new THREE.CylinderGeometry(0.03, 0.03, 0.02, 32), filterM, 0.01, -0.005, -0.024).rotateX(Math.PI / 2));
  g.add(box("FilterGrip", 0.007, 0.05, 0.008, filterM, 0.01, -0.005, -0.012));
  g.add(mesh("DrainPlug", new THREE.CylinderGeometry(0.008, 0.008, 0.012, 16), filterM, -0.06, 0.022, -0.012).rotateX(Math.PI / 2));
  cab.add(g);
}
const filter = group("FilterFlap", fcx, fb.y0, zF);
{
  const g = new THREE.BoxGeometry(fwid - 0.0016, fhei - 0.0016, 0.004);
  const uv = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, (chinBot - (p.getY(i) + fcy)) / (chinBot - feet));
  filter.add(mesh("FlapDisc", g, flapM, 0, fhei / 2, -0.0016));
}
filter.add(box("FlapNotch", 0.02, 0.003, 0.0016, dark, 0, fhei - 0.012, 0.0007));
root.add(filter);

// ── the door: hinged at the left; a thin chrome ring, the dark ring and the glass, a clear bowl into the drum, and the chrome handle
// at the right edge (Lloyd's pictures); opens 150 degrees (Lloyd's page: "Door Open Angle 150") ──
const hingeX = door.x - door.rim + 0.02, hingeZ = zF + 0.025;
const doorG = group("Door", hingeX, door.y, hingeZ);
const dc = group("DoorCentre", door.x - hingeX, 0, zF - hingeZ);
const R = door.rim, CI = door.chrome_in;
dc.add(lathe("DoorInner", [[0.150, 0.0035], [R - 0.003, 0.0035]], doorIn, 80));
dc.add(lathe("DoorRim", [[R - 0.003, 0.0035], [R, 0.007], [R + 0.0003, 0.02], [R - 0.003, 0.03], [CI, 0.034]], chrome, 80));
dc.add(lathe("DoorBlack", [[CI, 0.034], [CI - 0.012, 0.041], [0.2, 0.047], [0.158, 0.0505], [0.153, 0.05]], doorBlack, 80));
dc.add(lathe("DoorGlass", [[0.153, 0.05], [0.11, 0.0535], [0.06, 0.0552], [0, 0.0558]], tint, 80));
dc.add(lathe("DoorBowl", [[0.15, 0.0035], [0.146, -0.012], [0.132, -0.036], [0.105, -0.062], [0.06, -0.08], [0, -0.086]], bowl, 80));
for (const dy of [0.058, -0.058]) dc.add(box("DoorHinge", 0.04, 0.014, 0.026, hingeM, -0.215, dy, 0.012));
{ // the handle: a chrome bar standing out of the ring's right edge, curved with it (ESTIMATED depth from the 3/4 pictures)
  const pts = [];
  for (let i = 0; i <= 16; i++) { const a = (-38 + 76 * i / 16) * Math.PI / 180; pts.push(new THREE.Vector3((R + 0.004) * Math.cos(a), (R + 0.004) * Math.sin(a), 0.026)); }
  const c = new THREE.CatmullRomCurve3(pts);
  dc.add(mesh("DoorHandle", new THREE.TubeGeometry(c, 40, 0.0085, 10, false), chrome));
}
doorG.add(dc);
root.add(doorG);

const parts = productParts(PRODUCTS, ID);
const clips = stateClips(root, parts);
saveZones(PRODUCTS, ID, root, parts);
const brush = { type: "hairline_soft", dir: "h", clearcoat: [0.3, 0.4] };
const grain = { dir: `${TEX}/grain`, materials: { Front: brush, FlapFace: brush, TopPlate: brush, Side: { type: "peel_soft" }, Fascia: { type: "peel_soft" } } };
await exportGLB(root, clips, OUT, {
  Front: `${T}/front.jpg`, FlapFace: `${T}/front.jpg`, Panel: `${T}/strip.jpg`, ...hiTex, KnobTop: `${T}/knob_top.jpg`, Drum: `${T}/drum.jpg`, Hose: `${T}/hose.jpg`,
}, grain);
{
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.readBinary(new Uint8Array(fs.readFileSync(OUT)));
  const coat = doc.createExtension(KHRMaterialsClearcoat);
  for (const m of doc.getRoot().listMaterials()) if (m.getName() === "DoorBlack") m.setExtension("KHR_materials_clearcoat", coat.createClearcoat().setClearcoatFactor(0.5).setClearcoatRoughnessFactor(0.08));
  fs.writeFileSync(OUT, await io.writeBinary(doc));
  console.log(OUT, (fs.statSync(OUT).size / 1048576).toFixed(2) + " MB");
}
