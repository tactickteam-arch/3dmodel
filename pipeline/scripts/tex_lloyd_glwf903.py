"""Textures and layout for the Lloyd front-load washers GLWF903TAGGB (Tru Auto Dos 9 kg) and GLWF703TSGGB (Tru Slim 7 kg).

usage: python3 tex_lloyd_glwf903.py <photos dir> <logos dir> <out dir> [903|703]      (tex_lloyd_glwf703.py runs it for 703)
  photos: lloyd_glwf903/front.jpg   Lloyd's straight-on picture of the GLWF903TAGGB (havells.com, 1200 px)
          lloyd_glwf<model>/label_src.jpg  the model's own BEE label graphic on Lloyd's page
          lloyd_glwf703/touch_panel.jpg    the GLWF703TSGGB's own panel close-up (the words that differ from the 903's)
  logos:  logos/lloyd.png (alpha) is Lloyd's wordmark
  writes <out dir>/lloyd_glwf<model>/*.jpg|png and layout.json (positions in metres, for the builder)

Both models are 59.5 W x 85.0 H cm (Lloyd's pages), one front. The straight-on picture exists for the 903 only (the 703's pictures
are 3/4 views and infographics), so the 703's front geometry is measured on the 903's picture (same published width and height,
same panel layout in the 703's own 3/4 pictures); the words that differ (TRU-SLIM, Boost) come from the 703's own pictures.
Scale: the machine spans columns 241-1001 (760 px for 595 mm: 1.2773 px per mm) and rows 49-1134 for 850 mm.
Text: every word is set again in Avenir Next or Arial and fitted to its ink box on the picture (3-4 px tall letters there, so the
boxes are placed from the picture and refined by ink()); the Lloyd wordmark is Lloyd's own file.
"""
import json
import math
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

PHOTOS, LOGOS, OUT = sys.argv[1:4]
MODEL = sys.argv[4] if len(sys.argv) > 4 else "903"
SLUG = f"lloyd_glwf{MODEL}"
SRC = os.path.join(PHOTOS, SLUG)
SRC903 = os.path.join(PHOTOS, "lloyd_glwf903")
D = os.path.join(OUT, SLUG)
os.makedirs(D, exist_ok=True)
ARIAL = "/System/Library/Fonts/Supplemental/Arial.ttf"
NARROW = "/System/Library/Fonts/Supplemental/Arial Narrow.ttf"
AVENIR = "/System/Library/Fonts/Avenir Next.ttc"
MASK = 240
W_MM, H_MM = 595.0, 850.0
D_MM = {"903": 600.0, "703": 470.0}[MODEL]
PPM = 760.0 / W_MM                  # 1.2773 px per mm on Lloyd's front picture
C0, C1, CXP = 241.0, 1001.0, 621.0   # cabinet columns and centre line
TOP = 49.0                           # the top plate's upper edge (850 mm)
T = 12.0
K = T / PPM


def mx(col):
    return round((col - CXP) / PPM / 1000, 5)


def my(row):
    return round((H_MM - (row - TOP) / PPM) / 1000, 5)


def save(img, name, q=90):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size)


ph = np.asarray(Image.open(os.path.join(SRC903, "front.jpg")).convert("RGB")).astype(np.float32)
grey = ph.mean(-1)


def text_mask(s, px, path, index=0):
    f = ImageFont.truetype(path, max(4, round(px)), index=index)
    w = int(f.getlength(s) + px * 2)
    h = int(px * 2.2)
    im = Image.new("L", (w, h), 0)
    ImageDraw.Draw(im).text((px * 0.5, px * 0.4), s, font=f, fill=255)
    a = np.asarray(im).astype(np.float32) / 255
    ys, xs = np.where(a > 0.3)
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def blend(canvas, m, X, Y, colour):
    h, w = m.shape
    xa, ya, xb, yb = max(0, X), max(0, Y), min(canvas.shape[1], X + w), min(canvas.shape[0], Y + h)
    if xb <= xa or yb <= ya:
        return
    a = np.clip(m[ya - Y:yb - Y, xa - X:xb - X], 0, 1)[..., None]
    canvas[ya:yb, xa:xb] = canvas[ya:yb, xa:xb] * (1 - a) + np.array(colour, np.float32) * a


def put(canvas, m, box, origin, colour, keep="w", align="c"):
    """Scales a mask into a photo box (photo px x0, y0, x1, y1) on a texture whose top left is the photo point `origin`."""
    bx0, by0, bx1, by1 = [(v - o) * K for v, o in zip(box, origin * 2)]
    bw, bh = bx1 - bx0, by1 - by0
    h, w = m.shape
    k = bw / w if keep == "w" else bh / h if keep == "h" else min(bw / w, bh / h)
    nw, nh = max(1, round(w * k)), max(1, round(h * k))
    if keep == "xy":                # stretched to the box both ways (a measured ink box)
        nw, nh = max(1, round(bw)), max(1, round(bh))
    mm = cv2.resize(m.astype(np.float32), (nw, nh), interpolation=cv2.INTER_AREA)
    X = bx0 if align == "l" else bx1 - nw if align == "r" else (bx0 + bx1) / 2 - nw / 2
    blend(canvas, mm, round(X), round((by0 + by1) / 2 - nh / 2), colour)


def word(canvas, s, box, origin, colour, align="c"):
    """A word fitted to its photo ink box by width, in Arial or Arial Narrow, whichever gives the photo's letter height."""
    bw, bh = box[2] - box[0], box[3] - box[1]
    best = None
    for path in (ARIAL, NARROW):
        mm = text_mask(s, 80, path)
        hh = mm.shape[0] * bw / mm.shape[1]
        if best is None or abs(hh - bh) < best[0]:
            best = (abs(hh - bh), path, mm)
    k = bw * K / best[2].shape[1]
    put(canvas, text_mask(s, 80 * k, best[1]), box, origin, colour, keep="w", align=align)


# ── icons, drawn at 20 px per unit then fitted into their photo boxes ──


def icon(kind):
    S = 200
    im = Image.new("L", (S, S), 0)
    d = ImageDraw.Draw(im)
    L = 14
    if kind == "hourglass":
        d.polygon([(50, 10), (150, 10), (110, 100), (150, 190), (50, 190), (90, 100)], outline=255, width=L)
        d.line([(40, 10), (160, 10)], fill=255, width=L)
        d.line([(40, 190), (160, 190)], fill=255, width=L)
    elif kind == "kg":
        f = ImageFont.truetype(ARIAL, 150)
        d.text((100, 100), "Kg", font=f, fill=255, anchor="mm")
    elif kind in ("box", "box_lit"):
        d.rectangle([12, 12, 188, 188], outline=255, width=L)
        d.polygon([(55, 55), (85, 45), (100, 60), (115, 45), (145, 55), (150, 95), (130, 95), (130, 150), (70, 150), (70, 95), (50, 95)], outline=255, width=10)
        if kind == "box_lit":
            d.rectangle([12, 12, 188, 188], fill=255)
            d.polygon([(55, 55), (85, 45), (100, 60), (115, 45), (145, 55), (150, 95), (130, 95), (130, 150), (70, 150), (70, 95), (50, 95)], fill=0)
    elif kind == "drop":
        d.ellipse([20, 70, 180, 196], fill=255)
        d.polygon([(100, 0), (30, 110), (170, 110)], fill=255)
        d.ellipse([62, 112, 138, 172], fill=0)
    elif kind == "lock":
        d.rounded_rectangle([20, 90, 180, 196], 18, fill=255)
        d.arc([45, 8, 155, 150], 180, 360, fill=255, width=26)
        d.line([(45, 78), (45, 100)], fill=255, width=26)
        d.line([(155, 78), (155, 100)], fill=255, width=26)
        d.ellipse([86, 120, 114, 148], fill=0)
    elif kind == "door":
        d.ellipse([12, 12, 188, 188], outline=255, width=L)
        d.pieslice([12, 12, 188, 188], 270, 90, fill=255)
    elif kind == "wifi":
        for r in (90, 62, 34):
            d.arc([100 - r * 1.1, 150 - r, 100 + r * 1.1, 150 + r], 215, 325, fill=255, width=22)
        d.ellipse([86, 150, 114, 178], fill=255)
    elif kind == "delay":
        d.arc([20, 20, 180, 180], 300, 230, fill=255, width=L)
        d.polygon([(30, 30), (70, 40), (35, 75)], fill=255)
        d.line([(100, 60), (100, 105), (130, 125)], fill=255, width=L)
    elif kind == "playpause":
        d.polygon([(10, 10), (110, 100), (10, 190)], outline=255, width=L)
        d.rectangle([132, 10, 150, 190], fill=255)
        d.rectangle([172, 10, 190, 190], fill=255)
    elif kind == "house":
        d.line([(30, 95), (100, 25), (170, 95)], fill=255, width=L)
        d.line([(50, 80), (50, 185), (150, 185), (150, 80)], fill=255, width=L)
        d.arc([128, 2, 196, 70], 280, 350, fill=255, width=8)
        d.arc([148, 22, 176, 50], 280, 350, fill=255, width=8)
    elif kind == "lock_small":
        d.rounded_rectangle([40, 95, 160, 190], 12, fill=255)
        d.arc([60, 25, 140, 140], 180, 360, fill=255, width=22)
        d.line([(60, 80), (60, 100)], fill=255, width=22)
        d.line([(140, 80), (140, 100)], fill=255, width=22)
    a = np.asarray(im).astype(np.float32) / 255
    ys, xs = np.where(a > 0.3)
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


SEG = {"0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "8": "abcdefg"}


def seven(ch, thick):
    """A seven-segment digit as hexagonal bars (the display's own kind of figure), 100 x 180 units."""
    im = Image.new("L", (110, 190), 0)
    d = ImageDraw.Draw(im)
    t = thick
    def bar(x0, y0, x1, y1):
        if x1 - x0 > y1 - y0:
            c = (y0 + y1) / 2
            d.polygon([(x0, c), (x0 + t / 2, y0), (x1 - t / 2, y0), (x1, c), (x1 - t / 2, y1), (x0 + t / 2, y1)], fill=255)
        else:
            c = (x0 + x1) / 2
            d.polygon([(c, y0), (x1, y0 + t / 2), (x1, y1 - t / 2), (c, y1), (x0, y1 - t / 2), (x0, y0 + t / 2)], fill=255)
    g = 3
    P = {"a": (5 + g, 5, 105 - g, 5 + t), "g": (5 + g, 95 - t / 2, 105 - g, 95 + t / 2), "d": (5 + g, 185 - t, 105 - g, 185),
         "f": (5, 5 + g, 5 + t, 95 - g), "b": (105 - t, 5 + g, 105, 95 - g), "e": (5, 95 + g, 5 + t, 185 - g), "c": (105 - t, 95 + g, 105, 185 - g)}
    for s in SEG[ch]:
        bar(*P[s])
    a = np.asarray(im).astype(np.float32) / 255
    return a


def ink(hint, rel=0.35):
    """The tight ink box (photo px) of the bright print inside a hint box: pixels above the local background by `rel` of the
    way to the brightest."""
    x0, y0, x1, y1 = [int(round(v)) for v in hint]
    g = grey[y0:y1, x0:x1]
    bg = np.median(g)
    thr = bg + rel * (g.max() - bg)
    ys, xs = np.where(g > thr)
    assert len(xs), f"no ink in {hint}"
    return (x0 + xs.min(), y0 + ys.min(), x0 + xs.max() + 1, y0 + ys.max() + 1)




def icon2(kind):
    S = 200
    im = Image.new("L", (S, S), 0)
    d = ImageDraw.Draw(im)
    L = 14
    if kind == "power":
        d.arc([22, 30, 178, 186], 300, 240, fill=255, width=16)
        d.line([(100, 4), (100, 98)], fill=255, width=16)
    elif kind == "heart":
        d.line([(100, 180), (25, 100), (25, 60), (50, 35), (80, 40), (100, 65), (120, 40), (150, 35), (175, 60), (175, 100), (100, 180)], fill=255, width=L, joint="curve")
    elif kind == "cycle":
        d.arc([20, 20, 180, 180], 40, 330, fill=255, width=L)
        d.polygon([(150, 18), (185, 70), (120, 62)], fill=255)
    elif kind == "plus":
        d.line([(100, 20), (100, 180)], fill=255, width=34)
        d.line([(20, 100), (180, 100)], fill=255, width=34)
    elif kind == "circle":
        d.ellipse([20, 20, 180, 180], outline=255, width=L)
        d.arc([50, 50, 150, 150], 20, 200, fill=255, width=10)
    elif kind == "gear":
        d.ellipse([20, 20, 180, 180], outline=255, width=L)
        d.ellipse([60, 60, 140, 140], fill=255)
        d.ellipse([84, 84, 116, 116], fill=0)
    elif kind == "phone":
        d.rounded_rectangle([40, 20, 130, 190], 14, outline=255, width=14)
        d.rounded_rectangle([62, 55, 108, 130], 4, fill=255)
        d.arc([110, 4, 190, 84], 270, 360, fill=255, width=12)
        d.arc([132, 26, 190, 84], 270, 360, fill=255, width=12)
        d.polygon([(170, 4), (196, 4), (196, 30)], fill=255)
    elif kind == "refresh":
        d.rectangle([20, 30, 180, 170], outline=255, width=L)
        d.line([(100, 30), (100, 170)], fill=255, width=10)
        d.ellipse([46, 78, 82, 122], outline=255, width=9)
        d.ellipse([118, 78, 154, 122], outline=255, width=9)
    a = np.asarray(im).astype(np.float32) / 255
    ys, xs = np.where(a > 0.3)
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


NEW_ICONS = {"power", "heart", "cycle", "plus", "circle", "gear", "phone", "refresh"}


def anyicon(kind):
    return icon2(kind) if kind in NEW_ICONS else icon(kind)




def lin(v):
    v = np.asarray(v, np.float64) / 255
    return np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)


def srgb(v):
    v = np.clip(v, 0, 1)
    return 255 * np.where(v <= 0.0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - 0.055)




def knob_top():
    n = 512
    yy, xx = np.mgrid[0:n, 0:n] - (n - 1) / 2
    ang = np.arctan2(yy, xx)
    r = np.hypot(xx, yy) / (n / 2)
    rng = np.random.default_rng(1014)
    streak = np.interp(ang, np.linspace(-np.pi, np.pi, 720), rng.normal(0, 1, 720).cumsum() % 6 / 6) * 0.25
    # the conical brushed top reflects in sectors (IFB's photos show bright and dark wedges)
    sect = 0.55 + 0.45 * np.cos(2 * ang + 0.6) * np.cos(ang * 1 - 0.3)
    v = 120 + 110 * sect + 40 * (streak - 0.12)
    v = v * (0.92 + 0.08 * r)
    v[r > 0.985] = 90
    im = np.repeat(np.clip(v, 0, 255)[..., None], 3, 2).astype(np.uint8)
    save(Image.fromarray(im), "knob_top.jpg", 88)




def drum():
    # a 300 x 150 mm tile of the stainless drum: rows of small round holes in pressed dimples (IFB's open-door photo shows a
    # dense pattern of small holes; the exact layout is ESTIMATED)
    ppm = 3.4
    w, h = round(300 * ppm), round(150 * ppm)
    rng = np.random.default_rng(7012)
    base = 150 + rng.normal(0, 4, (h, w)).cumsum(1) * 0.05
    base = cv2.GaussianBlur(base.astype(np.float32), (0, 0), 3)
    img = np.repeat(base[..., None], 3, 2)
    hole = Image.new("L", (w, h), 0)
    dimple = Image.new("L", (w, h), 0)
    dh, dd = ImageDraw.Draw(hole), ImageDraw.Draw(dimple)
    pitch = 12.5 * ppm
    for j in range(int(h / pitch) + 1):
        for i in range(int(w / pitch) + 1):
            x = (i + 0.5 * (j % 2)) * pitch
            y = (j + 0.5) * pitch
            dd.ellipse([x - 4.2 * ppm, y - 4.2 * ppm, x + 4.2 * ppm, y + 4.2 * ppm], fill=255)
            dh.ellipse([x - 1.3 * ppm, y - 1.3 * ppm, x + 1.3 * ppm, y + 1.3 * ppm], fill=255)
    dm = cv2.GaussianBlur(np.asarray(dimple).astype(np.float32) / 255, (0, 0), 3)
    img = img * (1 - 0.18 * dm[..., None]) + 30 * np.roll(dm, 3, 0)[..., None]
    hm = np.asarray(hole).astype(np.float32)[..., None] / 255
    img = img * (1 - hm) + 18 * hm
    save(Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)), "drum.jpg", 86)


def hose():
    # one rib of the grey drain hose (u along the hose; the builder repeats it every 4.5 mm)
    w, h = 64, 16
    u = np.arange(w) / w
    v = 120 + 70 * np.sin(u * 2 * np.pi) ** 2
    img = np.repeat(np.repeat(v[None, :, None], h, 0), 3, 2)
    save(Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)), "hose.jpg", 90)




# ── the control strip: the dark band across the top (rows 62-175 on the picture, 840-751 mm), at 12 px per mm in two halves ──

def xink(hint, y, rel=0.32, half=2.4):
    """The x extent of the bright print inside a hint box on rows y +- half (a word's own letters, not the rules above and below)."""
    x0, y0, x1, y1 = [int(round(v)) for v in hint]
    g = grey[int(y - half):int(y + half) + 1, x0:x1]
    bg = np.median(g)
    thr = bg + rel * (g.max() - bg)
    xs = np.where((g > thr).any(0))[0]
    assert len(xs), f"no ink in {hint}"
    return (x0 + xs.min(), y - half, x0 + xs.max() + 1, y + half)


def wtext(can, s, cx, cy, em, colour, path=ARIAL, index=0, org=(0, 0)):
    """A word at its own natural proportions, em photo px tall, centred on (cx, cy)."""
    m = text_mask(s, 80, path, index)
    k = em / 80.0
    w, h = m.shape[1] * k, m.shape[0] * k
    put(can, m, (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), org, colour, keep="xy")


SEG.update({"5": "afgcd"})
STRIP = (C0, 62.0, C1, 175.0)       # photo px
BASE = 54                           # the strip's charcoal (the picture reads 62-72 of 255; the viewer's light lifts a plain dark about 1.2x)
TEXT = (222, 222, 222)
DIM = (150, 150, 152)
ROWS = [74.0, 86.3, 100.7, 116.3, 130.0, 146.3, 160.7]      # the programme rows (picture rows of the words' centres)
LEFT = ["My Cycle", "Cotton", "Synthetic", "Mix", "Baby Care", "Sports", "Jeans"]
RIGHT = ["Quick 45/15", "Steam Treat", "ECO 40-60", "20°C", "Wool", "Spin Only", "Drum Clean"]
RIGHT_ICON = [True, True, False, False, False, True, True]
BRAND2 = {"903": "TRU-AUTO DOS", "703": "TRU-SLIM"}[MODEL]
KEYS = ["Delay", "Temp.", "Spin", "STAIN MASTER", "Function", {"903": "Auto Dose", "703": "Boost"}[MODEL]]
KEY_BOX = [(752, 145, 779, 156), (783, 145, 810, 156), (813.5, 145, 840, 156), (839, 144, 866, 157), (867, 145, 899, 156), (900, 145, 925, 156)]


def strip(name="strip.jpg"):
    x0, y0, x1, y1 = STRIP
    tw, th = round((x1 - x0) * K), round((y1 - y0) * K)
    cols = np.r_[380:428]
    prof = np.median(grey[int(y0):int(y1) + 1][:, cols], axis=1)
    prof = cv2.GaussianBlur(prof.reshape(-1, 1).astype(np.float32), (1, 0), 3).ravel()
    prof = BASE + (prof - prof.mean()) * 0.6
    rows = np.interp(np.arange(th) / K + y0, np.arange(len(prof)) + y0, prof)
    can = np.repeat(np.repeat(rows[:, None, None], tw, 1), 3, 2).astype(np.float32)
    org = (x0, y0)
    # the display glass: a slightly lighter panel (picture cols 752-923, rows 80-135) behind the digits
    gx0, gy0, gx1, gy1 = [(v - o) * K for v, o in zip((752.0, 79.5, 923.0, 135.0), org * 2)]
    m = Image.new("L", (tw, th), 0)
    ImageDraw.Draw(m).rounded_rectangle([gx0, gy0, gx1, gy1], radius=0.8 * T, fill=255)
    blend(can, np.asarray(m).astype(np.float32) / 255, 0, 0, (62, 62, 64))
    # the wordmark LLOYD (Lloyd's file), TRU-AUTO DOS / TRU-SLIM, INVERTER, A HAVELLS Brand
    lg = np.asarray(Image.open(os.path.join(LOGOS, "lloyd.png")).convert("RGBA")).astype(np.float32)[..., 3] / 255
    ys, xs = np.where(lg > 0.02)
    put(can, lg[ys.min():ys.max() + 1, xs.min():xs.max() + 1], (251, 80.7, 351, 98.5), org, (214, 214, 216), keep="xy")
    put(can, text_mask(BRAND2, MASK, AVENIR, 5), (252.7, 104.7, 252.7 + (117.3 if MODEL == "903" else 77), 114.7), org, (205, 205, 207), keep="xy")
    put(can, text_mask("INVERTER", MASK, AVENIR, 7), (431, 104.7, 499.3, 115.7), org, (205, 205, 207), keep="xy")
    word_h = (252, 153.3, 349.3, 163.3)
    bw = word_h[2] - word_h[0]
    put(can, text_mask("A", MASK, AVENIR, 2), (word_h[0], word_h[1], word_h[0] + 0.06 * bw, word_h[3]), org, TEXT, keep="xy", align="l")
    put(can, text_mask("HAVELLS", MASK, AVENIR, 8), (word_h[0] + 0.095 * bw, word_h[1], word_h[0] + 0.62 * bw, word_h[3]), org, TEXT, keep="xy", align="l")
    put(can, text_mask("Brand", MASK, AVENIR, 2), (word_h[0] + 0.655 * bw, word_h[1], word_h[2], word_h[3]), org, TEXT, keep="xy", align="l")
    # programmes: icon, word (left); word, icon (right); the leader rules that run to the dial
    cx_d, cy_d = 621.0, 114.7
    for i, (lw, rw, y) in enumerate(zip(LEFT, RIGHT, ROWS)):
        bl = xink((537.5, y - 3.6, min(584.0, 537.5 + 4.1 * len(lw) + 3), y + 3.6), y)
        word(can, lw, bl, org, TEXT, "l")
        re_ = 704.0 if RIGHT_ICON[i] else 714.0
        br = xink((max(650.0, re_ - 4.1 * len(rw) - 3), y - 3.6, re_, y + 3.6), y)
        word(can, rw, br, org, TEXT, "r")
        put(can, icon("box"), (527.5, y - 3.2, 534.5, y + 3.4), org, DIM, keep="fit")
        if RIGHT_ICON[i]:
            put(can, icon("delay"), (705.5, y - 3.2, 712.5, y + 3.4), org, DIM, keep="fit")
        # the leader rules under each word (a flat run and a short slope towards the dial; ESTIMATED from the picture)
        yy = y + 5.2
        put(can, np.ones((1, 10), np.float32), (527.0, yy, bl[2] + 14 + 5 * i, yy + 0.45), org, (110, 110, 114), keep="xy")
        put(can, np.ones((1, 10), np.float32), (br[0] - 14 - 5 * (6 - i), yy, 713.0, yy + 0.45), org, (110, 110, 114), keep="xy")
    put(can, np.ones((1, 10), np.float32), (527.0, 168.0, 715.0, 168.5), org, (120, 120, 124), keep="xy")
    # the display: 0:58, the spin list, the cycle marks
    for ch, b in (("0", (753.3, 85.7, 765.0, 107.3)), ("5", (782.0, 85.7, 793.0, 107.3)), ("8", (794.2, 85.7, 805.3, 107.3))):
        put(can, seven(ch, 20), b, org, (245, 245, 245), keep="xy", align="r")
    for yc in (92.0, 101.0):
        put(can, np.ones((10, 10), np.float32), (773.3, yc - 0.9, 775.5, yc + 0.9), org, (245, 245, 245), keep="fit")
    for s, y in zip(("1400", "1200", "1000", "800", "600"), (88.3, 98.0, 107.7, 118.0, 128.0)):
        word(can, s, (816.0, y - 1.6, 829.5 if len(s) == 4 else 826.5, y + 1.6), org, (190, 190, 192), "l")
    for (cx, cy) in ((851, 88.7), (851, 97.7), (851, 107.3), (851, 117.7), (851, 128.0), (881, 106.7), (912, 106.0), (881, 117.0), (912, 117.0), (881, 128.5)):
        put(can, icon("box"), (cx - 3, cy - 3, cx + 3, cy + 3), org, (150, 150, 152), keep="fit")
    for cx in (758.3, 772.0, 786.0):
        put(can, icon("delay"), (cx - 2.8, 114.0, cx + 2.8, 119.5), org, (170, 170, 172), keep="fit")
    for cx in (758.0, 772.5, 787.0, 801.0):
        put(can, icon("box_lit"), (cx - 3.4, 126.0, cx + 3.4, 130.8), org, (235, 235, 235), keep="fit")
    # On/Off key
    put(can, icon2("power"), (939.0, 83.3, 946.5, 91.3), org, (190, 190, 192), keep="fit")
    word(can, "On/Off", (938.0, 94.0, 947.5, 98.5), org, (120, 120, 124))
    # the touch keys: a lighter pad each, the word on it; STAIN MASTER lit blue
    for k, (s, b) in enumerate(zip(KEYS, KEY_BOX)):
        gx0, gy0, gx1, gy1 = [(v - o) * K for v, o in zip(b, org * 2)]
        m = Image.new("L", (tw, th), 0)
        ImageDraw.Draw(m).rounded_rectangle([gx0 - 0.4 * T, gy0 - 0.4 * T, gx1 + 0.4 * T, gy1 + 0.4 * T], radius=0.6 * T, fill=255)
        blend(can, np.asarray(m).astype(np.float32) / 255, 0, 0, (50, 100, 150) if s == "STAIN MASTER" else (66, 66, 68))
        if s == "STAIN MASTER":
            word(can, "STAIN", (b[0] + 3, b[1] + 0.6, b[2] - 3, b[1] + 5.4), org, (240, 246, 252))
            word(can, "MASTER", (b[0] + 2, b[1] + 6.0, b[2] - 2, b[3] - 0.4), org, (240, 246, 252))
        else:
            wtext(can, s, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2, 5.6, (225, 225, 225), ARIAL, 0, org)
    put(can, icon("playpause"), (934.0, 146.0, 944.0, 155.0), org, (235, 235, 235), keep="fit")
    word(can, "Press 3' to reload", (927.0, 159.6, 949.5, 162.6), org, (112, 112, 116))
    for cx in (846.0, 892.0, 938.0 - 6.0):
        for xa, xb in ((cx - 15, cx - 9), (cx + 9, cx + 15)):
            put(can, np.ones((1, 10), np.float32), (xa, 163.0, xb, 163.5), org, (140, 140, 144), keep="xy")
    for cx, kind in ((846.0, "heart"), (872.0, "box"), (898.0, "lock")):
        put(can, anyicon(kind), (cx - 2.6, 160.6, cx + 2.6, 166.0), org, (150, 150, 154), keep="fit")
    can = np.clip(can, 0, 255).astype(np.uint8)
    return can


def strip_hi():
    can = strip()
    h, w = can.shape[:2]
    cut = w // 2
    save(Image.fromarray(can[:, :cut]), "strip_a.jpg", 88)
    save(Image.fromarray(can[:, cut:]), "strip_b.jpg", 88)
    # the strip's own texture: the same drawing at 6 px per mm
    small = cv2.resize(can, (w // 2, h // 2), interpolation=cv2.INTER_AREA)
    save(Image.fromarray(small), "strip.jpg", 88)
    with open(os.path.join(D, "decals.json"), "w") as f:
        json.dump({"stripA": {"file": "strip_a.jpg", "rect": [0.0, 0.0, cut / w, 1.0]}, "stripB": {"file": "strip_b.jpg", "rect": [cut / w, 0.0, 1.0, 1.0]}}, f, indent=1)


# ── the front: the picture's colour with half of its fall in brightness from top to feet ──
RATIO = 0.74
FALL = 0.5
BAND_TOP, FEET = 175.0, 23.0                         # the upper band's top (751 mm); the plinth bar (23 mm)
CAB_BOT = 1105.0
DOOR_C = (620.5, 548.3)
DOOR_R = 252.0                                       # mm, the ring's outer edge (measured on the glass at 317 px + the ring)
FLAP = (722.0, 949.0, 953.0, 1077.0)                 # the service flap: its edges on the picture (grooves 720-724, 949-952, 953-955, 1075-1079)
STEEL = None


def front_fall():
    global STEEL
    Y = lin(ph).mean(-1)
    H_, W_ = Y.shape
    yy, xx = np.mgrid[0:H_, 0:W_]
    body = (xx > C0 + 14) & (xx < C1 - 14) & (yy > 232) & (yy < CAB_BOT - 12)
    body &= np.hypot(xx - DOOR_C[0], yy - DOOR_C[1]) > DOOR_R * PPM + 10
    body &= ~((xx > FLAP[0] - 8) & (xx < FLAP[2] + 8) & (yy > FLAP[1] - 8) & (yy < FLAP[3] + 8))
    low = body & (yy > 880)
    STEEL = tuple(int(round(v)) for v in np.clip(np.median(ph[body], axis=0) * RATIO, 0, 255))
    print("front colour: picture median", np.median(ph[body], axis=0).round(1), "-> base", STEEL)
    rows_ = np.arange(176, int(CAB_BOT) - 10)
    prof = np.array([np.median(Y[r][body[r]]) if body[r].sum() > 40 else np.nan for r in rows_])
    ok = np.isfinite(prof)
    prof = np.interp(rows_, rows_[ok], prof[ok])
    prof = cv2.GaussianBlur(prof.reshape(-1, 1).astype(np.float32), (1, 0), 12).ravel()
    gain = (prof / prof.mean()) ** FALL
    gain /= gain.mean()
    th = 512
    r_of = np.linspace(BAND_TOP, CAB_BOT, th)
    g = np.interp(r_of, rows_, gain)
    tex = srgb(lin(STEEL)[None, :] * g[:, None])
    save(Image.fromarray(np.clip(np.round(np.repeat(tex[:, None, :], 8, 1)), 0, 255).astype(np.uint8)), "front.jpg", 92)


def label():
    im = Image.open(os.path.join(SRC, "label_src.jpg")).convert("RGB")
    a = np.asarray(im).astype(np.int16)
    white = (a.min(-1) > 246).astype(np.uint8)
    # flood the white outside the label from the corners (the label's own cream stays)
    fl = white.copy()
    mask = np.zeros((fl.shape[0] + 2, fl.shape[1] + 2), np.uint8)
    out = np.zeros_like(fl)
    for seed in ((0, 0), (fl.shape[1] - 1, 0), (0, fl.shape[0] - 1), (fl.shape[1] - 1, fl.shape[0] - 1)):
        t = fl.copy(); m2 = mask.copy()
        cv2.floodFill(t, m2, seed, 2, flags=4 | (255 << 8))
        out |= (t == 2).astype(np.uint8)
    alpha = np.where(out > 0, 0, 255).astype(np.uint8)
    alpha = cv2.GaussianBlur(alpha, (0, 0), 0.8)
    rgba = np.dstack([a.astype(np.uint8), alpha])
    ys, xs = np.where(alpha > 8)
    rgba = rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    lab = Image.fromarray(rgba, "RGBA")
    w = round(64 * 12)
    lab = lab.resize((w, round(lab.height * w / lab.width)), Image.LANCZOS)
    lab.quantize(colors=64, method=Image.Quantize.FASTOCTREE).save(os.path.join(D, "bee_label.png"), optimize=True)
    print("wrote bee_label.png", lab.size, "aspect", round(lab.width / lab.height, 4))


def page_photos(pid, names):
    out = os.path.join(OUT, "..", "..", "photos", pid)
    os.makedirs(out, exist_ok=True)
    for n, f in enumerate(names):
        im = Image.open(os.path.join(SRC, f)).convert("RGB")
        a = np.asarray(im).astype(np.int16)
        yy, xx = np.where(a.min(-1) < 238)
        im = im.crop((xx.min(), yy.min(), xx.max() + 1, yy.max() + 1))
        k = 800 / max(im.size)
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        can = Image.new("RGB", (900, 900), (255, 255, 255))
        can.paste(im, ((900 - im.width) // 2, (900 - im.height) // 2))
        can.save(os.path.join(out, f"{n}.jpg"), quality=90, optimize=True)
        print("wrote", os.path.join(out, f"{n}.jpg"))


strip_hi()
front_fall()
knob_top()
drum()
hose()
label()

ft = 0.0
L = {
    "W": W_MM / 1000, "H": H_MM / 1000, "D": D_MM / 1000, "feet": 0.023,
    "strip": {"x0": mx(C0), "x1": mx(C1), "y0": my(175.0), "y1": my(62.0)},
    "top_plate_y": my(62.0),
    "band": {"y0": my(220.5), "y1": my(175.0)},
    "drawer": {"x0": mx(242.7), "x1": mx(507.7), "y0": my(219.0), "y1": my(176.7)},
    "grip": {"x0": mx(253.3), "x1": mx(494.3), "y0": my(217.3), "y1": my(179.0)},
    "knob": {"x": mx(621.0), "y": my(114.7), "r": round(41.7 / PPM / 1000, 5)},
    "door": {"x": mx(DOOR_C[0]), "y": my(DOOR_C[1]), "r": round(DOOR_R / 1000, 5), "glass": round(247.0 / 1000, 5)},
    "flap": {"x0": mx(FLAP[0]), "x1": mx(FLAP[2]), "y0": my(FLAP[3]), "y1": my(FLAP[1])},
    "steel": list(STEEL),
}
with open(os.path.join(D, "layout.json"), "w") as f:
    json.dump(L, f, indent=1)
print(json.dumps(L))

if MODEL == "903":
    page_photos("lloyd-glwf903taggb", ["front.jpg", "front_open.jpg", "three_quarter.jpg", "three_quarter_open.jpg"])
else:
    page_photos("lloyd-glwf703tsggb", ["three_quarter.jpg", "three_quarter_b.jpg", "three_quarter_open.jpg", "touch_panel.jpg"])
