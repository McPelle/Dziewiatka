# Generator tkanin strojów: kafelkowalne mapy normalnych i ORM (R = okluzja w splocie, G = szorstkość, B = faktura nadruku)
# dla trzech materiałów: koszulka (dzianina dżersejowa z mikroperforacją), spodenki (splot skośny poliestru),
# getry (ściągacz 1×1), plus tekstura fałd (niska częstotliwość, rzutowana w przestrzeni modelu w shaderze).
# Wynik: src/ui/three/zasoby/tkaninyDane.ts (WebP base64). Ładowanie i shader: src/ui/three/zasoby/tkaniny.ts.
import os
import numpy as np
from PIL import Image
from wspolne import (rng, szum, gladz, normalne, normalne_u8, do_u8, webp, data_url, zapisz_ts, podglad, kafelki, oswietl, ZASOBY_3D)

N = 256


def _elipsa(u, v, cx, cy, kat, a, b):
    """Profil przędzy (półwalec) w obróconej elipsie — 0 poza nitką, 1 na grzbiecie."""
    c, s = np.cos(kat), np.sin(kat)
    du, dv = u - cx, v - cy
    x = du * c + dv * s; y = -du * s + dv * c
    d = (x / a) ** 2 + (y / b) ** 2
    return np.sqrt(np.clip(1 - d, 0, 1)) * np.clip(1 - (x / a) ** 6, 0, 1)


def dzianina(r, kol: int, rzad: int, nachyl=0.38, perforacja=0.0, n=N):
    """Lico dzianiny dżersejowej: kolumny oczek w kształcie „V” (dwie nóżki na oczko), sąsiednie rzędy zazębione.
    `perforacja` > 0 dodaje mikrootwory co drugie oczko (siatka wentylacyjna koszulek meczowych)."""
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    U = x / n * kol; V = y / n * rzad
    h = np.zeros((n, n), np.float32)
    los = r.uniform(0.85, 1.1, (rzad + 2, kol + 2)).astype(np.float32)  # nierówne naprężenie przędzy
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            ci = np.floor(U) + di; cj = np.floor(V) + dj
            u = U - ci; v = V - cj
            w = los[(cj.astype(int) % rzad), (ci.astype(int) % kol)]
            l = _elipsa(u, v, 0.31, 0.55, np.pi / 2 - nachyl, 0.66, 0.2) * w  # nóżki prawie pionowe, zbiegają się u dołu → „V”
            p = _elipsa(u, v, 0.69, 0.55, np.pi / 2 + nachyl, 0.66, 0.2) * w
            h = np.maximum(h, np.maximum(l, p))
    wlokna = szum(r, n, n / 6, n / 2, 0.5, aniz=(1.0, 0.35))  # włókna przędzy (wzdłuż nóżek, z grubsza pionowo)
    h = h * (0.88 + 0.12 * wlokna)
    dziury = np.zeros_like(h)
    if perforacja > 0:
        cu = (U % 2) - 1.0; cv = ((V + np.floor(U / 2) % 2 * 1.0) % 2) - 1.0  # co drugie oczko, przesunięte szachownicowo
        rr = np.sqrt((cu / 0.42) ** 2 + (cv / 0.5) ** 2)
        dziury = np.clip((perforacja - rr) / 0.12, 0, 1)
        h = h * (1 - dziury) - dziury * 0.25
    return h, dziury


def splot_skosny(r, nitki: int, n=N):
    """Splot skośny 2/2 (spodenki): osnowa i wątek przechodzą nad/pod dwiema nitkami, przesunięcie o 1 w każdym rzędzie."""
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    U = x / n * nitki; V = y / n * nitki
    iu = np.floor(U).astype(int); iv = np.floor(V).astype(int)
    fu = U - iu; fv = V - iv
    osnowa_gora = ((iu + iv) % 4) < 2  # gdzie osnowa (pionowa) jest na wierzchu
    prof_os = np.sqrt(np.clip(1 - ((fu - 0.5) / 0.5) ** 2, 0, 1))  # przekrój nitki pionowej
    prof_wa = np.sqrt(np.clip(1 - ((fv - 0.5) / 0.5) ** 2, 0, 1))
    # przejście nad/pod: wypukłość wzdłuż nitki (cos), żeby skos był miękki
    fala_os = 0.75 + 0.25 * np.cos((fv - 0.5) * np.pi)
    fala_wa = 0.75 + 0.25 * np.cos((fu - 0.5) * np.pi)
    h = np.where(osnowa_gora, prof_os * fala_os, prof_wa * fala_wa)
    h = gladz(h, 0.8) * (0.9 + 0.1 * szum(r, n, n / 8, n / 2, 0.4))
    return h


def sciagacz(r, zeberka: int, rzad: int, n=N):
    """Ściągacz 1×1 (getry): wypukłe kolumny oczek na przemian z cofniętymi (lewe oczka)."""
    h_d, _ = dzianina(r, zeberka * 2, rzad, nachyl=0.3, n=n)
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    U = x / n * zeberka
    zeb = 0.5 + 0.5 * np.cos((U % 1) * 2 * np.pi)  # 1 na grzbiecie żeberka
    return h_d * (0.35 + 0.65 * zeb) + zeb * 0.6


def faldy(r, n=128):
    """Fałdy materiału: miękkie, wydłużone poziomo (koszulka marszczy się w pasie i pod pachami)."""
    s = szum(r, n, 1.5, 8, 1.5, aniz=(1.0, 0.4))  # struktura wydłużona poziomo
    h = 1 - np.abs(2 * s - 1) ** 0.8  # grzbiety fałd (szum „grzbietowy”) zamiast plam
    h = gladz(h * (0.6 + 0.4 * szum(r, n, 1, 3, 1.0)), 1.8)
    return (h - h.mean()) / (h.std() + 1e-6)


def nadruk(r, n=N):
    """Faktura nadruku (folia plastizolowa): drobne spękania + rastrowe ziarno; 1 = gładko, niżej = pęknięcie."""
    k = szum(r, n, 6, 40, 0.8)
    pek = np.abs(k - 0.5) < 0.012  # cienkie linie spękań na izolinii szumu
    pek = gladz(pek.astype(np.float32), 0.7)
    ziarno = szum(r, n, n / 4, n / 2, 0.2)
    return np.clip(1 - pek * 2.2 - (ziarno - 0.5) * 0.15, 0, 1)


def brud(r, n=N):
    """Maska zabrudzeń (kafelkowalna, rzutowana na strój w przestrzeni modelu): R = smugi trawy (wślizgi — wydłużone pionowo),
    G = błoto (bryzgi kropel + rozmazane plamy), B = ogólny kurz/szarzenie. Wartość = próg pojawienia się (im wyżej, tym wcześniej)."""
    smugi = szum(r, n, 3, 30, 1.0, aniz=(0.25, 1.0))
    smugi = np.clip((smugi - 0.45) * 2.2, 0, 1) * (0.5 + 0.5 * szum(r, n, 1, 4, 1.0))
    y, x = np.mgrid[0:n, 0:n]
    krople = np.zeros((n, n), np.float32)
    for _ in range(260):
        cx, cy = r.uniform(0, n, 2); rr = float(np.clip(r.pareto(2.2) * 1.2 + 0.6, 0.6, 9))
        dx = (x - cx + n / 2) % n - n / 2; dy = (y - cy + n / 2) % n - n / 2
        wydl = r.uniform(1, 2.5)  # bryzg wydłużony (kropla w locie)
        d = np.sqrt((dx / wydl) ** 2 + dy ** 2) / rr
        krople = np.maximum(krople, np.clip(1.2 - d, 0, 1) ** 0.7 * r.uniform(0.5, 1))
    plamy = np.clip((szum(r, n, 2, 16, 1.2) - 0.45) * 1.6, 0, 1) * 0.85  # rozmazane plamy (miękkie brzegi)
    bloto = np.maximum(krople, plamy)
    kurz = szum(r, n, 2, 24, 1.0)
    return np.stack([smugi, bloto, kurz], -1)


def orm(h, dziury, szorst_gora, szorst_dol, nadr):
    """R = okluzja zagłębień splotu, G = szorstkość (grzbiety przędzy gładsze — połysk poliestru), B = faktura nadruku."""
    hn = (h - h.min()) / (h.max() - h.min() + 1e-6)
    sr = gladz(hn, 3.0)
    ao = np.clip(1 - np.clip(sr - hn, 0, 1) * 2.2 - dziury * 0.5, 0.35, 1)
    sz = szorst_dol + (szorst_gora - szorst_dol) * hn + dziury * 0.1
    return np.stack([ao, np.clip(sz, 0, 1), nadr], -1)


def generuj():
    wyniki = {}
    podgl = []
    r = rng('tkaniny')
    # koszulka (2.1.18, wzorzec FILMY_ANALIZA §10.5 „faktura dzianiny niewidoczna”, gracz: „nie sweter”): gładki poliester
    # sublimowany — drobne oczka ≈ 1 mm (48 × 60 w kaflu 512 px, 3× gęściej niż dawniej) o małej amplitudzie (siła 0,9 zamiast
    # 2,6), rzadka mikroperforacja; szorstkość 0,45–0,55 (lekki satynowy połysk), łagodna okluzja. Z dala mipmapy → gładko.
    dzianina(r, 16, 20, perforacja=0.33); nadruk(r)  # dawne losowania — kolejne mapy (spodenki, getry, brud) bez zmian bajtów
    rk = rng('tkaniny-koszulka-2118')
    hk, dk = dzianina(rk, 48, 60, nachyl=0.3, perforacja=0.22, n=2 * N)
    nk = normalne(hk, 0.9)
    ok = orm(hk, dk * 0.6, 0.45, 0.55, nadruk(rk, n=2 * N))
    ok[..., 0] = 0.75 + 0.25 * ok[..., 0]  # okluzja w splocie ledwo widoczna
    # spodenki: splot skośny, gładszy poliester
    hs = splot_skosny(r, 64)
    ns = normalne(hs, 1.6)
    os_ = orm(hs, np.zeros_like(hs), 0.5, 0.74, np.ones_like(hs))
    # getry: ściągacz 1×1
    hg = sciagacz(r, 8, 24)
    ng = normalne(hg, 2.6)
    og = orm(hg, np.zeros_like(hg), 0.75, 0.95, np.ones_like(hg))
    # fałdy
    hf = faldy(r)
    nf = normalne(hf, 0.55)

    wpisy = []
    for nazwa, nrm, mapa, jak in (('KOSZULKA', nk, ok, 88), ('SPODENKI', ns, os_, 88), ('GETRY', ng, og, 88)):
        bn = webp(Image.fromarray(normalne_u8(nrm)), jak)
        bo = webp(Image.fromarray(do_u8(mapa)), jak)
        wpisy += [(f'TK_{nazwa}_N', f'"{data_url(bn)}"'), (f'TK_{nazwa}_ORM', f'"{data_url(bo)}"')]
        wyniki[nazwa] = len(bn) + len(bo)
        podgl.append((nazwa, nrm, mapa))
    bb = webp(Image.fromarray(do_u8(brud(r))), 82)
    wpisy.append(('TK_BRUD', f'"{data_url(bb)}"'))
    wyniki['BRUD'] = len(bb)
    bf = webp(Image.fromarray(normalne_u8(nf)), 85)
    wpisy.append(('TK_FALDY_N', f'"{data_url(bf)}"'))
    wyniki['FALDY'] = len(bf)
    rozm = zapisz_ts(os.path.join(ZASOBY_3D, 'tkaninyDane.ts'),
                     'Tkaniny strojów (generator scripts/generatory/tkaniny.py): mapy normalnych i ORM (R okluzja, G szorstkość, B faktura nadruku),\n'
                     'kafelkowalne 256 px — dzianina koszulki z mikroperforacją, splot skośny spodenek, ściągacz getrów; fałdy 128 px;\n'
                     'maska zabrudzeń 256 px (R smugi trawy, G błoto, B kurz).', wpisy)

    # podglądy: każda tkanina oświetlona w kolorze (2×2 kafle, żeby było widać ciągłość) + mapy
    kolory = {'KOSZULKA': (0.75, 0.08, 0.1), 'SPODENKI': (0.95, 0.95, 0.95), 'GETRY': (0.1, 0.2, 0.55)}
    plansze = []
    for nazwa, nrm, mapa in podgl:
        alb = np.ones(nrm.shape[:2] + (3,)) * np.array(kolory[nazwa]) * mapa[..., :1]
        o = do_u8(oswietl(nrm, alb))
        rz = Image.fromarray(np.concatenate([o, normalne_u8(nrm), do_u8(mapa)], 1))
        plansze.append(kafelki(rz, 1, 2).resize((rz.width * 2, rz.height * 4), Image.NEAREST))
    w = max(p.width for p in plansze)
    calosc = Image.new('RGB', (w, sum(p.height for p in plansze)))
    yy = 0
    for p in plansze:
        calosc.paste(p, (0, yy)); yy += p.height
    sciezki = [podglad('tkaniny.png', calosc), podglad('tkaniny_faldy.png', Image.fromarray(do_u8(oswietl(nf))).resize((256, 256)))]
    return {'plik': 'src/ui/three/zasoby/tkaninyDane.ts', 'bajty': rozm, 'szczegoly': wyniki, 'podglady': sciezki}


if __name__ == '__main__':
    print(generuj())
