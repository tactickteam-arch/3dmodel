// IFB IFBFF-315AIBST: Eco-Cool 265 L (gross 285 L) 1 star frost-free double door with 10-in-1 Convertible, Grey Hairline,
// 594 W x 1652 H x 670 D mm (IFB's page). Everything is in ifb_ff_lib.mjs; these are this size's numbers, read off IFB's
// open-door photo of this code (private/research/ifb_ff315/NOTES.md). Inside heights ESTIMATED. The trays slide 0.20 m (22 Dec 2026): the bottom
// bin overlaps the crisper in height, so a longer pull sweeps the crisper through the door's hinge-side bin ends.
// usage: node make_ifb_ff315.mjs <entry .json, never products.json> <tex dir> <out.glb>
import { build } from "./ifb_ff_lib.mjs";

const FD = [
  { f: 0.923, h: 0.09, d: 0.085, x0: 0.02, x1: 0.49, cover: true },                     // dairy zone with its flap (hinge side)
  { f: 0.923, h: 0.055, d: 0.0852, x0: 0.49, x1: 0.99, eggs: true },                      // multi-use half bin with the egg tray
  { f: 0.778, h: 0.055, d: 0.0854, x0: 0.5, x1: 0.98 },                                  // half bin (free side)
  { f: 0.688, h: 0.055, d: 0.0856, x0: 0.02, x1: 0.49 },                                 // half bin (hinge side)
  { f: 0.385, h: 0.12, d: 0.1, x0: 0.02, x1: 0.98, print: "xlbottle", pw: 0.112 },       // XL bottle bin
  { f: 0.065, h: 0.098, d: 0.09, x0: 0.02, x1: 0.98 },                                   // bottom bin
];
await build({
  id: "ifb-ifbff-315aibst", node: "IfbFf315", H: 1.652, D: 0.670,
  shelves: [0.951, 0.790, 0.656], stockShelves: [0, 1, 2], coverTop: 0.395, crisperBottom: 0.109,
  surroundY: 0.892, deodY: 0.573, healthyY: 0.218, logoY: 128.3, fzPrint: "fz_tru", lock: true,
  bins: { FridgeDoor: FD, FreezerDoor: [{ f: 0.05, h: 0.074, d: 0.075 }, { f: 0.28, h: 0.086, d: 0.075 }] },
  stockBins: { egg: 1, jar: 2, bottle: 4, can: 5 },
  drops: [["Shelf1Stock", "Tiffin"], ["Shelf1Stock", "IdBatterPouch1"], ["Shelf3Stock", "Orange", [1, 2]], ["Shelf3Stock", "Apple", [4]],
          ["FridgeDoor", "SakthiSambar"], ["FridgeDoor", "NandiniGhee"], ["FreezerStock", "FreshoGreenPeas"]],
  finishes: [{ name: "Grey Hairline", model: "315", edge: 0x8e8f92, side: 0x7d7d7d, top: 0x5f6063, rough: 0.5 }],
});
