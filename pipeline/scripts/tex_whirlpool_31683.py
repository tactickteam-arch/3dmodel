"""Textures for the Whirlpool Whitemagic Elite 7 kg top-load washer, model code 31683 (Grey).

usage: python3 tex_whirlpool_31683.py              (writes pipeline/tex/whirlpool_31683/)

Source: Whirlpool India's own gallery for 31683 (3072 px renders, pipeline/sources/photos/whirlpool_31683/): top.png is the
machine from straight above, the control panel's print seen almost square on (3.96 px/mm across, 3.4 px/mm up the sloped glass).
The panel's print is the photo's own ink, enlarged 3x (cubic), softened and cut again at half its level (an edge at half the
ink's height), so every letter, key outline, icon and dotted line keeps Whirlpool's own drawing and comes out crisp at 12 px/mm;
the glass ground is drawn black. Written as one picture (panel.jpg, 4 px/mm) and two halves at 12 px/mm (panel_a/b.jpg with
decals.json, laid over the glass by uvDecals), each under 4096 px.
Also: side.jpg (the side's two recessed panels and the handle pocket, drawn as a height map and shaded as the 31671 family's),
drum.jpg (plain brushed steel), impeller.jpg (the dish with its arcs of small holes).
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cv2  # noqa: E402
import numpy as np  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402

import tex_whirlpool_31671 as T  # noqa: E402
import tex_whirlpool_31692 as S  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(HERE, "..", ".."))
PH = os.path.join(SITE, "pipeline/sources/photos/whirlpool_31683")
OUT = os.path.join(SITE, "pipeline/tex/whirlpool_31683")
BODY = (74, 74, 76)
GROUND = (9, 9, 11)
INK = np.array([228, 228, 232], np.float32)

# the panel glass in top.png (px): x 624-2415, y 498-868; 3.957 px/mm across; the print plane stops 6 mm in from the sides and the back
GX0, GX1, GY0, GY1, SXPX = 624, 2415, 498, 868, 3.957
INSET = 6.0
PW_MM = (GX1 - GX0) / SXPX - 2 * INSET          # the print plane's width (mm)
PL_MM = 104.7                                   # its length up the sloped glass (face length 110.7 mm less the 6 mm at the back) ESTIMATED slope 31.9 deg


def panel_ink():
    im = cv2.imread(os.path.join(PH, "top.png"), cv2.IMREAD_UNCHANGED)
    g = im[:, :, :3].max(axis=2).astype(np.float32)
    x0, x1 = int(GX0 + INSET * SXPX), int(GX1 - INSET * SXPX)
    y0, y1 = GY0 + int(6 * 0.857 * SXPX), GY1          # 6 mm of face length at the back, as plan: x cos 31 deg (ESTIMATED slope)
    return g[y0:y1, x0:x1]


def smooth(a):
    a = np.clip(a, 0, 1)
    return a * a * (3 - 2 * a)


def render_print(px_mm):
    g = panel_ink()
    h, w = g.shape
    W, H = int(round(PW_MM * px_mm)), int(round(PL_MM * px_mm))
    up = cv2.resize(g, (W, H), interpolation=cv2.INTER_CUBIC)
    up = cv2.GaussianBlur(up, (0, 0), 0.9 * px_mm / 3.5)
    # the ink's level: the photo's strokes peak at 90-230 (thin ones lower); an edge at half of the local peak
    pk = cv2.dilate(cv2.GaussianBlur(up, (0, 0), 1.5), np.ones((int(px_mm * 1.2) | 1,) * 2, np.uint8))
    pk = np.maximum(pk, 110)
    a = smooth((up - 0.5 * pk) / (0.25 * pk))
    a *= (up > 50)
    # the dim display window (the photo reads a flat 42) stays a dark grey, not ink
    ground = np.maximum(np.array(GROUND, np.float32)[None, None, :], np.where(up < 50, up, 0)[..., None] * 0.95)
    img = ground * (1 - a[..., None]) + INK[None, None, :] * a[..., None]
    return Image.fromarray(img.clip(0, 255).astype(np.uint8))


def panel(out):
    render_print(4.0).save(os.path.join(out, "panel.jpg"), quality=90, optimize=True)
    big = render_print(12.0)
    W = big.width
    a = np.asarray(big).astype(np.float32).max(2)
    lo, hi = W - 4096 + 16, 4096 - 16
    ink = np.convolve((a > 60).sum(0).astype(np.float32), np.ones(25), "same")
    cut = int(lo + np.argmin(ink[lo:hi]))
    rects = {}
    for key, (name, x0, x1) in {"panelA": ("panel_a.jpg", 0, cut), "panelB": ("panel_b.jpg", cut, W)}.items():
        big.crop((x0, 0, x1, big.height)).save(os.path.join(out, name), quality=92, subsampling=0, optimize=True)
        rects[key] = {"file": name, "rect": [x0 / W, 0, x1 / W, 1]}
    with open(os.path.join(out, "decals.json"), "w") as f:
        json.dump(rects, f, indent=1)
    print("panel", big.size, "cut at", cut, "ink there", float(ink[cut]))


def side(out, rng):
    """two recessed rounded panels and the handle pocket in the second (side view in three_quarter/side photos: 4_ and 5_),
    on the decal that spans the side between the cabinet's corners (width d = D - 2R, height h)"""
    D, Hs = 526.0, 690.0
    k = 2.0
    W, H = int(D * k), int(Hs * k)

    def rr(img, u0, v0, u1, v1, r, val):
        pil = Image.fromarray(img)
        d = ImageDraw.Draw(pil)
        d.rounded_rectangle([int(u0 * k), int(H - v1 * k), int(u1 * k), int(H - v0 * k)], radius=int(r * k), fill=val)
        return np.asarray(pil).copy()
    hgt = np.zeros((H, W), np.float32)
    rec = rr(np.zeros((H, W), np.uint8), 77, 59, 213, 483, 4, 255)
    rec = rr(rec, 295, 59, 434, 483, 4, 255)
    hgt -= cv2.GaussianBlur(rec.astype(np.float32) / 255 * 2.2, (0, 0), 1.3 * k)
    pocket = rr(np.zeros((H, W), np.uint8), 321, 338, 413, 360, 8, 255)
    hgt -= cv2.GaussianBlur(pocket.astype(np.float32) / 255 * 5, (0, 0), 1.0 * k)
    img = T.relief_shade(hgt, BODY, 0.9)
    inner = rr(np.zeros((H, W), np.uint8), 325, 342, 409, 356, 5, 255).astype(np.float32) / 255
    inner = cv2.GaussianBlur(inner, (0, 0), 1.0)[..., None]
    img = img * (1 - inner) + (np.array(BODY, np.float32) * 0.35) * inner
    img += rng.normal(0, 0.8, img.shape)
    im = Image.fromarray(img.clip(0, 255).astype(np.uint8)).resize((1024, int(1024 * H / W)), Image.LANCZOS)
    im.save(os.path.join(out, "side.jpg"), quality=88, optimize=True)
    print("side.jpg", im.size)


def drum(out, rng):
    N = 512
    base = np.full((N, N), 176.0, np.float32)
    base += cv2.GaussianBlur(rng.normal(0, 12, (N, N)).astype(np.float32), (0, 0), sigmaX=14, sigmaY=0.6)
    img = np.dstack([base * 0.985, base, base * 1.015])
    Image.fromarray(img.clip(0, 255).astype(np.uint8)).save(os.path.join(out, "drum.jpg"), quality=86, optimize=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    rng = np.random.default_rng(31683)
    panel(OUT)
    side(OUT, rng)
    drum(OUT, rng)
    S.impeller(OUT, {"dish": 188, "holes": (60, 60, 62)}, 0.5)


if __name__ == "__main__":
    main()
