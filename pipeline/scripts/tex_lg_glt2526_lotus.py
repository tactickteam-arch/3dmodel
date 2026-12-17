"""Textures for the LG GLT2526XWSL, the 251 L GLT2526 in LG's Scarlet Lotus print (a colour of lg-glt2526xwpz).

usage: python3 tex_lg_glt2526_lotus.py <photos dir> <logos dir> <out dir>
  photos: lg_glt2526/scarlet_lotus/2010x1334-1-v.jpg (LG's straight-on front of this code)
  logos:  lg.png
  writes <out dir>/lg_glt2526/*_scarlet_lotus.* and lgmark_light.png; the Shiny Steel textures (tex_lg_glt2526.py) are
  left as they are.

Same body, label and inside as the GLT2526XWPZ (LG's page for each code: 555 x 1573 x 637 mm, 233 kWh a year, 2 star; the
same energy label, GLT252 / 251 L / 233 units a year; the same open-door and rear photos part for part). What changes:
- Doors: LG's Scarlet Lotus print (lotus flowers and leaves on a deep red-black ground) on a glossy door. The print is the
  front photo itself: each door cut to its own pixel box (the photo is 1.441 mm a pixel across and 1.482 mm a pixel up; each
  box is stretched to its door, so the two scales don't matter), the LG mark and the energy label painted out (they are
  decals), the top edge's highlight (the 3D bevel draws it) replaced by the row under it. 0.69 px per mm is all the detail
  LG's photos have (the other gallery views are smaller or at an angle); it is enlarged 3 times with Lanczos for filtering
  only, which adds no detail. A sharper print needs LG's artwork.
- Sides (and the louvres pressed into the left one): black paint, 37-39 grey on LG's 3/4 photo DZ-03 where the Shiny Steel
  model's grey side reads 116-124 in the same set-up, so 0.31 of its brightness (side base 150 -> 47).
- Door edges: maroon, (59, 34, 37) on the open-door photo DZ-06 (set in the builder).
- LG mark: light grey on the dark door (as the GLT2216's dark colours).
"""
import os
import sys

import cv2
import numpy as np
from PIL import Image

PHOTOS, LOGOS, OUT = sys.argv[1:4]
D = os.path.join(OUT, "lg_glt2526")
os.makedirs(D, exist_ok=True)
SRC = os.path.join(PHOTOS, "lg_glt2526", "scarlet_lotus")
rng = np.random.default_rng(2526)
SHADE = float(os.environ.get("LOTUS_SHADE", "1.0"))


def save(img, name, q=88):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


def doors():
    im = np.asarray(Image.open(os.path.join(SRC, "2010x1334-1-v.jpg")).convert("RGB")).copy()
    # the decals' boxes on the photo (px), 2-3 px round their ink: the LG mark and the energy label
    mask = np.zeros(im.shape[:2], np.uint8)
    mask[157:176, 831:868] = 255
    mask[145:240, 1131:1186] = 255
    bgr = cv2.inpaint(cv2.cvtColor(im, cv2.COLOR_RGB2BGR), mask, 5, cv2.INPAINT_TELEA)
    im = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    # door boxes on the photo (px): body 812-1196 across; freezer door top 137 (1.573 m) to its bottom edge 466 (1.089 m);
    # the fridge door's panel under the black grip 495 (1.043 m) to its foot 1176 (0.032 m). The rows 137-140 are the top
    # bevel's highlight and the rows 1174-1176 the foot's shadow: each takes the first clean row next to it.
    fz = im[137:467, 812:1197].copy()
    fz[:4] = fz[4]
    fr = im[495:1177, 812:1197].copy()
    fr[-3:] = fr[-4]
    for arr, name in ((fz, "door_freezer_scarlet_lotus.jpg"), (fr, "door_fridge_scarlet_lotus.jpg")):
        h, w = arr.shape[:2]
        big = Image.fromarray((arr.astype(float) * SHADE).clip(0, 255).astype(np.uint8)).resize((w * 3, h * 3), Image.LANCZOS)
        if big.height > 2048:
            big = big.resize((round(big.width * 2048 / big.height), 2048), Image.LANCZOS)
        save(big, name, 86)


def side():
    """Black painted side, the Shiny Steel side's shading (tex_lg_glt2526.py steel(): fall k 0.22 towards the floor, 0.05
    darker at the edges) on a flat base of 47 with fine noise, no brush streaks (the paint is smooth on DZ-03)."""
    w, h = 128, 512
    y = np.linspace(1.573, 0.022, h)[:, None]
    xx = np.linspace(-1, 1, w)[None, :]
    shade = 1.02 - 0.22 * np.clip((0.5 - y) / 0.45, 0, 1) ** 1.5 - 0.05 * np.abs(xx) ** 2
    a = (47 + rng.normal(0, 0.8, (h, w))) * shade
    save(Image.fromarray(np.repeat(a[..., None], 3, 2).clip(0, 255).astype(np.uint8)), "side_scarlet_lotus.jpg", 90)


def lgmark():
    # drawn sharp from LG's vector mark (tex_lg_mark.py), 600 px across the 47 mm decal (12.8 px per mm), one colour with the
    # face cut out (as tex_lg_glt2526.py), light grey as on LG's dark doors (tex_lg_glt2216.py's lgmark_light)
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import tex_lg_mark
    a = np.asarray(tex_lg_mark.lg_hi(LOGOS, 600).convert("RGBA")).astype(float)
    a[..., 3] *= 1 - np.clip((a[..., :3].min(2) - 150) / 70, 0, 1)
    mark = np.zeros(a.shape, np.uint8)
    mark[..., :3] = (150, 151, 154)
    mark[..., 3] = (a[..., 3] * 0.95).clip(0, 255).astype(np.uint8)
    save(Image.fromarray(mark), "lgmark_light.png")


doors()
side()
lgmark()
