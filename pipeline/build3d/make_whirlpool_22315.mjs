// Whirlpool 22315: Neofresh 235 L 2 star frost-free double door, Titan Steel (energy label model NDT23527FT1NCTE,
// 2026-28). The same cabinet, inside and label as the glass-finish Neofresh 235 L (make_whirlpool_22329.mjs, which
// builds both); this one has steel doors, the black glass badge at the top of the freezer door and the side pocket
// handles. Built to Whirlpool India's published size, 564 W x 1587 H x 655 D mm, and to Whirlpool's photos of this code
// and of Athena Steel (22316, the same product page): the straight fronts (the doors, the badge, the fridge door's silver
// strip, the feet) and the 3/4 views (the dark grey sides, the steel round the doors' edges, the pocket handles).
// Heights are read off the fronts as a fraction of the body's height laid on the published 1587 mm; the badge keeps its
// true size, read across (NOTES.md). The inside is the glass model's (Whirlpool's open photos of this body show the same
// layout); the doors' 120 degrees are ESTIMATED.
// usage: node make_whirlpool_22315.mjs <entry .json, never products.json> <tex dir> <out.glb>
import { buildNeofresh } from "./make_whirlpool_22329.mjs";

// ── the two colours Whirlpool sells this steel body in on its page (catalogue API, Dec 2026), Titan Steel (the item
// master's code) first. Each colour's doors are its own brushed steel (tex_whirlpool_22315.py); the steel wraps round the
// doors' sides (3/4 views: Titan's edge strip bright, Athena's by the doors' ratio, 131 / 180); the sides are dark grey
// paint, read on the 3/4 views (Titan 28-77 from back to front on the left, 37-89 on the right; Athena 34-76 and 33-64).
// Athena Steel's fine mottle runs both ways, so the soft hairline ──
const STEEL_22315 = {
  id: "whirlpool-22315", tex: "whirlpool_22315", printTex: "whirlpool_22329", root: "Whirlpool22315", D: 0.655,
  door: { kind: "steel", metal: 0.38, rough: 0.5 },
  doors: { yFreezer: 1.073, frTop: 1.058 },            // freezer door 1073-1587 mm, fridge door 32-1058 mm (both fronts)
  badge: [0.091, 0.231],                               // 91 x 231 mm from the freezer door's top (front, read across)
  // the pocket handles' slots in the doors' left edges (Titan's left 3/4 view, as shares of each door's height)
  pockets: { freezer: [1.094, 1.289], fridge: [0.776, 0.973] },
  finishes: [
    { name: "Titan Steel", sfx: "ts", side: 0x393a3c, edge: 0xa4a6aa, grain: "hairline" },
    { name: "Athena Steel", sfx: "as", side: 0x343537, edge: 0x77797c, grain: "hairline_soft" },
  ],
};

await buildNeofresh(STEEL_22315, ...process.argv.slice(2));
