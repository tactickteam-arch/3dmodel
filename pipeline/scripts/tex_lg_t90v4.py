"""Textures for the LG T90V4MB1S 9 kg top-load washing machine (Middle Black, in-built heater with steam, ThinQ Wi-Fi), from
LG India's own gallery for T90V4MB1S and LG's owner's manual MFL72021934 (which covers T90V4* and T80V4*: one cabinet, 540 x 560
x 925 mm, one control panel).

usage: python3 tex_lg_t90v4.py <photos dir> <logos dir> <out dir> [part ...] [--compare <dir>]
  photos: lg_t90v4/  front.jpg (gallery 1, straight on), label.jpg (gallery 2: this model's BEE label, "Model No.: T90V4MB1S"),
          top_closed.jpg (MZ-07, straight down, lid shut; the lid prints 9.0kg), top_open.jpg (MZ-08, straight down, lid up; its
          lid prints 8.0kg: LG shows the T80V4 of the same cabinet here, used only for the inside), back.jpg (MZ-12, the back; its
          rating sticker reads T90V4MB1S.AMBQEIL(IN)), manual_p23_panel.png (the control-panel drawing on page 23 of
          MFL72021934, rendered at 1200 dpi: pdftoppm -r 1200 -f 23 -l 23 -x 560 -y 1450 -W 5900 -H 1400 -gray, cut to 1 bit)
  writes <out dir>/lg_t90v4/

The control panel (the top cover's sloped front, 23 degrees, as the family's T80SPMB1Z: the same top cover in LG's photos) is drawn
again at 12 px/mm from the manual's vector drawing, placed on the panel by an affine fitted to ten anchor marks (the manual's ink
centres against the same marks in MZ-07 taken to panel millimetres). What the manual draws but the panel does not print (MZ-07 and
MZ-08 show this): the frame, the leader lines and numbered discs, the dashed group boxes, the display's frame and its 88, and the
boxes round Water, Process and Steam (MZ-07: no outline there). The Power and Start/Pause circles and the Program key's box are
printed dim grey (MZ-07). The display shows "44" lit yellow-green, the Stain Clean lamp lit, the three cycle icons and the steam
icon under the display lit lavender, the steam marks red (all as MZ-07). What the panel prints but the manual leaves out (placed
from their ink boxes in MZ-07): LG's mark, ThinQ, and the Smart Inverter Motor 10 year mark.
"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

Image.MAX_IMAGE_PIXELS = None
args = [a for a in sys.argv[1:]]
COMPARE = None
if "--compare" in args:
    i = args.index("--compare"); COMPARE = args[i + 1]; del args[i:i + 2]
PHOTOS, LOGOS, OUT = args[:3]
ONLY = args[3:]
SRC = os.path.join(PHOTOS, "lg_t90v4")
DEST = os.path.join(OUT, "lg_t90v4")
for d in (DEST,) + ((COMPARE,) if COMPARE else ()):
    os.makedirs(d, exist_ok=True)
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
AVENIR = "/System/Library/Fonts/Avenir Next.ttc"
COND = "/System/Library/Fonts/Avenir Next Condensed.ttc"
SUP = "/System/Library/Fonts/Supplemental/"
ARIAL_B, ARIAL_BLK, ARIAL_N, ARIAL_NB, ARIAL = SUP + "Arial Bold.ttf", SUP + "Arial Black.ttf", SUP + "Arial Narrow.ttf", SUP + "Arial Narrow Bold.ttf", SUP + "Arial.ttf"
rng = np.random.default_rng(90)

HI = 12.0                                  # px per mm for the print
XW, SMAX = 540.0, 140.0                    # the panel texture: 540 mm across (centred), s 0-140 mm up the slope (row 0 at s 140)


def load(name):
    return Image.open(os.path.join(SRC, name)).convert("RGB")


def save(img, name, q=88):
    p = os.path.join(DEST, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size)


def text_layer(text, font, index=0, track=0.0):
    f = ImageFont.truetype(font, 200, index=index)
    if track:
        adv = [f.getlength(c) for c in text]
        W = int(sum(adv) + track * 200 * (len(text) - 1) + 80)
        im = Image.new("L", (W, 320), 0)
        d = ImageDraw.Draw(im)
        x = 20
        for c, a in zip(text, adv):
            d.text((x, 40), c, font=f, fill=255); x += a + track * 200
    else:
        bb = f.getbbox(text)
        im = Image.new("L", (bb[2] - bb[0] + 40, bb[3] - bb[1] + 40), 0)
        ImageDraw.Draw(im).text((20 - bb[0], 20 - bb[1]), text, font=f, fill=255)
    a = np.asarray(im)
    ys, xs = np.where(a > 0)
    return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def set_text(canvas, text, font, box, colour, index=0, track=0.0):
    """Paint `text` stretched exactly over the canvas box (x0, y0, x1, y1)."""
    x0, y0, x1, y1 = box
    w, h = max(1, round(x1 - x0)), max(1, round(y1 - y0))
    lay = text_layer(text, font, index, track).resize((w, h), Image.LANCZOS)
    canvas.paste(Image.new("RGB", lay.size, colour), (round(x0), round(y0)), lay)


def ink_box(V, win, dark=False, k=8, thr=None):
    """Sub-pixel ink box inside a photo window (half way from the border's median to the strongest ink)."""
    x0, y0, x1, y1 = win
    sub = V[y0:y1, x0:x1]
    up = cv2.resize(sub, ((x1 - x0) * k, (y1 - y0) * k), interpolation=cv2.INTER_CUBIC)
    border = np.concatenate([sub[0], sub[-1], sub[:, 0], sub[:, -1]])
    bg = np.median(border)
    if thr is not None:
        m = up < thr if dark else up > thr
    elif dark:
        m = up < bg - 0.5 * (bg - up.min())
    else:
        m = up > bg + 0.5 * (up.max() - bg)
    ys, xs = np.where(m)
    return (x0 + xs.min() / k, y0 + ys.min() / k, x0 + (xs.max() + 1) / k, y0 + (ys.max() + 1) / k)


def seven(box, digit):
    """Polygons of the lit bars of one seven-segment digit (hexagonal bars, bar 0.21 of the width)."""
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    t = w * 0.21
    g = t * 0.62
    xl, xr, yt, ym, yb = t / 2, w - t / 2, t / 2, h / 2, h - t / 2

    def bar(p0, p1):
        p0, p1 = np.array(p0, float), np.array(p1, float)
        d = (p1 - p0) / np.linalg.norm(p1 - p0)
        n = np.array([-d[1], d[0]])
        c = t / 2
        pts = [p0, p0 + d * c + n * c, p1 - d * c + n * c, p1, p1 - d * c - n * c, p0 + d * c - n * c]
        return [(x0 + px, y0 + py) for px, py in pts]
    segs = {"a": bar((xl + g, yt), (xr - g, yt)), "g": bar((xl + g, ym), (xr - g, ym)), "d": bar((xl + g, yb), (xr - g, yb)),
            "f": bar((xl, yt + g), (xl, ym - g * 0.5)), "e": bar((xl, ym + g * 0.5), (xl, yb - g)),
            "b": bar((xr, yt + g), (xr, ym - g * 0.5)), "c": bar((xr, ym + g * 0.5), (xr, yb - g))}
    on = {"4": "fgbc", "8": "abcdefg"}[digit]
    return [segs[k] for k in on]


# ── MZ-07 (straight down, lid shut) -> panel millimetres. The machine is 704 px across its 540 mm (columns 170-873, centre 521.5:
# 1.3037 px/mm); the panel's front edge is at row 1029 on the centre line; the 23 degree slope is seen foreshortened by 0.938, as
# the family's T80SPMB1Z top photo (make_lg_t80.mjs) ──
PX07, CX07, FRONT07, FORE = 1.3037, 521.5, 1029.0, 0.938


def p2mm(X, Y):
    return (X - CX07) / PX07, (FRONT07 - Y) / PX07 / FORE


def mm2px(x, s):
    """panel mm -> panel texture px at HI"""
    return (x + XW / 2) * HI, (SMAX - s) * HI


PANEL_GROUND = (14, 14, 15)               # the panel's gloss black under the print (MZ-07: 14-16)
WHITE = (214, 216, 220)                   # the words (MZ-07: the brightest word pixels 145-150 at 1.3 px/mm, white print)
LAMP_LIT = (250, 250, 252)                # the Stain Clean lamp (MZ-07: 254)
LAMP = (150, 150, 152)                    # the unlit lamps (MZ-07: 129-144, as bright as the words at their size)
RED = (214, 70, 98)                       # the steam marks (MZ-07: 114-118 / 66 / 78 at a 1 px line: a crimson red, ESTIMATED tone)
LAV = (196, 194, 222)                     # the lit cycle icons and steam icon (MZ-07: 207 / 204 / 223 at their brightest)
DIM = (70, 70, 72)                        # the unlit Wi-Fi and Remote Start icons (MZ-07: 54-89)
RING = (66, 68, 70)                       # the Power and Start/Pause circles, the Program key's box (MZ-07: 34-42 at a 1 px line)
DISPLAY = (214, 232, 60)                  # "44" (MZ-07: 235 / 239 / 142 at its brightest)
SILVER = (196, 198, 202)
LOGO = (98, 98, 100)                      # LG's mark: grey on the black (MZ-07: 81 at its brightest, letters ~1 mm strokes)

# anchor marks: (manual window, MZ-07 window); the manual's centre of ink, the photo's light-ink centroid
ANCHORS = [
    ("power icon", (291, 678, 521, 894), (358, 968, 383, 994)),
    ("start icon", (4707, 681, 4908, 869), (668, 968, 694, 992)),
    ("Program", (1869, 728, 2220, 848), (472, 974, 503, 987)),
    ("Water", (3038, 672, 3302, 769), (556, 971, 578, 982)),
    ("Process", (3530, 728, 3855, 825), (590, 974, 617, 986)),
    ("Normal", (809, 469, 1082, 561), (396, 958, 421, 969)),
    ("Downloaded", (1327, 909, 1773, 1001), (434, 987, 468, 997)),
    ("cycle mid", (2509, 415, 2673, 552), (521, 953, 534, 966)),
    ("Hard Water", (1327, 762, 1746, 854), (434, 977, 468, 987)),
    ("TurboWash", (809, 762, 1211, 854), (395, 977, 424, 987)),
]
# the manual's dashed group boxes (their dash centre lines, manual px): cycle icons, display, the three option keys
DASHED = [(2328, 372, 2895, 536), (2328, 580, 2895, 994), (2954, 606, 4467, 1044)]


def fit():
    man = np.asarray(Image.open(os.path.join(SRC, "manual_p23_panel.png")).convert("L"))
    P = np.asarray(load("top_closed.jpg")).astype(np.float32)
    L = P.mean(2)
    pm, mm = [], []
    for name, mw, pw in ANCHORS:
        x0, y0, x1, y1 = mw
        ys, xs = np.where(man[y0:y1, x0:x1] < 128)
        cm = (x0 + xs.mean() + 0.5, y0 + ys.mean() + 0.5)
        x0, y0, x1, y1 = pw
        k = 4
        sub = L[y0:y1, x0:x1]
        up = cv2.resize(sub, ((x1 - x0) * k, (y1 - y0) * k), interpolation=cv2.INTER_CUBIC)
        bg = np.median(np.concatenate([sub[0], sub[-1], sub[:, 0], sub[:, -1]]))
        w = np.where(up > bg + 0.45 * (up.max() - bg), up - bg, 0)
        yy, xx = np.mgrid[0:up.shape[0], 0:up.shape[1]]
        cp = (x0 + (xx * w).sum() / w.sum() / k, y0 + (yy * w).sum() / w.sum() / k)
        pm.append(cm); mm.append(p2mm(*cp))
    A = np.array([[mx, my, 1.0] for mx, my in pm])
    B = np.array(mm)
    AFF = np.linalg.lstsq(A, B, rcond=None)[0].T          # 2 x 3: manual px -> (x mm, s mm)
    res = np.sqrt(((A @ AFF.T - B) ** 2).sum(1))
    print("manual -> panel affine", np.round(AFF, 6).tolist(), f"residual rms {np.sqrt((res ** 2).mean()):.2f} mm, max {res.max():.2f} mm")
    return man, P, L, AFF


def panel():
    man, P, L, AFF = fit()
    ink = (man < 128).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(ink, connectivity=8)
    keep = np.ones(n, bool); keep[0] = False

    def near_dashed(x, y, w, h):
        for bx0, by0, bx1, by1 in DASHED:
            for (px, py) in [(x, y), (x + w, y), (x, y + h), (x + w, y + h)]:
                inside = bx0 - 25 <= px <= bx1 + 25 and by0 - 25 <= py <= by1 + 25
                d = min(abs(px - bx0), abs(px - bx1), abs(py - by0), abs(py - by1))
                if not (inside and d <= 25):
                    break
            else:
                return True
        return False
    for i in range(1, n):
        x, y, w, h, area = st[i]
        if w > 2000 or h > 1000 or y < 245:
            keep[i] = False                                        # the frame, the leaders and their numbered discs
        elif 2400 <= x and x + w <= 2815 and 618 <= y and y + h <= 950:
            keep[i] = False                                        # the display's frame and its 88 (drawn below)
        elif 2940 <= x and x + w <= 4480 and w > 300 and h > 250:
            keep[i] = False                                        # the boxes round Water, Process and Steam (not printed)
        elif area <= 700 and near_dashed(x, y, w, h):
            keep[i] = False                                        # the dashed group boxes
        elif h > 150 and w < 90 and not (690 < x + w / 2 < 712 and y > 450) and np.hypot(x + w / 2 - 4807, y + h / 2 - 775) > 180:
            keep[i] = False                                        # leaders that stop short of the frame, with their end dots
        elif 1830 <= x <= 1846 and 626 <= y <= 642 and w > 380 and h > 250:
            keep[i] = False                                        # the Program key's box (drawn below, dim grey)
        elif w > 400 and h < 40:
            keep[i] = False                                        # the leaders' long runs along the panel's foot
        elif 1840 <= x and x + w <= 2240 and y >= 915 and y + h <= 1040:
            keep[i] = False                                        # "* Spin Only" (its 'n' is cut by leader 2): drawn below
    clean = keep[lab].astype(np.uint8)
    # "* Spin Only" again: the manual's glyphs (rows 940 on: under leader 2's dot) with leader 2 taken out; leader 2 runs down
    # exactly where the 'n' of Spin has its right stem, so that 'n' is the 'n' of Only (the same glyph on the same baseline,
    # 2119-2143) moved across to its left stem (2025)
    sub = ink[940:1040, 1840:2240].copy()
    sub[:, 2043 - 1840:2052 - 1840] = 0
    sub[:, 2023 - 1840:2053 - 1840] |= ink[940:1040, 2117:2147]
    clean[940:1040, 1840:2240] |= sub
    # the Power and Start/Pause circles (their ink went with the leaders) and the Program key's box, drawn at the manual's size
    rings = np.zeros_like(clean)
    for cx, cy, r in [(406.2, 774.9, 210.0), (4807.2, 775.1, 210.5)]:
        cv2.circle(rings, (round(cx * 8), round(cy * 8)), round(r * 8), 1, thickness=9, lineType=cv2.LINE_AA, shift=3)
    box = Image.new("L", (man.shape[1], man.shape[0]), 0)
    ImageDraw.Draw(box).rounded_rectangle((1838, 634, 2248, 910), radius=48, outline=255, width=9)
    rings |= (np.asarray(box) > 127).astype(np.uint8)

    # colour classes in manual px
    colour = np.zeros(ink.shape + (3,), np.uint8); colour[:] = WHITE
    colour[330:500, 620:780] = RED                                 # the steam mark over the programme list
    colour[470:750, 670:730] = RED                                 # the red bar from Normal to Stain Clean
    colour[680:880, 4000:4150] = RED                               # the steam mark on Steam
    colour[380:560, 2340:2890] = LAV                               # the three cycle icons, lit
    colour[1030:1170, 2370:2500] = LAV                             # the steam icon under the display, lit
    colour[1030:1170, 2520:2870] = DIM                             # Wi-Fi and Remote Start, unlit
    n2, lab2, st2, _ = cv2.connectedComponentsWithStats(clean, connectivity=8)
    for i in range(1, n2):
        x, y, w, h, area = st2[i]
        if 25 < w < 45 and 25 < h < 45 and area > 0.8 * w * h and (abs(x + w / 2 - 759) < 20 or abs(x + w / 2 - 1280) < 20):
            lit = abs(x + w / 2 - 759) < 20 and abs(y + h / 2 - 665) < 20
            colour[y - 2:y + h + 2, x - 2:x + w + 2] = LAMP_LIT if lit else LAMP
    colour[rings > 0] = RING

    Wp, Hp = round(XW * HI), round(SMAX * HI)
    M = np.float32([[HI * AFF[0, 0], HI * AFF[0, 1], HI * (AFF[0, 2] + XW / 2)], [-HI * AFF[1, 0], -HI * AFF[1, 1], HI * (SMAX - AFF[1, 2])]])
    allink = np.clip(clean + rings, 0, 1).astype(np.float32)
    a = cv2.GaussianBlur(cv2.warpAffine(allink, M, (Wp, Hp), flags=cv2.INTER_AREA), (0, 0), 0.35)
    col = np.stack([cv2.warpAffine(colour[..., k].astype(np.float32) * allink, M, (Wp, Hp), flags=cv2.INTER_AREA) for k in range(3)], 2)
    col = cv2.GaussianBlur(col, (0, 0), 0.35)
    rgb = np.where(a[..., None] > 1e-3, col / np.maximum(a[..., None], 1e-3), 0)
    a = np.clip(a, 0, 1)[..., None]
    G = np.array(PANEL_GROUND, np.float32)
    # the display's window: a little lighter than the ground (no printed outline in MZ-07), under the digits
    win = np.zeros(ink.shape, np.float32)
    win[640:930, 2420:2795] = 1
    wa = cv2.GaussianBlur(cv2.warpAffine(win, M, (Wp, Hp), flags=cv2.INTER_AREA), (0, 0), 3)[..., None]
    base = G * (1 - wa) + np.array((20, 20, 22), np.float32) * wa
    img = Image.fromarray((base * (1 - a) + rgb * a).clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img)

    def m2p(mx, my):
        x, s = AFF @ np.array([mx, my, 1.0])
        return mm2px(x, s)
    # "44" lit, in the manual's two digit places (MZ-07 and MZ-08 both show 44)
    for (x0, x1), digit in zip([(2445, 2592), (2622, 2769)], "44"):
        (ax, ay), (bx, by) = m2p(x0, 656), m2p(x1, 911)
        for poly in seven((ax, ay, bx, by), digit):
            d.polygon(poly, fill=DISPLAY)

    def phbox(b):
        (ax, ay), (bx, by) = mm2px(*p2mm(b[0], b[3])), mm2px(*p2mm(b[2], b[1]))
        return min(ax, bx), min(ay, by), max(ax, bx), max(ay, by)

    # LG's mark (tex_lg_mark.lg_hi, its face cut out of the disc), grey, in its MZ-07 ink box
    import tex_lg_mark
    lg = np.asarray(tex_lg_mark.lg_hi(LOGOS, 2400)).astype(np.float32)
    A_ = lg[..., 3] / 255.0
    ys, xs = np.where(A_ > 0.08)
    lg, A_ = lg[ys.min():ys.max() + 1, xs.min():xs.max() + 1], A_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    al = A_ * (1 - np.clip((lg[..., :3].min(2) - 150) / 70, 0, 1))
    b = phbox(ink_box(L, (232, 930, 292, 961)))
    w, h = round(b[2] - b[0]), round(b[3] - b[1])
    img.paste(Image.new("RGB", (w, h), LOGO), (round(b[0]), round(b[1])), Image.fromarray((al * 255).round().astype(np.uint8)).resize((w, h), Image.LANCZOS))
    print("LG mark mm", [round(v / HI, 1) for v in b])
    # ThinQ, white
    b = phbox(ink_box(L, (776, 935, 818, 957)))
    set_text(img, "ThinQ", AVENIR, b, (236, 238, 240), 2)
    print("ThinQ mm", [round(v / HI, 1) for v in b])
    # the Smart Inverter Motor 10 year mark: SMART / INVERTER / MOTOR, a bar, 10 (a 1 and a ring), WARRANTY; laid out as LG's mark
    # on T80SPMB1Z (make_lg_t80.mjs's tex, the same mark), fitted to this panel's ink box in MZ-07
    bb = phbox(ink_box(L, (770, 975, 818, 996)))
    T80 = (1314.0, 1039.5, 1363.5, 1055.5)              # the mark's box in T80SPMB1Z's top photo, and its parts in that photo
    parts = [("SMART", (1314.0, 1041.8, 1340.5, 1047.0), 0.12), ("INVERTER", (1316.0, 1048.2, 1339.0, 1050.8), 0.18),
             ("MOTOR", (1321.3, 1051.8, 1333.5, 1054.0), 0.18), ("|", (1342.8, 1039.5, 1343.8, 1055.5), 0),
             ("1", (1346.5, 1040.0, 1350.5, 1051.5), 0), ("o", (1351.5, 1040.0, 1363.5, 1051.5), 0),
             ("WARRANTY", (1347.0, 1053.2, 1361.5, 1054.8), 0.12)]

    def sub_box(p):
        fx0, fy0 = (p[0] - T80[0]) / (T80[2] - T80[0]), (p[1] - T80[1]) / (T80[3] - T80[1])
        fx1, fy1 = (p[2] - T80[0]) / (T80[2] - T80[0]), (p[3] - T80[1]) / (T80[3] - T80[1])
        return (bb[0] + fx0 * (bb[2] - bb[0]), bb[1] + fy0 * (bb[3] - bb[1]), bb[0] + fx1 * (bb[2] - bb[0]), bb[1] + fy1 * (bb[3] - bb[1]))
    for word, p, tr in parts:
        q = sub_box(p)
        if word == "|":
            d.rectangle(q, fill=SILVER)
        elif word == "o":
            t = 0.19 * (q[2] - q[0])
            d.ellipse(q, fill=SILVER); d.ellipse((q[0] + t, q[1] + t, q[2] - t, q[3] - t), fill=PANEL_GROUND)
        else:
            set_text(img, word, AVENIR, q, SILVER, 2, track=tr)
    print("inverter mark mm", [round(v / HI, 1) for v in bb])

    # the screw caps (3D in the builder): their centres in MZ-07
    caps = [p2mm(213.3, 945.0), p2mm(828.3, 946.7)]
    capx = (caps[1][0] - caps[0][0]) / 2
    layout = {"keys": [], "rings": [], "caps": [[-round(capx, 1), round((caps[0][1] + caps[1][1]) / 2, 1)], [round(capx, 1), round((caps[0][1] + caps[1][1]) / 2, 1)]],
              "capR": 9.6}
    json.dump(layout, open(os.path.join(DEST, "panel_layout.json"), "w"))
    print("panel layout", layout)
    arr = np.asarray(img).astype(np.int16)
    flat = np.abs(arr - np.array(PANEL_GROUND)).max(2) <= 3
    arr[flat] = PANEL_GROUND
    img = Image.fromarray(arr.astype(np.uint8))
    save(img.resize((round(XW * 7), round(SMAX * 7)), Image.LANCZOS), "panel.jpg", 90)
    import decal_cut
    decal_cut.cut(img, PANEL_GROUND, DEST, prefix="print")
    if COMPARE:
        # MZ-07's panel resampled to panel mm at 3 px/mm, above the drawing
        Y, X = np.mgrid[0:round(SMAX * 3), 0:round(XW * 3)].astype(np.float32)
        xm, sm = X / 3 - XW / 2, SMAX - Y / 3
        Xp, Yp = CX07 + xm * PX07, FRONT07 - sm * PX07 * FORE
        ph = cv2.remap(P.astype(np.uint8), Xp, Yp, cv2.INTER_LINEAR)
        lo = img.resize((ph.shape[1], ph.shape[0]), Image.LANCZOS)
        o = Image.new("RGB", (ph.shape[1], ph.shape[0] * 2 + 10), (128, 128, 128))
        o.paste(Image.fromarray(ph), (0, 0)); o.paste(lo, (0, ph.shape[0] + 10))
        o.save(os.path.join(COMPARE, "panel_compare.png"))


# ── the energy label: this model's own BEE label, drawn again at 12 px/mm from LG's gallery image 2 of T90V4MB1S (every word read
# off it; "Model No.: T90V4MB1S"), as tex_lg_t80km.py draws LG's labels on the same template: shapes as shapes, words fitted to
# their ink boxes, only the BEE emblem kept as the photo ──
LABEL_W_MM = 64.0
LABEL_TEXT = {"kwh": "0.0074", "cap": "Load Capacity : 9.0 (kg)", "model": "Model No.: T90V4MB1S"}


def label():
    src = load("label.jpg")
    T = LABEL_TEXT
    A = np.asarray(src).astype(np.float32)
    L = A.mean(2)
    sub = L[100:1250, 300:980]
    ys, xs = np.where(sub < 120)
    X0, Y0, X1, Y1 = 300 + xs.min(), 100 + ys.min(), 300 + xs.max() + 1, 100 + ys.max() + 1
    K = 12.0 * LABEL_W_MM / (X1 - X0)
    WL, HL = round((X1 - X0) * K), round((Y1 - Y0) * K)
    SS = 3
    P = lambda x, y: ((x - X0) * K * SS, (y - Y0) * K * SS)
    CX = (X0 + X1) / 2
    col = lambda x, y0, y1: L[y0:y1, x]
    c = col(X0 + 23, 360, 470)
    BASE = 360 + int(np.argmax(c < 60))
    c = col(X0 + 14, BASE + 5, 700)
    BAND_BOT = BASE + 5 + int(np.argmax(c > 150))
    r = L[900, X0:X0 + 30]
    first = int(np.argmax(r < 120))
    FR = first + int(np.argmax(r[first:] > 150))
    row = A[BASE - 6, X0:X1]
    yel = np.where((row[:, 0] > 200) & (row[:, 1] > 200) & (row[:, 2] < 190))[0]
    YX0, YX1 = X0 + yel.min(), X0 + yel.max() + 1
    c = A[BASE - 200:BASE, round(CX)]
    YTOP = BASE - 200 + int(np.argmax((c[:, 0] > 200) & (c[:, 1] > 200) & (c[:, 2] < 190)))
    c = A[BAND_BOT:BAND_BOT + 300, round(CX)]
    g = np.where((c[:, 1] > 110) & (c[:, 0] < 60))[0]
    GH0, GH1 = BAND_BOT + g.min(), BAND_BOT + g.max() + 1
    r = A[(GH0 + GH1) // 2, X0:X1]
    g = np.where((r[:, 1] > 110) & (r[:, 0] < 60))[0]
    GX0, GX1 = X0 + g.min(), X0 + g.max() + 1
    rule = (L[GH1:GH1 + 200, GX0 + 20:GX1 - 20] < 80).mean(1)
    BOXB = GH1 + int(np.argmax(rule > 0.8))
    c = A[Y1 - 150:Y1, round(CX)]
    g = np.where((c[:, 1] > 110) & (c[:, 0] < 60))[0]
    FT0 = Y1 - 150 + g.min()
    print("label px", (X0, Y0, X1, Y1), "base", BASE, "band", BAND_BOT, "frame", FR, "yellow", (YX0, YX1, YTOP),
          "green head", (GX0, GH0, GX1, GH1), "box bottom", BOXB, "footer", FT0, "K", round(K, 4))
    RED_ = tuple(int(v) for v in np.median(A[BASE - 40:BASE - 20, X0 + 20:X0 + 40].reshape(-1, 3), 0))
    YEL = tuple(int(v) for v in np.median(A[BASE - 30:BASE - 10, round(CX) - 20:round(CX) + 20].reshape(-1, 3), 0))
    CREAM = tuple(int(v) for v in np.median(A[960:990, 720:880].reshape(-1, 3), 0))
    GREEN = tuple(int(v) for v in np.median(A[GH0 + 4:GH0 + 10, round(CX) - 150:round(CX) - 100].reshape(-1, 3), 0))
    INK = (14, 14, 16)
    print("label colours red", RED_, "yellow", YEL, "cream", CREAM, "green", GREEN)

    can = Image.new("RGB", (WL * SS, HL * SS), INK)
    d = ImageDraw.Draw(can)
    rx, ry = (X1 - X0) / 2 - FR, BASE - Y0 - FR
    (ax, ay), (bx, by) = P(CX - rx, BASE - ry), P(CX + rx, BASE + ry)
    d.pieslice((ax, ay, bx, by), 180, 360, fill=RED_)
    yrx, yry = (YX1 - YX0) / 2, BASE - YTOP
    t = 3.2
    (ax, ay), (bx, by) = P(CX - yrx - t, BASE - yry - t), P(CX + yrx + t, BASE + yry + t)
    d.pieslice((ax, ay, bx, by), 180, 360, fill=INK)
    (ax, ay), (bx, by) = P(CX - yrx, BASE - yry), P(CX + yrx, BASE + yry)
    d.pieslice((ax, ay, bx, by), 180, 360, fill=YEL)
    d.rectangle((*P(X0 + FR, BASE), *P(X1 - FR, BAND_BOT)), fill=INK)
    d.rectangle((*P(X0 + FR, BAND_BOT), *P(X1 - FR, FT0)), fill=CREAM)
    d.rectangle((*P(X0 + FR, FT0), *P(X1 - FR, Y1 - FR)), fill=GREEN)
    bt = 3.4
    d.rounded_rectangle((*P(GX0 - bt, GH0 - bt), *P(GX1 + bt, BOXB + bt)), radius=16 * K * SS, fill=INK)
    d.rounded_rectangle((*P(GX0, GH0), *P(GX1, BOXB)), radius=13 * K * SS, fill=CREAM)
    d.rounded_rectangle((*P(GX0, GH0), *P(GX1, GH1 + 20)), radius=13 * K * SS, fill=GREEN)
    d.rectangle((*P(GX0, GH1), *P(GX1, GH1 + 21)), fill=CREAM)

    redmask = (A[..., 0] > 180) & (A[..., 1] < 110)
    white = (L > 200).astype(np.uint8)
    white[BASE:] = 0
    n, lab, stats, cents = cv2.connectedComponentsWithStats(white, 8)
    stars = []
    for i in range(1, n):
        x, y, w, h, area = stats[i]
        if area < 1500 or x < X0 or x + w > X1 or y > BASE:
            continue
        ring = cv2.dilate((lab == i).astype(np.uint8), np.ones((9, 9), np.uint8)) & ~(lab == i)
        if redmask[ring.astype(bool)].mean() < 0.5:
            continue
        ys_, xs_ = np.where(lab == i)
        cx_, cy_ = xs_.mean(), ys_.mean()
        rr = np.hypot(xs_ - cx_, ys_ - cy_)
        ang = np.degrees(np.arctan2(ys_ - cy_, xs_ - cx_))
        stars.append((cx_, cy_, rr.max(), ang[np.argmax(rr)]))
    stars.sort()
    assert len(stars) == 5, stars
    for sx, sy, ro, tip in stars:
        pts = []
        for j in range(10):
            rad = ro if j % 2 == 0 else ro * 0.40
            a_ = np.radians(tip + j * 36)
            pts.append(P(sx + rad * np.cos(a_), sy + rad * np.sin(a_)))
        d.polygon(pts, fill=(255, 255, 255))

    def put(text, font, win, dark=True, colour=None, thr=None):
        b = ink_box(L, win, dark=dark, k=4, thr=thr)
        (ax_, ay_), (bx_, by_) = P(b[0], b[1]), P(b[2], b[3])
        set_text(can, text, font, (ax_, ay_, bx_, by_), colour or (INK if dark else (255, 255, 255)))
        return b

    for (sx, sy, ro, tip), num in zip(stars, "12345"):
        put(num, ARIAL_B, (round(sx - ro * 0.33), round(sy - ro * 0.36), round(sx + ro * 0.33), round(sy + ro * 0.36)), thr=70)
    # every word read off this model's own label image (Model No. names it)
    put("MORE STARS", ARIAL_B, (551, 330, 772, 362))
    put("MORE SAVINGS", ARIAL_B, (540, 363, 784, 395))
    put("2024 - 26", ARIAL_B, (410, 430, 910, 524), dark=False, thr=200)
    put("Label Series", ARIAL_B, (488, 526, 826, 582), dark=False, thr=200)
    put("ENERGY CONSUMPTION", ARIAL_BLK, (426, 630, 894, 676), dark=False, thr=200)
    band = (L[708:795, 430:770] < 90).astype(np.uint8)
    nb, lb, sb, _ = cv2.connectedComponentsWithStats(band, connectivity=8)
    blobs = [sb[j] for j in range(1, nb) if sb[j][4] > 30]
    foot = max(b_[1] + b_[3] for b_ in blobs)
    star = max((b_ for b_ in blobs if b_[1] + b_[3] < foot - 15), key=lambda b_: b_[0])
    fig_x1 = max(b_[0] + b_[2] for b_ in blobs if b_[0] < star[0])
    put(T["kwh"], ARIAL_BLK, (430, 708, 430 + fig_x1 + 3, 795))
    put("*", ARIAL_B, (430 + star[0] - 3, 708, 430 + star[0] + star[2] + 3, 708 + star[1] + star[3] + 3))
    put("kWh/kg/cycle", ARIAL_B, (757, 752, 890, 780))
    put("Washing Machine", ARIAL_NB, (414, 840, 630, 875))
    put("Top Load", ARIAL_NB, (712, 840, 835, 875))
    put("LG", ARIAL_NB, (414, 888, 462, 922))
    put(T["cap"], ARIAL_NB, (414, 938, 672, 975))
    put(T["model"], ARIAL_NB, (414, 1000, 664, 1036))
    put("India", ARIAL_NB, (618, 1036, 700, 1070))
    fw = (L[FT0 + 2:Y1 - FR, 470:916] > 200).any(1)
    runs, on = [], False
    for i, v in enumerate(fw):
        if v and not on: r0 = i; on = True
        if not v and on: runs.append((r0, i)); on = False
    if on: runs.append((r0, len(fw)))
    runs = [r_ for r_ in runs if r_[1] - r_[0] >= 5]
    assert len(runs) == 3, runs
    for (r0, r1), text in zip(runs, ["*Under test conditions, when tested in accordance with relevant standards.",
                                     "Actual energy consumption will depend on how the appliance being used.",
                                     "Issued by Bureau of Energy Efficiency www.beeindia.gov.in"]):
        put(text, ARIAL_B, (468, FT0 + 2 + r0 - 1, 925, FT0 + 2 + r1 + 1), dark=False, thr=200)
    em = L[FT0 + 2:Y1 - FR, X0 + FR:X0 + 82]
    ys_, xs_ = np.where(em > 140)
    ecx, ecy = X0 + FR + (xs_.min() + xs_.max()) / 2, FT0 + 2 + (ys_.min() + ys_.max()) / 2
    er = max(xs_.max() - xs_.min(), ys_.max() - ys_.min()) / 2 - 0.5
    crop = src.crop((round(ecx - er), round(ecy - er), round(ecx + er), round(ecy + er)))
    (ax, ay), (bx, by) = P(ecx - er, ecy - er), P(ecx + er, ecy + er)
    size = round(bx - ax)
    crop = crop.resize((size, size), Image.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
    can.paste(crop, (round(ax), round(ay)), mask)

    lab_img = can.resize((WL, HL), Image.LANCZOS)
    save(lab_img, "label.jpg", 92)
    geo = {"w_mm": LABEL_W_MM, "h_mm": round((Y1 - Y0) / (X1 - X0) * LABEL_W_MM, 2),
           "arch_ry_mm": round((BASE - Y0) / (X1 - X0) * LABEL_W_MM, 2)}
    # where gallery 1 (straight on) has the label: its box against the machine (540 mm across, 925 mm from the feet to the top)
    F = np.asarray(load("front.jpg")).astype(np.float32)
    FL = F.mean(2)
    rows = np.where((FL < 200).sum(1) > 300)[0]
    top_row, foot_row = rows.min(), np.where((FL < 200).any(1))[0].max() + 1
    cols = np.where(FL[600] < 200)[0]
    mx0, mx1 = cols.min(), cols.max() + 1
    red = (F[..., 0] > 170) & (F[..., 1] < 90) & (F[..., 2] < 90)
    grn = (F[..., 1] > 100) & (F[..., 0] < 60) & (F[..., 2] < 110)
    ys_, xs_ = np.where(red | grn)
    pxmm_w = (mx1 - mx0) / 540.0
    pxmm_h = (foot_row - top_row) / 925.0
    geo["cx_mm"] = round(((xs_.min() + xs_.max() + 1) / 2 - (mx0 + mx1) / 2) / pxmm_w, 1)
    geo["top_mm"] = round((foot_row - ys_.min()) / pxmm_h, 1)
    geo["w_photo_mm"] = round((xs_.max() + 1 - xs_.min()) / pxmm_w, 1)
    print("front photo: machine cols", mx0, mx1, "rows", top_row, foot_row, "label box", xs_.min(), ys_.min(), xs_.max(), ys_.max())
    json.dump(geo, open(os.path.join(DEST, "label_geo.json"), "w"))
    print("label geometry", geo)
    if COMPARE:
        ref = src.crop((X0, Y0, X1, Y1)).resize((WL, HL), Image.LANCZOS)
        o = Image.new("RGB", (WL * 2 + 20, HL), (128, 128, 128))
        o.paste(ref, (0, 0)); o.paste(lab_img, (WL + 20, 0))
        o.save(os.path.join(COMPARE, "label_compare.png"))


def kg():
    """"9.0kg" on the rear band, as MZ-07 shows it (white, at the band's left): set again, its size and place from its ink box."""
    P = np.asarray(load("top_closed.jpg")).astype(np.float32).mean(2)
    b = ink_box(P, (200, 422, 282, 450))
    w_mm, h_mm = (b[2] - b[0]) / PX07, (b[3] - b[1]) / PX07
    cx_mm = ((b[0] + b[2]) / 2 - CX07) / PX07
    xf_mm = (FRONT07 - (b[1] + b[3]) / 2) / PX07
    a = np.asarray(text_layer("9.0kg", AVENIR, 5)).astype(np.float32) / 255.0
    pad = 24
    a = np.pad(a, pad)
    rgba = np.dstack([np.full(a.shape, 226, np.float32)] * 3 + [a * 255]).astype(np.uint8)
    save(Image.fromarray(rgba), "kg9.png")
    geo = {"cx_mm": round(cx_mm, 1), "xf_mm": round(xf_mm, 1), "w_mm": round(w_mm * a.shape[1] / (a.shape[1] - 2 * pad), 2),
           "h_mm": round(h_mm * a.shape[0] / (a.shape[0] - 2 * pad), 2)}
    json.dump(geo, open(os.path.join(DEST, "kg_geo.json"), "w"))
    print("9.0kg", geo, "ink mm", round(w_mm, 1), round(h_mm, 1))


def back():
    """MZ-12, straight on: the cabinet's back from the top cover's lower edge (row 266, 810 mm) to the plinth (row 1104, 87 mm),
    the camera a little below the top, so the photo narrows toward the floor: its corners measured, straightened to 540 x 723 mm
    at 1.6 px/mm. The rating sticker at the lower left is this model's own (T90V4MB1S.AMBQEIL(IN)) and stays."""
    bk = np.asarray(load("back.jpg")).astype(np.float32)
    Lb = bk.mean(2)

    def edges(r):
        d = np.where(Lb[r] < 200)[0]
        return d.min(), d.max() + 1
    t0, t1 = edges(300)
    b0, b1 = edges(1090)
    src = np.float32([[t0, 266], [t1, 266], [b1, 1104], [b0, 1104]])
    BW, BH = 864, 1157
    dst = np.float32([[0, 0], [BW, 0], [BW, BH], [0, BH]])
    Hm = cv2.getPerspectiveTransform(src, dst)
    out = cv2.warpPerspective(bk, Hm, (BW, BH), flags=cv2.INTER_CUBIC)
    print("back corners", src.tolist())
    save(Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)), "back.jpg", q=82)
    # the rear band's back face above the cabinet (810 to 885 mm, under its rounded top edge): the same straightening carried up
    # 75 mm (120 px), with the inlet, the cord's exit, "COLD ONLY" and this model's serial sticker as they are; the photo's white
    # ground past the rounded corners is painted the band's dark grey
    TH = 120
    Ht = np.float32([[1, 0, 0], [0, 1, TH], [0, 0, 1]]) @ Hm
    top = cv2.warpPerspective(bk, Ht, (BW, TH), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    white = top.mean(2) > 225
    white[:, 60:BW - 60] = False
    top[white] = (62, 62, 64)
    save(Image.fromarray(np.clip(top, 0, 255).astype(np.uint8)), "back_top.jpg", q=84)


# ── the stickers on the sides (MZ-10 the right side, front at the left; MZ-11 the left side, front at the right), straight on at
# about 1.13 px/mm: too small to read, so they stay as LG's photo, soft (noted), at 4 px/mm. Their places: from the front edge and
# from the joint between the cabinet and the top cover (the line across each side photo) ──
STICKERS = [  # name, photo, window, side (+1 right, -1 left), photo cols of the front and back edges, joint row, px/mm
    ("rating", "side_b.jpg", (662, 252, 772, 322), -1, (811, 190), 258.0, 1.134),
    ("qr", "side_a.jpg", (668, 214, 760, 251), 1, (202, 824), 252.5, 1.132),
    ("barcode", "side_a.jpg", (224, 250, 312, 276), 1, (202, 824), 252.5, 1.132),     # (from 224: past the corner's highlight)
]


def stickers():
    crops, geo = [], {}
    for name, ph, win, side, (cf, cb), joint, k in STICKERS:
        A = np.asarray(load(ph)).astype(np.float32)
        x0, y0, x1, y1 = win
        L = A[y0:y1, x0:x1].mean(2)
        br = L > 165
        rows, cols = np.where(br.mean(1) > 0.4)[0], np.where(br.mean(0) > 0.4)[0]
        bx0, by0, bx1, by1 = x0 + cols.min(), y0 + rows.min(), x0 + cols.max() + 1, y0 + rows.max() + 1
        w_mm, h_mm = (bx1 - bx0) / k, (by1 - by0) / k
        xf = abs((bx0 + bx1) / 2 - cf) / k
        top = (joint - by0) / k                        # mm above the joint (negative: below it)
        im = Image.fromarray(A[by0:by1, bx0:bx1].astype(np.uint8)).resize((round(w_mm * 4), round(h_mm * 4)), Image.LANCZOS)
        crops.append((name, im))
        geo[name] = {"side": side, "xf_mm": round(xf, 1), "top_mm_from_joint": round(top, 1), "w_mm": round(w_mm, 1), "h_mm": round(h_mm, 1)}
    AW = max(im.width for _, im in crops)
    AH = sum(im.height for _, im in crops) + 4 * (len(crops) - 1)
    atlas = Image.new("RGB", (AW, AH), (230, 230, 230))
    y = 0
    for name, im in crops:
        atlas.paste(im, (0, y))
        geo[name]["uv"] = [0, y / AH, im.width / AW, (y + im.height) / AH]   # rows from the top
        y += im.height + 4
    save(atlas, "stickers.jpg", q=90)
    json.dump(geo, open(os.path.join(DEST, "stickers.json"), "w"), indent=1)
    print("stickers", geo)


def drum():
    """LG's Punch + 3 embossed semi-stainless drum (MZ-09): steel with large round dimples in staggered rows and small drain holes
    between them; one tile 96 x 96 mm at 5 px/mm, repeating round the drum (the generator of tex_lg_t80.py, the family's drum)."""
    TPX = 5
    T = 96 * TPX
    yy, xx = np.mgrid[0:T, 0:T].astype(np.float32)
    base = 172 + 10 * np.sin(xx / T * 2 * np.pi) + rng.normal(0, 2.5, (T, T))
    base = cv2.GaussianBlur(base.astype(np.float32), (0, 0), 1.2)
    base += cv2.GaussianBlur(rng.normal(0, 5, (T, 1)).astype(np.float32), (0, 0), 0.8) * np.ones((1, T), np.float32)
    img = np.dstack([base, base + 2, base + 5])
    sh = np.zeros((T, T), np.float32)
    holes = np.zeros((T, T), np.float32)

    def wrap(dd):
        return (dd + T / 2) % T - T / 2
    R = 10 * TPX
    for cx, cy in [(T / 4, T / 4), (3 * T / 4, 3 * T / 4)]:
        X, Y = wrap(xx - cx), wrap(yy - cy)
        r = np.sqrt(X * X + Y * Y)
        inside = np.clip((R - r) / 2.0, 0, 1)
        sh += inside * (-(0.6 * X + Y) / R) * 46
        sh += inside * np.exp(-((X + 0.35 * R) ** 2 + (Y + 0.35 * R) ** 2) / (2 * (0.22 * R) ** 2)) * 50
        sh -= np.exp(-((r - R) ** 2) / (2 * 1.5 ** 2)) * 26
    for cx, cy in [(3 * T / 4, T / 4), (T / 4, 3 * T / 4), (0, 0), (T / 2, T / 2), (T / 2, 0), (0, T / 2)]:
        X, Y = wrap(xx - cx), wrap(yy - cy)
        rh = np.sqrt(X * X + Y * Y)
        holes = np.maximum(holes, np.clip((2.6 * TPX - rh) / 1.2, 0, 1))
    img = img + sh[..., None]
    img = img * (1 - holes[..., None]) + np.array((44, 46, 50), np.float32) * holes[..., None]
    save(Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)), "drum.jpg", q=84)


def inside():
    """MZ-08 (straight down, lid up; the T80V4 of the same cabinet, per the manual): the TurboDrum pulsator, its centre cap at
    (557.5, 677.5), its rim 118 px from it, the three turbines at -114, 8 and 128 degrees, 0.645 of the rim; the blue lint filter
    at the right toward the back (690, 582). The square round the cap is taken so the rim lands 194 px from the centre of a 512 px
    texture (the builder's mapping)."""
    im = np.asarray(load("top_open.jpg")).astype(np.float32)
    cx, cy, R = 557.5, 677.5, 118.0 * 256 / 194
    M = np.float32([[R / 256, 0, cx - R], [0, R / 256, cy - R]])
    pul = cv2.warpAffine(im, M, (512, 512), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)
    save(Image.fromarray(np.clip(pul, 0, 255).astype(np.uint8)), "pulsator.jpg", q=86)
    fx, fy, fr = 690.0, 582.0, 42.0
    M = np.float32([[fr / 128, 0, fx - fr], [0, fr / 128, fy - fr]])
    fil = cv2.warpAffine(im, M, (256, 256), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)
    save(Image.fromarray(np.clip(fil, 0, 255).astype(np.uint8)), "filter.jpg", q=86)
    # the detergent drawer's face: plain dark grey (no close-up of this model's drawer; MZ-08 shows it shut, dark, no print)
    save(Image.new("RGB", (64, 32), (40, 40, 43)), "detergent.jpg", q=88)


if __name__ == "__main__":
    for f in (panel, label, kg, back, stickers, drum, inside):
        if not ONLY or f.__name__ in ONLY:
            f()
