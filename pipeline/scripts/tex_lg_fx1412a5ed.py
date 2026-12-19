"""Textures for the LG FX1412A5ED 12 kg front-load washer with ezDispense (Essence Graphite), from LG's own photos of this
model and its owner's manual.

usage: python3 tex_lg_fx1412a5ed.py <photos dir> <logos dir> <out dir> [--compare <dir>]
  photos: lg_fx1412a5ed/  front.jpg (LG gallery 1, straight on, 2010 x 1334; the drawer reads "12kg"),
          open.jpg (gallery 3, door open, straight on), DZ-10.jpg / DZ-11.jpg (left / right side), DZ-12.jpg (rear),
          manual_p23_panel.png (the control-panel drawing of LG's owner's manual MFL72036426, p.23, 1000 dpi)
  writes <out dir>/lg_fx1412a5ed/
  (the BEE label is cut and redrawn separately: tex_bee_label.py / tex_bee_redraw.py, bee_redraw/lg_fx1412a5ed.json)

Frame of front.jpg (about +-1 mm): the cabinet's sides x 649.5 and 1361.5 (712 px for 600 mm: 1.1867 px/mm), the feet
stand on y 1169 and the top edge is y 166.5 (1.1794 px/mm up). Read off it: the glass control strip's lower seam at y 284
-> 750.4 mm above the floor; the drawer face runs from the left edge to the seam at x 904 -> 214.6 mm.

The panel's print is the manual's own drawing: its p.23 "Control Panel" picture is the panel at scale (one affine maps it
onto the photo to within 1.5 px: the programme names, the display's words, icons and numbers, the power and start marks
all land on the photo's), so it is taken as the print, cleaned of the manual's callout lines, dots, dotted boxes and the
dial's circles (the knob is geometry), fitted to the photo by ECC, and drawn at 10.5 px/mm. Lit / unlit / printed parts
take the brightness the photo shows them at (the display shows "39", 40 degrees, 1200 rpm, TurboWash, ezDispense 1 and
2). Marks the drawing leaves out (Smart Diagnosis, ThinQ, the Inverter Direct Drive and 10-year marks, the dial's lamp)
are redrawn on the photo's boxes.
"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

Image.MAX_IMAGE_PIXELS = None
PHOTOS, LOGOS, OUT = sys.argv[1:4]
COMPARE = sys.argv[5] if len(sys.argv) > 5 and sys.argv[4] == "--compare" else None
SRC = os.path.join(PHOTOS, "lg_fx1412a5ed")
DEST = os.path.join(OUT, "lg_fx1412a5ed")
os.makedirs(DEST, exist_ok=True)
if COMPARE:
    os.makedirs(COMPARE, exist_ok=True)
AVENIR = "/System/Library/Fonts/Avenir Next.ttc"
COND = "/System/Library/Fonts/Avenir Next Condensed.ttc"
SUP = "/System/Library/Fonts/Supplemental/"
ARIAL_B = SUP + "Arial Bold.ttf"

S = 10.5                              # px per mm on the strip and the drawer face
PX0, PSX = 649.5, 712 / 600           # front.jpg: the cabinet's left edge, px per mm across
FLOOR, PSY = 1169.0, 1.1794           # front.jpg: the floor row, px per mm up
W = 600.0
STRIP_BOT, STRIP_TOP = 750.4, 850.0
STRIP_H = STRIP_TOP - STRIP_BOT
DRAWER_W = 214.6
PANEL_W = W - DRAWER_W

# Colours. The photo's glass strip reads 18-22 on the panel and 30-34 on the drawer face (its gloss), the front plate
# 46-50, the programme names 170-200 (blurred), the lit display 240+. Textures render a little brighter than the photo.
STRIP_RGB = (15, 15, 17)
DRAWER_RGB = (19, 19, 21)
PROG = (204, 204, 208)
DASH = (150, 150, 155)
LIT = (236, 240, 255)
MED = (176, 178, 184)
DIM = (62, 63, 68)

PHOTO = Image.open(os.path.join(SRC, "front.jpg")).convert("RGB")
PA = np.asarray(PHOTO).astype(np.float32)
PV = PA.mean(2)


def save(img, name, q=90):
    p = os.path.join(DEST, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size)


def mm_x(px):
    return (px - PX0) / PSX


def mm_y(py):
    return (FLOOR - py) / PSY


def ink_box(win, V=PV, k=8, dark=False, frac=0.5):
    x0, y0, x1, y1 = win
    sub = V[y0:y1, x0:x1]
    up = cv2.resize(sub, ((x1 - x0) * k, (y1 - y0) * k), interpolation=cv2.INTER_CUBIC)
    border = np.concatenate([sub[0], sub[-1], sub[:, 0], sub[:, -1]])
    bg = np.median(border)
    m = up < bg - frac * (bg - up.min()) if dark else up > bg + frac * (up.max() - bg)
    ys, xs = np.where(m)
    return (x0 + xs.min() / k, y0 + ys.min() / k, x0 + (xs.max() + 1) / k, y0 + (ys.max() + 1) / k)


def text_layer(text, font, aspect=None, index=0):
    f = ImageFont.truetype(font, 200, index=index)
    bb = f.getbbox(text)
    im = Image.new("L", (bb[2] - bb[0] + 20, bb[3] - bb[1] + 20), 0)
    ImageDraw.Draw(im).text((10 - bb[0], 10 - bb[1]), text, font=f, fill=255)
    a = np.asarray(im)
    ys, xs = np.where(a > 40)
    return Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1])


def set_text(canvas, text, font, box, colour, index=0):
    x0, y0, x1, y1 = box
    w, h = max(1, round(x1 - x0)), max(1, round(y1 - y0))
    lay = text_layer(text, font, w / h, index).resize((w, h), Image.LANCZOS)
    canvas.paste(Image.new("RGB", lay.size, colour), (round(x0), round(y0)), lay)


def set_nat(canvas, text, font, box, colour, index=0, align="l"):
    """Set `text` at its own width: its ink height fills the box's height, aligned left / centre / right in the box."""
    x0, y0, x1, y1 = box
    h = max(1, round(y1 - y0))
    lay = text_layer(text, font, None, index)
    w = max(1, round(lay.width * h / lay.height))
    lay = lay.resize((w, h), Image.LANCZOS)
    x = x0 if align == "l" else (x1 - w if align == "r" else (x0 + x1 - w) / 2)
    canvas.paste(Image.new("RGB", lay.size, colour), (round(x), round(y0)), lay)
    return x, x + w


def paste_alpha_box(img, a, box, colour):
    x0, y0, x1, y1 = box
    w, h = max(2, round(x1 - x0)), max(2, round(y1 - y0))
    al = Image.fromarray(a).resize((w, h), Image.LANCZOS)
    img.paste(Image.new("RGB", (w, h), colour), (round(x0), round(y0)), al)


# ── the manual's drawing as the print ───────────────────────────────────────────────────────────────────────────────
MANUAL = os.path.join(SRC, "manual_p23_panel.png")
MK = 4871 / 2576                      # the boxes below were read on a 2576 px wide view of the drawing
DISP_X = 1390                         # left of this (view px) the dial's names and the power / start marks; right the display
# what each part of the display is on the photo: (box in view px, class); a box's own rule picks lit parts inside it
DISPLAY_BOXES = [
    ((1428, 188, 1738, 230), "dim"),        # the top row of icons (unlit)
    ((1460, 248, 1705, 365), "digits"),     # 18:88 -> "39" lit in the last two places
    ((1428, 383, 1540, 428), "dim"),        # the first two marks under the digits (unlit)
    ((1540, 383, 1738, 428), "med"),        # the three wash marks under the digits
    ((1428, 445, 1748, 552), "ez"),         # ezDispense 1 and 2: tanks, marks, lamps (the lower two of each lit)
    ((1810, 192, 1875, 420), "temp"),       # 95 60 40 30 20: 40 lit
    ((1955, 192, 2035, 420), "spin"),       # 1400 ... 400: 1200 lit
    ((2088, 188, 2250, 545), "keys"),       # TurboWash, Pre Wash, Rinse and their lamps (TurboWash's lit)
    ((2262, 188, 2433, 545), "keys"),       # Intensive, Delay End, Remote Start
    ((1795, 462, 2040, 512), "med"),        # Temp. | Spin
    ((2285, 110, 2442, 142), "med"),        # *Hold 3 seconds
    ((1490, 572, 1685, 612), "med"),        # the child-lock bracket under ezDispense
]
LIT_PICK = {"temp": (305, 12), "spin": (257, 12)}            # the lit row's centre (view y) and half-height
LIT_DOT = (2168, 200)                                        # TurboWash's lamp (view px)
DISPLAY_RECT = (1397, 148, 2455, 570)                        # the display glass's outline in the drawing (view px)


def manual_layers():
    """The drawing's ink split into print classes, in its own pixels: {class: uint8 alpha}."""
    L = np.asarray(Image.open(MANUAL).convert("L"))
    ink = (L < 128).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(ink, 8)
    cls = np.zeros(n, object)
    v = lambda b: [round(c * MK) for c in b]
    dboxes = [(v(b), c) for b, c in DISPLAY_BOXES]
    dx = DISP_X * MK
    for i in range(1, n):
        x, y, w, h, a = st[i]
        cx, cy = x + w / 2, y + h / 2
        if w > 560 or h > 250:
            continue                                             # frames, callout lines, the dial's circles
        if min(w, h) >= 30 and max(w, h) <= 1.3 * min(w, h) and a > 0.6 * w * h:
            continue                                             # the callouts' big dots
        if cx < dx:
            cls[i] = "dash" if (h <= 8 and w > 40) else "prog"
            continue
        box = next((c for b, c in dboxes if b[0] <= cx <= b[2] and b[1] <= cy <= b[3]), None)
        if box is None:
            continue
        if h <= 8 and w > 150:
            continue                                             # the callout groups' solid rules
        if box == "digits" and w > 300:
            continue                                             # the drawing's frame round the digits
        if a < 100 and max(w, h) <= 14 and min(w, h) <= 7 and max(w, h) >= 1.6 * min(w, h):
            vx, vy = cx / MK, cy / MK
            # all but the hyphen of *Wi-Fi and the dot of Light's i: dashes of the dotted boxes
            if not (2320 <= vx <= 2385 and 515 <= vy <= 540) and not (2105 <= vx <= 2230 and 258 <= vy <= 288):
                continue
        if a < 150 and 2070 <= cx / MK <= 2262 and (abs(cx / MK - 2083) < 7 or abs(cy / MK - 437) < 5):
            continue                                             # a corner of the dotted box round *ezDispense Nozzle Clean
        cls[i] = box
    out = {k: np.zeros(L.shape, np.uint8) for k in ("prog", "dash", "lit", "med", "dim")}
    # the digits: each place's segments; "3" in the third place, "9" in the fourth
    dig = [i for i in range(1, n) if cls[i] == "digits"]
    xs = sorted(set(st[i][0] + st[i][2] / 2 for i in dig))
    db = v((1460, 248, 1705, 365))
    places = [(db[0] + (db[2] - db[0]) * k / 4.6) for k in range(5)]
    for i in dig:
        x, y, w, h, a = st[i]
        cx, cy = x + w / 2, y + h / 2
        fx, fy = (cx - db[0]) / (db[2] - db[0]), (cy - db[1]) / (db[3] - db[1])
        # places (the drawing's 18:88, measured across the digits' box): 0 the "1" (one column at 0.07), 1 the first "8"
        # (columns 0.15 / 0.33, centre 0.24), the colon at 0.41, 2 (0.49 / 0.67, centre 0.58), 3 (0.75 / 0.93, centre 0.84)
        place = 0 if fx < 0.11 else 1 if fx < 0.38 else (None if fx < 0.45 else 2 if fx < 0.71 else 3)
        seg = None
        if place is not None:
            mid = {0: 0.0, 1: 0.243, 2: 0.582, 3: 0.842}[place]
            if w > h * 1.5:
                seg = "a" if fy < 0.3 else "g" if fy < 0.7 else "d"
            else:
                seg = ("f" if fx < mid else "b") if fy < 0.5 else ("e" if fx < mid else "c")
        lit = (place == 2 and seg in set("abgcd")) or (place == 3 and seg in set("abcdfg"))
        if os.environ.get("DEBUG_DIGITS"):
            print("digit", place, seg, lit, round(fx, 3), round(fy, 3), w, h)
        cls[i] = "lit" if lit else "dim"
    for i in range(1, n):
        c = cls[i]
        if not c:
            continue
        x, y, w, h, a = st[i]
        cx, cy = (x + w / 2) / MK, (y + h / 2) / MK               # view px
        if c in ("temp", "spin"):
            yc, hh = LIT_PICK[c]
            c = "lit" if abs(cy - yc) < hh else "dim"
        elif c == "ez":
            dot = min(w, h) >= 15 and max(w, h) <= 1.3 * min(w, h) and w < 30 and a > 0.65 * w * h
            c = ("dim" if cy < 480 else "lit") if dot else "med"
        elif c == "keys":
            dot = min(w, h) >= 15 and max(w, h) <= 1.3 * min(w, h) and w < 30 and a > 0.65 * w * h
            c = ("lit" if abs(cx - LIT_DOT[0]) < 8 and abs(cy - LIT_DOT[1]) < 8 else "dim") if dot else "med"
        sel = lab[y:y + h, x:x + w] == i
        out[c][y:y + h, x:x + w][sel] = 255
    return out, L.shape


def fit_manual(layers):
    """The affine from the photo's pixels to the drawing's, fitted by ECC on the strip (start: the display glass's outline
    in both, 0.096 photo px per drawing px)."""
    # start: drawing px -> photo px
    a = np.float32([[0.096048, 0, 1146.8 - 2636.9 * 0.096048], [0, 0.095752, 182.7 - 279.4 * 0.095752]])
    G = cv2.invertAffineTransform(a)                              # photo -> drawing
    ink = np.maximum.reduce([layers[k] for k in layers]).astype(np.float32)
    ink = cv2.GaussianBlur(ink, (0, 0), 8)
    x0, y0, x1, y1 = 905, 170, 1350, 282
    I = cv2.warpAffine(ink, G, (PV.shape[1], PV.shape[0]), flags=cv2.INTER_AREA + cv2.WARP_INVERSE_MAP)
    T = PV.copy()
    mask = np.zeros(PV.shape, np.uint8)
    mask[y0:y1, x0:x1] = 255
    cv2.circle(mask, (1010, 218), 46, 0, -1)                     # the knob
    mask[180:282, 1145:1205] = 0                                  # the lit digits and ezDispense lamps (lit in the photo only)
    Wm = np.eye(2, 3, dtype=np.float32)
    cc, Wm = cv2.findTransformECC(T.astype(np.float32), I, Wm, cv2.MOTION_AFFINE,
                                  (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6), mask, 5)
    # drawing px for photo x: G(Wm x)
    M3 = lambda m: np.vstack([m, [0, 0, 1]])
    P2M = (M3(G) @ M3(Wm))[:2]
    print("manual fit: ECC", round(float(cc), 4), "warp", np.round(Wm, 4).tolist())
    return P2M


def panel_strip():
    layers, shape = manual_layers()
    P2M = fit_manual(layers)
    wpx, hpx = round(PANEL_W * S), round(STRIP_H * S)
    # texture px -> photo px -> drawing px
    T2P = np.float64([[PSX / S, 0, PX0 + DRAWER_W * PSX], [0, PSY / S, FLOOR - STRIP_TOP * PSY]])
    M3 = lambda m: np.vstack([m, [0, 0, 1]])
    T2M = (M3(P2M) @ M3(T2P))[:2].astype(np.float32)
    img = Image.new("RGB", (wpx, hpx), STRIP_RGB)
    d = ImageDraw.Draw(img, "RGBA")
    X = lambda px: (mm_x(px) - DRAWER_W) * S
    Y = lambda py: (STRIP_TOP - mm_y(py)) * S
    # the display glass: a faint rounded outline where the drawing has it
    r = np.float64([[DISPLAY_RECT[0] * MK, DISPLAY_RECT[1] * MK, 1], [DISPLAY_RECT[2] * MK, DISPLAY_RECT[3] * MK, 1]])
    M2T = cv2.invertAffineTransform(T2M)
    (ax, ay), (bx, by) = (M2T @ r.T).T
    d.rounded_rectangle([ax, ay, bx, by], radius=3.0 * S, outline=(40, 41, 46), width=max(1, round(0.35 * S)))
    for k, col in [("dash", DASH), ("prog", PROG), ("dim", DIM), ("med", MED), ("lit", LIT)]:
        lay = cv2.GaussianBlur(layers[k].astype(np.float32), (0, 0), 0.6)
        al = cv2.warpAffine(lay, T2M, (wpx, hpx), flags=cv2.INTER_LINEAR + cv2.WARP_INVERSE_MAP)
        img.paste(Image.new("RGB", (wpx, hpx), col), (0, 0), Image.fromarray(al.clip(0, 255).astype(np.uint8)))
    d = ImageDraw.Draw(img, "RGBA")
    # the dial's lamp, lit next to TurboWash 39 (photo: a short bright bar at 1037.9-1042.9, 191.4-197.9)
    d.line([(X(1038.4), Y(192.0)), (X(1042.4), Y(197.2))], fill=LIT, width=round(1.4 * S))
    # Smart Diagnosis: its mark redrawn (a ring with a +, a phone over its right side) and its two words (photo 912-924, 258-276)
    icon = Image.new("L", (400, 330), 0)
    di = ImageDraw.Draw(icon)
    di.ellipse((20, 40, 250, 270), outline=255, width=20)
    di.rectangle((115, 85, 155, 225), fill=255)
    di.rectangle((65, 135, 205, 175), fill=255)
    di.rounded_rectangle((200, 30, 370, 300), radius=26, fill=0)
    di.rounded_rectangle((210, 40, 360, 290), radius=22, outline=255, width=20)
    di.rectangle((270, 255, 300, 268), fill=255)
    ia = np.asarray(icon)
    ys, xs = np.where(ia > 0)
    ia = ia[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    paste_alpha_box(img, ia, (X(912.5), Y(258.0), X(923.5), Y(267.0)), MED)
    set_nat(img, "Smart", COND, (X(910.0), Y(268.6), X(926.0), Y(270.9)), MED, 5, "c")
    set_nat(img, "Diagnosis™", COND, (X(909.0), Y(271.6), X(927.0), Y(273.9)), MED, 5, "c")
    # ThinQ (photo 1262.3-1279.5, 268.7-274.9)
    b = ink_box((1259, 266, 1283, 277), frac=0.45)
    set_text(img, "ThinQ", AVENIR, (X(b[0]), Y(b[1]), X(b[2]), Y(b[3])), PROG, 5)
    # the Inverter Direct Drive mark and LG's 10-year mark (photo 1290-1318 and 1319-1335, 265-278)
    for text, yc, hmm in [("INVERTER", 268.0, 1.1), ("DIRECT DRIVE", 272.0, 2.4), ("MOTOR", 275.8, 1.0)]:
        hp = hmm * PSY / 2
        set_nat(img, text, AVENIR, (X(1291.0), Y(yc - hp), X(1317.0), Y(yc + hp)), MED, 5, "c")
    d.line([(X(1318.6), Y(265.5)), (X(1318.6), Y(278.0))], fill=MED, width=max(1, round(0.3 * S)))
    b = ink_box((1320, 264, 1325, 279), frac=0.4)
    set_text(img, "1", ARIAL_B, (X(b[0]), Y(b[1]), X(b[2]), Y(b[3])), PROG)
    b = ink_box((1324, 264, 1336, 279), frac=0.4)
    cx_, cy_ = X((b[0] + b[2]) / 2), Y((b[1] + b[3]) / 2)
    rx, ry = (X(b[2]) - X(b[0])) / 2, (Y(b[3]) - Y(b[1])) / 2
    d.ellipse([cx_ - rx, cy_ - ry, cx_ + rx, cy_ + ry], outline=PROG, width=max(2, round(1.0 * S)))
    d.ellipse([cx_ - rx * 0.32, cy_ - ry * 0.32, cx_ + rx * 0.32, cy_ + ry * 0.32], fill=PROG)
    # the dial's dark ring (the knob's well, 71 mm across in the photo) is geometry; the knob is geometry
    a = np.asarray(img).astype(np.int16)
    g = np.array(STRIP_RGB, np.int16)
    a[np.abs(a - g).max(2) <= 2] = g
    img = Image.fromarray(a.astype(np.uint8))
    save(img, "panel.jpg", 84)
    return img


def drawer_face():
    """The drawer's glass face: LG's mark and 12kg; the handle recess is geometry."""
    wpx, hpx = round(DRAWER_W * S), round(STRIP_H * S)
    img = Image.new("RGB", (wpx, hpx), DRAWER_RGB)
    X = lambda px: mm_x(px) * S
    Y = lambda py: (STRIP_TOP - mm_y(py)) * S
    lg = Image.open(os.path.join(LOGOS, "lg.png")).convert("RGBA")
    a = np.asarray(lg)
    ys, xs = np.where(a[..., 3] > 20)
    lg = lg.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    b = ink_box((676, 174, 733, 203), frac=0.4)                   # the LG mark in front.jpg
    w, h = round(X(b[2]) - X(b[0])), round(Y(b[3]) - Y(b[1]))
    c = np.asarray(lg).astype(float)
    A = c[..., 3] / 255.0
    ys, xs = np.where((c[..., 0] > 110) & (c[..., 1] < 90) & (A > 0.5))
    dcx, dcy, dr = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2, (xs.max() - xs.min() + ys.max() - ys.min()) / 4
    yy, xx = np.mgrid[0:c.shape[0], 0:c.shape[1]]
    rr = np.hypot(xx - dcx, yy - dcy)
    inside = np.clip(dr + 0.5 - rr, 0, 1)
    rim = np.clip(rr - (dr * 0.89 - 0.5), 0, 1) * inside
    face = (c[..., 1] / 255.0) * A * inside
    ink = np.maximum.reduce([A * (1 - inside) * 0.95, face * 0.95, rim * 0.85, inside * 0.30])
    al = Image.fromarray((ink * 255).round().astype(np.uint8)).resize((w, h), Image.LANCZOS)
    img.paste(Image.new("RGB", (w, h), (196, 198, 202)), (round(X(b[0])), round(Y(b[1]))), al)
    print("drawer LG mark mm", [round(mm_x(b[0]), 1), round(mm_y(b[3]), 1), round(mm_x(b[2]), 1), round(mm_y(b[1]), 1)])
    b = ink_box((841, 219, 868, 235), frac=0.45)                  # 12kg
    set_text(img, "12kg", AVENIR, (X(b[0]), Y(b[1]), X(b[2]), Y(b[3])), (196, 196, 201), 5)
    print("drawer 12kg mm", [round(mm_x(b[0]), 1), round(mm_y(b[3]), 1), round(mm_x(b[2]), 1), round(mm_y(b[1]), 1)])
    save(img, "drawer.jpg", 88)


def compare_strip(panel):
    x0, x1 = PX0 + DRAWER_W * PSX, PX0 + W * PSX
    y0, y1 = FLOOR - STRIP_TOP * PSY, FLOOR - STRIP_BOT * PSY
    ref = PHOTO.transform(panel.size, Image.EXTENT, (x0, y0, x1, y1), Image.BICUBIC)
    o = Image.new("RGB", (panel.width, panel.height * 2 + 6), "white")
    o.paste(ref, (0, 0))
    o.paste(panel, (0, panel.height + 6))
    o.save(os.path.join(COMPARE, "strip_compare.png"))


def knob_top():
    """Spun brushed-aluminium top of the dial: concentric rings and a soft cross of light (front.jpg)."""
    n = 512
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    cx = cy = n / 2
    r = np.hypot(xx - cx, yy - cy) / (n / 2)
    th = np.arctan2(yy - cy, xx - cx)
    v = 150 + 70 * (np.cos(th * 2) ** 2) ** 3 * np.clip(r * 1.2, 0, 1) - 20 * r
    v += 7 * np.sin(r * 160) + 4 * np.sin(r * 61)
    v += 30 * np.exp(-((r - 0.96) / 0.035) ** 2)
    v = np.clip(v, 0, 255) * 0.92
    img = np.stack([v, v + 1, v + 4], axis=2).clip(0, 255).astype(np.uint8)
    save(Image.fromarray(img), "knob_top.jpg", 92)


def drum_texture():
    """Stainless drum wall, one 160 x 80 mm tile at 6.4 px/mm: round holes about 5 mm across on a 10 mm staggered pitch
    (open.jpg), brushed steel between."""
    w, h = 1024, 512
    rng = np.random.default_rng(5)
    base = np.full((h, w), 118.0) + rng.normal(0, 2.5, (h, w))
    base += 4 * np.sin(np.arange(w)[None, :] / 3.0)
    img = Image.fromarray(base.clip(0, 255).astype(np.uint8)).convert("RGB")
    d = ImageDraw.Draw(img)
    pitch, r = 64, 15
    for j, y in enumerate(range(pitch // 2, h, pitch)):
        for x in range(pitch // 4 + (pitch // 2 if j % 2 else 0), w + pitch, pitch):
            xx = x % w
            for dx in (0, -w, w):
                cx_ = xx + dx
                d.ellipse([cx_ - r - 3, y - r - 3, cx_ + r + 3, y + r + 3], fill=(150, 151, 153))
                d.ellipse([cx_ - r, y - r, cx_ + r, y + r], fill=(30, 31, 34))
                d.ellipse([cx_ - r + 5, y - r + 5, cx_ + r - 3, y + r - 3], fill=(14, 15, 17))
    save(img.filter(ImageFilter.GaussianBlur(0.8)), "drum.jpg", 88)


def flatten_light(im, keep=0.7):
    a = np.asarray(im).astype(np.float32) + 1
    lum = a.mean(2)
    h, w = lum.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    xx, yy = xx / w - 0.5, yy / h - 0.5
    Amat = np.stack([np.ones_like(xx), xx, yy, xx * xx, yy * yy, xx * yy], -1).reshape(-1, 6)
    lg = np.log(lum).reshape(-1)
    sel = slice(None, None, 7)
    coef = np.linalg.lstsq(Amat[sel], lg[sel], rcond=None)[0]
    fit = (Amat @ coef).reshape(h, w)
    mean = np.exp(fit.mean())
    gain = (mean / np.exp(fit))[..., None]
    out = a * gain
    rel = out / mean
    out = mean * (1 + (rel - 1) * keep)
    return out.clip(0, 255).astype(np.uint8), mean


def sides():
    """Side panels: the ribbed black panel only, from the top lid's seam (y 133) to its lower edge (y 1212) and from the back
    to the front frame's seam (DZ-10: back x 633.6, frame 1343-1404, 1.362 px/mm; DZ-11 mirrored: frame 638-677, back
    1405); the studio light taken out."""
    for name, f, (x0, y0, x1, y1) in (("side_l.jpg", "DZ-10.jpg", (646, 134, 1341, 1211)), ("side_r.jpg", "DZ-11.jpg", (679, 134, 1374, 1211))):
        im = Image.open(os.path.join(SRC, f)).convert("RGB").crop((x0, y0, x1, y1))
        flat, mean = flatten_light(im, 0.75)
        target = 26.0
        flat = (flat.astype(np.float32) * (target / mean)).clip(0, 255).astype(np.uint8)
        side = Image.fromarray(flat).resize((round((x1 - x0) * 0.8), round((y1 - y0) * 0.8)), Image.LANCZOS)
        save(side, name, 86)


# ── the rear (DZ-12): its frame, and the routes of the hose and cord ───────────────────────────────────────────────────
# DZ-12 is straight on: the cabinet's sides at x 593.5 and 1416.5 (823 px for 600 mm: 1.3725 px/mm); its top y 86.
R_X0, R_PPM, R_Y0 = 593.5, 823 / 600, 86.0
# the drain hose's centre line, traced on the photo (photo px; 39 px = 28 mm on the left, 34 px = 25 mm on the right): from
# its fitting at the bottom right, up the right side, round the white hanger at the top right, along the top and down the
# left side into the U holder at the bottom left
HOSE = [[1366, 1000], [1386, 965], [1390, 900], [1391, 800], [1391, 700], [1391, 600], [1391, 455], [1390, 380], [1388, 320],
        [1380, 280], [1362, 252], [1335, 233], [1300, 223], [1272, 217], [1210, 210], [1147, 205], [1085, 201], [1022, 199],
        [960, 197], [897, 196], [835, 198], [772, 202], [735, 207], [705, 213], [679, 222], [654, 239], [634, 262],
        [622, 295], [618, 330], [617, 400], [617, 455], [618, 560], [620, 682], [624, 807], [631, 930], [639, 978],
        [645, 1010], [647, 1035], [647, 1051]]
# the power cord: from its grommet at the top left along the top (above the hose) to the tie, then under the hose to the
# right, down the right inside the hose, through its clip by the lower right bolt and down to the plug
CORD = [[660, 205], [700, 191], [772, 186], [840, 186], [897, 190], [912, 199], [960, 222], [1040, 230], [1150, 236],
        [1250, 248], [1310, 270], [1350, 300], [1364, 360], [1360, 455], [1340, 520], [1318, 560], [1304, 611], [1283, 660],
        [1277, 745], [1302, 805], [1316, 857], [1333, 914], [1329, 970], [1319, 1045], [1313, 1100], [1313, 1128]]
TIE = [912, 199]
LOOP_C, LOOP_R = [916, 330], 82                              # the tied loop hanging from the tie (its centre, radius px)
PLUG = [1313, 1150]
GROMMET = [660, 205]
CLIPS = [[635, 950, 44, 21], [1358, 942, 28, 25]]               # white hose clips: centre, width, height (px)
HANGER = [1360, 260, 44]                                         # the white hose hanger at the top right: centre, radius
HOLDER = [623, 1008, 679, 1089]                                  # the light grey U the hose end sits in (px box)
HOSE_FIT = [1344, 986, 1385, 1029]                               # the hose's fitting at the bottom right
INLET = [1060, 186]
BOLTS = [[772.5, 327], [1228.8, 327], [675.6, 823], [1325.6, 823]]
PLATE = [751, 352, 1257, 1079]


def loop_points():
    pts = [TIE, [TIE[0] - 4, LOOP_C[1] - LOOP_R + 10]]
    for k in range(1, 40):
        a = -np.pi / 2 - 2 * np.pi * k / 40
        pts.append([LOOP_C[0] + LOOP_R * np.cos(a), LOOP_C[1] + LOOP_R * np.sin(a)])
    pts += [[TIE[0] + 6, LOOP_C[1] - LOOP_R + 8], [TIE[0] + 2, TIE[1] + 4]]
    return [[round(float(x), 1), round(float(y), 1)] for x, y in pts]


def rear_and_paths():
    im = Image.open(os.path.join(SRC, "DZ-12.jpg")).convert("RGB")
    c = lambda p: [round(p[0] - R_X0, 1), round(p[1] - R_Y0, 1)]
    loop = loop_points()
    paths = {"px_per_mm": R_PPM, "x0": 0, "y0": 0, "hose": [c(p) for p in HOSE], "hose_d_mm": 26.0, "cord": [c(p) for p in CORD],
             "loop": [c(p) for p in loop], "plug": c(PLUG), "grommet": c(GROMMET), "inlet": c(INLET),
             "bolts": [c(b) + [18.0] for b in BOLTS], "plate": c(PLATE[:2]) + c(PLATE[2:]),
             "clips": [c(k[:2]) + k[2:] for k in CLIPS], "hanger": c(HANGER[:2]) + [HANGER[2]],
             "holder": c(HOLDER[:2]) + c(HOLDER[2:]), "hose_fit": c(HOSE_FIT[:2]) + c(HOSE_FIT[2:])}
    json.dump(paths, open(os.path.join(DEST, "rear_paths.json"), "w"), indent=1)
    # paint out the hose, cord, loop, plug, clips, hanger, holder, fitting and the packing tape
    crop = (int(R_X0), int(R_Y0), int(round(R_X0 + 600 * R_PPM)), int(round(R_Y0 + 850 * R_PPM)))
    arr = np.asarray(im).copy()
    mask = np.zeros(arr.shape[:2], np.uint8)
    cv2.polylines(mask, [np.array(HOSE, np.int32)], False, 255, 60)
    cv2.polylines(mask, [np.array(CORD, np.int32)], False, 255, 24)
    cv2.polylines(mask, [np.array(loop, np.int32)], True, 255, 24)
    cv2.circle(mask, tuple(PLUG), 46, 255, -1)
    for cx_, cy_, w_, h_ in CLIPS:
        cv2.rectangle(mask, (cx_ - w_ // 2 - 5, cy_ - h_ // 2 - 5), (cx_ + w_ // 2 + 5, cy_ + h_ // 2 + 5), 255, -1)
    cv2.circle(mask, tuple(HANGER[:2]), HANGER[2] + 8, 255, -1)
    cv2.rectangle(mask, (HOLDER[0] - 5, HOLDER[1] - 5), (HOLDER[2] + 5, HOLDER[3] + 5), 255, -1)
    cv2.rectangle(mask, (HOSE_FIT[0] - 6, HOSE_FIT[1] - 6), (HOSE_FIT[2] + 6, HOSE_FIT[3] + 6), 255, -1)
    cv2.line(mask, (1215, 1120), (1350, 1085), 255, 42)            # the packing tape over the cord at the bottom right
    cv2.circle(mask, tuple(INLET), 22, 255, -1)                     # the inlet is geometry
    for bx, by in BOLTS:                                            # the bolts are geometry
        cv2.circle(mask, (round(bx), round(by)), 30, 255, -1)
    cv2.circle(mask, tuple(GROMMET), 18, 255, -1)
    mask[:, :crop[0] + 6] = 0
    mask[:, crop[2] - 6:] = 0
    out = cv2.inpaint(arr, mask, 9, cv2.INPAINT_NS)
    body = cv2.GaussianBlur(out, (0, 0), 5)
    fill = mask > 0
    out[fill] = (body[fill] * 0.7 + out[fill] * 0.3).astype(np.uint8)
    rear = Image.fromarray(out).crop(crop)
    rear = rear.resize((round(rear.width * 0.9), round(rear.height * 0.9)), Image.LANCZOS)
    save(rear, "rear.jpg", 84)
    if COMPARE:
        rear.save(os.path.join(COMPARE, "rear_painted.jpg"), quality=80)


def hose_texture():
    """One rib of the drain hose per tile (repeated every 4.3 mm along the hose): light crest, dark groove."""
    w, h = 64, 16
    x = np.arange(w) / w
    v = 132 + 40 * np.cos(2 * np.pi * x)
    a = np.repeat(v[None, :], h, 0)
    save(Image.fromarray(np.stack([a, a + 2, a + 5], -1).clip(0, 255).astype(np.uint8)), "hose.jpg", 92)


if __name__ == "__main__":
    pan = panel_strip()
    drawer_face()
    knob_top()
    drum_texture()
    hose_texture()
    sides()
    rear_and_paths()
    if COMPARE:
        compare_strip(pan)
