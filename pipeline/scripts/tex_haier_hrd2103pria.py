"""Textures for the Haier HRD-2103PRIA, 190 L 3 star direct-cool single door with the base drawer, the printed steel door
and the external handle, in the three colours Haier India shows on this printed-steel body: Red Ivy (HRD-2103PRIA-P, the
item master's HRD-2103PRIA, the default), Red Hilton (HRD-2103PRHA-P) and Marine Hilton (HRD-2103PMHA-P).

usage: python3 -I tex_haier_hrd2103pria.py <photos dir> <logos dir> <out dir>
  photos (pipeline/sources/photos/haier_hrd2103pria/, Haier India's own galleries, 1200 x 1200):
    pria_g01_front.jpg   Red Ivy straight on: the door x 376-818, its top row 60, its foot row 1030 (0.823 px per mm,
                         the floor row 1141); the handle x 414-437, rows 141-457, the lock under it (420, 487)
    prha_g01_front.jpg   Red Hilton: door x 381-811, rows 60-1018 (floor 1138); the handle x 408-432, rows 129-409
    pmha_g01_front.jpg   Marine Hilton: door x 432-785, rows 161-938 (floor 1037; the PMG-P's front set-up, 0.667 px per
                         mm); the handle x 455-476, rows 216-444, the lock at row 508
    pria_g02_34.jpg, prha_g03_34.jpg, pmha_g02_34.jpg   the 3/4 views: the painted side and the stand
  logos: haier.png
  writes <out dir>/haier_hrd2103pria/:
    door_<slug>.jpg      the door's print, 528 x 1173 mm (its foot 140 mm up to the 1313 mm top) at 1 px per mm, the
                         handle, the lock and the Haier mark painted out (they are 3D parts and a decal)
    logo.png, rear.jpg, bay.jpg, flap.png   the HRD-2103PMG-P's (tex_haier_hrd2103.py, run into a temp dir): the same
                         cabinet, inside and back
    drawer_mark.png      the Haier word embossed on the drawer's front: the wordmark in white, tinted per colour
    colours.json         each colour's measured colours (side, door edge, stand, drawer) and the logo's sizes
"""
import json
import os
import runpy
import shutil
import site
import sys
import tempfile

site.addsitedir(os.path.expanduser("~/Library/Python/3.9/lib/python/site-packages"))
import cv2  # noqa: E402
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402

PHOTOS, LOGOS, OUT = sys.argv[1:4]
SLUG = "haier_hrd2103pria"
P = os.path.join(PHOTOS, SLUG)
D = os.path.join(OUT, SLUG)
os.makedirs(D, exist_ok=True)
PAD = 10
info = {}

DW, DH = 528, 1173                   # the door, mm at 1 px per mm
SHADE = 0.88                         # the film and the page light lift the print: held a little under the photo
# file, door x0..x1, top row, foot row, handle box (x0, y0, x1, y1: the bar and, under it, the lock)
DOORS = {
    "red_ivy": ("pria_g01_front.jpg", 376, 819, 60, 1030, (404, 128, 448, 512)),
    "red_hilton": ("prha_g01_front.jpg", 381, 812, 60, 1018, (398, 116, 442, 470)),
    "marine_hilton": ("pmha_g01_front.jpg", 432, 786, 161, 938, (446, 206, 486, 525)),
}


SEAMS = {"red_hilton": [319]}


def save(img, name, q=88):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


def load(name):
    return cv2.cvtColor(cv2.imread(os.path.join(P, name)), cv2.COLOR_BGR2RGB)


def door(slug):
    f, x0, x1, top, foot, hb = DOORS[slug]
    src = load(f)
    # Haier's Red Hilton front carries a 1 px light line across the whole door at row 319 (a seam in the picture, not
    # on the product: its 3/4 views have none): those rows take the print 3 rows above and below, blended
    for r0 in SEAMS.get(slug, []):
        for r in range(r0 - 1, r0 + 2):
            w = (r - (r0 - 3)) / 6
            src[r] = ((1 - w) * src[r0 - 3].astype(float) + w * src[r0 + 3].astype(float)).astype(np.uint8)
    a = src.astype(float)
    ppm = (foot - top) / 1173.0
    m = np.zeros(src.shape[:2], np.uint8)
    # the handle and the lock: the grey, white and black of the chrome inside their box (the print is saturated)
    hx0, hy0, hx1, hy1 = hb
    box = a[hy0:hy1, hx0:hx1]
    m[hy0:hy1, hx0:hx1] = ((box.max(2) - box.min(2)) < 45) * 255
    # the Haier mark: light ink, 50-110 mm under the door's top, from 40 mm left to 80 mm right of its middle
    xm = (x0 + x1) / 2
    my0, my1, mx0, mx1 = int(top + 50 * ppm), int(top + 110 * ppm), int(xm - 40 * ppm), int(xm + 80 * ppm)
    mk = a[my0:my1, mx0:mx1]
    ink = (mk.min(2) > 150) & ((mk.max(2) - mk.min(2)) < 60)
    m[my0:my1, mx0:mx1] = np.maximum(m[my0:my1, mx0:mx1], ink * 255)
    ys, xs = np.where(ink)
    if len(ys):
        info[f"{slug}_mark_mm"] = {"x_from_middle": round(((xs.min() + xs.max()) / 2 + mx0 - xm) / ppm, 1),
                                   "below_top": round(((ys.min() + ys.max()) / 2 + my0 - top) / ppm, 1),
                                   "width": round((xs.max() - xs.min() + 1) / ppm, 1)}
    m = cv2.dilate(m, np.ones((5, 5), np.uint8), iterations=2)
    src = cv2.inpaint(src, m, 6, cv2.INPAINT_TELEA)
    crop = src[top:foot, x0:x1].astype(float)
    crop[:, :2] = crop[:, 2:3]                     # the outer columns are the door's painted edge
    crop[:, -2:] = crop[:, -3:-2]
    img = cv2.resize(crop.astype(np.float32), (DW, DH), interpolation=cv2.INTER_LANCZOS4) * SHADE
    save(Image.fromarray(img.clip(0, 255).astype(np.uint8)), f"door_{slug}.jpg", q=90)
    info[f"{slug}_door_mean"] = [round(float(v), 1) for v in crop.reshape(-1, 3).mean(0)]


def drawer_mark():
    # the word stands in relief in the drawer's own plastic: the wordmark in that plastic's colour a little lighter
    # (1.12 x + 4), one picture per colour (Quick Look drops a colour factor laid over a picture)
    for slug, c in info["colours"].items():
        ink = tuple(min(255, round(v * 1.12 + 4)) for v in c["drawer"])
        mark_png(f"drawer_mark_{slug}.png", ink)


def mark_png(name, ink):
    lg = np.asarray(Image.open(os.path.join(LOGOS, "haier.png")).convert("RGBA")).astype(float)
    out = np.zeros(lg.shape, np.uint8)
    out[..., :3] = ink
    out[..., 3] = (lg[..., 3] * 0.9).clip(0, 255).astype(np.uint8)
    im = Image.fromarray(out)
    im = im.crop(im.getchannel("A").getbbox())
    pad = Image.new("RGBA", (im.width + 2 * PAD, im.height + 2 * PAD), ink + (0,))
    pad.paste(im, (PAD, PAD))
    save(pad, name)
    info["drawer_mark"] = {"padded": [pad.width, pad.height], "inner": [im.width, im.height]}


def colours():
    med = lambda arr: [int(v) for v in np.median(arr.reshape(-1, 3), 0)]  # noqa: E731
    a, b, c = load("pria_g02_34.jpg"), load("prha_g03_34.jpg"), load("pmha_g02_34.jpg")
    fa, fb, fc = load("pria_g01_front.jpg"), load("prha_g01_front.jpg"), load("pmha_g01_front.jpg")
    # sides: a strip of the side panel at mid-height; the drawer: its front beside the embossed word, on the fronts
    info["colours"] = {
        "red_ivy": {"side": med(a[400:800, 375:440]), "edge": med(a[400:800, 375:440]), "stand": med(fa[1110:1130, 400:480]),
                    "drawer": med(fa[1110:1130, 400:480])},
        "red_hilton": {"side": med(b[400:800, 320:460]), "edge": med(b[400:800, 320:460]), "stand": med(fb[1110:1130, 400:480]),
                       "drawer": med(fb[1110:1130, 400:480])},
        "marine_hilton": {"side": med(c[400:700, 400:500]), "edge": med(c[400:700, 400:500]), "stand": med(fc[1020:1030, 450:520]),
                          "drawer": med(fc[1020:1030, 450:520])},
    }


def family():
    # the HRD-2103PMG-P's textures for what this body shares with it: its logo ink, its back and bay, the freezer flap
    tmp = tempfile.mkdtemp()
    argv = sys.argv
    sys.argv = ["tex_haier_hrd2103.py", PHOTOS, LOGOS, tmp]
    try:
        runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex_haier_hrd2103.py"), run_name="__main__")
    finally:
        sys.argv = argv
    for n in ("logo.png", "rear.jpg", "bay.jpg", "flap.png"):
        shutil.copy(os.path.join(tmp, "haier_hrd2103", n), os.path.join(D, n))
    fam = json.load(open(os.path.join(tmp, "haier_hrd2103", "colours.json")))
    info["logo"], info["flap"] = fam["logo"], fam["flap"]
    shutil.rmtree(tmp)


for s in DOORS:
    door(s)
colours()
drawer_mark()
family()
json.dump(info, open(os.path.join(D, "colours.json"), "w"), indent=1)
print(json.dumps({k: v for k, v in info.items() if k != "logo"}, indent=None)[:1500])
