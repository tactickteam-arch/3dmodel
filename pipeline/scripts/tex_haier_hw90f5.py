"""Textures for the Haier HW90-IM14F5PBKU1, F5 series 9 kg front-load washer, Black (ESTIMATED from Haier's pictures of the
sister model HW100-IM14F5BKU1: every picture on this model's own Haier page is that model's render).

usage: python3 tex_haier_hw90f5.py <photos dir> <logos dir> <out dir> [--hi]
  photos: haier_hw90f5/front.jpg        Haier's straight-on gallery render of the F5 (1000 px; 1.07 px per mm)
          haier_hw90f5/panel_angle.jpg  the close-up of its control panel from above and to the left
          haier_hw90f5/side_r.jpg, back.jpg   its side and back renders
  logos:  haier.png
  writes <out dir>/haier_hw90f5/*.jpg and layout.json (every position the builder needs, in metres)
  --hi:   only the print decals: the panel's and the strip's print drawn again at 12 px per mm, cut in pieces (decals.json)

Scale. Haier publishes 600 W x 500 D x 850 H mm (its page for this model; Sangeetha 85 x 50 x 60 cm). In the front render the
cabinet spans columns 179-820 (642 px) and rows 47-954 (908 px, feet included): 1.07 px per mm across, 1.068 down.
The panel's close-up (panel_angle.jpg) is taken from above and the left; it is registered onto the front render by a SIFT
homography of the glass plane (about 140 inliers, 0.3 px of the front render) and warped square-on at 4x (panel_rect.jpg), which
is where the words and icons are read from. Raised and recessed things (the dial, the strip) shift in that view, so their
places come from the straight-on front render.

Text. Every word, number and icon is set again sharp: the words in Arial Narrow fitted to the ink boxes measured on the square-on
panel, the Haier wordmark from logos/haier.png, the time as outlined seven-segment digits, the icons as drawn shapes (traced
like the F9's from Haier's own drawing of its display where the picture confirms the same icon). The eight key pictures stay the
picture's own art, enlarged and sharpened, with their names set again.
"""
import json
import math
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HI = "--hi" in sys.argv
PHOTOS, LOGOS, OUT = [x for x in sys.argv[1:] if x != "--hi"][:3]
SRC = os.path.join(PHOTOS, "haier_hw90f5")
D = os.path.join(OUT, "haier_hw90f5")
os.makedirs(D, exist_ok=True)
rng = np.random.default_rng(9005)
NARROW = "/System/Library/Fonts/Supplemental/Arial Narrow.ttf"
BOLD = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
ARIAL = "/System/Library/Fonts/Supplemental/Arial.ttf"

W_MM, H_MM, D_MM = 600.0, 850.0, 500.0           # Haier: 600 x 500 x 850 mm (WxDxH), its page for this model
DOOR_PROUD = 20.0                                # ESTIMATED: the door's glass in front of the cabinet (side render: 22 px at 1.07 px/mm)
D_CAB = D_MM                                     # Haier's 500 mm is followed as the cabinet's depth (the door stands out in front of it)
FEET = 13.0                                      # ESTIMATED: the feet show 14 px under the cabinet in the front render

K, KY, FLOOR, CX = 1.07, 1.068, 955.0, 499.5     # front.jpg: px per mm across and down, the floor row, the centre column
RK, RX0, RY0 = 4.0, 179.0, 44.0                  # panel_rect.jpg: 4x the front render's region from column 179, row 44
PKX = RK * K                                     # panel_rect px per mm


def fX(px):
    return (px - CX) / K


def fY(py):
    return (FLOOR - py) / KY


def pX(x):                                       # panel_rect column -> mm across
    return fX(x / RK + RX0)


def pY(y):                                       # panel_rect row -> mm up
    return fY(y / RK + RY0)


# ── the layout, mm (measured on Haier's renders: ESTIMATED to +-3 mm) ──
PANEL_BOT = 771.0                      # the glass panel 771-850 (front render rows 47-132)
STRIP_BOT = 737.0                      # the recessed strip under it 737-771 (rows 132-168)
GLASS = (-294.5, 771.5, 294.5, 846.5)  # the panel's faces inside its edge (x0, y bottom, x1, y top)
SEAM = fX(396)                         # the gap between the drawer's section and the display's (column 396)
DRAWER = (GLASS[0], SEAM - 0.5)        # the drawer's face, across
LIP = (-286.5, SEAM - 1.5)             # its slot in the strip (columns 192-396)
PLATE = (fX(428), fY(137), fX(571), fY(161))             # the AI POWER INVERTER plate
KNOB = dict(x=fX(718), y=fY(88), r=30.0)                 # the dial's face (front render: columns 686-750)
DOOR = dict(x=fX(497), y=fY(472))                        # the door's centre
RIM_R, DISH_R = 268.0, 280.0                             # the door's ring and its seat (the render's 298 px)
FLAP = dict(x=fX(730.5), y=fY(862), r=58.4)              # the round pump-filter cover
FEET_X = (fX(205), fX(790))
BODY = np.array([50, 50, 53], np.float32)              # the cabinet's colour where the front render is evenly lit
SHADE = {"front.jpg": 0.5, "side_l.jpg": 0.6, "side_r.jpg": 0.6, "strip.jpg": 0.75, "drum.jpg": 0.6, "back.jpg": 0.6}

S = 4096 / W_MM
F = 1.0
if HI:
    S = 12.0
    F = S / (4096 / W_MM)
TW = round(W_MM * S)


def save(img, name, q=88):
    if name in SHADE:
        img = Image.fromarray((np.asarray(img.convert("RGB")).astype(np.float32) * SHADE[name]).clip(0, 255).astype(np.uint8))
    p = os.path.join(D, name)
    img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size)


def tx(X):
    return (X + W_MM / 2) * S


def blend(canvas, m, X, Y, colour):
    h, w = m.shape
    xa, ya, xb, yb = max(0, X), max(0, Y), min(canvas.shape[1], X + w), min(canvas.shape[0], Y + h)
    if xb <= xa or yb <= ya:
        return
    a = np.clip(m[ya - Y:yb - Y, xa - X:xb - X], 0, 1)[..., None]
    canvas[ya:yb, xa:xb] = canvas[ya:yb, xa:xb] * (1 - a) + np.array(colour, np.float32) * a


def crop_ink(a, thr=0.3):
    ys, xs = np.where(a > thr)
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


class Canvas:
    """A float image in texture px; boxes are (x0, y0, x1, y1) in panel-photo px."""

    def __init__(self, a, y_top_mm):
        self.a = a
        self.top = y_top_mm

    def box(self, b):
        x0, y0, x1, y1 = b
        return tx(pX(x0)), (self.top - pY(y0)) * S, tx(pX(x1)), (self.top - pY(y1)) * S

    def place(self, m, b, colour):
        x0, y0, x1, y1 = self.box(b)
        h, w = m.shape
        k = min((x1 - x0) / w, (y1 - y0) / h)
        nw, nh = max(1, round(w * k)), max(1, round(h * k))
        mm = cv2.resize(m.astype(np.float32), (nw, nh), interpolation=cv2.INTER_AREA)
        blend(self.a, mm, round((x0 + x1) / 2 - nw / 2), round((y0 + y1) / 2 - nh / 2), colour)

    def cap(self, s, x0, x1, top, base, colour, path=NARROW, align="l"):
        """s with its capitals from row top to row base (photo px), its ink from column x0 to x1; descenders hang below."""
        _, Y0, _, _ = self.box((0, top, 0, top))
        _, Y1, _, _ = self.box((0, base, 0, base))
        X0, _, X1, _ = self.box((x0, 0, x1, 0))
        big = 240
        f = ImageFont.truetype(path, big)
        hb = f.getbbox("H")
        im = Image.new("L", (int(f.getlength(s) + big), int(big * 1.6)), 0)
        ImageDraw.Draw(im).text((big * 0.25, 0), s, font=f, fill=255)
        m = np.asarray(im).astype(np.float32) / 255
        cols = np.where(m.max(0) > 0.3)[0]
        m = m[:, cols.min():cols.max() + 1]
        k = (Y1 - Y0) / (hb[3] - hb[1])
        nat = m.shape[1] * k                                 # the word's own width at that height
        tw = X1 - X0
        if tw > nat * 1.04:                                  # wider than the type: keep the letters' own width, aligned in the box
            X0, X1 = {"l": (X0, X0 + nat), "r": (X1 - nat, X1), "c": ((X0 + X1 - nat) / 2, (X0 + X1 + nat) / 2)}[align]
            tw = X1 - X0
        mm = cv2.resize(m, (max(1, round(tw)), max(1, round(m.shape[0] * k))), interpolation=cv2.INTER_AREA)
        blend(self.a, mm, round(X0), round(Y0 - hb[1] * k), colour)

    def spaced(self, s, X0, X1, Y0, k, f, hb, colour):
        glyphs = []
        for ch in s:
            if ch == " ":
                glyphs.append(None)
                continue
            im = Image.new("L", (int(f.getlength(ch) + 240), int(240 * 1.6)), 0)
            ImageDraw.Draw(im).text((60, 0), ch, font=f, fill=255)
            m = np.asarray(im).astype(np.float32) / 255
            cols = np.where(m.max(0) > 0.3)[0]
            glyphs.append(m[:, cols.min():cols.max() + 1])
        ws = [(g.shape[1] * k if g is not None else f.getlength(" ") * k) for g in glyphs]
        gap = (X1 - X0 - sum(ws)) / max(1, len(ws) - 1)
        x = X0
        for g, w in zip(glyphs, ws):
            if g is not None:
                mm = cv2.resize(g, (max(1, round(w)), max(1, round(g.shape[0] * k))), interpolation=cv2.INTER_AREA)
                blend(self.a, mm, round(x), round(Y0 - hb[1] * k), colour)
            x += w + gap

    def rule(self, x0, x1, y, w, colour):
        bx0, by0, bx1, by1 = self.box((x0, y - w / 2, x1, y + w / 2))
        blend(self.a, np.ones((max(1, round(by1 - by0)), max(1, round(bx1 - bx0))), np.float32), round(bx0), round(by0), colour)

    def stroke(self, pts, w, colour, closed=False):
        q = np.array([[tx(pX(x)), (self.top - pY(y)) * S] for x, y in pts]) * 8
        m = np.zeros(self.a.shape[:2], np.uint8)
        cv2.polylines(m, [np.round(q).astype(np.int32)], closed, 255, max(1, round(w * S / PKX)), cv2.LINE_AA, shift=3)
        blend(self.a, m.astype(np.float32) / 255, 0, 0, colour)

    def rrect(self, b, r, w, colour):
        """A rounded rectangle's outline: box b and radius r in photo px, line w photo px wide."""
        x0, y0, x1, y1 = self.box(b)
        rr = r * S / PKX
        k = 4
        H_, W_ = round((y1 - y0) * k) + 8, round((x1 - x0) * k) + 8
        im = Image.new("L", (W_, H_), 0)
        ImageDraw.Draw(im).rounded_rectangle([4, 4, W_ - 5, H_ - 5], radius=rr * k, outline=255, width=max(1, round(w * S / PKX * k)))
        m = np.asarray(im.resize((round(W_ / k), round(H_ / k)), Image.LANCZOS)).astype(np.float32) / 255
        blend(self.a, m, round(x0 - 1), round(y0 - 1), colour)


def icon(name):
    """Haier's marks as drawn shapes on an 8x canvas, white on black; returns a mask cropped to its ink."""
    N = 400
    im = Image.new("L", (N, N), 0)
    d = ImageDraw.Draw(im)
    t = 24

    def arc(cx, cy, r, a0, a1, w=t):
        d.arc([cx - r, cy - r, cx + r, cy + r], a0, a1, fill=255, width=w)

    def ln(pts, w=t):
        d.line(pts, fill=255, width=w, joint="curve")

    def rr(b, r, w=t):
        d.rounded_rectangle(b, radius=r, outline=255, width=w)

    if name == "playpause":          # a play triangle and two bars (Add item)
        ln([(40, 40), (40, 360), (230, 200), (40, 40)], 30); ln([(290, 40), (290, 360)], 34); ln([(360, 40), (360, 360)], 34)
    elif name == "power":
        arc(200, 220, 150, 300, 240 + 360); ln([(200, 30), (200, 210)], 30)
    elif name == "onetouch":         # a ring round a tick, open at the right (the AI Onetouch key)
        arc(190, 200, 160, 40, 330, 26); arc(190, 200, 115, 220, 500, 20); ln([(115, 205), (170, 255), (265, 150)], 26)
    elif name == "dd":               # the Super DD badge: an open ring with an arrow head, a block under it
        arc(200, 190, 140, 150, 400, 44); ln([(330, 260), (360, 190), (290, 200)], 34); d.rectangle([110, 300, 300, 360], fill=255)
    elif name == "steam":            # a shirt with a steam curl at its lower right
        ln([(150, 60), (60, 110), (30, 200), (100, 225), (110, 360), (290, 360), (300, 225), (370, 200), (340, 110), (250, 60), (230, 100), (200, 110), (170, 100), (150, 60)])
        arc(270, 290, 55, 0, 360, 22)
    elif name == "drum525":          # two rings round a dot (the 525 drum badge)
        d.ellipse([30, 30, 370, 370], outline=255, width=30); d.ellipse([110, 110, 290, 290], outline=255, width=26)
        d.ellipse([170, 170, 230, 230], fill=255)
    elif name == "haismart":         # Haier's HaiSmart mark: three house outlines stepped to the right, signal arcs in the corner
        P = lambda x, y: ((x - 170) * 1.5, (y - 75) * 1.5)
        for o in (0, 33, 68):
            pts = [P(185 + o, 345), P(185 + o, 150 + o * 0.35), P(255 + o, 88 + o * 0.35)]
            pts += [P(420, 205)] if o == 68 else [P(275 + o, 100 + o * 0.35)]
            ln(pts, 26)
        for r in (55, 105):
            arc(*P(415, 345), r * 1.5, 180, 270, 26)
        cx, cy = P(415, 345)
        d.ellipse([cx - 22, cy - 22, cx + 22, cy + 22], fill=255)
    elif name == "lock":             # the child-lock mark under Temp. and Speed: a ring between two short lines
        d.ellipse([150, 140, 250, 240], outline=255, width=26); ln([(20, 190), (150, 190)], 22); ln([(250, 190), (380, 190)], 22)
        ln([(200, 140), (200, 110)], 22)
    elif name == "diamonds":         # the dial's centre mark: four small diamonds in a diamond
        for cx, cy in ((200, 90), (90, 200), (310, 200), (200, 310)):
            d.polygon([(cx, cy - 80), (cx + 80, cy), (cx, cy + 80), (cx - 80, cy)], outline=255, width=26)
    # the display's small status icons, traced from Haier's own drawing of this display (HW120-DM14F9 series manual,
    # Fig. 3-4); only the ones this model's panel photo confirms in shape (see NOTES)
    elif name == "wifi":             # three arcs over a dot
        for r in (85, 165, 245):
            arc(200, 330, r, 228, 312, 30)
        d.ellipse([178, 318, 222, 362], fill=255)
    elif name == "circ":             # a ring open at the lower right round a tick, a thin inner ring, a play mark in the gap
        arc(200, 200, 168, 75, 375, 30); arc(200, 200, 118, 0, 360, 18)
        ln([(140, 200), (188, 245), (265, 152)], 28)
        d.polygon([(300, 272), (300, 372), (382, 322)], outline=255, width=22)
    elif name == "padlock":          # a padlock: the shackle over a rounded body with a keyhole
        arc(200, 165, 82, 180, 360, 30); ln([(118, 165), (118, 205)], 30); ln([(282, 165), (282, 205)], 30)
        rr([78, 200, 322, 372], 30, 30); ln([(200, 262), (200, 306)], 30)
    elif name == "face":             # a baby's face: the head with an ear each side, a curl of hair, two eyes, a smile
        d.ellipse([60, 80, 340, 360], outline=255, width=30)
        arc(48, 225, 34, 90, 270, 26); arc(352, 225, 34, 270, 450, 26)
        arc(200, 108, 38, 180, 470, 22)
        for x in (148, 252):
            d.ellipse([x - 17, 205, x + 17, 239], fill=255)
        arc(200, 255, 48, 25, 155, 24)
    elif name == "moon":             # a crescent moon outline, two small stars at its lower right
        yy, xx = np.mgrid[0:N, 0:N]
        cres = ((xx - 175) ** 2 + (yy - 200) ** 2 < 165 ** 2) & ~((xx - 275) ** 2 + (yy - 130) ** 2 < 140 ** 2)
        er = cv2.erode(cres.astype(np.uint8), np.ones((31, 31), np.uint8)).astype(bool)
        a_ = np.asarray(im).copy(); a_[cres & ~er] = 255; im.paste(Image.fromarray(a_)); d = ImageDraw.Draw(im)
        d.ellipse([262, 250, 326, 314], outline=255, width=24); d.ellipse([318, 318, 378, 378], fill=255)
    elif name == "clock":            # a ring with its two hands at three o'clock
        d.ellipse([35, 35, 365, 365], outline=255, width=30); ln([(200, 85), (200, 205), (292, 205)], 28)
    elif name == "bottle":           # a milk bottle: cap, neck, shoulders, a level line across
        ln([(165, 35), (235, 35)], 30)
        ln([(168, 40), (168, 100), (112, 165), (112, 340), (140, 372), (260, 372), (288, 340), (288, 165), (232, 100), (232, 40)], 30)
        ln([(112, 235), (288, 235)], 22)
    elif name == "shirt":            # a T-shirt with short sleeves and a round neck
        ln([(145, 55), (55, 100), (20, 190), (95, 215), (100, 368), (300, 368), (305, 215), (380, 190), (345, 100), (255, 55),
            (230, 95), (170, 95), (145, 55)], 30)
    elif name == "iron":             # a clothes iron's sole, its curved nose at the left, the handle rising to a knob
        pts = [(30 + 200 * t_, 340 - 175 * math.sin(t_ * math.pi / 2)) for t_ in np.linspace(0, 1, 9)]
        ln(pts + [(355, 165), (370, 340), (30, 340)], 36)
        ln([(250, 165), (325, 62)], 32); d.ellipse([312, 22, 372, 82], outline=255, width=24)
    return crop_ink(np.asarray(im.resize((N // (2 if HI else 4), N // (2 if HI else 4)), Image.LANCZOS)).astype(np.float32) / 255, 0.15)


def seven(canvas, b, colour):
    """An outlined seven-segment '8' in the photo box b, the way the display's digits are drawn."""
    x0, y0, x1, y1 = canvas.box(b)
    w, h = x1 - x0, y1 - y0
    k = 8
    im = Image.new("L", (round(w * k), round(h * k)), 0)
    d = ImageDraw.Draw(im)
    W, H = w * k, h * k
    th = W * 0.2
    g = th * 0.18
    lw = max(2, round(W * 0.05))

    def hseg(yc):
        return [(th / 2 + g, yc), (th + g, yc - th / 2), (W - th - g, yc - th / 2), (W - th / 2 - g, yc), (W - th - g, yc + th / 2), (th + g, yc + th / 2)]

    def vseg(xc, ya, yb):
        return [(xc, ya + g), (xc + th / 2, ya + th / 2 + g), (xc + th / 2, yb - th / 2 - g), (xc, yb - g), (xc - th / 2, yb - th / 2 - g), (xc - th / 2, ya + th / 2 + g)]

    for p in (hseg(th / 2), hseg(H / 2), hseg(H - th / 2), vseg(th / 2, th / 2, H / 2), vseg(th / 2, H / 2, H - th / 2),
              vseg(W - th / 2, th / 2, H / 2), vseg(W - th / 2, H / 2, H - th / 2)):
        d.polygon(p, outline=255, width=lw)
    m = np.asarray(im.resize((round(w), round(h)), Image.LANCZOS)).astype(np.float32) / 255
    blend(canvas.a, m, round(x0), round(y0), colour)

WHITE, SOFT, GREY = (238, 238, 238), (206, 206, 208), (150, 151, 154)
PH = None


def photo():
    global PH
    if PH is None:
        PH = np.asarray(Image.open(os.path.join(SRC, "panel.jpg")).convert("RGB")).astype(np.float32)
    return PH


def ink_colour(box):
    """The print's own colour in a photo box: the mean of its pixels at or above 82% of the box's brightest."""
    x0, y0, x1, y1 = box
    p = photo()[y0:y1, x0:x1].reshape(-1, 3)
    L = p.max(1)
    return tuple(p[L >= L.max() * 0.82].mean(0))


def photo_art(c, box, k_sharp=0.8, thr=14):
    """The photo's coloured picture in box (photo px), enlarged and sharpened, cut from the panel by how far it stands
    from the local background."""
    x0, y0, x1, y1 = box = (math.floor(box[0]), math.floor(box[1]), math.ceil(box[2]), math.ceil(box[3]))
    p = photo()[y0:y1, x0:x1]
    X0, Y0, X1, Y1 = c.box(box)
    w, h = round(X1 - X0), round(Y1 - Y0)
    big = cv2.resize(p, (w, h), interpolation=cv2.INTER_CUBIC)
    blur = cv2.GaussianBlur(big, (0, 0), 2.5 * F)
    big = np.clip(big + (big - blur) * k_sharp, 0, 255)
    bgc = np.median(np.r_[p[0], p[-1], p[:, 0], p[:, -1]], 0)
    dist = np.abs(p - bgc).max(2)
    m = np.clip((dist - thr) / 22, 0, 1).astype(np.float32)
    m = cv2.resize(m, (w, h), interpolation=cv2.INTER_CUBIC)
    m = np.clip((m - 0.5) * 2.2 + 0.5, 0, 1)
    ya, xa = round(Y0), round(X0)
    a = c.a[ya:ya + h, xa:xa + w]
    a[:] = a * (1 - m[..., None]) + big * m[..., None]


def ink_box(box, thr=0.45):
    """The extent of the photo's light ink inside box (photo px), to the half pixel."""
    x0, y0, x1, y1 = (math.floor(box[0]), math.floor(box[1]), math.ceil(box[2]), math.ceil(box[3]))
    L = photo()[y0:y1, x0:x1].max(2)
    bg = np.percentile(L, 30)
    n = np.clip((L - bg) / max(L.max() - bg, 1), 0, 1)
    ys, xs = np.where(n > thr)
    return (x0 + xs.min() - 0.25, y0 + ys.min() - 0.25, x0 + xs.max() + 1.25, y0 + ys.max() + 1.25)


def photo_ink(c, box, colour, thr=0.38):
    """The photo's own light line art in box, enlarged with a hard edge (the display's small icons)."""
    x0, y0, x1, y1 = box = (math.floor(box[0]), math.floor(box[1]), math.ceil(box[2]), math.ceil(box[3]))
    L = photo()[y0:y1, x0:x1].max(2)
    bg = np.percentile(L, 30)
    top = max(L.max(), bg + 1)
    n = np.clip((L - bg) / (top - bg), 0, 1)
    X0, Y0, X1, Y1 = c.box(box)
    w, h = round(X1 - X0), round(Y1 - Y0)
    m = cv2.resize(n.astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
    m = cv2.GaussianBlur(m, (0, 0), 0.3 * S)                   # rounder strokes: the photo's 8 px icons hold no finer shape
    m = np.clip((m - thr) * 5 + 0.5, 0, 1)
    blend(c.a, m, round(X0), round(Y0), colour)


def make_rect():
    """panel_angle.jpg warped square-on onto the front render's panel region, 4x (SIFT + RANSAC homography of the glass plane)."""
    fr = cv2.imread(os.path.join(SRC, "front.jpg"))
    pa = cv2.imread(os.path.join(SRC, "panel_angle.jpg"))
    x0, y0, x1, y1 = int(RX0), int(RY0), 822, 172
    tmpl = cv2.resize(fr[y0:y1, x0:x1], None, fx=RK, fy=RK, interpolation=cv2.INTER_CUBIC)

    def enh(im):
        g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
        return (np.clip(g ** 0.5, 0, 1) * 255).astype(np.uint8)
    sift = cv2.SIFT_create(4000)
    ka, da = sift.detectAndCompute(enh(tmpl), None)
    kb, db = sift.detectAndCompute(enh(pa), None)
    good = [m for m, n in cv2.BFMatcher().knnMatch(db, da, k=2) if m.distance < 0.8 * n.distance]
    src = np.float32([kb[g.queryIdx].pt for g in good])
    dst = np.float32([ka[g.trainIdx].pt for g in good])
    Hm, mask = cv2.findHomography(src, dst, cv2.RANSAC, 6.0)
    print("panel registration: %d inliers of %d" % (int(mask.sum()), len(good)))
    assert mask.sum() > 80
    out = cv2.warpPerspective(pa, Hm, (tmpl.shape[1], tmpl.shape[0]), flags=cv2.INTER_CUBIC)
    return out[:, :, ::-1].astype(np.float32)


RECT = None


def photo():
    global PH, RECT
    if PH is None:
        PH = make_rect()
    return PH


class MM(Canvas):
    """A canvas whose boxes are in mm (x0, y_top, x1, y_bottom) instead of panel-render px."""

    def box(self, b):
        x0, y0, x1, y1 = b
        return tx(x0), (self.top - y0) * S, tx(x1), (self.top - y1) * S


CEN = (2162.0, 185.0)      # the dial scale's centre in panel_rect px (the scale's own, on the glass; the raised dial is shifted)
SCALE_R = 148.0


def panel_base(h):
    """The panel's own face from the square-on render, every printed mark painted out (and the dial, which is modelled)."""
    p = photo().copy()
    L = p.max(2)
    bg = cv2.medianBlur(L.clip(0, 255).astype(np.uint8), 31).astype(np.float32)
    ink = (np.abs(L - bg) > 7).astype(np.uint8)
    keep = np.zeros_like(ink)
    keep[34:336, 44:846] = 1
    keep[34:344, 876:2540] = 1
    ink &= keep
    ink = cv2.dilate(ink, np.ones((5, 5), np.uint8))
    cv2.circle(ink, (2185, 190), 152, 1, -1)                  # the dial and its shadow
    p = cv2.inpaint(p.clip(0, 255).astype(np.uint8), ink * 255, 5, cv2.INPAINT_TELEA).astype(np.float32)
    # the faces are evened to their own medians (the render's glare is the studio's, not the glass's), the rims kept
    for x0, x1 in ((50, 842), (884, 2534)):
        face = p[40:330, x0:x1]
        med = np.percentile(face.reshape(-1, 3), 25, axis=0)
        face[:] = med
    # canvas pixel -> panel_rect pixel
    xs = (np.arange(TW) / S - W_MM / 2) * K + CX
    ys = FLOOR - (H_MM - np.arange(h) / S) * KY
    mx, my = np.meshgrid(((xs - RX0) * RK).astype(np.float32), ((ys - RY0) * RK).astype(np.float32))
    a = cv2.remap(p, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    return a + rng.normal(0, 0.6, a.shape[:2])[..., None]


NAMES = [  # key name, picture centre column, name ink x0-x1 (panel_rect px); pictures rows 208-270, names rows 271-286
    ("Stain", 983, (962, 1003)), ("Temp.", 1082, (1056, 1106)), ("Speed", 1180, (1154, 1207)),
    ("Extra Rinse", 1279, (1233, 1325)), ("i-Time", 1377, (1352, 1403)), ("Child Lock", 1476, (1434, 1520)),
    ("Steam", 1575, (1549, 1602)), ("Delay", 1674, (1650, 1698)),
]
LEFT = [("AI Wash", 1897, 1965, 47), ("Cotton", 1897, 1950, 93), ("Hygiene", 1897, 1962, 139), ("Baby Care", 1897, 1980, 185),
        ("Jeans", 1897, 1946, 231), ("Mumma Wash", 1897, 2018, 275), ("Delicate", 1897, 1966, 322)]
RIGHT = [("Remote", 2360, 2426, 47), ("Quick", 2385, 2426, 93), ("ECO", 2388, 2426, 139), ("Saree", 2381, 2426, 185),
         ("Refresh", 2362, 2426, 231), ("Spin", 2388, 2426, 275), ("Rinse+Spin", 2334, 2426, 322)]


def panel():
    """The panel, 600 x 79 mm (771-850 mm up): the drawer's section at the left, the display, the programme scale round the dial."""
    h = round((H_MM - PANEL_BOT) * S)
    c = Canvas(panel_base(h), H_MM)
    # ── the drawer's section: Haier's wordmark, the STEAM and 525 DRUM badges, HaiSmart ──
    lg = Image.open(os.path.join(LOGOS, "haier.png")).getchannel("A")
    c.place(crop_ink(np.asarray(lg).astype(np.float32) / 255), (128, 80, 302, 131), WHITE)
    c.place(icon("steam"), (127, 266, 160, 297), SOFT)
    c.cap("STEAM", 172, 220, 273, 286, SOFT, BOLD)
    c.place(icon("drum525"), (245, 265, 276, 296), SOFT)
    c.cap("525 DRUM", 287, 345, 275, 286, SOFT, BOLD)
    for x0, x1 in ((168, 228), (281, 352)):
        c.rule(x0, x1, 294, 2.2, GREY)
    c.place(icon("haismart"), (661, 252, 706, 297), WHITE)
    c.cap("Haismart", 655, 711, 301, 310, SOFT, ARIAL)

    # ── the display ──
    c.cap("AI", 967, 994, 94, 113, WHITE, ARIAL)
    for name, box in (("shirt", (1108, 92, 1136, 116)), ("bottle", (968, 155, 992, 181)), ("iron", (1038, 156, 1066, 180)),
                      ("wifi", (1416, 91, 1444, 113)), ("shirt", (1487, 92, 1515, 116)), ("circ", (1560, 91, 1588, 118)),
                      ("padlock", (1488, 154, 1514, 180))):
        c.place(icon(name), box, WHITE)
    for box in ((1038, 92, 1064, 116), (1110, 154, 1138, 181), (1415, 154, 1445, 180)):
        photo_ink(c, box, WHITE)
    for x0 in (1170, 1222, 1290, 1342):
        seven(c, (x0, 95, x0 + 46, 178), WHITE)
    for y in (118, 150):
        c.rule(1275, 1283, y, 8, WHITE)
    for name, cx_, (x0, x1) in NAMES:
        photo_art(c, (cx_ - 32, 208, cx_ + 32, 270))
        c.cap(name, x0, x1, 272, 286, WHITE)
        c.rule(x0 - 6, x1 + 6, 294, 2.4, GREY)
    c.cap("Hold 3s", 1455, 1498, 302, 311, GREY, ARIAL)
    c.rule(1186, 1215, 304, 1.6, GREY)
    c.rule(1245, 1275, 304, 1.6, GREY)
    c.rrect((1222, 298, 1238, 314), 8, 1.8, GREY)
    c.place(icon("playpause"), (1650, 115, 1698, 160), WHITE)

    # ── the programme scale round the dial: seven names each side with their leader lines, OFF above, Drum Clean under ──
    cx0, cy0 = CEN
    for name, x0, x1, yc in LEFT:
        c.cap(name, x0, x1, yc - 7, yc + 7, WHITE)
        dy = yc - cy0
        xe = cx0 - math.sqrt(max(SCALE_R ** 2 - dy * dy, 1))
        c.rule(x1 + 9, xe, yc, 2.2, GREY)
    for name, x0, x1, yc in RIGHT:
        c.cap(name, x0, x1, yc - 7, yc + 7, WHITE, NARROW, "r")
        dy = yc - cy0
        xs_ = cx0 + math.sqrt(max(SCALE_R ** 2 - dy * dy, 1))
        c.rule(xs_, x0 - 9, yc, 2.2, GREY)
    c.cap("OFF", 2142, 2176, 29, 43, WHITE, ARIAL, "c")
    c.cap("Drum Clean", 2100, 2226, 328, 344, WHITE, NARROW, "c")
    c.place(icon("shirt"), (1874, 150, 1896, 172), SOFT)
    a = c.a
    if HI:
        return a
    save(Image.fromarray(a.clip(0, 255).astype(np.uint8)), "panel.jpg", 92)


def strip():
    """The strip under the panel, 600 x 34 mm (737-771 mm up): the drawer's slot at the left, the AI POWER INVERTER plate between
    two ribbed chevrons, the ribbed recess at the right; the straight-on render's own light and shade, enlarged, the plate's
    words set again."""
    ph = np.asarray(Image.open(os.path.join(SRC, "front.jpg")).convert("RGB")).astype(np.float32)
    h = round((PANEL_BOT - STRIP_BOT) * S)
    xs = (np.arange(TW) / S - W_MM / 2) * K + CX
    ys = FLOOR - (PANEL_BOT - np.arange(h) / S) * KY
    mx, my = np.meshgrid(xs.astype(np.float32), ys.astype(np.float32))
    a = cv2.remap(ph, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    a = cv2.GaussianBlur(a, (0, 0), 1.6 * F)
    a = np.clip(a + (a - cv2.GaussianBlur(a, (0, 0), 5 * F)) * 0.8, 0, 255)
    c = MM(a, PANEL_BOT)
    x0, y0, x1, y1 = PLATE
    face = a[round((PANEL_BOT - y0 + 1.5) * S):round((PANEL_BOT - y1 - 1.5) * S), round(tx(x0 + 2.5)):round(tx(x1 - 2.5))]
    face[:] = np.median(face.reshape(-1, 3), 0) * np.linspace(1.05, 0.95, face.shape[0])[:, None, None]
    # AI POWER INVERTER: capitals 4.1 mm tall, 57.5 mm wide, centred on the plate, 755 mm up
    c.cap("AI POWER INVERTER", -28.7, 28.7, 757.0, 752.9, (228, 228, 230), BOLD)
    if HI:
        return a
    save(Image.fromarray(a.clip(0, 255).astype(np.uint8)), "strip.jpg", 90)


def knob_top():
    """The dial's face, 60 mm across at 12.4 px per mm: brushed steel in a cone of light (Haier's close-up shows two bright
    fans and two dark ones), a bright rim, the pointer line up at the top."""
    n = 744
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    dx, dy = xx - n / 2, yy - n / 2
    r = np.hypot(dx, dy) / (n / 2)
    th = np.arctan2(dy, dx)
    fan = 0.5 + 0.5 * np.cos(2 * (th - 0.62))                  # two bright fans across the face
    a = 70 + 150 * fan ** 1.6
    a += cv2.GaussianBlur(rng.normal(0, 22, (n, n)).astype(np.float32), (0, 0), sigmaX=0.6 * 6, sigmaY=0.5)   # brushing
    a = np.where(r < 0.1, 60, a)
    a = a * (0.55 + 0.45 * np.clip(r / 0.5, 0, 1))
    rim = np.clip((r - 0.9) / 0.1, 0, 1)
    a = a * (1 - rim) + (200 - 60 * np.abs(np.cos(th * 1.0))) * rim
    a = np.repeat(a[..., None], 3, 2) * np.array([1.0, 1.0, 1.03])
    m = np.zeros((n, n), np.float32)
    cv2.line(m, (n // 2 - 6, int(n * 0.1)), (n // 2 - 6, int(n * 0.34)), 1.0, 11, cv2.LINE_AA)
    m = cv2.GaussianBlur(m, (0, 0), 1.2)
    a = a * (1 - m[..., None] * 0.9) + np.array([236, 236, 238]) * m[..., None] * 0.9
    Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(os.path.join(D, "knob_top.jpg"), quality=90, subsampling=0, optimize=True)
    print("wrote knob_top.jpg")


def front():
    """The front below the strip, 600 x 725 mm (12-737 mm up), 2 px per mm: the photo's own paint with the studio light
    evened out and tinted to the cabinet's colour, the door and its seat filled in from round about, the flap kept."""
    ph = np.asarray(Image.open(os.path.join(SRC, "front.jpg")).convert("RGB")).astype(np.float32)
    k = 2.0
    w, h = round(W_MM * k), round((STRIP_BOT - FEET) * k)
    xs = CX + (np.arange(w) / k - W_MM / 2) * K
    ys = FLOOR - (STRIP_BOT - np.arange(h) / k) * KY
    mx, my = np.meshgrid(xs.astype(np.float32), ys.astype(np.float32))
    a = cv2.remap(ph, mx, my, cv2.INTER_LINEAR)
    a[:, :4] = a[:, 4:5]; a[:, -4:] = a[:, -5:-4]
    yy, xx = np.mgrid[0:h, 0:w]
    Xmm, Ymm = xx / k - W_MM / 2, STRIP_BOT - yy / k
    r = np.hypot(Xmm - DOOR["x"], Ymm - DOOR["y"])
    lum = a.mean(2)
    x, y = xx / w - 0.5, yy / h - 0.5
    A = np.stack([np.ones_like(x), x, y, x * x, y * y, x * y, y ** 3, x * y * y], -1).reshape(-1, 8)
    use = ((r > DISH_R + 12) & (np.hypot(Xmm - FLAP["x"], Ymm - FLAP["y"]) > FLAP["r"] + 6) & (yy > 8)).reshape(-1)
    use &= (xx.reshape(-1) > 12) & (xx.reshape(-1) < w - 12)
    cf, *_ = np.linalg.lstsq(A[use], np.log(np.maximum(lum, 1)).reshape(-1)[use], rcond=None)
    n = lum / np.exp(A @ cf).reshape(h, w)
    n = 1 + (n / np.median(n.reshape(-1)[use]) - 1) * 0.7
    a = np.clip(n, 0.3, 2.0)[..., None] * BODY
    R0 = DISH_R + 9
    ang = np.arctan2(Ymm - DOOR["y"], Xmm - DOOR["x"])
    ts = np.linspace(-np.pi, np.pi, 721)
    sx = (DOOR["x"] + R0 * np.cos(ts) + W_MM / 2) * k
    sy = (STRIP_BOT - (DOOR["y"] + R0 * np.sin(ts))) * k
    ok = (sx >= 0) & (sx < w) & (sy >= 8) & (sy < h)
    ring = np.zeros((len(ts), 3), np.float32)
    ring[ok] = a[sy[ok].astype(int), sx[ok].astype(int)]
    med = np.median(a.reshape(-1, 3), 0)
    iok = np.where(ok)[0]
    for ch in range(3):
        ring[~ok, ch] = np.interp(np.where(~ok)[0], np.r_[iok - 721, iok, iok + 721], np.tile(ring[iok, ch], 3))
    ker = np.exp(-np.linspace(-3, 3, 61) ** 2)
    ker /= ker.sum()
    ring = np.stack([np.convolve(np.r_[ring[-30:, ch], ring[:, ch], ring[:30, ch]], ker, "same")[30:-30] for ch in range(3)], 1)
    idx = np.clip(np.round((ang + np.pi) / (2 * np.pi) * 720).astype(int), 0, 720)
    t = np.clip(r / R0, 0, 1)[..., None] ** 2
    fill = ring[idx] * t + med * (1 - t) + rng.normal(0, 1.0, (h, w))[..., None]
    hole = cv2.GaussianBlur((r < DISH_R + 6).astype(np.float32), (0, 0), 1.5)[..., None]
    a = cv2.GaussianBlur(a, (0, 0), 0.8) * (1 - hole) + fill * hole
    a[:6] = a[6:7]
    save(Image.fromarray(a.clip(0, 255).astype(np.uint8)), "front.jpg", 88)


def drum():
    """The drum wall, front (top) to back, a 96 mm strip of its circumference: pillows behind the lip, a double rib, staggered
    holes, plain steel (Haier's open-door photos of this model; the bands, pitch and holes ESTIMATED)."""
    k = 4.0
    w, h = round(96 * k), round(330 * k)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    ymm, xmm = yy / k, xx / k
    a = 150 + 22 * np.cos(xmm / 96 * 2 * np.pi) + cv2.GaussianBlur(rng.normal(0, 14, (h, w)).astype(np.float32), (0, 0), sigmaX=0.6, sigmaY=30)
    P = 9.0
    u, v = (xmm % P) / P - 0.5, ((ymm - 18) % P) / P - 0.5
    sq = (np.maximum(abs(u), abs(v)) < 0.39)
    edge = np.clip((0.39 - np.maximum(abs(u), abs(v))) * 30, 0, 1)
    lit = np.where(abs(u) > abs(v), np.sign(-u), np.sign(-v))
    zone = (ymm > 18) & (ymm < 110)
    a = np.where(zone, np.where(sq, a * (1.05 + 0.18 * lit * (1 - edge)), a * 0.62), a)
    for cc in (115.0, 122.5):
        dd = abs(ymm - cc)
        a = np.where(dd < 2.6, a * (1.25 - 0.35 * (dd / 2.6) ** 2), a)
    img = np.repeat(a[..., None], 3, 2) * np.array([1.0, 1.01, 1.03])
    im = Image.fromarray(img.clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    rr, pitch = 2.25 * k, 9.5 * k
    for i, y in enumerate(np.arange(135 * k, 250 * k, pitch * 0.866)):
        off = (pitch / 2) if i % 2 else 0
        for x in np.arange(off - pitch, w + pitch, pitch):
            d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(20, 21, 23))
            d.arc([x - rr - 1, y - rr - 1, x + rr + 1, y + rr + 1], 200, 340, fill=(205, 207, 210), width=2)
    save(im, "drum.jpg", 86)


def flat_relief(a):
    """A render made square-on: the studio light evened out (a smooth fit divided away), the pressed relief kept at 70%,
    tinted to the cabinet's colour."""
    lum = a.mean(2)
    h, w = lum.shape
    yy, xx = np.mgrid[0:h, 0:w]
    x, y = xx / w - 0.5, yy / h - 0.5
    A = np.stack([np.ones_like(x), x, y, x * x, y * y, x * y], -1).reshape(-1, 6)
    cf, *_ = np.linalg.lstsq(A, np.log(np.maximum(lum, 1)).reshape(-1), rcond=None)
    n = lum / np.exp(A @ cf).reshape(h, w)
    n = 1 + (n / np.median(n) - 1) * 0.7
    n = cv2.GaussianBlur(n, (0, 0), 0.7)
    return np.clip(np.clip(n, 0.3, 2.0)[..., None] * BODY, 0, 255)


def sides():
    """Both side walls from Haier's straight-on side render (the machine's right side, front at the left): columns 179-822, rows
    49-942 of the render, the cabinet's face to its back and 848.5 mm down to the feet; the left wall is the same turned round."""
    ph = np.asarray(Image.open(os.path.join(SRC, "side_r.jpg")).convert("RGB")).astype(np.float32)
    k = 1.5
    w, h = round(D_CAB * k), round((H_MM - FEET) * k)
    a = cv2.resize(ph[49:942, 179:822], (w, h), interpolation=cv2.INTER_AREA)
    out = flat_relief(a)
    save(Image.fromarray(out.astype(np.uint8)), "side_r.jpg", 88)
    save(Image.fromarray(out[:, ::-1].astype(np.uint8)), "side_l.jpg", 88)


def back():
    """The back from Haier's straight-on back render: the same crop, the pressed panel with its bosses kept."""
    ph = np.asarray(Image.open(os.path.join(SRC, "back.jpg")).convert("RGB")).astype(np.float32)
    k = 1.5
    w, h = round(W_MM * k), round((H_MM - FEET) * k)
    a = cv2.resize(ph[49:942, 182:822], (w, h), interpolation=cv2.INTER_AREA)
    save(Image.fromarray(flat_relief(a).astype(np.uint8)), "back.jpg", 88)


# ── --hi: the print decals (12 px per mm), each piece under 4096 px; decals.json gives each piece's face and its u, v
# rectangle in that face's own UVs. The dial's place is left out of the display's piece: the dial is modelled. ──
PIECES = {   # name: (face, panel_rect box x0, y0, x1, y1)
    "drawer": ("drawer", 100, 60, 780, 330),
    "display": ("panel", 930, 78, 1712, 320),
    "scale": ("panel", 1850, 22, 2450, 352),
}


def decals():
    a_panel = panel()
    a_strip = strip()
    out = {}
    for key, (face, x0, y0, x1, y1) in PIECES.items():
        X0, X1 = round(tx(pX(x0))), round(tx(pX(x1)))
        Y0, Y1 = round((H_MM - pY(y0)) * S), round((H_MM - pY(y1)) * S)
        assert X1 - X0 <= 4096 and Y1 - Y0 <= 4096, (key, X1 - X0, Y1 - Y0)
        piece = a_panel[Y0:Y1, X0:X1]
        name = f"print_{key}.jpg"
        Image.fromarray(piece.clip(0, 255).astype(np.uint8)).save(os.path.join(D, name), quality=88, subsampling=0, optimize=True)
        h, w = a_panel.shape[:2]
        out[key] = {"file": name, "face": face, "rect": [X0 / w, Y0 / h, X1 / w, Y1 / h]}
        print("wrote", name, (X1 - X0, Y1 - Y0))
    # the plate's piece, 5 mm round its edge
    px0, py0, px1, py1 = PLATE[0] - 4, PLATE[1] + 3, PLATE[2] + 4, PLATE[3] - 3
    X0, X1 = round(tx(px0)), round(tx(px1))
    Y0, Y1 = round((PANEL_BOT - py0) * S), round((PANEL_BOT - py1) * S)
    piece = a_strip[Y0:Y1, X0:X1] * SHADE["strip.jpg"]
    Image.fromarray(piece.clip(0, 255).astype(np.uint8)).save(os.path.join(D, "print_plate.jpg"), quality=88, subsampling=0, optimize=True)
    h, w = a_strip.shape[:2]
    out["plate"] = {"file": "print_plate.jpg", "face": "plate", "rect": [X0 / w, Y0 / h, X1 / w, Y1 / h]}
    print("wrote print_plate.jpg", (X1 - X0, Y1 - Y0))
    with open(os.path.join(D, "decals.json"), "w") as fh:
        json.dump(out, fh, indent=1)


if HI:
    decals()
    sys.exit(0)
panel()
strip()
knob_top()
front()
sides()
back()
drum()

m = lambda v: round(v / 1000, 5)
layout = {
    "feet": m(FEET), "panel_bot": m(PANEL_BOT), "strip_bot": m(STRIP_BOT), "d_cab": m(D_CAB), "door_proud": m(DOOR_PROUD),
    "glass": [m(v) for v in GLASS], "seam": m(SEAM), "drawer": [m(v) for v in DRAWER], "lip": [m(v) for v in LIP],
    "plate": [m(v) for v in PLATE], "knob": {"x": m(KNOB["x"]), "y": m(KNOB["y"]), "r": m(KNOB["r"])},
    "door": {"x": m(DOOR["x"]), "y": m(DOOR["y"]), "rim": m(RIM_R), "dish": m(DISH_R)},
    "flap": {"x": m(FLAP["x"]), "y": m(FLAP["y"]), "r": m(FLAP["r"])}, "feet_x": [m(v) for v in FEET_X],
}
with open(os.path.join(D, "layout.json"), "w") as f:
    json.dump(layout, f, indent=1)
print(json.dumps(layout))
