"""Textures for the Haier HRD-2742CMKA-N, 253 L 2 star direct-cool single door with the printed flower door and the external
handle, in the two colours Haier India sells this body in: Marine Karen (HRD-2742CMKA-N, the listed one) and Red Karen
(HRD-2742CRKA-N).

usage: python3 tex_haier_hrd2742.py <photos dir> <logos dir> <out dir> [--debug <scratch dir>]
  photos (pipeline/sources/photos/haier_hrd2742/, Haier India's own galleries, 1200 x 1200):
    cmka_g01_front.jpg   Marine Karen, closed, straight on: the door x 434-768, the cap's top row 164 (middle) to 173 (edges),
                         the door's foot row 1007; the handle x 449-481, rows 212-446, the lock under it (rows 447-470); the
                         Haier mark x 583-619, rows 206-217. Haier's 1200 px fronts are 5-6% wider than tall against the
                         published 560 x 1540 mm (the open photo is not): the print is fitted to the door's real size
    crka_g01_front.jpg   Red Karen, the same: door x 428-764, cap top row 159 to 172, foot row 1007; the handle x 443-472,
                         rows 210-450, the lock under it; the mark x 577-614, rows 202-213
    cmka_g03_34left.jpg, crka_g03_34left.jpg   the painted side, x 411-506 (each colour's cabinet colour)
    crka_g11_rear.jpg    the back straight on (the Red Karen's own; the Marine Karen page shows the 235 L HRD-2561's rear):
                         the embossed back x 433-771, rows 167-845, the open compressor bay rows 845-1040
    crka_g05_open.jpg    open, empty: the pockets' BOTTLEGUARD and the vegetable case's FRESHBOX (set again from Haier's
                         closer photos g08 and g10 of the same gallery, read in the research notes)
  logos: haier.png (Haier's own wordmark)
  writes <out dir>/haier_hrd2742/:
    door_marine_karen.jpg, door_red_karen.jpg   the door's print, 560 x 1492 mm (the door's foot 48 mm up to its 1540 mm
                         crown), the handle, the lock and the Haier mark painted out (they are 3D parts and a decal); above
                         the arched cap each column repeats its first row of print
    logo.png             the Haier wordmark in the fronts' white ink
    rear.jpg, bay.jpg    the embossed back and the open bay with the compressor, the evaporation tray and the wiring
    bottleguard.png      BOTTLEGUARD | and its two-bottle icon, set again sharp at 12 px per mm (grey print on clear)
    freshbox.png         FRESHBOX | set again sharp (its three small icons, unreadable in every photo, are left off)
    colours.json         each colour's measured colours (sides, door edge) for the builder
"""
import json
import os
import site
import sys

site.addsitedir(os.path.expanduser("~/Library/Python/3.9/lib/python/site-packages"))
import cv2  # noqa: E402
import numpy as np  # noqa: E402
from PIL import Image, ImageDraw, ImageFont  # noqa: E402

PHOTOS, LOGOS, OUT = sys.argv[1:4]
DBG = sys.argv[sys.argv.index("--debug") + 1] if "--debug" in sys.argv else None
SLUG = "haier_hrd2742"
P = os.path.join(PHOTOS, SLUG)
D = os.path.join(OUT, SLUG)
os.makedirs(D, exist_ok=True)
AV = "/System/Library/Fonts/Avenir Next.ttc"   # faces: 0 Bold, 2 Demi Bold, 5 Medium, 7 Regular, 11 Ultra Light
PAD = 10
info = {}

# the door: 560 x 1492 mm at 1.2 px per mm (the photo holds 0.6; Haier serves nothing larger)
DW, DH = 672, 1790
SHADE = {"marine_karen": 0.92, "red_karen": 0.92}
DOORS = {
    # file, door x0..x1 (exclusive), cap top row (the crown), foot row, handle box, mark box
    "marine_karen": ("cmka_g01_front.jpg", 434, 769, 164, 1007, (447, 210, 483, 472), (579, 203, 623, 220)),
    "red_karen": ("crka_g01_front.jpg", 428, 765, 159, 1007, (441, 208, 474, 470), (573, 199, 618, 216)),
}


def save(img, name, q=88):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True, subsampling=0)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


def load(name):
    return np.asarray(Image.open(os.path.join(P, name)).convert("RGB")).astype(float)


def door(slug):
    f, x0, x1, top, foot, hb, mb = DOORS[slug]
    src = cv2.cvtColor(cv2.imread(os.path.join(P, f)), cv2.COLOR_BGR2RGB)
    a = src.astype(float)
    m = np.zeros(src.shape[:2], np.uint8)
    # the handle and the lock: the grey, white and black of the chrome inside their box (the print is saturated blue or red)
    hx0, hy0, hx1, hy1 = hb
    box = a[hy0:hy1, hx0:hx1]
    grey = (box.max(2) - box.min(2)) < 40
    m[hy0:hy1, hx0:hx1] = grey * 255
    # the mark: its light ink
    mx0, my0, mx1, my1 = mb
    mk = a[my0:my1, mx0:mx1]
    m[my0:my1, mx0:mx1] = np.maximum(m[my0:my1, mx0:mx1], (mk.min(2) > 150) * 255)
    m = cv2.dilate(m, np.ones((5, 5), np.uint8), iterations=2)
    info[f"{slug}_painted_px"] = int((m > 0).sum())
    src = cv2.inpaint(src, m, 6, cv2.INPAINT_TELEA)
    a = src.astype(float)
    # above the arched cap: each column repeats its first row of print (the cap is a 3D part; the corners are cut off)
    crop = a[top:foot, x0:x1].copy()
    for c in range(crop.shape[1]):
        col = crop[:, c]
        sat = np.where((col.max(1) - col.min(1)) > 45)[0]
        k = int(sat[0]) + 3 if len(sat) else 12
        crop[:k, c] = col[k]
    # the door's two outer columns are its painted edge: they take the third's colour
    crop[:, :2] = crop[:, 2:3]
    crop[:, -2:] = crop[:, -3:-2]
    img = cv2.resize(crop.astype(np.float32), (DW, DH), interpolation=cv2.INTER_LANCZOS4) * SHADE[slug]
    save(Image.fromarray(img.clip(0, 255).astype(np.uint8)), f"door_{slug}.jpg", q=90)
    info[f"{slug}_door_mean"] = [round(float(v), 1) for v in crop.reshape(-1, 3).mean(0)]
    if DBG:
        Image.fromarray(src).save(os.path.join(DBG, f"inpainted_{slug}.jpg"))


def logo():
    a = load("cmka_g01_front.jpg")
    box = a[205:219, 581:621].reshape(-1, 3)
    lum = box.mean(1)
    ink = tuple(int(round(v)) for v in box[lum >= 0.85 * lum.max()].mean(0))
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
    src = Image.open(os.path.join(P, "crka_g11_rear.jpg")).convert("RGB")
    save(src.crop((433, 167, 771, 845)).resize((540, 1084), Image.LANCZOS), "rear.jpg", q=86)
    save(src.crop((433, 845, 771, 1040)).resize((676, 390), Image.LANCZOS), "bay.jpg", q=86)


def fit_word(d, t, face, cap_px, max_w):
    size = int(cap_px * 1.6)
    while size > 6:
        f = ImageFont.truetype(AV, size, index=face)
        bb = d.textbbox((0, 0), t, font=f)
        if bb[3] - bb[1] <= cap_px * 1.02 and bb[2] - bb[0] <= max_w:
            return f, bb
        size -= 1
    return f, bb


def print_decal(name, parts, cap_mm, bar, icon=None):
    """grey print on clear plastic: words side by side, then a bar and an optional icon; 12 px per mm"""
    PX = 12
    cap = cap_mm * PX
    img = Image.new("RGBA", (4000, int(cap * 2.2)), (90, 92, 96, 0))
    d = ImageDraw.Draw(img)
    x = PAD
    y0 = int(cap * 0.6)
    for t, face, col in parts:
        f, bb = fit_word(d, t, face, cap, 3000)
        d.text((x - bb[0], y0 - bb[1]), t, font=f, fill=col)
        x += bb[2] - bb[0] + int(0.05 * cap)
    gap = int(0.9 * cap)
    x += gap
    bw = max(2, int(0.09 * cap))
    d.rectangle([x, y0 - int(0.25 * cap), x + bw, y0 + int(1.25 * cap)], fill=bar)
    x += bw + gap
    if icon:
        x = icon(d, x, y0, cap)
    img = img.crop((0, 0, x + PAD, img.height))
    save(img, name)
    info[name] = {"cap_mm": cap_mm, "px_per_mm": PX, "mm": [round(img.width / PX, 1), round(img.height / PX, 1)], "size": [img.width, img.height]}


def bottles(d, x, y0, cap):
    """two bottle outlines side by side, each with two bands across its body (Haier's g08 close-up)"""
    col = (104, 106, 110, 235)
    lw = max(2, int(0.08 * cap))
    h = 1.15 * cap
    for k in range(2):
        bx = x + k * 0.62 * cap
        w = 0.5 * cap
        top = y0 - 0.08 * cap
        neck = 0.16 * cap
        shoulder = top + 0.38 * h
        pts = [(bx + w / 2 - neck / 2, top), (bx + w / 2 - neck / 2, top + 0.2 * h), (bx, shoulder), (bx, top + h),
               (bx + w, top + h), (bx + w, shoulder), (bx + w / 2 + neck / 2, top + 0.2 * h), (bx + w / 2 + neck / 2, top)]
        d.line(pts + [pts[0]], fill=col, width=lw, joint="curve")
        for f in (0.68, 0.82):
            yy = top + f * h
            d.line([(bx, yy), (bx + w, yy)], fill=col, width=lw)
    return int(x + 0.62 * cap + 0.5 * cap + lw)


def colours():
    b = load("cmka_g03_34left.jpg")
    c = load("crka_g03_34left.jpg")
    med = lambda arr: [int(v) for v in np.median(arr.reshape(-1, 3), 0)]  # noqa: E731
    info["colours"] = {
        "marine_karen": {"side": med(b[300:900, 420:500]), "edge": med(b[300:900, 508:516])},
        "red_karen": {"side": med(c[300:900, 420:500]), "edge": med(c[300:900, 508:516])},
    }


for s in DOORS:
    door(s)
logo()
rear()
DARK, LIGHT = (78, 80, 84, 240), (128, 130, 134, 230)
print_decal("bottleguard.png", [("BOTTLE", 5, DARK), ("GUARD", 7, LIGHT)], 16.0, LIGHT, bottles)
print_decal("freshbox.png", [("FRESH", 2, DARK), ("BOX", 11, LIGHT)], 10.5, LIGHT)
colours()
json.dump(info, open(os.path.join(D, "colours.json"), "w"), indent=1)
print(json.dumps(info, indent=1)[:2000])
