# Przekodowanie obrazów PNG w katalogu (rekurencyjnie) do prawdziwych plików .webp (z przezroczystością) — dla strony (PWA).
# Plik .png zostaje zastąpiony plikiem .webp tylko wtedy, gdy jest mniejszy. Wypisuje JSON {stara_ścieżka_względna: nowa}.
# Jakość 90, metoda 4, kanał alfa bezstratnie — na ekranie iPhone'a nieodróżnialne od PNG (herby ≤ 384 px).
# Wyniki są w pamięci podręcznej po skrócie SHA-1 pliku (domyślnie ~/.cache/dziewiatka/webp, zmienna DZ_WEBP_CACHE):
# kolejne wydania przekodowują tylko nowe/zmienione obrazy (pierwsze ~20 min, następne kilka sekund).
# Użycie: python3 scripts/paczka/webp.py <katalog> [--jakosc 90]
import sys, os, io, json, hashlib
from concurrent.futures import ProcessPoolExecutor
from PIL import Image

def jeden(p):
    b = open(p, 'rb').read()
    if b[:4] == b'RIFF' and b[8:12] == b'WEBP':  # już WebP pod nazwą .png (herby_webp.py)
        w = b
    else:
        h = hashlib.sha1(b).hexdigest()
        k = os.path.join(CACHE, h + f'-q{JAKOSC}-m4.webp')
        k6 = os.path.join(CACHE, h + f'-q{JAKOSC}.webp')  # starsze wpisy (metoda 6) też są dobre
        if os.path.exists(k6): k = k6
        if os.path.exists(k):
            w = open(k, 'rb').read()
        else:
            try:
                im = Image.open(io.BytesIO(b)); im.load()
                bb = io.BytesIO(); im.save(bb, 'WEBP', quality=JAKOSC, method=4, alpha_quality=100); w = bb.getvalue()  # metoda 4: kilka razy szybciej niż 6, rozmiar +2–3%
            except Exception:
                w = b''  # nie da się przekodować — zapamiętaj jako „zostaw PNG”
            try:
                t = k + f'.{os.getpid()}.tmp'; open(t, 'wb').write(w); os.replace(t, k)
            except OSError: pass
        if not w: return None, len(b), len(b)
    if len(w) >= len(b): return None, len(b), len(b)
    n = p[:-4] + '.webp'; open(n, 'wb').write(w); os.remove(p)
    return n, len(b), len(w)

CACHE = os.environ.get('DZ_WEBP_CACHE') or os.path.expanduser('~/.cache/dziewiatka/webp')
os.makedirs(CACHE, exist_ok=True)
JAKOSC = int(sys.argv[sys.argv.index('--jakosc') + 1]) if '--jakosc' in sys.argv else 90
if __name__ == '__main__':
    kat = sys.argv[1]
    pliki = [os.path.join(k, f) for k, _, fs in os.walk(kat) for f in fs if f.endswith('.png')]
    mapa = {}; przed = po = 0
    with ProcessPoolExecutor(max_workers=max(2, min(8, os.cpu_count() or 4))) as ex:
        for p, (n, a, b) in zip(pliki, ex.map(jeden, pliki, chunksize=32)):
            przed += a; po += b
            if n: mapa[os.path.relpath(p, kat)] = os.path.relpath(n, kat)
    print(json.dumps(mapa))
    print(f'WebP: {len(mapa)}/{len(pliki)} plików, {przed/1048576:.1f} MB → {po/1048576:.1f} MB', file=sys.stderr)
