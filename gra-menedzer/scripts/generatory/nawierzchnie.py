# Generator nawierzchni hali i plaży (sesja 3, 2.1.19): kafelkowalne mapy do składania nawierzchni 4K w przeglądarce.
#   PAR_DREWNO_A (1024², RGB): słoje drewna deski parkietu — R jasność włókien, G słoje późne (ciemne pasma), B pory; włókna wzdłuż osi X
#   PAR_DREWNO_N (1024², RGB): normalne (OpenGL) — włókna i pory (lakier wygładza: niska siła)
#   PIA_A        (1024², RGB): piasek plażowy z góry — R jasność ziaren, G ziarna ciemne (minerały), B muszelki / jasne ziarna
#   PIA_N        (1024², RGB): normalne piasku — ziarna + drobne zmarszczki wiatrowe + ślady stóp (gra boso)
# Z kafli runtime składa nawierzchnię boiska do 4096 px (src/ui/futsalPlaza/nawierzchnia3d.ts): deski (układ, odcień, przesunięcie
# słojów każdej deski), szczeliny, połysk lakieru; piasek — kafle z losowym obrotem i przesunięciem + makro-falowanie. Wymiary boiska — PRZEPIS_1.
import os
import numpy as np
from PIL import Image
from wspolne import rng, szum, gladz, normalne, normalne_u8, do_u8, webp, data_url, zapisz_ts, podglad, kafelki, oswietl

G = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
WYJSCIE = os.path.join(G, 'src', 'ui', 'futsalPlaza', 'nawierzchnieDane.ts')
N = 1024


def drewno():
    r = rng('parkiet-drewno')
    # włókna: szum silnie rozciągnięty wzdłuż X (aniz) — długie, cienkie pasma
    wlokna = szum(r, N, 8, 380, beta=0.9, aniz=(16.0, 1.0))
    # słoje późne: wolny szum wzdłuż Y przekształcony w ostre pasma (sinus z zaburzeniem)
    zab = szum(r, N, 1, 4, beta=2.0, aniz=(3.0, 1.0))
    roz = szum(r, N, 1, 3, beta=2.2, aniz=(2.0, 1.0))           # nierówny rozstaw słojów (przyrosty roczne)
    sila = 0.35 + 0.65 * szum(r, N, 1, 5, beta=1.8, aniz=(1.5, 1.0))  # natężenie słoja zmienne wzdłuż deski
    Y = np.linspace(0, 1, N, endpoint=False)[:, None]
    # klon sportowy: drobne, proste usłojenie wzdłuż klepki (słoje gęsto, ~3 mm, lekko zaburzone), bez plam
    faza = 2 * np.pi * (Y * 300 + (roz - 0.5) * 6 + (zab - 0.5) * 1.5) + (wlokna - 0.5) * 0.8
    sloje = 0.5 + 0.5 * np.sin(faza)
    sloje = gladz(np.clip((sloje - 0.7) / 0.3, 0, 1), 0.6) * sila
    pory = (szum(r, N, 180, 500, beta=0.3) > 0.88).astype(np.float32) * szum(r, N, 40, 120, beta=0.6)
    pory = gladz(pory, 0.5)
    jas = np.clip(0.6 + (wlokna - 0.5) * 0.25 - sloje * 0.18, 0, 1)
    A = np.stack([jas, sloje, np.clip(pory * 1.6, 0, 1)], -1)
    h = wlokna * 0.6 - sloje * 0.25 - pory * 0.5
    Nn = normalne(gladz(h, 0.8), 2.2)
    return A, Nn


def piasek():
    r = rng('plaza-piasek')
    ziarna = szum(r, N, 160, 512, beta=0.2)
    ciemne = (szum(r, N, 200, 512, beta=0.2) > 0.86).astype(np.float32)
    jasne = (szum(r, N, 150, 450, beta=0.2) > 0.9).astype(np.float32)
    zmarszczki = szum(r, N, 6, 18, beta=1.2, aniz=(0.35, 1.0))
    stopy = szum(r, N, 3, 9, beta=1.8)
    jas = np.clip(0.6 + (ziarna - 0.5) * 0.5 - np.clip(stopy - 0.6, 0, 1) * 0.35 - ciemne * 0.1 + jasne * 0.1 + (zmarszczki - 0.5) * 0.08, 0, 1)  # drobne ziarna minerałów; bez kamyków i muszli (Przepis 1.1 plaży)
    A = np.stack([jas, ciemne, jasne], -1)
    h = ziarna * 0.35 + zmarszczki * 0.9 + np.clip(stopy - 0.6, 0, 1) * -1.1
    Nn = normalne(gladz(h, 1.0), 2.6)
    return A, Nn


def generuj():
    podgl = []; wpisy = []
    for nazwa, (A, Nn) in (('PAR_DREWNO', drewno()), ('PIA', piasek())):
        ia = Image.fromarray(do_u8(A), 'RGB'); inn = Image.fromarray(normalne_u8(Nn), 'RGB')
        wpisy += [(f'{nazwa}_A', repr(data_url(webp(ia, 82)))), (f'{nazwa}_N', repr(data_url(webp(inn, 82))))]
        podgl.append(podglad(f'{nazwa.lower()}_kafle.png', kafelki(Image.fromarray(do_u8(oswietl(Nn, A)), 'RGB'), 2, 2)))
        # podgląd w kolorach (to samo składanie barw co w nawierzchnia3d.ts)
        if nazwa == 'PAR_DREWNO': kol = np.array([0.9, 0.76, 0.56]) * (0.88 + 0.18 * A[..., :1]) * (1 - 0.1 * A[..., 1:2]) * (1 - 0.08 * A[..., 2:3])
        else: kol = np.array([0.86, 0.76, 0.58]) * (0.78 + 0.4 * A[..., :1]) * (1 - 0.45 * A[..., 1:2]) + 0.12 * A[..., 2:3]
        podgl.append(podglad(f'{nazwa.lower()}_kolor.png', Image.fromarray(do_u8(oswietl(Nn, np.clip(kol, 0, 1))), 'RGB')))
    naglowek = ('Nawierzchnie hali i plaży (generator scripts/generatory/nawierzchnie.py): kafle 1024 px — drewno parkietu (R włókna, G słoje, B pory)\n'
                'i piasek (R ziarna, G ziarna ciemne, B jasne) + mapy normalnych; nawierzchnia boiska składana w przeglądarce do 4096 px.')
    b = zapisz_ts(WYJSCIE, naglowek, wpisy)
    return {'plik': os.path.relpath(WYJSCIE, G), 'bajty': b, 'szczegoly': '4 mapy 1024²', 'podglady': podgl}
