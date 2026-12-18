"""Textures for the Whirlpool Intellifresh Pro 327 L glass-finish convertible double door (22429 Jade Marble, and the
same body in Cavestone 22426 and Blue Opal 22430).
The 327 L glass body is the 308 L Intellifresh Pro (whirlpool-22411) made 75 mm taller, with printed glass doors and no
outside panel: the builder reads the inside prints from pipeline/tex/whirlpool_22343 and the ACTIVE DEO print from
pipeline/tex/whirlpool_22329, and this script makes the doors, the marks and the strip. The mark and strip drawing
code is tex_whirlpool_22329.py's (the Neofresh glass body), imported; no pictures copied.

Writes pipeline/tex/whirlpool_22429/:
  door_freezer_<c>.jpg, door_fridge_<c>.jpg  each colour's printed glass, from its own straight front (Whirlpool's
                                             photos; the studio's broad reflection half divided out and the edge of
                                             its tall light strip taken off: the clear coat adds the real ones; the
                                             photo's soft mark taken out of the freezer door)
  logo_light.png, logo_grey.png, logo_none.png   the Whirlpool mark (brand SVG) in the fronts' two inks, and clear
  cap.jpg                                    the bright strip along the fridge door's top edge
  info.json                                  the mark's aspect, each colour's median door colour
usage: python3 -I pipeline/scripts/tex_whirlpool_22429.py
Measurements: private/research/whirlpool_22429/NOTES.md.
"""
import json
import os
import site
import sys

sys.path.append(site.getusersitepackages())
import numpy as np
from PIL import Image, ImageFilter

import tex_whirlpool_22329 as T29           # unmark(), logo(), cap() (code only)

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(HERE, "..", ".."))
SRC = os.path.join(SITE, "pipeline/sources/photos/whirlpool_22429")
OUT = os.path.join(SITE, "pipeline/tex/whirlpool_22429")
T29.OUT = OUT
T29.WORK = os.path.join(SITE, ".work", "whirlpool_22429_tex")

# ── the doors: per colour, its straight front and the four corners (x, y px: top left, bottom left, bottom right, top
# right) of the freezer door (top to the gap) and of the fridge door's face (under the bright strip, to the door's
# bottom edge). Jade Marble and Cavestone are square-on (379 and 381 px across the 615 mm body); Blue Opal's front is a
# room scene seen from a little below (403 px across at the top, 418 at the bottom), so its doors are taken as
# quadrilaterals and squared up (NOTES.md) ──
COLOURS = {
    "jm": dict(photo="jm_front.jpg", fz=[(410, 65), (410, 400.5), (789, 400.5), (789, 65)],
               fr=[(410, 421), (410, 1117.5), (789, 1117.5), (789, 421)], mark=144, ink="light"),
    "cs": dict(photo="cs_front.jpg", fz=[(405, 60.5), (405, 395.5), (786, 395.5), (786, 60.5)],
               fr=[(404, 419), (404, 1119), (786, 1119), (786, 419)], mark=184, ink="light"),
    "bo": dict(photo="bo_front.jpg", fz=[(394, 59), (392, 408.5), (799, 408.5), (798, 59)],
               fr=[(392, 433), (386, 1142), (804, 1142), (799, 433)], mark=113, ink="grey"),
}
DOOR_MM = {"door_freezer": (613, 545), "door_fridge": (613, 1134)}   # builder: freezer door face, fridge face under the strip
PX_MM = 0.8                                  # the photos hold 0.62-0.67 px per mm; a little more keeps the print's edges
RELIEF = 0.5                                 # the share of the studio's broad reflection divided out of the printed glass
INSET = 2                                    # px taken off each edge (the doors' rounded edges)
# the mark on each front: centred across the door, 64 mm wide, its middle 144 (Jade Marble), 184 (Cavestone) and 113
# (Blue Opal) mm under the freezer door's top; white on Jade Marble and Cavestone, a light grey on Blue Opal (the
# fronts' brightest mark pixels: 254 / 254 / 176-202)
INKS = {"light": (240, 240, 242), "grey": (186, 196, 202)}
T29.LOGO_MM = 64.0


# the studio's tall light strip, mirrored in the glass on every front, leaves a straight edge across each door: lighter
# to its left, darker to its right (the same strip as the 308 L's and the 235 L's photos). Its place on each texture
# (x px at the top and at the bottom, roughly; the edge is found within 30 px of it) and the veil taken off its left
VEIL = {
    ("jm", "door_freezer"): (270, 221), ("cs", "door_freezer"): (291, 245), ("cs", "door_fridge"): (233, 115),
    ("bo", "door_freezer"): (351, 229), ("bo", "door_fridge"): (257, 30),
}


def unveil(img, est):
    """find the reflection's edge near the line est gives (where the mean 3-12 px to its left is most above the mean
    3-12 px to its right, row by row, fitted with a straight line, the worst 30 % of rows dropped twice), take the
    median step across it (per channel) and subtract it from everything left of the edge, the edge blended over 4 px"""
    a = np.asarray(img).astype(np.float32)
    L = np.asarray(img.filter(ImageFilter.GaussianBlur(1.5))).astype(np.float32).mean(2)
    h, w = L.shape
    xt, xb = est
    ys, xs = [], []
    for y in range(4, h - 4, 2):
        xe = xt + (xb - xt) * y / h
        cand = [(L[y, x - 12:x - 3].mean() - L[y, x + 3:x + 12].mean(), x) for x in range(int(xe - 30), int(xe + 31)) if 14 <= x < w - 14]
        if cand:
            ys.append(y); xs.append(max(cand)[1])
    ys, xs = np.array(ys, np.float32), np.array(xs, np.float32)
    for _ in range(3):
        A = np.stack([ys, np.ones_like(ys)], 1)
        cf, *_ = np.linalg.lstsq(A, xs, rcond=None)
        r = np.abs(A @ cf - xs)
        keep = r < max(3, np.percentile(r, 70))
        ys, xs = ys[keep], xs[keep]
    blur = np.asarray(img.filter(ImageFilter.GaussianBlur(1.5))).astype(np.float32)
    xl = lambda y: cf[0] * y + cf[1]
    rows = [y for y in range(h) if 14 <= xl(y) < w - 14]
    d = np.array([blur[y, int(xl(y)) - 12:int(xl(y)) - 3].mean(0) - blur[y, int(xl(y)) + 3:int(xl(y)) + 12].mean(0) for y in rows])
    # the step changes slowly down the edge (the strip is brighter at one end): a straight line in y per channel, fitted
    # with the rows furthest off it (where the print's own edges cross) dropped twice
    step = np.zeros((h, 3), np.float32)
    ry = np.array(rows, np.float32)
    for ch in range(3):
        yk, dk = ry, d[:, ch]
        for _ in range(3):
            A = np.stack([yk, np.ones_like(yk)], 1)
            p, *_ = np.linalg.lstsq(A, dk, rcond=None)
            r = np.abs(A @ p - dk)
            keep = r <= np.percentile(r, 70)
            yk, dk = yk[keep], dk[keep]
        step[:, ch] = (p[0] * np.arange(h) + p[1]).clip(0, None)
    sm = step[[rows[0], rows[len(rows) // 2], rows[-1]]]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    left = np.clip((xl(yy) - xx) / 4 + 0.5, 0, 1)
    a = a - left[..., None] * step[:, None, :]
    # the edge itself is a dark line 2-3 px wide: filled in across it from 4 px either side
    for y in range(h):
        x0 = int(round(xl(y)))
        if 5 <= x0 < w - 5:
            for x in range(x0 - 2, x0 + 3):
                t = (x - (x0 - 4)) / 8
                a[y, x] = a[y, x0 - 4] * (1 - t) + a[y, x0 + 4] * t
    print("  veil edge x = %.3f y + %.1f, step top %s, middle %s, bottom %s" % (cf[0], cf[1], sm[0].round(1), sm[1].round(1), sm[2].round(1)))
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def door(c, part):
    spec = COLOURS[c]
    im = Image.open(os.path.join(SRC, spec["photo"])).convert("RGB")
    (x0, y0), (x1, y1), (x2, y2), (x3, y3) = spec["fz" if part == "door_freezer" else "fr"]
    quad = (x0 + INSET, y0 + INSET, x1 + INSET, y1 - INSET, x2 - INSET, y2 - INSET, x3 - INSET, y3 + INSET)
    w, h = (int(v * PX_MM) for v in DOOR_MM[part])
    a = np.asarray(im.transform((w, h), Image.QUAD, quad, Image.BICUBIC)).astype(np.float32)
    lum = a.mean(2)
    big = np.asarray(Image.fromarray(lum.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(min(a.shape[:2]) / 3))).astype(np.float32)
    k = (big.mean() / np.maximum(big, 1)) ** RELIEF
    a = (a * k[..., None]).clip(0, 255)
    med = np.median(a.reshape(-1, 3), axis=0)
    out = Image.fromarray(a.astype(np.uint8))
    if (c, part) in VEIL:
        out = unveil(out, VEIL[(c, part)])
    if part == "door_freezer":
        T29.PX_MM = PX_MM
        T29.LOGO_PRINT = (DOOR_MM[part][0] / 2, spec["mark"])
        out = T29.unmark(out, c)
    print(c, part, out.size, "median", med.round())
    return out, med


def main():
    os.makedirs(OUT, exist_ok=True)
    info = {}
    for c in COLOURS:
        meds = []
        for part in DOOR_MM:
            img, med = door(c, part)
            img.save(os.path.join(OUT, f"{part}_{c}.jpg"), quality=86, optimize=True)
            meds.append(med)
        info[c] = {"door": np.mean(meds, 0).round().tolist()}
    asp = T29.logo(INKS["light"], "logo_light.png")
    T29.logo(INKS["grey"], "logo_grey.png")
    Image.new("RGBA", (8, 8), (255, 255, 255, 0)).save(os.path.join(OUT, "logo_none.png"))   # a colour without that mark
    info["logo_aspect"] = round(asp, 4)
    T29.cap().save(os.path.join(OUT, "cap.jpg"), quality=90, optimize=True)
    json.dump(info, open(os.path.join(OUT, "info.json"), "w"), indent=1)
    print(json.dumps(info))


if __name__ == "__main__":
    main()
