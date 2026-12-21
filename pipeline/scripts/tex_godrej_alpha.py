"""Textures for the Godrej Eon Alpha 238 L double door (RT EONALPHA 270BN family), written to pipeline/tex/godrej_alpha/.

usage: python3 -I pipeline/scripts/tex_godrej_alpha.py
Sources (pipeline/sources/photos/godrej_alpha/, all Godrej's own gallery images for the Eon Alpha pages):
  front_<colour>.webp   straight fronts of Aria Wine, Bella Blue, Bella Wine and Steel Glow (3060 x 3426, transparent)
  back.webp             the rear of the cabinet (silver sheet with the open compressor bay)
  open_*.webp, stack_wine.webp   both doors open (interior measurements, see private/research/godrej_alpha/NOTES.md)
Writes:
  door_<key>_fz.jpg, door_<key>_fr.jpg  each colour's glass front, cut from its own front photo (the freezer door above the
                                        gap, the fridge door below it); Godrej's script is painted out so the builder's
                                        sharp logo decal replaces it
  logo_<key>.png     the Godrej script, white, on a 120 x 70 mm picture per colour at that colour's own place
  back.jpg           the cabinet's rear sheet from Godrej's rear photo
  back_freezer.png, duct_fridge.png, print_icemaker.png, print_farmfresh.png   the printed inside (open photo)
Every size is in private/research/godrej_alpha/NOTES.md.
"""
import os
import site
import sys

sys.path.append(site.getusersitepackages())
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(HERE, "..", ".."))
SRC = os.path.join(SITE, "pipeline/sources/photos/godrej_alpha")
OUT = os.environ.get("GA_OUT") or os.path.join(SITE, "pipeline/tex/godrej_alpha")
os.makedirs(OUT, exist_ok=True)
AVENIR = "/System/Library/Fonts/Avenir Next.ttc"
BOLD, DEMI, MED, REG = 0, 2, 5, 7
SS = 3


def save(img, name, q=88):
    p = os.path.join(OUT, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True, subsampling=0)
    print("wrote", name, img.size, os.path.getsize(p) // 1024, "KB")


def photo(name):
    im = Image.open(os.path.join(SRC, name)).convert("RGBA")
    a = np.asarray(im)
    bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
    bg.alpha_composite(im)
    return np.asarray(bg.convert("RGB")).copy(), a[:, :, 3]


# ── the glass fronts ──
# Body 597 x 1533 mm incl. 60 mm feet; the door glass 573 mm wide inside an 11 mm rim; freezer door 485 mm, fridge door 976 mm
# (the gap's middle 491 mm under the top: the Bella and Aria fronts put it at 0.32-0.33 of the height). The Steel Glow front
# puts it at 0.297 (one photo), so its two halves are stretched to the same door sizes.
FRONTS = {"wnar": "front_wine_aria.webp", "bebl": "front_bella_blue.webp", "bewn": "front_bella_wine.webp", "stgl": "front_steel.webp"}
GLASS_FZ = (573, 463)       # mm
GLASS_FR = (573, 954)
PX_MM = 1.45                 # output pixels per mm (the photos give 1.6-1.7)
FEET, H_MM, W_MM, RIM = 60.0, 1533.0, 597.0, 11.0
LOGO_AT = {"wnar": (0, 111), "bewn": (20, 120), "bebl": (0, 80), "stgl": (0, 130)}


def gap_row(L, y0, H, x0):
    """the row where the door gap starts: the strongest vertical edge between 22 and 42 % of the body's height"""
    best = []
    for dx in (150, 300, 450):
        prof = L[y0:y0 + H, x0 + dx:x0 + dx + 60].mean(1)
        d = np.abs(np.diff(prof))
        lo, hi = int(H * 0.22), int(H * 0.42)
        best.append(int(np.argmax(d[lo:hi])) + lo)
    return y0 + int(np.median(best))


for key, fn in FRONTS.items():
    rgb, al = photo(fn)
    ys, xs = np.where(al > 128)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    H, Wd = y1 - y0 + 1, x1 - x0 + 1
    L = rgb.astype(np.float32).mean(2)
    j = gap_row(L, y0, H, x0)
    sx, sy = Wd / W_MM, H / H_MM
    doorBottom = y0 + int(round((H_MM - FEET) * sy))
    xa, xb = x0 + int(RIM * sx), x1 + 1 - int(RIM * sx)
    fz = rgb[y0 + int(RIM * sy):j - 12, xa:xb].copy()
    fr = rgb[j + 22:doorBottom - int(RIM * sy), xa:xb].copy()
    # paint out Godrej's script on the freezer door (a bright thin stroke): mask = pixels far above the local median
    hh, ww = fz.shape[:2]
    # the script's place on each colour's own front (read off the photos; differs per design): mm right of the door's middle,
    # mm under the door's top
    lx, ly = LOGO_AT[key]
    cx = int((GLASS_FZ[0] / 2 + lx) / GLASS_FZ[0] * ww); cy = int((ly - RIM) / GLASS_FZ[1] * hh)
    rx, ry = int(38 / GLASS_FZ[0] * ww), int(16 / GLASS_FZ[1] * hh)
    gs = cv2.cvtColor(fz, cv2.COLOR_RGB2GRAY)
    med = cv2.medianBlur(gs, 41)
    m = (((fz.min(2) > 160) | ((gs.astype(np.int16) - med.astype(np.int16)) > 35)) & (gs > 110)).astype(np.uint8)
    keep = np.zeros_like(m); keep[max(0, cy - ry):cy + ry, max(0, cx - rx):cx + rx] = 1
    m = m * keep
    stroke = cv2.dilate(m * 255, np.ones((17, 17), np.uint8))
    fz = cv2.inpaint(fz, stroke, 5, cv2.INPAINT_TELEA)
    print(f"   {key}: script painted out ({int((m > 0).sum())} px) at x {lx:+d} mm, {ly} mm under the top")
    for part, im, (wmm, hmm) in (("fz", fz, GLASS_FZ), ("fr", fr, GLASS_FR)):
        W, Hh = int(wmm * PX_MM), int(hmm * PX_MM)
        out = cv2.resize(im, (W, Hh), interpolation=cv2.INTER_AREA if im.shape[1] > W else cv2.INTER_CUBIC)
        save(Image.fromarray(out), f"door_{key}_{part}.jpg", q=84)
    print(f"   {key}: body {Wd}x{H}px, gap row {j - y0}px = {(j - y0) / H * H_MM:.0f} mm under the top, door bottom row {doorBottom - y0}")

# ── the Godrej script, white, drawn on one 120 x 70 mm picture per colour (12 px per mm) at that colour's own place: the
# decal plane is centred 105 mm under the door's top (the builder) ──
logo = Image.open(os.path.join(SITE, "logos/godrej.png")).convert("RGBA")
la = logo.getchannel("A")
ink = Image.new("RGBA", logo.size, (244, 244, 246, 0))
ink.putalpha(la.point(lambda v: int(v * 0.97)))
LW = 55
ink = ink.resize((LW * 12, int(LW * 12 * logo.size[1] / logo.size[0])), Image.LANCZOS)
for key, (lx, ly) in LOGO_AT.items():
    cv = Image.new("RGBA", (120 * 12, 70 * 12), (244, 244, 246, 0))
    cx, cy = int((60 + lx) * 12), int((ly - 70) * 12)
    cv.alpha_composite(ink, (cx - ink.width // 2, cy - ink.height // 2))
    save(cv, f"logo_{key}.png")

# ── the rear sheet (Godrej's rear photo): inside the body-coloured frame (about 14 mm), down to the base tray ──
rgb, al = photo("back.webp")
ys, xs = np.where(al > 128)
x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
H, Wd = y1 - y0 + 1, x1 - x0 + 1
sx, sy = Wd / W_MM, H / H_MM
fx, ftop = int(round(15 * sx)), int(round(32 * sy))
bk = rgb[y0 + ftop:y1 - 2, x0 + fx:x1 + 1 - fx]
print("   rear sheet", bk.shape, f"= {bk.shape[1] / sx:.0f} x {bk.shape[0] / sy:.0f} mm")
bk = cv2.resize(bk, (int(bk.shape[1] * 0.8), int(bk.shape[0] * 0.8)), interpolation=cv2.INTER_AREA)
save(Image.fromarray(bk), "back.jpg", q=88)


def font(size, face=DEMI):
    return ImageFont.truetype(AVENIR, size, index=face)


def slot(dd, x0, y0, x1, y1, px, deep=(96, 98, 104), lip=(70, 72, 76), lit=(246, 247, 249)):
    """a vent slot lit from above: the dark opening, its upper lip's shadow and the lit lower lip"""
    X0, Y0, X1, Y1 = x0 * px, y0 * px, x1 * px, y1 * px
    dd.rounded_rectangle([X0, Y0, X1, Y1], radius=min(Y1 - Y0, X1 - X0) / 2, fill=deep)
    dd.line([X0 + 2, Y0 + 1, X1 - 2, Y0 + 1], fill=lip, width=max(1, int(px)))
    dd.line([X0 + 2, Y1, X1 - 2, Y1], fill=lit, width=max(1, int(px)))


def words(dd, t, cx, cy, h, px, col, face=DEMI, fit=None):
    fo = font(int(h * px * 1.3), face)
    b = dd.textbbox((0, 0), t, font=fo)
    if fit and (b[2] - b[0]) > fit * px:
        fo = font(int(h * px * 1.3 * fit * px / (b[2] - b[0])), face)
        b = dd.textbbox((0, 0), t, font=fo)
    dd.text((cx * px - (b[2] - b[0]) / 2 - b[0], cy * px - (b[3] - b[1]) / 2 - b[1]), t, font=fo, fill=col)


LINER = (236, 238, 241)

# ── the freezer's back wall (open photo): 507 mm wide, 373 mm from the ceiling (1460) to the floor (1087). mm from the left
# wall and the ceiling, read at 0.745 px/mm off the open photo ──
px = 3 * SS
FW, FH = 507, 373
img = Image.new("RGB", (FW * px, FH * px), LINER)
sh = np.linspace(4, -6, FH * px)[:, None, None]
img = Image.fromarray((np.asarray(img).astype(np.float32) + sh).clip(0, 255).astype(np.uint8))
dd = ImageDraw.Draw(img)
for y in (112, 131):                                       # two slot rows at the upper right
    slot(dd, 326, y - 2.5, 410, y + 2.5, px)
for y in (229, 258):                                       # rows under the glass shelf each side of the control plate
    for (x0, x1) in ((150, 232), (350, 410)):
        slot(dd, x0, y - 2.5, x1, y + 2.5, px)
for (x0, x1) in ((150, 215), (230, 290), (310, 370), (385, 440)):   # the vents along the floor
    slot(dd, x0, 360 - 2.5, x1, 360 + 2.5, px)
cx = FW / 2 + 9                                            # the COOL AIR CONTROL plate: 74 x 84 mm
dd.rounded_rectangle([(cx - 37) * px, 263 * px, (cx + 37) * px, 347 * px], radius=6 * px, fill=(226, 228, 232),
                     outline=(198, 200, 205), width=int(1.2 * px))
words(dd, "COOL AIR CONTROL", cx, 285, 3.6, px, (96, 98, 104), DEMI, fit=62)
dd.ellipse([(cx - 17) * px, (324 - 17) * px, (cx + 17) * px, (324 + 17) * px], outline=(178, 180, 186), width=int(1.5 * px))
save(img.resize((FW * 3, FH * 3), Image.LANCZOS), "back_freezer.png")

# ── the Cool Shower duct down the fridge's back wall: 193 mm wide, from 941 down to 465 mm, 476 mm tall ──
DW, DH = 193, 476
img = Image.new("RGB", (DW * px, DH * px), LINER)
dd = ImageDraw.Draw(img)
dd.rectangle([0, 0, 2 * px, DH * px], fill=(214, 216, 220))
dd.rectangle([(DW - 2) * px, 0, DW * px, DH * px], fill=(214, 216, 220))
for sxx in (-1, 1):                                        # the slot pair under the top (40 mm down)
    slot(dd, DW / 2 + sxx * 17 - 11, 40 - 2.5, DW / 2 + sxx * 17 + 11, 40 + 2.5, px, deep=(70, 74, 82))
for k in range(3):                                         # the three-line grille (101 mm down)
    dd.rounded_rectangle([(DW / 2 - 18) * px, (96 + k * 5) * px, (DW / 2 + 18) * px, (98 + k * 5) * px], radius=px, fill=(120, 122, 128))
for y in (151, 299, 445):                                  # the grey slot pairs at the duct's edges
    for (x0, x1) in ((16, 40), (DW - 40, DW - 16)):
        slot(dd, x0, y - 4, x1, y + 4, px, deep=(110, 113, 120))
dd.ellipse([(DW / 2 - 15) * px, (186 - 15) * px, (DW / 2 + 15) * px, (186 + 15) * px], outline=(150, 152, 158), width=int(1.4 * px))
save(img.resize((DW * 3, DH * 3), Image.LANCZOS), "duct_fridge.png")


def print_png(name, t, w_mm, h_mm, col, face=MED, ppm=10):
    W, H = int(w_mm * ppm * SS), int(h_mm * ppm * SS)
    im = Image.new("RGBA", (W, H), col + (0,))
    d = ImageDraw.Draw(im)
    fo = ImageFont.truetype(AVENIR, int(H * 0.72), index=face)
    b = d.textbbox((0, 0), t, font=fo)
    k = min(1.0, W * 0.98 / (b[2] - b[0]))
    fo = ImageFont.truetype(AVENIR, int(H * 0.72 * k), index=face)
    b = d.textbbox((0, 0), t, font=fo)
    d.text(((W - (b[2] - b[0])) / 2 - b[0], (H - (b[3] - b[1])) / 2 - b[1]), t, font=fo, fill=col + (255,))
    save(im.resize((W // SS, H // SS), Image.LANCZOS), name)


print_png("print_icemaker.png", "Movable Ice Maker", 80, 10, (238, 240, 244), DEMI)       # across the ice box's blue-tinted front
print_png("print_farmfresh.png", "FarmFresh", 94, 14, (150, 156, 166), DEMI)              # on the vegetable tray (open photo)
