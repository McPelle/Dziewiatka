# Niebo HDRI do odbić i oświetlenia otoczenia (IBL) sceny meczu: Poly Haven, licencja CC0 (https://polyhaven.com/license).
# Pobranie WYŁĄCZNIE z oficjalnego API Poly Haven (api.polyhaven.com → dl.polyhaven.org), wersja 1k .hdr, z kontrolą MD5 z API;
# zmniejszenie uśrednianiem pól (energia słońca zachowana) do 256×128 i zapis płaskiego RGBE (Radiance) w base64 —
# moduł ładowany leniwie (dynamiczny import), parsowany RGBELoaderem, potem PMREM. Deterministyczne dla tych samych plików źródłowych.
# Użycie: python3 scripts/generatory/generuj.py --tylko niebaHdri   (ŹRÓDŁA_HDRI=katalog z już pobranymi .hdr — bez pobierania)
import base64, hashlib, json, os, time, urllib.request
import numpy as np


# pora/pogoda → zasób Poly Haven (nazwa, autor wg strony zasobu) — dobór: czyste niebo bez terenu („puresky”), bo misa stadionu zasłania horyzont
NIEBA = {
    'dzien': 'kloofendal_48d_partly_cloudy_puresky',  # południe, częściowe zachmurzenie
    'pochmurno': 'kloofendal_overcast_puresky',       # pełne zachmurzenie (deszcz, mgła, śnieg)
    'zmierzch': 'belfast_sunset_puresky',             # zachód słońca (mecze wieczorne)
    'noc': 'kloppenheim_07_puresky',                  # noc, zachmurzenie podświetlone miastem
}
W, H = 256, 128
UA = {'User-Agent': 'dziewiatka-gra-generator/1.0'}


def _pobierz(nazwa, katalog):
    if katalog and os.path.exists(os.path.join(katalog, nazwa + '.hdr')):
        dane = open(os.path.join(katalog, nazwa + '.hdr'), 'rb').read(); pliki = None
    else:
        pliki = json.load(urllib.request.urlopen(urllib.request.Request('https://api.polyhaven.com/files/' + nazwa, headers=UA), timeout=30))
        time.sleep(1.1)
        dane = urllib.request.urlopen(urllib.request.Request(pliki['hdri']['1k']['hdr']['url'], headers=UA), timeout=120).read()
        time.sleep(1.1)
        if hashlib.md5(dane).hexdigest() != pliki['hdri']['1k']['hdr']['md5']: raise SystemExit('MD5 niezgodne: ' + nazwa)
    return dane


def _czytaj_hdr(b):
    i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); osie = b[i:j].split(); h, w = int(osie[1]), int(osie[3]); p = j + 1
    out = np.zeros((h, w, 4), np.uint8)
    for y in range(h):
        if b[p] == 2 and b[p + 1] == 2:  # nowe RLE: 4 kanały osobno
            p += 4
            for c in range(4):
                x = 0
                while x < w:
                    n = b[p]; p += 1
                    if n > 128: n -= 128; out[y, x:x + n, c] = b[p]; p += 1
                    else: out[y, x:x + n, c] = np.frombuffer(b[p:p + n], np.uint8); p += n
                    x += n
        else: out[y] = np.frombuffer(b[p:p + w * 4], np.uint8).reshape(w, 4); p += w * 4
    e = out[..., 3].astype(np.float64); f = np.where(e > 0, np.ldexp(1.0, (e - 136).astype(int)), 0.0)
    return out[..., :3].astype(np.float64) * f[..., None]


def _rgbe(rgb):
    m = rgb.max(-1); mant, ex = np.frexp(m); s = np.where(m > 1e-32, mant * 256.0 / np.maximum(m, 1e-32), 0)
    o = np.zeros(rgb.shape[:2] + (4,), np.uint8)
    o[..., :3] = np.clip(rgb * s[..., None], 0, 255).astype(np.uint8); o[..., 3] = np.where(m > 1e-32, ex + 128, 0)
    return o


def generuj():
    katalog = os.environ.get('ŹRÓDŁA_HDRI') or os.environ.get('ZRODLA_HDRI'); wiersze = []; suma = 0
    for klucz, nazwa in NIEBA.items():
        rgb = _czytaj_hdr(_pobierz(nazwa, katalog)); h, w = rgb.shape[:2]
        maly = rgb.reshape(H, h // H, W, w // W, 3).mean((1, 3))  # uśrednienie pól: suma energii słońca bez zmian
        # normalizacja: natężenie oświetlenia z górnej półkuli (cos·dΩ, luminancja) = 1 — niebo daje barwę i kierunek światła,
        # a siłę ustala gra (environmentIntensity, jak przy dotychczasowej mapie otoczenia); bez tego noc byłaby ~1000× ciemniejsza
        th = (np.arange(H) + 0.5) / H * np.pi; wz = (np.cos(th) * np.sin(th)).clip(0)[:, None] * (np.pi / H) * (2 * np.pi / W)
        lum = maly @ np.array([0.2126, 0.7152, 0.0722]); irr = float((lum * wz).sum()); maly = maly / irr * np.pi
        plik = b'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y %d +X %d\n' % (H, W) + _rgbe(maly).tobytes()
        b64 = base64.b64encode(plik).decode(); suma += len(b64)
        wiersze.append(f'  /** Poly Haven „{nazwa}” (CC0), 1k → {W}×{H} */ {klucz}: "{b64}",')
    sciezka = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'ui', 'three', 'zasoby', 'niebaHdriDane.ts')
    with open(sciezka, 'w', encoding='utf-8') as f:
        f.write('// Niebo HDRI (Poly Haven, CC0 — https://polyhaven.com/license), płaskie RGBE ' + f'{W}×{H}' + ' w base64.\n'
                '// Plik generowany skryptem scripts/generatory/niebaHdri.py — nie edytować ręcznie. Ładowany leniwie (zasoby/niebaHdri.ts).\n'
                'export const NIEBA_HDRI = {\n' + '\n'.join(wiersze) + '\n} as const;\n')
    return {'plik': 'niebaHdriDane.ts', 'bajty': suma, 'szczegoly': ', '.join(f'{k}={v}' for k, v in NIEBA.items()), 'podglady': []}
