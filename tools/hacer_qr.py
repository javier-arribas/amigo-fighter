#!/usr/bin/env python3
"""
Genera un QR imprimible con la URL del juego, para la tarjeta del regalo.

Uso:
  pip install "qrcode[pil]"
  python3 tools/hacer_qr.py https://TU_USUARIO.github.io/amigo-fighter/

Crea qr.png (QR grande con el título debajo) en la carpeta actual.
"""
import sys
import qrcode
from PIL import Image, ImageDraw, ImageFont

if len(sys.argv) < 2:
    sys.exit('Uso: python3 tools/hacer_qr.py <URL del juego>')
url = sys.argv[1]

qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=20, border=2)
qr.add_data(url)
qr.make(fit=True)
img = qr.make_image(fill_color='#1c0838', back_color='white').convert('RGB')

w, h = img.size
out = Image.new('RGB', (w, h + 140), 'white')
out.paste(img, (0, 0))
d = ImageDraw.Draw(out)
try:
    font = ImageFont.truetype('arial.ttf', 56)
    small = ImageFont.truetype('arial.ttf', 28)
except OSError:
    font = small = ImageFont.load_default()
for text, f, y in (('AMIGO FIGHTER', font, h + 10), ('Escanéalo y añádelo a tu pantalla de inicio', small, h + 85)):
    tw = d.textlength(text, font=f)
    d.text(((w - tw) / 2, y), text, fill='#1c0838', font=f)
out.save('qr.png')
print('OK qr.png ->', url)
