"""Textures for the Haier HRD-2112CPSA-N, 190 L 2 star direct-cool single door with the printed flower door and the
recess handle (the chrome strip down its left), in the two colours Haier India shows on this body: Purple Sienna
(HRD-2112CPSA-N, the one in Sangeetha's item master) and Teal Sienna (HRD-2112CTSA-N).

usage: python3 -I tex_haier_hrd2112.py <photos dir> <logos dir> <out dir>
  photos (pipeline/sources/photos/haier_hrd2112/, Haier India's own pictures, 1200 x 1200; Haier shows only these):
    cpsa_g01_front.jpg, ctsa_g01_front.jpg   the door straight on (0.898 px per mm): found by its edges against the white
                         ground; the chrome handle strip x 392-430, rows 130-502 and the Haier mark are painted out
    cpsa_g02_rear.jpg, ctsa_g02_rear.jpg     the back straight on: the embossed back x 343-821, rows 60-904, the open
                         compressor bay under it (rows 904-1142); the door's navy edge shows at both sides of both colours
  logos: haier.png
  writes <out dir>/haier_hrd2112/:
    door_purple_sienna.jpg, door_teal_sienna.jpg   the door's print, 530 x 1168 mm at 1.2 px per mm, the handle and mark
                         painted out (the handle is a 3D part, the mark a decal)
    logo.png             the Haier wordmark in the fronts' white ink
    rear.jpg, bay.jpg    the embossed back and the open bay with the compressor (Purple Sienna's; the Teal Sienna's is the
                         same picture)
    flap.png             FREEZEZONE on the freezer flap: the HRD-2103PMG-P's, redrawn at 12 px per mm (the closest Haier
                         190 L single door shown open; ESTIMATED for this model)
    colours.json         measured colours, the handle's and the mark's place, the logo's sizes
"""
import json
import os
import shutil
import site
import sys

site.addsitedir(os.path.expanduser("~/Library/Python/3.9/lib/python/site-packages"))
import cv2  # noqa: E402
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402

PHOTOS, LOGOS, OUT = sys.argv[1:4]
SLUG = "haier_hrd2112"
P = os.path.join(PHOTOS, SLUG)
D = os.path.join(OUT, SLUG)
os.makedirs(D, exist_ok=True)
PAD = 10
info = {}
DW, DH = 636, 1402          # the door, 530 x 1168 mm at 1.2 px per mm
SHADE = {"purple_sienna": 0.92, "teal_sienna": 0.92}
FRONTS = {"purple_sienna": "cpsa_g01_front.jpg", "teal_sienna": "ctsa_g01_front.jpg"}


def save(img, name, q=88):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True, subsampling=0)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


def edges(a):
    """the door's box against the white ground: x0, x1 at row 600, top and foot rows down the middle column"""
    nw = a.min(2) < 245
    xs = np.where(nw[600])[0]
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    col = np.where(nw[:, (x0 + x1) // 2])[0]
    return x0, x1, int(col.min()), int(col.max()) + 1


def door(slug):
    src = cv2.cvtColor(cv2.imread(os.path.join(P, FRONTS[slug])), cv2.COLOR_BGR2RGB)
    a = src.astype(float)
    x0, x1, top, foot = edges(a)
    info[f"{slug}_door_box"] = [x0, x1, top, foot]
    m = np.zeros(src.shape[:2], np.uint8)
    m[top + 80:top + 458, x0 + 26:x0 + 72] = 255                                   # the chrome handle strip and its dark outline
    ya, xa = top + 52, x0 + 198
    mk = a[ya:ya + 75, xa:xa + 90]
    mm = (mk.min(2) > 185).astype(np.uint8) * 255               # the mark's white ink
    ys, xs = np.where(mm > 0)
    info[f"{slug}_mark_box"] = [int(xs.min()) + xa, int(xs.max()) + xa + 1, int(ys.min()) + ya, int(ys.max()) + ya + 1]
    m[ya:ya + 75, xa:xa + 90] = np.maximum(m[ya:ya + 75, xa:xa + 90], mm)
    m = cv2.dilate(m, np.ones((5, 5), np.uint8), iterations=2)
    src = cv2.inpaint(src, m, 6, cv2.INPAINT_TELEA)
    crop = src[top + 4:foot - 9, x0 + 3:x1 - 3].copy()
    # the rounded top corners hold the white ground: filled from the print beside them
    c = np.zeros(crop.shape[:2], np.uint8)
    c[:16, :] = 1
    c[:, :16] = 1
    c[:, -16:] = 1
    wm = ((crop.min(2) > 238) & (c > 0)).astype(np.uint8) * 255
    crop = cv2.inpaint(crop, cv2.dilate(wm, np.ones((3, 3), np.uint8)), 5, cv2.INPAINT_TELEA)
    img = cv2.resize(crop.astype(np.float32), (DW, DH), interpolation=cv2.INTER_LANCZOS4) * SHADE[slug]
    save(Image.fromarray(img.clip(0, 255).astype(np.uint8)), f"door_{slug}.jpg", q=90)
    info[f"{slug}_door_mean"] = [round(float(v), 1) for v in crop.reshape(-1, 3).mean(0)]


def logo():
    a = np.asarray(Image.open(os.path.join(P, FRONTS["purple_sienna"])).convert("RGB")).astype(float)
    b = info["purple_sienna_mark_box"]
    box = a[b[2]:b[3], b[0]:b[1]].reshape(-1, 3)
    lum = box.mean(1)
    ink = tuple(int(round(v)) for v in box[lum >= 0.92 * lum.max()].mean(0))
    lg = np.asarray(Image.open(os.path.join(LOGOS, "haier.png")).convert("RGBA")).astype(float)
    out = np.zeros(lg.shape, np.uint8)
    out[..., :3] = ink
    out[..., 3] = (lg[..., 3] * 0.97).clip(0, 255).astype(np.uint8)
    im = Image.fromarray(out)
    im = im.crop(im.getchannel("A").getbbox())
    pad = Image.new("RGBA", (im.width + 2 * PAD, im.height + 2 * PAD), ink + (0,))
    pad.paste(im, (PAD, PAD))
    save(pad, "logo.png")
    info["logo"] = {"ink": ink, "padded": [pad.width, pad.height], "inner": [im.width, im.height]}


def rear():
    src = Image.open(os.path.join(P, "cpsa_g02_rear.jpg")).convert("RGB")
    save(src.crop((343, 60, 821, 904)).resize((574, 1013), Image.LANCZOS), "rear.jpg", q=86)
    save(src.crop((343, 904, 821, 1142)).resize((717, 357), Image.LANCZOS), "bay.jpg", q=86)


def colours():
    r = np.asarray(Image.open(os.path.join(P, "cpsa_g02_rear.jpg")).convert("RGB")).astype(float)
    t = np.asarray(Image.open(os.path.join(P, "ctsa_g02_rear.jpg")).convert("RGB")).astype(float)
    med = lambda arr: [int(v) for v in np.median(arr.reshape(-1, 3), 0)]  # noqa: E731
    edge_p, edge_t = med(r[300:900, 342:346]), med(t[300:900, 342:346])
    f = np.asarray(Image.open(os.path.join(P, FRONTS["purple_sienna"])).convert("RGB")).astype(float)
    info["colours"] = {"purple_sienna": {"side": edge_p, "edge": edge_p}, "teal_sienna": {"side": edge_t, "edge": edge_t}}
    info["foot"] = med(f[1120:1148, 364:372])


for s in FRONTS:
    door(s)
logo()
rear()
colours()
shutil.copy(os.path.join(OUT, "haier_hrd2103", "flap.png"), os.path.join(D, "flap.png"))
info["flap"] = json.load(open(os.path.join(OUT, "haier_hrd2103", "colours.json")))["flap"]
json.dump(info, open(os.path.join(D, "colours.json"), "w"), indent=1)
print(json.dumps(info, indent=1)[:2500])
