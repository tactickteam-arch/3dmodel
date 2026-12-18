// Whirlpool Stainwash Pro Plus H 8.5 kg 5 star fully automatic top-load washing machine with in-built heater, model code
// 31639, Midnight Grey. The Stainwash Pro body of make_whirlpool_31692.mjs: Whirlpool's own gallery for 31639 (five 1200 px
// renders: front, both three-quarters, straight down and lid open from above) shows the same cabinet, side moulding, top
// cover, lid, panel glass and Spa Wash impeller as the 31692's and 31631's, and Whirlpool publishes the 31692's size for it,
// 540 W x 1010 H x 580 D mm (Whirlpool India's product page for 31639; Sangeetha's listing 21189 gives 101 x 54 x 58 cm).
// What differs: its Midnight Grey (the shipped 31671's, as Whirlpool's own 31639 renders disagree: front dark, 3/4s light) and its panel print
// (tex_whirlpool_31639.py: the 31631's print with this model's bottom row, ActiveMix, 8.5 Kg and the PRO PLUS badge).
// Whirlpool's soft-close lid closes slowly; the model's lid turns as the family's (open and shut).
// Notes in private/research/whirlpool_31639/NOTES.md.
// usage: node make_whirlpool_31639.mjs <entry.json> <tex dir> <out.glb>
import { K31692, buildAndExport } from "./make_whirlpool_31692.mjs";

export const K31639 = {
  ...K31692,
  rootName: "Whirlpool31639",
  bodyHex: 0x464d56, plinthHex: 0x41474f,     // the 31671's Midnight Grey (see tex_whirlpool_31639.py)
};

const [PRODUCTS, TEX, OUT] = process.argv.slice(2);
await buildAndExport(PRODUCTS, TEX, OUT, "whirlpool-31639", "whirlpool_31639", K31639);
