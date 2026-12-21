"""Textures and layout for the IFB Executive Plus VSG 1114, 11 kg front-load washing machine, stainless (SUS VCM) body.

usage: python3 tex_ifb_execvsg.py <photos dir> <logos dir> <out dir>
  photos: ifb_execvsg/front.webp        IFB's straight-on product photo of this model (its print reads
                                         "EXECUTIVE PLUS 11.0KG 1400RPM"), 2200 x 1320 with transparency
          ifb_execvsg/door_open.webp    IFB's photo of this model with the door open, same framing
          ifb_execvsg/ifb_logo_big.png  IFB's own logo file (ifbappliances.com, icons/ifb-logo.svg), rasterised
  writes <out dir>/ifb_execvsg/*.jpg and layout.json (every position the builder needs, in metres)

Scale. IFB's photo is a straight-on render: the cabinet spans columns 699-1501 (803 px for IFB's 598 mm, 1.343 px per mm)
and the door's chrome ring is round in it, so its pixels are square. At that scale the photo's cabinet is 838 mm tall, but
IFB publishes 875 mm (product page, manual p.77, Sangeetha's listing). The model is built to 875 mm: the fascia and the door
keep the photo's size and place under the top edge, and the 37 mm goes into the plain front below the door (the pump-filter
flap keeps its share of that height). This is an ESTIMATE of where the real machine is taller than IFB's render.

Text. Every word on the fascia and the display is set again in Arial or Arial Narrow (whichever matches the photo's
width-to-height), each fitted to the ink box it has in the photo; the display's icons and seven-segment digits are drawn
again as shapes in their photo boxes. The model line keeps the photo's own words. The dial and the power button are 3D.
"""
import json
import math
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

PHOTOS, LOGOS, OUT = sys.argv[1:4]
SLUG = "ifb_execvsg"
SRC = os.path.join(PHOTOS, SLUG)
D = os.path.join(OUT, SLUG)
os.makedirs(D, exist_ok=True)
ARIAL = "/System/Library/Fonts/Supplemental/Arial.ttf"
NARROW = "/System/Library/Fonts/Supplemental/Arial Narrow.ttf"
AVENIR = "/System/Library/Fonts/Avenir Next.ttc"
MASK = 240                          # px a fixed-size word is set at before it is scaled into its box (always down)

# ── IFB's size (product page, manual p.77): 598 W x 667 D x 875 H mm ──
W_MM, H_MM, D_MM = 598.0, 875.0, 667.0
MODEL_LINE = [("EXECUTIVE PLUS", (1325.5, 248.75, 1381.5, 254.5)), ("11.0KG", (1384.5, 248.75, 1407, 254.5)), ("1400RPM", (1409.5, 248.75, 1443.75, 254.5))]
DRAWER_ICONS = "ai_eco"            # the drawer's print under the grip: [Ai] [eco leaf] ECO INVERTER (IFB's drawer photo)

# ── the photo's scale and rows ──
C0, C1 = 711, 1513                 # the cabinet's columns (the fascia, its widest part)
PPM = (C1 - C0 + 1) / W_MM          # 1.3428 px per mm, both ways
CXP = (C0 + C1 + 1) / 2             # the centre line
TOP = 96.0                          # the fascia's top edge (875 mm)
FACE_BOT = 259.5                    # the fascia's front face ends here (its rounded lower edge, rows 258-261)
CHIN_BOT = 267.0                    # under it a dark chin slopes back to the mocha front (rows 262-288)
CAB_BOT = 1208.0                    # the cabinet's lower edge; the feet stand under it to row 1222
FEET = 12.0                         # mm, ESTIMATED: 10-15 px of foot under the cabinet in the photos
SEAM = 981.0                        # the groove between the drawer's face and the control panel
T = 7.0                             # texture px per mm on the fascia (BENCHMARK 2: about 7 px per mm for control panels)
K = T / PPM                         # texture px per photo px


def mx(col):                        # photo column -> metres from the centre line
    return round((col - CXP) / PPM / 1000, 5)


def my_top(row):                    # fascia rows -> metres above the floor, measured down from the top edge
    return round((H_MM - (row - TOP) / PPM) / 1000, 5)


def save(img, name, q=90):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size)


def load(name, bg=(255, 255, 255)):
    im = Image.open(os.path.join(SRC, name)).convert("RGBA")
    b = Image.new("RGBA", im.size, bg + (255,))
    b.alpha_composite(im)
    return np.asarray(b.convert("RGB")).astype(np.float32)


ph = load("front.webp")
grey = ph.mean(-1)
ALPHA = np.asarray(Image.open(os.path.join(SRC, "front.webp")).convert("RGBA"))[..., 3]


def fit_circle(ys, xs):
    A = np.c_[2 * xs, 2 * ys, np.ones(len(xs))]
    cx, cy, c = np.linalg.lstsq(A, xs ** 2 + ys ** 2, rcond=None)[0]
    return cx, cy, math.sqrt(c + cx ** 2 + cy ** 2)


# ── the door's chrome ring: a thin bright ring round the black glass. Fitted on IFB's front photo from the ring's outer and
# inner edges (the steepest fall and rise of brightness along 180 rays, 2 degrees apart; circle fits, 103 and 118 inliers):
# centre column 1111.5, row 627.6, chrome 247.4-256.2 mm out (the bright body of the 1014K's photo made its own fit unusable) ──
dcx, dcy = 1111.5, 627.6
RING_OUT, RING_IN = 256.2, 247.4
print(f"door ring: centre col {dcx:.1f} row {dcy:.1f}, chrome {RING_IN:.1f}-{RING_OUT:.1f} mm")

# the door keeps its place on the photo's scale (the photo's gap between the chin and the ring's top is 12 mm)
CHIN_Y = my_top(CHIN_BOT)
DOOR_Y = my_top(dcy)
DOOR_ROW_BOT = dcy + RING_OUT * PPM


def my(row):                        # any photo row -> metres above the floor
    if row <= CHIN_BOT:
        return my_top(row)
    if row <= DOOR_ROW_BOT:         # the door's zone: kept at the photo's scale round the door's centre
        return round(DOOR_Y - (row - dcy) / PPM / 1000, 5)
    # below the door: the photo's 177 mm stretched to the published height (ESTIMATED, see the note at the top)
    y0, y1 = DOOR_Y - RING_OUT / 1000, FEET / 1000
    return round(y0 + (row - DOOR_ROW_BOT) / (CAB_BOT - DOOR_ROW_BOT) * (y1 - y0), 5)


# ── the pump-filter flap: a thin dark circle at the lower right with the coin slot at its left edge ──
# fitted on the photo's edge: the steepest brightness change along 120 rays near r 97 px (119 inliers within 2.5 px)
fcx, fcy, fr = 1323.86, 1095.41, 96.98
print(f"flap: centre col {fcx:.1f} row {fcy:.1f}, r {fr / PPM:.1f} mm")


# ── fonts and words ──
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


# ── the control panel: the fascia right of the seam, the display glass, its print ──
# Every box below is the ink box of that word or mark on IFB's front photo (1.34 px per mm: the letters are 5-8 px tall). Words
# are found by ink(): the tight box of the bright pixels inside a hint region, so a word's box is measured, not typed.
PANEL_BOX = (SEAM, TOP, C1 + 1, FACE_BOT)                        # photo px
DISPLAY = (1253.0, 158.0, 1414.0, 214.5)                        # the touch display's glass
KNOB = (1073.0, 141.0, 1153.0, 221.0)                           # the dial (cone 56 mm; its bezel ring is part of the 3D)
POWER = (1428.5, 142.5, 1443.5, 156.5)                          # the power mark (a printed touch key on this model)
TEXT = (226, 226, 226)
DIMTXT = (150, 150, 150)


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


LROWS = [141.25, 155.5, 170.0, 185.0, 199.5, 214.25, 228.75]
LEFT = [("My IFB", (1012, 134, 1041.5, 148)), ("Express 15'", (1012, 149, 1066, 162)), ("Wool", (1012, 163.5, 1066, 177)),
        ("Active Wear", (1012, 178.5, 1066, 192)), ("CradleWash®", (1012, 193, 1066, 206.5)), ("Bulky", (1012, 207.5, 1066, 221)),
        ("Spin Dry/Rinse", (1012, 222, 1066, 235.5))]
RIGHT = [("Mix/Daily", (1168, 134, 1210, 148)), ("Cotton", (1168, 149, 1210, 162)), ("Synthetic", (1168, 163.5, 1210, 177)),
         ("Baby Wear", (1168, 178.5, 1210, 192)), ("Anti-Allergen", (1168, 193, 1210, 206.5)), ("Refresh", (1168, 207.5, 1191.5, 221)),
         ("Tub Clean", (1168, 222, 1210, 235.5))]
KEYS = [("Wi-Fi", (1255, 142.5, 1274, 152.5)), ("Rinse", (1288, 142.5, 1308, 152.5)), ("Steam", (1321, 142.5, 1343, 152.5)),
        ("Time Saver", (1349.5, 142.5, 1381.5, 152.5)), ("Warm Soak", (1384.5, 142.5, 1420, 152.5))]
SUPERS = [("*Reset", (1256, 135.5, 1274, 143)), ("*Aroma", (1322, 135.5, 1341, 143)), ("*Favourite", (1354, 135.5, 1377, 143)),
          ("*Prewash", (1390, 135.5, 1412, 143))]
BARS_TOP = [1281.25, 1314.25, 1348.0, 1382.0]                     # | between the touch keys (columns)
BOTS = [("DelayStart", (1246, 219, 1279.5, 229)), ("Hot Rinse", (1283, 219, 1313, 229)), ("Temp°C", (1319, 219, 1344.5, 229)),
        ("Spin", (1357, 219, 1373, 229)), ("AI DOS", (1388.5, 219, 1414, 229))]
BARS_BOT = [(1280.0, 220.5, 1281.2, 227.0), (1314.5, 220.5, 1315.7, 227.0), (1348.0, 220.5, 1349.2, 227.5), (1382.0, 220.5, 1383.2, 227.0)]
DIGITS = [("1", (1259.5, 176.0, 1266.0, 193.5), False), ("8", (1267.5, 176.0, 1277.0, 193.5), False), ("4", (1281.0, 176.0, 1293.0, 193.5), True),
          ("0", (1294.0, 176.0, 1305.5, 193.5), True), ("2", (1319.5, 176.0, 1331.0, 193.5), True), ("0", (1332.0, 176.0, 1342.5, 193.5), True),
          ("1", (1352.5, 176.0, 1357.5, 188.5), True), ("4", (1359.5, 176.0, 1367.5, 188.5), True), ("0", (1368.8, 176.0, 1376.0, 188.5), True),
          ("0", (1377.0, 176.0, 1384.0, 188.5), True)]
TOP_ICONS = [("wifi", (1257, 162.5, 1264, 169.0), True), ("drop", (1262.5, 163.5, 1268.5, 170.5), True), ("box", (1298.5, 163.5, 1304.5, 169.5), False),
             ("box", (1322.5, 163.5, 1329, 169.5), False), ("plus", (1331.5, 164.0, 1337.5, 169.0), False), ("cycle", (1355.5, 163.5, 1361.5, 169.5), False),
             ("heart", (1366.5, 163.5, 1373.5, 169.5), False), ("box", (1388.5, 163.5, 1394.5, 169.5), False), ("box", (1403.5, 163.5, 1409.5, 169.5), False),
             ("hourglass", (1308.0, 176.0, 1313.0, 183.0), False), ("kg", (1307.5, 187.5, 1313.5, 192.5), False)]
BOT_ICONS = [("circle", (1260.5, 201.5, 1266.0, 207.0), False), ("box", (1299.5, 201.5, 1305.5, 207.5), False), ("circle", (1329.5, 201.5, 1335.0, 207.0), False),
             ("lock", (1345.0, 200.0, 1351.0, 208.5), False), ("box", (1362.5, 201.5, 1368.5, 207.5), False), ("drop", (1388.5, 200.5, 1393.5, 207.5), True),
             ("gear", (1403.0, 200.5, 1410.0, 207.5), True)]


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


# the fascia's charcoal: IFB's photo reads 0.19-0.24 of white on the panel and 0.20-0.23 on the drawer face (print-free
# areas). Under the page's light (studio.hdr, exposure 1.05) this gloss black renders at about its texture value, so the
# texture holds 48 (look pass 5 Nov 2026; it held 30 for the older neutral light, which lifted it about 2x).
BASE = 48


def panel(name="panel.jpg"):
    x0, y0, x1, y1 = PANEL_BOX
    tw, th = round((x1 - x0) * K), round((y1 - y0) * K)
    # the fascia's tone row by row, from print-free columns (between the dial and the display, and right of the power mark)
    cols = np.r_[1226:1246, 1450:1500]
    prof = np.median(grey[int(y0):int(y1) + 1][:, cols], axis=1)
    prof[:6] = prof[6]                                        # the top edge's highlight belongs to the 3D bevel
    prof[-5:] = prof[-6]
    prof = cv2.GaussianBlur(prof.reshape(-1, 1).astype(np.float32), (1, 0), 3).ravel()
    prof = BASE + (prof - prof.mean()) * 0.5                  # half the photo's studio gradient; the viewer lights the rest
    rows = np.interp(np.arange(th) / K + y0, np.arange(len(prof)) + y0, prof)
    can = np.repeat(np.repeat(rows[:, None, None], tw, 1), 3, 2).astype(np.float32)
    org = (x0, y0)
    # the display glass: near black, a little lighter towards its lower edge, a fine light rim
    gx0, gy0, gx1, gy1 = [(v - o) * K for v, o in zip(DISPLAY, org * 2)]
    mask = Image.new("L", (tw, th), 0)
    ImageDraw.Draw(mask).rounded_rectangle([gx0, gy0, gx1, gy1], radius=1.5 * T, fill=255)
    mk = np.asarray(mask).astype(np.float32)[..., None] / 255
    yy = (np.arange(th)[:, None, None] - gy0) / max(1, gy1 - gy0)
    glass = 7 + 14 * np.clip((yy - 0.8) / 0.2, 0, 1) ** 2
    can = can * (1 - mk) + glass * mk
    rim = Image.new("L", (tw, th), 0)
    ImageDraw.Draw(rim).rounded_rectangle([gx0, gy0, gx1, gy1], radius=1.5 * T, outline=255, width=max(1, round(0.3 * T)))
    blend(can, np.asarray(rim).astype(np.float32) / 255 * 0.35, 0, 0, (120, 120, 122))
    # the programme words: left of the dial left-aligned, right of it right-aligned, each fitted to its measured ink box
    for s, h in LEFT:
        word(can, s, ink(h), org, TEXT, "l")
    put(can, icon("house"), ink((1041.5, 132, 1057, 148), 0.3), org, TEXT, keep="fit")
    for s, h in RIGHT:
        word(can, s, ink(h), org, TEXT, "r")
    put(can, icon2("refresh"), ink((1191.5, 207, 1208, 222), 0.3), org, TEXT, keep="fit")
    # the touch keys above the display (with their starred notes), and the key row below it
    for s, h in KEYS:
        word(can, s, ink(h), org, TEXT)
    for s, h in SUPERS:
        word(can, s, ink(h, 0.3), org, (190, 190, 190))
    for bx in BARS_TOP:
        put(can, np.ones((10, 1), np.float32), (bx - 0.45, 143.2, bx + 0.45, 151.2), org, (200, 200, 200), keep="h")
    word(can, "*Press and Hold for 3 sec.", ink((1360, 126.5, 1421, 135), 0.3), org, (170, 170, 170), "r")
    for s, h in BOTS:
        word(can, s, ink(h, 0.3), org, (215, 215, 215))
    word(can, "*Modify", ink((1392, 229.5, 1410, 236), 0.3), org, (170, 170, 170))
    for xa, ya, xb, yb in BARS_BOT:
        put(can, np.ones((10, 1), np.float32), (xa, ya, xb, yb), org, (200, 200, 200), keep="xy")
    # "- AI DOS -" over Temp and Spin: a dash, the words, a dash, with the child lock and its bracket under them
    word(can, "AI DOS", (1341.5, 215.3, 1355.5, 218.6), org, (200, 200, 200))
    for xa, xb in ((1331.0, 1340.0), (1357.0, 1367.5)):
        put(can, np.ones((1, 10), np.float32), (xa, 216.6, xb, 217.4), org, (200, 200, 200), keep="xy")
    for xa, ya, xb, yb in ((1332.5, 233.4, 1344.5, 234.2), (1352.0, 233.4, 1365.0, 234.2), (1332.5, 229.5, 1333.3, 234.2), (1364.2, 229.5, 1365.0, 234.2)):
        put(can, np.ones((1, 10), np.float32), (xa, ya, xb, yb), org, (200, 200, 200), keep="xy")
    # the display: ghost digits, lit digits, small marks, the dashes at its right
    for kind, b, lit in TOP_ICONS + BOT_ICONS:
        put(can, anyicon(kind), b, org, (246, 246, 246) if lit else (96, 96, 98), keep="fit")
    for ch, b, lit in DIGITS:
        put(can, seven(ch, 22 if lit else 12), b, org, (250, 250, 250) if lit else (88, 88, 90), keep="h", align="r")
    for yc in (181.0, 188.5):
        put(can, np.ones((10, 10), np.float32), (1273.3, yc - 0.8, 1275.0, yc + 0.8), org, (88, 88, 90), keep="fit")
    word(can, "°C", (1344.5, 177.0, 1350.0, 181.5), org, (96, 96, 98))
    word(can, "ml", (1403.7, 192.8, 1410.5, 198.0), org, (246, 246, 246))
    put(can, np.ones((10, 10), np.float32), (1425.0, 183.8, 1447.0, 185.4), org, (205, 205, 205), keep="xy")
    put(can, np.ones((10, 10), np.float32), (1432.5, 201.4, 1441.0, 203.4), org, (235, 235, 235), keep="xy")
    put(can, icon2("power"), POWER, org, (235, 235, 235), keep="fit")
    put(can, icon("playpause"), (1428.75, 217.0, 1443.75, 229.0), org, (235, 235, 235), keep="fit")
    # under the dial: the POWER STEAM mark and word, a rule, OXYJET; at the right the model line and the SMART APP mark
    red = (236, 70, 88)
    put(can, power_steam_icon(), ink((1016, 243, 1030, 256), 0.3), org, red, keep="fit")
    m = text_mask("POWER STEAM®", MASK, ARIAL.replace("Arial.ttf", "Arial Bold.ttf"))
    put(can, m, ink((1030, 245, 1087.8, 256), 0.3), org, red, keep="w", align="l")
    put(can, np.ones((10, 1), np.float32), (1089.6, 246.3, 1090.6, 254.0), org, (210, 210, 210), keep="xy")
    word(can, "OXYJET®", ink((1094, 244, 1128, 256), 0.35), org, (230, 230, 230), "l")
    for s, b in MODEL_LINE:
        put(can, text_mask(s, MASK, AVENIR, 7), b, org, (205, 205, 205), keep="w")
    put(can, icon2("phone"), (1461.0, 235.75, 1472.5, 248.75), org, (205, 205, 205), keep="fit")
    word(can, "SMART APP", (1453.0, 250.75, 1477.5, 255.0), org, (190, 190, 190))
    can = np.clip(can, 0, 255).astype(np.uint8)
    if name:
        save(Image.fromarray(can), name, 90)
    return can


def power_steam_icon():
    im = Image.new("L", (200, 200), 0)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, 200, 200], 40, fill=255)
    d.line([(40, 100), (100, 45), (160, 100)], fill=0, width=20)
    d.line([(60, 85), (60, 160), (140, 160), (140, 85)], fill=0, width=18)
    for x in (82, 100, 118):
        d.line([(x, 140), (x, 105)], fill=0, width=9)
    a = np.asarray(im).astype(np.float32) / 255
    return a


# ── the drawer's face: the IFB mark, the grip (a 3D pocket with a chrome lip) and the print under it ──
DRAWER_BOX = (C0, TOP, SEAM, FACE_BOT)
LOGO = (829.25, 162.75, 873.0, 177.5)                # IFB's mark (photo ink box)
GRIP = (758.0, 190.25, 943.75, 240.5)                # the grip pocket, its chrome lip along the top (rows 183-191)
LIP_BOT = 197.0
PRINT = (765.75, 245.0, 832.0, 254.5)              # [Ai] [eco leaf] ECO INVERTER (measured on the 4 x crop of IFB's front photo)
# The same print as the Executive Plus's drawer, drawn at 0.9 of its size (the VSG's reads 9.7 px against its 10.7 px). Its
# shapes are the 1014K's, traced on IFB's lined-up drawer photo; the VSG's own drawer photo (an oblique close-up) shows the
# same light blue [Ai] square and light grey eco square, so the colours are read off it by eye: fill and ink below.
AI_BOX = (765.75, 245.0, 775.5, 254.5)             # the light blue rounded square
ECO_BOX = (777.5, 245.0, 787.0, 254.5)             # the light grey rounded square
ECO_ICON = (779.1, 245.95, 786.4, 253.9)           # the eco mark inside it
ECO_TEXT = (788.75, 248.25, 832.0, 254.5)          # ECO INVERTER's ink box
AI_FILL, AI_INK = (104, 176, 228), (22, 40, 72)
ECO_FILL, ECO_INK = (214, 214, 214), (58, 66, 66)
OLD_AI = (756.0, 236.6, 766.7, 247.3)              # the 1014K's [Ai] box the shapes below are written in
SQ_R = 1.8                                         # the squares' corner radius
DIN = "/System/Library/Fonts/Supplemental/DIN Alternate Bold.ttf"   # ECO INVERTER: square C and O, upright (I stems within 1 deg)
PRINT_GREY = (205, 205, 205)
# IFB's eco mark (the same on the Serena), traced on IFB's lined-up drawer photos: a drop outline with a leaf in its lower
# left and two bubbles at its right. Units are px of the 6 x lined-up Serena crop; ECO_FRAME is the mark's frame in them.
ECO_FRAME = (23.0, 18.0, 92.0, 90.0)


def tbox(box, org, pad=0.0):
    x0, y0, x1, y1 = [(v - o) * K for v, o in zip(box, org * 2)]
    return int(x0 - pad * K), int(y0 - pad * K), int(np.ceil(x1 + pad * K)), int(np.ceil(y1 + pad * K))


def vec(can, org, box, colour, fn, ss=8):
    """Vector marks drawn by fn(d, P, W) in front-photo px (P maps a point, W a width), at ss x, then blended on."""
    X0, Y0, X1, Y1 = tbox(box, org, 1.0)
    im = Image.new("L", ((X1 - X0) * ss, (Y1 - Y0) * ss), 0)
    fn(ImageDraw.Draw(im), lambda x, y: (((x - org[0]) * K - X0) * ss, ((y - org[1]) * K - Y0) * ss), lambda w: w * K * ss)
    m = cv2.resize(np.asarray(im).astype(np.float32) / 255, (X1 - X0, Y1 - Y0), interpolation=cv2.INTER_AREA)
    blend(can, m, X0, Y0, colour)


def bez(p0, p1, p2, p3, n=40):
    t = np.linspace(0, 1, n)[:, None]
    p0, p1, p2, p3 = (np.array(q, float) for q in (p0, p1, p2, p3))
    return [tuple(q) for q in (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3]


def stroke(d, pts, w, caps=True):
    d.line(pts, fill=255, width=max(1, round(w)), joint="curve")
    if caps:
        for x, y in (pts[0], pts[-1]):
            d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=255)


def eco_mark(box, weight=1.0):
    """IFB's eco mark fitted into a front-photo box; weight scales the strokes (dark print on light reads thinner in the
    photo than light print on dark: about 3.9 units against 7 at the arch)."""
    fx0, fy0, fx1, fy1 = ECO_FRAME
    sx, sy = (box[2] - box[0]) / (fx1 - fx0), (box[3] - box[1]) / (fy1 - fy0)
    def fn(d, P, W):
        Q = lambda pts: [P(box[0] + (x - fx0) * sx, box[1] + (y - fy0) * sy) for x, y in pts]
        ww = lambda u: W(u * sx * weight)
        a = np.linspace(-np.pi / 2, 0, 50)
        stroke(d, Q([(32, 44), (32, 19)] + list(zip(32 + 28.5 * np.cos(a), 70 + 51 * np.sin(a))) + [(60.5, 72)]), ww(5.4))
        A, T = (26.5, 49.0), (57.0, 87.0)
        stroke(d, Q(bez(A, (44, 55), (55, 64), T)), ww(4.3))
        stroke(d, Q([A, (26.5, 66)] + bez((26.5, 66), (28, 74), (42, 82), T)), ww(4.3))
        stroke(d, Q(bez((37, 60), (37.5, 70), (44, 77), (54, 84))), ww(4.0))
        for (cx, cy), r, w in (((70, 30.3), 5.4, 4.4), ((79, 56), 7.6, 4.8)):
            (X, Y), = Q([(cx, cy)])
            for rr, fill in ((r + w * weight / 2, 255), (r - w * weight / 2, 0)):
                rx, ry = W(rr * sx), W(rr * sy)
                d.ellipse([X - rx, Y - ry, X + rx, Y + ry], fill=fill)
    return fn


def ai_mark(d, P0, W0):
    """[Ai]: a thin frame open at its top right, a geometric A and an i (the 1014K's front px, read off its lined-up drawer
    photo), moved into AI_BOX."""
    sx, sy = (AI_BOX[2] - AI_BOX[0]) / (OLD_AI[2] - OLD_AI[0]), (AI_BOX[3] - AI_BOX[1]) / (OLD_AI[3] - OLD_AI[1])
    P = lambda x, y: P0(AI_BOX[0] + (x - OLD_AI[0]) * sx, AI_BOX[1] + (y - OLD_AI[1]) * sy)
    W = lambda w: W0(w * sx)
    stroke(d, [P(763.08, 238.58), P(757.83, 238.58), P(757.83, 245.58), P(764.58, 245.58), P(764.58, 245.0)], W(0.33))
    stroke(d, [P(759.58, 244.08), P(760.92, 240.13), P(761.42, 240.13), P(762.75, 244.08)], W(0.6), caps=False)
    stroke(d, [P(760.03, 242.67), P(762.31, 242.67)], W(0.5), caps=False)
    for x0, y0, x1, y1 in ((764.17, 239.83, 764.83, 244.17), (764.17, 238.25, 764.83, 239.0)):
        (X0, Y0), (X1, Y1) = P(x0, y0), P(x1, y1)
        d.rectangle([X0, Y0, X1, Y1], fill=255)


def rounded(box, r):
    def fn(d, P, W):
        (X0, Y0), (X1, Y1) = P(box[0], box[1]), P(box[2], box[3])
        d.rounded_rectangle([X0, Y0, X1, Y1], radius=W(r), fill=255)
    return fn


def drawer():
    x0, y0, x1, y1 = DRAWER_BOX
    tw, th = round((x1 - x0) * K), round((y1 - y0) * K)
    cols = np.r_[722:748, 955:975]
    prof = np.median(grey[int(y0):int(y1) + 1][:, cols], axis=1)
    prof[:6] = prof[6]
    prof[-5:] = prof[-6]
    prof = cv2.GaussianBlur(prof.reshape(-1, 1).astype(np.float32), (1, 0), 3).ravel()
    prof = BASE + (prof - prof.mean()) * 0.5
    rows = np.interp(np.arange(th) / K + y0, np.arange(len(prof)) + y0, prof)
    can = np.repeat(np.repeat(rows[:, None, None], tw, 1), 3, 2).astype(np.float32)
    org = (x0, y0)
    logo = np.asarray(Image.open(os.path.join(SRC, "ifb_logo_big.png")).convert("RGBA"))[..., 3].astype(np.float32) / 255
    ys, xs = np.where(logo > 0.3)
    logo = logo[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    put(can, logo, LOGO, org, (214, 214, 214), keep="w")
    # the pocket's inside, seen through its opening, is a separate dark part; here the face keeps its tone
    if DRAWER_ICONS == "ai_eco":
        # [Ai] (a light blue rounded square, a thin dark frame inside it, a dark "Ai"), the eco mark (a light grey rounded
        # square with the drop, the leaf and two bubbles in dark grey), then ECO INVERTER. Shapes are drawn again as vectors
        # on IFB's drawer photo lined up on the front photo (drawer_photo); colours are that photo's, the words DIN Alternate.
        for box, marks, fill, ink_c in ((AI_BOX, ai_mark, AI_FILL, AI_INK), (ECO_BOX, eco_mark(ECO_ICON, 0.8), ECO_FILL, ECO_INK)):
            vec(can, org, box, fill, rounded(box, SQ_R))
            vec(can, org, box, ink_c, marks)
        put(can, text_mask("ECO INVERTER", MASK, DIN), ECO_TEXT, org, PRINT_GREY, keep="xy")
    save(Image.fromarray(np.clip(can, 0, 255).astype(np.uint8)), "drawer.jpg", 90)


# ── the mocha front: IFB's colour, with half of the photo's fall in brightness from top to bottom ──
# Colour: IFB's front photo reads (55, 48, 43) on average over the mocha front, 0.191 of white (its print and background
# white are 255), R/G 1.157, B/G 0.893. Rendered as a plain paint (metal 0, rough 0.42) under the page's light, this base
# gives 0.195 of the white card on the web (R/G 1.19, B/G 0.87) and 0.181 in RealityKit (R/G 1.10, B/G 0.93): the web's dark
# end turns redder and RealityKit's greyer, so the base sits between them (look pass 5 Nov 2026). Metal 0.25 (before)
# tinted the web's reflections and read redder (R/G 1.20 at 0.24 of white).
RATIO = 0.84                                     # the colour the model carries over the photo's: the Executive Plus look pass took 0.79 on the dark colours (9014K notes); the light steel is checked in the render
MOCHA = None                                     # the stainless front: set in front_fall() from the photo
FALL = 0.5                                       # the share of the photo's top-to-bottom fall kept; the viewer's light gives the rest


def lin(v):
    v = np.asarray(v, np.float64) / 255
    return np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)


def srgb(v):
    v = np.clip(v, 0, 1)
    return 255 * np.where(v <= 0.0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - 0.055)


def front_fall():
    """front.jpg: the mocha front from the chin (top, v 0) to the feet (bottom, v 1). The photo's light is split into a
    column part (the softbox's bright left and right edges, left out) and a row part, of which FALL is kept."""
    Y = lin(ph).mean(-1)
    H, W = Y.shape
    yy, xx = np.mgrid[0:H, 0:W]
    body = (ALPHA > 250) & (xx > C0 + 8) & (xx < C1 - 8) & (yy > CHIN_BOT + 4) & (yy < CAB_BOT - 4)
    body &= np.hypot(xx - dcx, yy - dcy) > RING_OUT * PPM + 8
    body &= np.hypot(xx - fcx, yy - fcy) > fr + 8
    low = body & (yy > DOOR_ROW_BOT + 10)
    col = np.array([np.median(Y[low[:, c], c]) if low[:, c].sum() > 20 else np.nan for c in range(W)])
    cs = np.isfinite(col)
    col = np.interp(np.arange(W), np.where(cs)[0], col[cs])
    col /= np.median(col[C0 + 8:C1 - 8])
    rows = np.arange(int(CHIN_BOT) + 5, int(CAB_BOT) - 4)
    prof = np.array([np.median(Y[r, body[r]] / col[body[r]]) for r in rows])
    weight = np.array([body[r].sum() for r in rows], np.float64)
    prof = cv2.GaussianBlur(prof.reshape(-1, 1).astype(np.float32), (1, 0), 12).ravel()
    global MOCHA
    MOCHA = tuple(int(round(v)) for v in np.clip(np.median(ph[body], axis=0) * RATIO, 0, 255))
    print("steel body: photo median", np.median(ph[body], axis=0).round(1), "-> base", MOCHA)
    gain = (prof / np.average(prof, weights=weight)) ** FALL
    gain /= np.average(gain, weights=weight)
    # texture rows: v from the chin (y = CHIN_Y) to the floor of the front (y = FEET), through the photo rows
    th = 512
    ys = CHIN_Y - (np.arange(th) + 0.5) / th * (CHIN_Y - FEET / 1000)
    row_of = np.interp(ys[::-1], [my(r) for r in rows[::-1]], rows[::-1])[::-1]
    g = np.interp(row_of, rows, gain)
    tex = srgb(lin(MOCHA)[None, :] * g[:, None])
    img = np.repeat(tex[:, None, :], 8, 1)
    save(Image.fromarray(np.clip(np.round(img), 0, 255).astype(np.uint8)), "front.jpg", 92)
    print(f"front fall: top {g[:20].mean():.2f}, middle {g[th // 2]:.2f}, bottom {g[-20:].mean():.2f} of the mean (linear)")


# ── generated surfaces: the dial's brushed top, the power button, the drum's holes, the ribbed hose ──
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


def power_button():
    n = 256
    yy, xx = np.mgrid[0:n, 0:n] - (n - 1) / 2
    r = np.hypot(xx, yy) / (n / 2)
    ang = np.arctan2(yy, xx)
    v = 170 + 50 * np.cos(2 * ang + 0.8) * (1 - r * 0.4)
    can = np.repeat(np.clip(v, 0, 255)[..., None], 3, 2).astype(np.float32)
    ic = Image.new("L", (n, n), 0)
    d = ImageDraw.Draw(ic)
    d.arc([70, 72, 186, 188], 300, 240, fill=255, width=9)
    d.line([(128, 58), (128, 128)], fill=255, width=9)
    blend(can, cv2.GaussianBlur(np.asarray(ic).astype(np.float32) / 255, (0, 0), 0.8), 0, 0, (110, 112, 116))
    save(Image.fromarray(can.astype(np.uint8)), "btn_power.jpg", 88)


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


# ── the open-door photo: the door seat, the gasket, the lock and the hinge plate, about the door's centre ──
def open_layout():
    op = load("door_open.webp")
    al = np.asarray(Image.open(os.path.join(SRC, "door_open.webp")).convert("RGBA"))[..., 3]
    cols = np.where(al[150] > 128)[0]
    ppm = (cols.max() - cols.min() + 1) / W_MM
    print(f"open photo: cabinet columns {cols.min()}-{cols.max()}, {ppm:.4f} px per mm")
    return ppm



# ── the prints a shopper reads close up, at 12 px per mm (19-21 Nov clarity pass) ──
# panel.jpg above stays at T (7 px per mm) as the strip's own texture. The same drawing is made again at HI px per mm for
# what is laid over it: the strip's flat face in two halves (each under the 4096 px a phone or headset loads), cut at the
# emptiest column right of the display; the display glass's face as its own texture; and the drawer's
# face (drawer.jpg, 200 mm across, fits in one texture at HI). decals.json gives each one's rectangle on panel.jpg (u, v).
HI = 12.0
TEX_MAX = 4096


def save_hi(a, name, q=88):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(os.path.join(D, name), quality=q, subsampling=0, optimize=True)
    print("wrote", os.path.join(D, name), a.shape[1], "x", a.shape[0])


def panel_hi():
    can = panel(None)
    x0, y0 = PANEL_BOX[0], PANEL_BOX[1]
    h, w = can.shape[:2]
    # the join: the emptiest column between the display's right edge and the next print (no word, mark or rule there)
    lo = max(w - TEX_MAX + 16, math.ceil((DISPLAY[2] + 3 - x0) * K))
    hi = min(TEX_MAX - 16, round((DISPLAY[2] + 110 - x0) * K))
    g = can.astype(np.float32).max(2)
    ink = (np.abs(g - np.median(g, axis=1, keepdims=True)) > 14).sum(0).astype(np.float32)
    ink = np.convolve(ink, np.ones(61), "same")
    run = np.flatnonzero(ink[lo:hi] == ink[lo:hi].min())
    run = run[:np.argmax(np.diff(np.r_[run, 10 ** 9]) > 1) + 1]      # the first stretch of the emptiest columns
    cut = int(lo + run[len(run) // 2])                              # and its middle
    print("join at photo column", round(x0 + cut / K, 1), "ink there", float(ink[cut]))
    assert cut <= TEX_MAX and w - cut <= TEX_MAX, (w, cut)
    a, b = math.floor((DISPLAY[0] - x0) * K) - 2, math.ceil((DISPLAY[2] - x0) * K) + 2
    c, d = math.floor((DISPLAY[1] - y0) * K) - 2, math.ceil((DISPLAY[3] - y0) * K) + 2
    save_hi(can[c:d, a:b], "display.jpg")
    # the strip's halves never show the display (their faces have its opening): flat there, to keep the files small
    face = can.copy()
    face[c + 4:d - 4, a + 4:b - 4] = 10
    save_hi(face[:, :cut], "panel_a.jpg")
    save_hi(face[:, cut:], "panel_b.jpg")
    rects = {"panelA": {"file": "panel_a.jpg", "rect": [0.0, 0.0, cut / w, 1.0]},
             "panelB": {"file": "panel_b.jpg", "rect": [cut / w, 0.0, 1.0, 1.0]},
             "display": {"file": "display.jpg", "rect": [a / w, c / h, b / w, d / h]}}
    with open(os.path.join(D, "decals.json"), "w") as f:
        json.dump(rects, f, indent=1)
    print("wrote decals.json, cut at", cut, "of", w, "px")


panel()
T, K = HI, HI / PPM
panel_hi()
drawer()
T, K = 7.0, 7.0 / PPM
front_fall()
knob_top()
power_button()
drum()
hose()
ppm_open = open_layout()


# ── the door glass's print: REAL / TEMPERED GLASS in light grey at the glass's foot (the photo's ink boxes, set again in
# Avenir Next at 12 px per mm as an ink-only picture with alpha, laid on the glass by the builder). The small BIS glass sticker
# above it (about 4 px tall type on the photo) cannot be read, so it is left out. ──
DP = (1056.0, 901.0, 1171.0, 926.0)
DP_WORDS = [("REAL", (1098.0, 903.0, 1128.0, 912.0)), ("TEMPERED GLASS", (1058.0, 916.0, 1169.0, 924.0))]


def door_print():
    ppm = 12.0
    w, h = round((DP[2] - DP[0]) / PPM * ppm), round((DP[3] - DP[1]) / PPM * ppm)
    a = np.zeros((h, w), np.float32)
    for sword, (x0, y0, x1, y1) in DP_WORDS:
        m = text_mask(sword, MASK, AVENIR, 5)
        bx0, by0, bx1, by1 = [(v - o) / PPM * ppm for v, o in zip((x0, y0, x1, y1), (DP[0], DP[1]) * 2)]
        mm = cv2.resize(m, (max(1, round(bx1 - bx0)), max(1, round(by1 - by0))), interpolation=cv2.INTER_AREA)
        X, Y = round(bx0), round(by0)
        a[Y:Y + mm.shape[0], X:X + mm.shape[1]] = np.maximum(a[Y:Y + mm.shape[0], X:X + mm.shape[1]], mm)
    rgba = np.zeros((h, w, 4), np.uint8)
    rgba[..., :3] = (150, 150, 152)
    rgba[..., 3] = np.clip(a * 255 * 0.9, 0, 255).astype(np.uint8)
    save(Image.fromarray(rgba, "RGBA"), "door_print.png")
    return {"x0": round((DP[0] - dcx) / PPM / 1000, 5), "x1": round((DP[2] - dcx) / PPM / 1000, 5),
            "y0": round(-(DP[3] - dcy) / PPM / 1000, 5), "y1": round(-(DP[1] - dcy) / PPM / 1000, 5)}


DOOR_PRINT = door_print()


# ── the Ai DOS tank's lid (IFB's drawer photo, the oblique close-up): the white tank that sits in the drawer. Its top shows, from
# the back: a PUSH key, the REFRESH window and its word, then "[Ai] DOS", an orange line, the softener well (flower, SOFTENER
# 400ml) at the left and the detergent well (drop, DETERGENT 800ml) at the right. The words are read off that photo; the
# places and sizes on the lid are ESTIMATED from it (oblique view). 170 x 200 mm at 12 px per mm, upright for someone standing
# in front of the machine (the image's bottom is the front). ──
TANK_W, TANK_D = 170.0, 200.0


def tank_print():
    ppm = 12.0
    w, h = round(TANK_W * ppm), round(TANK_D * ppm)
    can = np.full((h, w, 3), 238.0, np.float32)
    ss = 4
    def vecmm(draw, colour):
        im = Image.new("L", (w * ss, h * ss), 0)
        draw(ImageDraw.Draw(im), lambda x, y: (x * ppm * ss, y * ppm * ss), lambda v: v * ppm * ss)
        m = cv2.resize(np.asarray(im).astype(np.float32) / 255, (w, h), interpolation=cv2.INTER_AREA)
        blend(can, m, 0, 0, colour)
    def rr(x0, y0, x1, y1, r, outline=None, fill=True, wd=0.5):
        def f(d, P, W):
            (a, b), (c, e) = P(x0, y0), P(x1, y1)
            d.rounded_rectangle([a, b, c, e], radius=W(r), fill=255 if fill else None, outline=255 if outline else None, width=max(1, round(W(wd))))
        return f
    vecmm(rr(10, 12, 44, 42, 4), (230, 230, 230)); vecmm(rr(10, 12, 44, 42, 4, outline=True, fill=False), (204, 204, 204))
    vecmm(rr(62, 8, 124, 54, 4), (216, 218, 220)); vecmm(rr(62, 8, 124, 54, 4, outline=True, fill=False, wd=0.7), (196, 198, 200))
    def word_mm(sword, x0, y0, x1, y1, colour, path=AVENIR, index=5):
        m = text_mask(sword, MASK, path, index)
        mm = cv2.resize(m, (max(1, round((x1 - x0) * ppm)), max(1, round((y1 - y0) * ppm))), interpolation=cv2.INTER_AREA)
        blend(can, mm, round(x0 * ppm), round(y0 * ppm), colour)
    word_mm("PUSH", 17, 22, 37, 31, (184, 184, 186))
    word_mm("REFRESH", 74, 60, 112, 68, (190, 192, 194))
    # [Ai] DOS
    vecmm(rr(58, 92, 72, 106, 2), (104, 176, 228))
    def ai(d, P, W):
        stroke(d, [P(61.0, 103.5), P(63.2, 95.0), P(63.9, 95.0), P(66.1, 103.5)], W(1.1), caps=False)
        stroke(d, [P(61.9, 100.2), P(65.3, 100.2)], W(0.9), caps=False)
        (a, b), (c, e) = P(67.4, 95.5), P(68.5, 103.5)
        d.rectangle([a, b, c, e], fill=255)
    vecmm(ai, (22, 40, 72))
    word_mm("DOS", 76, 92, 104, 106, (120, 122, 124), AVENIR, 5)
    def orange(d, P, W):
        stroke(d, [P(88.0, 122.0), P(93.0, 140.0)], W(1.0))
    vecmm(orange, (238, 122, 52))
    # softener: flower, SOFTENER, 400ml
    def flower(d, P, W):
        for k in range(6):
            a = k * math.pi / 3
            cx, cy = 40 + 6.2 * math.cos(a), 128 + 6.2 * math.sin(a)
            (x0_, y0_), (x1_, y1_) = P(cx - 5.2, cy - 5.2), P(cx + 5.2, cy + 5.2)
            d.ellipse([x0_, y0_, x1_, y1_], outline=255, width=max(1, round(W(0.7))))
        (x0_, y0_), (x1_, y1_) = P(36.5, 124.5), P(43.5, 131.5)
        d.ellipse([x0_, y0_, x1_, y1_], fill=0)
    vecmm(flower, (128, 130, 132))
    word_mm("SOFTENER", 22, 148, 58, 155, (126, 128, 130)); word_mm("400ml", 31, 157, 49, 162, (126, 128, 130))
    # detergent: drop, DETERGENT, 800ml
    def drop(d, P, W):
        pts = [P(128.0, 104.0), P(120.0, 118.0)] + [P(128.0 + 8.5 * math.cos(a), 122.0 + 8.5 * math.sin(a)) for a in np.linspace(math.radians(160), math.radians(20), 24)] + [P(128.0, 104.0)]
        d.line(pts, fill=255, width=max(1, round(W(0.8))), joint="curve")
        for yy in (121.0, 124.0, 127.0):
            d.line([P(124.0, yy), P(132.0, yy)], fill=255, width=max(1, round(W(0.6))))
    vecmm(drop, (128, 130, 132))
    word_mm("DETERGENT", 106, 140, 150, 147, (126, 128, 130)); word_mm("800ml", 119, 149, 137, 154, (126, 128, 130))
    save(Image.fromarray(np.clip(can, 0, 255).astype(np.uint8)), "tank.jpg", 88)


tank_print()

ft = 0.0
L = {
    "W": W_MM / 1000, "H": H_MM / 1000, "D": D_MM / 1000, "feet": FEET / 1000,
    "face_bot": my_top(FACE_BOT), "chin_bot": CHIN_Y, "seam": mx(SEAM),
    "panel_uv": {"x0": mx(PANEL_BOX[0]), "x1": mx(PANEL_BOX[2]), "y0": my_top(PANEL_BOX[3]), "y1": my_top(PANEL_BOX[1])},
    "drawer_uv": {"x0": mx(DRAWER_BOX[0]), "x1": mx(DRAWER_BOX[2]), "y0": my_top(DRAWER_BOX[3]), "y1": my_top(DRAWER_BOX[1])},
    "display": {"x0": mx(DISPLAY[0]), "x1": mx(DISPLAY[2]), "y0": my_top(DISPLAY[3]), "y1": my_top(DISPLAY[1])},
    "knob": {"x": mx((KNOB[0] + KNOB[2]) / 2), "y": my_top((KNOB[1] + KNOB[3]) / 2), "r": round((KNOB[2] - KNOB[0]) / 2 / PPM / 1000, 5)},
    "power": {"x": mx((POWER[0] + POWER[2]) / 2), "y": my_top((POWER[1] + POWER[3]) / 2), "r": round((POWER[2] - POWER[0]) / 2 / PPM / 1000, 5)},
    "grip": {"x0": mx(GRIP[0]), "x1": mx(GRIP[2]), "y0": my_top(GRIP[3]), "y1": my_top(GRIP[1]), "lip": my_top(LIP_BOT)},
    "door": {"x": mx(dcx), "y": round(DOOR_Y, 5), "rim": round(RING_OUT / 1000, 5), "chrome_in": round(RING_IN / 1000, 5)},
    "flap": {"x": mx(fcx), "y": my(fcy), "r": round(fr / PPM / 1000, 5)},
    # the coin slot at the flap's left edge (photo: columns 1228-1250, rows 1082-1108)
    "flap_slot": {"x": mx(1238), "y": my(1095), "w": round(16 / 1000, 4), "h": round(19 / 1000, 4)},
    "feet_x": mx(739) * -1,
    "mocha": list(MOCHA),
    "steel": list(MOCHA),
    "door_print": DOOR_PRINT,
}
with open(os.path.join(D, "layout.json"), "w") as f:
    json.dump(L, f, indent=1)
print("wrote", os.path.join(D, "layout.json"))
print(json.dumps(L))


# ── the model's own BEE star label: IFB's label artwork from the product page's gallery (Model/Year "EXECUTIVE PLUS VSG
# 1114/2025", 5 stars, 0.057* KWh/kg/cycle, Label Period 1st January 2024 to 31st December 2026, Front Load, 11 kg, 8.3 L/kg/cycle,
# BEE/IFB/21/008/19). The artwork is 733 px across its 64 mm (11.5 px per mm), die-cut by its own transparency; set at 12 px
# per mm, 64 colours. ──
lab = Image.open(os.path.join(SRC, "bee_label.png")).convert("RGBA")
w = round(64 * 12)
lab = lab.resize((w, round(lab.height * w / lab.width)), Image.LANCZOS)
lab.quantize(colors=64, method=Image.Quantize.FASTOCTREE).save(os.path.join(D, "bee_label.png"), optimize=True)
print("wrote bee_label.png", lab.size, "aspect", round(lab.width / lab.height, 4))


# ── the page's four photos: IFB's own pictures of this model (front, both 3/4 views, door open), each cropped to the machine
# and set centred on white, 900 x 900 ──
def page_photos(pid="ifb-executive-plus-vsg-1114"):
    out = os.path.join(OUT, "..", "..", "photos", pid)
    os.makedirs(out, exist_ok=True)
    for n, f in enumerate(("front.webp", "three_quarter_l.webp", "three_quarter_r.webp", "door_open.webp")):
        im = Image.open(os.path.join(SRC, f)).convert("RGBA")
        bb = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
        im = im.crop(bb)
        k = 800 / max(im.size)
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        can = Image.new("RGBA", (900, 900), (255, 255, 255, 255))
        can.alpha_composite(im, ((900 - im.width) // 2, (900 - im.height) // 2))
        can.convert("RGB").save(os.path.join(out, f"{n}.jpg"), quality=90, optimize=True)
        print("wrote", os.path.join(out, f"{n}.jpg"))


page_photos()
