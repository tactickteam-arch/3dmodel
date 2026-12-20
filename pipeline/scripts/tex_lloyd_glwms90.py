"""Textures for the Lloyd GLWMS90HVGEX ElanteXL 9 kg semi-automatic (twin-tub) washing machine, grey and orange.

usage: python3 tex_lloyd_glwms90.py <photos dir> <logos dir> <out dir> [--only console|label|rest]
  photos: pipeline/sources/photos/lloyd_glwms90/ (Lloyd's and Sangeetha's own pictures of this model):
          console_rect.png  the console face from Lloyd's close-up (console.jpg), made square to its own plane at 6 px/mm:
                            an affine map that puts the first and fourth dial centres where Lloyd's straight front picture
                            puts them (-44.5 and +193.3 mm from the machine's middle, x 1.06 for the console standing
                            ~0.45 m behind the front) and stretches the height until the dial rings are round (x 1/0.76).
                            Frame: x -180..360 mm (the machine's middle at 0), y -75..80 mm down the face (0 = dial centres)
          rear.jpg          Sangeetha's picture of the back (1080 px)
          label.png         Lloyd's label graphic for GLWMS90HVGEX
  writes <out dir>/lloyd_glwms90/*

The console print is drawn new at 10 px/mm: the words set again in Avenir Next (the knob names, the dial words that can be
read, LLOYD from Lloyd's SVG, "elante XL - PL", "9.0 kg", "A HAVELLS Brand"), fitted to the boxes they have in the
picture; the dial rings, arcs, ticks and dots are drawn as shapes measured off it; the knob-name icons and the dial words too
small to read for certain keep the picture's own ink, enlarged and smoothed (NOTES.md lists them).
"""
import os
import subprocess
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
P = os.path.join(PHOTOS, "lloyd_glwms90")
D = os.path.join(OUT, "lloyd_glwms90")
os.makedirs(D, exist_ok=True)
rng = np.random.default_rng(90)
AV = "/System/Library/Fonts/Avenir Next.ttc"
BOLD, DEMI, MED, HEAVY = 0, 2, 5, 8
SRCK, K = 6.0, 10.0
X0, Y0 = -180.0, -75.0                       # the rectified picture's top-left, frame mm
FX0, FX1, FY0, FY1 = -180.0, 330.0, -72.0, 66.0   # the console face's frame (texture), frame mm
GLOSS = (14, 13, 15)                         # the console's gloss black between the print
WHITE = (226, 226, 230)
GREYARC = (182, 182, 186)


def save(img, name, q=88):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size)


def console():
    src = np.asarray(Image.open(os.path.join(P, "console_rect.png")).convert("RGB")).astype(np.float32)
    mag = (src[..., 0] > 250) & (src[..., 2] > 250) & (src[..., 1] < 10)
    L = src.max(2)
    L[mag] = 20
    L[src.min(2) > 235] = 20                                        # the white backdrop beyond the console's ends
    bg = cv2.medianBlur(np.clip(L, 0, 255).astype(np.uint8), 41).astype(np.float32)
    W, H = int((FX1 - FX0) * K), int((FY1 - FY0) * K)
    canvas = np.zeros((H, W, 3), np.float32)
    canvas[...] = GLOSS

    def sp(x, y):
        return int(round((x - X0) * SRCK)), int(round((y - Y0) * SRCK))

    def T(x, y):
        return (x - FX0) * K, (y - FY0) * K

    def put(alpha, colour, x0, y0):
        h, w = alpha.shape
        xs0, ys0 = max(0, x0), max(0, y0)
        xs1, ys1 = min(W, x0 + w), min(H, y0 + h)
        if xs1 <= xs0 or ys1 <= ys0:
            return
        a = alpha[ys0 - y0:ys1 - y0, xs0 - x0:xs1 - x0][..., None]
        canvas[ys0:ys1, xs0:xs1] = canvas[ys0:ys1, xs0:xs1] * (1 - a) + np.array(colour, np.float32) * a

    def ink_box(win, rel=0.3):
        x0, y0 = sp(win[0], win[1])
        x1, y1 = sp(win[2], win[3])
        sub = L[y0:y1, x0:x1] - bg[y0:y1, x0:x1]
        pk = sub.max() if sub.size else 0
        if pk < 20:
            return win
        ys, xs = np.where(sub > max(14.0, rel * pk))
        b = (X0 + (x0 + xs.min()) / SRCK, Y0 + (y0 + ys.min()) / SRCK, X0 + (x0 + xs.max() + 1) / SRCK, Y0 + (y0 + ys.max() + 1) / SRCK)
        ww, wh = win[2] - win[0], win[3] - win[1]
        if not (0.4 * ww <= b[2] - b[0] <= 1.15 * ww and 0.35 * wh <= b[3] - b[1] <= 1.15 * wh):
            return win
        return b

    def render(text, font, size=200):
        f = ImageFont.truetype(font[0], size, index=font[1])
        img = Image.new("L", (int(size * 0.9 * len(text) + size * 2), size * 3), 0)
        ImageDraw.Draw(img).text((size * 0.5, size * 2), text, font=f, fill=255, anchor="ls")
        a = np.asarray(img).astype(np.float32) / 255
        ys, xs = np.where(a > 0.02)
        return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

    def fit(alpha, box):
        tx0, ty0 = T(box[0], box[1])
        tx1, ty1 = T(box[2], box[3])
        a = cv2.resize(alpha, (max(1, int(round(tx1 - tx0))), max(1, int(round(ty1 - ty0)))), interpolation=cv2.INTER_AREA)
        return a, int(round(tx0)), int(round(ty0))

    def word(text, win, colour=WHITE, font=(AV, DEMI), box=None):
        b = box or ink_box(win)
        a, x, y = fit(render(text, font), b)
        put(a, colour, x, y)
        return b

    def shape(fn, box, colour, k=6):
        x0, y0, x1, y1 = box
        s = K * k
        w, h = int((x1 - x0) * s) + 2, int((y1 - y0) * s) + 2
        img = Image.new("L", (w, h), 0)
        fn(ImageDraw.Draw(img), w, h, s)
        a = cv2.resize(np.asarray(img).astype(np.float32) / 255, (max(1, w // k), max(1, h // k)), interpolation=cv2.INTER_AREA)
        tx, ty = T(x0, y0)
        put(a, colour, int(round(tx)), int(round(ty)))

    def photo_ink(win, colour, rel=0.5, blur=1.8):
        x0, y0 = sp(win[0], win[1])
        x1, y1 = sp(win[2], win[3])
        sub = np.clip(L[y0:y1, x0:x1] - bg[y0:y1, x0:x1], 0, None)
        big = cv2.resize(sub / max(sub.max(), 1), None, fx=8, fy=8, interpolation=cv2.INTER_CUBIC)
        big = cv2.GaussianBlur(big, (0, 0), blur)
        a = np.clip((big - rel * big.max()) / 0.12 + 0.5, 0, 1)
        a = cv2.resize(a, (int(round((x1 - x0) / SRCK * K)), int(round((y1 - y0) / SRCK * K))), interpolation=cv2.INTER_AREA)
        tx, ty = T(X0 + x0 / SRCK, Y0 + y0 / SRCK)
        put(a, colour, int(round(tx)), int(round(ty)))

    def ring(cx, cy, r, t, colour, a0=0, a1=360):
        """a ring (or an arc from a0 to a1 degrees, clockwise from 3 o'clock as PIL draws) of radius r, stroke t (mm)"""
        def fn(d, w, h, s):
            c = w / 2
            d.arc([c - r * s, c - r * s, c + r * s, c + r * s], a0, a1, fill=255, width=max(1, int(round(t * s))))
        shape(fn, (cx - r - t, cy - r - t, cx + r + t, cy + r + t), colour)

    def dots(cx, cy, r, angles, size, colour, kind="tick"):
        for ang in angles:
            ra = np.radians(ang)
            px, py = cx + r * np.cos(ra), cy + r * np.sin(ra)
            if kind == "dot":
                shape(lambda d, w, h, s: d.ellipse([0, 0, w - 2, h - 2], fill=255), (px - size, py - size, px + size, py + size), colour)
            else:
                def fn(d, w, h, s, ra=ra):
                    c = w / 2
                    dx, dy = np.cos(ra) * size * s, np.sin(ra) * size * s
                    d.line([c - dx, c - dy, c + dx, c + dy], fill=255, width=max(1, int(0.45 * s)))
                shape(fn, (px - size - 0.5, py - size - 0.5, px + size + 0.5, py + size + 0.5), colour)

    def arc_text(text, cx, cy, r, mid, cap, colour, font=(AV, DEMI), lower=False, track=0.12):
        """text along a circle: centred on angle `mid` (degrees, clockwise from 3 o'clock), capitals `cap` mm tall;
        upper half: read clockwise, tops outward; lower=True: read anticlockwise, tops inward (as the dials print it)"""
        f = ImageFont.truetype(font[0], 200, index=font[1])
        widths = [f.getlength(ch) / 200 * cap / 0.72 for ch in text]
        total = sum(widths) + track * cap * (len(text) - 1)
        ang = mid - (1 if not lower else -1) * np.degrees(total / 2 / r)
        for ch, w in zip(text, widths):
            step = np.degrees((w / 2) / r) * (1 if not lower else -1)
            ang += step
            if ch.strip():
                g = render(ch, font)
                gh = cap if ch.isupper() or ch.isdigit() else cap * (g.shape[0] / max(1, g.shape[1])) * (w / cap) * 0.9
                gw = gh * g.shape[1] / g.shape[0]
                gi = cv2.resize(g, (max(1, int(gw * K * 4)), max(1, int(gh * K * 4))), interpolation=cv2.INTER_AREA)
                rot = -(ang + 90) if not lower else -(ang - 90)
                M = cv2.getRotationMatrix2D((gi.shape[1] / 2, gi.shape[0] / 2), rot, 1.0)
                sz = int(max(gi.shape) * 1.5)
                M[0, 2] += sz / 2 - gi.shape[1] / 2; M[1, 2] += sz / 2 - gi.shape[0] / 2
                gr = cv2.warpAffine(gi, M, (sz, sz))
                gr = cv2.resize(gr, (max(1, sz // 4), max(1, sz // 4)), interpolation=cv2.INTER_AREA)
                ra = np.radians(ang)
                px, py = cx + r * np.cos(ra), cy + r * np.sin(ra)
                tx, ty = T(px, py)
                put(gr, colour, int(round(tx - gr.shape[1] / 2)), int(round(ty - gr.shape[0] / 2)))
            ang += step + (1 if not lower else -1) * np.degrees(track * cap / r)

    # the four dials, centres from the rectified picture (x as Lloyd's front picture places them, y on one line); the words
    # on the rings read off Lloyd's close-up (console.jpg) and Sangeetha's (console_sg.jpg); the knob covers the top of each
    C = [(-44.5, -4.6), (35.9, -4.5), (111.7, -4.3), (193.3, -4.9)]
    R = 28.6                                                       # the thin ring (dial rings 57 mm across)
    for cx, cy in C:
        ring(cx, cy, R, 0.42, WHITE)
    cx, cy = C[0]                                                  # drain selector: WASH over the top, the band, DRAIN
    ring(cx, cy, R + 2.4, 1.5, GREYARC, -80, -8)
    arc_text("WASH", cx, cy, R + 2.3, -90, 2.2, WHITE)
    arc_text("DRAIN", cx, cy, R + 2.4, 13, 2.2, WHITE)
    cx, cy = C[1]                                                  # wash timer: ticks round the left and bottom, the band, WASH
    dots(cx, cy, R + 2.6, list(range(55, 216, 8)), 1.0, WHITE)
    dots(cx, cy, R + 2.6, [63, 95, 127, 159, 191], 0.7, WHITE, "dot")
    ring(cx, cy, R + 2.4, 1.6, GREYARC, -78, 40)
    arc_text("WASH", cx, cy, R + 6.2, -22, 2.2, WHITE)
    arc_text("40", cx, cy, R + 6.0, -138, 2.2, WHITE)          # its two tiny words beside it can't be read: left out
    photo_ink((cx + 10.0, cy - 2.0, cx + 18.0, cy + 6.0), WHITE, rel=0.5, blur=2.4)        # the soak mark in the ring
    photo_ink((cx + 7.0, cy - 41.0, cx + 15.0, cy - 33.0), WHITE, rel=0.5, blur=2.4)       # the mark over the band's top
    cx, cy = C[2]                                                  # wash selector
    arc_text("DELICATE \u2022 GENTLE \u2022", cx, cy, R + 2.6, -128, 2.0, WHITE)
    arc_text("INTENSE \u2022 ULTRA+ \u2022", cx, cy, R + 2.6, -40, 2.0, WHITE)
    arc_text("STAIN REMOVER", cx, cy, R + 5.6, -52, 1.8, GREYARC)
    cx, cy = C[3]                                                  # spin timer: the broad band, 10, SPIN DRY, SWIFT DRY
    for a0, a1 in ((-80, 62), (78, 125), (152, 205)):
        ring(cx, cy, R + 3.0, 2.0, GREYARC, a0, a1)
    arc_text("10", cx, cy, R + 6.6, -146, 2.2, WHITE)
    arc_text("SPIN DRY", cx, cy, R + 6.6, -22, 2.0, WHITE)
    arc_text("SWIFT DRY", cx, cy, R + 6.6, 138, 2.0, WHITE, lower=True)
    arc_text("5", cx, cy, R + 6.6, 70, 2.0, WHITE, lower=True)
    # the knob names, each with its icon (the icons are the picture's ink)
    for name, icon, txt in (("DRAIN SELECTOR", (-69.5, -62.0), (-62.5, -23.0)), ("WASH TIMER", (15.0, 22.5), (22.0, 53.5)),
                            ("WASH SELECTOR", (90.8, 98.2), (98.0, 139.0)), ("SPIN TIMER", (177.5, 186.5), (187.0, 214.0))):
        b = ink_box((txt[0], 36.5, txt[1], 49.5))
        yc = (b[1] + b[3]) / 2
        word(name, None, box=(b[0], yc - 1.9, b[2], yc + 1.9))
        photo_ink((icon[0], 36.5, icon[1], 49.5), WHITE, rel=0.45, blur=2.2)
    lg = np.asarray(Image.open(os.path.join(LOGOS, "lloyd.png")).convert("RGBA")).astype(np.float32)[..., 3] / 255
    ys, xs = np.where(lg > 0.02)
    lg = lg[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    b = ink_box((236.5, -24.5, 288.5, -13.5))
    a, x, y = fit(lg, b)
    put(a, WHITE, x, y)
    b = ink_box((244.0, -11.0, 290.5, -2.0))
    bw = b[2] - b[0]
    word("elanté", None, WHITE, (AV, BOLD), box=(b[0], b[1], b[0] + 0.43 * bw, b[3]))
    word("XL", None, WHITE, (AV, HEAVY), box=(b[0] + 0.48 * bw, b[1], b[0] + 0.68 * bw, b[3]))
    word("-", None, WHITE, (AV, BOLD), box=(b[0] + 0.74 * bw, b[1] + 0.45 * (b[3] - b[1]), b[0] + 0.8 * bw, b[1] + 0.62 * (b[3] - b[1])))
    word("PL", None, WHITE, (AV, BOLD), box=(b[0] + 0.86 * bw, b[1], b[2], b[3]))
    word("9.0 kg", (268.5, -1.0, 290.0, 6.0), WHITE, (AV, BOLD))
    b = ink_box((240.0, 35.5, 292.5, 44.5))
    bw = b[2] - b[0]
    word("A", None, WHITE, (AV, DEMI), box=(b[0], b[1] + 0.1 * (b[3] - b[1]), b[0] + 0.065 * bw, b[3]))
    word("HAVELLS", None, WHITE, (AV, HEAVY), box=(b[0] + 0.1 * bw, b[1], b[0] + 0.62 * bw, b[3]))
    word("Brand", None, WHITE, (AV, MED), box=(b[0] + 0.66 * bw, b[1], b[2], b[3]))

    img = Image.fromarray(np.clip(canvas, 0, 255).astype(np.uint8))
    rects = decal_cut.cut(img, GLOSS, D, prefix="print", margin_px=8)
    base = np.zeros((int((FY1 - FY0) * 2), int((FX1 - FX0) * 2), 3), np.float32)
    base[...] = GLOSS
    base += rng.normal(0, 0.5, base.shape[:2])[..., None]
    save(Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)), "console.jpg", 90)
    save(img.resize((img.width // 3, img.height // 3), Image.LANCZOS), "_print_preview.jpg", 85)
    print(rects)


def label():
    subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex_bee_label.py"),
                    os.path.join(P, "label.png"), os.path.join(D, "label.png")], check=True)


def ribs(w, h, base, pitch, name, dark=0.82, light=1.08):
    """a panel with upright ribs at `pitch` mm (Lloyd's pictures: grooves about 27 mm apart on the grey body), 2 px/mm"""
    k = 2
    a = np.zeros((h * k, w * k, 3), np.float32)
    a[...] = base
    x = np.arange(w * k) / k
    ph = (x % pitch) / pitch
    shade = np.where(ph < 0.08, dark, np.where(ph < 0.14, light, 1.0))
    a *= shade[None, :, None]
    a += rng.normal(0, 0.6, a.shape[:2])[..., None]
    save(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), name, 86)


def rest():
    # the grey body (Lloyd's real pictures: (55, 54, 65) at mid height, as the viewer lifts ~15%: 0.87) and the black base
    ribs(820, 521, (48, 47, 56), 27.0, "body_front.jpg")
    ribs(470, 521, (48, 47, 56), 27.0, "body_side.jpg")
    ribs(800, 233, (26, 23, 26), 27.0, "base_front.jpg", dark=0.7, light=1.25)
    # the back: Sangeetha's picture of the back below the orange (x 196-872 px = 830 mm, y 249-946 px = 0.875-0.02 m), with the
    # cord and the plug painted out (they are modelled), its blue cast taken back to the body's grey
    im = np.asarray(Image.open(os.path.join(P, "rear.jpg")).convert("RGB")).astype(np.float32)
    sub = im[249:946, 196:872].copy()
    cord = ((sub.min(2) > 120) & (np.abs(sub[..., 0] - sub[..., 2]) < 30)).astype(np.uint8)
    cord[:60] = 0                                                   # keep the rating stickers at the top left
    cord = cv2.dilate(cord, np.ones((5, 5), np.uint8))
    sub = cv2.inpaint(np.clip(sub, 0, 255).astype(np.uint8), cord, 5, cv2.INPAINT_TELEA).astype(np.float32)
    m = sub.reshape(-1, 3).mean(0)
    target = np.array([48, 47, 56], np.float32)
    sub = sub * (target / np.maximum(m, 1))[None, None, :]
    sub = cv2.resize(np.clip(sub, 0, 255), (830, 855), interpolation=cv2.INTER_CUBIC)
    save(Image.fromarray(sub.astype(np.uint8)), "rear.jpg", 86)
    # the knob tops: gloss black with the paler grip ridge Lloyd's close-up shows
    img = Image.new("RGB", (128, 512), (30, 31, 36))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([44, 30, 84, 120], 18, outline=(88, 90, 98), width=5)
    save(img, "knob.jpg", 88)


if ONLY in (None, "console"):
    console()
if ONLY in (None, "label"):
    label()
if ONLY in (None, "rest"):
    rest()
