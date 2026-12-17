// Whirlpool 360 Bloomwash Pro 8 kg 5 star top-load washing machine with in-built heater, model code 31670, Graphite.
// Built to Whirlpool's size, 540 W x 1025 H x 580 D mm (Whirlpool India's product page for 31670 and Sangeetha's listing 22318),
// with the 8.5 kg 31671's builder (buildBloomwash in make_whirlpool_31671.mjs): Whirlpool gives the two the same size, and its
// photos of the 31670 show the same body (the G-shaped side moulding and its pocket, the edge-to-edge glass lid with its chrome
// edge, the sloped black panel with the same print, "8.0 kg" for "8.5 kg"), so the 31671's measured profile is used, checked
// against this model's own photos (private/research/whirlpool_31670/NOTES.md):
//   front.jpg, three_quarter_*.jpg   the cabinet, the seam, the lid's chrome edge, the moulding (the pocket has a bright trim)
//   top_closed.jpg                   the control panel, word for word the 31671's
//   lid_open_top.jpg                 the well, the drum and the impeller: grey dish, black vanes and hub
// Whirlpool shows no rear photo of the 31670, so its back is left plain: no cord, inlet or drain hose are drawn (NOTES.md).
// Its own energy label goes on with add_label.mjs (pipeline/entries/whirlpool-31670.label.json), not as a plane here.
// usage: node make_whirlpool_31670.mjs <entry.json> <tex dir> <out.glb>
import { mat, stateClips, exportGLB, productParts, saveZones } from "./lib.mjs";
import { buildBloomwash, K31671 } from "./make_whirlpool_31671.mjs";
import { uvDecals } from "./decal_curved.mjs";

// ── the 31670's measurements (metres). VERIFIED: W, H, D (Whirlpool 54 / 102.5 / 58 cm). The profile is the 31671's (same body). ──
export const K31670 = {
  ...K31671,
  rootName: "Whirlpool31670",
  // Graphite: neutral dark grey in every Whirlpool photo of the 31670 (sRGB 43-64 under studio light), as the 31688's Graphite;
  // plinth and well a shade darker
  bodyHex: 0x363638, plinthHex: 0x2a2a2c, innerHex: 0x2b2c2e,
  vaneHex: 0x1c1d1f, hubHex: 0x1c1d1f,   // lid_open_top.jpg: black vanes and hub (median 5-22)
  label: null,                           // the label is added by add_label.mjs
  back: false,                           // no rear photo: no back texture, cord, inlet or hose
};

if (import.meta.url === `file://${process.argv[1]}`) {
  const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
  const ID = "whirlpool-31670";
  const T = `${TEX}/whirlpool_31670`;
  const root = buildBloomwash(K31670);
  // the panel's print at 12 px per mm for a close look: two halves (each under the 4096 px a phone loads) laid over the
  // panel face, the same drawing as panel.jpg (tex_whirlpool_31670.py), the face's satin finish
  const printTex = uvDecals(root.getObjectByName("PanelFace"), `${T}/decals.json`, (n) => mat(n, 0xffffff, { rough: 0.38 }), { cell: [0.05, 0.05] });
  const parts = productParts(PRODUCTS, ID);
  const clips = stateClips(root, parts);
  saveZones(PRODUCTS, ID, root, parts);
  await exportGLB(root, clips, OUT, {
    SideL: `${T}/side.jpg`, SideR: `${T}/side.jpg`, PanelFace: `${T}/panel.jpg`,
    SteelDrum: `${T}/drum.jpg`, Impeller: `${T}/impeller.jpg`, ...printTex,
  }, { dir: `${TEX}/grain`, materials: {
    // Grain (BENCHMARK.md section 10). Whirlpool names the finish Graphite, a paint colour (no hairline in any of its photos):
    // the cabinet, its sides and the top cover get the soft peel; the moulded plinth and the lid's inner frame the strong peel;
    // nothing on the glass lid, the panel glass or the label.
    Body: { type: "peel_soft" }, SideL: { type: "peel_soft" }, SideR: { type: "peel_soft" }, TopCover: { type: "peel_soft" },
    Plinth: { type: "peel_strong" }, LidFrame: { type: "peel_strong" },
  } });
}
