"""Textures for the Whirlpool Neofresh 235 L glass-finish frost-free double door (22329 Crystal Mirror, and the same body
in Karigari 22330, Swarna Emerald 22331 and Swarna Ruby 22332).

Writes pipeline/tex/whirlpool_22329/:
  door_freezer_<c>.jpg, door_fridge_<c>.jpg  each colour's glass fronts, from its own straight front (Whirlpool's photos;
                                             the studio's broad reflection half divided out: the clear coat adds the real one)
  logo_dark.png, logo_light.png              the Whirlpool mark (brand SVG) in the photos' two inks; logo_none.png, clear
  cap.jpg                                    the bright strip along the fridge door's top edge
  print_*.png                                the inside prints, redrawn (words read off Whirlpool's open photo of 22329)
usage: python3 -I pipeline/scripts/tex_whirlpool_22329.py
Measurements and how they were taken: private/research/whirlpool_22329/NOTES.md.
"""
import json
import os
import site
import subprocess
import sys

sys.path.append(site.getusersitepackages())
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from tex_whirlpool_22343 import label, fruits, ink, DEMI   # the same two-tone print style (code only, no pictures)

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(HERE, "..", ".."))
SRC = os.path.join(SITE, "pipeline/sources/photos/whirlpool_22329")
OUT = os.path.join(SITE, "pipeline/tex/whirlpool_22329")
WORK = os.path.join(SITE, ".work", "whirlpool_22329_tex")

# ── the doors: per colour, its straight front, the doors' columns and the rows of the freezer door (top to the gap) and
# of the fridge door's face (under the bright strip, to the door's bottom edge), measured on each photo (NOTES.md) ──
COLOURS = {
    "cm": dict(photo="cm_front.jpg", x=(405, 788), fz=(100, 439), fr=(461, 1113), flat=True),
    "ka": dict(photo="ka_front.jpg", x=(400, 807), fz=(66, 417), fr=(441, 1123)),
    "se": dict(photo="se_front.jpg", x=(401, 798), fz=(58, 409), fr=(432, 1111)),
    "sr": dict(photo="sr_front.jpg", x=(408, 805), fz=(64, 414), fr=(436, 1113)),
}
DOOR_MM = {"door_freezer": (562, 521), "door_fridge": (562, 1003)}   # builder: freezer door face, fridge face under the strip
PX_MM = 0.8                                  # the photos hold 0.68-0.73 px per mm; a little more keeps the print's edges
RELIEF = 0.5                                 # the share of the studio's broad reflection divided out of the printed glass


def door(c, part):
    spec = COLOURS[c]
    im = Image.open(os.path.join(SRC, spec["photo"])).convert("RGB")
    x0, x1 = spec["x"]
    y0, y1 = spec["fz" if part == "door_freezer" else "fr"]
    crop = im.crop((x0 + 2, y0 + 2, x1 - 2, y1 - 2))
    w, h = (int(v * PX_MM) for v in DOOR_MM[part])
    a = np.asarray(crop).astype(np.float32)
    if spec.get("flat"):
        # Crystal Mirror: plain pale glass whose every shade on Whirlpool's photo is the studio mirrored in it. The photo
        # carries feature badges over the doors, so the glass is not cut from it: the door's pale pixels (the badges left
        # out) are fitted with a smooth field, and half of that field's broad shading is kept, as on the printed colours
        med = np.median(a.reshape(-1, 3), axis=0)
        hh, ww = a.shape[:2]
        lum = a.mean(2)
        sm = np.asarray(Image.fromarray(lum.clip(0, 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(9))).astype(np.float32)
        ok = (a[..., 2] > 215) & (a[..., 1] > 200) & (np.abs(lum - sm) < 8)
        ok = np.asarray(Image.fromarray((ok * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(7))) > 0
        yy, xx = np.mgrid[0:hh, 0:ww].astype(np.float32)
        u, v = xx / ww - 0.5, yy / hh - 0.5
        terms = [np.ones_like(u), u, v, u * u, u * v, v * v, u ** 3, u * u * v, u * v * v, v ** 3]
        A = np.stack([t[ok] for t in terms], 1)
        field = np.zeros_like(a)
        for ch in range(3):
            coef, *_ = np.linalg.lstsq(A, a[..., ch][ok], rcond=None)
            field[..., ch] = sum(cf * t for cf, t in zip(coef, terms))
        mean = field.reshape(-1, 3).mean(0)
        out = (mean * (np.maximum(field, 1) / mean) ** (1 - RELIEF)).clip(0, 255)
        print(c, part, "pale pixels", int(ok.sum()), "of", ok.size, "field", field.reshape(-1, 3).min(0).round(), field.reshape(-1, 3).max(0).round())
        return Image.fromarray(out.astype(np.uint8)).resize((w, h), Image.LANCZOS), med
    lum = a.mean(2)
    big = np.asarray(Image.fromarray(lum.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(min(a.shape[:2]) / 3))).astype(np.float32)
    k = (big.mean() / np.maximum(big, 1)) ** RELIEF
    a = (a * k[..., None]).clip(0, 255)
    med = np.median(a.reshape(-1, 3), axis=0)
    out = Image.fromarray(a.astype(np.uint8)).resize((w, h), Image.LANCZOS)
    if part == "door_freezer":
        out = unmark(out, c)
    print(c, part, out.size, "median", med.round())
    return out, med


def unmark(img, c):
    """take the photo's soft white mark out of a printed freezer door (the builder lays the sharp one over the same
    place): the light strokes inside a 84 x 34 mm box round its middle, grown 2 px, filled in from round them"""
    a = np.asarray(img).astype(np.float32)
    cx, cy = (v * PX_MM for v in LOGO_PRINT)
    x0, x1, y0, y1 = int(cx - 42 * PX_MM), int(cx + 42 * PX_MM), int(cy - 17 * PX_MM), int(cy + 17 * PX_MM)
    lum = a.mean(2)
    reg = lum[y0:y1, x0:x1]
    m = np.zeros(lum.shape, bool)
    m[y0:y1, x0:x1] = reg > np.median(reg) + 45
    mi = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))
    m = np.asarray(mi) > 0
    print(c, "mark pixels taken out", int(m.sum()))
    fill = a.copy()
    fill[m] = 0
    wgt = (~m).astype(np.float32)
    for _ in range(60):                      # spread the colours round the strokes into them
        bl = np.asarray(Image.fromarray(fill.clip(0, 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(2))).astype(np.float32)
        bw = np.asarray(Image.fromarray((wgt * 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(2))).astype(np.float32) / 255
        est = bl / np.maximum(bw[..., None], 1e-3) * (bw[..., None] > 0.02)
        upd = m & (bw > 0.02)
        fill[upd] = est[upd]
        wgt[upd] = 1
    a[m] = fill[m]
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def side_colour(c):
    """the side's colour on the 3/4 view from the left: a band just inside the product's left edge, rows 25-75 %"""
    if c == "cm":
        im = Image.open(os.path.join(SRC, "cm_left.jpg")).convert("RGB")
    else:
        im = Image.open(os.path.join(SRC, f"{c}_left.jpg")).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    bg = a[5, 5]
    m = np.abs(a - bg).sum(2) > 60
    ys, xs = np.where(m)
    x0, y0, y1 = xs.min(), ys.min(), ys.max()
    band = a[int(y0 + 0.25 * (y1 - y0)):int(y0 + 0.75 * (y1 - y0)), x0 + 8:x0 + 22]
    return np.median(band.reshape(-1, 3), axis=0)


def logo(colour, name):
    os.makedirs(WORK, exist_ok=True)
    png = os.path.join(WORK, "logo_3000.png")
    if not os.path.exists(png):
        subprocess.run(["node", os.path.join(SITE, "pipeline/build3d/rasterize_svg.mjs"),
                        os.path.join(SITE, "pipeline/sources/logos/whirlpool.svg"), png, "3000"], check=True, capture_output=True)
    lg = np.asarray(Image.open(png).convert("RGBA")).astype(np.float32)
    a = lg[..., 3] / 255
    cols = np.where((a > 0.1).any(0))[0]
    gaps = np.where(np.diff(cols) > 8)[0]                # drop the registered mark (the doors' print has none)
    right = cols[gaps[-1]] + 1 if len(gaps) else cols[-1] + 1
    ys = np.where((a[:, :right] > 0.1).any(1))[0]
    a = a[ys.min():ys.max() + 1, cols[0]:right]
    w = int(LOGO_MM * 12)
    h = int(a.shape[0] * w / a.shape[1])
    al = Image.fromarray((a * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)
    out = Image.new("RGBA", (w, h), colour + (0,))
    out.putalpha(al)
    rgb = Image.new("RGBA", (w, h), colour + (255,))
    rgb.putalpha(al)
    rgb.save(os.path.join(OUT, name), optimize=True)
    return w / h


LOGO_MM = 59.0                # cm_front: the mark spans 40 px of the doors' 383 px (564 mm), centred, its middle 73.5 px (113 mm) under the top
# the printed colours carry the mark lower: its middle 136, 141 and 140 mm under the freezer door's top on the Karigari,
# Swarna Emerald and Swarna Ruby fronts (61 mm wide on Karigari and Swarna Ruby), centred: (x, y) mm on the door's face
LOGO_PRINT = (281.0, 139.0)


def cap():
    """the strip along the fridge door's top edge: bright silver, a light top edge falling to a darker lower half
    (front photos: 206-247 on the white doors, 211-247 on the printed ones, 13-14 px, about 20 mm)"""
    w, h = 562 * 4, 20 * 4
    rows = np.linspace(0, 1, h)[:, None]
    v = 214 + 30 * np.exp(-((rows - 0.18) / 0.1) ** 2) - 30 * rows
    a = np.repeat(np.repeat(v, w, 1)[..., None], 3, 2)
    a[..., 2] += 3
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def cooling(cap_mm, k):
    """COOLING over CONTROL, each white on black, in one box with a thin light gap (open photo)"""
    a = label([("COOLING", False)], cap_mm, pad_mm=0.5, k=k)
    b = label([("CONTROL", False)], cap_mm, pad_mm=0.5, k=k)
    w = max(a.width, b.width)
    out = Image.new("RGB", (w + 2, a.height + b.height + int(0.4 * k)), (246, 246, 246))
    out.paste(a.resize((w, a.height)), (1, 0))
    out.paste(b.resize((w, b.height)), (1, a.height + int(0.4 * k)))
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    info = {}
    for c in COLOURS:
        meds = []
        for part in DOOR_MM:
            img, med = door(c, part)
            img.save(os.path.join(OUT, f"{part}_{c}.jpg"), quality=86, optimize=True)
            meds.append(med)
        sc = side_colour(c)
        info[c] = {"door": np.mean(meds, 0).round().tolist(), "side": sc.round().tolist()}
        print(c, "side", sc.round())
    asp = logo((70, 72, 78), "logo_dark.png")
    logo((240, 240, 242), "logo_light.png")
    Image.new("RGBA", (8, 8), (255, 255, 255, 0)).save(os.path.join(OUT, "logo_none.png"))   # a colour without that mark
    info["logo_aspect"] = round(asp, 4)
    cap().save(os.path.join(OUT, "cap.jpg"), quality=90, optimize=True)
    K = 48
    prints = {
        "print_everyday": label([("EVERYDAY", True), ("FRESH", False)], 2.6, k=K),
        "print_arctic": label([("ARCTIC", True), ("FRESH", False)], 1.6, k=K),
        "print_frozen": label([("FROZEN", True), ("FOOD", False)], 2.4, k=K),
        "print_easy": label([("EASY", True), ("RACK", False)], 2.6, k=K),
        "print_bigbottle": label([("BIG BOTTLE", True), ("RACK", False)], 2.6, k=K),
        "print_bottle": label([("BOTTLE", True), ("RACK", False)], 2.6, k=K),
        "print_fruits": fruits(3.4, k=K),
        "print_cooling": cooling(1.6, K),
        "print_deo": label([("ACTIVE", False), ("DEO", True)], 1.4, k=K),
    }
    for n, im in prints.items():
        im.save(os.path.join(OUT, n + ".png"), optimize=True)
        info[n] = round(im.width / im.height, 4)
    json.dump(info, open(os.path.join(OUT, "info.json"), "w"), indent=1)
    print(json.dumps(info))


if __name__ == "__main__":
    main()
