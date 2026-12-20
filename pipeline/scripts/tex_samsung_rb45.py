"""Textures for the Samsung RB45DG6005B1TL (458 L Bespoke AI bottom-mount, Black DOI), written to <out dir>/samsung_rb45/.

usage: python3 tex_samsung_rb45.py <photos dir> <logos dir> <out dir>
  photos: samsung_rb45/labelp_553820025.jpg   Samsung India's straight-on front of this code, with its BEE label
          samsung_rb45/label_553820042.jpg    Samsung's picture of this model's own BEE label
                                              ("Model No.: RB45DG6005B1TL", 458 L, 295 units/yr)
          samsung_rb45/g_rear_550420437.jpg   Samsung's rear view
  logos:  samsung.png
  writes:
    door_fridge.jpg, door_freezer.jpg   Samsung's own front photo with the label and the wordmark taken out, its light and
                                        dark bands kept (a 2D light field), plus horizontal hairlines
    side_paint.jpg                      the dark grey painted sides (Samsung's side view g_side_550420436)
    bee_label.png                       the BEE label, die-cut, from Samsung's picture of it (about 5 px per mm)
    mark.png                            the SAMSUNG wordmark in light ink, as on the top of the fridge door
    rear.jpg, bay.jpg, cord_path.json   the dimpled rear panel with the cord, plug and connector painted out, the open
                                        compressor bay, and the cord's route and plug read off the rear photo
    back_fridge.png                     "All-Around Cooling" and the vent marks on the fridge's back wall, redrawn
    freshbox_print.png                  "Fresh Box" and its three fruit and vegetable icons on the box's front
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
D = os.path.join(OUT, "samsung_rb45")
os.makedirs(D, exist_ok=True)
P = os.path.join(PHOTOS, "samsung_rb45")
rng = np.random.default_rng(45)
H_MM, W_MM = 1780, 759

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
# Samsung's straight-on front (labelp_553820025.jpg): body 500 px wide for 759 mm (0.659 px per mm), top row 240, floor row 1413
# under the feet. Fridge door rows 241-898 (997 mm), the doors' gap 899-909 (a step with a bright trim line), the freezer door
# rows 910-1378 (710 mm), its bottom edge 1380. The BEE label covers x 1153-1240, rows 310-455; the SAMSUNG wordmark x 1004-1048,
# rows 319-334 (66 mm wide, 131 mm below the top, in the middle).
FR_ROWS, FZ_ROWS = (241, 898), (910, 1378)
LAB = (1135, 284, 1260, 470)             # x0, y0, x1, y1: the label and a margin
MARK = (990, 308, 1064, 346)             # the wordmark and a margin
HAIR = 3.5
# measured on the gate's front render at 5-90% of the body's height (render over photo, as ratios of the label's white: 1.30-1.49 before
# this gain); the gain is the inverse. Fractions of each door's height from its top
GAIN = dict(fr=[(0.0, 0.755), (0.09, 0.749), (0.21, 0.728), (0.36, 0.715), (0.54, 0.687), (0.8, 0.672), (1.0, 0.70)],
            fz=[(0.0, 0.70), (0.1, 0.724), (0.43, 0.758), (0.8, 0.772), (1.0, 0.775)])


def door_field():
    src = np.asarray(Image.open(os.path.join(P, "labelp_553820025.jpg")).convert("RGB")).astype(float)
    y0, y1, x0, x1 = body_box(src)
    # take the label and the wordmark out: each of their rows is filled across from the paint just left and right of them
    for (lx0, ly0, lx1, ly1) in (LAB, MARK):
        for r in range(ly0, ly1):
            a = src[r, lx0 - 10:lx0 - 2].mean(0)
            b = src[r, lx1 + 2:lx1 + 10].mean(0)
            t = (np.arange(lx0, lx1) - lx0) / (lx1 - lx0)
            src[r, lx0:lx1] = a[None, :] * (1 - t[:, None]) + b[None, :] * t[:, None]
    return src, x0, x1


def doors():
    px_mm = 1.3
    src, x0, x1 = door_field()

    def door(rows, h_mm, gain, name):
        w, h = round(W_MM * px_mm), round(h_mm * px_mm)
        crop = src[rows[0] + 4:rows[1] - 3, x0 + 5:x1 - 4]
        crop = cv2.GaussianBlur(crop, (0, 0), 3.0)
        img = np.asarray(Image.fromarray(crop.clip(0, 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)).astype(float)
        f = np.arange(h) / (h - 1)
        img *= np.interp(f, *zip(*gain))[:, None, None]
        img += brushed(w, h, HAIR)[:, :, None]
        save(Image.fromarray(img.clip(0, 255).astype(np.uint8)), name, 85)

    door(FR_ROWS, 1007, GAIN["fr"], "door_fridge.jpg")                         # 773-1780 mm
    door(FZ_ROWS, 711, GAIN["fz"], "door_freezer.jpg")                          # 50-761 mm


def side():
    # Samsung's side view g_side_550420436: the left side reads 118-100 at the top, 88-96 at mid-height and 86-99 at the foot
    h, w = 768, 512
    yy = np.linspace(0, 1, h)[:, None]
    base = 90 + 22 * np.exp(-((yy - 0.1) / 0.18) ** 2) + 4 * np.exp(-((yy - 0.92) / 0.1) ** 2)
    speck = Image.fromarray(((rng.normal(0, 1, (h, w)) * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))
    s = (np.asarray(speck).astype(float) / 255 - 0.5) * 3.0
    img = np.stack([base + s, base + s + 0.5, base + s + 2], axis=2)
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
    out[..., :3] = (212, 214, 220)
    out[..., 3] = (a[..., 3] * 0.9).clip(0, 255).astype(np.uint8)
    save(Image.fromarray(out), "mark.png")


# ── the rear (g_rear_550420437.jpg) ──
# body x 747-1304 (557 px for 759 mm, 0.734 px per mm across), top edge row 181, floor row 1458 (1277 px for 1780 mm, 0.717
# per mm up). The compressor bay's plate starts at row 1292; the cabinet floor inside it is 75 mm up (row 1404). The cord
# leaves the cover's connector at (828, 408), runs straight down at x 832, bends at rows 1262-1286 and runs across at row
# 1288 to the plug, centred at (1233, 1289) (read off the photo's dark pixels).
R_X0, R_X1, R_TOP, R_FLOOR, R_BAY, R_BAYFLOOR = 747, 1304, 181, 1458, 1292, 1404
PPM_X, PPM_Y = 557 / 759, 1277 / 1780
CORD = [(829, 410), (832, 422), (832, 600), (832, 800), (832, 1000), (832, 1200), (832, 1255), (834, 1272), (840, 1281),
        (852, 1286), (900, 1288), (1000, 1289), (1100, 1289), (1190, 1289)]
PLUG = (1233, 1289)


def rear_y(row):
    return (R_FLOOR - row) / PPM_Y / 1000


def rear():
    src = Image.open(os.path.join(P, "g_rear_550420437.jpg")).convert("RGB")
    a = np.asarray(src).copy()
    mask = np.zeros(a.shape[:2], np.uint8)
    cv2.polylines(mask, [np.array(CORD, np.int32)], False, 255, 13, cv2.LINE_AA)
    cv2.rectangle(mask, (PLUG[0] - 26, PLUG[1] - 24), (PLUG[0] + 22, PLUG[1] + 24), 255, -1)    # the round plug
    cv2.rectangle(mask, (814, 398), (846, 422), 255, -1)                                        # the cord's connector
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


# Positions measured on Samsung's empty open-door photo (g_open_frz_550420431) at its front-plane 0.666 px per mm (cabinet top row
# 254, feet row 1420), corrected for the camera: the back wall is 0.93 times that scale (eye 0.89 m up, level with the middle):
# X = (px - 876.7) / 619.4 mm, Y = 0.89 + (827.3 - py) / 619.4 m (NOTES.md).
def back_fridge():
    # a flat print on the fridge's back wall: "All-Around Cooling", two pairs of short vents and the small square grille
    PX = 6
    x0, x1, y0, y1 = -0.15, 0.15, 1.19, 1.64
    w, h = round((x1 - x0) * 1000 * PX), round((y1 - y0) * 1000 * PX)
    img = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    X = lambda xm: (xm - x0) * 1000 * PX
    Y = lambda ym: (y1 - ym) * 1000 * PX
    ink = (84, 88, 96, 255)
    text(d, (X(-0.011), Y(1.598)), "All-Around Cooling", font(AV, 25 * PX, 7), ink)
    for xm in (-0.09, 0.074):                                  # two short vents, and two more lower
        for ym in (1.405, 1.21):
            vent(d, X(xm), Y(ym), 24 * PX, 3.5 * PX, (150, 154, 160, 255))
    cx, cy, s = X(-0.027), Y(1.317), 50 * PX                   # the square grille: 4 x 3 small holes
    rrect(d, (cx - s / 2, cy - s * 0.4, cx + s / 2, cy + s * 0.4), 4 * PX / 2, fill=(236, 238, 241, 255), outline=(190, 194, 200, 255), w=2 * PX / 2)
    for i in range(4):
        for j in range(3):
            xx, yy = cx - s * 0.33 + i * s * 0.22, cy - s * 0.22 + j * s * 0.22
            d.ellipse(((xx - s * 0.035) * S, (yy - s * 0.035) * S, (xx + s * 0.035) * S, (yy + s * 0.035) * S), fill=(150, 154, 160, 255))
    img = img.resize((w, h), Image.LANCZOS)
    quant(img, "back_fridge.png", 24)


def freshbox():
    # "Fresh Box" and its three icons (an orange, an apple and a pepper) on the front of the vegetable box (Samsung's close-up of the
    # box in g_open_frz_550420431: dark ink, the icons in rounded squares)
    PX = 12
    w, h = 90 * PX, 22 * PX
    img = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    ink = (62, 66, 74, 255)
    text(d, (w / 2, 0.24 * h), "Fresh Box", font(AV, 0.34 * h, 7), ink)
    s = 8.5 * PX
    for i, kind in enumerate(("orange", "apple", "pepper")):
        cx, cy = w / 2 + (i - 1) * 11 * PX, 0.72 * h
        rrect(d, (cx - s / 2, cy - s / 2, cx + s / 2, cy + s / 2), s * 0.12, outline=(112, 116, 124, 255), w=1.6)
        r = s * 0.28
        if kind == "pepper":
            d.rounded_rectangle(((cx - r * 0.75) * S, (cy - r) * S, (cx + r * 0.75) * S, (cy + r * 1.1) * S), r * 0.5 * S, outline=ink, width=2 * S)
            line(d, [(cx - r * 0.2, cy - r), (cx - r * 0.2, cy - r * 1.35)], 1.8, ink)
        else:
            d.ellipse(((cx - r) * S, (cy - r + s * 0.05) * S, (cx + r) * S, (cy + r + s * 0.05) * S), outline=ink, width=2 * S)
            line(d, [(cx, cy - r + s * 0.05), (cx + s * 0.1, cy - r - s * 0.12)], 1.8, ink)
    img = img.resize((w, h), Image.LANCZOS)
    quant(img, "freshbox_print.png", 16)


def quant(img, name, colours):
    """a palette PNG with alpha: keeps the GLB inside its budget; flat ink and flat grounds lose nothing"""
    img.convert("RGBA").quantize(colors=colours, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(os.path.join(D, name), optimize=True)
    print("wrote", name, os.path.getsize(os.path.join(D, name)) // 1024, "KB (", colours, "colours )")


doors()
side()
label("label_553820042.jpg", "bee_label.png")
mark()
rear()
back_fridge()
freshbox()
