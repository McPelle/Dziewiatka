# Akcje zawodnika z pozami kluczowymi (model biomechaniczny). Konwencje parametrów — akcje.py generatora (scripts/silnik/ruch):
# miednica px/py/pz [m] (+x w lewo postaci, −y do przodu), pyaw/ppitch/proll [°] (+ w lewo / w przód / przechył w lewo),
# stopa: punkt stawu palców na murawie gx/gy + lift, pitch (+ pięta w górę), yaw, roll, biegun kolana kp/kpe; tryb „względem
# miednicy” _w (bx, by, bz); ręce FK: abd (52 wzdłuż ciała … −130 w górę), sw (+ do tyłu), el (zgięcie łokcia) albo IK dłoni (_ik, hx/hy/hz).
#
# Źródła parametrów (wartości przybliżone z literatury biomechaniki piłki nożnej i chodu):
#  • strzał podbiciem / wewnętrzną (Lees & Nolan 1998; Kellis & Katis 2007; Nunome i in. 2002): noga postawna 5–10 cm obok i
#    0–5 cm za piłką, największe zgięcie kolana w zamachu 100–120° (~60 % fazy zamachu), wyprost kolana tuż przed kontaktem,
#    stopa 16–22 m/s (podbicie) / 8–12 m/s (wewnętrzna), rotacja zewnętrzna biodra 40–60° przy podaniu wewnętrzną;
#    przeciwna ręka odwiedziona (równowaga), tułów nad piłką (strzał niski) albo odchylony (podanie górne, wolej);
#  • wolej: przechył tułowia 20–35° od nogi kopiącej, odwiedzenie biodra kopiącego 40–70°;
#  • przyjęcia: amortyzacja — część ciała cofa się w chwili kontaktu (dłuższy czas kontaktu = mniejsza siła), ręce w bok;
#  • zwód ciałem / zmiana kierunku (Besier 2001; Dos'Santos 2018): przeniesienie ciężaru na nogę zewnętrzną, opuszczenie barku,
#    pochylenie tułowia w nowy kierunek, odbicie z nogi zewnętrznej (zgięcie kolana 40–60°);
#  • upadek (FOOSH): wyprost ochronny rąk, lądowanie na dłoniach i kolanach, przetoczenie na brzuch.
import math
from akcje import Akcja, lustro
from szkielet import PODLOGA

STOI = dict(px=0.0, py=0.0, pz=-0.015, pyaw=0, ppitch=0, proll=0, s_pitch=2, s_yaw=0, s_roll=0, h_pitch=0, h_yaw=0, h_roll=0, stab=1.0,
            L_gx=0.125, R_gx=-0.125, L_gy=-0.13, R_gy=-0.13, L_lift=0, R_lift=0, L_pitch=0, R_pitch=0, L_yaw=6, R_yaw=-6, L_roll=0, R_roll=0,
            L_kp=4, R_kp=-4, L_kpe=0, R_kpe=0, L_w=0, R_w=0, L_abd=52, R_abd=52, L_sw=0, R_sw=0, L_tw=0, R_tw=0, L_el=14, R_el=14,
            L_ik=0, R_ik=0, L_piesc=0, R_piesc=0)


def koniec(**kw):
    d = dict(STOI); d.update(kw); return d


def kroki(pozy):
    """Automatyczne kroki: gdy stopa stojąca na murawie (lift 0, tryb murawy) ma się przesunąć o > 2 cm między pozami, w połowie
    odcinka wstawiany jest klucz z uniesieniem stopy (prześwit 3 cm + 25 % długości kroku, maks. 9 cm) — zamiast szurania po
    murawie (metryka ŚLIZG). Następna poza dostaje jawnie lift = 0 (stopa ląduje dokładnie w docelowym punkcie)."""
    from akcje import NEUTRAL
    biez = dict(NEUTRAL); out = []
    for i, (t, p) in enumerate(pozy):
        nast = dict(biez); nast.update(p)
        if out:
            t0 = out[-1][0]; wstaw = {}
            for S in 'LR':
                dx = nast[S + '_gx'] - biez[S + '_gx']; dy = nast[S + '_gy'] - biez[S + '_gy']; d = (dx * dx + dy * dy) ** 0.5
                if d > 0.02 and biez[S + '_lift'] < 0.005 and nast[S + '_lift'] < 0.005 and biez[S + '_w'] < 0.5 and nast[S + '_w'] < 0.5:
                    wstaw.update({S + '_lift': min(0.09, 0.03 + 0.25 * d), S + '_gx': biez[S + '_gx'] + dx * 0.5, S + '_gy': biez[S + '_gy'] + dy * 0.5,
                                  S + '_pitch': max(biez[S + '_pitch'], 10)})
                    p = dict(p); p.setdefault(S + '_lift', 0.0); p.setdefault(S + '_pitch', nast[S + '_pitch'])
            if wstaw:  # pozostałe parametry w połowie drogi (klucz nie może „zamrażać” reszty ciała)
                for k_, v_ in nast.items():
                    if k_ not in wstaw and v_ != biez[k_]: wstaw[k_] = biez[k_] + (v_ - biez[k_]) * 0.5
                out.append(((t0 + t) / 2, wstaw))
        out.append((t, p)); biez = nast
    return out


class Kat:
    """Zbieracz klipów: nazwa + sufiks stylu, grupa, opcjonalnie lustro (…L / …P)."""
    def __init__(self, styl, sfx):
        self.s, self.sfx, self.K = styl, sfx, []

    def a(self, nazwa, klatki, pozy, grupa, opis, petla=False, nadpisz=None, lustrzane=False, kontakt=None, **kw):
        pozy = kroki(pozy)
        if lustrzane:
            for strona, pz in (('L', pozy), ('P', lustro(pozy))):
                k = Akcja(nazwa + strona + self.sfx, klatki, pz, petla=petla, nadpisz=nadpisz, styl=self.s, opis=opis + (' (w lewo)' if strona == 'L' else ' (w prawo)'), **kw)
                k.grupa = grupa; k.kontakt_s = kontakt; self.K.append(k)
        else:
            k = Akcja(nazwa + self.sfx, klatki, pozy, petla=petla, nadpisz=nadpisz, styl=self.s, opis=opis, **kw)
            k.grupa = grupa; k.kontakt_s = kontakt; self.K.append(k)
        return self.K[-1]


def lot_balistyczny(t0, t1, T, z0=-0.02, stopy=0.04):
    """Nadpisanie: miednica po paraboli z = z0 + v·τ − g·τ²/2 między odbiciem t0 a lądowaniem t1 (ułamki klipu o długości T s)."""
    tau1 = (t1 - t0) * T; vz = 9.81 * tau1 / 2
    def f(u, w):
        if t0 < u < t1:
            tau = (u - t0) * T; z = z0 + vz * tau - 9.81 * tau * tau / 2; w['pz'] = max(w['pz'], z)
            for S in 'LR':
                if w[S + '_w'] < 0.5: w[S + '_lift'] = max(w[S + '_lift'], z - z0 + stopy * math.sin(math.pi * (u - t0) / (t1 - t0)))
    return f


# ———————————————————— strzały i podania
def strzal_wewnetrzna():
    """Strzał wewnętrzną częścią stopy (plasowany): krótszy zamach, rotacja zewnętrzna biodra ~60°, kontakt 0,46."""
    return [
        (0.00, dict(py=0.10, pz=-0.04, ppitch=5, s_pitch=6, R_gy=0.14, R_pitch=24, L_gy=-0.04, L_lift=0.10, L_pitch=8, L_gx=0.11, L_sw=22, R_sw=-22, L_el=55, R_el=55, h_pitch=14)),
        (0.18, dict(py=0.02, pz=-0.05, L_gy=-0.26, L_gx=0.17, L_lift=0.03, L_pitch=-10, R_gy=0.16, R_pitch=36, L_abd=20, L_sw=-18, R_sw=12)),
        (0.30, dict(py=-0.05, pz=-0.09, pyaw=-16, proll=-3, s_yaw=-8, s_roll=4, L_lift=0, L_pitch=0, L_kp=8, R_gy=0.20, R_gx=-0.14, R_lift=0.26, R_pitch=45, R_yaw=-30, R_kp=-30,
                    L_abd=-15, L_sw=-25, L_el=35, R_abd=30, R_sw=20, h_pitch=28, stab=0.5)),
        (0.40, dict(pyaw=-6, R_gy=0.02, R_gx=-0.16, R_lift=0.13, R_pitch=10, R_yaw=-62, R_kp=-55)),
        (0.46, dict(py=-0.10, pz=-0.08, pyaw=6, s_yaw=6, R_gy=-0.18, R_gx=-0.08, R_lift=0.08, R_pitch=-6, R_yaw=-78, R_kp=-62, L_abd=0, L_sw=-8, R_abd=38, R_sw=30, h_pitch=30)),
        (0.60, dict(py=-0.14, pz=-0.05, pyaw=12, R_gy=-0.58, R_gx=-0.02, R_lift=0.30, R_pitch=-4, R_yaw=-60, R_kp=-40, R_kpe=20, L_pitch=15, s_pitch=8, h_pitch=12, stab=0.8)),
        (0.78, dict(py=-0.15, pz=-0.04, pyaw=4, R_gy=-0.40, R_gx=-0.12, R_lift=0, R_pitch=-6, R_yaw=-10, R_kp=-4, R_kpe=0, L_pitch=25)),
        (0.88, dict(L_gy=-0.36, L_lift=0.05, L_pitch=6, L_gx=0.13, R_pitch=0)),
        (1.00, koniec(py=-0.13, L_gy=-0.38, R_gy=-0.40)),
    ]


def strzal_wolej():
    """Wolej z boku: piłka na wysokości kolana–biodra; tułów przechylony od nogi kopiącej, biodro odwiedzione, zamach po łuku."""
    return [
        (0.00, dict(pz=-0.03, py=0.06, L_gy=-0.06, R_gy=0.12, R_pitch=22, L_sw=20, R_sw=-20, L_el=50, R_el=50, h_pitch=-8, h_yaw=-20, stab=0.6)),
        (0.18, dict(pz=-0.09, py=0.0, L_gy=-0.20, L_gx=0.16, L_pitch=-8, L_yaw=30, R_gy=0.14, R_lift=0.05, R_pitch=30, L_abd=-10, L_sw=-10, h_yaw=-28)),
        (0.30, dict(pz=-0.12, proll=16, s_roll=14, pyaw=-24, s_yaw=-14, L_pitch=0, L_kp=10,
                    R_w=1, R_bx=-0.42, R_by=0.18, R_bz=-0.55, R_pitch=45, R_kp=-60, R_kpe=10,
                    L_abd=-55, L_sw=-10, L_el=25, R_abd=-25, R_sw=20, R_el=30, h_pitch=6, h_yaw=-30)),
        (0.42, dict(pyaw=-6, proll=26, s_roll=20, R_bx=-0.55, R_by=-0.10, R_bz=-0.42, R_pitch=60, R_kp=-80)),
        (0.48, dict(pyaw=12, proll=30, s_roll=22, s_yaw=10, R_bx=-0.40, R_by=-0.42, R_bz=-0.40, R_pitch=62, R_kp=-75, L_abd=-60, R_abd=-10, R_sw=-10, h_yaw=-8)),
        (0.62, dict(pyaw=26, proll=18, s_roll=12, R_bx=-0.12, R_by=-0.50, R_bz=-0.55, R_pitch=40, R_kp=-40)),
        (0.76, dict(pz=-0.06, pyaw=14, proll=6, s_roll=4, R_w=0, R_gy=-0.34, R_gx=-0.16, R_lift=0, R_pitch=-4, R_kp=-6, L_yaw=20, L_abd=10, R_abd=30, h_yaw=0, h_pitch=4, stab=0.9)),
        (1.00, koniec(py=-0.08, pyaw=0, L_gy=-0.22, R_gy=-0.36, L_yaw=6)),
    ]


def przewrotka(T):
    """Przewrotka: odbicie z lewej, nożyce (lewa w górę pierwsza), tułów odchylony do tyłu ~100°, prawa nad głową, lądowanie na
    plecach z amortyzacją rąk; kończy leżeniem na plecach (dalej wstawaniePlecy)."""
    pozy = [
        (0.00, dict(pz=-0.04, py=0.0, L_gy=-0.20, R_gy=0.10, R_pitch=25, L_sw=20, R_sw=-20, L_el=50, R_el=50, h_pitch=-20, stab=0.5)),
        (0.14, dict(pz=-0.16, ppitch=-8, s_pitch=-10, L_gy=-0.12, L_pitch=0, R_gy=0.02, R_lift=0.06, L_abd=10, R_abd=10, h_pitch=-35, stab=0.0)),
        (0.24, dict(pz=0.12, ppitch=-45, s_pitch=-14, L_w=1, L_bx=0.12, L_by=-0.55, L_bz=-0.55, L_pitch=40, L_kpe=40,
                    R_w=1, R_bx=-0.12, R_by=0.05, R_bz=-0.85, R_pitch=20, L_abd=-60, R_abd=-60, L_sw=-20, R_sw=-20, L_el=20, R_el=20, h_pitch=-40)),
        (0.36, dict(pz=0.25, ppitch=-95, s_pitch=-10, L_by=-0.25, L_bz=-0.80, R_by=-0.80, R_bz=-0.25, R_pitch=50, R_kpe=60, L_kpe=0,
                    L_abd=-80, R_abd=-80, L_sw=30, R_sw=30, h_pitch=-10)),  # kontakt: prawa nad głową
        (0.46, dict(pz=0.05, ppitch=-115, R_by=-0.55, R_bz=-0.55, L_by=-0.45, L_bz=-0.70, L_abd=-40, R_abd=-40, L_sw=45, R_sw=45, L_el=30, R_el=30)),
        (0.58, dict(pz=-0.75, ppitch=-90, s_pitch=10, L_by=-0.55, L_bz=-0.55, R_by=-0.65, R_bz=-0.45, L_pitch=30, R_pitch=30,
                    L_abd=-20, R_abd=-20, L_sw=60, R_sw=60, L_el=20, R_el=20, h_pitch=20)),  # lądowanie: dłonie amortyzują
        (0.72, dict(pz=-0.86, ppitch=-88, s_pitch=6, L_by=-0.75, L_bz=-0.25, R_by=-0.80, R_bz=-0.20, L_kpe=0, R_kpe=0, L_abd=20, R_abd=20, L_sw=30, R_sw=30, h_pitch=25)),
        (1.00, dict(pz=-0.88, ppitch=-90, s_pitch=4, L_by=-0.80, L_bz=-0.15, R_by=-0.82, R_bz=-0.12, L_pitch=60, R_pitch=60, L_abd=30, R_abd=30, L_sw=10, R_sw=10, L_el=40, R_el=40, h_pitch=20)),
    ]
    return pozy, lot_balistyczny(0.18, 0.56, T, stopy=0.0)


def podanie_krotkie():
    return [
        (0.00, dict(pz=-0.03, R_gy=0.06, R_pitch=16, L_gy=-0.12, L_lift=0.06, L_gx=0.12, L_sw=12, R_sw=-12, h_pitch=16)),
        (0.22, dict(py=-0.03, pz=-0.06, L_gy=-0.22, L_gx=0.15, L_lift=0, L_pitch=-4, R_gy=0.12, R_lift=0.08, R_pitch=12, R_yaw=-50, R_kp=-45, pyaw=-10, s_yaw=-5, L_abd=24, L_sw=-12, h_pitch=26, stab=0.5)),
        (0.36, dict(L_pitch=0, R_gy=0.08, R_gx=-0.17, R_lift=0.09, R_yaw=-80, R_pitch=-4, R_kp=-60)),
        (0.48, dict(py=-0.06, pyaw=5, R_gy=-0.14, R_gx=-0.07, R_lift=0.07, R_yaw=-85, R_pitch=-6, R_kp=-60, s_yaw=3, L_abd=28, L_sw=-4, R_sw=12)),
        (0.64, dict(R_gy=-0.28, R_gx=-0.05, R_lift=0.10, R_yaw=-70, h_pitch=12)),
        (0.82, dict(R_gy=-0.24, R_gx=-0.13, R_lift=0, R_yaw=-8, R_pitch=0, R_kp=-4, pyaw=0, s_yaw=0)),
        (1.00, koniec(py=-0.08, L_gy=-0.22, R_gy=-0.24)),
    ]


def podanie_dlugie():
    """Długie podanie (przerzut): dłuższy ostatni krok, noga postawna ~15 cm za piłką, odchylenie tułowia, kontakt pod środkiem
    piłki, wysokie wybrzmienie; przeciwna ręka szeroko."""
    return [
        (0.00, dict(py=0.16, pz=-0.05, ppitch=6, s_pitch=6, R_gy=0.20, R_pitch=28, L_gy=0.02, L_lift=0.14, L_pitch=10, L_gx=0.10, L_sw=28, R_sw=-28, L_el=60, R_el=60, h_pitch=10)),
        (0.18, dict(py=0.05, pz=-0.04, R_gy=0.22, R_pitch=45, L_gy=-0.22, L_gx=0.20, L_lift=0.04, L_pitch=-14, L_abd=0, L_sw=-25, R_sw=18)),
        (0.30, dict(py=-0.02, pz=-0.10, pyaw=-26, proll=-6, ppitch=-4, s_pitch=-8, s_roll=8, s_yaw=-12, L_lift=0, L_pitch=0, L_kp=10,
                    R_gy=0.30, R_lift=0.40, R_pitch=58, R_gx=-0.12, R_kp=-6, L_abd=-45, L_sw=-25, L_el=25, R_abd=25, R_sw=30, h_pitch=22, stab=0.5)),
        (0.42, dict(pyaw=-8, R_gy=0.04, R_lift=0.20, R_pitch=55)),
        (0.48, dict(R_kpe=25, py=-0.06, pz=-0.10, pyaw=10, ppitch=-8, s_pitch=-14, s_yaw=8, R_gy=-0.16, R_gx=-0.12, R_lift=0.03, R_pitch=40,
                    L_abd=-30, L_sw=-10, R_abd=35, R_sw=35, h_pitch=24)),
        (0.62, dict(py=-0.12, pz=-0.02, pyaw=16, R_gy=-1.05, R_lift=0.95, R_pitch=25, R_kpe=75, R_gx=-0.06, L_pitch=22, s_pitch=-16, L_abd=-10, R_abd=20, R_sw=-20, h_pitch=0, stab=0.8)),
        (0.80, dict(py=-0.14, pz=-0.05, pyaw=4, R_gy=-0.42, R_lift=0, R_pitch=-6, R_gx=-0.13, R_kpe=0, L_pitch=30, s_pitch=4)),
        (0.90, dict(L_gy=-0.36, L_lift=0.06, L_pitch=6, L_gx=0.13, R_pitch=0)),
        (1.00, koniec(py=-0.12, L_gy=-0.38, R_gy=-0.42)),
    ]


# ———————————————————— przyjęcia
def przyjecie_uda():
    return [
        (0.00, dict(pz=-0.04, h_pitch=-20, L_abd=40, R_abd=40)),
        (0.20, dict(pz=-0.06, proll=4, R_w=1, R_bx=-0.12, R_by=-0.40, R_bz=-0.55, R_pitch=30, R_kpe=50, L_abd=10, R_abd=20, L_el=30, h_pitch=-10, stab=0.6)),
        (0.36, dict(R_by=-0.42, R_bz=-0.50, h_pitch=20)),  # kontakt: udo prawie poziomo
        (0.48, dict(pz=-0.08, R_by=-0.30, R_bz=-0.68, R_pitch=20, h_pitch=34)),  # amortyzacja: udo opada z piłką
        (0.66, dict(pz=-0.06, R_w=0.0, R_gy=-0.22, R_gx=-0.13, R_lift=0.08, R_pitch=10, R_kpe=0, h_pitch=36)),
        (0.80, dict(R_lift=0, R_pitch=0, L_abd=40, R_abd=40)),
        (1.00, koniec(R_gy=-0.22, h_pitch=18)),
    ]


def przyjecie_klatki():
    return [
        (0.00, dict(pz=-0.03, h_pitch=-22, L_abd=40, R_abd=40)),
        (0.24, dict(pz=-0.10, ppitch=-6, s_pitch=-22, L_gy=-0.24, L_pitch=0, R_gy=0.02, R_pitch=12, L_abd=-25, R_abd=-25, L_sw=-25, R_sw=-25, L_el=40, R_el=40, h_pitch=-24, stab=0.4)),
        (0.40, dict(s_pitch=-26, pz=-0.12)),  # kontakt
        (0.50, dict(s_pitch=-10, pz=-0.11, ppitch=2, h_pitch=10, L_abd=-10, R_abd=-10)),  # klatka „cofa się” i kieruje piłkę w dół
        (0.70, dict(pz=-0.07, s_pitch=10, ppitch=6, h_pitch=34, L_abd=30, R_abd=30, L_sw=0, R_sw=0, L_el=25, R_el=25)),
        (1.00, koniec(L_gy=-0.24, R_gy=-0.06, h_pitch=20)),
    ]


def przyjecie_glowa(T):
    pozy = [
        (0.00, dict(pz=-0.04, h_pitch=-25, L_abd=40, R_abd=40, stab=0.5)),
        (0.18, dict(pz=-0.14, ppitch=8, s_pitch=6, L_sw=20, R_sw=20, h_pitch=-30)),
        (0.30, dict(pz=-0.02, ppitch=0, s_pitch=-6, L_pitch=30, R_pitch=30, L_abd=10, R_abd=10, L_sw=-25, R_sw=-25, L_el=40, R_el=40, h_pitch=-42, stab=0.0)),
        (0.46, dict(h_pitch=-30, s_pitch=-2)),  # kontakt: głowa cofa się (amortyzacja)
        (0.60, dict(pz=-0.10, L_pitch=0, R_pitch=0, h_pitch=10, s_pitch=6, L_abd=35, R_abd=35, L_sw=0, R_sw=0)),
        (0.80, dict(pz=-0.04, h_pitch=30, stab=0.6)),
        (1.00, koniec(h_pitch=18)),
    ]
    return pozy, lot_balistyczny(0.30, 0.58, T, stopy=0.03)


# ———————————————————— zwody, drybling
def zwod_cialem():
    """Zwód ciałem w prawo → wyjście w lewo: ciężar na prawą, bark w dół, krok w prawo; odbicie z prawej, krok lewą w lewo-przód."""
    return [
        (0.00, dict(pz=-0.05, ppitch=6, s_pitch=6, h_pitch=18, L_abd=40, R_abd=40, L_el=30, R_el=30)),
        (0.22, dict(px=-0.08, pz=-0.10, proll=-10, s_roll=-14, pyaw=-12, s_yaw=-10, R_gx=-0.36, R_gy=-0.18, R_yaw=-25, L_pitch=18, L_abd=30, R_abd=10, R_sw=-15, h_yaw=-12)),
        (0.38, dict(px=-0.12, pz=-0.14, proll=-14, s_roll=-18, R_kp=-12, L_lift=0.04, L_gx=0.04, L_gy=-0.20, L_pitch=10, h_yaw=-6)),  # najgłębiej: zwód
        (0.52, dict(px=0.02, pz=-0.09, proll=10, s_roll=12, pyaw=16, s_yaw=10, L_lift=0.10, L_gx=0.22, L_gy=-0.38, L_pitch=0, R_pitch=30, R_abd=30, L_abd=10, L_sw=-20, h_yaw=10)),
        (0.68, dict(px=0.16, pz=-0.07, proll=8, s_roll=8, L_lift=0, L_gx=0.32, L_gy=-0.42, L_yaw=20, R_lift=0.10, R_gx=-0.02, R_gy=-0.30, R_pitch=15, h_yaw=6)),
        (0.84, dict(px=0.20, pz=-0.05, proll=2, s_roll=2, pyaw=8, R_lift=0, R_gx=0.10, R_gy=-0.52, R_pitch=0, L_pitch=20)),
        (1.00, koniec(px=0.22, py=-0.30, L_gx=0.36, R_gx=0.10, L_gy=-0.42, R_gy=-0.54, pyaw=6, h_pitch=12)),
    ]


def przekladanka():
    """Przekładanka (step-over): prawa stopa okrąża piłkę od środka na zewnątrz, opad na prawą, wyjście lewą w lewo."""
    return [
        (0.00, dict(pz=-0.05, ppitch=6, s_pitch=6, h_pitch=22, L_abd=38, R_abd=38, L_el=30, R_el=30)),
        (0.14, dict(px=0.03, proll=5, R_lift=0.10, R_gx=-0.10, R_gy=-0.26, R_pitch=10, L_pitch=6)),
        (0.26, dict(px=0.04, pz=-0.07, pyaw=-10, R_lift=0.16, R_gx=0.04, R_gy=-0.40, R_yaw=-30, R_kp=10, s_yaw=-8, h_yaw=6)),  # stopa nad piłką
        (0.38, dict(px=-0.08, pz=-0.12, proll=-10, s_roll=-12, pyaw=-18, R_lift=0.05, R_gx=-0.32, R_gy=-0.34, R_yaw=-35, R_kp=-20, L_abd=20, R_abd=0, R_sw=-10, h_yaw=-10)),
        (0.48, dict(px=-0.12, pz=-0.14, R_lift=0, R_gx=-0.38, R_gy=-0.30, L_pitch=15)),  # ciężar na prawej — zwód
        (0.62, dict(px=0.02, pz=-0.08, proll=10, s_roll=10, pyaw=14, L_lift=0.10, L_gx=0.20, L_gy=-0.40, L_pitch=0, R_pitch=25, L_abd=10, R_abd=30, h_yaw=10)),
        (0.78, dict(px=0.14, pz=-0.06, L_lift=0, L_gx=0.30, L_gy=-0.46, L_yaw=20, R_lift=0.08, R_gx=-0.02, R_gy=-0.36, R_pitch=10)),
        (1.00, koniec(px=0.18, py=-0.30, L_gx=0.32, R_gx=0.06, L_gy=-0.46, R_gy=-0.52, pyaw=6, h_pitch=14)),
    ]


# ———————————————————— pojedynki
def bark_w_bark():
    """Walka bark w bark (lewym barkiem): obniżenie środka masy, szeroki rozstaw, przechył w rywala, impuls i odepchnięcie."""
    return [
        (0.00, dict(pz=-0.05, h_pitch=10, L_abd=40, R_abd=40)),
        (0.25, dict(px=0.04, pz=-0.14, proll=10, s_roll=14, L_gx=0.24, R_gx=-0.16, L_yaw=20, L_abd=42, L_sw=-8, L_el=95, R_abd=25, R_sw=-20, R_el=60, h_roll=-8)),
        (0.42, dict(px=0.09, pz=-0.16, proll=16, s_roll=20, L_kp=14, h_roll=-12)),  # kontakt
        (0.55, dict(px=0.0, pz=-0.13, proll=4, s_roll=6, R_lift=0.05, R_gx=-0.24)),  # odepchnięty: ciężar wraca, krok prawą w bok
        (0.70, dict(px=0.06, proll=12, s_roll=14, R_lift=0, R_gx=-0.26)),  # drugi nacisk
        (1.00, koniec(px=0.02, L_gx=0.20, R_gx=-0.22)),
    ]


def przepychanie():
    """Przepychanie (pętla): pozycja wykroczna, ręce na rywalu (IK dłoni przed klatką), rytmiczny nacisk i drobne kroki."""
    b = dict(pz=-0.12, ppitch=14, s_pitch=12, L_gy=-0.36, R_gy=0.12, R_pitch=20, L_gx=0.15, R_gx=-0.15, h_pitch=-6, stab=0.6,
             L_ik=1, R_ik=1, L_hx=0.16, R_hx=-0.16, L_hy=-0.48, R_hy=-0.48, L_hz=1.22, R_hz=1.22, L_ex=1.0, R_ex=-1.0, L_ez=-0.6, R_ez=-0.6)
    return [(0.0, b), (0.25, dict(py=-0.04, ppitch=18, L_hy=-0.55, R_hy=-0.55, R_pitch=26)), (0.42, dict(R_lift=0.05, R_gy=0.04)),
            (0.5, dict(py=0.02, ppitch=12, L_hy=-0.44, R_hy=-0.44, R_lift=0, R_gy=0.12, R_pitch=20, proll=3)),
            (0.75, dict(py=-0.03, ppitch=17, L_hy=-0.53, R_hy=-0.53, proll=-3)), (1.0, dict(py=0.0, ppitch=14, L_hy=-0.48, R_hy=-0.48, proll=0))]


def upadek_faul(T):
    """Upadek po faulu do przodu: podcięta prawa, wyprost ochronny rąk, kolana, przetoczenie na brzuch (dalej wstawanieBrzuch)."""
    return [
        (0.00, dict(pz=-0.04, ppitch=12, s_pitch=8, py=0.05, L_gy=-0.30, R_gy=0.15, R_pitch=30, L_sw=25, R_sw=-25, L_el=60, R_el=60)),
        (0.12, dict(ppitch=20, R_lift=0.20, R_gy=0.30, R_pitch=40, L_pitch=20, h_pitch=-20, stab=0.3)),  # podcięcie
        (0.26, dict(pz=-0.30, ppitch=40, s_pitch=16, py=-0.10, L_gy=-0.36, L_pitch=35, R_gy=0.10, R_lift=0.25, L_abd=-40, R_abd=-40, L_sw=-70, R_sw=-70, L_el=20, R_el=20, h_pitch=-30)),
        (0.40, dict(pz=-0.55, ppitch=60, py=-0.18, L_w=1, R_w=1, L_bx=0.13, R_bx=-0.13, L_by=0.45, R_by=0.45, L_bz=-0.55, R_bz=-0.55, L_pitch=60, R_pitch=60,
                    L_abd=-60, R_abd=-60, L_sw=-55, R_sw=-55, L_el=15, R_el=15)),  # kolana i dłonie przy murawie
        (0.56, dict(pz=-0.74, ppitch=82, s_pitch=4, L_by=0.70, R_by=0.70, L_bz=-0.45, R_bz=-0.45, L_abd=-90, R_abd=-90, L_sw=-20, R_sw=-20, L_el=70, R_el=70, h_pitch=-40)),
        (0.74, dict(pz=-0.80, ppitch=88, L_by=0.85, R_by=0.85, L_bz=-0.25, R_bz=-0.25, L_pitch=70, R_pitch=70, L_abd=-110, R_abd=-110, L_el=95, R_el=95, h_pitch=-30, h_yaw=30)),
        (1.00, dict(pz=-0.80, ppitch=89, L_bz=-0.20, R_bz=-0.20, L_abd=-115, R_abd=-115, L_el=100, R_el=100, h_pitch=-25, h_yaw=35)),
    ]


def lezy_bol():
    """Leżenie z bólem (pętla): na plecach, prawe kolano podciągnięte, dłonie na goleni, kołysanie."""
    b = dict(pz=-0.86, ppitch=-88, s_pitch=12, L_w=1, R_w=1, L_bx=0.14, L_by=-0.85, L_bz=-0.18, R_bx=-0.10, R_by=-0.35, R_bz=-0.30, R_pitch=40, R_kpe=80, L_pitch=60,
             L_ik=1, R_ik=1, L_hx=-0.02, R_hx=-0.16, L_hy=-0.15, R_hy=-0.22, L_hz=0.30, R_hz=0.28, L_ex=1, R_ex=-1, L_ez=0.5, R_ez=0.5, h_pitch=30, stab=0.0)
    return [(0.0, b), (0.3, dict(proll=-10, s_roll=-6, h_roll=10, R_by=-0.30)), (0.6, dict(proll=6, s_roll=4, h_roll=-6, R_by=-0.38)), (1.0, dict(proll=0, s_roll=0, h_roll=0, R_by=-0.35))]


# ———————————————————— cieszynki
def radosc_ucho():
    return [
        (0.00, dict(L_abd=40, R_abd=40)),
        (0.25, dict(R_abd=-35, R_sw=-15, R_el=150, R_tw=0, L_abd=-30, L_sw=-10, L_el=30, h_roll=-12, h_yaw=-15, s_roll=-4, stab=0.4)),
        (0.45, dict(px=0.02, proll=2, h_yaw=-25)), (0.65, dict(px=-0.02, proll=-2, h_yaw=-10)), (0.80, dict(h_yaw=-20)),
        (1.00, koniec()),
    ]


def radosc_kolyska():
    rece = dict(L_ik=1, R_ik=1, L_hx=0.10, R_hx=-0.14, L_hy=-0.30, R_hy=-0.28, L_hz=1.12, R_hz=1.18, L_ex=1, R_ex=-1, L_ez=-0.7, R_ez=-0.7)
    return [(0.0, dict(rece, h_pitch=16, s_pitch=6)), (0.25, dict(proll=5, s_roll=6, L_hx=0.18, R_hx=-0.05, L_hz=1.18, R_hz=1.10)),
            (0.5, dict(proll=0, s_roll=0, L_hx=0.10, R_hx=-0.14, L_hz=1.12, R_hz=1.18)), (0.75, dict(proll=-5, s_roll=-6, L_hx=0.04, R_hx=-0.22, L_hz=1.08, R_hz=1.20)),
            (1.0, dict(proll=0, s_roll=0, L_hx=0.10, R_hx=-0.14, L_hz=1.12, R_hz=1.18))]


def radosc_niebo():
    return [
        (0.00, dict(L_abd=40, R_abd=40)),
        (0.25, dict(pz=-0.06, s_pitch=-12, h_pitch=-38, stab=0.0, L_abd=-150, R_abd=-150, L_sw=-15, R_sw=-15, L_el=6, R_el=6)),
        (0.70, dict(pz=-0.05, s_pitch=-15, h_pitch=-42, L_abd=-155, R_abd=-155)),
        (1.00, koniec()),
    ]


def radosc_na_kolana():
    return [
        (0.00, dict(pz=-0.04)),
        (0.22, dict(pz=-0.30, ppitch=10, L_gy=-0.10, R_gy=0.20, R_pitch=40, L_abd=30, R_abd=30)),
        (0.40, dict(pz=-0.50, ppitch=0, s_pitch=-10, L_w=1, R_w=1, L_bx=0.15, R_bx=-0.15, L_by=0.45, R_by=0.45, L_bz=-0.44, R_bz=-0.44, L_pitch=75, R_pitch=75,
                    L_abd=-40, R_abd=-40, L_el=40, R_el=40, L_piesc=1, R_piesc=1, h_pitch=-20, stab=0.0)),
        (0.60, dict(s_pitch=-30, h_pitch=-38, L_abd=-140, R_abd=-140, L_el=15, R_el=15)),
        (1.00, dict(s_pitch=-32, h_pitch=-40, L_abd=-145, R_abd=-145)),
    ]


def radosc_herb():
    return [
        (0.00, dict(L_abd=40, R_abd=40)),
        (0.30, dict(R_abd=45, R_sw=-45, R_el=130, R_tw=40, L_abd=-20, L_sw=-20, L_el=25, s_pitch=10, h_pitch=40, stab=0.0)),  # pocałunek herbu
        (0.55, dict(s_pitch=2, h_pitch=-20, L_abd=-120, L_el=10, L_piesc=1)),
        (0.80, dict(R_el=132)),
        (1.00, koniec()),
    ]


def radosc_salut():
    return [
        (0.00, dict(L_abd=40, R_abd=40)),
        (0.25, dict(pz=-0.005, s_pitch=-2, R_abd=-25, R_sw=-45, R_el=140, R_tw=10, L_abd=56, L_el=4, h_pitch=-4)),
        (0.80, dict(R_el=141)),
        (1.00, koniec()),
    ]


def radosc_taniec():
    """Taniec przy chorągiewce (pętla): kołysanie bioder, ugięte kolana, ręce w rytm."""
    return [(0.0, dict(pz=-0.10, proll=8, s_roll=-10, px=0.04, L_abd=-30, R_abd=20, L_el=90, R_el=90, L_sw=-20, R_sw=20, L_pitch=15, h_roll=6)),
            (0.25, dict(pz=-0.06, proll=0, s_roll=0, px=0.0, L_abd=0, R_abd=0, L_pitch=0, R_pitch=0, h_roll=0)),
            (0.5, dict(pz=-0.10, proll=-8, s_roll=10, px=-0.04, L_abd=20, R_abd=-30, L_sw=20, R_sw=-20, R_pitch=15, h_roll=-6)),
            (0.75, dict(pz=-0.06, proll=0, s_roll=0, px=0.0, L_abd=0, R_abd=0, L_pitch=0, R_pitch=0, h_roll=0)),
            (1.0, dict(pz=-0.10, proll=8, s_roll=-10, px=0.04, L_abd=-30, R_abd=20, L_sw=-20, R_sw=20, L_pitch=15, R_pitch=0, h_roll=6))]


def prowadzenie(nazwa, styl):
    """Prowadzenie piłki (pętla lokomocji): krótszy i częstszy krok niż w truchcie (kontrola piłki co 2 kroki), niżej środek masy,
    szerzej ręce, wzrok na piłkę i przed siebie na przemian. v_proj = 2,6 m/s (gra skaluje tempo jak trucht)."""
    from chod import RODZAJE, Chod, plan_cykliczny
    from szkielet import Q, X, Z
    R = dict(RODZAJE['trucht']); R.update(v=2.6, kad=182, duty=0.40, dz0=-0.07, lean=10, rece=22, lokiec=70, wymach=0.15, szer=0.075, lad=-2)
    plan, klatki, T, tc = plan_cykliczny(R, styl)
    c = Chod(nazwa, R, styl, plan, klatki, T, tc); c.v_proj = R['v']
    stara = c.poza
    def poza(sz, t, dt):
        r = stara(sz, t, dt)
        fi = (t / c.T) % 1.0
        sz.wzgledny('neck_01', Q((X, 10 + 8 * math.cos(2 * math.pi * fi))))  # zerka na piłkę co cykl
        for st, sg in (('l', 1), ('r', -1)): sz.wzgledny('clavicle_' + st, Q((Z, sg * 4)))
        return r
    c.poza = poza; c.opis = f'prowadzenie piłki: v={R["v"]} m/s, krótszy krok, wzrok na piłkę'
    return c


def wola_pilke():
    """Kolega woła o piłkę: prawa ręka uniesiona wysoko z otwartą dłonią, dwa krótkie machnięcia nadgarstkiem/przedramieniem,
    tułów lekko zwrócony do podającego, ciężar na przodostopiu (gotowość do startu)."""
    return [(0.00, dict()),
            (0.18, dict(pz=-0.03, s_pitch=-4, h_pitch=-10, R_abd=-150, R_sw=-20, R_el=12, L_abd=40, L_el=30, s_yaw=-6, h_yaw=-12)),
            (0.34, dict(R_abd=-156, R_sw=-8, R_el=26)), (0.50, dict(R_abd=-150, R_sw=-22, R_el=10)),
            (0.66, dict(R_abd=-156, R_sw=-8, R_el=26)), (0.82, dict(R_abd=-150, R_sw=-20, R_el=12)), (1.00, koniec())]


def katalog_pilkarz(styl, sfx):
    k = Kat(styl, sfx)
    c = prowadzenie('prowadzenie' + sfx, styl); c.grupa = 'drybling'; k.K.append(c)
    k.a('strzalWewnetrzna', 28, strzal_wewnetrzna(), 'strzal', 'strzał wewnętrzną częścią stopy (plasowany): rotacja zewnętrzna biodra, krótki zamach', kontakt=0.46)
    k.a('strzalWolej', 27, strzal_wolej(), 'strzal', 'wolej z boku: przechył tułowia od nogi kopiącej, biodro odwiedzione, zamach po łuku', kontakt=0.48)
    p, f = przewrotka(1.5); kk = k.a('strzalPrzewrotka', 45, p, 'strzal', 'przewrotka: nożyce, tułów odchylony ~100°, lądowanie na plecach', nadpisz=f, kontakt=0.36, slizg_dozwolony=True); kk.lezy = True; kk.prog_skoku = 70
    k.a('podanieKrotkie', 25, podanie_krotkie(), 'podanie', 'krótkie podanie wewnętrzną częścią stopy', kontakt=0.48)
    k.a('podanieDlugie', 26, podanie_dlugie(), 'podanie', 'długie podanie (przerzut): odchylenie, kontakt pod piłką, wysokie wybrzmienie', kontakt=0.48)
    k.a('przyjecieUda', 28, przyjecie_uda(), 'przyjecie', 'przyjęcie udem: udo poziomo, amortyzacja w dół', kontakt=0.36)
    k.a('przyjecieKlatki', 30, przyjecie_klatki(), 'przyjecie', 'przyjęcie klatką: odchylenie, ręce w bok, cofnięcie klatki w chwili kontaktu', kontakt=0.40)
    p, f = przyjecie_glowa(1.0); k.a('przyjecieGlowa', 30, p, 'przyjecie', 'przyjęcie głową: wspięcie/wyskok, amortyzacja szyją, piłka w dół', nadpisz=f, kontakt=0.46)
    k.a('zwodCialem', 28, zwod_cialem(), 'drybling', 'zwód ciałem: bark w dół, krok w bok, odbicie z nogi zewnętrznej', lustrzane=True)
    k.a('przekladanka', 30, przekladanka(), 'drybling', 'przekładanka: stopa okrąża piłkę, opad na nogę zewnętrzną, wyjście w drugą stronę', lustrzane=True)
    k.a('barkWBark', 30, bark_w_bark(), 'pojedynek', 'walka bark w bark: obniżenie, przechył, impuls i odepchnięcie', lustrzane=True)
    k.a('przepychanie', 40, przepychanie(), 'pojedynek', 'przepychanie (pętla): pozycja wykroczna, ręce na rywalu, rytmiczny nacisk', petla=True)
    kk = k.a('upadekFaul', 36, upadek_faul(1.2), 'pojedynek', 'upadek po faulu: podcięcie, wyprost ochronny rąk, kolana, brzuch', slizg_dozwolony=True); kk.lezy = True
    kk = k.a('lezyBol', 60, lezy_bol(), 'pojedynek', 'leżenie z bólem (pętla): kolano podciągnięte, dłonie na goleni, kołysanie', petla=True, slizg_dozwolony=True); kk.lezy = True
    k.a('radoscUcho', 45, radosc_ucho(), 'cieszynka', 'cieszynka: dłoń przy uchu („nie słyszę was”)')
    k.a('radoscKolyska', 40, radosc_kolyska(), 'cieszynka', 'cieszynka: kołyska (pętla)', petla=True)
    k.a('radoscNiebo', 45, radosc_niebo(), 'cieszynka', 'cieszynka: ręce do nieba, wzrok w górę')
    k.a('wolaPilke', 40, wola_pilke(), 'gest', 'woła o piłkę: ręka w górę, krótkie machnięcie, wzrok na podającego (AI sesji 6: wolaPilke)')
    kk = k.a('radoscNaKolana', 45, radosc_na_kolana(), 'cieszynka', 'cieszynka: na kolana, ręce w górę', slizg_dozwolony=True); kk.lezy = True
    k.a('radoscHerb', 45, radosc_herb(), 'cieszynka', 'cieszynka: pocałunek herbu, pięść w górę')
    k.a('radoscSalut', 40, radosc_salut(), 'cieszynka', 'cieszynka: salut')
    k.a('radoscTaniec', 40, radosc_taniec(), 'cieszynka', 'cieszynka: taniec przy chorągiewce (pętla)', petla=True)
    return k.K
