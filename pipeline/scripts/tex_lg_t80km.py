"""Textures for LG's KM top-load washers (T80KMOB1Z 8 kg, T90KMOB1Z 9 kg; Onyx Black, a gold flower print on the glass lid),
from LG's own photos of T80KMOB1Z and LG's owner's manual MFL72021940 (which covers T80KM* / T90KM* / T10KM*: one cabinet,
540 x 904 x 585 mm, one control panel).

usage: python3 tex_lg_t80km.py <photos dir> <logos dir> <out dir> <model: t80km | t90km> [part ...] [--compare <dir>]
  photos: lg_t80km/  dz08.jpg (straight down, lid shut), dz09.jpg (straight down, lid up), dz10.jpg (the drum, from above),
          dz12.jpg (the console close up), dz13.jpg / dz14.jpg (right / left side), dz15.jpg (back), label.jpg (T80KMOB1Z's
          BEE label, LG's gallery image -2-v), manual_p22_panel.png (the control-panel drawing on page 22 of MFL72021940,
          rendered at 1200 dpi and cut to 1 bit)
          lg_t90km/  label.jpg (T90KMOB1Z's BEE label, LG's gallery image -2-v of T90KMOB1Z)
  writes <out dir>/lg_t80km/ (the body: sides, back, lid print, drum, deck; the shared panel ground) and
         <out dir>/lg_<model>/ (what differs by model: the panel print with its capacity, the energy label)

The control panel (the console's sloped face, 540 mm across and 108 mm up its slope, ESTIMATED from LG's side and top photos)
is drawn again at 12 px/mm from the manual's vector drawing: the drawing's ink is placed on the panel by an affine fitted to
anchor marks (ink centres in the manual against the same marks in dz12, LG's close-up of the console, taken to panel mm by
the homography of the face's four corners). What the manual draws but the panel does not print (dz12 shows this): the frame,
the leader lines and numbered discs, the dashed boxes, the display's frame and its 88 (the panel shows 48, lit, as LG's
photos), and the Power and Start rings are drawn as the gold rings of the photo. Boxes 6, 7 and 8 are printed filled (dz12, dz08).
What the panel prints but the manual leaves out (from their ink boxes in dz12): LG's mark, the capacity (8.0kg / 9.0kg),
PROSHIELD MOTOR and the 10 YEAR WARRANTY mark.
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
PHOTOS, LOGOS, OUT, MODEL = args[:4]
ONLY = args[4:]
assert MODEL in ("t80km", "t90km"), MODEL
CAP = {"t80km": "8.0kg", "t90km": "9.0kg"}[MODEL]
SRC = os.path.join(PHOTOS, "lg_t80km")
BODY = os.path.join(OUT, "lg_t80km")
DEST = os.path.join(OUT, f"lg_{MODEL}")
for d in (BODY, DEST) + ((COMPARE,) if COMPARE else ()):
    os.makedirs(d, exist_ok=True)
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
AVENIR = "/System/Library/Fonts/Avenir Next.ttc"
COND = "/System/Library/Fonts/Avenir Next Condensed.ttc"
SUP = "/System/Library/Fonts/Supplemental/"
ARIAL_B, ARIAL_BLK, ARIAL_N, ARIAL_NB, ARIAL = SUP + "Arial Bold.ttf", SUP + "Arial Black.ttf", SUP + "Arial Narrow.ttf", SUP + "Arial Narrow Bold.ttf", SUP + "Arial.ttf"

PANEL_W, PANEL_S = 540.0, 102.0          # mm: across, and up the slope (ESTIMATED: LG's top photo dz08 gives 88 mm in plan at 30 deg; the manual's drawing agrees)
HI = 12.0                                 # px per mm for the print


def load(name, src=SRC):
    return Image.open(os.path.join(src, name)).convert("RGB")


def save(img, name, dest=BODY, q=88):
    p = os.path.join(dest, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size)


def text_layer(text, font, index=0, track=0.0):
    f = ImageFont.truetype(font, 200, index=index)
    if track:
        ws = [f.getbbox(c) for c in text]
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


# ── dz12 (the console close up) -> panel millimetres: the face's four corners (the face runs from under the gold strip, row
# 452, to its seam with the lid, row 739; its side edges measured on rows 460-735) ──
FACE_PX = np.float32([[210.6, 739.0], [1791.3, 739.0], [1769.4, 452.0], [236.7, 452.0]])
FACE_MM = np.float32([[0, 0], [PANEL_W, 0], [PANEL_W, PANEL_S], [0, PANEL_S]])
H12 = cv2.getPerspectiveTransform(FACE_PX, FACE_MM)


def p2mm(X, Y):
    v = H12 @ np.array([X, Y, 1.0])
    return v[0] / v[2], v[1] / v[2]


def centroid(img, win, cond):
    x0, y0, x1, y1 = win
    sub = img[y0:y1, x0:x1]
    m = cond(sub)
    ys, xs = np.where(m)
    w = np.ones(len(xs))
    return x0 + (xs * w).sum() / w.sum() + 0.5, y0 + (ys * w).sum() / w.sum() + 0.5


# anchor marks: (manual window, photo window); the manual's centre of dark ink, the photo's centre of light grey ink
# (the gold rings are not light grey, so only the icons inside them count)
ANCHORS = [
    ("power icon", (380, 520, 560, 720), (590, 556, 634, 600)),
    ("start icon", (4560, 520, 4760, 720), (1368, 556, 1414, 600)),
    ("box 1", (850, 180, 955, 290), (679, 496, 703, 521)),
    ("box 4", (850, 900, 955, 1010), (676, 628, 700, 653)),
    ("box 5", (1530, 180, 1635, 290), (806, 496, 830, 521)),
    ("program key", (2290, 840, 2680, 1040), (946, 620, 1020, 659)),
    ("water key", (2900, 840, 3240, 1040), (1061, 620, 1123, 659)),
    ("spin key", (4010, 840, 4360, 1040), (1268, 620, 1330, 659)),
    ("rinse key", (3640, 840, 3980, 1040), (1199, 620, 1261, 659)),
]


def panel():
    man = np.asarray(Image.open(os.path.join(SRC, "manual_p22_panel.png")).convert("L"))
    P = np.asarray(load("dz12.jpg")).astype(np.float32)
    PL = P.mean(2)
    sat = P.max(2) - P.min(2)
    pm, mm = [], []
    for name, mw, pw in ANCHORS:
        cm = centroid(man, mw, lambda s: s < 128)
        cp = centroid(PL, pw, lambda s: (s > 95)) if "icon" not in name else centroid(P, pw, lambda s: (s.mean(2) > 95) & ((s.max(2) - s.min(2)) < 45))
        x, s = p2mm(*cp)
        pm.append(cm); mm.append((x, s))
        print(f"anchor {name}: manual {cm[0]:.1f},{cm[1]:.1f}  photo {cp[0]:.1f},{cp[1]:.1f}  panel {x:.1f},{s:.1f} mm")
    A = np.array([[mx, my, 1.0] for mx, my in pm])
    B = np.array(mm)
    AFF = np.linalg.lstsq(A, B, rcond=None)[0].T          # 2 x 3: manual px -> (x mm, s mm)
    res = A @ AFF.T - B
    print("affine", np.round(AFF, 6).tolist(), "residual mm rms", round(float(np.sqrt((res ** 2).sum(1).mean())), 2), "max", round(float(np.sqrt((res ** 2).sum(1)).max()), 2))

    ink = (man < 128).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(ink, connectivity=8)
    keep = np.ones(n, bool); keep[0] = False
    dashed = [(2291, 669, 2680, 777), (2866, 809, 4386, 1309)]       # the dashed boxes round the cycle icons and the keys
    for i in range(1, n):
        x, y, w, h, area = st[i]
        cx, cy = x + w / 2, y + h / 2
        if w > 2000 or h > 1000:
            keep[i] = False                                        # the frame
        elif y <= 5 or y + h >= 1400:
            keep[i] = False                                        # leader lines to the numbered discs, the discs
        elif min(w, h) <= 14 and max(w, h) > 150 and min(np.hypot(cx - 471, cy - 623), np.hypot(cx - 4663, cy - 623)) > 150:
            keep[i] = False                                        # what is left of the frame and the leaders: long thin lines
        elif (x < 471 < x + w and y < 623 < y + h and w > 300) or (x < 4663 < x + w and y < 623 < y + h and w > 300):
            keep[i] = False                                        # the Power and Start rings (gold rings drawn below)
        elif 2300 < cx < 2670 and 360 < cy < 650:
            keep[i] = False                                        # the display's frame and its 88
        elif max(w, h) <= 50 and any(min(abs(cx - a0), abs(cx - a1)) < 30 and min(abs(cy - b0), abs(cy - b1)) < 30 for a0, b0, a1, b1 in dashed):
            keep[i] = False                                        # the dashed boxes' corners
        elif area <= 400 and max(w, h) <= 45 and min(w, h) <= 12:
            on_edge = False
            for (a0, b0, a1, b1) in dashed:
                if (abs(cy - b0) < 18 or abs(cy - b1) < 18) and a0 - 18 <= cx <= a1 + 18:
                    on_edge = True
                if (abs(cx - a0) < 18 or abs(cx - a1) < 18) and b0 - 18 <= cy <= b1 + 18:
                    on_edge = True
            if on_edge:
                keep[i] = False                                    # the dashes
    ink = keep[lab].astype(np.uint8)
    # colour classes, in manual px: words light grey, LED dots and the child-lock icon dim (the lit ones set below)
    WHITE, DIM, ICON = (214, 216, 220), (88, 89, 92), (190, 192, 196)
    colour = np.zeros(ink.shape + (3,), np.uint8)
    colour[:] = WHITE
    colour[220:360, 2280:2430] = DIM                               # the child-lock icon above the display (unlit in dz12)
    n2, lab2, st2, _ = cv2.connectedComponentsWithStats(ink, connectivity=8)
    dots = [st2[i] for i in range(1, n2) if 2880 < st2[i][0] < 4300 and 100 < st2[i][1] < 800 and 14 < st2[i][2] < 40 and 14 < st2[i][3] < 40]
    xs_ = sorted(set(round(d[0] / 100) for d in dots))
    ys_ = sorted(set(round(d[1] / 100) for d in dots))
    print("LED dots", len(dots), "columns", xs_, "rows", ys_)
    # which dots are lit: dz12, read per dot (light grey ink brighter than 150 at the dot's place)
    lit = []
    for x, y, w, h, _ in dots:
        cx, cy = x + w / 2, y + h / 2
        X, S_ = AFF @ np.array([cx, cy, 1.0])
        # panel mm -> photo px (inverse homography)
        v = np.linalg.inv(H12) @ np.array([X, S_, 1.0]); px, py = v[0] / v[2], v[1] / v[2]
        b = PL[round(py) - 2:round(py) + 3, round(px) - 2:round(px) + 3].max()
        on = b > 150
        lit.append(on)
        colour[y - 3:y + h + 3, x - 3:x + w + 3] = WHITE if on else DIM
    print("LED dots lit", sum(lit), "of", len(lit))

    Wp, Hp = round(PANEL_W * HI), round(PANEL_S * HI)
    M = np.float32([[HI * AFF[0, 0], HI * AFF[0, 1], HI * AFF[0, 2]], [-HI * AFF[1, 0], -HI * AFF[1, 1], HI * (PANEL_S - AFF[1, 2])]])
    a = cv2.warpAffine(ink.astype(np.float32), M, (Wp, Hp), flags=cv2.INTER_AREA)
    a = cv2.GaussianBlur(a, (0, 0), 0.35)
    col = np.stack([cv2.warpAffine((colour[..., k].astype(np.float32) * ink), M, (Wp, Hp), flags=cv2.INTER_AREA) for k in range(3)], 2)
    col = cv2.GaussianBlur(col, (0, 0), 0.35)
    rgb = np.where(a[..., None] > 1e-3, col / np.maximum(a[..., None], 1e-3), 0)
    a = np.clip(a, 0, 1)[..., None]
    GROUND = np.array(PANEL_GROUND, np.float32)
    img = Image.fromarray((GROUND * (1 - a) + rgb * a).clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img)

    def m2p(mx, my):
        x, s = AFF @ np.array([mx, my, 1.0])
        return x * HI, (PANEL_S - s) * HI

    def ph2p(X, Y):
        x, s = p2mm(X, Y)
        return x * HI, (PANEL_S - s) * HI

    def phbox(b):
        (ax, ay), (bx, by) = ph2p(b[0], b[3]), ph2p(b[2], b[1])
        return min(ax, bx), min(ay, by), max(ax, bx), max(ay, by)

    # boxes 6, 7 and 8 are printed filled (dz12, dz08): the box outline's area filled light grey, its digit in the ground colour
    arr = np.asarray(img).astype(np.float32)
    for (bcx, bcy) in [(1576, 474), (1576, 714), (1576, 954)]:
        x0, y0 = bcx - 60, bcy - 60
        sub = ink[y0:y0 + 120, x0:x0 + 120]
        n3, lab3, st3, _ = cv2.connectedComponentsWithStats(sub.astype(np.uint8), connectivity=8)
        big = max(range(1, n3), key=lambda j: st3[j][2] * st3[j][3])
        bx_, by_, bw_, bh_, _ = st3[big]
        fill = np.zeros(ink.shape, np.float32)
        fill[y0 + by_ - 1:y0 + by_ + bh_ + 2, x0 + bx_ - 1:x0 + bx_ + bw_ + 2] = 1
        digit = np.zeros(ink.shape, np.float32)
        for j in range(1, n3):
            if j != big:
                digit[y0:y0 + 120, x0:x0 + 120] += (lab3 == j)
        fa = cv2.GaussianBlur(cv2.warpAffine(fill, M, (Wp, Hp), flags=cv2.INTER_AREA), (0, 0), 0.35)[..., None]
        da = cv2.GaussianBlur(cv2.warpAffine(digit, M, (Wp, Hp), flags=cv2.INTER_AREA), (0, 0), 0.35)[..., None]
        arr = arr * (1 - fa) + np.array((206, 208, 212), np.float32) * fa
        arr = arr * (1 - da) + GROUND * da
    img = Image.fromarray(arr.clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(img)
    # the display: "48" lit yellow-green in the manual's two digit places (dz12), the window a little lighter than the ground
    dig = [(960, 541, 983, 578), (987, 541, 1010, 578)]          # the lit segments' extent in dz12 (yellow-green)
    win = phbox((945, 505, 1022, 588))
    d.rounded_rectangle(win, radius=round(1.5 * HI), fill=(24, 24, 27))
    for b, digit in zip(dig, "48"):
        for poly in seven(phbox(b), digit):
            d.polygon(poly, fill=(206, 226, 46))
    # the cycle icons under the display and the child-lock icon above it were in the manual's ink; redraw what the window covered
    arr = np.asarray(img).astype(np.float32)
    keep_icons = ((lab2 > 0) & np.isin(lab2, [j for j in range(1, n2) if 2300 < st2[j][0] < 2700 and (st2[j][1] < 360 or st2[j][1] > 650) and st2[j][1] < 800]))
    ia = cv2.GaussianBlur(cv2.warpAffine(keep_icons.astype(np.float32), M, (Wp, Hp), flags=cv2.INTER_AREA), (0, 0), 0.35)[..., None]
    ic = np.stack([cv2.warpAffine(colour[..., k].astype(np.float32) * keep_icons, M, (Wp, Hp), flags=cv2.INTER_AREA) for k in range(3)], 2)
    ic = cv2.GaussianBlur(ic, (0, 0), 0.35)
    icol = np.where(ia > 1e-3, ic / np.maximum(ia, 1e-3), 0)
    arr = arr * (1 - np.clip(ia, 0, 1)) + icol * np.clip(ia, 0, 1)
    img = Image.fromarray(arr.clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(img)
    # the Power and Start rings: gold, measured on dz12 (outer and inner edge of the gold)
    rings = []
    for cx_, cy_ in [(609.0, 577.0), (1389.0, 577.0)]:
        sub = P[round(cy_) - 45:round(cy_) + 45, round(cx_) - 45:round(cx_) + 45]
        gold = (sub[..., 0] > 140) & (sub[..., 0] - sub[..., 2] > 40)
        ys, xs = np.where(gold)
        gx, gy = round(cx_) - 45 + xs.mean() + 0.5, round(cy_) - 45 + ys.mean() + 0.5
        rr = np.hypot(round(cx_) - 45 + xs + 0.5 - gx, round(cy_) - 45 + ys + 0.5 - gy)
        r0, r1 = np.percentile(rr, 3), np.percentile(rr, 97)
        cx_mm, cs_mm = p2mm(gx, gy)
        k = PANEL_W / (FACE_PX[1, 0] - FACE_PX[0, 0])            # mm per photo px across, at the face's bottom
        kx = PANEL_W / ((FACE_PX[1, 0] + FACE_PX[2, 0] - FACE_PX[0, 0] - FACE_PX[3, 0]) / 2)
        ro, ri = r1 * kx, r0 * kx
        rings.append((cx_mm, cs_mm, ro, ri))
        X, Y = cx_mm * HI, (PANEL_S - cs_mm) * HI
        d.ellipse((X - ro * HI, Y - ro * HI, X + ro * HI, Y + ro * HI), fill=GOLD)
        d.ellipse((X - ri * HI, Y - ri * HI, X + ri * HI, Y + ri * HI), fill=PANEL_GROUND)
        print(f"gold ring at {cx_mm:.1f}, {cs_mm:.1f} mm, r {ri:.1f}-{ro:.1f} mm")
    # the icons inside the rings come from the manual (kept in the ink); paint them again over the ring's ground
    arr = np.asarray(img).astype(np.float32)
    inner = np.zeros(ink.shape, np.uint8)
    for (mcx, mcy) in [(471, 623), (4663, 623)]:
        yy, xx = np.mgrid[0:ink.shape[0], 0:ink.shape[1]]
        inner |= ((np.hypot(xx - mcx, yy - mcy) < 150) & (ink > 0)).astype(np.uint8)
    ia = cv2.GaussianBlur(cv2.warpAffine(inner.astype(np.float32), M, (Wp, Hp), flags=cv2.INTER_AREA), (0, 0), 0.35)[..., None]
    arr = arr * (1 - np.clip(ia, 0, 1)) + np.array(ICON, np.float32) * np.clip(ia, 0, 1)
    img = Image.fromarray(arr.clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(img)

    # LG's mark, the capacity, PROSHIELD MOTOR and the 10 YEAR WARRANTY mark: placed from their ink boxes in dz12
    import tex_lg_mark
    lg = np.asarray(tex_lg_mark.lg_hi(LOGOS, 2400)).astype(np.float32)
    A_ = lg[..., 3] / 255.0
    ys, xs = np.where(A_ > 0.08)
    lg, A_ = lg[ys.min():ys.max() + 1, xs.min():xs.max() + 1], A_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    white = np.clip((lg[..., :3].min(2) - 150) / 70, 0, 1)            # the face's lines: cut out of the silver disc
    al = A_ * (1 - white)
    b = phbox(ink_box(PL, (290, 485, 416, 540)))
    w, h = round(b[2] - b[0]), round(b[3] - b[1])
    img.paste(Image.new("RGB", (w, h), SILVER), (round(b[0]), round(b[1])), Image.fromarray((al * 255).round().astype(np.uint8)).resize((w, h), Image.LANCZOS))
    print("LG mark mm", [round(v / HI, 1) for v in b])
    b = phbox(ink_box(PL, (1526, 658, 1574, 680)))
    set_text(img, CAP, AVENIR, b, WHITE, 5)
    print(CAP, "mm", [round(v / HI, 1) for v in b])
    b = phbox(ink_box(PL, (1590, 658, 1672, 675)))
    set_text(img, "PROSHIELD", AVENIR, b, WHITE, 2)
    b = phbox(ink_box(PL, (1615, 675, 1650, 684)))
    set_text(img, "MOTOR", AVENIR, b, WHITE, 2, track=0.1)
    b = phbox(ink_box(PL, (1673, 652, 1680, 692)))
    d.rectangle(b, fill=WHITE)
    b10 = phbox(ink_box(PL, (1681, 652, 1718, 683)))
    # the "1", then a ring holding YEAR: the 10 drawn as one mark, as LG's badge
    w10 = b10[2] - b10[0]
    d.rectangle((b10[0], b10[1], b10[0] + 0.2 * w10, b10[3]), fill=WHITE)
    rx0 = b10[0] + 0.3 * w10
    d.ellipse((rx0, b10[1], b10[2], b10[3]), fill=WHITE)
    t = 0.17 * (b10[2] - rx0)
    d.ellipse((rx0 + t, b10[1] + t, b10[2] - t, b10[3] - t), fill=PANEL_GROUND)
    cxr, cyr, rr_ = (rx0 + b10[2]) / 2, (b10[1] + b10[3]) / 2, (b10[2] - rx0) / 2 - t
    set_text(img, "YEAR", AVENIR, (cxr - 0.7 * rr_, cyr - 0.22 * rr_, cxr + 0.7 * rr_, cyr + 0.22 * rr_), WHITE, 2)
    b = phbox(ink_box(PL, (1680, 683, 1720, 692)))
    set_text(img, "WARRANTY", AVENIR, b, WHITE, 2, track=0.08)

    geo = {"panel_mm": [PANEL_W, PANEL_S], "rings": [[round(v, 2) for v in r] for r in rings]}
    json.dump(geo, open(os.path.join(DEST, "panel_geo.json"), "w"))
    print("panel geo", geo)
    save(img.resize((round(PANEL_W * 3), round(PANEL_S * 3)), Image.LANCZOS), "panel.jpg", DEST, 90)
    import decal_cut
    decal_cut.cut(img, PANEL_GROUND, DEST, prefix="print")
    if COMPARE:
        Y, X = np.mgrid[0:round(PANEL_S * 3), 0:round(PANEL_W * 3)].astype(np.float32)
        Hinv = np.linalg.inv(H12)
        xm, sm = X / 3, PANEL_S - Y / 3
        den = Hinv[2, 0] * xm + Hinv[2, 1] * sm + Hinv[2, 2]
        Xp = (Hinv[0, 0] * xm + Hinv[0, 1] * sm + Hinv[0, 2]) / den
        Yp = (Hinv[1, 0] * xm + Hinv[1, 1] * sm + Hinv[1, 2]) / den
        ph = cv2.remap(P.astype(np.uint8), Xp.astype(np.float32), Yp.astype(np.float32), cv2.INTER_LINEAR)
        lo = img.resize((ph.shape[1], ph.shape[0]), Image.LANCZOS)
        o = Image.new("RGB", (ph.shape[1], ph.shape[0] * 2 + 10), (128, 128, 128))
        o.paste(Image.fromarray(ph), (0, 0))
        o.paste(lo, (0, ph.shape[0] + 10))
        o.save(os.path.join(COMPARE, f"panel_compare_{MODEL}.png"))


def M_inv(M, x, y):
    """panel px (12 px/mm) -> manual px, through the inverse of the 2 x 3 affine M."""
    A = np.vstack([M, [0, 0, 1]])
    v = np.linalg.inv(A) @ np.array([x, y, 1.0])
    return v[0], v[1]


PANEL_GROUND = (22, 22, 25)               # the console's black glass under the print (dz12: 24-30 on the face)
SILVER = (186, 188, 192)
GOLD = (222, 176, 120)
WHITE = (214, 216, 220)


# ── the energy label: this model's own BEE label, drawn again at 12 px/mm from LG's gallery image -2-v of the same model
# (552 px wide: every word read off it), as tex_lg_tx310.py does: shapes as shapes, words fitted to their ink boxes, only the
# BEE emblem kept as the photo ──
LABEL_W_MM = 64.0       # the site's washer label width; LG's front photo of T80KMOB1Z gives 62-66 mm
LABEL_TEXT = {
    "t80km": {"kwh": "0.0100", "cap": "Load Capacity : 8.0 (kg)", "model": "Model No.: T80KMOB1Z"},
    "t90km": {"kwh": "0.0097", "cap": "Load Capacity : 9.0 (kg)", "model": "Model No.: T90KMOB1Z"},
}


def label():
    src = load("label.jpg", os.path.join(PHOTOS, f"lg_{MODEL}"))
    T = LABEL_TEXT[MODEL]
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
    RED = tuple(int(v) for v in np.median(A[BASE - 40:BASE - 20, X0 + 20:X0 + 40].reshape(-1, 3), 0))
    YEL = tuple(int(v) for v in np.median(A[BASE - 30:BASE - 10, round(CX) - 20:round(CX) + 20].reshape(-1, 3), 0))
    CREAM = tuple(int(v) for v in np.median(A[960:990, 720:880].reshape(-1, 3), 0))
    GREEN = tuple(int(v) for v in np.median(A[GH0 + 4:GH0 + 10, round(CX) - 150:round(CX) - 100].reshape(-1, 3), 0))
    INK = (14, 14, 16)
    print("label colours red", RED, "yellow", YEL, "cream", CREAM, "green", GREEN)

    can = Image.new("RGB", (WL * SS, HL * SS), INK)
    d = ImageDraw.Draw(can)
    rx, ry = (X1 - X0) / 2 - FR, BASE - Y0 - FR
    (ax, ay), (bx, by) = P(CX - rx, BASE - ry), P(CX + rx, BASE + ry)
    d.pieslice((ax, ay, bx, by), 180, 360, fill=RED)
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
    put("MORE STARS", ARIAL_B, (551, 336, 752, 366))
    put("MORE SAVINGS", ARIAL_B, (552, 368, 768, 400))
    put("2024 - 26", ARIAL_B, (410, 430, 910, 524), dark=False, thr=200)
    put("Label Series", ARIAL_B, (488, 526, 826, 582), dark=False, thr=200)
    put("ENERGY CONSUMPTION", ARIAL_BLK, (426, 634, 894, 682), dark=False, thr=200)
    # the figure and its asterisk: the asterisk is the rightmost blob of the band that ends above the figure's foot
    band = (L[708:795, 430:770] < 90).astype(np.uint8)
    nb, lb, sb, _ = cv2.connectedComponentsWithStats(band, connectivity=8)
    blobs = [sb[j] for j in range(1, nb) if sb[j][4] > 30]
    foot = max(b_[1] + b_[3] for b_ in blobs)
    star = max((b_ for b_ in blobs if b_[1] + b_[3] < foot - 15), key=lambda b_: b_[0])
    fig_x1 = max(b_[0] + b_[2] for b_ in blobs if b_[0] < star[0])
    put(T["kwh"], ARIAL_BLK, (430, 708, 430 + fig_x1 + 3, 795))
    put("*", ARIAL_B, (430 + star[0] - 3, 708, 430 + star[0] + star[2] + 3, 708 + star[1] + star[3] + 3))
    put("kWh/kg/cycle", ARIAL_B, (757, 757, 884, 786))
    put("Washing Machine", ARIAL_NB, (414, 840, 630, 880))
    put("Top Load", ARIAL_NB, (705, 840, 835, 880))
    put("LG", ARIAL_NB, (414, 888, 462, 924))
    put(T["cap"], ARIAL_NB, (414, 938, 672, 979))
    put(T["model"], ARIAL_NB, (414, 1000, 664, 1038))
    put("India", ARIAL_NB, (618, 1038, 700, 1072))
    # the footer's three lines of white words: their rows found from the white ink between the emblem and the frame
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
        put(text, ARIAL_B, (468, FT0 + 2 + r0 - 1, 918, FT0 + 2 + r1 + 1), dark=False, thr=200)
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
    save(lab_img, "label.jpg", DEST, 92)
    geo = {"w_mm": LABEL_W_MM, "h_mm": round((Y1 - Y0) / (X1 - X0) * LABEL_W_MM, 2),
           "arch_ry_mm": round((BASE - Y0) / (X1 - X0) * LABEL_W_MM, 2)}
    json.dump(geo, open(os.path.join(DEST, "label_geo.json"), "w"))
    print("label geometry", geo)
    if COMPARE:
        ref = src.crop((X0, Y0, X1, Y1)).resize((WL, HL), Image.LANCZOS)
        o = Image.new("RGB", (WL * 2 + 20, HL), (128, 128, 128))
        o.paste(ref, (0, 0))
        o.paste(lab_img, (WL + 20, 0))
        o.save(os.path.join(COMPARE, f"label_compare_{MODEL}.png"))


# ── the lid's gold flowers: dz08 (straight down, lid shut) taken to the lid's top in plan, the gold lines drawn again sharp ──
LID = {"x": 269.0, "f0": 3.0, "f1": 404.0}            # mm: the lid's half width, its front and back edges (dz13, dz08)
LID_PX = np.float32([[560.5, 1147.0], [1456.5, 1147.0], [1468.0, 489.0], [545.5, 489.0]])   # dz08: front-left, front-right, back-right, back-left
LID_PPM = 5.0
GOLD_PRINT = (196, 150, 86)


def lid():
    im = np.asarray(load("dz08.jpg")).astype(np.float32)
    Wm, Dm = 2 * LID["x"], LID["f1"] - LID["f0"]
    dst = np.float32([[0, Dm], [Wm, Dm], [Wm, 0], [0, 0]]) * 2 * LID_PPM          # rows from the back (row 0) to the front
    Hm = cv2.getPerspectiveTransform(LID_PX, dst)
    W2, H2 = round(Wm * 2 * LID_PPM), round(Dm * 2 * LID_PPM)
    w = cv2.warpPerspective(im, Hm, (W2, H2), flags=cv2.INTER_CUBIC)
    R, G, B = w[..., 0], w[..., 1], w[..., 2]
    # gold: warm and brighter than the black glass; the drum's grey seen through the glass is not warm
    goldness = np.clip(((R - B) - 18) / 40, 0, 1) * np.clip((R - 45) / 50, 0, 1)
    gs = cv2.GaussianBlur(goldness, (0, 0), 1.1)
    a = np.clip((gs - 0.30) / 0.22, 0, 1)
    # keep away from the lid's very edge (the photo's edge highlights)
    m = round(4 * 2 * LID_PPM)
    a[:m] = 0; a[-m:] = 0; a[:, :m] = 0; a[:, -m:] = 0
    a = cv2.resize(a, (W2 // 2, H2 // 2), interpolation=cv2.INTER_AREA)
    q = np.round(a * 15).astype(np.uint8)                 # 16 alpha levels: a small palette PNG
    pal = []
    for k in range(16):
        pal += list(GOLD_PRINT)
    pal += [0, 0, 0] * (256 - 16)
    img = Image.fromarray(q).convert("P") if False else Image.frombytes("P", (q.shape[1], q.shape[0]), q.tobytes())
    img.putpalette(pal)
    trns = bytes([round(k * 255 / 15) for k in range(16)])
    p = os.path.join(BODY, "lid_print.png")
    img.save(p, optimize=True, transparency=trns)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB", "ink", round(float((a > 0.5).mean()) * 100, 1), "%")
    json.dump({"x_mm": LID["x"], "f0_mm": LID["f0"], "f1_mm": LID["f1"], "ppm": LID_PPM}, open(os.path.join(BODY, "lid_geo.json"), "w"))
    if COMPARE:
        ph = cv2.resize(w, (W2 // 2, H2 // 2), interpolation=cv2.INTER_AREA)
        mk = np.zeros_like(ph); mk[:] = 12
        mk = mk * (1 - a[..., None]) + np.array(GOLD_PRINT, np.float32) * a[..., None]
        o = np.concatenate([ph, np.full((ph.shape[0], 10, 3), 128, np.float32), mk], 1)
        Image.fromarray(o.clip(0, 255).astype(np.uint8)).save(os.path.join(COMPARE, "lid_compare.jpg"), quality=88)


# ── sides and back: LG's straight photos resampled to the model's planes (as tex_lg_tx310.py) ──
CAB_D = 542.0          # mm: the cabinet's depth, front to back (dz13: 674.5 px at 1.247 px/mm; dz14: 678 px)
SIDE_H0, SIDE_H1 = 23.0, 770.0


def resample(name, front, back, floor, h0, h1, ppm):
    """A side photo -> texture: columns from the front (xf 0) to the back (xf CAB_D), rows from h1 down to h0 mm.
    front / back: the photo x of the cabinet's front and back edges at rows 400 and 1150 (lines between)."""
    im = np.asarray(load(name))
    Wt, Ht = round(CAB_D * ppm), round((h1 - h0) * ppm)
    Y, X = np.mgrid[0:Ht, 0:Wt].astype(np.float32)
    h = h1 - Y / ppm
    xf = X / ppm
    k = 1.247                                              # px per mm in these photos (1127 px for LG's 904 mm)
    yp = floor - h * k
    t = (yp - 400) / 750
    xF = front[0] + (front[1] - front[0]) * t
    xB = back[0] + (back[1] - back[0]) * t
    xp = xF + (xB - xF) * xf / CAB_D
    out = cv2.remap(im, xp.astype(np.float32), yp.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return Image.fromarray(out)


def sides_and_rear():
    # dz13: the right side, the front at the left; dz14: the left side, the front at the right
    save(resample("dz13.jpg", (645.5, 645.5), (1324.0, 1314.0), 1215.0, SIDE_H0, SIDE_H1, 1.2), "side_r.jpg", BODY, 86)
    save(resample("dz14.jpg", (1367.0, 1365.0), (684.5, 692.0), 1218.0, SIDE_H0, SIDE_H1, 1.2), "side_l.jpg", BODY, 86)
    # dz15: the back; columns from the machine's right (+x, photo left) to its left, h 23 -> 875 mm (k 1.272 px/mm: 687 px for 540)
    im = np.asarray(load("dz15.jpg"))
    ppm, k = 1.25, 1.272
    Wt, Ht = round(540 * ppm), round((875 - 23) * ppm)
    Y, X = np.mgrid[0:Ht, 0:Wt].astype(np.float32)
    h = 875 - Y / ppm
    yp = 1246 - h * k
    t = (yp - 300) / 850
    xl = 661 + 5 * t
    xr = 1350 - 4 * t
    xp = xl + (xr - xl) * X / Wt
    save(Image.fromarray(cv2.remap(im, xp.astype(np.float32), yp.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)), "rear.jpg", BODY, 86)


# ── inside: the pulsator and the drum wall (dz10, from above), the deck round the opening (dz09, straight down, lid up) ──
DZ10_C, DZ10_PR = (976.0, 668.0), 372.0        # the pulsator's centre and rim radius in dz10 px


def inside():
    im = load("dz10.jpg")
    a = np.asarray(im)
    cx, cy = DZ10_C
    R = 400
    save(im.crop((round(cx - R), round(cy - R), round(cx + R), round(cy + R))).resize((768, 768), Image.LANCZOS), "pulsator.jpg", BODY, 86)
    # the embossed drum wall: a band of the right wall (seen edge-on from above, so its dimples are squeezed across: stretched
    # back 2.2 times), grey as the steel, its ends cross-faded so it tiles round the drum and down it
    p = cv2.cvtColor(a[330:730, 1420:1560], cv2.COLOR_RGB2GRAY).astype(np.float32)
    p = cv2.resize(p, (308, 400), interpolation=cv2.INTER_CUBIC)

    def wrap(t, k, axis):
        t = np.moveaxis(t, axis, 0)
        r = np.linspace(0, 1, k)[:, None]
        out = t[:-k].copy()
        out[:k] = t[:k] * r + t[-k:] * (1 - r)
        return np.moveaxis(out, 0, axis)
    p = wrap(wrap(p, 60, 1), 70, 0) * 0.8                  # the photo is lit from above; the drum reads darker in LG's 3/4 photo (gallery 4)
    save(Image.fromarray(np.clip(p, 0, 255).astype(np.uint8)).convert("RGB"), "drum.jpg", BODY, 86)
    # the lint filter (top left in dz10): turned upright
    f = im.crop((505, 240, 700, 470)).rotate(-35, resample=Image.BICUBIC, expand=False)
    save(f.resize((160, 190), Image.LANCZOS), "filter.jpg", BODY, 86)
    # the deck round the opening, straight down (dz09): x = (X - 999.5) / 1.27 mm (the tub ring's centre), xf = (960 - Y) / 1.27 mm.
    # The open lid hides the deck behind Y 505 (xf 358): those rows repeat row 505. The bleach cup's lid (built in 3D, its words
    # drawn again in bleach_top.jpg) and the caution sticker at the front right (too small in LG's photos to read: left out) are
    # filled from the deck round them.
    d9 = np.asarray(load("dz09.jpg")).copy()
    mask = np.zeros(d9.shape[:2], np.uint8)
    cv2.fillPoly(mask, [np.int32([[722, 760], [745, 760], [842, 852], [842, 878], [722, 878]])], 255)
    d9 = cv2.inpaint(d9, mask, 9, cv2.INPAINT_TELEA)
    # the sticker: the deck's own black from just left of it, its edge softened
    st = np.zeros(d9.shape[:2], np.float32)
    cv2.fillPoly(st, [np.int32([[1186, 774], [1300, 726], [1342, 752], [1342, 908], [1186, 908]])], 1.0)
    st = cv2.GaussianBlur(st, (0, 0), 3)[..., None]
    ground = np.median(d9[800:900, 1120:1170].reshape(-1, 3), 0)
    d9 = (d9 * (1 - st) + ground * st).astype(np.uint8)
    C = (650, 440, 1360, 965)
    d9[440:505] = d9[505]
    save(Image.fromarray(d9[C[1]:C[3], C[0]:C[2]]), "deck.jpg", BODY, 86)
    json.dump({"crop": list(C), "cx": 999.5, "front_y": 960, "ppm": 1.27}, open(os.path.join(BODY, "deck_geo.json"), "w"))


BLEACH = {"x0": -212.0, "x1": -132.0, "f0": 70.0, "f1": 150.0}     # mm: the box bleach_top.jpg covers (the cup's lid, dz09)


def bleach():
    """The bleach cup's lid, from above: black, its moulded words 'Liquid Bleach Only' along its front edge (dz09: 46 mm long,
    centred 168 mm left of the middle and 78.5 mm from the front), drawn again at 12 px/mm."""
    B = BLEACH
    Wp, Hp = round((B["x1"] - B["x0"]) * HI), round((B["f1"] - B["f0"]) * HI)
    img = Image.new("RGB", (Wp, Hp), (14, 14, 16))
    cx, cf, w = -168.0, 78.5, 46.0
    box = ((cx - w / 2 - B["x0"]) * HI, (B["f1"] - cf - 2.6) * HI, (cx + w / 2 - B["x0"]) * HI, (B["f1"] - cf + 2.6) * HI)
    set_text(img, "Liquid Bleach Only", ARIAL, box, (118, 118, 122))
    save(img, "bleach_top.jpg", BODY, 90)
    json.dump(B, open(os.path.join(BODY, "bleach_geo.json"), "w"))


def drawer():
    """The detergent drawer's face: plain dark grey (g4 shows no print on it)."""
    face = Image.new("RGB", (64, 32), (22, 22, 25))
    save(face, "drawer_face.jpg", BODY, 88)


if __name__ == "__main__":
    for f in (panel, label, lid, sides_and_rear, inside, bleach, drawer):
        if (not ONLY or f.__name__ in ONLY) and (MODEL == "t80km" or f in (panel, label)):
            f()
