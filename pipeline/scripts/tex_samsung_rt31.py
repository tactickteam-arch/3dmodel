"""Textures for the Samsung RT31H4522 (301 L, RT4000TH body) in its four colours, written to <out dir>/samsung_rt31/.

usage: python3 tex_samsung_rt31.py <photos dir> <logos dir> <out dir>
  photos (samsung_rt31/, Samsung India's own gallery for each code, flattened on white):
    <c>_front_<id>.jpg   the straight-on front with the BEE label, for each colour c = s8 (Elegant Inox, RT31H4522S8/HL),
                         s9 (Refined Inox, S9/HL), b1 (Black DOI, B1/HL), bx (Luxe Black, BX/HL)
    <c>_q34l_<id>.jpg    the 3/4 view from the front left (the right side in view)
    <c>_label_<id>.jpg   the code's own BEE label (cut out here; tex_bee_redraw.py redraws it sharp)
    bx_rear_551000907.jpg  the rear view (the only one Samsung publishes for this body)
    s8_open_551000940.jpg  both doors open, empty (positions inside, NOTES.md)
    manual_panel_DA68-03374C-14.png  the "Twin Cooling+" feature panel drawn in Samsung's manual for this code (page 20),
                         rendered from its vector art at 1600 dpi
  writes:
    door_freezer_<slug>.jpg, door_fridge_<slug>.jpg   each colour's front: the photo's light-to-dark fall row by row, with
                                                      horizontal hairlines (label, display, wordmark and badge are decals)
    side_paint.jpg             the painted sides, read off the 3/4 views (all four colours read the same dark grey)
    mark_<slug>.png            the SAMSUNG wordmark in each colour's own ink (light on the blacks, dark on the steels)
    display.png                the external display (80 x 130 mm, 12 px per mm): the manual's vector drawing, its ink set
                               white on black glass, the lit items cyan as Samsung's close-up shows them
    inverter_badge.png         "DIGITAL INVERTER" and its mark on the silver lip (the line under it is unreadable: left out)
    ../../sources/photos/samsung_rt31/bee_cut_<c>.png   each label cut out die-cut, beside its photo (tex_bee_redraw.py's
                               source: bee_redraw/samsung_rt31_<c>.json writes label_<slug>.png here)
    rear.jpg, bay.jpg, base_rear.jpg, cord_path.json   the dimpled rear panel, the open compressor bay and the base plate
                               under it (bay height in cord_path.json;
                               no cord: Samsung's rear photo shows none, so none is modelled)
    back_freezer.png, back_fridge.png   the raised duct panels inside, redrawn: vents, Twin Cooling badges, the deodorizing
                               filter's badge and lamp
    tall_bottle_print.png      "Tall Bottle Guard" and its bottle icon, on the bottle bin (Samsung's close-up)
    moistfresh_print.png       the "MoistFresh Zone" plate on the vegetable shelf (Samsung's close-up)
    bigbox_print.png, icemaker_print.png   tex_samsung_fridge.py's (the RT34's) "Big Box" and "Movable Ice Maker" prints,
                               run unchanged into a scratch folder: the open-door photo shows the same prints
  every print with transparency is kept as a 64-colour PNG (see save())
"""
import json
import os
import runpy
import shutil
import sys
from collections import deque

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

PHOTOS, LOGOS, OUT = sys.argv[1:4]
D = os.path.join(OUT, "samsung_rt31")
os.makedirs(D, exist_ok=True)
P = os.path.join(PHOTOS, "samsung_rt31")
rng = np.random.default_rng(31)
AV = "/System/Library/Fonts/Avenir Next.ttc"
AVC = "/System/Library/Fonts/Avenir Next Condensed.ttc"

COLOURS = [  # slug, photo prefix, the front, the 3/4 view, the label, hairline strength
    ("elegant-inox", "s8", "s8_front_553529036.jpg", "s8_q34l_551000928.jpg", "s8_label_553529019.jpg", 4.0),
    ("refined-inox", "s9", "s9_front_553529571.jpg", "s9_q34l_551000631.jpg", "s9_label_553529569.jpg", 3.0),
    ("black-doi", "b1", "b1_front_553528760.jpg", "b1_q34l_550669626.jpg", "b1_label_553528706.jpg", 1.6),
    ("luxe-black", "bx", "bx_front_553528819.jpg", "bx_q34l_551000846.jpg", "bx_label_553528817.jpg", 6.0),
]


def save(img, name, q=86):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        # the prints are few flat inks: 64 colours keep every edge (checked side by side at 3x) at a fifth of the size,
        # which keeps the four colours' GLB in its 3.8 MB budget
        if img.mode == "RGBA":
            img = img.quantize(colors=64, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


def load(name):
    return np.asarray(Image.open(os.path.join(P, name)).convert("RGB")).astype(float)


def brushed(w, h, strength, streak=180):
    """Horizontal hairline noise (as tex_samsung_rt45.py)."""
    n = rng.normal(0, 1, (h, w // 4 + 1))
    n = np.repeat(n, 4, axis=1)[:, :w]
    img = Image.fromarray(((n * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8))
    img = img.filter(ImageFilter.GaussianBlur((streak / 40, 0.4)))
    return (np.asarray(img).astype(float) / 255 - 0.5) * 2 * strength


# ── the doors ──
# Samsung's straight-on fronts (all four the same picture, recoloured): body x 764-1160 (396 px = 600 mm, 0.658 px per mm
# across), top edge row 114, floor row 1168 (0.6466 px per mm up). Freezer door rows 118-474 (its silver lip 466-476 is
# geometry), the doors' gap 476-485, the fridge door rows 486-1140 (the handle pocket in its top, rows 482-506 between
# x 811 and 1116, is geometry). The BEE label covers x 1047-1121 rows 189-324, the display x 936-989 rows 217-301, the
# wordmark rows 180-188: the freezer rows are read left of the display (x 784-928), the fridge rows across 5-95 %.
FZ_ROWS, FR_ROWS = (118, 465), (508, 1138)
X0, X1 = 764, 1160
# the viewer's light against the photo's: on a straight-on render (compare.mjs, 105 %) the label's cream reads as in the
# photo (250 against 253) while the doors read brighter (fridge door 171/144/134 against the photo's 142/118/109; the
# freezer door 240/237/230 against 225/210/192, pressed against white): the viewer gives about 1.2 times a texture's
# level up to 190, so the photo's rows are scaled by 0.83 (NOTES.md)
GAIN_FZ = [(0.0, 0.83), (1.0, 0.83)]
GAIN_FR = [(0.0, 0.83), (1.0, 0.83)]
FZ_MM, FR_MM = 559, 1018          # the freezer door 1068-1627 mm, the fridge door 42-1060 mm


def doors(slug, front, strength):
    src = load(front)
    bw = X1 - X0
    left = src[:, int(X0 + 0.05 * bw):928].mean(1)
    whole = src[:, int(X0 + 0.05 * bw):int(X0 + 0.95 * bw)].mean(1)

    def door(rows, band, h_mm, gain, name, px_mm=1.3):
        w, h = round(600 * px_mm), round(h_mm * px_mm)
        f = np.arange(h) / (h - 1)
        hold = 8 / h_mm
        f = np.clip(f, hold, 1 - hold)
        r = rows[0] + f * (rows[1] - rows[0])
        i = np.floor(r).astype(int)
        t = (r - i)[:, None]
        col = band[i] * (1 - t) + band[i + 1] * t
        col *= np.interp(f, *zip(*gain))[:, None]
        img = np.repeat(col[:, None, :], w, axis=1)
        img += brushed(w, h, strength)[:, :, None]
        save(Image.fromarray(img.clip(0, 255).astype(np.uint8)), name)
        return col.mean(0)

    a = door(FZ_ROWS, left, FZ_MM, GAIN_FZ, f"door_freezer_{slug}.jpg")
    b = door(FR_ROWS, whole, FR_MM, GAIN_FR, f"door_fridge_{slug}.jpg")
    print(slug, "door means", a.round(1), b.round(1))


def side(slug, q34):
    # the right side in the 3/4 view: between the door's edge and the body's back edge, x 1125-1225, rows 150-1150
    src = load(q34)
    rows = [(150, 400), (400, 700), (700, 950), (950, 1150)]
    m = [src[a:b, 1130:1220].reshape(-1, 3).mean(0) for a, b in rows]
    h, w = 512, 256
    yy = np.linspace(0, 1, h)
    cols = np.stack([np.interp(yy, [0.1, 0.4, 0.65, 0.9], [c[k] for c in m]) for k in range(3)], 1)
    speck = Image.fromarray(((rng.normal(0, 1, (h, w)) * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))
    s = (np.asarray(speck).astype(float) / 255 - 0.5) * 3.0
    img = cols[:, None, :] + s[:, :, None]
    print(slug, "side", [c.round(0).tolist() for c in m])
    return Image.fromarray(img.clip(0, 255).astype(np.uint8))


def mark(slug, front):
    # raised silver letters (Samsung's close-up of the freezer door, s8_display_551000954: light letters with a dark
    # shadow under each): the letters' ink is the lightest pixels of the wordmark's box on each colour's front (rows
    # 180-188, x 945-981), with a shadow 0.5 mm under them at 0.62 of the door's own level
    src = load(front)
    box = src[179:190, 944:982].reshape(-1, 3)
    around = src[192:200, 944:982].reshape(-1, 3).mean(0)
    lum = box.mean(1)
    ink = box[lum >= np.percentile(lum, 92)].mean(0)
    lg = Image.open(os.path.join(LOGOS, "samsung.png")).convert("RGBA")
    a = np.asarray(lg).astype(float)[..., 3]
    sh = round(0.5 / 52 * a.shape[1])                       # the 52 mm wordmark: 0.5 mm in its own pixels
    shadow = np.zeros_like(a); shadow[sh:] = a[:-sh]
    out = np.zeros(a.shape + (4,), np.uint8)
    shade = around * 0.62
    k = (a / 255)[..., None]
    out[..., :3] = (ink * k + shade * (1 - k)).clip(0, 255).astype(np.uint8)
    out[..., 3] = (np.maximum(a, shadow * 0.7) * 0.95).clip(0, 255).astype(np.uint8)
    lg = Image.fromarray(out)
    lg = lg.resize((lg.width // 2, lg.height // 2), Image.LANCZOS) if lg.width > 1200 else lg
    save(lg, f"mark_{slug}.png")
    print(slug, "mark ink", ink.round(0), "door", around.round(0))


def cut_label(c, name):
    """die-cut: everything joined to the border and near white goes transparent; tex_bee_redraw.py redraws from it"""
    src = Image.open(os.path.join(P, name)).convert("RGB")
    a = np.asarray(src).astype(int)
    ys, xs = np.where(a.min(2) < 225)
    lab = src.crop((xs.min() - 2, ys.min() - 2, xs.max() + 3, ys.max() + 3)).convert("RGBA")
    px = lab.load()
    w, h = lab.size
    seen = np.zeros((h, w), bool)
    q = deque([(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)])
    while q:
        x, y = q.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or seen[y, x]:
            continue
        r, g, b, _ = px[x, y]
        if min(r, g, b) < 238:
            continue
        seen[y, x] = True
        px[x, y] = (r, g, b, 0)
        q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    alpha = np.asarray(lab.getchannel("A").filter(ImageFilter.MinFilter(5)))
    arr = np.asarray(lab).copy()
    arr[..., 3] = alpha
    out = Image.fromarray(arr)
    p = os.path.join(P, f"bee_cut_{c}.png")
    out.save(p, optimize=True)
    print("wrote", p, out.size, "aspect h/w", round(out.height / out.width, 4))


# ── the external display: Samsung's manual draws this panel ("Twin Cooling+", page 20) as vector art ──
# Rendered at 1600 dpi the drawing's rounded outline runs x 45-1102, rows 62-1805 (manual_panel png). Its ink is set white
# on the display's black glass; the items Samsung's close-up (s8_display_551000954) shows lit are cyan: -21 C, "Fridge",
# 3 C and the Power Freeze and Power Cool icons. The callout dots and leader lines under the keys are the manual's own and
# are left out (everything inside the outline below row 1712).
DISP_MM = (80, 130)            # measured on the front photo: 80 x 130 mm, centred, 160-290 mm below the door's top
LIT = [(225, 725, 430, 812), (487, 555, 655, 625), (745, 900, 862, 987), (512, 1062, 625, 1175), (512, 1237, 625, 1362)]
# the key labels along the foot and "Freezer Convert" over the box read grey on the close-up, not white
GREY = [(0, 1480, 1160, 1712), (412, 405, 680, 505)]


def display():
    PX = 12
    W_, H_ = DISP_MM[0] * PX, DISP_MM[1] * PX
    man = np.asarray(Image.open(os.path.join(P, "manual_panel_DA68-03374C-14.png")).convert("L")).astype(float)
    ink = (255 - man) / 255
    # the outline box: the first and last rows/columns of the long border strokes
    rows = np.where((ink > 0.5).sum(1) > 600)[0]
    cols = np.where((ink > 0.5).sum(0) > 1000)[0]
    y0, y1, x0, x1 = rows.min(), rows.max(), cols.min(), cols.max()
    print("manual outline", x0, x1, y0, y1)
    m = 14                                                          # inside the border stroke
    inner = ink[y0 + m:y1 - m, x0 + m:x1 - m].copy()
    cut = 1712 - (y0 + m)
    inner[cut:, :] = 0                                              # callout dots and leaders
    lit = np.zeros_like(inner, bool)
    for a, b, c, d in LIT:
        lit[b - y0 - m:d - y0 - m, a - x0 - m:c - x0 - m] = True
    grey = np.zeros_like(inner, bool)
    for a, b, c, d in GREY:
        grey[max(0, b - y0 - m):d - y0 - m, max(0, a - x0 - m):c - x0 - m] = True
    ih, iw = inner.shape
    # the outline maps onto the whole texture; the strokes inside keep their places
    k = W_ / (x1 - x0)
    tw, th = round(iw * k), round(ih * H_ / (y1 - y0))
    inkr = np.asarray(Image.fromarray((inner * 255).astype(np.uint8)).resize((tw, th), Image.LANCZOS)).astype(float) / 255
    litr = np.asarray(Image.fromarray(lit.astype(np.uint8) * 255).resize((tw, th), Image.NEAREST)) > 127
    greyr = np.asarray(Image.fromarray(grey.astype(np.uint8) * 255).resize((tw, th), Image.NEAREST)) > 127
    glass = np.array([8, 8, 9], float)
    white, cyan, dim = np.array([232, 234, 236], float), np.array([96, 200, 232], float), np.array([172, 174, 178], float)
    img = np.zeros((H_, W_, 3)) + glass
    ox, oy = round(m * k), round(m * H_ / (y1 - y0))
    col = np.where(litr[..., None], cyan, np.where(greyr[..., None], dim, white))
    sub = img[oy:oy + th, ox:ox + tw]
    img[oy:oy + th, ox:ox + tw] = sub * (1 - inkr[..., None]) + col[:th, :tw] * inkr[..., None]
    out = Image.fromarray(img.clip(0, 255).astype(np.uint8)).convert("RGBA")
    # the glass's rounded corners (about 5 mm on the close-up)
    mask = Image.new("L", (W_, H_), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, W_ - 1, H_ - 1), round(5 * PX), fill=255)
    out.putalpha(mask)
    save(out, "display.png")


# ── the "DIGITAL INVERTER" badge on the lip, at the right end: 72 x 10 mm area, 12 px per mm ──
def inverter_badge():
    PX, S = 12, 2
    w, h = 72 * PX, 10 * PX
    img = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    ink = (58, 60, 64, 255)
    # the mark: a short upright bar and an open ring beside it (Samsung's Digital Inverter mark, the photo's shape)
    cx, cy, r = 6.0 * PX, h / 2, 3.6 * PX
    d.rounded_rectangle(((cx - r - 0.5 * PX) * S, (cy - r) * S, (cx - r + 0.6 * PX) * S, (cy + r) * S), 0.4 * PX * S, fill=ink)
    d.arc(((cx - r * 0.8) * S, (cy - r) * S, (cx + r * 1.1) * S, (cy + r) * S), 230, 130 + 360, fill=ink, width=round(1.1 * PX * S))
    f = ImageFont.truetype(AV, round(5.2 * PX * S), index=5)
    d.text((12.5 * PX * S, cy * S), "DIGITAL INVERTER", font=f, fill=ink, anchor="lm")
    img = img.resize((w, h), Image.LANCZOS)
    save(img, "inverter_badge.png")


# ── the rear (bx_rear_551000907.jpg) ──
# body x 730-1189 (460 px = 600 mm, 0.766 px per mm across), top row 31, floor row 1248 (0.747 px per mm up). The dimpled
# panel ends at row 1058, where the open compressor bay starts; the bay's floor is row 1222.
R_X0, R_X1, R_TOP, R_FLOOR, R_BAY, R_BAYFLOOR = 730, 1189, 31, 1248, 1058, 1222
PPM_Y = (R_FLOOR - R_TOP) / 1630


def rear():
    src = Image.open(os.path.join(P, "bx_rear_551000907.jpg")).convert("RGB")
    panel = src.crop((R_X0 + 4, R_TOP + 4, R_X1 - 4, R_BAY))
    save(panel, "rear.jpg", q=84)
    bay = src.crop((R_X0 + 6, R_BAY, R_X1 - 6, R_BAYFLOOR))
    save(bay.resize((bay.width * 2, bay.height * 2), Image.LANCZOS), "bay.jpg")
    base = src.crop((R_X0 + 4, R_BAYFLOOR, R_X1 - 4, R_FLOOR - 2))
    save(base.resize((base.width * 2, base.height * 2), Image.LANCZOS), "base_rear.jpg")
    bay_top = (R_FLOOR - R_BAY) / PPM_Y / 1000
    bay_floor = (R_FLOOR - R_BAYFLOOR) / PPM_Y / 1000
    json.dump({"bay_top": round(bay_top, 4), "bay_floor": round(bay_floor, 4), "cord": None,
               "note": "Samsung's only rear photo of this body shows no power cord: none is modelled"},
              open(os.path.join(D, "cord_path.json"), "w"), indent=1)
    print("bay top", round(bay_top, 3), "floor", round(bay_floor, 3))


# ── back-wall duct panels, redrawn (the RT45's drawing helpers) ──
S2 = 2


def font(path, px, face=0):
    return ImageFont.truetype(path, round(px * S2), index=face)


def rrect(d, box, r, fill=None, outline=None, w=1):
    x0, y0, x1, y1 = [v * S2 for v in box]
    d.rounded_rectangle((x0, y0, x1, y1), r * S2, fill=fill, outline=outline, width=round(w * S2))


def text(d, xy, s, f, fill, anchor="mm"):
    d.text((xy[0] * S2, xy[1] * S2), s, font=f, fill=fill, anchor=anchor)


def badge(d, cx, cy, r):
    import math
    for i in range(14):
        k = i / 13
        col = (int(20 + 40 * k), int(88 + 52 * k), int(190 - 10 * k), 255)
        rr = r * (1 - 0.012 * i)
        d.ellipse(((cx - rr) * S2, (cy - rr) * S2, (cx + rr) * S2, (cy + rr) * S2), fill=col)
    ri = r * 0.84
    d.ellipse(((cx - ri) * S2, (cy - ri) * S2, (cx + ri) * S2, (cy + ri) * S2), fill=(48, 118, 204, 255))
    for k in range(40):
        a0 = math.radians(k * 9 - 20)
        a1 = a0 + math.radians(3.5 if k % 2 else 2)
        shade = (96, 156, 228, 255) if k % 3 == 0 else (66, 134, 214, 255)
        d.pieslice(((cx - ri) * S2, (cy - ri) * S2, (cx + ri) * S2, (cy + ri) * S2), math.degrees(a0), math.degrees(a1), fill=shade)
    rj = r * 0.78
    d.ellipse(((cx - rj) * S2, (cy - rj) * S2, (cx + rj) * S2, (cy + rj) * S2), outline=(30, 86, 170, 255), width=round(0.025 * r * S2))
    text(d, (cx - r * 0.04, cy + r * 0.04), "Twin Cooling", font(AV, r * 0.2, 0), (255, 255, 255, 255))
    text(d, (cx + r * 0.5, cy - r * 0.2), "Plus", font(AV, r * 0.11, 0), (255, 255, 255, 255))


def vent(d, cx, cy, ln, th, col=(78, 82, 88, 255)):
    rrect(d, (cx - ln / 2, cy - th / 2, cx + ln / 2, cy + th / 2), th / 2, fill=col)


# Positions read off the open-door photo s8_open_551000940 (NOTES.md: 0.658 px per mm across at the doors' plane, the
# freezer rows mapped 0.677 px per mm above the middle hinge and the fridge rows 0.720 px per mm, the back wall's marks
# scaled up 1.11 about the body's middle for its distance). Panels in metres: x from the middle, y above the floor.
FZ_PANEL = (-0.205, 0.245, 1.140, 1.585)
FR_PANEL = (-0.120, 0.170, 0.470, 1.020)


def back_panel(name, box_m, build):
    PX = 4
    x0, x1, y0, y1 = box_m
    w, h = round((x1 - x0) * 1000 * PX), round((y1 - y0) * 1000 * PX)
    img = Image.new("RGBA", (w * S2, h * S2), (246, 247, 249, 255))
    d = ImageDraw.Draw(img)
    rrect(d, (3, 3, w - 3, h - 3), 14, outline=(226, 229, 233, 255), w=3)
    X = lambda xm: (xm - x0) * 1000 * PX
    Y = lambda ym: (y1 - ym) * 1000 * PX
    build(d, X, Y, PX)
    img = img.resize((w, h), Image.LANCZOS).convert("RGB").quantize(colors=96, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    p = os.path.join(D, name)
    img.save(p, optimize=True)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


def back_freezer():
    def b(d, X, Y, PX):
        th = 6 * PX
        for xa, xb in ((-0.150, -0.085), (-0.018, 0.048), (0.114, 0.180)):    # three slots under the ceiling
            vent(d, (X(xa) + X(xb)) / 2, Y(1.535), X(xb) - X(xa), th)
        badge(d, X(0.012), Y(1.455), 58 * PX)
        vent(d, X(0.160), Y(1.300), 50 * PX, th * 0.8)                         # the slot over the ice maker's right
    back_panel("back_freezer.png", FZ_PANEL, b)


def back_fridge():
    def b(d, X, Y, PX):
        th = 6 * PX
        for x in (-0.085, 0.125):                                             # the slots beside the badge's top
            vent(d, X(x), Y(0.960), 50 * PX, th)
        badge(d, X(0.019), Y(0.815), 58 * PX)
        # the deodorizing filter's badge: a small plate, grilles either side, its mark and the words
        cx, cy = X(0.025), Y(0.580)
        rrect(d, (cx - 61 * PX, cy - 12 * PX, cx + 61 * PX, cy + 12 * PX), 3 * PX, fill=(240, 241, 244, 255), outline=(206, 209, 214, 255), w=2)
        for sx in (-1, 1):
            for i in range(4):
                for j in range(3):
                    gx, gy = cx + sx * (44 + i * 4.5) * PX, cy + (j - 1) * 4.5 * PX
                    d.rectangle(((gx - 1.4 * PX) * S2, (gy - 1.4 * PX) * S2, (gx + 1.4 * PX) * S2, (gy + 1.4 * PX) * S2), fill=(120, 124, 132, 255))
        rrect(d, (cx - 33 * PX, cy - 8 * PX, cx - 19 * PX, cy + 8 * PX), 2 * PX, fill=(70, 74, 82, 255))
        text(d, (cx - 26 * PX, cy), "D", font(AV, 11 * PX, 5), (240, 241, 244, 255))
        text(d, (cx - 15 * PX, cy - 4 * PX), "Deodorizing", font(AV, 6.5 * PX, 5), (70, 74, 82, 255), anchor="lm")
        text(d, (cx - 15 * PX, cy + 4.5 * PX), "Filter", font(AV, 6.5 * PX, 5), (70, 74, 82, 255), anchor="lm")
        # the lamp's flap under it
        rrect(d, (X(-0.055), Y(0.538), X(0.097), Y(0.522)), 4 * PX, fill=(150, 154, 160, 255))
    back_panel("back_fridge.png", FR_PANEL, b)


def tall_bottle_print():
    PX, S = 12, 2      # 120 x 18 mm on the bottle bin's clear front
    w, h = 120 * PX, 18 * PX
    img = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    ink = (34, 36, 40, 255)
    # the bottle: an outline with its neck, at the left (Samsung's close-up)
    bx, by = 6 * PX, h / 2
    pts = [(-3.2, 7.5), (-3.2, -1.5), (-1.4, -4.0), (-1.4, -7.5), (1.4, -7.5), (1.4, -4.0), (3.2, -1.5), (3.2, 7.5), (-3.2, 7.5)]
    d.line([((bx + x * PX) * S, (by + y * PX) * S) for x, y in pts], fill=ink, width=round(0.8 * PX * S), joint="curve")
    d.line([((bx - 3.2 * PX) * S, (by + 1.0 * PX) * S), ((bx + 3.2 * PX) * S, (by + 1.0 * PX) * S)], fill=ink, width=round(0.7 * PX * S))
    fb, fr = ImageFont.truetype(AV, round(10 * PX * S), index=0), ImageFont.truetype(AV, round(10 * PX * S), index=7)   # Avenir Next: 0 bold, 7 regular
    x = 13 * PX * S
    d.text((x, by * S), "Tall Bottle", font=fb, fill=ink, anchor="lm")
    x += d.textlength("Tall Bottle ", font=fb)
    d.text((x, by * S), "Guard", font=fr, fill=ink, anchor="lm")
    save(img.resize((w, h), Image.LANCZOS), "tall_bottle_print.png")


def moistfresh_print():
    PX, S = 12, 2      # 140 x 36 mm plate on the vegetable shelf: the words, then three rows of louvre lines
    w, h = 140 * PX, 36 * PX
    img = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((0, 0, w * S - 1, h * S - 1), 4 * PX * S, fill=(244, 245, 247, 255), outline=(214, 217, 221, 255), width=round(0.6 * PX * S))
    ink = (40, 42, 46, 255)
    fb, fr = ImageFont.truetype(AV, round(8.5 * PX * S), index=0), ImageFont.truetype(AV, round(8.5 * PX * S), index=7)
    x, y = 12 * PX * S, 11 * PX * S
    d.text((x, y), "MoistFresh", font=fb, fill=ink, anchor="lm")
    x += d.textlength("MoistFresh ", font=fb)
    d.text((x, y), "Zone", font=fr, fill=ink, anchor="lm")
    for i in range(5):
        yy = (20 + i * 3) * PX * S
        for xa, xb in ((10, 50), (52, 92), (94, 132)):
            d.line([(xa * PX * S, yy), (xb * PX * S, yy)], fill=(190, 194, 200, 255), width=round(0.8 * PX * S))
    save(img.resize((w, h), Image.LANCZOS), "moistfresh_print.png")


def shared_prints():
    tmp = os.path.join(D, "_shared")        # a scratch folder of its own, removed below
    shutil.rmtree(tmp, ignore_errors=True)
    argv = sys.argv
    sys.argv = ["tex_samsung_fridge.py", tmp]
    try:
        runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex_samsung_fridge.py"), run_name="__main__")
    finally:
        sys.argv = argv
    for n in ("bigbox_print.png", "icemaker_print.png"):
        save(Image.open(os.path.join(tmp, "samsung", n)).convert("RGBA"), n)
    shutil.rmtree(tmp)


sides = []
for slug, c, front, q34, lab, strength in COLOURS:
    doors(slug, front, strength)
    sides.append(side(slug, q34))
    mark(slug, front)
    cut_label(c, lab)
save(sides[0], "side_paint.jpg")
display()
inverter_badge()
rear()
back_freezer()
back_fridge()
tall_bottle_print()
moistfresh_print()
shared_prints()
