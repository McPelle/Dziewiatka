# Przekodowanie obrazów PNG w katalogu (rekurencyjnie) do prawdziwych plików .webp (z przezroczystością) — dla strony (PWA).
# Plik .png zostaje zastąpiony plikiem .webp tylko wtedy, gdy jest mniejszy. Wypisuje JSON {stara_ścieżka_względna: nowa}.
# Jakość 90, metoda 6, kanał alfa bezstratnie — na ekranie iPhone'a nieodróżnialne od PNG (herby ≤ 384 px).
# Użycie: python3 scripts/paczka/webp.py <katalog> [--jakosc 90]
import sys, os, io, json
from concurrent.futures import ProcessPoolExecutor
from PIL import Image

def jeden(p):
    b = open(p, 'rb').read()
    if b[:4] == b'RIFF' and b[8:12] == b'WEBP':  # już WebP pod nazwą .png (herby_webp.py)
        w = b
    else:
        try:
            im = Image.open(io.BytesIO(b)); im.load()
            bb = io.BytesIO(); im.save(bb, 'WEBP', quality=JAKOSC, method=6, alpha_quality=100); w = bb.getvalue()
        except Exception:
            return None, len(b), len(b)
    if len(w) >= len(b): return None, len(b), len(b)
    n = p[:-4] + '.webp'; open(n, 'wb').write(w); os.remove(p)
    return n, len(b), len(w)

JAKOSC = int(sys.argv[sys.argv.index('--jakosc') + 1]) if '--jakosc' in sys.argv else 90
if __name__ == '__main__':
    kat = sys.argv[1]
    pliki = [os.path.join(k, f) for k, _, fs in os.walk(kat) for f in fs if f.endswith('.png')]
    mapa = {}; przed = po = 0
    with ProcessPoolExecutor(max_workers=4) as ex:
        for p, (n, a, b) in zip(pliki, ex.map(jeden, pliki, chunksize=32)):
            przed += a; po += b
            if n: mapa[os.path.relpath(p, kat)] = os.path.relpath(n, kat)
    print(json.dumps(mapa))
    print(f'WebP: {len(mapa)}/{len(pliki)} plików, {przed/1048576:.1f} MB → {po/1048576:.1f} MB', file=sys.stderr)
