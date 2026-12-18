#!/usr/bin/env python3
"""Draws the Navruz Park map for Listening set 01, Part 4 (letters A–H)."""
from PIL import Image, ImageDraw, ImageFont
S = 2  # draw at 2x, then downscale for smooth edges
W, H = 900 * S, 700 * S
img = Image.new("RGB", (W, H), (236, 247, 236))
d = ImageDraw.Draw(img)
F = "/usr/share/fonts/opentype/inter/"
font = lambda w, size: ImageFont.truetype(F + f"Inter-{w}.otf", size * S)
p = lambda x, y: (x * S, y * S)

# park border
d.rounded_rectangle([p(20, 20), p(880, 680)], radius=24 * S, outline=(120, 170, 120), width=4 * S)
# path around the lake and main path
path = (214, 200, 170)
d.ellipse([p(225, 90), p(675, 330)], outline=path, width=26 * S)
d.rectangle([p(437, 320), p(463, 680)], fill=path)
# lake
d.ellipse([p(280, 125), p(620, 295)], fill=(160, 205, 240), outline=(110, 165, 215), width=3 * S)
d.text(p(450, 210), "LAKE", fill=(50, 100, 160), font=font("SemiBold", 26), anchor="mm")
# oak tree next to C
d.ellipse([p(225, 418), p(275, 468)], fill=(70, 140, 70))
d.rectangle([p(246, 466), p(254, 484)], fill=(110, 80, 50))
d.text(p(250, 500), "oak tree", fill=(60, 110, 60), font=font("Medium", 15), anchor="mm")
# entrance
d.text(p(450, 660), "▲ MAIN ENTRANCE", fill=(60, 60, 60), font=font("Bold", 18), anchor="mm")
d.text(p(450, 545), "main path", fill=(120, 100, 70), font=font("Medium", 14), anchor="mm")
# compass
d.text(p(835, 60), "N", fill=(60, 60, 60), font=font("Bold", 22), anchor="mm")
d.polygon([p(835, 75), p(825, 100), p(845, 100)], fill=(60, 60, 60))

letters = {"A": (330, 610), "B": (570, 610), "C": (330, 450), "D": (570, 450),
           "E": (195, 210), "F": (705, 210), "G": (450, 60), "H": (800, 450)}
for k, (x, y) in letters.items():
    d.ellipse([p(x - 24, y - 24), p(x + 24, y + 24)], fill=(255, 255, 255), outline=(37, 99, 235), width=4 * S)
    d.text(p(x, y), k, fill=(29, 78, 216), font=font("Bold", 24), anchor="mm")

img.resize((900, 700), Image.LANCZOS).save("/home/claude/cefr75.uz/public/media/listening/set-01/map.png")
print("map saved")
