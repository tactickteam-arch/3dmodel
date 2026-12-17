"""Textures for the Haier HWD120-DM14F17BKU1, F17 12 kg front-load washer dryer with the Smart Tilt Screen, Black.

usage: python3 tex_haier_hwd120f17.py <photos dir> <logos dir> <out dir>
  photos: haier_hwd120f17/f17_01.jpg  Haier India's straight-on front of this model (gallery F17_WM_FL_01, 1000 x 1000)
          haier_hwd120f17/f17_09.jpg  Haier's straight-on close-up of its top band (drawer, screen, power key; 1.561 px/mm)
          haier_hwd120f17/f17_11.jpg  Haier's photo of the drawer pulled out (the Auto Dose tray)
          haier_hwd120f17/f17_12.jpg  Haier's straight-on photo of its right side (0.899 px/mm)
          haier_hwd120f17/f17_13.jpg  Haier's straight-on photo of its back
  logos:  haier.png
  writes <out dir>/haier_hwd120f17/*.jpg, *.png and layout.json (every position the builder needs, in metres)

Scale. Haier India publishes 595 x 610 x 850 mm (W x D x H, "595*610*850") for this model. In the front photo the cabinet
spans columns 185-802 (618 px: 1.0387 px/mm across) and rows 62-937 (875 px: 1.029 px/mm down, the floor at row 937); in the
band close-up the cabinet spans columns 35-964 (929 px, 1.561 px/mm) with its top at row 293. In the side photo the
cabinet is 764 px tall (0.899 px/mm); the front face (column 203) to the back cover (column 748) is 545 px, 606 mm, which
is Haier's 610 mm: the top cover's lip reaches 31 mm further back (to column 776) over the drain hose, and the door's glass
stands 18 mm in front (column 186). Positions measured on the photos are ESTIMATED to +-2 mm.

Text. Every word and icon is set again sharp: the Haier wordmark from logos/haier.png, the power key's icon drawn as a
stroke, the screen's words ("Favorite", "Dry", "| Wash", the four programme tiles' names, times and "Min") in Avenir Next,
fitted to the ink boxes they have in the close-up (f17_09); its back arrow, stars and play marks as strokes; the tiles'
pictures stay the photo's (they are pictures on the colour screen), enlarged, with their words painted out and set again.
The seven status icons at the screen's top right are 5 px tall in every photo and can't be read: they stay the photo's,
enlarged (noted). The plate under the screen ("FRESH AIR SYSTEM") is set again in Avenir Next Condensed. The tray's lids
("FABRIC SOFTENER Auto Dose", "LIQUID DETERGENT Auto Dose", the flower and bottle icons) are drawn from the drawer photo;
the blue cap's ring print can't be read and is left plain (noted).
"""
import json
import math
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

PHOTOS, LOGOS, OUT = sys.argv[1:4]
SRC = os.path.join(PHOTOS, "haier_hwd120f17")
D = os.path.join(OUT, "haier_hwd120f17")
os.makedirs(D, exist_ok=True)
rng = np.random.default_rng(17120)
AVENIR = "/System/Library/Fonts/Avenir Next.ttc"
AVENIR_C = "/System/Library/Fonts/Avenir Next Condensed.ttc"
ARIAL = "/System/Library/Fonts/Supplemental/Arial.ttf"
ARIAL_B = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"

W_MM, H_MM, D_MM = 595.0, 850.0, 610.0         # Haier India: "595*610*850" (W x D x H)

# ── the photos' scales ──
FX0, FKX, FYB, FKY = 493.5, 618 / 595.0, 937.0, 875 / 850.0   # f17_01: centre column, px/mm across; floor row, px/mm down
PX0, PK, PY0 = 499.5, 929 / 595.0, 293.0                        # f17_09: centre column, px/mm; the top's row (850 mm)
SX0, SK, SY0 = 203.0, 764 / 850.0, 135.0                        # f17_12: the front face's column, px/mm; the top's row
BX0, BK, BYB = 486.0, 1.013, 934.0                              # f17_13: centre column, px/mm; the floor's row


def fX(px): return (px - FX0) / FKX
def fY(py): return (FYB - py) / FKY
def pX(px): return (px - PX0) / PK
def pY(py): return H_MM - (py - PY0) / PK


# ── the layout, mm (ESTIMATED: measured on Haier's photos as above) ──
FEET = (FYB - 923.5) / FKY             # 13.1: the cabinet's front bottom edge is row 923.5 in the front photo
SIDE_BOT = H_MM - (879 - SY0) / SK     # 22.4: the side and back covers stop at row 879 of the side photo (the base shows under them)
TOP_BOT = H_MM - (161 - SY0) / SK      # 821.1: the top cover's side, rows 135-161 of the side photo
FRAME_D = (255 - SX0) / SK             # 57.8: the front frame's side return (the band's side above it), columns 203-255
TOP_Z0 = (262 - SX0) / SK              # 65.6: where the top cover starts behind the front face
LIP = (776 - 748) / SK                 # 31.1: the top cover's lip behind the back cover
MAIN_TOP = pY(473)                     # 734.7: the main front's top edge (its lit rim, rows 473-475 of the close-up)
FACE_BOT, FACE_TOP = pY(467.5), pY(306.5)   # 738.2-841.3: the band's faces (drawer, right panel)
BAR_BOT = pY(303.5)                    # 843.3: the gold bar along the top, 843-850 (rows 293-303.5)
DRAWER = (pX(47), pX(344.5))           # the drawer's face, -289.9 to -99.3
SCREEN = (pX(346.5), pX(688.5), pY(456.5), FACE_TOP)   # the screen's face, -98.0 to 121.1 across, 745.3-841.3 up
RIGHT = (pX(689.5), pX(952.5))         # the right panel, 121.7 to 290.2
PLATE = (pX(346.5), pX(688.5), pY(472), pY(460.3))   # the plate under the screen (FRESH AIR SYSTEM and the vent slits), 735.3-742.8
EDGE = 3.5                             # the bright folded edge down each side of the front (columns 35-43 of the close-up)
WF = W_MM - 2 * EDGE - 0.4             # the main front between the edges, 587.6 mm
DOOR = dict(x=fX(494.0), y=fY(474.5))  # the door's centre (front photo: its rim 216-772 across, 196-753 down)
RIM_R = 278.25 / ((FKX + FKY) / 2)     # 269.1: the rim's outer edge (the photo's pixels are square: 556 px both ways)
RIM_IN = 268.5 / ((FKX + FKY) / 2)     # 259.7: the rim's inner edge, where the black ring starts
SEAT_R = 286.0 / ((FKX + FKY) / 2)     # 276.6: the dark groove round the door, the seat's outer edge
FLAP = dict(x=fX(717.5), y=fY(852.5), r=61.5 / ((FKX + FKY) / 2))   # the round pump-filter cover, bottom right
FLAP_DOT = dict(x=fX(717), y=fY(807))  # its small grip mark near the top
FEET_X = (-fX(770.0), fX(770.0))       # the front feet's centres (the right one measured, the left mirrored)
LOGO = (pX(152), pY(400), pX(239), pY(373))      # the Haier mark on the drawer: x0, y0, x1, y1 (55.7 x 17.3 mm)
POWER = (pX(799.9), pY(389), pX(813.4), pY(373.1))   # the power key's icon
VENT = dict(z=(230 - SX0) / SK, y=H_MM - (176 - SY0) / SK, r=12 / SK)   # the round grille on the band's right side
BODY = np.array([58, 62, 69], np.float32)          # the cabinet's dark grey (front photo where it is evenly lit, mid height)
SIDE_BODY = np.array([40, 43, 49], np.float32)
SHADE = {"front.jpg": 0.8, "side.jpg": 1.0, "back.jpg": 1.0, "drum.jpg": 0.6, "screen.jpg": 1.0}

# the back (seen from behind, the photo's left is the machine's right: x = -(px - BX0) / BK)
def bX(px): return -(px - BX0) / BK
def bY(py): return (BYB - py) / BK


HOSE_PX = [(262, 870), (250, 840), (225, 790), (212, 700), (208, 600), (207, 450), (207, 300), (210, 200), (222, 150),
           (250, 122), (300, 113), (400, 112), (500, 110), (600, 107), (683, 123), (733, 153), (767, 190), (778, 240),
           (778, 400), (778, 598)]        # the drain hose's centre line, traced on the back photo (+-3 px)


def save(img, name, q=88):
    if name in SHADE:                  # lit by the viewer's light, a texture renders about a quarter brighter than its pixels
        img = Image.fromarray((np.asarray(img.convert("RGB")).astype(np.float32) * SHADE[name]).clip(0, 255).astype(np.uint8))
    p = os.path.join(D, name)
    img.convert("RGB").save(p, quality=q, optimize=True, subsampling=0)
    print("wrote", p, img.size)


def flatten(a, use=None, keep=0.7, order=2):
    """Divide out a smooth fit of log luminance (the studio light), keep `keep` of the relief; returns the factor map."""
    h, w = a.shape[:2]
    lum = a.mean(2)
    yy, xx = np.mgrid[0:h, 0:w]
    x, y = xx / w - 0.5, yy / h - 0.5
    cols = [np.ones_like(x), x, y, x * x, y * y, x * y]
    if order == 3:
        cols += [y ** 3, x * y * y]
    A = np.stack(cols, -1).reshape(-1, len(cols))
    u = np.ones(h * w, bool) if use is None else use.reshape(-1)
    cf, *_ = np.linalg.lstsq(A[u], np.log(np.maximum(lum, 1)).reshape(-1)[u], rcond=None)
    n = lum / np.exp(A @ cf).reshape(h, w)
    n = 1 + (n / np.median(n.reshape(-1)[u]) - 1) * keep
    return np.clip(n, 0.3, 2.0)


def front():
    """The main front between the two bright folded edges, 587.6 x 722 mm (13-735 mm up), 2 px per mm: the photo's own paint with its studio light evened out (the
    photo is lit from above: the top reads 3x brighter than the foot), tinted to the cabinet's colour, the door and its seat
    filled in from round about (the builder cuts the seat and models the door), the pump-filter cover's outline and grip
    mark kept."""
    ph = np.asarray(Image.open(os.path.join(SRC, "f17_01.jpg")).convert("RGB")).astype(np.float32)
    k = 2.0
    w, h = round(WF * k), round((MAIN_TOP - FEET) * k)
    xs = FX0 + (np.arange(w) / k + 0.25 - WF / 2) * FKX
    ys = FYB - (MAIN_TOP - np.arange(h) / k - 0.25) * FKY
    mx, my = np.meshgrid(xs.astype(np.float32), ys.astype(np.float32))
    a = cv2.remap(ph, mx, my, cv2.INTER_LINEAR)
    yy, xx = np.mgrid[0:h, 0:w]
    Xmm, Ymm = xx / k - WF / 2, MAIN_TOP - yy / k
    r = np.hypot(Xmm - DOOR["x"], Ymm - DOOR["y"])
    rf = np.hypot(Xmm - FLAP["x"], Ymm - FLAP["y"])
    use = (r > SEAT_R + 10) & (rf > FLAP["r"] + 5) & (yy > 8) & (yy < h - 4) & (xx > 14) & (xx < w - 14)
    n = flatten(a, use, 0.6, 3)
    a = n[..., None] * BODY
    # the door and its seat are filled in from the paint just outside the seat, at the same angle, fading to the median
    R0 = SEAT_R + 8
    ang = np.arctan2(Ymm - DOOR["y"], Xmm - DOOR["x"])
    ts = np.linspace(-np.pi, np.pi, 721)
    sx = (DOOR["x"] + R0 * np.cos(ts) + WF / 2) * k
    sy = (MAIN_TOP - (DOOR["y"] + R0 * np.sin(ts))) * k
    ok = (sx >= 0) & (sx < w) & (sy >= 8) & (sy < h)
    ring = np.zeros((len(ts), 3), np.float32)
    ring[ok] = a[sy[ok].astype(int), sx[ok].astype(int)]
    med = np.median(a.reshape(-1, 3), 0)
    iok = np.where(ok)[0]
    for c in range(3):
        ring[~ok, c] = np.interp(np.where(~ok)[0], np.r_[iok - 721, iok, iok + 721], np.tile(ring[iok, c], 3))
    ker = np.exp(-np.linspace(-3, 3, 61) ** 2)
    ker /= ker.sum()
    ring = np.stack([np.convolve(np.r_[ring[-30:, c], ring[:, c], ring[:30, c]], ker, "same")[30:-30] for c in range(3)], 1)
    idx = np.clip(np.round((ang + np.pi) / (2 * np.pi) * 720).astype(int), 0, 720)
    t = np.clip(r / R0, 0, 1)[..., None] ** 2
    fill = ring[idx] * t + med * (1 - t) + rng.normal(0, 0.8, (h, w))[..., None]
    hole = cv2.GaussianBlur((r < SEAT_R + 5).astype(np.float32), (0, 0), 1.5)[..., None]
    a = cv2.GaussianBlur(a, (0, 0), 0.7) * (1 - hole) + fill * hole
    a[:5] = a[5:6]                        # the top edge's highlight belongs to the 3D edge
    a[:, :6] = a[:, 6:7]; a[:, -6:] = a[:, -7:-6]      # the photo's edge highlights belong to the modelled folded edges
    save(Image.fromarray(a.clip(0, 255).astype(np.uint8)), "front.jpg", 88)


def side():
    """The side, as Haier's straight-on photo of the right side shows it, 1.5 px per mm: from the front face (column 203) to
    the back cover (column 748), from under the top cover (821 mm) down to the cover's lower edge (22 mm). The front frame's
    return (the first 58 mm) and the side cover's pressed relief (the waves and the big rounded panel) keep their light and
    shade at 85%, the studio light evened out; tinted to the cabinet's dark grey. The round grille on the band's side (right
    side only: Haier's 3/4 photo of the left side shows none) is painted out here and laid on as its own decal. The left
    side is the same pressing, mirrored (Haier's 3/4 photo of the left side shows the same relief)."""
    ph = np.asarray(Image.open(os.path.join(SRC, "f17_12.jpg")).convert("RGB")).astype(np.float32)
    k = 1.5
    w, h = round(D_MM * k), round((TOP_BOT - SIDE_BOT) * k)
    xs = SX0 + (np.arange(w) / k + 0.33) * (545 / D_MM)
    ys = SY0 + (H_MM - TOP_BOT + np.arange(h) / k + 0.33) * SK
    mx, my = np.meshgrid(xs.astype(np.float32), ys.astype(np.float32))
    a = cv2.remap(ph, mx, my, cv2.INTER_AREA if False else cv2.INTER_LINEAR)
    # the grille: inpaint its disc
    vz, vy = VENT["z"] * k, (TOP_BOT - VENT["y"]) * k
    m = np.zeros((h, w), np.uint8)
    cv2.circle(m, (round(vz), round(vy)), round((VENT["r"] + 3) * k), 255, -1)
    a = cv2.inpaint(a.clip(0, 255).astype(np.uint8), m, 5, cv2.INPAINT_TELEA).astype(np.float32)
    n = flatten(a, None, 0.85, 2)
    n = cv2.GaussianBlur(n, (0, 0), 0.6)
    out = np.clip(n[..., None] * SIDE_BODY, 0, 255)
    save(Image.fromarray(out.astype(np.uint8)), "side.jpg", 88)
    # the grille itself, from the photo, 6x, as a round decal (its holes are 1-2 px in the photo: the pattern is the photo's)
    s = 6
    r = VENT["r"] + 2
    cx, cy = SX0 + VENT["z"] * (545 / D_MM), SY0 + (H_MM - VENT["y"]) * SK
    gx = cx + (np.arange(round(2 * r * s)) / s - r) * SK
    gy = cy + (np.arange(round(2 * r * s)) / s - r) * SK
    mx, my = np.meshgrid(gx.astype(np.float32), gy.astype(np.float32))
    g = cv2.remap(ph, mx, my, cv2.INTER_CUBIC)
    gl = g.mean(2)
    gn = gl / np.median(gl)
    g = np.clip(gn[..., None] * SIDE_BODY, 0, 255)
    save(Image.fromarray(g.astype(np.uint8)), "vent.jpg", 90)


def back():
    """The back cover, 595 x 799 mm (22-821 mm up), 1.5 px per mm, from Haier's straight-on back photo: its pressed relief,
    the bolt holes, screws and labels as the photo has them; the drain hose painted out (it is modelled in 3D along the same
    path). Seen from behind, the photo's left is the machine's right: the builder lays it on so."""
    ph = np.asarray(Image.open(os.path.join(SRC, "f17_13.jpg")).convert("RGB")).astype(np.float32)
    m = np.zeros(ph.shape[:2], np.uint8)
    cv2.polylines(m, [np.array(HOSE_PX, np.int32)], False, 255, 26, cv2.LINE_AA)
    cv2.circle(m, HOSE_PX[0], 33, 255, -1)          # its grommet ring (modelled)
    for c in ((672, 158, 18), (210, 870, 17), (710, 868, 19), (760, 868, 17), (284, 168, 15)):   # fittings modelled in 3D
        cv2.circle(m, c[:2], c[2], 255, -1)
    cv2.rectangle(m, (180, 183), (240, 200), 255, -1)   # the hose's bracket
    ph = cv2.inpaint(ph.clip(0, 255).astype(np.uint8), m, 7, cv2.INPAINT_TELEA).astype(np.float32)
    k = 1.5
    w, h = round(W_MM * k), round((TOP_BOT - SIDE_BOT) * k)
    xs = BX0 + (W_MM / 2 - np.arange(w) / k - 0.33) * BK
    ys = BYB - (TOP_BOT - np.arange(h) / k - 0.33) * BK
    mx, my = np.meshgrid(xs.astype(np.float32), ys.astype(np.float32))
    a = cv2.remap(ph, mx, my, cv2.INTER_LINEAR)
    n = flatten(a, None, 0.9, 2)
    out = np.clip(n[..., None] * np.array([36, 38, 43], np.float32), 0, 255)
    save(Image.fromarray(out.astype(np.uint8)), "back.jpg", 86)


def drum():
    """The drum wall, front (top of the image) to back, one 96 mm strip of its circumference (tiled round it): a band of
    raised square pillows behind the front lip ("Drum Type: Pillow shaped", Haier), a double rib, staggered rows of round
    holes, then plain polished steel. 4 px per mm, 96 x 330 mm; pitches ESTIMATED from Haier's open-door photos."""
    k = 4.0
    w, h = round(96 * k), round(330 * k)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    ymm, xmm = yy / k, xx / k
    base = 150 + 22 * np.cos(xmm / 96 * 2 * np.pi) + cv2.GaussianBlur(rng.normal(0, 14, (h, w)).astype(np.float32), (0, 0), sigmaX=0.6, sigmaY=30)
    a = base.copy()
    P = 9.0
    u, v = (xmm % P) / P - 0.5, ((ymm - 18) % P) / P - 0.5
    sq = (np.maximum(abs(u), abs(v)) < 0.39)
    edge = np.clip((0.39 - np.maximum(abs(u), abs(v))) * 30, 0, 1)
    lit = np.where(abs(u) > abs(v), np.sign(-u), np.sign(-v))
    zone = (ymm > 18) & (ymm < 110)
    a = np.where(zone, np.where(sq, a * (1.05 + 0.18 * lit * (1 - edge)), a * 0.62), a)
    for c in (115.0, 122.5):
        d = abs(ymm - c)
        a = np.where(d < 2.6, a * (1.25 - 0.35 * (d / 2.6) ** 2), a)
    img = np.repeat(a[..., None], 3, 2) * np.array([1.0, 1.01, 1.03])
    im = Image.fromarray(img.clip(0, 255).astype(np.uint8))
    dr = ImageDraw.Draw(im)
    rr, pitch = 2.25 * k, 9.5 * k
    for i, y in enumerate(np.arange(135 * k, 250 * k, pitch * 0.866)):
        off = (pitch / 2) if i % 2 else 0
        for x in np.arange(off - pitch, w + pitch, pitch):
            dr.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(20, 21, 23))
            dr.arc([x - rr - 1, y - rr - 1, x + rr + 1, y + rr + 1], 200, 340, fill=(205, 207, 210), width=2)
    save(im, "drum.jpg", 86)


# ── sharp print ──
def crop_ink(a, thr=0.3):
    ys, xs = np.where(a > thr)
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def font(path, px, index=0):
    return ImageFont.truetype(path, max(4, round(px)), index=index)


def blend(canvas, m, X, Y, colour):
    h, w = m.shape
    xa, ya, xb, yb = max(0, X), max(0, Y), min(canvas.shape[1], X + w), min(canvas.shape[0], Y + h)
    if xb <= xa or yb <= ya:
        return
    al = np.clip(m[ya - Y:yb - Y, xa - X:xb - X], 0, 1)[..., None]
    canvas[ya:yb, xa:xb] = canvas[ya:yb, xa:xb] * (1 - al) + np.array(colour, np.float32) * al


def set_text(canvas, s, X0, X1, Ytop, Ybase, colour, path=AVENIR, index=0, ref="H", stretch=True):
    """Set s so the top of `ref` (a capital, or a digit) sits on row Ytop and the baseline on Ybase (texture px); its ink
    spans X0 to X1 when stretch, else it keeps its own width from X0 (letter shapes never squeezed more than 6%)."""
    big = 300
    f = ImageFont.truetype(path, big, index=index)
    hb = f.getbbox(ref)
    im = Image.new("L", (int(f.getlength(s) + big), int(big * 1.7)), 0)
    ImageDraw.Draw(im).text((big * 0.25, 0), s, font=f, fill=255)
    m = np.asarray(im).astype(np.float32) / 255
    cols = np.where(m.max(0) > 0.3)[0]
    m = m[:, cols.min():cols.max() + 1]
    k = (Ybase - Ytop) / (hb[3] - hb[1])
    nat = m.shape[1] * k
    wid = X1 - X0 if stretch else nat
    if stretch and not (0.94 <= wid / nat <= 1.06):
        wid = nat * min(1.06, max(0.94, wid / nat))
        X0 = (X0 + X1) / 2 - wid / 2
    mm = cv2.resize(m, (max(1, round(wid)), max(1, round(m.shape[0] * k))), interpolation=cv2.INTER_AREA)
    blend(canvas, mm, round(X0), round(Ytop - hb[1] * k), colour)
    return X0 + wid


def stroke(canvas, pts, w, colour, closed=False):
    q = np.array(pts) * 8
    m = np.zeros(canvas.shape[:2], np.uint8)
    cv2.polylines(m, [np.round(q).astype(np.int32)], closed, 255, max(1, round(w)), cv2.LINE_AA, shift=3)
    blend(canvas, m.astype(np.float32) / 255, 0, 0, colour)


def fillpoly(canvas, pts, colour):
    q = np.array(pts) * 8
    m = np.zeros(canvas.shape[:2], np.uint8)
    cv2.fillPoly(m, [np.round(q).astype(np.int32)], 255, cv2.LINE_AA, shift=3)
    blend(canvas, m.astype(np.float32) / 255, 0, 0, colour)


def star(cx, cy, r):
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.45
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return pts


S = 12.0                                  # px per mm for the print


def screen():
    """The screen's face, 219.1 x 96.0 mm at 12 px per mm: black glass (the studio's big reflection taken out), the UI as the
    close-up shows it, set again."""
    ph = np.asarray(Image.open(os.path.join(SRC, "f17_09.jpg")).convert("RGB")).astype(np.float32)
    x0, x1, y0, y1 = SCREEN
    w, h = round((x1 - x0) * S), round((y1 - y0) * S)
    a = np.ones((h, w, 3), np.float32) * np.array([10, 10, 12], np.float32)
    X = lambda px: (pX(px) - x0) * S          # photo column -> texture px
    Y = lambda py: (y1 - pY(py)) * S          # photo row -> texture px
    # the four programme tiles: the photo's pictures, words painted out, 7.7x, sharpened a little
    tiles = [(408.8, 464.1), (465.9, 520.9), (522.6, 577.6), (579.4, 635.6)]
    ty0, ty1 = 347.1, 414.7
    for tx0, tx1 in tiles:
        X0, X1, Y0, Y1 = round(X(tx0)), round(X(tx1)), round(Y(ty0)), round(Y(ty1))
        src = ph[int(ty0):int(math.ceil(ty1)), int(tx0):int(math.ceil(tx1))]
        lum = src.mean(2)
        med = cv2.medianBlur(lum.astype(np.uint8), 7).astype(np.float32)
        txt = (((lum - med) > 22) | (lum > 200)).astype(np.uint8) * 255
        txt[:2] = 0
        txt = cv2.dilate(txt, np.ones((3, 3), np.uint8))
        src = cv2.inpaint(src.clip(0, 255).astype(np.uint8), txt, 3, cv2.INPAINT_TELEA).astype(np.float32)
        tile = cv2.resize(src, (X1 - X0, Y1 - Y0), interpolation=cv2.INTER_CUBIC)
        blur = cv2.GaussianBlur(tile, (0, 0), 6)
        tile = np.clip(tile + (tile - blur) * 0.4, 0, 255)
        a[Y0:Y1, X0:X1] = tile
    # the words, fitted to their ink boxes in the photo (a box is x0, x1, cap top, baseline)
    WHITE, GREY, ORANGE = (238, 238, 240), (176, 176, 180), (226, 160, 92)
    set_text(a, "Favorite", X(476.6), X(508.9), Y(333.1), Y(340.4), WHITE, AVENIR, 7, "F")
    set_text(a, "Dry", X(385.8), X(396.9), Y(363.9), Y(370.6), GREY, AVENIR, 7, "D")
    # "| Wash": the bar, then the word
    bx = X(377.6)
    a[round(Y(382.6)):round(Y(391.0)), round(bx):round(bx + 0.35 * S)] = ORANGE
    set_text(a, "Wash", X(380.2), X(402.4), Y(383.0), Y(390.4), ORANGE, AVENIR, 5, "W")
    titles = [("Silk", 414.6, 366.1, 373.9), ("Heavy", 528.0, 366.3, 374.0), ("Sport", 584.4, 366.1, 373.9)]
    for t, px0, top, base in titles:
        set_text(a, t, X(px0), 0, Y(top), Y(base), WHITE, AVENIR, 7, "H", stretch=False)
    set_text(a, "Luxurious", X(471.2), 0, Y(361.2), Y(366.6), WHITE, AVENIR, 7, "L", stretch=False)
    set_text(a, "Care", X(471.0), 0, Y(369.0), Y(374.4), WHITE, AVENIR, 7, "C", stretch=False)
    for num, px0, tx1 in (("35", 414.1, 464.1), ("56", 470.8, 520.9), ("106", 528.8, 577.6), ("60", 583.2, 635.6)):
        end = set_text(a, num, X(px0), 0, Y(376.6), Y(386.6), WHITE, AVENIR, 5, "0", stretch=False)
        set_text(a, "Min", end + 0.5 * S, 0, Y(379.2), Y(382.9), (214, 214, 218), AVENIR, 7, "M", stretch=False)
    # the stars: the first filled, the others outlined
    for i, (sx0, sx1) in enumerate(((413.4, 419.6), (469.4, 477.1), (525.6, 533.6), (582.5, 590.1))):
        cx, cy, r = X((sx0 + sx1) / 2), Y(354.6), 3.4 * S / PK * 1.0
        r = (sx1 - sx0) / 2 / PK * S * (1.0 if i == 0 else 0.86)
        if i == 0:
            fillpoly(a, star(cx, cy, r), WHITE)
        else:
            stroke(a, star(cx, cy, r), 0.16 * S, (200, 200, 204), True)
    # the play marks: outlined triangles pointing right, at each tile's middle
    for tx0, tx1 in tiles:
        cx, cy = X((tx0 + tx1) / 2), Y(404.8)
        hw, hh = 2.2 * S, 3.4 * S
        stroke(a, [(cx - hw, cy - hh), (cx + hw, cy), (cx - hw, cy + hh)], 0.2 * S, WHITE, True)
    # the back arrow
    ax0, ax1, ay = X(379.2), X(385.6), Y(334.6)
    hh = (Y(338.2) - Y(331.0)) / 2
    stroke(a, [(ax1, ay), (ax0, ay)], 0.18 * S, (210, 210, 214))
    stroke(a, [(ax0 + hh, ay - hh), (ax0, ay), (ax0 + hh, ay + hh)], 0.18 * S, (210, 210, 214))
    # the status icons: the photo's (5 px tall, unreadable), enlarged on black
    ix0, ix1, iy0, iy1 = 559.5, 614.0, 330.5, 339.5
    src = ph[int(iy0):int(math.ceil(iy1)), int(ix0):int(math.ceil(ix1))].mean(2)
    X0, X1, Y0, Y1 = round(X(ix0)), round(X(ix1)), round(Y(iy0)), round(Y(iy1))
    big = cv2.resize(src, (X1 - X0, Y1 - Y0), interpolation=cv2.INTER_CUBIC)
    bg = np.percentile(big, 30)
    al = np.clip((big - bg) / max(1, big.max() - bg), 0, 1)
    blend(a, al, X0, Y0, (205, 205, 210))
    save(Image.fromarray(a.clip(0, 255).astype(np.uint8)), "screen.jpg", 90)


def plate():
    """The plate under the screen, 219.1 x 7.5 mm (735.3-742.8 mm up) at 12 px per mm: the dark vent strip with its slits
    (photo columns 493-542) over the silver plate with FRESH AIR SYSTEM in dark print (columns 470-565)."""
    x0, x1, y0, y1 = PLATE
    w, h = round((x1 - x0) * S), round((y1 - y0) * S)
    X = lambda px: (pX(px) - x0) * S
    Y = lambda py: (y1 - pY(py)) * S
    a = np.zeros((h, w, 3), np.float32)
    ys = Y(464.7)
    a[:round(ys)] = [22, 23, 25]
    a[round(ys):] = np.linspace(176, 150, h - round(ys))[:, None, None] * np.array([1.0, 1.01, 1.03])
    a[round(ys):] += rng.normal(0, 2.0, (h - round(ys), w))[..., None]
    for xs in np.arange(X(493.5), X(542.0), 1.25 * S):          # the slits
        a[round(Y(460.9)):round(Y(464.2)), round(xs):round(xs + 0.55 * S)] = [70, 72, 76]
    set_text(a, "FRESH AIR SYSTEM", X(470.0), X(565.0), Y(465.6), Y(471.2), (58, 60, 64), AVENIR_C, 7, "H")
    save(Image.fromarray(a.clip(0, 255).astype(np.uint8)), "plate.jpg", 90)


def decal_png(mask, colour, name, pad=6):
    m = np.pad(mask, pad)
    rgba = np.zeros(m.shape + (4,), np.uint8)
    rgba[..., :3] = colour
    rgba[..., 3] = (m * 255).clip(0, 255).astype(np.uint8)
    Image.fromarray(rgba, "RGBA").save(os.path.join(D, name), optimize=True)
    print("wrote", name, rgba.shape[1::-1])
    return pad


def logo():
    """The Haier mark on the drawer's face, white, fitted to its 55.7 x 17.3 mm ink box, 12 px per mm."""
    lg = crop_ink(np.asarray(Image.open(os.path.join(LOGOS, "haier.png")).getchannel("A")).astype(np.float32) / 255)
    x0, y0, x1, y1 = LOGO
    m = cv2.resize(lg, (round((x1 - x0) * S), round((y1 - y0) * S)), interpolation=cv2.INTER_AREA)
    return decal_png(m, (236, 236, 238), "logo.png")


def power():
    """The power key's icon: a ring open at the top and a bar through the gap, 13.5 x 15.9 photo px (8.6 x 10.2 mm)."""
    x0, y0, x1, y1 = POWER
    w, h = round((x1 - x0) * S), round((y1 - y0) * S)
    c = np.zeros((h, w, 3), np.float32)
    r = w / 2 - 0.5 * S
    cx, cy = w / 2, h - r - 0.45 * S
    m = np.zeros((h * 8, w * 8), np.uint8)
    cv2.ellipse(m, (round(cx * 8), round(cy * 8)), (round(r * 8), round(r * 8)), -90, 40, 320, 255, round(0.7 * S * 8), cv2.LINE_AA)
    cv2.line(m, (round(cx * 8), round(0.35 * S * 8)), (round(cx * 8), round(cy * 8)), 255, round(0.7 * S * 8), cv2.LINE_AA)
    m = cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    return decal_png(m, (200, 202, 206), "power.png")


def tray():
    """The tops of the two Auto Dose tanks, side by side, each 86 x 118 mm, 10 px per mm (drawer photo f17_11): the fabric
    softener's at the left (a six-petal flower, FABRIC / SOFTENER / Auto Dose), the liquid detergent's at the right (a
    bottle, LIQUID / DETERGENT / Auto Dose), grey print on white. The image's top is the back of the tray."""
    k = 10.0
    lw, lh = 86.0, 118.0
    w, h = round(2 * lw * k), round(lh * k)
    a = np.ones((h, w, 3), np.float32) * np.array([243, 244, 245], np.float32)
    a -= np.linspace(0, 10, h)[::-1][:, None, None]
    INK, SOFT = (118, 120, 124), (140, 142, 146)
    for i, (l1, l2) in enumerate((("FABRIC", "SOFTENER"), ("LIQUID", "DETERGENT"))):
        ox = i * lw * k
        a[:, round(ox + lw * k) - 2:round(ox + lw * k) + 2] = [214, 216, 219] if i == 0 else a[:, round(ox + lw * k) - 2:round(ox + lw * k) + 2]
        cx = ox + lw * k / 2
        # the icon, 20 mm tall, centred 36 mm from the back
        icy, ir = 36 * k, 10 * k
        if i == 0:
            for p in range(6):
                ang = p * math.pi / 3 + math.pi / 6
                px, py = cx + 0.45 * ir * math.cos(ang), icy + 0.45 * ir * math.sin(ang)
                m = np.zeros((h * 4, w * 4), np.uint8)
                cv2.ellipse(m, (round(px * 4), round(py * 4)), (round(0.55 * ir * 4), round(0.36 * ir * 4)), math.degrees(ang), 0, 360, 255, round(0.07 * ir * 4), cv2.LINE_AA)
                blend(a, cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255, 0, 0, SOFT)
            m = np.zeros((h * 4, w * 4), np.uint8)
            cv2.circle(m, (round(cx * 4), round(icy * 4)), round(0.16 * ir * 4), 255, round(0.07 * ir * 4), cv2.LINE_AA)
            blend(a, cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255, 0, 0, SOFT)
        else:
            bw, bh = 0.75 * ir, 1.0 * ir
            pts = [(cx - bw, icy + bh), (cx - bw, icy - 0.2 * bh), (cx - 0.35 * bw, icy - 0.55 * bh), (cx - 0.35 * bw, icy - 0.75 * bh),
                   (cx + 0.35 * bw, icy - 0.75 * bh), (cx + 0.35 * bw, icy - 0.55 * bh), (cx + bw, icy - 0.2 * bh), (cx + bw, icy + bh)]
            stroke(a, pts, 0.7 * k, SOFT, True)
            stroke(a, [(cx - 0.42 * bw, icy - 0.75 * bh), (cx - 0.42 * bw, icy - 1.0 * bh), (cx + 0.42 * bw, icy - 1.0 * bh), (cx + 0.42 * bw, icy - 0.75 * bh)], 0.7 * k, SOFT)
            stroke(a, [(cx + 0.15 * bw, icy + 0.1 * bh), (cx + 0.15 * bw, icy + 0.6 * bh), (cx + 0.6 * bw, icy + 0.6 * bh), (cx + 0.6 * bw, icy + 0.1 * bh)], 0.6 * k, SOFT, True)
        # the words: capitals 4.2 mm, "Auto Dose" 3 mm
        for j, t in enumerate((l1, l2)):
            f = ImageFont.truetype(ARIAL, 300)
            hb = f.getbbox("H")
            wid = f.getlength(t) / (hb[3] - hb[1]) * 4.2 * k
            top = (55 + j * 6.0) * k
            set_text(a, t, cx - wid / 2, cx + wid / 2, top, top + 4.2 * k, INK, ARIAL, 0, "H", stretch=False)
        f = ImageFont.truetype(ARIAL, 300)
        hb = f.getbbox("A")
        wid = f.getlength("Auto Dose") / (hb[3] - hb[1]) * 3.0 * k
        set_text(a, "Auto Dose", cx - wid / 2, 0, 68.5 * k, 71.5 * k, SOFT, ARIAL, 0, "A", stretch=False)
    save(Image.fromarray(a.clip(0, 255).astype(np.uint8)), "tray.jpg", 88)


def hose():
    """The drain hose's ribs along its length: one rib per image width (4.3 mm, as Haier's back photo shows them), grey."""
    x = np.arange(64)
    rib = 0.78 + 0.22 * np.cos(x / 64 * 2 * np.pi)
    a = np.ones((16, 64, 3), np.float32) * rib[None, :, None] * np.array([104, 107, 112], np.float32)
    save(Image.fromarray(a.clip(0, 255).astype(np.uint8)), "hose.jpg", 90)


front()
hose()
side()
back()
drum()
screen()
plate()
logo()
power()
tray()

m = lambda v: round(v / 1000, 5)
layout = {
    "feet": m(FEET), "side_bot": m(SIDE_BOT), "top_bot": m(TOP_BOT), "frame_d": m(FRAME_D), "top_z0": m(TOP_Z0), "lip": m(LIP),
    "main_top": m(MAIN_TOP), "face_bot": m(FACE_BOT), "face_top": m(FACE_TOP), "bar_bot": m(BAR_BOT),
    "drawer": [m(v) for v in DRAWER], "screen": [m(v) for v in SCREEN], "right": [m(v) for v in RIGHT],
    "plate": [m(v) for v in PLATE], "edge": m(EDGE), "wf": m(WF),
    "door": {"x": m(DOOR["x"]), "y": m(DOOR["y"]), "rim": m(RIM_R), "rim_in": m(RIM_IN), "seat": m(SEAT_R)},
    "flap": {"x": m(FLAP["x"]), "y": m(FLAP["y"]), "r": m(FLAP["r"])}, "flap_dot": [m(FLAP_DOT["x"]), m(FLAP_DOT["y"])],
    "feet_x": [m(v) for v in FEET_X], "logo": [m(v) for v in LOGO], "power": [m(v) for v in POWER],
    "vent": {"z": m(VENT["z"]), "y": m(VENT["y"]), "r": m(VENT["r"])},
    "hose": [[m(bX(x)), m(bY(y))] for x, y in HOSE_PX],
    "inlet": [m(bX(672)), m(bY(158))], "back_cap": [m(bX(284)), m(bY(168))], "bracket": [m(bX(207)), m(bY(191))],
    "cap_r": [m(bX(210)), m(bY(870))], "grommet": [m(bX(710)), m(bY(868))], "cap_l": [m(bX(760)), m(bY(868))],
}
with open(os.path.join(D, "layout.json"), "w") as f:
    json.dump(layout, f, indent=1)
print(json.dumps(layout))
