"""Textures for the Godrej Eon Velvet 8 kg top-load washer (WTEON VLVT 80 5.0 FDTS MTBK), from Godrej's own gallery for
this code (pipeline/sources/photos/godrej_vlvt80/: front, r34, back, lid_open, panel, detergent, drum, top_front; Godrej
serves them at 918 x 1028 px, flattened on white).

    python3 tex_godrej_vlvt80.py [--debug <dir>]

Writes pipeline/tex/godrej_vlvt80/:
  panel.jpg          the rear control panel's glass at 4 px/mm (its print is also drawn sharp, below)
  print_*.jpg        the panel's print drawn again at 12 px/mm, cut to the ink (decal_cut.py) + decals.json
  lid_*.png          the lid glass's own print ("Toughened Glass" and the Godrej roundel) at 12 px/mm, with alpha, and
                     decals_lid.json (rects in the lid glass's own UVs)
  back.jpg           the cabinet's back between its corners, from the back photo (the builder lays a modelled cord over it)
  back_top.jpg       the panel housing's back face over it
  drum.jpg, pulsator.jpg, filter.jpg, detergent.jpg   the inside, from the straight-down drum photo

The panel print follows Godrej's own close-up of this model (panel.jpg: "8.0 kg", "Inbuilt Heater", programmes P1-P10
with Germ Shield and Steam Wash, Hot 55 C / Warm 45 C). Sangeetha's listing also carries a panel close-up, but it is the
7.5 kg sibling's (8 programmes, no heater, "7.5 kg"): not used. The close-up looks at the glass nearly square on; its
glass runs from column 2 to 916 and from row 398 (the back edge) to row 600 (the chrome trim at its front edge). That
rectangle is taken as the glass's 443 x 120 mm (ESTIMATED: 443 mm is the trim's width in the straight front photo, 299 px
at 0.675 px/mm; 120 mm along the slope from the panel's rise, 959 -> 1020 mm, at the slope the 3/4 photos show), so the
photo's rows are stretched by 1.226 to undo its foreshortening. On that frame:
  - every word is set again in Avenir Next, fitted to the ink box it has in the photo (tex_lg_panel's method);
  - the icons (garments, shield, steam, thermometers, cups, the key symbols, the lock) are traced: the photo's ink,
    interpolated 3x and cut at half its contrast, so their strokes come out sharp, not blurred;
  - the key discs, rings, LED dots, the display window, the dashed child-lock line and the power and start symbols are
    drawn as shapes; the Godrej mark comes from logos/godrej.png.
"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import decal_cut  # noqa: E402

SITE = os.path.abspath(os.path.join(HERE, "..", ".."))
SRC = os.path.join(SITE, "pipeline", "sources", "photos", "godrej_vlvt80")
OUT = os.path.join(SITE, "pipeline", "tex", "godrej_vlvt80")
LOGO = os.path.join(SITE, "logos", "godrej.png")
AVENIR = "/System/Library/Fonts/Avenir Next.ttc"   # faces: 0 Bold, 2 Demi Bold, 3 Demi Bold Italic, 5 Medium, 6 Medium Italic, 7 Regular
DEBUG = sys.argv[sys.argv.index("--debug") + 1] if "--debug" in sys.argv else None
os.makedirs(OUT, exist_ok=True)

# ── sizes (mm), the same as the builder's ──
W_MM, D_MM, H_MM = 540, 565, 1020          # Sangeetha's listing 21364: 102 x 54 x 56.5 cm (H x W x D)
PW, PL = 443, 120                          # the panel glass: width, length along its slope (ESTIMATED, above)
GLASS = (11, 11, 12)                       # the panel glass where the photo has no ink (median of the close-up's glass)
# the close-up's glass rectangle and the flat frame it is stretched to
GX0, GX1, GY0, GY1 = 2, 916, 398, 600
P0 = (GX1 - GX0) / PW                      # 2.063 flat px per mm
FY = (PL * P0) / (GY1 - GY0)               # 1.226: rows stretched to undo the foreshortening
PS = 12.0                                  # px per mm of the print drawn again
K = PS / P0                                # canvas px per flat px
WHITE = (238, 238, 240)
ORANGE = (236, 160, 52)                    # "Inbuilt Heater", the heater bar and thermometer (the photo's ink, lifted)


def load(name):
    return cv2.imread(os.path.join(SRC, name), cv2.IMREAD_COLOR)[:, :, ::-1].astype(np.float32)


def save(a, name, q=88):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(os.path.join(OUT, name), quality=q, subsampling=0, optimize=True)
    print(name, a.shape[1], "x", a.shape[0])


def fx(x):
    return x - GX0


def fy(y):
    return (y - GY0) * FY


def fbox(x0, y0, x1, y1):
    """A rough box in the close-up's own px -> the flat frame's px."""
    return (fx(x0), fy(y0), fx(x1), fy(y1))


def panel_flat():
    ph = load("panel.jpg")
    a = ph[GY0:GY1, GX0:GX1]
    return cv2.resize(a, (round(PW * P0), round(PL * P0)), interpolation=cv2.INTER_CUBIC)


# ── what the panel prints (rough boxes in the close-up's px: x0, y0, x1, y1) ──
# the programme list: line centres, the "Pn" boxes and the words' boxes (read off the close-up at 3x)
PROG = [("P1", "Auto / Mix Fabric", 441.7, 66.5, 126.5), ("P2", "Whites", 455.3, 66.5, 95.5),
        ("P3", "Rapid 30", 469.3, 66.5, 100.5), ("P4", "Bulky", 483.0, 66.5, 91.5),
        ("P5", "Delicate / Baby Care", 497.0, 66.5, 139), ("P6", "Woollens", 510.3, 66.5, 102.5),
        ("P7", "Deep Cleanse", 524.3, 66.5, 117.5), ("P8", "Germ Shield™", 537.7, 67.5, 122.0),
        ("P9", "Steam Wash", 550.7, 67.5, 114.5), ("P10", "Tub Clean", 563.7, 70.5, 109)]
# (text, rough box, face, half-height of the box)
WORDS = [
    ("Soak", (166, 446, 187, 455.5), 2), ("Wash", (190.5, 446, 213, 455.5), 2),
    ("Rinse", (215.5, 446, 238, 455.5), 2), ("Spin", (242.5, 446, 262, 455.5), 2),
    ("Hrs", (195.5, 522, 209.5, 529), 2), ("Min", (227.5, 522, 242, 529), 2),
    ("PROGRAM", (196, 572, 241, 582), 0), ("CYCLE", (307, 572, 336, 582), 0), ("+ WASH TIME", (388, 572, 442, 582), 0),
    ("WATER LEVEL", (469.5, 572, 528, 582), 0), ("TEMPERATURE", (552, 572, 613, 582), 0),
    ("Soak", (325.5, 445, 346, 454), 2), ("Wash", (325.5, 459, 349, 468), 2), ("Rinse", (325.5, 472.5, 348, 481.5), 2),
    ("Spin", (325.5, 486, 345, 495), 2), ("Hygiene Rinse", (325.5, 500, 378, 509), 2), ("Super Dry", (325.5, 514, 363.5, 523), 2),
    ("+ 30 min", (419, 445, 452, 454), 2), ("+ 25 min", (419, 459, 452, 468), 2), ("+ 20 min", (419, 472.5, 452, 481.5), 2),
    ("+ 15 min", (419, 486, 452, 495), 2), ("+ 10 min", (419, 500, 452, 509), 2), ("+ 05 min", (419, 514, 452, 523), 2),
    ("3 Sec", (360, 551.5, 377, 558), 2),
    ("High", (502.5, 472.5, 523, 481.5), 2), ("Medium", (502.5, 486, 534.5, 495), 2), ("Low", (502.5, 499.5, 520.5, 508.5), 2),
    ("Minimum", (502.5, 513.5, 539.5, 522.5), 2),
    ("8.0 kg", (875, 542, 913, 556), 5),
    ("Inbuilt Heater", (856, 558.5, 916, 568.5), 3),
    ("~ Zero Pressure (0.02MPa) Technology", (764, 572, 916, 582), 3),
]
# "Hot 55 C" etc.: the word upright, the figure italic
MIXED = [(("Hot ", 5), ("55°C", 6), (586.5, 486, 620, 495)), (("Warm ", 5), ("45°C", 6), (586.5, 499.5, 629, 508.5)),
         ((("Regular", 5),), None, (586.5, 513.5, 616.5, 522.5))]
# traced icons (boxes in the close-up's px) and their colour (None: the photo's own)
GARMENTS = [(169, 428, 183, 443), (194, 428, 208, 443), (218, 428, 232, 443), (243, 428, 257, 443)]
ICONS = [
         ((121.5, 532, 131, 543), ORANGE), ((115.5, 545, 128, 556.5), ORANGE),           # Germ Shield, Steam Wash marks
         ((36.5, 543, 45.5, 558.5), ORANGE),                                              # the thermometer by the heater bar
         ((364.5, 538, 371.5, 546.5), WHITE),                                             # the child-lock padlock
         ((540.5, 473, 548.5, 481), WHITE), ((551, 473, 559.5, 481), WHITE),              # the water-level cups
         ((540.5, 486.5, 548.5, 494.5), WHITE), ((551, 486.5, 559.5, 494.5), WHITE),
         ((540.5, 500, 548.5, 508), WHITE), ((540.5, 514, 548.5, 522), WHITE)]
# the key discs: centre (close-up px), radius in mm, and the symbol inside (traced, white)
KEYS = [(218.3, 548.3, 6.15, "program"), (321.0, 548.7, 6.15, "cycle"), (415.0, 548.7, 6.15, "time"),
        (498.3, 549.0, 6.15, "level"), (582.0, 549.0, 6.15, "temp")]
POWER = [(750.0, 459.3, 9.3, "power"), (749.3, 521.7, 9.3, "start")]
LEDS = [(321.0, y) for y in (449.3, 463.3, 477.0, 490.7, 504.7, 518.3)] + [(415.0, y) for y in (449.3, 463.3, 477.0, 490.7, 504.7, 518.3)] \
    + [(497.7, y) for y in (477.0, 490.3, 504.0, 518.0)] + [(582.3, y) for y in (490.3, 504.0, 518.0)]
RING = (217.3, 504.0, 22.2, 1.55)                     # the display's chrome ring: centre, radius and width (mm)
DISPLAY = (187.7, 494.0, 246.7, 519.3)                # the display window
DASH = (334.0, 402.3, 548.7)                           # the dashed child-lock line between CYCLE and + WASH TIME
HEATBAR = (49.3, 534.5, 51.7, 567.0)                   # the orange bar beside P8-P10
LOGO_BOX = (823.3, 481.7, 890.0, 510.7)


def text_ink(s, face, px=300):
    f = ImageFont.truetype(AVENIR, px, index=face)
    l, t, r, b = f.getbbox(s)
    im = Image.new("L", (r - l + 40, b - t + 40), 0)
    ImageDraw.Draw(im).text((20 - l, 20 - t), s, font=f, fill=255)
    a = np.asarray(im).astype(np.float32) / 255
    ys, xs = np.where(a > 0.5)
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def text_ink_mixed(parts, px=300):
    """Several runs in different faces on one baseline (a word upright, its figure italic)."""
    fonts = [ImageFont.truetype(AVENIR, px, index=f) for _, f in parts]
    asc = max(f.getmetrics()[0] for f in fonts)
    width = sum(f.getlength(s) for (s, _), f in zip(parts, fonts))
    im = Image.new("L", (int(width) + 80, asc + px), 0)
    d = ImageDraw.Draw(im)
    x = 40
    for (s, _), f in zip(parts, fonts):
        d.text((x, 20 + asc - f.getmetrics()[0]), s, font=f, fill=255)
        x += f.getlength(s)
    a = np.asarray(im).astype(np.float32) / 255
    ys, xs = np.where(a > 0.5)
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


BLUR = 0.55                                # the photo's ink spreads about this many flat px past the letters' edges


def text_at(c, s, face, x0, base, cap, colour, ss=4, width=None, size=None):
    """Set s on the canvas with its ink starting at x0 and its baseline at row base, its capitals cap px tall (or, with
    width, its ink that wide: the letters keep their own proportions)."""
    f = ImageFont.truetype(AVENIR, 300, index=face)
    if size:
        size = size * ss
    elif width:
        l, t, r, b = f.getbbox(s, anchor="ls")
        size = 300 * width / (r - l) * ss
    else:
        capH = -f.getbbox("H", anchor="ls")[1]
        size = 300 * cap / capH * ss
    f = ImageFont.truetype(AVENIR, max(4, round(size)), index=face)
    l, t, r, b = f.getbbox(s, anchor="ls")
    W, H = r - l + 8, b - t + 8
    im = Image.new("L", (W, H), 0)
    ImageDraw.Draw(im).text((4 - l, 4 - t), s, font=f, fill=255, anchor="ls")
    w, h = max(1, round(W / ss)), max(1, round(H / ss))
    m = np.asarray(im.resize((w, h), Image.LANCZOS)).astype(np.float32)[..., None] / 255
    u0, v0 = round(x0 - 4 / ss), round(base + (t - 4) / ss)
    sub = c[v0:v0 + h, u0:u0 + w]
    m = m[:sub.shape[0], :sub.shape[1]]
    sub[:] = sub * (1 - m) + np.asarray(colour, np.float32) * m
    return size / ss


def place(c, ink, box, colour, k):
    """Fit an ink mask exactly to box (x0, y0, x1, y1, flat px) on the canvas c (k canvas px per flat px)."""
    x0, y0, x1, y1 = box
    u0, v0 = round(x0 * k), round(y0 * k)
    w, h = max(1, round((x1 - x0) * k)), max(1, round((y1 - y0) * k))
    m = np.asarray(Image.fromarray((ink * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)).astype(np.float32) / 255
    m = np.clip((m - 0.5) * 1.6 + 0.5, 0, 1)
    sub = c[v0:v0 + h, u0:u0 + w]
    m = m[:sub.shape[0], :sub.shape[1]]
    sub[:] = sub * (1 - m[..., None]) + np.asarray(colour, np.float32) * m[..., None]


def ink_box(lum, box, thr=80):
    x0, y0, x1, y1 = [int(round(v)) for v in box]
    ys, xs = np.where(lum[y0:y1, x0:x1] > thr)
    if not len(xs):
        raise SystemExit(f"no ink in {box}")
    return (x0 + xs.min(), y0 + ys.min(), x0 + xs.max() + 1, y0 + ys.max() + 1)


def tight(b):
    return (b[0] + BLUR, b[1] + BLUR, b[2] - BLUR, b[3] - BLUR)


def ink_colour(flat, lum, b):
    x0, y0, x1, y1 = b
    L, C = lum[y0:y1, x0:x1], flat[y0:y1, x0:x1]
    sel = L >= 0.82 * L.max()
    col = C[sel].mean(0)
    return tuple(float(v) for v in col * min(1.0, 240 / max(col.max(), 1)) * 1.04)


def disc(c, cx, cy, r, colour, soft=1.0):
    """A filled circle (canvas px) with an anti-aliased edge."""
    H, W = c.shape[:2]
    x0, x1, y0, y1 = int(cx - r - 3), int(cx + r + 4), int(cy - r - 3), int(cy + r + 4)
    yy, xx = np.mgrid[y0:y1, x0:x1]
    d = np.hypot(xx - cx, yy - cy)
    m = np.clip((r - d) / soft + 0.5, 0, 1)[..., None]
    sub = c[y0:y1, x0:x1]
    sub[:] = sub * (1 - m) + np.asarray(colour, np.float32) * m


def ring(c, cx, cy, r0, r1, colour, soft=1.0):
    x0, x1, y0, y1 = int(cx - r1 - 3), int(cx + r1 + 4), int(cy - r1 - 3), int(cy + r1 + 4)
    yy, xx = np.mgrid[y0:y1, x0:x1]
    d = np.hypot(xx - cx, yy - cy)
    m = (np.clip((r1 - d) / soft + 0.5, 0, 1) * np.clip((d - r0) / soft + 0.5, 0, 1))[..., None]
    sub = c[y0:y1, x0:x1]
    sub[:] = sub * (1 - m) + np.asarray(colour, np.float32) * m


def shape(c, draw_fn, colour, box_px, ss=4):
    """Draw with PIL at ss x into a mask over box_px (canvas x0, y0, x1, y1), then lay it on."""
    x0, y0, x1, y1 = [int(round(v)) for v in box_px]
    im = Image.new("L", ((x1 - x0) * ss, (y1 - y0) * ss), 0)
    draw_fn(ImageDraw.Draw(im), ss, x0, y0)
    m = np.asarray(im.resize((x1 - x0, y1 - y0), Image.LANCZOS)).astype(np.float32)[..., None] / 255
    sub = c[y0:y1, x0:x1]
    sub[:] = sub * (1 - m) + np.asarray(colour, np.float32) * m


def trace(c, flat, lum, box, colour, k, lo=40, hi=200):
    """An icon's ink, interpolated 3x and cut at half its contrast (an iso-line: sharp straight strokes)."""
    x0, y0, x1, y1 = [int(round(v)) for v in box]
    a0 = np.clip((lum[y0:y1, x0:x1] - lo) / (hi - lo), 0, 1)
    W, H = round((x1 - x0) * k), round((y1 - y0) * k)
    up = cv2.resize(a0, (W, H), interpolation=cv2.INTER_CUBIC)
    up = cv2.GaussianBlur(up, (0, 0), 0.8 * k / 3)
    al = np.clip((up - 0.38) / 0.18, 0, 1)
    al = al * al * (3 - 2 * al)
    u0, v0 = round(x0 * k), round(y0 * k)
    sub = c[v0:v0 + H, u0:u0 + W]
    al = al[:sub.shape[0], :sub.shape[1]]
    col = np.asarray(colour if colour else ink_colour(flat, lum, (x0, y0, x1, y1)), np.float32)
    sub[:] = sub * (1 - al[..., None]) + col * al[..., None]


def panel_print():
    """The panel's print at PS px per mm, PW x PL mm, on the plain glass."""
    flat = panel_flat()
    lum = flat.mean(2)
    Hh, Ww = round(PL * PS), round(PW * PS)
    c = np.empty((Hh, Ww, 3), np.float32)
    c[:] = GLASS
    mm = lambda x, y: (fx(x) * K, fy(y) * K)          # close-up px -> canvas px
    # the display: a grey window inside a chrome ring
    cx, cy = mm(RING[0], RING[1])
    ring(c, cx, cy, (RING[2] - RING[3]) * PS, RING[2] * PS, (214, 215, 218), soft=1.2)
    ring(c, cx, cy, (RING[2] - RING[3]) * PS, (RING[2] - RING[3] * 0.45) * PS, (150, 151, 154), soft=1.2)
    dx0, dy0 = mm(DISPLAY[0], DISPLAY[1]); dx1, dy1 = mm(DISPLAY[2], DISPLAY[3])
    shape(c, lambda d, s, ox, oy: d.rounded_rectangle([0, 0, (dx1 - dx0) * s, (dy1 - dy0) * s], radius=0.8 * PS * s, fill=255),
          (88, 88, 90), (dx0, dy0, dx1, dy1))
    # LED dots
    for x, y in LEDS:
        disc(c, *mm(x, y), 1.35 * PS, (118, 118, 120), soft=1.0)
    # the keys: a mid-grey disc with a light rim (the temperature key's rim gold)
    for x, y, r, kind in KEYS + POWER:
        px, py = mm(x, y)
        disc(c, px, py, r * PS, (176, 176, 178) if kind != "temp" else (214, 182, 96))
        disc(c, px, py, (r - 0.55) * PS, (104, 104, 107))
    # the dashed child-lock line
    x0, x1, y = DASH
    p0, py = mm(x0, y); p1, _ = mm(x1, y)
    n = 22
    for i in range(n):
        a = p0 + (p1 - p0) * i / n
        shape(c, lambda d, s, ox, oy: d.rectangle([0, 0, (p1 - p0) / n * 0.55 * s, 0.32 * PS * s], fill=255), WHITE,
              (a, py - 0.16 * PS, a + (p1 - p0) / n * 0.55 + 1, py + 0.16 * PS + 1))
    # the orange heater bar
    bx0, by0 = mm(HEATBAR[0], HEATBAR[1]); bx1, by1 = mm(HEATBAR[2], HEATBAR[3])
    c[round(by0):round(by1), round(bx0):round(bx1)] = ORANGE
    # power and start symbols, drawn
    for x, y, r, kind in POWER:
        px, py = mm(x, y)
        R = r * PS
        box = (px - R, py - R, px + R, py + R)
        if kind == "power":
            def f(d, s, ox, oy, R=R):
                cxx, cyy, rr, w = R * s, R * s, 0.42 * R * s, 0.085 * R * s
                d.arc([cxx - rr, cyy - rr, cxx + rr, cyy + rr], start=-60, end=240, fill=255, width=round(w))
                d.rounded_rectangle([cxx - w / 2, cyy - rr * 1.15, cxx + w / 2, cyy - rr * 0.05], radius=w / 2, fill=255)
        else:
            def f(d, s, ox, oy, R=R):
                cxx, cyy, h, w = R * s, R * s, 0.42 * R * s, 0.085 * R * s
                x0_ = cxx - 0.42 * R * s
                d.polygon([(x0_, cyy - h), (x0_ + 0.62 * R * s, cyy), (x0_, cyy + h)], outline=255, width=round(w))
                d.line([(x0_, cyy - h), (x0_ + 0.62 * R * s, cyy), (x0_, cyy + h), (x0_, cyy - h)], fill=255, width=round(w), joint="curve")
                for xb in (cxx + 0.30 * R * s, cxx + 0.50 * R * s):
                    d.rectangle([xb - w / 2, cyy - h, xb + w / 2, cyy + h], fill=255)
        shape(c, f, (236, 236, 238), box)
    # the key symbols and the other icons, traced
    for b in GARMENTS:
        trace(c, flat, lum, fbox(*b), (118, 118, 120), K, lo=25, hi=110)
    for x, y, r, kind in KEYS:
        rr = (r - 1.9) * P0
        trace(c, flat, lum, (fx(x) - rr, fy(y) - rr, fx(x) + rr, fy(y) + rr), WHITE, K, lo=130, hi=235)
    for box, col in ICONS:
        trace(c, flat, lum, fbox(*box), col, K, lo=40, hi=200)
    # the words
    texts = []
    for num, name, y, wx0, wx1 in PROG:
        x0_, y0_, x1_, y1_ = [int(round(v)) for v in fbox(55, y - 5.6, wx1, y + 5.6)]
        cols = np.where((lum[y0_:y1_, x0_:x1_] > 80).sum(0) >= 1)[0] + x0_
        gaps = np.where(np.diff(cols) > 3)[0]          # the number's own letters stand 1-2 px apart, the word 4+ px on
        split = (cols[gaps[0]] + cols[gaps[0] + 1]) / 2
        b = ink_box(lum, (x0_, y0_, split, y1_))
        wb = ink_box(lum, (split, y0_, x1_, y1_))
        # the word fitted to its ink's width (the photo's blur adds about half a px all round, taken off), on the number's
        # baseline; the number at the same size from where its ink starts (a box fitted to each one's own ink would grow
        # or shrink it by its descenders and by the blur)
        size = text_at(c, name, 2, (wb[0] + BLUR) * K, (b[3] - BLUR) * K, None, WHITE, width=(wb[2] - wb[0] - 2 * BLUR) * K)
        text_at(c, num, 2, (b[0] + BLUR) * K, (b[3] - BLUR) * K, None, WHITE, size=size)
    for s, rough, face in WORDS:
        b = ink_box(lum, fbox(*rough))
        col = ORANGE if s == "Inbuilt Heater" else WHITE
        texts.append((text_ink(s, face), b, col))
    for a, bpart, rough in MIXED:
        b = ink_box(lum, fbox(*rough))
        parts = [a] if bpart is None else [a, bpart]
        if isinstance(a[0], tuple):
            parts = list(a)
        texts.append((text_ink_mixed(parts), b, WHITE))
    for ink, b, col in texts:
        place(c, ink, tight(b), col, K)
    # the Godrej mark, white
    logo = np.asarray(Image.open(LOGO).convert("RGBA"))[..., 3].astype(np.float32) / 255
    ys, xs = np.where(logo > 0.3)
    lb = ink_box(lum, fbox(*LOGO_BOX))
    place(c, logo[ys.min():ys.max() + 1, xs.min():xs.max() + 1], lb, (240, 240, 242), K)
    return c, flat


def panel():
    c, flat = panel_print()
    decal_cut.cut(Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)), GLASS, OUT, prefix="print")
    small = cv2.resize(c, (round(PW * 4), round(PL * 4)), interpolation=cv2.INTER_AREA)
    save(small, "panel.jpg")
    if DEBUG:
        Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)).save(os.path.join(DEBUG, "panel_hi.png"))
        big = cv2.resize(flat, (Ww := round(PW * PS), round(PL * PS)), interpolation=cv2.INTER_CUBIC)
        Image.fromarray(np.clip(np.concatenate([big, c], 0), 0, 255).astype(np.uint8)).resize((Ww // 3, round(PL * PS) * 2 // 3)).save(os.path.join(DEBUG, "panel_compare.png"))


# ── the lid glass's own print ─────────────────────────────────────────────────────────────────────────────────────────
# The lid glass's top: LW x LD mm (the builder's LID), u across from the left, v from its back edge toward the front.
# "Toughened Glass" sits just inside the see-through window's back-left corner; the Godrej roundel in the window's middle
# (Godrej's close-up and the high front view). Sizes from the close-up: the words 72 mm across (133 px at 1.84 px/mm across
# the lid), the roundel 54 mm across (100 px), its ring about 1.3 mm wide. Colour: the close-up's light grey ink.
LW, LD = 494, 425
LID_PRINTS = {
    "text": ("Toughened Glass", (-195, 74), 72.0),        # left edge x (from the lid's centre), top v (from the back), width
    "logo": (None, (0, 210), 54.0),                       # the roundel: centre x, centre v, outer diameter
}
LID_INK = (150, 151, 154)


def lid_prints():
    rects = {}
    for key, (s, (x, v), wmm) in LID_PRINTS.items():
        if s:
            ink = text_ink(s, 7)
            w = round(wmm * PS); h = round(w * ink.shape[0] / ink.shape[1])
            m = np.asarray(Image.fromarray((ink * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)).astype(np.float32) / 255
            u0, v0 = x + LW / 2, v
        else:
            D = round(wmm * PS)
            im = Image.new("L", (D * 4, D * 4), 0)
            d = ImageDraw.Draw(im)
            lw = round(1.3 * PS * 4)
            d.ellipse([lw // 2, lw // 2, D * 4 - lw // 2, D * 4 - lw // 2], outline=255, width=lw)
            logo = Image.open(LOGO).convert("RGBA").split()[3]
            bb = logo.getbbox(); logo = logo.crop(bb)
            lwid = round(D * 4 * 0.66); lh = round(lwid * logo.height / logo.width)
            im.paste(logo.resize((lwid, lh), Image.LANCZOS), ((D * 4 - lwid) // 2, (D * 4 - lh) // 2), logo.resize((lwid, lh), Image.LANCZOS))
            m = np.asarray(im.resize((D, D), Image.LANCZOS)).astype(np.float32) / 255
            w = h = D
            u0, v0 = x + LW / 2 - wmm / 2, v - wmm / 2
        pad = 12
        a = np.zeros((h + 2 * pad, w + 2 * pad, 4), np.uint8)
        a[..., :3] = LID_INK
        a[pad:pad + h, pad:pad + w, 3] = np.clip(m * 255, 0, 255).astype(np.uint8)
        name = f"lid_{key}.png"
        Image.fromarray(a, "RGBA").save(os.path.join(OUT, name), optimize=True)
        uu0, vv0 = (u0 * PS - pad) / (LW * PS), (v0 * PS - pad) / (LD * PS)
        uu1, vv1 = uu0 + a.shape[1] / (LW * PS), vv0 + a.shape[0] / (LD * PS)
        rects[f"lid{key.capitalize()}"] = {"file": name, "rect": [uu0, vv0, uu1, vv1]}
        print(name, a.shape[1], "x", a.shape[0])
    with open(os.path.join(OUT, "decals_lid.json"), "w") as f:
        json.dump(rects, f, indent=1)


# ── the back ──────────────────────────────────────────────────────────────────────────────────────────────────────────
# The back photo: the cabinet's 540 mm is 384 px (columns 267-650), straight on; the feet stand on row 858 and the
# housing's top is row 174 (the photo's own scale down the back: 0.67 px/mm, so the cabinet seam at 820 mm is row 309).
BX0, BX1 = 267, 650
BACK_SHADE = 0.92


def back():
    ph = load("back.jpg")
    kx = (BX1 - BX0) / W_MM
    ky = (858 - 174) / H_MM
    r = 12 * kx
    by = lambda y_mm: 858 - y_mm * ky
    a = ph[int(round(by(820))):int(round(by(38))), int(round(BX0 + r)):int(round(BX1 - r))]
    a = cv2.resize(a, (round((W_MM - 24) * 1.5), round((820 - 38) * 1.5)), interpolation=cv2.INTER_CUBIC)
    save(a * BACK_SHADE, "back.jpg")
    t = ph[int(round(by(1020))):int(round(by(820))), int(round(BX0 + r)):int(round(BX1 - r))]
    t = cv2.resize(t, (round((W_MM - 24) * 1.5), round((1020 - 820) * 1.5)), interpolation=cv2.INTER_CUBIC)
    save(t * BACK_SHADE, "back_top.jpg")


# ── inside (the straight-down drum photo, 918 x 1028) ────────────────────────────────────────────────────────────────
def drum():
    ph = load("drum.jpg")
    cx, cy, r = 457, 605, 270                 # the pulsator: its rim is a circle of about 261 px round (457, 605)
    p = ph[cy - r:cy + r, cx - r:cx + r]
    save(cv2.resize(p, (768, 768), interpolation=cv2.INTER_AREA) * 0.94, "pulsator.jpg")
    # a patch of the drum wall's perforations (upper left, between the ribs), mirrored into a seamless tile
    w = ph[330:430, 230:330]
    w = cv2.resize(w, (256, 256), interpolation=cv2.INTER_CUBIC)
    tile = np.concatenate([np.concatenate([w, w[:, ::-1]], 1), np.concatenate([w[::-1], w[::-1, ::-1]], 1)], 0)
    save(tile * 0.92, "drum.jpg")
    # the Magic Lint Filter on the drum's back wall (its lavender moulded face)
    f = ph[232:342, 419:497]
    save(cv2.resize(f, (156, 220), interpolation=cv2.INTER_CUBIC) * 0.95, "filter.jpg")


# ── the softener cap's moulded words ─────────────────────────────────────────────────────────────────────────────────
# The cap at the detergent drawer's right end carries "DO NOT / OPEN" moulded in two lines (the detergent photo), read
# from the front. Drawn as a light relief tone on the cap's grey at 12 px/mm, 46 x 44 mm (the cap's top less 2 mm all round).
def cap_text():
    w, h = round(46 * PS), round(44 * PS)
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(AVENIR, round(9.5 * PS), index=2)
    for i, line in enumerate(("DO NOT", "OPEN")):
        l, t, r, b = d.textbbox((0, 0), line, font=f)
        d.text(((w - (r - l)) / 2 - l, h * (0.2 + 0.42 * i) - t), line, font=f, fill=(104, 105, 108, 255))
    im.save(os.path.join(OUT, "cap_text.png"), optimize=True)
    print("cap_text.png", w, "x", h)


if __name__ == "__main__":
    cap_text()
    panel()
    lid_prints()
    back()
    drum()
