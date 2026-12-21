"""Textures for the Haier HWM90-688S8 9 kg top-load washing machine (688 series, Oceanus Wave Drum). ESTIMATED build.

usage: python3 tex_haier_hwm90_688.py <photos dir> <logos dir> <out dir> [--debug <dir>]
  photos:  haier_hwm90_688/sangeetha/3.png   the top of the machine seen from the front and above, in Sangeetha's listing for
           this exact code (1000 x 1000 px). The listing's pictures are a Haier render of the 8 kg 688 sister model: its panel
           prints "8.0 kg", which is dropped here (this machine is 9 kg).
  logos:   haier.png (the Haier word mark)
  writes <out dir>/haier_hwm90_688/*

The console's sloped black face is rectified from the photo (corners at photo (166,248), (829,248), (838,356), (156,356):
550 mm wide at the top, its slant height ESTIMATED at 88 mm from the face's aspect in the photo) and drawn new at 12 px per mm:
every word is set again in Arial Bold at the place the photo has it (positions read off the photo and converted through the
rectification; the words themselves are the ones Haier's user manual prints for the 688 non-heater panel, "Applicable for C8 &
688 Non Heater Series"); the Haier mark is the brand's own outline; key frames, LED bars, lines and the display window are
shapes; the coloured key pictures, the small line icons, the Ultra Fresh Air picture and the four badges are the photo's own
ink, enlarged (they are soft at the 4-degree close-up: the photo has them at about 1.2 px per mm).
"""
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

args = list(sys.argv[1:])
opt = {}
for k in ("--debug",):
    if k in args:
        i = args.index(k)
        opt[k] = args[i + 1]
        del args[i:i + 2]
PHOTOS, LOGOS, OUT = args[:3]
P = os.path.join(PHOTOS, "haier_hwm90_688", "sangeetha")
D = os.path.join(OUT, "haier_hwm90_688")
os.makedirs(D, exist_ok=True)
ARIAL_B = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"

FW, FH = 550, 88
PX = 12
CW, CH = FW * PX, FH * PX


def save(img, name, q=88):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


im = Image.open(os.path.join(P, "3.png")).convert("RGBA")
bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
bg.alpha_composite(im)
photo = np.asarray(bg.convert("RGB"))
src = np.float32([[166, 248], [829, 248], [838, 356], [156, 356]])
dst = np.float32([[0, 0], [CW, 0], [CW, CH], [0, CH]])
Hm = cv2.getPerspectiveTransform(src, dst)
big_photo = cv2.resize(photo, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC)
H4 = Hm @ np.diag([0.25, 0.25, 1.0])
rect = cv2.warpPerspective(big_photo, H4, (CW, CH), flags=cv2.INTER_CUBIC).astype(np.float32)
rlum = rect.mean(2)

canvas = np.empty((CH, CW, 3), np.float32)
canvas[:] = (9, 9, 10)
WHITE = (234, 234, 236)


def pt(x, y):
    v = Hm @ np.array([x, y, 1.0])
    return v[0] / v[2], v[1] / v[2]


def pbox(x0, y0, x1, y1):
    a = [pt(x0, y0), pt(x1, y0), pt(x1, y1), pt(x0, y1)]
    xs, ys = [p[0] for p in a], [p[1] for p in a]
    return int(round(min(xs))), int(round(min(ys))), int(round(max(xs))), int(round(max(ys)))


def put(alpha, colour, x0, y0):
    h, w = alpha.shape
    xs0, ys0, xs1, ys1 = max(0, x0), max(0, y0), min(CW, x0 + w), min(CH, y0 + h)
    if xs1 <= xs0 or ys1 <= ys0:
        return
    a = alpha[ys0 - y0:ys1 - y0, xs0 - x0:xs1 - x0][..., None]
    if isinstance(colour, np.ndarray) and colour.ndim == 3:
        c = colour[ys0 - y0:ys1 - y0, xs0 - x0:xs1 - x0]
    else:
        c = np.array(colour, np.float32)
    canvas[ys0:ys1, xs0:xs1] = canvas[ys0:ys1, xs0:xs1] * (1 - a) + c * a


def text_alpha(text, size_mm, bold=True, spacing=0.0):
    """alpha of the text at a font size in mm (px = size * PX), cropped to its ink"""
    f = ImageFont.truetype(ARIAL_B, int(round(size_mm * PX * 4)))
    if spacing:
        w = sum(f.getlength(c) for c in text) + spacing * size_mm * PX * 4 * (len(text) - 1)
        l, t, r, b = f.getbbox(text)
        im = Image.new("L", (int(w) + 80, b - t + 80), 0)
        d = ImageDraw.Draw(im)
        x = 40
        for c in text:
            d.text((x, 40 - t), c, font=f, fill=255)
            x += f.getlength(c) + spacing * size_mm * PX * 4
    else:
        l, t, r, b = f.getbbox(text)
        im = Image.new("L", (r - l + 80, b - t + 80), 0)
        ImageDraw.Draw(im).text((40 - l, 40 - t), text, font=f, fill=255)
    a = np.asarray(im)
    ys, xs = np.where(a > 0)
    a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    return cv2.resize(a.astype(np.float32) / 255, (max(1, a.shape[1] // 4), max(1, a.shape[0] // 4)), interpolation=cv2.INTER_AREA)


def word(text, x0=None, x1=None, yc=0, align="left", size=3.5, colour=WHITE, spacing=0.0):
    """a word whose photo-space anchor is x0 (left), x1 (right) or both (centred on their middle) and centre line yc"""
    a = text_alpha(text, size, spacing=spacing)
    h, w = a.shape
    if align == "left":
        px, _ = pt(x0, yc)
        px = int(round(px))
    elif align == "right":
        px, _ = pt(x1, yc)
        px = int(round(px - w))
    else:
        px, _ = pt((x0 + x1) / 2, yc)
        px = int(round(px - w / 2))
    _, py = pt((x0 if x0 is not None else x1), yc)
    put(a, colour, px, int(round(py - h / 2)))


def rbar(x0, y0, x1, y1, colour, r=0.0):
    bx0, by0, bx1, by1 = pbox(x0, y0, x1, y1)
    put(np.ones((by1 - by0, bx1 - bx0), np.float32), colour, bx0, by0)


def line(x0, x1, y, colour=(150, 150, 152), t=0.45):
    bx0, by0, bx1, by1 = pbox(x0, y, x1, y)
    h = max(2, int(round(t * PX)))
    put(np.ones((h, bx1 - bx0), np.float32), colour, bx0, (by0 + by1) // 2 - h // 2)


def frame(x0, y0, x1, y1, stroke=0.75, colour=(176, 176, 180)):
    bx0, by0, bx1, by1 = pbox(x0, y0, x1, y1)
    k = 4
    w, h = (bx1 - bx0) * k, (by1 - by0) * k
    imd = Image.new("L", (w, h), 0)
    s = stroke * PX * k
    ImageDraw.Draw(imd).rounded_rectangle([s / 2, s / 2, w - s / 2, h - s / 2], radius=0.27 * h, outline=255, width=int(s))
    put(cv2.resize(np.asarray(imd, np.float32) / 255, (bx1 - bx0, by1 - by0), interpolation=cv2.INTER_AREA), colour, bx0, by0)


def art(x0, y0, x1, y1, thr=38):
    """the photo's own ink: where its pixels stand off the black ground"""
    bx0, by0, bx1, by1 = pbox(x0, y0, x1, y1)
    L = rlum[by0:by1, bx0:bx1]
    a = np.clip((L - thr) / 22.0, 0, 1).astype(np.float32)
    put(a, rect[by0:by1, bx0:bx1], bx0, by0)


# 1. the Haier mark (the capacity print under it is left off: this machine is 9 kg)
bx0, by0, bx1, by1 = pbox(199, 284, 254, 296)
logo = Image.open(os.path.join(LOGOS, "haier.png")).convert("RGBA")
la = np.asarray(logo)[..., 3]
ys, xs = np.where(la > 20)
la = la[ys.min():ys.max() + 1, xs.min():xs.max() + 1].astype(np.float32) / 255
put(cv2.resize(la, (bx1 - bx0, by1 - by0), interpolation=cv2.INTER_AREA), WHITE, bx0, by0)

# 2. keys with their pictures and words
for fr in [(297, 279, 327, 299), (373.7, 305.7, 407.5, 322), (480.3, 306, 513.9, 322.9), (586.3, 305.8, 620, 322.5),
           (666, 279.5, 695.5, 298.7)]:
    frame(*fr)
art(304, 283, 321, 296)                                  # Start/Pause: its green picture
art(381, 309, 400, 319)                                  # Process
art(488, 309, 506, 320)                                  # DIY
art(594, 309, 612, 319)                                  # Program
art(672, 283, 690, 295)                                  # Power
word("Start/Pause", 297.5, 325, 305, "centre", 3.1)
word("Process", 380, 400, 325, "centre", 3.4)
word("DIY", 492.1, 500.7, 325, "centre", 3.4)
word("Program", 593.8, 613.8, 325.5, "centre", 3.4)
word("Power", 675, 689, 304.8, "centre", 3.1)

# 3. left list: Water Level / Wash Time / Rinse Time / Spin Time / Delay with their LED bars
rows = [272.3, 278.8, 285.1, 291.8, 298.3]
for t, yc in zip(["Water Level", "Wash Time", "Rinse Time", "Spin Time", "Delay"], rows):
    word(t, None, 387.2, yc, "right", 3.9)
    rbar(389.8, yc - 1.7, 391.2, yc + 1.7, (205, 205, 208))
word("Water Level", 423.6, 451.4, 266.1, "centre", 3.4)
for t, yc in zip(["9–10", "7–8", "5–6", "3–4", "1–2"], [272.4, 279, 285.2, 291.6, 297.8]):
    word(t, 432.6, 442.4, yc, "centre", 3.9)

# 4. display window with its headings, Child Lock dot
word("Remaining Minutes", 473.6, 517.9, 271.9, "centre", 3.9)
rbar(479.7, 276, 513.6, 293.1, (204, 204, 206))
bx0, by0, bx1, by1 = pbox(478.3, 295, 480.7, 297)
yy, xx = np.mgrid[0:by1 - by0, 0:bx1 - bx0]
put(((xx - (bx1 - bx0) / 2) ** 2 + (yy - (by1 - by0) / 2) ** 2 <= ((min(bx1 - bx0, by1 - by0)) / 2) ** 2).astype(np.float32), WHITE, bx0, by0)
word("Child Lock", 484.3, 508.6, 296, "centre", 3.5)

# 5. detergent column (the five cups are the photo's ink)
word("Detergent", 527.9, 551.1, 266.1, "centre", 3.4)
art(534, 270, 547, 301)

# 6. right lists
for t, yc, xr in [("Flash", 268.6, 596.2), ("Deep Clean", 273.1, 596.2), ("Wool", 281.4, 596.2), ("Delicate", 289.4, 596.2),
                  ("Air Dry", 297.4, 596.2)]:
    word(t, None, xr, yc, "right", 3.9)
for t, yc in [("Normally on", 268.8), ("Normal", 273.3), ("Heavy", 281.8), ("Spin", 289.5), ("Quick", 297.5)]:
    word(t, 605, None, yc, "left", 3.9)
for yc in [268.7, 281.6, 289.5, 297.5]:
    rbar(601.2, yc - 1.7, 602.4, yc + 1.7, (205, 205, 208))
rbar(601.2, 271.4, 602.4, 274.8, (205, 205, 208))
rbar(596.8, 271.4, 598.2, 274.8, (88, 150, 218))         # the blue LED bar beside Deep Clean

# 7. Child Lock and Tub Clean links between the keys
line(417, 433, 314.3)
line(452.9, 470, 314.3)
line(519.7, 548.6, 314.3)
line(557, 579.3, 314.3)
art(437.8, 305.5, 448.8, 316.5)                          # the lock
art(548.8, 309.8, 555.6, 315)                            # the tub
word("Child Lock", 433, 453.6, 318.9, "centre", 3.0)
word("Tub Clean", 543.6, 562.1, 317.4, "centre", 3.0)

# 8. Ultra Fresh Air picture, its words, the four badges and the strip's words
art(738, 276, 794, 302)
word("ULTRA FRESH AIR", 735.5, 778.8, 304.8, "centre", 3.2)
art(709, 311, 812, 330)
word("ULTRA FRESH AIR", 455.7, 532.1, 352.1, "centre", 3.9, spacing=0.12)

out = np.clip(canvas, 0, 255).astype(np.uint8)
save(Image.fromarray(out[:, :CW // 2]), "panel_l.jpg", q=90)
save(Image.fromarray(out[:, CW // 2:]), "panel_r.jpg", q=90)
if "--debug" in opt:
    cmp = np.vstack([cv2.resize(rect.astype(np.uint8), (CW // 3, CH // 3)), cv2.resize(out, (CW // 3, CH // 3))])
    Image.fromarray(cmp).save(os.path.join(opt["--debug"], "panel_cmp.png"))
    Image.fromarray(out).crop((0, 0, 3300, CH)).save(os.path.join(opt["--debug"], "panel_full_l.png"))

# ───────────────────────── drum, detergent print ─────────────────────────
# the drum: rounded pillows in rows on a light grey wall (as on every Haier Oceanus Wave Drum picture; no pillow count is
# published, pillow sizes ESTIMATED as for the HWM110 build: ~30 mm wide, ~33 mm tall)
NP, PW, PH = 4, 120, 132
tile = np.zeros((NP * PH, NP * PW), np.float32)
uu = (np.arange(PW) + 0.5) / PW * 2 - 1
vv = (np.arange(PH) + 0.5) / PH * 2 - 1
UU, VV = np.meshgrid(uu, vv)
cush = np.clip(1 - (np.abs(UU) ** 3 + np.abs(VV) ** 3) ** (1 / 3), 0, 1) ** 0.5
shade = 0.66 + 0.34 * cush - 0.14 * np.clip(UU + VV, -1, 1) * cush
for i in range(NP):
    for j in range(NP):
        tile[i * PH:(i + 1) * PH, j * PW:(j + 1) * PW] = shade
yy, xx = np.mgrid[0:NP * PH, 0:NP * PW]
for i in range(NP + 1):
    for j in range(NP + 1):
        tile = np.where(np.hypot(xx - j * PW, yy - i * PH) < 5, 0.2, tile)
tile = cv2.GaussianBlur(tile, (0, 0), 0.8)
drum = np.stack([tile * 196, tile * 198, tile * 203], -1)
save(Image.fromarray(np.clip(drum, 0, 255).astype(np.uint8)).resize((256, 256), Image.LANCZOS), "drum.jpg")

# the detergent box print under the box in the well: "Powder Detergent" (the photo's word), 12 px per mm
tw = text_alpha("Powder Detergent", 2.6)
th_, tw_ = tw.shape
rgba = np.zeros((th_ + 8, tw_ + 8, 4), np.uint8)
rgba[..., :3] = 214
rgba[4:4 + th_, 4:4 + tw_, 3] = np.clip(tw * 255, 0, 255).astype(np.uint8)
save(Image.fromarray(rgba, "RGBA"), "detergent_print.png")
print("print size mm", tw_ / PX, th_ / PX)
