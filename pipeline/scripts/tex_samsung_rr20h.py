"""Textures for the Samsung RR20H2823.. 183 L direct-cool single-door refrigerator (Stylish Grande design, base stand
drawer, 2026 series), in the two colours Samsung India lists for this model: Midnight Blossom Red (RR20H2823RZ/NL, the
sheet's, the default) and Midnight Blossom Blue (RR20H2823UZ/NL). The body is the RR20C1823's (Samsung's open-door photo
of this model is the RR20C's render, the same outline to the pixel), so this is tex_samsung_rr20.py with this model's own
fronts, its own energy labels, and no Digital Inverter badge (this model's fronts have none).

usage: python3 -I tex_samsung_rr20h.py <photos dir> <logos dir> <out dir> [--debug <scratch dir>]
  photos: samsung_rr20h/  Samsung India's gallery and energy-label images for each code (1920 x 1280 with transparency):
          the straight-on front with the BEE label (<c>_labelp_*), the label itself (<c>_label_*)
  logos:  samsung.png
  writes <out dir>/samsung_rr20h/:
    door_<finish>.jpg   each colour's door face from that colour's own front: the handle and its lock, the SAMSUNG mark and
                        the energy label taken out (they are modelled or decals); the corners outside the door's arched top
                        filled from the print
    stand_<finish>.jpg  the base stand drawer's front, from that colour's front
    mark_light.png      the SAMSUNG wordmark in the fronts' light ink
    print_freeze.png, print_fresh.png, print_temp.png   the inside's printed words, set again sharp
    colours.json        measured numbers the builder reads
  and into <photos dir>/samsung_rr20h/bee_cut_label_<finish>.png each colour's own label cut out of Samsung's picture of
  it (tex_bee_redraw.py then redraws it sharp into label_<finish>.png: bee_redraw/samsung_rr20h_<rz|uz>.json)

Samsung's fronts of this model are the RR20C's render drawn smaller (the silhouette 0.901 of the RR20C front's on RZ, 0.917
on UZ, both axes alike), so the RR20C's template boxes are used through the silhouette's box (mapper).
"""
import json
import os
import site
import sys

site.addsitedir(os.path.expanduser("~/Library/Python/3.9/lib/python/site-packages"))  # run with -I: only this folder is added
import cv2  # noqa: E402
import numpy as np  # noqa: E402
from PIL import Image, ImageDraw, ImageFont  # noqa: E402

PHOTOS, LOGOS, OUT = sys.argv[1:4]
DBG = sys.argv[sys.argv.index("--debug") + 1] if "--debug" in sys.argv else None
P = os.path.join(PHOTOS, "samsung_rr20h")
D = os.path.join(OUT, "samsung_rr20h")
os.makedirs(D, exist_ok=True)
FONT = "/System/Library/Fonts/Avenir Next.ttc"
PAD = 10
DW, DH = 600, 1262                   # the door, 536 x 1128 mm from its crown to its foot (1.12 px per mm)

# the render's measured rows and columns (template: every front but Elegant Inox's), and its silhouette's box
TPL = dict(x0=738, x1=1180, top=39, bot=1092, box=(730, 39, 1186, 1234))
# what is taken out of the print (template pixels, padded): the handle with its lock and its shadow, the SAMSUNG mark,
# the energy label; and the stand's face (the drawer front between its flared sides, from the stand's lip to above the feet)
HANDLE = (756, 124, 805, 497)
MARK = (916, 110, 988, 130)
# the energy label is composited flat on each front, each at its own place and size, so its box is given per front in
# that photo's own pixels (by eye on a 2-3x grid, padded 3 px): RZ 1043-1127 x 158-312, UZ 1043-1132 x 179-339
STAND = (734, 1097, 1184, 1223)
# SHADE: the viewer's light lifts the photo, so each door is saved at SHADE of it (as the RR20C); mark: the wordmark's ink
FRONTS = {
    "midnight_blossom_red": dict(file="rz_labelp_553851602.png", label="rz_label_553851598.png", shade=0.92, mark="light",
                                 labelbox=(1040, 155, 1130, 315)),
    "midnight_blossom_blue": dict(file="uz_labelp_553851683.png", label="uz_label_553851654.png", shade=0.92, mark="light",
                                  labelbox=(1040, 176, 1135, 342)),
}
colours = {"fronts": {}}


def save(img, name, q=88):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


def load_rgba(name):
    return np.asarray(Image.open(os.path.join(P, name)).convert("RGBA"))


def mapper(a):
    """template pixel -> this photo's pixel, from the silhouette's box (the Inox shot is the render drawn larger)"""
    ys, xs = np.where(a[..., 3] > 128)
    bx = (xs.min(), ys.min(), xs.max(), ys.max())
    t = TPL["box"]
    sx, sy = (bx[2] - bx[0]) / (t[2] - t[0]), (bx[3] - bx[1]) / (t[3] - t[1])
    return lambda x, y: (int(round(bx[0] + (x - t[0]) * sx)), int(round(bx[1] + (y - t[1]) * sy)))


def mbox(m, b):
    x0, y0 = m(b[0], b[1])
    x1, y1 = m(b[2], b[3])
    return x0, y0, x1, y1


def door(fin, f):
    a = load_rgba(f["file"])
    m = mapper(a)
    # on black where the photo is clear (outside the outline), then those pixels are filled from the print
    rgb = (a[..., :3].astype(float) * (a[..., 3:] / 255.0)).astype(np.uint8)
    mask = np.zeros(a.shape[:2], np.uint8)
    x0, y0, x1, y1 = mbox(m, MARK)
    mask[y0:y1 + 1, x0:x1 + 1] = 255
    clean = cv2.cvtColor(cv2.inpaint(cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), mask, 6, cv2.INPAINT_TELEA), cv2.COLOR_BGR2RGB)
    # the label sits on the print's plain ground: each column across its box is filled from the print above the label
    # to the print below it (an inpaint left a smeared diamond and pulled the label's white rim in), its sides feathered
    x0, y0, x1, y1 = f["labelbox"]
    x0, y0, x1, y1 = x0 - 4, y0 - 6, x1 + 4, y1 + 6
    Tp, Bt = clean[y0 - 8:y0].astype(float).mean(0), clean[y1 + 1:y1 + 9].astype(float).mean(0)
    Tp, Bt = (cv2.GaussianBlur(v[None], (0, 0), 4).reshape(v.shape) for v in (Tp, Bt))   # the rows' grain would streak down
    t = np.linspace(0, 1, y1 - y0 + 1)[:, None, None]
    fill = Tp[None, x0:x1 + 1] * (1 - t) + Bt[None, x0:x1 + 1] * t
    wgt = np.clip(np.minimum(np.arange(x1 - x0 + 1), np.arange(x1 - x0, -1, -1)) / 4.0, 0, 1)[None, :, None]
    clean[y0:y1 + 1, x0:x1 + 1] = (fill * wgt + clean[y0:y1 + 1, x0:x1 + 1] * (1 - wgt)).astype(np.uint8)
    # the handle stands over the door's left side fall, whose light runs down the door: each row across the handle's box
    # is filled down each column from the print above the handle to the print below it, so the fall's light carries on
    # (an inpaint smeared the fall's dark band into the box)
    x0, y0, x1, y1 = mbox(m, HANDLE)
    Tp, Bt = clean[y0 - 3:y0].astype(float).mean(0), clean[y1 + 1:y1 + 4].astype(float).mean(0)
    t = np.linspace(0, 1, y1 - y0 + 1)[:, None, None]
    clean[y0:y1 + 1, x0:x1 + 1] = (Tp[None, x0:x1 + 1] * (1 - t) + Bt[None, x0:x1 + 1] * t).astype(np.uint8)
    X0, T0 = m(TPL["x0"], TPL["top"])
    X1, B1 = m(TPL["x1"], TPL["bot"])
    crop = clean[T0:B1 + 1, X0:X1 + 1].copy()
    out = (a[T0:B1 + 1, X0:X1 + 1, 3] < 200).astype(np.uint8) * 255
    out[int(out.shape[0] * 0.1):] = 0
    out = cv2.dilate(out, np.ones((5, 5), np.uint8))
    crop = cv2.cvtColor(cv2.inpaint(cv2.cvtColor(crop, cv2.COLOR_RGB2BGR), out, 5, cv2.INPAINT_TELEA), cv2.COLOR_BGR2RGB)
    img = Image.fromarray(crop).resize((DW, DH), Image.LANCZOS)
    arr = np.asarray(img).astype(float) * f["shade"]
    save(Image.fromarray(arr.clip(0, 255).astype(np.uint8)), f"door_{fin}.jpg", q=88)
    # the door's edge colour: the print's ground at the door's left and right edges, mid-height (for the door's sides)
    W, H = crop.shape[1], crop.shape[0]
    edge = np.concatenate([crop[int(H * 0.45):int(H * 0.6), 2:6].reshape(-1, 3), crop[int(H * 0.45):int(H * 0.6), W - 6:W - 2].reshape(-1, 3)])
    colours["fronts"][fin] = {"edge": "#%02x%02x%02x" % tuple(int(v * f["shade"]) for v in np.median(edge, 0))}
    if DBG:
        dbg = Image.fromarray(rgb).convert("RGB")
        d = ImageDraw.Draw(dbg)
        for b in (HANDLE, MARK, STAND):
            d.rectangle(mbox(m, b), outline=(0, 255, 0))
        d.rectangle(f["labelbox"], outline=(0, 255, 0))
        d.rectangle((X0, T0, X1, B1), outline=(255, 255, 0))
        dbg.crop((X0 - 40, T0 - 20, X1 + 40, B1 + 160)).save(os.path.join(DBG, f"rr20h_{fin}_boxes.png"))
    # the stand's face
    s = Image.fromarray(rgb).crop(mbox(m, STAND)).resize((900, 252), Image.LANCZOS)
    save(s, f"stand_{fin}.jpg", q=88)


def mark():
    # Samsung's own wordmark in the inks the fronts show: light grey on the printed doors (Camellia Purple's front, its ink
    # pixels at 82% or more of the box's brightest), dark grey on the Inox door (its darkest 18%)
    # the wordmark from Samsung's SVG, drawn at 12 px per mm of its 69 mm ink (21 Nov; samsung.png gave about 7)
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import tex_samsung_standmark as _smk
    _w = round(69 * 12)
    cov = _smk.wordmark(LOGOS, _w)
    cov = _smk.wordmark(LOGOS, round(_w * _w / cov.shape[1]))     # the SVG has a margin: draw again so the ink is 69 mm
    lg = np.zeros(cov.shape + (4,))
    lg[..., 3] = cov
    out = {}
    for kind, fin in (("light", "midnight_blossom_red"),):
        a = load_rgba(FRONTS[fin]["file"])
        m = mapper(a)
        x0, y0, x1, y1 = mbox(m, MARK)
        box = a[y0:y1, x0:x1, :3].reshape(-1, 3).astype(float)
        lum = box.mean(1)
        sel = box[lum >= 0.82 * lum.max()] if kind == "light" else box[lum <= np.percentile(lum, 18)]
        col = tuple(int(round(v)) for v in sel.mean(0))
        o = np.zeros(lg.shape, np.uint8)
        o[..., :3] = col
        o[..., 3] = (lg[..., 3] * 0.95).clip(0, 255).astype(np.uint8)
        im = Image.fromarray(o)
        im = im.crop(im.getchannel("A").getbbox())
        pad = Image.new("RGBA", (im.width + 2 * PAD, im.height + 2 * PAD), col + (0,))
        pad.paste(im, (PAD, PAD))
        save(pad, f"mark_{kind}.png")
        out[kind] = col
    colours["mark"] = {"ink": out, "aspect": round(im.width / im.height, 4), "padded": [pad.width, pad.height]}


def font(px, face):
    return ImageFont.truetype(FONT, max(4, int(px)), index=face)


def fit_text(d, s, box, face, fill, spacing=None):
    """set s inside box (x0, y0, x1, y1 in px): its capitals' height fitted to the box's height, letter-spaced (never
    stretched) out to the box's width"""
    x0, y0, x1, y1 = box
    h = y1 - y0
    f = font(h * 1.38, face)
    ink = f.getbbox(s)
    k = h / max(1, ink[3] - ink[1])
    f = font(h * 1.38 * k, face)
    widths = [f.getlength(ch) for ch in s]
    natural = sum(widths)
    if natural > x1 - x0:      # too wide at the box's height: smaller, never squeezed
        f = font(h * 1.38 * k * (x1 - x0) / natural, face)
        widths = [f.getlength(ch) for ch in s]
        natural = sum(widths)
    gap = max(0.0, (x1 - x0 - natural) / max(1, len(s) - 1)) if spacing is None else spacing
    x = x0
    top = f.getbbox(s)[1]
    for ch, w in zip(s, widths):
        d.text((x, y0 - top), ch, font=f, fill=fill)
        x += w + gap


def label(fin, f):
    """this colour's own BEE label, cut out of Samsung's picture of it (on a clear ground): its outline is the picture's
    alpha, trimmed 6 px to lose Samsung's pink cut line round its white margin (as the RR24's cuts), framed with PAD clear pixels as the RR24's cuts (bee_redraw's samsung2026b
    template windows are fractions of that frame); kept at Samsung's resolution as the source tex_bee_redraw.py redraws from"""
    a = load_rgba(f["label"])
    ys, xs = np.where(a[..., 3] > 128)
    a = a[ys.min() - 4:ys.max() + 5, xs.min() - 4:xs.max() + 5]    # a clear margin, or the erosion stops at the crop's edge
    al = cv2.erode((a[..., 3] > 128).astype(np.uint8) * 255, np.ones((13, 13), np.uint8))
    rgb = a[..., :3].copy()
    rgb[al < 128] = 255                 # clear pixels white, as the RR24's cuts (the template samples the margin's white there)
    out = Image.new("RGBA", (a.shape[1] + 2 * PAD, a.shape[0] + 2 * PAD), (255, 255, 255, 0))
    out.paste(Image.fromarray(np.dstack([rgb, al])), (PAD, PAD))
    p = os.path.join(P, f"bee_cut_label_{fin}.png")
    out.save(p, optimize=True)
    print("wrote", p, out.size)
    colours.setdefault("labels", {})[fin] = {"aspect": round(out.width / out.height, 4)}


def text_png(name, lines, fill, wmm, hmm, PX=12):
    # words set again at PX px per mm on a clear ground, each line fitted to its measured height (12 px per mm since
    # 21 Nov, was 8; the margin stays 1.25 mm, so the builders' planes keep their size)
    P = round(PAD * PX / 8)
    W, H = int(wmm * PX), int(hmm * PX)
    img = Image.new("RGBA", (W + 2 * P, H + 2 * P), fill[:3] + (0,))
    d = ImageDraw.Draw(img)
    for (s, cy_mm, h_mm, fc) in lines:
        f = font(int(h_mm * PX * 1.35), fc)
        d.text((P + W / 2, P + cy_mm * PX), s, font=f, fill=fill, anchor="mm")
    save(img, name)
    return img


def prints():
    # "Super Freeze Zone" on the freezer box's back (the open photo cr_g_535547596: light italic, about 136 mm wide),
    # "BIO Fresh Zone" on the vegetable box's front (white italic, about 125 mm), the TEMPERATURE CONTROL panel's heading,
    # the dial's ring with its marks and "Do not use sharp object to remove ice" under it. The panel's small instruction
    # text cannot be read on any photo, so it is left out.
    text_png("print_freeze.png", [("Super Freeze Zone", 8, 11, 4)], (232, 238, 246, 235), 136, 16)
    text_png("print_fresh.png", [("BIO  Fresh Zone", 7, 10, 6)], (246, 249, 252, 220), 125, 14)
    PX = 12
    W, H = 46, 150
    img = Image.new("RGBA", (W * PX, H * PX), (246, 247, 248, 255))
    d = ImageDraw.Draw(img)
    f = font(int(3.0 * PX * 1.35), 5)
    d.text((W * PX / 2, 7 * PX), "TEMPERATURE", font=f, fill=(92, 96, 102, 255), anchor="mm")
    d.text((W * PX / 2, 11 * PX), "CONTROL", font=f, fill=(92, 96, 102, 255), anchor="mm")
    cx, cy, r = W * PX / 2, 27 * PX, 15 * PX
    d.arc((cx - r, cy - r, cx + r, cy + r), 135, 405, fill=(70, 74, 80, 255), width=int(1.2 * PX))
    for k in range(9):
        ang = np.radians(135 + k * 270 / 8)
        d.line([(cx + (r + 1.2 * PX) * np.cos(ang), cy + (r + 1.2 * PX) * np.sin(ang)), (cx + (r + 3 * PX) * np.cos(ang), cy + (r + 3 * PX) * np.sin(ang))], fill=(70, 74, 80, 255), width=int(0.6 * PX))
    f2 = font(int(2.2 * PX * 1.35), 5)
    d.text((W * PX / 2, 128 * PX), "Do not use sharp object", font=f2, fill=(110, 114, 120, 255), anchor="mm")
    d.text((W * PX / 2, 132 * PX), "to remove ice", font=f2, fill=(110, 114, 120, 255), anchor="mm")
    save(img, "print_temp.png")


for fin, f in FRONTS.items():
    door(fin, f)
    label(fin, f)
mark()
prints()
with open(os.path.join(D, "colours.json"), "w") as fh:
    json.dump(colours, fh, indent=1)
print("wrote colours.json")


# ── the SAMSUNG mark on the stand's drawer front: the photo's soft mark taken out of every stand texture (its box in
# texture px, found as the mark's edges on all the colours' stands), and drawn sharp as one decal for all colours
# (tex_samsung_standmark.py, as the RR20C; 198 mm wide, the width of the photo's mark, and its height from the wordmark's own proportions) ──
import glob as _glob  # noqa: E402
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tex_samsung_standmark as _sm  # noqa: E402
for _f in sorted(_glob.glob(os.path.join(D, "stand_*.jpg"))):
    _a = np.asarray(Image.open(_f).convert("RGB")).copy()
    _sm.paint_out(_a, (278, 136, 622, 190), pad=4)
    Image.fromarray(_a).save(_f, quality=88, optimize=True)
    print("mark taken out of", os.path.basename(_f))
_sm.decal(LOGOS, 198).save(os.path.join(D, "stand_mark.png"), optimize=True)
print("wrote stand_mark.png")
