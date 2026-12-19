#!/usr/bin/env python3
"""Draws the three pictures for Speaking set 01 (Part 1.2: bazaar vs supermarket; Part 2: studying online)."""
from PIL import Image, ImageDraw
import random
S = 2
W, H = 800, 560
OUT = "/home/claude/cefr75.uz/public/media/speaking/set-01/"
p = lambda x, y: (x * S, y * S)
def box(d, x0, y0, x1, y1, **k): d.rectangle([p(x0, y0), p(x1, y1)], **k)
def rbox(d, x0, y0, x1, y1, r, **k): d.rounded_rectangle([p(x0, y0), p(x1, y1)], radius=r * S, **k)
def circle(d, x, y, r, **k): d.ellipse([p(x - r, y - r), p(x + r, y + r)], **k)

def person(d, x, y, h, shirt, skin=(224, 172, 130), hair=(50, 35, 25), bag=None, scarf=None):
    """A simple standing figure; (x, y) = feet centre, h = height."""
    hr = h * 0.09
    circle(d, x, y - h + hr, hr, fill=skin)
    d.pieslice([p(x - hr, y - h), p(x + hr, y - h + 2 * hr)], 180, 360, fill=scarf or hair)
    rbox(d, x - h * 0.13, y - h + 2 * hr, x + h * 0.13, y - h * 0.42, 6, fill=shirt)
    box(d, x - h * 0.11, y - h * 0.43, x - h * 0.015, y, fill=(60, 70, 95))
    box(d, x + h * 0.015, y - h * 0.43, x + h * 0.11, y, fill=(60, 70, 95))
    if bag:
        rbox(d, x + h * 0.13, y - h * 0.55, x + h * 0.26, y - h * 0.38, 4, fill=bag)

def save(img, name):
    img.resize((W, H), Image.LANCZOS).save(OUT + name, quality=88)
    print("saved", name)

random.seed(7)
# ---------- 1. Outdoor bazaar ----------
img = Image.new("RGB", (W * S, H * S), (190, 225, 250)); d = ImageDraw.Draw(img)
circle(d, 700, 70, 38, fill=(255, 214, 90))
box(d, 0, 330, 800, 560, fill=(214, 196, 160))
for i in range(0, 800, 40): d.line([p(i, 330), p(i - 60, 560)], fill=(200, 182, 146), width=2 * S)
colors = [(220, 70, 60), (40, 140, 110), (235, 160, 40), (60, 110, 200)]
fruit = [(230, 60, 50), (250, 170, 40), (120, 180, 60), (150, 60, 140), (250, 220, 80)]
for k, x0 in enumerate([20, 285, 550]):
    c = colors[k % 4]
    box(d, x0 + 10, 160, x0 + 18, 340, fill=(110, 80, 50)); box(d, x0 + 212, 160, x0 + 220, 340, fill=(110, 80, 50))
    for j in range(5):
        col = c if j % 2 == 0 else (250, 245, 235)
        d.polygon([p(x0 + j * 46, 150), p(x0 + (j + 1) * 46, 150), p(x0 + (j + 1) * 46 - 4, 200), p(x0 + j * 46 + 4, 200)], fill=col)
    d.polygon([p(x0 - 6, 150), p(x0 + 236, 150), p(x0 + 222, 118), p(x0 + 8, 118)], fill=tuple(int(v * 0.8) for v in c))
    rbox(d, x0, 290, x0 + 230, 345, 6, fill=(150, 105, 60))
    for b in range(4):
        bx = x0 + 18 + b * 52
        rbox(d, bx, 262, bx + 44, 292, 5, fill=(185, 140, 85))
        fc = fruit[(b + k) % 5]
        for _ in range(7):
            circle(d, bx + random.randint(8, 36), 262 + random.randint(-6, 4), 7, fill=fc)
    person(d, x0 + 115, 262, 70, shirt=(90, 90, 160), scarf=(200, 60, 90) if k == 1 else None)
for x, sh, bg in [(140, 480, (60, 160, 120)), (230, 505, (200, 90, 60)), (420, 470, (240, 180, 50)), (600, 500, (90, 120, 200)), (700, 470, (150, 80, 150))]:
    person(d, x, bg[0] and sh, 150, shirt=bg, bag=(200, 170, 120) if x % 3 == 0 else None)
save(img, "bazaar.jpg")

# ---------- 2. Supermarket ----------
img = Image.new("RGB", (W * S, H * S), (245, 247, 250)); d = ImageDraw.Draw(img)
box(d, 0, 0, 800, 70, fill=(230, 234, 240))
for x in range(60, 800, 160): rbox(d, x, 20, x + 90, 32, 6, fill=(255, 255, 240))
box(d, 0, 380, 800, 560, fill=(220, 224, 230))
for x in range(0, 800, 80): d.line([p(x, 380), p(x, 560)], fill=(205, 210, 218), width=2 * S)
prod = [(230, 70, 60), (60, 120, 210), (250, 190, 40), (60, 170, 110), (240, 240, 240), (170, 90, 170)]
for x0, x1 in [(20, 360), (440, 780)]:
    box(d, x0, 90, x1, 380, fill=(200, 206, 214))
    for row, y in enumerate([110, 175, 240, 305]):
        box(d, x0 + 6, y + 52, x1 - 6, y + 58, fill=(150, 158, 170))
        x = x0 + 14
        while x < x1 - 30:
            w = random.choice([18, 22, 26]); hh = random.choice([30, 38, 44])
            rbox(d, x, y + 52 - hh, x + w, y + 52, 3, fill=random.choice(prod))
            x += w + 5
rbox(d, 300, 40, 500, 80, 10, fill=(37, 99, 235))
# trolley
tx, ty = 470, 470
d.line([p(tx, ty - 80), p(tx + 140, ty - 80)], fill=(120, 125, 135), width=5 * S)
d.polygon([p(tx + 10, ty - 75), p(tx + 140, ty - 75), p(tx + 125, ty - 15), p(tx + 25, ty - 15)], outline=(120, 125, 135), width=4 * S)
for i in range(5): d.line([p(tx + 25 + i * 24, ty - 72), p(tx + 35 + i * 22, ty - 18)], fill=(150, 155, 165), width=2 * S)
for c, (a, b) in zip(prod, [(40, 40), (70, 30), (95, 45)]): rbox(d, tx + a, ty - 75 - b, tx + a + 22, ty - 75, 3, fill=c)
circle(d, tx + 35, ty + 5, 9, fill=(60, 60, 60)); circle(d, tx + 120, ty + 5, 9, fill=(60, 60, 60))
person(d, 410, 500, 170, shirt=(60, 160, 120))
person(d, 160, 470, 150, shirt=(220, 110, 70), bag=(250, 250, 250))
person(d, 690, 480, 150, shirt=(90, 110, 200))
save(img, "supermarket.jpg")

# ---------- 3. Studying online at home ----------
img = Image.new("RGB", (W * S, H * S), (248, 240, 228)); d = ImageDraw.Draw(img)
rbox(d, 540, 50, 740, 220, 8, fill=(180, 220, 245), outline=(255, 255, 255), width=8 * S)   # window
d.line([p(640, 54), p(640, 216)], fill=(255, 255, 255), width=6 * S)
box(d, 60, 60, 240, 70, fill=(140, 100, 60)); [rbox(d, 70 + i * 32, 0 + 18, 96 + i * 32, 60, 3, fill=c) for i, c in enumerate([(200, 70, 60), (60, 120, 200), (240, 180, 50), (60, 160, 110), (150, 80, 150)])]
box(d, 0, 400, 800, 560, fill=(196, 160, 120))
rbox(d, 120, 330, 700, 360, 6, fill=(150, 105, 65))                                          # desk
box(d, 150, 360, 170, 520, fill=(130, 90, 55)); box(d, 650, 360, 670, 520, fill=(130, 90, 55))
# laptop
d.polygon([p(330, 330), p(530, 330), p(550, 342), p(310, 342)], fill=(120, 125, 135))
rbox(d, 345, 200, 515, 330, 8, fill=(60, 65, 75))
rbox(d, 355, 210, 505, 320, 4, fill=(225, 238, 252))
circle(d, 405, 255, 22, fill=(224, 172, 130)); d.pieslice([p(383, 233), p(427, 277)], 180, 360, fill=(90, 60, 40))
rbox(d, 380, 278, 430, 320, 8, fill=(60, 120, 200))
for i in range(3): rbox(d, 445, 228 + i * 22, 495, 240 + i * 22, 3, fill=(170, 190, 220))
# student (seen from behind-ish, at the desk)
circle(d, 250, 228, 32, fill=(224, 172, 130)); d.pieslice([p(218, 196), p(282, 260)], 160, 380, fill=(40, 30, 25))
rbox(d, 205, 260, 300, 345, 16, fill=(230, 120, 80))
d.line([p(290, 290), p(345, 318)], fill=(230, 120, 80), width=14 * S)
rbox(d, 225, 205, 275, 214, 4, fill=(50, 50, 50))                                            # headphones band
circle(d, 220, 230, 9, fill=(50, 50, 50)); circle(d, 280, 230, 9, fill=(50, 50, 50))
# notebook and cup
d.polygon([p(560, 318), p(650, 312), p(660, 330), p(565, 334)], fill=(255, 255, 255))
rbox(d, 600, 290, 625, 318, 4, fill=(240, 240, 240)); d.arc([p(618, 296), p(634, 312)], 270, 90, fill=(240, 240, 240), width=4 * S)
save(img, "online-study.jpg")
