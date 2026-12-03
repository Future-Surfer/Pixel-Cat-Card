"""Build a fictional HA-style tile as reusable raster runs; no live HA values."""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parent.parent
font_paths = [Path('C:/Windows/Fonts/arial.ttf'), Path('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf')]
font_path = next(p for p in font_paths if p.exists())
image = Image.new('RGB', (168, 104), '#f7f5f0')
d = ImageDraw.Draw(image)
d.rounded_rectangle((0, 0, 167, 103), radius=12, fill='#ffffff', outline='#dce1e5', width=1)
d.ellipse((14, 15, 48, 49), fill='#e2f3fb')
d.rounded_rectangle((29, 21, 34, 37), radius=2, outline='#039be5', width=2)
d.ellipse((27, 32, 36, 41), fill='#039be5')
d.text((58, 19), 'Living room', font=ImageFont.truetype(str(font_path), 14), fill='#20252b')
d.text((58, 38), 'Temperature', font=ImageFont.truetype(str(font_path), 11), fill='#6b747c')
d.text((16, 65), '21.5 °C', font=ImageFont.truetype(str(font_path), 23), fill='#20252b')
image = image.quantize(colors=32).convert('RGB')
ops = []
for y in range(image.height):
    x = 0
    while x < image.width:
        colour = image.getpixel((x, y))
        end = x + 1
        while end < image.width and image.getpixel((end, y)) == colour:
            end += 1
        if colour != (247, 245, 240):
            ops.append({'x': x, 'y': y, 'w': end-x, 'h': 1, 'c': '#%02x%02x%02x' % colour})
        x = end
target = root / 'prototype/media-assets/temperature-tile.json'
target.parent.mkdir(parents=True, exist_ok=True)
target.write_text(json.dumps({'id': 'fictional-temperature-tile', 'width': 168, 'height': 104, 'fictional': True, 'source': 'scripts/render-media-tile.py', 'font': font_path.name, 'ops': ops}, separators=(',', ':'))+'\n', encoding='utf-8')
print(f'{target.name}: {len(ops)} raster runs; fictional Living room / 21.5 °C')
