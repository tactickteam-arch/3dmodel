"""The Elegant Inox colour (RT34HG5A42S8HL) of the Samsung RT34HG5A42BXHL: its door fronts and its BEE label's model line.

usage: python3 tex_samsung_rt34_s8.py <photos dir> <out dir>
  photos: samsung/s8_0.jpg (Sangeetha's front photo of RT34HG5A42S8HL, framed like samsung/0.jpg)
  writes <out dir>/samsung/:
    door_freezer_s8.jpg, door_fridge_s8.jpg   the Elegant Inox fronts with no print on them, made as
                                              tex_samsung_rt34.py makes the Luxe Black ones (the light-to-dark fall of
                                              the photo, a viewer GAIN, horizontal hairlines), at half the width:
                                              the fall runs down the door and the hairlines run across it, so half the
                                              pixels across lose nothing and keep the model inside its size budget
    label_model_bx.png, label_model_s8.png    the "Model No.:" line of each colour's BEE label (bee_redraw/samsung_rt34.json
                                              and samsung_rt34_s8.json), cut from the redrawn labels with soft edges. The two
                                              labels are the same apart from the model number (241 units/yr, 330 L, Frost
                                              Free on both), so the Elegant Inox colour shows the Luxe Black label with its
                                              own model line over it
  The Luxe Black files (tex_samsung_rt34.py) are not touched. The sides, the SAMSUNG mark on the silver strip and the
  inside are the same on both colours (Samsung's 3/4 photos of both: side panels 99-107 against 100-107).
"""
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

PHOTOS, OUT = sys.argv[1:3]
D = os.path.join(OUT, "samsung")
rng = np.random.default_rng(8)

# rows of the body in the photo (as tex_samsung_rt34.py), and the viewer's GAIN along the doors
BODY = (115, 962, 386, 699)          # s8_0.jpg: top row, floor row, left and right edge (0.jpg is 115, 962, 384, 697)
# the Luxe Black GAIN (0.85 at the top to 1.25 at the bottom) left this lighter front too light low on the fridge door:
# rendered against Sangeetha's photos in the same viewer, the Luxe Black reads 0.89 (freezer), 1.17, 1.29, 1.20 (fridge top,
# middle, bottom) of its photo and this one read 0.92, 1.24, 1.49, 1.54 with that GAIN; this GAIN brings it to the Luxe
# Black's ratios, so both colours stand the same way against their own photos
GAIN = [(0, 0.82), (300, 0.84), (562, 0.88), (582, 0.90), (750, 0.925), (1095, 1.02), (1436, 0.96), (1670, 0.96)]
LABEL_WIN = (0.06, 0.812, 0.92, 0.860)   # the model line's window on the label (templates.json samsung2026: 0.07-0.9, 0.816-0.856)


def save(img, name, q=88):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


def brushed(w, h, strength=6.0, streak=180):
    n = rng.normal(0, 1, (h, w // 4 + 1))
    n = np.repeat(n, 4, axis=1)[:, :w]
    img = Image.fromarray(((n * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8))
    img = img.filter(ImageFilter.GaussianBlur((streak / 40, 0.4)))
    return (np.asarray(img).astype(float) / 255 - 0.5) * 2 * strength


def doors():
    px_mm, W = 1.6, 630
    src = np.asarray(Image.open(os.path.join(PHOTOS, "samsung", "s8_0.jpg")).convert("RGB")).astype(float)
    y0, y1, x0, x1 = BODY
    s, bw = (y1 - y0) / 1710, x1 - x0
    whole = src[:, int(x0 + 0.05 * bw):int(x0 + 0.95 * bw)].mean(1)
    left = src[:, int(x0 + 0.05 * bw):int(x0 + 0.55 * bw)].mean(1)
    lab_end = int(y0 + 320 * s)
    k = (whole[lab_end:lab_end + 10] / left[lab_end:lab_end + 10]).mean(0)
    band = whole.copy()
    band[:lab_end] = left[:lab_end] * k
    gy, gv = zip(*GAIN)

    def door(a_mm, b_mm):
        w, h = round(W * px_mm), round((b_mm - a_mm) * px_mm)
        mm = np.clip(a_mm + np.arange(h) / px_mm, a_mm + 8, b_mm - 8)
        rows = y0 + mm * s
        i = np.floor(rows).astype(int)
        f = (rows - i)[:, None]
        col = band[i] * (1 - f) + band[i + 1] * f
        col *= np.interp(mm, gy, gv)[:, None]
        img = np.repeat(col[:, None, :], w, axis=1)
        img += brushed(w, h, 4.5)[:, :, None]
        im = Image.fromarray(img.clip(0, 255).astype(np.uint8))
        return im.resize((w // 2, h), Image.LANCZOS)

    save(door(0, 562), "door_freezer_s8.jpg", q=84)
    save(door(582, 1670), "door_fridge_s8.jpg", q=84)


def model_line(src, name):
    im = Image.open(os.path.join(D, src)).convert("RGBA")
    w, h = im.size
    fx0, fy0, fx1, fy1 = LABEL_WIN
    c = im.crop((round(fx0 * w), round(fy0 * h), round(fx1 * w), round(fy1 * h)))
    a = np.ones((c.height, c.width))
    e = 12                                                          # soft edges, 1 mm at 12 px per mm
    ramp = np.minimum(1, (np.arange(e) + 0.5) / e)
    a[:e] *= ramp[:, None]; a[-e:] *= ramp[::-1][:, None]; a[:, :e] *= ramp[None]; a[:, -e:] *= ramp[::-1][None]
    c.putalpha(Image.fromarray((a * 255).round().astype(np.uint8)))
    q = c.quantize(colors=64, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    save(q, name)


doors()
model_line("label.png", "label_model_bx.png")
model_line("label_s8.png", "label_model_s8.png")
