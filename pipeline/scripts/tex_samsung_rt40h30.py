"""Textures for the Samsung RT40H30W2 (256 L double door with All Around Cooling, 2 star), in the three colours Samsung
India sells this body in, written to <out dir>/samsung_rt40h30/:
  Luxe Black (RT40H30W2KHL, the client's row, first), Elegant Inox (RT40H30W2PHL), Gray Silver (RT40H30W2QHL).
It is the RT40H28's family (the inside, the doors' recessed handles and silver deco, the hinges): Samsung's freezer close-up
of this code is the RT40H28W1CPNL's picture (mean difference 2 of 255), and its open photo puts the same parts in a body
85 mm taller (NOTES.md). So the method is tex_samsung_rt40u2.py's (steel doors from each code's straight front); what
differs is the size (the fridge door 85 mm taller), each code's own label, its own rear photo, and the inside's back
panels, which are the RT40H28W1CPNL's (the dial and the freezer's slider control: tex_samsung_rt40.py, run into a temp dir).

usage: python3 -I tex_samsung_rt40h30.py <photos dir> <logos dir> <out dir>
  photos (samsung_rt40h30/, Samsung India's gallery for each code; <c>_ is the colour: k p q):
    <c>_labelp_*.png    each code's straight-on front with its BEE label. Elegant Inox's and Gray Silver's are drawn to
                        this body's own size (1055 x 360 px: 2.93, the published 1630 / 555 = 2.94); Luxe Black's is the
                        RT40H28's picture (2.79) reused, so each front's door rows are measured on that front itself
    <c>_label_*.png     each code's own BEE label (2026-28, 231 units/yr, 256 L, 2 star, "Model No.: RT40H30W2<c>HL")
    k_g_551056849.png   the rear (this body's own, 430 x 1237 px: 2.87, against the RT40H28's 2.73)
  logos: samsung.png
  writes:
    door_freezer_<slug>.jpg, door_fridge_<slug>.jpg   brushed steel, horizontal streaks, carrying most of the light and
                        dark of that code's straight front (tex_samsung_rt40u2.py's steel_doors), label and wordmark
                        painted out first; at this body's door heights (freezer 512 mm, fridge face 1038 mm)
    side_<slug>.jpg     the painted sides, each colour's 3/4 view
    mark.png            the SAMSUNG wordmark in its light ink (all three fronts show it light)
    label_<slug>.png    (by tex_bee_redraw.py from bee_redraw/samsung_rt40h30_<c>.json) each code's own label, redrawn;
                        this script writes its source, <photos>/samsung_rt40h30/bee_cut_label_<slug>.png
    rear.jpg, bay.jpg, base_rear.jpg, cord_path.json   from this code's rear photo
    back_freezer.png, back_fridge.png, bigbox_print.png  the RT40H28W1CPNL's (tex_samsung_rt40.py)
"""
import json
import os
import runpy
import shutil
import site
import sys
import tempfile

sys.path.append(site.getusersitepackages())  # PIL, numpy and cv2 live in the user's site-packages (run with -I)
import cv2  # noqa: E402
import numpy as np  # noqa: E402
from PIL import Image, ImageFilter  # noqa: E402

PHOTOS, LOGOS, OUT = sys.argv[1:4]
D = os.path.join(OUT, "samsung_rt40h30")
os.makedirs(D, exist_ok=True)
P = os.path.join(PHOTOS, "samsung_rt40h30")
rng = np.random.default_rng(4030)
PAD = 10                             # clear margin round the decals' textures


def save(img, name, q=88):
    p = os.path.join(D, name)
    if name.endswith(".png"):
        img.save(p, optimize=True)
    else:
        img.convert("RGB").save(p, quality=q, optimize=True)
    print("wrote", p, img.size, os.path.getsize(p) // 1024, "KB")


def photo(name):
    im = Image.open(os.path.join(P, name)).convert("RGBA")
    bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
    return Image.alpha_composite(bg, im).convert("RGB")


# ── the three colours ──
# On each straight front (pixels, measured on the front itself, NOTES.md): the body's columns x; the freezer door's face
# rows fz (its top to the gap); the fridge door's face rows fr (under its silver strip to its foot); the label's and the
# wordmark's boxes, painted out (they are decals). Luxe Black's front is the RT40H28's picture (the Black DOI's, the same
# numbers to a tenth), so its rows are that body's.
COLOURS = [
    dict(slug="luxe_black", c="k", front="k_labelp_553538749.png", label="k_label_553538744.png", code="RT40H30W2KHL",
         x=(771, 1149), fz=(115, 463), fr=(480, 1133), lab=(1034, 158, 1130, 320)),
    dict(slug="elegant_inox", c="p", front="p_labelp_553538803.png", label="p_label_553538798.png", code="RT40H30W2PHL",
         x=(782, 1141), fz=(115, 448), fr=(463, 1139), lab=(1028, 152, 1150, 314)),
    dict(slug="gray_silver", c="q", front="q_labelp_553538893.png", label="q_label_553538868.png", code="RT40H30W2QHL",
         x=(783, 1141), fz=(115, 449), fr=(463, 1139), lab=(1038, 146, 1132, 306)),
]
MARK_PX = (932, 163, 992, 183)
# this body's door faces (mm): the freezer 1107.6-1620, the fridge under its 7.4 mm strip 51-1089
FZ_H, FR_H = 512.4, 1038.0
DOOR_W = 553
# the steel (tex_samsung_rt40u2.py's numbers, tuned there on renders against the fronts and 3/4 views): Luxe Black's front
# is the Black DOI's picture and reads the same (door mean 77.9 against 77.8), Elegant Inox's reads as the RT40H28U2's
# Elegant Inox (136.3 against 135.5), Gray Silver's 1.19 times lighter (161.5), its balance a little less blue
STEEL = {"k": dict(BASE=60, K=0.9, TINT=(0, 2, 6), STREAK=2.2),
         "p": dict(BASE=108, K=0.9, TINT=(0, 1, 5), STREAK=3.0),
         "q": dict(BASE=128, K=0.9, TINT=(1, 0, 4), STREAK=3.0)}
PX_STEEL = 0.8                       # px per mm for the steel doors (the hairline map carries the fine brushing)


def warp_face(src, rect, w, h):
    x0, x1, y0, y1 = rect
    M = cv2.getPerspectiveTransform(np.float32([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]),
                                    np.float32([[0, 0], [w, 0], [w, h], [0, h]]))
    return cv2.warpPerspective(src, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def steel_doors(col):
    S = STEEL[col["c"]]
    src = np.asarray(photo(col["front"])).copy()
    x0, x1 = col["x"]
    # outside the body is the white page: the door's own edge columns are carried out over it first, so the painting-out
    # of a label that reaches the edge (Elegant Inox's front shows a second copy there) takes no white in
    src[:, x1 - 3:] = src[:, x1 - 4:x1 - 3]
    src[:, :x0 + 3] = src[:, x0 + 3:x0 + 4]
    m = np.zeros(src.shape[:2], np.uint8)
    for bx0, by0, bx1, by1 in (col["lab"], MARK_PX):
        m[by0:by1 + 1, bx0:bx1 + 1] = 255
    clean = cv2.inpaint(src, m, 6, cv2.INPAINT_TELEA).astype(np.float32)
    lum = clean.mean(2)
    ppm = (x1 - x0 + 1) / 555.0
    fields = {}
    for part, rows, hmm in (("freezer", col["fz"], FZ_H), ("fridge", col["fr"], FR_H)):
        w, h = round(DOOR_W * PX_STEEL), round(hmm * PX_STEEL)
        f = warp_face(lum, (x0 + ppm, x1 - ppm, rows[0], rows[1]), w, h)
        fields[part] = cv2.GaussianBlur(f, (0, 0), 20 * PX_STEEL)     # the smooth light: the photo's own noise goes
    mean = np.concatenate([fields["freezer"].ravel(), fields["fridge"].ravel()]).mean()
    for part, f in fields.items():
        h, w = f.shape
        shade = 1 + S["K"] * (f / mean - 1)
        fine = rng.normal(0, 1, (h, w // 40 + 2))
        fine = np.asarray(Image.fromarray(((fine + 4) * 30).clip(0, 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)).astype(np.float32) / 30 - 4
        v = S["BASE"] * shade + S["STREAK"] * fine
        img = np.stack([v + S["TINT"][0], v + S["TINT"][1], v + S["TINT"][2]], axis=2)
        save(Image.fromarray(img.clip(0, 255).astype(np.uint8)), f"door_{part}_{col['slug']}.jpg", q=86)
        print(f"  {col['slug']} {part}: photo field {f.min():.0f}-{f.max():.0f} (mean of both doors {mean:.0f}), texture {v.min():.0f}-{v.max():.0f}")


def mark():
    # Samsung's own wordmark in the light ink all three fronts show (as tex_samsung_rt40u2.py's)
    col = (207, 207, 219)
    lg = Image.open(os.path.join(LOGOS, "samsung.png")).convert("RGBA")
    a = np.asarray(lg).astype(float)
    out = np.zeros(a.shape, np.uint8)
    out[..., :3] = col
    out[..., 3] = (a[..., 3] * 0.95).clip(0, 255).astype(np.uint8)
    im = Image.fromarray(out)
    im = im.crop(im.getchannel("A").getbbox())
    pad = Image.new("RGBA", (im.width + 2 * PAD, im.height + 2 * PAD), col + (0,))
    pad.paste(im, (PAD, PAD))
    save(pad, "mark.png")
    print("mark ink", col, "padded", pad.size)


def label(col):
    """this code's own BEE label, cut out of Samsung's picture of it (on a clear ground): its outline is the picture's
    alpha, trimmed 6 px to lose Samsung's pink cut line round the white margin, clear pixels white, framed with PAD clear
    pixels (tex_samsung_rr20h.py's cut, which bee_redraw's samsung2026b template reads)"""
    a = np.asarray(Image.open(os.path.join(P, col["label"])).convert("RGBA"))
    ys, xs = np.where(a[..., 3] > 128)
    a = a[ys.min() - 4:ys.max() + 5, xs.min() - 4:xs.max() + 5]
    al = cv2.erode((a[..., 3] > 128).astype(np.uint8) * 255, np.ones((13, 13), np.uint8))
    rgb = a[..., :3].copy()
    rgb[al < 128] = 255
    out = Image.new("RGBA", (a.shape[1] + 2 * PAD, a.shape[0] + 2 * PAD), (255, 255, 255, 0))
    out.paste(Image.fromarray(np.dstack([rgb, al])), (PAD, PAD))
    p = os.path.join(P, f"bee_cut_label_{col['slug']}.png")
    out.save(p, optimize=True)
    print("wrote", p, out.size)


def side(slug, base, a, b):
    # the painted sides: brightest at mid-height, darker at the foot, from the 3/4 views (tex_samsung_rt40u2.py's shape)
    h, w = 768, 512
    yy = np.linspace(0, 1, h)[:, None]
    lift = a * np.exp(-((yy - 0.45) / 0.28) ** 2) - b * np.clip((yy - 0.75) / 0.25, 0, 1)
    speck = Image.fromarray(((rng.normal(0, 1, (h, w)) * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))
    s = (np.asarray(speck).astype(float) / 255 - 0.5) * 2.0
    img = np.stack([base[0] + lift + s, base[1] + lift + s, base[2] + lift + s], axis=2)
    save(Image.fromarray(img.clip(0, 255).astype(np.uint8)), f"side_{slug}.jpg")


# ── the rear (k_g_551056849.png: this body's own; the RT40H28's rear photo is 1238 px for 1545 mm, this one 1237 for 1630)
# body x 745-1175 (430 px for 555 mm), top row 21, floor row 1258; the silver cover ends at row 1036 and the compressor
# bay's lip below it (the RT40H28's photo: ends 1024, bay 1037), the base's grey strip from row 1237 (RT40H28: 1235, base 1226)
R_X0, R_X1, R_TOP, R_FLOOR, R_BAY, R_BASE = 745, 1175, 21, 1258, 1049, 1228
PPM = (R_X1 - R_X0) / 555
CORD0 = (817, 276)                   # where the cord leaves the cover's connector (the black block at 816-837, 260-269)


def rear():
    src = photo("k_g_551056849.png")
    save(src.crop((R_X0 + 3, R_TOP + 2, R_X1 - 3, R_BAY)), "rear.jpg", q=84)
    bay = src.crop((R_X0 + 8, R_BAY, R_X1 - 8, R_BASE))
    save(bay.resize((bay.width * 2, bay.height * 2), Image.LANCZOS), "bay.jpg", q=84)
    save(src.crop((R_X0 + 3, R_BASE, R_X1 - 3, R_FLOOR)), "base_rear.jpg", q=84)
    xc = (R_X0 + R_X1) / 2
    to_m = lambda x, r: (round(-(x - xc) / PPM / 1000, 4), round((R_FLOOR - r) / PPM / 1000, 4))   # seen from behind
    json.dump({"ppm": PPM, "cord": [to_m(*CORD0)], "bay_top": round((R_FLOOR - R_BAY) / PPM / 1000, 4),
               "base": round((R_FLOOR - R_BASE) / PPM / 1000, 4), "cord_d": 0.008},
              open(os.path.join(D, "cord_path.json"), "w"), indent=1)
    print("rear: bay top", round((R_FLOOR - R_BAY) / PPM), "mm, base", round((R_FLOOR - R_BASE) / PPM), "mm, cord from", to_m(*CORD0))


def rt40_panels():
    # the RT40H28W1CPNL's back-wall panels (its dial; the freezer's slider control) and the Big Box print: this code's
    # close-up is that code's picture and its open photo shows the same dial, so they are made by its own script
    tmp = tempfile.mkdtemp()
    argv = sys.argv
    sys.argv = ["tex_samsung_rt40.py", PHOTOS, LOGOS, tmp]
    try:
        runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex_samsung_rt40.py"), run_name="__main__")
    finally:
        sys.argv = argv
    for n in ("back_freezer.png", "back_fridge.png", "bigbox_print.png"):
        shutil.copy(os.path.join(tmp, "samsung_rt40", n), os.path.join(D, n))
        print("copied", n)
    shutil.rmtree(tmp)


if __name__ == "__main__":
    for col in COLOURS:
        steel_doors(col)
        label(col)
    mark()
    # sides, the 3/4 views at a fifth, half and nine tenths of the height: Luxe Black (48,50,54) (73,75,79) (34,36,40),
    # Elegant Inox (74,75,80) (90,91,96) (55,56,61), Gray Silver (80,81,86) (103,104,109) (55,56,61); the RT40H28U2's
    # Elegant Inox read (77,78,83) (81,82,87) (57,58,63) and was given (95,96,101), lift 9.5, fall 18: the same scale here
    side("luxe_black", (64, 66, 71), 24, 14)
    side("elegant_inox", (97, 98, 103), 13, 18)
    side("gray_silver", (106, 107, 112), 19, 24)
    rear()
    rt40_panels()
