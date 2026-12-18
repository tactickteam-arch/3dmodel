"""Whirlpool 31639 (Stainwash Pro Plus H 8.5 kg, Midnight Grey): its control panel print, its side, drum and impeller.

Whirlpool's photos of the 31639 are 1200 px: its top view (8.5_kg_4.jpg, panel_top.jpg here) shows the print at 1.8 px/mm,
too soft to trace its icons from. Its print is the 31631's (Stainwash Pro H 7.5 kg, whose top view shows it at 4.8 px/mm) but
for the bottom row: the 31639's panel_top.jpg aligned onto the 31631's straightened print (a homography fitted by ECC) puts
every word, icon, key, light and rule above the bottom row on the 31631's, within 1 frame px (0.2 mm; the wordmark -0.6 px,
the Hot Wash key -0.2 px, the 6th sense mark -0.9 px by template matching). So the print is drawn from the 31631's photo,
with this model's own differences taken from its own photo (ALT, the same frame):
- P5 reads "Stainwash+": the word's right end from the 31639's photo;
- the bottom row is spaced differently: Smart Sensor, In-Built Heater and Spiro Wash Technology (words and icons) are the
  31631's moved to where the 31639's photo has them (template matching: -2, +30.5 and +65.5 frame px), and the separators
  stand where the 31639's photo has them;
- ActiveMix (its word and icon traced from the 31639's photo) where the 31631 has Magic Lint Filter;
- 8.5 Kg (across as the 31639's photo, the 31631's type height), and the badge STAINWASH PRO PLUS: the 31631's badge moved
  42 px left (template matching -42.1), its plate run on to the 31639's right edge, PLUS set where the 31639's photo has it.
usage: python3 tex_whirlpool_31639.py <photos dir> <tex dir> [--debug <dir>] [--panel-only]
"""
import copy
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tex_whirlpool_31631 as A  # noqa: E402

S = A.S
T = S.T
WHITE = S.WHITE

L = copy.deepcopy(A.LAYOUT)
P5 = (220, 108, 344, 134)
P5_ALT = (220, 108, 366, 134)                  # the 31639's "P5 Stainwash+", the + included
ACTIVEMIX_TEXT = (1486, 532, 1594, 568)        # ALT windows (the 31639's photo), frame px
ACTIVEMIX_ICON = (1438, 524, 1485, 574)
KG_ALT, KG_REF = (1684, 520, 1814, 572), (1698, 522, 1808, 570)
MOVED = {(225, 536, 252, 569): -2.0, (254, 536, 391, 569): -2.0,          # Smart Sensor
         (560, 528, 588, 575): 30.5, (589, 533, 734, 570): 30.5,          # In-Built Heater
         (897, 526, 951, 576): 65.5, (953, 535, 1181, 570): 65.5}         # Spiro Wash Technology
# the separators: the 31631's (its rule's width and height) and the 31639's (where it stands)
SEPS = [((467, 524, 484, 578), (480, 524, 497, 578)), ((809, 524, 826, 578), (856, 524, 873, 578)),
        ((1256, 524, 1273, 578), (1337, 524, 1354, 578))]

texts = []
for t, w, c in L["texts"]:
    if t == "P5 Stainwash":
        texts.append(("P5 Stainwash+", w, c))
    elif t == "Magic Lint Filter":
        texts.append(("ActiveMix", ACTIVEMIX_TEXT, WHITE))
    else:
        texts.append((t, w, c))
L["texts"] = texts
L["groups"]["prog"] = (L["groups"]["prog"] - {"P5 Stainwash"}) | {"P5 Stainwash+"}
L["groups"]["bottom"] = {"Smart Sensor", "In-Built Heater", "Spiro Wash Technology", "ActiveMix"}
L["icons"] = [i for i in L["icons"] if i[0] != (1349, 534, 1396, 566)]      # the Magic Lint Filter's icon
L["kg"] = ("8.5 Kg", KG_ALT)
dx = -42.0
b = L["badge"]
L["badge"] = {"plate": (b["plate"][0] + dx, b["plate"][1], 2218.0, b["plate"][3]),
              "box": (b["box"][0] + dx, b["box"][1], b["box"][2] + dx, b["box"][3]),
              "word": (b["word"][0] + dx, b["word"][1], b["word"][2] + dx, b["word"][3]),
              "pro": [(ch, (x0 + dx, y0, x1 + dx, y1)) for ch, (x0, y0, x1, y1) in b["pro"]],
              "plus": (2135.0, b["pro"][0][1][1], 2209.0, b["pro"][0][1][3])}
L["leftovers"] = [(735, 6, 2218, 440)]      # the bottom row's separators are drawn from SEPS

CFG = dict(A.CFG)
CFG.update({
    "slug": "whirlpool_31639",
    "photo_slug": "whirlpool_31631",           # the 31631's frame 4 crop, its quad and frame (see above)
    "layout": L,
    # Midnight Grey, as the family's shipped 31671 (0x464d56): the 31639's own renders disagree with each other (the front
    # reads (48, 61, 69), the three-quarters (115-152, 117-156, 120-159)), and the 31671's sits between them
    "body": (70, 77, 86),
})
ALT_CFG = dict(A.CFG)
ALT_CFG.update({
    "slug": "whirlpool_31639",
    "photo": "panel_top.jpg",                   # 8.5_kg_4.jpg cropped at 100, 60
    # the 31631's frame (2232 x 620 at half scale) found on this photo by ECC (correlation 0.89)
    "quad": [[84.2, 59.1], [929.4, 58.2], [935.6, 258.4], [76.5, 259.4]],
    "layout": L,
})


class Panel31639(A.Panel31631):
    def __init__(self, cfg, photos, debug=None):
        super().__init__(cfg, photos, debug)
        self.alt = S.StainPanel(ALT_CFG, photos, None)
        self.alt.canvas = self.canvas            # the ALT icon drawn straight into this print

    def ink_box_sub(self, w, k=4):
        w = tuple(w)
        if w in MOVED:
            x0, y0, x1, y1 = super().ink_box_sub(w, k)
            d = MOVED[w] * self.m[0]
            return (x0 + d, y0, x1 + d, y1)
        if w == P5:
            x0, y0, x1, y1 = super().ink_box_sub(w, k)
            return (x0, y0, self.alt.ink_box_sub(P5_ALT, k)[2], y1)
        if w == ACTIVEMIX_TEXT:
            return self.alt.ink_box_sub(w, k)
        if w == KG_ALT:
            a, r = self.alt.ink_box_sub(w, k), super().ink_box_sub(KG_REF, k)
            return (a[0], r[1], a[2], r[3])
        return super().ink_box_sub(w, k)

    def icon(self, w, colour=None, thr=None):
        d = MOVED.get(tuple(w))
        if d is None:
            return super().icon(w, colour, thr)
        ox = self.ox
        self.ox = ox + d * self.m[0] * self.Sx      # traced where the 31631 has it, drawn where the 31639 has it
        try:
            return super().icon(w, colour, thr)
        finally:
            self.ox = ox

    def separators(self):
        for ref, alt in SEPS:
            x0, y0, x1, y1 = self.win(ref)
            wg = np.clip((self.lum[y0:y1, x0:x1] - 20) / 80, 0, 1)
            rows = wg.sum(1)
            ys = np.where(rows > 0.5 * rows.max())[0]
            tw = float(np.clip(wg.sum() / max(1, len(ys)), 0.8, 1.6))
            px = self.pan[y0:y1, x0:x1].reshape(-1, 3)[wg.reshape(-1) > 0.5]
            col = tuple(float(v) for v in (px[px.mean(1) >= np.percentile(px.mean(1), 70)].mean(0) * 1.15).clip(0, 255))
            ax0, ay0, ax1, ay1 = self.alt.win(alt)
            wa = np.clip((self.alt.lum[ay0:ay1, ax0:ax1] - 20) / 80, 0, 1)
            cols = wa.sum(0)
            cx = ax0 + float((cols * np.arange(len(cols))).sum() / cols.sum()) + 0.5
            box = (cx - tw / 2, y0 + ys.min(), cx + tw / 2, y0 + ys.max() + 1)
            bx0, by0, bx1, by1 = box
            self.shape(lambda d, o, s: d.rectangle([o, o, o + (bx1 - bx0) * s, o + (by1 - by0) * s], fill=255), box, col, pad=1)
            print(f"separator at {cx / self.m[0]:.1f} frame px ({tw:.2f} px wide)")

    def badge(self):
        super().badge()
        self.put_fixed("PLUS", self.L["badge"]["plus"], S.REG, S.PRO_GREY, track=True)

    def draw(self):
        img = super().draw()
        self.alt.icon(ACTIVEMIX_ICON, WHITE)
        self.separators()
        from PIL import Image
        return Image.fromarray(self.canvas.clip(0, 255).astype(np.uint8))


if __name__ == "__main__":
    S.main(CFG, sys.argv[1:], Panel31639)
