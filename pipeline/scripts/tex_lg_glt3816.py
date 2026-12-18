"""Textures for the LG GLT3816NFDS double-door refrigerator (380 L, Dazzle Steel).
usage: python tex_lg_glt3816.py <photos dir> <logos dir> <out dir>
  photos: lg_glt3816/2010x1334-1-v.jpg (LG's straight-on front of this model), 2010x1334-2-v.jpg (LG's picture of this
          model's energy label, GLT381), DZ-07.jpg (LG's open-door picture), DZ-12.jpg (rear)
  logos:  lg.png
  writes <out dir>/lg_glt3816/*.jpg|png, and the label cut out of LG's picture to
  <photos dir>/lg_glt3816/bee_cut_label.png (tex_bee_redraw.py with bee_redraw/lg_glt3816.json then redraws it sharp)

Doors (Dazzle Steel, PET film): LG's front picture is 1.659 mm a pixel across (422 px for 700 mm) and 1.690 mm a pixel up
(rows 157 to 1175 for 1720 mm), about 0.6 px per mm, too coarse to carry the film's fine brushed lines. So each door is
the photo's own colour and light (blurred to its broad shading, the LG mark and the energy label painted out, as they are
decals) with the film's horizontal brushed streaks laid over it as fine noise, their strength matched to LG's closer 3/4
picture DZ-09 (about +-2.5 grey levels). The photo is scaled by 0.79 (SHADE): at 0.95 the web render's door read 0.61 /
0.55 / 0.50 of the energy label's white (freezer, fridge middle, fridge foot) against the photo's 0.51 / 0.46 / 0.43.
Sides: painted steel, 144 neutral grey on DZ-10 (the door beside it reads 121), scaled the same way, with the doors' fall.
Inside: the freezer's "Multi Air Flow" plate and the Fresh 0 Zone tray's print (its second line reads "Fish & Meat" on
DZ-07, not the 343 L's "Fresh & Cool"; no "Pull-out Tray" line) are redrawn at 12 px per mm in Avenir Next. So is the
fridge's round control plate: its words are 2-3 px tall on DZ-07, so they are read off the owner's manual (MFL72036801,
the inner control panel drawing with one ring: "Fridge", a rule, the Express Freeze bar, "Express Freeze", "Hold 3
seconds", "Cold" and "Coldest" either side below the ring), and each is placed and sized as DZ-07 shows it (the plate
1.53 mm a pixel). The manual's dashed arc under the ring doesn't show on LG's picture, so it is left out.
"""
import os
import sys
from collections import deque

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

PHOTOS, LOGOS, OUT = sys.argv[1:4]
SRC = os.path.join(PHOTOS, "lg_glt3816")
D = os.path.join(OUT, "lg_glt3816")
os.makedirs(D, exist_ok=True)
rng = np.random.default_rng(3816)
FONT = "/System/Library/Fonts/Avenir Next.ttc"
SHADE = float(os.environ.get("DAZZLE_SHADE", "0.79"))
K = 12   # px per mm for the prints


def save(img, name, q=88):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


def font(px, face=7):
    return ImageFont.truetype(FONT, px, index=face)


def streaks(w, h, amp):
    """The film's brushed lines: random per-row values drawn out along x (long, fine, horizontal), plus a fainter
    second layer of shorter strokes; zero mean, standard deviation about amp."""
    a = rng.normal(0, 1, (h, w)).astype(np.float32)
    a = cv2.GaussianBlur(a, (0, 0), sigmaX=60, sigmaY=0.6)
    b = rng.normal(0, 1, (h, w)).astype(np.float32)
    b = cv2.GaussianBlur(b, (0, 0), sigmaX=12, sigmaY=0.5)
    s = a / (a.std() + 1e-6) + 0.45 * b / (b.std() + 1e-6)
    return s / s.std() * amp


def door(photo, rows, cols, size):
    """one door from the front photo: its pixel box, broad shading only, resized to size (px at 1 px per mm)"""
    y0, y1 = rows
    x0, x1 = cols
    crop = photo[y0:y1, x0:x1].astype(np.float32)
    low = cv2.resize(crop, size, interpolation=cv2.INTER_AREA if size[0] < crop.shape[1] else cv2.INTER_CUBIC)
    low = cv2.GaussianBlur(low, (0, 0), 7)
    st = streaks(size[0], size[1], 2.5)
    out = low * SHADE + st[..., None]
    return Image.fromarray(out.clip(0, 255).astype(np.uint8))


def doors():
    im = np.asarray(Image.open(os.path.join(SRC, "2010x1334-1-v.jpg")).convert("RGB")).copy()
    # decals painted out (px boxes 3-4 px round their ink): the LG mark and the energy label
    mask = np.zeros(im.shape[:2], np.uint8)
    mask[172:192, 808:850] = 255
    mask[173:267, 1150:1206] = 255
    bgr = cv2.inpaint(cv2.cvtColor(im, cv2.COLOR_RGB2BGR), mask, 6, cv2.INPAINT_TELEA)
    im = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    # body 793-1214 across (3 px in from each edge, which the 3D bevel draws); freezer door rows 160 (under the top
    # bevel's highlight) to 476 (its foot, 1.179 m); the fridge door's panel under the bright strip, rows 512 (1.122 m)
    # to 1158 (its foot, 0.027 m)
    save(door(im, (160, 476), (796, 1211), (700, 541)), "door_freezer.jpg", 86)
    save(door(im, (512, 1158), (796, 1211), (700, 1095)), "door_fridge.jpg", 86)
    # the door edges and the fridge door's lower panel average for the builder's flat colours
    print("freezer door mean", im[200:460, 820:1190].reshape(-1, 3).mean(0).round(1),
          "fridge door mean", im[520:1150, 820:1190].reshape(-1, 3).mean(0).round(1))


def side():
    """painted steel side: 144 grey on DZ-10 times SHADE, the doors' fall from top to foot (128 -> 108 on the front photo),
    fine noise only (the paint is smooth); peel grain comes from the builder"""
    w, h = 256, 640
    y = np.linspace(0, 1, h)[:, None]
    xx = np.linspace(-1, 1, w)[None, :]
    shade = 1.0 - 0.16 * y ** 1.3 - 0.03 * xx ** 2
    a = (144 * SHADE + rng.normal(0, 0.9, (h, w))) * shade
    save(Image.fromarray(np.repeat(a[..., None], 3, 2).clip(0, 255).astype(np.uint8)), "side.jpg", 88)


def label_cut():
    # the energy label, cut out of LG's picture of it (GLT381, 380 L, 288 units a year, 1 star); the die-cut shape kept
    src = Image.open(os.path.join(SRC, "2010x1334-2-v.jpg")).convert("RGB")
    sa = np.asarray(src).astype(int)
    ys_, xs_ = np.where((sa.sum(2) < 735) & (np.arange(sa.shape[1])[None, :] < 1000))
    lab = src.crop((xs_.min() + 6, ys_.min() + 6, xs_.max() - 4, ys_.max() - 4)).convert("RGBA")
    px = lab.load()
    w, h = lab.size
    seen = np.zeros((h, w), bool)
    q = deque([(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)])
    while q:
        x, y = q.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or seen[y, x]:
            continue
        r, g, bl, _ = px[x, y]
        if min(r, g, bl) < 205 and not (r > 235 and g < 215):
            continue
        seen[y, x] = True
        px[x, y] = (r, g, bl, 0)
        q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    lab.save(os.path.join(SRC, "bee_cut_label.png"), optimize=True)
    print("label cut", lab.size, "aspect", round(lab.size[1] / lab.size[0], 4))


def lgmark():
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import tex_lg_mark
    a = np.asarray(tex_lg_mark.lg_hi(LOGOS, 680).convert("RGBA")).astype(float)
    a[..., 3] *= 1 - np.clip((a[..., :3].min(2) - 150) / 70, 0, 1)
    mark = np.zeros(a.shape, np.uint8)
    mark[..., :3] = (72, 74, 78)
    mark[..., 3] = (a[..., 3] * 0.95).clip(0, 255).astype(np.uint8)
    save(Image.fromarray(mark), "lgmark.png")


def rear():
    r = Image.open(os.path.join(SRC, "DZ-12.jpg")).convert("RGB")
    a = np.asarray(r).astype(int)
    ys, xs = np.where(a.sum(2) < 735)
    r = r.crop((xs.min() + 2, ys.min() + 2, xs.max() - 1, ys.max() - 1))
    r = r.resize((r.width * 3 // 4, r.height * 3 // 4), Image.LANCZOS)
    save(r, "rear.jpg", 84)


def spun(w_mm, h_mm, cu, cv):
    """tex_lg_glt3426.py's spun steel: rings round one centre, the light in two broad lobes"""
    w, h = round(w_mm * K), round(h_mm * K)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dx, dy = (xx - cu * w) / K, (yy - cv * h) / K
    r, th = np.hypot(dx, dy), np.arctan2(dy, dx)
    v = 176 + 30 * np.sin(2 * th + 0.9) * (1 - np.exp(-r / 6)) + 5 * np.cos(r * 2 * np.pi / 0.7) * np.exp(-r / 120)
    v += rng.normal(0, 1.6, v.shape)
    return np.stack([v, v, v + 2], axis=2)


def words(d, parts, cx, cy, cap_mm, colour, width_mm=None):
    """parts = [(text, face)] on one line centred at (cx, cy) px; cap height cap_mm, or the size that makes the line
    width_mm wide"""
    probe = font(200, parts[0][1])
    l, t, r, b = d.textbbox((0, 0), "H", font=probe)
    px = round(200 * cap_mm * K / (b - t))
    if width_mm:
        tot = sum(d.textlength(tx, font=font(200, f)) for tx, f in parts)
        px = round(200 * width_mm * K / tot)
    fs = [font(px, f) for _, f in parts]
    ws = [d.textlength(tx, font=f) for (tx, _), f in zip(parts, fs)]
    x = cx - sum(ws) / 2
    for (tx, _), f, wd in zip(parts, fs, ws):
        d.text((x, cy), tx, font=f, fill=colour, anchor="lm")
        x += wd
    return px


def prints():
    # the freezer's back-wall plate (172 x 77 mm on DZ-07, 113 x 51 px at 1.518 mm a pixel): steel spun round a centre
    # right of the middle and high, "Multi" bold and "Air Flow" medium, the line 0.55 of the plate wide, as on DZ-07
    a = spun(172, 77, 0.68, 0.28)
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, im.width - 1, im.height - 1], round(2.5 * K), outline=(132, 134, 138), width=round(0.5 * K))
    words(d, [("Multi ", 2), ("Air Flow", 5)], im.width / 2, im.height * 0.5, 0, (34, 36, 40), width_mm=172 * 0.55)
    save(im, "plate_maf.jpg", 90)

    # the Fresh 0 Zone tray's print (170 x 37.8 mm decal, as the 343 L's): "Fresh 0 Zone" (Fresh 0 bold, Zone regular)
    # and "Fish & Meat" under it with a short dark dash either side, as on DZ-07
    im = Image.new("RGBA", (round(170 * K), round(37.8 * K)), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    words(d, [("Fresh 0 ", 2), ("Zone", 7)], im.width / 2, im.height * 0.35, 8.6, (60, 62, 66, 255))
    words(d, [("Fish & Meat", 7)], im.width / 2, im.height * 0.70, 4.6, (96, 98, 104, 255))
    for sx in (-1, 1):
        cx, cy = im.width / 2 + sx * 25 * K, im.height * 0.66
        d.rounded_rectangle([cx - 5.5 * K, cy - 0.9 * K, cx + 5.5 * K, cy + 0.9 * K], round(0.9 * K), fill=(40, 42, 46, 255))
    save(im, "print_fresh0.png")

    # the round control plate (164 x 77 mm; on DZ-07 px 950.5-1057.5 x 643.5-693): steel spun round the ring's centre,
    # the ring 57 mm across with a 1.5 mm stroke, centred; the words where DZ-07 puts them, measured from the ring's centre
    # (mm, + down) and as wide as there: "Fridge" -5.8 (11.5 wide), the rule -0.5, "Express Freeze" +5.8 (29 wide) with the
    # manual's bar before it, "Hold 3 seconds" +12 (20 wide), "Cold" and "Coldest" +21.4 at -26.4 and +28.4 (7.6 and 11
    # wide) with the manual's dot between each and the ring
    a = spun(164, 77, 0.5, 0.5)
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, im.width - 1, im.height - 1], round(2.5 * K), outline=(132, 134, 138), width=round(0.5 * K))
    cx, cy = im.width / 2, im.height / 2
    ink, soft = (30, 32, 36), (92, 95, 100)
    ro, st = 28.5 * K, 1.5 * K
    d.ellipse([cx - ro, cy - ro, cx + ro, cy + ro], outline=ink, width=round(st))
    at = lambda dx, dy: (cx + dx * K, cy + dy * K)
    words(d, [("Fridge", 7)], *at(0, -5.8), 0, ink, width_mm=11.5)
    d.line([at(-11, -0.5), at(11, -0.5)], fill=soft, width=round(0.3 * K))
    words(d, [("Express Freeze", 7)], *at(0.8, 5.8), 0, ink, width_mm=29)
    bx, by = at(-15.6, 5.8)
    d.rectangle([bx - 0.45 * K, by - 1.6 * K, bx + 0.45 * K, by + 1.6 * K], fill=(150, 153, 158))
    words(d, [("Hold 3 seconds", 7)], *at(0, 12), 0, ink, width_mm=20)
    words(d, [("Cold", 7)], *at(-28.4, 21.4), 0, ink, width_mm=7.6)
    words(d, [("Coldest", 7)], *at(30.4, 21.4), 0, ink, width_mm=11)
    for dx in (-22.6, 22.6):
        x, y = at(dx, 20.6)
        d.ellipse([x - 0.6 * K, y - 0.6 * K, x + 0.6 * K, y + 0.6 * K], fill=ink)
    save(im, "plate_control.jpg", 90)

doors()
side()
label_cut()
lgmark()
rear()
prints()
