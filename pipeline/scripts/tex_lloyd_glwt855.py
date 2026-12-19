"""Textures for the Lloyd GLWT855N12CB Novante IOT 8.5 kg top-load washing machine (Copper Blush) and its Satin Steel
colour GLWT855N12SS.

usage: python3 tex_lloyd_glwt855.py <photos dir> <logos dir> <out dir> [--only panel|label|rest]
  photos: pipeline/sources/photos/lloyd_glwt855/ (Lloyd's own pictures of this model on havells.com, 1200 px):
          panel_rect.png  the console glass rectified to its own plane at 6 px/mm, 475 x 120 mm: Lloyd's console close-up
                          (panel_close.jpg) warped onto Lloyd's 3/4 picture (open_34.jpg), which was rectified from the
                          glass's four corners; the vertical scale checked by the LLOYD wordmark's own aspect (5.9:1 in
                          the picture, 6.0:1 in Lloyd's SVG). rect mm = px / 6; the panel's frame below is rect y - 5.
          label_cb.png / label_ss.png  Lloyd's label graphics for GLWT855N12CB / GLWT855N12SS
  logos:  pipeline/sources/logos/lloyd.svg is rasterised by the builder's helper; here logos/lloyd.png (alpha) is used.
  writes <out dir>/lloyd_glwt855/*

The console print is drawn new at 10 px/mm: every word is set again in Avenir Next, fitted to the box the word has in the
rectified picture, in its own colour (white, grey, orange, cyan); the button frames, the display, the bars, the rules and
the power / start / download / wi-fi symbols are drawn as shapes; the small pictograms (water level, wash strength, the
display's status icons, the Wi-Fi Status / Anti Tangle / Shower Rinse / Rinse Hold icons, the temperature marks) are the
picture's own ink, enlarged 8x, smoothed and cut clean. Words the picture can't read for certain are not set as text:
the small mark after "Novante" and the green vertical words beside P1-P4 keep the picture's ink the same way.
Left out: the capacity "8.0 Kg" Lloyd's renders print beside the IoT badge. They are the Novante family's shared renders
(the 8 kg GLWT805N12SS's print); this 8.5 kg unit's own capacity print is in no picture (NOTES.md).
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
P = os.path.join(PHOTOS, "lloyd_glwt855")
D = os.path.join(OUT, "lloyd_glwt855")
os.makedirs(D, exist_ok=True)
rng = np.random.default_rng(855)
AV = "/System/Library/Fonts/Avenir Next.ttc"
AVC = "/System/Library/Fonts/Avenir Next Condensed.ttc"
BOLD, DEMI, MED, REG = 0, 2, 5, 7          # face indices in the Avenir Next collections


def save(img, name, q=88):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size)


# ───────────────────────── console print ─────────────────────────
SRCK = 6.0                       # source px per mm
K = 10.0                         # texture px per mm
FW, FH, FY0 = 475.0, 110.0, 5.0  # the panel's frame: 475 x 110 mm, starting 5 mm below the rectified picture's top
GLASS = (27, 27, 29)             # the black glass between the print (the picture's glass, 36-38, less the viewer's lift)
WHITE = (236, 236, 238)
GREY = (150, 150, 153)            # the secondary print (P7-P9, the wash-mode words and icons, the sub-labels)
DIMGREY = (118, 118, 121)
ORANGE = (238, 158, 60)
CYAN = (86, 212, 226)
RED = (218, 46, 50)
GREEN = (104, 196, 172)


def glass_top(x):
    """the glass's arched top edge (frame mm), measured on the rectified picture every 25 mm (NOTES.md)"""
    t = min(1.0, abs(x - 240.0) / 215.0)
    return 2.3 + 14.5 * t * t


BOXES = []


def panel():
    src = np.asarray(Image.open(os.path.join(P, "panel_rect.png")).convert("RGB")).astype(np.float32)
    mag = (src[..., 0] > 250) & (src[..., 2] > 250) & (src[..., 1] < 10)
    L = src.max(2)
    L[mag] = 30
    bg = cv2.medianBlur(np.clip(L, 0, 255).astype(np.uint8), 41).astype(np.float32)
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

    def T(xmm, ymm):
        """rect mm -> texture px"""
        return xmm * K, (ymm - FY0) * K

    def ink_box(win, rel=0.45):
        """the ink's box (rect mm) inside a window (rect mm): pixels standing out from the glass by rel of the window's peak"""
        x0, y0, x1, y1 = [int(round(v * SRCK)) for v in win]
        sub = L[y0:y1, x0:x1] - bg[y0:y1, x0:x1]
        pk = sub.max()
        m = sub > max(14.0, rel * pk)
        ys, xs = np.where(m)
        if pk < 20 or not len(xs):
            return win
        b = ((x0 + xs.min()) / SRCK, (y0 + ys.min()) / SRCK, (x0 + xs.max() + 1) / SRCK, (y0 + ys.max() + 1) / SRCK)
        # the window is read off the picture by eye, tight round the word: a found box far from it is noise, keep the window
        ww, wh = win[2] - win[0], win[3] - win[1]
        if not (0.4 * ww <= b[2] - b[0] <= 1.15 * ww and 0.35 * wh <= b[3] - b[1] <= 1.15 * wh):
            return win
        return b

    def render(text, font, size=200, track=0.0):
        f = ImageFont.truetype(font[0], size, index=font[1])
        w = int(size * (0.8 + track) * len(text) + size * 2)
        img = Image.new("L", (w, size * 3), 0)
        d = ImageDraw.Draw(img)
        x = size * 0.5
        if track:
            for ch in text:
                d.text((x, size * 2), ch, font=f, fill=255, anchor="ls")
                x += d.textlength(ch, font=f) + track * size
        else:
            d.text((x, size * 2), text, font=f, fill=255, anchor="ls")
        a = np.asarray(img).astype(np.float32) / 255
        ys, xs = np.where(a > 0.02)
        return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

    def fit(alpha, box):
        x0, y0, x1, y1 = box
        tx0, ty0 = T(x0, y0)
        tx1, ty1 = T(x1, y1)
        a = cv2.resize(alpha, (max(1, int(round(tx1 - tx0))), max(1, int(round(ty1 - ty0)))), interpolation=cv2.INTER_AREA)
        return a, int(round(tx0)), int(round(ty0))

    def word(text, win, colour, font=(AV, MED), track=0.0, rel=0.3, box=None):
        b = box or ink_box(win, rel)
        BOXES.append(b)
        a, x, y = fit(render(text, font, track=track), b)
        put(a, colour, x, y)
        return b

    def shape(draw_fn, box, colour, k=8):
        """draw_fn(d, w, h, s) on a k-times canvas the size of box (rect mm); s = px per mm on that canvas"""
        x0, y0, x1, y1 = box
        s = K * k
        w, h = int((x1 - x0) * s) + 2, int((y1 - y0) * s) + 2
        img = Image.new("L", (w, h), 0)
        draw_fn(ImageDraw.Draw(img), w, h, s)
        a = cv2.resize(np.asarray(img).astype(np.float32) / 255, (max(1, w // k), max(1, h // k)), interpolation=cv2.INTER_AREA)
        tx, ty = T(x0, y0)
        put(a, colour, int(round(tx)), int(round(ty)))

    def frame_box(box, colour, width=0.55, r=2.2):
        shape(lambda d, w, h, s: d.rounded_rectangle([width * s / 2, width * s / 2, w - 2 - width * s / 2, h - 2 - width * s / 2],
                                                       r * s, outline=255, width=int(round(width * s))), box, colour)

    def fill_box(box, colour, r=1.0):
        shape(lambda d, w, h, s: d.rounded_rectangle([0, 0, w - 2, h - 2], r * s, fill=255), box, colour)

    def rule(x0, x1, y, colour, t=0.35):
        fill_box((x0, y - t / 2, x1, y + t / 2), colour, r=t / 2)

    def photo_ink(win, colour, rel=0.5, blur=1.8, local=False):
        """the picture's own ink in a window, enlarged 8x, smoothed and cut clean (pictograms, marks not read for certain);
        local: measured against the window's own median (icons on the display's grey strip)"""
        x0, y0, x1, y1 = [int(round(v * SRCK)) for v in win]
        ref = np.median(L[y0:y1, x0:x1]) if local else bg[y0:y1, x0:x1]
        sub = np.clip(L[y0:y1, x0:x1] - ref, 0, None)
        pk = max(sub.max(), 1)
        big = cv2.resize(sub / pk, None, fx=8, fy=8, interpolation=cv2.INTER_CUBIC)
        big = cv2.GaussianBlur(big, (0, 0), blur)
        a = np.clip((big - rel * big.max()) / 0.12 + 0.5, 0, 1)
        tw, th = int(round((x1 - x0) / SRCK * K)), int(round((y1 - y0) / SRCK * K))
        a = cv2.resize(a, (tw, th), interpolation=cv2.INTER_AREA)
        tx, ty = T(x0 / SRCK, y0 / SRCK)
        put(a, colour, int(round(tx)), int(round(ty)))

    # ── left: LLOYD, Novante, the IoT badge, A HAVELLS Brand ──
    lg = np.asarray(Image.open(os.path.join(LOGOS, "lloyd.png")).convert("RGBA")).astype(np.float32)[..., 3] / 255
    ys, xs = np.where(lg > 0.02)
    lg = lg[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    b = ink_box((15.5, 44.5, 57, 54))
    a, x, y = fit(lg, b)
    put(a, WHITE, x, y)
    word("Novanté", (19.5, 54.5, 38.6, 60.6), WHITE, (AV, DEMI))
    photo_ink((38.6, 55.0, 43.0, 59.6), WHITE)                         # the small mark after Novante (not read for certain)
    # the IoT badge: a white pill, "IoT" and the wi-fi arcs in the glass colour
    pill = ink_box((36.5, 63.5, 52.5, 70.5), rel=0.5)
    fill_box(pill, WHITE, r=(pill[3] - pill[1]) / 2)
    pw = pill[2] - pill[0]
    word("IoT", None, GLASS, (AV, BOLD), box=(pill[0] + 0.16 * pw, pill[1] + 0.22 * (pill[3] - pill[1]), pill[0] + 0.56 * pw, pill[3] - 0.2 * (pill[3] - pill[1])))
    cx, cy = pill[0] + 0.76 * pw, pill[1] + 0.68 * (pill[3] - pill[1])

    def wifi(d, w, h, s):
        ox, oy = w / 2, h * 0.86
        for i, r in enumerate((0.55, 1.25, 1.95)):
            rr = r * s
            if i == 0:
                d.ellipse([ox - rr, oy - rr, ox + rr, oy + rr], fill=255)
            else:
                d.arc([ox - rr, oy - rr, ox + rr, oy + rr], 225, 315, fill=255, width=int(0.42 * s))
    shape(wifi, (cx - 2.3, cy - 2.6, cx + 2.3, cy + 0.6), (150, 150, 152))
    b = ink_box((28.5, 95.5, 66, 100.5))
    bw = b[2] - b[0]
    word("A", None, WHITE, (AV, MED), box=(b[0], b[1] + 0.02 * (b[3] - b[1]), b[0] + 0.06 * bw, b[3]))
    word("HAVELLS", None, WHITE, (AV, BOLD), box=(b[0] + 0.095 * bw, b[1], b[0] + 0.62 * bw, b[3]))
    word("Brand", None, WHITE, (AV, MED), box=(b[0] + 0.655 * bw, b[1], b[2], b[3]))

    # ── power and start / pause ──
    pb = ink_box((95.5, 44.5, 114.5, 60.5), rel=0.5)
    frame_box(pb, (200, 200, 202), 0.6, 2.0)
    cxp, cyp = (pb[0] + pb[2]) / 2, (pb[1] + pb[3]) / 2

    def power(d, w, h, s):
        r = min(w, h) * 0.36
        ox, oy = w / 2, h / 2 + 0.04 * h
        d.arc([ox - r, oy - r, ox + r, oy + r], -60, 240, fill=255, width=int(0.5 * s))
        d.line([ox, oy - r * 1.2, ox, oy - r * 0.15], fill=255, width=int(0.5 * s))
    shape(power, (cxp - 4.6, cyp - 4.6, cxp + 4.6, cyp + 4.6), RED)
    sb = ink_box((99.5, 66.5, 117.5, 81.5), rel=0.5)
    frame_box(sb, (200, 200, 202), 0.6, 2.0)
    cxs, cys = (sb[0] + sb[2]) / 2, (sb[1] + sb[3]) / 2

    def play(d, w, h, s):
        t = 0.5 * s
        d.polygon([(0.08 * w, 0.12 * h), (0.08 * w, 0.88 * h), (0.6 * w, 0.5 * h)], outline=255, width=int(t))
        for bx in (0.7, 0.88):
            d.rectangle([bx * w - t / 2, 0.12 * h, bx * w + t / 2, 0.88 * h], fill=255)
    shape(play, (cxs - 4.4, cys - 3.6, cxs + 4.4, cys + 3.6), CYAN)

    # ── SELECT PROGRAM ──
    hb = word("SELECT PROGRAM", (142.5, 38.5, 171.5, 42.0), WHITE, (AVC, DEMI))
    ym = (hb[1] + hb[3]) / 2
    rule(123.6, hb[0] - 1.0, ym, WHITE, 0.32)
    rule(hb[2] + 1.0, 188.6, ym, WHITE, 0.32)
    photo_ink((122.6, 45.0, 127.6, 74.0), GREEN, rel=0.42, blur=2.2)    # the green bracket and its vertical words
    progs = [("P1", "Normal", ORANGE, (126.5, 46.5, 131.5, 51), (134.5, 46.5, 146, 51)),
             ("P2", "Mix Wash", ORANGE, (127.5, 53.8, 132.5, 58.3), (135.5, 53.8, 149, 58.3)),
             ("P3", "Jeans", ORANGE, (128.5, 61, 133.5, 65.5), (136.5, 61, 146, 65.5)),
             ("P4", "Eco Wash", ORANGE, (130.4, 69.8, 133.8, 72.4), (136.5, 68.5, 152, 72.8)),
             ("*P5", "Stain Wash", ORANGE, (129.5, 75.6, 136.5, 79.8), (137.5, 75.6, 154, 79.8)),
             ("*P6", "Anti-Bacterial", ORANGE, (159.5, 46.3, 166.5, 50.5), (168.5, 46.3, 189, 50.5)),
             ("P7", "Quick", GREY, (161.5, 53.8, 166.5, 58.2), (169.5, 53.8, 178, 58.2)),
             ("P8", "Delicate", GREY, (162.5, 61, 167.5, 65.3), (169.5, 61, 182.5, 65.3)),
             ("P9", "Tub Clean", GREY, (163.5, 68.5, 168.5, 72.8), (170.5, 68.5, 185, 72.8))]
    for num, name, col, w1, w2 in progs:
        word(num, w1, col, (AV, DEMI))
        word(name, w2, col, (AV, DEMI))

    def download(d, w, h, s):
        t = int(0.42 * s)
        d.line([w / 2, 0.05 * h, w / 2, 0.62 * h], fill=255, width=t)
        d.polygon([(0.18 * w, 0.42 * h), (0.82 * w, 0.42 * h), (0.5 * w, 0.78 * h)], fill=255)
        d.rectangle([0.06 * w, 0.88 * h, 0.94 * w, h - 1], fill=255)
    db = ink_box((164.0, 75.5, 168.8, 80.0), rel=0.5)
    shape(download, db, GREY)
    word("Downloaded", (171.5, 75.5, 189, 80), GREY, (AV, DEMI))
    pr = ink_box((145.5, 86.5, 177, 100), rel=0.5)
    frame_box(pr, (205, 205, 207), 0.6, 2.2)
    word("Program", None, WHITE, (AV, DEMI), box=(154.7, 92.3, 167.3, 95.5))
    nb = ink_box((145.8, 101.5, 177.5, 105.5), rel=0.4)
    nw = nb[2] - nb[0]
    nb = (146.2, 103.0, 176.2, 105.0)
    nw = nb[2] - nb[0]
    word("*", None, ORANGE, (AV, DEMI), box=(nb[0], nb[1], nb[0] + 0.03 * nw, nb[1] + 0.45 * (nb[3] - nb[1])))
    word("P5 & P6 have default Heater", None, DIMGREY, (AV, MED), box=(nb[0] + 0.04 * nw, nb[1], nb[2], nb[3]))

    # ── the stage bars, the display, Soak and Delay, the four status icons ──
    for nm, win in (("Soak", (204, 32.5, 213.5, 36.8)), ("Wash", (217.5, 32.5, 226.5, 36.8)), ("Rinse", (231, 32.5, 240, 36.8)), ("Spin", (245, 32.5, 254, 37.5))):
        bx = word(nm, win, GREY, (AV, MED))
        cxw = (bx[0] + bx[2]) / 2
        fill_box((cxw - 4.6, 38.6, cxw + 4.6, 40.6), (88, 88, 90), r=1.0)
    lcd = ink_box((199, 50, 239, 78.5), rel=0.25)
    fill_box(lcd, (104, 104, 108), r=2.0)
    fill_box((lcd[0] + 1.2, lcd[1] + 1.2, lcd[2] - 1.2, lcd[1] + 0.6 * (lcd[3] - lcd[1])), (196, 198, 200), r=1.4)
    photo_ink((lcd[0] + 0.8, lcd[1] + 0.64 * (lcd[3] - lcd[1]), lcd[2] - 0.8, lcd[3] - 0.8), (168, 168, 172), rel=0.55, blur=2.6, local=True)
    for nm, win in (("Soak", (243, 46.5, 259.5, 60.5)), ("Delay", (243, 65.5, 259.5, 79))):
        fb = ink_box(win, rel=0.5)
        frame_box(fb, (205, 205, 207), 0.6, 2.2)
        word(nm, (fb[0] + 1.5, fb[1] + 2.5, fb[2] - 1.5, fb[3] - 2.5), WHITE, (AV, DEMI))
    for icon, l1, l2, xw in (((209.0, 86.0, 216.5, 91.5), "Wi-Fi", "Status", (208.5, 217.5)),
                             ((221.0, 86.0, 228.5, 91.5), "Anti", "Tangle", (220.5, 229)),
                             ((233.0, 86.0, 240.5, 91.5), "Shower", "Rinse", (232.0, 242)),
                             ((246.5, 86.0, 254.5, 91.5), "Rinse", "Hold", (246.5, 255))):
        photo_ink(icon, GREY, rel=0.45, blur=2.0)
        word(l1, (xw[0], 93.0, xw[1], 95.6), DIMGREY, (AV, MED))
        L2 = {"Status": (209.4, 96.5, 216.0, 98.7), "Tangle": (222.0, 96.5, 228.8, 99.0), "Rinse": (234.4, 96.5, 241.5, 98.7), "Hold": (248.0, 96.5, 253.5, 98.7)}
        word(l2, None, DIMGREY, (AV, MED), box=L2[l2])

    # ── CUSTOMIZE WASH MODE and SPECIAL MODES ──
    hb = word("CUSTOMIZE WASH MODE", (293.5, 36.5, 330.5, 40.8), WHITE, (AVC, DEMI))
    ym = (hb[1] + hb[3]) / 2
    rule(275.0, hb[0] - 1.0, ym, WHITE, 0.32)
    rule(hb[2] + 1.0, 350.5, ym, WHITE, 0.32)
    hb = word("SPECIAL MODES", (369.5, 36.5, 395, 40.8), WHITE, (AVC, DEMI))
    ym = (hb[1] + hb[3]) / 2
    rule(361.2, hb[0] - 1.0, ym, WHITE, 0.32)
    rule(hb[2] + 1.0, 402.5, ym, WHITE, 0.32)
    for yy in (44.5, 51.8, 59.0, 66.3, 73.6):
        photo_ink((276.0, yy, 284.5, yy + 5.2), GREY, rel=0.45, blur=2.0)          # water level pictograms
    for yy in (51.8, 59.0, 66.3, 73.6):
        photo_ink((295.5, yy, 304.0, yy + 5.2), GREY, rel=0.45, blur=2.0)          # wash strength pictograms
    for t, b in (("3", (320.5, 61.0, 322.2, 63.3)), ("2", (320.0, 68.2, 321.7, 70.5)), ("1", (320.1, 75.5, 321.1, 77.8))):
        word(t, None, GREY, (AV, MED), box=b)
    for t, yy in (("Max Dry", 52.6), ("Extra", 59.8), ("Normal", 67.0), ("Gentle", 74.3)):
        win = {"Max Dry": (335, 52.4, 349.5, 56.2), "Extra": (337, 59.6, 346.5, 63.4), "Normal": (335.5, 66.8, 348.5, 70.6), "Gentle": (336, 74.0, 347.5, 78.2)}[t]
        word(t, win, GREY, (AV, MED), rel=0.4)
    for yy in (66.5, 73.8):
        photo_ink((365.0, yy, 370.5, yy + 4.6), GREY, rel=0.45, blur=2.0)          # the two temperature marks
    for t, win in (("Steam", (384, 51.5, 394.5, 55.6)), ("Germ Free", (381, 58.8, 398, 63.2)), ("Hot", (386.5, 66.2, 393, 70.4)), ("Warm", (383.5, 73.5, 394.5, 77.6))):
        word(t, win, ORANGE, (AV, DEMI), rel=0.4)

    # ── the six keys and their second functions ──
    keys = [("Water", (271.5, 86.5, 288, 99.5), WHITE, "*Child Lock", (273.5, 101.8, 287.5, 105.2)),
            ("Wash", (291.5, 86.5, 308, 99.5), WHITE, "*Anti Tangle", (293.5, 101.8, 307, 105.2)),
            ("Rinse", (311.5, 86.5, 328, 99.5), WHITE, "*Rinse Hold", (313, 101.8, 327, 105.2)),
            ("Spin", (331.5, 86.5, 348.5, 99.5), WHITE, "*Diagnostics", (331.5, 101.8, 348, 105.2)),
            ("Insta|Wash", (357.5, 86.5, 374.5, 99.5), CYAN, "*WiFi Setup", (357.5, 101.8, 372, 105.2)),
            ("Heater", (377.5, 86.5, 394.5, 99.5), ORANGE, "*WiFi Start", (378.5, 101.8, 392.5, 105.2))]
    for name, win, col, sub, swin in keys:
        fb = ink_box(win, rel=0.5)
        frame_box(fb, col if col != WHITE else (205, 205, 207), 0.6, 2.2)
        if "|" in name:
            a1, a2 = name.split("|")
            word(a1, None, col, (AV, DEMI), box=(362.4, 90.1, 369.6, 92.4))
            word(a2, None, col, (AV, DEMI), box=(361.8, 93.7, 369.7, 96.1))
        elif name == "Heater":
            word(name, None, col, (AV, DEMI), box=(381.3, 91.8, 391.2, 94.3))
        else:
            word(name, (fb[0] + 1.5, fb[1] + 2.5, fb[2] - 1.5, fb[3] - 2.5), col, (AV, DEMI))
        word(sub, swin, DIMGREY, (AV, MED))
    rule(413.6, 414.2, 95.0, (150, 150, 152), 11.0)                                 # the short upright rule
    word("*Press for 3 sec", (417.5, 91.6, 433, 94.6), GREY, (AV, MED), rel=0.35)
    word("(To activate secondary function)", (417.5, 95.0, 445.5, 97.4), DIMGREY, (AV, MED), rel=0.3)

    img = Image.fromarray(np.clip(canvas, 0, 255).astype(np.uint8))
    if os.environ.get("TEX_DEBUG"):
        dbg = Image.fromarray(np.clip(src, 0, 255).astype(np.uint8)).resize((int(FW * 10), int(120 * 10)), Image.LANCZOS)
        dd = ImageDraw.Draw(dbg)
        for b in BOXES:
            dd.rectangle([b[0] * 10, b[1] * 10, b[2] * 10, b[3] * 10], outline=(255, 0, 255))
        dbg.save(os.environ["TEX_DEBUG"])
    rects = decal_cut.cut(img, GLASS, D, prefix="print", margin_px=8)
    # the plain glass under the print, 2 px/mm, with the faint fall from the top the picture shows (36 to 33)
    g = np.zeros((int(FH * 2), int(FW * 2), 3), np.float32)
    fall = np.linspace(1.06, 0.96, g.shape[0])[:, None, None]
    g[...] = np.array(GLASS, np.float32) * fall
    g += rng.normal(0, 0.5, g.shape[:2])[..., None]
    save(Image.fromarray(np.clip(g, 0, 255).astype(np.uint8)), "panel.jpg", 90)
    small = img.resize((1900, 440), Image.LANCZOS)
    save(small, "_print_preview.jpg", 85)
    return rects


# ───────────────────────── labels ─────────────────────────
def labels():
    import subprocess
    for c in ("cb", "ss"):
        subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex_bee_label.py"),
                        os.path.join(P, f"label_{c}.png"), os.path.join(D, f"label_{c}.png")], check=True)


# ───────────────────────── body, sides, inside ─────────────────────────
def emboss_side(base, name, streaks=False):
    """a side at 1 px/mm, 572 wide (front at the left for the right side) x 704 tall, with the pressed panel's edges as
    light and shade: Lloyd's side pictures (side_34.jpg, open_34.jpg) show a rounded panel pressed in, its edge 45 mm from
    the front and back, 40 mm below the top cover and 60 mm above the plinth, corners r 40 mm (ESTIMATED off those pictures)"""
    w, h = 572, 704
    a = np.zeros((h, w, 3), np.float32)
    a[...] = base
    if streaks:
        n = rng.normal(0, 1, (h, 1)) * 5 + cv2.GaussianBlur(rng.normal(0, 1, (h, w)).astype(np.float32), (0, 0), sigmaX=40, sigmaY=0.6) * 22
        a += n[..., None] if n.ndim == 2 else n
    m = Image.new("L", (w * 4, h * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle([45 * 4, 40 * 4, (w - 45) * 4, (h - 60) * 4], 40 * 4, outline=255, width=10)
    edge = cv2.resize(np.asarray(m).astype(np.float32) / 255, (w, h), interpolation=cv2.INTER_AREA)
    lit = np.roll(edge, -2, axis=0) + np.roll(edge, -2, axis=1)
    sh = np.roll(edge, 2, axis=0) + np.roll(edge, 2, axis=1)
    a *= (1 + 0.10 * np.clip(lit - sh, 0, 1) - 0.16 * np.clip(sh - lit, 0, 1))[..., None]
    save(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), name, 86)


def rest():
    # Copper Blush: Lloyd's straight front, (147, 126, 121) at mid height, as the viewer lifts it about 20%: 0.82
    emboss_side((130, 111, 107), "side_cb.jpg")
    # Satin Steel: brushed, horizontal grain; Lloyd's picture of GLWT855N12SS, (169, 169, 166) at mid height
    emboss_side((140, 140, 138), "side_ss.jpg", streaks=True)
    fc = np.zeros((704, 550, 3), np.float32)
    fc[...] = (130, 111, 107)
    fc += rng.normal(0, 0.6, (704, 550, 1))
    save(Image.fromarray(np.clip(fc, 0, 255).astype(np.uint8)), "front_cb.jpg", 86)
    fr = np.zeros((704, 550, 3), np.float32)
    fr[...] = (140, 140, 138)
    fr += (cv2.GaussianBlur(rng.normal(0, 1, (704, 550)).astype(np.float32), (0, 0), sigmaX=40, sigmaY=0.6) * 22)[..., None]
    fr += rng.normal(0, 1, (704, 1, 1)) * 5
    save(Image.fromarray(np.clip(fr, 0, 255).astype(np.uint8)), "front_ss.jpg", 86)

    # the detergent case's face: DETERGENT ——— SOFTENER over the Blendfoam Technology pill (Lloyd's lid-open pictures
    # open_front.jpg and open_34.jpg), 150 x 48 mm at 10 px/mm
    w, h = 1500, 480
    img = Image.new("RGB", (w, h), (24, 24, 26))
    d = ImageDraw.Draw(img)
    f = ImageFont.truetype(AV, 64, index=DEMI)
    d.text((150, 260), "D E T E R G E N T", font=f, fill=(226, 226, 228), anchor="ls")
    d.text((1350, 260), "S O F T E N E R", font=f, fill=(226, 226, 228), anchor="rs")
    x0 = 150 + d.textlength("D E T E R G E N T", font=f) + 30
    x1 = 1350 - d.textlength("S O F T E N E R", font=f) - 30
    d.line([(x0, 236), (x1, 236)], fill=(200, 200, 202), width=5)
    d.rounded_rectangle([420, 300, 1080, 390], 45, fill=(236, 236, 238))
    d.text((750, 360), "Blendfoam  Technology", font=ImageFont.truetype(AV, 50, index=MED), fill=(30, 30, 32), anchor="ms")
    # the bottle and the scoop over DETERGENT, the flower over SOFTENER (shapes, as Lloyd's picture draws them)
    d.rounded_rectangle([250, 110, 290, 190], 8, outline=(226, 226, 228), width=6)
    d.rectangle([258, 90, 282, 110], outline=(226, 226, 228), width=6)
    d.ellipse([320, 140, 360, 180], outline=(226, 226, 228), width=6)
    d.line([(360, 160), (420, 160)], fill=(226, 226, 228), width=6)
    for i in range(6):
        ang = i * np.pi / 3
        d.ellipse([1150 + 22 * np.cos(ang) - 12, 150 + 22 * np.sin(ang) - 12, 1150 + 22 * np.cos(ang) + 12, 150 + 22 * np.sin(ang) + 12], outline=(226, 226, 228), width=5)
    save(img, "detergent.jpg", 88)

    # the blue jet caps beside the detergent case: a pale blue dome with the white water mark (Lloyd's lid-open pictures)
    w = 256
    img = Image.new("RGB", (w, w), (150, 196, 228))
    d = ImageDraw.Draw(img)
    for r, c in ((120, (168, 208, 236)), (84, (186, 220, 242))):
        d.ellipse([w / 2 - r, w / 2 - r, w / 2 + r, w / 2 + r], fill=c)
    d.polygon([(128, 70), (100, 130), (156, 130)], fill=(250, 252, 255))
    d.ellipse([100, 110, 156, 166], fill=(250, 252, 255))
    for k in range(3):
        d.arc([60 + k * 10, 150 + k * 8, 196 - k * 10, 200 + k * 8], 20, 160, fill=(250, 252, 255), width=6)
    save(img, "jetcap.jpg", 88)

    # the Hexamax drum: stainless steel pressed in hexagons with a hole in each (Lloyd's drum art, drum_art.jpg)
    s = 64
    w, h = 512, int(round(4 * 2 * 0.866 * s))            # whole rows of hexagons both ways, so the tile repeats cleanly
    a = np.full((h, w), 150, np.float32)
    for row in range(-1, int(h / (s * 0.866)) + 2):
        for col in range(-1, w // s + 2):
            cx = col * s + (s / 2 if row % 2 else 0)
            cy = row * s * 0.866
            pts = np.array([[cx + 0.5 * s * np.cos(np.pi / 6 + k * np.pi / 3), cy + 0.5 * s * np.sin(np.pi / 6 + k * np.pi / 3)] for k in range(6)], np.int32)
            m = np.zeros((h, w), np.uint8)
            cv2.fillPoly(m, [pts], 1)
            yy = np.arange(h)[:, None] - cy
            a += m * (yy / s * 40)
            cv2.polylines(a, [pts], True, 105, 3, cv2.LINE_AA)
            cv2.circle(a, (int(cx), int(cy)), 5, 40, -1, cv2.LINE_AA)
    a = cv2.GaussianBlur(a, (0, 0), 1.0)
    save(Image.fromarray(np.clip(np.stack([a, a, a * 1.02], 2), 0, 255).astype(np.uint8)), "drum.jpg", 88)

    # the badge inside each copper hinge ring: "Novanté" in white on a black oval (Lloyd's console close-up)
    img = Image.new("RGB", (512, 512), (176, 132, 112))
    d = ImageDraw.Draw(img)
    d.ellipse([16, 16, 496, 496], fill=(196, 150, 128))
    d.ellipse([70, 70, 442, 442], fill=(210, 168, 148))
    d.rounded_rectangle([96, 196, 416, 316], 60, fill=(20, 20, 22))
    d.text((256, 278), "Novanté", font=ImageFont.truetype(AV, 64, index=DEMI), fill=(236, 236, 238), anchor="ms")
    save(img, "badge.jpg", 88)


if ONLY in (None, "panel"):
    print(json.dumps(panel()))
if ONLY in (None, "label"):
    labels()
if ONLY in (None, "rest"):
    rest()
