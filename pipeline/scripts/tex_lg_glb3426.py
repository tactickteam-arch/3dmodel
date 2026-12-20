"""Textures for the LG GLB3426BEBM 340 L bottom-freezer refrigerator (Black Mirror glass doors).

usage: python3 tex_lg_glb3426.py <photos dir> <logos dir> <out dir>
  photos: lg_glb3426/rear.jpg (LG's rear photo of this model)
  logos:  lg.png
  writes <out dir>/lg_glb3426/*.jpg|png

Doors: LG lists a glass door in Black Mirror. As the LG 650 L's Black Mirror (tex_lg_glb257dbm3.py) it is a near-black tile
under a full clear coat (the builder adds the coat at the end). Print is redrawn, sharp, from LG's photos of this model and
its owner's manual (MFL72145202): the LG mark from the brand vector, the display strip above the fridge opening (words
as on LG's top photo, the temperature scales from the manual's panel figure), Door Cooling+, Metal Fresh, Fresh Zone
(Fruit & Vegetables) and Convertible, set in PT Sans, the closest system face to LG's.
"""
import os
import sys

sys.path.append("/Users/apple/Library/Python/3.9/lib/python/site-packages")
import numpy as np
from PIL import Image, ImageDraw, ImageFont

PHOTOS, LOGOS, OUT = sys.argv[1:4]
SRC = os.path.join(PHOTOS, "lg_glb3426")
D = os.path.join(OUT, "lg_glb3426")
os.makedirs(D, exist_ok=True)
rng = np.random.default_rng(3426)
PT = "/System/Library/Fonts/Supplemental/PTSans.ttc"
S = 12.0     # px per mm for every print


def pt(px, bold=False):
    return ImageFont.truetype(PT, max(6, round(px)), index=7 if bold else 0)


def save(img, name, q=88):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True, subsampling=0)
    print("wrote", p, img.size)


def lscale(img, k):
    a = np.asarray(img).astype(float) / 255
    lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4) * np.array(k, float)[None, None, :]
    s = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * np.power(lin.clip(0, 1), 1 / 2.4) - 0.055)
    return Image.fromarray((s * 255 + 0.5).clip(0, 255).astype(np.uint8))


def plain(base, noise=0.6):
    a = np.stack([np.full((128, 128), c, float) for c in base], 2) + rng.normal(0, noise, (128, 128, 1))
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def mark(rgb):
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import tex_lg_mark
    lg = tex_lg_mark.lg_hi(LOGOS, 680)
    a = np.asarray(lg).astype(float)
    out = np.zeros(a.shape, np.uint8)
    out[..., :3] = rgb
    face = np.clip((a[..., :3].min(2) - 140) / 80, 0, 1)   # the face inside the disc is cut out, as on LG's photos
    out[..., 3] = (a[..., 3] * 0.95 * (1 - face)).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out)


def canvas(w_mm, h_mm):
    return Image.new("RGBA", (round(w_mm * S), round(h_mm * S)), (0, 0, 0, 0))


def text(dr, xmm, ymm, s, mm_cap, fill, bold=False, anchor="mm"):
    """Words with their cap height in mm (PT Sans cap height is 0.72 of the size) centred at (xmm, ymm)."""
    dr.text((xmm * S, ymm * S), s, font=pt(mm_cap * S / 0.72, bold), fill=fill, anchor=anchor)


def tw(s, mm_cap, bold=False):
    return ImageDraw.Draw(Image.new("L", (4, 4))).textlength(s, font=pt(mm_cap * S / 0.72, bold)) / S


def main():
    # ── doors: Black Mirror, the LG 650 L's recipe (tex_lg_glb257dbm3.py: tile (29,29,31) x 1.5 in linear light) ──
    save(lscale(plain((29, 29, 31)), (1.5, 1.5, 1.5)), "door_bm.jpg", 92)
    # ── LG mark, light silver on the dark glass (about 200 grey on LG's Black Mirror front) ──
    save(mark((206, 208, 212)), "lgmark_light.png")

    # ── rear: LG's rear photo of this model (0.655 px/mm), the cabinet back from its top edge to the bottom ──
    rear = Image.open(os.path.join(SRC, "rear.jpg")).convert("RGB")
    ra = np.asarray(rear).astype(int)
    nonwhite = ra.sum(2) < 735
    rs = nonwhite.sum(1)
    rows = [y for y in range(ra.shape[0]) if rs[y] > 0.8 * rs.max()]
    cols = np.where(nonwhite[rows[0]:rows[-1]].any(0))[0]
    r = rear.crop((cols.min() + 1, rows[0] + 1, cols.max(), rows[-1] - 2))
    save(r, "rear.jpg", 84)
    print("rear crop rows", rows[0], rows[-1], "cols", cols.min(), cols.max())

    # ── the display strip on the header above the fridge opening (LG's top photo of this model; the manual's panel figure
    # for the order and the scales). White words on the black header, as the photo shows them: 3.0 mm cap height (the
    # "Express Freeze" word is about 29 mm wide on the photo, scaled by the opening's 526 mm). Positions measured on that
    # photo, mm from the cabinet's middle: Express Freeze -116, Freezer / *Convertible -70, separators -92 and -47, Fridge
    # +114, separators +92 and +137, *Wi-Fi +158 with "*Hold 3 seconds" under it, ThinQ +255 ──
    ink = (226, 228, 232, 255)
    dim = (150, 153, 158, 255)
    # left group: x from -140 to -40 mm (centre -90), 22 mm tall; y 0 is the strip's middle
    L = canvas(100, 22)
    dr = ImageDraw.Draw(L)
    cx = lambda x: x + 90 + 50      # mm from the group's left edge
    text(dr, cx(-116), 11, "Express Freeze", 2.6, ink, True)
    dr.line((cx(-92) * S, 4 * S, cx(-92) * S, 18 * S), fill=dim, width=round(0.25 * S))
    text(dr, cx(-70), 7.8, "Freezer", 2.6, ink, True)
    text(dr, cx(-70), 13.8, "*Convertible", 2.6, ink, True)
    dr.line((cx(-47) * S, 4 * S, cx(-47) * S, 18 * S), fill=dim, width=round(0.25 * S))
    save(L, "print_display_l.png")
    # right group: x from 80 to 280 mm (centre 180)
    R = canvas(200, 22)
    dr = ImageDraw.Draw(R)
    cr = lambda x: x - 80
    dr.line((cr(92) * S, 4 * S, cr(92) * S, 18 * S), fill=dim, width=round(0.25 * S))
    text(dr, cr(114), 11, "Fridge", 2.6, ink, True)
    dr.line((cr(137) * S, 4 * S, cr(137) * S, 18 * S), fill=dim, width=round(0.25 * S))
    text(dr, cr(158), 9.6, "*Wi-Fi", 2.6, ink, True)
    text(dr, cr(158), 14.6, "*Hold 3 seconds", 1.5, dim)
    text(dr, cr(255), 11, "ThinQ", 2.6, ink, True)
    save(R, "print_display_r.png")

    # ── Door Cooling+ on the ceiling grille (LG's top photo): the grille plate 395 x 14 mm with its slots at 6 px/mm (a
    # plain pattern), and the words as their own sharp 12 px/mm decal, 40 mm wide in the plate's middle ──
    k = 6.0
    G = Image.new("RGBA", (round(395 * k), round(14 * k)), (0, 0, 0, 255))
    dr = ImageDraw.Draw(G)
    dr.rounded_rectangle((0, 0, G.width - 1, G.height - 1), radius=round(1.2 * k), fill=(58, 60, 64, 255))
    for i in range(3):      # the grille's slots: dark lines, as the photo shows them, broken round the words
        y = (3.2 + i * 3.4) * k
        for x0, x1 in ((6, 150), (245, 389)):
            dr.rounded_rectangle((x0 * k, y, x1 * k, y + 1.1 * k), radius=0.5 * k, fill=(18, 19, 21, 255))
    save(G.convert("RGB"), "print_coolinggrille.jpg", 90)
    W3 = canvas(44, 8)
    dr = ImageDraw.Draw(W3)
    dr.text((20 * S, 4 * S), "Door", font=pt(3.0 * S / 0.72, True), fill=(205, 208, 212, 255), anchor="rm")
    dr.text((22 * S, 4 * S), "Cooling+", font=pt(3.0 * S / 0.72), fill=(190, 193, 198, 255), anchor="lm")
    save(W3, "print_coolingplus.png")

    # ── Metal Fresh on the fridge's metal back wall (open photo: about 24 mm wide, centred, 1352 mm up) ──
    M = canvas(36, 8)
    dr = ImageDraw.Draw(M)
    text(dr, 18, 4, "Metal Fresh", 3.0, (40, 42, 46, 255), True)
    save(M, "print_metalfresh.png")

    # ── Fresh Zone / Fruit & Vegetables on both drawers' fronts (LG's open photo and the manual's interior figure) ──
    Z = canvas(70, 22)
    dr = ImageDraw.Draw(Z)
    text(dr, 35, 7, "Fresh Zone", 3.4, (96, 100, 106, 255), True)
    text(dr, 35, 14.5, "Fruit & Vegetables", 2.0, (110, 114, 120, 255))
    save(Z, "print_freshzone.png")

    # ── Convertible on the freezer's back wall (LG's open photo) ──
    C = canvas(60, 10)
    dr = ImageDraw.Draw(C)
    text(dr, 30, 5, "Convertible", 3.6, (60, 62, 66, 255), True)
    save(C, "print_convertible.png")


main()
