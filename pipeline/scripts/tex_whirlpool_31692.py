"""Textures for the Whirlpool Stainwash Pro 8 kg top-load washer, model code 31692 (Grey).
tex_whirlpool_31631.py and tex_whirlpool_31639.py import this file and run it with their own photos and layouts.

usage: python3 tex_whirlpool_31692.py <photos dir> <out dir> [--debug <dir>]
  photos:  whirlpool_31692/ (Whirlpool India's own gallery for 31692):
           panel_top.jpg   the machine from straight above (Whirlpool's image 004, 3072 px), cropped to the control panel:
                           the print seen almost square on, 4.74 px/mm after straightening
           lid_open.jpg    the drum and the Spa Wash impeller from above (image 005)
  writes <out dir>/whirlpool_31692/: panel.jpg, panel_a.jpg, panel_b.jpg, decals.json, side.jpg, drum.jpg, impeller.jpg

The control panel is drawn new by tex_whirlpool_31671.py's drawing code (the same family of prints: words set again in
Avenir Next, fitted to each word's box in Whirlpool's photo, one type size per group; icons traced on the photo and drawn
again as clean strokes; key outlines, the display window, the rules and the LED dashes drawn as shapes; the official
Whirlpool wordmark with its gold ring). This print's own parts are drawn here: the dotted step lines, the solid LED dashes,
the light display window (as every Whirlpool photo of this model shows it), the 6th sense mark (traced whole), the capacity
and the STAINWASH | PRO badge (STAINWASH white in a dark box, PRO in thin grey capitals on white).

Whirlpool's top photo is 4.74 px/mm at the panel, sharper than the 31671's 1.66 px/mm; it is straightened at half that
(2.37 px/mm), the density the 31671 drawing code is tuned for (stroke widths 0.9-1.35 photo px), and its windows are given
here in the full 4.74 px/mm frame. The studio light's fall across the panel (the photo's black glass reads 49 at the left and
85 at the right) is taken out of the ink search (a wide morphological opening of the luminance), not out of the colours.
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cv2  # noqa: E402
import numpy as np  # noqa: E402
from PIL import Image, ImageDraw, ImageFont  # noqa: E402

import tex_whirlpool_31671 as T  # noqa: E402

AV = T.AVENIR
BOLD, BOLDI, DEMI, MED, REG, HEAVY = 0, 1, 2, 5, 7, 8
WHITE = T.WHITE                       # the panel's white print (232: the photo's 255 under the viewer's light)
GREY = (150, 150, 152)                # the dim print (Check Water, Voltage Fluctuation, HR, MIN): 160-175 against 255 in the photo
ICON_GREY = (204, 204, 206)           # their icons: 225 in the photo
ORANGE = (228, 136, 95)               # P5 Stainwash: (251, 150, 104) in the photo, x 232 / 255
GREEN = (136, 204, 121)               # P6 Eco Wash: (149, 224, 133) in the photo
DOT = (146, 146, 148)                 # the dotted step lines: 140-160 in the photo
KEY_ORANGE = (210, 128, 64)           # the heater models' Hot Wash key outline: (222, 138, 71) in the 31631 photo, x 232 / 255 (tex_whirlpool_31631.py, 31639.py)
DISPLAY_COL = (216, 217, 221)         # the display window: (240, 241, 245) in the photo, x 232 / 255
GLASS = (14, 14, 16)                  # the black of the badge's STAINWASH box (the panel's own glass black)
PRO_GREY = (92, 92, 95)

# frame: Whirlpool's image 004 straightened to the print area, 2209 x 613 px over 466 x 129.4 mm (4.74 px/mm)
FRAME = (2209, 613)
LAYOUT = {
    "groups": {
        "prog": {"P1 Daily", "P2 Heavy", "P3 Delicates", "P4 Whites", "P5 Stainwash", "P6 Eco Wash", "P7 Woolens", "P8 Bedsheet",
                 "P9 Rinse + Dry", "P10 Dry Only", "P11 Wash Only", "P12 Aqua Store"},
        "step": {"Soak", "Wash", "Rinse", "Dry"},
        "level": {"Auto", "Low", "Medium", "High", "Max"},
        "title": {"Express Wash", "Water Level"},
        "key": {"Power", "Program", "Start/Pause", "Time Remaining", "Delay"},
        "child": {"Child", "Lock"},
        "dim": {"HR", "MIN"},
        "bottom": {"Smart Sensor", "Spiro Wash Technology", "Magic Lint Filter", "Auto Tub Clean"},
    },
    # (text, window, colour or None for the photo's)
    "texts": [
        ("P1 Daily", (60, 110, 137, 137), None), ("P2 Heavy", (60, 151, 150, 178), None), ("P3 Delicates", (62, 191, 177, 216), None),
        ("P4 Whites", (222, 110, 317, 134), None), ("P5 Stainwash", (222, 151, 346, 175), ORANGE), ("P6 Eco Wash", (226, 190, 343, 215), GREEN),
        ("P7 Woolens", (401, 109, 507, 136), None), ("P8 Bedsheet", (400, 150, 516, 177), None), ("P9 Rinse + Dry", (401, 190, 531, 216), None),
        ("P10 Dry Only", (570, 109, 687, 135), None), ("P11 Wash Only", (571, 150, 703, 176), None), ("P12 Aqua Store", (571, 190, 709, 216), None),
        ("Check\nWater", (839, 73, 895, 111), GREY), ("Voltage\nFluctuation", (937, 74, 1028, 111), GREY),
        ("Soak", (798, 169, 852, 195), None), ("Wash", (889, 169, 947, 195), None), ("Rinse", (982, 169, 1040, 194), None), ("Dry", (1084, 169, 1124, 197), None),
        ("Express Wash", (1183, 60, 1324, 88), None), ("Water Level", (1358, 60, 1479, 84), None),
        ("Auto", (1495, 168, 1538, 192), None), ("Low", (1580, 168, 1619, 191), None), ("Medium", (1648, 168, 1717, 191), None),
        ("High", (1745, 168, 1788, 194), None), ("Max", (1829, 167, 1869, 190), None),
        ("Child", (1197, 208, 1242, 231), None), ("Lock", (1267, 208, 1309, 231), None),
        ("HR", (810, 275, 839, 296), GREY), ("MIN", (1041, 274, 1076, 296), GREY),
        ("Power", (343, 357, 409, 383), None), ("Program", (469, 357, 558, 387), None), ("Start/Pause", (590, 356, 712, 382), None),
        ("Time Remaining", (861, 353, 1019, 382), None), ("Delay", (1224, 344, 1285, 374), None), ("Hard Water\nWash", (1360, 344, 1474, 389), None),
        ("Smart Sensor", (251, 540, 386, 571), None), ("Spiro Wash Technology", (606, 538, 831, 573), None),
        ("Magic Lint Filter", (1040, 538, 1200, 568), None), ("Auto Tub Clean", (1404, 536, 1551, 568), None),
    ],
    # (window, colour or None[, "full"]): icons traced on the photo ("full": the outline on the full-density photo, where
    # the strokes are too thin and dim for the stroke trace: P4's rays, P9's and the Rinse step's drops, the Auto level's bars)
    "icons": [
        ((25, 108, 58, 142), None), ((25, 151, 58, 181), None), ((29, 192, 61, 217), None),
        ((188, 108, 220, 142), None, "full"), ((192, 148, 219, 181), ORANGE), ((196, 185, 225, 217), GREEN),
        ((367, 107, 401, 142), None), ((368, 149, 400, 178), None), ((367, 190, 401, 217), None, "full"),
        ((538, 107, 567, 136), None), ((539, 150, 567, 175), None), ((541, 191, 569, 216), None),
        ((807, 76, 838, 110), ICON_GREY), ((904, 80, 932, 106), ICON_GREY),
        ((811, 131, 839, 155), None), ((904, 130, 931, 155), None), ((995, 129, 1026, 156), None, "full"), ((1089, 129, 1118, 157), None),
        ((1503, 129, 1531, 152), None, "full"), ((1586, 129, 1614, 152), None), ((1670, 129, 1697, 152), None), ((1753, 128, 1781, 152), None),
        ((1836, 128, 1864, 152), None),
        ((1243, 212, 1265, 229), None),
        ((218, 535, 251, 574), None), ((548, 528, 605, 580), None), ((991, 535, 1039, 571), None), ((1359, 526, 1404, 572), None),
    ],
    "solid": {(192, 148, 219, 181), (28, 470, 92, 547)},      # P5's shirt (solid, its stains as holes) and the 6th mark
    "spirals": {(538, 107, 567, 136), (1089, 129, 1118, 157)},  # P10 Dry Only and the Dry step
    # key windows: the key's own outline is found inside, its icon traced white
    "buttons": [(312, 250, 433, 342), (450, 250, 571, 342), (589, 249, 710, 342), (1198, 97, 1310, 181), (1363, 97, 1473, 181),
                (1200, 252, 1308, 335), (1363, 252, 1471, 335)],
    "button_radius": 2.4,     # photo px at the half density (1.0 mm, the photo's corner)
    # dotted lines (x0, y0, x1, y1): small dots at the photo's pitch (3.5 px = 0.74 mm)
    "dotted": [(851, 138, 891, 147), (944, 138, 984, 147), (1037, 137, 1077, 146),
               (1538, 136, 1579, 145), (1622, 136, 1662, 145), (1705, 136, 1745, 144), (1789, 135, 1829, 144),
               (1250, 186, 1257, 212), (1250, 229, 1257, 250)],
    "dot_pitch": 3.5, "dot_r": 0.95,
    "dashes": [(1172, 137, 1184, 147), (1172, 266, 1184, 275), (1509, 293, 1520, 302)],   # the LEDs' solid dashes
    "display": (845, 232, 1033, 338),
    "logo": (1936, 72, 2170, 170),
    "sixth": {"mark": (28, 470, 92, 547), "sense": (27, 548, 94, 566)},
    "kg": ("8.0 Kg", (1668, 523, 1788, 572)),
    # the badge, exact boxes: the white plate, the dark box, STAINWASH, and P, R, O
    "badge": {"plate": (1879, 525.5, 2148, 566), "box": (1882.5, 531, 2071, 562), "word": (1885.5, 535, 2064.5, 558.5),
              "pro": [("P", (2080.75, 536, 2093.75, 556)), ("R", (2102.5, 536, 2116.25, 556)), ("O", (2121.25, 536, 2137.5, 556))]},
    "leftovers": (5, 55, 2204, 600),
}

CFG = {
    "slug": "whirlpool_31692",
    "photo": "panel_top.jpg",
    # the print area in panel_top.jpg (the glass less a 6 mm border, as the model's PanelFace): its corners, found on the
    # glass's edges in image 004 (x 414-444 left, 2665-2690 right, y 219-808) less the border, minus the crop's (280, 100)
    "quad": [[172, 145], [2376, 145], [2382, 708], [162, 708]],
    "rect": (1105, 307),
    "face_mm": (466, 129.4),
    "map": (1105 / FRAME[0], 0, 307 / FRAME[1], 0),
    "layout": LAYOUT,
    "body": (60, 60, 62),               # Grey: the cabinet's colour (0x3c3c3e: front.jpg reads a neutral 58, as the shipped Graphite 31670 reads 55 for 0x363638), so the side decal blends into it
    # the side relief: the Bloomwash family's moulding (the same G band, rounded square and pocket in Whirlpool's 3/4 photos
    # of this model, three_quarter_right.jpg, high_three_quarter.jpg), on this body's 694 mm side (plinth top to seam)
    "side": {**T.SIDE, "h": 694},
    "impeller": {"dish": 150, "holes": (52, 52, 54)},   # lid_open.jpg: the dish 148-197 under the studio light, its holes dark
    "vane_turn": 0.5,                   # the builder's K.vaneTurn: the arcs of holes sit between the vanes and the pads
}


class StainPanel(T.Panel):
    def __init__(self, cfg, photos, debug=None):
        super().__init__(cfg, photos, debug)
        self.L = cfg["layout"]
        # the ink search on a flat background: the studio light's fall taken out of the luminance (not out of the colours)
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61))
        bg = cv2.GaussianBlur(cv2.morphologyEx(self.lum, cv2.MORPH_OPEN, k), (0, 0), 8)
        self.lum = self.lum - bg + 4          # the glass then reads 20-25 (the opening is the lower envelope), under every ink level
        # the photo at its full density too (2x the working one), for the few icons whose thin dim strokes the stroke
        # trace loses (trace_full)
        src = os.path.join(photos, cfg.get("photo_slug", cfg["slug"]), cfg["photo"])
        im = cv2.imread(src).astype(np.float32)[..., ::-1]
        W, H = cfg["rect"]
        M = cv2.getPerspectiveTransform(np.float32(cfg["quad"]), np.float32([[0, 0], [2 * W, 0], [2 * W, 2 * H], [0, 2 * H]]))
        lf = cv2.warpPerspective(im, M, (2 * W, 2 * H), flags=cv2.INTER_CUBIC).mean(2)
        k2 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (121, 121))
        self.lum_full = lf - cv2.GaussianBlur(cv2.morphologyEx(lf, cv2.MORPH_OPEN, k2), (0, 0), 16)

    def F(self, b):
        ax, bx, ay, by = self.m
        x0, y0, x1, y1 = b
        return (ax * x0 + bx, ay * y0 + by, ax * x1 + bx, ay * y1 + by)

    def mark(self, b):
        x0, y0, x1, y1 = self.F(b)
        self.used[max(0, int(y0)):int(math.ceil(y1)), max(0, int(x0)):int(math.ceil(x1))] = True

    def group_of(self, text, w):
        if "\n" in text:
            return None
        if tuple(w) in self.L.get("group_of_window", {}):      # a word in two places at two sizes (the 31631's Dry key title)
            return self.L["group_of_window"][tuple(w)]
        for g, names in self.L["groups"].items():
            if text in names:
                return g
        return None

    def icon(self, w, colour=None, thr=None):
        box = self.ink_box(w, thr)
        self.strokes(box, colour or self.colour(w), fill=True, solid=w in self.L["solid"])
        return box

    def trace_full(self, w, colour, level=0.33, up=4):
        """an icon's ink outline on the full-density photo (4.74 px/mm): enlarged 4x, cut at a third of its ink level and
        smoothed (its thin rays and drops, which the stroke trace at the working density drops), drawn solid"""
        fx, fy = 2 * self.cfg["rect"][0] / FRAME[0], 2 * self.cfg["rect"][1] / FRAME[1]
        x0, y0, x1, y1 = w
        X0, Y0, X1, Y1 = int(x0 * fx) - 2, int(y0 * fy) - 2, int(math.ceil(x1 * fx)) + 2, int(math.ceil(y1 * fy)) + 2
        pa = self.lum_full[Y0:Y1, X0:X1]
        bg = np.median(np.concatenate([pa[0], pa[-1], pa[:, 0], pa[:, -1]]))
        ink = np.clip(pa - bg, 0, None)
        ink[:2] = ink[-2:] = 0
        ink[:, :2] = ink[:, -2:] = 0
        pk = np.percentile(ink[ink > 0.3 * ink.max()], 90)
        u = cv2.resize(ink, None, fx=up, fy=up, interpolation=cv2.INTER_CUBIC)
        m = cv2.GaussianBlur((u > level * pk).astype(np.float32), (0, 0), 0.6 * up) > 0.5
        self.place(m.astype(np.float32), X0 / 2, Y0 / 2, 2 * up, colour or WHITE)
        self.mark(w)

    def button(self, w, key="white", kind="strokes"):
        """a key's rounded outline (white, or the heater key's orange) and its icon traced white inside"""
        wx0, wy0, wx1, wy1 = self.win(w)
        m = self.ink(wx0, wy0, wx1, wy1, thr=60)
        cs, rs = m.sum(0), m.sum(1)
        xs, ys = np.where(cs >= 0.6 * cs.max())[0], np.where(rs >= 0.6 * rs.max())[0]
        box = (wx0 + xs.min(), wy0 + ys.min(), wx0 + xs.max() + 1, wy0 + ys.max() + 1)
        x0, y0, x1, y1 = box
        self.used[wy0:wy1, wx0:wx1] = True        # the whole window: the key's shadow line under it is not print
        R = self.L["button_radius"]
        col = KEY_ORANGE if key == "orange" else WHITE
        self.shape(lambda d, o, s: d.rounded_rectangle([o, o, o + (x1 - x0) * s, o + (y1 - y0) * s], radius=R * s, outline=255, width=int(1.15 * s)), box, col)
        k = self.L.get("button_inset", 3)          # past the key's bevel (a thicker bevel needs more)
        inner = (x0 + k, y0 + k, x1 - k, y1 - k)
        mi = self.ink(*inner)
        ys, xs = np.where(mi)
        ib = (inner[0] + xs.min(), inner[1] + ys.min(), inner[0] + xs.max() + 1, inner[1] + ys.max() + 1)
        self.strokes(ib, WHITE, solid=kind == "solid")
        return box

    def display_window(self, w):
        x0, y0, x1, y1 = self.win(w)
        m = self.lum[y0:y1, x0:x1] > 150
        m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)).astype(bool)
        ys, xs = np.where(m)
        box = (x0 + xs.min(), y0 + ys.min(), x0 + xs.max() + 1, y0 + ys.max() + 1)
        bx0, by0, bx1, by1 = box
        self.shape(lambda d, o, s: d.rounded_rectangle([o, o, o + (bx1 - bx0) * s, o + (by1 - by0) * s], radius=0.8 * s, fill=255), box, DISPLAY_COL)
        self.used[y0:y1, x0:x1] = True

    def dotted(self, b):
        """a dotted rule: dots at the photo's pitch along the window's long axis, through the ink's centre line"""
        x0, y0, x1, y1 = self.F(b)
        fx = self.m[0]
        pitch, r = self.L["dot_pitch"] * fx, self.L["dot_r"] * fx
        X0, Y0, X1, Y1 = int(x0), int(y0), int(math.ceil(x1)), int(math.ceil(y1))
        L = np.clip(self.lum[Y0:Y1, X0:X1] - 25, 0, None)
        horiz = (x1 - x0) > (y1 - y0)
        if horiz:
            prof = L.sum(1)
            c = Y0 + (prof * (np.arange(len(prof)) + 0.5)).sum() / max(prof.sum(), 1e-3)
            n = int((x1 - x0 - 2 * r) / pitch) + 1
            pts = [(x0 + r + (x1 - x0 - 2 * r - (n - 1) * pitch) / 2 + i * pitch, c) for i in range(n)]
        else:
            prof = L.sum(0)
            c = X0 + (prof * (np.arange(len(prof)) + 0.5)).sum() / max(prof.sum(), 1e-3)
            n = int((y1 - y0 - 2 * r) / pitch) + 1
            pts = [(c, y0 + r + (y1 - y0 - 2 * r - (n - 1) * pitch) / 2 + i * pitch) for i in range(n)]
        self.vec((x0 - 1, y0 - 1, x1 + 1, y1 + 1), DOT, lambda p: [p.disc(x, y, r) for x, y in pts])
        self.mark(b)

    def dash(self, b):
        x0, y0, x1, y1 = self.F(b)
        m = self.lum[int(y0):int(math.ceil(y1)), int(x0):int(math.ceil(x1))]
        ys, xs = np.where(m > 0.5 * m.max())
        box = (int(x0) + xs.min(), int(y0) + ys.min(), int(x0) + xs.max() + 1, int(y0) + ys.max() + 1)
        bx0, by0, bx1, by1 = box
        self.shape(lambda d, o, s: d.rounded_rectangle([o, o, o + (bx1 - bx0) * s, o + (by1 - by0) * s], radius=0.3 * s, fill=255), box, WHITE, pad=1)
        self.mark(b)

    def put_fixed(self, text, b, face, colour, track=False, font=AV):
        """text fitted to an exact box (frame px); with track, letter spacing fills the box's width (never stretched)"""
        box = self.F(b)
        self.mark(b)
        if not track:
            a = self.render(text, face, font)
        else:
            px = 200
            f = ImageFont.truetype(font, px, index=face)
            alph = [self.render(ch, face, font, px) for ch in text]
            hh = max(x.shape[0] for x in alph)
            ws = [x.shape[1] for x in alph]
            bw, bh = box[2] - box[0], box[3] - box[1]
            gap = max(0.0, (bw / bh * hh - sum(ws)) / (len(text) - 1))
            W = int(math.ceil(sum(ws) + gap * (len(text) - 1))) + 2
            a = np.zeros((hh, W), np.float32)
            x = 0.0
            for ch, al in zip(text, alph):
                xi = int(round(x))
                a[hh - al.shape[0]:, xi:xi + al.shape[1]] = np.maximum(a[hh - al.shape[0]:, xi:xi + al.shape[1]], al)
                x += al.shape[1] + gap
            del f
        al, tx, ty = self.fit(a, box)
        self.put(al, colour, tx, ty)

    def badge(self):
        B = self.L["badge"]
        def rect(b, col, r):
            x0, y0, x1, y1 = self.F(b)
            self.shape(lambda d, o, s: d.rounded_rectangle([o, o, o + (x1 - x0) * s, o + (y1 - y0) * s], radius=r * s, fill=255), (x0, y0, x1, y1), col, pad=1)
            self.mark(b)
        rect(B["plate"], WHITE, 0.6)
        rect(B["box"], GLASS, 0.3)
        self.put_fixed("STAINWASH", B["word"], HEAVY, WHITE, track=True)
        for ch, b in B["pro"]:
            self.put_fixed(ch, b, REG, PRO_GREY)

    def words(self, items):
        super().words(items)

    def draw(self):
        L = self.L
        self.display_window(L["display"])
        for b in L["dotted"]:
            self.dotted(b)
        for b in L["dashes"]:
            self.dash(b)
        self.words([(t, w, BOLD, c) for t, w, c in L["texts"]])
        kg, kb = L["kg"]
        self.words([(kg, kb, MED, WHITE)])
        for w, c, *thr in L["icons"]:
            if w in L["spirals"]:
                self.spiral(self.ink_box(w), c or self.colour(w))
            elif thr and thr[0] == "full":
                self.trace_full(w, c)
            else:
                self.icon(w, c)
        for b in L["buttons"]:
            if len(b) == 2:
                self.button(*b)        # (window, "orange")
            else:
                self.button(b)
        self.logo(L["logo"], os.path.join(T.SITE, "pipeline/sources/logos/whirlpool.svg"))
        self.icon(L["sixth"]["mark"], WHITE)
        self.word("sense", L["sixth"]["sense"], face=BOLD, colour=WHITE)
        self.badge()
        self.leftovers(L["leftovers"])
        return Image.fromarray(self.canvas.clip(0, 255).astype(np.uint8))

    def debug_overlay(self, out):
        k = 3
        big = cv2.resize(self.pan, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC).clip(0, 255).astype(np.uint8).copy()
        def rect(w, c):
            x0, y0, x1, y1 = self.F(w)
            cv2.rectangle(big, (int(x0 * k), int(y0 * k)), (int(x1 * k), int(y1 * k)), c, 1)
        for _, w, _ in self.L["texts"]: rect(w, (0, 200, 255))
        for w, *_ in self.L["icons"]: rect(w, (255, 80, 80))
        for w in self.L["buttons"]: rect(w[0] if len(w) == 2 else w, (80, 255, 80))
        for w in self.L["dotted"] + self.L["dashes"]: rect(w, (255, 255, 0))
        Image.fromarray(big).save(out)


def drum(out, rng):
    """The stainless drum (lid_open.jpg): plain bright steel, brushed round the drum, with a raised vertical rib (a long
    rounded slot shape) in each of the eight tiles round it, as the photo shows round the drum's wall"""
    N = 512
    base = np.full((N, N), 172.0, np.float32)
    base += cv2.GaussianBlur(rng.normal(0, 12, (N, N)).astype(np.float32), (0, 0), sigmaX=14, sigmaY=0.6)
    Y, X = np.mgrid[0:N, 0:N].astype(np.float32)
    # one rib per tile: 6 mm wide, 90 mm long on the 155 mm tile (3.3 px/mm), its ends round
    w, l = 6 * N / 155 / 2, 90 * N / 155 / 2
    dx = np.abs(X - N / 2)
    dy = np.clip(np.abs(Y - N / 2) - (l - w), 0, None)
    d = np.hypot(dx, dy)
    hgt = np.clip(1 - d / w, 0, 1) ** 0.6 * 4
    hgt = cv2.GaussianBlur(hgt, (0, 0), 1.5)
    gy, gx = np.gradient(hgt)
    v = (base * (1 + 0.12 * (-gx * 0.8 + gy * 0.5))).clip(0, 255)
    img = np.dstack([v * 0.985, v, v * 1.015])
    Image.fromarray(img.clip(0, 255).astype(np.uint8)).save(os.path.join(out, "drum.jpg"), quality=86, optimize=True)
    print("wrote drum.jpg")


def impeller(out, cols, vane_turn):
    """The Spa Wash dish (lid_open.jpg): light grey with faint ripples round the centre, and six short arcs of small holes in
    two rows, one arc halfway between each vane and the next scrub pad. The vanes, the pads and the hub are modelled.
    UVs map the dish's plan straight onto this square (the dish's rim at the square's edge)."""
    N = 1024
    img = np.full((N, N, 3), float(cols["dish"]), np.float32)
    Y, X = np.mgrid[0:N, 0:N]
    r = np.hypot(X - N / 2, Y - N / 2) / (N / 2)
    img *= (1 - 0.06 * r + 0.025 * np.sin(r * 48) * np.clip(1 - r / 0.6, 0, 1))[..., None]
    pil = Image.fromarray(img.clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(pil)
    rad = 3.6
    for k in range(6):
        c = vane_turn + math.pi / 6 + k * math.pi / 3
        for ring in (0.70, 0.765):
            n = 8 if ring < 0.73 else 9
            span = math.radians(34)
            for i in range(n):
                a = c - span / 2 + span * i / (n - 1)
                x, y = N / 2 + math.cos(a) * ring * N / 2, N / 2 + math.sin(a) * ring * N / 2
                d.ellipse([x - rad, y - rad, x + rad, y + rad], fill=cols["holes"])
    pil.save(os.path.join(out, "impeller.jpg"), quality=88, optimize=True)
    print("wrote impeller.jpg")


def halves(cfg, photos, out, cls=StainPanel):
    """the panel drawn again at 12 px/mm and cut in two (as tex_whirlpool_31671.panel_halves, with this print's drawing)"""
    keep = T.PX_MM
    T.PX_MM = T.HI_PX_MM
    try:
        img = cls(cfg, photos, None).draw()
    finally:
        T.PX_MM = keep
    a = np.asarray(img).astype(np.float32).max(2)
    W = a.shape[1]
    lo, hi = W - T.TEX_MAX + 16, T.TEX_MAX - 16
    ink = np.convolve((a > 40).sum(0).astype(np.float32), np.ones(25), "same")
    cut = int(lo + np.argmin(ink[lo:hi]))
    rects = {}
    for key, (name, x0, x1) in {"panelA": ("panel_a.jpg", 0, cut), "panelB": ("panel_b.jpg", cut, W)}.items():
        img.crop((x0, 0, x1, img.height)).save(os.path.join(out, name), quality=92, subsampling=0, optimize=True)
        rects[key] = {"file": name, "rect": [x0 / W, 0, x1 / W, 1]}
    with open(os.path.join(out, "decals.json"), "w") as f:
        json.dump(rects, f, indent=1)
    print("wrote panel_a.jpg, panel_b.jpg", img.size, "cut at", cut, "px; ink there", float(ink[cut]))


def main(cfg, argv, cls=StainPanel):
    args = list(argv)
    debug = None
    if "--debug" in args:
        debug = args[args.index("--debug") + 1]
        del args[args.index("--debug"):args.index("--debug") + 2]
        os.makedirs(debug, exist_ok=True)
    photos, outroot = args[:2]
    out = os.path.join(outroot, cfg["slug"])
    os.makedirs(out, exist_ok=True)
    rng = np.random.default_rng(31692)
    p = cls(cfg, photos, debug)
    img = p.draw()
    img.save(os.path.join(out, "panel.jpg"), quality=90, optimize=True)
    print("wrote panel.jpg", img.size)
    if debug:
        p.debug_overlay(os.path.join(debug, "windows.png"))
        ph = Image.fromarray(cv2.resize(p.pan, img.size, interpolation=cv2.INTER_CUBIC).clip(0, 255).astype(np.uint8))
        both = Image.new("RGB", (img.width, img.height * 2))
        both.paste(ph, (0, 0)); both.paste(img, (0, img.height))
        both.save(os.path.join(debug, "panel_vs_photo.jpg"), quality=85)
    T.side(cfg, out, rng)
    drum(out, rng)
    impeller(out, cfg["impeller"], cfg["vane_turn"])
    if "--panel-only" not in argv:
        halves(cfg, photos, out, cls)


if __name__ == "__main__":
    main(CFG, sys.argv[1:])
