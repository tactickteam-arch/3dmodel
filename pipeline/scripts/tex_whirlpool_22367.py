"""Textures for the Whirlpool Protton NXT 250 L 2 star frost-free three-door (energy label model NDT3D25026FTE) in Alpha Steel
(22367), Athena Steel (22364) and Gravity Black (22368), one body.

Its doors and sides use the same drawing code as the Intellifresh 431 L (tex_whirlpool_22439.py: the brushed film from a
straight front, the painted sides, the panel's class), laid on this model's own photos and sizes; the panel (black glass, the
Whirlpool mark, 6th Sense, the PROTTON NXT badge), the fridge door's cap and the drawer's cap with its handle trough are drawn
again here from the straight front. No picture is copied.

Writes pipeline/tex/whirlpool_22367/ (suffix "" Alpha Steel, "_at" Athena Steel, "_gb" Gravity Black):
  door_freezer, door_fridge, door_drawer, side_l, side_r   at 1 px per mm (the drawer's trough painted on its lower panel)
  panel.jpg       the glass panel at 11 px per mm (95.2 x 227 mm, the darker strip from 67.6 mm)
  cap_fridge.jpg, cap_drawer.jpg   black with the silver crescent
  print_freshflow.png, print_coolctl.png, print_dialfz.png   the inside prints
usage: python3 -I pipeline/scripts/tex_whirlpool_22367.py
Sources: pipeline/sources/photos/whirlpool_22367/*_front.jpg. Sizes and how measured: private/research/whirlpool_22367/NOTES.md.
"""
import os
import site
import sys

sys.path.append(site.getusersitepackages())
import numpy as np
from PIL import Image, ImageDraw

import tex_whirlpool_22439 as T39
import tex_whirlpool_22343 as T43

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(SITE, "pipeline/tex/whirlpool_22367")
T39.SRC = os.path.join(SITE, "pipeline/sources/photos/whirlpool_22367")
T39.WORK = os.path.join(SITE, ".work", "whirlpool_22367_tex")

W_MM = 558
DOOR_MM = {"door_freezer": (W_MM, 477), "door_fridge": (W_MM, 819), "door_drawer": (W_MM, 336)}
SHADE = {"door_freezer": 0.94, "door_fridge": 1.0, "door_drawer": 1.0}
# front photos: doors' mean 174.0 (Alpha), ~183 (Athena), 51 (Gravity); base = 0.855 x mean for the steels, 0.81 for black
# (the 431 L's recipe); streaks as the 431 L's Alpha / Illusia / Gravity. All ESTIMATED, tuned on renders (REVIEW.md).
COLOURS = {
    "": dict(photo="as_front.jpg", x=(425, 773), rows=[(215, 345), (390, 890), (960, 1130)], base=149, fine=1.0, streak=40, iso=0.0, side=66),
    "_at": dict(photo="at_front.jpg", x=(432, 766), rows=[(215, 340), (395, 880), (950, 1120)], base=156, fine=3.0, streak=120, iso=0.0, side=62),
    "_gb": dict(photo="gb_front.jpg", x=(429, 765), rows=[(215, 340), (395, 880), (950, 1120)], base=41, fine=0.6, streak=20, iso=1.6, side=20),
}
T39.SIDE_MM = (475, 1704)

# panel (as_front.jpg: 60 px across at 0.630 px/mm = 95.2 mm; rows 49-195 laid on 1743 mm at 1.555 mm/px = 227 mm)
PANEL_MM = (95.2, 227.0)
T39.PANEL_MM = PANEL_MM
T39.SPLIT = 67.6
T39.CORNER = 6.0


class Panel(T39.Panel):
    def logo(self):
        import subprocess
        os.makedirs(T39.WORK, exist_ok=True)
        png = os.path.join(T39.WORK, "logo_3000.png")
        if not os.path.exists(png):
            subprocess.run(["node", os.path.join(SITE, "pipeline/build3d/rasterize_svg.mjs"),
                            os.path.join(SITE, "pipeline/sources/logos/whirlpool.svg"), png, "3000"], check=True, capture_output=True)
        lg = np.asarray(Image.open(png).convert("RGBA")).astype(np.float32)
        a = lg[..., 3] / 255
        cols = np.where((a > 0.1).any(0))[0]
        gaps = np.where(np.diff(cols) > 8)[0]
        right = cols[gaps[-1]] + 1 if len(gaps) else cols[-1] + 1
        ys = np.where((a[:, :right] > 0.1).any(1))[0]
        a = a[ys.min():ys.max() + 1, cols[0]:right]
        x0, y0, x1, y1 = 20.6, 65.0, 73.9, 82.0
        sc = min((x1 - x0) / a.shape[1], (y1 - y0) / a.shape[0]) * self.k
        size = (int(a.shape[1] * sc), int(a.shape[0] * sc))
        m = Image.fromarray((a * 255).astype(np.uint8)).resize(size, Image.LANCZOS)
        self.paste(m, (226, 226, 228), (x0 + x1) / 2 - size[0] / self.k / 2, (y0 + y1) / 2 - size[1] / self.k / 2)

    def nxt_badge(self, box):
        x0, y0, x1, y1 = box
        split = x0 + (x1 - x0) * 0.67                    # the front: PROTTON's light box ends at 67% of the badge
        lt = (206, 207, 209)
        self.d.rectangle([x0 * self.k, y0 * self.k, split * self.k, y1 * self.k], fill=lt)
        self.d.rectangle([split * self.k, y0 * self.k, x1 * self.k, y1 * self.k], fill=T39.GLASS_L, outline=lt, width=int(0.4 * self.k))
        pad = 1.3
        self.fit("PROTTON", "avenir", T39.REG, (x0 + 1.0, y0 + pad, split - 1.0, y1 - pad), colour=(40, 40, 42), track=0.12, keep=False)
        self.fit("NXT", "arialb", None, (split + 1.2, y0 + pad - 0.1, x1 - 1.2, y1 - pad + 0.1), colour=T39.WHITE, track=0.2, keep=False)

    def draw(self):
        self.logo()
        self.sixth((41.6, 183.5, 56.5, 202.0))
        self.nxt_badge((20.8, 206.8, 76.2, 216.0))
        w, h = int(PANEL_MM[0] * T39.PX_MM), int(PANEL_MM[1] * T39.PX_MM)
        return self.img.resize((w, h), Image.LANCZOS)


# the caps (as_front.jpg rows 358-376 and 907-927, 0.630 px/mm across): black 26-48, the silver crescent's tip 222 mm from the
# left edge, full height 10 mm further; silver 120 to 300 mm falling to 55 by 430 mm, then flat to the right end
CAP_PX_MM = 4
TIP, TIP_LEN, PLAT, FALL = 222, 10, 300, 430


def cap(h_mm):
    w, h = int(W_MM * CAP_PX_MM), int(h_mm * CAP_PX_MM)
    k = 3
    xs = np.arange(w * k) / (CAP_PX_MM * k)
    dark = 26 + 20 * np.clip((xs - 100) / (TIP - 100), 0, 1) ** 1.6
    sil = np.where(xs < PLAT, 120, np.where(xs < FALL, 120 - 65 * (xs - PLAT) / (FALL - PLAT), 55.0))
    rows = np.linspace(0, 1, h * k)[:, None]
    sil = sil[None, :] + 5 * np.exp(-((rows - 0.85) / 0.12) ** 2)
    m = Image.new("L", (w * k, h * k), 0)
    pts = []
    for i in range(41):
        t = i / 40
        dy = (t - 0.5) / 0.5
        pts.append(((TIP + TIP_LEN * (1 - np.sqrt(max(0.0, 1 - dy * dy)))) * CAP_PX_MM * k, t * h * k))
    pts += [(w * k, h * k), (w * k, 0)]
    ImageDraw.Draw(m).polygon(pts, fill=255)
    m = np.asarray(m).astype(np.float32) / 255
    v = dark[None, :] * (1 - m) + sil * m
    return Image.fromarray(np.repeat(v[..., None], 3, 2).clip(0, 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)


def drawer_face(img):
    """the handle trough painted on the drawer's lower panel (as_front.jpg rows 927-952, columns 465-733 = 67-492 mm)"""
    a = np.asarray(img).astype(np.float32)
    x0, x1, y0, y1 = 67, 492, 0, 39
    yy = np.arange(y0, y1)[:, None]
    g = 22 + 10 * (yy / (y1 - y0))
    g = np.repeat(g, x1 - x0, 1)
    g[-2:, :] = 84                                    # the lip's bright edge
    a[y0:y1, x0:x1] = g[..., None]
    for x in (x0, x1 - 1):
        a[y0:y1, x] = 60
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def dial():
    """the freezer's temperature dial print (as_open.jpg: 1 2 3 4 on an arc, Cold and Coldest at its ends), 90 x 22 mm;
    the arc's ends sit 9.6 mm from the top"""
    import math
    k = 12
    w, h = int(90 * k), int(22 * k)
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    ink = (60, 62, 66, 255)
    cx, cy, r = w // 2, 38 * k, 36 * k
    d.arc([cx - r, cy - r, cx + r, cy + r], 232, 308, fill=ink, width=int(0.6 * k))
    def word(s, x, y, cap, anchor):
        t = T43.ink(s, T43.DEMI, 100)
        sc = cap * k / T43.ink("H", T43.DEMI, 100).height
        t = t.resize((max(1, int(t.width * sc)), max(1, int(t.height * sc))), Image.LANCZOS)
        px = int(x - t.width / 2) if anchor == "c" else int(x - t.width) if anchor == "r" else int(x)
        img.paste(Image.new("RGBA", t.size, ink), (px, int(y - t.height / 2)), t)
    for i, ang in enumerate([232, 257, 283, 308]):
        a = math.radians(ang)
        word(str(i + 1), cx + (r + 2.6 * k) * math.cos(a), cy + (r + 2.6 * k) * math.sin(a), 1.7, "c")
    ex = 36 * math.sin(math.radians(38)) * k
    word("Cold", cx - ex - 1.5 * k, 17 * k, 2.0, "r")
    word("Coldest", cx + ex + 1.5 * k, 17 * k, 2.0, "l")
    return img


def coolctl():
    """COOLING / CONTROL on the fridge's knob plate (as_open.jpg), caps 1.5 mm tall, 12 px per mm"""
    k = 12
    probe = T43.ink("H", T43.DEMI, 100).height
    ts = []
    for s in ("COOLING", "CONTROL"):
        t = T43.ink(s, T43.DEMI, 100)
        sc = 1.5 * k / probe
        ts.append(t.resize((max(1, int(t.width * sc)), max(1, int(t.height * sc))), Image.LANCZOS))
    pad, gap = int(0.8 * k), int(0.7 * k)
    w = max(t.width for t in ts) + 2 * pad
    h = sum(t.height for t in ts) + gap + 2 * pad
    img = Image.new("RGB", (w, h), (246, 246, 246))
    ImageDraw.Draw(img).rectangle([0, 0, w - 1, h - 1], outline=(40, 40, 42), width=max(1, int(0.2 * k)))
    y = pad
    for t in ts:
        img.paste(Image.new("RGB", t.size, (30, 30, 32)), ((w - t.width) // 2, y), t)
        y += t.height + gap
    return img


def main():
    os.makedirs(OUT, exist_ok=True)
    for sfx, c in COLOURS.items():
        for i, (name, (w, h)) in enumerate(DOOR_MM.items()):
            im = T39.brushed(w, h, 20261220 + i, SHADE[name], c)
            if name == "door_drawer":
                im = drawer_face(im)
            im.save(os.path.join(OUT, name + sfx + ".jpg"), quality=86, optimize=True)
        T39.side(False, 7, c["side"]).save(os.path.join(OUT, "side_l" + sfx + ".jpg"), quality=86, optimize=True)
        T39.side(True, 8, c["side"]).save(os.path.join(OUT, "side_r" + sfx + ".jpg"), quality=86, optimize=True)
    Panel().draw().save(os.path.join(OUT, "panel.jpg"), quality=90, optimize=True)
    cap(28).save(os.path.join(OUT, "cap_fridge.jpg"), quality=90, optimize=True)
    cap(31).save(os.path.join(OUT, "cap_drawer.jpg"), quality=90, optimize=True)
    T43.label([("FRESH", True), ("FLOW", False)], 2.6, k=48).save(os.path.join(OUT, "print_freshflow.png"), optimize=True)
    coolctl().save(os.path.join(OUT, "print_coolctl.png"), optimize=True)
    dial().save(os.path.join(OUT, "print_dialfz.png"), optimize=True)
    print("written", sorted(os.listdir(OUT)))


if __name__ == "__main__":
    main()
