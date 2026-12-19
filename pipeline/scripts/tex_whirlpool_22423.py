"""Textures for the Whirlpool Intellifresh Pro 327 L 2 star inverter convertible frost-free double door, Gravity Black
(22423; energy label model NET32733IAQMC2PE).
Its cabinet, inside and prints are the 308 L Intellifresh Pro's (whirlpool-22411) made taller, and its outside is the
Intellifresh 431 L's (whirlpool-22439): Whirlpool's front of this code shows that model's touch panel (the same words,
keys and badge at the same share of the panel's height, to 1 %) with a wider dark strip, and the same black fridge-door
cap with its silver crescent. So this script imports tex_whirlpool_22439.py's drawing code (the brushed film from a
straight front, the painted sides, the panel) and lays it on this code's own photos and sizes; no pictures copied.

Writes pipeline/tex/whirlpool_22423/:
  door_freezer.jpg, door_fridge.jpg   Gravity Black doors at 1 px per mm, the film's bands from this code's front
  side_l.jpg, side_r.jpg              the painted black sides, lit brightest at the front
  panel.jpg                           the touch panel, redrawn sharp at 11 px per mm (100 x 261 mm, the dark strip from
                                      58 mm): the 431 L's layout, each band of print moved to this panel's height
  cap.jpg                             the fridge door's top cap: black, the silver crescent from 251 mm and its fall
usage: python3 -I pipeline/scripts/tex_whirlpool_22423.py
Sources: pipeline/sources/photos/whirlpool_22423/gb_front.jpg (Whirlpool's straight front of 22423). Every size and how
it was measured: private/research/whirlpool_22423/NOTES.md.
"""
import os
import site
import sys

sys.path.append(site.getusersitepackages())
import numpy as np
from PIL import Image, ImageDraw

import tex_whirlpool_22439 as T39          # brushed(), side(), Panel (code only)

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(SITE, "pipeline/tex/whirlpool_22423")
T39.SRC = os.path.join(SITE, "pipeline/sources/photos/whirlpool_22423")
T39.WORK = os.path.join(SITE, ".work", "whirlpool_22423_tex")

# gb_front.jpg: the body spans columns 408-785 (615 mm, 0.6146 px per mm); door top row 82, floor (under the hinge-side
# front foot) row 1139, laid on the published 1751 mm (1.6566 mm per px down). Freezer door 1210-1751 mm, the fridge door
# 39-1194 with its 24 mm cap (1170-1194) and a 2 mm seam under it, so its lower panel is 1129 mm tall.
DOOR_MM = {"door_freezer": (613, 541), "door_fridge": (613, 1129)}
SHADE = {"door_freezer": 0.94, "door_fridge": 1.0}
# the film: the 431 L Gravity Black's recipe (its front's doors read 50.1, this front's 49.6, so the same base), the
# light bands across the doors from this front's rows clear of the panel, the cap and the feet
GB = dict(photo="gb_front.jpg", x=(408, 785), rows=[(250, 400), (440, 1105)], base=41, fine=0.6, streak=20, iso=1.6)
# the sides: this code's 3/4 views read the side faces 16.6 (left) and 10.0 (right), against the 431 L Gravity Black's
# 40.2 and 32.4 at its tuned level 45: so about 20 (tuned on renders, REVIEW.md)
SIDE_LEVEL = 20
SIDE_MM = (668, 1700)

# the panel: 61 px across (100 mm, the 431 L's panel), 157.7 px down (261 mm laid on 1751); its dark strip starts at
# column 601.7 with the panel's middle column (50.1 mm) at 596.7, so 58 mm from the left edge
PANEL_H = 261.0
T39.SPLIT = 58.0

# the cap (gb_front.jpg rows 421-430): black 26-28 to 117 mm, rising to 48 at 244 mm; the silver crescent's tip at 251 mm,
# full height 10 mm further; silver 115-122 to 337 mm, falling evenly to 55 by 469 mm, then 54-58 to the right end
CAP_MM = (613, 24)
CAP_PX_MM = 4
TIP, TIP_LEN, PLAT, FALL = 251, 10, 337, 469


def cap():
    w, h = int(CAP_MM[0] * CAP_PX_MM), int(CAP_MM[1] * CAP_PX_MM)
    k = 3
    xs = np.arange(w * k) / (CAP_PX_MM * k)
    dark = 26 + 20 * np.clip((xs - 117) / (TIP - 117), 0, 1) ** 1.6
    sil = np.where(xs < PLAT, 120, np.where(xs < FALL, 120 - 65 * (xs - PLAT) / (FALL - PLAT), 55.0))
    rows = np.linspace(0, 1, h * k)[:, None]
    sil = sil[None, :] + 5 * np.exp(-((rows - 0.85) / 0.12) ** 2)
    m = Image.new("L", (w * k, h * k), 0)
    pts = []
    for i in range(41):
        t = i / 40
        dy = (t - 0.5) / 0.5
        pts.append(((TIP + TIP_LEN * (1 - np.sqrt(max(0.0, 1 - dy * dy)))) * CAP_PX_MM * k, t * h * k))
    pts += [(w * k, h * k), (w * k, 0)]
    ImageDraw.Draw(m).polygon(pts, fill=255)
    m = np.asarray(m).astype(np.float32) / 255
    v = dark[None, :] * (1 - m) + sil * m
    img = Image.fromarray(np.repeat(v[..., None], 3, 2).clip(0, 255).astype(np.uint8))
    return img.resize((w, h), Image.LANCZOS)


def panel():
    """the 431 L's panel drawn at its own 248.6 mm, then each band of print (a run of rows holding ink) moved down to the
    same share of this panel's 261 mm, at its own size (no letter is stretched)"""
    src = T39.Panel().draw()
    k = T39.PX_MM
    a = np.asarray(src).astype(np.int16)
    w = a.shape[1]
    split = int(round(T39.SPLIT * k))
    bg = np.zeros_like(a[0])
    bg[:split], bg[split:] = T39.GLASS_L, T39.GLASS_R
    ink = (np.abs(a - bg[None]).max(2) > 6).any(1)
    bands, y = [], 0
    while y < len(ink):
        if ink[y]:
            y0 = y
            while y < len(ink) and ink[y:y + 12].any():
                y += 1
            bands.append((max(0, y0 - 2), min(len(ink), y + 2)))
        y += 1
    H = int(round(PANEL_H * k))
    out = Image.new("RGB", (w, H), T39.GLASS_L)
    ImageDraw.Draw(out).rectangle([split, 0, w, H], fill=T39.GLASS_R)
    s = PANEL_H / T39.PANEL_MM[1]
    for y0, y1 in bands:
        c = (y0 + y1) / 2
        out.paste(src.crop((0, y0, w, y1)), (0, int(round(c * s - (y1 - y0) / 2))))
    print("panel bands (mm):", [(round(b[0] / k, 1), round(b[1] / k, 1)) for b in bands])
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    for i, (name, (w, h)) in enumerate(DOOR_MM.items()):
        T39.brushed(w, h, 20261218 + i, SHADE[name], GB).save(os.path.join(OUT, name + ".jpg"), quality=86, optimize=True)
    T39.SIDE_MM = SIDE_MM
    T39.side(False, 7, SIDE_LEVEL).save(os.path.join(OUT, "side_l.jpg"), quality=86, optimize=True)
    T39.side(True, 8, SIDE_LEVEL).save(os.path.join(OUT, "side_r.jpg"), quality=86, optimize=True)
    panel().save(os.path.join(OUT, "panel.jpg"), quality=90, optimize=True)
    cap().save(os.path.join(OUT, "cap.jpg"), quality=90, optimize=True)
    print("written", sorted(os.listdir(OUT)))


if __name__ == "__main__":
    main()
