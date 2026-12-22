# Generator band reklamowych: atlas tablic dla WSZYSTKICH fikcyjnych sponsorów gry (SPONSORZY_NAZWY z src/engine/sezon.ts —
# jedno źródło prawdy, nowa nazwa w grze = nowa tablica po ponownym uruchomieniu). Każda marka dostaje stały (z hasza nazwy)
# „brand”: paletę, układ (pełny kolor / białe tło / ciemne z akcentem / dzielone / skośne pasy), znak graficzny dobrany do branży
# (liść, płomień, koło zębate, dach, błyskawica, góry, kłos, kropla, fala, sygnał, piłka, moneta, strzałka) i krój napisu.
# Wyłącznie oryginalne, wymyślone znaki — żadnych prawdziwych logotypów.
# Wynik: src/ui/three/zasoby/reklamyDane.ts (REKLAMY_ATLAS WebP 2048×1280, 4×20 tablic 512×64; REKLAMY_INDEKS nazwa → slot).
import os, re, zlib, json, colorsys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from wspolne import G, webp, data_url, zapisz_ts, podglad, ZASOBY_3D

W, H, KOL, WIER, SS = 1024, 128, 4, 20, 4  # SS = nadpróbkowanie; sesja 7: 1024×128 na tablicę (4K: atlas 4096×2560, limit tekstur telefonu)
FONTY = {
    'black': '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf',
    'xbold': '/usr/share/fonts/opentype/inter/InterDisplay-ExtraBold.otf',
    'bold_it': '/usr/share/fonts/opentype/inter/InterDisplay-BlackItalic.otf',
    'semi': '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf',
    'cond': '/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf',
    'serif': '/usr/share/fonts/truetype/dejavu/DejaVuSerifCondensed-Bold.ttf',
}

BRANZE = [  # (słowa kluczowe, znak, hasło)
    (('agro', 'eko', 'zielon', 'rol', 'farm', 'owoc', 'drew'), 'lisc', 'z natury lokalnie'),
    (('tatr', 'beskid', 'karpat', 'gór', 'turyst', 'hotel'), 'gory', 'bliżej gór'),
    (('tel', 'media', 'radio', 'gazet', 'portal', 'korona'), 'sygnal', 'zawsze na bieżąco'),
    (('gaz', 'oil', 'paliw', 'nafto', 'term'), 'plomien', 'energia w ruchu'),
    (('stal', 'metal', 'most', 'sprzęt', 'techno'), 'tryb', 'stal z charakterem'),
    (('bud', 'dom', 'cegł', 'cement', 'mur', 'szkło', 'plast'), 'dach', 'budujemy region'),
    (('energ', 'prąd', 'elektro', 'węgiel'), 'blysk', 'prąd dla regionu'),
    (('kłos', 'piekar', 'mlecz', 'mięs', 'spożyw', 'chłodn', 'rybk', 'fish'), 'klos', 'smak regionu'),
    (('chem', 'farm'), 'kropla', 'nauka dla ludzi'),
    (('bałtyk', 'wiśl', 'vistul', 'odra', 'arka'), 'fala', 'od morza do gór'),
    (('typ', 'gol', 'kupon', 'sport'), 'pilka', 'graj z głową 18+'),
    (('bank', 'kasa', 'skarb', 'invest', 'ubezp', 'piast'), 'moneta', 'bezpieczne finanse'),
    (('trans', 'logist', 'moto', 'auto', 'star', 'zbyt'), 'strzalka', 'dowieziemy na czas'),
]


def nazwy_sponsorow():
    src = open(os.path.join(G, 'src', 'engine', 'sezon.ts'), encoding='utf-8').read()
    m = re.search(r'const SPONSORZY_NAZWY = \[(.*?)\];', src, re.S)
    return re.findall(r'"([^"]+)"', m.group(1))


def hsl(h, s, l):
    r, g, b = colorsys.hls_to_rgb(h % 1, l, s)
    return (int(r * 255), int(g * 255), int(b * 255))


def znak(d: ImageDraw.ImageDraw, rodzaj: str, cx, cy, r, kol, tlo):
    """Prosty, oryginalny znak graficzny (wektorowo, w nadpróbkowaniu)."""
    if rodzaj == 'lisc':
        pts = [(cx + r * math.sin(t) * (0.55 if t < math.pi else 0.55), cy - r * math.cos(t)) for t in np.linspace(0, 2 * math.pi, 40)]
        pts = [(cx + 0.55 * r * math.sin(t) * math.sin(t / 2) * 1.6, cy - r * math.cos(t)) for t in np.linspace(0, 2 * math.pi, 48)]
        d.polygon(pts, fill=kol); d.line([(cx, cy + r), (cx, cy - r * 0.6)], fill=tlo, width=max(2, int(r * 0.12)))
    elif rodzaj == 'plomien':
        pts = []
        for t in np.linspace(0, 1, 30): pts.append((cx - r * 0.6 * math.sin(t * math.pi) * (1 - 0.3 * t), cy + r - 2 * r * t))
        for t in np.linspace(1, 0, 30): pts.append((cx + r * 0.6 * math.sin(t * math.pi) * (1 - 0.1 * t) + r * 0.15 * math.sin(t * 6), cy + r - 2 * r * t * 0.95))
        d.polygon(pts, fill=kol); d.ellipse([cx - r * 0.25, cy + r * 0.1, cx + r * 0.25, cy + r * 0.75], fill=tlo)
    elif rodzaj == 'tryb':
        n = 8; pts = []
        for i in range(n * 2):
            a = i * math.pi / n; rr = r if i % 2 == 0 else r * 0.78
            for da in (-0.17, 0.17): pts.append((cx + rr * math.cos(a + da), cy + rr * math.sin(a + da)))
        d.polygon(pts, fill=kol); d.ellipse([cx - r * 0.35, cy - r * 0.35, cx + r * 0.35, cy + r * 0.35], fill=tlo)
    elif rodzaj == 'dach':
        d.polygon([(cx - r, cy), (cx, cy - r), (cx + r, cy), (cx + r * 0.75, cy), (cx, cy - r * 0.62), (cx - r * 0.75, cy)], fill=kol)
        d.rectangle([cx - r * 0.6, cy + r * 0.1, cx + r * 0.6, cy + r * 0.85], fill=kol); d.rectangle([cx - r * 0.18, cy + r * 0.35, cx + r * 0.18, cy + r * 0.85], fill=tlo)
    elif rodzaj == 'blysk':
        d.polygon([(cx + r * 0.2, cy - r), (cx - r * 0.55, cy + r * 0.12), (cx - r * 0.02, cy + r * 0.12), (cx - r * 0.25, cy + r), (cx + r * 0.6, cy - r * 0.18), (cx + r * 0.05, cy - r * 0.18)], fill=kol)
    elif rodzaj == 'gory':
        d.polygon([(cx - r * 1.2, cy + r * 0.7), (cx - r * 0.35, cy - r * 0.6), (cx + r * 0.05, cy), (cx + r * 0.45, cy - r), (cx + r * 1.2, cy + r * 0.7)], fill=kol)
        d.polygon([(cx + r * 0.45, cy - r), (cx + r * 0.25, cy - r * 0.65), (cx + r * 0.45, cy - r * 0.72), (cx + r * 0.62, cy - r * 0.62)], fill=tlo)
    elif rodzaj == 'klos':
        d.line([(cx, cy + r), (cx, cy - r)], fill=kol, width=max(2, int(r * 0.12)))
        for i in range(4):
            y = cy - r * 0.75 + i * r * 0.42
            for s in (-1, 1): d.ellipse([cx + s * r * 0.32 - r * 0.22, y - r * 0.13, cx + s * r * 0.32 + r * 0.22, y + r * 0.13], fill=kol)
    elif rodzaj == 'kropla':
        pts = [(cx + r * 0.75 * math.sin(t) * (1 - math.cos(t)) * 0.6, cy - r + r * 1.6 * (1 - math.cos(t)) / 2 * 1.2) for t in np.linspace(0, 2 * math.pi, 50)]
        d.polygon(pts, fill=kol)
    elif rodzaj == 'fala':
        for k in range(3):
            pts = [(cx - r + 2 * r * t, cy - r * 0.5 + k * r * 0.5 + r * 0.22 * math.sin(t * 2 * math.pi * 1.5)) for t in np.linspace(0, 1, 40)]
            d.line(pts, fill=kol, width=max(2, int(r * 0.22)))
    elif rodzaj == 'sygnal':
        d.ellipse([cx - r * 0.9, cy + r * 0.45, cx - r * 0.5, cy + r * 0.85], fill=kol)
        for k in (1, 2, 3): d.arc([cx - r * 0.7 - k * r * 0.5, cy + r * 0.65 - k * r * 0.5, cx - r * 0.7 + k * r * 0.5, cy + r * 0.65 + k * r * 0.5], 270, 360, fill=kol, width=max(2, int(r * 0.18)))
    elif rodzaj == 'pilka':
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=kol)
        pts = [(cx + r * 0.38 * math.cos(a), cy + r * 0.38 * math.sin(a)) for a in np.linspace(-math.pi / 2, 1.5 * math.pi, 6)[:-1]]
        d.polygon(pts, fill=tlo)
        for (px, py) in pts: d.line([(px, py), (cx + (px - cx) * 2.5, cy + (py - cy) * 2.5)], fill=tlo, width=max(2, int(r * 0.1)))
    elif rodzaj == 'moneta':
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=kol); d.ellipse([cx - r * 0.72, cy - r * 0.72, cx + r * 0.72, cy + r * 0.72], outline=tlo, width=max(2, int(r * 0.1)))
        d.rectangle([cx - r * 0.12, cy - r * 0.45, cx + r * 0.12, cy + r * 0.45], fill=tlo)
    elif rodzaj == 'strzalka':
        d.polygon([(cx - r, cy - r * 0.3), (cx + r * 0.2, cy - r * 0.3), (cx + r * 0.2, cy - r * 0.8), (cx + r, cy), (cx + r * 0.2, cy + r * 0.8), (cx + r * 0.2, cy + r * 0.3), (cx - r, cy + r * 0.3)], fill=kol)
        d.polygon([(cx - r * 1.3, cy - r * 0.3), (cx - r * 1.1, cy - r * 0.3), (cx - r * 0.9, cy + r * 0.3), (cx - r * 1.1, cy + r * 0.3)], fill=kol)
    else:  # monogram w kole
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=kol)


def tablica(nazwa: str) -> Image.Image:
    h = zlib.crc32(nazwa.encode())
    los = np.random.default_rng(h)
    low = nazwa.lower()
    zn, haslo = 'kolo', 'partner klubu'
    for slowa, z, hs in BRANZE:
        if any(s in low for s in slowa): zn, haslo = z, hs; break
    odc = float(los.choice([0.0, 0.02, 0.07, 0.12, 0.3, 0.37, 0.47, 0.55, 0.6, 0.64, 0.72, 0.97]))  # typowe barwy marek (mniej fuksji)
    if zn == 'lisc': odc = los.uniform(0.25, 0.4)
    if zn == 'plomien': odc = los.uniform(0.0, 0.09)
    if zn in ('fala', 'kropla'): odc = los.uniform(0.52, 0.62)
    glowny = hsl(odc, los.uniform(0.55, 0.85), los.uniform(0.3, 0.45))
    akcent = hsl(odc + los.choice([0.08, 0.5, -0.12, 0.15]), los.uniform(0.7, 0.95), los.uniform(0.5, 0.6))
    styl = int(los.integers(0, 5))
    font = FONTY[['black', 'xbold', 'bold_it', 'cond', 'black'][int(los.integers(0, 5))]]
    if 'piekar' in low or 'kasa' in low or 'skarb' in low: font = FONTY['serif']
    w, hh = W * SS, H * SS
    im = Image.new('RGB', (w, hh)); d = ImageDraw.Draw(im)
    bialy, ciemny = (246, 246, 242), (16, 20, 28)
    if styl == 0:  # pełny kolor marki, gradient pionowy
        for y in range(hh):
            t = y / hh; d.line([(0, y), (w, y)], fill=tuple(int(c * (1.12 - 0.3 * t)) for c in glowny))
        kol_t, kol_z, tlo_z = bialy, bialy, glowny
    elif styl == 1:  # białe tło, pasek u dołu
        d.rectangle([0, 0, w, hh], fill=bialy); d.rectangle([0, hh * 0.86, w, hh], fill=glowny)
        kol_t, kol_z, tlo_z = glowny, akcent, bialy
    elif styl == 2:  # ciemne z akcentem
        for y in range(hh):
            t = y / hh; d.line([(0, y), (w, y)], fill=tuple(int(c + 18 * (1 - t)) for c in ciemny))
        d.rectangle([0, 0, w, hh * 0.07], fill=akcent)
        kol_t, kol_z, tlo_z = bialy, akcent, ciemny
    elif styl == 3:  # dzielone: pole znaku + pole nazwy
        d.rectangle([0, 0, w, hh], fill=bialy if los.uniform() < 0.5 else ciemny)
        tlo_n = im.getpixel((5, 5))
        d.polygon([(0, 0), (w * 0.24, 0), (w * 0.2, hh), (0, hh)], fill=glowny)
        kol_t = glowny if tlo_n == bialy else bialy
        kol_z, tlo_z = bialy, glowny
    else:  # skośne pasy na końcu
        d.rectangle([0, 0, w, hh], fill=glowny)
        for k in range(6):
            x0 = w * 0.78 + k * hh * 0.45
            d.polygon([(x0, hh), (x0 + hh * 0.25, hh), (x0 + hh * 0.25 + hh * 0.6, 0), (x0 + hh * 0.6, 0)], fill=akcent if k % 2 == 0 else tuple(int(c * 0.75) for c in glowny))
        kol_t, kol_z, tlo_z = bialy, bialy, glowny
    # znak
    r = hh * 0.3
    zx = (w * 0.1) if styl == 3 else (hh * 0.62)
    znak(d, zn, zx, hh * 0.47, r, kol_z, tlo_z)
    # napis: dopasowany do wolnej szerokości
    tekst = nazwa.upper() if (h >> 3) % 3 else nazwa
    x0 = (w * 0.26) if styl == 3 else (hh * 1.25)
    x1 = w * (0.76 if styl == 4 else 0.96)
    rozm = int(hh * 0.62)
    while True:
        f = ImageFont.truetype(font, rozm)
        bb = d.textbbox((0, 0), tekst, font=f)
        if bb[2] - bb[0] <= (x1 - x0) * (0.97 if styl in (1, 3) else 1) or rozm < hh * 0.25: break
        rozm -= SS
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    jest_haslo = styl in (1, 2, 3) and rozm > hh * 0.42 and tw < (x1 - x0) * 0.75
    ty = hh * (0.36 if jest_haslo else 0.47) - th / 2 - bb[1]
    tx = x0 + ((x1 - x0) - tw) / 2 if not jest_haslo else x0 + hh * 0.08
    d.text((tx, ty), tekst, font=f, fill=kol_t)
    if jest_haslo:
        fh = ImageFont.truetype(FONTY['semi'], int(hh * 0.15))
        hy = min(ty + bb[3] + hh * 0.04, hh * 0.84 - hh * 0.17)  # hasło zawsze nad dolnym paskiem
        d.text((tx + 2 * SS, hy), haslo.upper(), font=fh, fill=akcent if styl == 2 else tuple(int(c * 0.8) for c in kol_t))
    return im.resize((W, H), Image.LANCZOS)


def generuj():
    nazwy = nazwy_sponsorow()
    assert len(nazwy) <= KOL * WIER, 'za mało miejsc w atlasie'
    atlas = Image.new('RGB', (W * KOL, H * WIER), (0, 0, 0))
    indeks = {}
    for i, n in enumerate(nazwy):
        atlas.paste(tablica(n), ((i % KOL) * W, (i // KOL) * H)); indeks[n] = i
    b = webp(atlas, 82)
    rozm = zapisz_ts(os.path.join(ZASOBY_3D, 'reklamyDane.ts'),
                     'Bandy reklamowe fikcyjnych sponsorów (generator scripts/generatory/reklamy.py): atlas 4×20 tablic 1024×128 px (WebP),\n'
                     'indeks nazwa sponsora → numer tablicy (wiersze od góry, kolumny od lewej). Nazwy z SPONSORZY_NAZWY (src/engine/sezon.ts).',
                     [('REKLAMY_KOL', str(KOL)), ('REKLAMY_WIER', str(WIER)), ('REKLAMY_W', str(W)), ('REKLAMY_H', str(H)),
                      ('REKLAMY_ATLAS', f'"{data_url(b)}"'),
                      ('REKLAMY_INDEKS', 'JSON.parse(' + json.dumps(json.dumps(indeks, ensure_ascii=False), ensure_ascii=False) + ') as Record<string, number>')])
    p = podglad('reklamy_atlas.png', atlas)
    # podgląd z bliska: 12 pierwszych tablic powiększonych
    zbl = Image.new('RGB', (W * 2, H * 6))
    for k in range(12):
        zbl.paste(atlas.crop(((k % KOL) * W, (k // KOL) * H, (k % KOL + 1) * W, (k // KOL + 1) * H)), ((k % 2) * W, (k // 2) * H))
    p2 = podglad('reklamy_zblizenie.png', zbl.resize((W * 2, H * 6)))
    return {'plik': 'src/ui/three/zasoby/reklamyDane.ts', 'bajty': rozm, 'szczegoly': {'atlas': len(b), 'tablic': len(nazwy)}, 'podglady': [p, p2]}


if __name__ == '__main__':
    print(generuj())
