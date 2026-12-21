"""Textures for the Godrej WS EDGE RIO 100 5.0, 10 kg semi-automatic (twin-tub) washing machine, Slate Grey.

usage: python3 tex_godrej_rio100.py              (writes pipeline/tex/godrej_rio100/)

Writes:
  print_0.png .. print_2.png  the control strip's print in three pieces (280 x 100 mm each at 12 px/mm, white ink on clear):
                              a ring round each of the five knobs, the name under each knob in Godrej's order (Water Selector,
                              Wash Timer, Wash Selector, Drain Selector, Spin Timer), the Godrej wordmark (logos/godrej.png) and
                              "10 kg". The words are those of Godrej's own close-up (sources/photos/godrej_rio100/knobs.jpg);
                              their places are measured on Sangeetha's front photo (front.jpg, 0.948 px/mm). The knob scales'
                              numbers and the small badge at the left end are not readable in any photo and are left out.
  impeller.jpg                the wash tub's pulsator (wash_tub.jpg): a silver disc, five dark pads, five round recesses, the hub and
                              rings of small holes, redrawn as a top view (6 px/mm).
"""
import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(SITE, "pipeline/tex/godrej_rio100")
LOGO = os.path.join(SITE, "logos", "godrej.png")
os.makedirs(OUT, exist_ok=True)

PX = 12.0                       # px per mm
FACE_W, FACE_H = 840.0, 100.0   # mm
KNOB_U = [178.0, 278.0, 364.0, 467.0, 566.0]   # mm from the face's left end (front.jpg: knob centres -242 -142 -56 +47 +146 mm from the centre line)
KNOB_V = 40.0
NAMES = ["Water Selector", "Wash Timer", "Wash Selector", "Drain Selector", "Spin Timer"]
FONT = "/System/Library/Fonts/Helvetica.ttc"


def font(mm_h, idx=0):
    return ImageFont.truetype(FONT, int(round(mm_h * PX)), index=idx)


def main():
    W, H = int(FACE_W * PX), int(FACE_H * PX)
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    ink = (236, 236, 238, 255)
    for u, name in zip(KNOB_U, NAMES):
        cx, cy = u * PX, KNOB_V * PX
        r = 34.0 * PX
        # the ring round the knob: 300 degrees, open at the top
        d.arc([cx - r, cy - r, cx + r, cy + r], start=-60, end=240, fill=ink, width=int(0.7 * PX))
        f = font(4.2)
        tw = d.textlength(name, font=f)
        d.text((cx - tw / 2, 80.0 * PX), name, font=f, fill=ink)
    # the Godrej wordmark (the site's own logo, white), 56 mm wide
    lg = Image.open(LOGO).convert("RGBA")
    box = lg.getbbox()
    lg = lg.crop(box)
    lw = int(56.0 * PX)
    lh = int(lg.height * lw / lg.width)
    lg = lg.resize((lw, lh), Image.LANCZOS)
    a = np.asarray(lg)[..., 3]
    white = np.zeros((lh, lw, 4), np.uint8)
    white[..., :3] = (240, 240, 242)
    white[..., 3] = a
    im.alpha_composite(Image.fromarray(white), (int((FACE_W - 78.0) * PX - lw / 2), int(26.0 * PX - lh / 2)))
    f = font(4.4)
    t = "10 kg"
    tw = d.textlength(t, font=f)
    d.text(((FACE_W - 78.0) * PX - tw / 2, 80.0 * PX), t, font=f, fill=ink)
    third = W // 3
    for i in range(3):
        im.crop((i * third, 0, (i + 1) * third, H)).save(os.path.join(OUT, f"print_{i}.png"), optimize=True)

    # the pulsator
    N = 1536
    c = N / 2
    R = c * 0.97
    img = Image.new("RGB", (N, N), (14, 14, 15))
    dd = ImageDraw.Draw(img)
    # silver dish, lighter to the centre
    for k in range(60, 0, -1):
        t = k / 60
        g = int(150 + (1 - t) * 40)
        rr = R * t
        dd.ellipse([c - rr, c - rr, c + rr, c + rr], fill=(g, g, g + 2))
    dd.ellipse([c - R, c - R, c + R, c + R], outline=(200, 200, 204), width=10)

    def at(r, ang_deg):
        a = math.radians(ang_deg)
        return c + r * math.sin(a), c - r * math.cos(a)

    # five dark pads, radial, at +-36, +-108 and 180 degrees from the top (wash_tub.jpg)
    for ang in (-36, 36, -108, 108, 180):
        x, y = at(0.62 * R, ang)
        pad = Image.new("RGBA", (int(0.34 * R), int(0.16 * R)), (0, 0, 0, 0))
        pd = ImageDraw.Draw(pad)
        pd.rounded_rectangle([0, 0, pad.width - 1, pad.height - 1], radius=int(0.07 * R), fill=(92, 92, 96, 255), outline=(60, 60, 64, 255), width=4)
        pad = pad.rotate(90 - ang, expand=True, resample=Image.BICUBIC)
        img.paste(pad, (int(x - pad.width / 2), int(y - pad.height / 2)), pad)
    # five round recesses with a four-bladed star, at 0, +-72 and +-144 degrees
    for ang in (0, -72, 72, -144, 144):
        x, y = at(0.6 * R, ang)
        rr = 0.17 * R
        dd.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(120, 120, 124), outline=(190, 190, 194), width=6)
        rr2 = 0.12 * R
        dd.ellipse([x - rr2, y - rr2, x + rr2, y + rr2], fill=(86, 86, 90))
        for k in range(4):
            a = math.radians(k * 90 + ang)
            ex, ey = x + 0.10 * R * math.cos(a), y + 0.10 * R * math.sin(a)
            dd.line([x, y, ex, ey], fill=(150, 150, 154), width=14)
    # the hub
    hr = 0.25 * R
    dd.ellipse([c - hr, c - hr, c + hr, c + hr], fill=(168, 168, 172), outline=(215, 215, 218), width=8)
    hr2 = 0.17 * R
    dd.ellipse([c - hr2, c - hr2, c + hr2, c + hr2], fill=(128, 128, 132), outline=(190, 190, 194), width=5)
    # rings of small holes near the rim and between the pads
    for rad, n, hs in ((0.92, 72, 7), (0.84, 60, 7)):
        for k in range(n):
            ang = 360 * k / n
            if any(abs(((ang - a0 + 180) % 360) - 180) < 12 for a0 in (-72, 72, 0, -144, 144)) and rad < 0.9:
                continue
            x, y = at(rad * R, ang + (3 if rad < 0.9 else 0))
            dd.ellipse([x - hs, y - hs, x + hs, y + hs], fill=(30, 30, 32))
    img.save(os.path.join(OUT, "impeller.jpg"), quality=90)
    print("wrote", OUT)


if __name__ == "__main__":
    main()
