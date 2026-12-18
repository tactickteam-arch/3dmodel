"""Textures for the Samsung RT38HG5A42 (350 L, 630 x 1780 x 740 mm), written to <out dir>/samsung_rt38/.

usage: python3 tex_samsung_rt38.py <photos dir> <logos dir> <out dir>
  photos (samsung_rt38/, Samsung India's pictures of this model, each code's own):
    <c>_front_<id>.jpg      the straight-on front with the code's BEE label, for c = bx (Luxe Black, RT38HG5A42BXHL),
                            s8 (Elegant Inox, RT38HG5A42S8HL), sl (EZ Clean Steel, RT38HG5A42SLHL)
    bee_cut_<c>.png         each code's own BEE label, die-cut from Samsung's picture of it (its alpha);
                            tex_bee_redraw.py redraws it sharp from bee_redraw/samsung_rt38_<c>.json
    bx_q34_550669135.jpg    3/4 view, the right side (the side paint)
    bx_rear_550669138.jpg   the rear: dimpled panel, the cord, and the vented cover over the compressor bay
    bx_open_550669154.jpg   doors open, empty (positions of the back-wall ducts and the AFF+ panel)
    bx_aff_550669181.jpg    close-up of the Active Fresh Filter+ panel
  writes:
    door_freezer_<slug>.jpg, door_fridge_<slug>.jpg   each colour's fronts: its front photo's light-to-dark fall, row by
                            row, with horizontal hairlines (the label and the wordmark are decals)
    side_paint.jpg          the painted sides (the same on the three colours' 3/4 views)
    mark.png                the SAMSUNG wordmark in dark ink, as on the silver strip across the fridge door
    rear.jpg, cord_path.json  the whole back, the dimpled panel and the bay cover, with the cord painted out; the cord's
                            route and plug read off the rear photo
    back_freezer.png, back_fridge.png, aff_panel.png   the raised duct panels inside, redrawn: vents, the Twin Cooling
                            Plus badges, the grommets, the Fresh Room's three icons, and the Active Fresh Filter+ grille
    inner_panel.png, bigbox_print.png, icemaker_print.png   tex_samsung_fridge.py's (the RT34's) prints, run unchanged
                            into a scratch folder: Samsung's open-door photo and close-ups of this model show the same
                            touch panel, "Big Box" and "Movable Ice Maker" prints; kept as 64-colour PNGs
"""
import json
import math
import os
import runpy
import shutil
import sys
import tempfile

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

PHOTOS, LOGOS, OUT = sys.argv[1:4]
D = os.path.join(OUT, "samsung_rt38")
os.makedirs(D, exist_ok=True)
P = os.path.join(PHOTOS, "samsung_rt38")
rng = np.random.default_rng(38)
H_MM, W_MM = 1780, 630
AV = "/System/Library/Fonts/Avenir Next.ttc"


def save(img, name, q=86):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        if img.mode == "RGBA":
            img = img.quantize(colors=64, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


def load(name):
    return np.asarray(Image.open(os.path.join(P, name)).convert("RGB")).astype(float)


def brushed(w, h, strength, streak=180):
    """Horizontal hairline noise (as tex_samsung_rt45.py)."""
    n = rng.normal(0, 1, (h, w // 4 + 1))
    n = np.repeat(n, 4, axis=1)[:, :w]
    img = Image.fromarray(((n * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8))
    img = img.filter(ImageFilter.GaussianBlur((streak / 40, 0.4)))
    return (np.asarray(img).astype(float) / 255 - 0.5) * 2 * strength


# ── the doors ──
# Samsung's straight-on fronts (1920 x 1280, the body 630 mm across 384 px, 0.610 px per mm; top edge row ~96, floor
# row ~1193). Per colour: the freezer door's rows, the fridge door's brushed face under the 14 mm silver strip (the strip
# and the doors' gap are geometry), the body's columns, and the BEE label's box (x0, y0, x1, y1), beside which each row is
# read left of the label and scaled to the whole row's level (as tex_samsung_rt45.py does).
COLOURS = [  # slug, code, front, freezer rows, fridge rows, body columns, label box, hairline strength
    ("luxe-black", "bx", "bx_front_553820464.jpg", (99, 438), (457, 1161), (768, 1152), (1020, 115, 1132, 306), 6.0),
    ("elegant-inox", "s8", "s8_front_553948962.jpg", (105, 440), (460, 1161), (769, 1154), (1036, 140, 1142, 314), 4.0),
    ("ez-clean-steel", "sl", "sl_front_553820516.jpg", (97, 436), (456, 1163), (769, 1155), (1020, 115, 1132, 306), 4.5),
]
# the viewer's light against the photo's: the same Samsung studio pictures as the RT45's, so its corrections to start
# (fractions of the door's height from its top); checked on the gate's front render against the photo (NOTES.md)
GAIN_FZ = [(0.0, 0.84), (1.0, 0.86)]
GAIN_FR = [(0.0, 0.85), (0.2, 0.81), (1.0, 0.79)]
FZ_MM, FR_MM = 562, 1172 - 14          # the freezer door 1218-1780 mm; the fridge door 40-1212 mm less the strip


def doors(slug, front, fz_rows, fr_rows, cols, lab, strength):
    src = load(front)
    X0, X1 = cols
    bw = X1 - X0
    whole = src[:, int(X0 + 0.05 * bw):int(X0 + 0.95 * bw)].mean(1)
    left = src[:, int(X0 + 0.05 * bw):lab[0] - 8].mean(1)
    k = (whole[lab[3] + 4:lab[3] + 14] / left[lab[3] + 4:lab[3] + 14]).mean(0)
    band = whole.copy()
    band[lab[1]:lab[3] + 4] = left[lab[1]:lab[3] + 4] * k

    # half the density across (the fall runs down, the hairlines across; as the RT34's Elegant Inox fronts), which keeps
    # the three colours' GLB inside its 3.8 MB budget
    def door(rows, h_mm, gain, name, px_mm=1.3):
        w, h = round(W_MM * px_mm / 2), round(h_mm * px_mm)
        f = np.arange(h) / (h - 1)
        hold = 8 / h_mm                                                   # held flat 8 mm from each edge (gap shadows)
        f = np.clip(f, hold, 1 - hold)
        r = rows[0] + f * (rows[1] - rows[0])
        i = np.floor(r).astype(int)
        t = (r - i)[:, None]
        col = band[i] * (1 - t) + band[i + 1] * t
        col *= np.interp(f, *zip(*gain))[:, None]
        img = np.repeat(col[:, None, :], w, axis=1)
        img += brushed(w, h, strength)[:, :, None]
        save(Image.fromarray(img.clip(0, 255).astype(np.uint8)), name)
        return col.mean(0)

    a = door(fz_rows, FZ_MM, GAIN_FZ, f"door_freezer_{slug}.jpg")
    b = door(fr_rows, FR_MM, GAIN_FR, f"door_fridge_{slug}.jpg")
    print(slug, "door means", a.round(1), b.round(1))


def side():
    # Samsung's 3/4 view bx_q34_550669135: the right side, x 1120-1200, reads ~95 near the top, 100-110 at mid-height
    # and ~70 at the foot (the Elegant Inox and EZ Clean Steel 3/4 views read the same within a few levels)
    src = load("bx_q34_550669135.jpg")
    rows = [(150, 400), (400, 700), (700, 950), (950, 1150)]
    m = [src[a:b, 1120:1200].reshape(-1, 3).mean(0) for a, b in rows]
    h, w = 512, 256
    yy = np.linspace(0, 1, h)
    cols = np.stack([np.interp(yy, [0.1, 0.4, 0.65, 0.9], [c[k] for c in m]) for k in range(3)], 1)
    speck = Image.fromarray(((rng.normal(0, 1, (h, w)) * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))
    s = (np.asarray(speck).astype(float) / 255 - 0.5) * 3.0
    img = cols[:, None, :] + s[:, :, None]
    print("side", [c.round(0).tolist() for c in m])
    save(Image.fromarray(img.clip(0, 255).astype(np.uint8)), "side_paint.jpg")


def mark():
    lg = Image.open(os.path.join(LOGOS, "samsung.png")).convert("RGBA")
    a = np.asarray(lg).astype(float)
    out = np.zeros(a.shape, np.uint8)
    out[..., :3] = (52, 55, 61)
    out[..., 3] = (a[..., 3] * 0.95).clip(0, 255).astype(np.uint8)
    img = Image.fromarray(out)
    if img.width > 600:
        img = img.resize((600, round(img.height * 600 / img.width)), Image.LANCZOS)
    save(img, "mark.png")


# ── the rear (bx_rear_550669138.jpg) ──
# body x 745-1174 (429 px for 630 mm, 0.681 px per mm across), top edge row 42, floor row 1235 (1193 px for 1780 mm,
# 0.670 px per mm up). The vented cover over the compressor bay runs from row 1062 to the floor; above it the dimpled
# panel. The cord leaves its connector at (846, 338), runs straight down at x 848, bends at rows 960-1015 and runs across
# at row 1018 to the plug, centred at (1108, 1022).
R_X0, R_X1, R_TOP, R_FLOOR, R_BAY = 745, 1174, 42, 1235, 1062
PPM_X, PPM_Y = 429 / 630, 1193 / 1780
CORD = [(846, 338), (848, 400), (848, 550), (848, 700), (848, 850), (848, 960), (851, 990), (860, 1008), (876, 1016),
        (900, 1018), (980, 1018), (1060, 1019), (1086, 1020)]
PLUG = (1108, 1022)


def rear():
    src = Image.open(os.path.join(P, "bx_rear_550669138.jpg")).convert("RGB")
    a = np.asarray(src).copy()
    mask = np.zeros(a.shape[:2], np.uint8)
    cv2.polylines(mask, [np.array(CORD, np.int32)], False, 255, 13, cv2.LINE_AA)
    cv2.rectangle(mask, (PLUG[0] - 26, PLUG[1] - 18), (PLUG[0] + 22, PLUG[1] + 18), 255, -1)   # plug and its strain relief
    cv2.rectangle(mask, (832, 322), (860, 344), 255, -1)                                        # the cord's connector
    mask = cv2.dilate(mask, np.ones((3, 3), np.uint8))
    clean = cv2.inpaint(a, mask, 5, cv2.INPAINT_TELEA)
    x0, x1 = R_X0 + 4, R_X1 - 4
    panel = Image.fromarray(clean).crop((x0, R_TOP + 3, x1, R_FLOOR - 4))
    # at the photo's own scale, half the width again in height would be 0.67 px per mm: kept, it is a plain dimpled panel
    save(panel, "rear.jpg", q=84)
    xc = (R_X0 + R_X1) / 2
    to_m = lambda x, r: (round(-(x - xc) / PPM_X / 1000, 4), round((R_FLOOR - r) / PPM_Y / 1000, 4))   # seen from behind
    json.dump({"ppm": [PPM_X, PPM_Y], "cord": [to_m(x, r) for x, r in CORD], "plug": to_m(*PLUG),
               "bay_top": round((R_FLOOR - R_BAY) / PPM_Y / 1000, 4), "panel_bottom": round(4 / PPM_Y / 1000, 4),
               "cord_d": 0.008}, open(os.path.join(D, "cord_path.json"), "w"), indent=1)
    print("wrote cord_path.json; bay cover top", round((R_FLOOR - R_BAY) / PPM_Y / 1000, 3), "m")


# ── back-wall duct panels, redrawn (tex_samsung_rt45.py's drawing code, at this model's sizes) ──
S = 2


def font(path, px, face=0):
    return ImageFont.truetype(path, round(px * S), index=face)


def rrect(d, box, r, fill=None, outline=None, w=1):
    x0, y0, x1, y1 = [v * S for v in box]
    d.rounded_rectangle((x0, y0, x1, y1), r * S, fill=fill, outline=outline, width=round(w * S))


def text(d, xy, s, f, fill, anchor="mm"):
    d.text((xy[0] * S, xy[1] * S), s, font=f, fill=fill, anchor=anchor)


def line(d, pts, w, fill):
    d.line([(x * S, y * S) for x, y in pts], fill=fill, width=round(w * S), joint="curve")


def badge(d, cx, cy, r):
    for i in range(14):
        k = i / 13
        col = (int(20 + 40 * k), int(88 + 52 * k), int(190 - 10 * k), 255)
        rr = r * (1 - 0.012 * i)
        d.ellipse(((cx - rr) * S, (cy - rr) * S, (cx + rr) * S, (cy + rr) * S), fill=col)
    ri = r * 0.84
    d.ellipse(((cx - ri) * S, (cy - ri) * S, (cx + ri) * S, (cy + ri) * S), fill=(48, 118, 204, 255))
    for k in range(40):
        a0 = math.radians(k * 9 - 20)
        a1 = a0 + math.radians(3.5 if k % 2 else 2)
        shade = (96, 156, 228, 255) if k % 3 == 0 else (66, 134, 214, 255)
        d.pieslice(((cx - ri) * S, (cy - ri) * S, (cx + ri) * S, (cy + ri) * S), math.degrees(a0), math.degrees(a1), fill=shade)
    rj = r * 0.78
    d.ellipse(((cx - rj) * S, (cy - rj) * S, (cx + rj) * S, (cy + rj) * S), outline=(30, 86, 170, 255), width=round(0.025 * r * S))
    text(d, (cx - r * 0.04, cy + r * 0.04), "Twin Cooling", font(AV, r * 0.2, 0), (255, 255, 255, 255))
    text(d, (cx + r * 0.5, cy - r * 0.2), "Plus", font(AV, r * 0.11, 0), (255, 255, 255, 255))


def vent(d, cx, cy, ln, th, col=(78, 82, 88, 255)):
    rrect(d, (cx - ln / 2, cy - th / 2, cx + ln / 2, cy + th / 2), th / 2, fill=col)


def icon_box(d, cx, cy, s):
    rrect(d, (cx - s / 2, cy - s / 2, cx + s / 2, cy + s / 2), s * 0.12, outline=(112, 116, 124, 255), w=2.4)


def grommet(d, X, Y, PX, x, y, r_mm=20):
    r = r_mm * PX
    d.ellipse((X(x) * S - r * S, Y(y) * S - r * S, X(x) * S + r * S, Y(y) * S + r * S), outline=(150, 154, 160, 255), width=3 * S)


# Positions measured on the open-door photo bx_open_550669154 (the RT34's camera: the body's 1780 mm fills rows 116-1202,
# 0.610 px per mm; eye level row 698, 0.826 m; the back wall reads 0.892 times its size), as boxes in metres (x from the
# duct's middle, y above the floor). The freezer is the RT34's, 70 mm higher; the fridge duct runs from under the ceiling
# down to the Active Fresh Filter+ grille, whose foot is at shelf 2.
FZ_PANEL = (-0.211, 0.211, 1.328, 1.748)
FR_PANEL = (-0.167, 0.167, 0.692, 1.191)
AFF_PANEL = (-0.165, 0.165, 0.640, 0.692)


def back_panel(name, box_m, build, PX=4, quant=96):
    x0, x1, y0, y1 = box_m
    w, h = round((x1 - x0) * 1000 * PX), round((y1 - y0) * 1000 * PX)
    img = Image.new("RGBA", (w * S, h * S), (246, 247, 249, 255))
    d = ImageDraw.Draw(img)
    X = lambda xm: (xm - x0) * 1000 * PX
    Y = lambda ym: (y1 - ym) * 1000 * PX
    build(d, X, Y, PX, w, h)
    img = img.resize((w, h), Image.LANCZOS).convert("RGB").quantize(colors=quant, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    p = os.path.join(D, name)
    img.save(p, optimize=True)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


def back_freezer():
    def b(d, X, Y, PX, w, h):
        rrect(d, (3, 3, w - 3, h - 3), 14, outline=(226, 229, 233, 255), w=3)
        th = 5 * PX
        # three vent slots under the ceiling (photo x 780-817, 844-893, 920-957, rows 205-211)
        for xa, xb in ((-0.164, -0.096), (-0.045, 0.045), (0.094, 0.162)):
            vent(d, (X(xa) + X(xb)) / 2, Y(1.726), X(xb) - X(xa), th)
        badge(d, X(0.0), Y(1.664), 58 * PX)
        vent(d, (X(0.094) + X(0.162)) / 2, Y(1.520), X(0.162) - X(0.094), th)      # the dash right of the middle (rows 318-323)
        grommet(d, X, Y, PX, -0.016, 1.440)
        vent(d, (X(-0.030) + X(0.030)) / 2, Y(1.369), X(0.030) - X(-0.030), th / 2)  # the short dash low down (rows 400-405)
    back_panel("back_freezer.png", FZ_PANEL, b)


def back_fridge():
    def b(d, X, Y, PX, w, h):
        rrect(d, (3, 3, w - 3, h + 40), 14, outline=(226, 229, 233, 255), w=3)    # its foot runs on into the AFF+ grille
        ink = (96, 100, 108, 255)
        th = 5 * PX
        for y in (1.147, 1.035, 0.870):                 # three pairs of vent slots (rows 522-525, 583-586, 672-676)
            for x in (-0.125, 0.124):
                vent(d, X(x), Y(y), 51 * PX, th)
        s = 31 * PX
        for i, x in enumerate((-0.040, -0.004, 0.033)):  # the Fresh Room's three icons (rows 514-536): roast, fish, steak
            cx, cy = X(x), Y(1.145)
            icon_box(d, cx, cy, s)
            if i == 0:
                d.ellipse((int((cx - s * 0.28) * S), int((cy - s * 0.24) * S), int((cx + s * 0.28) * S), int((cy + s * 0.32) * S)), outline=ink, width=2 * S)
                line(d, [(cx + s * 0.12, cy - s * 0.1), (cx + s * 0.3, cy - s * 0.3)], 2.2, ink)
            elif i == 1:
                d.ellipse((int((cx - s * 0.3) * S), int((cy - s * 0.14) * S), int((cx + s * 0.16) * S), int((cy + s * 0.14) * S)), outline=ink, width=2 * S)
                line(d, [(cx + s * 0.16, cy), (cx + s * 0.32, cy - s * 0.15)], 2.2, ink)
                line(d, [(cx + s * 0.16, cy), (cx + s * 0.32, cy + s * 0.15)], 2.2, ink)
                line(d, [(cx + s * 0.32, cy - s * 0.15), (cx + s * 0.32, cy + s * 0.15)], 2.2, ink)
            else:
                d.ellipse((int((cx - s * 0.3) * S), int((cy - s * 0.24) * S), int((cx + s * 0.3) * S), int((cy + s * 0.24) * S)), outline=ink, width=2 * S)
                d.ellipse((int((cx - s * 0.12) * S), int((cy - s * 0.1) * S), int((cx + s * 0.12) * S), int((cy + s * 0.12) * S)), outline=ink, width=2 * S)
        badge(d, X(0.0), Y(0.957), 58 * PX)               # rows 595-659
        grommet(d, X, Y, PX, 0.0, 0.749)                  # row ~740
    back_panel("back_fridge.png", FR_PANEL, b)


def aff_panel():
    # Samsung's close-up bx_aff_550669181: a white grille across the duct's foot, six raised slats each side, and in the
    # middle a light grey plate 74 x 37 mm with "Active Fresh" / "Filter+" in dark ink
    def b(d, X, Y, PX, w, h):
        rrect(d, (2, 2, w - 2, h - 2), 6, fill=(243, 244, 246, 255), outline=(214, 217, 222, 255), w=2.5)
        pw, ph = 74 * PX, 37 * PX
        cx, cy = w / 2, h / 2
        for side in (-1, 1):
            xa, xb = (10 * PX, cx - pw / 2 - 6 * PX) if side < 0 else (cx + pw / 2 + 6 * PX, w - 10 * PX)
            for i in range(6):
                y = 7 * PX + i * (h - 14 * PX) / 5
                rrect(d, (xa, y - 1.6 * PX, xb, y + 1.6 * PX), 1.6 * PX, fill=(206, 209, 214, 255))
                line(d, [(xa + 2 * PX, y + 1.7 * PX), (xb - 2 * PX, y + 1.7 * PX)], 0.7 * PX, (186, 190, 196, 255))
        rrect(d, (cx - pw / 2, cy - ph / 2, cx + pw / 2, cy + ph / 2), 2 * PX, fill=(200, 202, 206, 255), outline=(170, 173, 178, 255), w=1.2 * PX)
        f = font(AV, 6.2 * PX, 5)
        text(d, (cx, cy - 5.2 * PX), "Active Fresh", f, (52, 55, 62, 255))
        text(d, (cx - 2.0 * PX, cy + 5.6 * PX), "Filter", f, (52, 55, 62, 255))
        text(d, (cx + 9.2 * PX, cy + 3.4 * PX), "+", font(AV, 4.6 * PX, 5), (52, 55, 62, 255))
    back_panel("aff_panel.png", AFF_PANEL, b, PX=8, quant=48)


def shared_prints():
    tmp = tempfile.mkdtemp()
    argv = sys.argv
    sys.argv = ["tex_samsung_fridge.py", tmp]
    try:
        runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex_samsung_fridge.py"), run_name="__main__")
    finally:
        sys.argv = argv
    for n in ("inner_panel.png", "bigbox_print.png", "icemaker_print.png"):
        save(Image.open(os.path.join(tmp, "samsung", n)).convert("RGBA"), n)
    shutil.rmtree(tmp)


for slug, c, front, fz, fr, cols, lab, st in COLOURS:
    doors(slug, front, fz, fr, cols, lab, st)
side()
mark()
rear()
back_freezer()
back_fridge()
aff_panel()
shared_prints()
