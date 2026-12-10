# Ikony aplikacji (ekran początkowy telefonu, karta przeglądarki, Android) generowane z AKTUALNEGO logo gry
# (src/ui/zasoby/logo.ts → LOGO_TARCZA). Wołane automatycznie przy każdym wydaniu — zmiana logo = nowa ikona.
# Użycie: python3 scripts/ikony/ikony.py   (z katalogu gra-menedzer)
import base64, io, os, re, sys
from PIL import Image, ImageDraw, ImageFilter

G = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# Herb z generatora studia grafiki (scripts/studio-grafiki/generatory/logoGry, `komponuj.py wepnij N`) ma własne, dopracowane
# ikony (osobne tło, strefy bezpieczne iOS/Android, favicon) — znacznik assets/ikona/wersja.txt: nie nadpisujemy ich tutaj.
if os.path.exists(os.path.join(G, 'assets/ikona/wersja.txt')):
    print('ikony z generatora logoGry (assets/ikona/wersja.txt) — bez zmian'); sys.exit(0)
src = open(os.path.join(G, 'src/ui/zasoby/logo.ts'), encoding='utf-8').read()
m = re.search(r'LOGO_TARCZA\s*=\s*"data:image/[a-z]+;base64,([^"]+)"', src)
if not m: sys.exit('brak LOGO_TARCZA w logo.ts')
logo = Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGBA')

def ikona(n, maskowalna=False):
    # tło: granat nocnego stadionu z delikatną poświatą (motyw gry)
    tlo = Image.new('RGBA', (n, n))
    d = ImageDraw.Draw(tlo)
    for y in range(n):
        t = y / (n - 1)
        d.line([(0, y), (n, y)], fill=(int(14 + 10 * (1 - t)), int(26 + 18 * (1 - t)), int(46 + 30 * (1 - t)), 255))
    pos = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    ImageDraw.Draw(pos).ellipse([n * 0.12, n * 0.05, n * 0.88, n * 0.8], fill=(255, 206, 71, 60))
    tlo = Image.alpha_composite(tlo, pos.filter(ImageFilter.GaussianBlur(n * 0.08)))
    skala = 0.62 if maskowalna else 0.78  # strefa bezpieczna ikon maskowalnych (Android)
    w = int(n * skala); h = int(w * logo.height / logo.width)
    if h > n * skala: h = int(n * skala); w = int(h * logo.width / logo.height)
    l = logo.resize((w, h), Image.LANCZOS)
    cien = Image.new('RGBA', (n, n), (0, 0, 0, 0)); cien.paste((0, 0, 0, 150), ((n - w) // 2, (n - h) // 2 + n // 40), l)
    tlo = Image.alpha_composite(tlo, cien.filter(ImageFilter.GaussianBlur(n / 60)))
    tlo.alpha_composite(l, ((n - w) // 2, (n - h) // 2))
    return tlo.convert('RGB')

wyj = os.path.join(G, 'assets/ikona'); os.makedirs(wyj, exist_ok=True)
ikona(180).save(os.path.join(wyj, 'ikona9-180.png'), optimize=True)
ikona(512, True).save(os.path.join(wyj, 'ikona9-512.png'), optimize=True)
ikona(1024).save(os.path.join(G, 'assets/icon.png'), optimize=True)          # Expo (aplikacja natywna)
ikona(48).save(os.path.join(G, 'assets/favicon.png'), optimize=True)
print('ikony z aktualnego logo: 180, 512 (maskowalna), 1024, favicon')
