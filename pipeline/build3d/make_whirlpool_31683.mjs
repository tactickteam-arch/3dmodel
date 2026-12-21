// Whirlpool Whitemagic Elite 7 kg 5 star fully automatic top-load washing machine, model code 31683, Grey.
// Built to Whirlpool's published size, 540 W x 976 H x 550 D mm (Whirlpool India's page for 31683 and Sangeetha's listing 21173:
// 97.6 x 54 x 55 cm) with the Stainwash Pro family's builder (buildStainwash in make_whirlpool_31692.mjs: cabinet, plinth with its
// front notch between corner legs, top cover, the lid between grey rims, the sloped black glass panel, the well, the steel drum
// and the Spa Wash style impeller), given this model's own measurements read off Whirlpool's gallery for 31683 (3072 px renders:
// front, both three-quarters, straight down, both sides, lid open from above; pipeline/sources/photos/whirlpool_31683):
//   front.png   the heights at the front (plinth, notch, widest point of the body, lid lip, panel top), the lid and rims
//   top.png     the plan of the top and the control panel print (tex_whirlpool_31683.py)
//   side_*.png  the two recessed side panels and the handle pocket (side.jpg), the seam's rise to the back
//   lid_open_top.png  the drum and the impeller
// What differs from the 31692: a lower, steeper lid (front 776 mm, rising 34 mm per 100 mm) under clear glass (the drum shows
// through it), a shorter and steeper panel, two recessed side panels and a handle pocket, and its own print and label.
// Whirlpool shows no clean rear photo (the side views show a few moulded blocks at the back), so the back is left plain.
// usage: node make_whirlpool_31683.mjs <entry.json> <tex dir> <out.glb>
import { THREE, mat, mesh, box, group, flipV, inward, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { uvDecals } from "./decal_curved.mjs";

function buildWhitemagic(K) {
  const { W, H, D } = K;
  const zF = D / 2, zB = -D / 2;
  const xz = (xf) => zF - xf;
  const lerp = (a, b, t) => a + (b - a) * t;
  const seam = (xf) => lerp(K.seam[0], K.seam[1], xf / D);
  // the bonnet: the cover's side line is a convex arc (steeper at the front lip, flattening towards the panel) rather than the
  // Stainwash's straight wedge (Whirlpool's side and three-quarter photos); beyond the lid's back edge it carries on at the arc's end slope
  const seat = (xf) => {
    const L = K.arcLen, a = K.arcLin, t = Math.min(xf, L) / L;
    return K.seat0 + K.lidSlope * (L * (a * t + (1 - a) * (1 - (1 - t) ** 2)) + a * Math.max(0, xf - L));
  };
  const lidTop = (xf) => seat(xf) + K.lidThick;
  const hw = (t) => W / 2 - K.shoulder * (1 - Math.sqrt(Math.max(0, 1 - t * t)));
  const TOPW = hw(1), LW = K.lidHW;

  // ── materials ──
  const bodyM = mat("Body", K.bodyHex, { rough: 0.45 });
  const coverM = mat("TopCover", K.bodyHex, { rough: 0.45 });
  const sideL = mat("SideL", 0xffffff, { rough: 0.45 });
  const sideR = mat("SideR", 0xffffff, { rough: 0.45 });
  const plinthM = mat("Plinth", K.plinthHex, { rough: 0.6 });
  const footM = mat("Foot", 0x1d1f22, { rough: 0.8 });
  const panelGlassM = mat("PanelGlass", K.panelHex, { rough: 0.2, metal: 0.5 });
  const glassM = mat("LidGlass", 0x050607, { rough: 0.04, opacity: K.lidOpacity });
  const lidFrameM = mat("LidFrame", K.frameHex, { rough: 0.5 });
  const lipM = mat("LidLip", 0x141517, { rough: 0.35 });
  const chrome = mat("Chrome", 0xd9dbde, { metal: 1, rough: 0.18 });
  const panelM = mat("PanelFace", 0xffffff, { rough: 0.38 });
  const tubCover = mat("TubCover", K.innerHex, { rough: 0.4, side: THREE.DoubleSide });
  const ringM = mat("BalanceRing", K.ringHex, { metal: 0.6, rough: 0.3, side: THREE.DoubleSide });
  const drumM = mat("SteelDrum", 0xffffff, { rough: 0.32, metal: 0.3, side: THREE.DoubleSide });
  const floorM = mat("DrumFloor", 0x8d9196, { rough: 0.4, metal: 0.3 });
  const impM = mat("Impeller", 0xffffff, { rough: 0.45 });
  const vaneM = mat("ImpellerVane", K.vaneHex, { rough: 0.45 });
  const padM = mat("ScrubPad", K.padHex, { rough: 0.6 });
  const padInM = mat("PadInset", K.padInHex, { rough: 0.5 });
  const hubM = mat("ImpellerHub", K.hubHex, { rough: 0.4 });
  const hubRimM = mat("HubRim", 0xc4c7cb, { metal: 0.8, rough: 0.25 });
  const hingeM = mat("Hinge", 0x232528, { rough: 0.5 });
  const grooveM = mat("Groove", 0x16181b, { rough: 0.8 });

  const cyl = (name, rt, rb, h, m, x, y, z, seg = 24) => mesh(name, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);

  // a side profile (points [xf, y]) extruded across a width w, centred on x = 0
  function sideSlab(name, pts, w, material) {
    const s = new THREE.Shape();
    pts.forEach(([xf, y], i) => (i ? s.lineTo(xf, y) : s.moveTo(xf, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 6 });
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
  // the same outline as a list of n points per corner (for lofts), counter-clockwise seen from above
  function ringPts(x0, x1, f0, f1, r, n = 6) {
    const pts = [];
    // front-right, back-right, back-left, front-left corners, walking front edge -> right -> back -> left (xf grows to the back)
    const arc = (cx, cf, from) => { for (let i = 0; i <= n; i++) { const a = from + (i / n) * (Math.PI / 2); pts.push([cx + r * Math.cos(a), cf + r * Math.sin(a)]); } };
    arc(x1 - r, f0 + r, -Math.PI / 2);   // front right: from pointing to the front (-xf) round to +x
    arc(x1 - r, f1 - r, 0);              // back right
    arc(x0 + r, f1 - r, Math.PI / 2);    // back left
    arc(x0 + r, f0 + r, Math.PI);        // front left
    return pts;   // [x, xf]
  }

  // A plan shape stood up between two heights that follow the side profile: bot(xf), top(xf). The bevel is kept inside the
  // outline (bevelOffset = -bevel), so a bevelled part is exactly as big as its outline (the WA70 lid had grown by its bevel).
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

  // A loft: rings of the same number of points [x, y, z], joined into a wall. Faces whose normal points to the back (-z) take
  // the second material, so a wall can be grey at the sides and black at the back as on the real top cover.
  function loft(name, rings, mats, closed = true) {
    const n = rings[0].length;
    const P = [], groups = [[], []];
    for (let r = 0; r < rings.length - 1; r++) {
      for (let i = 0; i < (closed ? n : n - 1); i++) {
        const j = (i + 1) % n;
        const a = rings[r][i], b = rings[r][j], c = rings[r + 1][j], d = rings[r + 1][i];
        for (const tri of [[a, b, c], [a, c, d]]) {
          const e1 = new THREE.Vector3().subVectors(new THREE.Vector3(...tri[1]), new THREE.Vector3(...tri[0]));
          const e2 = new THREE.Vector3().subVectors(new THREE.Vector3(...tri[2]), new THREE.Vector3(...tri[0]));
          const nz = new THREE.Vector3().crossVectors(e1, e2).normalize().z;
          groups[mats.length > 1 && nz < -0.7 ? 1 : 0].push(...tri.flat());
        }
      }
    }
    const g = new THREE.BufferGeometry();
    const all = [...groups[0], ...groups[1]];
    g.setAttribute("position", new THREE.Float32BufferAttribute(all, 3));
    g.addGroup(0, groups[0].length / 3, 0);
    if (groups[1].length) g.addGroup(groups[0].length / 3, groups[1].length / 3, 1);
    g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array((all.length / 3) * 2).fill(0), 2));
    // merge first, then the normals: mergeVertices compares every attribute, so face normals made before it kept each
    // triangle apart and the bowl showed its facets as a patchwork of reflections
    const m = mergeVertices(g, 1e-6);
    m.computeVertexNormals();
    return mesh(name, m, mats.length > 1 ? mats : mats[0]);
  }

  // a flat ribbon of rectangular section swept along a path of [x, y, z] points (the lid's chrome edge)
  function ribbon(name, pts, h, t, material) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal");
    const N = 64, P = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const p = curve.getPointAt(i / N), tg = curve.getTangentAt(i / N);
      const side = new THREE.Vector3(-tg.z, 0, tg.x).normalize();          // horizontal, across the path, outward
      const up = new THREE.Vector3(0, 1, 0);
      for (const [s, u] of [[0, -0.5], [1, -0.5], [1, 0.5], [0, 0.5]]) P.push(...p.clone().addScaledVector(side, s * t).addScaledVector(up, u * h).toArray());
    }
    for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) {
      const a = i * 4 + k, b = i * 4 + ((k + 1) % 4), c = (i + 1) * 4 + ((k + 1) % 4), d = (i + 1) * 4 + k;
      idx.push(a, c, b, a, d, c);
    }
    idx.push(0, 1, 2, 0, 2, 3);
    const e = N * 4; idx.push(e, e + 2, e + 1, e, e + 3, e + 2);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return mesh(name, g, material);
  }

  const root = group(K.rootName);
  const cab = group("Cabinet");
  root.add(cab);

  // ── base: the plinth band round the bottom, its lower band cut away at the front between the two front corner legs
  //    (front.jpg: the legs 64 mm wide, the cut-away 15 mm high with rounded inner corners), and four low levelling feet ──
  {
    const pi = 0.004, r = 0.012;
    const up = roundRect(new THREE.Shape(), -W / 2 + pi, W / 2 - pi, pi, D - pi, r, r);
    cab.add(prism("Plinth", up, () => K.notchTop, () => K.plinthTop, plinthM, { caps: [] }));
    const s = new THREE.Shape();
    const X = W / 2 - pi, Y0 = pi - zF, Y1 = D - pi - zF, n = K.notch, nd = 0.03, nr = 0.01;
    s.moveTo(-X + r, Y0); s.lineTo(-n - nr, Y0); s.absarc(-n - nr, Y0 + nr, nr, -Math.PI / 2, 0, false); s.lineTo(-n, Y0 + nd);
    s.lineTo(n, Y0 + nd); s.lineTo(n, Y0 + nr); s.absarc(n + nr, Y0 + nr, nr, Math.PI, 1.5 * Math.PI, false); s.lineTo(X - r, Y0);
    s.absarc(X - r, Y0 + r, r, -Math.PI / 2, 0, false); s.lineTo(X, Y1 - r); s.absarc(X - r, Y1 - r, r, 0, Math.PI / 2, false);
    s.lineTo(-X + r, Y1); s.absarc(-X + r, Y1 - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-X, Y0 + r); s.absarc(-X + r, Y0 + r, r, Math.PI, 1.5 * Math.PI, false);
    cab.add(prism("PlinthLow", s, () => K.footH, () => K.notchTop, plinthM, { caps: [] }));
    cab.add(box("BasePlate", W - 0.03, 0.003, D - 0.03, footM, 0, K.footH + 0.004, 0));
    const downSheet = (name, shape, y) => {
      const g = new THREE.ShapeGeometry(shape, 12);
      g.rotateX(-Math.PI / 2);
      const ix = g.index.array;
      for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
      const nn = g.attributes.normal;
      for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, -1, 0);
      g.translate(0, y, 0);
      return mesh(name, g, plinthM);
    };
    const o = 0.0003;
    cab.add(downSheet("CabinetFloor", roundRect(new THREE.Shape(), -W / 2 - o, W / 2 + o, -o, D + o, K.cornerR + o, K.cornerR + o), K.plinthTop));
    cab.add(downSheet("PlinthFloor", roundRect(new THREE.Shape(), -W / 2 + pi - o, W / 2 - pi + o, pi - o, D - pi + o, r + o, r + o), K.notchTop));
    // the legs' own floor under the band (the band is open at the bottom): a sheet at the feet's top
    cab.add(downSheet("LegFloor", roundRect(new THREE.Shape(), -W / 2 + pi - o, W / 2 - pi + o, pi - o, D - pi + o, r + o, r + o), K.footH));
    for (const sx of [-1, 1]) for (const xf of K.feetXf) cab.add(cyl("Foot", K.footR, K.footR, K.footH, footM, sx * K.feetX, K.footH / 2, xz(xf), 20));
  }

  // ── cabinet: painted steel, rounded vertical corners, from the plinth up to the seam with the top cover ──
  {
    const s = roundRect(new THREE.Shape(), -W / 2, W / 2, 0, D, K.cornerR, K.cornerR);
    cab.add(prism("Cabinet", s, () => K.plinthTop, (xf) => seam(xf) - 0.0015, bodyM, { caps: [] }));
    const gr = (y) => ringPts(-W / 2 + 0.002, W / 2 - 0.002, 0.002, D - 0.002, K.cornerR - 0.002, 5).map(([px, xf]) => [px, seam(xf) + y, xz(xf)]);
    const go = (y) => ringPts(-W / 2, W / 2, 0, D, K.cornerR, 5).map(([px, xf]) => [px, seam(xf) + y, xz(xf)]);
    cab.add(loft("SeamGroove", [go(-0.0015), gr(-0.0015), gr(0), go(0)], [grooveM]));
    // the side panels' relief (the G-shaped raised band, the rounded panel inside it and the handle pocket), a texture on each side
    const R = K.cornerR, d = D - 2 * R, h = K.sideH;
    for (const [sx, m] of [[-1, sideL], [1, sideR]]) {
      const g = flipV(new THREE.PlaneGeometry(d, h));
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, R / D + uv.getX(i) * (d / D));
      const p = mesh("SideDecal", g, m, sx * (W / 2 + 0.0006), K.plinthTop + 0.001 + h / 2, 0);
      p.rotation.y = sx * Math.PI / 2;
      cab.add(p);
    }
  }

  // ── top cover: from the seam up to the lid seat, its sides rounding in; flat on top round the lid's recess ──
  {
    const rings = [];
    for (let k = 0; k <= 6; k++) {
      const t = k / 6, x = hw(t);
      rings.push(ringPts(-x, x, 0, D, K.cornerR, 5).map(([px, xf]) => [px, seam(xf) + t * (seat(xf) - seam(xf)), xz(xf)]));
    }
    cab.add(loft("TopCoverWall", rings, [coverM]));
    const top = roundRect(new THREE.Shape(), -TOPW, TOPW, 0, K.housing0, K.cornerR, 0.001);
    top.holes.push(roundRect(new THREE.Path(), -K.well.x, K.well.x, K.well.f0, K.well.f1, K.well.r, K.well.r));
    cab.add(prism("TopCoverTop", top, (xf) => seat(xf) - 0.004, seat, coverM, { caps: ["top"], curve: 10 }));
    const ug = new THREE.ShapeGeometry(roundRect(new THREE.Shape(), -TOPW, TOPW, K.housing0, D, 0.001, K.cornerR), 10);
    ug.rotateX(-Math.PI / 2);
    const up = ug.attributes.position;
    for (let i = 0; i < up.count; i++) up.setY(i, seat(zF - up.getZ(i)));
    ug.computeVertexNormals();
    cab.add(mesh("TopCoverUnder", ug, coverM));
    // the grey rims beside the lid (top.jpg, three_quarter_*.jpg): the top cover rises round the lid's sides to the lid's top,
    // from the front corner back to the panel surround; each is a strip from the lid's edge out to the cover's top edge
    for (const sx of [-1, 1]) {
      const x0 = LW + K.rimGap, x1 = TOPW;
      const s = new THREE.Shape(), c = K.cornerR, Y0 = -zF, Y1 = K.housing0 + 0.001 - zF;
      if (sx > 0) { s.moveTo(x0, Y0); s.lineTo(x1 - c, Y0); s.absarc(x1 - c, Y0 + c, c, -Math.PI / 2, 0, false); s.lineTo(x1, Y1); s.lineTo(x0, Y1); s.lineTo(x0, Y0); }
      else { s.moveTo(-x0, Y0); s.lineTo(-x0, Y1); s.lineTo(-x1, Y1); s.lineTo(-x1, Y0 + c); s.absarc(-x1 + c, Y0 + c, c, Math.PI, 1.5 * Math.PI, false); s.lineTo(-x0, Y0); }
      cab.add(prism("TopRim", s, (xf) => seat(xf) - 0.003, (xf) => lidTop(xf) + K.rimProud, coverM, { curve: 4 }));
    }
  }

  // ── the well: a rounded-square bowl from the top cover down to the drum's ring; the drum and the Spa Wash impeller ──
  const dz = xz(K.drumXf);
  {
    const ringN = 40;
    const rim = ringPts(-K.well.x, K.well.x, K.well.f0, K.well.f1, K.well.r, 9);
    const byAngle = [];
    const cxf = K.drumXf;
    const rimAt = (a) => {
      const dx = Math.cos(a), df = Math.sin(a);
      let best = null, bt = 1e9;
      for (let i = 0; i < rim.length; i++) {
        const [x1, f1] = rim[i], [x2, f2] = rim[(i + 1) % rim.length];
        const ex = x2 - x1, ef = f2 - f1, px = x1, pf = f1 - cxf;
        const den = dx * ef - df * ex;
        if (Math.abs(den) < 1e-12) continue;
        const t = (px * ef - pf * ex) / den, s = (px * df - pf * dx) / den;
        if (t > 0 && s >= -1e-9 && s <= 1 + 1e-9 && t < bt) { bt = t; best = [t * dx, cxf + t * df]; }
      }
      return best;
    };
    for (let i = 0; i < ringN * 2; i++) byAngle.push(rimAt((i / (ringN * 2)) * Math.PI * 2));
    const rings = [byAngle.map(([x, xf], i) => {
      const a = (i / (ringN * 2)) * Math.PI * 2;
      return [x + 0.0015 * Math.cos(a), seat(xf) - 0.002, xz(xf + 0.0015 * Math.sin(a))];
    })];
    for (const t of [0, 0.12, 0.25, 0.38, 0.5, 0.62, 0.75, 0.88, 1]) {
      const s = 1 - Math.pow(1 - t, 1.8);
      rings.push(byAngle.map(([x, xf], i) => {
        const a = (i / (ringN * 2)) * Math.PI * 2;
        const cx = K.ringR * Math.cos(a), cf = cxf + K.ringR * Math.sin(a);
        return [lerp(x, cx, s), lerp(seat(xf) - 0.004, K.ringY, t), xz(lerp(xf, cf, s))];
      }));
    }
    cab.add(loft("Bowl", rings, [tubCover]));
    // the tub's balancing ring at the top of the drum: grey, rounded (top.jpg)
    const ring = new THREE.LatheGeometry([[K.ringR + 0.002, 0.0], [K.ringR - 0.004, 0.008], [K.ringR - 0.014, 0.006], [K.drumR, -0.012], [K.drumR, -0.03]].map(([r, y]) => new THREE.Vector2(r, y)), 72);
    cab.add(mesh("BalanceRing", ring, ringM, 0, K.ringY - 0.006, dz));
    cab.add(mesh("BowlLip", new THREE.CylinderGeometry(K.ringR + 0.0015, K.ringR + 0.0015, 0.011, 72, 1, true), tubCover, 0, K.ringY - 0.0015, dz));
    // the stainless drum, its Spa Wash pattern (fewer, smaller holes in short arcs) a texture, eight tiles round
    const g = new THREE.CylinderGeometry(K.drumR, K.drumR, K.drumDepth, 72, 1, true);
    const uv = g.attributes.uv;
    const uRep = 8, vRep = K.drumDepth / ((2 * Math.PI * K.drumR) / uRep);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uRep, 1 - uv.getY(i) * vRep);
    inward(g);
    const drumTop = K.ringY - 0.036, drumFloor = drumTop - K.drumDepth;
    cab.add(mesh("SteelDrum", g, drumM, 0, drumTop - K.drumDepth / 2, dz));
    const fl = new THREE.CircleGeometry(K.drumR + 0.003, 72); fl.rotateX(-Math.PI / 2);
    cab.add(mesh("DrumFloor", fl, floorM, 0, drumFloor, dz));
    // the Spa Wash impeller (top.jpg, lid_open.jpg): a grey dish rising to the centre (its ring of small holes a texture),
    // three broad flat vanes from the hub out to the rim, three dark ribbed scrub pads between them near the rim, and a
    // rounded triangle hub with a light rim
    const PR = K.impR;
    const dish = new THREE.LatheGeometry([[PR, 0.0], [PR - 0.012, 0.006], [0.1, 0.022], [0.04, 0.034], [0.0, 0.036]].map(([r, y]) => new THREE.Vector2(r, y)), 64);
    { const p = dish.attributes.position, u = dish.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0.5 + p.getX(i) / (2 * PR), 0.5 + p.getZ(i) / (2 * PR)); }
    cab.add(mesh("Impeller", dish, impM, 0, drumFloor + 0.002, dz));
    // the dish's height at radius r (the lathe profile above), so the vanes and pads stand on it
    const DP = [[PR, 0.0], [PR - 0.012, 0.006], [0.1, 0.022], [0.04, 0.034], [0.0, 0.036]];
    const dishH = (r) => { for (let k = 0; k < DP.length - 1; k++) { const [ra, ya] = DP[k], [rb, yb] = DP[k + 1]; if (r <= ra && r >= rb) return ya + (yb - ya) * (ra - r) / (ra - rb); } return r > PR ? 0 : 0.036; };
    const onDish = (g, lift) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + dishH(Math.hypot(p.getX(i), p.getZ(i))) - lift); g.computeVertexNormals(); return g; };
    const parts = [];
    for (let i = 0; i < 3; i++) {
      const a0 = (i * 2 * Math.PI) / 3 + K.vaneTurn;
      // a broad vane: from the hub to the rim, widening outward, swept a little, low and rounded (top.jpg: lighter grey blades)
      const s = new THREE.Shape(), pts = [];
      for (let k = 0; k <= 10; k++) { const t = k / 10, r = lerp(0.03, PR * 0.93, t), a = a0 + 0.22 * t * t, w = lerp(0.016, 0.05, Math.pow(t, 1.2)); pts.push([r, a, w]); }
      pts.forEach(([r, a, w], k) => { const x = r * Math.cos(a) - Math.sin(a) * w, y = r * Math.sin(a) + Math.cos(a) * w; k ? s.lineTo(x, y) : s.moveTo(x, y); });
      [...pts].reverse().forEach(([r, a, w]) => s.lineTo(r * Math.cos(a) + Math.sin(a) * w, r * Math.sin(a) - Math.cos(a) * w));
      const vg = new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelOffset: -0.006, bevelSegments: 2, curveSegments: 4 });
      vg.rotateX(-Math.PI / 2);
      parts.push(["v", onDish(vg, 0.004)]);
      // a scrub pad between two vanes near the rim (lid_open.jpg, top.jpg): a dark rounded diamond, its long axis across the
      // radius (turned a little), with a raised lighter diamond inside it
      const b = a0 + Math.PI / 3 + 0.08, pr = PR * 0.7;
      const diamond = (a, c, p = 1.6) => { const sh = new THREE.Shape(); for (let k = 0; k < 48; k++) { const t = (k / 48) * 2 * Math.PI, ct = Math.cos(t), st = Math.sin(t);
        const x = a * Math.sign(ct) * Math.pow(Math.abs(ct), p), y = c * Math.sign(st) * Math.pow(Math.abs(st), p); k ? sh.lineTo(x, y) : sh.moveTo(x, y); } sh.closePath(); return sh; };
      const pg = new THREE.ExtrudeGeometry(diamond(0.033, 0.021), { depth: 0.008, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelOffset: -0.003, bevelSegments: 1, curveSegments: 3 });
      pg.rotateX(-Math.PI / 2); pg.rotateY(b + Math.PI / 2 + 0.25); pg.translate(pr * Math.cos(b), 0, -pr * Math.sin(b));
      parts.push(["p", onDish(pg, 0.002)]);
      const ig = new THREE.ExtrudeGeometry(diamond(0.02, 0.0115), { depth: 0.0025, bevelEnabled: false, curveSegments: 3 });
      ig.rotateX(-Math.PI / 2); ig.rotateY(b + Math.PI / 2 + 0.25); ig.translate(pr * Math.cos(b), K.padInY ?? 0.0085, -pr * Math.sin(b));
      parts.push(["i", onDish(ig, 0.002)]);
    }
    const join = (list) => {
      const P = [], Nn = [];
      for (const v of list.map((g) => g.toNonIndexed())) { P.push(...v.attributes.position.array); Nn.push(...v.attributes.normal.array); }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(Nn, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array((P.length / 3) * 2).fill(0), 2));
      return mergeVertices(g, 1e-6);
    };
    cab.add(mesh("ImpellerVane", join(parts.filter(([k]) => k === "v").map(([, g]) => g)), vaneM, 0, drumFloor + 0.002, dz));
    cab.add(mesh("ScrubPad", join(parts.filter(([k]) => k === "p").map(([, g]) => g)), padM, 0, drumFloor + 0.002, dz));
    cab.add(mesh("PadInset", join(parts.filter(([k]) => k === "i").map(([, g]) => g)), padInM, 0, drumFloor + 0.002, dz));
    // the hub: a rounded triangle with a light rim
    const tri = new THREE.Shape(), tr = 0.032, tc = 0.012;
    for (let k = 0; k < 3; k++) {
      const a = K.vaneTurn + (k * 2 * Math.PI) / 3, cx = (tr - tc) * Math.cos(a), cy = (tr - tc) * Math.sin(a);
      tri.absarc(cx, cy, tc, a - Math.PI / 3, a + Math.PI / 3, false);
    }
    tri.closePath();
    const hub = new THREE.ExtrudeGeometry(tri, { depth: 0.016, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelOffset: -0.003, bevelSegments: 2, curveSegments: 6 });
    hub.rotateX(-Math.PI / 2);
    cab.add(mesh("ImpellerHub", hub, hubM, 0, drumFloor + 0.036, dz));
    const rimG = new THREE.ExtrudeGeometry(tri, { depth: 0.004, bevelEnabled: false, curveSegments: 6 });
    rimG.rotateX(-Math.PI / 2); rimG.scale(1.18, 1, 1.18);
    cab.add(mesh("HubRim", rimG, hubRimM, 0, drumFloor + 0.034, dz));
    // the hinges at the back of the well, under the lid's back edge (lid_open.jpg)
    for (const sx of [-1, 1]) cab.add(box("Hinge", 0.03, 0.026, 0.03, hingeM, sx * K.hingeX, seat(K.housing0) - 0.006, xz(K.housing0 - 0.012)));
  }

  // ── lid: hinged at its back edge; a tinted glass over a dark frame, the black lip and the chrome handle along the front ──
  const PIV = [lidTop(K.lid1), K.lid1];
  const lid = group("Lid", 0, PIV[0], xz(PIV[1]));
  {
    const off = (m) => { m.geometry.translate(0, -PIV[0], -xz(PIV[1])); return m; };
    const s = roundRect(new THREE.Shape(), -LW, LW, K.lid0, K.lid1, 0.016, 0.004);
    s.holes.push(roundRect(new THREE.Path(), -LW + K.lidBorder[1], LW - K.lidBorder[1], K.lid0 + K.lidBorder[0], K.lid1 - K.lidBorder[2], 0.02, 0.02));
    lid.add(off(prism("LidFrame", s, (xf) => seat(xf) + 0.0009, (xf) => lidTop(xf) - 0.0065, lidFrameM, { curve: 6 })));
    const gs = roundRect(new THREE.Shape(), -LW, LW, K.lid0, K.lid1, 0.016, 0.004);
    lid.add(off(prism("LidGlass", gs, (xf) => lidTop(xf) - 0.006, lidTop, glassM, { bev: 0.0015, curve: 6 })));
    // the black lip under the handle along the front
    const ls = roundRect(new THREE.Shape(), -LW + 0.006, LW - 0.006, K.lid0 - 0.004, K.lid0 + 0.012, 0.006, 0.002);
    lid.add(off(prism("LidLip", ls, (xf) => seat(xf) + 0.0035, (xf) => lidTop(xf) - 0.0125, lipM, { curve: 4 })));
    // the chrome handle: a bar along the front edge, its ends turning back round the front corners
    const y0 = (xf) => lidTop(xf) - 0.007;
    const e = K.lid0 - 0.001, X = LW - 0.004;
    const path = [[-X, y0(0.05), xz(0.05)], [-X, y0(0.025), xz(0.025)], [-X + 0.012, y0(e + 0.002), xz(e + 0.002)], [-0.12, y0(e), xz(e)], [0, y0(e), xz(e)],
      [0.12, y0(e), xz(e)], [X - 0.012, y0(e + 0.002), xz(e + 0.002)], [X, y0(0.025), xz(0.025)], [X, y0(0.05), xz(0.05)]];
    lid.add(off(ribbon("LidHandle", path, K.handleH, K.handleT, chrome)));
  }
  root.add(lid);

  // ── control panel: the grey housing behind the lid, its black glass on a slope a little steeper than the lid ──
  {
    const [f0, f1] = K.face;
    const prof = [[K.housing0, seat(K.housing0) + 0.001], [K.housing0, f0[1] - K.glassT], [f0[0], f0[1] - K.glassT], [f1[0], f1[1] - K.glassT], ...K.housingBack, [D, seat(D) + 0.001]];
    cab.add(sideSlab("PanelHousing", prof, 2 * TOPW, coverM));
    const dx = f1[0] - f0[0], dy = f1[1] - f0[1], len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
    // the glass: a slab on the housing's face, its back corners rounded as in top.jpg
    const gw = K.glassHW, gr = K.glassR;
    const gsh = new THREE.Shape();
    gsh.moveTo(-gw, 0); gsh.lineTo(gw, 0); gsh.lineTo(gw, len - gr); gsh.absarc(gw - gr, len - gr, gr, 0, Math.PI / 2, false);
    gsh.lineTo(-gw + gr, len); gsh.absarc(-gw + gr, len - gr, gr, Math.PI / 2, Math.PI, false); gsh.lineTo(-gw, 0);
    const gg = new THREE.ExtrudeGeometry(gsh, { depth: K.glassT, bevelEnabled: true, bevelSize: 0.001, bevelThickness: 0.001, bevelOffset: -0.001, bevelSegments: 1, curveSegments: 10 });
    // the glass group: local x across, y up the face from its lower edge, z out of the face
    const gp = group("PanelGlassPlane", 0, f0[1] - K.glassT, xz(f0[0]));
    gp.rotation.x = ang - Math.PI / 2;
    gp.add(mesh("PanelGlass", gg, panelGlassM));
    // the print over the glass, 1 mm proud of its top (the glass's bevel puts that at glassT + 1 mm), inset K.printInset from
    // its sides and back so its corners stay inside the glass's rounded back corners; its picture is the glass itself (the
    // rectified panel of top.jpg, redrawn)
    const pw = 2 * (gw - K.printInset), pl = len - K.printInset;
    const face = mesh("PanelFace", flipV(new THREE.PlaneGeometry(pw, pl)), panelM, 0, pl / 2, K.glassT + 0.002);
    gp.add(face);
    cab.add(gp);
    // the two small blocks on the housing's back edge (top.jpg, lid_open.jpg)
    for (const sx of [-1, 1]) cab.add(box("BackNub", 0.02, 0.008, 0.02, coverM, sx * K.nubX, H - 0.004, xz(D - 0.012)));
  }
  if (K.stretchY && K.stretchY !== 1) stretchY(root, K.stretchY);
  return root;
}

// a uniform stretch of the whole model's heights by f, baked into each mesh's vertices and each node's position (rotations
// kept, so the lid still turns about its own hinge): for a model of this body whose maker publishes a height a few mm
// different (the 31631: 101.5 cm against the 31692's 101 cm, the photos showing one body)
function stretchY(root, f) {
  root.updateMatrixWorld(true);
  const nodes = [];
  root.traverse((o) => { if (o !== root) nodes.push([o, o.matrixWorld.clone()]); });
  for (const [o, Mw] of nodes) {   // parents come before their children in traverse order
    const p = new THREE.Vector3().setFromMatrixPosition(Mw);
    p.y *= f;
    o.parent.updateMatrixWorld(true);
    o.position.copy(o.parent.worldToLocal(p));
    o.updateMatrixWorld(true);
    if (o.isMesh) {
      const inv = o.matrixWorld.clone().invert(), pos = o.geometry.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(Mw); v.y *= f; v.applyMatrix4(inv); pos.setXYZ(i, v.x, v.y, v.z); }
      pos.needsUpdate = true;
      const nor = o.geometry.attributes.normal;   // normals: by the inverse stretch, in world space (the rotations are unscaled)
      if (nor) for (let i = 0; i < nor.count; i++) { v.fromBufferAttribute(nor, i).transformDirection(Mw); v.y /= f; v.normalize().transformDirection(inv); nor.setXYZ(i, v.x, v.y, v.z); }
      if (nor) nor.needsUpdate = true;
      o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere();
    }
  }
}

// ── the 31692's measurements (metres). VERIFIED: W, H, D. Everything else ESTIMATED off Whirlpool's photos (NOTES.md). ──
const KBASE = {
  rootName: "Whirlpool31692",
  W: 0.54, H: 1.01, D: 0.58,
  bodyHex: 0x3c3c3e, plinthHex: 0x38383b, innerHex: 0x303235, frameHex: 0x1d1e20, panelHex: 0x222325, ringHex: 0x8a8d91,
  lidOpacity: 0.86,                // top.jpg: the drum and impeller show through the shut lid, darkened
  footR: 0.016, footH: 0.003, feetX: 0.24, feetXf: [0.03, 0.55],
  plinthTop: 0.052, notchTop: 0.015, notch: 0.206,
  cornerR: 0.012,
  seam: [0.747, 0.817],
  seat0: 0.814, lidSlope: 0.275, lidThick: 0.02, shoulder: 0.016,
  lidHW: 0.2465, rimGap: 0.001, rimProud: 0.001,
  lid0: 0.012, lid1: 0.433, lidBorder: [0.04, 0.024, 0.03],
  handleH: 0.014, handleT: 0.012,
  housing0: 0.433,
  face: [[0.436, 0.9548], [0.562, 1.0045]], glassT: 0.003, glassHW: 0.239, glassR: 0.018, printInset: 0.006,
  housingBack: [[0.57, 1.01], [0.577, 1.007], [0.58, 0.998]],
  nubX: 0.157,
  well: { x: 0.226, f0: 0.04, f1: 0.42, r: 0.085 },
  drumXf: 0.235, ringR: 0.203, ringY: 0.765, drumR: 0.198, drumDepth: 0.42, impR: 0.17, vaneTurn: 0.5,
  vaneHex: 0x8c8f93, padHex: 0x3a3c3f, padInHex: 0x55585c, hubHex: 0x707276,
  hingeX: 0.2,
  sideH: 0.694,
};

export const K31683 = {
  ...KBASE,
  rootName: "Whirlpool31683",
  W: 0.54, H: 0.976, D: 0.55,
  bodyHex: 0x4a4a4c, plinthHex: 0x3a3a3c, innerHex: 0x6a6d72, frameHex: 0x2a2b2d, panelHex: 0x050506, ringHex: 0xc4c6c9,
  lidOpacity: 0.3,
  footR: 0.016, footH: 0.003, feetX: 0.24, feetXf: [0.03, 0.52],
  plinthTop: 0.027, notchTop: 0.011, notch: 0.194,
  cornerR: 0.012,
  seam: [0.735, 0.805],
  seat0: 0.75, lidSlope: 0.34, arcLen: 0.41, arcLin: 0.6, lidThick: 0.02, shoulder: 0.036,
  lidHW: 0.218, rimGap: 0.001, rimProud: 0.001,
  lid0: 0.012, lid1: 0.41, lidBorder: [0.03, 0.02, 0.012],
  handleH: 0.012, handleT: 0.01,
  housing0: 0.41,
  face: [[0.416, 0.912], [0.51, 0.9705]], glassT: 0.003, glassHW: 0.2263, glassR: 0.02, printInset: 0.006,
  housingBack: [[0.535, 0.976], [0.543, 0.973], [0.55, 0.965]],
  nubX: 0.175,
  well: { x: 0.21, f0: 0.025, f1: 0.395, r: 0.09 },
  drumXf: 0.24, ringR: 0.195, ringY: 0.72, drumR: 0.19, drumDepth: 0.42, impR: 0.165, vaneTurn: 0.5,
  vaneHex: 0xc6c7ca, padHex: 0x37373a, padInHex: 0x4c4c50, hubHex: 0xd2d3d6,
  hingeX: 0.2,
  sideH: 0.69,
};

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
await buildAndExport(PRODUCTS, TEX, OUT, "whirlpool-31683", "whirlpool_31683", K31683);

export async function buildAndExport(PRODUCTS, TEX, OUT, ID, SLUG, K) {
  const T = `${TEX}/${SLUG}`;
  const root = buildWhitemagic(K);
  // the panel's print at 12 px per mm: two halves (each under the 4096 px a phone loads) laid over the panel face
  const printTex = uvDecals(root.getObjectByName("PanelFace"), `${T}/decals.json`, (n) => mat(n, 0xffffff, { rough: 0.38 }), { cell: [0.05, 0.05] });
  const parts = productParts(PRODUCTS, ID);
  const clips = stateClips(root, parts);
  saveZones(PRODUCTS, ID, root, parts);
  await exportGLB(root, clips, OUT, {
    SideL: `${T}/side.jpg`, SideR: `${T}/side.jpg`, PanelFace: `${T}/panel.jpg`,
    SteelDrum: `${T}/drum.jpg`, Impeller: `${T}/impeller.jpg`, ...printTex,
  }, { dir: `${TEX}/grain`, materials: {
    // Grain (BENCHMARK.md section 10): the Stainwash Pro's Grey / Midnight Grey is a paint (no hairline in any photo): the
    // cabinet, its sides and the top cover the soft peel; the moulded plinth and the lid's frame the strong peel; nothing on
    // the glass, the panel print or the label.
    Body: { type: "peel_soft" }, SideL: { type: "peel_soft" }, SideR: { type: "peel_soft" }, TopCover: { type: "peel_soft" },
    Plinth: { type: "peel_strong" }, LidFrame: { type: "peel_strong" },
  } });
}
