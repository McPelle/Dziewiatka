# Sędzia, asystent, ławka i trener. Gesty sędziów wg Przepisów Gry (IFAB, „Wskazówki dla sędziów”):
#  • rzut wolny bezpośredni — ręka wyprostowana poziomo w kierunku ataku; pośredni — ręka uniesiona pionowo;
#  • rzut karny — ręka wskazuje punkt karny (w dół-przód); korzyść — obie ręce wyprostowane do przodu; kartka — ręka pionowo w górę;
#  • asystent: spalony — chorągiewka pionowo w górę, potem w kierunku miejsca (daleko — 45° w górę, środek — poziomo, blisko — 45°
#    w dół); bieg bokiem twarzą do boiska (krok dostawny, stopy się nie krzyżują).
# Ławka: siedzisko 0,43 m (WYS_SIEDZISKA w grze) — miednica ~0,47 m nad murawą, uda poziomo, stopy przed kolanami.
from mathutils import Vector
from klipy import krok_boczny
from szkielet import Q, X, Y, Z
from pozy_pilkarz import Kat, koniec, lot_balistyczny, STOI

SIEDZI = dict(pz=-0.47, ppitch=-4, s_pitch=6, L_gy=-0.46, R_gy=-0.46, L_gx=0.15, R_gx=-0.15, L_pitch=0, R_pitch=0, L_kpe=55, R_kpe=55,
              L_abd=48, R_abd=48, L_sw=-25, R_sw=-25, L_el=55, R_el=55, h_pitch=4)


def ramie(st, abd, sw, el=4, tw=0):
    S = 'L' if st == 'l' else 'R'
    return {S + '_abd': abd, S + '_sw': sw, S + '_el': el, S + '_tw': tw}


def wskazanie():
    """Rzut wolny: prawa ręka poziomo w przód-bok (kierunek ataku), krótkie zatrzymanie, powrót."""
    return [(0.0, dict()), (0.22, dict(ramie('r', -20, -75), s_yaw=-6, h_yaw=-10)), (0.75, dict(ramie('r', -22, -78), s_yaw=-6)), (1.0, koniec())]


def karny():
    return [(0.0, dict()), (0.18, dict(pz=-0.03, s_pitch=6, **ramie('r', 30, -60, 2))), (0.30, dict(**ramie('r', 22, -55, 2), h_pitch=14)),
            (0.80, dict(**ramie('r', 22, -56, 2), h_pitch=12)), (1.0, koniec())]


def kartka():
    return [(0.0, dict()),
            (0.18, dict(R_ik=1, R_hx=0.06, R_hy=-0.12, R_hz=1.32, R_ex=-1, R_ez=-0.6, h_pitch=10)),  # dłoń do kieszonki na piersi
            (0.32, dict(R_ik=0, **ramie('r', -150, -18, 3), s_pitch=-3, h_pitch=-6)),  # kartka w górę
            (0.80, dict(**ramie('r', -155, -16, 3))), (1.0, koniec())]


def gwizdek():
    return [(0.0, dict()), (0.25, dict(R_ik=1, R_hx=-0.03, R_hy=-0.16, R_hz=1.60, R_ex=-1, R_ez=-0.4, h_pitch=-6, stab=0.6)),
            (0.40, dict(s_pitch=-4, pz=-0.02)), (0.55, dict(s_pitch=2, pz=-0.01)), (0.75, dict(R_hz=1.60)), (1.0, koniec())]


def korzysc():
    return [(0.0, dict()), (0.22, dict(**ramie('l', -10, -80, 6), **ramie('r', -10, -80, 6), s_pitch=4, h_pitch=-4)),
            (0.55, dict(**ramie('l', -14, -76, 6), **ramie('r', -14, -76, 6))), (0.80, dict(L_sw=-70, R_sw=-70)), (1.0, koniec())]


def chorag_gora():
    return [(0.0, dict()), (0.20, dict(**ramie('r', -160, -8, 2), h_yaw=-20)), (0.85, dict(**ramie('r', -162, -6, 2))), (1.0, koniec())]


def spalony():
    """Asystent: chorągiewka w górę, potem poziomo (środek boiska) w kierunku boiska (w lewo postaci, bo stoi bokiem)."""
    return [(0.0, dict()), (0.15, dict(**ramie('r', -160, -8, 2))), (0.45, dict(**ramie('r', -162, -6, 2))),
            (0.60, dict(**ramie('r', -40, -50, 2), s_yaw=-10, h_yaw=-25)), (0.88, dict(**ramie('r', -42, -52, 2))), (1.0, koniec())]


def lawka_radosc(T):
    pozy = [(0.0, dict(SIEDZI)),
            (0.20, dict(pz=-0.42, ppitch=24, s_pitch=24, L_gy=-0.34, R_gy=-0.34, L_abd=30, R_abd=30, L_sw=10, R_sw=10, h_pitch=-10)),
            (0.34, dict(pz=-0.18, ppitch=10, s_pitch=6, L_gy=-0.30, R_gy=-0.30, L_kpe=0, R_kpe=0, L_abd=-60, R_abd=-60, L_el=30, R_el=30)),
            (0.44, dict(pz=-0.03, ppitch=-2, s_pitch=-12, L_abd=-150, R_abd=-150, L_el=10, R_el=10, L_piesc=1, R_piesc=1, h_pitch=-24, stab=0.0, L_pitch=30, R_pitch=30)),
            (0.66, dict(pz=-0.03, L_pitch=0, R_pitch=0)),
            (0.76, dict(pz=-0.14, ppitch=8, L_abd=-120, R_abd=-120, L_el=40, R_el=40)),
            (1.00, koniec(L_gy=-0.30, R_gy=-0.30, L_abd=-130, R_abd=-130, L_el=30, R_el=30, L_piesc=1, R_piesc=1, h_pitch=-15))]
    return pozy, lot_balistyczny(0.44, 0.66, T, z0=-0.03, stopy=0.0)


def za_glowe():
    rece = dict(L_ik=1, R_ik=1, L_hx=0.10, R_hx=-0.10, L_hy=-0.02, R_hy=-0.02, L_hz=1.78, R_hz=1.78, L_ex=1, R_ex=-1, L_ez=0.6, R_ez=0.6)
    return [(0.0, dict()), (0.18, dict(rece, s_pitch=-10, h_pitch=-20, stab=0.3, py=0.04)), (0.40, dict(s_pitch=-14, h_pitch=-26, pyaw=10, s_yaw=6)),
            (0.62, dict(s_pitch=8, h_pitch=20, pyaw=-6, s_yaw=-4, L_hz=1.74, R_hz=1.74)), (0.85, dict(s_pitch=4, h_pitch=10, pyaw=0, s_yaw=0)), (1.0, koniec())]


def siedzi_nerwy():
    """Siedzi na ławce (pętla): łokcie na kolanach, splecione dłonie, podryg prawej nogi."""
    b = dict(SIEDZI, ppitch=8, s_pitch=30, h_pitch=-24, stab=0.0, L_ik=1, R_ik=1, L_hx=0.03, R_hx=-0.03, L_hy=-0.42, R_hy=-0.42, L_hz=0.72, R_hz=0.72,
             L_ex=1, R_ex=-1, L_ez=-0.8, R_ez=-0.8)
    return [(0.0, b), (0.125, dict(R_pitch=25)), (0.25, dict(R_pitch=0)), (0.375, dict(R_pitch=25)), (0.5, dict(R_pitch=0, h_yaw=8)),
            (0.625, dict(R_pitch=25)), (0.75, dict(R_pitch=0)), (0.875, dict(R_pitch=25, h_yaw=0)), (1.0, dict(R_pitch=0))]


def kucniecie():
    """Trener w kucki przy linii (pętla): przedramiona na udach, wzrok na boisko."""
    b = dict(pz=-0.56, ppitch=18, s_pitch=22, L_gy=-0.22, R_gy=-0.10, L_gx=0.18, R_gx=-0.18, L_pitch=5, R_pitch=40, L_kp=20, R_kp=-20,
             L_abd=40, R_abd=40, L_sw=-45, R_sw=-45, L_el=70, R_el=70, h_pitch=-22, stab=0.0)
    return [(0.0, b), (0.5, dict(px=0.01, h_yaw=12)), (1.0, dict(px=0.0, h_yaw=0))]


def dyryguje():
    """Trener dyryguje (pętla): prawa ręka wskazuje, lewa macha „do przodu”."""
    return [(0.0, dict(**ramie('r', -30, -70, 8), **ramie('l', 30, -20, 80), h_yaw=-10)),
            (0.25, dict(**ramie('r', -34, -72, 8), **ramie('l', -10, -60, 100), s_yaw=6)),
            (0.5, dict(**ramie('r', -20, -80, 10), **ramie('l', 30, -20, 80), s_yaw=-4, h_yaw=10)),
            (0.75, dict(**ramie('r', -34, -72, 8), **ramie('l', -10, -60, 100), s_yaw=6)),
            (1.0, dict(**ramie('r', -30, -70, 8), **ramie('l', 30, -20, 80), s_yaw=0, h_yaw=-10))]


def bieg_bokiem(nazwa, styl, kier, chor=False):
    """Bieg bokiem sędziego/asystenta: krok dostawny generatora + głowa i tułów zwrócone ku akcji; asystent z ręką z chorągiewką."""
    c = krok_boczny(nazwa, styl, kier)
    stara = c.poza
    def poza(sz, t, dt):
        r = stara(sz, t, dt)
        sz.wzgledny('neck_01', Q((Z, 14 * kier))); sz.wzgledny('head', Q((Z, 14 * kier)))
        if chor: sz.reka_fk('r', 34, -26, 0, 12)  # chorągiewka trzymana w dół-przód
        return r
    c.poza = poza; c.opis = ('asystent' if chor else 'sędzia') + ': bieg bokiem (krok dostawny), wzrok na akcję'
    return c


def katalog_sedzia_lawka(styl, sfx):
    k = Kat(styl, sfx)
    for kier, s_ in ((1, 'L'), (-1, 'P')):
        c = bieg_bokiem('sedziaBiegBokiem' + s_ + sfx, styl, kier); c.grupa = 'sedzia'; k.K.append(c)
        c = bieg_bokiem('asystentBiegBokiem' + s_ + sfx, styl, kier, chor=True); c.grupa = 'sedzia'; k.K.append(c)
    k.a('sedziaWskazanie', 40, wskazanie(), 'sedzia', 'sędzia: rzut wolny — ręka poziomo w kierunku ataku')
    k.a('sedziaKarny', 45, karny(), 'sedzia', 'sędzia: rzut karny — wskazanie punktu karnego')
    k.a('sedziaKartka', 50, kartka(), 'sedzia', 'sędzia: kartka — dłoń do kieszonki, ręka pionowo w górę')
    k.a('sedziaGwizdek', 30, gwizdek(), 'sedzia', 'sędzia: gwizdek przy ustach')
    k.a('sedziaKorzysc', 45, korzysc(), 'sedzia', 'sędzia: korzyść — obie ręce do przodu')
    k.a('asystentChoragiewka', 50, chorag_gora(), 'sedzia', 'asystent: chorągiewka pionowo w górę')
    k.a('asystentSpalony', 60, spalony(), 'sedzia', 'asystent: spalony — chorągiewka w górę, potem poziomo (środek boiska)')
    p, f = lawka_radosc(1.5); k.a('lawkaRadosc', 45, p, 'lawka', 'ławka: zerwanie się z ławki, wyskok, ręce w górę', nadpisz=f)
    k.a('lawkaZaGlowe', 50, za_glowe(), 'lawka', 'ławka/trener: złapanie się za głowę (niewykorzystana sytuacja)')
    k.a('lawkaNerwy', 48, siedzi_nerwy(), 'lawka', 'ławka: nerwowe siedzenie (pętla) — łokcie na kolanach, podryg nogi', petla=True)
    k.a('trenerKucki', 60, kucniecie(), 'lawka', 'trener w kucki przy linii (pętla)', petla=True)
    k.a('trenerDyryguje', 48, dyryguje(), 'lawka', 'trener dyryguje (pętla): wskazanie i ponaglanie', petla=True)
    return k.K
