"""Textures for the Whirlpool ACE XL 11 kg semi-automatic (twin-tub) washer with the Dynamix detergent dispenser,
item code 30344 (Graphite Grey).

usage: python3 tex_whirlpool_30344.py              (writes pipeline/tex/whirlpool_30344/)

The console's print is drawn new from Whirlpool's own top-down close-up of it (pipeline/sources/photos/whirlpool_30344/
console_top.jpg: 2.35 px/mm across, 2.09 px/mm down the sloped face, whose knob rings are circles foreshortened to 0.89).
Every word is set again in Avenir Next, fitted to the box its ink has in that photo; the knob scales (rings, ticks, bands)
are drawn as shapes at the measured places; the heading and feature icons are the photo's own ink, enlarged and cleaned.
The print is one RGBA picture (clear where the dark panel shows). It reuses the helper classes of tex_whirlpool_30350.py
(same maker, same console style) but writes only into pipeline/tex/whirlpool_30344/.

Writes: console_print.png (335 x 131 mm at 10 px/mm), lid_logo.png (the Whirlpool wordmark on the wash lid),
spin_logo.png ("ace XL" on the spin lid), detergent.jpg (the dispenser's blue cup), impeller.jpg (drawn plan of the
impeller as tub_inside.jpg shows it), hub.jpg (the hub with its moulded "ace").
"""
import math
import os

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

import tex_whirlpool_30350 as t

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(HERE, "..", ".."))
PH = os.path.join(SITE, "pipeline/sources/photos/whirlpool_30344")
OUT = os.path.join(SITE, "pipeline/tex/whirlpool_30344")
AVENIR = t.AVENIR
BOLD, DEMI, MED = t.BOLD, t.DEMI, t.MED
t.PX = 10

FX0, FY0, SX, SY = 212, 195, 2.35, 2.09
FACE_W, FACE_H = 335.0, 131.0
WHITE = (246, 246, 248)
BAND = (178, 178, 182)       # the knobs' light grey scale bands (photo, median 165-185)
BAND2 = (196, 196, 200)      # the lighter small segments (40 min, 5 min, HWW)
INK = (50, 50, 56)           # the words printed on the bands
TICK = (176, 176, 182)
R_IN, R_OUT, R_TK0, R_TK1 = 24.0, 31.0, 25.5, 32.0
GRIP_GAP = 9


def uv(x, y):
    return (x - FX0) / SX, (y - FY0) / SY


def box(x0, y0, x1, y1):
    a, b = uv(x0, y0)
    c, d = uv(x1, y1)
    return (a, b, c, d)


# knobs: centre px, bands (a0, a1, text, shade, radii), ticks (a0, a1), loose words
KNOBS = [
    {"c": (305, 330),
     "bands": [(136, 180, "Delicate", BAND), (104, 136, "Gentle", BAND), (73, 104, "Normal", BAND), (41, 73, "Normal*", BAND),
               (0, 41, "Stainwash", BAND), (10, 59, "Hard Water Wash", BAND2, 33.2, 38.6)],
     "ticks": [(181, 360)]},
    {"c": (500, 330),
     "bands": [(200, 450, None, BAND), (148, 200, "40 min", BAND2), (151, 200, "Hard Water Wash", BAND2, 33.2, 38.6),
               (55, 90, "Off", None), (20, 55, "5min", None), (-18, 20, "10min", None), (-60, -18, "15min", None),
               (-125, -60, "Soak", None)],
     "ticks": [(100, 147)]},
    {"c": (700, 330),
     "bands": [(-14, 97, None, BAND), (60, 97, "Wash", None), (-14, 14, "Drain", None)],
     "ticks": [(98, 345)]},
    {"c": (897, 330),
     "bands": [(160, 455, None, BAND), (160, 195, "5min", BAND2), (60, 95, "Off", None), (250, 290, "3min", None)],
     "ticks": [(105, 150)]},
]
# where each word sits (angle of its middle, deg) for the loose words, i.e. entries with text and no own band
WORD_AT = {("Off", 0): 80, ("5min", 0): 50, ("10min", 0): 17, ("15min", 0): -30, ("Soak", 0): -95, ("40 min", 0): 172}


def knob(cv, kb, k):
    cu, cvv = uv(*kb["c"])

    def ring(d, P, kk):
        for b in kb["bands"]:
            a0, a1, text, shade = b[0], b[1], b[2], b[3]
            if shade is None:
                continue
            ri, ro = (b[4], b[5]) if len(b) > 4 else (R_IN, R_OUT)
            if len(b) > 4:
                ri, ro = b[4], b[5]
            box_ = [*P(cu - ro, cvv - ro), *P(cu + ro, cvv + ro)]
            d.arc(box_, -a1, -a0, fill=255, width=int((ro - ri) * kk))

    # each band on its own layer, so its own shade shows
    for b in kb["bands"]:
        a0, a1, text, shade = b[0], b[1], b[2], b[3]
        if shade is None:
            continue
        ri, ro = (b[4], b[5]) if len(b) > 4 else (R_IN, R_OUT)

        def one(d, P, kk, a0=a0, a1=a1, ri=ri, ro=ro):
            d.arc([*P(cu - ro, cvv - ro), *P(cu + ro, cvv + ro)], -a1, -a0, fill=255, width=int((ro - ri) * kk))
        cv.shape(shade, one)
        # the dark line that ends each segment
        for a in (a0, a1):
            def sep(d, P, kk, a=a, ri=ri, ro=ro):
                c, s = math.cos(math.radians(a)), -math.sin(math.radians(a))
                d.line([P(cu + ri * c, cvv + ri * s), P(cu + ro * c, cvv + ro * s)], fill=255, width=max(1, int(0.5 * kk)))
            if shade is not BAND or text is not None:
                cv.shape((40, 40, 44), sep)

    def ticks(d, P, kk):
        for a0, a1 in kb["ticks"]:
            a = a0
            while a <= a1:
                if not (270 - GRIP_GAP < a % 360 < 270 + GRIP_GAP) and not (a % 360 > 350 and False):
                    c, s = math.cos(math.radians(a)), -math.sin(math.radians(a))
                    d.line([P(cu + R_TK0 * c, cvv + R_TK0 * s), P(cu + R_TK1 * c, cvv + R_TK1 * s)], fill=255, width=max(1, int(0.55 * kk)))
                a += 3.0
    cv.shape(TICK, ticks)
    # the words, set along the bands
    for b in kb["bands"]:
        a0, a1, text = b[0], b[1], b[2]
        if not text:
            continue
        ri, ro = (b[4], b[5]) if len(b) > 4 else (R_IN, R_OUT)
        rm = (ri + ro) / 2
        ang = (a0 + a1) / 2
        if text in ("Off", "5min", "10min", "15min", "Soak", "3min", "Wash", "Drain") and a1 - a0 > 40:
            ang = {"Off": 80, "5min": 52, "10min": 18, "15min": -30, "Soak": -97, "3min": 270, "Wash": 84}.get(text, ang)
        if text == "Off" and kb["c"][0] == 897:
            ang = 80
        if text == "Drain":
            ang = -4
        if text == "40 min":
            ang = 172
        if text == "5min" and kb["c"][0] == 897:
            ang = 168
        if text == "3min":
            ang = -90
        a = ang if ang <= 180 else ang - 360
        rot = a - 90 if a > -50 else a + 90
        if rot <= -180:
            rot += 360
        c, s = math.cos(math.radians(a)), -math.sin(math.radians(a))
        h = 2.5 if len(text) > 7 else 2.7
        cv.rotated(text, (cu + rm * c, cvv + rm * s), h, rot, INK, MED if text.endswith("Wash") else DEMI)


def leaf(cv, x0, y0, x1, y1):
    a0, b0 = uv(x0, y0)
    a1, b1 = uv(x1, y1)
    lw = (b1 - b0) * 0.95

    def lf(d, P, kk):
        cx, cy = a0 + lw / 2, (b0 + b1) / 2
        pts = []
        for tt in np.linspace(0, math.pi, 24):
            pts.append((cx + lw / 2 * math.cos(tt) - lw * 0.18 * math.sin(tt), cy - lw * 0.5 * math.sin(tt) * 0.9 + (lw / 2 * math.cos(tt)) * 0.3))
        for tt in np.linspace(math.pi, 0, 24):
            pts.append((cx + lw / 2 * math.cos(tt), cy + lw * 0.12 * math.sin(tt) + (lw / 2 * math.cos(tt)) * 0.3))
        d.polygon([P(*q) for q in pts], fill=255)
    cv.shape(WHITE, lf)
    cv.word("Eco", (a0 + lw + 0.6, b0, a1, b1), WHITE, DEMI)


def console(img):
    cv = t.RGBA(FACE_W, FACE_H)
    for kb in KNOBS:
        knob(cv, kb, 1)
    for text, bx, face in [
        ("Fabric Type", (281, 214, 358, 230), BOLD), ("Wash Timer", (477, 214, 557, 230), BOLD),
        ("Drain Selector", (670, 214, 763, 230), BOLD), ("Turbo Dry", (880, 214, 946, 230), BOLD),
        ("Auto Restart", (240, 444, 303, 457), DEMI), ("Soak", (357, 444, 382, 457), DEMI),
        ("Hard Water Wash", (433, 444, 519, 457), DEMI), ("10 Stain Removal", (571, 444, 658, 457), DEMI),
        ("Buzzer", (710, 444, 745, 457), DEMI), ("Shockproof & Waterproof  Control Panel", (777, 444, 982, 457), DEMI),
    ]:
        cv.word(text, box(*bx), WHITE, face)
    # the thin dividers between the feature words
    def div(d, P, kk):
        for x in (319, 398, 536, 675, 762):
            d.line([P(*uv(x, 440)), P(*uv(x, 461))], fill=255, width=max(1, int(0.45 * kk)))
    cv.shape((150, 150, 156), div)
    # icons: the photo's own ink
    for bx in [(258, 211, 279, 232), (454, 211, 475, 233), (644, 213, 667, 232), (857, 211, 879, 233),
               (219, 441, 238, 459), (334, 441, 354, 459), (412, 441, 432, 459), (550, 441, 570, 459), (689, 441, 708, 459)]:
        a, (x0, y0, x1, y1) = t.photo_icon(img, bx)
        cv.fit(a, box(x0, y0, x1, y1), WHITE)
    leaf(cv, 581, 298, 607, 314)
    leaf(cv, 884, 416, 910, 429)
    # the 11.0 kg pill (photo: 944-988 x 412-429 px)
    pb = box(944, 411, 989, 429)

    def pill(d, P, kk):
        d.rounded_rectangle([*P(pb[0], pb[1]), *P(pb[2], pb[3])], radius=int(3.2 * kk), fill=255)
    cv.shape((224, 224, 228), pill)
    cv.word("11.0 kg", (pb[0] + 2.2, pb[1] + 2.0, pb[2] - 2.2, pb[3] - 2.0), (44, 44, 50), BOLD)
    cv.save(os.path.join(OUT, "console_print.png"))


def spin_logo(out):
    """'ace XL' (console_top.jpg: ace 520-636 px = 49 mm in a rounded single-storey face, XL 652-718 px = 28 mm bold)"""
    cv = t.RGBA(90, 18)
    a = t.render("ace", 0, 240, "/System/Library/Fonts/Supplemental/Futura.ttc")
    h = 49 * a.shape[0] / a.shape[1]
    cv.fit(a, (1, 15 - h, 50, 15), (240, 240, 244))
    x = t.render("XL", 0)
    xh = 28 * x.shape[0] / x.shape[1]
    cv.fit(x, (57, 15 - xh, 85, 15), (240, 240, 244))
    cv.save(out)


def detergent(out):
    w, h = 500, 130
    im = Image.new("RGB", (w, h), (52, 170, 222))
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(AVENIR, 62, index=1)       # Avenir Next Bold Italic: the cup's word leans (tub_dispenser.jpg)
    d.text((w / 2, h / 2), "DETERGENT", font=f, fill=(24, 88, 128), anchor="mm")
    im.save(out, quality=88)


def impeller(out, n=1024):
    """a plan of the impeller as tub_inside.jpg shows it (back of the machine up): dark dish with a ring of small holes,
    three light hexagonal pads 120 deg apart (back, front left, front right) and two light vane arms between the back pad
    and the other two. ESTIMATED: drawn from one oblique photo, the third pad's neighbour is hidden by the hub"""
    ss = 2
    im = Image.new("RGB", (n * ss, n * ss), (62, 62, 66))
    d = ImageDraw.Draw(im)
    c = n * ss / 2
    R = n * ss / 2
    d.ellipse([0, 0, 2 * R, 2 * R], fill=(54, 54, 58))
    d.ellipse([R * 0.06, R * 0.06, R * 1.94, R * 1.94], fill=(66, 66, 70))
    for i in range(60):                                  # the ring of small holes
        a = 2 * math.pi * i / 60
        x, y = c + R * 0.80 * math.cos(a), c - R * 0.80 * math.sin(a)
        r = R * 0.016
        d.ellipse([x - r, y - r, x + r, y + r], fill=(24, 24, 26))
    for ang in (90, 210, 330):                           # hexagonal pads
        x, y = c + R * 0.52 * math.cos(math.radians(ang)), c - R * 0.52 * math.sin(math.radians(ang))
        pts = [(x + R * 0.17 * math.cos(math.radians(60 * k + 30)), y - R * 0.17 * math.sin(math.radians(60 * k + 30))) for k in range(6)]
        d.polygon(pts, fill=(168, 168, 172), outline=(104, 104, 108))
    for ang in (28, 148):                                # vane arms
        a = math.radians(ang)
        p0 = (c + R * 0.16 * math.cos(a), c - R * 0.16 * math.sin(a))
        p1 = (c + R * 0.62 * math.cos(a), c - R * 0.62 * math.sin(a))
        d.line([p0, p1], fill=(120, 120, 124), width=int(R * 0.085))
        d.line([p0, p1], fill=(150, 150, 154), width=int(R * 0.03))
    im = im.resize((n, n), Image.LANCZOS)
    im.save(out, quality=88)


def main():
    os.makedirs(OUT, exist_ok=True)
    g = cv2.cvtColor(cv2.imread(os.path.join(PH, "console_top.jpg")), cv2.COLOR_BGR2GRAY)
    console(g)
    h = t.wordmark(165, os.path.join(OUT, "lid_logo.png"))
    spin_logo(os.path.join(OUT, "spin_logo.png"))
    detergent(os.path.join(OUT, "detergent.jpg"))
    impeller(os.path.join(OUT, "impeller.jpg"))
    t.hub(os.path.join(OUT, "hub.jpg"))
    print("console_print.png", FACE_W, "x", FACE_H, "mm; lid logo", round(h, 1), "mm tall")


if __name__ == "__main__":
    main()
