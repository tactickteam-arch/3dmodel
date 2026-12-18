"""Textures for the Samsung RT41HG6A (396 L, 700 x 1710 x 755 mm), both models on this body, written to <out dir>/samsung_rt41/:
RT41HG6A42 (Active Fresh Filter+, Black DOI B1 and EZ Clean Steel SL) and RT41HG6A22 (Deodorizer, Elegant Inox S8).

usage: python3 tex_samsung_rt41.py <photos dir> <logos dir> <out dir>
  photos (samsung_rt41/, Samsung India's pictures):
    <c>_front_<id>.jpg      each code's straight-on front with its own BEE label (b1 RT41HG6A42B1HL, sl RT41HG6A42SLHL,
                            s8 RT41HG6A22S8HL). The SL front shows this 1710 mm body; the B1 and S8 fronts show the 1790 mm
                            RT45's body (their freezer doors the same 580 mm, their fridge doors 77 mm taller), so their
                            fridge doors' fall is fitted to this model's shorter door (NOTES.md)
    bee_cut_<c>.png         each code's own BEE label, die-cut from Samsung's picture of it; tex_bee_redraw.py redraws it
                            sharp from bee_redraw/samsung_rt41_<c>.json
    sl_q34_550668573.jpg    3/4 view, the right side (the side paint; the same on the three codes' 3/4 views)
    sl_rear_550668252.jpg   the RT41HG6A42's rear: dimpled panel, cord, and the vented cover over the compressor bay
    a22_rear_550663862.jpg  the rear Samsung shows on its RT45HG6A22SLHL page, which is this 1710 mm body with the
                            Deodorizer models' open compressor bay (the RT41HG6A22's own page shows the 1790 mm body's)
    sl_open_550668583.jpg, a22_open_550663863.jpg   open, empty: the back-wall ducts, the Active Fresh Filter+ grille and
                            the Deodorizer's plate, at this body's size
  writes:
    door_freezer_<slug>.jpg, door_fridge_<slug>.jpg   each colour's fronts: its front photo's light-to-dark fall, row by
                            row, with horizontal hairlines (the label and the wordmark are decals)
    side_paint.jpg, mark.png
    rear_a42.jpg, cord_a42.json          the A42's whole back with the cord painted out, the cord's route and plug
    rear_a22.jpg, bay_a22.jpg, cord_a22.json   the A22's panel above the open bay, the bay, the cord's route and plug
    back_freezer.png, back_fridge_a22.png, back_fridge_a42.png, aff_panel.png   the raised duct panels inside, redrawn
                            (tex_samsung_rt45.py's drawing at this model's heights): the A22's duct with the Deodorizer's
                            plate at its foot, the A42's without it, and the A42's Active Fresh Filter+ grille
    inner_panel.png, bigbox_print.png, icemaker_print.png   tex_samsung_fridge.py's (the RT34's) prints, run unchanged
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
D = os.path.join(OUT, "samsung_rt41")
os.makedirs(D, exist_ok=True)
P = os.path.join(PHOTOS, "samsung_rt41")
rng = np.random.default_rng(41)
H_MM, W_MM = 1710, 700
DY = -0.080      # this body against the RT45's: everything from shelf 2 up sits 80 mm lower (NOTES.md)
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
# Samsung's straight-on fronts (1920 x 1280). Per colour: the freezer door's rows, the fridge door's brushed face under
# the silver strip (the strip and the doors' gap are geometry), the body's columns, the pasted BEE label's box
# (x0, y0, x1, y1), beside which each row is read left of the label and scaled to the whole row's level, and the hairline
# strength. SL: body 735-1186 (0.644 px per mm), top row 93, floor 1196, the doors' gap 461-469, the strip 470-478.
# B1 and S8: body 744-1178, the gap 451-458, the strip to row 466 (the 1790 mm body: its freezer door is this model's).
COLOURS = [  # slug, code, front, freezer rows, fridge rows, body columns, label box, hairline strength
    ("black-doi", "b1", "b1_front_553821414.jpg", (99, 449), (468, 1158), (744, 1178), (1048, 140, 1145, 305), 6.0),
    ("ez-clean-steel", "sl", "sl_front_553821597.jpg", (98, 459), (480, 1162), (735, 1186), (1048, 140, 1145, 305), 4.5),
    ("elegant-inox", "s8", "s8_front_553821095.jpg", (98, 450), (470, 1163), (744, 1177), (1048, 140, 1145, 305), 4.0),
]
# the viewer's light against the photo's: the RT45's and RT38's corrections (the same Samsung studio pictures)
GAIN_FZ = [(0.0, 0.84), (1.0, 0.86)]
GAIN_FR = [(0.0, 0.85), (0.2, 0.81), (1.0, 0.79)]
FZ_MM, FR_MM = 577, 1082 - 14          # the freezer door 1133-1710 mm; the fridge door 45-1127 mm less the strip


def doors(slug, front, fz_rows, fr_rows, cols, lab, strength):
    src = load(front)
    X0, X1 = cols
    bw = X1 - X0
    whole = src[:, int(X0 + 0.05 * bw):int(X0 + 0.95 * bw)].mean(1)
    left = src[:, int(X0 + 0.05 * bw):lab[0] - 8].mean(1)
    k = (whole[lab[3] + 4:lab[3] + 14] / left[lab[3] + 4:lab[3] + 14]).mean(0)
    band = whole.copy()
    band[lab[1]:lab[3] + 4] = left[lab[1]:lab[3] + 4] * k

    # half the density across (the fall runs down, the hairlines across), as the RT38's, for the GLB budget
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
    # Samsung's 3/4 view sl_q34_550668573: the right side, x 1170-1235 (the B1 and S8 3/4 views read the same)
    src = load("sl_q34_550668573.jpg")
    rows = [(150, 400), (400, 700), (700, 950), (950, 1150)]
    m = [src[a:b, 1170:1235].reshape(-1, 3).mean(0) for a, b in rows]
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


def clean_cord(a, cord, plug, plug_box, conn):
    mask = np.zeros(a.shape[:2], np.uint8)
    cv2.polylines(mask, [np.array(cord, np.int32)], False, 255, 13, cv2.LINE_AA)
    cv2.rectangle(mask, (plug[0] + plug_box[0], plug[1] + plug_box[1]), (plug[0] + plug_box[2], plug[1] + plug_box[3]), 255, -1)
    cv2.rectangle(mask, conn[:2], conn[2:], 255, -1)
    mask = cv2.dilate(mask, np.ones((3, 3), np.uint8))
    return cv2.inpaint(a, mask, 5, cv2.INPAINT_TELEA)


# ── the A42's rear (sl_rear_550668252.jpg) ──
# body x 702-1217 (515 px for 700 mm across; the side walls' bumps stand a little proud), top edge row 21, floor row
# 1258 (1237 px for 1710 mm, 0.723 px per mm up). The dimpled panel ends at row 1000; below it two ribbed bands and the
# vented cover over the compressor bay, whose top (the bay's ceiling) is row 1052. The cord leaves its connector at
# (816, 338), runs straight down at x 816, bends at rows 985-1019 and runs across at row 1021 to the plug, centred at
# (1145, 1022).
CORD = [(816, 338), (816, 450), (816, 600), (816, 750), (816, 900), (816, 985), (818, 1000), (824, 1012), (836, 1019),
        (860, 1021), (950, 1021), (1050, 1021), (1118, 1022)]
A42 = dict(X0=702, X1=1217, TOP=21, FLOOR=1258, BAY=1052, CORD=CORD, PLUG=(1145, 1022), CONN=(802, 318, 830, 342))
# ── the A22's rear (a22_rear_550663862.jpg, tex_samsung_rt45.py's numbers on the same picture) ──
# body x 704-1215, top edge row 21, floor row 1258 (1237 px, here for this model's 1710 mm). The compressor bay opens at
# row 1058; the cabinet floor inside it at row 1208. Above the bay this picture is the A42's, pixel for pixel: the same
# cord, at x 816 (tex_samsung_rt45.py has it at 809 on this picture, which leaves a trace of it in that model's rear).
A22 = dict(X0=704, X1=1215, TOP=21, FLOOR=1258, BAY=1058, BAYFLOOR=1208, CORD=CORD, PLUG=(1145, 1022), CONN=(802, 318, 830, 342))


def rear(R, src_name, kind):
    a = np.asarray(Image.open(os.path.join(P, src_name)).convert("RGB")).copy()
    clean = clean_cord(a, R["CORD"], R["PLUG"], (-30, -19, 22, 19), R["CONN"])
    ppm_x, ppm_y = (R["X1"] - R["X0"]) / W_MM, (R["FLOOR"] - R["TOP"]) / H_MM
    x0, x1 = R["X0"] + 5, R["X1"] - 5
    xc = (R["X0"] + R["X1"]) / 2
    to_m = lambda x, r: (round(-(x - xc) / ppm_x / 1000, 4), round((R["FLOOR"] - r) / ppm_y / 1000, 4))   # seen from behind
    meta = {"ppm": [ppm_x, ppm_y], "cord": [to_m(x, r) for x, r in R["CORD"]], "plug": to_m(*R["PLUG"]),
            "bay_top": round((R["FLOOR"] - R["BAY"]) / ppm_y / 1000, 4), "cord_d": 0.008}
    if kind == "a42":
        # the whole back as one plate, the dimpled panel and the bay cover, from 4 px above the floor row to the top
        save(Image.fromarray(clean).crop((x0, R["TOP"] + 3, x1, R["FLOOR"] - 4)), "rear_a42.jpg", q=84)
        meta["panel_bottom"] = round(4 / ppm_y / 1000, 4)
    else:
        # the panel above the open bay, and the bay (its back wall's machinery) as its own picture
        save(Image.fromarray(clean).crop((x0, R["TOP"] + 3, x1, R["BAY"])), "rear_a22.jpg", q=84)
        bay = Image.fromarray(a).crop((R["X0"] + 8, R["BAY"], R["X1"] - 8, R["BAYFLOOR"]))
        save(bay.resize((bay.width * 2, bay.height * 2), Image.LANCZOS), "bay_a22.jpg")
        meta["bay_floor"] = round((R["FLOOR"] - R["BAYFLOOR"]) / ppm_y / 1000, 4)
    json.dump(meta, open(os.path.join(D, f"cord_{kind}.json"), "w"), indent=1)
    print(f"wrote cord_{kind}.json; bay top", meta["bay_top"], "m")


# ── back-wall duct panels, redrawn (tex_samsung_rt45.py's drawing code and positions, 80 mm lower) ──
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


def grommet(d, X, Y, PX, x, y, r_mm=22):
    r = r_mm * PX
    d.ellipse((X(x) * S - r * S, Y(y) * S - r * S, X(x) * S + r * S, Y(y) * S + r * S), outline=(150, 154, 160, 255), width=3 * S)


# the RT45's boxes (x from the middle, y above the floor, metres), 80 mm lower; the Active Fresh Filter+ grille measured on
# sl_open_550668583 (x 770-953, rows 816-843: 317 x 47 mm at the back wall), its foot 3 mm above shelf 2
FZ_PANEL = (-0.276, 0.243, 1.311 + DY, 1.758 + DY)
FR_PANEL = (-0.153, 0.165, 0.623 + DY, 1.146 + DY)
AFF_PANEL = (-0.150, 0.162, 0.562, 0.609)


def back_panel(name, box_m, build, PX=4, quant=96):
    x0, x1, y0, y1 = box_m
    w, h = round((x1 - x0) * 1000 * PX), round((y1 - y0) * 1000 * PX)
    img = Image.new("RGBA", (w * S, h * S), (246, 247, 249, 255))
    d = ImageDraw.Draw(img)
    X = lambda xm: (xm - x0) * 1000 * PX
    Y = lambda ym: (y1 - ym - DY) * 1000 * PX if box_m is not AFF_PANEL else (y1 - ym) * 1000 * PX
    build(d, X, Y, PX, w, h)
    img = img.resize((w, h), Image.LANCZOS).convert("RGB").quantize(colors=quant, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    p = os.path.join(D, name)
    img.save(p, optimize=True)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


# the marks below are given at the RT45's heights (tex_samsung_rt45.py); Y() moves them down with the panel
def back_freezer():
    def b(d, X, Y, PX, w, h):
        rrect(d, (3, 3, w - 3, h - 3), 14, outline=(226, 229, 233, 255), w=3)
        th = 5 * PX / 2 * 2
        for xa, xb in ((-0.237, -0.180), (-0.162, -0.106), (-0.048, 0.042), (0.089, 0.146), (0.160, 0.224)):
            vent(d, (X(xa) + X(xb)) / 2, Y(1.738), X(xb) - X(xa), th)
        badge(d, X(-0.005), Y(1.679), 58 * PX)
        grommet(d, X, Y, PX, -0.007, 1.391)
        vent(d, (X(-0.092) + X(-0.045)) / 2, Y(1.333), X(-0.045) - X(-0.092), th / 2)
        vent(d, (X(0.035) + X(0.193)) / 2, Y(1.333), X(0.193) - X(0.035), th / 2)
    back_panel("back_freezer.png", FZ_PANEL, b)


def fridge_marks(d, X, Y, PX):
    ink = (96, 100, 108, 255)
    th = 5 * PX
    for y in (1.130, 1.016, 0.849):                 # three pairs of vent slots
        for x in (-0.139, 0.122):
            vent(d, X(x), Y(y), 47 * PX, th)
    s = 31 * PX
    for i, x in enumerate((-0.055, -0.012, 0.028)):  # the Fresh Room's three icons: roast, fish, steak
        cx, cy = X(x), Y(1.119)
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
    badge(d, X(-0.005), Y(0.938), 58 * PX)
    grommet(d, X, Y, PX, -0.005, 0.726)


def back_fridge_a22():
    # the Deodorizer models: a light plate across the duct's foot with a slot (sl/a22 open photos: rows 815-843)
    def b(d, X, Y, PX, w, h):
        rrect(d, (3, 3, w - 3, h - 3), 14, outline=(226, 229, 233, 255), w=3)
        fridge_marks(d, X, Y, PX)
        rrect(d, (X(-0.150), Y(0.666), X(0.162), Y(0.625)), 6, fill=(240, 241, 244, 255), outline=(206, 209, 214, 255), w=3)
        line(d, [(X(-0.12), Y(0.645)), (X(0.13), Y(0.645))], 2.2, (190, 194, 200, 255))
    back_panel("back_fridge_a22.png", FR_PANEL, b)


def back_fridge_a42():
    # the Active Fresh Filter+ models: the same duct; the grille in front of its foot is its own part (aff_panel.png)
    def b(d, X, Y, PX, w, h):
        rrect(d, (3, 3, w - 3, h - 3), 14, outline=(226, 229, 233, 255), w=3)
        fridge_marks(d, X, Y, PX)
    back_panel("back_fridge_a42.png", FR_PANEL, b)


def aff_panel():
    # Samsung's close-up sl_aff_550668251 and the open photo: a white grille, four slats each side, and in the middle a
    # light grey plate 75 x 31 mm with "Active Fresh" / "Filter+" in dark ink
    def b(d, X, Y, PX, w, h):
        rrect(d, (2, 2, w - 2, h - 2), 6, fill=(243, 244, 246, 255), outline=(214, 217, 222, 255), w=2.5)
        pw, ph = 75 * PX, 31 * PX
        cx, cy = w / 2, h / 2
        for side in (-1, 1):
            xa, xb = (10 * PX, cx - pw / 2 - 6 * PX) if side < 0 else (cx + pw / 2 + 6 * PX, w - 10 * PX)
            for i in range(4):
                y = 10 * PX + i * (h - 20 * PX) / 3
                rrect(d, (xa, y - 1.8 * PX, xb, y + 1.8 * PX), 1.8 * PX, fill=(206, 209, 214, 255))
                line(d, [(xa + 2 * PX, y + 1.9 * PX), (xb - 2 * PX, y + 1.9 * PX)], 0.7 * PX, (186, 190, 196, 255))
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
rear(A42, "sl_rear_550668252.jpg", "a42")
rear(A22, "a22_rear_550663862.jpg", "a22")
back_freezer()
back_fridge_a22()
back_fridge_a42()
aff_panel()
shared_prints()
