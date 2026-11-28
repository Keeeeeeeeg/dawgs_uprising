# What to take from each reference sheet (refx.py): the calibration of every view, and for each part the region of each
# view that is that part (keep / cut polygons and wheel discs, in the cropped view's pixels). Crops: <key>_<view>.png.
SRC = '/home/claude/ref4'
R = lambda x0, y0, x1, y1: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
SPEC = {}

# ---------------------------------------------------------------------------------------------------- Light AA (NAAGS)
SPEC['qaa'] = {
    'cal': {'L': 5.0, 'H_px': 280, 'side': {'x0': 6, 'x1': 558, 'ground': 285}, 'top': {'x0': 7, 'x1': 550, 'yc': 141},
            'front': {'xc': 133, 'ground': 287, 'h': 280}, 'rear': {'xc': 130, 'ground': 289, 'h': 282}},
    'parts': {
        # nose, hood and cab (its cross-section from the front view)
        'hullA': {'side': {'keep': [R(0, 0, 309, 300)], 'discs': [(127, 230, 60)], 'open2': 9},
                  'top': {'keep': [R(0, 34, 309, 250)], 'open2': 7},
                  'front': {'cut': [R(0, 0, 270, 64), R(0, 84, 44, 138), R(221, 84, 270, 138), R(0, 236, 52, 300), R(213, 236, 270, 300)], 'open2': 5}},
        # the bed (its cross-section from the rear view); its well is cut out (cavity)
        'hullB': {'side': {'keep': [R(300, 117, 570, 300)], 'discs': [(455, 231, 60)], 'open2': 9},
                  'top': {'keep': [R(300, 34, 570, 250)], 'open2': 7},
                  'rear': {'cut': [R(0, 0, 270, 117), R(0, 188, 55, 300), R(205, 188, 270, 300)], 'open2': 5},
                  'cavity': [[-2.37, -.86, 1.02], [-.34, .86, 4.0]]},
        # the turret head with its two gun pods (traced: the bed behind it is no use as an outline); the pedestal is a lathe
        'head': {'side': {'add': [[[347, 33], [415, 14], [418, 6], [452, 6], [456, 12], [530, 25], [544, 30], [544, 42], [470, 72], [395, 74], [347, 55]]],
                          'keep': [R(-1, -1, -1, -1)]},
                 'top': {'add': [[[351, 110], [364, 100], [427, 100], [427, 60], [470, 60], [527, 98], [527, 185], [470, 220], [427, 220],
                                  [427, 183], [364, 183], [351, 158]]], 'keep': [R(-1, -1, -1, -1)]},
                 'rear': {'keep': [R(40, 0, 220, 79)], 'open2': 5}},
    },
    'sets': {
        'all': {},
        'hull': {'side': {'discs': [(127, 230, 60), (455, 231, 60)], 'clear': [R(318, 0, 484, 116), R(484, 0, 560, 103)]},
                 'top': {'clear': [R(318, 48, 548, 236)]},
                 'front': {'clear': [R(0, 0, 270, 63)], 'polys': [R(0, 236, 52, 300), R(213, 236, 270, 300)]},
                 'rear': {'clear': [R(55, 0, 205, 117)], 'polys': [R(0, 188, 55, 300), R(205, 188, 270, 300)]}},
    },
}

# ---------------------------------------------------------------------------------------------------- Medium AA (MAA-88)
FW = [(115.5, 300), (225.5, 299), (377.5, 299), (485.5, 299)]                 # wheel centres in the side view
SPEC['flak'] = {
    'cal': {'L': 5.25, 'H_px': 338, 'side': {'x0': 15, 'x1': 565, 'ground': 345}, 'top': {'x0': 3, 'x1': 530, 'yc': 142.5},
            'front': {'xc': 188.5, 'ground': 388, 'h': 381}, 'rear': {'xc': 186, 'ground': 389, 'h': 382}},
    'parts': {
        # the upper hull: roof to the sponson line, full width (its cross-section from the front view), and the wide nose
        'hullU': {'side': {'keep': [R(30, 150, 600, 222), R(30, 222, 78, 335)], 'discs': [(x, y, 53) for x, y in FW], 'open2': 7},
                  'top': {'keep': [R(8, 36, 525, 249)], 'open2': 5},
                  'front': {'cut': [R(0, 0, 400, 177), R(0, 200, 62, 400), R(318, 200, 400, 400)], 'open2': 5}},
        # the lower hull between the wheels: narrow (|Y| < .62), its bottom from the side view
        'hullL': {'side': {'keep': [R(60, 214, 560, 318)], 'discs': [(x, y, 53) for x, y in FW], 'open2': 7},
                  'top': {'add': [R(60, 80, 545, 205)], 'keep': [R(-1, -1, -1, -1)]}},
        # the turret body with its gun pods and missile pod (traced from above: the roof behind it is no outline)
        'turret': {'side': {'keep': [R(292, 62, 472, 161)], 'open2': 9},
                   'top': {'add': [R(268, 83, 412, 197), R(312, 50, 397, 77), R(312, 207, 397, 233), R(262, 122, 315, 162)], 'keep': [R(-1, -1, -1, -1)]},
                   'front': {'keep': [R(60, 86, 320, 179)], 'open2': 5}},
        'radar': {'side': {'keep': [R(425, 0, 465, 62)], 'open2': 3},
                  'front': {'keep': [R(115, 0, 262, 60)], 'open2': 3},
                  'top': {'add': [[[414, 86], [432, 92], [440, 140], [432, 192], [414, 197], [420, 140]]], 'keep': [R(-1, -1, -1, -1)]}},
    },
    'sets': {
        'all': {},
        'hull': {'side': {'discs': [(x, y, 53) for x, y in FW], 'clear': [R(185, 0, 600, 152)]},
                 'top': {'clear': [R(262, 48, 445, 236)], 'polys': [R(180, 55, 262, 80), R(180, 203, 262, 226)]},
                 'front': {'clear': [R(0, 0, 400, 176)], 'polys': [R(0, 330, 90, 400), R(290, 330, 400, 400)]},
                 'rear': {'clear': [R(0, 0, 400, 176)]}},
    },
}

# ---------------------------------------------------------------------------------------------------- Heavy AA (SAM unit 6)
SW = [(113.5, 336.5), (203.5, 336.5), (391.5, 335.5), (484.5, 336.5)]
SPEC['sam'] = {
    'cal': {'L': 6.8, 'H_px': 354, 'side': {'x0': 20, 'x1': 570, 'ground': 377}, 'top': {'x0': 18, 'x1': 517, 'yc': 127},
            'front': {'xc': 156, 'ground': 384, 'h': 379}, 'rear': {'xc': 193.5, 'ground': 396, 'h': 371}},
    'parts': {
        # the cab (front view cross-section)
        'cab': {'side': {'keep': [R(0, 130, 243, 340)], 'discs': [(x, y, 45) for x, y in SW[:2]], 'open2': 9},
                'top': {'keep': [R(0, 35, 214, 216)], 'open2': 7},
                'front': {'cut': [R(0, 0, 330, 113), R(0, 140, 40, 230), R(272, 140, 330, 230), R(0, 300, 85, 400), R(228, 300, 330, 400)], 'open2': 7}},
        # the chassis and rear deck behind the cab (rear view cross-section, legs and the mount above cut away)
        'deck': {'side': {'keep': [R(238, 254, 545, 330)], 'discs': [(x, y, 45) for x, y in SW], 'open2': 7},
                 'top': {'keep': [R(214, 33, 500, 216)], 'open2': 5},
                 'rear': {'cut': [R(0, 0, 400, 262), R(0, 0, 112, 400), R(282, 0, 400, 400)], 'open2': 5}},
        # the rotating mount: the platform, the trunnion housing with the gear wheel, the sensor column
        'mount': {'side': {'add': [[[338, 258], [338, 185], [365, 170], [445, 170], [470, 150], [488, 150], [488, 80], [545, 80],
                                    [545, 140], [550, 220], [545, 258]]], 'keep': [R(-1, -1, -1, -1)]},
                  'top': {'add': [R(300, 50, 500, 200)], 'keep': [R(-1, -1, -1, -1)]},
                  'rear': {'keep': [R(95, 80, 300, 268)], 'open2': 7}},
        # the four-cell launcher box, drawn elevated: modelled as drawn (rig.elev0)
        'launcher': {'side': {'add': [[[240, 104], [256, 34], [270, 24], [292, 30], [476, 128], [476, 160], [452, 172], [372, 176], [262, 118]]],
                              'keep': [R(-1, -1, -1, -1)]},
                     'top': {'add': [R(225, 68, 440, 166)], 'keep': [R(-1, -1, -1, -1)]},
                     'front': {'keep': [R(92, 0, 222, 112)], 'open2': 9}},
        # the radar head on the column
        'radar': {'side': {'keep': [R(484, 18, 548, 80)], 'open2': 5},
                  'rear': {'keep': [R(110, 25, 280, 78)], 'open2': 5},
                  'top': {'add': [R(436, 90, 492, 150)], 'keep': [R(-1, -1, -1, -1)]}},
    },
    'sets': {
        'all': {},
        'hull': {'side': {'discs': [(x, y, 45) for x, y in SW], 'clear': [R(238, 0, 600, 256)], 'polys': [R(235, 255, 270, 350), R(530, 250, 600, 380)]},
                 'top': {'clear': [R(214, 40, 500, 210)], 'polys': [R(205, 0, 245, 50), R(205, 200, 245, 260), R(470, 0, 520, 50), R(470, 200, 520, 260)]},
                 'front': {'clear': [R(80, 0, 240, 112)], 'polys': [R(0, 300, 85, 400), R(228, 300, 330, 400)]},
                 'rear': {'clear': [R(0, 0, 400, 262)], 'polys': [R(0, 262, 110, 400), R(282, 262, 400, 400)]}},
    },
}

# ---------------------------------------------------------------------------------------------------- Construction Rover (ECV-07)
# The sheet is a line drawing (white crane, grey chassis); it is recoloured to the photo's paint (olive body, sand boom, hazard
# stripes on the bumper, boom head, hook block and counterweight) before it is projected. 'side' is the RIGHT side view (front
# to the left); 'sideL' the left side view (front to the right), used for the left-hand faces.
RW = [(102, 206), (202, 206), (372, 206), (467, 206)]
SPEC['rover'] = {
    'cal': {'L': 5.61, 'H_px': 232, 'side': {'x0': 10, 'x1': 540, 'ground': 248},
            'sideL': {'x0': 13, 'x1': 543, 'ground': 248},
            'front': {'xc': 110.5, 'ground': 252, 'h': 242}, 'rear': {'xc': 112.5, 'ground': 252, 'h': 242}},
    'recolor': {
        'base': (.115, .125, .07), 'grey': (.035, .037, .034),
        'tan': {'side': [R(8, 8, 520, 60), R(8, 8, 50, 142)], 'sideL': [R(30, 8, 545, 60), R(500, 8, 545, 142)], 'front': [R(85, 5, 140, 90)], 'rear': [R(82, 5, 140, 48)]},
        'hazard': {'side': [R(8, 12, 48, 78), R(15, 82, 40, 118), R(36, 160, 62, 186), R(520, 70, 545, 130)],
                   'sideL': [R(505, 12, 545, 78), R(510, 82, 535, 118), R(490, 160, 516, 186), R(5, 70, 30, 130)],
                   'front': [R(32, 180, 192, 200), R(92, 110, 130, 145)], 'rear': [R(48, 70, 178, 80)]},
    },
    'parts': {
        'cab': {'side': {'keep': [R(34, 72, 192, 192)], 'discs': [(x, y, 47) for x, y in RW[:2]], 'open2': 7},
                'front': {'keep': [R(28, 86, 194, 262)], 'cut': [R(0, 168, 40, 262), R(181, 168, 230, 262)], 'open2': 7}},
        'chassis': {'side': {'keep': [R(186, 126, 546, 184)], 'discs': [(x, y, 47) for x, y in RW], 'open2': 7},
                    'rear': {'keep': [R(30, 125, 196, 240)], 'cut': [R(0, 168, 60, 262), R(166, 168, 230, 262)], 'open2': 5}},
        'house': {'side': {'keep': [R(336, 62, 546, 138), R(343, 34, 546, 64)], 'open2': 7},        # with the A-frame / sheave bracket the boom foot pins to
                  'rear': {'keep': [R(38, 44, 184, 144)], 'add': [R(45, 108, 177, 137)], 'open2': 5}},   # the house's pale skirt (near the sheet's grey)
        'boom': {'side': {'keep': [R(8, 8, 522, 40), R(8, 40, 338, 60), R(8, 60, 52, 82)], 'cut': [R(338, 36, 446, 70)], 'open2': 5},
                 'front': {'keep': [R(91, 4, 131, 200)], 'open2': 3}},
    },
    'sets': {'all': {},
             'hull': {'side': {'clear': [R(8, 0, 546, 70), R(336, 62, 546, 138), R(8, 60, 34, 150)]},
                      'sideL': {'clear': [R(0, 0, 546, 70), R(0, 62, 215, 138), R(518, 60, 546, 150)]},
                      'front': {'clear': [R(0, 0, 230, 88)], 'hfill': [(86, 88, 138, 160)]},
                      'rear': {'clear': [R(0, 0, 230, 142)]}}},
}
