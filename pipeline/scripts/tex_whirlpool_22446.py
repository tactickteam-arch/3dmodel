"""Textures for the Whirlpool Intellifresh 467 L inverter convertible double door (22446 Gravity Black, and the same body in
Illusia Steel 22444, Alpha Steel 22445 and Pearl Black 22478; Platina Gravity Black 22447 and Platina Pearl Black 22479
use the Gravity Black and Pearl Black photos on their own pages, so the same textures).
The 467 L is the 431 L's design made taller (the same panel, cap, prints and inside parts: Whirlpool's photos of both side
by side), so the panel, the cap and the inside prints are the 431 L's (pipeline/tex/whirlpool_22439, the builder reads
them there) and this script only makes what changes with the size and the colours: each colour's doors (taller) and sides.
The drawing code is tex_whirlpool_22439.py's (imported; no pictures copied).

Writes pipeline/tex/whirlpool_22446/:
  door_freezer_<c>.jpg, door_fridge_<c>.jpg   per colour, brushed or plain film at 1 px per mm on the 467 L's doors
  side_l_<c>.jpg, side_r_<c>.jpg               the painted sides, taller
usage: python3 -I pipeline/scripts/tex_whirlpool_22446.py
Measurements: private/research/whirlpool_22446/NOTES.md.
"""
import os
import site
import sys

sys.path.append(site.getusersitepackages())
import tex_whirlpool_22439 as T39          # brushed(), side(), band_profile() (code only)

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(HERE, "..", ".."))
T39.SRC = os.path.join(SITE, "pipeline/sources/photos/whirlpool_22446")
OUT = os.path.join(SITE, "pipeline/tex/whirlpool_22446")

# the 467 L's doors (front photos, 0.5548 px per mm down: freezer 1333-1860 mm, fridge 18-1324 with its 18.8 mm cap and
# 2 mm seam) and sides (the cabinet 687 deep, about 1810 tall)
DOOR_MM = {"door_freezer": (698, 527), "door_fridge": (698, 1285)}
T39.SIDE_MM = (687, 1810)
# per colour: its straight front, the doors' columns and clean rows (under the panel; the fridge door's face), the level
# against the 431 L's tuned ones by the photos' ratio (the 467 L fronts read Alpha 175.8, Illusia 158.5, Gravity 50.8
# against the 431 L's 175.0, 157.9, 50.4: the same films, so the same levels), the streaks (row to row / across on the
# fridge door: Alpha 3.05 / 1.38, Illusia 4.87 / 0.67, Gravity 1.78 / 0.85, Pearl Black 0.01 / 0.20: plain, unbrushed)
ROWS = [(240, 376), (405, 1100)]
COLOURS = {
    "gb": dict(photo="gb_front.jpg", x=(405, 792), rows=ROWS, base=41, fine=0.6, streak=20, iso=1.6, side=19),
    "is": dict(photo="is_front.jpg", x=(404, 791), rows=ROWS, base=135, fine=3.0, streak=120, iso=0.0, side=90),
    "as": dict(photo="as_front.jpg", x=(405, 793), rows=ROWS, base=150, fine=1.0, streak=40, iso=0.0, side=63),
    "pb": dict(photo="pb_front.jpg", x=(405, 794), rows=ROWS, base=25, fine=0.0, streak=40, iso=0.0, side=17),
}
# sides: the 467 L's left 3/4 views read Illusia 70-94, Alpha 47-68, Gravity Black 16-17 and Pearl Black 12-17 (its black
# colours have near-black sides, darker than the 431 L's 31-45); each level is that times the 431 L's tuned share (1.09-1.1)
SHADE = {"door_freezer": 0.94, "door_fridge": 1.0}     # as the 431 L (its freezer door reads a little darker)


def main():
    os.makedirs(OUT, exist_ok=True)
    for sfx, c in COLOURS.items():
        for i, (name, (w, h)) in enumerate(DOOR_MM.items()):
            T39.brushed(w, h, 20261217 + i, SHADE[name], c).save(os.path.join(OUT, f"{name}_{sfx}.jpg"), quality=86, optimize=True)
        if c["side"] is None:
            continue
        T39.side(False, 7, c["side"]).save(os.path.join(OUT, f"side_l_{sfx}.jpg"), quality=86, optimize=True)
        T39.side(True, 8, c["side"]).save(os.path.join(OUT, f"side_r_{sfx}.jpg"), quality=86, optimize=True)
        print(sfx, "done")


if __name__ == "__main__":
    main()
