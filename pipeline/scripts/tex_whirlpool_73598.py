"""Textures for the Whirlpool 73598 (Icemagic Powercool 184 L 2 star direct-cool single door with the base drawer, Belita-Y),
in the three finishes Whirlpool sells this same body in: Wine Belita (73598), Sapphire Belita (73597) and Imperial Steel
(73596). One body: one BEE model (DAS18433FTIMC) for all three, the same size (54.3 x 130.3 x 62 cm) and the same parts.

Writes pipeline/tex/whirlpool_73598/:
  door_<finish>.jpg   the door's face between its top and bottom caps, from Whirlpool's straight front of that finish (the
                      Belita fronts are 1200 x 1200, the Imperial Steel front 1828 x 4000): the handle pocket, the lock and
                      the Whirlpool mark painted out (they are built in 3D or as decals)
  colours.json        each finish's painted and plastic colours (sides, top, door caps, the base stand, the pocket's
                      moulding), sampled off its own photos (median of a patch), and the measured boxes
  logo_<light|dark>.png  the Whirlpool mark from the brand's SVG (white or dark grey with the gold ring)
  badge.png           "icemagic powercool" on the pocket's moulding, set again in Avenir Next at 12 px per mm
  print_*.png         the inside prints as Whirlpool's open photo of this body shows them (FAST ICE, MILK ZONE, VEGGIE
                      FRESH, EASY RACK, BOTTLE RACK, MASALA BIN)
  honeycomb.png       the crisper cover's honeycomb (Whirlpool: "Honey Comb Moisture Lock Crisper Cover")
usage: python3 -I pipeline/scripts/tex_whirlpool_73598.py [--compare]
Every size and how it was measured is in private/research/whirlpool_73598/NOTES.md.
"""
import json
import os
import site
import subprocess
import sys

sys.path.append(site.getusersitepackages())
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(HERE, "..", ".."))
SRC = os.path.join(SITE, "pipeline/sources/photos/whirlpool_73598")
OUT = os.path.join(SITE, "pipeline/tex/whirlpool_73598")
WORK = os.path.join(SITE, ".work", "whirlpool_73598_tex")
AVENIR = "/System/Library/Fonts/Avenir Next.ttc"
DEMI, MED, REG = 2, 5, 7

# The door's face on each front, between the bottom of its top cap and the top of its bottom cap (1273 and 171 mm on
# the model), and its two side edges (the door is the cabinet's 535 mm across). The handle pocket, the lock and the
# mark are painted out from these boxes (pixels, measured on each front; NOTES.md).
FRONTS = {
    "wine_belita": dict(file="wine_front.jpg", box=(387, 91, 814, 1008), pocket=(424, 166, 508, 414), lock=(420, 407, 450, 437),
                        logo=(570, 190, 634, 220), shade=0.84),
    "sapphire_belita": dict(file="sapphire_front.jpg", box=(387, 91, 814, 1008), pocket=(424, 166, 508, 414), lock=(420, 407, 450, 437),
                            logo=(570, 190, 634, 220), shade=0.84),
    "imperial_steel": dict(file="steel_front.jpg", box=(236, 395, 1597, 3219), pocket=(370, 640, 620, 1430), lock=(350, 1430, 418, 1496),
                           logo=(830, 715, 1020, 800), shade=0.86),
}
PX_MM = 2.0                    # on the door (the Belita fronts give 0.78 px per mm, the steel 2.5: the source's limit)
DOOR_MM = (535, 1102)          # 171-1273 mm


def load(name):
    return np.asarray(Image.open(os.path.join(SRC, name)).convert("RGB"))


def door(slug, f):
    a = load(f["file"]).copy()
    mask = np.zeros(a.shape[:2], np.uint8)
    for k in ("pocket", "lock", "logo"):
        x0, y0, x1, y1 = f[k]
        mask[y0:y1, x0:x1] = 255
    r = 6 if a.shape[0] < 2000 else 14
    clean = cv2.cvtColor(cv2.inpaint(cv2.cvtColor(a, cv2.COLOR_RGB2BGR), mask, r, cv2.INPAINT_TELEA), cv2.COLOR_BGR2RGB)
    x0, y0, x1, y1 = f["box"]
    d = clean[y0:y1, x0:x1].astype(np.float32) * f["shade"]
    img = Image.fromarray(d.clip(0, 255).astype(np.uint8))
    out = img.resize((int(DOOR_MM[0] * PX_MM), int(DOOR_MM[1] * PX_MM)), Image.LANCZOS)
    p = os.path.join(OUT, f"door_{slug}.jpg")
    out.save(p, quality=86, optimize=True)
    print("door", slug, out.size, os.path.getsize(p) // 1024, "KB")
    return out


def patch(name, x0, y0, x1, y1):
    a = load(name)[y0:y1, x0:x1].reshape(-1, 3)
    return [int(v) for v in np.median(a, 0)]


# patches (file, box) for each colour of each finish: the side panel on the 3/4 view, the base stand's face and the
# door's top and bottom caps on the front, the pocket's moulding beside the grip
PATCHES = {
    "wine_belita": dict(side=("wine_right.jpg", (765, 300, 830, 800)), stand=("wine_front.jpg", (520, 1065, 700, 1110)),
                        cap=("wine_front.jpg", (520, 72, 700, 84)), capB=("wine_front.jpg", (520, 1010, 700, 1016)),
                        pocket=("wine_front.jpg", (497, 230, 501, 380))),
    "sapphire_belita": dict(side=("sapphire_right.jpg", (765, 300, 830, 800)), stand=("sapphire_front.jpg", (520, 1065, 700, 1110)),
                            cap=("sapphire_front.jpg", (520, 72, 700, 84)), capB=("sapphire_front.jpg", (520, 1010, 700, 1016)),
                            pocket=("sapphire_front.jpg", (497, 230, 501, 380))),
    "imperial_steel": dict(side=("steel_right.jpg", (280, 1000, 460, 2800)), stand=("steel_front.jpg", (500, 3400, 1300, 3550)),
                           cap=("steel_front.jpg", (500, 340, 1300, 385)), capB=("steel_front.jpg", (500, 3226, 1300, 3242)),
                           pocket=("steel_front.jpg", (585, 800, 600, 1300))),
}


def colours():
    out = {}
    for slug, ps in PATCHES.items():
        out[slug] = {k: patch(fn, *box) for k, (fn, box) in ps.items()}
        print("colours", slug, out[slug])
    return out


def logo():
    os.makedirs(WORK, exist_ok=True)
    png = os.path.join(WORK, "logo_3000.png")
    if not os.path.exists(png):
        subprocess.run(["node", os.path.join(SITE, "pipeline/build3d/rasterize_svg.mjs"),
                        os.path.join(SITE, "pipeline/sources/logos/whirlpool.svg"), png, "3000"], check=True, capture_output=True)
    lg = np.asarray(Image.open(png).convert("RGBA")).astype(np.float32)
    a, rgb = lg[..., 3] / 255, lg[..., :3]
    gold = (rgb[..., 0] - rgb[..., 2]) > 60
    cols = np.where((a > 0.1).any(0))[0]
    gaps = np.where(np.diff(cols) > 8)[0]                # drop the registered mark (the door's print has none)
    right = cols[gaps[-1]] + 1 if len(gaps) else cols[-1] + 1
    ys = np.where((a[:, :right] > 0.1).any(1))[0]
    a, gold = a[ys.min():ys.max() + 1, cols[0]:right], gold[ys.min():ys.max() + 1, cols[0]:right]
    w = int(70 * 12)
    h = int(a.shape[0] * w / a.shape[1])
    al = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)).astype(np.float32) / 255
    gm = np.asarray(Image.fromarray((gold * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)).astype(np.float32) / 255
    for tone, ink in (("light", (244, 244, 246)), ("dark", (96, 98, 104))):
        rgbo = np.zeros((h, w, 3), np.float32)
        rgbo[:] = np.array(ink)
        rgbo = rgbo * (1 - gm[..., None]) + np.array([214, 165, 52]) * gm[..., None]
        out = np.dstack([rgbo, al * 255]).clip(0, 255).astype(np.uint8)
        Image.fromarray(out, "RGBA").save(os.path.join(OUT, f"logo_{tone}.png"), optimize=True)
    print("logo", (w, h), "aspect", round(w / h, 3))
    return round(w / h, 4)


def word(text, cap_px, colour, face, track=0.0):
    """one word on transparent, cropped to its ink"""
    f = ImageFont.truetype(AVENIR, int(cap_px / 0.7), index=face)
    widths = [f.getlength(ch) for ch in text]
    W = int(sum(widths) + track * cap_px * len(text) + cap_px * 2)
    img = Image.new("L", (W, int(cap_px * 3)), 0)
    d = ImageDraw.Draw(img)
    x = cap_px
    for ch, w in zip(text, widths):
        d.text((x, cap_px * 2), ch, font=f, fill=255, anchor="ls")
        x += w + track * cap_px
    al = img.crop(img.getbbox())
    out = Image.new("RGBA", al.size, colour + (0,))
    out.putalpha(al)
    return out


def badge():
    """'icemagic' over 'powercool', white, set to the ink boxes they have on the Belita fronts (Whirlpool's own
    wordmark is a rounder face than Avenir; its box is kept: 'icemagic' 58 x 18 mm, 'powercool' 37 x 7 mm, left-aligned,
    filling the moulding's 34 mm band over the opening), 12 px per mm; badge 62 x 27 mm"""
    k = 12
    top = word("icemagic", 11.5 * k, (246, 246, 248), DEMI)
    bot = word("powercool", 6.0 * k, (246, 246, 248), MED)
    top = top.resize((int(58 * k), int(18 * k)), Image.LANCZOS)
    bot = bot.resize((int(37 * k), int(7 * k)), Image.LANCZOS)
    W, H = int(62 * k), int(27 * k)
    img = Image.new("RGBA", (W, H), (246, 246, 248, 0))
    img.alpha_composite(top, (int(1 * k), int(0.5 * k)))
    img.alpha_composite(bot, (int(1.6 * k), int(19.3 * k)))
    img.save(os.path.join(OUT, "badge.png"), optimize=True)
    print("badge", img.size, "aspect", round(W / H, 3))
    return round(W / H, 4)


def spaced(text, cap_px, colour, track=0.42, face=MED):
    return word(text, cap_px, colour, face, track)


def honeycomb(w_mm=440, h_mm=330, cell=11.0, k=3):
    W, H = int(w_mm * k), int(h_mm * k)
    img = Image.new("LA", (W, H), (255, 0))
    d = ImageDraw.Draw(img)
    r = cell / 2 * k
    dx, dy = np.sqrt(3) * r, 1.5 * r
    for j in range(int(H / dy) + 2):
        for i in range(int(W / dx) + 2):
            cx = i * dx + (dx / 2 if j % 2 else 0)
            cy = j * dy
            pts = [(cx + r * np.cos(np.pi / 6 + t * np.pi / 3), cy + r * np.sin(np.pi / 6 + t * np.pi / 3)) for t in range(7)]
            d.line(pts, fill=(250, 150), width=max(1, int(0.5 * k)))
    return img


def main():
    os.makedirs(OUT, exist_ok=True)
    doors = {slug: door(slug, f) for slug, f in FRONTS.items()}
    C = {"finishes": colours(), "logo_aspect": logo(), "badge_aspect": badge(), "prints": {}}
    grey = (112, 118, 126)
    prints = {
        # set at 120-136 px capitals (about 12 px per mm on the model); the words and their order as Whirlpool's open
        # photo of this body prints them, grey capitals with wide letter spacing
        "print_fastice": spaced("FAST ICE", 136, grey),
        "print_milkzone": spaced("MILK ZONE", 120, grey),
        "print_veggie": spaced("VEGGIE FRESH", 136, grey),
        "print_easyrack": spaced("EASY RACK", 100, grey),
        "print_bottlerack": spaced("BOTTLE RACK", 100, grey),
        "print_masalabin": spaced("MASALA BIN", 100, grey),
    }
    for n, im in prints.items():
        im.save(os.path.join(OUT, n + ".png"), optimize=True)
        C["prints"][n] = round(im.width / im.height, 3)
        print(n, im.size, "aspect", round(im.width / im.height, 2))
    honeycomb().save(os.path.join(OUT, "honeycomb.png"), optimize=True)
    json.dump(C, open(os.path.join(OUT, "colours.json"), "w"), indent=1)
    if "--compare" in sys.argv:
        dst = os.path.join(SITE, "private/research/whirlpool_73598/lookpass")
        os.makedirs(dst, exist_ok=True)
        for slug, f in FRONTS.items():
            x0, y0, x1, y1 = f["box"]
            pr = doors[slug]
            ph = Image.fromarray(load(f["file"])[y0:y1, x0:x1]).resize(pr.size, Image.LANCZOS)
            c = Image.new("RGB", (pr.width * 2 + 20, pr.height), "white")
            c.paste(ph, (0, 0))
            c.paste(pr, (pr.width + 20, 0))
            c.resize((c.width // 3, c.height // 3)).save(os.path.join(dst, f"door_{slug}_compare.jpg"), quality=85)


if __name__ == "__main__":
    main()
