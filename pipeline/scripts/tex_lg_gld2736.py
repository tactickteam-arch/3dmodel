"""Textures for the LG GLD2736Y.. 261 L direct-cool single-door refrigerator, in its three colours.

usage: python3 -I tex_lg_gld2736.py <photos dir> <logos dir> <out dir>
  photos: lg_gld2736/<suffix>/  LG India's gallery for each code (ybbw Blue Waterlily, ybrw Red Waterlily, ybpz Shiny
          Steel): the straight-on front (ybbw 2010x1334-1.jpg, the others 2010x1334-1-v.jpg); ybbw/2010x1334-2.jpg the
          energy label (the same label on every colour: Model No. GLD273); ybbw/DZ-07.jpg the inside close-up (the control
          panel and the sticker on the freezer flap); ybbw/DZ-09.jpg the rear (the same back on every colour)
  logos:  lg.png (its layout; the marks are drawn from pipeline/sources/logos/lg.svg)
  writes <out dir>/lg_gld2736/:
    door_<finish>.jpg        each colour's door face, from that colour's own front photo (the handle's chrome loop, the
                             lock, the LG mark and the energy label taken out: they are modelled or decals)
    lgmark_dark.png, lgmark_light.png, rear.jpg, rear_paths.json, panel.jpg, sticker.jpg, knob.jpg
    print_fastfreeze.png, print_coolfresh.png
    colours.json             colours read off the photos for the builder
  and pipeline/sources/photos/lg_gld2736/bee_cut_label.png, the energy label cut out of LG's picture, which
  tex_bee_redraw.py (bee_redraw/lg_gld2736.json) redraws sharp into <out dir>/lg_gld2736/label.png

On LG's three fronts the fridge stands at a slightly different place and scale, so the door's box is measured on each
photo: its columns at the middle rows, its first row under the door's top cap and its bottom row (where the dark gap over the feet starts). The
door's features sit at the same fraction of the door on all three (checked on the overlay this script writes to the
scratch folder given by GLD_DEBUG). Door: 589 x 1494 mm; the texture 640 x 1624 px.
"""
import json
import os
import site
import sys
from collections import deque

site.addsitedir(os.path.expanduser("~/Library/Python/3.9/lib/python/site-packages"))  # run with -I: only this folder is added
import cv2  # noqa: E402
import numpy as np  # noqa: E402
from PIL import Image, ImageDraw, ImageFilter, ImageFont  # noqa: E402

PHOTOS, LOGOS, OUT = sys.argv[1:4]
SRC = os.path.join(PHOTOS, "lg_gld2736")
D = os.path.join(OUT, "lg_gld2736")
DBG = os.environ.get("GLD_DEBUG")
os.makedirs(D, exist_ok=True)
FONT = "/System/Library/Fonts/Avenir Next.ttc"
FIN = {"blue_waterlily": "ybbw", "red_waterlily": "ybrw", "shiny_steel": "ybpz"}
FRONTS = {"ybbw": "2010x1334-1.jpg", "ybrw": "2010x1334-1-v.jpg", "ybpz": "2010x1334-1-v.jpg"}
# on each front photo: the door's columns at the middle rows, its top row and the row where the dark gap under it starts
FRONT = {
    "ybbw": dict(x0=805, x1=1203, top=151, bot=1153),
    "ybrw": dict(x0=802, x1=1204, top=157, bot=1159),
    "ybpz": dict(x0=803, x1=1206, top=157, bot=1158),
}
# boxes (u0, v0, u1, v1: fractions of the door, u across from its left edge, v down from its top) of what is taken out of
# each front: LG's mark and the energy label (decals), the Blaze handle's chrome loop and its two posts (modelled)
MARKS = {"ybbw": (0.440, 0.034, 0.545, 0.062), "ybrw": (0.450, 0.028, 0.550, 0.058), "ybpz": (0.432, 0.028, 0.542, 0.058)}
LABELS = {"ybbw": (0.712, 0.020, 0.860, 0.138), "ybrw": (0.702, 0.025, 0.850, 0.140), "ybpz": (0.775, 0.025, 0.933, 0.143)}
HANDLE = {"ybbw": (0.058, 0.048, 0.147, 0.350), "ybrw": (0.063, 0.038, 0.150, 0.338), "ybpz": (0.056, 0.038, 0.162, 0.341)}
LOCKS = {"ybbw": (0.100, 0.383), "ybrw": (0.102, 0.376), "ybpz": (0.099, 0.371)}
DW, DH = 640, 1624          # the door face, 589 x 1494 mm
LOCK_R = 0.022              # the key lock's radius in u (modelled)
EDGE_U = 0.10               # the door's rounded sides: the outer 59 mm each side carry LG's highlight bands
# each colour's door is held at gain * photo - lift, tuned on the render as a ratio to the energy label's white
SHADE = {"blue_waterlily": (0.77, -1.5), "red_waterlily": (0.73, -7), "shiny_steel": (0.86, 0)}
BANDS_KEPT = {"shiny_steel": 0.7}
colours = {}


def save(img, name, q=88):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


def photo(suffix, name):
    return np.asarray(Image.open(os.path.join(SRC, suffix, name)).convert("RGB")).astype(np.float32)


def box_mask(shape, b, pad=0.0):
    h, w = shape
    u0, v0, u1, v1 = b
    m = np.zeros((h, w), bool)
    m[max(0, int((v0 - pad) * h)):int((v1 + pad) * h) + 1, max(0, int((u0 - pad) * w)):int((u1 + pad) * w) + 1] = True
    return m


def door_crop(a, g):
    c = a[g["top"]:g["bot"], g["x0"]:g["x1"] + 1]
    return cv2.resize(c, (DW, DH), interpolation=cv2.INTER_CUBIC)


def inpaint(img, mask, r=6):
    u8 = np.clip(img, 0, 255).astype(np.uint8)
    out = cv2.inpaint(cv2.cvtColor(u8, cv2.COLOR_RGB2BGR), mask.astype(np.uint8) * 255, r, cv2.INPAINT_TELEA)
    return cv2.cvtColor(out, cv2.COLOR_BGR2RGB).astype(np.float32)


def flatten_edges(img, keep, kept=0.0):
    """Take the studio light of the rounded sides out (the model's own curve shades them): each edge column's lift over
    the flat face next to the curve, one figure per column (LG's strip lights run the door's full height), the median
    over the plain door's rows (print, handle, mark and label left out), is taken off."""
    h, w = img.shape[:2]
    img = img.copy()
    e0 = int(0.022 * w)
    img[:, :e0] = img[:, e0:e0 + 1]
    img[:, w - e0:] = img[:, w - e0 - 1:w - e0]
    z = int(EDGE_U * w)
    hl = np.zeros((w, 3), np.float32)
    rows = keep[:, z:z + 16].all(1) & keep[:, w - z - 16:w - z].all(1)
    rows[:int(0.04 * h)] = False
    rows[int(0.97 * h):] = False
    for ch in range(3):
        P = img[..., ch]
        ref = {"l": np.median(P[:, z:z + 16], 1), "r": np.median(P[:, w - z - 16:w - z], 1)}
        for side, cols in (("l", range(0, z)), ("r", range(w - z, w))):
            for c in cols:
                m = rows & keep[:, c]
                hl[c, ch] = np.median((P[:, c] - ref[side])[m]) if m.sum() > 50 else 0
    hl = cv2.GaussianBlur(hl[None], (0, 0), sigmaX=1.5)[0]
    colours.setdefault("edge_highlight_taken_out", []).append([round(float(hl[:z].mean(1).max()), 1), round(float(hl[w - z:].mean(1).max()), 1)])
    return np.clip(img - (1 - kept) * hl[None, :, :], 0, 255)


def streaks(w, h, contrast, seed):
    r = np.random.default_rng(seed)
    n = r.normal(0, 1, (h, w)).astype(np.float32)
    n = cv2.GaussianBlur(n, (0, 0), sigmaX=0.7, sigmaY=30)
    return n / n.std() * contrast


def doors():
    dbg = []
    for fin, suf in FIN.items():
        a = photo(suf, FRONTS[suf])
        g = FRONT[suf]
        c = door_crop(a, g)
        shape = c.shape[:2]
        corner = np.zeros(shape, bool)
        corner[:int(0.03 * DH)] = c[:int(0.03 * DH)].min(2) > 228
        loop = box_mask(shape, HANDLE[suf], 0.004)
        lock = np.zeros(shape, np.uint8)
        cv2.circle(lock, (int(LOCKS[suf][0] * DW), int(LOCKS[suf][1] * DH)), int(LOCK_R * DW) + 3, 1, -1)
        decals = box_mask(shape, MARKS[suf], 0.008) | box_mask(shape, LABELS[suf], 0.014)
        out = corner | loop | (lock > 0) | decals
        keep = ~out
        clean = inpaint(flatten_edges(c, keep, BANDS_KEPT.get(fin, 0)), cv2.dilate(out.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0)
        if fin == "shiny_steel":
            # the plain steel: the median of every row times the median of every column (LG's light shape, nothing else)
            # and fine vertical streaks at the strength measured on the photo
            L = clean.mean(2)
            rowmed = np.array([np.median(clean[y][keep[y]], axis=0) if keep[y].sum() > 20 else [np.nan] * 3 for y in range(DH)])
            ok = np.isfinite(rowmed[:, 0])
            rowmed = np.stack([np.interp(np.arange(DH), np.where(ok)[0], rowmed[ok, ch]) for ch in range(3)], 1).astype(np.float32)
            rowmed = cv2.GaussianBlur(rowmed[:, None, :], (1, 0), sigmaX=0.1, sigmaY=8)[:, 0, :]
            colmed = np.array([np.median(L[:, x][keep[:, x]]) for x in range(DW)])
            colmed = cv2.GaussianBlur(colmed[None, :].astype(np.float32), (0, 0), sigmaX=3)[0]
            field = rowmed[:, None, :] * (colmed / np.median(colmed))[None, :, None]
            detail = (L - cv2.GaussianBlur(L, (0, 0), 6))[keep]
            k = float(np.std(detail))
            colours["streak_contrast"] = round(k, 2)
            img = field + streaks(DW, DH, k, 2736)[..., None]
        else:
            img = clean
        colours.setdefault("door_photo_median", {})[fin] = [round(float(v)) for v in np.median(c[keep], 0)]
        img = img * SHADE[fin][0] - SHADE[fin][1]
        save(Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)), f"door_{fin}.jpg", 88)
        mk = c[box_mask(shape, MARKS[suf])].mean(1)
        sel = c[box_mask(shape, MARKS[suf])][mk <= np.percentile(mk, 15)] if fin == "shiny_steel" else c[box_mask(shape, MARKS[suf])][mk >= np.percentile(mk, 85)]
        colours.setdefault("mark_photo", {})[fin] = [round(float(v)) for v in sel.mean(0)]
        colours.setdefault("label_white_photo", {})[fin] = [round(float(v)) for v in np.percentile(c[box_mask(shape, LABELS[suf])].reshape(-1, 3), 99, axis=0)]
        if DBG:
            o = Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)).convert("RGB")
            dr = ImageDraw.Draw(o)
            for b, col in ((HANDLE[suf], "red"), (MARKS[suf], "cyan"), (LABELS[suf], "lime")):
                dr.rectangle([b[0] * DW, b[1] * DH, b[2] * DW, b[3] * DH], outline=col, width=2)
            r = LOCK_R * DW
            dr.ellipse([LOCKS[suf][0] * DW - r, LOCKS[suf][1] * DH - r, LOCKS[suf][0] * DW + r, LOCKS[suf][1] * DH + r], outline="magenta", width=2)
            dr.line([EDGE_U * DW, 0, EDGE_U * DW, DH], fill="orange")
            dr.line([(1 - EDGE_U) * DW, 0, (1 - EDGE_U) * DW, DH], fill="orange")
            dbg.append(o)
            dbg.append(Image.open(os.path.join(D, f"door_{fin}.jpg")).convert("RGB"))
    if DBG:
        sheet = Image.new("RGB", (DW * len(dbg) // 2, DH // 2), "white")
        for i, o in enumerate(dbg):
            sheet.paste(o.resize((DW // 2, DH // 2)), (i * DW // 2, 0))
        sheet.save(os.path.join(DBG, "gld2736_door_overlay.jpg"), quality=85)


def lg_hi(canvas_w):
    """LG's mark drawn sharp from pipeline/sources/logos/lg.svg in logos/lg.png's layout (tex_lg_mark.py)."""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import tex_lg_mark
    return np.asarray(tex_lg_mark.lg_hi(LOGOS, canvas_w)).astype(float)


def lgmarks():
    """The LG mark on the door: dark grey on the steel, light on the printed doors (both read off the fronts)."""
    lg = lg_hi(1000)    # 72 mm wide on the door: about 14 px per mm
    lg[..., 3] *= 1 - np.clip((lg[..., :3].min(2) - 150) / 70, 0, 1)
    for name, fin in (("lgmark_dark", "shiny_steel"), ("lgmark_light", "blue_waterlily")):
        col = [v * (0.72 if name == "lgmark_dark" else 1) for v in colours["mark_photo"][fin]]
        mk = np.zeros(lg.shape, np.uint8)
        mk[..., :3] = [int(v) for v in col]
        mk[..., 3] = (lg[..., 3] * 0.95).clip(0, 255).astype(np.uint8)
        save(Image.fromarray(mk), name + ".png")


def label():
    """LG's energy label for this model (2026-28 series, Model No. GLD273, 261 L, 157 units/yr), die-cut out of LG's
    picture; tex_bee_redraw.py redraws it sharp from this cut-out."""
    src = Image.open(os.path.join(SRC, "ybbw", "2010x1334-2.jpg")).convert("RGB")
    lab = src.crop((470, 182, 962, 1103)).convert("RGBA")
    px = lab.load()
    w, h = lab.size
    seen = np.zeros((h, w), bool)
    q = deque([(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)])
    while q:
        x, y = q.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or seen[y, x]:
            continue
        r, g, bl, _ = px[x, y]
        if min(r, g, bl) < 236:
            continue
        seen[y, x] = True
        px[x, y] = (r, g, bl, 0)
        q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    alpha = lab.getchannel("A").filter(ImageFilter.MinFilter(3))
    lab.putalpha(alpha)
    lab = lab.crop(alpha.getbbox())
    alpha = lab.getchannel("A").point(lambda v: 255 if v > 128 else 0)
    lab = lab.convert("RGB").quantize(colors=64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGBA")
    lab.putalpha(alpha)
    p = os.path.join(SRC, "bee_cut_label.png")
    lab.save(p, optimize=True)
    print("wrote", p, lab.size)


def rear():
    """LG's rear photo (ybbw DZ-09): the cabinet's back from its top (row 85) to the bottom of the base tray (row 1247),
    x 772-1235, with the grey power cord painted out between the compressor bay and the clamp on the side plate (it is
    modelled; its path goes to rear_paths.json)."""
    im = Image.open(os.path.join(SRC, "ybbw", "DZ-09.jpg")).convert("RGB")
    x0, y0, x1, y1 = 772, 85, 1235, 1247
    cord = [(852, 1126), (846, 1118), (836, 1112), (822, 1108), (808, 1105), (796, 1102), (786, 1100)]
    bgr = cv2.cvtColor(np.asarray(im), cv2.COLOR_RGB2BGR)
    mask = np.zeros(bgr.shape[:2], np.uint8)
    cv2.polylines(mask, [np.array(cord, np.int32)], False, 255, thickness=9)
    bgr = cv2.inpaint(bgr, mask, 5, cv2.INPAINT_TELEA)
    clean = Image.fromarray(cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB))
    back = clean.crop((x0, y0, x1 + 1, y1))
    save(back.resize((back.width * 3 // 4, back.height * 3 // 4), Image.LANCZOS), "rear.jpg", 84)
    paths = {"note": "u from the crop's left edge (the fridge's right side, +x, seen from behind), v from the top; the plate spans the crop",
             "crop_px": [x0, y0, x1, y1],
             "cord": [[round((x - x0) / (x1 - x0), 4), round((y - y0) / (y1 - y0), 4)] for x, y in cord]}
    with open(os.path.join(D, "rear_paths.json"), "w") as f:
        json.dump(paths, f, indent=1)


def font(px, face=5):
    return ImageFont.truetype(FONT, int(px), index=face)


def word(img, text, cx, cy, height_px, face, col, max_w=None):
    S = 4
    f = font(height_px * S * 1.45, face)
    tmp = Image.new("L", (int(len(text) * height_px * S * 1.6) + 40, int(height_px * S * 3)), 0)
    ImageDraw.Draw(tmp).text((20, height_px * S * 0.4), text, font=f, fill=255)
    tmp = tmp.crop(tmp.getbbox())
    k = height_px / tmp.height
    w = tmp.width * k
    if max_w and w > max_w:
        k *= max_w / w
        w = max_w
    tmp = tmp.resize((max(1, round(w)), max(1, round(tmp.height * k))), Image.LANCZOS)
    layer = Image.new("RGBA", tmp.size, col[:3] + (0,))
    layer.putalpha(tmp.point(lambda v: v * col[3] // 255))
    img.alpha_composite(layer, (round(cx - tmp.width / 2), round(cy - tmp.height / 2)))


def prints():
    """The words LG prints inside, read off DZ-05 and DZ-07: "Fast Freezing Zone" across the freezer box's back and
    "Cool & Fresh Zone" on the chiller tray's front. Set in Avenir Next Demi Bold, grey as on the photos, 12 px per mm."""
    S = 12
    for name, text, wmm, hmm, col in (("print_fastfreeze", "Fast Freezing Zone", 126, 14, (88, 90, 96, 235)),
                                      ("print_coolfresh", "Cool & Fresh Zone", 122, 14, (96, 98, 104, 235))):
        img = Image.new("RGBA", (wmm * S, hmm * S), (0, 0, 0, 0))
        word(img, text, wmm * S / 2, hmm * S / 2, hmm * S * 0.62, 2, col, max_w=wmm * S - 2)
        save(img, name + ".png")


def panel():
    """The control panel beside the freezer box (DZ-07, x 1230-1355, rows 245-600, 1.44 px per mm): its knob table
    ("Cooling Control"), the dial's printed scale, the defrost box and "Lamp 10W", with Hindi lines too small to read at
    the photo's resolution; so it stays the photograph (enlarged 4x, not redrawn: nothing is guessed). The knob and the
    lamp's cover are modelled, so they are painted out. Also the sticker on the freezer flap (x 1122-1224, rows 450-558),
    unreadable too, kept as the photograph."""
    im = np.asarray(Image.open(os.path.join(SRC, "ybbw", "DZ-07.jpg")).convert("RGB"))
    x0, y0, x1, y1 = 1230, 245, 1355, 600
    c = im[y0:y1, x0:x1].copy()
    bgr = cv2.cvtColor(c, cv2.COLOR_RGB2BGR)
    m = np.zeros(c.shape[:2], np.uint8)
    cv2.circle(m, (1300 - x0, 327 - y0), 30, 255, -1)                     # the knob (r 28 px) and its shadow
    cv2.rectangle(m, (1266 - x0, 512 - y0), (1337 - x0, y1 - y0), 255, -1)  # the lamp's cover
    bgr = cv2.inpaint(bgr, m, 5, cv2.INPAINT_TELEA)
    p = Image.fromarray(cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB))
    p = p.resize((p.width * 4, p.height * 4), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 60, 2))
    save(p, "panel.jpg", 88)
    s = Image.fromarray(im[450:559, 1122:1225])
    save(s.resize((s.width * 4, s.height * 4), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 60, 2)), "sticker.jpg", 88)
    # the knob's face: white, a short dark pointer at the top (DZ-07), the dark grey defrost button is modelled
    k = Image.new("RGB", (256, 256), (246, 246, 247))
    d = ImageDraw.Draw(k)
    d.rounded_rectangle([124, 22, 132, 44], radius=3, fill=(70, 72, 78))
    save(k, "knob.jpg", 90)
    colours["panel_px"] = [x0, y0, x1, y1]


def main():
    doors()
    lgmarks()
    label()
    rear()
    prints()
    panel()
    with open(os.path.join(D, "colours.json"), "w") as f:
        json.dump(colours, f, indent=1)
    print(json.dumps(colours))


main()
