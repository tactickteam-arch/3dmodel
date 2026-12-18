"""Textures for the Whirlpool Intellifresh Pro 308 L convertible double door (22411 Illusia Steel, and the same body in
Alpha Steel 22409).
The 308 L is the 235 L Intellifresh Pro's design (whirlpool-22343) made wider, deeper and taller: Whirlpool's photos of
both show the same panel, cap, prints and inside parts, so the builder reads the panel and the inside prints from
pipeline/tex/whirlpool_22343 and this script makes only what changes with the size and the colours. The drawing code
is tex_whirlpool_22343.py's (Illusia Steel: its brushed film and sides, tuned on the 235 L) and tex_whirlpool_22439.py's
(Alpha Steel: its brushed film from a straight front), imported; no pictures copied.

Writes pipeline/tex/whirlpool_22411/:
  door_freezer_is.jpg, door_fridge_is.jpg   Illusia Steel doors at 1 px per mm (the 235 L's film and bands)
  door_freezer_as.jpg, door_fridge_as.jpg   Alpha Steel doors from the 308 L's own straight front (as_front.jpg)
  side_l_is.jpg, side_r_is.jpg, side_l_as.jpg, side_r_as.jpg   the painted sides, taller and deeper
  cap.jpg                                   the fridge door's top cap, its silver tip where the 308 L's front has it
usage: python3 -I pipeline/scripts/tex_whirlpool_22411.py
Measurements: private/research/whirlpool_22411/NOTES.md.
"""
import os
import site
import sys

sys.path.append(site.getusersitepackages())
import tex_whirlpool_22343 as T43           # brushed(), side(), cap() (code only)
import tex_whirlpool_22439 as T39           # brushed(), side() from a straight front (code only)

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(SITE, "pipeline/tex/whirlpool_22411")
T39.SRC = os.path.join(SITE, "pipeline/sources/photos/whirlpool_22411")

# the 308 L's doors on its straight front (as_front.jpg: body 395.5-803 px = 615 mm, 0.6626 px per mm across; top row
# 54, floor 1160.5, 0.6602 px per mm down): freezer 1133-1676 mm, fridge 35-1118 with its 20 mm cap and 2 mm seam
DOOR_MM = {"door_freezer": (613, 543), "door_fridge": (613, 1061)}
SIDE_MM = (666, 1640)
# the cap: black, silver from its tip 257 mm from the door's left edge, reaching the cap's full height 28 mm further
# right (as_front.jpg row 430: x 565.5 px; row 424: x 584)
T43.CAP_MM = (613, 20)
T43.TIP, T43.TIP_LEN = 257, 28
# Alpha Steel: the 308 L's front reads the doors 138 (rows clear of the panel and the cap), against the 467 L's 176
# for the same film (tex_whirlpool_22446.py: base 150), so its base is 150 x 138 / 176; its streaks are the same film's.
# The sides: the 308 L's left views read Alpha 42-90 (mean 65) and Illusia 77-103 (mean 90), against the 467 L's Alpha
# 47-68 (mean 57, tuned level 63) and the 235 L's Illusia 99-103 (tuned 122), so 72 and 109
ALPHA = dict(photo="as_front.jpg", x=(397, 802), rows=[(230, 400), (450, 1120)], base=118, fine=1.0, streak=40, iso=0.0, side=72)
T43.SIDE = 109
SHADE = {"door_freezer": 0.94, "door_fridge": 1.0}


def main():
    os.makedirs(OUT, exist_ok=True)
    for i, (name, (w, h)) in enumerate(DOOR_MM.items()):
        T43.brushed(w, h, 20261217 + i).save(os.path.join(OUT, f"{name}_is.jpg"), quality=86, optimize=True)
        T39.brushed(w, h, 20261218 + i, SHADE[name], ALPHA).save(os.path.join(OUT, f"{name}_as.jpg"), quality=86, optimize=True)
    T43.SIDE_MM = SIDE_MM
    T43.side(False, 20261107).save(os.path.join(OUT, "side_l_is.jpg"), quality=86, optimize=True)
    T43.side(True, 20261107).save(os.path.join(OUT, "side_r_is.jpg"), quality=86, optimize=True)
    T39.SIDE_MM = SIDE_MM
    T39.side(False, 7, ALPHA["side"]).save(os.path.join(OUT, "side_l_as.jpg"), quality=86, optimize=True)
    T39.side(True, 8, ALPHA["side"]).save(os.path.join(OUT, "side_r_as.jpg"), quality=86, optimize=True)
    T43.cap().save(os.path.join(OUT, "cap.jpg"), quality=90, optimize=True)
    print("written", sorted(os.listdir(OUT)))


if __name__ == "__main__":
    main()
