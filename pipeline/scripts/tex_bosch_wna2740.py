"""Textures for the Bosch WNA2740SIN, Series 6 washer dryer, washing 12 kg, drying 7 kg, 1400 rpm, Silver.

A copy of tex_bosch_wga1320.py (itself from tex_bosch_wga1220.py). The WNA2740SIN is built in the same Bosch cabinet: Bosch
gives 848 x 598 x 590 mm, 63.6 cm deep with the door closed, 107.2 cm with it open (manual 9002043993, technical data), and its
studio photo lines up with the WGA1220SIN's to the pixel at the cabinet's top, the drawer, the bar and the pump-filter flap.
What is its own, all from this model's photo: the fascia's print (14 programmes, two with symbols, "Wash & Dry", "Serie | 6"),
the display's print (drawn from this model's own display drawing), and the door's outer rim, which is chrome (radius 236-246 mm,
measured on the photo) where the WGA1220's is black.

usage: python3 tex_bosch_wna2740.py <photos dir> <logos dir> <out dir> [--hi]
  photos: bosch_wna2740/28640474_WNA2740SIN_STP_def.webp   Bosch's straight-on studio photo of WNA2740SIN (Silver), 2416 x 3366
          bosch_wna2740/22972645_..._silver_PGA9_def.webp  Bosch's side-wall photo (on this model's page)
          bosch_wna2740/display_WNA2740SIN.png             the display drawing titled "WNA2740SIN" in Bosch's interactive manual
                                                           9002043994 (graphic 53631041675), rendered from its SVG at 12 px per unit
          bosch_wna2740/icon_iron_assist.png, icon_wool.png, icon_softener.png   the manual's own symbols (SY_Steaming_BO,
                                                           SY_Wool_11, SY_Softener_iDOS_3), rendered from its SVGs
  logos:  bosch.png
  writes <out dir>/bosch_wna2740/*.jpg and layout.json. No rear picture: Bosch shows no view of this model's back.
"""
import json
import math
import re
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

# --hi: draw only the fascia's print again at 12 px per mm on the model, for each colour, and cut it into the decals the builder
# lays over the strip (print_a: the programme names and the dial's words; print_b: the words over the display) and on the
# display's glass (print_c), with decals.json (their places in panel.jpg's UVs); panel.jpg and the other textures are left alone
HI = "--hi" in sys.argv
PHOTOS, LOGOS, OUT = [a for a in sys.argv[1:] if a != "--hi"][:3]
SRC = os.path.join(PHOTOS, "bosch_wna2740")
D = os.path.join(OUT, "bosch_wna2740")
os.makedirs(D, exist_ok=True)
rng = np.random.default_rng(2740)
FONT = "/System/Library/Fonts/Avenir Next.ttc"
FONT_C = "/System/Library/Fonts/Avenir Next Condensed.ttc"

# ── the photos' scale ──
PPM = 2413 / 598.0                      # px per mm, both ways (columns 1-2414)
ROW0 = 1.5                              # the cabinet's top edge (848 mm)
CX0 = 1207.5                            # the cabinet's centre line
W_MM, H_MM, D_MM = 598.0, 848.0, 590.0  # Bosch's size (product page, product sheet, manual 9001795571)
FEET = 0.015                            # ESTIMATED from the 360 frames (13-16 mm) and the photo's bottom row (14.8 mm)


def mx(col):                            # photo column -> metres from the centre line
    return round((col - CX0) / PPM / 1000, 5)


def my(row):                            # photo row -> metres above the floor
    return round((H_MM - (row - ROW0) / PPM) / 1000, 5)


# One colour, Silver (Bosch: Colour Silver). Every print box below is measured on this model's own studio photo.
COLOURS = {
    "silver": {"stp": "28640474_WNA2740SIN_STP_def.webp", "side": "22972645_Sidewall_W-WD_L_fullsize_standard_silver_PGA9_def.webp",
               "suf": "", "tint": (1.0, 1.0, 1.0), "ink": (34, 35, 37), "grad": (1.05, 0.93),
               "off": {"top": (0, 0), "off": (0, 0), "left": (0, 0), "right": (0, 0)}},
}
STRIP_TOP, STRIP_BOT = ROW0, 534.5                  # the fascia: from the top edge to the groove under it (rows 531-537)
S = 12 * 598.0 / 2413 if HI else 4096 / 2414         # panel texture px per photo px (6.85 px per mm; --hi 12)
WHITE, DIM = (246, 246, 246), (200, 201, 204)       # the display's lit print, and its divider lines
SHADE = {"panel": 0.80, "print_a": 0.80, "print_b": 0.80, "print_c": 0.80, "drawer": 0.84, "front": 0.8, "side_l": 0.86, "side_r": 0.86, "rear": 0.92}


def save(img, name, q=88):
    base = re.sub(r"_s$", "", name.split(".")[0])
    k = SHADE.get(name, SHADE.get(base))
    if k:              # lit by the viewer's environment light, a texture renders about a quarter brighter than its pixels
        img = Image.fromarray((np.asarray(img.convert("RGB")).astype(np.float32) * k).clip(0, 255).astype(np.uint8))
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size)


def font(px, face=7, fam=FONT):                     # 7 Regular, 5 Medium, 0 Bold (both .ttc files)
    return ImageFont.truetype(fam, max(4, round(px)), index=face)


def photo(c):
    im = Image.open(os.path.join(SRC, c["stp"])).convert("RGBA")
    a = np.asarray(im.convert("RGB")).astype(np.float32)
    body = np.median(a[2200:2800, 200:600].reshape(-1, 3), 0)
    bg = Image.new("RGBA", im.size, tuple(int(v) for v in body) + (255,))
    bg.alpha_composite(im)
    return bg.convert("RGB")


def tinted(a, c):
    return a * np.array(c["tint"], np.float32)


def body_colour(c):
    a = np.asarray(photo(c)).astype(np.float32)
    return tinted(np.median(a[2200:2800, 200:600].reshape(-1, 3), 0), c)


# ── drawing ink: the manual's vector drawing of this model's display ──
def drawing():
    a = np.asarray(Image.open(os.path.join(SRC, "display_WNA2740SIN.png")).convert("L")).astype(np.float32)
    return 1 - a / 255.0


def crop_ink(ink, box):
    x0, y0, x1, y1 = [int(round(v)) for v in box]
    m = ink[y0:y1, x0:x1]
    ys, xs = np.where(m > 0.35)
    return m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def place(canvas, mask, box, colour, keep="w"):
    """Scales an ink mask into a photo box (photo px; x0, y0, x1, y1 of the ink) on the texture canvas, centred, keeping its
    aspect: fitted by width ("w"), by height ("h") or to whichever is tighter ("fit")."""
    x0, y0, x1, y1 = [v * S for v in box]
    bw, bh = x1 - x0, y1 - y0
    h, w = mask.shape
    k = bw / w if keep == "w" else bh / h if keep == "h" else min(bw / w, bh / h)
    nw, nh = max(1, round(w * k)), max(1, round(h * k))
    m = cv2.resize(mask.astype(np.float32), (nw, nh), interpolation=cv2.INTER_AREA)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    blend(canvas, m, round(cx - nw / 2), round(cy - nh / 2), colour)


def blend(canvas, m, X, Y, colour):
    h, w = m.shape
    xa, ya, xb, yb = max(0, X), max(0, Y), min(canvas.shape[1], X + w), min(canvas.shape[0], Y + h)
    if xb <= xa or yb <= ya:
        return
    a = np.clip(m[ya - Y:yb - Y, xa - X:xb - X], 0, 1)[..., None]
    canvas[ya:yb, xa:xb] = canvas[ya:yb, xa:xb] * (1 - a) + np.array(colour, np.float32) * a


def text_mask(s, px, face=7, spacing=0.0, fam=FONT):
    f = font(px, face, fam)
    w = int(sum(f.getlength(ch) for ch in s) + spacing * len(s) + px * 2)
    h = int(px * 2.2)
    im = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(im)
    if spacing:
        x = px * 0.5
        for ch in s:
            d.text((x, px * 0.4), ch, font=f, fill=255)
            x += f.getlength(ch) + spacing
    else:
        d.text((px * 0.5, px * 0.4), s, font=f, fill=255)
    a = np.asarray(im).astype(np.float32) / 255
    ys, xs = np.where(a > 0.3)
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def word(canvas, s, box, colour, face=5, spacing=0.0):
    """A word fitted to the photo's ink box by its width, in Avenir Next (Medium unless given): side by side with the photo at
    4x it matches the print's weight and letter height better than Avenir Next Condensed, which came out too narrow."""
    bw, bh = (box[2] - box[0]) * S, (box[3] - box[1]) * S
    best = None
    for fam in (FONT,):
        m = text_mask(s, 60, face, spacing * 60 / max(1, bh) if spacing else 0, fam)
        err = abs(math.log((m.shape[1] / m.shape[0]) / (bw / bh)))
        if best is None or err < best[0]:
            best = (err, fam, m)
    _, fam, m = best
    k = bw / m.shape[1]
    m = text_mask(s, 60 * k, face, spacing * S, fam)
    place(canvas, m, box, colour, keep="w")


# ── the fascia, as this model's photo has it (photo px). Ink boxes measured on the photo: each row's ink split into runs at
# gaps over 7 px (the word, its symbol, its leader line) ──
LEFT = [("Iron Assist", (918, 115, 1001, 128)), ("Hygiene", (918, 157, 980, 173)), ("Wash & Dry 60'", (917, 204, 1037, 221)),
        ("Anti-Allergen", (917, 252, 1016, 269)), ("Bedsheets", (918, 300, 1000, 314)), ("My Time", (918, 348, 984, 365)),
        ("Drum Descale", (918, 391, 1028, 405))]
RIGHT = [("Cottons", (1437, 115, 1499, 128)), ("Cottons 60° Label", (1358, 156, 1498, 170)), ("Mix Load", (1429, 204, 1498, 218)),
         ("Outdoor", (1433, 252, 1500, 266)), ("Wool", (1459, 300, 1498, 314)), ("Rinse", (1457, 348, 1499, 362)),
         ("Spin", (1464, 391, 1498, 408))]
LEADERS_L = [(1035, 1128, 122.0), (987, 1079, 164.0), (1045, 1053, 212.5), (1023, 1046, 260.5), (1007, 1053, 308.5),
             (992, 1080, 357.0), (1035, 1126, 399.0)]
LEADERS_R = [(1285, 1430, 122.0), (1334, 1347, 164.0), (1360, 1421, 212.5), (1366, 1425, 260.5), (1359, 1420, 308.5),
             (1333, 1449, 356.5), (1295, 1456, 399.0)]
WOOL_ICON = (1427, 297, 1449, 320)
IRON_ICON = (1010, 111, 1027, 132)
DIAL = (1206.0, 252.0)                     # the knob's centre (its chrome ring spans columns 1064-1348)
DISPLAY = (1579, 105, 2266, 416)           # the black glass panel
DRAWER = (148, 102, 838, 414)              # the drawer's face (the builder's drawer part)
BAR = (150, 226, 838, 284)                 # the chrome grip bar on it
SPLIT = 908.5                              # the groove between the drawer's section and the controls


def seven_segments(ink):
    """This drawing's middle '8' (drawing px 2760-2922, 702-966) split into its seven segment shapes, by position."""
    x0, y0, x1, y1 = 2748, 690, 2934, 978
    m = ink[y0:y1, x0:x1]
    n, lab, st, cen = cv2.connectedComponentsWithStats((m > 0.4).astype(np.uint8))
    segs = {}
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if a < 100:
            continue
        cx, cy = cen[i]
        rx, ry = cx / m.shape[1], cy / m.shape[0]
        if w > h:
            k = "a" if ry < 0.3 else "g" if ry < 0.7 else "d"
        else:
            k = ("f" if ry < 0.5 else "e") if rx < 0.5 else ("b" if ry < 0.5 else "c")
        segs[k] = (lab == i).astype(np.float32) * m
    ys, xs = np.where(m > 0.4)
    return segs, (xs.min(), ys.min(), xs.max(), ys.max())


def digit(canvas, segs, bb, lit, box, colour):
    x0, y0, x1, y1 = bb
    on = sum(segs[k] for k in lit)[y0:y1 + 1, x0:x1 + 1]
    bx0, by0, bx1, by1 = [v * S for v in box]
    k = (by1 - by0) / (y1 - y0 + 1)
    m = cv2.resize(on, (max(1, round(on.shape[1] * k)), max(1, round(on.shape[0] * k))), interpolation=cv2.INTER_AREA)
    blend(canvas, m, round(bx0), round(by0), colour)


def panel(c, ph, ink):
    W, H = 2414, STRIP_BOT - STRIP_TOP
    tw, th = round(W * S), round(H * S)
    INK = c["ink"]
    sh = lambda box, g: (box[0] + c["off"][g][0], box[1] + c["off"][g][1], box[2] + c["off"][g][0], box[3] + c["off"][g][1])
    # the fascia's light and shade, row by row, as the photo has it where nothing is printed
    a = tinted(np.asarray(ph).astype(np.float32), c)
    cols = np.r_[0:140, 850:900, 1510:1570, 2275:2400]
    prof = cv2.GaussianBlur(np.median(a[:, cols], axis=1)[:, None, :], (1, 0), sigmaX=0.1, sigmaY=1.0)[:, 0, :]
    rows = STRIP_TOP + (np.arange(th) + 0.5) / S
    img = np.stack([np.interp(rows, np.arange(len(prof)), prof[:, k]) for k in range(3)], 1)[:, None, :] * np.ones((1, tw, 1), np.float32)
    if not HI:                                                      # the decals' ground stays smooth: it compresses far better
        img += rng.normal(0, 0.8, (th, tw, 1))
    off = STRIP_TOP * S

    def r(y):
        return y * S - off

    base = np.median(prof[150:300], 0)
    im = Image.fromarray(img.clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    groove = tuple(int(v) for v in base * 0.25)
    d.line([(SPLIT * S, 0), (SPLIT * S, th)], fill=groove, width=round(4 * S))
    d.line([((SPLIT + 3) * S, 0), ((SPLIT + 3) * S, th)], fill=tuple(int(v) for v in np.minimum(base * 1.12, 255)), width=round(1 * S))
    x0, y0, x1, y1 = DRAWER
    d.rounded_rectangle([x0 * S, r(y0), x1 * S, r(y1)], radius=6 * S, fill=tuple(int(v) for v in base * 0.18), outline=tuple(int(v) for v in base * 0.6), width=round(2 * S))
    cx, cy = DIAL
    R = 37.0 * PPM
    d.ellipse([(cx - R) * S, r(cy - R), (cx + R) * S, r(cy + R)], fill=tuple(int(v) for v in base * 0.8))
    for grp, lines in (("left", LEADERS_L), ("right", LEADERS_R)):
        for xa, xb, y in lines:
            dx, dy = c["off"][grp]
            d.line([((xa + dx) * S, r(y + dy)), ((xb + dx) * S, r(y + dy))], fill=INK, width=max(2, round(1.8 * S)))
    canvas = np.asarray(im).astype(np.float32)

    def put(fn, *aa, **k):
        tmp = np.zeros((round(STRIP_BOT * S) + 4, tw, 3), np.float32)
        tmp[round(off):round(off) + th] = canvas
        fn(tmp, *aa, **k)
        canvas[:] = tmp[round(off):round(off) + th]

    for s, box in LEFT:
        put(word, s, sh(box, "left"), INK)
    for s, box in RIGHT:
        put(word, s, sh(box, "right"), INK)
    put(word, "Off", (1195, 60, 1220, 74), INK)
    put(word, "Wash & Dry", (1626, 56, 1761, 79), INK, 5)           # Medium, as the photo's stroke reads
    put(word, "Serie", (2125, 54, 2212, 75), INK, 7, 5.0)
    put(word, "6", (2241, 54, 2256, 75), INK, 0)
    for name, box in (("icon_wool.png", WOOL_ICON), ("icon_iron_assist.png", IRON_ICON)):
        sym = 1 - np.asarray(Image.open(os.path.join(SRC, name)).convert("L")).astype(np.float32) / 255
        ys, xs = np.where(sym > 0.35)
        put(place, sym[ys.min():ys.max() + 1, xs.min():xs.max() + 1], box, INK, "fit")
    d2 = Image.fromarray(canvas.clip(0, 255).astype(np.uint8))
    dd = ImageDraw.Draw(d2)
    dd.line([(2225.5 * S, r(46)), (2225.5 * S, r(82))], fill=INK, width=max(2, round(1.2 * S)))   # the "|" (photo: 1 px, rows 46-82)

    # ── the display: black glass, a soft reflection along its top, the lit words and symbols (same on both colours) ──
    x0, y0, x1, y1 = DISPLAY
    dd.rounded_rectangle([x0 * S, r(y0), x1 * S, r(y1)], radius=5 * S, fill=(14, 15, 17), outline=(96, 100, 112), width=round(1.5 * S))
    canvas = np.asarray(d2).astype(np.float32)
    gx0, gy0, gx1, gy1 = round(x0 * S) + 4, round(r(y0)) + 4, round(x1 * S) - 4, round(r(y0 + 70))
    grad = np.linspace(0.16, 0.0, gy1 - gy0)[:, None, None] ** 1.3
    canvas[gy0:gy1, gx0:gx1] = canvas[gy0:gy1, gx0:gx1] * (1 - grad) + 120 * grad
    d3 = Image.fromarray(canvas.clip(0, 255).astype(np.uint8))
    d4 = ImageDraw.Draw(d3)
    d4.line([(x0 * S + 6, r(327)), (x1 * S - 6, r(327))], fill=(4, 4, 5), width=round(1.5 * S))   # the groove over the buttons
    canvas = np.asarray(d3).astype(np.float32)

    # the unlit marks under the time ("—", "+", "—"), darker than the glass in the photo (value 2 against 17; rows 310-321)
    MARK = (3, 3, 4)
    put(place, crop_ink(ink, (2710, 1115, 2915, 1142)), (2032, 314, 2062, 317), MARK, "w")
    put(place, crop_ink(ink, (3270, 1080, 3370, 1177)), (2126, 310, 2141, 321), MARK, "fit")
    put(place, crop_ink(ink, (3633, 1112, 3838, 1140)), (2203, 314, 2236, 317), MARK, "w")
    # the button row: separators, labels and icons, each from its own cell of this model's drawing (drawing px, 12 per unit)
    ph_sep = [1579, 1660.5, 1746.5, 1832.5, 1918, 2004, 2090, 2176, 2266]
    dr_sep = [0, 543, 1037, 1530, 2024, 2518.5, 3011.5, 3506, 4083]
    for xs_ in ph_sep[1:-1]:            # the one between Hygiene Care and Ready In stops over the "3 sec." line
        y1_ = 390 if xs_ == 2090 else 407
        put(lambda cc, x: blend(cc, np.ones((round((y1_ - 339) * S), max(2, round(1.3 * S))), np.float32) * 0.85, round(x * S), round(339 * S), DIM), xs_)
    lab_y, icon_y = (1330, 1430), (1440, 1630)
    labels_ph = [(1585, 346, 1648, 359), (1679, 346, 1727, 358), (1757, 346, 1821, 358), (1849, 346, 1903, 356),
                 (1930, 346, 1992, 359), (2011, 346, 2085, 359), (2110, 346, 2157, 359), (2179, 346, 2258, 358)]
    icons_ph = [(1604, 363, 1628, 388), (1699, 365, 1707, 388), (1778, 366, 1799, 387), (1864, 366, 1887, 388),
                (1951, 368, 1972, 387), (2036, 366, 2059, 388), (2120, 366, 2143, 388), (2199, 368, 2236, 386)]
    for i in range(8):
        a_ = dr_sep[i] + (35 if i == 0 else 10)
        b_ = dr_sep[i + 1] - (35 if i == 7 else 10)
        put(place, crop_ink(ink, (a_, lab_y[0], b_, lab_y[1])), labels_ph[i], WHITE, "w")
        put(place, crop_ink(ink, (a_, icon_y[0], b_, icon_y[1])), icons_ph[i], WHITE, "fit")
    put(place, crop_ink(ink, (2625, 1665, 3405, 1755)), (2024, 396, 2157, 408), WHITE, "w")   # — key 3 sec. —
    # the top of the display: what Bosch's photo shows lit
    put(place, crop_ink(ink, (1150, 105, 1440, 212)), (1766, 137, 1814, 153), WHITE, "w")     # 1400
    put(place, crop_ink(ink, (705, 300, 915, 402)), (1691, 171, 1725, 187), WHITE, "w")       # 60°
    put(place, crop_ink(ink, (1745, 470, 1852, 602)), (1868, 201, 1883, 222), WHITE, "fit")   # the drop symbol
    put(place, crop_ink(ink, (2228, 312, 2384, 446)), (1949, 173, 1974, 195), WHITE, "fit")   # the tub with bubbles
    put(place, crop_ink(ink, (200, 658, 358, 808)), (1606, 234, 1630, 258), WHITE, "fit")     # the sun (drying)
    put(place, crop_ink(ink, (3645, 538, 3850, 562)), (2203, 213, 2236, 215), WHITE, "w")     # the bar over Start/Pause
    put(place, crop_ink(ink, (3555, 640, 3946, 732)), (2185, 234, 2252, 246), WHITE, "w")     # Start/Pause
    put(place, crop_ink(ink, (3638, 800, 3864, 1003)), (2200, 257, 2237, 285), WHITE, "fit")  # play/pause symbol
    put(place, crop_ink(ink, (3500, 585, 3512, 1061)), (2175, 225, 2177, 294), DIM, "h")      # the divider
    put(place, crop_ink(ink, (3256, 862, 3395, 992)), (2232, 114, 2251, 132), WHITE, "fit")   # kg
    put(word, "12/7", (2190, 113, 2225, 131), WHITE)                                            # this model's capacities
    segs, bb = seven_segments(ink)
    put(digit, segs, bb, "bc", (1991, 239, 2019, 286), WHITE)          # 1
    put(digit, segs, bb, "abged", (2039, 239, 2067, 286), WHITE)       # 2
    put(digit, segs, bb, "afgcd", (2077, 239, 2105, 286), WHITE)       # 5
    for y_ in (253, 267):                                               # the colon
        put(lambda cc, y: blend(cc, np.ones((round(5 * S), round(5 * S)), np.float32), round(2026 * S), round(y * S), WHITE), y_)
    return Image.fromarray(canvas.clip(0, 255).astype(np.uint8))


def drawer(c, ph):
    """The drawer's face: the photo's own (its moulded grip keeps its light and shade), at twice the photo's pixels; the chrome
    bar is the builder's own 3D bar, so its band here is the face's plain colour."""
    x0, y0, x1, y1 = DRAWER
    k = 2
    cimg = ph.crop((x0, y0, x1, y1)).resize(((x1 - x0) * k, (y1 - y0) * k), Image.LANCZOS)
    a = tinted(np.asarray(cimg).astype(np.float32), c)
    a = cv2.GaussianBlur(a, (0, 0), 1.2)
    bx0, by0, bx1, by1 = BAR
    ya, yb = (by0 - y0 - 2) * k, (by1 - y0 + 2) * k
    a[ya:yb] = a[ya - 6:ya - 2].mean(0)[None]
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def bar(ph):
    """The chrome grip bar's face: the photo's polished gradient, with Bosch's mark and name set again crisp from logos/bosch.png."""
    x0, y0, x1, y1 = BAR
    k = 3                                                      # 12 px per mm: Bosch's mark and name on it are print
    cimg = ph.crop((x0, y0, x1, y1)).resize(((x1 - x0) * k, (y1 - y0) * k), Image.LANCZOS)
    a = np.asarray(cimg).astype(np.float32)
    lx0, lx1 = (380 - x0) * k, (605 - x0) * k            # the logo's span (mark and name, columns 389-594)
    left, right = a[:, lx0 - 10:lx0 - 4].mean(1, keepdims=True), a[:, lx1 + 4:lx1 + 10].mean(1, keepdims=True)
    t = np.linspace(0, 1, lx1 - lx0)[None, :, None]
    a[:, lx0:lx1] = left * (1 - t) + right * t
    out = Image.fromarray(a.clip(0, 255).astype(np.uint8)).convert("RGBA")
    lg = Image.open(os.path.join(LOGOS, "bosch.png")).convert("RGBA")
    alpha = lg.getchannel("A")
    ys, xs = np.where(np.asarray(alpha) > 20)
    alpha = alpha.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    w = (595 - 390) * k                                   # the photo's mark and name: columns 390-595, centre row 255
    alpha = alpha.resize((w, round(w * alpha.height / alpha.width)), Image.LANCZOS)
    mark = Image.new("RGBA", alpha.size, (72, 74, 80, 255))
    mark.putalpha(alpha)
    out.alpha_composite(mark, ((390 - x0) * k, round((255 - y0) * k - alpha.height / 2)))
    return out.convert("RGB")


def front(c):
    """The plain front below the strip: the body colour with the photo's own fall from top to bottom (rows 600 to 3300)."""
    w, h = 512, 768
    body = body_colour(c)
    g0, g1 = c["grad"]
    a = np.ones((h, w, 3), np.float32) * body * np.linspace(g0, g1, h)[:, None, None]
    a += rng.normal(0, 0.8, (h, w, 1))
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def side(c, name, mirror):
    """Bosch's side-wall photo for this colour (PGA9), square-on to the right side: the concentric Anti Vibration rings with one
    arc over them and two under, as this model's own 3/4 photo (PGA12) shows its side. (The 360-degree frames show one arc under
    the rings; PGA12 and both PGA9 photos on the model's pages show two.) Cropped to the side wall, the studio light divided out
    (a quadratic fit in log luminance), the relief kept at half strength and given this colour's body colour; the left side is
    its mirror image."""
    im = Image.open(os.path.join(SRC, c["side"])).convert("RGB")
    W_, H_ = im.size
    crop = im.crop((7, 3, W_ - 79, 1914)).resize((600, 870), Image.LANCZOS)
    if mirror:
        crop = crop.transpose(Image.FLIP_LEFT_RIGHT)
    lum = np.asarray(crop.convert("L")).astype(np.float32)
    h, w = lum.shape
    yy, xx = np.mgrid[0:h, 0:w]
    x, y = xx / w - 0.5, yy / h - 0.5
    A = np.stack([np.ones_like(x), x, y, x * x, y * y, x * y], -1).reshape(-1, 6)
    cf, *_ = np.linalg.lstsq(A, np.log(np.maximum(lum, 1)).reshape(-1), rcond=None)
    n = lum / np.exp(A @ cf).reshape(h, w)
    n = 1 + (n / np.median(n) - 1) * 0.5
    tint = np.clip(np.clip(n, 0.2, 2.0)[..., None] ** 1.15 * (body_colour(c) * 0.92), 0, 255)
    save(Image.fromarray(tint.astype(np.uint8)), name, 88)


# ── the back: Bosch publishes no view of this model's back (no rear photo, no 360 views), so no rear picture is made and the
# builder leaves the back plain (no hoses, cord or plug: nothing to measure them on) ──


def drum():
    """The Vario Drum's wall as Bosch's close photo (PGA8) shows it: rows of raised droplets, each with a small hole, two sizes."""
    w, h = 1024, 512
    base = np.ones((h, w, 3), np.float32) * np.array([176, 180, 186], np.float32) + rng.normal(0, 2.0, (h, w, 1))
    img = Image.fromarray(base.clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    for row, y in enumerate(range(10, h, 21)):
        for i, x in enumerate(range(8 + (row % 2) * 13, w, 26)):
            big = (i + row) % 3 == 0
            rr = 6.5 if big else 4.2
            d.ellipse((x - rr, y - rr * 1.35, x + rr, y + rr * 0.8), fill=(204, 207, 212))
            d.ellipse((x - rr * 0.8, y - rr * 0.9, x + rr * 0.9, y + rr * 1.0), fill=(150, 154, 160))
            hr = 2.2 if big else 1.6
            d.ellipse((x - hr, y - hr + 1, x + hr, y + hr + 1), fill=(46, 48, 52))
    save(img, "drum.jpg", 86)


def tray():
    """The drawer's tray seen from above, as Bosch's open-drawer photo of this model (PGA6) shows it: compartments II (main
    wash), the fabric softener with its white siphon insert and the moulded flower, and I (prewash), left to right."""
    t = Image.new("RGB", (512, 256), (226, 229, 233))
    d = ImageDraw.Draw(t)
    d.rectangle((6, 6, 506, 250), outline=(184, 188, 196), width=6)
    d.line([(180, 8), (180, 248)], fill=(186, 190, 198), width=6)
    d.line([(333, 8), (333, 248)], fill=(186, 190, 198), width=6)
    d.rounded_rectangle((222, 14, 298, 96), 10, fill=(236, 238, 241), outline=(196, 199, 205), width=4)   # the siphon insert
    f = ImageFont.truetype(FONT, 54, index=7)
    d.text((98, 150), "II", font=f, fill=(196, 199, 205), anchor="mm")
    d.text((420, 150), "I", font=f, fill=(196, 199, 205), anchor="mm")
    fl = 1 - np.asarray(Image.open(os.path.join(SRC, "icon_softener.png")).convert("L")).astype(np.float32) / 255
    ys, xs = np.where(fl > 0.35)
    fl = cv2.resize(fl[ys.min():ys.max() + 1, xs.min():xs.max() + 1], (52, 52), interpolation=cv2.INTER_AREA)
    a = np.asarray(t).astype(np.float32)
    blend(a, fl, 234, 150, (196, 199, 205))
    save(Image.fromarray(a.clip(0, 255).astype(np.uint8)), "tray.jpg", 88)


# the decals, in photo px: A the programme names, leader lines, "Off" and the wool symbol, from right of the drawer's groove to
# the display's left edge (the dial's knob stands over its middle; the builder cuts the knob's foot out of it); B the words over
# the display ("Wash & Dry", "Serie | 6"), from A's edge to the display's right edge, down to the display's top; C the display's
# own print, exactly the glass's face. The Dark lake print sits up to 11 px off the Silver one; both lie inside these boxes.
DECALS = {"printA": (914, 44, DISPLAY[0], 420), "printB": (DISPLAY[0], 44, 2284, DISPLAY[1]), "printC": DISPLAY}


def print_decals(ink):
    rects = {}
    for key, c in COLOURS.items():
        strip = panel(c, photo(c), ink)
        for k, (x0, y0, x1, y1) in DECALS.items():
            name = f"print_{k[-1].lower()}{c['suf']}.jpg"
            save(strip.crop((round(x0 * S), round((y0 - STRIP_TOP) * S), round(x1 * S), round((y1 - STRIP_TOP) * S))), name, 88)
            rects[k] = {"file": f"print_{k[-1].lower()}.jpg", "rect": [x0 / 2414, (y0 - STRIP_TOP) / (STRIP_BOT - STRIP_TOP), x1 / 2414, (y1 - STRIP_TOP) / (STRIP_BOT - STRIP_TOP)],
                        "on": "display" if k == "printC" else "strip"}
    json.dump(rects, open(os.path.join(D, "decals.json"), "w"), indent=1)


def main():
    ink = drawing()
    if HI:
        print_decals(ink)
        return
    sil = COLOURS["silver"]
    ph_s = photo(sil)
    for key, c in COLOURS.items():
        ph = ph_s if key == "silver" else photo(c)
        suf = c["suf"]
        save(panel(c, ph, ink), f"panel{suf}.jpg", 90)
        save(drawer(c, ph), f"drawer{suf}.jpg", 90)
        save(front(c), f"front{suf}.jpg", 85)
        side(c, f"side_l{suf}.jpg", True)
        side(c, f"side_r{suf}.jpg", False)
        bc = (body_colour(c) * SHADE["front"]).round().astype(int).tolist()
        c["body_shaded"] = bc
    save(bar(ph_s), "bar.jpg", 90)
    drum()
    tray()
    door_r = 993.5 / PPM / 1000
    lay = {
        "feet": FEET, "strip_y": my(STRIP_BOT), "split_x": mx(SPLIT),
        "drawer": {"x0": mx(DRAWER[0]), "x1": mx(DRAWER[2]), "y0": my(DRAWER[3]), "y1": my(DRAWER[1])},
        "bar": {"x0": mx(BAR[0]), "x1": mx(BAR[2]), "y0": my(BAR[3]), "y1": my(BAR[1])},
        "display": {"x0": mx(DISPLAY[0]), "x1": mx(DISPLAY[2]), "y0": my(DISPLAY[3]), "y1": my(DISPLAY[1])},
        "dial": {"x": mx(DIAL[0]), "y": my(DIAL[1])},
        # the door: outer edge fitted on the photo (centre 1207.3, 1557.2, radius 994.4 px; across 215.5-2200 px), the thin
        # line where the outer black rim meets the black glass ring 39 px in, the clear glass from 650.5 px
        "door": {"x": mx(1207.5), "y": my(1557.5), "rim": round(door_r, 4), "ring": round(954.5 / PPM / 1000, 4), "glass": round(650.5 / PPM / 1000, 4)},
        # the pump-filter flap: its outline across columns 1680.5-2295.5, rows 2723 at column 1868 and 3316.5 at the bottom
        "flap": {"x": mx(1988.0), "y": my(3007.5), "r": round(307.5 / PPM / 1000, 4)},
        "lock_slot": {"x": 0.2034, "y": 0.475},          # the WGA1220's (its 360 frame 34); this model's PGA3 (door open) shows it there too
        "body": {k: c["body_shaded"] for k, c in COLOURS.items()},
    }
    json.dump(lay, open(os.path.join(D, "layout.json"), "w"), indent=1)
    print(json.dumps(lay))


main()
