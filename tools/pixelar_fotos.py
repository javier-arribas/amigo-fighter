#!/usr/bin/env python3
"""
Convierte fotos en retratos pixel art para el juego.

Uso:
  pip install pillow
  python3 tools/pixelar_fotos.py fotos/ assets/retratos/

- Pon en fotos/ una imagen por persona, con el nombre del id del roster
  (juanval.jpg, wark.png, ...). Mejor si la cara está centrada.
- Genera assets/retratos/<id>.png (48x48, paleta reducida).
- Luego en src/config/roster.js pon:  foto: 'assets/retratos/<id>.png'
"""
import sys, os
from PIL import Image, ImageOps, ImageEnhance

SIZE = 48      # resolución del retrato (más bajo = más pixelado)
COLORS = 20    # nº de colores de la paleta

def pixelate(src, dst):
    im = ImageOps.exif_transpose(Image.open(src)).convert('RGB')
    w, h = im.size
    s = min(w, h)
    # recorte cuadrado centrado, ligeramente hacia arriba (las caras suelen estar arriba)
    left = (w - s) // 2
    top = max(0, (h - s) // 2 - s // 10)
    im = im.crop((left, top, left + s, top + s))
    im = ImageEnhance.Contrast(im).enhance(1.25)
    im = ImageEnhance.Color(im).enhance(1.3)
    im = im.resize((SIZE, SIZE), Image.LANCZOS)
    im = im.quantize(colors=COLORS, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
    im.save(dst)
    print('OK', dst)

if __name__ == '__main__':
    src_dir = sys.argv[1] if len(sys.argv) > 1 else 'fotos'
    out_dir = sys.argv[2] if len(sys.argv) > 2 else 'assets/retratos'
    os.makedirs(out_dir, exist_ok=True)
    for f in sorted(os.listdir(src_dir)):
        if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp', '.heic')):
            pixelate(os.path.join(src_dir, f), os.path.join(out_dir, os.path.splitext(f)[0] + '.png'))
