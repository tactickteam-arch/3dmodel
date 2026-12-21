"""Textures for the Whirlpool 73638 product: Icemagic Powercool 192 L 5 star inverter single door with the base drawer, in
Radiant Steel (73638, the master's), Wine Blossom (73640) and Purple Blossom (73796). One body (Whirlpool's 73640 and 73796
pages: 54.3 x 136 x 62 cm, label DAS19256ITIMC).

Writes pipeline/tex/whirlpool_73638/:
  door_<finish>.jpg   the door's face between its caps (535 x 1159 mm at 2 px per mm). The Blossom fronts are Whirlpool's own
                      1200 px photos of 73640 and 73796 with the handle pocket, lock and mark painted out (built in 3D / as
                      decals). Radiant Steel has no photo of this door: its brushed film is drawn with the Intellifresh code's
                      brushing (tex_whirlpool_22439.brushed), its tone and light bands read off Whirlpool's own Radiant Steel
                      front of the 192 L Vitamagic Pro (73694). ESTIMATED.
  colours.json        each finish's sides, stand, caps and pocket moulding: sampled off the Blossoms' own photos; Radiant Steel's
                      are the Imperial Steel sibling's (tex_whirlpool_73598) scaled by Radiant's door tone against Imperial's.
                      ESTIMATED. The aspects of the shared marks and prints are the 73598's (same door, same prints).
usage: python3 -I pipeline/scripts/tex_whirlpool_73638.py
Sources: pipeline/sources/photos/whirlpool_73638/. Sizes and how measured: private/research/whirlpool_73638/NOTES.md.
"""
import json
import os
import site
import sys

sys.path.append(site.getusersitepackages())
import cv2
import numpy as np
from PIL import Image

import tex_whirlpool_22439 as T39

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(HERE, "..", ".."))
SRC = os.path.join(SITE, "pipeline/sources/photos/whirlpool_73638")
OUT = os.path.join(SITE, "pipeline/tex/whirlpool_73638")
S98 = os.path.join(SITE, "pipeline/sources/photos/whirlpool_73598")
T98 = os.path.join(SITE, "pipeline/tex/whirlpool_73598")
T39.SRC = SRC
PX_MM = 2.0
DOOR_MM = (535, 1159)           # face 171-1330 mm (the caps 30 mm at the top and 11 mm at the bottom, as the 184 L's)

# Blossom fronts (1200 px: body columns 416-784 = 543 mm, rows 126-1066 = 1360 mm). The face box is between the caps (the top
# cap 30 mm = 21 px, the bottom cap's top at 171 mm above the floor); pocket, lock and mark boxes are the 73598's door
# features at the same millimetres from the door's top/left (they match on the 73640 front, NOTES.md)
FRONTS = {
    "wine_blossom": dict(file="wine_front.jpg", box=(416, 147, 784, 949), pocket=(440, 205, 528, 445), lock=(440, 424, 474, 462), logo=(568, 230, 640, 270), shade=0.84),
    "purple_blossom": dict(file="purple_front.jpg", box=(416, 147, 784, 949), pocket=(440, 205, 528, 445), lock=(440, 424, 474, 462), logo=(568, 230, 640, 270), shade=0.84),
}
PATCHES = {
    "wine_blossom": dict(side=("wine_right.jpg", (710, 300, 800, 800)), stand=("wine_front.jpg", (460, 985, 740, 1030)),
                         cap=("wine_front.jpg", (460, 133, 740, 144)), capB=("wine_front.jpg", (460, 931, 740, 940)), pocket=("wine_front.jpg", (509, 270, 513, 395))),
    "purple_blossom": dict(side=("purple_right.jpg", (710, 300, 800, 800)), stand=("purple_front.jpg", (460, 985, 740, 1030)),
                           cap=("purple_front.jpg", (460, 133, 740, 144)), capB=("purple_front.jpg", (460, 931, 740, 940)), pocket=("purple_front.jpg", (509, 270, 513, 395))),
}


def load(name, d=SRC):
    return np.asarray(Image.open(os.path.join(d, name)).convert("RGB"))


def patch(name, x0, y0, x1, y1):
    a = load(name)[y0:y1, x0:x1].reshape(-1, 3)
    return [int(v) for v in np.median(a, 0)]


def door(slug, f):
    a = load(f["file"]).copy()
    mask = np.zeros(a.shape[:2], np.uint8)
    for k in ("pocket", "lock", "logo"):
        x0, y0, x1, y1 = f[k]
        mask[y0:y1, x0:x1] = 255
    clean = cv2.cvtColor(cv2.inpaint(cv2.cvtColor(a, cv2.COLOR_RGB2BGR), mask, 6, cv2.INPAINT_TELEA), cv2.COLOR_BGR2RGB)
    x0, y0, x1, y1 = f["box"]
    d = clean[y0:y1, x0:x1].astype(np.float32) * f["shade"]
    out = Image.fromarray(d.clip(0, 255).astype(np.uint8)).resize((int(DOOR_MM[0] * PX_MM), int(DOOR_MM[1] * PX_MM)), Image.LANCZOS)
    out.save(os.path.join(OUT, f"door_{slug}.jpg"), quality=86, optimize=True)
    return out


def radiant():
    """Radiant Steel's door: the brushed film at the tone of Whirlpool's Radiant Steel front (73694, 1200 px: face rows
    300-800, columns 450-750), the same brushing as the Intellifresh steels"""
    a = load("radiant_front.jpg")[300:800, 450:750].reshape(-1, 3).astype(np.float32)
    mean = a.mean(0)
    lum = float(mean.mean())
    c = dict(photo="radiant_front.jpg", x=(430, 770), rows=[(300, 800)], base=lum * 0.855, fine=1.0, streak=40, iso=0.0)
    g = np.asarray(T39.brushed(int(DOOR_MM[0] * PX_MM), int(DOOR_MM[1] * PX_MM), 20261220, 1.0, c)).astype(np.float32)
    # brushed() lays 1 px per mm; here 2 px per mm is wanted, so draw at 1 and enlarge
    img = T39.brushed(DOOR_MM[0], DOOR_MM[1], 20261220, 1.0, c)
    img = img.resize((int(DOOR_MM[0] * PX_MM), int(DOOR_MM[1] * PX_MM)), Image.BICUBIC)
    tint = mean / lum
    arr = (np.asarray(img).astype(np.float32) * tint[None, None, :]).clip(0, 255).astype(np.uint8)
    Image.fromarray(arr).save(os.path.join(OUT, "door_radiant_steel.jpg"), quality=86, optimize=True)
    return lum, mean


def main():
    os.makedirs(OUT, exist_ok=True)
    for slug, f in FRONTS.items():
        door(slug, f)
    lum, mean = radiant()
    C98 = json.load(open(os.path.join(T98, "colours.json")))
    imp = a = load("steel_front.jpg", S98)
    imp_lum = float(imp[395:3219, 236:1597][::8, ::8].reshape(-1, 3).mean())
    k = lum / imp_lum
    print("radiant door tone", round(lum, 1), "imperial", round(imp_lum, 1), "ratio", round(k, 3))
    fin = {s: {kk: patch(fn, *box) for kk, (fn, box) in ps.items()} for s, ps in PATCHES.items()}
    fin["radiant_steel"] = {kk: [min(255, int(round(v * k))) for v in vv] for kk, vv in C98["finishes"]["imperial_steel"].items()}
    out = {"finishes": {"radiant_steel": fin["radiant_steel"], "wine_blossom": fin["wine_blossom"], "purple_blossom": fin["purple_blossom"]},
           "logo_aspect": C98["logo_aspect"], "badge_aspect": C98["badge_aspect"], "prints": C98["prints"]}
    json.dump(out, open(os.path.join(OUT, "colours.json"), "w"), indent=1)
    print(json.dumps(out["finishes"]))


if __name__ == "__main__":
    main()
