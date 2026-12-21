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


def door(front, key, hmm, handle):
    rgb, al = photo(front)
    ys, xs = np.where(al > 128)
    top, bot = int(ys.min()) + 6, 2388
    xl, xr = door_edges(al, int(ys.min()), bot)
    xl += 8; xr -= 8
    wpx = xr - xl
    print(f"   {key}: door x {xl}-{xr} ({wpx} px), rows {top}-{bot} ({bot - top} px)")
    a = rgb.astype(np.float32)
    sx, sy = wpx / 575.0, (bot - top) / (hmm + 0.0)      # picture px per mm across and down at the published size
    sy = (bot - top) / 1240.0                              # the 230 picture's door is 1240 mm (1420 less its 180 mm plinth)
    # the handle (a chrome bar): x 17-59 mm from the left edge, y 83-459 mm under the top (measured on this picture)
    hx0, hx1 = xl + int(6 * sx), xl + int(70 * sx)
    hy0, hy1 = top + int(70 * sy), top + int(470 * sy)
    if key == "steel":
        patch_cols(a, hx0, hy0, hx1, hy1, int(80 * sx))
        patch_rows(a, int(xl + wpx / 2 - 45 * sx), top + int(105 * sy), int(xl + wpx / 2 + 45 * sx), top + int(145 * sy))
    else:
        patch_cols(a, hx0, hy0, hx1, hy1, int(70 * sx))
        script_out(a, int(xl + wpx / 2), top + int(122 * sy), int(45 * sx), int(22 * sy))
    crop = a[top:bot, xl:xr]
    out = cv2.resize(crop, (int(575 * PX_MM), int(hmm * PX_MM)), interpolation=cv2.INTER_AREA)
    save(Image.fromarray(out.clip(0, 255).astype(np.uint8)), f"door_{key}.jpg", q=88)
    return rgb, al


rgb_s, al_s = door("front_steel.webp", "steel", 1141, None)
rgb_w, al_w = door("front_wine.webp", "wine", 1240, None)

# ── the Godrej script, white (the pictures' script is near white), 48 mm wide, on a 60 x 30 mm picture at 12 px per mm ──
logo = Image.open(os.path.join(SITE, "logos/godrej.png")).convert("RGBA")
ink = Image.new("RGBA", logo.size, (244, 244, 246, 0))
ink.putalpha(logo.getchannel("A").point(lambda v: int(v * 0.97)))
ink = ink.crop(ink.getchannel("A").getbbox())
LW = 48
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
json.dump(info, open(os.path.join(OUT, "colours.json"), "w"), indent=1)
print(json.dumps(info))
