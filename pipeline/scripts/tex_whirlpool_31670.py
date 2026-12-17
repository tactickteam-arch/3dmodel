"""Textures for the Whirlpool 360 Bloomwash Pro 8 kg top-load washer, model code 31670 (Graphite).
The 8.5 kg 31671 is the same family and the same body (Whirlpool gives both 54 x 102.5 x 58 cm); this runs
tex_whirlpool_31671.py's code with the 31670's own settings, as tex_whirlpool_31688.py does for the 10 kg.

usage: python3 tex_whirlpool_31670.py <photos dir> <out dir>
  photos:  whirlpool_31670/ (Whirlpool India's own gallery for 31670, 1200 x 1200):
           top_closed.jpg    the machine from above, lid shut: the control panel (to check the print against)
           lid_open_top.jpg  the drum and the impeller: grey dish, black vanes and hub
           three_quarter_*.jpg, front.jpg  the body, the side moulding, the pocket with its bright trim
  writes <out dir>/whirlpool_31670/: panel.jpg, panel_a.jpg, panel_b.jpg, decals.json, side.jpg, drum.jpg, impeller.jpg

The panel print is the 31671's: Whirlpool's top photo of this model (top_closed.jpg) shows the same words, icons, keys
and marks in the same places as the 31671's top_open.jpg, only "8.0 kg" for "8.5 kg" (checked word for word side by side,
private/research/whirlpool_31670/NOTES.md). This model's photo is a little softer at the panel (1.8 px/mm, the 31671's
1.66 px/mm but with more blur), so the print is re-set from the 31671's photo exactly as for the 31671, on the same 508 x 122 mm
face; "8.0 kg" is set in the box the 31671's "8.5 kg" has. The energy label is this model's own (bee_redraw/whirlpool_31670.json),
so this script writes no label.png. Whirlpool shows no rear photo of the 31670, so there is no back texture (the back is plain).
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
import tex_whirlpool_31671 as T  # noqa: E402

CFG = dict(T.CFG)
CFG.update({
    "slug": "whirlpool_31670",
    # the print's source: the 31671's photo and its rectified panel (see tex_whirlpool_31671.py)
    "photo_slug": "whirlpool_31671",
    "photo": "top_open.jpg",
    "kg": "8.0 kg",
    # Graphite: neutral dark grey in every Whirlpool photo of the 31670 (front.jpg 43-63, three_quarter_right.jpg 52-64, sRGB),
    # the same as the 31688's Graphite
    "body": (54, 54, 56),
    "back": None,
    # the side relief: the 31671's (the same body and moulding in this model's three_quarter_*.jpg), with the pocket's
    # bright trim that this model's photos show (three_quarter_dims.jpg, three_quarter_left.jpg), as on the 31688
    "side": {**T.SIDE, "rim": (150, 152, 156)},
    # lid_open_top.jpg: a grey dish (median 83-90), black vanes and hub (5-22)
    "impeller": {"dish": 86, "holes": (36, 36, 38), "hub": (30, 30, 32)},
})


def main(argv):
    photos, outroot = argv[:2]
    out = os.path.join(outroot, CFG["slug"])
    os.makedirs(out, exist_ok=True)
    rng = np.random.default_rng(31670)
    img = T.Panel(CFG, photos, None).draw()
    img.save(os.path.join(out, "panel.jpg"), quality=90, optimize=True)
    print("wrote panel.jpg", img.size)
    T.side(CFG, out, rng)
    T.drum(out, rng)
    T.impeller(out, CFG["impeller"])
    T.panel_halves(CFG, photos, out)


if __name__ == "__main__":
    main(sys.argv[1:])
