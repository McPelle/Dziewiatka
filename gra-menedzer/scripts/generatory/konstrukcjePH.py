# Beton i blacha trybun: detal Poly Haven (CC0, https://polyhaven.com/license) nałożony na dotychczasowe tekstury z Blendera
# (zasoby/konstrukcje.ts — baza zostaje: zacieki betonu, rytm fal blachy). Zasada „ulepszamy, nie robimy od nowa”.
# Źródła (oficjalne API api.polyhaven.com → dl.polyhaven.org, 1k jpg, MD5 z API):
#   beton  — concrete_floor_worn_001 (Diffuse): rysy, spękania, przebarwienia;
#   blacha — corrugated_iron_02 (Diffuse × AO): fale, rzędy nitów, zabrudzenia.
# Wynik: zasoby/konstrukcjePHDane.ts — 512 px, skala szarości (WebP), średnia jasność jak w bazie (ten sam odbiór w shaderze trybun),
# odchylenie: beton 0,010 → ~0,036 (po wygładzeniu najdrobniejszych rys), blacha 0,047 → ~0,06. ZRODLA_PH=katalog — z pobranych plików (bez sieci).
import base64, hashlib, io, json, os, re, time, urllib.request
import numpy as np
from PIL import Image
from wspolne import webp

UA = {'User-Agent': 'dziewiatka-gra-generator/1.0'}
N = 512
ZASOBY = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'ui', 'three', 'zasoby')


def _pobierz(nazwa, mapa, katalog):
    if katalog:
        for roz in ('jpg', 'png'):
            p = os.path.join(katalog, f'{nazwa}_{mapa}.{roz}')
            if os.path.exists(p): return open(p, 'rb').read()
    d = json.load(urllib.request.urlopen(urllib.request.Request('https://api.polyhaven.com/files/' + nazwa, headers=UA), timeout=30)); time.sleep(1.1)
    x = d[mapa]['1k']['jpg']; b = urllib.request.urlopen(urllib.request.Request(x['url'], headers=UA), timeout=120).read(); time.sleep(1.1)
    if hashlib.md5(b).hexdigest() != x['md5']: raise SystemExit(f'MD5 niezgodne: {nazwa} {mapa}')
    return b


def _l(b):
    return np.asarray(Image.open(io.BytesIO(b)).convert('L').resize((N, N), Image.LANCZOS)).astype(np.float64) / 255


def _baza(nazwa):
    s = open(os.path.join(ZASOBY, 'konstrukcje.ts'), encoding='utf-8').read()
    b = base64.b64decode(re.search(nazwa + r' = "data:image/webp;base64,([^"]+)"', s).group(1))
    return _l(b)


def _rozmyj(a, sigma):
    # rozmycie Gaussa przez FFT — kafel zawija się na brzegach (tekstura powtarzalna bez szwów)
    f = np.fft.fftfreq(a.shape[0]); g = np.exp(-2 * (np.pi * sigma) ** 2 * (f[:, None] ** 2 + f[None, :] ** 2))
    return np.real(np.fft.ifft2(np.fft.fft2(a) * g))


def _norm(a, sr, odch):
    return np.clip((a - a.mean()) / max(a.std(), 1e-6) * odch + sr, 0, 1)


def generuj():
    kat = os.environ.get('ZRODLA_PH')
    bet0, bla0 = _baza('BETON_TEX'), _baza('BLACHA_TEX')
    # beton: zacieki bazy (znormalizowane, waga 0,6) + detal PH (rysy, spękania; bez dużych plam)
    d = _l(_pobierz('concrete_floor_worn_001', 'Diffuse', kat)); d = d - _rozmyj(d, 24.0)  # górnoprzepustowo z zawijaniem (bez szwów)
    zac = bet0 - bet0.mean(); zac = zac / max(zac.std(), 1e-6)
    bet = _norm(0.6 * zac + d / max(d.std(), 1e-6), bet0.mean(), 0.05)
    # blacha: fale bazy + fale/nity/zabrudzenia PH (Diffuse × AO)
    m = _l(_pobierz('corrugated_iron_02', 'Diffuse', kat)) * _l(_pobierz('corrugated_iron_02', 'AO', kat))
    bla = _norm(0.5 * (bla0 - bla0.mean()) / max(bla0.std(), 1e-6) + (m - m.mean()) / max(m.std(), 1e-6), bla0.mean(), 0.06)
    wpisy, suma = [], 0
    bet = _rozmyj(bet, 0.9)  # bez najdrobniejszych rys (z daleka migotałyby — zapadka: schodkowatość)
    for nazwa, a in (('BETON_PH_TEX', bet), ('BLACHA_PH_TEX', bla)):
        img = Image.fromarray((a * 255 + 0.5).astype(np.uint8), 'L').convert('RGB'); b = webp(img, 88)
        suma += len(b); wpisy.append(f'export const {nazwa} = "data:image/webp;base64,{base64.b64encode(b).decode()}";')
    with open(os.path.join(ZASOBY, 'konstrukcjePHDane.ts'), 'w', encoding='utf-8') as f:
        f.write('// Beton i blacha trybun: baza z Blendera (konstrukcje.ts) + detal Poly Haven (CC0 — LICENCJE/MAPA.md), 512 px, skala szarości.\n'
                '// Plik generowany skryptem scripts/generatory/konstrukcjePH.py — nie edytować ręcznie.\n' + '\n'.join(wpisy) + '\n')
    return {'plik': 'konstrukcjePHDane.ts', 'bajty': suma, 'szczegoly': f'beton odch {bet.std():.3f}, blacha odch {bla.std():.3f}', 'podglady': []}
