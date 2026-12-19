"""Textures for the LG FX1412N9K 12 kg front-load washer (Matte Black), from LG's own photos of this model and its
owner's manual. The cabinet, door, drum, sides and back are the FX1412A5ED's (the same LG chassis: the door, the filter
cover, the feet and the label land in the same places on both models' front photos, and LG's side and rear photos on this
model's page, filed as "fx1412a9k", show the same back as the A5ED's): make_lg_fx1412n9k.mjs reads those textures from
pipeline/tex/lg_fx1412a5ed/. What this script makes is this model's own front: the drawer plate, the round display, the
touch panel, the buttons and the Inverter Direct Drive mark; and the sides, the A5ED's ribbed panel in this model's grey.

usage: python3 tex_lg_fx1412n9k.py <photos dir> <logos dir> <out dir> [--compare <dir>]
  photos: lg_fx1412n9k/  front.jpg (LG gallery 1, straight on, 2010 x 1334; the drawer reads "12kg"),
          manual_p22_panel.png (the control-panel drawing of LG's owner's manual MFL72036425, p.22, 1000 dpi)
  writes <out dir>/lg_fx1412n9k/
  (the BEE label is cut and redrawn separately: tex_bee_label.py / tex_bee_redraw.py, bee_redraw/lg_fx1412n9k.json)

Frame of front.jpg (about +-1 mm): the cabinet's sides x 649.5 and 1360.5 (711 px for 600 mm: 1.185 px/mm), the feet stand
on y 1158, the top edge y 163 (1.1706 px/mm up). Read off it (photo px -> mm from the left edge / up from the floor):
  the drawer plate x 671-903, y 188-299 -> 18.1-213.9 mm, 733.8-828.6 mm (a rounded rectangle with a bright bevel);
  its handle recess x 700-873, y 254-285 -> 43.5-189.5 mm, 745.8-772.3 mm;
  the round display: chrome ring 82 mm across, screen 72 mm, centred x 1009.1 (3.5 mm right of the middle), y 234.7 (788.7 mm);
  the power and start buttons: centres (932, 237) and (1087, 236.4), about 24 mm across;
  the touch panel: x 1130.2-1329.5, y 214.8-262.1 -> 405.7-573.9 mm, 765.3-805.7 mm;
  the Inverter Direct Drive and 10-year marks: x 1267-1339, y 280.7-301 -> 521-582 mm, 732-750 mm.
The touch panel's and the screen's icons are the manual's own drawing (cleaned of its callouts and dotted boxes), fitted to
the photo's panel and screen; lit / unlit as the photo shows them (one lamp lit in each of the three dot columns).
"""
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

Image.MAX_IMAGE_PIXELS = None
PHOTOS, LOGOS, OUT = sys.argv[1:4]
COMPARE = sys.argv[5] if len(sys.argv) > 5 and sys.argv[4] == "--compare" else None
SRC = os.path.join(PHOTOS, "lg_fx1412n9k")
DEST = os.path.join(OUT, "lg_fx1412n9k")
os.makedirs(DEST, exist_ok=True)
if COMPARE:
    os.makedirs(COMPARE, exist_ok=True)
AVENIR = "/System/Library/Fonts/Avenir Next.ttc"
SUP = "/System/Library/Fonts/Supplemental/"
ARIAL_B = SUP + "Arial Bold.ttf"

K = 12.0                              # px per mm on the drawer plate, the touch panel and the screen
PX0, PSX = 649.5, 711 / 600
FLOOR, PSY = 1158.0, 1.1706
DRAWER = (18.1, 733.8, 213.9, 828.6)  # mm: x0, y0, x1, y1 (from the left edge, up from the floor)
TOUCH = (1130.2, 214.8, 1329.5, 262.1)  # photo px
SCREEN_C, SCREEN_R = (1009.1, 234.7), 42.6   # photo px
DRAWER_RGB = (60, 60, 63)             # the photo's plate reads 76 against the front's 88
INK = (196, 198, 202)
LIT = (236, 240, 255)
MED = (170, 166, 172)
DIM = (46, 47, 52)
BLUE = (88, 96, 150)                  # the screen's status icons read dim blue in the photo

PHOTO = Image.open(os.path.join(SRC, "front.jpg")).convert("RGB")
PV = np.asarray(PHOTO).astype(np.float32).mean(2)
MANUAL = os.path.join(SRC, "manual_p22_panel.png")
MK = 4761 / 2576                      # the boxes below were read on a 2576 px wide view of the drawing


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


def ink_box(win, V=PV, k=8, frac=0.5):
    x0, y0, x1, y1 = win
    sub = V[y0:y1, x0:x1]
    up = cv2.resize(sub, ((x1 - x0) * k, (y1 - y0) * k), interpolation=cv2.INTER_CUBIC)
    bg = np.median(np.concatenate([sub[0], sub[-1], sub[:, 0], sub[:, -1]]))
    ys, xs = np.where(up > bg + frac * (up.max() - bg))
    return (x0 + xs.min() / k, y0 + ys.min() / k, x0 + (xs.max() + 1) / k, y0 + (ys.max() + 1) / k)


def text_layer(text, font, index=0):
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
    lay = text_layer(text, font, index).resize((w, h), Image.LANCZOS)
    canvas.paste(Image.new("RGB", lay.size, colour), (round(x0), round(y0)), lay)


def set_nat(canvas, text, font, box, colour, index=0, align="c"):
    x0, y0, x1, y1 = box
    h = max(1, round(y1 - y0))
    lay = text_layer(text, font, index)
    w = max(1, round(lay.width * h / lay.height))
    lay = lay.resize((w, h), Image.LANCZOS)
    x = x0 if align == "l" else (x1 - w if align == "r" else (x0 + x1 - w) / 2)
    canvas.paste(Image.new("RGB", lay.size, colour), (round(x), round(y0)), lay)


# the manual's dotted boxes round the touch panel's groups and its callouts' rings (view px): taken out of the print
DOTTED = [((1383, 405), (2068, 405)), ((1383, 475), (2068, 475)), ((1383, 405), (1383, 475)), ((2068, 405), (2068, 475)),
          ((1932, 253), (2435, 253)), ((2435, 253), (2435, 477)), ((2108, 477), (2435, 477)), ((2108, 358), (2108, 477)),
          ((1932, 358), (2108, 358)), ((1932, 253), (1932, 358))]
CALLOUTS = [(2310, 253), (1735, 480)]


def drawing_ink(box_view):
    """The drawing's white ink inside one of its black parts (box in view px): components, cleaned of the dotted boxes'
    dashes and the callouts' rings."""
    L = np.asarray(Image.open(MANUAL).convert("L"))
    x0, y0, x1, y1 = [round(v * MK) for v in box_view]
    sub = L[y0:y1, x0:x1]
    ink = (sub > 128).astype(np.uint8)
    # the black part itself: everything outside it is paper, not ink
    dark = (sub < 128).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(dark, 8)
    body = lab == (1 + np.argmax(st[1:, 4]))
    cs, _ = cv2.findContours(body.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    filled = np.zeros(body.shape, np.uint8)
    cv2.drawContours(filled, [max(cs, key=cv2.contourArea)], -1, 1, -1)   # the part with its icons' holes filled
    body = cv2.erode(filled, np.ones((9, 9), np.uint8)) > 0
    ink &= body.astype(np.uint8)
    # the dotted boxes painted out along their lines (14 px wide), then the callouts' rings
    for a, b in DOTTED:
        p0 = (round((a[0] - box_view[0]) * MK), round((a[1] - box_view[1]) * MK))
        p1 = (round((b[0] - box_view[0]) * MK), round((b[1] - box_view[1]) * MK))
        cv2.line(ink, p0, p1, 0, 14)
    for m in CALLOUTS:
        cv2.circle(ink, (round((m[0] - box_view[0]) * MK), round((m[1] - box_view[1]) * MK)), 40, 0, -1)
    n, lab, st, _ = cv2.connectedComponentsWithStats(ink, 8)
    keep = np.zeros(n, bool)
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if max(w, h) > 0.6 * max(sub.shape) or a < 45:
            continue                                              # the panel's edge; crumbs of the dotted lines
        keep[i] = True
    return keep[lab] & (ink > 0), (x0, y0), st, lab, keep


def touch_panel():
    """The touch panel: the drawing's panel (view 1320-2470 x 225-502) fitted to the photo's (TOUCH)."""
    box = (1320, 225, 2470, 502)
    ink, (ox, oy), st, lab, keep = drawing_ink(box)
    H, Wd = ink.shape
    x0, y0, x1, y1 = TOUCH
    wmm, hmm = (x1 - x0) / PSX, (y1 - y0) / PSY
    wpx, hpx = round(wmm * K), round(hmm * K)
    # classes: the dots (lamps) - one lit in each column (the photo: column 1 its 4th dot down? -> the photo's lit dots at
    # (1151.8, 231.2), (1184.8, 236.4), (1218.2, 221.2)); the wash icons and the thermometer printed (medium); the options
    # group at the right unlit (dim)
    lit_px = [(1151.8, 231.2), (1184.8, 236.4), (1218.2, 221.2)]
    to_tex = lambda px, py: ((px - x0) / (x1 - x0) * Wd, (py - y0) / (y1 - y0) * H)     # photo px -> drawing px (sub)
    lit_d = [to_tex(*p) for p in lit_px]
    out = {c: np.zeros(ink.shape, np.uint8) for c in ("lit", "med", "dim")}
    n = len(keep)
    for i in range(1, n):
        if not keep[i]:
            continue
        x, y, w, h, a = st[i]
        cx, cy = x + w / 2, y + h / 2
        dot = max(w, h) <= 1.35 * min(w, h) and max(w, h) < 40 and a > 0.6 * w * h
        if dot:
            c = "lit" if any(abs(cx - lx) < 25 and abs(cy - ly) < 25 for lx, ly in lit_d) else "dim"
        elif (cx > 0.55 * Wd and cy < 0.6 * H) or cx > 0.72 * Wd:
            c = "dim"                                             # the options group (unlit in the photo)
        else:
            c = "med"
        sel = lab[y:y + h, x:x + w] == i
        out[c][y:y + h, x:x + w][sel] = 255
    img = Image.new("RGB", (wpx, hpx), (8, 8, 9))
    for c, col in [("dim", DIM), ("med", MED), ("lit", LIT)]:
        lay = Image.fromarray(cv2.GaussianBlur(out[c].astype(np.float32), (0, 0), 0.8).clip(0, 255).astype(np.uint8))
        img.paste(Image.new("RGB", (wpx, hpx), col), (0, 0), lay.resize((wpx, hpx), Image.LANCZOS))
    save(img, "touch.jpg", 88)
    return img


def screen():
    """The round display's screen (72 mm across, at K px/mm): the drawing's status icons (dim blue), the progress bar,
    the programme pill, "AI Wash" and its two settings lines, set on the photo's boxes."""
    rmm = SCREEN_R / PSX
    n = round(2 * rmm * K)
    img = Image.new("RGB", (n, n), (4, 4, 5))
    c0x, c0y = SCREEN_C
    X = lambda px: (px - c0x) / PSX * K + n / 2
    Y = lambda py: (py - c0y) / PSY * K + n / 2
    # the drawing's disc: centre (607, 340) view, the black face 255 view px across its radius; its icons (view 490-730 x 138-178)
    L = np.asarray(Image.open(MANUAL).convert("L"))
    bx = [round(v * MK) for v in (485, 135, 735, 182)]
    sub = L[bx[1]:bx[3], bx[0]:bx[2]]
    ink = (sub > 128).astype(np.uint8) * 255
    s = (SCREEN_R / PSX * K) / (255 * MK)                         # screen px per drawing px
    w, h = round(ink.shape[1] * s), round(ink.shape[0] * s)
    lay = Image.fromarray(ink).resize((w, h), Image.LANCZOS)
    ox = n / 2 + (485 - 607) * MK * s
    oy = n / 2 + (135 - 340) * MK * s
    img.paste(Image.new("RGB", (w, h), BLUE), (round(ox), round(oy)), lay)
    d = ImageDraw.Draw(img)
    # the progress bar (photo x 992-1027, y 213.5): a dotted line, its first lamp lit
    for k in range(18):
        xx = X(992.0 + k * 2.0)
        d.ellipse([xx - 2.2, Y(213.5) - 2.2, xx + 2.2, Y(213.5) + 2.2], fill=(70, 72, 80))
    d.ellipse([X(992.0) - 4, Y(213.5) - 4, X(992.0) + 4, Y(213.5) + 4], fill=LIT)
    # the programme pill (photo 1005.7-1012.5, 218.9-221.6)
    d.rounded_rectangle([X(1005.7), Y(218.9), X(1012.5), Y(221.6)], radius=(Y(221.6) - Y(218.9)) / 2, fill=LIT)
    b = ink_box((986, 223, 1033, 235), frac=0.45)                 # AI Wash
    set_text(img, "AI Wash", AVENIR, (X(b[0]), Y(b[1]), X(b[2]), Y(b[3])), LIT, 5)
    set_nat(img, "Spin 1400", AVENIR, (X(996.0), Y(237.4), X(1022.0), Y(240.6)), LIT, 5)
    set_nat(img, "Temp. 40°C", AVENIR, (X(996.0), Y(242.6), X(1022.0), Y(245.8)), LIT, 5)
    # the drawing's two keys at the foot of the screen (back and OK), unlit
    bx = [round(v * MK) for v in (495, 495, 720, 548)]
    sub = L[bx[1]:bx[3], bx[0]:bx[2]]
    ink = (sub > 128).astype(np.uint8)
    nn, lab, st, _ = cv2.connectedComponentsWithStats(ink, 8)
    for i in range(1, nn):
        x, y, w_, h_, a = st[i]
        if a < 110 and max(w_, h_) <= 16:
            ink[lab == i] = 0                                     # the dotted box's dashes
    w, h = round(ink.shape[1] * s), round(ink.shape[0] * s)
    lay = Image.fromarray(ink * 255).resize((w, h), Image.LANCZOS)
    img.paste(Image.new("RGB", (w, h), DIM), (round(n / 2 + (495 - 607) * MK * s), round(n / 2 + (495 - 340) * MK * s)), lay)
    save(img, "screen.jpg", 90)


def drawer_face():
    """The drawer plate: LG's mark and 12kg; the handle recess is geometry."""
    x0m, y0m, x1m, y1m = DRAWER
    wpx, hpx = round((x1m - x0m) * K), round((y1m - y0m) * K)
    img = Image.new("RGB", (wpx, hpx), DRAWER_RGB)
    X = lambda px: (mm_x(px) - x0m) * K
    Y = lambda py: (y1m - mm_y(py)) * K
    lg = Image.open(os.path.join(LOGOS, "lg.png")).convert("RGBA")
    a = np.asarray(lg)
    ys, xs = np.where(a[..., 3] > 20)
    lg = lg.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    b = ink_box((686, 194, 745, 222), frac=0.4)                   # the LG mark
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
    img.paste(Image.new("RGB", (w, h), (214, 216, 220)), (round(X(b[0])), round(Y(b[1]))), al)
    print("drawer LG mark mm", [round(mm_x(b[0]), 1), round(mm_y(b[3]), 1), round(mm_x(b[2]), 1), round(mm_y(b[1]), 1)])
    b = ink_box((841, 231, 869, 248), frac=0.45)                  # 12kg
    set_text(img, "12kg", AVENIR, (X(b[0]), Y(b[1]), X(b[2]), Y(b[3])), INK, 5)
    print("drawer 12kg mm", [round(mm_x(b[0]), 1), round(mm_y(b[3]), 1), round(mm_x(b[2]), 1), round(mm_y(b[1]), 1)])
    save(img, "drawer.jpg", 88)


MARK_BOX = (520.0, 731.0, 583.0, 751.0)                           # mm: the decal (x from the left edge, y up)


def inverter_mark():
    """INVERTER DIRECT DRIVE MOTOR and LG's 10-year mark, redrawn as a die-cut decal (RGBA: the ink only) on the photo's
    boxes (x 1267-1312 and 1313.6-1338.6, y 280.7-301)."""
    x0m, y0m, x1m, y1m = MARK_BOX
    W_, H_ = round((x1m - x0m) * K), round((y1m - y0m) * K)
    can = Image.new("RGB", (W_, H_), (0, 0, 0))
    X = lambda px: (mm_x(px) - x0m) * K
    Y = lambda py: (y1m - mm_y(py)) * K
    for text, yc, hmm in [("INVERTER", 284.2, 1.2), ("DIRECT DRIVE", 290.2, 2.6), ("MOTOR", 296.0, 1.1)]:
        hp = hmm * PSY / 2
        set_nat(can, text, AVENIR, (X(1268.0), Y(yc - hp), X(1311.0), Y(yc + hp)), (255, 255, 255), 5)
    d = ImageDraw.Draw(can)
    d.line([(X(1313.0), Y(281.5)), (X(1313.0), Y(300.0))], fill=(255, 255, 255), width=max(1, round(0.3 * K)))
    b = ink_box((1314, 279, 1321, 302), frac=0.4)
    set_text(can, "1", ARIAL_B, (X(b[0]), Y(b[1]), X(b[2]), Y(b[3])), (255, 255, 255))
    b = ink_box((1320, 279, 1340, 302), frac=0.4)
    cx_, cy_ = X((b[0] + b[2]) / 2), Y((b[1] + b[3]) / 2)
    rx, ry = (X(b[2]) - X(b[0])) / 2, (Y(b[3]) - Y(b[1])) / 2
    d.ellipse([cx_ - rx, cy_ - ry, cx_ + rx, cy_ + ry], outline=(255, 255, 255), width=max(2, round(1.0 * K)))
    d.ellipse([cx_ - rx * 0.32, cy_ - ry * 0.32, cx_ + rx * 0.32, cy_ + ry * 0.32], fill=(255, 255, 255))
    a = np.asarray(can.convert("L"))
    rgba = np.dstack([np.full(a.shape, 214, np.uint8), np.full(a.shape, 216, np.uint8), np.full(a.shape, 220, np.uint8), a])
    save(Image.fromarray(rgba), "mark.png")


def buttons():
    """The power and start / pause buttons' faces: the IEC power mark and the play / pause mark, light on the buttons' dark
    face (the photo: power ring about 10 mm across, play / pause about 8 x 9 mm; ESTIMATED to 0.5 mm). 20 mm at 12.8 px/mm."""
    k, n = 12.8, 256
    c = n / 2
    for name in ("btn_power.jpg", "btn_start.jpg"):
        big = Image.new("RGB", (n * 4, n * 4), (30, 30, 32))
        d = ImageDraw.Draw(big)
        Kk = 4 * k
        if name == "btn_power.jpg":
            r, w = 4.3 * Kk, 1.0 * Kk
            d.arc([4 * c - r, 4 * c - r + 0.4 * Kk, 4 * c + r, 4 * c + r + 0.4 * Kk], -60, 240, fill=INK, width=round(w))
            d.rounded_rectangle([4 * c - w / 2, 4 * c - 5.2 * Kk, 4 * c + w / 2, 4 * c + 0.2 * Kk], radius=w / 2, fill=INK)
        else:
            x0, h = 4 * c - 4.0 * Kk, 7.4 * Kk
            d.polygon([(x0, 4 * c - h / 2), (x0, 4 * c + h / 2), (x0 + 4.6 * Kk, 4 * c)], outline=INK, width=round(0.9 * Kk))
            for bx in (x0 + 5.6 * Kk, x0 + 7.4 * Kk):
                d.rectangle([bx, 4 * c - h / 2, bx + 0.9 * Kk, 4 * c + h / 2], fill=INK)
        save(big.resize((n, n), Image.LANCZOS), name, 92)


def flatten_light(im, keep=0.7):
    a = np.asarray(im).astype(np.float32) + 1
    lum = a.mean(2)
    h, w = lum.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    xx, yy = xx / w - 0.5, yy / h - 0.5
    Amat = np.stack([np.ones_like(xx), xx, yy, xx * xx, yy * yy, xx * yy], -1).reshape(-1, 6)
    lg = np.log(lum).reshape(-1)
    coef = np.linalg.lstsq(Amat[::7], lg[::7], rcond=None)[0]
    fit = (Amat @ coef).reshape(h, w)
    mean = np.exp(fit.mean())
    out = a * (mean / np.exp(fit))[..., None]
    out = mean * (1 + (out / mean - 1) * keep)
    return out.clip(0, 255).astype(np.uint8), mean


def sides():
    """The ribbed side panels: the chassis's (the FX1412A5ED's side photos DZ-10 / DZ-11, the same panel and ribs) in this
    model's colour: LG's 3/4 photo of FX1412N9K (gallery 8) shows its sides grey like its front (they read 108-134 where
    the A5ED's read 42-66), so the panel is brought up to that brightness."""
    a5 = os.path.join(PHOTOS, "lg_fx1412a5ed")
    for name, f, (x0, y0, x1, y1) in (("side_l.jpg", "DZ-10.jpg", (646, 134, 1341, 1211)), ("side_r.jpg", "DZ-11.jpg", (679, 134, 1374, 1211))):
        im = Image.open(os.path.join(a5, f)).convert("L").convert("RGB").crop((x0, y0, x1, y1))   # grey: no blue cast
        flat, mean = flatten_light(im, 0.4)                       # the ribs' contrast as the grey photo shows it, not the black's
        flat = (flat.astype(np.float32) * (60.0 / mean)).clip(0, 255).astype(np.uint8)
        save(Image.fromarray(flat).resize((round((x1 - x0) * 0.8), round((y1 - y0) * 0.8)), Image.LANCZOS), name, 86)


def compare(touch):
    x0, y0, x1, y1 = TOUCH
    ref = PHOTO.transform(touch.size, Image.EXTENT, (x0, y0, x1, y1), Image.BICUBIC)
    o = Image.new("RGB", (touch.width, touch.height * 2 + 6), "white")
    o.paste(ref, (0, 0))
    o.paste(touch, (0, touch.height + 6))
    o.save(os.path.join(COMPARE, "touch_compare.png"))
    r = SCREEN_R
    cx, cy = SCREEN_C
    sc = Image.open(os.path.join(DEST, "screen.jpg"))
    ref = PHOTO.transform(sc.size, Image.EXTENT, (cx - r, cy - r * PSY / PSX, cx + r, cy + r * PSY / PSX), Image.BICUBIC)
    o = Image.new("RGB", (sc.width * 2 + 6, sc.height), "white")
    o.paste(ref, (0, 0))
    o.paste(sc, (sc.width + 6, 0))
    o.save(os.path.join(COMPARE, "screen_compare.png"))


if __name__ == "__main__":
    t = touch_panel()
    screen()
    drawer_face()
    inverter_mark()
    buttons()
    sides()
    if COMPARE:
        compare(t)
