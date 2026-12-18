"""Textures for the Whirlpool 73698 (Vitamagic Pro 192 L 3 star direct-cool single door with the base drawer, Alpha
Steel-Y) and the same body in Gravity Black (73845): one BEE model (DAS19236FAGVMC), one size (54.3 x 136.2 x 61.8 cm).

Writes pipeline/tex/whirlpool_73698/:
  door_<finish>.jpg   the door's steel face between its top cap (1346 mm) and its bottom cap (160 mm), from Whirlpool's
                      straight fronts of that finish (Alpha Steel: the kitchen front, 352 px across the door; Gravity Black:
                      the studio front, 332 px, its AUTO DEFROST promo sticker painted out). The control housing at the
                      top is cut out of the face in 3D, so what the photo has there is never seen.
  bar.jpg             the VitaMagic bar under the panel (it stands proud in the housing) from Whirlpool's "Smart UI Panel"
                      close-up (2.42 px per mm, 1060 px across the housing's 438 mm), its words painted out: its brushed
                      chrome under the redrawn words
  mark.png, keys.png, sense.png, bartext.png
                      the panel's prints redrawn at 12 px per mm (the close-up gives 2.4): the Whirlpool mark from the
                      brand's SVG; the keys (ECOMODE, the FLEXICOOL key, the ECO / MEDIUM / HIGH lamps, the display,
                      the FAST FORWARD ICE key) as shapes and Avenir Next; the 6th sense VitaMagic pro mark; the
                      VitaMagic words on the bar. Each sits where the close-up has it (mm from the housing's or the
                      bar's top left, colours.json "decals")
  colours.json        each finish's colours (sides, door caps, the door's left edge, the stand), sampled off its own
                      photos (median of a patch), and the prints' aspects
  print_*.png         the inside prints as Whirlpool's open photo of 73698 shows them (AUTO DEFROST, MAGIC CHILL, GARDEN
                      FRESH, EASY RACK, BIG BOTTLE RACK, BOTTLE RACK, MASALA BIN)
usage: python3 -I pipeline/scripts/tex_whirlpool_73698.py
Every size and how it was measured is in private/research/whirlpool_73698/NOTES.md.
"""
import json
import math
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
SRC = os.path.join(SITE, "pipeline/sources/photos/whirlpool_73698")
OUT = os.path.join(SITE, "pipeline/tex/whirlpool_73698")
AVENIR = "/System/Library/Fonts/Avenir Next.ttc"
BODONI = "/System/Library/Fonts/Supplemental/Bodoni 72.ttc"
MED = 5
BOLD, DEMI, DEMI_IT, REG = 0, 2, 3, 7
WORK = os.path.join(SITE, ".work", "whirlpool_73698_tex")
PX = 12                         # px per mm for the redrawn prints
SILVER = (214, 217, 222)        # the panel's prints (close-up: silver white)
KEYLINE = (178, 182, 188)       # the keys' outlines

# the door's face on each front: its left and right edges, the bottom of the top cap (1346 mm) and the top of the bottom
# cap (160 mm); paint: boxes painted out first (pixels, measured on each front; NOTES.md)
FRONTS = {
    "alpha_steel": dict(file="alpha_lifestyle_front.jpg", box=(63, 101, 415, 941), paint=[], shade=1.0),
    "gravity_black": dict(file="gravity_front.jpg", box=(414, 169, 746, 953), paint=[(440, 795, 720, 937)], shade=1.0),
}
PX_MM = 1.6                     # the sources give 0.6-0.7 px per mm on the door
DOOR_MM = (540, 1186)           # 160-1346 mm


def load(name):
    return np.asarray(Image.open(os.path.join(SRC, name)).convert("RGB"))


def inpaint(a, boxes, r=8):
    if not boxes:
        return a
    mask = np.zeros(a.shape[:2], np.uint8)
    for x0, y0, x1, y1 in boxes:
        mask[y0:y1, x0:x1] = 255
    return cv2.cvtColor(cv2.inpaint(cv2.cvtColor(a, cv2.COLOR_RGB2BGR), mask, r, cv2.INPAINT_TELEA), cv2.COLOR_BGR2RGB)


def door(slug, f):
    a = inpaint(load(f["file"]).copy(), f["paint"])
    x0, y0, x1, y1 = f["box"]
    d = a[y0:y1, x0:x1].astype(np.float32) * f["shade"]
    img = Image.fromarray(d.clip(0, 255).astype(np.uint8))
    out = img.resize((int(DOOR_MM[0] * PX_MM), int(DOOR_MM[1] * PX_MM)), Image.LANCZOS)
    p = os.path.join(OUT, f"door_{slug}.jpg")
    out.save(p, quality=86, optimize=True)
    print("door", slug, out.size, os.path.getsize(p) // 1024, "KB")


# the housing on the close-up: its outer edge (x 68-1128, y 776-1121 = 438 x 136 mm), the strip (x 88-1112, y 1030-1110)
HOUSING = (68, 776, 1128, 1121)
STRIP = (88, 1030, 1112, 1110)
# the callout lines drawn down over the glass to the keys: x, the line's foot
CALLOUTS = [(485, 838), (608, 842), (673, 848), (713, 840)]


def panel():
    """the close-up with its callout lines painted out"""
    a = load("gravity_ui_panel.jpg").copy()
    return inpaint(a, [(x - 3, 770, x + 4, y) for x, y in CALLOUTS], r=3)


# ── the panel's prints, redrawn ──
# mm boxes measured on the close-up (2.42 px per mm; housing from x 68, y 776; bar from x 88, y 1030)


def canvas(w_mm, h_mm):
    return Image.new("RGBA", (round(w_mm * PX), round(h_mm * PX)), (0, 0, 0, 0))


def runs(parts, cap_mm):
    """parts: [(text, face)]; their glyphs at a cap height of cap_mm, as (font, text, width px) in order"""
    out = []
    for t, face in parts:
        f = ImageFont.truetype(AVENIR, round(cap_mm * PX / 0.7), index=face)
        out.append((f, t, f.getlength(t)))
    return out


def fit_text(d, box, parts, fill, cap_mm=None):
    """mixed-weight words set on a baseline (box: x0, x1, baseline in mm); without cap_mm the cap height is scaled so the
    words span x0-x1"""
    x0, x1, base = box
    cap = cap_mm or 3.0
    if not cap_mm:
        for _ in range(3):
            cap *= (x1 - x0) * PX / sum(r[2] for r in runs(parts, cap))
    x = x0 * PX
    for f, t, w in runs(parts, cap):
        d.text((x, base * PX), t, font=f, fill=fill, anchor="ls")
        x += w
    return cap


def rrect(d, box, r, fill=None, outline=None, width=0.0):
    x0, y0, x1, y1 = box
    d.rounded_rectangle([x0 * PX, y0 * PX, x1 * PX, y1 * PX], radius=r * PX, fill=fill, outline=outline,
                        width=max(1, round(width * PX)) if outline else 0)


def leaf(d, cx, cy, length, ang, fill):
    """a leaf: two arcs meeting at its tip, pointing up and to the right by ang degrees"""
    pts = []
    for t in np.linspace(0, 1, 24):
        pts.append((t, 0.32 * math.sin(math.pi * t)))
    pts += [(t, -0.32 * math.sin(math.pi * t)) for t in np.linspace(1, 0, 24)]
    a = math.radians(-90 + ang)
    d.polygon([((cx + length * (u * math.cos(a) - v * math.sin(a))) * PX, (cy + length * (u * math.sin(a) + v * math.cos(a))) * PX)
               for u, v in pts], fill=fill)


def vita(d, box, ink, leaf_ink):
    """the VitaMagic word: Vita bold, Magic regular, a leaf in place of the i's dot"""
    cap = fit_text(d, box, [("V\u0131ta", DEMI), ("Magic", REG)], ink)
    f = runs([("V", DEMI)], cap)[0][0]
    xi = box[0] + (f.getlength("V") + f.getlength("\u0131") / 2) / PX
    leaf(d, xi - 0.02 * cap, box[2] - 0.76 * cap, 0.62 * cap, 32, leaf_ink)


def mark():
    """the Whirlpool mark (white words, gold ring) from the brand's SVG, 65 mm across its ink"""
    os.makedirs(WORK, exist_ok=True)
    png = os.path.join(WORK, "logo_3000.png")
    if not os.path.exists(png):
        subprocess.run(["node", os.path.join(SITE, "pipeline/build3d/rasterize_svg.mjs"),
                        os.path.join(SITE, "pipeline/sources/logos/whirlpool.svg"), png, "3000"], check=True, capture_output=True)
    lg = np.asarray(Image.open(png).convert("RGBA")).astype(np.float32)
    a, rgb = lg[..., 3] / 255, lg[..., :3]
    gold = (rgb[..., 0] - rgb[..., 2]) > 60
    cols = np.where((a > 0.1).any(0))[0]
    gaps = np.where(np.diff(cols) > 8)[0]                # drop the registered mark (the panel has none)
    right = cols[gaps[-1]] + 1 if len(gaps) else cols[-1] + 1
    ys = np.where((a[:, :right] > 0.1).any(1))[0]
    a, gold = a[ys.min():ys.max() + 1, cols[0]:right], gold[ys.min():ys.max() + 1, cols[0]:right]
    w = round(65 * PX)
    h = round(a.shape[0] * w / a.shape[1])
    al = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)).astype(np.float32) / 255
    gm = np.asarray(Image.fromarray((gold * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)).astype(np.float32) / 255
    rgbo = np.zeros((h, w, 3), np.float32)
    rgbo[:] = np.array((236, 237, 240))
    rgbo = rgbo * (1 - gm[..., None]) + np.array([214, 165, 52]) * gm[..., None]
    Image.fromarray(np.dstack([rgbo, al * 255]).clip(0, 255).astype(np.uint8), "RGBA").save(os.path.join(OUT, "mark.png"), optimize=True)
    # its ink on the close-up: 32.6-97.5 mm across, 25.6-47.1 mm down; centred on that box
    return [65.0, round(65.0 * h / w, 2), 65.05, 36.35]


def keys():
    """ECOMODE, the FLEXICOOL key, the three lamps, the display, a lamp and the FAST FORWARD ICE key"""
    X0, Y0, W, H = 160.0, 23.0, 124.0, 25.0
    im = canvas(W, H)
    d = ImageDraw.Draw(im)
    o = lambda b: (b[0] - X0, b[1] - Y0, b[2] - X0, b[3] - Y0)
    # ECOMODE (24.4-28.5 down, 161.6-178.1 across), its green leaf on the E
    fit_text(d, (162.6 - X0, 178.1 - X0, 28.5 - Y0), [("ECO", BOLD), ("MODE", REG)], SILVER)
    leaf(d, 162.2 - X0, 25.6 - Y0, 1.6, 35, (120, 190, 40, 255))
    # the FLEXICOOL key (31.0-41.7, 162.0-180.2): an outline, a thermometer in it; its name under it
    rrect(d, o((162.2, 31.2, 180.0, 41.5)), 1.4, outline=KEYLINE + (255,), width=0.45)
    rrect(d, o((170.3, 32.6, 172.3, 38.2)), 1.0, outline=SILVER + (255,), width=0.35)
    d.ellipse([(171.3 - X0 - 1.5) * PX, (38.9 - Y0 - 1.5) * PX, (171.3 - X0 + 1.5) * PX, (38.9 - Y0 + 1.5) * PX], fill=SILVER + (255,))
    for i in range(3):
        y = 33.8 + i * 1.3 - Y0
        d.line([(172.9 - X0) * PX, y * PX, (174.2 - X0) * PX, y * PX], fill=SILVER + (255,), width=round(0.3 * PX))
    fit_text(d, (162.8 - X0, 179.8 - X0, 46.7 - Y0), [("FLEXI", BOLD), ("COOL", REG)], SILVER)
    # the lamps (34.3-38.4) with their names under them (40.1-41.3)
    for (a, b), name in zip([(183.1, 189.9), (192.9, 199.7), (202.7, 209.5)], ["ECO", "MEDIUM", "HIGH"]):
        rrect(d, o((a, 34.3, b, 38.4)), 0.6, fill=(132, 136, 142, 255), outline=KEYLINE + (255,), width=0.25)
        f = ImageFont.truetype(AVENIR, round(1.25 * PX / 0.7), index=MED)
        d.text((((a + b) / 2 - X0) * PX, (41.3 - Y0) * PX), name, font=f, fill=SILVER + (255,), anchor="ms")
    # the display (214.0-241.7, 32.2-40.1): a chrome bar, the blue mark at its left
    dw, dh = round((241.7 - 214.0) * PX), round((40.1 - 32.2) * PX)
    xs = np.linspace(0, 1, dw)
    band = 150 + 80 * np.exp(-((xs - 0.28) / 0.12) ** 2) + 70 * np.exp(-((xs - 0.68) / 0.1) ** 2) - 30 * xs
    g = np.repeat(band[None, :], dh, 0)[..., None].repeat(3, 2).clip(0, 255).astype(np.uint8)
    m = Image.new("L", (dw, dh), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, dw - 1, dh - 1], radius=round(1.2 * PX), fill=255)
    im.paste(Image.fromarray(g, "RGB").convert("RGBA"), (round((214.0 - X0) * PX), round((32.2 - Y0) * PX)), m)
    blue = (40, 110, 230, 255)
    d.ellipse([(217.7 - X0 - 0.7) * PX, (34.9 - Y0 - 0.7) * PX, (217.7 - X0 + 0.7) * PX, (34.9 - Y0 + 0.7) * PX], fill=blue)
    d.ellipse([(217.7 - X0 - 0.95) * PX, (37.6 - Y0 - 0.95) * PX, (217.7 - X0 + 0.95) * PX, (37.6 - Y0 + 0.95) * PX], outline=blue, width=round(0.35 * PX))
    rrect(d, o((246.7, 33.9, 253.3, 38.0)), 0.6, fill=(132, 136, 142, 255), outline=KEYLINE + (255,), width=0.25)
    # the FAST FORWARD ICE key (257.0-275.6, 31.0-41.7): an outline, the snowflake in it; its name under it
    rrect(d, o((257.2, 31.2, 275.4, 41.5)), 1.4, outline=KEYLINE + (255,), width=0.45)
    cx, cy = 266.3 - X0, 36.35 - Y0
    for k in range(6):
        a = math.radians(90 + 60 * k)
        ex, ey = cx + 2.9 * math.cos(a), cy - 2.9 * math.sin(a)
        d.line([cx * PX, cy * PX, ex * PX, ey * PX], fill=(240, 242, 245, 255), width=round(0.55 * PX))
        for s_ in (-1, 1):
            b = a + s_ * math.radians(40)
            mx, my = cx + 1.8 * math.cos(a), cy - 1.8 * math.sin(a)
            d.line([mx * PX, my * PX, (mx + 0.9 * math.cos(b)) * PX, (my - 0.9 * math.sin(b)) * PX], fill=(240, 242, 245, 255), width=round(0.4 * PX))
    fit_text(d, (251.2 - X0, 281.4 - X0, 46.7 - Y0), [("FAST FORWARD ", REG), ("ICE", BOLD)], SILVER)
    im.save(os.path.join(OUT, "keys.png"), optimize=True)
    return [W, H, X0 + W / 2, Y0 + H / 2]


def sense():
    """the 6th sense VitaMagic pro mark (16.5-51.2 down, 362-409.5 across)"""
    X0, Y0, W, H = 360.0, 15.0, 52.0, 38.0
    im = canvas(W, H)
    d = ImageDraw.Draw(im)
    f6 = ImageFont.truetype(BODONI, round(17.5 * PX / 0.7), index=1)
    d.text(((384.0 - X0) * PX, (34.3 - Y0) * PX), "6", font=f6, fill=SILVER + (255,), anchor="ms", stroke_width=round(0.35 * PX), stroke_fill=SILVER + (255,))
    fth = ImageFont.truetype(BODONI, round(3.6 * PX / 0.7), index=1)
    d.text(((391.2 - X0) * PX, (20.8 - Y0) * PX), "th", font=fth, fill=SILVER + (255,), anchor="ms")
    fit_text(d, (378.1 - X0, 393.4 - X0, 38.4 - Y0), [("sense", DEMI_IT)], SILVER)
    # VitaMagic: its ink 362.0-403.3 across, the baseline 49.6 (the g hangs to 51.2), the green leaf on the i
    vita(d, (362.0 - X0, 403.3 - X0, 49.6 - Y0), SILVER, (128, 196, 46, 255))
    fit_text(d, (403.6 - X0, 409.5 - X0, 45.9 - Y0), [("pro", REG)], SILVER)
    im.save(os.path.join(OUT, "sense.png"), optimize=True)
    return [W, H, X0 + W / 2, Y0 + H / 2]


def bar():
    """the bar: the close-up's strip with its words painted out, and the words redrawn (25.2-96.3 mm across, the V's
    cap 12.8-23.6 mm down, the leaf over the i up to 5.8)"""
    a = inpaint(panel(), [(145, 1042, 326, 1099)], r=6)
    x0, y0, x1, y1 = STRIP
    Image.fromarray(a[y0:y1, x0:x1]).resize((int(423 * 4), int(33 * 4)), Image.LANCZOS).save(os.path.join(OUT, "bar.jpg"), quality=88, optimize=True)
    X0, Y0, W, H = 22.0, 4.0, 78.0, 22.0
    im = canvas(W, H)
    d = ImageDraw.Draw(im)
    ink = (58, 58, 61, 255)
    vita(d, (25.2 - X0, 96.3 - X0, 23.6 - Y0), ink, ink)
    im.save(os.path.join(OUT, "bartext.png"), optimize=True)
    return [W, H, X0 + W / 2, Y0 + H / 2]


def patch(name, x0, y0, x1, y1):
    a = load(name)[y0:y1, x0:x1].reshape(-1, 3)
    return [int(v) for v in np.median(a, 0)]


# side: the cabinet's left side on the left 3/4 view; cap/capB: the door's top and bottom caps on the front; edge: the
# door's left edge (its handle side) on the left 3/4 view; stand: the base stand's face on the front
PATCHES = {
    "alpha_steel": dict(side=("alpha_left_dimension.jpg", (360, 400, 440, 800)), cap=("alpha_lifestyle_front.jpg", (120, 92, 360, 99)),
                        capB=("alpha_lifestyle_front.jpg", (120, 943, 360, 947)), edge=("alpha_left_dimension.jpg", (559, 330, 567, 540)),
                        stand=("alpha_lifestyle_front.jpg", (150, 990, 330, 1030))),
    "gravity_black": dict(side=("gravity_left.jpg", (330, 500, 420, 800)), cap=("gravity_front.jpg", (450, 159, 710, 167)),
                          capB=("gravity_front.jpg", (450, 953, 710, 959)), edge=("gravity_left.jpg", (430, 500, 436, 700)),
                          stand=("gravity_front.jpg", (450, 990, 710, 1030))),
}


def colours():
    out = {}
    for slug, ps in PATCHES.items():
        out[slug] = {k: patch(fn, *box) for k, (fn, box) in ps.items()}
        print("colours", slug, out[slug])
    return out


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


def main():
    os.makedirs(OUT, exist_ok=True)
    for slug, f in FRONTS.items():
        door(slug, f)
    C = {"finishes": colours(), "prints": {}, "decals": {"mark": mark(), "keys": keys(), "sense": sense(), "bartext": bar()}}
    grey = (112, 118, 126)
    prints = {
        # grey capitals with wide letter spacing, as the open photo of 73698 prints them, about 12 px per mm on the model
        "print_autodefrost": word("AUTO DEFROST", 120, grey, MED, 0.42),
        "print_magicchill": word("MAGIC CHILL", 110, grey, MED, 0.42),
        "print_gardenfresh": word("GARDEN FRESH", 136, grey, MED, 0.42),
        "print_easyrack": word("EASY RACK", 100, grey, MED, 0.42),
        "print_bigbottlerack": word("BIG BOTTLE RACK", 100, grey, MED, 0.42),
        "print_bottlerack": word("BOTTLE RACK", 100, grey, MED, 0.42),
        "print_masalabin": word("MASALA BIN", 100, grey, MED, 0.42),
    }
    for n, im in prints.items():
        im.save(os.path.join(OUT, n + ".png"), optimize=True)
        C["prints"][n] = round(im.width / im.height, 3)
        print(n, im.size, "aspect", round(im.width / im.height, 2))
    json.dump(C, open(os.path.join(OUT, "colours.json"), "w"), indent=1)


if __name__ == "__main__":
    main()
