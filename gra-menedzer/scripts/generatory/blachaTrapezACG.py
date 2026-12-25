# Spód dachów trybun: profil blachy trapezowej z ambientCG (CC0, https://docs.ambientcg.com/license/) — CorrugatedSteel009.
# Dotąd spód poszycia był gładki (detal blachy Poly Haven w konstrukcjePHDane.ts ma odchylenie ~0,06 i rzut z góry xz, więc
# od spodu poszycie czytało się jak jednolita płyta). Fale biegną w spadku dachu (od tyłu trybuny ku krawędzi), czyli wzdłuż
# przekroju; zmienność jest więc tylko wzdłuż trybuny — wystarcza jednowymiarowy profil (AO × jasność Color, uśrednione w poprzek fal).
# Źródło (oficjalne API ambientcg.com/api/v2 → plik 1K-JPG.zip, rozmiar zgodny z API): 15 fal na kafel pliku.
# Wynik: zasoby/blachaTrapezDane.ts — 256 × 4 px (16 fal po 16 px), skala szarości (PNG), średnia 0,5 (shader: mnożnik 1 + A·(p − 0,5)).
# ZRODLA_ACG=katalog — z pobranego pliku CorrugatedSteel009_1K-JPG.zip (bez sieci).
import base64, io, json, os, time, urllib.request, zipfile
import numpy as np
from PIL import Image

UA = {'User-Agent': 'dziewiatka-gra-generator/1.0'}
NAZWA = 'CorrugatedSteel009'
FAL_ZRODLA, FAL = 15, 16  # fal w pliku ambientCG / w kaflu wyniku
ZASOBY = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'ui', 'three', 'zasoby')


def _zip():
    kat = os.environ.get('ZRODLA_ACG')
    if kat:
        return open(os.path.join(kat, f'{NAZWA}_1K-JPG.zip'), 'rb').read()
    q = f'https://ambientcg.com/api/v2/full_json?type=Material&id={NAZWA}&include=downloadData'
    d = json.load(urllib.request.urlopen(urllib.request.Request(q, headers=UA), timeout=30)); time.sleep(1.1)
    a = d['foundAssets'][0]
    x = [f for f in a['downloadFolders']['default']['downloadFiletypeCategories']['zip']['downloads'] if f['attribute'] == '1K-JPG'][0]
    b = urllib.request.urlopen(urllib.request.Request(x['fullDownloadPath'], headers=UA), timeout=120).read(); time.sleep(1.1)
    if len(b) != x['size']: raise SystemExit(f'rozmiar niezgodny z API: {len(b)} ≠ {x["size"]}')
    return b


def generuj():
    z = zipfile.ZipFile(io.BytesIO(_zip()))
    mapa = lambda m: np.asarray(Image.open(io.BytesIO(z.read(f'{NAZWA}_1K-JPG_{m}.jpg'))).convert('L'), np.float64) / 255
    ao, kol = mapa('AmbientOcclusion'), mapa('Color')
    pr = (ao * kol).mean(axis=1)  # fale poziome w pliku: profil wzdłuż wysokości kafla (512 px, 15 fal)
    # jedna fala uśredniona po fazie (15 fal pliku), potem 16 fal × 16 px: liczba fal = potęga dwójki, więc poziom mipmapy 16 px
    # to dokładnie średnia jednej fali — bez mory z daleka (przy 15 falach na 256 px mipmapy dawały słoje w narożnikach)
    P = len(pr) / FAL_ZRODLA; faza = (np.arange(len(pr)) % P) / P; B = 64
    jedna = np.array([pr[(faza >= i / B) & (faza < (i + 1) / B)].mean() for i in range(B)])
    jedna = jedna.reshape(16, B // 16).mean(axis=1)
    pr = np.tile(jedna, FAL)
    pr = np.clip((pr - pr.mean()) / max(pr.std(), 1e-6) * 0.18 + 0.5, 0, 1)
    img = Image.fromarray(np.repeat((pr * 255 + 0.5).astype(np.uint8)[None, :], 4, axis=0), 'L')
    b = io.BytesIO(); img.save(b, 'PNG', optimize=True); b = b.getvalue()
    with open(os.path.join(ZASOBY, 'blachaTrapezDane.ts'), 'w', encoding='utf-8') as f:
        f.write('// Profil blachy trapezowej spodu dachów trybun: ambientCG CorrugatedSteel009 (CC0 — LICENCJE/MAPA.md), 256 × 4 px, 16 fal na kafel.\n'
                '// Plik generowany skryptem scripts/generatory/blachaTrapezACG.py — nie edytować ręcznie.\n'
                f'export const BLACHA_TRAPEZ_TEX = "data:image/png;base64,{base64.b64encode(b).decode()}";\n'
                f'/** fal na kafel tekstury */\nexport const BLACHA_TRAPEZ_FAL = {FAL};\n')
    return {'plik': 'blachaTrapezDane.ts', 'bajty': len(b), 'szczegoly': f'profil 256 px, odch {pr.std():.3f}', 'podglady': []}


if __name__ == '__main__':
    print(generuj())
