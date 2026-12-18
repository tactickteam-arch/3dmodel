"""Textures for the Whirlpool Stainwash Pro H 7.5 kg top-load washer with in-built heater, model code 31631 (Grey).
The same body as the 31692 (Whirlpool's photos of the two show one cabinet, top and panel glass); this runs
tex_whirlpool_31692.py's drawing with the 31631's own photo and print layout.

usage: python3 tex_whirlpool_31631.py <photos dir> <out dir> [--debug <dir>]
  photos:  whirlpool_31631/ (Whirlpool India's own gallery for 31631, 3072 px):
           panel_top.jpg   frame 4 (the machine from straight above, lid shut) cropped to the panel: the print 4.79 px/mm
  writes <out dir>/whirlpool_31631/: panel.jpg, panel_a.jpg, panel_b.jpg, decals.json, side.jpg, drum.jpg, impeller.jpg

The print differs from the 31692's: P6 Anti-Bac (orange), P9 Eco Wash (green), P10 Rinse + Dry, P11 Dry Only, P12 Wash Only;
a Dry key with Gentle / Normal; Auto Fill / Manual (10 levels) beside the Water Level key; a Hot Wash key with an orange
outline and Warm / Hot / Allergen Free; In-Built Heater (orange) on the bottom line; 7.5 Kg.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tex_whirlpool_31692 as S  # noqa: E402

T = S.T
GREY, ICON_GREY, ORANGE, GREEN = S.GREY, S.ICON_GREY, S.ORANGE, S.GREEN

# frame: frame 4 straightened to the print area, 2232 x 620 px over 466 x 129.4 mm (4.79 px/mm)
FRAME = (2232, 620)
LAYOUT = {
    "groups": {
        "prog": {"P1 Daily", "P2 Heavy", "P3 Delicates", "P4 Whites", "P5 Stainwash", "P6 Anti-Bac", "P7 Woolens", "P8 Bedsheet",
                 "P9 Eco Wash", "P10 Rinse + Dry", "P11 Dry Only", "P12 Wash Only"},
        "step": {"Soak", "Wash", "Rinse", "Dry"},
        "title": {"Express Wash"},
        "level": {"Gentle", "Normal", "Warm", "Hot"},
        "key": {"Power", "Program", "Start/Pause", "Time Remaining", "Water Level", "Hot Wash"},
        "child": {"Child", "Lock"},
        "dim": {"HR", "MIN"},
        "bottom": {"Smart Sensor", "In-Built Heater", "Spiro Wash Technology", "Magic Lint Filter"},
    },
    "texts": [
        ("P1 Daily", (50, 63, 130, 94), None), ("P2 Heavy", (53, 108, 144, 138), None), ("P3 Delicates", (56, 152, 173, 179), None),
        ("P4 Whites", (218, 63, 314, 89), None), ("P5 Stainwash", (220, 108, 344, 134), ORANGE), ("P6 Anti-Bac", (222, 152, 329, 178), ORANGE),
        ("P7 Woolens", (400, 61, 507, 95), None), ("P8 Bedsheet", (400, 106, 516, 138), None), ("P9 Eco Wash", (400, 147, 518, 179), GREEN),
        ("P10 Rinse + Dry", (572, 62, 713, 93), None), ("P11 Dry Only", (572, 107, 692, 137), None), ("P12 Wash Only", (574, 151, 710, 182), None),
        ("Check\nWater", (846, 24, 901, 65), GREY), ("Voltage\nFluctuation", (944, 25, 1037, 66), GREY),
        ("Soak", (803, 129, 860, 157), None), ("Wash", (895, 129, 956, 157), None), ("Rinse", (990, 129, 1051, 157), None), ("Dry", (1095, 129, 1137, 160), None),
        ("Express Wash", (1196, 9, 1340, 42), None), ("Dry", (1416, 9, 1459, 42), None),
        ("Gentle", (1506, 129, 1565, 154), None), ("Normal", (1588, 129, 1652, 154), None),
        ("Child", (1210, 171, 1257, 198), None), ("Lock", (1280, 171, 1326, 198), None),
        ("HR", (817, 245, 846, 268), GREY), ("MIN", (1051, 245, 1087, 268), GREY),
        ("Auto Fill", (1101, 228, 1170, 252), None), ("Manual\n(10 levels)", (1088, 288, 1171, 334), None),
        ("Power", (342, 334, 409, 362), None), ("Program", (471, 334, 560, 366), None), ("Start/Pause", (594, 334, 717, 362), None),
        ("Time Remaining", (869, 330, 1029, 362), None),
        ("Water Level", (1207, 321, 1328, 349), None), ("Hard Water\nWash", (1376, 321, 1491, 370), None), ("Hot Wash", (1589, 321, 1688, 349), None),
        ("Warm", (1702, 309, 1755, 334), None), ("Hot", (1780, 309, 1815, 334), None), ("Allergen\nFree", (1831, 309, 1903, 353), None),
        ("Smart Sensor", (254, 536, 391, 569), None), ("In-Built Heater", (589, 533, 734, 570), ORANGE),
        ("Spiro Wash Technology", (953, 535, 1181, 570), None), ("Magic Lint Filter", (1398, 534, 1557, 566), None),
    ],
    "icons": [
        ((16, 61, 48, 98), None), ((16, 108, 48, 140), None), ((20, 153, 52, 181), None),
        ((181, 61, 213, 98), None, "full"), ((186, 105, 213, 140), ORANGE), ((186, 150, 217, 185), ORANGE),
        ((365, 61, 398, 98), None), ((367, 106, 399, 138), None), ((369, 145, 398, 181), GREEN),
        ((533, 64, 567, 94), None, "full"), ((539, 104, 568, 137), None), ((540, 152, 569, 179), None),
        ((815, 25, 844, 64), ICON_GREY), ((913, 32, 936, 59), ICON_GREY),
        ((818, 89, 844, 112), None), ((912, 88, 938, 112), None), ((1006, 86, 1034, 114), None, "full"), ((1102, 86, 1129, 116), None),
        ((1521, 83, 1551, 115), None, "full"), ((1606, 83, 1635, 115), None, "full"),
        ((1257, 175, 1280, 193), None),
        ((225, 536, 252, 569), None), ((560, 528, 588, 575), ORANGE), ((897, 526, 951, 576), None), ((1349, 534, 1396, 566), None),
    ],
    "group_of_window": {(1416, 9, 1459, 42): "title"},     # the Dry key's title (the step "Dry" is smaller)
    "solid": {(186, 105, 213, 140), (27, 456, 90, 543)},
    "spirals": {(539, 104, 568, 137), (1102, 86, 1129, 116)},
    "buttons": [(309, 218, 433, 317), (450, 218, 574, 317), (591, 218, 714, 317), (1213, 51, 1324, 141), (1381, 51, 1491, 141),
                (1214, 221, 1322, 310), (1380, 222, 1488, 310), ((1587, 222, 1694, 310), "orange")],
    "button_radius": 2.4,
    "dotted": [(856, 95, 900, 105), (950, 95, 995, 104), (1045, 95, 1089, 104), (1553, 95, 1603, 104),
               (1265, 146, 1272, 175), (1265, 193, 1272, 221)],
    "dot_pitch": 3.5, "dot_r": 0.95,
    "dashes": [(1182, 92, 1199, 108), (1182, 230, 1198, 248), (1182, 290, 1198, 308), (1524, 262, 1541, 278),
               (1721, 262, 1739, 278), (1791, 262, 1809, 278), (1860, 262, 1878, 278)],
    "display": (850, 196, 1047, 316),
    "logo": (1947, 28, 2183, 130),
    "sixth": {"mark": (27, 456, 90, 543), "sense": (25, 544, 91, 563)},
    "kg": ("7.5 Kg", (1698, 522, 1808, 570)),
    "badge": {"plate": (1899.5, 522, 2171, 567.5), "box": (1902.5, 526.25, 2093.75, 562.5), "word": (1907.5, 531, 2086, 557.5),
              "pro": [("P", (2102.5, 533, 2116, 555.5)), ("R", (2123.75, 533, 2137.5, 555.5)), ("O", (2143.75, 533, 2161.25, 555.5))]},
    # rules, brackets and separators: the program list and the 6th sense mark have none, and the glow round their bold
    # words would read as ink there, so they are left out
    "leftovers": [(735, 6, 2218, 606), (300, 440, 735, 606)],
    "button_inset": 5,
}

CFG = dict(S.CFG)
CFG.update({
    "slug": "whirlpool_31631",
    "photo": "panel_top.jpg",
    # the print area in panel_top.jpg (frame 4 cropped at 300, 250): the glass's edges (x 430 -> 417 left, 2712 -> 2722 right,
    # top 337, front 882 in frame 4) less a 6 mm border at the sides and back, as the model's PanelFace
    "quad": [[159, 116], [2384, 116], [2393, 632], [146, 632]],
    "rect": (1116, 310),
    "face_mm": (466, 129.4),
    "map": (1116 / FRAME[0], 0, 310 / FRAME[1], 0),
    "layout": LAYOUT,
    "body": (52, 53, 55),               # the cabinet's Grey (0x343537): frame 1's front reads (49, 50, 52)
})
S.FRAME = FRAME                          # trace_full maps the windows by the frame's size


class Panel31631(S.StainPanel):
    def leftovers(self, region):
        for r in (region if isinstance(region[0], (tuple, list)) else [region]):
            super().leftovers(r)


if __name__ == "__main__":
    S.main(CFG, sys.argv[1:], Panel31631)
