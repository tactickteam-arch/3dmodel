"""Textures for the Haier HW80-IM12929EBKF, 8 kg front-load washer (929 series, Inverter), Black.

usage: python3 tex_haier_hw80.py <photos dir> <logos dir> <out dir>          (all the textures)
       python3 tex_haier_hw80.py <photos dir> <logos dir> <out dir> --label  (only the label's cut line, below)
  photos: haier_hw80/haier/W020240424510857794357_1200.jpg   Haier India's gallery for this model: 3/4 from the right
          haier_hw80/haier/W020240424510858070625_1200.jpg   Haier India's gallery for this model: 3/4 from the left
          haier_hw80/haier/W020240424510858495586_1200.jpg   Haier India's gallery for this model: straight-on, door open
  logos:  haier.png
  writes <out dir>/haier_hw80/*.jpg, layout.json, decals_*.json, keys.json

Size. Haier India's page for this model gives 595 x 468 x 850 mm (W x D x H); Sangeetha's listing (85 x 46.8 x 59.5 cm) and
the manual's technical data (HW80-IM12929 series: 850 high, 595 wide, 468 deep) agree.

The control panel. This model's panel is the 929 panel of the HW90-DM14929EBKF (tex_haier_hw90.py) with "Inverter" where
that one says "Direct motion": the manual for this model (0030516193B, Fig. 3-1, "For 929/IBI Series") draws the same panel,
Haier's own straight-on photo of this model shows it (Haier, Inverter, the 525 DRUM and Refresh badges, the display window
with 88:88 and its icons, Delay, Steam, Temp., Speed, Extra Rinse, Start/Pause, the dial with OFF, Spin and the 14
programmes), and Haier's photos of the two models are the same picture at the same scale (the cabinet 748 against 751 px
wide; logo, keys, display and dial within 2 px of each other once the logos are lined up). So the print is set at the places
tex_haier_hw90.py measured on Haier's picture of the 929 panel (picture px below: 2.321 px per mm across, 0.5217 mm per px
down the leaning face), and "Inverter" is fitted to its own ink box in this model's photo (below).
The black glass band across the top is 109 mm tall (741-850 mm): a short upright lip under a face that leans back (ESTIMATED
30 degrees; the 3/4 photos show the lip about 28 mm tall). The words are set in Avenir Next, each fitted to the picture's ink
box; the icons are drawn as lines; the digits are the picture's outlined seven-segment 88:88. Haier's photo shows the Steam
key, the dial's ring and the programme marks lit cyan; they are set in cyan.
The manual's drawing prints the capacity on the drawer; Haier's photos of this model do not, so it is left out.

The label (--label): tex_bee_redraw.py draws this model's energy label (bee_redraw/haier_hw80.json) from Sangeetha's picture
of it; the thin cut line printed in the sticker's white margin breaks into dashes there, so it is left out of that map and
drawn again here, as one smooth line at its own place (13.4-15.6 px in from the die-cut edge in the picture, 1.32 picture px
per label px) in its own ink. Run this after tex_bee_redraw.py.
"""
import json
import math
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

PHOTOS, LOGOS, OUT = sys.argv[1:4]
LABEL_ONLY = "--label" in sys.argv[4:]
SRC = os.path.join(PHOTOS, "haier_hw80")
D = os.path.join(OUT, "haier_hw80")
os.makedirs(D, exist_ok=True)


def label_cut_line():
    """the thin cut line in the label's white margin, drawn again as one smooth line (see the top of this file)"""
    path = os.path.join(D, "bee_label.png")
    im = np.asarray(Image.open(path).convert("RGBA")).astype(np.float32)
    k = im.shape[1] / 580.0                       # label px per picture px (the picture's cut is 580 px wide)
    inside = np.pad((im[..., 3] > 127).astype(np.uint8), 4)      # the picture's border counts as outside
    dist = cv2.distanceTransform(inside, cv2.DIST_L2, cv2.DIST_MASK_PRECISE)[4:-4, 4:-4]
    d0, d1 = 13.4 * k, 15.6 * k                   # the line's inner and outer edges, in from the die-cut edge
    white = np.array([251, 251, 246], np.float32)  # the margin's paper, sampled off the picture
    ink = np.array([87, 86, 77], np.float32)       # the line's ink, sampled off the picture
    cream = np.array([253, 248, 215], np.float32)  # the paper inside the line, sampled off the picture
    margin = np.clip(d1 + 1.2 * k - dist, 0, 1)[..., None] * (dist > 0)[..., None]    # the margin out to just past the line
    line = np.clip(np.minimum(dist - d0, d1 - dist) + 0.5, 0, 1)[..., None]
    rgb = im[..., :3].copy()
    # between the line and the arch's black edge the map left yellow specks in the cream (the picture's JPEG noise): cream
    band = (dist > d1) & (dist < 23 * k) & (rgb[..., 0] > 200) & (rgb[..., 1] > 180) & (rgb[..., 2] < 205)
    rgb[band] = cream
    rgb = rgb * (1 - margin) + white * margin
    rgb = rgb * (1 - line) + ink * line
    out = np.dstack([rgb, im[..., 3:]]).clip(0, 255).astype(np.uint8)
    Image.fromarray(out).quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(path, optimize=True)
    print(f"{path}: cut line drawn {d0:.1f}-{d1:.1f} px in from the edge")


if LABEL_ONLY:
    label_cut_line()
    sys.exit(0)

W_MM, H_MM, D_MM = 595.0, 850.0, 468.0
FEET = 11.4                       # ESTIMATED: as tex_haier_hw90.py has it for the same cabinet in Haier's photos (the feet under it)
TILT = math.radians(30)           # ESTIMATED (above)
LIP_TOP = 769.0                   # ESTIMATED: a 28 mm upright lip
PANEL_BOT = 741.0                 # the band's lower edge in Haier's front photo (109 mm under the top)
SLANT = (H_MM - LIP_TOP) / math.cos(TILT)    # the leaning face along its slope (93.5 mm)
SIDE_TOP = 815.0                  # ESTIMATED: the side sheets' top edge under the black top cover (3/4 photos: 804-817 mm)

# panel picture (panel_art.png) -> the face: u mm across from the middle, s mm down the slope, then l mm down the lip
CX, KX = 716.5, 2.321
Y0, KS = 20.0, 0.5217
YF = Y0 + SLANT / KS              # the fold between the leaning face and the lip (row 199.3)
YB = 251.0                        # the band's foot
KL = (LIP_TOP - PANEL_BOT) / (YB - YF)
pu = lambda X: (X - CX) / KX


S = 12.0                          # print px per mm
PW = round(W_MM * S)
OUT_SLANT = round(SLANT * S)
OUT_H = OUT_SLANT + round((LIP_TOP - PANEL_BOT) * S)
col = lambda X: (pu(X) + W_MM / 2) * S
row = lambda Y: (Y - Y0) * KS * S if Y <= YF else OUT_SLANT + (Y - YF) * KL * S

GLASS = (18, 19, 21)              # the picture's glass where nothing reflects
WINDOW = (13, 11, 12)             # the display's window, a touch darker than the glass
DIGIT_BOX = (66, 66, 68)          # the grey plate behind 88:88
KEY = (52, 57, 62)                # the six keys' faces
RECESS = (32, 27, 27)             # the drawer's finger recess (the picture: 25-44, darkest at its top)
WHITE = (232, 233, 236)
LINE = (205, 207, 211)            # the dial's right-hand lines and the rule under the icons
DIGIT = (214, 215, 218)
CYAN = (38, 166, 192)             # the picture's lit cyan (Steam, the ring, the programme marks)
RING_GREY = (88, 85, 83)          # the thin ring outside the cyan one

SS = 4                            # supersampling for the drawn lines


def comp(canvas, alpha, colour, x0, y0):
    """lay a colour through an alpha (float, 0-1) onto the canvas at integer (x0, y0)"""
    h, w = alpha.shape
    X0, Y0_, X1, Y1 = max(0, x0), max(0, y0), min(canvas.shape[1], x0 + w), min(canvas.shape[0], y0 + h)
    if X1 <= X0 or Y1 <= Y0_:
        return
    a = alpha[Y0_ - y0:Y1 - y0, X0 - x0:X1 - x0][..., None]
    canvas[Y0_:Y1, X0:X1] = canvas[Y0_:Y1, X0:X1] * (1 - a) + np.array(colour, np.float32) * a


class Ink:
    """Lines, rings and shapes in canvas px, drawn 4x oversampled and laid on in one colour."""

    def __init__(self):
        self.ops = []

    def line(self, pts, w):
        self.ops.append(("line", [tuple(p) for p in pts], w))
        return self

    def poly(self, pts, w=None):
        """closed outline (w) or filled (w None)"""
        self.ops.append(("poly", [tuple(p) for p in pts], w))
        return self

    def circle(self, c, r, w=None):
        self.ops.append(("circle", (c, r), w))
        return self

    def arc(self, c, r, a0, a1, w, n=None):
        n = n or max(12, int(abs(a1 - a0) * r / 3))
        t = np.linspace(math.radians(a0), math.radians(a1), n)
        return self.line([(c[0] + r * math.cos(v), c[1] + r * math.sin(v)) for v in t], w)

    def draw(self, canvas, colour):
        pts = []
        for k, a, w in self.ops:
            if k == "circle":
                (cx, cy), r = a
                pts += [(cx - r, cy - r), (cx + r, cy + r)]
            else:
                pts += a
        pts = np.array(pts)
        pad = 8
        x0, y0 = int(math.floor(pts[:, 0].min())) - pad, int(math.floor(pts[:, 1].min())) - pad
        x1, y1 = int(math.ceil(pts[:, 0].max())) + pad, int(math.ceil(pts[:, 1].max())) + pad
        m = np.zeros(((y1 - y0) * SS, (x1 - x0) * SS), np.uint8)
        P = lambda p: (int(round((p[0] - x0) * SS * 16)), int(round((p[1] - y0) * SS * 16)))
        for k, a, w in self.ops:
            t = None if w is None else max(1, int(round(w * SS)))
            if k == "line":
                cv2.polylines(m, [np.array([P(p) for p in a], np.int32)], False, 255, t, cv2.LINE_AA, 4)
            elif k == "poly":
                q = np.array([P(p) for p in a], np.int32)
                if t is None:
                    cv2.fillPoly(m, [q], 255, cv2.LINE_AA, 4)
                else:
                    cv2.polylines(m, [q], True, 255, t, cv2.LINE_AA, 4)
            else:
                (cx, cy), r = a
                c = P((cx, cy))
                cv2.circle(m, c, int(round(r * SS * 16)), 255, -1 if t is None else t, cv2.LINE_AA, 4)
        a = cv2.resize(m.astype(np.float32) / 255, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA)
        comp(canvas, np.clip(a, 0, 1), colour, x0, y0)


def rrect(canvas, X0, Y0_, X1, Y1, r_mm, colour):
    """a rounded rectangle given in picture px (mapped to the face), corner radius in mm"""
    x0, x1, y0, y1, r = col(X0), col(X1), row(Y0_), row(Y1), r_mm * S
    pts = []
    for (cx, cy, a0) in [(x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)]:
        for t in range(0, 91, 6):
            a = math.radians(a0 + t)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    Ink().poly(pts).draw(canvas, colour)


FONT = "/System/Library/Fonts/Avenir Next.ttc"
FACE = {"reg": 7, "med": 5, "demi": 2, "bold": 0}


def word(canvas, text, box, colour, face="med"):
    """the word's ink fitted to the picture's ink box (picture px)"""
    X0, Y0_, X1, Y1 = box
    x0, x1, y0, y1 = col(X0), col(X1), row(Y0_), row(Y1)
    f = ImageFont.truetype(FONT, 400, index=FACE[face])
    bb = f.getbbox(text)
    im = Image.new("L", (bb[2] - bb[0] + 80, bb[3] - bb[1] + 80), 0)
    ImageDraw.Draw(im).text((40 - bb[0], 40 - bb[1]), text, font=f, fill=255)
    im = im.crop(im.getbbox())
    a = np.asarray(im).astype(np.float32) / 255
    sx, sy = (x1 - x0) / a.shape[1], (y1 - y0) / a.shape[0]
    ix0, iy0 = int(math.floor(x0)) - 2, int(math.floor(y0)) - 2
    w, h = int(math.ceil(x1)) - ix0 + 3, int(math.ceil(y1)) - iy0 + 3
    M = np.array([[sx, 0, x0 - ix0], [0, sy, y0 - iy0]], np.float32)
    A = cv2.warpAffine(a, M, (w, h), flags=cv2.INTER_AREA)
    comp(canvas, np.clip(A, 0, 1), colour, ix0, iy0)


def at(X, Y):
    """a point of the picture on the canvas"""
    return (col(X), row(Y))


def icon_frame(X, Y, size_px):
    """an icon's frame: its centre at picture (X, Y), its size the picture's width (size_px) in mm; unit coordinates
    (-0.5..0.5, y down) -> canvas px, round on the machine"""
    cx, cy = at(X, Y)
    s = size_px / KX * S
    return lambda x, y: (cx + x * s, cy + y * s), s


def tee(F, s, w, curl=True):
    """a shirt outline (the programme marks, Steam's and the display's shirt), with the small curl inside"""
    ink = Ink()
    out = [(-0.17, -0.42), (-0.48, -0.27), (-0.5, -0.03), (-0.3, 0.0), (-0.3, 0.44), (0.3, 0.44), (0.3, 0.0), (0.5, -0.03),
           (0.48, -0.27), (0.17, -0.42)]
    neck = [(0.17 * math.cos(t), -0.42 + 0.14 * math.sin(t)) for t in np.linspace(0, math.pi, 9)]
    ink.line([F(*p) for p in out + neck + [out[0]]], w * s)
    if curl:
        t = np.linspace(0, 1.6 * math.pi, 18)
        ink.line([F(0.02 + 0.12 * math.cos(v) * (1 - v / 9), 0.2 + 0.12 * math.sin(v) * (1 - v / 9)) for v in t], w * s)
    return ink


def clock(F, s, w):
    ink = Ink()
    ink.arc(F(0, 0), 0.43 * s, -50, 250, w * s)
    ink.line([F(0, -0.25), F(0, 0.02), F(0.2, 0.02)], w * s)
    ink.line([F(0.31, -0.42), F(0.28, -0.28), F(0.42, -0.25)], w * s)
    return ink


# ════════ the panel, drawn at 12 px per mm, unfolded (the leaning face's rows, then the lip's) ════════
P = np.zeros((OUT_H, PW, 3), np.float32)
P[:] = GLASS

# ── the drawer (left of the seam): Haier, "Inverter", the 525 DRUM and REFRESH badges, the finger recess ──
SEAM_X = 443.8                    # the drawer's right edge in the picture (Haier's front photo agrees: 117 mm left of the middle)
rrect(P, 123, 124, 329, 182, 4.0, RECESS)
logo = np.asarray(Image.open(os.path.join(LOGOS, "haier.png")).convert("RGBA")).astype(np.float32)
la = logo[..., 3] / 255
ys, xs = np.where(la > 0.1)
la = la[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
lx0, lx1, ly0, ly1 = col(124), col(203), row(38), row(65)
lm = cv2.resize(la, (round(lx1 - lx0), round(ly1 - ly0)), interpolation=cv2.INTER_AREA)
comp(P, lm, WHITE, round(lx0), round(ly0))
# "Inverter": its ink box in Haier's photo of this model (door open; x 422.1-452.4, y 141.3-147.1 at 1200 px) moved onto the
# 929 panel picture through the HW90 photo of the same scene (the two logos lined up: +16.5, +1.65 px) and the HW90's
# "Direct motion", which that photo has at x 435.5-479.5, y 139.75-145.9 and the panel picture at (128, 108, 204, 118). It
# sits 3 px lower in the photo than "Direct motion" does, level with the badges' words.
word(P, "Inverter", (133.4, 113.2, 185.7, 122.6), (214, 215, 219), "med")
# the badges: a drum mark (two rings and a dot) and "525 DRUM" between two rules; a shirt mark and "REFRESH" between two rules
F, s = icon_frame(252.5, 114, 13)
Ink().circle(F(0, 0), 0.45 * s, 0.09 * s).circle(F(0, 0), 0.24 * s, 0.09 * s).circle(F(0, 0), 0.07 * s).draw(P, (206, 207, 211))
word(P, "525 DRUM", (262, 111, 286, 117), (206, 207, 211), "demi")
F, s = icon_frame(298, 114.5, 13)
tee(F, s, 0.08).draw(P, (206, 207, 211))
word(P, "REFRESH", (308, 111, 331, 117), (206, 207, 211), "demi")
for (x0, x1) in ((260.5, 287.5), (306.5, 332.5)):
    for y in (109.6, 118.6):
        Ink().line([at(x0, y), at(x1, y)], 0.22 * S).draw(P, (206, 207, 211))
# the seam: a fine dark line where the drawer meets the panel
Ink().line([(col(SEAM_X), 0), (col(SEAM_X), OUT_H)], 0.5 * S).draw(P, (6, 6, 7))

# ── the display: the window, the grey plate with 88:88 and its four marks, the six icons over a rule ──
rrect(P, 532, 35, 902, 208, 2.0, WINDOW)
rrect(P, 648, 58.5, 786, 101.5, 0.8, DIGIT_BOX)


def seg_digit(ink, x0, x1, y0, y1, w):
    """an outlined seven-segment 8: each bar a hexagon outline (the picture's digits are outlines on the grey plate)"""
    X0, X1, Ya, Yb = col(x0), col(x1), row(y0), row(y1)
    t = (X1 - X0) * 0.22
    g = t * 0.18
    Ym = (Ya + Yb) / 2
    hbar = lambda xa, xb, y: [(xa + g, y), (xa + g + t / 2, y - t / 2), (xb - g - t / 2, y - t / 2), (xb - g, y), (xb - g - t / 2, y + t / 2), (xa + g + t / 2, y + t / 2)]
    vbar = lambda x, ya, yb: [(x, ya + g), (x + t / 2, ya + g + t / 2), (x + t / 2, yb - g - t / 2), (x, yb - g), (x - t / 2, yb - g - t / 2), (x - t / 2, ya + g + t / 2)]
    L, R, T, B = X0 + t / 2, X1 - t / 2, Ya + t / 2, Yb - t / 2
    for p in (hbar(L, R, T), hbar(L, R, Ym), hbar(L, R, B), vbar(L, T, Ym), vbar(R, T, Ym), vbar(L, Ym, B), vbar(R, Ym, B)):
        ink.poly(p, w)


dig = Ink()
for (x0, x1) in ((667, 686), (691, 709.5), (720, 739), (745, 764)):
    seg_digit(dig, x0, x1, 60.8, 99.8, 0.42 * S)
dig.draw(P, DIGIT)
for (y0, y1) in ((73, 80), (84, 89)):
    rrect(P, 714.2, y0, 716.8, y1, 0.3, DIGIT)
# the plate's marks: delay clock (top left), a shirt (bottom left), the child lock (top right), a round drum mark (bottom right)
F, s = icon_frame(656.5, 66.5, 13)
clock(F, s, 0.09).draw(P, DIGIT)
F, s = icon_frame(657, 95, 13)
tee(F, s, 0.09).draw(P, DIGIT)
F, s = icon_frame(776, 66.5, 12)
Ink().poly([F(-0.36, -0.05), F(0.36, -0.05), F(0.36, 0.45), F(-0.36, 0.45)], 0.09 * s).arc(F(0, -0.05), 0.24 * s, 180, 360, 0.09 * s) \
    .line([F(-0.24, -0.05), F(-0.24, -0.06)], 0.09 * s).circle(F(0, 0.2), 0.06 * s).draw(P, DIGIT)
F, s = icon_frame(775, 95, 13)
Ink().circle(F(0, 0), 0.44 * s, 0.09 * s).circle(F(0, -0.2), 0.07 * s).circle(F(0, 0.2), 0.07 * s).circle(F(-0.2, 0), 0.07 * s) \
    .circle(F(0.2, 0), 0.07 * s).draw(P, DIGIT)

# the icon row (picture rows 113-132): Delay's clock, Steam's shirt (cyan), Temp.'s thermometer, Speed's spiral, Extra
# Rinse's shirt and drops, Start/Pause's play and pause
IW = 0.075                        # their line weight, as a share of the icon's size
F, s = icon_frame(582.5, 123, 17)
clock(F, s, IW).draw(P, WHITE)
F, s = icon_frame(636, 122.5, 18)
ink = tee(F, s, IW, curl=False)
t = np.linspace(0, 1.75 * math.pi, 24)
ink.line([F(0.04 + (0.05 + 0.03 * v) * math.cos(v + 1.2), 0.18 + (0.05 + 0.03 * v) * math.sin(v + 1.2)) for v in t], IW * s)
ink.draw(P, CYAN)
F, s = icon_frame(689.5, 122.5, 15)
ink = Ink()
st = [(-0.11, 0.18), (-0.11, -0.36)] + [(0.11 * math.cos(v), -0.36 + 0.11 * math.sin(v)) for v in np.linspace(math.pi, 2 * math.pi, 9)] + [(0.11, 0.18)]
ink.line([F(*p) for p in st], IW * s)
ink.arc(F(0, 0.33), 0.2 * s, -60, 240, IW * s)
ink.line([F(0, 0.33), F(0, -0.2)], IW * s * 1.1)
ink.circle(F(0, 0.33), 0.09 * s)
for y in (-0.33, -0.18, -0.03):
    ink.line([F(0.22, y), F(0.4, y)], IW * s)
ink.draw(P, WHITE)
F, s = icon_frame(743, 123, 16)
t = np.linspace(0, 2.3 * 2 * math.pi, 140)
Ink().line([F(0.46 * (v / t[-1]) * math.cos(v + 2.2), 0.46 * (v / t[-1]) * math.sin(v + 2.2)) for v in t], IW * s * 1.1).draw(P, WHITE)
F, s = icon_frame(797, 123, 18)
ink = Ink()
top = [(-0.32, 0.02), (-0.46, -0.08), (-0.4, -0.3), (-0.14, -0.42)] + [(0.14 * math.cos(v), -0.42 + 0.12 * math.sin(v)) for v in np.linspace(math.pi, 0, 9)] + [(0.14, -0.42), (0.4, -0.3), (0.46, -0.08), (0.32, 0.02)]
ink.line([F(*p) for p in top], IW * s)
t = np.linspace(-0.36, 0.1, 20)
ink.line([F(x, 0.1 + 0.05 * math.sin(x * 18)) for x in t], IW * s)
ink.line([F(-0.3, 0.1), F(-0.3, 0.4), F(0.05, 0.4)], IW * s)
ink.line([F(0.28, 0.08), F(0.28, 0.42)], IW * s).line([F(0.11, 0.25), F(0.45, 0.25)], IW * s)
ink.draw(P, WHITE)
F, s = icon_frame(850.5, 123, 15)
Ink().poly([F(-0.47, -0.44), F(0.08, 0), F(-0.47, 0.44)], IW * s * 1.1).line([F(0.25, -0.44), F(0.25, 0.44)], IW * s * 1.1) \
    .line([F(0.45, -0.44), F(0.45, 0.44)], IW * s * 1.1).draw(P, WHITE)
Ink().line([at(534, 136), at(899, 136)], 1.0 * S).draw(P, LINE)

# the six keys: their faces, then their words (Steam in cyan)
KEYS_X = [(557, 608), (610, 662), (664, 716), (717, 769), (771, 822), (824, 876)]
KEY_Y = (156.5, 177.0)
for (x0, x1) in KEYS_X:
    rrect(P, x0, KEY_Y[0], x1, KEY_Y[1], 0.9, KEY)
for text, box, colour in (("Delay", (570, 163, 594, 173), WHITE), ("Steam", (621, 163, 649, 171), CYAN),
                          ("Temp.", (674, 162, 704, 172), WHITE), ("Speed", (728, 162, 757, 172), WHITE),
                          ("Extra Rinse", (776, 163, 817, 170), WHITE), ("Start/Pause", (828, 161, 875, 170), WHITE)):
    word(P, text, box, colour, "demi")
# the child-lock mark under Delay and Steam: a bracket with a lock in a ring at its middle
ink = Ink()
ink.line([at(589, 180), at(591, 183.5), at(603.5, 183.5)], 0.45 * S).line([at(612.5, 183.5), at(625, 183.5), at(627, 180)], 0.45 * S)
F, s = icon_frame(608, 183.5, 9)
ink.circle(F(0, 0), 0.42 * s, 0.11 * s).poly([F(-0.16, -0.02), F(0.16, -0.02), F(0.16, 0.22), F(-0.16, 0.22)]).arc(F(0, -0.02), 0.11 * s, 180, 360, 0.08 * s)
ink.draw(P, (200, 201, 205))

# ── the dial: its rings (the knob is a part of its own and covers the middle), OFF and Spin, the 15 programmes ──
DX, DY = 1151.5, 116.2            # the dial's centre in the picture
dc = at(DX, DY)
Ink().circle(dc, 28.3 * S, 0.95 * S).draw(P, CYAN)
Ink().poly([(dc[0] - 2.2 * S, dc[1] - 28.9 * S), (dc[0] + 2.2 * S, dc[1] - 28.9 * S), (dc[0] + 1.3 * S, dc[1] - 27.4 * S), (dc[0] - 1.3 * S, dc[1] - 27.4 * S)]).draw(P, CYAN)
Ink().circle(dc, 30.6 * S, 0.6 * S).draw(P, RING_GREY)
Ink().arc(dc, 33.2 * S, 130, 230, 0.8 * S).draw(P, CYAN)
word(P, "OFF", (1142, 37, 1162, 45), WHITE, "med")
word(P, "Spin", (1141, 188, 1164, 197), WHITE, "med")
Ink().line([at(1150, 48), at(1150, 54.5)], 0.6 * S).line([at(1152, 180), at(1152, 187)], 0.6 * S).draw(P, WHITE)
for text, box in (("Cotton", (991, 49, 1025, 57)), ("Synthetics", (991, 71, 1045, 81)), ("Mix", (991, 91, 1009, 99)),
                  ("Allergen", (991, 113, 1033, 123)), ("Baby Care", (991, 135, 1043, 145)), ("Daily", (991, 156, 1018, 166)),
                  ("Delicate", (991, 177, 1033, 186)), ("Refresh", (1274, 45, 1313, 54)), ("Quick 15’", (1267, 71, 1312, 80)),
                  ("Sportswear", (1255, 91, 1315, 101)), ("Jeans", (1282, 112, 1314, 121)), ("Duvet", (1285, 135, 1314, 143)),
                  ("Self Clean", (1262, 154, 1314, 163)), ("Shirts", (1284, 175, 1314, 184))):
    word(P, text, box, WHITE, "med")
# the programme marks (cyan shirts) after six names on the left and before Refresh
for (X, Y) in ((1033, 52.5), (1053.5, 76.5), (1017.5, 95.5), (1042, 118), (1050.5, 140), (1024, 160.5), (1264.5, 50.5)):
    F, s = icon_frame(X, Y, 11.5)
    tee(F, s, 0.1).draw(P, CYAN)
# the left lines run to the outer cyan arc; Cotton's and Delicate's (white) turn towards OFF and Spin; the right lines (white)
LR = 33.2 * S


def to_arc(Y):
    dy = row(Y) - dc[1]
    return dc[0] - math.sqrt(max(LR * LR - dy * dy, 0))


lw = 0.7 * S
ink = Ink()
ink.line([at(1044, 52.5), at(1122, 52.5), (col(1124), row(52.5) + 1.2 * S), (col(1124), row(57.5))], lw)
for (X, Y) in ((1064, 74.5), (1032, 94.5), (1055, 117), (1061, 140), (1042, 160)):
    ink.line([at(X, Y), (to_arc(Y) + 0.3 * S, row(Y))], lw)
ink.draw(P, CYAN)
ink = Ink()
ink.line([at(1037, 182), at(1120, 182), (col(1122), row(182) - 1.2 * S), (col(1122), row(175.5))], lw)
ink.line([(col(1179), row(56.5)), (col(1179), row(50) + 1.2 * S), at(1181, 50), at(1252, 50)], lw)
ink.line([(col(1181), row(175)), (col(1181), row(181) - 1.2 * S), at(1183, 181), at(1278, 181)], lw)
for (X0, X1, Y) in ((1210, 1258, 74.5), (1224, 1250, 95), (1229, 1276, 116.5), (1224, 1278, 139.5), (1208, 1255, 159.5)):
    ink.line([at(X0, Y), at(X1, Y)], lw)
ink.draw(P, LINE)

SHADE = {"panel.jpg": 0.85, "knob_top.jpg": 0.85, "side_l.jpg": 0.8, "side_r.jpg": 0.8, "drum.jpg": 0.75}


def save(img, name, q=88):
    p = os.path.join(D, name)
    img = img * SHADE.get(name, 1.0)
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(p, quality=q, optimize=True, subsampling=0)
    print("wrote", p, img.shape[1], "x", img.shape[0])


# panel.jpg: the whole band at 7 px per mm (the close-up pieces below carry it at 12)
LO = 7.0
lo_w, lo_slant = round(W_MM * LO), round(SLANT * LO)
lo_h = lo_slant + round((LIP_TOP - PANEL_BOT) * LO)
lo = np.concatenate([cv2.resize(P[:OUT_SLANT], (lo_w, lo_slant), interpolation=cv2.INTER_AREA),
                     cv2.resize(P[OUT_SLANT:], (lo_w, lo_h - lo_slant), interpolation=cv2.INTER_AREA)])
# laid out at 7 px/mm (layout.json and the builder count in those rows), saved at most 4096 px across: the most a budget
# phone's GPU takes in one picture (STANDARD.md section 10); at 7 px/mm it was 4165 (28 Nov). Its UVs are fractions, so they hold.
save(lo if lo_w <= 4096 else cv2.resize(lo, (4096, round(lo_h * 4096 / lo_w)), interpolation=cv2.INTER_AREA), "panel.jpg", 90)

# ════════ the knob's top: dark, the four-diamond mark in the middle (the picture: 29 x 24 px, 12.5 mm across) ════════
KR = 27.3                         # ESTIMATED: the knob's dark disc reaches the cyan ring's inner edge in the picture
KN = 1024
KSc = KN / (2 * KR)
K = np.zeros((KN, KN, 3), np.float32)
yy, xx = np.mgrid[0:KN, 0:KN]
rr = np.hypot(xx - KN / 2 + 0.5, yy - KN / 2 + 0.5) / (KN / 2)
K[:] = np.array([30, 26, 25], np.float32) * (1.0 + 0.3 * (1 - rr))[..., None]
ink = Ink()
dm = 3.2 * KSc                    # each diamond's half diagonal
for (dx, dy) in ((0, -1), (-1, 0), (1, 0), (0, 1)):
    c = (KN / 2 + dx * 3.35 * KSc, KN / 2 + dy * 3.35 * KSc)
    ink.poly([(c[0], c[1] - dm), (c[0] + dm, c[1]), (c[0], c[1] + dm), (c[0] - dm, c[1])])
ink.draw(K, (222, 223, 226))
save(K, "knob_top.jpg", 90)

# ════════ the sides: the pressed relief of Haier's 3/4 photos ════════
# Each side rectified from this model's photo: the right side from the photo taken from the right (corners front-top
# 852.3,97.5; back-top 1045.9,152.2; back-bottom 1045.9,1098.1; front-bottom 852.3,1147.7), the left from the photo taken from
# the left (back-top 178.1,155.1; front-top 389.7,101.5; front-bottom 389.7,1132.8; back-bottom 178.1,1046.9), each to the
# published 468 mm deep x (FEET..815 mm) high. (Haier's 3/4 photos of this model are its photos of the HW90-DM14929EBKF,
# 500 mm deep, at 1.2% larger scale: the relief is the same pressing, so on this cabinet it runs 6% shorter front to back;
# ESTIMATED.)
# The photo's own light on the relief (its ridges' highlights and shadows) is kept as a high-pass laid on the side's flat
# paint, so the shapes are the photo's own: three arched bands above, the framed panel in the middle, three bands below.
SSD = 2.0
SW, SH = round(D_MM * SSD), round((SIDE_TOP - FEET) * SSD)
BODY = np.array([24, 27, 36], np.float32)       # the side's paint where it is flat (3/4 photos)


def side(photo, quad, flip):
    q = cv2.imread(os.path.join(SRC, "haier", photo)).astype(np.float32)[:, :, ::-1]
    dst = np.float32([[0, 0], [SW, 0], [SW, SH], [0, SH]])
    Hs = cv2.getPerspectiveTransform(np.float32(quad), dst)
    rect = cv2.warpPerspective(q, Hs, (SW, SH), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    Lr = rect.mean(2)
    detail = Lr - cv2.GaussianBlur(Lr, (0, 0), 12 * SSD)
    detail = detail + 0.6 * (detail - cv2.GaussianBlur(detail, (0, 0), 1.5 * SSD))
    _ex = np.minimum(np.arange(SW), SW - 1 - np.arange(SW))[None, :] / 8
    _ey = np.minimum(np.arange(SH), SH - 1 - np.arange(SH))[:, None] / 8
    detail *= np.minimum(1, np.minimum(_ex, _ey))
    gain = np.clip(1 + detail / 22.0, 0.45, 3.2)
    img = BODY[None, None, :] * gain[..., None]
    return img[:, ::-1] if flip else img


# u runs back -> front for the left side (seen from the left) and front -> back for the right side (seen from the right)
save(side("W020240424510858070625_1200.jpg", [[178.1, 155.1], [389.7, 101.5], [389.7, 1132.8], [178.1, 1046.9]], False), "side_l.jpg", 88)
save(side("W020240424510857794357_1200.jpg", [[852.3, 97.5], [1045.9, 152.2], [1045.9, 1098.1], [852.3, 1147.7]], False), "side_r.jpg", 88)

# ════════ the drum: the 525 mm drum's pillow wall ════════
# Haier: "Pillow shape drum". Haier's close-up of the drum shows a wall of small domed cushions with a hole at each corner;
# a strip 82.5 mm round (20 round the 1649 mm drum) by its 330 mm depth, three cushions across on a 27.5 mm pitch (pitch,
# hole size and depth ESTIMATED from the close-up).
DS = 6.0
DWm, DHm = 82.5, 330.0
dw, dh = round(DWm * DS), round(DHm * DS)
yy, xx = np.mgrid[0:dh, 0:dw].astype(np.float32)
pitch = 27.5 * DS
u = (xx % pitch) / pitch - 0.5
v = (yy % pitch) / pitch - 0.5
rr2 = np.maximum(abs(u), abs(v)) * 0.75 + np.hypot(u, v) * 0.35
cush = np.clip(np.cos(np.clip(rr2 * math.pi, 0, math.pi / 2)), 0, 1) ** 0.7
hl = np.exp(-((u + 0.12) ** 2 + (v + 0.12) ** 2) / 0.02)
drum = np.zeros((dh, dw, 3), np.float32)
drum[:] = np.array([150, 154, 158], np.float32)
drum *= (0.8 + 0.2 * cush + 0.1 * hl)[..., None]
holes = np.zeros((dh, dw), np.uint8)
for gy in np.arange(0, dh + pitch, pitch):
    for gx in np.arange(0, dw + pitch, pitch):
        cv2.circle(holes, (int(round(gx)), int(round(gy))), int(round(1.1 * DS)), 255, -1, cv2.LINE_AA)
h = cv2.GaussianBlur(holes.astype(np.float32) / 255, (0, 0), 0.7)[..., None]
drum = drum * (1 - h) + np.array([28, 30, 33], np.float32) * h
save(drum, "drum.jpg", 85)

# ════════ the back: Sangeetha's photo of this model's back (sangeetha/back.png, 1080 px) ════════
# The cabinet spans x 169-909 of it (595 mm) and y 18 (the top cover's top) to 1043 (the cabinet's foot; the feet below). Seen
# from behind, the photo's left is the machine's right. Read off it (+-5 mm): the back cover's pressed relief, the four
# transit-bolt holes (the manual's T1-T4, within 7 mm of its rear view, Fig. 2-2), the nine back-cover screws and the two on
# the top cover's flange, the water inlet (a green ring round a white centre), the drain hose (ribbed, the body's navy: from a
# white hose guide low at the machine's right, up that edge past a silver bracket and a clip, along under the top cover, round
# the inlet and down the left edge through a clip to its end at mid height), and at the foot the power cord's grommet with the
# grey cord dropping to the floor, and a second round cap beside it. The photo shows the transit-bolt holes empty; the manual
# (2.5) has the bolts in them as delivered, so the builder puts them in.
BX0, BX1, BY0, BY1 = 169.0, 909.0, 18.0, 1043.0
bx = lambda X: ((BX0 + BX1) / 2 - X) / (BX1 - BX0) * W_MM
by = lambda Y: H_MM - (Y - BY0) / (BY1 - BY0) * (H_MM - FEET)
bolts = {"T1": (245, 688), "T2": (445, 125), "T3": (835, 250), "T4": (835, 688)}
screws = [(497, 258), (342, 488), (746, 470), (342, 600), (746, 585), (342, 735), (746, 720), (482, 912), (580, 912),
          (190, 68), (885, 68)]
hose = [(195, 752), (188, 700), (186, 400), (186, 160), (195, 95), (225, 68), (400, 62), (650, 62), (730, 70), (790, 100),
        (850, 175), (888, 260), (893, 360), (893, 480), (893, 500)]
back = cv2.cvtColor(cv2.imread(os.path.join(SRC, "sangeetha", "back.png"), cv2.IMREAD_UNCHANGED), cv2.COLOR_BGRA2RGBA)
BACK_TOP = BY0 + (H_MM - SIDE_TOP) / (H_MM - FEET) * (BY1 - BY0)    # the back panel runs from the feet up to the side sheets' top
q = back[..., :3].astype(np.float32)
# the hose, its clips, the screws, the inlet and the grommets are built in 3D: their bright parts are painted out of the relief
bright = (q.mean(2) > 70).astype(np.uint8) * 255
bright = cv2.dilate(bright, np.ones((5, 5), np.uint8))
q = cv2.inpaint(q.clip(0, 255).astype(np.uint8), bright, 6, cv2.INPAINT_TELEA).astype(np.float32)
BSD = 2.0                                                           # px per mm on the back
BW, BH = round(W_MM * BSD), round((SIDE_TOP - FEET) * BSD)
Hb = cv2.getPerspectiveTransform(np.float32([[BX0, BACK_TOP], [BX1, BACK_TOP], [BX1, BY1], [BX0, BY1]]),
                                 np.float32([[0, 0], [BW, 0], [BW, BH], [0, BH]]))
rect = cv2.warpPerspective(q, Hb, (BW, BH), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
Lr = rect.mean(2)
detail = Lr - cv2.GaussianBlur(Lr, (0, 0), 14 * BSD)
gain = np.clip(1 + detail / 16.0, 0.5, 2.6)
BACK_PAINT = np.array([22, 25, 36], np.float32)                     # the back cover's navy where it is flat (the photo)
save(BACK_PAINT[None, None, :] * gain[..., None], "back.jpg", 86)

# ════════ layout.json for the builder ════════
hgt = lambda Y: H_MM - (Y - Y0) * KS * math.cos(TILT)       # a picture row on the leaning face -> mm above the floor
layout = {
    "W": W_MM, "H": H_MM, "D": D_MM, "feet": FEET, "tilt_deg": 30, "lip_top": LIP_TOP, "panel_bot": PANEL_BOT, "slant": SLANT,
    "seam": pu(SEAM_X), "panel_px": [lo_w, lo_h], "panel_slant_rows": lo_slant, "panel_px_per_mm": LO,
    "keys": [[pu(a), pu(b)] for a, b in KEYS_X], "key_y": [hgt(KEY_Y[1]), hgt(KEY_Y[0])],
    "knob": {"x": pu(DX), "y": hgt(DY)}, "knob_r": KR,
    # Haier's front photo (door open): the door's centre 469 mm up, the door 279 mm round, its glass 198 mm; the seat 272 mm,
    # the gasket's lip 193 mm; the raised navy ring round the seat 282 mm (it rises over the band's foot); +-3 mm
    "door": {"x": 0.0, "y": 469.0, "rim": 279.0, "glass": 198.0, "seat": 272.0, "gasket": 193.0, "ring": 282.0},
    "flap": {"x": 207.0, "y": 87.0, "r": 50.0},
    "feet_x": [-268.5, 266.5],
    "bolts": {k: [bx(x), by(y)] for k, (x, y) in bolts.items()},
    "screws": [[bx(x), by(y)] for (x, y) in screws],
    "inlet": [bx(848), by(113)], "inlet_r": 22 / (BX1 - BX0) * W_MM,
    "hose": [[bx(x), by(y)] for (x, y) in hose], "hose_r": 10.0,
    "hose_guide": [bx(195), by(752)], "hose_bracket": [bx(190), by(152)], "hose_clips": [[bx(195), by(450)], [bx(882), by(357)]],
    "grommet": [bx(812), by(995)], "grommet_r": 22 / (BX1 - BX0) * W_MM, "cap": [bx(878), by(995)], "cap_r": 18 / (BX1 - BX0) * W_MM,
    "side_top": SIDE_TOP,
}
with open(os.path.join(D, "layout.json"), "w") as f:
    json.dump(layout, f, indent=1)
print(json.dumps({k: layout[k] for k in ("seam", "keys", "key_y", "knob", "bolts", "inlet")}, indent=None))

# ════════ the close-up print at 12 px per mm ════════
# Cut into pieces, each cropped to its print and under 4096 px, laid 0.9 mm over the band's flat faces by the builder with
# decal_curved.mjs; the keys' faces get their own texture (keys.jpg). The pieces stop short of the raised keys.
Phi_s = P * SHADE["panel.jpg"]
inkm = np.abs(Phi_s - np.array(GLASS, np.float32) * SHADE["panel.jpg"]).max(2) > 18
HI = S
col_mm = lambda x: (x + W_MM / 2) * HI


def piece(name, x0, x1, r0, r1, pad=1.0):
    x0, x1, r0, r1 = (int(round(v)) for v in (x0, x1, r0, r1))
    m = inkm[r0:r1, x0:x1]
    ys, xs = np.where(m)
    if not len(ys):
        return None
    p = round(pad * HI)
    bx0, bx1 = max(x0, x0 + xs.min() - p), min(x1, x0 + xs.max() + 1 + p)
    by0, by1 = max(r0, r0 + ys.min() - p), min(r1, r0 + ys.max() + 1 + p)
    assert bx1 - bx0 <= 4096 and by1 - by0 <= 4096, (name, bx1 - bx0, by1 - by0)
    Image.fromarray(np.clip(Phi_s[by0:by1, bx0:bx1], 0, 255).astype(np.uint8)).save(os.path.join(D, name), quality=88, optimize=True, subsampling=0)
    print("wrote", name, bx1 - bx0, "x", by1 - by0, "px at", HI, "px/mm")
    return bx0, by0, bx1, by1


rect = lambda b: [b[0] / PW, b[1] / OUT_H, b[2] / PW, b[3] / OUT_H]
gap = 0.6 * HI
key_top, key_bot = row(KEY_Y[0]), row(KEY_Y[1])
seam_mm = pu(SEAM_X)
mid = pu(940)                      # between the window's right edge and the dial's programme names
decals_panel, decals_drawer = {}, {}
lip_end = OUT_H - 1.0 * HI
for name, x0, x1, r0, r1, into in (
        ("drawer", col_mm(-W_MM / 2 + 3), col_mm(seam_mm - 1), 0, OUT_SLANT, decals_drawer),
        ("display", col_mm(seam_mm + 1.5), col_mm(mid), 0, key_top - gap, decals_panel),
        ("under", col_mm(seam_mm + 1.5), col_mm(mid), key_bot + gap, OUT_SLANT, decals_panel),
        ("mid_lip", col_mm(seam_mm + 1.5), col_mm(mid), OUT_SLANT, lip_end, decals_panel),
        ("dial", col_mm(mid), col_mm(W_MM / 2 - 3.5), 0, OUT_SLANT, decals_panel)):
    b = piece(f"print_{name}.jpg", x0, x1, r0, r1)
    if b:
        into[name] = {"file": f"print_{name}.jpg", "rect": rect(b)}
kb = [int(round(v)) for v in (col(KEYS_X[0][0]) - HI, key_top - HI, col(KEYS_X[-1][1]) + HI, key_bot + HI)]
Image.fromarray(np.clip(Phi_s[kb[1]:kb[3], kb[0]:kb[2]], 0, 255).astype(np.uint8)).save(os.path.join(D, "keys.jpg"), quality=90, optimize=True, subsampling=0)
print("wrote keys.jpg", kb[2] - kb[0], "x", kb[3] - kb[1])
for name, obj in (("decals_panel.json", decals_panel), ("decals_drawer.json", decals_drawer), ("keys.json", {"rect": rect(kb)})):
    with open(os.path.join(D, name), "w") as f:
        json.dump(obj, f, indent=1)
# a full-resolution look at the print for checking (not used by the builder)
if os.environ.get("HW80_PREVIEW"):
    Image.fromarray(np.clip(P, 0, 255).astype(np.uint8)).save(os.environ["HW80_PREVIEW"])

# ════════ the drain hose's corrugation: one rib, repeated by the builder every 4.3 mm along the hose (the rib's pitch
# ESTIMATED; Sangeetha's back photo shows the hose ribbed and in the body's navy) ════════
rib = np.ones((16, 64, 3), np.float32) * np.array([44, 48, 62], np.float32)
rib *= (0.68 + 0.32 * (0.5 + 0.5 * np.cos(np.linspace(0, 2 * np.pi, 64, endpoint=False))) ** 1.4)[None, :, None]
Image.fromarray(rib.clip(0, 255).astype(np.uint8)).save(os.path.join(D, "hose.jpg"), quality=92)
print("wrote hose.jpg")
