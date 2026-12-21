"""Textures for the Lloyd GLWT805EHPMB Estello+ H 8 kg top-load washing machine (Mid Black).

usage: python3 tex_lloyd_glwt805.py <photos dir> <logos dir> <out dir> [--only panel|label|rest]
  photos: pipeline/sources/photos/lloyd_glwt805/ (Lloyd's own pictures of this model on havells.com, 1200 px)
          front_badge.jpg  the front picture with the BEE badge; the console print is about 1 px/mm in it
          label.jpg        Lloyd's label graphic for GLWT805EHPMB
  logos:  logos/lloyd.png (alpha)
  writes <out dir>/lloyd_glwt805/*

ESTIMATED (the picture has no close-up): the console's layout is read off front_badge.jpg (u = 220 + (px - 597) / 1.06 mm
across the 440 mm face, v = (row - 54) / 94 x 96 mm down it). Only what the picture shows plainly is drawn again at 10 px/mm:
the LLOYD wordmark, "Estello H" (the picture shows no readable "+" after it), "A HAVELLS Brand", "8.0 kg", the labels
Water Level, Delay, Start / Pause and Power, the five key frames with their icons, the red power key, the seven-segment
display, the four stage bars and the four water-level marks. Words the picture does not let anyone read (the two program
lists, the heading over the display, the second and fourth key labels, the water-level numbers) are LEFT OFF.
"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import decal_cut  # noqa: E402

args = sys.argv[1:]
ONLY = None
if "--only" in args:
    ONLY = args[args.index("--only") + 1]
    del args[args.index("--only"):args.index("--only") + 2]
PHOTOS, LOGOS, OUT = args[:3]
P = os.path.join(PHOTOS, "lloyd_glwt805")
D = os.path.join(OUT, "lloyd_glwt805")
os.makedirs(D, exist_ok=True)
rng = np.random.default_rng(805)
AV = "/System/Library/Fonts/Avenir Next.ttc"
BOLD, DEMI, MED, REG = 0, 2, 5, 7


def save(img, name, q=88):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size)


K = 10.0                      # texture px per mm
FW, FH = 472.0, 96.0          # the face's print frame: 472 x 96 mm (the face is 472 wide at its foot, 405 at its top)
OFF = 16.0                     # coordinates below are measured across a 440 mm frame; the frame is 16 mm wider each side
GLASS = (26, 26, 28)
INK = (170, 170, 172)
INK2 = (140, 140, 144)
FRAME = (120, 120, 124)
GREEN = (70, 196, 160)
REDKEY = (128, 36, 40)


def panel():
    W, H = int(FW * K), int(FH * K)
    canvas = np.zeros((H, W, 3), np.float32)
    canvas[...] = GLASS
    # the diagonal weave on the two ends of the face (Lloyd's picture shows it behind the LLOYD block and the capacity):
    # 0.8 mm pitch lines at 45 degrees, clipped to the face's trapezoid (203 mm half width at its top, 236 at its foot)
    yy, xx = np.mgrid[0:H, 0:W]
    wv = (((xx + yy) % 8) < 3).astype(np.float32)
    wv = cv2.GaussianBlur(wv, (0, 0), 0.7)
    weave = 44.0 + 28.0 * wv
    uu = xx / K
    half = 202.5 + (236.0 - 202.5) * (yy / K / FH)
    inside = (np.abs(uu - FW / 2) <= half - 0.3) & ((uu < 117.0) | (uu > 371.0))
    canvas[inside] = weave[inside][:, None]

    def put(alpha, colour, x0, y0, off=True):
        h, w = alpha.shape
        if off:
            x0 += int(round(OFF * K))
        xs0, ys0 = max(0, x0), max(0, y0)
        xs1, ys1 = min(W, x0 + w), min(H, y0 + h)
        if xs1 <= xs0 or ys1 <= ys0:
            return
        a = alpha[ys0 - y0:ys1 - y0, xs0 - x0:xs1 - x0][..., None]
        canvas[ys0:ys1, xs0:xs1] = canvas[ys0:ys1, xs0:xs1] * (1 - a) + np.array(colour, np.float32) * a

    def render(text, font, size=200):
        f = ImageFont.truetype(font[0], size, index=font[1])
        img = Image.new("L", (int(size * 0.8 * len(text) + size * 2), size * 3), 0)
        ImageDraw.Draw(img).text((size * 0.5, size * 2), text, font=f, fill=255, anchor="ls")
        a = np.asarray(img).astype(np.float32) / 255
        ys, xs = np.where(a > 0.02)
        return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

    def fit(alpha, box):
        x0, y0, x1, y1 = box
        a = cv2.resize(alpha, (max(1, int(round((x1 - x0) * K))), max(1, int(round((y1 - y0) * K)))), interpolation=cv2.INTER_AREA)
        return a, int(round(x0 * K)), int(round(y0 * K))

    def word(text, box, colour, font=(AV, DEMI)):
        al = render(text, font)
        x0, y0, x1, y1 = box
        sc = min((x1 - x0) / al.shape[1], (y1 - y0) / al.shape[0])             # the font's own proportions, inside the box
        bw, bh = al.shape[1] * sc, al.shape[0] * sc
        cx0, cy0 = (x0 + x1) / 2 - bw / 2, (y0 + y1) / 2 - bh / 2
        a, x, y = fit(al, (cx0, cy0, cx0 + bw, cy0 + bh))
        put(a, colour, x, y)

    def shape(draw_fn, box, colour, k=8):
        x0, y0, x1, y1 = box
        s = K * k
        w, h = int((x1 - x0) * s) + 2, int((y1 - y0) * s) + 2
        img = Image.new("L", (w, h), 0)
        draw_fn(ImageDraw.Draw(img), w, h, s)
        a = cv2.resize(np.asarray(img).astype(np.float32) / 255, (max(1, w // k), max(1, h // k)), interpolation=cv2.INTER_AREA)
        put(a, colour, int(round(x0 * K)), int(round(y0 * K)))

    def frame_box(box, colour, width=0.5, r=2.0):
        shape(lambda d, w, h, s: d.rounded_rectangle([width * s / 2, width * s / 2, w - 2 - width * s / 2, h - 2 - width * s / 2],
                                                       r * s, outline=255, width=int(round(width * s))), box, colour)

    def fill_box(box, colour, r=0.8):
        shape(lambda d, w, h, s: d.rounded_rectangle([0, 0, w - 2, h - 2], r * s, fill=255), box, colour)

    # LLOYD wordmark, "Estello H", "A HAVELLS Brand" (left block)
    lg = np.asarray(Image.open(os.path.join(LOGOS, "lloyd.png")).convert("RGBA")).astype(np.float32)[..., 3] / 255
    ys, xs = np.where(lg > 0.02)
    lg = lg[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    a, x, y = fit(lg, (45.5, 19.5, 93.6, 27.7))
    put(a, INK, x, y)
    word("Estello H", (64.4, 35.3, 93.1, 41.9), INK, (AV, DEMI))
    word("A", (44.5, 70.4, 46.9, 75.7), INK, (AV, MED))
    word("HAVELLS", (48.0, 70.4, 72.0, 75.7), INK, (AV, BOLD))
    word("Brand", (73.0, 70.4, 93.0, 75.7), INK, (AV, MED))
    # the capacity at the right
    word("8.0 kg", (380.4, 27.4, 398.3, 32.6), INK, (AV, DEMI))

    # water-level marks: four rows, a small outlined icon and a green square (the picture shows both)
    for v in (22.1, 29.2, 37.9, 45.8):
        frame_box((148.0, v - 1.6, 151.6, v + 1.6), INK2, 0.35, 0.6)
        fill_box((160.0, v - 1.8, 164.0, v + 1.8), GREEN, 0.5)

    # the program-display area: its bracket rule, the four stage bars and the "88" display
    fill_box((225.0, 26.9, 279.0, 27.4), INK2, 0.2)
    fill_box((225.0, 26.9, 225.5, 31.0), INK2, 0.2)
    fill_box((278.5, 26.9, 279.0, 31.0), INK2, 0.2)
    for v in (30.0, 34.7, 39.4, 44.1):
        fill_box((232.3, v, 240.8, v + 2.4), (6, 6, 7), 0.5)
    fill_box((252.0, 31.6, 274.0, 44.2), (34, 34, 36), 1.5)
    frame_box((252.0, 31.6, 274.0, 44.2), FRAME, 0.4, 1.5)

    def seg(d, w, h, s):
        # two seven-segment "8"s
        for i in range(2):
            x0 = (0.08 + 0.46 * i) * w
            ww, hh, t = 0.38 * w, 0.84 * h, 0.075 * w
            y0 = 0.08 * h
            for (a, b, c, dd) in ((x0 + t, y0, x0 + ww - t, y0 + t), (x0 + t, y0 + hh / 2 - t / 2, x0 + ww - t, y0 + hh / 2 + t / 2), (x0 + t, y0 + hh - t, x0 + ww - t, y0 + hh),
                                  (x0, y0 + t, x0 + t, y0 + hh / 2 - t / 2), (x0 + ww - t, y0 + t, x0 + ww, y0 + hh / 2 - t / 2),
                                  (x0, y0 + hh / 2 + t / 2, x0 + t, y0 + hh - t), (x0 + ww - t, y0 + hh / 2 + t / 2, x0 + ww, y0 + hh - t)):
                d.rectangle([a, b, c, dd], fill=255)
    shape(seg, (254.5, 33.4, 271.5, 42.4), (210, 210, 214))

    # the power key (red-lit) with its label, and the five keys with their icons
    frame_box((322.0, 26.3, 338.0, 43.2), FRAME, 0.5, 2.0)
    fill_box((325.0, 29.3, 335.0, 40.2), REDKEY, 1.0)
    word("Power", (323.5, 44.6, 336.5, 48.0), INK2, (AV, MED))
    keys = [190.3, 234.6, 263.9, 292.7, 328.5]
    for i, cx in enumerate(keys):
        frame_box((cx - 8.0, 61.1, cx + 8.0, 78.5), FRAME, 0.5, 2.2)

        def icon(d, w, h, s, i=i):
            cx_, cy_ = w / 2, h / 2
            t = max(2, int(0.5 * s))
            if i == 0:                                   # water level: a green square
                d.rectangle([cx_ - 2.2 * s, cy_ - 2.2 * s, cx_ + 2.2 * s, cy_ + 2.2 * s], fill=255)
            elif i == 1:                                 # a drop
                d.polygon([(cx_, cy_ - 3.0 * s), (cx_ - 1.8 * s, cy_ + 0.4 * s), (cx_ + 1.8 * s, cy_ + 0.4 * s)], fill=255)
                d.ellipse([cx_ - 1.8 * s, cy_ - 0.4 * s, cx_ + 1.8 * s, cy_ + 3.0 * s], fill=255)
            elif i == 2:                                 # delay: a clock
                d.ellipse([cx_ - 3 * s, cy_ - 3 * s, cx_ + 3 * s, cy_ + 3 * s], outline=255, width=t)
                d.line([cx_, cy_, cx_, cy_ - 2.0 * s], fill=255, width=t)
                d.line([cx_, cy_, cx_ + 1.4 * s, cy_ + 0.8 * s], fill=255, width=t)
            elif i == 3:                                 # a ring with a centre
                d.ellipse([cx_ - 3 * s, cy_ - 3 * s, cx_ + 3 * s, cy_ + 3 * s], outline=255, width=t)
                d.ellipse([cx_ - 1.2 * s, cy_ - 1.2 * s, cx_ + 1.2 * s, cy_ + 1.2 * s], fill=255)
            else:                                        # start / pause
                d.polygon([(cx_ - 3 * s, cy_ - 2.6 * s), (cx_ - 3 * s, cy_ + 2.6 * s), (cx_ - 0.2 * s, cy_)], fill=255)
                d.rectangle([cx_ + 0.9 * s, cy_ - 2.6 * s, cx_ + 1.5 * s, cy_ + 2.6 * s], fill=255)
                d.rectangle([cx_ + 2.3 * s, cy_ - 2.6 * s, cx_ + 2.9 * s, cy_ + 2.6 * s], fill=255)
        shape(icon, (cx - 4.5, 64.0, cx + 4.5, 75.5), GREEN if i == 0 else INK)
    word("Water Level", (181.4, 81.0, 199.3, 84.8), INK2, (AV, MED))
    word("Delay", (257.0, 81.0, 271.0, 84.8), INK2, (AV, MED))
    word("Start / Pause", (319.0, 81.0, 338.0, 84.8), INK2, (AV, MED))

    img = Image.fromarray(np.clip(canvas, 0, 255).astype(np.uint8))
    rects = decal_cut.cut(img, GLASS, D, prefix="print", margin_px=8)
    save(img.resize((2200, 480), Image.LANCZOS), "_print_preview.jpg", 85)

    return rects


def labels():
    import subprocess
    subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex_bee_label.py"),
                    os.path.join(P, "label.jpg"), os.path.join(D, "label.png")], check=True)


BODY = (87, 88, 86)        # Lloyd's front (105, 106, 104 at mid height) less the viewer's lift (0.83)


def emboss_side(name):
    """a side at 1 px/mm, 552 wide (front at the left for the right side) x 793 tall, with the pressed panel's edges as light
    and shade (Lloyd's side pictures show a rounded panel pressed in; ESTIMATED: 45 mm from the front and back, 40 mm below
    the top cover and 60 mm above the plinth)"""
    w, h = 552, 793
    a = np.zeros((h, w, 3), np.float32)
    a[...] = BODY
    a += rng.normal(0, 0.6, (h, w, 1))
    m = Image.new("L", (w * 4, h * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle([45 * 4, 40 * 4, (w - 45) * 4, (h - 60) * 4], 40 * 4, outline=255, width=10)
    edge = cv2.resize(np.asarray(m).astype(np.float32) / 255, (w, h), interpolation=cv2.INTER_AREA)
    lit = np.roll(edge, -2, axis=0) + np.roll(edge, -2, axis=1)
    sh = np.roll(edge, 2, axis=0) + np.roll(edge, 2, axis=1)
    a *= (1 + 0.10 * np.clip(lit - sh, 0, 1) - 0.16 * np.clip(sh - lit, 0, 1))[..., None]
    save(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), name, 86)


def rest():
    emboss_side("side.jpg")
    fc = np.zeros((793, 542, 3), np.float32)
    fc[...] = BODY
    fc += rng.normal(0, 0.6, (793, 542, 1))
    save(Image.fromarray(np.clip(fc, 0, 255).astype(np.uint8)), "front.jpg", 86)
    # the steel drum's wall: punched holes 3 mm across at 7 mm pitch, one 28 x 28 mm tile (4 x 4 holes) at 9 px/mm
    s = 256
    a = np.full((s, s), 156, np.float32)
    for i in range(4):
        for j in range(4):
            cv2.circle(a, (int((i + 0.5) * s / 4), int((j + 0.5) * s / 4)), 14, 42, -1, cv2.LINE_AA)
    a = cv2.GaussianBlur(a, (0, 0), 1.0)
    save(Image.fromarray(np.clip(np.stack([a, a, a * 1.02], 2), 0, 255).astype(np.uint8)), "drum.jpg", 88)


if ONLY in (None, "panel"):
    print(json.dumps(panel()))
if ONLY in (None, "label"):
    labels()
if ONLY in (None, "rest"):
    rest()
