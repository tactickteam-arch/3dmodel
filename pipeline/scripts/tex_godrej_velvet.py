"""Textures for the Godrej Eon Velvet 600 L side-by-side (RS EON VELVET 646C RIT), written to pipeline/tex/godrej_velvet/.

usage: python3 -I pipeline/scripts/tex_godrej_velvet.py
Sources: Godrej's gallery images (pipeline/sources/photos/godrej_velvet/): the control-panel close-ups panel_black / panel_rose
(the words, icons and their places) and the fronts (where the script sits).
Writes: logo_white.png, logo_dark.png (the Godrej script, logos/godrej.png), panel_dark.png / panel_light.png (the control panel
printed on the fridge door's glass, 52 x 216 mm at 12 px/mm: NO FROST, the -88 display with its wifi mark and C, FRIDGE /
CONVERTIBLE ZONE / FREEZER with their icons, four mode icons, MODE LOCK 3s). Icons are drawn from the close-up as plain shapes.
"""
import os
import site
import sys

sys.path.append(site.getusersitepackages())
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.environ.get("GV_OUT") or os.path.join(SITE, "pipeline/tex/godrej_velvet")
os.makedirs(OUT, exist_ok=True)
AVENIR = "/System/Library/Fonts/Avenir Next.ttc"
BOLD, DEMI, MED, REG = 0, 2, 5, 7
PPM = 12
SS = 2


def save(img, name):
    p = os.path.join(OUT, name)
    img.save(p, optimize=True)
    print("wrote", name, img.size, os.path.getsize(p) // 1024, "KB")


logo = Image.open(os.path.join(SITE, "logos/godrej.png")).convert("RGBA")
la = logo.getchannel("A")
for name, col in (("logo_white.png", (246, 246, 248)), ("logo_dark.png", (58, 58, 62))):
    im = Image.new("RGBA", logo.size, col + (0,))
    im.putalpha(la.point(lambda v: int(v * 0.97)))
    save(im.resize((768, int(768 * logo.size[1] / logo.size[0])), Image.LANCZOS), name)


def font(h_mm, face=DEMI):
    return ImageFont.truetype(AVENIR, max(6, int(h_mm * PPM * SS * 1.35)), index=face)


def panel(name, ink, digits):
    Wm, Hm = 52, 216
    W, H = Wm * PPM * SS, Hm * PPM * SS
    im = Image.new("RGBA", (W, H), ink + (0,))
    d = ImageDraw.Draw(im)
    px = PPM * SS
    X = lambda f: int(f * W)
    Y = lambda f: int(f * H)
    lw = max(2, int(0.45 * px))
    def text(t, fx, fy, h, face=DEMI, col=ink, anchor="mm"):
        d.text((X(fx), Y(fy)), t, font=font(h, face), fill=col + (255,), anchor=anchor)
    text("NO FROST", 0.5, 0.054, 3.0, DEMI)
    # the display: "-88" in big digits, the wifi mark and the C
    text("-88", 0.47, 0.24, 11.0, DEMI, digits, "mm")
    cx, cy = X(0.86), Y(0.205)
    for r in (1.6, 2.6, 3.6):
        d.arc([cx - r * px, cy - r * px, cx + r * px, cy + r * px], 215, 325, fill=ink + (255,), width=lw)
    d.ellipse([cx - 0.35 * px, cy + 0.2 * px, cx + 0.35 * px, cy + 0.9 * px], fill=ink + (255,))
    text("C", 0.88, 0.285, 4.2, DEMI, ink)
    d.ellipse([X(0.79) - 0.5 * px, Y(0.262) - 0.5 * px, X(0.79) + 0.5 * px, Y(0.262) + 0.5 * px], outline=ink + (255,), width=lw)
    for fy in (0.41, 0.732, 0.877):
        d.line([X(0.18), Y(fy), X(0.82), Y(fy)], fill=ink + (255,), width=lw)
    # the three zone rows: an icon (a door outline filled to show the zone) and the word
    def zone_icon(fy, fill):
        x0, x1, yc = X(0.13), X(0.13) + int(5.6 * px), Y(fy)
        y0, y1 = yc - int(5.2 * px), yc + int(5.2 * px)
        d.rounded_rectangle([x0, y0, x1, y1], radius=int(0.8 * px), outline=ink + (255,), width=lw)
        if fill == "fridge":
            d.rectangle([x0 + int(1.8 * px), y0 + int(1.3 * px), x0 + int(3.4 * px), y1 - int(1.3 * px)], fill=ink + (255,))
        elif fill == "zone":
            d.rectangle([x0 + int(1.2 * px), y1 - int(2.4 * px), x1 - int(1.2 * px), y1 - int(1.0 * px)], fill=ink + (255,))
        else:
            d.rectangle([x0 + int(1.2 * px), y0 + int(1.2 * px), x1 - int(1.2 * px), y1 - int(1.2 * px)], fill=ink + (255,))
    zone_icon(0.469, "fridge"); text("FRIDGE", 0.62, 0.469, 2.7, DEMI)
    zone_icon(0.571, "zone"); text("CONVERTIBLE", 0.60, 0.558, 2.1, DEMI); text("ZONE", 0.60, 0.585, 2.1, DEMI)
    zone_icon(0.677, "freezer"); text("FREEZER", 0.60, 0.677, 2.7, DEMI)
    # the four mode marks (Eco, Holiday, Super Freeze, Lock) in two rows of two
    ex, ey = X(0.27), Y(0.774)
    d.arc([ex - 2.2 * px, ey - 2.2 * px, ex + 2.2 * px, ey + 2.2 * px], 30, 300, fill=ink + (255,), width=lw)
    text("ECO", 0.31, 0.79, 1.6, DEMI)
    ux, uy = X(0.70), Y(0.772)                                          # the umbrella
    d.pieslice([ux - 2.6 * px, uy - 2.4 * px, ux + 2.6 * px, uy + 1.0 * px], 180, 360, outline=ink + (255,), width=lw)
    d.line([ux, uy - 0.2 * px, ux, uy + 2.6 * px], fill=ink + (255,), width=lw)
    hx, hy = X(0.27), Y(0.836)                                          # the snowflake in a hexagon
    import math
    pts = [(hx + 2.4 * px * math.cos(math.radians(60 * k + 30)), hy + 2.4 * px * math.sin(math.radians(60 * k + 30))) for k in range(6)]
    d.polygon(pts, outline=ink + (255,), width=lw)
    for k in range(3):
        a = math.radians(60 * k)
        d.line([hx - 1.5 * px * math.cos(a), hy - 1.5 * px * math.sin(a), hx + 1.5 * px * math.cos(a), hy + 1.5 * px * math.sin(a)], fill=ink + (255,), width=max(1, lw // 2))
    kx, ky = X(0.70), Y(0.836)                                          # the padlock
    d.rounded_rectangle([kx - 1.9 * px, ky - 0.4 * px, kx + 1.9 * px, ky + 2.5 * px], radius=int(0.5 * px), outline=ink + (255,), width=lw)
    d.arc([kx - 1.3 * px, ky - 2.6 * px, kx + 1.3 * px, ky + 0.4 * px], 180, 360, fill=ink + (255,), width=lw)
    text("MODE", 0.5, 0.926, 3.0, DEMI)
    text("LOCK 3s", 0.5, 0.959, 1.8, MED)
    save(im.resize((W // SS, H // SS), Image.LANCZOS), name)


panel("panel_dark.png", (246, 246, 248), (70, 170, 255))
panel("panel_light.png", (255, 252, 250), (255, 250, 248))
