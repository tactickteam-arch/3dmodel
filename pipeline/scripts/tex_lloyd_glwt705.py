"""Textures for the Lloyd GLWT705ETRMB Estello Executive 7 kg top-load washing machine (Tinted Black).

usage: python3 tex_lloyd_glwt705.py <photos dir> <logos dir> <out dir> [--only panel|label|rest]
  photos: pipeline/sources/photos/lloyd_glwt705/ (Lloyd's own picture of this model on havells.com and Sangeetha's, the same
          render; 1200 px)
          front.jpg   the only picture of this model: the console strip is about 1.2 px/mm and seen almost edge on
          label.jpg   Lloyd's label graphic for GLWT705ETRMB (2024-26 series with the QR block)
  logos:  logos/lloyd.png (alpha)
  writes <out dir>/lloyd_glwt705/*

ESTIMATED: the console strip's layout is read off front.jpg (u = 250 + (px - 552) / 1.22 mm across the 500 mm strip; v from
the strip's top edge, 60 mm down the slope). Only what the picture shows plainly is drawn again at 10 px/mm: the LLOYD
wordmark, "Executive", "7.0 kg", "A HAVELLS Brand", "Program" (the heading over the program list) and the two key frames
and the two upright rules. Words the picture does not let anyone read (the program list, the key labels, the icons) are
LEFT OFF.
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
P = os.path.join(PHOTOS, "lloyd_glwt705")
D = os.path.join(OUT, "lloyd_glwt705")
os.makedirs(D, exist_ok=True)
rng = np.random.default_rng(705)
AV = "/System/Library/Fonts/Avenir Next.ttc"
BOLD, DEMI, MED, REG = 0, 2, 5, 7


def save(img, name, q=88):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size)


K = 10.0
FW, FH = 500.0, 60.0
GLASS = (16, 16, 18)
INK = (172, 172, 175)
INK2 = (140, 140, 144)
FRAME = (118, 118, 122)


def panel():
    W, H = int(FW * K), int(FH * K)
    canvas = np.zeros((H, W, 3), np.float32)
    canvas[...] = GLASS

    def put(alpha, colour, x0, y0):
        h, w = alpha.shape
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

    def word(text, box, colour, font=(AV, DEMI), align="left"):
        al = render(text, font)
        x0, y0, x1, y1 = box
        sc = min((x1 - x0) / al.shape[1], (y1 - y0) / al.shape[0])
        bw, bh = al.shape[1] * sc, al.shape[0] * sc
        cx0 = x0 if align == "left" else ((x0 + x1) / 2 - bw / 2)
        cy0 = (y0 + y1) / 2 - bh / 2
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

    def frame_box(box, colour, width=0.5, r=1.6):
        shape(lambda d, w, h, s: d.rounded_rectangle([width * s / 2, width * s / 2, w - 2 - width * s / 2, h - 2 - width * s / 2],
                                                       r * s, outline=255, width=int(round(width * s))), box, colour)

    def fill_box(box, colour, r=0.4):
        shape(lambda d, w, h, s: d.rounded_rectangle([0, 0, w - 2, h - 2], r * s, fill=255), box, colour)

    word("Program", (13.0, 15.5, 42.0, 20.0), INK2, (AV, MED))
    frame_box((168.9, 41.0, 189.3, 52.0), FRAME, 0.5, 1.6)
    frame_box((299.0, 41.0, 320.5, 52.0), FRAME, 0.5, 1.6)
    fill_box((144.7, 38.0, 145.2, 54.0), INK2, 0.2)
    fill_box((349.2, 38.0, 349.7, 54.0), INK2, 0.2)
    lg = np.asarray(Image.open(os.path.join(LOGOS, "lloyd.png")).convert("RGBA")).astype(np.float32)[..., 3] / 255
    ys, xs = np.where(lg > 0.02)
    lg = lg[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    a, x, y = fit(lg, (451.6, 3.0, 484.4, 8.6))
    put(a, INK, x, y)
    word("Executive", (452.0, 11.0, 484.0, 15.2), INK, (AV, DEMI))
    word("7.0 kg", (468.0, 22.0, 480.0, 26.6), INK2, (AV, MED))
    word("A", (447.5, 34.0, 449.3, 38.6), INK2, (AV, MED))
    word("HAVELLS", (450.2, 34.0, 468.0, 38.6), INK2, (AV, BOLD))
    word("Brand", (469.0, 34.0, 488.5, 38.6), INK2, (AV, MED))

    img = Image.fromarray(np.clip(canvas, 0, 255).astype(np.uint8))
    rects = decal_cut.cut(img, GLASS, D, prefix="print", margin_px=8)
    save(img.resize((2000, 240), Image.LANCZOS), "_print_preview.jpg", 85)
    return rects


def labels():
    import subprocess
    subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex_bee_label.py"),
                    os.path.join(P, "label.jpg"), os.path.join(D, "label.png")], check=True)


BODY = (34, 35, 32)        # Lloyd's front (37, 38, 35 at mid height) less the viewer's lift (0.83)


def emboss_side(name):
    """a side at 1 px/mm, 552 wide x 685 tall, with a pressed panel's edges as light and shade (ESTIMATED from the Estello+ H's
    side pictures: no picture shows this model's side)"""
    w, h = 552, 685
    a = np.zeros((h, w, 3), np.float32)
    a[...] = BODY
    a += rng.normal(0, 0.5, (h, w, 1))
    m = Image.new("L", (w * 4, h * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle([45 * 4, 40 * 4, (w - 45) * 4, (h - 60) * 4], 40 * 4, outline=255, width=10)
    edge = cv2.resize(np.asarray(m).astype(np.float32) / 255, (w, h), interpolation=cv2.INTER_AREA)
    lit = np.roll(edge, -2, axis=0) + np.roll(edge, -2, axis=1)
    sh = np.roll(edge, 2, axis=0) + np.roll(edge, 2, axis=1)
    a *= (1 + 0.20 * np.clip(lit - sh, 0, 1) - 0.20 * np.clip(sh - lit, 0, 1))[..., None]
    save(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), name, 86)


def rest():
    emboss_side("side.jpg")
    fc = np.zeros((685, 542, 3), np.float32)
    fc[...] = BODY
    fc += rng.normal(0, 0.5, (685, 542, 1))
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
