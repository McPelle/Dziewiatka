# Pakowanie tkanin wypieczonych w Blenderze (scripts/generatory/tkaniny_blender.py) — 2.1.18.
#   python3 scripts/generatory/tkaniny_pakuj.py <katalog_wypieków>
# Z surowych map float32 H/R/O (kafelkowalne, .npy z Blendera) liczy mapy normalnych (OpenGL, zawijanie krawędzi) i ORM (R okluzja, G szorstkość, B faktura nadruku),
# zapisuje wg tieru profilu grafiki (ui/jakosc4k/profil.ts):
#   średni  — 512 px wbudowane w src/ui/three/zasoby/tkaninyDane.ts (TK_KOSZULKA_*, TK_SPODENKI_*), działa też bez sieci i w aplikacji
#   wysoki/4K — 1024 px pliki public3d/tekstury/tkaniny/*.webp (+ .ktx2, gdy jest koder) ładowane leniwie (tkaniny.ts)
#   prążek ściągacza — 128×256 wbudowany (TK_PRAZEK_N; kołnierz 3D, płytki — gra B N3/N10)
# Słaby profil nie używa map tkanin (Lambert, lekka grafika).
import os, re, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from wspolne import normalne, normalne_u8, do_u8, webp, data_url, gladz, ZASOBY_3D

WYP = sys.argv[1]
KORZEN = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PLIKI = os.path.join(KORZEN, 'public3d', 'tekstury', 'tkaniny')
# siła mapy normalnych z wysokości (na 512 px; skalowana z rozdzielczością, by nachylenie nie zależało od rozmiaru)
SILA = {'koszulka': 0.9, 'spodenki': 0.7, 'prazek': 6.0}  # prążek: 128 px = 4 prążki — mocniej w mapie, płytkość daje normalScale kołnierza (0,27)


def wczytaj(nazwa, kanal, n):
    return np.load(os.path.join(WYP, f'{nazwa}_{kanal}_{n}.npy')).astype(np.float32)


def mapy(nazwa, n):
    h, r, o = (wczytaj(nazwa, k, n) for k in 'HRO')
    nrm = normalne(h, SILA[nazwa] * n / 512)
    hn = (h - h.min()) / (h.max() - h.min() + 1e-6)
    wnek = np.clip(gladz(hn, 3.0 * n / 512) - hn, 0, 1)  # okluzja zagłębień (jak tkaniny.py) × okluzja z węzłów Blendera
    ao = np.clip(o * (1 - wnek * 1.5), 0.35, 1)
    if nazwa == 'koszulka': ao = 0.75 + 0.25 * ao  # okluzja w splocie ledwo widoczna (poliester sublimowany)
    orm = np.stack([ao, np.clip(r, 0, 1), np.ones_like(h) if nazwa == 'spodenki' else 0.6 + 0.4 * hn], -1)
    return nrm, orm


def main():
    os.makedirs(PLIKI, exist_ok=True)
    wpisy = {}
    for nazwa in ('koszulka', 'spodenki'):
        nrm, orm = mapy(nazwa, 512)
        wpisy[f'TK_{nazwa.upper()}_N'] = data_url(webp(Image.fromarray(normalne_u8(nrm)), 88))
        wpisy[f'TK_{nazwa.upper()}_ORM'] = data_url(webp(Image.fromarray(do_u8(orm)), 88))
        nrm, orm = mapy(nazwa, 1024)
        for k, img in (('n', Image.fromarray(normalne_u8(nrm))), ('orm', Image.fromarray(do_u8(orm)))):
            p = os.path.join(PLIKI, f'{nazwa}-{k}-1024.webp'); open(p, 'wb').write(webp(img, 90)); img.save(p[:-5] + '.png')
            print(p, os.path.getsize(p))
    nrm, _ = mapy('prazek', 128)
    wpisy['TK_PRAZEK_N'] = data_url(webp(Image.fromarray(normalne_u8(nrm)), 92))
    sc = os.path.join(ZASOBY_3D, 'tkaninyDane.ts'); t = open(sc, encoding='utf-8').read()
    for k, v in wpisy.items():
        nowa = f'export const {k} = "{v}";'
        t, ile = re.subn(rf'^export const {k} = ".*";$', lambda _m: nowa, t, flags=re.M)
        if not ile: t += nowa + '\n'
    if '// 2.1.18: koszulka, spodenki i prążek' not in t:
        t = t.replace('// Plik generowany', '// 2.1.18: koszulka, spodenki i prążek ściągacza — Blender (węzły OSL + wypiekanie): scripts/generatory/tkaniny_blender.py + tkaniny_pakuj.py.\n// Plik generowany', 1)
    open(sc, 'w', encoding='utf-8').write(t)
    print('tkaninyDane.ts', os.path.getsize(sc))


main()
