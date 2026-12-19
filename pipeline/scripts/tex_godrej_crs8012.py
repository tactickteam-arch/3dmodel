"""Textures for the Godrej Eon Cresta WFEON CRS 8012 5.0 FKEDM, 8 kg front-load washer, 1200 rpm, in its three colours: Metallic
Black (MTBK), Candy Grey (CNGR) and Glacier White (GLWH). Godrej gives all three 596 W x 554 D x 840 H mm and 64.6 kg: one body.

usage: python3 tex_godrej_crs8012.py <photos dir> <logos dir> <out dir>
  photos: godrej_crs8012/front_mtbk.png   Sangeetha's straight-on photo of the Metallic Black (listing 21714, 1080 px): the layout
                                            (1.1594 px per mm from the 596 mm width; the top edge at row 55.5)
          godrej_crs8012/front_*.webp      Godrej's straight-on fronts of each colour (one camera): each colour's paints
          godrej_crs8012/panel_cngr.webp   Godrej's panel close-ups of the Candy Grey and the Glacier White: what the print says
          godrej_crs8012/panel_glwh.webp   and where (1.1711 px per mm, registered to the front within 1-2 mm)
          godrej_crs8012/drawer_cngr.webp  Godrej's drawer close-up: the programme names and the orange programme icons
          godrej_crs8012/right_cngr.webp   Godrej's 3/4 view from the right: the side wall's pressing
          godrej_crs8012/back_cngr.webp    Godrej's rear view (0.8842 px per mm)
  writes <out dir>/godrej_crs8012/: side_<c>.jpg, back_<c>.jpg (c = mtbk, cngr, glwh), drum.jpg, display.jpg, the print decals
  (print_*.png: white ink with alpha, coloured per finish by the builder), icons_org.png, keytops.png, decals.json, layout.json,
  colours.json.

No user manual of the Cresta is published, so every word is read off Godrej's own photos of this model and set again sharp at
12 px per mm in Avenir Next, fitted to the box it has in the photo. The five orange programme icons are too small in every photo
to redraw (6-10 mm at 1.2-2.9 px per mm): they stay photo cut-outs from the drawer close-up. Positions are ESTIMATED (+-2 mm).
"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

PHOTOS, LOGOS, OUT = sys.argv[1:4]
SRC = os.path.join(PHOTOS, "godrej_crs8012")
D = os.path.join(OUT, "godrej_crs8012")
os.makedirs(D, exist_ok=True)
rng = np.random.default_rng(8012)
AVENIR = "/System/Library/Fonts/Avenir Next.ttc"          # faces: 2 Demi Bold, 5 Medium, 6 Medium Italic
P = 12.0                                                   # print px per mm

W_MM, H_MM, D_MM = 596.0, 840.0, 554.0
K, X0, YT = 1.1594, 540.0, 55.5                            # Sangeetha's MTBK front: px per mm, centre column, top row
fX = lambda px: (px - X0) / K
fY = lambda py: H_MM - (py - YT) / K

# ── the paints, as each colour's own Godrej front photo shows them (sRGB, medians of plain areas; one camera for all three) ──
PAINT = {
    "mtbk": dict(front=(79, 79, 79), drawer=(116, 116, 116), panel=(145, 145, 145), ring=(69, 69, 69), handle=(61, 61, 61), ink=(240, 240, 240)),
    "cngr": dict(front=(108, 100, 91), drawer=(129, 120, 111), panel=(143, 133, 126), ring=(55, 54, 54), handle=(44, 43, 43), ink=(242, 240, 239)),
    "glwh": dict(front=(224, 224, 224), drawer=(233, 233, 233), panel=(234, 234, 234), ring=(225, 225, 225), handle=(223, 222, 222), ink=(70, 70, 72)),
}
SHADE = {"mtbk": 0.82, "cngr": 0.82, "glwh": 0.93}        # lit by the viewer's light a surface renders brighter than its pixels
ORANGE = (232, 108, 48)                                    # the panel's orange (Steam Wash, the programme icons), Godrej's photos


def load(name):
    im = Image.open(os.path.join(SRC, name)).convert("RGBA")
    bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
    bg.alpha_composite(im)
    return np.asarray(bg.convert("RGB")).astype(np.float32)


def save_jpg(a, name, q=88):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(os.path.join(D, name), quality=q, optimize=True, subsampling=0)
    print("wrote", name, a.shape[1], "x", a.shape[0])


def text_ink(s, face, px=320):
    f = ImageFont.truetype(AVENIR, px, index=face)
    l, t, r, b = f.getbbox(s)
    im = Image.new("L", (r - l + 40, b - t + 40), 0)
    ImageDraw.Draw(im).text((20 - l, 20 - t), s, font=f, fill=255)
    a = np.asarray(im).astype(np.float32) / 255
    ys, xs = np.where(a > 0.5)
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


class Sheet:
    """An ink sheet over a rectangle of the front (mm: x0..x1 across, y0..y1 up), P px per mm; alpha only."""

    def __init__(s, x0, x1, y0, y1):
        s.x0, s.x1, s.y0, s.y1 = x0, x1, y0, y1
        s.a = np.zeros((round((y1 - y0) * P), round((x1 - x0) * P)), np.float32)

    def u(s, x):
        return (x - s.x0) * P

    def v(s, y):
        return (s.y1 - y) * P

    def ink(s, m, x0, y0, w, h):
        """Paint mask m into the box (x0 left, y0 bottom, w, h mm)."""
        wp, hp = max(1, round(w * P)), max(1, round(h * P))
        r = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((wp, hp), Image.LANCZOS)).astype(np.float32) / 255
        u0, v0 = round(s.u(x0)), round(s.v(y0 + h))
        sub = s.a[v0:v0 + hp, u0:u0 + wp]
        sub[:] = np.maximum(sub, r[:sub.shape[0], :sub.shape[1]])

    def text(s, txt, face, box, align="l", cap=None):
        """Set txt on its baseline: the box is the ink box measured on the photo (x0, x1, y0, y1 mm). Its cap height is cap (mm),
        or else read from the box (its height less 0.7 mm of photo blur, for words without descenders); never stretched or
        letter-spaced: the width is the font's own. Anchored at the box's left, right or centre; the caps centred in the box."""
        x0, x1, y0, y1 = box
        m, scale, top, w = glyphs(txt, face, cap or (y1 - y0 - 0.7))
        c = cap or (y1 - y0 - 0.7)
        base = (y0 + y1) / 2 - c / 2
        xa = x0 + 0.35 if align == "l" else x1 - 0.35 - w if align == "r" else (x0 + x1 - w) / 2
        s.ink(m, xa, base + top - m.shape[0] * scale, w, m.shape[0] * scale)
        CHECK.append((txt, round(x1 - x0 - 0.7, 1), round(w, 1)))
        return xa, xa + w

    def line(s, pts, wmm=0.45):
        im = Image.new("L", s.a.shape[::-1], 0)
        ImageDraw.Draw(im).line([(s.u(x), s.v(y)) for x, y in pts], fill=255, width=max(1, round(wmm * P)), joint="curve")
        s.a = np.maximum(s.a, np.asarray(im).astype(np.float32) / 255)

    def dot(s, x, y, r):
        im = Image.new("L", (s.a.shape[1] * 4, s.a.shape[0] * 4), 0)
        ImageDraw.Draw(im).ellipse([(s.u(x) - r * P) * 4, (s.v(y) - r * P) * 4, (s.u(x) + r * P) * 4, (s.v(y) + r * P) * 4], fill=255)
        s.a = np.maximum(s.a, np.asarray(im.resize(s.a.shape[::-1], Image.LANCZOS)).astype(np.float32) / 255)

    def save(s, name):
        """White with the ink as alpha, cropped to the ink plus 1 mm; returns its rectangle in mm."""
        ys, xs = np.where(s.a > 0.02)
        pad = round(P)
        r0, r1, c0, c1 = max(ys.min() - pad, 0), min(ys.max() + 1 + pad, s.a.shape[0]), max(xs.min() - pad, 0), min(xs.max() + 1 + pad, s.a.shape[1])
        a = s.a[r0:r1, c0:c1]
        save_ink(a, name)
        assert max(a.shape) <= 4096, (name, a.shape)
        print("wrote", name, a.shape[1], "x", a.shape[0])
        return [s.x0 + c0 / P, s.x0 + c1 / P, s.y1 - r1 / P, s.y1 - r0 / P]


CHECK = []


def glyphs(txt, face, cap_mm, px=320):
    """txt's ink at a cap height of cap_mm: (mask, mm per mask px, the ink's top above the baseline in mm, width mm)."""
    f = ImageFont.truetype(AVENIR, px, index=face)
    capp = -f.getbbox("H", anchor="ls")[1]
    l, t, r, b = f.getbbox(txt, anchor="ls")
    im = Image.new("L", (r - l + 40, b - t + 40), 0)
    ImageDraw.Draw(im).text((20 - l, 20 - t), txt, font=f, fill=255, anchor="ls")
    a = np.asarray(im).astype(np.float32) / 255
    ys, xs = np.where(a > 0.5)
    m = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    k = cap_mm / capp
    return m, k, (-(t + ys.min() - 20)) * k, m.shape[1] * k


def spaced(txt, face, target_w_px):
    """txt letter-spaced to target_w_px (in text_ink's own scale)."""
    f = ImageFont.truetype(AVENIR, 320, index=face)
    nat = text_ink(txt, face)
    extra = (target_w_px - nat.shape[1]) / max(1, len(txt) - 1)
    widths = [f.getlength(c) for c in txt]
    im = Image.new("L", (int(sum(widths) + extra * len(txt) + 80), 520), 0)
    d, x = ImageDraw.Draw(im), 20.0
    for c, w in zip(txt, widths):
        d.text((x, 20), c, font=f, fill=255)
        x += w + extra
    a = np.asarray(im).astype(np.float32) / 255
    ys, xs = np.where(a > 0.5)
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


DECALS = {}


def save_ink(a, name):
    """The ink as alpha, twice: <name> in the light ink (Metallic Black, Candy Grey) and <name>_dk in the dark ink (Glacier
    White). The colour sits in the picture itself: Apple's renderer ignores a colour factor on a picture."""
    for suf, col in (("", PAINT["mtbk"]["ink"]), ("_dk", PAINT["glwh"]["ink"])):
        rgba = np.dstack([np.broadcast_to(np.array(col, np.uint8), a.shape + (3,)), (np.clip(a, 0, 1) * 255).astype(np.uint8)])
        Image.fromarray(np.ascontiguousarray(rgba), "RGBA").save(os.path.join(D, name.replace(".png", f"{suf}.png")), optimize=True)


# ── the drawer: the Godrej logo and "1200 RPM | 8.0 kg" (Sangeetha's front and Godrej's drawer close-up) ──
def drawer_print():
    s = Sheet(-293, -92, 752, 838)
    logo = np.asarray(Image.open(os.path.join(LOGOS, "godrej.png")).convert("RGBA"))[..., 3].astype(np.float32) / 255
    ys, xs = np.where(logo > 0.3)
    logo = logo[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    s.ink(logo, -281.6, 812.4, 49.2, 49.2 * logo.shape[0] / logo.shape[1])      # the photo's box: -282..-232 x 812..832.7
    s.text("1200 RPM", 5, (-153.0, -129.4, 761.6, 765.9), "l", cap=3.55)
    s.line([(-127.4, 758.4), (-127.4, 766.6)], 0.5)
    s.text("8.0 kg", 5, (-125.4, -97.0, 760.2, 766.6), "l", cap=6.6)
    DECALS["drawer"] = {"file": "print_drawer.png", "rect": s.save("print_drawer.png"), "drawer": True}


# ── the programme ring round the knob, from the panel close-ups (Candy Grey, Glacier White) and the drawer close-up ──
KNOB = (0.0, 792.5)
PROG_CAP = 2.75                                                      # the names' cap height (mm), from their widths on the photo
PROGS = [  # text, face, ink box (x0, x1, y0, y1 mm; read on the Candy Grey close-up, 1 mm down onto the front's scale), align
    ("Quick 15'", 5, (-30.8, -12.0, 822.4, 826.3), "r"), ("Mix Fabric", 5, (9.9, 30.1, 822.4, 826.3), "l"),
    ("Bulky", 5, (-39.9, -29.1, 810.5, 813.9), "r"), ("Cotton", 2, (31.4, 45.3, 810.5, 813.9), "l"),
    ("Woollens", 5, (-54.6, -37.0, 797.5, 800.7), "r"), ("Eco Wash", 5, (38.2, 57.7, 797.5, 800.7), "l"),
    ("Sports Shoe", 2, (-60.9, -36.2, 784.3, 787.8), "r"), ("Whites", 5, (38.7, 51.3, 784.3, 787.8), "l"),
    ("Refresh", 5, (-45.5, -32.1, 771.5, 774.9), "r"), ("Gentle Wash", 5, (33.0, 57.7, 771.5, 774.9), "l"),
    ("Rinse + Spin", 5, (-37.5, -13.7, 758.2, 761.6), "r"), ("Baby Care", 5, (16.2, 37.0, 758.2, 761.6), "l"),
]


def prog_print():
    s = Sheet(-66, 66, 752, 831)
    ends = {}
    for txt, face, box, al in PROGS:
        ends[txt] = (s.text(txt, face, box, al, cap=PROG_CAP), (box[2] + box[3]) / 2)
    kx, ky = KNOB
    # the leaders: short strokes from each name toward the knob; the top and bottom pairs bend (close-ups)
    for txt in ("Bulky", "Woollens", "Sports Shoe", "Refresh"):
        (a, b), y = ends[txt]
        s.line([(b + 1.4, y), (b + 6.5, y)])
    for txt in ("Cotton", "Eco Wash", "Whites", "Gentle Wash"):
        (a, b), y = ends[txt]
        s.line([(a - 6.5, y), (a - 1.4, y)])
    (a, b), y = ends["Quick 15'"]
    s.line([(b + 1.2, y), (b + 4.6, y), (b + 4.6, y - 3.0)])
    (a, b), y = ends["Mix Fabric"]
    s.line([(a - 1.2, y), (a - 4.6, y), (a - 4.6, y - 3.0)])
    (a, b), y = ends["Rinse + Spin"]
    s.line([(b + 1.2, y), (b + 4.6, y), (b + 4.6, y + 3.0)])
    (a, b), y = ends["Baby Care"]
    s.line([(a - 1.2, y), (a - 4.6, y), (a - 4.6, y + 3.0)])
    # the dotted arc on the right, from Mix Fabric down to Gentle Wash, 30.5 mm round the knob (drawer close-up)
    for t in np.linspace(np.deg2rad(62), np.deg2rad(-38), 40):
        s.dot(kx + 30.5 * np.cos(t), ky + 30.5 * np.sin(t), 0.32)
    DECALS["prog"] = {"file": "print_prog.png", "rect": s.save("print_prog.png"), "drawer": False}


# ── the keys' names under them, the lock between DELAY and SPIN, and i-Sense (close-ups) ──
KEYS = {  # key tops (x0, x1, y0, y1 mm): measured on the Candy Grey close-up, 1 mm down; power and start on Sangeetha's front
    "delay": (84.6, 100.7, 775.0, 787.0), "spin": (126.0, 142.0, 775.0, 787.0), "temp": (156.7, 172.1, 775.0, 787.0),
    "okpad": (190.1, 224.7, 775.0, 786.5), "power": (238.5, 254.5, 807.3, 822.7), "start": (239.5, 255.5, 777.3, 792.7),
}


def keys_print():
    s = Sheet(80, 232, 760, 790)
    for name, key in (("DELAY", "delay"), ("SPIN", "spin"), ("TEMP", "temp")):
        x0, x1 = KEYS[key][:2]
        c = (x0 + x1) / 2
        w = {"DELAY": 13.4, "SPIN": 9.0, "TEMP": 10.6}[name]
        s.text(name, 2, (c - w / 2, c + w / 2, 770.9, 774.0), "c")
    for l1, key in (("Drum Clean", "delay"), ("Spin Only", "spin"), ("Rinse Hold", "temp")):
        x0, x1 = KEYS[key][:2]
        c = (x0 + x1) / 2
        s.text(l1, 2, (c - 9, c + 9, 767.4, 769.6), "c", cap=1.85)
        s.text("(3 Sec. Press)", 2, (c - 10, c + 10, 763.6, 765.8), "c", cap=1.85)
    # the lock: a small padlock-shaped mark over "Lock", on a dotted line from DELAY to SPIN (close-ups; the mark's detail is
    # under 2 px in the photos, so drawn as the outline it shows)
    s.text("Lock", 5, (110.2, 117.8, 776.6, 779.3), "c")
    ky = 783.0
    for x in np.arange(102.2, 109.8, 1.3):
        s.dot(x, ky, 0.3)
    for x in np.arange(119.0, 125.0, 1.3):
        s.dot(x, ky, 0.3)
    s.line([(111.6, 781.6), (114.2, 785.6), (116.8, 781.6), (111.6, 781.6)], 0.4)
    DECALS["keys"] = {"file": "print_keys.png", "rect": s.save("print_keys.png"), "drawer": False}
    t = Sheet(260, 288, 826, 836)
    t.text("i-Sense", 6, (265.2, 281.2, 828.8, 832.6), "r")
    DECALS["isense"] = {"file": "print_isense.png", "rect": t.save("print_isense.png"), "drawer": False}


def keytops():
    """The marks on the key tops (close-ups), each in its own cell of one strip, drawn to its key's size; decals.json gives the
    cells. Ink with alpha, coloured per finish like the rest of the print."""
    cells, x = {}, 0.0
    sheet = Sheet(0, 130, 0, 17)
    for k in ("delay", "spin", "temp", "okpad", "power", "start"):
        x0, x1, y0, y1 = KEYS[k]
        w, h = x1 - x0 - 1.6, y1 - y0 - 1.6                          # inside the key's 0.8 mm bevel
        cells[k] = [x, x + w]
        cx, cy = x + w / 2, h / 2
        if k == "delay":                                             # a clock with an arrow round it
            t = np.linspace(np.deg2rad(60), np.deg2rad(330), 40)
            sheet.line([(cx + 3.3 * np.cos(a), cy + 3.3 * np.sin(a)) for a in t], 0.55)
            sheet.line([(cx + 3.3 * np.cos(t[0]) - 1.2, cy + 3.3 * np.sin(t[0]) + 0.2), (cx + 3.3 * np.cos(t[0]), cy + 3.3 * np.sin(t[0])), (cx + 3.3 * np.cos(t[0]) + 0.2, cy + 3.3 * np.sin(t[0]) - 1.3)], 0.55)
            sheet.line([(cx, cy + 2.0), (cx, cy), (cx + 1.5, cy - 0.8)], 0.5)
        elif k == "spin":                                            # a spiral
            t = np.linspace(0, 4.4 * np.pi, 160)
            r = 0.4 + 3.2 * t / t[-1]
            sheet.line([(cx + rr * np.cos(a), cy + rr * np.sin(a)) for a, rr in zip(t, r)], 0.5)
        elif k == "temp":                                            # a thermometer
            sheet.line([(cx - 0.9, cy - 1.6), (cx - 0.9, cy + 3.4), (cx, cy + 4.1), (cx + 0.9, cy + 3.4), (cx + 0.9, cy - 1.6)], 0.45)
            t = np.linspace(np.deg2rad(60), np.deg2rad(480), 40)
            sheet.line([(cx + 1.7 * np.cos(a), cy - 2.9 + 1.7 * np.sin(a)) for a in t], 0.45)
            sheet.dot(cx, cy - 2.9, 0.9)
            for yy in (0.4, 1.6, 2.8):
                sheet.line([(cx + 1.4, cy + yy), (cx + 2.4, cy + yy)], 0.35)
        elif k == "okpad":                                           # up and down chevrons | OK
            a = cx - 9.5
            sheet.line([(a - 1.8, cy + 1.2), (a, cy + 2.9), (a + 1.8, cy + 1.2)], 0.55)
            sheet.line([(a - 1.8, cy - 1.2), (a, cy - 2.9), (a + 1.8, cy - 1.2)], 0.55)
            sheet.line([(cx - 2.6, cy - 3.2), (cx - 2.6, cy + 3.2)], 0.4)
            sheet.text("OK", 2, (cx + 2.2, cx + 9.4, cy - 1.75, cy + 1.75), "c")
        elif k == "power":                                           # the power mark
            t = np.linspace(np.deg2rad(125), np.deg2rad(415), 40)
            sheet.line([(cx + 3.0 * np.cos(a), cy + 3.0 * np.sin(a)) for a in t], 0.6)
            sheet.line([(cx, cy + 0.4), (cx, cy + 3.9)], 0.6)
        elif k == "start":                                           # start / pause: a triangle and two bars
            sheet.line([(cx - 3.4, cy - 3.0), (cx - 3.4, cy + 3.0), (cx + 0.6, cy), (cx - 3.4, cy - 3.0)], 0.55)
            sheet.line([(cx + 2.0, cy - 3.0), (cx + 2.0, cy + 3.0)], 0.55)
            sheet.line([(cx + 3.6, cy - 3.0), (cx + 3.6, cy + 3.0)], 0.55)
        x += w + 2.0
    a = sheet.a[:, :round(x * P)]
    save_ink(a, "keytops.png")
    print("wrote keytops.png", a.shape[1], "x", a.shape[0])
    DECALS["keytops"] = {"file": "keytops.png", "width": x, "height": 17.0, "cells": cells, "keys": KEYS}


def icons():
    """The five orange programme icons, cut out of Godrej's drawer close-up (orange against the panel's paint), each placed at
    its place in the straight-on close-up: next to Mix Fabric, Cotton, Whites and Baby Care, before Refresh. Photo-soft."""
    ph = load("drawer_cngr.webp")
    cuts = [  # drawer close-up box (px), straight-on anchor (x mm, y centre mm), anchored at its left (l) or right (r)
        ((855, 209, 868, 222), (36.9, 823.7), "l"), ((873, 237, 893, 252), (46.1, 811.4), "l"),
        ((887, 299, 901, 313), (53.6, 785.7), "l"), ((683, 328, 695, 341), (-44.6, 772.6), "r"),
        ((869, 357, 879, 369), (47.0, 759.7), "l"),
    ]
    k = 1.95                                                         # the close-up's px per mm round the knob
    sheet = np.zeros((round(80 * P), round(140 * P), 4), np.float32)   # x -70..70, y 750..830
    out = []
    for (x0, y0, x1, y1), (ax, ay), al in cuts:
        c = ph[y0 - 2:y1 + 2, x0 - 2:x1 + 2]
        org = np.clip(((c[..., 0] - c[..., 2]) - 25) / 55, 0, 1)
        w, h = c.shape[1] / k, c.shape[0] / k
        wp, hp = round(w * P), round(h * P)
        al_ = cv2.resize(org, (wp, hp), interpolation=cv2.INTER_CUBIC)
        al_ = np.clip((al_ - 0.5) * 1.8 + 0.5, 0, 1)
        xl = ax if al == "l" else ax - w
        u0, v0 = round((xl + 70) * P), round((830 - (ay + h / 2)) * P)
        sub = sheet[v0:v0 + hp, u0:u0 + wp]
        sub[..., 3] = np.maximum(sub[..., 3], al_)
        out.append([xl, xl + w, ay - h / 2, ay + h / 2])
    sheet[..., :3] = ORANGE
    ys, xs = np.where(sheet[..., 3] > 0.02)
    r0, r1, c0, c1 = ys.min() - 6, ys.max() + 7, xs.min() - 6, xs.max() + 7
    a = sheet[r0:r1, c0:c1]
    Image.fromarray(np.clip(np.dstack([a[..., :3], a[..., 3:] * 255]), 0, 255).astype(np.uint8), "RGBA").save(os.path.join(D, "icons_org.png"), optimize=True)
    rect = [-70 + c0 / P, -70 + c1 / P, 830 - r1 / P, 830 - r0 / P]
    print("wrote icons_org.png", a.shape[1], "x", a.shape[0])
    DECALS["icons"] = {"file": "icons_org.png", "rect": rect, "drawer": False}


# ── the display window: black glass with its print (close-ups), 12 px per mm ──
WIN = (69.5, 223.0, 791.5, 827.0)


def seg_digit(d, x, y, w, h, on, lit, unlit):
    """A seven-segment digit (hexagonal bars) at its box's top left (px)."""
    t = 0.21 * w
    g = 0.62 * t * 0.35
    segs = {"a": ((x + g, y), (x + w - g, y), "h"), "g": ((x + g, y + h / 2), (x + w - g, y + h / 2), "h"), "d": ((x + g, y + h), (x + w - g, y + h), "h"),
            "f": ((x, y + g), (x, y + h / 2 - g), "v"), "b": ((x + w, y + g), (x + w, y + h / 2 - g), "v"),
            "e": ((x, y + h / 2 + g), (x, y + h - g), "v"), "c": ((x + w, y + h / 2 + g), (x + w, y + h - g), "v")}
    for k, (p0, p1, o) in segs.items():
        (x0, y0), (x1, y1), r = p0, p1, t / 2
        if o == "h":
            poly = [(x0, y0), (x0 + r, y0 - r), (x1 - r, y1 - r), (x1, y1), (x1 - r, y1 + r), (x0 + r, y0 + r)]
        else:
            poly = [(x0, y0), (x0 + r, y0 + r), (x1 + r, y1 - r), (x1, y1), (x1 - r, y1 - r), (x0 - r, y0 + r)]
        d.polygon(poly, fill=lit if k in on else unlit)


def display():
    x0, x1, y0, y1 = WIN
    S4 = 3                                                           # drawn at 3x, then reduced
    w, h = round((x1 - x0) * P), round((y1 - y0) * P)
    im = Image.new("RGB", (w * S4, h * S4), (12, 12, 14))
    d = ImageDraw.Draw(im)
    U = lambda x: (x - x0) * P * S4
    V = lambda y: (y1 - y) * P * S4
    lit, dim, bar = (236, 236, 240), (12, 12, 14), (92, 92, 96)

    def txt(s, face, box, align="l", col=lit):
        bx0, bx1, by0, by1 = box[0] + 0.35, box[1] - 0.35, box[2] + 0.35, box[3] - 0.35
        m = text_ink(s, face)
        hh = by1 - by0
        ww = m.shape[1] * hh / m.shape[0]
        xa = bx0 if align == "l" else bx1 - ww if align == "r" else (bx0 + bx1 - ww) / 2
        r = Image.fromarray((m * 255).astype(np.uint8)).resize((max(1, round(ww * P * S4)), max(1, round(hh * P * S4))), Image.LANCZOS)
        im.paste(Image.new("RGB", r.size, col), (round(U(xa)), round(V(by1))), r)

    # the lock mark top left (a house-shaped outline in the photos), DELAY START, TIME
    d.line([(U(77.0), V(818.6)), (U(77.0), V(820.9)), (U(79.0), V(822.4)), (U(81.0), V(820.9)), (U(81.0), V(818.6)), (U(77.0), V(818.6))], fill=lit, width=round(0.4 * P * S4))
    txt("DELAY START", 2, (75.1, 99.9, 812.6, 815.3))
    txt("TIME", 2, (101.6, 112.7, 812.6, 815.3), "r")
    # 18:88, the digits' height from the photo (797.3-810.1 mm)
    dh, dw = 11.6 * P * S4, 6.4 * P * S4
    xs = [76.6, 84.2, 96.0, 104.4]
    on = ["bc", "abcdefg", "abcdefg", "abcdefg"]
    for xd, o in zip(xs, on):
        seg_digit(d, U(xd), V(809.6), dw, dh, set(o), lit, dim)
    for yy in (806.2, 801.0):
        r = 0.55 * P * S4
        d.ellipse([U(93.0) - r, V(yy) - r, U(93.0) + r, V(yy) + r], fill=lit)
    # the three columns: a dim bar before each line, the dividers between the columns
    rows = [820.6, 814.6, 808.6, 802.6, 796.6]
    cols = [(120.6, 129.8, ["1200", "1000", "800", "600", "No Spin"]), (150.3, 158.9, ["95°C", "80°C", "60°C", "40°C", "Regular"]),
            (179.5, 190.4, ["Steam Wash", "Extra Rinse", "Stain Wash", "Soak", "Pre Wash"])]
    for bx, tx, words in cols:
        for i, (yy, s) in enumerate(zip(rows, words)):
            d.rectangle([U(bx), V(yy + 0.45), U(bx + 7.6), V(yy - 0.45)], fill=bar)
            hh = 2.7 if any(c.isalpha() and c.islower() for c in s) and "p" not in s and "g" not in s else 2.6
            col = ORANGE if s == "Steam Wash" else lit
            m = text_ink(s, 5)
            capref = text_ink("H", 5).shape[0]
            # set on a common cap height of 2.5 mm: the ink box grows with descenders
            hmm = 2.5 * m.shape[0] / capref
            top = yy + 1.25
            if s in ("Regular", "No Spin"):
                hmm = 2.5 * m.shape[0] / capref
            ww = m.shape[1] * hmm / m.shape[0]
            r = Image.fromarray((m * 255).astype(np.uint8)).resize((round(ww * P * S4), round(hmm * P * S4)), Image.LANCZOS)
            im.paste(Image.new("RGB", r.size, col), (round(U(tx)), round(V(top))), r)
    for xx in (146.4, 176.6):
        d.rectangle([U(xx - 0.35), V(823.4), U(xx + 0.35), V(793.6)], fill=(150, 150, 154))
    a = np.asarray(im.resize((w, h), Image.LANCZOS)).astype(np.float32)
    save_jpg(a, "display.jpg", 90)


# ── the side walls and the back: the pressing's light and shade from Godrej's Candy Grey photos, in each colour's paint ──
FEET = 18.1                                                          # the same shell as the live Regalis (its front photo)
TOP_T = 12.0


def relief(a, keep=0.8):
    lum = a.mean(2)
    h, w = lum.shape
    yy, xx = np.mgrid[0:h, 0:w]
    x, y = xx / w - 0.5, yy / h - 0.5
    A = np.stack([np.ones_like(x), x, y, x * x, y * y, x * y], -1).reshape(-1, 6)
    cf, *_ = np.linalg.lstsq(A, np.log(np.maximum(lum, 1)).reshape(-1), rcond=None)
    n = lum / np.exp(A @ cf).reshape(h, w)
    return 1 + (n / np.median(n) - 1) * keep


def sides_and_back():
    ph = load("right_cngr.webp")
    k = 1.5
    w, h = round(D_MM * k), round((H_MM - TOP_T - FEET) * k)
    quad = [(569, 256), (745.5, 194), (723.5, 764.7), (569, 875)]     # the right wall's corners in Godrej's 3/4 photo
    M = cv2.getPerspectiveTransform(np.float32(quad), np.float32([(0, 0), (w, 0), (w, h), (0, h)]))
    n = relief(cv2.warpPerspective(ph, M, (w, h), flags=cv2.INTER_LINEAR))
    n = cv2.GaussianBlur(n, (0, 0), 0.7)
    n[:, :4] = n[:, 4:5]; n[:, -4:] = n[:, -5:-4]; n[:3] = n[3:4]; n[-3:] = n[-4:-3]
    bk = load("back_cngr.webp")
    kb, cxb, floor = 0.8842, 459.5, 886.0
    wb, hb = round(W_MM * k), round((H_MM - TOP_T - FEET) * k)
    xs = cxb + (np.arange(wb) / k - W_MM / 2) * kb                   # the back seen from behind: its left is the cabinet's right
    ys = floor - (H_MM - TOP_T - np.arange(hb) / k) * kb
    mx, my = np.meshgrid(xs.astype(np.float32), ys.astype(np.float32))
    b = cv2.remap(bk, mx, my, cv2.INTER_LINEAR)
    lum = b.mean(2)
    nb = lum / np.median(lum)
    for c, p in PAINT.items():
        base = np.array(p["front"], np.float32) * SHADE[c]
        top = 255 / base.max()                                       # a light paint keeps its relief under white
        sv = np.clip(n, 0.3, min(2.0, top))[..., None] * base
        save_jpg(sv, f"side_{c}.jpg", 86)
        bb = np.clip(nb, 0.15, min(1.6, top))[..., None] * base * 1.15   # the back faces away from the studio's lights: lifted to read as the same paint
        save_jpg(bb, f"back_{c}.jpg", 84)


def drum():
    """The FabriSafe drum wall (Godrej: "multiple coin sized grooves"), as tex_godrej_rgl8014.py draws it for the same drum."""
    k = 4.0
    w, h = round(100 * k), round(300 * k)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    a = 150 + 22 * np.cos(xx / k / 100 * 2 * np.pi) + cv2.GaussianBlur(rng.normal(0, 14, (h, w)).astype(np.float32), (0, 0), sigmaX=0.6, sigmaY=30)
    im = Image.fromarray(np.repeat(a[..., None], 3, 2).clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    pitch, pr = 25.0, 8.5
    for i, y in enumerate(np.arange(20, 230, pitch * 0.866)):
        off = pitch / 2 if i % 2 else 0
        for x in np.arange(off - pitch, 100 + pitch, pitch):
            X, Y = x * k, y * k
            d.ellipse([X - pr * k, Y - pr * k, X + pr * k, Y + pr * k], fill=(178, 180, 184))
            d.arc([X - pr * k, Y - pr * k, X + pr * k, Y + pr * k], 180, 360, fill=(222, 224, 228), width=5)
            d.arc([X - pr * k, Y - pr * k, X + pr * k, Y + pr * k], 0, 180, fill=(92, 94, 98), width=5)
            for hx, hy in ((x + pitch / 2, y), (x + pitch / 4, y + pitch * 0.433), (x + pitch * 0.75, y + pitch * 0.433)):
                d.ellipse([hx * k - 4, hy * k - 4, hx * k + 4, hy * k + 4], fill=(24, 25, 27))
    save_jpg(np.asarray(im).astype(np.float32) * np.array([1.0, 1.01, 1.03]) * 0.6, "drum.jpg", 86)


drawer_print()
prog_print()
keys_print()
keytops()
icons()
display()
sides_and_back()
drum()

hexs = lambda c, k: "#%02x%02x%02x" % tuple(int(round(min(255, v * k))) for v in c)
colours = {c: {n: hexs(v, SHADE[c] if n != "ink" else 1.0) for n, v in p.items()} for c, p in PAINT.items()}
with open(os.path.join(D, "colours.json"), "w") as f:
    json.dump(colours, f, indent=1)
with open(os.path.join(D, "decals.json"), "w") as f:
    json.dump(DECALS, f, indent=1)
m = lambda v: round(v / 1000, 5)
layout = {
    "feet": m(FEET), "band_bot": m(723.5), "drawer": [m(-295.5), m(-93.2)], "legs": [m(-274.3), m(-93.2)], "grip_top": m(751.2),
    "panel": {"x0": m(-88.8), "face_bot": m(744.7)},
    "door": {"x": m(1.7), "y": m(454.9), "r": m(250.6), "glass": m(226.0), "chord": m(184.6), "chord_h": m(86.0), "dish": m(250.8)},
    "open": {"x": m(1.7), "y": m(454.9 + 22.8), "gasket": m(183.8)},
    "latch": {"x": m(214.0), "y": m(477.0)},
    "flap": {"x": m(220.8), "y": m(88.3), "r": m(54.6)},
    "knob": {"x": m(KNOB[0]), "y": m(KNOB[1]), "skirt": m(26.5), "bezel": m(24.0), "cap": m(19.5)},
    "window": [m(v) for v in WIN],
    "feet_x": [m(-270.7), m(270.7)],
}
with open(os.path.join(D, "layout.json"), "w") as f:
    json.dump(layout, f, indent=1)
print(json.dumps(colours))
for t, pw, w in CHECK:
    print("width photo %5.1f set %5.1f  %s" % (pw, w, t))
