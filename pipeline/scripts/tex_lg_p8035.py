"""Textures for the LG P8035SRAZA 8 kg semi-automatic (twin tub) washing machine, Burgundy, from LG India's own gallery for
P8035SRAZA (the console's print, the WindJetDry badge, the inside, the back and the side sticker, the BEE label).

usage: python3 tex_lg_p8035.py <photos dir> <logos dir> <out dir> [part ...] [--compare <dir>]
  photos: lg_p8035/  front.jpg (g1, straight on, with the BEE label), label.jpg (g2: this model's label, "Model No.:
          P8035SRAZA"), top_closed.jpg (DZ-3, from above, lids shut), top_open.jpg (DZ-4, lids open), side_right.jpg (DZ-9),
          side_left.jpg (DZ-10), back.jpg (DZ-11)
  writes <out dir>/lg_p8035/

LG's owner's manual for this model (MFL68505416) is a poster for many twin tubs; its control-panel drawing is a schematic
("may be different"), so the console is LG's top photo DZ-3 (1.25 px/mm), straightened and enlarged, with every word that
photo can read set again sharp over it (the labels under the knobs, Water Selector, Off, Normal, Roller Jet, 8.0kg, LG's
mark). What it can't read stays LG's photo, soft: the small print round the knobs' scales (numbers, Gentle / Strong,
Wash-Rinse / Drain, Don't Rotate, the soak note), noted in NOTES.md.
"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

Image.MAX_IMAGE_PIXELS = None
args = [a for a in sys.argv[1:]]
COMPARE = None
if "--compare" in args:
    i = args.index("--compare"); COMPARE = args[i + 1]; del args[i:i + 2]
PHOTOS, LOGOS, OUT = args[:3]
ONLY = args[3:]
SRC = os.path.join(PHOTOS, "lg_p8035")
DEST = os.path.join(OUT, "lg_p8035")
for d in (DEST,) + ((COMPARE,) if COMPARE else ()):
    os.makedirs(d, exist_ok=True)
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
AVENIR = "/System/Library/Fonts/Avenir Next.ttc"
COND = "/System/Library/Fonts/Avenir Next Condensed.ttc"
SUP = "/System/Library/Fonts/Supplemental/"
ARIAL_B, ARIAL_BLK, ARIAL_N, ARIAL_NB, ARIAL = SUP + "Arial Bold.ttf", SUP + "Arial Black.ttf", SUP + "Arial Narrow.ttf", SUP + "Arial Narrow Bold.ttf", SUP + "Arial.ttf"



def load(name):
    return Image.open(os.path.join(SRC, name)).convert("RGB")


def save(img, name, q=88):
    p = os.path.join(DEST, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size)


def text_layer(text, font, index=0, track=0.0):
    f = ImageFont.truetype(font, 200, index=index)
    if track:
        adv = [f.getlength(c) for c in text]
        W = int(sum(adv) + track * 200 * (len(text) - 1) + 80)
        im = Image.new("L", (W, 320), 0)
        d = ImageDraw.Draw(im)
        x = 20
        for c, a in zip(text, adv):
            d.text((x, 40), c, font=f, fill=255); x += a + track * 200
    else:
        bb = f.getbbox(text)
        im = Image.new("L", (bb[2] - bb[0] + 40, bb[3] - bb[1] + 40), 0)
        ImageDraw.Draw(im).text((20 - bb[0], 20 - bb[1]), text, font=f, fill=255)
    a = np.asarray(im)
    ys, xs = np.where(a > 0)
    return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def set_text(canvas, text, font, box, colour, index=0, track=0.0):
    """Paint `text` stretched exactly over the canvas box (x0, y0, x1, y1)."""
    x0, y0, x1, y1 = box
    w, h = max(1, round(x1 - x0)), max(1, round(y1 - y0))
    lay = text_layer(text, font, index, track).resize((w, h), Image.LANCZOS)
    canvas.paste(Image.new("RGB", lay.size, colour), (round(x0), round(y0)), lay)


def ink_box(V, win, dark=False, k=8, thr=None):
    """Sub-pixel ink box inside a photo window (half way from the border's median to the strongest ink)."""
    x0, y0, x1, y1 = win
    sub = V[y0:y1, x0:x1]
    up = cv2.resize(sub, ((x1 - x0) * k, (y1 - y0) * k), interpolation=cv2.INTER_CUBIC)
    border = np.concatenate([sub[0], sub[-1], sub[:, 0], sub[:, -1]])
    bg = np.median(border)
    if thr is not None:
        m = up < thr if dark else up > thr
    elif dark:
        m = up < bg - 0.5 * (bg - up.min())
    else:
        m = up > bg + 0.5 * (up.max() - bg)
    ys, xs = np.where(m)
    return (x0 + xs.min() / k, y0 + ys.min() / k, x0 + (xs.max() + 1) / k, y0 + (ys.max() + 1) / k)


# ── the energy label: this model's own BEE label (g2, "Model No.: P8035SRAZA"), drawn again at 12 px/mm by the same steps as
# tex_lg_t90v4.py's (LG's label template, every word fitted to its ink box). g2 has the label smaller and lower than the
# T90V4 gallery image those steps' windows were found on: label_src() moves it onto that image's frame first ──
def label_src():
    g = load("label.jpg")
    Lg = np.asarray(g.convert("L")).astype(np.float32)
    ys, xs = np.where(Lg[150:1200, 300:900] < 120)
    bx0, by0, bx1, by1 = 300 + xs.min(), 150 + ys.min(), 300 + xs.max() + 1, 150 + ys.max() + 1
    T0, T1 = (386, 145), (933, 1165)                  # the T90V4 label's box in its gallery image
    s = (T1[0] - T0[0]) / (bx1 - bx0)
    M = np.float32([[s, 0, T0[0] - bx0 * s], [0, s, T0[1] - by0 * s]])
    out = cv2.warpAffine(np.asarray(g), M, (2010, 1334), flags=cv2.INTER_CUBIC, borderValue=(255, 255, 255))
    out[:, 990:] = 255                                # the machine beside it in g2
    print("label in g2", (bx0, by0, bx1, by1), "scale", round(s, 4), "height check", round((by1 - by0) * s), "vs", T1[1] - T0[1])
    return Image.fromarray(out)


LABEL_W_MM = 78.0
LABEL_TEXT = {"kwh": "0.0093", "cap": "Load Capacity : 8.0 (kg)", "model": "Model No.: P8035SRAZA"}


def label():
    src = label_src()
    T = LABEL_TEXT
    A = np.asarray(src).astype(np.float32)
    L = A.mean(2)
    sub = L[100:1250, 300:980]
    ys, xs = np.where(sub < 120)
    X0, Y0, X1, Y1 = 300 + xs.min(), 100 + ys.min(), 300 + xs.max() + 1, 100 + ys.max() + 1
    K = 12.0 * LABEL_W_MM / (X1 - X0)
    WL, HL = round((X1 - X0) * K), round((Y1 - Y0) * K)
    SS = 3
    P = lambda x, y: ((x - X0) * K * SS, (y - Y0) * K * SS)
    CX = (X0 + X1) / 2
    col = lambda x, y0, y1: L[y0:y1, x]
    c = col(X0 + 23, 360, 470)
    BASE = 360 + int(np.argmax(c < 60))
    c = col(X0 + 14, BASE + 5, 700)
    BAND_BOT = BASE + 5 + int(np.argmax(c > 150))
    r = L[900, X0:X0 + 30]
    first = int(np.argmax(r < 120))
    FR = first + int(np.argmax(r[first:] > 150))
    row = A[BASE - 6, X0:X1]
    yel = np.where((row[:, 0] > 200) & (row[:, 1] > 200) & (row[:, 2] < 190))[0]
    YX0, YX1 = X0 + yel.min(), X0 + yel.max() + 1
    c = A[BASE - 200:BASE, round(CX)]
    YTOP = BASE - 200 + int(np.argmax((c[:, 0] > 200) & (c[:, 1] > 200) & (c[:, 2] < 190)))
    c = A[BAND_BOT:BAND_BOT + 300, round(CX)]
    g = np.where((c[:, 1] > 110) & (c[:, 0] < 60))[0]
    GH0, GH1 = BAND_BOT + g.min(), BAND_BOT + g.max() + 1
    r = A[(GH0 + GH1) // 2, X0:X1]
    g = np.where((r[:, 1] > 110) & (r[:, 0] < 60))[0]
    GX0, GX1 = X0 + g.min(), X0 + g.max() + 1
    rule = (L[GH1 + 6:GH1 + 200, GX0 + 20:GX1 - 20] < 80).mean(1)     # past the green head's own last rows
    BOXB = GH1 + 6 + int(np.argmax(rule > 0.8))
    c = A[Y1 - 150:Y1, round(CX)]
    g = np.where((c[:, 1] > 110) & (c[:, 0] < 60))[0]
    FT0 = Y1 - 150 + g.min()
    print("label px", (X0, Y0, X1, Y1), "base", BASE, "band", BAND_BOT, "frame", FR, "yellow", (YX0, YX1, YTOP),
          "green head", (GX0, GH0, GX1, GH1), "box bottom", BOXB, "footer", FT0, "K", round(K, 4))
    RED_ = tuple(int(v) for v in np.median(A[BASE - 40:BASE - 20, X0 + 20:X0 + 40].reshape(-1, 3), 0))
    YEL = tuple(int(v) for v in np.median(A[BASE - 30:BASE - 10, round(CX) - 20:round(CX) + 20].reshape(-1, 3), 0))
    CREAM = tuple(int(v) for v in np.median(A[960:990, 720:880].reshape(-1, 3), 0))
    GREEN = tuple(int(v) for v in np.median(A[GH0 + 4:GH0 + 10, round(CX) - 150:round(CX) - 100].reshape(-1, 3), 0))
    INK = (14, 14, 16)
    print("label colours red", RED_, "yellow", YEL, "cream", CREAM, "green", GREEN)

    can = Image.new("RGB", (WL * SS, HL * SS), INK)
    d = ImageDraw.Draw(can)
    rx, ry = (X1 - X0) / 2 - FR, BASE - Y0 - FR
    (ax, ay), (bx, by) = P(CX - rx, BASE - ry), P(CX + rx, BASE + ry)
    d.pieslice((ax, ay, bx, by), 180, 360, fill=RED_)
    yrx, yry = (YX1 - YX0) / 2, BASE - YTOP
    t = 3.2
    (ax, ay), (bx, by) = P(CX - yrx - t, BASE - yry - t), P(CX + yrx + t, BASE + yry + t)
    d.pieslice((ax, ay, bx, by), 180, 360, fill=INK)
    (ax, ay), (bx, by) = P(CX - yrx, BASE - yry), P(CX + yrx, BASE + yry)
    d.pieslice((ax, ay, bx, by), 180, 360, fill=YEL)
    d.rectangle((*P(X0 + FR, BASE), *P(X1 - FR, BAND_BOT)), fill=INK)
    d.rectangle((*P(X0 + FR, BAND_BOT), *P(X1 - FR, FT0)), fill=CREAM)
    d.rectangle((*P(X0 + FR, FT0), *P(X1 - FR, Y1 - FR)), fill=GREEN)
    bt = 3.4
    d.rounded_rectangle((*P(GX0 - bt, GH0 - bt), *P(GX1 + bt, BOXB + bt)), radius=16 * K * SS, fill=INK)
    d.rounded_rectangle((*P(GX0, GH0), *P(GX1, BOXB)), radius=13 * K * SS, fill=CREAM)
    d.rounded_rectangle((*P(GX0, GH0), *P(GX1, GH1 + 20)), radius=13 * K * SS, fill=GREEN)
    d.rectangle((*P(GX0, GH1), *P(GX1, GH1 + 21)), fill=CREAM)

    redmask = (A[..., 0] > 180) & (A[..., 1] < 110)
    white = (L > 200).astype(np.uint8)
    white[BASE:] = 0
    n, lab, stats, cents = cv2.connectedComponentsWithStats(white, 8)
    stars = []
    for i in range(1, n):
        x, y, w, h, area = stats[i]
        if area < 1500 or x < X0 or x + w > X1 or y > BASE:
            continue
        ring = cv2.dilate((lab == i).astype(np.uint8), np.ones((9, 9), np.uint8)) & ~(lab == i)
        if redmask[ring.astype(bool)].mean() < 0.5:
            continue
        ys_, xs_ = np.where(lab == i)
        cx_, cy_ = xs_.mean(), ys_.mean()
        rr = np.hypot(xs_ - cx_, ys_ - cy_)
        ang = np.degrees(np.arctan2(ys_ - cy_, xs_ - cx_))
        stars.append((cx_, cy_, rr.max(), ang[np.argmax(rr)]))
    stars.sort()
    assert len(stars) == 5, stars
    for sx, sy, ro, tip in stars:
        pts = []
        for j in range(10):
            rad = ro if j % 2 == 0 else ro * 0.40
            a_ = np.radians(tip + j * 36)
            pts.append(P(sx + rad * np.cos(a_), sy + rad * np.sin(a_)))
        d.polygon(pts, fill=(255, 255, 255))

    def put(text, font, win, dark=True, colour=None, thr=None):
        b = ink_box(L, win, dark=dark, k=4, thr=thr)
        (ax_, ay_), (bx_, by_) = P(b[0], b[1]), P(b[2], b[3])
        set_text(can, text, font, (ax_, ay_, bx_, by_), colour or (INK if dark else (255, 255, 255)))
        return b

    for (sx, sy, ro, tip), num in zip(stars, "12345"):
        put(num, ARIAL_B, (round(sx - ro * 0.33), round(sy - ro * 0.36), round(sx + ro * 0.33), round(sy + ro * 0.36)), thr=70)
    # every word read off this model's own label image (Model No. names it)
    put("MORE STARS", ARIAL_B, (551, 330, 772, 362))
    put("MORE SAVINGS", ARIAL_B, (540, 363, 784, 395))
    put("2024 - 26", ARIAL_B, (410, 430, 910, 524), dark=False, thr=200)
    put("Label Series", ARIAL_B, (488, 526, 826, 582), dark=False, thr=200)
    put("ENERGY CONSUMPTION", ARIAL_BLK, (426, 630, 894, 676), dark=False, thr=200)
    band = (L[708:795, 430:770] < 90).astype(np.uint8)
    nb, lb, sb, _ = cv2.connectedComponentsWithStats(band, connectivity=8)
    blobs = [sb[j] for j in range(1, nb) if sb[j][4] > 30]
    foot = max(b_[1] + b_[3] for b_ in blobs)
    star = max((b_ for b_ in blobs if b_[1] + b_[3] < foot - 15), key=lambda b_: b_[0])
    fig_x1 = max(b_[0] + b_[2] for b_ in blobs if b_[0] < star[0])
    put(T["kwh"], ARIAL_BLK, (430, 708, 430 + fig_x1 + 3, 795))
    put("*", ARIAL_B, (430 + star[0] - 3, 708, 430 + star[0] + star[2] + 3, 708 + star[1] + star[3] + 3))
    put("kWh/kg/cycle", ARIAL_B, (757, 752, 890, 780))
    put("Washing Machine", ARIAL_NB, (414, 840, 630, 875))
    put("Semi Automatic", ARIAL_NB, (712, 836, 910, 876))
    put("LG", ARIAL_NB, (414, 888, 462, 922))
    put(T["cap"], ARIAL_NB, (414, 938, 672, 975))
    put(T["model"], ARIAL_NB, (414, 1000, 664, 1036))
    put("India", ARIAL_NB, (618, 1036, 700, 1070))
    fw = (L[FT0 + 2:Y1 - FR, 470:916] > 200).any(1)
    runs, on = [], False
    for i, v in enumerate(fw):
        if v and not on: r0 = i; on = True
        if not v and on: runs.append((r0, i)); on = False
    if on: runs.append((r0, len(fw)))
    runs = [r_ for r_ in runs if r_[1] - r_[0] >= 5]
    assert len(runs) == 3, runs
    for (r0, r1), text in zip(runs, ["*Under test conditions, when tested in accordance with relevant standards.",
                                     "Actual energy consumption will depend on how the appliance being used.",
                                     "Issued by Bureau of Energy Efficiency www.beeindia.gov.in"]):
        put(text, ARIAL_B, (468, FT0 + 2 + r0 - 1, 925, FT0 + 2 + r1 + 1), dark=False, thr=200)
    em = L[FT0 + 2:Y1 - FR, X0 + FR:X0 + 82]
    ys_, xs_ = np.where(em > 140)
    ecx, ecy = X0 + FR + (xs_.min() + xs_.max()) / 2, FT0 + 2 + (ys_.min() + ys_.max()) / 2
    er = max(xs_.max() - xs_.min(), ys_.max() - ys_.min()) / 2 - 0.5
    crop = src.crop((round(ecx - er), round(ecy - er), round(ecx + er), round(ecy + er)))
    (ax, ay), (bx, by) = P(ecx - er, ecy - er), P(ecx + er, ecy + er)
    size = round(bx - ax)
    crop = crop.resize((size, size), Image.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
    can.paste(crop, (round(ax), round(ay)), mask)

    lab_img = can.resize((WL, HL), Image.LANCZOS)
    save(lab_img, "label.jpg", 92)
    geo = {"w_mm": LABEL_W_MM, "h_mm": round((Y1 - Y0) / (X1 - X0) * LABEL_W_MM, 2),
           "arch_ry_mm": round((BASE - Y0) / (X1 - X0) * LABEL_W_MM, 2)}
    # where gallery 1 (straight on) has it: on the white front at the right, its top just under the burgundy band (the
    # label's box in g1 against the white body's top edge, row 414, and its width there, 785 px for 798 mm)
    F = np.asarray(load("front.jpg")).astype(np.float32)
    red = (F[..., 0] > 170) & (F[..., 1] < 90) & (F[..., 2] < 90)
    grn = (F[..., 1] > 100) & (F[..., 0] < 60) & (F[..., 2] < 110)
    m = red | grn
    m[:, :1100] = False
    ys_, xs_ = np.where(m)
    k = 785 / 798.0
    geo["cx_mm"] = round(((xs_.min() + xs_.max() + 1) / 2 - 1004.5) / k, 1)
    geo["top_below_band_mm"] = round((ys_.min() - 414) / k, 1)
    geo["w_photo_mm"] = round((xs_.max() + 1 - xs_.min()) / k, 1)
    print("front photo: label box", xs_.min(), ys_.min(), xs_.max(), ys_.max())
    json.dump(geo, open(os.path.join(DEST, "label_geo.json"), "w"))
    print("label geometry", geo)
    if COMPARE:
        ref = src.crop((X0, Y0, X1, Y1)).resize((WL, HL), Image.LANCZOS)
        o = Image.new("RGB", (WL * 2 + 20, HL), (128, 128, 128))
        o.paste(ref, (0, 0)); o.paste(lab_img, (WL + 20, 0))
        o.save(os.path.join(COMPARE, "label_compare.png"))




# ── the console's sloped face, from DZ-3 (straight down, 1.248 px/mm across; the face, sloped about 28 degrees, faces the
# camera there: its knob dials are round in the photo). Face coordinates: u across from the face's centre (photo column
# 1011), v down the face from its top edge (photo row 368), both mm ──
PXF, CU, CV = 1.248, 1011.0, 368.0
FX0, FY0, FX1, FY1 = 574, 368, 1448, 500            # the face's burgundy panel in the photo
FK = 5.5                                            # px per mm in the texture
ARIAL_BI = SUP + "Arial Bold Italic.ttf"


def console():
    P = load("top_closed.jpg")
    A = np.asarray(P).astype(np.float32)
    L = A.mean(2)
    k = FK / PXF
    W, H = round((FX1 - FX0) * k), round((FY1 - FY0) * k)
    img = P.crop((FX0, FY0, FX1, FY1)).resize((W, H), Image.LANCZOS)
    a = np.asarray(img).astype(np.int16)
    # the burgundy ground made even (the photo's grain and JPEG noise), the print left as it is
    ground = np.median(A[440:470, 1380:1440].reshape(-1, 3), 0).astype(np.int16)
    flat = np.abs(a - ground).max(2) <= 16
    a[flat] = ground
    img = Image.fromarray(a.astype(np.uint8))
    d = ImageDraw.Draw(img)
    T = lambda x, y: ((x - FX0) * k, (y - FY0) * k)

    # each word's ink box in DZ-3 (photo px, read at 2x: the photo's 7-9 px letters are too small for a threshold), the box
    # painted with what is under the word (the pill's white or the burgundy) and the word set again in it
    pw = np.concatenate([A[481:491, 832:900].reshape(-1, 3), A[481:491, 940:1000].reshape(-1, 3)])
    pill = tuple(int(v) for v in np.median(pw[pw.mean(1) > 180], 0))     # the pills' white, not their print

    def word(text, font, b, colour, under, index=0):
        x0, y0 = T(b[0], b[1]); x1, y1 = T(b[2], b[3])
        d.rectangle((x0 - 3, y0 - 3, x1 + 3, y1 + 3), fill=under)
        set_text(img, text, font, (x0, y0, x1, y1), colour, index)
        return [round((b[0] - CU) / PXF, 1), round((b[1] - CV) / PXF, 1), round((b[2] - CU) / PXF, 1), round((b[3] - CV) / PXF, 1)]
    WH, DK, GR = (246, 246, 246), (40, 40, 42), tuple(int(v) for v in ground)
    boxes = {}
    boxes["Water Selector"] = word("Water Selector", ARIAL_B, (706.5, 484, 752, 490.5), WH, GR)
    for t, bx in [("Soak+Wash Timer", (832.5, 482, 893.5, 489.5)), ("Wash Selector", (942.5, 482.5, 998.5, 489.5)),
                  ("Drain Selector", (1099, 482.5, 1148, 489.5)), ("Spin Timer", (1221.5, 482, 1257.5, 489))]:
        boxes[t] = word(t, ARIAL, bx, DK, pill)
    boxes["Off 1"] = word("Off", ARIAL, (846, 373, 856, 378), WH, GR)
    boxes["Normal"] = word("Normal", ARIAL, (946.5, 373, 969, 379), WH, GR)
    boxes["Off 2"] = word("Off", ARIAL, (1230, 372.5, 1240, 378), WH, GR)
    boxes["Roller Jet"] = word("Roller Jet", ARIAL_BI, (1315, 480, 1371.5, 491), WH, GR)
    x0, y0 = T(1381, 479); x1, y1 = T(1414, 495)
    d.rectangle((x0, y0, x1, y1), fill=GR)                  # the photo's 8.0kg runs a little past its box
    boxes["8.0kg"] = word("8.0kg", ARIAL_B, (1385, 482, 1410, 490), WH, GR)
    # LG's mark, white
    import tex_lg_mark
    b = ink_box(L, (1316, 412, 1370, 439), dark=False, k=6)
    x0, y0 = T(b[0], b[1]); x1, y1 = T(b[2], b[3])
    d.rectangle((x0 - 2, y0 - 2, x1 + 2, y1 + 2), fill=tuple(int(v) for v in ground))
    lg = np.asarray(tex_lg_mark.lg_hi(LOGOS, 2400)).astype(np.float32)
    al = lg[..., 3] / 255.0
    ys, xs = np.where(al > 0.08)
    al = al[ys.min():ys.max() + 1, xs.min():xs.max() + 1] * (1 - np.clip((lg[ys.min():ys.max() + 1, xs.min():xs.max() + 1, :3].min(2) - 150) / 70, 0, 1))
    w, h = round(x1 - x0), round(y1 - y0)
    img.paste(Image.new("RGB", (w, h), WH), (round(x0), round(y0)), Image.fromarray((al * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS))
    save(img, "console.jpg", q=90)
    # the raised parts on the face, in face mm: the knobs (their white dials, DZ-3), the water selector's slide and its
    # button, the inlet nozzle in its recess
    geo = {"face": [round((FX0 - CU) / PXF, 1), round((FY0 - CV) / PXF, 1), round((FX1 - CU) / PXF, 1), round((FY1 - CV) / PXF, 1)],
           "faceEdge": [round((574 - CU) / PXF, 1), 0.0, round((1448 - CU) / PXF, 1), round((500 - CV) / PXF, 1)],
           "knobs": [[round((x - CU) / PXF, 1), round((y - CV) / PXF, 1)] for x, y in [(854.1, 420.7), (960.3, 421.8), (1120.1, 422.8), (1239.9, 422.0)]],
           "knobR": round(31 / PXF, 1), "slideButton": [round((754 - CU) / PXF, 1), round((467 - CV) / PXF, 1)],
           "nozzle": [round((720 - CU) / PXF, 1), round((398 - CV) / PXF, 1)], "words": boxes}
    json.dump(geo, open(os.path.join(DEST, "console.json"), "w"), indent=1)
    print("console", W, H, geo)


# ── the WindJetDry badge on the spin lid (DZ-3: a white dome in a chrome ring, centre (1290, 690), seen at 0.88 across the
# lid's slope), straightened round; its words set again sharp ──
def disc():
    A = np.asarray(load("top_closed.jpg")).astype(np.float32)
    L = A.mean(2)
    cx, cy, R, FY = 1281.5, 696.0, 119.0, 0.98       # the chrome ring's outside edge (DZ-3, seen almost straight down)
    M = np.float32([[R / 256, 0, cx - R], [0, R * FY / 256, cy - R * FY]])
    out = cv2.warpAffine(A, M, (512, 512), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)
    img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
    yy, xx = np.mgrid[0:512, 0:512]
    rr = np.hypot(xx - 256, yy - 256)
    a = np.asarray(img).astype(np.float32)
    white = np.median(a[(rr < 200) & (a.mean(2) > 200)], 0)
    a[rr < 204] = white                              # the dome (r 96 px of the ring's 119) is plain white but for the words
    img = Image.fromarray(a.astype(np.uint8))
    b = ink_box(L, (1228, 676, 1350, 702), dark=True, k=6)
    to = lambda x, y: ((x - cx) * 256 / R + 256, (y - cy) * 256 / (R * FY) + 256)
    (x0, y0), (x1, y1) = to(b[0], b[1]), to(b[2], b[3])
    split = x0 + (x1 - x0) * 0.40                    # "Wind" in bold italic, "JetDry" in italic (DZ-3)
    set_text(img, "Wind", ARIAL_BI, (x0, y0, split - 2, y1), (52, 52, 56))
    set_text(img, "JetDry", SUP + "Arial Italic.ttf", (split + 2, y0, x1, y1), (52, 52, 56))
    save(img, "disc.jpg", q=90)
    print("disc words", [round(v, 1) for v in (x0, y0, x1, y1)])


# ── the inside, from DZ-4 (lids open, straight down): the Roller Jet pulsator (centre (867, 763), rim ~150 px) and the spin
# basket's floor (centre (1280, 740), wall ~140 px); each square taken so the rim lands at 240 px of a 512 px texture ──
def inside():
    A = np.asarray(load("top_open.jpg")).astype(np.float32)
    # the spin basket's floor sits low and toward the front-left of its rim in DZ-4: centre (1242, 790), ~64 px to keep the rim and walls out
    for name, (cx, cy, r) in {"pulsator.jpg": (867.0, 763.0, 150.0), "basket.jpg": (1242.0, 790.0, 64.0)}.items():
        R = r * 256 / 240
        M = np.float32([[R / 256, 0, cx - R], [0, R / 256, cy - R]])
        out = cv2.warpAffine(A, M, (512, 512), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)
        save(Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)), name, q=86)


# ── the back, from DZ-11 (straight on): the white body's back (its service cover, louvres, stickers) and the burgundy base's
# back (the cord's exit, the drain outlet, the plug's holder), each straightened from its corners ──
def back():
    A = np.asarray(load("back.jpg")).astype(np.float32)
    L = A.mean(2)

    def edges(r):
        d = np.where(L[r] < 238)[0]
        return d.min(), d.max() + 1
    out = {}
    for name, (r0, r1, W, H) in {"back_body.jpg": (312, 878, 798, 438), "back_base.jpg": (884, 1212, 760, 255)}.items():
        t0, t1 = edges(r0); b0, b1 = edges(r1)
        src = np.float32([[t0, r0], [t1, r0], [b1, r1], [b0, r1]])
        w, h = round(W * 1.3), round(H * 1.3)
        Hm = cv2.getPerspectiveTransform(src, np.float32([[0, 0], [w, 0], [w, h], [0, h]]))
        img = cv2.warpPerspective(A, Hm, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        save(Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)), name, q=84)
        out[name] = src.tolist()
    print("back corners", out)


# ── the lids' front skirts, from g1 (front.jpg, straight on, 0.975 px/mm across, the middle at x 1004.5): LG's smoked burgundy
# shows the lids' inner ribs through it as a row of dark cells under the bright front edge, a rib every 53.4 mm (g1: ribs at x 792,
# 844 ... 1210, one on the split between the lids at 1054 = +50.8 mm), over a lighter lip. Redrawn at 4 px/mm from the photo's
# own colours, sampled per lid: each cell's shading top to bottom, the ribs', the lip's. The builder's lid fronts run x -357.3 to
# +44.5 mm (wash) and +55.5 to +357.5 mm (spin), 62 mm high; LG's own grille stops at its white end pieces (x -273 / +264 mm),
# so on ours the same pitch carries on to each end. One picture: the wash lid's front on top, the spin lid's below. ──
LIDF = {"wash": (-357.3, 44.5), "spin": (55.5, 357.5)}


def lidfront():
    A = np.asarray(load("front.jpg")).astype(np.float32)
    PX, CX = 0.975, 1004.5
    ribs_px = [792, 844, 896, 948, 1000, 1054, 1106, 1158, 1210]
    ribs_mm = [(x - CX) / PX for x in ribs_px]
    pitch = (ribs_mm[-1] - ribs_mm[0]) / (len(ribs_mm) - 1)
    k = 4                                                          # px per mm
    H = 62 * k
    out = Image.new("RGB", (round((LIDF["wash"][1] - LIDF["wash"][0]) * k), 2 * H + 8), (40, 12, 14))
    for row, (name, (x0, x1)) in enumerate(LIDF.items()):
        px0, px1 = (738, 1052) if name == "wash" else (1056, 1262)
        near_rib = np.zeros(A.shape[1], bool)
        for r in ribs_px:
            near_rib[r - 5:r + 6] = True
        cols = [c for c in range(px0 + 6, px1 - 6) if not near_rib[c]]
        cell = A[349:379][:, cols].mean(1)                          # 30 rows: the cells, top to bottom
        rib = np.mean([A[352:377, r - 1:r + 2].mean((0, 1)) for r in ribs_px if px0 < r < px1], 0)
        lip = A[379:390, px0 + 6:px1 - 6].mean(1)                   # 11 rows: the lip's light line and its dark foot
        # ours, top to bottom: the cells over 48 mm, the lip over the last 14 mm
        stretch = lambda p, n: np.stack([np.interp(np.linspace(0, len(p) - 1, n), np.arange(len(p)), p[:, c]) for c in range(3)], 1)
        prof = np.concatenate([stretch(cell, H - 14 * k), stretch(lip, 14 * k)])
        W = round((x1 - x0) * k)
        img = np.repeat(prof[:, None], W, 1)
        xs = x0 + (np.arange(W) + 0.5) / k                           # mm across, in the builder's frame
        d = np.abs(((xs - ribs_mm[5]) + pitch / 2) % pitch - pitch / 2)   # distance to the nearest rib
        w = np.clip(1.0 - (d - 1.0) / 0.75, 0, 1)                   # ribs 2 mm wide, soft 0.75 mm edges
        cells_h = H - 14 * k
        img[:cells_h] = img[:cells_h] * (1 - w[None, :, None]) + rib[None, None] * w[None, :, None]
        out.paste(Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)), (0, row * (H + 8)))
        print(name, "cells", cell[[0, 15, -1]].round(0).tolist(), "rib", rib.round(0).tolist(), "lip", lip[[3, -1]].round(0).tolist())
    print("pitch", round(pitch, 2), "mm, ribs at", [round(m, 1) for m in ribs_mm])
    save(out, "lid_front.jpg")


if __name__ == "__main__":
    for f in (label, console, disc, inside, back, lidfront):
        if not ONLY or f.__name__ in ONLY:
            f()
