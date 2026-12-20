"""Textures for the Samsung RT56HG7A61SLTL (530 L Bespoke AI double door), in its two colours, EZ Clean Steel (SL) and
Black DOI (B1), written to <out dir>/samsung_rt56/.

usage: python3 tex_samsung_rt56.py <photos dir> <logos dir> <out dir>
  photos: samsung_rt56/labelp_sl_553829003.jpg, labelp_b1_553828972.jpg   Samsung India's straight-on front of each code,
                                                                          with its BEE label
          samsung_rt56/label_sl_553829007.jpg, label_b1_553828978.jpg     Samsung's picture of each code's own BEE label
                                                                          (Model No.: RT56HG7A61SLTL / ...B1TL, 530 L, 306 units/yr)
          samsung_rt56/g_rear_551054503.jpg                               Samsung's rear view
  logos:  samsung.png
  writes:
    door_freezer_<slug>.jpg, door_fridge_<slug>.jpg   each colour's door fronts: Samsung's own front photo with the label
                                                      taken out, its light and dark bands kept (a 2D light field), plus
                                                      horizontal hairlines. No print on them: the label and the wordmark are decals
    side_paint.jpg                                    the painted sides (the same dark grey on both codes' 3/4 photos)
    bee_label_<slug>.png                              each code's own BEE label, die-cut, from Samsung's picture of it
    mark.png                                          the SAMSUNG wordmark in dark ink for the strip across the fridge door
    rear.jpg, bay.jpg, cord_path.json                 the ribbed rear panel with the cord and plug painted out, the open
                                                      compressor bay, and the cord's route read off the rear photo
    back_freezer.png, back_fridge.png, fresh_icons.png  the raised duct panels on the back walls inside, and the Fresh Room's
                                                      three icons, redrawn (vents, Twin Cooling Plus badges, Deodorizing Filter)
    inner_panel.png                                   the main panel on the fridge's right wall, redrawn from Samsung's close-up
    afilter_print.png, easyslide_print.png            the Active Fresh Filter unit's face and "Easy Slide" on the shelf's lip
    bigbox_print.png, icemaker_print.png              tex_samsung_fridge.py's (the open-door photo shows the same prints)
"""
import json
import math
import os
import runpy
import shutil
import sys
import tempfile
from collections import deque

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

PHOTOS, LOGOS, OUT = sys.argv[1:4]
D = os.path.join(OUT, "samsung_rt56")
os.makedirs(D, exist_ok=True)
P = os.path.join(PHOTOS, "samsung_rt56")
rng = np.random.default_rng(56)
H_MM, W_MM = 1855, 790

COLOURS = {
    # front photo, label picture, hairline strength
    "ez-clean-steel": dict(front="labelp_sl_553829003.jpg", label="label_sl_553829007.jpg", hair=3.0),
    "black-doi": dict(front="labelp_b1_553828972.jpg", label="label_b1_553828978.jpg", hair=4.0),
}
# the viewer's own light lifts the top and darkens the foot of a tall door; GAIN corrects the photo's fall for it, tuned by
# comparing the gate's front render with Samsung's photo as ratios of the label's white (NOTES.md). Fractions of the
# door's height from its top.
GAIN = {
    # measured on the gate's front render of each colour at 5/12/20/30/45/60/75/90% of the body's height (render over photo, as ratios of
    # the label's white: 1.14-1.24 for EZ Clean Steel, 1.29-1.49 for Black DOI before this gain); the gain is the inverse
    "ez-clean-steel": dict(fz=[(0.0, 0.85), (0.16, 0.845), (0.39, 0.84), (0.65, 0.837), (1.0, 0.817)],
                           fr=[(0.0, 0.817), (0.2, 0.808), (0.42, 0.827), (0.64, 0.84), (0.86, 0.85), (1.0, 0.855)]),
    "black-doi": dict(fz=[(0.0, 0.75), (0.16, 0.738), (0.39, 0.725), (0.65, 0.699), (1.0, 0.669)],
                      fr=[(0.0, 0.669), (0.2, 0.711), (0.42, 0.743), (0.64, 0.715), (0.86, 0.72), (1.0, 0.725)]),
}


def save(img, name, q=86):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


def brushed(w, h, strength=4.5, streak=180):
    """Horizontal hairline noise (as tex_samsung_rt45.py, copied from prep_textures.py)."""
    n = rng.normal(0, 1, (h, w // 4 + 1))
    n = np.repeat(n, 4, axis=1)[:, :w]
    img = Image.fromarray(((n * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8))
    img = img.filter(ImageFilter.GaussianBlur((streak / 40, 0.4)))
    return (np.asarray(img).astype(float) / 255 - 0.5) * 2 * strength


def body_box(a):
    """top row, floor row (under the feet), and the body's columns at mid height of a straight-on front"""
    dark = a.min(2) < 235
    ys = np.where(dark.any(1))[0]
    mid = (ys.min() + ys.max()) // 2
    xs = np.where(dark[mid])[0]
    return ys.min(), ys.max(), xs.min(), xs.max()


# ── the doors ──
# Samsung's straight-on front photos: body 499 px wide for 790 mm (0.632 px per mm), top row 240, floor row 1413 under the
# feet. Freezer door rows 241-600 (571 mm), the doors' gap 601-608, the silver strip 608-616, the fridge door from 617 to
# its bottom edge, row 1373. The BEE label covers x 1146-1233, rows 310-455 on both codes' photos.
FZ_ROWS, FR_ROWS = (241, 600), (618, 1372)
LAB = (1128, 280, 1252, 470)             # x0, y0, x1, y1: the label and a margin


def door_fields(c):
    src = np.asarray(Image.open(os.path.join(P, c["front"])).convert("RGB")).astype(float)
    y0, y1, x0, x1 = body_box(src)
    # take the label out: each of its rows is filled across from the paint just left and right of it
    lx0, ly0, lx1, ly1 = LAB
    for r in range(ly0, ly1):
        a = src[r, lx0 - 10:lx0 - 2].mean(0)
        b = src[r, lx1 + 2:lx1 + 10].mean(0)
        t = (np.arange(lx0, lx1) - lx0) / (lx1 - lx0)
        src[r, lx0:lx1] = a[None, :] * (1 - t[:, None]) + b[None, :] * t[:, None]
    return src, x0, x1


def doors(slug, c):
    px_mm = 1.3                                          # 1.3 px per mm keeps the GLB inside its budget with two colours
    src, x0, x1 = door_fields(c)
    g = GAIN[slug]

    def door(rows, h_mm, gain, name):
        w, h = round(W_MM * px_mm), round(h_mm * px_mm)
        crop = src[rows[0] + 4:rows[1] - 3, x0 + 5:x1 - 4]
        crop = cv2.GaussianBlur(crop, (0, 0), 3.0)
        img = np.asarray(Image.fromarray(crop.clip(0, 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)).astype(float)
        f = np.arange(h) / (h - 1)
        img *= np.interp(f, *zip(*gain))[:, None, None]
        img += brushed(w, h, c["hair"])[:, :, None]
        out = Image.fromarray(img.clip(0, 255).astype(np.uint8))
        save(out, name, 85)

    door(FZ_ROWS, 572, g["fz"], f"door_freezer_{slug}.jpg")                  # 1283-1855 mm
    door(FR_ROWS, 1218 - 13, g["fr"], f"door_fridge_{slug}.jpg")             # 58-1276 mm, under the 13 mm strip


def side():
    # Samsung's 3/4 views (551054501/502, 551054488/489): the sides read 80 at the top, 90-100 at mid-height and 76 at the foot,
    # the same on both codes
    h, w = 768, 512
    yy = np.linspace(0, 1, h)[:, None]
    base = 78 + 17 * np.exp(-((yy - 0.45) / 0.3) ** 2) - 4 * yy
    speck = Image.fromarray(((rng.normal(0, 1, (h, w)) * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))
    s = (np.asarray(speck).astype(float) / 255 - 0.5) * 3.0
    img = np.stack([base + s, base + s + 1, base + s + 4], axis=2)
    save(Image.fromarray(img.clip(0, 255).astype(np.uint8)), "side_paint.jpg")


def label(src_name, out_name):
    # Samsung's picture of the label: the sticker with its white margin and a thin pink cut line round it. The fill from
    # the border stops at the cut line, and the line itself is trimmed off (as tex_samsung_rt45.py does)
    src = Image.open(os.path.join(P, src_name)).convert("RGB")
    a = np.asarray(src).astype(int)
    ys, xs = np.where(a.min(2) < 225)
    lab = src.crop((xs.min() - 2, ys.min() - 2, xs.max() + 3, ys.max() + 3)).convert("RGBA")
    px = lab.load()
    w, h = lab.size
    seen = np.zeros((h, w), bool)
    q = deque([(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)])
    while q:
        x, y = q.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or seen[y, x]:
            continue
        r, g, b, _ = px[x, y]
        if min(r, g, b) < 238:
            continue
        seen[y, x] = True
        px[x, y] = (r, g, b, 0)
        q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    alpha = np.asarray(lab.getchannel("A").filter(ImageFilter.MinFilter(5)))
    q = lab.convert("RGB").quantize(colors=63, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    idx = np.asarray(q).copy()
    idx[alpha < 128] = 63
    out = Image.frombytes("P", q.size, idx.astype(np.uint8).tobytes())
    out.putpalette(q.getpalette()[:63 * 3] + [255, 255, 255])
    p = os.path.join(D, out_name)
    out.save(p, optimize=True, transparency=bytes([255] * 63 + [0]))
    print("wrote", p, out.size, os.path.getsize(p) // 1024, "KB", "aspect h/w", round(out.height / out.width, 4))


def mark():
    lg = Image.open(os.path.join(LOGOS, "samsung.png")).convert("RGBA")
    a = np.asarray(lg).astype(float)
    out = np.zeros(a.shape, np.uint8)
    out[..., :3] = (52, 55, 61)
    out[..., 3] = (a[..., 3] * 0.95).clip(0, 255).astype(np.uint8)
    save(Image.fromarray(out), "mark.png")


# ── the rear (g_rear_551054503.jpg) ──
# body x 742-1309 (567 px for 790 mm, 0.718 px per mm across), top edge row 159, floor row 1481 (1322 px for 1855 mm,
# 0.713 px per mm up). The compressor bay opens at row 1258; the cabinet floor inside it is 70 mm up (row 1431). The cord
# leaves the cover's connector at (813, 447), runs straight down at x 817, bends at rows 1180-1212 and runs across at row
# 1214 to the plug, centred at (1160, 1214) (read off the photo's dark pixels).
R_X0, R_X1, R_TOP, R_FLOOR, R_BAY, R_BAYFLOOR = 742, 1309, 159, 1481, 1258, 1431
PPM_X, PPM_Y = 567 / 790, 1322 / 1855
CORD = [(813, 447), (817, 470), (817, 600), (817, 750), (817, 900), (817, 1050), (817, 1150), (819, 1186), (826, 1203),
        (842, 1211), (880, 1214), (1000, 1214), (1100, 1214), (1140, 1214)]
PLUG = (1163, 1214)


def rear_y(row):
    return (R_FLOOR - row) / PPM_Y / 1000


def rear():
    src = Image.open(os.path.join(P, "g_rear_551054503.jpg")).convert("RGB")
    a = np.asarray(src).copy()
    mask = np.zeros(a.shape[:2], np.uint8)
    cv2.polylines(mask, [np.array(CORD, np.int32)], False, 255, 13, cv2.LINE_AA)
    cv2.rectangle(mask, (PLUG[0] - 22, PLUG[1] - 21), (PLUG[0] + 24, PLUG[1] + 21), 255, -1)    # plug and its strain relief
    cv2.rectangle(mask, (799, 436), (829, 456), 255, -1)                                        # the cord's connector
    mask = cv2.dilate(mask, np.ones((3, 3), np.uint8))
    clean = cv2.inpaint(a, mask, 5, cv2.INPAINT_TELEA)
    x0, x1 = R_X0 + 6, R_X1 - 6
    panel = clean[R_TOP + 4:R_BAY, x0:x1]
    save(Image.fromarray(panel), "rear.jpg", q=76)
    bay = Image.fromarray(a).crop((R_X0 + 8, R_BAY, R_X1 - 8, R_BAYFLOOR))
    save(bay.resize((bay.width * 2, bay.height * 2), Image.LANCZOS), "bay.jpg")
    xc = (R_X0 + R_X1) / 2
    to_m = lambda x, r: (round(-(x - xc) / PPM_X / 1000, 4), round(rear_y(r), 4))   # seen from behind: x mirrors
    json.dump({"ppm": [PPM_X, PPM_Y], "cord": [to_m(x, r) for x, r in CORD], "plug": to_m(*PLUG), "bay_top": round(rear_y(R_BAY), 4),
               "bay_floor": round(rear_y(R_BAYFLOOR), 4), "cord_d": 0.007, "rear_top": round((R_FLOOR - (R_TOP + 4)) / PPM_Y / 1000, 4)},
              open(os.path.join(D, "cord_path.json"), "w"), indent=1)
    print("wrote cord_path.json; bay top", round(rear_y(R_BAY), 3), "m")


# ── drawing helpers (as tex_samsung_rt45.py) ──
AV = "/System/Library/Fonts/Avenir Next.ttc"
S = 2
INK = (92, 97, 106)


def font(path, px, face=0):
    return ImageFont.truetype(path, round(px * S), index=face)


def rrect(d, box, r, fill=None, outline=None, w=1):
    x0, y0, x1, y1 = [v * S for v in box]
    d.rounded_rectangle((x0, y0, x1, y1), r * S, fill=fill, outline=outline, width=round(w * S))


def text(d, xy, s, f, fill, anchor="mm", stroke=0, stroke_fill=None):
    d.text((xy[0] * S, xy[1] * S), s, font=f, fill=fill, anchor=anchor, stroke_width=round(stroke * S), stroke_fill=stroke_fill)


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


# Positions measured on Samsung's open-door photo (551054505) at its 0.623 px per mm up the front plane, corrected for the
# camera: the back wall is 0.93 times that scale (eye 0.93 m up, level with the middle): X = (px - 910) / 579.4 mm, Y = 0.93 +
# (823.6 - py) / 579.4 m (NOTES.md). Each panel is a box in metres (x from the middle, y above the floor).
FZ_PANEL = (-0.254, 0.259, 1.52, 1.79)
FR_PANEL = (-0.113, 0.126, 0.64, 1.11)


def back_panel(name, box_m, build, alpha=False):
    PX = 4
    x0, x1, y0, y1 = box_m
    w, h = round((x1 - x0) * 1000 * PX), round((y1 - y0) * 1000 * PX)
    img = Image.new("RGBA", (w * S, h * S), (246, 247, 249, 255) if not alpha else (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if not alpha:
        rrect(d, (3, 3, w - 3, h - 3), 14, outline=(226, 229, 233, 255), w=3)
    X = lambda xm: (xm - x0) * 1000 * PX
    Y = lambda ym: (y1 - ym) * 1000 * PX
    build(d, X, Y, PX)
    img = img.resize((w, h), Image.LANCZOS)
    if alpha:
        img.save(os.path.join(D, name), optimize=True)
    else:
        img.convert("RGB").quantize(colors=96, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(os.path.join(D, name), optimize=True)
    print("wrote", os.path.join(D, name), img.size)


def back_freezer():
    def b(d, X, Y, PX):
        th = 8 * PX
        for xa, xb in ((-0.221, -0.161), (-0.148, -0.091), (-0.043, 0.045), (0.093, 0.150), (0.162, 0.221)):     # top row of vents
            vent(d, (X(xa) + X(xb)) / 2, Y(1.775), X(xb) - X(xa), th)
        for xa, xb in ((-0.219, -0.160), (-0.148, -0.091), (0.095, 0.154), (0.164, 0.223)):                      # the row under the shelf
            vent(d, (X(xa) + X(xb)) / 2, Y(1.600), X(xb) - X(xa), th)
        badge(d, X(0.002), Y(1.714), 57 * PX)
    back_panel("back_freezer.png", FZ_PANEL, b)


def back_fridge():
    def b(d, X, Y, PX):
        th = 8 * PX
        for y in (1.070, 0.917):                                   # two pairs of vent slots
            for xa, xb in ((-0.109, -0.062), (0.062, 0.116)):
                vent(d, (X(xa) + X(xb)) / 2, Y(y), X(xb) - X(xa), th)
        badge(d, X(0.0026), Y(1.016), 57 * PX)
        # the Deodorizing Filter plate and the slot under it
        rrect(d, (X(-0.047), Y(0.712), X(0.06), Y(0.672)), 4, fill=(240, 241, 244, 255), outline=(206, 209, 214, 255), w=3)
        text(d, ((X(-0.047) + X(0.06)) / 2 + 3 * PX, Y(0.692)), "Deodorizing", font(AV, 7.2 * PX, 7), (118, 122, 130, 255))
        rrect(d, (X(-0.034), Y(0.6955), X(-0.012), Y(0.6885)), 2, outline=(150, 154, 160, 255), w=2)
        vent(d, (X(-0.07) + X(0.09)) / 2, Y(0.647), X(0.09) - X(-0.07), 9 * PX)
    back_panel("back_fridge.png", FR_PANEL, b)


def fresh_icons():
    # the three Fresh Room icons on the fridge's back wall above the tray (Samsung's close-up g_551054506: a roast, a fish, a steak)
    def b(d, X, Y, PX):
        ink = (96, 100, 108, 255)
        s = 31 * PX
        for i, x in enumerate((-0.037, 0.003, 0.043)):
            cx, cy = X(x), Y(0.5)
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
    back_panel("fresh_icons.png", (-0.06, 0.066, 1.18, 1.22), b, alpha=True)


def afilter():
    # the Active Fresh Filter's face (Samsung's close-up g_551054508): a white square with a ring of dots round the name
    PX = 7
    w = h = 97 * PX
    img = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rrect(d, (0, 0, w, h), 0.16 * w, fill=(246, 247, 249, 255), outline=(222, 225, 230, 255), w=5)
    cx, cy = w / 2, h / 2
    for ring, (r, n, dr) in enumerate(((0.43 * w, 72, 0.011 * w), (0.395 * w, 66, 0.0095 * w))):
        for k in range(n):
            a = 2 * math.pi * k / n + ring * math.pi / n
            x, y = cx + r * math.cos(a), cy + r * math.sin(a)
            d.ellipse(((x - dr) * S, (y - dr) * S, (x + dr) * S, (y + dr) * S), fill=(60, 64, 70, 255))
    d.ellipse(((cx - 0.3 * w) * S, (cy - 0.3 * w) * S, (cx + 0.3 * w) * S, (cy + 0.3 * w) * S), fill=(255, 255, 255, 255), outline=(34, 36, 40, 255), width=round(0.025 * w * S))
    text(d, (cx, cy - 0.055 * w), "Active Fresh", font(AV, 0.092 * w, 7), (40, 43, 48, 255))
    text(d, (cx, cy + 0.055 * w), "Filter", font(AV, 0.092 * w, 7), (40, 43, 48, 255))
    img = img.resize((w, h), Image.LANCZOS)
    img.convert("RGBA").quantize(colors=24, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(os.path.join(D, "afilter_print.png"), optimize=True)
    print("wrote afilter_print.png", img.size)


def easyslide():
    # "Easy Slide" printed on the front lip of the sliding shelf (Samsung's close-up g_551054506), dark grey on white
    PX = 12
    w, h = 100 * PX, 14 * PX
    img = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    text(d, (w / 2 - 3, h / 2), "Easy", font(AV, 0.78 * h, 7), (70, 74, 80, 255), anchor="rm")
    text(d, (w / 2 + 12, h / 2), "Slide", font(AV, 0.78 * h, 0), (70, 74, 80, 255), anchor="lm")
    img = img.resize((w, h), Image.LANCZOS)
    img.save(os.path.join(D, "easyslide_print.png"), optimize=True)
    print("wrote easyslide_print.png", img.size)


def inner_panel():
    # the RT34's drawing (tex_samsung_fridge.py), as Samsung's close-up g_551054506 shows this model's panel: the same words
    # and keys, with the AI Energy leaf where the RT34 has the droplet
    PX = 12
    w, h = 68 * PX, 120 * PX
    img = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rrect(d, (0, 0, w, h), 0.11 * w, fill=(245, 246, 248, 255), outline=(214, 217, 222, 255), w=6)
    rrect(d, (0.035 * w, 0.02 * h, 0.965 * w, 0.98 * h), 0.09 * w, outline=(228, 230, 234, 255), w=3)
    X = lambda f: f * w
    Y = lambda f: f * h
    text(d, (X(0.496), Y(0.105)), "SAMSUNG", font(AV, 70, 0), INK)
    text(d, (X(0.5), Y(0.222)), "Freezer", font(AV, 36, 7), INK)
    text(d, (X(0.5), Y(0.2525)), "Convert", font(AV, 36, 7), INK)
    bx0, bx1, by0, by1 = X(0.412), X(0.595), Y(0.262), Y(0.447)
    line(d, [(bx0, by0 - 2), (bx0, by1), (bx1, by1), (bx1, by0 - 2)], 6, INK)
    line(d, [(bx0, by0 - 2), (bx0 + 40, by0 - 2)], 6, INK)
    line(d, [(bx1 - 40, by0 - 2), (bx1, by0 - 2)], 6, INK)
    dig, deg = font(AV, 94, 5), font(AV, 47, 5)
    for xy, s, f in (((0.645, 0.41), "2", dig), ((0.77, 0.372), "°C", deg), ((0.235, 0.515), "-19", dig), ((0.40, 0.462), "°C", deg)):
        text(d, (X(xy[0]), Y(xy[1])), s, f, (255, 255, 255, 255), stroke=6 if f is dig else 5, stroke_fill=(168, 173, 182, 255))
    # AI Energy leaf (an outlined leaf with its vein)
    cx, cy = X(0.5), Y(0.60)
    pts = []
    for a in range(0, 360, 12):
        t = math.radians(a)
        pts.append((cx + 26 * math.cos(t) * (0.55 + 0.45 * abs(math.sin(t))) , cy + 34 * math.sin(t)))
    pts = [((x - cx) * math.cos(0.7) - (y - cy) * math.sin(0.7) + cx, (x - cx) * math.sin(0.7) + (y - cy) * math.cos(0.7) + cy) for x, y in pts]
    d.polygon([(x * S, y * S) for x, y in pts], fill=(255, 255, 255, 255))
    line(d, pts + [pts[0]], 3, (168, 173, 182, 255))
    line(d, [(cx - 16, cy + 22), (cx + 18, cy - 20)], 3, (168, 173, 182, 255))
    wx, wy = X(0.5), Y(0.70)
    for r in (21, 40, 58):
        d.arc(((wx - r) * S, (wy - r + 18) * S, (wx + r) * S, (wy + r + 18) * S), 225, 315, fill=(168, 173, 182, 255), width=7 * S)
    d.ellipse(((wx - 7) * S, (wy + 28) * S, (wx + 7) * S, (wy + 42) * S), fill=(168, 173, 182, 255))
    ky0, ky1 = Y(0.816), Y(0.915)
    line(d, [(X(0.33), ky0), (X(0.33), ky1)], 5, INK)
    line(d, [(X(0.66), ky0), (X(0.66), ky1)], 5, INK)
    text(d, (X(0.175), Y(0.868)), "Freezer", font(AV, 49, 7), INK)
    text(d, (X(0.495), Y(0.836)), "Freezer", font(AV, 49, 7), INK)
    text(d, (X(0.495), Y(0.868)), "Convert", font(AV, 49, 7), INK)
    text(d, (X(0.495), Y(0.898)), "(3 sec)", font(AV, 35, 7), INK)
    text(d, (X(0.83), Y(0.84)), "Fridge", font(AV, 54, 7), INK)
    text(d, (X(0.83), Y(0.872)), "Power Cool", font(AV, 38, 7), INK)
    text(d, (X(0.83), Y(0.902)), "(3 sec)", font(AV, 35, 7), INK)
    for fx in (0.175, 0.495, 0.83):
        line(d, [(X(fx) - 22, Y(0.935)), (X(fx) + 22, Y(0.935))], 4, (206, 209, 214, 255))
    img = img.resize((w, h), Image.LANCZOS)
    quant(img, "inner_panel.png", 64)
    print("wrote inner_panel.png", img.size)


def quant(img, name, colours):
    """a palette PNG with alpha: keeps the GLB inside its budget; flat ink and flat grounds lose nothing"""
    img.convert("RGBA").quantize(colors=colours, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(os.path.join(D, name), optimize=True)
    print("wrote", name, os.path.getsize(os.path.join(D, name)) // 1024, "KB (", colours, "colours )")


def shared_prints():
    # "Big Box" and "Movable Ice Maker" are on this model too (the open-door photo): the RT34's own drawing script, unchanged
    tmp = tempfile.mkdtemp()
    argv = sys.argv
    sys.argv = ["tex_samsung_fridge.py", tmp]
    try:
        runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex_samsung_fridge.py"), run_name="__main__")
    finally:
        sys.argv = argv
    for n in ("bigbox_print.png", "icemaker_print.png"):
        quant(Image.open(os.path.join(tmp, "samsung", n)), n, 24)
    shutil.rmtree(tmp)


for slug, c in COLOURS.items():
    doors(slug, c)
    label(c["label"], f"bee_label_{slug}.png")
side()
mark()
rear()
back_freezer()
back_fridge()
fresh_icons()
afilter()
easyslide()
inner_panel()
shared_prints()
