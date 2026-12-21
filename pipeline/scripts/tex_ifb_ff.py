"""Textures for IFB's top-mount frost-free double doors: IFBFF-315AIBST (265 L), IFBFF-291BIBCT / IFBFF-291BIBS (241 L)
and IFBFF-383AIBST (331 L). One script writes pipeline/tex/ifb_ff/.
  door_fz_<m>.jpg, door_fr_<m>.jpg   the two doors at 1 px/mm, cut from IFB's straight front photo of that colour (its
                                     brushing / flower print and the black handle band), the IFB mark and the band's words
                                     painted out (they are redrawn crisp as the print_* decals below)
  print_logo.png, print_fz_*.png     the IFB mark (IFB's own logo file) and the band's words and icon, 12 px/mm
  print_*.png                        the prints inside: SURROUND COOL dial, Active Deodorizer badge, HEALTHY FRESH, the
                                     freezer's CONVERTIBLE knob, TWIST / ICE CUBE, XL BOTTLE BIN, UTILITY BIN
  bee_label_<m>.png                  IFB's own label artwork for the model (gallery), cut to its outline, enlarged 1.5x
usage: python3 -I private/ship/pyrun.py pipeline/scripts/tex_ifb_ff.py < /dev/null
Measurements and sources: private/research/ifb_ff*/NOTES.md. Everything is read off IFB's photos of these codes.
"""
import math
import os
import site
import sys

sys.path.append(site.getusersitepackages())
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(HERE, "..", ".."))
SRC = os.path.join(SITE, "pipeline/sources/photos/ifb_ff")
OUT = os.path.join(SITE, "pipeline/tex/ifb_ff")
os.makedirs(OUT, exist_ok=True)
PPM = 12
FONTS = "/System/Library/Fonts/Supplemental/"
ARIAL, ARIALB, NARROWB = FONTS + "Arial.ttf", FONTS + "Arial Bold.ttf", FONTS + "Arial Narrow Bold.ttf"

W_MM = 594
# model -> (height mm, logo box mm x0,x1,y0,y1 on the door (read off the front photo), band text box)
MODELS = {
    "315": dict(H=1652, logo=(276.5, 318.7, 121.4, 135.2), text=(498.5, 564.2, 511.9, 520.6)),
    "291c": dict(H=1544, logo=(274, 319, 110.0, 131.0), text=(502, 565, 511, 522)),
    "291s": dict(H=1544, logo=(274, 319, 110.0, 131.0), text=(502, 565, 511, 522)),
    "383": dict(H=1780, logo=(276.2, 319.1, 117.3, 132.2), text=(512.2, 564.5, 515.1, 520.5)),
}
GAIN_291C = 0.7
FZ_H, FOOT = 540, 30                           # the freezer door is 540 mm from the top, the doors stop 30 mm above the floor


def door_textures(k):
    m = MODELS[k]
    im = cv2.cvtColor(cv2.imread(os.path.join(SRC, f"{k}_front.jpg")), cv2.COLOR_BGR2RGB)
    h, w, _ = im.shape
    sy, sx = h / m["H"], w / W_MM
    fz = cv2.resize(im[0:round(FZ_H * sy)], (W_MM, FZ_H), interpolation=cv2.INTER_CUBIC)
    fr_h = m["H"] - FOOT - FZ_H
    fr = cv2.resize(im[round(FZ_H * sy):round((m["H"] - FOOT) * sy)], (W_MM, fr_h), interpolation=cv2.INTER_CUBIC)
    mask = np.zeros(fz.shape[:2], np.uint8)
    x0, x1, y0, y1 = m["logo"]
    mask[int(y0 - 4):int(y1 + 4), int(x0 - 4):int(x1 + 4)] = 255
    x0, x1, y0, y1 = m["text"]
    mask[int(y0 - 5):int(y1 + 5), int(x0 - 4):int(x1 + 4)] = 255
    fz = cv2.inpaint(fz, mask, 6, cv2.INPAINT_TELEA)
    if k == "291c":    # the glass door's gloss lifts the dark navy about 2x in the viewers (IFB's photo reads 12-40): hold the print darker
        fz = (fz.astype(np.float32) * GAIN_291C).clip(0, 255).astype(np.uint8)
        fr = (fr.astype(np.float32) * GAIN_291C).clip(0, 255).astype(np.uint8)
    for name, a in (("fz", fz), ("fr", fr)):
        Image.fromarray(a).save(os.path.join(OUT, f"door_{name}_{k}.jpg"), quality=88, optimize=True)
    print("doors", k, fz.shape, fr.shape)


# ── prints ──
def canvas(w, h):
    im = Image.new("RGBA", (round(w * PPM), round(h * PPM)), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)


def font(path, cap_mm):
    return ImageFont.truetype(path, max(4, round(cap_mm * PPM / 0.716)))


def text(d, x, y, s, path, cap, fill, anchor="mm", width=None):
    """text with its cap height cap mm centred on (x, y) mm; width (mm) squeezes or stretches it to that width"""
    f = font(path, cap)
    if width is None:
        d.text((x * PPM, y * PPM), s, font=f, fill=fill, anchor=anchor)
        return
    l, t, r, b = d.textbbox((0, 0), s, font=f)
    tmp = Image.new("RGBA", (r - l + 4, b - t + 4), (0, 0, 0, 0))
    ImageDraw.Draw(tmp).text((2 - l, 2 - t), s, font=f, fill=fill)
    tmp = tmp.resize((round(width * PPM), tmp.height), Image.LANCZOS)
    d._image.alpha_composite(tmp, (round(x * PPM - tmp.width / 2), round(y * PPM - tmp.height / 2))) if hasattr(d, "_image") else None


def paste_text(im, x, y, s, path, cap, fill, width=None, align="c"):
    """centred (or left/right aligned at x) text, optionally set to an exact width in mm"""
    f = font(path, cap)
    probe = ImageDraw.Draw(Image.new("L", (4, 4)))
    l, t, r, b = probe.textbbox((0, 0), s, font=f)
    tmp = Image.new("RGBA", (r - l + 4, b - t + 4), (0, 0, 0, 0))
    ImageDraw.Draw(tmp).text((2 - l, 2 - t), s, font=f, fill=fill)
    if width:
        tmp = tmp.resize((round(width * PPM), tmp.height), Image.LANCZOS)
    px = {"c": x * PPM - tmp.width / 2, "l": x * PPM, "r": x * PPM - tmp.width}[align]
    im.alpha_composite(tmp, (round(px), round(y * PPM - tmp.height / 2)))
    return tmp.width / PPM


def ring(d, cx, cy, r, wd, fill):
    d.ellipse([(cx - r) * PPM, (cy - r) * PPM, (cx + r) * PPM, (cy + r) * PPM], outline=fill, width=max(1, round(wd * PPM)))


def snowflake(d, cx, cy, r, wd, fill):
    for i in range(3):
        a = math.pi / 3 * i
        dx, dy = math.cos(a) * r, math.sin(a) * r
        d.line([(cx - dx) * PPM, (cy - dy) * PPM, (cx + dx) * PPM, (cy + dy) * PPM], fill=fill, width=max(1, round(wd * PPM)))
        for s in (-1, 1):
            bx, by = cx + s * dx * 0.62, cy + s * dy * 0.62
            for t in (-1, 1):
                b = a + t * 0.9
                d.line([bx * PPM, by * PPM, (bx + s * math.cos(b) * r * 0.32) * PPM, (by + s * math.sin(b) * r * 0.32) * PPM],
                       fill=fill, width=max(1, round(wd * PPM * 0.8)))


def conv_icon(d, cx, cy, r, wd, fill):
    """the CONVERTIBLE icon: two arcs with arrow heads round a snowflake"""
    for a0 in (200, 20):
        d.arc([(cx - r) * PPM, (cy - r) * PPM, (cx + r) * PPM, (cy + r) * PPM], a0 + 10, a0 + 150, fill=fill, width=max(1, round(wd * PPM)))
        a = math.radians(a0 + 150)
        tx, ty = cx + math.cos(a) * r, cy + math.sin(a) * r
        nx, ny = -math.sin(a), math.cos(a)
        d.polygon([((tx + nx * wd * 2.2) * PPM, (ty + ny * wd * 2.2) * PPM), ((tx - nx * wd * 2.2 + math.cos(a) * wd * 1.6) * PPM, (ty - ny * wd * 2.2 + math.sin(a) * wd * 1.6) * PPM),
                   ((tx - nx * wd * 2.2 - math.cos(a) * wd * 1.6) * PPM, (ty - ny * wd * 2.2 - math.sin(a) * wd * 1.6) * PPM)], fill=fill)
    snowflake(d, cx, cy, r * 0.55, wd * 0.7, fill)


def dots(d, x0, y, n, rows, step, r, fill):
    for i in range(n):
        for j in range(rows):
            cx, cy = x0 + i * step, y + (j - (rows - 1) / 2) * step
            d.ellipse([(cx - r) * PPM, (cy - r) * PPM, (cx + r) * PPM, (cy + r) * PPM], fill=fill)


def save(im, name, colors=None):
    if colors:
        im = im.quantize(colors=colors, method=Image.Quantize.FASTOCTREE)
    im.save(os.path.join(OUT, name), optimize=True)
    print(name, im.size, os.path.getsize(os.path.join(OUT, name)) // 1024, "KB")


def prints():
    # the IFB mark: IFB's own logo file, white-silver, 45 mm wide (the photos read 42-45 mm)
    logo = np.asarray(Image.open(os.path.join(SITE, "logos/ifb.png")).convert("RGBA"))[..., 3]
    ys, xs = np.where(logo > 8)
    a = Image.fromarray(logo[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
    wmm = 45.0
    a = a.resize((round(wmm * PPM), round(wmm * PPM * a.height / a.width)), Image.LANCZOS)
    im = Image.new("RGBA", a.size, (236, 237, 240, 0)); im.putalpha(a)
    save(im, "print_logo.png")
    # the words on the black handle band (right end at 565 mm), light grey on black glass
    g = (196, 198, 200, 255)
    im, d = canvas(70, 10)
    conv_icon(d, 4.5, 5, 3.9, 0.5, g)
    paste_text(im, 10.5, 5, "TRU CONVERTIBLE", NARROWB, 3.7, g, width=57, align="l")
    save(im, "print_fz_tru.png")
    im, d = canvas(58, 10)
    conv_icon(d, 4.5, 5, 3.9, 0.5, g)
    paste_text(im, 10.5, 5, "CONVERTIBLE", NARROWB, 3.7, g, width=44, align="l")
    save(im, "print_fz_conv.png")
    im, d = canvas(64, 10)
    snowflake(d, 4.5, 5, 3.9, 0.55, g)
    w1 = paste_text(im, 10.5, 4.2, "Smart", ARIALB, 4.6, g, align="l")
    paste_text(im, 10.5 + w1 + 0.8, 4.2, "Cooling", ARIAL, 4.6, g, align="l")
    save(im, "print_fz_smart.png")

    ink = (72, 76, 80, 255)
    # SURROUND COOL over the fridge's temperature dial (open photos): the words 98 mm wide, the dial ring 44 mm
    im, d = canvas(104, 84)
    paste_text(im, 52, 7, "SURROUND COOL", ARIALB, 7.0, ink, width=96)
    cx, cy, R = 52, 46, 21
    d.arc([(cx - R) * PPM, (cy - R) * PPM, (cx + R) * PPM, (cy + R) * PPM], 150, 390, fill=ink, width=round(0.5 * PPM))
    for s, ang in (("LOW", 205), ("MID", 335), ("ECO", 150), ("HIGH", 30)):
        pass
    for s, x, y, al in (("LOW", cx - R - 1, cy - R * 0.55, "r"), ("MID", cx + R + 1, cy - R * 0.55, "l"), ("ECO", cx - R * 0.95, cy + R * 0.55, "r"), ("HIGH", cx + R * 0.95, cy + R * 0.55, "l")):
        paste_text(im, x, y, s, ARIAL, 3.0, ink, align=al)
    paste_text(im, cx + 2, cy + R + 4.5, "TURBO", ARIAL, 2.8, ink)
    paste_text(im, cx + 2, cy + R + 8.2, "COOL", ARIAL, 2.8, ink)
    save(im, "print_surround.png", 32)
    # the knob ring itself: a white dial is built in 3D; its tick lines
    # Active Deodorizer badge: a grey ring 58 mm across with two lines of words
    im, d = canvas(60, 60)
    ring(d, 30, 30, 28.5, 1.3, (168, 172, 176, 255))
    ring(d, 30, 30, 26.0, 0.8, (210, 213, 216, 255))
    ring(d, 30, 30, 22.5, 0.5, (150, 154, 158, 255))
    paste_text(im, 30, 25.5, "Active Deodorizer", ARIAL, 3.0, ink, width=29)
    d.line([8 * 0 + 17 * PPM, 30 * PPM, 43 * PPM, 30 * PPM], fill=(110, 114, 118, 255), width=round(0.35 * PPM))
    paste_text(im, 30, 35, "Alpine Fresh", ARIAL, 2.8, ink, width=20)
    save(im, "print_deodorizer.png", 32)
    # HEALTHY FRESH: three dark rounded squares with icons, the words between rows of dots (crisper front, 175 mm wide)
    im, d = canvas(176, 48)
    for i, cx in enumerate((75, 88, 101)):
        d.rounded_rectangle([(cx - 6) * PPM, 4 * PPM, (cx + 6) * PPM, 16 * PPM], radius=2.2 * PPM, fill=(86, 90, 94, 255))
        w = (236, 238, 240, 255)
        if i == 0:      # a fruit with a leaf and a swirl
            ring(d, cx, 11, 3.4, 0.55, w); d.line([cx * PPM, 7.2 * PPM, (cx + 2.2) * PPM, 5.6 * PPM], fill=w, width=round(0.55 * PPM))
        elif i == 1:    # a leaf
            d.polygon([(cx - 3.8) * PPM if False else (cx - 3.6) * PPM, 12.8 * PPM, (cx - 1) * PPM, 6.6 * PPM, (cx + 3.6) * PPM, 6.4 * PPM, (cx + 3.2) * PPM, 11.6 * PPM, (cx - 0.5) * PPM, 14 * PPM], outline=w, width=round(0.55 * PPM))
            d.line([(cx - 3.2) * PPM, 13.4 * PPM, (cx + 2.2) * PPM, 8.2 * PPM], fill=w, width=round(0.5 * PPM))
        else:           # an apple outline
            d.ellipse([(cx - 3.4) * PPM, 7.6 * PPM, (cx + 3.4) * PPM, 14.4 * PPM], outline=w, width=round(0.55 * PPM))
            d.line([cx * PPM, 7.8 * PPM, (cx + 1.6) * PPM, 5.8 * PPM], fill=w, width=round(0.55 * PPM))
    dots(d, 14, 28, 6, 4, 2.4, 0.55, (150, 154, 158, 255))
    dots(d, 148, 28, 6, 4, 2.4, 0.55, (150, 154, 158, 255))
    paste_text(im, 88, 28, "HEALTHY FRESH", ARIALB, 9.6, (96, 100, 104, 255), width=112)
    save(im, "print_healthy.png", 32)
    # the freezer's CONVERTIBLE knob scale and its icon and word (the freezer's back panel)
    im, d = canvas(96, 78)
    for s, y, wd in (("CONVERTIBLE", 3.0, 24), ("MARINADE+", 8.0, None), ("DAIRY+", 13.0, None), ("FRIDGE+", 18.0, None)):
        paste_text(im, 8, y, s, ARIAL, 2.9, ink, width=wd, align="l")
    for s, y in (("FREEZER", 3.0), ("LOW", 8.0), ("NORMAL", 13.0), ("HIGH", 18.0)):
        paste_text(im, 88, y, s, ARIAL, 2.9, ink, align="r")
    cx, cy, R = 48, 27, 13
    d.arc([(cx - R) * PPM, (cy - R) * PPM, (cx + R) * PPM, (cy + R) * PPM], 205, 335, fill=ink, width=round(0.5 * PPM))
    conv_icon(d, 48, 52, 5.6, 0.55, ink)
    paste_text(im, 48, 66, "CONVERTIBLE", ARIALB, 6.4, (84, 88, 92, 255), width=60)
    save(im, "print_convertible.png", 32)
    # the twist ice maker: TWIST in its oval on the lid, ICE CUBE with its icon on the tray front
    im, d = canvas(52, 22)
    d.rounded_rectangle([1 * PPM, 3 * PPM, 51 * PPM, 20 * PPM], radius=8 * PPM, outline=ink, width=round(0.5 * PPM))
    paste_text(im, 26, 11.5, "TWIST", ARIALB, 3.4, ink, width=15)
    save(im, "print_twist.png", 16)
    im, d = canvas(60, 14)
    d.rectangle([4 * PPM, 3 * PPM, 8.6 * PPM, 7.6 * PPM], outline=ink, width=round(0.5 * PPM))
    paste_text(im, 30, 10.5, "ICE CUBE", ARIALB, 3.4, ink, width=22)
    dots(d, 12, 10.5, 3, 2, 1.3, 0.38, (130, 134, 138, 255)); dots(d, 46, 10.5, 3, 2, 1.3, 0.38, (130, 134, 138, 255))
    save(im, "print_icecube.png", 16)
    # XL BOTTLE BIN (a bottle icon over the words between dots) and UTILITY BIN (a double arrow)
    im, d = canvas(112, 24)
    d.rounded_rectangle([53.2 * PPM, 3 * PPM, 56.8 * PPM, 6 * PPM], radius=1 * PPM, outline=ink, width=round(0.45 * PPM))
    d.rounded_rectangle([52.4 * PPM, 6 * PPM, 57.6 * PPM, 13 * PPM], radius=1.2 * PPM, outline=ink, width=round(0.45 * PPM))
    d.rounded_rectangle([57.9 * PPM, 6.5 * PPM, 61.5 * PPM, 13 * PPM], radius=1.2 * PPM, outline=ink, width=round(0.45 * PPM))
    dots(d, 28, 18, 5, 3, 1.5, 0.42, (130, 134, 138, 255)); dots(d, 82, 18, 5, 3, 1.5, 0.42, (130, 134, 138, 255))
    paste_text(im, 56, 18, "XL BOTTLE BIN", ARIALB, 4.4, (84, 88, 92, 255), width=42)
    save(im, "print_xlbottle.png", 16)
    im, d = canvas(64, 16)
    d.line([30 * PPM, 3.4 * PPM, 28.2 * PPM, 5 * PPM, 30 * PPM, 6.6 * PPM], fill=ink, width=round(0.5 * PPM), joint="curve")
    d.line([34 * PPM, 3.4 * PPM, 35.8 * PPM, 5 * PPM, 34 * PPM, 6.6 * PPM], fill=ink, width=round(0.5 * PPM), joint="curve")
    dots(d, 6, 12, 5, 2, 1.3, 0.38, (130, 134, 138, 255)); dots(d, 52, 12, 5, 2, 1.3, 0.38, (130, 134, 138, 255))
    paste_text(im, 32, 12, "UTILITY BIN", ARIALB, 3.8, (84, 88, 92, 255), width=26)
    save(im, "print_utility.png", 16)


def labels():
    for k, name in (("315", "315"), ("383", "383")):
        im = Image.open(os.path.join(SRC, f"{k}_label.png")).convert("RGBA")
        im = im.resize((round(im.width * 1.5), round(im.height * 1.5)), Image.LANCZOS)
        im.quantize(colors=64, method=Image.Quantize.FASTOCTREE).save(os.path.join(OUT, f"bee_label_{name}.png"), optimize=True)
        print("bee_label", name, im.size, "aspect", round(im.width / im.height, 4))


if __name__ == "__main__":
    for k in MODELS:
        door_textures(k)
    prints()
    labels()
