"""Textures for the Haier HRF-4082BLUSA-P (358 L, Ultramarine Steel, top mount, recess handle, digital display on the
freezer door) and the same fridge in Graphite Black (HRF-4082BLGKA-P).

usage: python3 tex_haier_hrf4082.py <photos dir> <logos dir> <out dir>
  photos: haier_hrf4082/gk_front.jpg   the straight-on front Haier India's pages show for both codes (1200 x 1200; the body
                                        x 416-782 for its 623 mm, 0.589 px per mm across; door top row 87.5, floor row 1115,
                                        0.594 px per mm up). Graphite Black.
          haier_hrf4082/us_front.jpg   the store's own HRF-4082BLUSA-P_03 (1000 x 1000): the only photo in Ultramarine Steel.
                                        Its proportions are not the published size (NOTES.md), so it gives only the colour.
          haier_hrf4082/gk_rear.jpg    the straight-on back (the plate x 395-803, rows 95-1110)
  logos:  haier.png
  writes <out dir>/haier_hrf4082/:
    door_freezer_<f>.jpg, door_fridge_<f>.jpg   the doors' steel for each colour (us = Ultramarine Steel, gk = Graphite
                      Black): a flat colour read off that colour's own front, faint vertical brushing, and the front's own
                      fall in light down each door, held at FALL_K of its strength (the viewer's light adds the rest)
    channel.jpg       the recess handle's channel, its light read off the front (dark under the freezer door)
    logo.png          the Haier wordmark, white as on the freezer door, from Haier's own logo file
    print_magic.png   MAGICCONVERTIBLE, printed white at the bottom right of the freezer door, set again sharp
    display.jpg       the display window's print: the photo's own crop (its words can't be read on any photo: left soft)
    rear.jpg          the back: the rear photo cropped to the plate, stretched to the cabinet's height, the cable painted out
    ctrlbox.jpg       the control box's cover on the back (modelled as a raised box)
    badge_zone.png, badge_deo.png   the MAGIC ZONE and DEO FRESH badges on the back panels, set again sharp
    print_icemaker.png, print_freshbox.png, print_bottleguard.png   the words inside, set again sharp (the tiny icons after
                      them can't be read: left out)
    dots.png          the vents' dots (fridge duct and freezer panel)
Every word is set at 12 px per mm in Avenir Next (Demi Bold for the first word, Regular for the second, as printed).
"""
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

PHOTOS, LOGOS, OUT = sys.argv[1:4]
SLUG = "haier_hrf4082"
D = os.path.join(OUT, SLUG)
os.makedirs(D, exist_ok=True)
AV = "/System/Library/Fonts/Avenir Next.ttc"
DEMI, REG, BOLD = 2, 7, 0
S = 12.0                                    # px per mm for print (12 on the model)
rng = np.random.default_rng(4082)
FALL_K = 0.6
GAIN = (1.14, 1.19, 1.22)

# each colour's front: the doors' box in that photo (x0, x1, freezer rows, fridge face rows), as measured (NOTES.md)
FRONTS = {
    "gk": ("gk_front.jpg", (430, 768), (95, 390), (440, 1088)),
    "us": ("us_front.jpg", (327, 671), (35, 330), (376, 952)),
}


def save(img, name, q=88):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


def photo(name):
    return np.asarray(Image.open(os.path.join(PHOTOS, SLUG, name)).convert("RGB")).astype(np.float32)


def door_stats(key):
    """mean colour over both doors (10-90 % of the width) and each door's fall in light down it (row means / mean)"""
    f, (x0, x1), fz, fr = FRONTS[key]
    a = photo(f)
    xa, xb = round(x0 + 0.1 * (x1 - x0)), round(x0 + 0.9 * (x1 - x0))
    rows = {}
    allpx = []
    for k, (y0, y1) in (("fz", fz), ("fr", fr)):
        reg = a[y0:y1, xa:xb]
        allpx.append(reg.reshape(-1, 3))
        m = reg.mean(axis=(1, 2))
        k_ = np.exp(-0.5 * (np.arange(-15, 16) / 5.0) ** 2); k_ /= k_.sum()
        m = np.convolve(np.pad(m, 15, mode="edge"), k_, "same")[15:-15]
        rows[k] = m / m.mean()
    mean = np.concatenate(allpx).mean(0)
    return mean, rows


def steel(w, h, rgb, fall, grain=0.2):
    """Faint vertical brushing on a flat colour, times the photo's fall down the door (held at FALL_K)."""
    n = rng.normal(0, 1, (1, w // 2 + 1))
    n = np.repeat(np.repeat(n, h, axis=0), 2, axis=1)[:, :w]
    img = Image.fromarray(((n * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur((1.2, 40)))
    a = (np.asarray(img).astype(float) / 255 - 0.5) * 2 * grain * 2 + rng.normal(0, 0.4, (h, w))
    f = np.interp(np.linspace(0, len(fall) - 1, h), np.arange(len(fall)), fall)
    f = 1 + FALL_K * (f - 1)
    out = (np.array(rgb, float)[None, None, :] + a[:, :, None]) * f[:, None, None]
    return Image.fromarray(out.clip(0, 255).astype(np.uint8))


def doors():
    # the freezer door 520 mm tall, the fridge door's steel face 1113 mm; 623 mm wide, about 0.82 px per mm (the hairline
    # grain map carries the fine detail). Colour = photo / GAIN per channel: the viewer's light lifts these dark doors by
    # 1.14 / 1.19 / 1.22 (R / G / B; first render of texture (32, 38, 57) read (36.4, 45.2, 69.8) straight on, NOTES.md)
    for key in FRONTS:
        mean, rows = door_stats(key)
        rgb = tuple(round(c / g) for c, g in zip(mean, GAIN))
        print(key, "photo mean", mean.round(1), "-> texture", rgb)
        save(steel(512, 428, rgb, rows["fz"]), f"door_freezer_{key}.jpg", 86)
        save(steel(512, 914, rgb, rows["fr"]), f"door_fridge_{key}.jpg", 86)


def channel():
    # the channel from under the freezer door (row 397) to the lip (row 422), the front's mean over x 470-730, held at 0.85
    ph = photo("gk_front.jpg").mean(2)
    prof = ph[397:423, 470:730].mean(1)
    col = np.interp(np.linspace(0, len(prof) - 1, 64), np.arange(len(prof)), prof) * 0.85
    img = np.repeat(np.repeat(col[:, None], 8, axis=1)[:, :, None], 3, axis=2)
    save(Image.fromarray(img.clip(0, 255).astype(np.uint8)), "channel.jpg", 90)


def font(face, px):
    return ImageFont.truetype(AV, px, index=face)


def words(parts, cap_mm, fill, track=0.0, gap=0.0):
    """Words in a row, each [text, face], set at 3x and cropped to the ink; cap height cap_mm at S px per mm."""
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
        canvas.paste(i, (x, H - i.height))
        x += i.width + int(gap * px)
    k = cap_mm * S / capH
    canvas = canvas.resize((max(1, round(W * k)), max(1, round(H * k))), Image.LANCZOS)
    out = Image.new("RGBA", canvas.size, fill + (0,))
    out.putalpha(canvas)
    return out


def pad(im, m=4):
    out = Image.new("RGBA", (im.width + 2 * m, im.height + 2 * m), im.getpixel((0, 0))[:3] + (0,))
    out.alpha_composite(im, (m, m))
    return out


def fitw(t, maxw):
    return t if t.width <= maxw else t.resize((round(maxw), round(t.height * maxw / t.width)), Image.LANCZOS)


def logo():
    # Haier's wordmark (logos/haier.png), white as on the freezer door: 62.8 mm wide on the front (x 583-619)
    al = Image.open(os.path.join(LOGOS, "haier.png")).convert("RGBA").getchannel("A")
    al = al.crop(al.getbbox())
    w = round(62.8 * S)
    al = al.resize((w, round(al.height * w / al.width)), Image.LANCZOS)
    out = Image.new("RGBA", al.size, (244, 246, 250, 0))
    out.putalpha(al)
    save(out, "logo.png")


def magic():
    # MAGICCONVERTIBLE at the freezer door's bottom right: 122 mm long (front x 701-772), capitals about 9 mm (rows 382-387);
    # MAGIC heavy, CONVERTIBLE light, both white, no space between (as on the 328 L)
    im = words([["MAGIC", BOLD], ["CONVERTIBLE", REG]], 9.0, (242, 244, 247), track=0.04, gap=0.04)
    im = im.resize((round(122 * S), round(im.height * 122 * S / im.width)), Image.LANCZOS)
    save(pad(im), "print_magic.png")


def display():
    # the window x 582-619, rows 150-225 (64.5 x 128 mm): its print can't be read (0.59 px per mm), so the photo's own crop
    # is kept, at 6 px per mm, a little sharpened; the black lifted out of the steel's reflection to the glass's 8
    ph = Image.open(os.path.join(PHOTOS, SLUG, "gk_front.jpg")).convert("RGB").crop((581.5, 149.5, 619.5, 225.5))
    im = ph.resize((round(64.5 * 6), round(128 * 6)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 80, 2))
    a = np.asarray(im).astype(float)
    a = (a - 6).clip(0, 255) * 1.05
    save(Image.fromarray(a.clip(0, 255).astype(np.uint8)), "display.jpg", 90)


def rear():
    # the plate x 395-803, rows 95-985 above the compressor bay and 985-1110 the bay; stretched as a whole to the cabinet's
    # back (its proportions are the 328 L's: NOTES.md). The cable from the control box to the bay (traced: x 712-745, rows
    # 742-990) is painted out: it is modelled
    src = cv2.imread(os.path.join(PHOTOS, SLUG, "gk_rear.jpg"))
    g = cv2.cvtColor(src, cv2.COLOR_BGR2GRAY)
    mask = np.zeros(g.shape, np.uint8)
    pts = [(712, 748), (713, 760), (716, 800), (722, 840), (730, 880), (738, 920), (742, 960), (745, 992)]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        cv2.line(mask, (x0, y0), (x1, y1), 255, 9)
    mask &= ((g < 110) * 255).astype(np.uint8)
    mask = cv2.dilate(mask, np.ones((5, 5), np.uint8))
    clean = cv2.inpaint(src, mask, 5, cv2.INPAINT_TELEA)
    crop = cv2.cvtColor(clean[95:1111, 395:804], cv2.COLOR_BGR2RGB)
    img = Image.fromarray((crop.astype(float) * 0.9).clip(0, 255).astype(np.uint8)).resize((409, 1100), Image.LANCZOS)
    save(img, "rear.jpg", 86)
    box = cv2.cvtColor(src[495:746, 655:763], cv2.COLOR_BGR2RGB)
    save(Image.fromarray((box.astype(float) * 0.9).clip(0, 255).astype(np.uint8)), "ctrlbox.jpg", 88)


def badge(top, bottom, name, d_mm=80, cap_top=0.2, cap_bot=0.12):
    # a badge on a back panel: a light grey disc, the first word Demi Bold, the second Regular, dark grey (close-ups
    # gk_close_top / gk_close_fridge: the words fill about two thirds of the face)
    n = round(d_mm * S)
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    dr.ellipse((0, 0, n - 1, n - 1), fill=(236, 238, 240, 255))
    ink = (70, 72, 76)
    a = fitw(words([[top, DEMI]], d_mm * cap_top, ink, track=0.02), n * 0.66)
    b = fitw(words([[bottom, REG]], d_mm * cap_bot, ink, track=0.03), n * 0.6)
    gap = round(n * 0.05)
    y0 = (n - a.height - gap - b.height) // 2
    im.alpha_composite(a, ((n - a.width) // 2, y0))
    im.alpha_composite(b, ((n - b.width) // 2, y0 + a.height + gap))
    save(im, name)


def inside_words():
    # sizes read off the open-door photo against the part they are on (as on the 328 L): ICEMAKER about 70 mm long,
    # FRESHBOX capitals 14 mm, BOTTLEGUARD about 120 mm; the small icons after them can't be read and are left out
    grey = (92, 96, 102)
    save(pad(words([["ICE", REG], ["MAKER", REG]], 9.5, grey, track=0.03, gap=0.0)), "print_icemaker.png")
    fb = words([["FRESH", DEMI], ["BOX", REG]], 14.0, grey, track=0.03, gap=0.05)
    bar = Image.new("RGBA", (round(0.9 * S), round(17 * S)), grey + (255,))
    out = Image.new("RGBA", (fb.width + round(5 * S) + bar.width, max(fb.height, bar.height)), grey + (0,))
    out.alpha_composite(fb, (0, out.height - fb.height - round(1.2 * S)))
    out.alpha_composite(bar, (fb.width + round(5 * S), 0))
    save(pad(out), "print_freshbox.png")
    bg = words([["BOTTLE", DEMI], ["GUARD", REG]], 11.0, grey, track=0.0, gap=0.04)
    out = Image.new("RGBA", (bg.width + round(4 * S) + bar.width, max(bg.height, bar.height)), grey + (0,))
    out.alpha_composite(bg, (0, out.height - bg.height - round(1.2 * S)))
    out.alpha_composite(bar, (bg.width + round(4 * S), 0))
    save(pad(out), "print_bottleguard.png")
    n = (round(16 * S), round(12 * S))
    im = Image.new("RGBA", n, (40, 42, 46, 0))
    d = ImageDraw.Draw(im)
    for i in range(4):
        for j in range(3):
            x, y = (2.5 + i * 3.6) * S, (2.4 + j * 3.6) * S
            d.ellipse((x - 1.1 * S, y - 1.1 * S, x + 1.1 * S, y + 1.1 * S), fill=(40, 42, 46, 255))
    save(im, "dots.png")


doors()
channel()
logo()
magic()
display()
rear()
badge("MAGIC", "ZONE", "badge_zone.png")
badge("DEO", "FRESH", "badge_deo.png", cap_top=0.22)
inside_words()
