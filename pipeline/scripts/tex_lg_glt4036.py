"""Textures for the LG GLT4036TVPZ double-door refrigerator (398 L, Shiny Steel, touch display on the freezer door).
usage: python tex_lg_glt4036.py <photos dir> <logos dir> <out dir>
  photos: lg_glt4036/DZ-01.jpg (LG's straight-on front of this model), DZ-02.jpg (LG's picture of this model's energy
          label: the BEE "Power Savings Guide" edition, label period 1 Jan 2026 to 31 Dec 2028, Model/Year GLT403/2026)
  logos:  lg.png
  writes <out dir>/lg_glt4036/*.jpg|png, and the label cut out of LG's picture to
  <photos dir>/lg_glt4036/bee_cut_label.png (tex_bee_redraw.py with bee_redraw/lg_glt4036.json then redraws it sharp)

Doors (Shiny Steel, PET film): LG's front picture DZ-01 is 1.443 mm a pixel across (485 px for 700 mm) but 1.516 mm a
pixel up (rows 87 to 1248 for LG's 1760 mm: the picture is about 5% squashed in height, which is why it measures about
1.69 m at the across scale). Each door is the photo's own colour and light (blurred to its broad shading, the LG mark,
the energy label and the display painted out, as they are decals) with fine vertical hairline streaks laid over it, x
SHADE (matched to the energy label's white in a render: at 0.79 the render's fridge and freezer doors read 0.60 and
0.61 of the label's white against DZ-01's 0.66 and 0.68, so 0.87). Sides: 0.87 of the door's grey on LG's 3/4 pictures DZ-03/04.
The touch display is redrawn at 12 px per mm: its layout, words and asterisks from the drawing of "Control Panel 1: On the
Freezer Door" in LG's owner's manual MFL72036801 (-18 and 3 with degree C, "Freezer" / "*Convertible", "Fridge" / "*Express
Freeze", "*Wi-Fi", "* Hold 3 seconds", the LED bars), "ThinQ" at its top and "Smart Inverter" at its foot as on DZ-01;
places as fractions of the window measured on DZ-01. The Smart Inverter icon beside the words is about 4 px on every LG
picture: drawn as the square outline those pictures show, nothing inside it.
Inside (LG's open picture DZ-06): the freezer's "Convertible" plate, the fridge's "Hygiene Fresh" plate and the Fresh 0
Zone tray's "Fresh 0 Zone / Fish & Meat" print are redrawn at 12 px per mm in Avenir Next.
LG publishes no rear picture of this model: no rear texture (the builder leaves the back plain).
"""
import os
import sys
from collections import deque

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

PHOTOS, LOGOS, OUT = sys.argv[1:4]
SRC = os.path.join(PHOTOS, "lg_glt4036")
D = os.path.join(OUT, "lg_glt4036")
os.makedirs(D, exist_ok=True)
rng = np.random.default_rng(4036)
FONT = "/System/Library/Fonts/Avenir Next.ttc"
SHADE = float(os.environ.get("SHINY_SHADE", "0.87"))
K = 12   # px per mm for the prints
# the hairline streaks' strength (grey levels): at 2.5 the render's door showed 4 times the column-to-column contrast
# of DZ-01 (0.8-1.7 against 0.2) and read ribbed; 1.5 keeps the fine lines DZ-05 shows at the 3/4 view
STREAK = float(os.environ.get("SHINY_STREAK", "1.5"))


def save(img, name, q=88):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


def font(px, face=7):
    return ImageFont.truetype(FONT, px, index=face)


def streaks(w, h, amp):
    """the film's hairlines: random per-column values drawn out along y (long, fine, vertical), plus shorter strokes"""
    a = rng.normal(0, 1, (h, w)).astype(np.float32)
    a = cv2.GaussianBlur(a, (0, 0), sigmaX=0.6, sigmaY=60)
    b = rng.normal(0, 1, (h, w)).astype(np.float32)
    b = cv2.GaussianBlur(b, (0, 0), sigmaX=0.5, sigmaY=12)
    s = a / (a.std() + 1e-6) + 0.45 * b / (b.std() + 1e-6)
    return s / s.std() * amp


def door(photo, rows, cols, size):
    y0, y1 = rows
    x0, x1 = cols
    crop = photo[y0:y1, x0:x1].astype(np.float32)
    low = cv2.resize(crop, size, interpolation=cv2.INTER_AREA if size[0] < crop.shape[1] else cv2.INTER_CUBIC)
    low = cv2.GaussianBlur(low, (0, 0), 7)
    out = low * SHADE + streaks(size[0], size[1], STREAK)[..., None]
    return Image.fromarray(out.clip(0, 255).astype(np.uint8))


def doors():
    im = np.asarray(Image.open(os.path.join(SRC, "DZ-01.jpg")).convert("RGB")).copy()
    # decals painted out (px boxes a few px round their ink): the LG mark, the energy label, the display
    mask = np.zeros(im.shape[:2], np.uint8)
    mask[106:130, 786:831] = 255
    mask[95:268, 1140:1232] = 255
    mask[198:312, 983:1030] = 255
    bgr = cv2.inpaint(cv2.cvtColor(im, cv2.COLOR_RGB2BGR), mask, 6, cv2.INPAINT_TELEA)
    im = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    # body 764-1248 across (3 px in from each edge); freezer door rows 90 (under the top bevel) to 452 (its foot,
    # 1.205 m); the fridge door's panel under the bright strip, rows 491 (1.148 m) to 1230 (its foot, 0.026 m)
    save(door(im, (90, 452), (767, 1245), (700, 555)), "door_freezer.jpg", 86)
    save(door(im, (491, 1230), (767, 1245), (700, 1122)), "door_fridge.jpg", 86)


def side():
    """painted steel side, 0.87 of the door's grey (DZ-03: 150 against 171; DZ-04: 154 against 170), the doors' fall"""
    w, h = 256, 640
    y = np.linspace(0, 1, h)[:, None]
    xx = np.linspace(-1, 1, w)[None, :]
    shade = 1.0 - 0.14 * y ** 1.3 - 0.03 * xx ** 2
    a = (0.87 * 168 * SHADE + rng.normal(0, 0.9, (h, w))) * shade
    save(Image.fromarray(np.repeat(a[..., None], 3, 2).clip(0, 255).astype(np.uint8)), "side.jpg", 88)


def label_cut():
    src = Image.open(os.path.join(SRC, "DZ-02.jpg")).convert("RGB")
    sa = np.asarray(src).astype(int)
    ys_, xs_ = np.where((sa.sum(2) < 735) & (np.arange(sa.shape[1])[None, :] < 1000))
    lab = src.crop((xs_.min() + 6, ys_.min() + 6, xs_.max() - 4, ys_.max() - 4)).convert("RGBA")
    px = lab.load()
    w, h = lab.size
    seen = np.zeros((h, w), bool)
    q = deque([(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)])
    while q:
        x, y = q.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or seen[y, x]:
            continue
        r, g, bl, _ = px[x, y]
        if min(r, g, bl) < 205 and not (r > 235 and g < 215):
            continue
        seen[y, x] = True
        px[x, y] = (r, g, bl, 0)
        q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    lab.save(os.path.join(SRC, "bee_cut_label.png"), optimize=True)
    print("label cut", lab.size, "aspect", round(lab.size[1] / lab.size[0], 4))


def lgmark():
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import tex_lg_mark
    a = np.asarray(tex_lg_mark.lg_hi(LOGOS, 680).convert("RGBA")).astype(float)
    a[..., 3] *= 1 - np.clip((a[..., :3].min(2) - 150) / 70, 0, 1)
    mark = np.zeros(a.shape, np.uint8)
    mark[..., :3] = (84, 86, 90)
    mark[..., 3] = (a[..., 3] * 0.95).clip(0, 255).astype(np.uint8)
    save(Image.fromarray(mark), "lgmark.png")


def words(d, parts, cx, cy, cap_mm, colour, width_mm=None, anchor="lm"):
    """parts = [(text, face)] on one line centred at (cx, cy) px; cap height cap_mm, or the size that makes the line
    width_mm wide"""
    probe = font(200, parts[0][1])
    l, t, r, b = d.textbbox((0, 0), "H", font=probe)
    px = round(200 * cap_mm * K / (b - t)) if cap_mm else 0
    if width_mm:
        tot = sum(d.textlength(tx, font=font(200, f)) for tx, f in parts)
        px = round(200 * width_mm * K / tot)
    fs = [font(px, f) for _, f in parts]
    ws = [d.textlength(tx, font=f) for (tx, _), f in zip(parts, fs)]
    x = cx - sum(ws) / 2
    for (tx, _), f, wd in zip(parts, fs, ws):
        d.text((x, cy), tx, font=f, fill=colour, anchor=anchor)
        x += wd
    return x


def seven(d, x, y, w, h, ch, col):
    """one hexagonal seven-segment digit (bar t = 0.21 w, gap 0.62 t) in a box w x h (tex_lg_glt4626.py)"""
    t = 0.21 * w
    g = 0.62 * t / 2
    segs = {"1": "bc", "3": "abgcd", "8": "abcdefg"}[ch]
    hh = h / 2

    def hbar(cx0, cx1, cy):
        return [(cx0 + g, cy), (cx0 + g + t / 2, cy - t / 2), (cx1 - g - t / 2, cy - t / 2), (cx1 - g, cy), (cx1 - g - t / 2, cy + t / 2), (cx0 + g + t / 2, cy + t / 2)]

    def vbar(cx, cy0, cy1):
        return [(cx, cy0 + g), (cx + t / 2, cy0 + g + t / 2), (cx + t / 2, cy1 - g - t / 2), (cx, cy1 - g), (cx - t / 2, cy1 - g - t / 2), (cx - t / 2, cy0 + g + t / 2)]
    P = {"a": hbar(x + t / 2, x + w - t / 2, y + t / 2), "g": hbar(x + t / 2, x + w - t / 2, y + hh), "d": hbar(x + t / 2, x + w - t / 2, y + h - t / 2),
         "f": vbar(x + t / 2, y + t / 2, y + hh), "b": vbar(x + w - t / 2, y + t / 2, y + hh), "e": vbar(x + t / 2, y + hh, y + h - t / 2), "c": vbar(x + w - t / 2, y + hh, y + h - t / 2)}
    for k in segs:
        d.polygon(P[k], fill=col)


def display():
    """the touch display window, 54 x 156 mm (DZ-01: 37 x 103 px), black glass; positions as fractions of its height"""
    W_, H_ = 54 * K, 156 * K
    img = Image.new("RGBA", (W_, H_), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, W_ - 1, H_ - 1], 4 * K, fill=(8, 8, 9, 255))
    lit, lbl, bar = (214, 218, 255, 255), (206, 208, 212, 255), (92, 94, 98, 255)
    y = lambda f: f * H_
    # ThinQ (DZ-01, 0.085 down)
    words(d, [("ThinQ", 2)], W_ / 2, y(0.085), 5.4, lit, anchor="lm")
    # -18 degree C and 3 degree C, lit (the manual's drawing: a minus bar, two digits, degree C high at the right)
    dw, dh = 8.4 * K, 14.6 * K
    cy = y(0.232)
    d.rounded_rectangle([W_ * 0.17, cy - 0.8 * K, W_ * 0.17 + 3.4 * K, cy + 0.8 * K], 0.6 * K, fill=lit)
    seven(d, W_ * 0.38 - dw / 2, cy - dh / 2, dw, dh, "1", lit)
    seven(d, W_ * 0.58 - dw / 2, cy - dh / 2, dw, dh, "8", lit)
    words(d, [("°C", 5)], W_ * 0.80, cy - dh * 0.32, 2.5, lit)
    cy = y(0.355)
    seven(d, W_ * 0.58 - dw / 2, cy - dh / 2, dw, dh, "3", lit)
    words(d, [("°C", 5)], W_ * 0.80, cy - dh * 0.32, 2.5, lit)
    # the button words; "Freezer" and "Fridge" with the manual's dotted underline, an LED bar left of each starred line

    def dotted(cx, cy_, half):
        for i in range(int(2 * half / (0.9 * K))):
            x = cx - half + i * 0.9 * K
            d.ellipse([x - 0.18 * K, cy_ - 0.18 * K, x + 0.18 * K, cy_ + 0.18 * K], fill=lbl)

    def ledbar(cy_):
        d.rectangle([W_ * 0.09, cy_ - 1.5 * K, W_ * 0.09 + 0.9 * K, cy_ + 1.5 * K], fill=bar)
    cap = 2.2
    words(d, [("Freezer", 5)], W_ / 2, y(0.485), cap, lbl)
    dotted(W_ / 2, y(0.485) + 2.2 * K, 7.5 * K)
    words(d, [("*Convertible", 5)], W_ / 2 + 1.5 * K, y(0.518), cap, lbl)
    ledbar(y(0.518))
    words(d, [("Fridge", 5)], W_ / 2, y(0.600), cap, lbl)
    dotted(W_ / 2, y(0.600) + 2.2 * K, 6.5 * K)
    words(d, [("*Express Freeze", 5)], W_ / 2 + 1.5 * K, y(0.632), cap, lbl)
    ledbar(y(0.632))
    words(d, [("*Wi-Fi", 5)], W_ / 2 + 1.5 * K, y(0.770), cap, lbl)
    ledbar(y(0.770))
    words(d, [("* Hold 3 seconds", 5)], W_ / 2, y(0.880), 1.9, lbl)
    # the Smart Inverter mark at the foot: the icon's square outline (all LG's pictures resolve of it) and the words
    cy = y(0.946)
    d.rounded_rectangle([W_ * 0.15, cy - 2.2 * K, W_ * 0.15 + 4.4 * K, cy + 2.2 * K], 0.7 * K, outline=lbl, width=max(2, int(0.45 * K)))
    words(d, [("Smart Inverter", 5)], W_ * 0.60, cy, 2.0, lbl, width_mm=26)
    save(img, "display.png")


def spun(w_mm, h_mm, cu, cv):
    """tex_lg_glt3426.py's spun steel: rings round one centre, the light in two broad lobes"""
    w, h = round(w_mm * K), round(h_mm * K)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dx, dy = (xx - cu * w) / K, (yy - cv * h) / K
    r, th = np.hypot(dx, dy), np.arctan2(dy, dx)
    v = 176 + 30 * np.sin(2 * th + 0.9) * (1 - np.exp(-r / 6)) + 5 * np.cos(r * 2 * np.pi / 0.7) * np.exp(-r / 120)
    v += rng.normal(0, 1.6, v.shape)
    return np.stack([v, v, v + 2], axis=2)


def plate(name, w_mm, h_mm, parts, frac):
    a = spun(w_mm, h_mm, 0.68, 0.28)
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, im.width - 1, im.height - 1], round(2.5 * K), outline=(132, 134, 138), width=round(0.5 * K))
    words(d, parts, im.width / 2, im.height * 0.5, 0, (34, 36, 40), width_mm=w_mm * frac)
    save(im, name, 90)


def prints():
    # DZ-06: the freezer's "Convertible" plate and the fridge's "Hygiene Fresh" plate, each about 168 x 76 mm (109 x 49 px
    # at 1.548 mm a pixel), the words about half the plate wide ("Convertible" bold; "Hygiene" bold, "Fresh" regular)
    plate("plate_convertible.jpg", 168, 76, [("Convertible", 2)], 0.47)
    plate("plate_hygiene.jpg", 168, 76, [("Hygiene ", 2), ("Fresh", 7)], 0.55)
    # the Fresh 0 Zone tray's print, as on DZ-06 (the same words as the GLT3816's: "Fresh 0 Zone / Fish & Meat")
    im = Image.new("RGBA", (round(170 * K), round(37.8 * K)), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    words(d, [("Fresh 0 ", 2), ("Zone", 7)], im.width / 2, im.height * 0.35, 8.6, (60, 62, 66, 255))
    words(d, [("Fish & Meat", 7)], im.width / 2, im.height * 0.70, 4.6, (96, 98, 104, 255))
    for sx in (-1, 1):
        cx, cy = im.width / 2 + sx * 25 * K, im.height * 0.66
        d.rounded_rectangle([cx - 5.5 * K, cy - 0.9 * K, cx + 5.5 * K, cy + 0.9 * K], round(0.9 * K), fill=(40, 42, 46, 255))
    save(im, "print_fresh0.png")


doors()
side()
label_cut()
lgmark()
display()
prints()
