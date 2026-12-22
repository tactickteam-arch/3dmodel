"""Textures for the Godrej Edge Marvel single doors RD EMARVEL 207BN (184 L, Steel) and RD EMARVEL 230DN (207 L, Wine), written to
pipeline/tex/godrej_emarvel/.

usage: python3 -I pipeline/scripts/tex_godrej_emarvel.py
Godrej shows no page for either code (private/research/godrej_emarvel/NOTES.md): the pictures are Godrej's own for the closest
Edge Marvel pages (pipeline/sources/photos/godrej_emarvel/, 2754 x 3084 transparent, SOURCES.txt):
  front_steel.webp   Fossil Steel front (the 230 body: door rows 409-2392, plinth under it)
  front_wine.webp    Fusion Wine front of the 230CN page
  iso_*.webp         left 3/4 views (side and plinth colours)
  rear.webp          the rear picture on both CN pages (wire condenser, compressor bay)
Writes:
  door_steel.jpg (575 x 1141 mm), door_wine.jpg (575 x 1240 mm)   each door cut from its front picture at 1.6 px per mm, the
                     handle and Godrej's script painted out (the builder puts a 3D handle and a sharp script back)
  logo.png           the Godrej script, white, 12 px per mm, on a 60 x 30 mm picture
  rear_207.jpg, rear_230.jpg   the rear sheet and open bay (the 230's stretched between its top and its bay)
  colours.json       sampled side, top and plinth colours
"""
import json
import os
import site
import sys

sys.path.append(site.getusersitepackages())
import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(HERE, "..", ".."))
SRC = os.path.join(SITE, "pipeline/sources/photos/godrej_emarvel")
OUT = os.environ.get("GE_OUT") or os.path.join(SITE, "pipeline/tex/godrej_emarvel")
os.makedirs(OUT, exist_ok=True)
PX_MM = 1.6
info = {}


def save(img, name, q=88):
    p = os.path.join(OUT, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True, subsampling=0)
    print("wrote", name, img.size, os.path.getsize(p) // 1024, "KB")


def photo(name):
    im = Image.open(os.path.join(SRC, name)).convert("RGBA")
    a = np.asarray(im)[:, :, 3]
    bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
    bg.alpha_composite(im)
    return np.asarray(bg.convert("RGB")).copy(), a


def door_edges(al, y0, y1):
    """the door's left and right edge: the median over rows of the first and last opaque column"""
    xs0, xs1 = [], []
    for y in range(y0 + 300, y1 - 300, 25):
        c = np.where(al[y] > 128)[0]
        xs0.append(c.min()); xs1.append(c.max())
    return int(np.median(xs0)), int(np.median(xs1))


def patch_cols(a, x0, y0, x1, y1, dx, feather=14):
    """paint a box out with the same rows from dx pixels to its right (the steel's hairline runs across the door)"""
    src = a[y0:y1, x0 + dx:x1 + dx].copy()
    m = np.zeros((y1 - y0, x1 - x0), np.float32)
    m[feather:-feather, feather:-feather] = 1
    m = cv2.GaussianBlur(m, (0, 0), feather / 1.5)[..., None]
    a[y0:y1, x0:x1] = a[y0:y1, x0:x1] * (1 - m) + src * m


def patch_rows(a, x0, y0, x1, y1, feather=6):
    h = y1 - y0
    src = a[y0 + h + 6:y1 + h + 6, x0:x1].copy()
    m = np.zeros((h, x1 - x0), np.float32)
    m[feather:-feather, feather:-feather] = 1
    m = cv2.GaussianBlur(m, (0, 0), feather / 1.5)[..., None]
    a[y0:y1, x0:x1] = a[y0:y1, x0:x1] * (1 - m) + src * m


def script_out(a, cx, cy, rx, ry):
    """paint Godrej's script (thin bright strokes) out of a printed door"""
    box = a[cy - ry:cy + ry, cx - rx:cx + rx].copy().astype(np.uint8)
    gs = cv2.cvtColor(box, cv2.COLOR_RGB2GRAY)
    med = cv2.medianBlur(gs, 31)
    m = (((box.min(2) > 150) | ((gs.astype(np.int16) - med.astype(np.int16)) > 30)) & (gs > 100)).astype(np.uint8) * 255
    m = cv2.dilate(m, np.ones((9, 9), np.uint8))
    a[cy - ry:cy + ry, cx - rx:cx + rx] = cv2.inpaint(box, m, 5, cv2.INPAINT_TELEA)


def first_full_row(al, xl, xr, y0):
    """the door's top is an arch in the picture: the first row that is opaque across the whole width (above it the corners
    are the white backdrop, which showed as a white band along the top of the 3D door)"""
    for y in range(y0, y0 + 260):
        if (al[y, xl:xr] > 200).mean() >= 0.995:
            return y
    raise SystemExit("no full row")


def chrome_mask(rgb, x0, y0, w, h, kind):
    """the handle's chrome (bright, not the wine / dark steel) inside a box, as a mask over the whole picture"""
    reg = rgb[y0:y0 + h, x0:x0 + w].astype(int)
    mx, mn = reg.max(2), reg.min(2)
    m = ((mn > 90) & (mx - mn < 70)) if kind == "wine" else ((mx > 100) & (mx - mn < 25))
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    nl, lab, st, _ = cv2.connectedComponentsWithStats(m)
    k = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    full = np.zeros(rgb.shape[:2], np.uint8)
    full[y0:y0 + h, x0:x0 + w] = (lab == k)
    return full


def inpaint_soft(a, m, radius=9, scale=4):
    """fill the masked pixels from their surroundings (smooth print), feathered at the mask's edge"""
    ys, xs = np.where(m > 0)
    y0, y1, x0, x1 = max(ys.min() - 40, 0), ys.max() + 40, max(xs.min() - 40, 0), xs.max() + 40
    box = a[y0:y1, x0:x1].clip(0, 255).astype(np.uint8)
    mm = m[y0:y1, x0:x1]
    sm = cv2.resize(box, None, fx=1 / scale, fy=1 / scale, interpolation=cv2.INTER_AREA)
    ms = cv2.resize(mm, (sm.shape[1], sm.shape[0]), interpolation=cv2.INTER_NEAREST)
    fill = cv2.inpaint(sm, ms, radius, cv2.INPAINT_TELEA)
    fill = cv2.resize(fill, (box.shape[1], box.shape[0]), interpolation=cv2.INTER_CUBIC).astype(np.float32)
    soft = cv2.GaussianBlur(mm.astype(np.float32), (0, 0), 6)[..., None].clip(0, 1)
    a[y0:y1, x0:x1] = a[y0:y1, x0:x1] * (1 - soft) + fill * soft


def door(front, key, hmm, logo_xy):
    rgb, al = photo(front)
    ys, xs = np.where(al > 128)
    mid = np.where(al[1200] > 128)[0]
    xl, xr = int(mid.min()), int(mid.max())
    top = first_full_row(al, xl, xr, int(ys.min())) + 6
    bot = 2388
    xl += 8; xr -= 8
    wpx = xr - xl
    print(f"   {key}: door x {xl}-{xr} ({wpx} px), rows {top}-{bot} ({bot - top} px)")
    a = rgb.astype(np.float32)
    sx = wpx / 575.0
    sy = (bot - top) / float(hmm)
    # the handle (chrome) with the dark recess it sits in: painted out of the print, the builder puts a 3D handle back
    hm = chrome_mask(rgb, xl, top + 40, 300, int(hmm * sy * 0.6), key)
    hy, hx = np.where(hm > 0)
    print(f"   {key}: handle x {hx.min()}-{hx.max()} y {hy.min()}-{hy.max()}")
    hm = cv2.dilate(hm, np.ones((41, 41), np.uint8))
    # the recess's shadow falls to the right and below: widen the mask there
    extra = np.zeros_like(hm)
    extra[hy.min() - 10:hy.max() + 30, hx.min() - 25:hx.max() + 45] = 1
    hm = np.maximum(hm, extra)
    if key == "steel":
        # the hairline runs across: copy the same rows from the right (clear of the shadow)
        x0, x1 = int(hx.min()) - 25, int(hx.max()) + 45
        y0, y1 = int(hy.min()) - 10, int(hy.max()) + 30
        src = a[y0:y1, x0 + (x1 - x0) + 8:x1 + (x1 - x0) + 8].copy()
        m = np.zeros((y1 - y0, x1 - x0), np.float32)
        m[10:-10, 10:-10] = 1
        m = cv2.GaussianBlur(m, (0, 0), 6)[..., None]
        a[y0:y1, x0:x1] = a[y0:y1, x0:x1] * (1 - m) + src * m
        # the print's own edge shading (door edge) must stay: restore the left strip where the mask touched it
    else:
        # the print around the handle is a smooth dark wine: fill each row between its clean left and right sides
        # (the right side is ignored where a leaf of the print touches it, so the leaf's pink never bleeds in)
        x0, x1 = int(hx.min()) - 22, int(hx.max()) + 40
        y0, y1 = int(hy.min()) - 46, int(hy.max()) + 52
        L = np.median(a[y0:y1, x0 - 7:x0 - 2], 1)
        R = np.median(a[y0:y1, x1 + 2:x1 + 7], 1)
        bad = np.abs(R - L).sum(1) > 70
        R[bad] = L[bad]
        L = cv2.GaussianBlur(L[:, None, :], (0, 0), 6)[:, 0]
        R = cv2.GaussianBlur(R[:, None, :], (0, 0), 6)[:, 0]
        t = np.linspace(0, 1, x1 - x0)[None, :, None]
        fill = L[:, None, :] * (1 - t) + R[:, None, :] * t
        m = np.zeros((y1 - y0, x1 - x0), np.float32)
        m[10:-10, 10:-10] = 1
        m = cv2.GaussianBlur(m, (0, 0), 6)[..., None]
        a[y0:y1, x0:x1] = a[y0:y1, x0:x1] * (1 - m) + fill * m
    # Godrej's script: painted out (a sharp one is laid over it in 3D, so the picture must carry no trace of it)
    lx, ly, lw, lh = logo_xy
    cx, cy = lx, ly
    rx, ry = int(40 * sx), int(22 * sy)
    box = a[cy - ry:cy + ry, cx - rx:cx + rx].copy().astype(np.uint8)
    if key == "steel":
        h = ry
        src = a[cy + ry + 8:cy + ry + 8 + 2 * ry, cx - rx:cx + rx].copy()
        m = np.zeros((2 * ry, 2 * rx), np.float32)
        m[8:-8, 8:-8] = 1
        m = cv2.GaussianBlur(m, (0, 0), 5)[..., None]
        a[cy - ry:cy + ry, cx - rx:cx + rx] = a[cy - ry:cy + ry, cx - rx:cx + rx] * (1 - m) + src * m
    else:
        gs = cv2.cvtColor(box, cv2.COLOR_RGB2GRAY)
        med = cv2.medianBlur(gs, 31)
        m = (((gs.astype(np.int16) - med.astype(np.int16)) > 14) | (box.min(2) > 120)).astype(np.uint8) * 255
        m = cv2.dilate(m, np.ones((13, 13), np.uint8))
        a[cy - ry:cy + ry, cx - rx:cx + rx] = cv2.inpaint(box, m, 6, cv2.INPAINT_TELEA)
    crop = a[top:bot, xl:xr]
    out = cv2.resize(crop, (int(575 * PX_MM), int(hmm * PX_MM)), interpolation=cv2.INTER_AREA)
    save(Image.fromarray(out.clip(0, 255).astype(np.uint8)), f"door_{key}.jpg", q=88)
    info[f"{key}_door"] = {"top_row": top, "px_per_mm_x": round(sx, 3), "px_per_mm_y": round(sy, 3)}
    return rgb, al


rgb_s, al_s = door("front_steel.webp", "steel", 1141, (1436, 604, 92, 45))
rgb_w, al_w = door("front_wine.webp", "wine", 1240, (1447, 597, 90, 45))

# ── the Godrej script, white (the pictures' script is near white), 48 mm wide, on a 60 x 30 mm picture at 12 px per mm ──
logo = Image.open(os.path.join(SITE, "logos/godrej.png")).convert("RGBA")
ink = Image.new("RGBA", logo.size, (244, 244, 246, 0))
ink.putalpha(logo.getchannel("A").point(lambda v: int(v * 0.97)))
ink = ink.crop(ink.getchannel("A").getbbox())
LW = 54
ink = ink.resize((LW * 12, int(LW * 12 * ink.size[1] / ink.size[0])), Image.LANCZOS)
cv_ = Image.new("RGBA", (60 * 12, 30 * 12), (244, 244, 246, 0))
cv_.alpha_composite(ink, ((cv_.width - ink.width) // 2, (cv_.height - ink.height) // 2))
save(cv_, "logo.png")
info["logo_mm"] = [LW, round(ink.size[1] / 12, 1)]

# ── colours sampled off the 3/4 views: the painted side, the plinth ──
def med(a, x0, y0, x1, y1):
    return [int(v) for v in np.median(a[y0:y1, x0:x1].reshape(-1, 3), 0)]


iw, _ = photo("iso_wine.webp")
ist, _ = photo("iso_steel.webp")
info["wine"] = {"side": med(iw, 950, 1500, 1100, 1900), "plinth": med(iw, 1500, 2520, 1700, 2560)}
info["steel"] = {"side": med(ist, 950, 1500, 1100, 1900), "plinth": med(ist, 1500, 2520, 1700, 2560)}

# ── the rear: the back sheet with its wire condenser and the open compressor bay (the picture on both CN pages) ──
rr, ra = photo("rear.webp")
ys, xs = np.where(ra > 128)
x0, x1, y0, y1 = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())
hsv = cv2.cvtColor(rr, cv2.COLOR_RGB2HSV)
row = hsv[y0 + int((y1 - y0) * 0.4)]
grey = np.where(row[x0:x1, 1] < 70)[0] + x0
gx0, gx1 = int(grey.min()) + 40, int(grey.max()) - 40
print("   rear body", x0, x1, y0, y1, "grey sheet columns", gx0, gx1)
# the yellow rating plates (another model's) and the compressor's label are painted out: blur the yellow patches
yel = ((hsv[..., 0] > 18) & (hsv[..., 0] < 38) & (hsv[..., 1] > 110) & (hsv[..., 2] > 150)).astype(np.uint8) * 255
yel = cv2.dilate(yel, np.ones((15, 15), np.uint8))
sheet = rr[y0 + 30:y1 - 3, gx0:gx1].copy()
ym = yel[y0 + 30:y1 - 3, gx0:gx1]
blur = cv2.GaussianBlur(sheet, (0, 0), 14)
gb = cv2.cvtColor(cv2.cvtColor(blur, cv2.COLOR_RGB2GRAY), cv2.COLOR_GRAY2RGB)
sheet[ym > 0] = (gb[ym > 0] * 0.92).astype(np.uint8)
H0 = sheet.shape[0]
print("   rear sheet", sheet.shape)
# bay: the lowest 15 percent; the top 5 percent (the embossed word) and the coil area between
bay0 = int(H0 * 0.82)
top_part, mid_part, bay_part = sheet[:int(H0 * 0.04)], sheet[int(H0 * 0.04):bay0], sheet[bay0:]
def rez(im, w, h):
    return cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA)
w_out = 640
scale = w_out / sheet.shape[1]
rear207 = rez(np.vstack([top_part, mid_part]), w_out, int((top_part.shape[0] + mid_part.shape[0]) * scale))
save(Image.fromarray(rear207), "rear_207.jpg", q=86)
extra = 1420.0 / 1190.0
mh = int(mid_part.shape[0] * scale * extra)
r230 = np.vstack([rez(top_part, w_out, int(top_part.shape[0] * scale)), rez(mid_part, w_out, mh)])
save(Image.fromarray(r230), "rear_230.jpg", q=86)
save(Image.fromarray(rez(bay_part, w_out, int(bay_part.shape[0] * scale))), "bay.jpg", q=86)
info["rear"] = {"bay_frac": 0.18, "w": w_out, "h207": rear207.shape[0], "h230": r230.shape[0], "hbay": int(bay_part.shape[0] * scale)}

# ── the back wall's shading: Godrej's open picture shows the inside lavender-white (225, 235, 254), darkest right under the
# chiller tray (184, 195, 230) and clearing over about 17 cm; one picture per body, a vertical gradient from the ceiling down ──
def back_wall(key, ceil, step_top, rack_bot):
    n = 512
    ys = ceil - (np.arange(n) + 0.5) / n * (ceil - step_top)
    lit, dark, floor = np.array([225, 235, 254.0]), np.array([184, 195, 230.0]), np.array([221, 233, 252.0])
    t = np.clip((rack_bot - ys) / 0.17, 0, 1)[:, None]
    t = t * t * (3 - 2 * t)
    col = dark * (1 - t) + lit * t
    low = np.clip((0.55 - ys) / 0.3, 0, 1)[:, None]
    col = col * (1 - low) + floor * low
    col[ys > rack_bot] = dark
    img = np.repeat(col[:, None, :], 8, 1).astype(np.uint8)
    save(Image.fromarray(img), f"liner_back_{key}.png")


back_wall("wine", 1.385, 0.28, 1.012)
back_wall("steel", 1.153, 0.28, 0.823)
json.dump(info, open(os.path.join(OUT, "colours.json"), "w"), indent=1)
print(json.dumps(info))
