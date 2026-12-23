// IFB IFBFF-291BIBCT (Coral Joy Blue, a flower print under glass) and the same body in IFBFF-291BIBS (Grey Hairline): Eco-Cool
// 241 L (gross 260 L) 2 star frost-free double door, 594 W x 1544 H x 670 D mm (IFB's pages). Everything is in ifb_ff_lib.mjs;
// these are this size's numbers, read off IFB's open-door photos of these codes (private/research/ifb_ff291/NOTES.md).
// Inside heights ESTIMATED. 22 Dec 2026: the dairy / multi-use bins 10 mm higher (clear of the Slide 'N' Store shelf's front trim) and the XL bottle bin
// 10 mm higher (floor over the crisper's top edge) and the utility half bin 10 mm higher (the 311 mm bottles keep their clearance under it), all still within what the open-door photo allows; the trays slide 0.20 m (the bottom bin
// and the crisper overlap in height, so a longer pull sweeps the crisper through the door's hinge-side bin ends).
// usage: node make_ifb_ff291.mjs <entry .json, never products.json> <tex dir> <out.glb>
import { build } from "./ifb_ff_lib.mjs";

const FD = [
  { f: 0.826, h: 0.09, d: 0.085, x0: 0.02, x1: 0.49, cover: true },                     // dairy zone with its flap (hinge side)
  { f: 0.821, h: 0.055, d: 0.0852, x0: 0.49, x1: 0.99, eggs: true },                      // multi-use half bin with the egg tray
  { f: 0.705, h: 0.055, d: 0.0854, x0: 0.5, x1: 0.98 },                                  // utility half bin (free side)
  { f: 0.372, h: 0.12, d: 0.1, x0: 0.02, x1: 0.98, print: "xlbottle", pw: 0.112 },       // XL bottle bin
  { f: 0.043, h: 0.098, d: 0.09, x0: 0.02, x1: 0.98 },                                   // bottom bin
];
await build({
  id: "ifb-ifbff-291bibct", node: "IfbFf291", H: 1.544, D: 0.670,
  shelves: [0.845, 0.661, 0.515], stockShelves: [0, 1, 2], coverTop: 0.408, crisperBottom: 0.108,
  surroundY: 0.787, deodY: 0.480, healthyY: 0.218, logoY: 120.5, fzPrint: "fz_smart", lock: true,
  bins: { FridgeDoor: FD, FreezerDoor: [{ f: 0.05, h: 0.074, d: 0.075 }, { f: 0.28, h: 0.086, d: 0.075 }] },
  stockBins: { egg: 1, jar: 2, bottle: 3, can: 4 },
  drops: [["Shelf1Stock", "Tiffin"], ["Shelf1Stock", "IdBatterPouch1"], ["Shelf3Stock", "Orange", [1, 2]], ["Shelf3Stock", "Apple", [4]],
          ["FridgeDoor", "SakthiSambar"], ["FridgeDoor", "NandiniGhee"]],
  finishes: [
    { name: "Coral Joy Blue", model: "291c", glass: true, edge: 0x20263a, side: 0x323232, top: 0x2b2c2f, rough: 0.4, coat: [0.3, 0.3] },
    { name: "Grey Hairline", model: "291s", edge: 0x8e8f92, side: 0x7d7d7d, top: 0x5f6063, rough: 0.5 },
  ],
});
