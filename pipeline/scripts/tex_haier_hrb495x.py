"""Textures for the Haier HRB-4951BISA-P and HRB-4952BIS-P (445 L bottom mount, Magic Convertible), one body: Inox Steel,
Graphite Black (HRB-4952BGK-P) and Luxe Black (HRB-4951BLBA-P).

A copy of tex_haier_hrb4052.py (the 355 L of the same series: the same steel, handle, panel, prints and inside words).
usage: python3 tex_haier_hrb495x.py <photos dir> <logos dir> <out dir>
  photos (pipeline/sources/photos/haier_hrb495x/, Haier India's galleries, 1200 x 1200; SOURCES.txt):
    bis_g01.jpg   Inox Steel straight on (HRB-4952BIS-P, the same file on the HRB-4951BISA-P page): body x 414-804, rows
                  108 (top) to 1088 (floor), width against height 0.396 = 703 / 1775: every door height is read here
    bgk_g01.jpg   Graphite Black straight on (colour only: 65.8 ... the HRB-4052's Graphite Black photo to 0.5 levels)
    blba_g01.jpg  Luxe Black straight on (colour only: a neutral 71.7 over the fridge door's middle)
    bis_g04.jpg   the back straight on: body x 440-797, rows 119-1089 (its width against its height 0.368, not this
                  body's 0.396: used stretched to the cabinet, ESTIMATED)
  writes <out dir>/haier_hrb495x/: door_fridge_<f>.jpg, door_freezer_<f>.jpg (f = ix, gk, lb), channel.jpg, logo.png,
    print_magic_<f>.png, display.jpg, rear.jpg, the inside words (as tex_haier_hrb4052.py) and print_fruit.png
Every word is set at 12 px per mm in Avenir Next.
"""
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

PHOTOS, LOGOS, OUT = sys.argv[1:4]
SLUG = "haier_hrb495x"
SRC = os.path.join(PHOTOS, SLUG)
D = os.path.join(OUT, SLUG)
os.makedirs(D, exist_ok=True)
AV = "/System/Library/Fonts/Avenir Next.ttc"
DEMI, REG, BOLD = 2, 7, 0
S = 12.0                                    # px per mm for print (12 on the model)
rng = np.random.default_rng(4052)

# ── the photo sets: door colour (RGB, before the viewer's light), streak strength, each door's level, and the photo ──
# Straight-on fronts, as a ratio to the wordmark's white: the dark steel fridge door 0.25-0.28, freezer 0.31 (55-69,
# 62-76, 77-94); Inox fridge door 0.67 / 0.63 (left / right third), freezer 0.55, neutral grey. The bases and levels are
# tuned until the gate's straight-on and 3/4 renders give the same ratios (REVIEW.md). Each photo's door heights are its
# own body's: the dark steel photos show the 1640 mm body, the Inox photo this 1730 mm one.
FINISHES = {
    # Graphite Black: the HRB-4052's recipe as it is (bgk_g01's fridge door 68.0, 75.4, 92.4; the HRB-4052's 67.8, 74.9,
    # 91.9 read the same way). Luxe Black: that recipe made neutral at the same level (blba_g01 71.7). Inox: the HRB-4052
    # Inox recipe, its base times 151.3 / 158.6 (bis_g01 against the HRB-4052 Inox front, 700-1250 mm)
    "gk": {"photo": "bgk_g01.jpg", "base": (39, 43, 55), "grain": 0.25, "bands": 1.3,
           "level": {"door_fridge": 1.0, "door_freezer": 1.15},
           "rows": (109.0, 1089.0), "cols": (413.0, 790.0), "h_mm": 1775.0,
           "fridge": (645.0, 1775.0), "freezer": (43.0, 587.0)},
    "lb": {"photo": "blba_g01.jpg", "base": (42, 42, 43), "grain": 0.25, "bands": 1.3,
           "level": {"door_fridge": 1.0, "door_freezer": 1.15},
           "rows": (116.0, 1133.0), "cols": (356.0, 744.0), "h_mm": 1775.0,
           "fridge": (645.0, 1775.0), "freezer": (43.0, 587.0)},
    "ix": {"photo": "bis_g01.jpg", "base": (115, 115, 116), "grain": 0.5, "bands": 1.1,
           "level": {"door_fridge": 1.01, "door_freezer": 0.92},
           "rows": (108.0, 1088.0), "cols": (414.0, 804.0), "h_mm": 1775.0,
           "fridge": (645.0, 1775.0), "freezer": (43.0, 587.0)},
}
GAIN_K = 0.5
# this fridge's doors (mm from the floor, on the Inox front; the builder uses the same numbers)
FRIDGE = (645.0, 1775.0)                    # the fridge door, its bottom edge to the top
FREEZER_FACE = (43.0, 587.0)                # the freezer door's steel face, under the handle's bar


def save(img, name, q=88):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


def row_profile(f, mm0, mm1, n):
    """The photo's light down a door from mm1 (top) to mm0 (bottom), n samples, relative to its middle half's mean.
    Columns: the door's left and right thirds, which miss the display, the wordmark and the print."""
    g = np.asarray(Image.open(os.path.join(SRC, f["photo"])).convert("L")).astype(float)
    top, floor = f["rows"]
    k = (floor - top) / f["h_mm"]
    x0, x1 = f["cols"]
    w = x1 - x0
    xs = np.r_[int(x0 + 0.06 * w):int(x0 + 0.3 * w), int(x0 + 0.7 * w):int(x1 - 0.06 * w)]
    out = []
    for mm in np.linspace(mm1, mm0, n):
        r = int(round(floor - mm * k))
        out.append(g[max(r - 2, 0):r + 3, xs].mean())
    p = np.array(out)
    p = cv2.GaussianBlur(p[:, None], (1, 0), 3).ravel() if n > 12 else p
    mid = p[n // 4:3 * n // 4].mean()
    return p / mid


def col_profile(f, mm0, mm1, w):
    """The photo's light across a door (left to right), w samples, as a share of its mean: the soft vertical light and
    dark bands of polished steel in Haier's straight front (every row between mm0 and mm1 shows the same bands; rows
    clear of the wordmark, the panel and the print). The outer 12 mm are the doors' rounded edges: held."""
    g = np.asarray(Image.open(os.path.join(SRC, f["photo"])).convert("L")).astype(np.float32)
    top, floor = f["rows"]
    k = (floor - top) / f["h_mm"]
    x0, x1 = f["cols"]
    r0, r1 = int(round(floor - mm1 * k)), int(round(floor - mm0 * k))
    p = g[r0:r1, int(round(x0)):int(round(x1)) + 1].mean(0)
    e = int(round(12 * (x1 - x0) / 623))
    p[:e], p[-e:] = p[e], p[-e - 1]
    kk = np.exp(-0.5 * (np.arange(-30, 31) / 9.0) ** 2); kk /= kk.sum()
    p = np.convolve(np.pad(p, 30, mode="edge"), kk, "same")[30:-30]
    p = np.interp(np.linspace(0, len(p) - 1, w), np.arange(len(p)), p)
    return p / p.mean()


def brushed(w, h, base, grain, gain, across=None):
    """Horizontal brushed metal: long faint streaks across the panel, the row gain (top to bottom) multiplied in."""
    n = rng.normal(0, 1, (h // 2 + 1, 1))
    n = np.repeat(np.repeat(n, w, axis=1), 2, axis=0)[:h, :]
    img = Image.fromarray(((n * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur((40, 1.2)))
    a = (np.asarray(img).astype(float) / 255 - 0.5) * 4 * grain + rng.normal(0, 0.5 * grain, (h, w))
    g = np.interp(np.arange(h), np.linspace(0, h - 1, len(gain)), gain)[:, None]
    out = (np.array(base, float)[None, None, :] + a[:, :, None]) * g[:, :, None]
    if across is not None:
        out = out * across[None, :, None]
    return Image.fromarray(out.clip(0, 255).astype(np.uint8))


def doors():
    # the fridge door is 1130 mm: 512 x 928 keeps the 3752's 0.82 px per mm up
    for key, f in FINISHES.items():
        for name, part, size in (("door_fridge", "fridge", (512, 928)), ("door_freezer", "freezer", (512, 448))):
            mm0, mm1 = f[part]
            p = row_profile(f, mm0, mm1, 48)
            # the photo's top and bottom 15 mm are the doors' rounded edges and the gaps: hold the next rows' light there
            edge = max(1, int(round(48 * 15 / (mm1 - mm0))))
            p[:edge] = p[edge]
            p[-edge:] = p[-edge - 1]
            gain = 1 + GAIN_K * (p - 1)
            print(key, name, "gain top/mid/bottom", gain[0].round(3), gain[len(gain) // 2].round(3), gain[-1].round(3))
            across = None
            if f.get("bands"):
                # the band rows: the fridge door below the panel (700-1250 mm), the freezer's face clear of its edges
                lo, hi = (700.0, 1250.0) if part == "fridge" else (mm0 + 30, mm1 - 15)
                across = 1 + f["bands"] * (col_profile(f, lo, hi, size[0]) - 1)
                print(key, name, "bands min/max", across.min().round(3), across.max().round(3))
            save(brushed(size[0], size[1], f["base"], f["grain"], gain * f["level"][name], across), f"{name}_{key}.jpg", 86)


def channel():
    # the channel's face from the fridge door's bottom edge (row 737) to the handle's bar (row 752) on bis_g01, the mean
    # over x 440-780. Held at 0.85 like the doors
    ph = np.asarray(Image.open(os.path.join(SRC, "bis_g01.jpg")).convert("L")).astype(float)
    prof = ph[737:752, 440:780].mean(1)
    col = np.interp(np.linspace(0, len(prof) - 1, 64), np.arange(len(prof)), prof) * 0.85
    img = np.repeat(np.repeat(col[:, None], 8, axis=1)[:, :, None], 3, axis=2)
    save(Image.fromarray(img.clip(0, 255).astype(np.uint8)), "channel.jpg", 90)


def font(face, px):
    return ImageFont.truetype(AV, px, index=face)


def words(parts, cap_mm, fill, track=0.0, gap=0.0):
    """Words in a row, each [text, face], set large and cropped to the ink; cap height cap_mm at S px per mm.
    fill is one colour or one per part."""
    px = 300
    fills = fill if isinstance(fill[0], tuple) else [fill] * len(parts)
    ims = []
    for text, face in parts:
        f = font(face, px)
        wd = int(sum(f.getlength(c) for c in text) + track * px * len(text) + px)
        im = Image.new("L", (wd, int(px * 1.6)), 0)
        d = ImageDraw.Draw(im)
        x = px * 0.3
        for c in text:
            d.text((x, px * 0.2), c, font=f, fill=255)
            x += f.getlength(c) + track * px
        ims.append(im.crop(im.getbbox()))
    capH = font(DEMI, px).getbbox("H")[3] - font(DEMI, px).getbbox("H")[1]
    W = sum(i.width for i in ims) + int(gap * px) * (len(ims) - 1)
    H = max(i.height for i in ims)
    out = Image.new("RGBA", (W, H), fills[0] + (0,))
    x = 0
    for i, fl in zip(ims, fills):
        layer = Image.new("RGBA", i.size, fl + (255,))
        layer.putalpha(i)
        out.alpha_composite(layer, (x, H - i.height))     # baseline: these capitals have no descenders
        x += i.width + int(gap * px)
    k = cap_mm * S / capH
    return out.resize((max(1, round(W * k)), max(1, round(H * k))), Image.LANCZOS)


def pad(im, m=4):
    out = Image.new("RGBA", (im.width + 2 * m, im.height + 2 * m), im.getpixel((0, 0))[:3] + (0,))
    out.alpha_composite(im, (m, m))
    return out


def fitw(t, w):
    return t.resize((round(w), round(t.height * w / t.width)), Image.LANCZOS)


def logo():
    # Haier's wordmark (logos/haier.png), white on every colour: 58 mm wide on the Inox front (x 578-614.5), its middle
    # 1594 mm up
    al = Image.open(os.path.join(LOGOS, "haier.png")).convert("RGBA").getchannel("A")
    al = al.crop(al.getbbox())
    w = round(58 * S)
    al = al.resize((w, round(al.height * w / al.width)), Image.LANCZOS)
    out = Image.new("RGBA", al.size, (244, 246, 250, 0))
    out.putalpha(al)
    save(out, "logo.png")


def magic():
    # MAGICCONVERTIBLE: 99 mm long (bis_g01 x 735-790), its right end 25 mm in from the hinge edge, its foot 22 mm above
    # the fridge door's bottom edge (rows 713-720). On the dark steel MAGIC is white and CONVERTIBLE light grey;
    # on Inox both are dark grey on the steel (about 120 against 155 at the photo's resolution), MAGIC the heavier
    for key, cols in (("gk", ((240, 242, 246), (196, 200, 210))), ("lb", ((240, 242, 246), (200, 202, 206))), ("ix", ((62, 64, 68), (90, 92, 96)))):
        im = words([["MAGIC", BOLD], ["CONVERTIBLE", REG]], 9.0, cols, track=0.04, gap=0.02)
        save(pad(fitw(im, 99 * S)), f"print_magic_{key}.png")


def fan_icon(d_mm, ink):
    """The inverter mark: a ring round a four-bladed fan (display, every front)."""
    k = 4
    n = round(d_mm * S * k)
    im = Image.new("L", (n, n), 0)
    dr = ImageDraw.Draw(im)
    c = n / 2
    r = n / 2 - 1
    dr.ellipse((c - r, c - r, c + r, c + r), outline=255, width=round(0.75 * S * k))
    blade = r * 0.62
    for a in range(4):
        t = np.radians(a * 90 + 20)
        pts = []
        for s in np.linspace(0, 1, 18):          # a curved petal from the hub out and back
            ang = t + 0.9 * s
            rad = blade * np.sin(np.pi * s) ** 0.6
            pts.append((c + rad * np.cos(ang), c + rad * np.sin(ang)))
        dr.polygon(pts, fill=255)
    hub = r * 0.13
    dr.ellipse((c - hub, c - hub, c + hub, c + hub), fill=0)
    im = im.resize((n // k, n // k), Image.LANCZOS)
    out = Image.new("RGBA", im.size, ink + (0,))
    out.putalpha(im)
    return out


def display():
    # the control panel: 54 x 226 mm of black glass on bis_g01 (x 596-626, rows 190-315); as the HRB-4052's, the fan mark and seven
    # words on it, each at its share of the panel's height, the same on the dark steel and the Inox fronts (8x crops): fan
    # 0.085, INVERTER 0.156, Fridge 0.311, Freezer 0.442, Auto Set 0.661, Power Cool 0.74, Turbo Icing 0.812,
    # 3 Sec. Lock 0.93. The words are white, about 3 mm tall (3 Sec. Lock 22-23 mm long on both fronts)
    Wmm, Hmm = 54.0, 226.0
    w, h = round(Wmm * S), round(Hmm * S)
    im = Image.new("RGBA", (w, h), (10, 10, 12, 255))
    ink = (236, 238, 242)
    def put(t, frac):
        im.alpha_composite(t, ((w - t.width) // 2, round(frac * h - t.height / 2)))
    put(fan_icon(14.0, ink), 0.085)
    put(words([["INVERTER", BOLD]], 1.9, ink, track=0.03), 0.156)
    for text, frac in (("Fridge", 0.311), ("Freezer", 0.442), ("Auto Set", 0.661), ("Power Cool", 0.74), ("Turbo Icing", 0.812), ("3 Sec. Lock", 0.93)):
        put(words([[text, DEMI]], 2.6, ink, track=0.01), frac)
    save(im.convert("RGB"), "display.jpg", 92)


def rear():
    # bis_g04 cropped to the cabinet (x 440-797, rows 119-1089), at 0.5 px per mm of this body's back (703 x 1732 mm); the
    # photo is narrower for its height than this body, so it is stretched across (ESTIMATED); the control box is in it
    src = cv2.imread(os.path.join(SRC, "bis_g04.jpg"))
    crop = cv2.cvtColor(src[119:1089, 440:798], cv2.COLOR_BGR2RGB)
    im = Image.fromarray((crop.astype(float) * 0.9).clip(0, 255).astype(np.uint8)).resize((352, 866), Image.LANCZOS)
    save(im, "rear.jpg", 86)


def bar_after(im, grey, gap_mm, h_mm):
    bar = Image.new("RGBA", (max(1, round(0.7 * S)), round(h_mm * S)), grey + (255,))
    out = Image.new("RGBA", (im.width + round(gap_mm * S) + bar.width, max(im.height, bar.height)), grey + (0,))
    out.alpha_composite(im, (0, out.height - im.height - round(0.15 * h_mm * S)))
    out.alpha_composite(bar, (im.width + round(gap_mm * S), 0))
    return out


def inside_words():
    # the same words and sizes as on the HRB-3752 (the same inside parts; open-door photos of this series)
    grey = (92, 96, 102)
    # MAGIC COOLING on the fridge's back wall: 145 mm long, capitals 11 mm; under it TRIPLE INVERTER & DUAL FAN TECH,
    # capitals 2.6 mm, between two short rules
    mc = words([["MAGIC", DEMI], ["COOLING", REG]], 11.0, (78, 82, 88), track=0.03, gap=0.06)
    mc = fitw(mc, 145 * S)
    sub = words([["TRIPLE INVERTER & DUAL FAN TECH", REG]], 2.6, (110, 114, 120), track=0.08)
    rule = round(10 * S)
    out = Image.new("RGBA", (mc.width, mc.height + round(4 * S) + sub.height), grey + (0,))
    out.alpha_composite(mc, (0, 0))
    ys = mc.height + round(4 * S)
    xs = (mc.width - sub.width) // 2
    out.alpha_composite(sub, (xs, ys))
    d = ImageDraw.Draw(out)
    yl = ys + sub.height // 2
    d.line((xs - round(2 * S) - rule, yl, xs - round(2 * S), yl), fill=(150, 154, 160, 255), width=max(1, round(0.3 * S)))
    d.line((xs + sub.width + round(2 * S), yl, xs + sub.width + round(2 * S) + rule, yl), fill=(150, 154, 160, 255), width=max(1, round(0.3 * S)))
    save(pad(out), "print_cooling.png")
    save(pad(bar_after(words([["BOTTLE", DEMI], ["GUARD", REG]], 9.0, grey, gap=0.02), grey, 4, 12)), "print_bottle.png")
    save(pad(bar_after(words([["2XBIG", DEMI], ["BOX", REG]], 10.0, grey, gap=0.02), grey, 4, 13)), "print_bigbox.png")
    save(pad(bar_after(words([["FRUIT", DEMI], ["BOX", REG]], 9.0, grey, gap=0.02), grey, 4, 12)), "print_fruit.png")   # bgk_g06
    save(pad(bar_after(words([["FREEZE", DEMI], ["BOX", REG]], 11.0, grey, gap=0.02), grey, 4, 14)), "print_freezebox.png")
    save(pad(words([["ICE", DEMI], ["MAKER", REG]], 6.5, grey, track=0.03, gap=0.02)), "print_icemaker.png")
    save(pad(words([["LED LIGHT", DEMI]], 4.0, (236, 238, 242), track=0.05)), "print_led.png")


doors()
channel()
logo()
magic()
display()
rear()
inside_words()
