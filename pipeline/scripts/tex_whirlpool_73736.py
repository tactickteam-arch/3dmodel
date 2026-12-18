"""Textures for the Whirlpool 73736 (Icemagic Pro 207 L 3 star direct-cool single door with the base drawer), in the four
finishes Whirlpool sells this body in: Wine Silk (73736), Sapphire Silk (73735), Wine Infinity (73734), Sapphire
Infinity (73733).

Writes pipeline/tex/whirlpool_73736/:
  door_<finish>.jpg   the door's print, the Breathe Arc handle and the Whirlpool mark painted out (both are built in 3D or
                      as a decal), the white over the door's crescent top filled from the print under it:
                        wine_silk        Whirlpool's 3072 px straight front of the same door and print on the 207 L
                                         without the drawer (73723; this code's own front is 1200 px)
                        sapphire_silk    Whirlpool's 3072 px front of 73735 (the same framing as 73723's)
                        wine_infinity, sapphire_infinity   Whirlpool's 1200 px fronts of 73734 and 73733
  logo.png, print_*.png, honeycomb.png, bee_label.png
                      the 207 L's own (pipeline/tex/whirlpool_73723: the same cabinet, mark and energy label model
                      DAS20743ITAUC), copied
  colours.json        each finish's side, stand and door-edge colours, sampled off its own photos
usage: python3 -I pipeline/scripts/tex_whirlpool_73736.py [--compare]
Every size is in private/research/whirlpool_73736/NOTES.md with how it was measured.
"""
import json
import os
import shutil
import site
import sys

sys.path.append(site.getusersitepackages())
import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(HERE, "..", ".."))
SRC = os.path.join(SITE, "pipeline/sources/photos/whirlpool_73736")
SRC23 = os.path.join(SITE, "pipeline/sources/photos/whirlpool_73723")
TEX23 = os.path.join(SITE, "pipeline/tex/whirlpool_73723")
OUT = os.path.join(SITE, "pipeline/tex/whirlpool_73736")
PX_MM = 2.2                           # as the 207 L (the 3072 px fronts)
DOOR_MM = (536, 1290)                 # the door, crest to bottom edge (the 207 L's)

# each front: the door's columns, its crest row and its bottom edge row; the handle and the mark's boxes (with a margin)
FRONTS = {
    "wine_silk": dict(src=os.path.join(SRC23, "front.jpg"), box=(1017, 101, 2117, 2616), handle=(1112, 298, 1228, 1074),
                      logo=(1490, 252, 1646, 316), shade=0.79),
    "sapphire_silk": dict(src=os.path.join(SRC, "sapphire_silk_front.jpg"), box=(1017, 101, 2117, 2613), handle=(1112, 298, 1228, 1074),
                          logo=(1490, 252, 1646, 316), shade=0.82),
    "wine_infinity": dict(src=os.path.join(SRC, "wine_infinity_1.jpg"), box=(415, 130, 786, 972), handle=(436, 194, 478, 430),
                          logo=(573, 184, 629, 208), shade=0.82, px=1.5),
    "sapphire_infinity": dict(src=os.path.join(SRC, "sapphire_infinity_1.jpg"), box=(418, 126, 785, 957), handle=(438, 190, 480, 424),
                              logo=(576, 179, 629, 203), shade=0.82, px=1.5),
}
# sides and stands (RGB, sampled: NOTES.md); the Wine Silk side is the 207 L's tuned paint
COLOURS = {
    "wine_silk": dict(side=[67, 8, 22], stand=[67, 19, 35]),
    "sapphire_silk": dict(side=[13, 23, 68], stand=[2, 15, 86]),
    "wine_infinity": dict(side=[84, 29, 43], stand=[82, 20, 38]),
    "sapphire_infinity": dict(side=[13, 23, 68], stand=[25, 31, 73]),
}


def door(slug, f):
    a = np.asarray(Image.open(f["src"]).convert("RGB")).copy()
    mask = np.zeros(a.shape[:2], np.uint8)
    for (x0, y0, x1, y1) in (f["handle"], f["logo"]):
        mask[y0:y1, x0:x1] = 255
    r = 6 if a.shape[0] > 2000 else 3
    clean = cv2.cvtColor(cv2.inpaint(cv2.cvtColor(a, cv2.COLOR_RGB2BGR), mask, r, cv2.INPAINT_TELEA), cv2.COLOR_BGR2RGB)
    X0, Y0, X1, Y1 = f["box"]
    d = clean[Y0:Y1, X0:X1].astype(np.float32)
    g = d.mean(2)
    for x in range(d.shape[1]):                      # the crescent: fill the white over the arc from the print under it
        col = np.where(g[:, x] < 235)[0]
        top = min((col.min() if len(col) else 0) + (4 if a.shape[0] > 2000 else 2), d.shape[0] - 1)
        if top > 0:
            d[:top, x] = d[top:2 * top, x][::-1]
    e = 6 if a.shape[0] > 2000 else 3                 # the rounded edges' shading: repeat their neighbours
    d[:, :e] = d[:, e:e + 1]
    d[:, -e:] = d[:, -e - 1:-e]
    d *= f["shade"]
    img = Image.fromarray(d.clip(0, 255).astype(np.uint8))
    k = f.get("px", PX_MM)                           # the 1200 px fronts carry 0.7 px per mm: 1.5 keeps all of it
    out = img.resize((int(DOOR_MM[0] * k), int(DOOR_MM[1] * k)), Image.LANCZOS)
    p = os.path.join(OUT, f"door_{slug}.jpg")
    out.save(p, quality=84, optimize=True)
    w = max(4, d.shape[1] // 40)
    edge = np.concatenate([d[:, e:e + w], d[:, -e - w:-e]], 1).reshape(-1, 3).mean(0)
    print("door", slug, out.size, os.path.getsize(p) // 1024, "KB; edge", edge.round())
    return [int(v) for v in edge.round()]


def main():
    os.makedirs(OUT, exist_ok=True)
    col = {}
    for slug, f in FRONTS.items():
        col[slug] = dict(COLOURS[slug], edge=door(slug, f))
    for n in ("logo.png", "honeycomb.png", "bee_label.png", "print_airflow.png", "print_bigbottle.png", "print_magic.png", "print_veggie.png"):
        shutil.copyfile(os.path.join(TEX23, n), os.path.join(OUT, n))
    json.dump({"finishes": col}, open(os.path.join(OUT, "colours.json"), "w"), indent=1)
    print("colours", json.dumps(col))
    if "--compare" in sys.argv:
        os.makedirs(os.path.join(SITE, "private/research/whirlpool_73736/lookpass"), exist_ok=True)
        for slug in FRONTS:
            Image.open(os.path.join(OUT, f"door_{slug}.jpg")).resize((268, 645)).save(
                os.path.join(SITE, f"private/research/whirlpool_73736/lookpass/door_{slug}.jpg"), quality=85)


if __name__ == "__main__":
    main()
