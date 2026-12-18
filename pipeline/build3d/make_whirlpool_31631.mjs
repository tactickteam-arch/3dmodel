// Whirlpool Stainwash Pro H 7.5 kg 5 star fully automatic top-load washing machine with in-built heater, model code 31631, Grey.
// The Stainwash Pro body of make_whirlpool_31692.mjs: Whirlpool's own gallery for 31631 (five 3072 px renders: front,
// both three-quarters, straight down and lid open from above) shows the same cabinet, top cover, lid, panel glass and Spa Wash
// impeller as the 31692's, its front proportions within 0.6% of the 31692's (height over body width 1.862 against 1.873).
// What differs: the size Whirlpool publishes for it, 540 W x 1015 H x 580 D mm (Whirlpool India's product page for 31631;
// Sangeetha's listing 21188 gives 101 x 54 x 58 cm), built by stretching the heights by 1015/1010; its Grey, a shade darker
// than the 31692's (frame 1's front reads 49-52 against the 31692's 58); and its panel print with the Hot Wash key and its
// Warm, Hot and Allergen Free lights (tex_whirlpool_31631.py). Notes in private/research/whirlpool_31631/NOTES.md.
// usage: node make_whirlpool_31631.mjs <entry.json> <tex dir> <out.glb>
import { K31692, buildAndExport } from "./make_whirlpool_31692.mjs";

export const K31631 = {
  ...K31692,
  rootName: "Whirlpool31631",
  bodyHex: 0x343537, plinthHex: 0x303133,
  stretchY: 1.015 / 1.01,
  padInY: 0.0095,     // the scrub pads' insets 1 mm proud of the pads (stretched, their tops no longer meet in one plane for the GLB's defight)
};

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
await buildAndExport(PRODUCTS, TEX, OUT, "whirlpool-31631", "whirlpool_31631", K31631);
