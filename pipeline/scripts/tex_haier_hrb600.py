"""Textures for the Haier Lumiere 520 L four-door fridges HRB-600KGU1 (Black Glass, the "Classic" panel) and HRB-600IS
(Inox Steel, the "Basic" panel): one body, built as two products (NOTES.md).

usage: python3 tex_haier_hrb600.py <photos dir> <logos dir> <out dir>
  photos: haier_hrb600/kg_display.jpg   Haier's close-up of the Black Glass door's display (1000 x 1000)
          haier_hrb600/is_display.jpg   Haier's close-up of the Inox door's display window
          haier_hrb600/is_front.jpg     the Inox straight front (doors x 304-694 for 830 mm: 0.469 px per mm)
          haier_hrb600/mg_rear.jpg      Haier's straight-on back of the same Lumiere body (the Mirror Glass code's gallery:
                                        Haier's only rear photo of the series; NOTES.md)
  logos:  haier.png
  writes <out dir>/haier_hrb600/:
    door_is_up.jpg, door_is_low.jpg   the Inox doors: the front's own warm grey, faint vertical brushing and the photo's
                                       fall in light across and down the doors (the viewer's light adds the rest)
    display_kg.png    the Black Glass panel's print, white and coloured icons on clear (a decal on the glass): every word set
                      again sharp in Avenir Next, the digits as segments; the icons from the close-up (art)
    display_is.jpg    the Inox panel: its black glass window with the same words and its own icons
    logo.png          the Haier wordmark, white, from Haier's logo file
    print_magic_kg.png, print_magic_is.png   MAGICCONVERTIBLE on the lower right door: MAGIC heavy, CONVERTIBLE light
    print_cooling.png ("MAGIC COOLING", "ALL FRESH"), print_daylight.png, print_garden.png, print_freshzone.png,
    print_freezezone.png, print_magiczone.png   the words inside, set again sharp (the tiny icons after the bars can't be
                      read on the photos: left out)
    rear.jpg          the back plate (Haier's rear photo cropped to the cabinet)
Every word is set at 12 px per mm.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

PHOTOS, LOGOS, OUT = sys.argv[1:4]
SLUG = "haier_hrb600"
D = os.path.join(OUT, SLUG)
os.makedirs(D, exist_ok=True)
AV = "/System/Library/Fonts/Avenir Next.ttc"
DEMI, REG, BOLD, MED = 2, 7, 0, 5
S = 12.0
rng = np.random.default_rng(600)


def save(img, name, q=88):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


def photo(name):
    return Image.open(os.path.join(PHOTOS, SLUG, name)).convert("RGB")


def font(face, px):
    return ImageFont.truetype(AV, px, index=face)


def words(parts, cap_mm, fill, track=0.0, gap=0.0):
    """Words in a row, each [text, face], set at 300 px and cropped to the ink; cap height cap_mm at S px per mm."""
    px = 300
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
    canvas = Image.new("L", (W, H), 0)
    x = 0
    for i in ims:
        canvas.paste(i, (x, H - i.height - (0 if i.height <= capH * 1.05 else 0)))
        x += i.width + int(gap * px)
    k = cap_mm * S / capH
    canvas = canvas.resize((max(1, round(W * k)), max(1, round(H * k))), Image.LANCZOS)
    out = Image.new("RGBA", canvas.size, fill + (0,))
    out.putalpha(canvas)
    return out


def _unused_text_line(text, face, x_mm_h, fill):
    """one line of mixed case words, its x-height-ish set by the total ink height x_mm_h"""
    px = 300
    f = font(face, px)
    im = Image.new("L", (int(f.getlength(text) + px), int(px * 1.6)), 0)
    ImageDraw.Draw(im).text((px * 0.2, px * 0.2), text, font=f, fill=255)
    im = im.crop(im.getbbox())
    k = x_mm_h * S / im.height
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    out = Image.new("RGBA", im.size, fill + (0,))
    out.putalpha(im)
    return out


def pad(im, m=4):
    out = Image.new("RGBA", (im.width + 2 * m, im.height + 2 * m), im.getpixel((0, 0))[:3] + (0,))
    out.alpha_composite(im, (m, m))
    return out


def fitw(t, maxw):
    return t if t.width <= maxw else t.resize((round(maxw), round(t.height * maxw / t.width)), Image.LANCZOS)


# ── displays ──
# Both panels read the same: "Fridge", the lit temperature "03 °C" with a small umbrella sign, "— Zone +", a rule, then the
# keys: Super Cool / 3s Holiday, (Wi-Fi on the Black Glass only), Auto Set / 3s Convert, Super Frz., 3s Unlock, each over a
# short underline (Haier's close-ups kg_display / is_display, straight on). Every position and size below is read off the
# two close-ups shown side by side at 700 px each (x of is_display + 700), then mapped to the panel: the Black Glass print's
# box (x 256-510, y 100-616) to 52.5 x 106.6 mm, the Inox window (x 934-1166, y 150-596) to its 66 x 128 mm (NOTES.md:
# both prints come out about 50 x 104 mm, the same size)
SEG = {"0": "abcdef", "3": "abcdg"}


def digit(ch, w, h, t, ink):
    """a segment digit w x h px, bar t px, each lit segment drawn as an outline (the close-ups show hollow segments)"""
    im = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(im)
    g = t * 0.35
    segs = {"a": (g, 0, w - g, t), "g": (g, h / 2 - t / 2, w - g, h / 2 + t / 2), "d": (g, h - t, w - g, h),
            "f": (0, g, t, h / 2 - g / 2), "b": (w - t, g, w, h / 2 - g / 2), "e": (0, h / 2 + g / 2, t, h - g), "c": (w - t, h / 2 + g / 2, w, h - g)}
    for sgm in SEG[ch]:
        x0, y0, x1, y1 = segs[sgm]
        d.rounded_rectangle((x0, y0, x1, y1), radius=t * 0.3, outline=255, width=max(2, round(t * 0.3)))
    out = Image.new("RGBA", (w, h), ink + (0,))
    out.putalpha(im)
    return out


def text_h(text, face, h_px, fill):
    """a line of words whose ink is h_px tall"""
    px = 300
    f = font(face, px)
    im = Image.new("L", (int(f.getlength(text) + px), int(px * 1.6)), 0)
    ImageDraw.Draw(im).text((px * 0.2, px * 0.2), text, font=f, fill=255)
    im = im.crop(im.getbbox())
    cap = f.getbbox("H")[3] - f.getbbox("H")[1]
    k = h_px / cap                                        # h_px is the capital height: every label the same size
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    out = Image.new("RGBA", im.size, fill + (0,))
    out.putalpha(im)
    return out


def icon(src, box, out_h):
    """an icon cut from a close-up (box in the photo's own px), out_h px tall; alpha from its light over the black glass"""
    im = src.crop(box)
    im = im.resize((max(1, round(im.width * out_h / im.height)), max(1, round(out_h))), Image.LANCZOS)
    a = np.asarray(im).astype(float)
    lum = a.max(2)
    bg = np.percentile(lum, 15)
    alpha = ((lum - bg - 8) / max(1, 230 - bg) * 1.5).clip(0, 1)
    rgb = (a / np.maximum(lum[:, :, None], 1) * np.maximum(lum[:, :, None], 200)).clip(0, 255)
    return Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), "RGBA")


PANELS = {
    "kg": dict(photo="kg_display.jpg", off=0, box=(256, 100, 510, 616), mm=(52.5, 106.6), base=None,
               fridge=(300, 118, 11), digits=(385, 189, 45, 78, 6), deg=(451, 160, 14), umb=(453, 215, 16),
               zone=(384, 263, 11), minus=(300, 263, 28), plus=(467, 263, 28), rule=(262, 505, 293),
               keys=[("Super Cool", "3s Holiday", 300, 479, 505, 455, 34, 493), ("Wi-Fi", None, 384, 480, None, 452, 28, 494),
                     ("Auto Set", "3s Convert", 468, 480, 504, 455, 32, 493), ("Super Frz.", None, 300, 595, None, 563, 30, 610),
                     ("3s Unlock", None, 468, 597, None, 563, 30, 611)], lab=11, lab2=9, uw=31),
    "is": dict(photo="is_display.jpg", off=700, box=(934, 150, 1166, 596), mm=(66.0, 128.0), base=(8, 8, 9),
               fridge=(990, 195, 8), digits=(1052, 243, 31, 56, 5), deg=(1099, 226, 11), umb=(1099, 267, 12),
               zone=(1051, 300, 8), minus=(990, 300, 22), plus=(1111, 300, 22), rule=(962, 1138, 323),
               keys=[("Super Cool", "3s Holiday", 990, 459, 477, 436, 22, 468), ("Auto Set", "3s Convert", 1111, 460, 477, 436, 22, 469),
                     ("Super Frz.", None, 990, 543, None, 519, 22, 553), ("3s Unlock", None, 1111, 544, None, 520, 22, 554)],
               lab=7.5, lab2=6.5, uw=27),
}


def panel(kind):
    P = PANELS[kind]
    src = photo(P["photo"])
    X0, Y0, X1, Y1 = P["box"]
    Wmm, Hmm = P["mm"]
    w, h = round(Wmm * S), round(Hmm * S)
    k = w / (X1 - X0)                                     # panel px per sheet px
    im = Image.new("RGBA", (w, h), (P["base"] + (255,)) if P["base"] else (255, 255, 255, 0))
    ink, soft = (238, 240, 244), (200, 202, 206)
    fx = lambda x: (x - X0) * k
    fy = lambda y: (y - Y0) * k
    orig = lambda x, y: ((x - P["off"]) * 1000 / 700, y * 1000 / 700)   # sheet -> the close-up's own px
    def put(t, x, y):
        im.alpha_composite(t, (round(fx(x) - t.width / 2), round(fy(y) - t.height / 2)))
    x, y, hh = P["fridge"]; put(text_h("Fridge", DEMI, hh * k, ink), x, y)
    cx, cy, dw, dh, dg = P["digits"]
    dwp, dhp = round(dw * k), round(dh * k)
    for i, ch in enumerate("03"):
        t = digit(ch, dwp, dhp, round(dwp * 0.2), ink)
        im.alpha_composite(t, (round(fx(cx) - dwp - dg * k / 2 + i * (dwp + dg * k)), round(fy(cy) - dhp / 2)))
    x, y, hh = P["deg"]; put(text_h("°C", DEMI, hh * k, ink), x, y)
    x, y, hh = P["umb"]
    u = round(hh * k)
    ui = Image.new("L", (u, u), 0); ud = ImageDraw.Draw(ui); lw = max(2, u // 9)
    ud.arc((0, 0, u - 1, u - 1), 180, 360, fill=255, width=lw); ud.line((0, u / 2, u, u / 2), fill=255, width=lw)
    ud.line((u / 2, u / 2, u / 2, u * 0.86), fill=255, width=lw); ud.arc((u / 2 - u * 0.14, u * 0.72, u / 2 + u * 0.02, u * 0.98), 0, 180, fill=255, width=lw)
    um = Image.new("RGBA", (u, u), ink + (0,)); um.putalpha(ui); put(um, x, y)
    x, y, hh = P["zone"]; put(text_h("Zone", REG, hh * k, soft), x, y)
    for nm in ("minus", "plus"):
        x, y, ww = P[nm]
        n = round(ww * k); t = Image.new("L", (n, n), 0); td = ImageDraw.Draw(t); lw = max(2, round(n / 14))
        td.line((0, n / 2, n, n / 2), fill=255, width=lw)
        if nm == "plus": td.line((n / 2, 0, n / 2, n), fill=255, width=lw)
        tt = Image.new("RGBA", (n, n), soft + (0,)); tt.putalpha(t); put(tt, x, y)
    a, b, y = P["rule"]
    ImageDraw.Draw(im).rectangle((fx(a), fy(y) - 0.22 * S, fx(b), fy(y) + 0.22 * S), fill=(150, 152, 156, 255))
    for t1, t2, x, y1, y2, yi, ih, yu in P["keys"]:
        put(text_h(t1, MED, P["lab"] * k, ink), x, y1)
        if t2: put(text_h(t2, REG, P["lab2"] * k, soft), x, y2)
        ImageDraw.Draw(im).rectangle((fx(x - P["uw"]), fy(yu) - 0.2 * S, fx(x + P["uw"]), fy(yu) + 0.2 * S), fill=(170, 172, 176, 255))
        ox, oy = orig(x, yi)
        half = ih * 1000 / 700 / 2
        put(icon(src, (round(ox - half * 1.25), round(oy - half), round(ox + half * 1.25), round(oy + half)), ih * k), x, yi)
    if P["base"]:
        save(im.convert("RGB"), f"display_{kind}.jpg", 92)
    else:
        save(im, f"display_{kind}.png")


def doors_is():
    # the Inox doors on is_front: a warm grey steel, about (127, 121, 116) over the doors, brighter at the left and the top;
    # textures at 0.6 px per mm across the whole front (830 mm), upper and lower doors in their own files
    a = np.asarray(photo("is_front.jpg")).astype(float)
    x0, x1 = 304, 694                                    # the body: the seam at 499, the right edge at 694 (left of 304 is the black page)
    up = a[60:540, x0 + 8:x1 - 8]   # (upper doors; their mean sets the colour of both)
    low = a[580:915, x0 + 8:x1 - 8]
    for name, reg, h in (("door_is_up.jpg", up, 650), ("door_is_low.jpg", low, 460)):
        # one steel, the upper doors' colour; Haier's fronts and 3/4s light the lower doors far less (0.57 of the upper's on
        # is_front, 0.54 on is_34_a): that fall goes in at 0.7, as the fall within each door
        mean = up.reshape(-1, 3).mean(0) * (1 if reg is up else 1 + 0.7 * (low.mean() / up.mean() - 1))
        colp = reg.mean(axis=(0, 2)); colp = colp / colp.mean()
        rowp = reg.mean(axis=(1, 2)); rowp = rowp / rowp.mean()
        w = 500
        cp = np.interp(np.linspace(0, len(colp) - 1, w), np.arange(len(colp)), colp)
        rp = np.interp(np.linspace(0, len(rowp) - 1, h), np.arange(len(rowp)), rowp)
        k = np.exp(-0.5 * (np.arange(-25, 26) / 8.0) ** 2); k /= k.sum()
        cp = np.convolve(np.pad(cp, 25, mode="edge"), k, "same")[25:-25]
        rp = np.convolve(np.pad(rp, 25, mode="edge"), k, "same")[25:-25]
        n = rng.normal(0, 1, (1, w))
        streak = np.asarray(Image.fromarray(((np.repeat(n, h, 0) * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur((0.8, 30)))).astype(float) / 255 - 0.5
        fall = (1 + 0.7 * (cp[None, :] - 1)) * (1 + 0.7 * (rp[:, None] - 1))
        base = mean / 1.21                               # the viewer's light lifts it about 21 % (renders: 140 -> 177 straight on)
        out = (base[None, None, :] * fall[:, :, None]) + streak[:, :, None] * 6 + rng.normal(0, 0.8, (h, w))[:, :, None]
        print(name, "photo mean", mean.round(1), "-> base", base.round(1))
        save(Image.fromarray(out.clip(0, 255).astype(np.uint8)), name, 86)


def logo():
    al = Image.open(os.path.join(LOGOS, "haier.png")).convert("RGBA").getchannel("A")
    al = al.crop(al.getbbox())
    w = round(63 * S)
    al = al.resize((w, round(al.height * w / al.width)), Image.LANCZOS)
    out = Image.new("RGBA", al.size, (244, 246, 250, 0))
    out.putalpha(al)
    save(out, "logo.png")


def magic():
    # MAGICCONVERTIBLE on the lower right door: 130 mm long (kg_front x 611-666); MAGIC white, CONVERTIBLE light grey on the
    # black glass; on Inox both mid grey (is_front)
    for key, cols in (("kg", ((240, 242, 246), (176, 178, 184))), ("is", ((70, 72, 76), (92, 94, 98)))):
        im = words([["MAGIC", BOLD], ["CONVERTIBLE", REG]], 9.0, cols[0], track=0.04, gap=0.02)
        # CONVERTIBLE in its own grey: redraw the two words separately
        a = words([["MAGIC", BOLD]], 9.0, cols[0], track=0.04)
        b = words([["CONVERTIBLE", REG]], 9.0, cols[1], track=0.04)
        g = round(0.02 * 9 * S)
        c = Image.new("RGBA", (a.width + g + b.width, max(a.height, b.height)), cols[0] + (0,))
        c.alpha_composite(a, (0, c.height - a.height)); c.alpha_composite(b, (a.width + g, c.height - b.height))
        c = c.resize((round(130 * S), round(c.height * 130 * S / c.width)), Image.LANCZOS)
        save(pad(c), f"print_magic_{key}.png")
        del im


def inside():
    grey = (92, 96, 102)
    # MAGIC COOLING on the back wall, about 180 mm long (kg_open: x 467-542 at the back wall's scale), ALL FRESH under it
    a = words([["MAGIC", DEMI], ["COOLING", REG]], 12.0, (70, 72, 78), track=0.03, gap=0.06)
    a = a.resize((round(180 * S), round(a.height * 180 * S / a.width)), Image.LANCZOS)
    b = fitw(words([["ALL FRESH", REG]], 3.2, (110, 112, 118), track=0.12), 60 * S)
    c = Image.new("RGBA", (a.width, a.height + round(4 * S) + b.height), (70, 72, 78, 0))
    c.alpha_composite(a, (0, 0)); c.alpha_composite(b, ((a.width - b.width) // 2, a.height + round(4 * S)))
    save(pad(c), "print_cooling.png")
    d = words([["DAY", BOLD], ["LIGHT", REG]], 6.0, (60, 62, 66), track=0.06, gap=0.02)
    save(pad(d), "print_daylight.png")
    bar = lambda hmm: Image.new("RGBA", (round(0.9 * S), round(hmm * S)), grey + (255,))
    for name, w1, w2, cap in (("print_garden.png", "GARDEN", "FRESH", 11.0), ("print_freshzone.png", "FRESH", "ZONE", 10.0),
                              ("print_freezezone.png", "FREEZE", "ZONE", 10.0), ("print_magiczone.png", "MAGIC", "ZONE", 10.0)):
        t = words([[w1, DEMI], [w2, REG]], cap, grey, track=0.03, gap=0.02)
        br = bar(cap * 1.4)
        out = Image.new("RGBA", (t.width + round(4 * S) + br.width, max(t.height, br.height)), grey + (0,))
        out.alpha_composite(t, (0, out.height - t.height - round(0.15 * cap * S)))
        out.alpha_composite(br, (t.width + round(4 * S), 0))
        save(pad(out), name)


def rear():
    im = photo("mg_rear.jpg").crop((323, 95, 677, 882))
    a = np.asarray(im).astype(float) * 0.95
    save(Image.fromarray(a.clip(0, 255).astype(np.uint8)).resize((354, 800), Image.LANCZOS), "rear.jpg", 86)


panel("kg")
panel("is")
doors_is()
logo()
magic()
inside()
rear()
