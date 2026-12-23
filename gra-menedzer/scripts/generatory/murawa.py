# Generator murawy (PBR): kafelkowalne mapy trawy na poziomie źdźbeł, gleba (łysiny, błoto) i mapa zużycia całego boiska.
#   MUR_TRAWA_A  (512², RGB): R = jasność źdźbła (wariacja albedo, bez światła), G = zeschnięcie (żółknięcie), B = wysokość źdźbła
#                (czubki — szron, okluzja w darni)
#   MUR_TRAWA_N  (512², RGB): normalne źdźbeł (OpenGL)
#   MUR_ZIEMIA_A (256², RGB): albedo gleby z kamyczkami i grudkami (bez cieni)
#   MUR_ZIEMIA_N (256², RGB): normalne gleby
#   MUR_MAPA     (256×168, RGBA, bezstratnie): zużycie dla boiska z otoczeniem (113 × 74 m): R = gra (pola bramkowe, karne, środek),
#                G = ścieżki sędziów liniowych i rozgrzewki, B = zastoiska wody (spadek do linii bocznych, zagłębienia), A = plamistość
# Kolory, pasy koszenia, połysk zależny od kąta patrzenia, linie, pogoda — liczone w shaderze (src/ui/three/zasoby/murawa.ts).
import os
import numpy as np
from PIL import Image, ImageDraw
from wspolne import (rng, szum, gladz, normalne, normalne_u8, do_u8, webp, data_url, zapisz_ts, podglad, kafelki, oswietl, ZASOBY_3D)

N = 2048  # sesja 7 (4K): darń 2048² (≈0,56 mm/px na kaflu 1,15 m); wygląd jak przy 512 — rozmiary źdźbeł skalowane K = N/512
NG = 1024  # gleba 1024² (było 256)
DL, SZ, ZAP_X, ZAP_Y = 105.0, 68.0, 4.0, 3.0  # boisko + otoczenie (mapa zużycia obejmuje oba)


def zdzbla(r, n=N, ile=None):
    """Darń widziana z góry: krótkie, wąskie źdźbła o losowym kierunku (lekko pochylone po koszeniu),
    rysowane od nasady (nisko) do czubka (wysoko), z zawijaniem na krawędziach kafla."""
    K = n / 512  # skala względem projektu 512 px (sesja 7)
    ile = ile or int(52000 * K * K)
    S = 2  # nadpróbkowanie
    W = n * S
    h = Image.new('L', (W, W), 0); jas = Image.new('L', (W, W), 128); zes = Image.new('L', (W, W), 0)
    dh, dj, dz = ImageDraw.Draw(h), ImageDraw.Draw(jas), ImageDraw.Draw(zes)
    x0 = r.uniform(0, W, ile); y0 = r.uniform(0, W, ile)
    kat = r.normal(-np.pi / 2, 0.75, ile)  # przeważnie „w górę” kafla — po koszeniu źdźbła są pochylone
    dl = r.uniform(5, 14, ile) * S * K
    gr = r.uniform(1.6, 2.6, ile) * S * K
    j = np.clip(r.normal(0.5, 0.14, ile), 0, 1)
    z = np.clip(r.gamma(1.2, 0.12, ile), 0, 1)
    wys = r.uniform(0.55, 1.0, ile)
    for i in range(ile):
        segs = 4
        for k in range(segs):
            t0, t1 = k / segs, (k + 1) / segs
            # źdźbło lekko wygięte (łuk) i zwężające się ku czubkowi
            zg = 0.25 * np.sin(t0 * np.pi)
            ax = x0[i] + np.cos(kat[i] + zg) * dl[i] * t0; ay = y0[i] + np.sin(kat[i] + zg) * dl[i] * t0
            bx = x0[i] + np.cos(kat[i] + zg) * dl[i] * t1; by = y0[i] + np.sin(kat[i] + zg) * dl[i] * t1
            szer = max(1, int(round(gr[i] * (1 - 0.6 * t1))))
            hv = int(255 * wys[i] * (0.25 + 0.75 * t1))
            for ox in (0, -W, W) if (ax < 40 * K or ax > W - 40 * K) else (0,):
                for oy in (0, -W, W) if (ay < 40 * K or ay > W - 40 * K) else (0,):
                    seg = [(ax + ox, ay + oy), (bx + ox, by + oy)]
                    dh.line(seg, fill=hv, width=szer)
                    dj.line(seg, fill=int(255 * j[i]), width=szer)
                    dz.line(seg, fill=int(255 * z[i] * (0.4 + 0.6 * t1)), width=szer)  # czubki zasychają pierwsze
    f = lambda im: np.asarray(im.resize((n, n), Image.LANCZOS), np.float32) / 255
    return f(h), f(jas), f(zes)


def gleba(r, n=NG):
    """Gleba: mapa wysokości z grudek, kamyków i rys; albedo brąz z odcieniami (mokre/suche wybiera shader)."""
    baza = szum(r, n, 2, 40, 1.2)
    grudki = szum(r, n, 16, 70, 0.6)
    h = baza * 0.5 + grudki * 0.5
    y, x = np.mgrid[0:n, 0:n]
    kam = np.zeros((n, n), np.float32); kol = np.zeros((n, n), np.float32)
    KG = n / 256  # skala względem projektu 256 px (sesja 7)
    for _ in range(int(170 * KG * KG)):  # kamyki (z zawijaniem)
        cx, cy, rr = r.uniform(0, n), r.uniform(0, n), r.uniform(0.8, 3.2) * KG
        dx = (x - cx + n / 2) % n - n / 2; dy = (y - cy + n / 2) % n - n / 2
        d = np.sqrt(dx * dx + dy * dy) / rr
        m = np.clip(1 - d * d, 0, 1)
        kam = np.maximum(kam, np.sqrt(m)); kol = np.where(m > 0, r.uniform(0.3, 1.0), kol)
    h = h + kam * 0.6
    ton = szum(r, n, 1, 8, 1.0)
    a = np.stack([0.31 + 0.07 * ton, 0.25 + 0.05 * ton, 0.19 + 0.04 * ton], -1) * (0.85 + 0.3 * grudki[..., None])
    kamien = np.stack([0.52 * kol + 0.2, 0.5 * kol + 0.19, 0.46 * kol + 0.18], -1)
    a = np.where(kam[..., None] > 0.05, kamien, a)
    return np.clip(a, 0, 1), h


def mapa_zuzycia(r):
    """Mapa zużycia w układzie boiska (oś X wzdłuż, środek w 0), rozdzielczość 256×168 na 113×74 m."""
    w, hh = 256, 168
    xs = (np.arange(w) + 0.5) / w * (DL + 2 * ZAP_X) - (DL / 2 + ZAP_X)
    ys = (np.arange(hh) + 0.5) / hh * (SZ + 2 * ZAP_Y) - (SZ / 2 + ZAP_Y)
    X, Y = np.meshgrid(xs, ys)
    def plama(cx, cy, rx, ry, p=2.0):
        return np.exp(-((np.abs(X - cx) / rx) ** p + (np.abs(Y - cy) / ry) ** p))
    gra = np.zeros_like(X)
    for s in (-1, 1):
        bx = s * DL / 2
        gra = np.maximum(gra, plama(bx - s * 2.2, 0, 3.2, 4.2, 1.6))          # bramkarz: linia bramkowa i pole bramkowe
        gra = np.maximum(gra, 0.75 * plama(bx - s * 7, 0, 6, 8.5, 2))        # pole karne przy bramce (stałe fragmenty)
        gra = np.maximum(gra, 0.8 * plama(bx - s * 11, 0, 0.9, 0.9))          # punkt karny
        gra = np.maximum(gra, 0.35 * plama(bx - s * 18, 0, 10, 14, 2))        # przedpole
    gra = np.maximum(gra, 0.65 * plama(0, 0, 6, 6, 2))                        # środek (rozpoczęcia)
    gra = np.maximum(gra, 0.3 * plama(0, 0, 30, 9, 2))                        # korytarz środkowy
    for sx in (-1, 1):
        for sy in (-1, 1):
            gra = np.maximum(gra, 0.45 * plama(sx * DL / 2, sy * SZ / 2, 1.6, 1.6))  # narożniki (rzuty rożne)
    gra *= 0.8 + 0.4 * szum(r, hh, 3, 20, 1.0, m=w)
    # sędziowie liniowi: każdy biega wzdłuż „swojej” połowy, ok. 1 m za linią boczną; rozgrzewka rezerwowych za linią końcową
    liniowi = np.exp(-((Y - (-SZ / 2 - 1.0)) / 0.7) ** 2) * (X < 0) * (np.abs(X) < DL / 2 - 1) \
        + np.exp(-((Y - (SZ / 2 + 1.0)) / 0.7) ** 2) * (X > 0) * (np.abs(X) < DL / 2 - 1)
    liniowi = np.maximum(liniowi, 0.5 * np.exp(-((Y - (-SZ / 2 - 1.6)) / 1.2) ** 2) * (np.abs(X) < 20))  # strefa ławek
    liniowi *= 0.75 + 0.5 * szum(r, hh, 4, 30, 0.8, m=w)
    # woda: boisko „z koroną” (spływa do linii bocznych), zagłębienia losowe i pola bramkowe (ubita gleba)
    korona = (np.abs(Y) / (SZ / 2)) ** 3 * 0.5
    zagl = szum(r, hh, 2, 9, 1.4, m=w)
    woda = np.clip(korona + (zagl - 0.45) * 1.4 + 0.5 * gra ** 2, 0, 1)
    plam = szum(r, hh, 3, 26, 1.1, m=w)
    a = np.stack([gra, liniowi, woda, plam], -1)
    return np.clip(a, 0, 1)


def generuj():
    r = rng('murawa')
    hz, jz, zz = zdzbla(r)
    K, KG = N / 512, NG / 256
    hz = gladz(hz, 0.5 * K)
    nz = normalne(hz, 5.0 * K)
    trawa_a = np.stack([jz, zz, hz], -1)
    ga, gh = gleba(r)
    gn = normalne(gladz(gh, 0.6 * KG), 4.0 * KG)
    mapa = mapa_zuzycia(r)

    bt = webp(Image.fromarray(do_u8(trawa_a)), 78)
    bn = webp(Image.fromarray(normalne_u8(nz)), 80)
    bga = webp(Image.fromarray(do_u8(ga)), 86)
    bgn = webp(Image.fromarray(normalne_u8(gn)), 86)
    bm = webp(Image.fromarray(do_u8(mapa), 'RGBA'), bezstratnie=True)
    wpisy = [('MUR_TRAWA_A', f'"{data_url(bt)}"'), ('MUR_TRAWA_N', f'"{data_url(bn)}"'),
             ('MUR_ZIEMIA_A', f'"{data_url(bga)}"'), ('MUR_ZIEMIA_N', f'"{data_url(bgn)}"'),
             ('MUR_MAPA', f'"{data_url(bm)}"'),
             ('MUR_MAPA_ZASIEG', f'[{DL / 2 + ZAP_X}, {SZ / 2 + ZAP_Y}] as const')]
    rozm = zapisz_ts(os.path.join(ZASOBY_3D, 'murawaDane.ts'),
                     'Murawa PBR (generator scripts/generatory/murawa.py): darń na poziomie źdźbeł 2048 px — 4K (R jasność, G zeschnięcie, B wysokość) + normalne,\n'
                     'gleba 1024 px (albedo + normalne), mapa zużycia boiska z otoczeniem (R gra, G liniowi/ławki, B woda, A plamistość).', wpisy)

    # podglądy: darń oświetlona (2×2), gleba, mapa zużycia
    alb = np.stack([0.16 + 0.12 * jz, 0.34 + 0.16 * jz, 0.09 + 0.05 * jz], -1)
    alb = alb * (1 - zz[..., None] * 0.4) + np.array([0.45, 0.4, 0.15]) * zz[..., None] * 0.4
    alb *= (0.55 + 0.45 * hz[..., None])
    p1 = Image.fromarray(do_u8(oswietl(nz, alb)))
    p2 = Image.fromarray(do_u8(oswietl(gn, ga)))
    p3 = Image.fromarray(do_u8(mapa[..., :3])).resize((512, 336), Image.NEAREST)
    sc = [podglad('murawa_darn.png', kafelki(p1)), podglad('murawa_gleba.png', kafelki(p2)), podglad('murawa_mapa.png', p3)]
    return {'plik': 'src/ui/three/zasoby/murawaDane.ts', 'bajty': rozm,
            'szczegoly': {'trawa': len(bt) + len(bn), 'gleba': len(bga) + len(bgn), 'mapa': len(bm)}, 'podglady': sc}


if __name__ == '__main__':
    print(generuj())
