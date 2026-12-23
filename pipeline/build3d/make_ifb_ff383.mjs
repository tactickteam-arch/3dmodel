// IFB IFBFF-383AIBST: Eco-Cool 331 L (gross 353 L) 1 star frost-free double door with 10-in-1 Convertible, Grey Hairline,
// 594 W x 1780 H x 730 D mm (IFB's page). Everything is in ifb_ff_lib.mjs; these are this size's numbers, read off IFB's
// open-door photo of this code (private/research/ifb_ff383/NOTES.md). Inside heights ESTIMATED.
// usage: node make_ifb_ff383.mjs <entry .json, never products.json> <tex dir> <out.glb>
import { build } from "./ifb_ff_lib.mjs";

const FD = [
  { f: 1.059, h: 0.09, d: 0.085, x0: 0.02, x1: 0.49, cover: true },                     // dairy zone with its flap (hinge side)
  { f: 1.059, h: 0.055, d: 0.0852, x0: 0.49, x1: 0.99, eggs: true },                      // multi-use half bin with the egg tray
  { f: 0.785, h: 0.06, d: 0.0854, x0: 0.02, x1: 0.98 },                                  // shallow full bin
  { f: 0.66, h: 0.06, d: 0.0856, x0: 0.02, x1: 0.49, print: "utility", pw: 0.062 },      // utility bin (hinge side)
  { f: 0.354, h: 0.12, d: 0.1, x0: 0.02, x1: 0.98, print: "xlbottle", pw: 0.112 },       // XL bottle bin
  { f: 0.041, h: 0.098, d: 0.09, x0: 0.02, x1: 0.98 },                                   // bottom bin
];
await build({
  id: "ifb-ifbff-383aibst", node: "IfbFf383", H: 1.780, D: 0.730,
  shelves: [1.081, 0.921, 0.775, 0.585], stockShelves: [0, 1, 2], coverTop: 0.435, crisperBottom: 0.111,
  surroundY: 1.016, deodY: 0.700, healthyY: 0.218, logoY: 124.75, fzPrint: "fz_conv", lock: false,
  bins: { FridgeDoor: FD, FreezerDoor: [{ f: 0.05, h: 0.074, d: 0.075 }, { f: 0.28, h: 0.086, d: 0.075 }] },
  stockBins: { egg: 1, jar: 2, bottle: 4, can: 5 },
  drops: [["Shelf1Stock", "Tiffin"], ["Shelf1Stock", "IdBatterPouch1"]],
  finishes: [{ name: "Grey Hairline", model: "383", edge: 0x8e8f92, side: 0x7d7d7d, top: 0x5f6063, rough: 0.5 }],
});
