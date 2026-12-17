"""Textures for the LG GLT3226SNPZ double-door refrigerator (322 L, Shiny Steel).
usage: python tex_lg_glt3226.py <photos dir> <logos dir> <out dir>
  photos: lg_glt3226/2010x1334-2-v.jpg (LG's picture of this model's energy label, GLT322), lg_glt3226/DZ-12.jpg (rear)
  logos:  lg.png
  writes <out dir>/lg_glt3226/*.jpg|png, and the label cut out of LG's picture to
  <photos dir>/lg_glt3226/bee_cut_label.png (tex_bee_redraw.py with bee_redraw/lg_glt3226.json then redraws it sharp)
The 322 L is the 343 L's body (LG's manual covers both) with a fridge 80 mm shorter. LG publishes no picture of the
Shiny Steel (PZ) colour of this model, only of its Dazzle Steel and Urban Steel colours, so the steel is the 343 L's
Shiny Steel (the same LG finish): tex_lg_glt3426.py's grain and studio fall at the same pixel pitch, on the 322 L's door
and side sizes. The plates and prints inside are the 343 L's (the same parts on LG's pictures of both); the builder reads
them from lg_glt3426.
"""
import os
import sys
from collections import deque

import numpy as np
from PIL import Image, ImageFilter

PHOTOS, LOGOS, OUT = sys.argv[1:4]
D = os.path.join(OUT, "lg_glt3226")
os.makedirs(D, exist_ok=True)
rng = np.random.default_rng(32)


def save(img, path, q=88):
    if path.endswith(".png"):
        img.save(path, optimize=True)
    else:
        img.convert("RGB").save(path, quality=q, optimize=True)
    print("wrote", path, img.size)


def steel(w, h, base=(157, 157, 158), grain=0.85):
    """tex_lg_glt3426.py's Shiny Steel: long faint vertical streaks, the photo's light falling to about 80% at the foot."""
    n = rng.normal(0, 1, (1, w // 2 + 1))
    n = np.repeat(n, h, axis=0)
    n = np.repeat(n, 2, axis=1)[:, :w]
    img = Image.fromarray(((n * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur((1.2, 40)))
    a = (np.asarray(img).astype(float) / 255 - 0.5) * 2 * grain * 2
    a += rng.normal(0, 0.6, (h, w))
    yy = np.linspace(0, 1, h)[:, None]
    xx = np.linspace(-1, 1, w)[None, :]
    shade = 1.02 - 0.22 * np.clip((yy - 0.55) / 0.45, 0, 1) ** 1.5 - 0.05 * np.abs(xx) ** 2
    out = np.stack([(np.full((h, w), b) + a) * shade for b in base], axis=2)
    return Image.fromarray(out.clip(0, 255).astype(np.uint8))


def main():
    # doors and sides at the 343 L's pitch (its freezer door 420 x 376 px is the same door; the fridge door and the
    # sides are 80 mm shorter here: 1029 of 1113 mm, and 1618 of 1698 mm)
    save(steel(420, 376), os.path.join(D, "door_freezer.jpg"), 86)
    save(steel(420, round(806 * 1029 / 1113)), os.path.join(D, "door_fridge.jpg"), 86)
    save(steel(355, round(860 * 1618 / 1698), base=(150, 150, 151)), os.path.join(D, "side.jpg"), 86)
    save(steel(355, round(860 * 1618 / 1698), base=(150, 150, 151)), os.path.join(D, "side_l.jpg"), 86)

    # the energy label, cut out of LG's picture of it (GLT322, 322 L, 242 units a year); the die-cut shape kept
    src = Image.open(os.path.join(PHOTOS, "lg_glt3226", "2010x1334-2-v.jpg")).convert("RGB")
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
    save(lab, os.path.join(PHOTOS, "lg_glt3226", "bee_cut_label.png"))
    print("label cut", lab.size, "aspect", round(lab.size[1] / lab.size[0], 4))

    # the LG mark, dark grey on the steel as on the 343 L (tex_lg_mark.py draws it sharp)
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import tex_lg_mark
    a = np.asarray(tex_lg_mark.lg_hi(LOGOS, 680)).astype(float)
    a[..., 3] *= 1 - np.clip((a[..., :3].min(2) - 150) / 70, 0, 1)
    mark = np.zeros(a.shape, np.uint8)
    mark[..., :3] = (84, 86, 90)
    mark[..., 3] = (a[..., 3] * 0.95).clip(0, 255).astype(np.uint8)
    save(Image.fromarray(mark), os.path.join(D, "lgmark.png"))

    # the rear: LG's rear picture of this model as the back panel
    rear = Image.open(os.path.join(PHOTOS, "lg_glt3226", "DZ-12.jpg")).convert("RGB")
    a = np.asarray(rear).astype(int)
    ys, xs = np.where(a.sum(2) < 735)
    r = rear.crop((xs.min() + 2, ys.min() + 2, xs.max() - 1, ys.max() - 1))
    r = r.resize((r.width * 3 // 4, r.height * 3 // 4), Image.LANCZOS)
    save(r, os.path.join(D, "rear.jpg"), 84)


main()
