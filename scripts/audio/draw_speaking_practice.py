#!/usr/bin/env python3
"""Pictures for Speaking practice sets 01 and 02 (simple original illustrations)."""
from PIL import Image, ImageDraw
import random
S, W, H = 2, 800, 560
ROOT = "/home/claude/cefr75.uz/public/media/speaking/"
p = lambda x, y: (x * S, y * S)
def box(d, x0, y0, x1, y1, **k): d.rectangle([p(x0, y0), p(x1, y1)], **k)
def rbox(d, x0, y0, x1, y1, r, **k): d.rounded_rectangle([p(x0, y0), p(x1, y1)], radius=r * S, **k)
def circle(d, x, y, r, **k): d.ellipse([p(x - r, y - r), p(x + r, y + r)], **k)
def line(d, pts, w, fill): d.line([p(*q) for q in pts], fill=fill, width=int(w * S), joint="curve")
SKIN = [(224, 172, 130), (198, 140, 100), (240, 200, 160)]

def person(d, x, y, h, shirt, skin=SKIN[0], hair=(50, 35, 25), legs=(60, 70, 95), pose="stand", scarf=None):
    hr = h * 0.09
    if pose == "run":
        line(d, [(x, y - h * 0.45), (x - h * 0.2, y)], h * 0.07, legs)
        line(d, [(x, y - h * 0.45), (x + h * 0.15, y - h * 0.2), (x + h * 0.25, y - h * 0.05)], h * 0.07, legs)
        line(d, [(x, y - h * 0.75), (x + h * 0.18, y - h * 0.6)], h * 0.05, skin)
        line(d, [(x, y - h * 0.75), (x - h * 0.15, y - h * 0.55)], h * 0.05, skin)
    else:
        box(d, x - h * 0.11, y - h * 0.43, x - h * 0.015, y, fill=legs)
        box(d, x + h * 0.015, y - h * 0.43, x + h * 0.11, y, fill=legs)
    rbox(d, x - h * 0.13, y - h + 2 * hr, x + h * 0.13, y - h * 0.42, 6, fill=shirt)
    circle(d, x, y - h + hr, hr, fill=skin)
    d.pieslice([p(x - hr, y - h), p(x + hr, y - h + 2 * hr)], 180, 360, fill=scarf or hair)

def seated(d, x, y, h, shirt, skin=SKIN[0], hair=(50, 35, 25), scarf=None):
    """Upper body of a person sitting behind a table (y = table top)."""
    hr = h * 0.18
    rbox(d, x - h * 0.28, y - h * 0.62, x + h * 0.28, y + 4, 10, fill=shirt)
    circle(d, x, y - h * 0.62 - hr * 0.9, hr, fill=skin)
    d.pieslice([p(x - hr, y - h * 0.62 - hr * 1.9), p(x + hr, y - h * 0.62 + hr * 0.1)], 180, 360, fill=scarf or hair)

def save(img, path):
    img.resize((W, H), Image.LANCZOS).save(ROOT + path, quality=88)
    print("saved", path)

random.seed(11)
# ---------------- practice-01: football (team) ----------------
img = Image.new("RGB", (W * S, H * S), (180, 220, 250)); d = ImageDraw.Draw(img)
box(d, 0, 230, 800, 560, fill=(90, 170, 90))
for i in range(0, 800, 80): box(d, i, 230, i + 40, 560, fill=(84, 160, 84))
line(d, [(400, 230), (400, 560)], 3, (240, 250, 240)); d.ellipse([p(330, 340), p(470, 440)], outline=(240, 250, 240), width=3 * S)
box(d, 20, 180, 26, 300, fill=(255, 255, 255)); box(d, 20, 180, 110, 186, fill=(255, 255, 255)); box(d, 104, 180, 110, 300, fill=(255, 255, 255))
for x, y, c, pose in [(230, 470, (220, 60, 50), "run"), (330, 430, (40, 90, 200), "run"), (520, 480, (220, 60, 50), "stand"), (620, 420, (40, 90, 200), "run"), (160, 400, (40, 90, 200), "stand")]:
    person(d, x, y, 150, shirt=c, skin=random.choice(SKIN), pose=pose)
circle(d, 395, 468, 12, fill=(255, 255, 255)); circle(d, 395, 468, 4, fill=(30, 30, 30))
save(img, "practice-01/football.jpg")

# ---------------- practice-01: running alone in a park ----------------
img = Image.new("RGB", (W * S, H * S), (255, 226, 190)); d = ImageDraw.Draw(img)
circle(d, 140, 110, 50, fill=(255, 190, 90))
box(d, 0, 300, 800, 560, fill=(120, 185, 110))
d.polygon([p(250, 560), p(370, 300), p(430, 300), p(650, 560)], fill=(215, 190, 150))
for x in [60, 160, 640, 740]:
    box(d, x - 8, 200, x + 8, 320, fill=(110, 80, 50)); circle(d, x, 190, 55, fill=(60, 140, 70))
person(d, 440, 500, 210, shirt=(250, 150, 40), skin=SKIN[1], pose="run")
rbox(d, 452, 330, 470, 344, 4, fill=(40, 40, 40))   # music player on the arm
save(img, "practice-01/running.jpg")

# ---------------- practice-01: family dinner ----------------
img = Image.new("RGB", (W * S, H * S), (250, 238, 220)); d = ImageDraw.Draw(img)
rbox(d, 560, 40, 760, 190, 8, fill=(190, 220, 245), outline=(255, 255, 255), width=8 * S)
box(d, 0, 420, 800, 560, fill=(200, 160, 120))
for x, c, sk, sc in [(170, (60, 120, 200), SKIN[0], None), (310, (200, 80, 90), SKIN[2], (150, 60, 120)), (490, (60, 160, 110), SKIN[0], None), (630, (240, 180, 60), SKIN[1], (90, 60, 40))]:
    seated(d, x, 330, 170 if x in (170, 490) else 140, shirt=c, skin=sk, scarf=sc)
rbox(d, 80, 320, 720, 350, 10, fill=(150, 100, 60)); box(d, 110, 350, 130, 460, fill=(130, 85, 50)); box(d, 670, 350, 690, 460, fill=(130, 85, 50))
d.ellipse([p(330, 300), p(470, 330)], fill=(250, 250, 250)); d.ellipse([p(350, 296), p(450, 318)], fill=(230, 160, 60))  # plov
for x in [170, 260, 540, 630]: d.ellipse([p(x - 30, 310), p(x + 30, 326)], fill=(245, 245, 245))
circle(d, 405, 230, 16, fill=(240, 240, 240)); line(d, [(405, 215), (405, 200)], 3, (240, 240, 240))  # teapot hint
save(img, "practice-01/family-dinner.jpg")

# ---------------- practice-02: busy city street ----------------
img = Image.new("RGB", (W * S, H * S), (200, 215, 230)); d = ImageDraw.Draw(img)
for x0, h, c in [(0, 300, (120, 130, 150)), (130, 380, (90, 100, 125)), (270, 260, (140, 150, 170)), (390, 420, (100, 110, 135)), (540, 330, (130, 140, 160)), (670, 390, (95, 105, 130))]:
    box(d, x0, 380 - h, x0 + 125, 380, fill=c)
    for wy in range(380 - h + 20, 360, 34):
        for wx in range(x0 + 14, x0 + 110, 28): box(d, wx, wy, wx + 14, wy + 18, fill=(250, 230, 150) if random.random() > 0.5 else (200, 210, 225))
box(d, 0, 380, 800, 560, fill=(80, 80, 85)); box(d, 0, 380, 800, 400, fill=(170, 170, 170))
for x in range(20, 800, 90): box(d, x, 470, x + 50, 476, fill=(240, 240, 240))
for x, c in [(60, (220, 50, 50)), (250, (240, 200, 40)), (440, (50, 110, 200)), (620, (240, 240, 240))]:
    rbox(d, x, 420, x + 140, 470, 12, fill=c); rbox(d, x + 25, 400, x + 110, 425, 8, fill=tuple(min(255, v + 30) for v in c))
    circle(d, x + 30, 472, 12, fill=(30, 30, 30)); circle(d, x + 110, 472, 12, fill=(30, 30, 30))
for x in [90, 150, 330, 520, 700]: person(d, x, 398, 90, shirt=random.choice([(200, 80, 60), (60, 120, 200), (60, 160, 110), (150, 80, 150)]), skin=random.choice(SKIN))
save(img, "practice-02/city.jpg")

# ---------------- practice-02: quiet village ----------------
img = Image.new("RGB", (W * S, H * S), (185, 225, 250)); d = ImageDraw.Draw(img)
d.polygon([p(0, 260), p(160, 120), p(330, 250), p(500, 100), p(800, 260), p(800, 300), p(0, 300)], fill=(150, 170, 190))
d.polygon([p(420, 150), p(500, 100), p(570, 150)], fill=(250, 250, 255))
box(d, 0, 300, 800, 560, fill=(150, 200, 110))
for x0 in [90, 420]:
    box(d, x0, 260, x0 + 200, 380, fill=(225, 200, 160)); d.polygon([p(x0 - 15, 262), p(x0 + 100, 200), p(x0 + 215, 262)], fill=(170, 90, 60))
    rbox(d, x0 + 80, 310, x0 + 120, 380, 4, fill=(120, 80, 50)); box(d, x0 + 20, 290, x0 + 60, 325, fill=(180, 215, 240)); box(d, x0 + 140, 290, x0 + 180, 325, fill=(180, 215, 240))
for x in [330, 700, 760]:
    box(d, x - 7, 250, x + 7, 380, fill=(110, 80, 50)); circle(d, x, 240, 45, fill=(70, 150, 70))
for x in range(320, 360, 14): circle(d, x, 230 + (x % 3) * 10, 6, fill=(230, 60, 60))
# cow and a man with a donkey cart hint
rbox(d, 560, 430, 680, 480, 18, fill=(250, 250, 250)); circle(d, 690, 440, 18, fill=(250, 250, 250)); [box(d, xx, 475, xx + 10, 510, fill=(250, 250, 250)) for xx in (570, 600, 640, 665)]
circle(d, 600, 450, 10, fill=(40, 40, 40)); circle(d, 640, 460, 12, fill=(40, 40, 40))
person(d, 250, 500, 130, shirt=(90, 120, 170), skin=SKIN[1])
save(img, "practice-02/village.jpg")

# ---------------- practice-02: tourists at a historic building ----------------
img = Image.new("RGB", (W * S, H * S), (190, 225, 250)); d = ImageDraw.Draw(img)
box(d, 0, 400, 800, 560, fill=(225, 205, 165))
box(d, 180, 150, 620, 400, fill=(215, 175, 120))                       # madrasa facade
d.rounded_rectangle([p(320, 120), p(480, 400)], radius=0, fill=(200, 160, 105))
d.pieslice([p(345, 170), p(455, 280)], 180, 360, fill=(40, 100, 170)); box(d, 345, 225, 455, 400, fill=(40, 100, 170))  # arch (portal)
for x0 in [200, 520]:
    for y0 in [180, 260, 330]: d.pieslice([p(x0, y0), p(x0 + 60, y0 + 50)], 180, 360, fill=(60, 130, 180)); box(d, x0, y0 + 25, x0 + 60, y0 + 55, fill=(60, 130, 180))
for xm in [150, 650]:
    box(d, xm - 18, 90, xm + 18, 400, fill=(205, 165, 110)); circle(d, xm, 90, 22, fill=(40, 120, 170))
d.ellipse([p(370, 50), p(430, 130)], fill=(40, 130, 180))             # dome
for i, x in enumerate([120, 230, 560, 640, 700]):
    person(d, x, 520, 130, shirt=random.choice([(230, 90, 60), (60, 120, 200), (250, 190, 60), (60, 160, 110)]), skin=random.choice(SKIN))
rbox(d, 245, 420, 265, 436, 3, fill=(40, 40, 40))                       # camera
rbox(d, 570, 410, 620, 450, 4, fill=(240, 240, 240))                     # map
save(img, "practice-02/historic-site.jpg")
