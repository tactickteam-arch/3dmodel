"""Textures for the Haier HRD-2353BNSA-P, 215 L 3 star direct-cool single door in Nickel Steel with the recess handle.

usage: python3 -I tex_haier_hrd2353.py <photos dir> <logos dir> <out dir>
  photos (pipeline/sources/photos/haier_hrd2353/, Haier India's own pictures, 1200 x 1200):
    bnsa_g01_front.jpg   the door straight on: x 412-891, rows 92-1087 (the feet to row 1127); the Haier mark x 618-684,
                         rows 158-184; the round lock (459, 487), 24 px across. Haier shows the same four pictures on this
                         page as on its 190 L HRD-2103BNSA-P page (identical files): the print is fitted to this door's
                         published size, the mark and lock are put back as a decal and a 3D part
    bnsa_g02_34left.jpg  the painted side x 300-470 and the door's dark edge x 480-505
    bnsa_g04_rear.jpg    the back straight on: the embossed back x 366-834, rows 104-786, the open compressor bay under it
  logos: haier.png
  writes <out dir>/haier_hrd2353/:
    door_nickel_steel.jpg  the brushed steel door (530 x 1286 mm), the mark and lock painted out
    logo.png               the Haier wordmark in the door's embossed white
    rear.jpg, bay.jpg      the embossed back and the open bay
    flap.png               FREEZEZONE on the freezer flap: the HRD-2103PMG-P's, redrawn at 12 px per mm (the closest Haier
                           190 L it is shown on; Haier's 215 L open photo shows the same word on its flap)
    colours.json           measured colours and the logo's sizes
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
SLUG = "haier_hrd2353"
P = os.path.join(PHOTOS, SLUG)
D = os.path.join(OUT, SLUG)
os.makedirs(D, exist_ok=True)
PAD = 10
info = {}
DW, DH = 636, 1543                    # the door, 530 x 1286 mm at 1.2 px per mm
SHADE = 0.94


def save(img, name, q=88):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True, subsampling=0)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


def load(name):
    return np.asarray(Image.open(os.path.join(P, name)).convert("RGB")).astype(float)


def patch_out(a, x0, y0, x1, y1, feather=3):
    """paint a box out with the same columns from just below it (the steel's light bands run up the door, its hairline across)"""
    h = y1 - y0
    src = a[y0 + h + 4:y1 + h + 4, x0:x1].copy()
    m = np.zeros((h, x1 - x0), np.float32)
    m[feather:-feather, feather:-feather] = 1
    m = cv2.GaussianBlur(m, (0, 0), feather / 1.5)[..., None]
    a[y0:y1, x0:x1] = a[y0:y1, x0:x1] * (1 - m) + src * m


def door():
    a = load("bnsa_g01_front.jpg")
    patch_out(a, 612, 152, 690, 190)                       # the mark
    patch_out(a, 440, 466, 480, 508)                       # the lock
    crop = a[100:1084, 416:888]
    img = cv2.resize(crop.astype(np.float32), (DW, DH), interpolation=cv2.INTER_CUBIC) * SHADE
    save(Image.fromarray(img.clip(0, 255).astype(np.uint8)), "door_nickel_steel.jpg", q=90)
    info["door_mean"] = [round(float(v), 1) for v in crop.reshape(-1, 3).mean(0)]


def logo():
    a = load("bnsa_g01_front.jpg")
    box = a[158:184, 618:684].reshape(-1, 3)
    lum = box.mean(1)
    ink = tuple(int(round(v)) for v in box[lum >= 0.9 * lum.max()].mean(0))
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
    src = Image.open(os.path.join(P, "bnsa_g04_rear.jpg")).convert("RGB")
    save(src.crop((366, 104, 834, 786)).resize((562, 818), Image.LANCZOS), "rear.jpg", q=86)
    save(src.crop((366, 786, 834, 1100)).resize((702, 471), Image.LANCZOS), "bay.jpg", q=86)


def colours():
    s = load("bnsa_g02_34left.jpg")
    f = load("bnsa_g01_front.jpg")
    med = lambda arr: [int(v) for v in np.median(arr.reshape(-1, 3), 0)]  # noqa: E731
    info["colours"] = {"nickel_steel": {"side": med(s[300:900, 300:470]), "edge": med(s[600:900, 482:503]),
                                         "foot": med(f[1096:1120, 428:442])}}


door()
logo()
rear()
colours()
shutil.copy(os.path.join(OUT, "haier_hrd2103", "flap.png"), os.path.join(D, "flap.png"))
info["flap"] = json.load(open(os.path.join(OUT, "haier_hrd2103", "colours.json")))["flap"]
json.dump(info, open(os.path.join(D, "colours.json"), "w"), indent=1)
print(json.dumps(info, indent=1)[:1500])
