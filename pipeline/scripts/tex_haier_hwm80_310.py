"""Textures for the Haier HWM80-310BKN 8 kg top-load washing machine (310 series, black).

usage: python3 tex_haier_hwm80_310.py <photos dir> <logos dir> <out dir> [--debug <dir>]
  photos:  haier_hwm80_310/haier/  Haier's own gallery for this body (1200 x 1200 renders, the same renders Haier India's
           HWM80-310BKN page shows):
             W020250527465426861079_1200.jpg  the top seen from the front and above, lid shut: the control panel
  logos:   haier.png (the Haier word mark)
  writes <out dir>/haier_hwm80_310/*

The control panel is the top cover's sloping front deck. Its print rows are straight lines in Haier's photo, so the deck is
a plane, and the photo is rectified onto it: u (mm across, 0 in the middle) and w (mm down the slope, 0 at the lid's front
edge in the middle; the texture spans u -260..260, w -13..68). Photo px: x = 603 + u * s, y = 716.5 + 1.581 * w, with s
1.80 px/mm at w 0 to 1.862 at w 68 (the top cover's 520 mm is 968 px at the deck's front edge; ESTIMATED from the photo).
The panel is drawn new on that plane at 7.2 px per mm: the deck is flat gloss black; every word is set again in Arial,
fitted to the box the word has on the rectified photo; the Haier mark is the brand's own outline; the five key frames and
the display window are drawn as shapes in their measured boxes; the coloured key icons, the step pictograms, their LED
marks, the small display icons and the Ultra Fresh Air and feature marks are the photo's own ink, cut from the enlarged
rectified photo with a hard threshold (as tex_haier_hwm70.py does). The same drawing at 12 px per mm is cut in two halves
(panel_a.jpg, panel_b.jpg) for the close-up decals (decals.json: each half's u, v rectangle on the deck's texture).
"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

args = list(sys.argv[1:])
DEBUG = None
if "--debug" in args:
    DEBUG = args[args.index("--debug") + 1]
    del args[args.index("--debug"):args.index("--debug") + 2]
    os.makedirs(DEBUG, exist_ok=True)
PHOTOS, LOGOS, OUT = args[:3]
P = os.path.join(PHOTOS, "haier_hwm80_310", "haier")
D = os.path.join(OUT, "haier_hwm80_310")
os.makedirs(D, exist_ok=True)
rng = np.random.default_rng(80310)
ARIAL = "/System/Library/Fonts/Supplemental/Arial.ttf"
ARIAL_B = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
ARIAL_N = "/System/Library/Fonts/Supplemental/Arial Narrow.ttf"
ARIAL_NB = "/System/Library/Fonts/Supplemental/Arial Narrow Bold.ttf"
ARIAL_BI = "/System/Library/Fonts/Supplemental/Arial Bold Italic.ttf"


def save(img, name, q=88):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True, subsampling=0)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


photo = np.asarray(Image.open(os.path.join(P, "W020250527465426861079_1200.jpg")).convert("RGB")).astype(np.float32)
U0, U1, W0, W1 = -260.0, 260.0, -13.0, 68.0      # the deck texture's extent on the plane, mm


def to_photo(u, w):
    s = 1.80 + (1.862 - 1.80) * w / 68.0
    return 603.0 + u * s, 716.5 + 1.581 * w


WHITE = (224, 224, 228)
BLACK = (10, 10, 11)


def T(u, w):
    return int(round((u - U0) * S)), int(round((w - W0) * S))


def put(alpha, colour, x0, y0):
    h, w = alpha.shape
    xs0, ys0 = max(0, x0), max(0, y0)
    xs1, ys1 = min(CW, x0 + w), min(CH, y0 + h)
    if xs1 <= xs0 or ys1 <= ys0:
        return
    a = alpha[ys0 - y0:ys1 - y0, xs0 - x0:xs1 - x0][..., None]
    canvas[ys0:ys1, xs0:xs1] = canvas[ys0:ys1, xs0:xs1] * (1 - a) + np.array(colour, np.float32) * a


def ink(win, thr, colour="photo", soft=10.0, gain=1.0):
    """copy the photo's ink inside a window (mm) as a hard-edged shape, in the photo's own colour per pixel or a flat one"""
    x0, y0 = T(win[0], win[1])
    x1, y1 = T(win[2], win[3])
    L = blum[y0:y1, x0:x1]
    a = np.clip((L - thr) / soft + 0.5, 0, 1).astype(np.float32)
    if colour == "photo":
        a3 = a[..., None]
        canvas[y0:y1, x0:x1] = canvas[y0:y1, x0:x1] * (1 - a3) + np.clip(big[y0:y1, x0:x1] * gain, 0, 255) * a3
        return
    put(a, colour, x0, y0)


def ink_box(win, thr):
    x0, y0 = T(win[0], win[1])
    x1, y1 = T(win[2], win[3])
    m = blum[y0:y1, x0:x1] > thr
    ys, xs = np.where(m)
    if not len(xs):
        raise SystemExit(f"no ink in {win}")
    return x0 + xs.min(), y0 + ys.min(), x0 + xs.max() + 1, y0 + ys.max() + 1


def render(text, font, px=200):
    f = ImageFont.truetype(font, px)
    img = Image.new("L", (int(f.getlength(text)) + px, px * 2), 0)
    ImageDraw.Draw(img).text((px // 2, px * 1.5), text, font=f, fill=255, anchor="ls")
    a = np.asarray(img).astype(np.float32) / 255
    ys, xs = np.where(a > 0.02)
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def word(text, win, font=ARIAL, thr=55, colour=WHITE):
    """the photo's word is not copied: the word is set again sharp in the box its ink takes"""
    bx0, by0, bx1, by1 = ink_box(win, thr)
    if colour == "peak":
        px = big[by0:by1, bx0:bx1].reshape(-1, 3)
        Lp = px.mean(1)
        c = px[Lp >= np.percentile(Lp, 96)].mean(0)
        colour = tuple(np.clip(c * 255.0 / max(c.max(), 1) * 0.86, 0, 255))     # the hue at full print brightness
    a = render(text, font)
    a = cv2.resize(a, (bx1 - bx0, by1 - by0), interpolation=cv2.INTER_AREA)
    put(a, colour, bx0, by0)


def rrect_alpha(w, h, r, stroke=None, k=4):
    """a rounded rectangle (filled, or its outline of `stroke` px) as an alpha mask w x h px, drawn at k x and reduced"""
    img = Image.new("L", (w * k, h * k), 0)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, w * k - 1, h * k - 1], radius=r * k, fill=255)
    if stroke:
        s_ = stroke * k
        d.rounded_rectangle([s_, s_, w * k - 1 - s_, h * k - 1 - s_], radius=max(1, (r - stroke) * k), fill=0)
    return cv2.resize(np.asarray(img).astype(np.float32) / 255, (w, h), interpolation=cv2.INTER_AREA)


def shape_box(box, colour, r_mm, stroke_mm=None):
    x0, y0 = T(box[0], box[1])
    x1, y1 = T(box[2], box[3])
    a = rrect_alpha(x1 - x0, y1 - y0, int(round(r_mm * S)), int(round(stroke_mm * S)) if stroke_mm else None)
    put(a, colour, x0, y0)


def draw_panel(px_mm):
    """the control panel drawn at px_mm px per mm on the deck plane; returns the canvas"""
    global S, CW, CH, big, blum, canvas
    S = px_mm
    CW, CH = int(round((U1 - U0) * S)), int(round((W1 - W0) * S))
    uu, ww = np.meshgrid(U0 + (np.arange(CW) + 0.5) / S, W0 + (np.arange(CH) + 0.5) / S)
    X, Y = to_photo(uu, ww)
    big = cv2.remap(photo, X.astype(np.float32), Y.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    blum = big.mean(2)
    canvas = np.zeros((CH, CW, 3), np.float32)
    canvas[...] = BLACK
    canvas += rng.normal(0, 0.5, (CH, CW, 1))

    # the Haier mark (the brand's own outline) and "8.0 kg" under it, white. On this panel the mark is printed in italics:
    # its upright strokes lean about 12 degrees on the rectified photo (ESTIMATED), so the brand's outline is sheared to match
    logo = np.asarray(Image.open(os.path.join(LOGOS, "haier.png")).convert("RGBA")).astype(np.float32)[..., 3] / 255
    ys, xs = np.where(logo > 0.05)
    logo = logo[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    sh = np.tan(np.radians(12))
    lh, lw = logo.shape
    logo = cv2.warpAffine(logo, np.float32([[1, -sh, sh * lh], [0, 1, 0]]), (int(lw + sh * lh) + 2, lh), flags=cv2.INTER_CUBIC)
    lb = ink_box((-220, 15, -179, 27), 70)
    put(cv2.resize(logo, (lb[2] - lb[0], lb[3] - lb[1]), interpolation=cv2.INTER_AREA), WHITE, lb[0], lb[1])
    word("8.0 kg", (-208, 27.2, -192, 33), font=ARIAL_BI)

    # the programme list: an LED slit before each name
    for (txt, u0, u1), (wa, wb) in [(p, (17.8, 21.9)) for p in (("Smart", -102.2, -91.8), ("Quick", -79.7, -69.5),
                                                                 ("Heavy", -57.4, -46.0), ("Delicate", -34.6, -20.4))] + \
                                   [(p, (27.9, 32.2)) for p in (("Shirt", -102.7, -94.3), ("Blanket", -80.1, -66.9),
                                                                 ("Spin", -57.5, -49.2), ("Tub Clean", -34.6, -19.6))]:
        word(txt, (u0, wa, u1, wb))
    for u in (-104.0, -81.5, -58.6, -36.0):
        for (wa, wb) in ((18.2, 21.4), (28.6, 31.8)):
            ink((u - 1.1, wa, u + 1.1, wb), 55, colour=WHITE)

    # the display window and the small icons either side of it
    shape_box((-9.4, 16.4, 11.5, 32.9), (60, 60, 62), 1.2)
    ink((-18.0, 15.0, -11.6, 33.2), 50)
    ink((14.6, 15.0, 19.6, 33.2), 50)

    # the five wash steps: an LED mark, the pictogram, the name
    for led, pic, (txt, wu0, wu1) in [((24.0, 29.6), (30.4, 40.4), ("Water level", 27.1, 44.4)),
                                      ((43.7, 49.3), (50.4, 60.4), ("Soak", 51.4, 59.6)),
                                      ((63.3, 68.9), (69.9, 80.9), ("Wash", 71.1, 80.6)),
                                      ((82.9, 88.6), (90.7, 100.4), ("Rinse", 91.0, 100.4)),
                                      ((102.5, 108.1), (108.4, 121.0), ("Spin", 111.6, 119.0))]:
        ink((led[0], 17.3, led[1], 22.6), 40, gain=1.25)
        ink((pic[0], 16.5, pic[1], 27.1), 45, gain=1.1)
        word(txt, (wu0, 27.2, wu1, 31.2))

    # the five keys: white frames (shapes), the coloured icons (photo ink), the names and second functions
    keys = [(-74.1, -50.9, "Program", "* Delay", WHITE), (-42.4, -19.2, "Optional", "* Child Lock", "peak"),
            (-10.4, 12.8, "DIY", "* Ultra Fresh Air", WHITE), (21.6, 44.9, "Start/Pause", None, WHITE),
            (53.6, 76.9, "Power", None, WHITE)]
    for u0, u1, name, sub, col in keys:
        shape_box((u0, 37.4, u1, 50.1), WHITE, 2.4, 0.75)
        ink((u0 + 5.6, 38.8, u1 - 5.6, 49.0), 45, gain=1.15)
        word(name, (u0 + 0.6, 51.2, u1 - 0.6, 55.6), colour=col)
        if sub:
            word(sub, (u0 + 0.6, 55.7, u1 - 0.4, 58.9))
    word("* Hold 3 seconds", (-92.6, 51.0, -73.6, 53.2))
    word("for extra function", (-91.0, 53.25, -73.4, 55.5))

    # Ultra Fresh Air: the jacket-and-air mark (photo ink) and its name; the four feature marks with rules between
    ink((188.8, 2.4, 219.6, 19.4), 45, gain=1.15)
    word("ULTRA FRESH AIR", (185.4, 19.5, 216.2, 22.9), font=ARIAL_B)
    ink((167.2, 24.6, 178.6, 34.2), 50, colour=WHITE)
    ink((183.2, 24.6, 195.6, 34.0), 50, colour=WHITE)
    ink((201.6, 24.8, 212.0, 34.2), 50, colour=WHITE)
    ink((218.6, 25.6, 234.0, 34.1), 50, colour=WHITE)
    for u in (180.8, 197.45, 216.2):
        ink((u - 1.2, 26.6, u + 1.2, 34.9), 50, colour=WHITE)
    for txt, win in [("FUZZY", (168.8, 34.3, 177.6, 37.0)), ("N.Z.P", (185.3, 34.1, 191.6, 37.0)),
                     ("AUTO RESTART", (199.4, 34.2, 216.1, 37.0)), ("OCEANUS WAVE", (218.3, 34.3, 235.5, 37.1))]:
        word(txt, win, font=ARIAL_NB)
    return canvas


canvas = draw_panel(7.2)
pan = Image.fromarray(np.clip(canvas, 0, 255).astype(np.uint8))
save(pan, "panel.jpg", q=90)
if DEBUG:
    ph = Image.fromarray(np.clip(big, 0, 255).astype(np.uint8))
    st = Image.new("RGB", (CW, CH * 2))
    st.paste(ph, (0, 0)); st.paste(pan, (0, CH))
    st.save(os.path.join(DEBUG, "panel_compare.jpg"), quality=85)

# ───────────────────────── the close-up print: the panel at 12 px per mm, in two halves ─────────────────────────
HI, TEX_MAX = 12.0, 4096
hi = draw_panel(HI)
img = Image.fromarray(np.clip(hi, 0, 255).astype(np.uint8))
Wd = hi.shape[1]
lo_, hi_ = Wd - TEX_MAX + 16, TEX_MAX - 16
inkc = (hi.max(2) > 60).sum(0).astype(np.float32)
inkc = np.convolve(inkc, np.ones(25), "same")
cut = int(lo_ + np.argmin(inkc[lo_:hi_]))
rects = {}
for key, (name, a0, a1) in {"panelA": ("panel_a.jpg", 0, cut), "panelB": ("panel_b.jpg", cut, Wd)}.items():
    img.crop((a0, 0, a1, img.height)).save(os.path.join(D, name), quality=88, subsampling=0, optimize=True)
    rects[key] = {"file": name, "rect": [a0 / Wd, 0, a1 / Wd, 1]}
with open(os.path.join(D, "decals.json"), "w") as f:
    json.dump({**rects, "plane": {"u": [U0, U1], "w": [W0, W1]}}, f, indent=1)
print("wrote panel_a.jpg, panel_b.jpg", img.size, "cut at", cut, "px; ink there", float(inkc[cut]))

# ───────────────────────── inside ─────────────────────────
# the Pillow Drum: Haier's lid-up render shows dark grey square pillows in rows on a black drum (the same pillow drum as the
# 306 series: Haier gives 560 protrusions and 2.2 mm holes for it). One tile = 4 x 4 pillows of about 31 mm (ESTIMATED, as
# tex_haier_hwm70.py draws it), drawn as the shading of a raised cushion, in this drum's dark grey.
N, PILL = 4, 128
tile = np.zeros((N * PILL, N * PILL), np.float32)
u = (np.arange(PILL) + 0.5) / PILL * 2 - 1
UU, VV = np.meshgrid(u, u)
cush = np.clip(1 - (np.abs(UU) ** 4 + np.abs(VV) ** 4) ** 0.25, 0, 1) ** 0.6
shade = 0.45 + 0.55 * cush - 0.15 * np.clip(UU + VV, -1, 1) * cush
for i in range(N):
    for j in range(N):
        tile[i * PILL:(i + 1) * PILL, j * PILL:(j + 1) * PILL] = shade
hole = PILL * 2.2 / 31 / 2
yy, xx = np.mgrid[0:N * PILL, 0:N * PILL]
for i in range(N + 1):
    for j in range(N + 1):
        d = np.hypot(xx - j * PILL, yy - i * PILL)
        tile = np.where(d < hole, 0.15, tile)
tile = cv2.GaussianBlur(tile, (0, 0), 0.8)
drum = np.stack([tile * 74, tile * 76, tile * 80], -1)
save(Image.fromarray(np.clip(drum, 0, 255).astype(np.uint8)).resize((256, 256), Image.LANCZOS), "drum.jpg")
