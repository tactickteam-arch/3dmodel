"""Textures for the Whirlpool Neofresh 235 L frost-free double door in steel (22315 Titan Steel, and the same body in
Athena Steel 22316): the doors, the black badge on the freezer door, the silver strip on the fridge door's top.
The inside prints and the BEE label are the glass model's (same cabinet, same label): pipeline/tex/whirlpool_22329.

Writes pipeline/tex/whirlpool_22315/:
  door_freezer_<c>.jpg, door_fridge_<c>.jpg  brushed steel per colour: each colour's own level, tint, light and dark bands
                                             across the door and streak depth, read off its straight front (the badge and
                                             the gaps left out); the hairline map and the clear coat add the fine brushing
  badge.jpg                                  the black glass badge: the Whirlpool mark, 6th sense, INTELLI FRESH
  cap.jpg                                    the silver strip along the fridge door's top edge
usage: python3 -I pipeline/scripts/tex_whirlpool_22315.py
Measurements and how they were taken: private/research/whirlpool_22315/NOTES.md.
"""
import json
import os
import site
import sys

sys.path.append(site.getusersitepackages())
import numpy as np
from PIL import Image, ImageDraw

import tex_whirlpool_22343 as T43          # the panel drawing (code only, no pictures)

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(HERE, "..", ".."))
SRC = os.path.join(SITE, "pipeline/sources/photos/whirlpool_22315")
OUT = os.path.join(SITE, "pipeline/tex/whirlpool_22315")

# per colour: its straight front, the doors' columns, the rows of each door's face and the rows clear of the badge
COLOURS = {
    "ts": dict(photo="ts_front.jpg", x=(406, 789), fz=(80, 416), fr=(441, 1095), clean_fz=(245, 412), clean_fr=(445, 1090)),
    "as": dict(photo="as_front.jpg", x=(400, 799), fz=(48, 398), fr=(424, 1106), clean_fz=(222, 394), clean_fr=(428, 1102)),
}
DOOR_MM = {"door_freezer": (562, 514), "door_fridge": (562, 1003)}   # builder: freezer door face; fridge face under the strip
PX_MM = 1.0
LEVEL = 0.86        # the texture's level against the photo's (the clear coat and the studio add the rest; as 22343's 134/156)
BANDS = 0.8         # the share of the photo's band depth kept (as 22343)


def door(c, part):
    spec = COLOURS[c]
    a = np.asarray(Image.open(os.path.join(SRC, spec["photo"])).convert("RGB")).astype(np.float32)
    x0, x1 = spec["x"]
    r0, r1 = spec["clean_fz" if part == "door_freezer" else "clean_fr"]
    reg = a[r0:r1, x0 + 3:x1 - 3]
    rgb = reg.reshape(-1, 3).mean(0)
    lum = reg.mean(2)
    prof = lum.mean(0)
    k = np.exp(-0.5 * (np.arange(-20, 21) / 6.0) ** 2); k /= k.sum()
    prof = np.convolve(np.pad(prof, 20, mode="edge"), k, "same")[20:-20]
    prof /= prof.mean()
    # the streaks: each row's departure from the bands, as a share of the level
    resid = lum / (prof[None, :] * lum.mean())
    rowdev = resid.mean(1) - 1
    streak = float(np.std(rowdev))
    w, h = (int(v * PX_MM) for v in DOOR_MM[part])
    rng = np.random.default_rng({"ts": 1, "as": 2}[c] * 10 + (part == "door_fridge"))
    fine = rng.normal(0, 1, (h, w // 40 + 2))
    fine = np.asarray(Image.fromarray(((fine + 4) * 30).clip(0, 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)).astype(np.float32) / 30 - 4
    p = np.interp(np.linspace(0, len(prof) - 1, w), np.arange(len(prof)), prof)
    shade = 1 + BANDS * (p[None, :] - 1)
    level = rgb * LEVEL
    v = level[None, None, :] * (shade * (1 + streak * fine))[..., None]
    print(c, part, "photo rgb", rgb.round(1), "bands", p.min().round(3), p.max().round(3), "streak", round(streak, 4))
    return Image.fromarray(v.clip(0, 255).astype(np.uint8)), rgb


def side_colour(photo, left=True):
    """the side's grey on a 3/4 view: a band just inside the body's outer edge, rows 25-75 %"""
    a = np.asarray(Image.open(os.path.join(SRC, photo)).convert("RGB")).astype(np.float32)
    m = np.abs(a - a[5, 5]).sum(2) > 60
    ys, xs = np.where(m)
    y0, y1 = ys.min(), ys.max()
    rows = slice(int(y0 + 0.25 * (y1 - y0)), int(y0 + 0.75 * (y1 - y0)))
    band = a[rows, xs.min() + 8:xs.min() + 22] if left else a[rows, xs.max() - 22:xs.max() - 8]
    return np.median(band.reshape(-1, 3), axis=0)


# ── the badge: 91 mm wide from the freezer door's top, its bottom corners rounded; positions read across at the fronts'
# 0.679 px per mm (Titan Steel; the badge is the same part on every colour): the mark 53-57 mm wide, its middle 77 mm
# down; the 6th sense mark 187-205 mm; the INTELLI | FRESH label 37 mm wide, 209-216.5 mm ──
BADGE_MM = (91.0, 231.0)


class Badge(T43.Panel):
    def draw(self):
        self.logo()
        self.sixth()
        k = self.k
        x0, y0, x1, y1 = T43.BADGE
        split = T43.BADGE_SPLIT
        self.d.rectangle([x0 * k, y0 * k, split * k, y1 * k], fill=(240, 240, 240))
        self.d.rectangle([split * k, y0 * k, x1 * k, y1 * k], fill=T43.GLASS, outline=(240, 240, 240), width=int(0.45 * k))
        cy = (y0 + y1) / 2
        self.text("INTELLI", T43.DEMI, 4.2, (x0 + split) / 2, cy, "c", colour=(20, 20, 22), width=split - x0 - 2.0)
        self.text("FRESH", T43.DEMI, 4.2, (split + x1) / 2, cy, "c", colour=(240, 240, 240), width=x1 - split - 2.8)
        return self.img.resize((int(BADGE_MM[0] * T43.PX_MM), int(BADGE_MM[1] * T43.PX_MM)), Image.LANCZOS)


def badge():
    T43.PANEL_MM = BADGE_MM
    T43.LOGO = (18.0, 68.0, 73.0, 86.0)
    T43.BADGE = (27.1, 209.5, 63.9, 216.5)
    T43.BADGE_SPLIT = 49.2
    T43.WORK = os.path.join(SITE, ".work", "whirlpool_22315_tex")
    b = Badge()
    # the 6th sense mark: 22343's boxes moved to this badge's centre (45.5, 196)
    dx, dy = 45.5 - 47.7, 196.0 - 201.5
    orig = b.fit_box

    def sixth():
        orig("6", 4, (42.6 + dx, 197.7 + dy, 50.8 + dx, 205.7 + dy), T43.BASK)
        orig("th", T43.BOLDI, (49.9 + dx, 194.0 + dy, 53.4 + dx, 196.8 + dy))
        orig("sense", T43.BOLDI, (42.0 + dx, 206.3 + dy, 52.8 + dx, 209.1 + dy))
    b.sixth = sixth
    return b.draw()


def cap():
    """the strip along the fridge door's top edge: bright silver, a light top edge falling to a darker lower half
    (fronts: 155-176 under doors of 186 on Titan Steel, 172-193 under 135 on Athena Steel; about 20 mm)"""
    w, h = 562 * 4, 20 * 4
    rows = np.linspace(0, 1, h)[:, None]
    v = 196 + 26 * np.exp(-((rows - 0.18) / 0.1) ** 2) - 34 * rows
    a = np.repeat(np.repeat(v, w, 1)[..., None], 3, 2)
    a[..., 2] += 3
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def main():
    os.makedirs(OUT, exist_ok=True)
    info = {}
    for c in COLOURS:
        meds = []
        for part in DOOR_MM:
            img, rgb = door(c, part)
            img.save(os.path.join(OUT, f"{part}_{c}.jpg"), quality=88, optimize=True)
            meds.append(rgb)
        info[c] = {"door": np.mean(meds, 0).round(1).tolist()}
    info["ts"]["side"] = [side_colour("ts_left.jpg").round().tolist(), side_colour("ts_right.jpg", left=False).round().tolist()]
    info["as"]["side"] = [side_colour("as_dimension.jpg").round().tolist(), side_colour("as_003.jpg", left=False).round().tolist()]
    badge().save(os.path.join(OUT, "badge.jpg"), quality=90, optimize=True)
    cap().save(os.path.join(OUT, "cap.jpg"), quality=90, optimize=True)
    json.dump(info, open(os.path.join(OUT, "info.json"), "w"), indent=1)
    print(json.dumps(info))


if __name__ == "__main__":
    main()
