"""Builds public/head-bg.jpg from Gray's Anatomy (1918) fig. 994 (public domain).
Steps: remove the static tongue and soft palate (the app draws moving ones),
remove side labels, tint each tissue a soft colour, crop and upscale.
Usage: python3 -I tools/make_background.py <gray994.png> <out.jpg>
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

src, out = sys.argv[1], sys.argv[2]
g = Image.open(src).convert('L')
W, H = g.size
d = ImageDraw.Draw(g)

AIR = 58
# 1. erase the static tongue and soft palate (filled as air space)
TONGUE = [(458, 386), (440, 362), (400, 346), (350, 340), (305, 348), (275, 368), (256, 398), (250, 440), (252, 490),
          (260, 518), (300, 532), (360, 536), (420, 530), (443, 505), (450, 460), (455, 420), (462, 400)]
VELUM = [(304, 300), (276, 306), (252, 322), (238, 350), (232, 380), (236, 396), (250, 396), (256, 370), (270, 342), (300, 324), (306, 316)]
d.polygon(TONGUE, fill=AIR)
d.polygon(VELUM, fill=AIR)
# 2. remove labels on the right of the neck (on white background)
for box in [(447, 598, 600, 622), (447, 624, 600, 650), (410, 650, 600, 674), (392, 670, 600, 700), (395, 700, 600, 861)]:
    d.rectangle(box, fill=255)

L = np.array(g).astype(float) / 255.0

def mask(poly, blur=4):
    m = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m).polygon(poly, fill=255)
    return np.array(m.filter(ImageFilter.GaussianBlur(blur))).astype(float) / 255.0

def hexrgb(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)

# head outline (face profile measured from the drawing, neck added by hand)
PROFILE = [(485, 90), (499, 120), (524, 150), (546, 180), (568, 210), (568, 228), (543, 240), (513, 255), (504, 285),
           (511, 315), (517, 345), (509, 360), (490, 376), (502, 390), (517, 405), (502, 435), (498, 450), (510, 480),
           (516, 510), (512, 540), (497, 570), (473, 600), (452, 615), (428, 632), (404, 650), (390, 670), (386, 700), (388, 861)]
HEAD = [(0, 90)] + PROFILE + [(0, 861)]

regions = [  # (polygon, colour). Later entries win.
    (HEAD, '#f0c2a6'),  # skin / soft tissue
    ([(300, 140), (420, 115), (500, 175), (545, 235), (505, 292), (300, 302), (250, 300), (262, 220)], '#f2b9b2'),  # nasal lining
    ([(0, 90), (335, 90), (335, 150), (300, 212), (255, 262), (218, 300), (188, 330), (0, 330)], '#efe3c8'),  # skull base
    ([(398, 90), (482, 90), (476, 152), (420, 152)], '#efe3c8'),  # frontal bone
    ([(0, 330), (214, 330), (214, 861), (0, 861)], '#efe3c8'),  # spine
    ([(300, 296), (440, 286), (472, 298), (476, 322), (432, 314), (300, 320)], '#efe3c8'),  # hard palate
    ([(440, 438), (486, 440), (492, 542), (452, 548), (436, 500)], '#efe3c8'),  # jaw bone
    ([(258, 522), (446, 528), (452, 560), (405, 602), (300, 584), (258, 560)], '#d98476'),  # floor-of-mouth muscles
    ([(318, 560), (402, 600), (392, 705), (332, 725), (300, 622)], '#bcd3e3'),  # larynx cartilage
    ([(244, 504), (262, 498), (344, 598), (326, 612)], '#f1d98a'),  # epiglottis
    ([(456, 326), (486, 326), (487, 386), (462, 386)], '#ffffff'),  # upper teeth
    ([(454, 390), (481, 390), (480, 440), (457, 440)], '#ffffff'),  # lower teeth
    ([(470, 336), (520, 330), (522, 445), (472, 445)], '#e48f8a'),  # lips
]
rgb = np.ones((H, W, 3)) * hexrgb('#fbf8f1')
tint = np.ones((H, W, 3)) * hexrgb('#fbf8f1')
for poly, col in regions:
    m = mask(poly)[..., None]
    tint = tint * (1 - m) + hexrgb(col) * m
inside = mask(HEAD, 2)[..., None]
# air spaces: large dark areas
blurL = np.array(Image.fromarray((L * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))).astype(float) / 255
air = np.clip((0.42 - blurL) / 0.15, 0, 1)[..., None] * inside
tint = tint * (1 - air) + hexrgb('#5b6b7d') * air
ink = tint * 0.22
Lc = L[..., None]
col = ink + (tint - ink) * Lc
rgb = rgb * (1 - inside) + col * inside
# outside the head: keep the drawing's lines on the page colour
outside_col = hexrgb('#fbf8f1') * Lc + hexrgb('#3a3a3a') * (1 - Lc)
rgb = rgb * inside + outside_col * (1 - inside)

img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
img = img.crop((150, 90, 600, 720))
img = img.resize((img.width * 2, img.height * 2), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 60, 2))
img.save(out, quality=86, optimize=True, progressive=True)
print(out, img.size)
