# Katalog klipów: lokomocja (silnik chodu) + akcje meczowe (pozy kluczowe). Nazwy klipów zgodne z grą (POZA_KLIP w pilkarzModel.ts),
# nowe klipy mają nowe nazwy — gra ich nie użyje, dopóki ich nie podepnie.
import math
from mathutils import Vector
from chod import RODZAJE, Chod, Plan, plan_cykliczny, G
from akcje import Akcja, lustro
from szkielet import PODLOGA


# ———————————————————— lokomocja
def lokomocja(nazwa, rodzaj, styl, **kw):
    R = dict(RODZAJE[rodzaj])
    plan, klatki, T, tc = plan_cykliczny(R, styl)
    c = Chod(nazwa, R, styl, plan, klatki, T, tc, **kw)
    c.v_proj = R['v'] * (-1 if R.get('wstecz') else 1); c.opis = f"{rodzaj}: v={R['v']} m/s, kadencja {round(120 / T)} kr/min"
    return c


def krok_boczny(nazwa, styl, kier):
    """Krok dostawny (obrońca przesuwa się bokiem): stopy nigdy się nie krzyżują — noga prowadząca podpór [0; 0,55T],
    dostawiana [0,45T; T]; rozstaw z warunku x_P − x_D > 0,45·v·T + 15 cm (patrz README)."""
    R = dict(RODZAJE['trucht']); R.update(v=1.2, kad=200, duty=0.55, dz0=-0.11, lean=8, rece=8, lokiec=45, wymach=0.06, szer=0.12, lad=6, palce=16, yaw=2, obl=2)
    v = R['v'] * styl.get('krok', 1.0); T = round(0.6 * 30 / styl.get('kadencja', 1.0)) / 30; klatki = round(T * 30)
    d = v * 0.55 * T
    xP, xD = 0.30 + 0.0, 0.30 - (0.45 * v * T + 0.17)
    kont = [{'st': 'l' if kier > 0 else 'r', 'on': 0.0, 'off': 0.55 * T, 'G': Vector((kier * (xP + 0.004), -0.13, PODLOGA)), 'styczna': 0.3, 'pawback': 1},
            {'st': 'r' if kier > 0 else 'l', 'on': 0.45 * T, 'off': T, 'G': Vector((kier * (xD + 0.004), -0.13, PODLOGA)), 'styczna': 0.3, 'pawback': 1}]
    plan = Plan(T, kont, lambda t: Vector((kier * v, 0, 0)), True)
    c = Chod(nazwa, R, styl, plan, klatki, T, 0.55 * T, boczny=kier); c.v_proj = v; c.opis = f'krok dostawny w bok, v={v:.1f} m/s'
    return c


def bieg_luk(nazwa, styl, kier, promien=14.0):
    R = dict(RODZAJE['sprint'])
    lean = math.degrees(math.atan(R['v'] ** 2 / (G * promien))) * kier  # pochylenie do środka łuku: tg φ = v²/(g·r)
    plan, klatki, T, tc = plan_cykliczny(R, styl)
    c = Chod(nazwa, R, styl, plan, klatki, T, tc, luk=lean); c.v_proj = R['v']; c.opis = f'sprint po łuku r={promien} m, pochylenie {lean:.1f}°'
    return c


def plan_zmienny(vfun, T, kad, duty, bias_fun, dmax=0.82, start_stoi=True):
    """Plan kroków przy zmiennej prędkości (start/hamowanie). kad(v) [kroki/min], duty(v): z chwilowej prędkości;
    podpór kończy się po czasie duty albo gdy stopa „przejedzie” dmax metrów (zasięg nogi) — co pierwsze.
    Punkt lądowania tak, by środek odcinka podporu wypadał pod biodrem (+ bias: rozpęd — za ŚM, hamowanie — przed ŚM)."""
    pom = Plan(T + 1.0, [], lambda t: Vector((0, -max(0.0, vfun(t)), 0)), False)
    dS = lambda a, b: abs(pom.S(b).y - pom.S(a).y)
    kont = []
    def krok(st, on, v):
        Ts = 60 / kad(v); tc = max(0.1, duty(v) * 2 * Ts); off = on + tc
        while dS(on, off) > dmax and off - on > 0.08: off -= 0.005
        d = dS(on, off); sx = 1 if st == 'l' else -1; szer = 0.06 + 0.06 * max(0, 1 - v / 3)
        return {'st': st, 'on': on, 'off': off, 'G': Vector((sx * (szer + 0.004), -0.14 - d * 0.5 + bias_fun(v, on), PODLOGA)), 'pawback': 0.85}
    v0 = max(0.0, vfun(0.0))
    if start_stoi:
        prof = [(0, 0), (0.75, 0), (1.0, 40)]  # stoi płasko, potem odbicie z palców
        kont.append({'st': 'l', 'on': -1.0, 'off': 0.26, 'G': Vector((0.129, -0.13, PODLOGA)), 'prof': [(0, 0), (0.8, 0), (1.0, 45)]})
        kont.append({'st': 'r', 'on': -1.0, 'off': 0.10, 'G': Vector((-0.129, -0.13, PODLOGA)), 'prof': prof})
        t = 0.18; st = 'r'
    else:  # w biegu: wirtualny krok przed początkiem klipu (prawa w powietrzu, lewa w podporze)
        Ts = 60 / kad(v0)
        kl = krok('l', -0.04, v0); kont.append(kl)
        kont.append(krok('r', -0.04 - Ts, v0))
        t = -0.04 + Ts; st = 'r'
    while t < T + 0.9:
        v = max(0.0, vfun(t))
        if v < 0.4:  # zatrzymanie: ostatni krok dostawiony obok, obie stopy stoją do końca
            kont.append({'st': st, 'on': t, 'off': T + 5, 'G': Vector(((1 if st == 'l' else -1) * 0.129, -0.13 + bias_fun(0, t) * 0.3, PODLOGA)), 'pawback': 0.5})
            break
        k = krok(st, t, v); kont.append(k); t += 60 / kad(v); st = 'r' if st == 'l' else 'l'
    return kont


def przyspieszenie(nazwa, styl):
    T = 1.4; klatki = 42; vmax = 6.5 * styl.get('krok', 1.0)
    vf = lambda t: vmax * (1 - math.exp(-max(0.0, t - 0.08) / 0.75))
    kont = plan_zmienny(vf, T, kad=lambda v: 178 + 3.5 * v, duty=lambda v: 0.36 - 0.012 * v,
                        bias_fun=lambda v, t: 0.14 * max(0.0, 1 - v / 5.5))  # w rozpędzie stopa ląduje pod/za środkiem masy
    plan = Plan(T, kont, lambda t: Vector((0, -vf(t), 0)), False)
    R = dict(RODZAJE['sprint']); R.update(lean=6, dz0=-0.06)
    c = Chod(nazwa, R, styl, plan, klatki, T, 0.15, petla=False); c.v_proj = None; c.opis = f'start z miejsca do {vmax:.1f} m/s, pochylenie atan(a/g)'
    return c


def hamowanie(nazwa, styl):
    T = 1.1; klatki = 33; v0 = 6.0
    vf = lambda t: max(0.0, v0 * (1 - t / 0.75)) if t < 0.75 else 0.0
    kont = plan_zmienny(vf, T, kad=lambda v: 170 + 4 * v, duty=lambda v: 0.55 - 0.03 * v, start_stoi=False,
                        bias_fun=lambda v, t: -0.16 * min(1.0, v / 4) - 0.03)  # stopa daleko przed ciałem (hamowanie)
    plan = Plan(T, kont, lambda t: Vector((0, -vf(t), 0)), False)
    R = dict(RODZAJE['trucht']); R.update(lean=4, dz0=-0.09)
    c = Chod(nazwa, R, styl, plan, klatki, T, 0.2, petla=False); c.v_proj = None; c.opis = 'hamowanie 6→0 m/s, odchylenie tułowia, ugięte kolana'
    return c


# ———————————————————— akcje
def strzal(styl, wariant='podbicie'):
    lob = wariant == 'gorne'
    pozy = [
        (0.00, dict(py=0.12, pz=-0.05, ppitch=6, s_pitch=8, R_gy=0.16, R_pitch=25, L_gy=-0.02, L_lift=0.12, L_pitch=10, L_gx=0.10,
                    L_sw=25, R_sw=-25, L_el=60, R_el=60, h_pitch=12)),
        (0.18, dict(py=0.02, pz=-0.03, R_gy=0.18, R_pitch=42, R_lift=0.0, L_gy=-0.30 if not lob else -0.24, L_gx=0.17, L_lift=0.04, L_pitch=-12,
                    L_abd=10, L_sw=-20, R_sw=15)),
        (0.28, dict(py=-0.06 if not lob else -0.02, pz=-0.09, pyaw=-22, proll=-4, ppitch=4 if not lob else -2, s_pitch=4 if not lob else -6, s_roll=6, s_yaw=-10,
                    L_lift=0.0, L_pitch=0.0, L_kp=10, R_gy=0.26, R_lift=0.36, R_pitch=55, R_gx=-0.10, R_kp=-6,
                    L_abd=-25, L_sw=-25, L_el=30, R_abd=30, R_sw=25, h_pitch=26, stab=0.5)),
        (0.40, dict(pyaw=-8, R_gy=0.04, R_lift=0.24 if not lob else 0.18, R_pitch=62 if not lob else 48)),
        (0.47, dict(R_kpe=25, py=-0.14 if not lob else -0.08, pz=-0.08, pyaw=8, ppitch=10 if not lob else -6, s_pitch=12 if not lob else -10, s_yaw=6,
                    R_gy=-0.18, R_gx=-0.11, R_lift=0.06 if not lob else 0.02, R_pitch=72 if not lob else 40,
                    L_abd=-5, L_sw=-10, R_abd=35, R_sw=35, h_pitch=30)),
        (0.60, dict(py=-0.18, pz=-0.03, pyaw=14, R_gy=-1.0, R_lift=0.70 if not lob else 0.85, R_pitch=35, R_kpe=70, R_gx=-0.07, L_pitch=18,
                    s_pitch=6 if not lob else -14, L_abd=15, L_sw=10, R_abd=20, R_sw=-15, h_pitch=12, stab=0.8)),
        (0.78, dict(py=-0.16, pz=-0.05, pyaw=4, R_gy=-0.40, R_lift=0.0, R_pitch=-8, R_gx=-0.12, R_kpe=0, L_pitch=30, s_pitch=6)),
        (0.88, dict(L_gy=-0.34, L_lift=0.06, L_pitch=5, L_gx=0.13, R_pitch=0)),
        (1.00, dict(py=-0.13, pz=-0.015, pyaw=0, proll=0, ppitch=0, s_pitch=2, s_yaw=0, s_roll=0, L_gy=-0.38, L_lift=0.0, L_pitch=0, L_kp=4, R_kp=-4,
                    L_abd=52, L_sw=0, L_el=14, R_abd=52, R_sw=0, R_el=14, h_pitch=0, stab=1.0)),
    ]
    return pozy


def podanie_wew(styl):
    return [
        (0.00, dict(pz=-0.04, R_gy=0.08, R_pitch=20, L_gy=-0.10, L_lift=0.08, L_gx=0.12, L_sw=15, R_sw=-15, h_pitch=14)),
        (0.08, dict(R_lift=0.05, R_pitch=24)),
        (0.22, dict(py=-0.04, pz=-0.07, L_gy=-0.24, L_gx=0.16, L_lift=0.0, L_pitch=-6, R_gy=0.14, R_lift=0.10, R_pitch=15, R_yaw=-55, R_kp=-50,
                    pyaw=-14, s_yaw=-6, L_abd=20, L_sw=-15, h_pitch=26, stab=0.5)),
        (0.36, dict(L_pitch=0, R_gy=0.10, R_gx=-0.20, R_lift=0.12, R_yaw=-82, R_pitch=-4, R_kp=-62)),
        (0.52, dict(py=-0.08, pyaw=6, R_gy=-0.20, R_gx=-0.07, R_lift=0.09, R_yaw=-86, R_pitch=-8, R_kp=-62, s_yaw=4, L_abd=25, L_sw=-5, R_sw=15)),
        (0.68, dict(R_gy=-0.40, R_gx=-0.03, R_lift=0.14, R_yaw=-70, R_pitch=-4, h_pitch=14)),
        (0.84, dict(R_gy=-0.30, R_gx=-0.13, R_lift=0.0, R_yaw=-6, R_pitch=0, R_kp=-4, pyaw=0, s_yaw=0)),
        (1.00, dict(py=-0.10, pz=-0.015, L_abd=52, L_sw=0, R_sw=0, h_pitch=0, stab=1.0)),
    ]


def glowka(styl):
    hop = 0.40 * styl.get('podskok', 1.0) ** 0.5
    t0, t1 = 0.30, 0.30 + 2 * math.sqrt(2 * hop / G) / 1.2  # klip 36 klatek = 1,2 s
    def lot(u, w):  # lot balistyczny miednicy i stóp (dokładna parabola)
        if t0 < u < t1:
            tau = (u - t0) * 1.2; vz = math.sqrt(2 * G * hop)
            z = -0.02 + vz * tau - G * tau * tau / 2; w['pz'] = z
            w['L_lift'] = w['R_lift'] = max(0.0, z + 0.06) + 0.05 * math.sin(math.pi * (u - t0) / (t1 - t0))
    pozy = [
        (0.00, dict(pz=-0.02, h_pitch=-10)),
        (0.20, dict(pz=-0.24, ppitch=18, s_pitch=14, L_sw=35, R_sw=35, L_abd=45, R_abd=45, L_el=20, R_el=20, h_pitch=-18, L_pitch=0, R_pitch=0)),
        (0.30, dict(pz=-0.02, ppitch=2, s_pitch=-4, L_sw=-45, R_sw=-45, L_abd=30, R_abd=30, L_el=50, R_el=50, L_pitch=38, R_pitch=38)),
        (0.38, dict(L_sw=-85, R_sw=-85, L_abd=10, R_abd=10, L_el=75, R_el=75)),
        (0.44, dict(s_pitch=-22, h_pitch=-25, L_sw=-70, R_sw=-70, L_abd=-10, R_abd=-10, L_el=95, R_el=95, L_pitch=30, R_pitch=30, stab=0.0)),
        (0.54, dict(s_pitch=24, h_pitch=22)),
        (0.62, dict(s_pitch=10, h_pitch=8, L_sw=-20, R_sw=-20, L_abd=20, R_abd=20, L_el=50, R_el=50, L_pitch=12, R_pitch=12)),
        (t1, dict(pz=-0.02, L_pitch=0, R_pitch=0)),
        (min(0.94, t1 + 0.08), dict(pz=-0.20, ppitch=12, s_pitch=12, L_abd=35, R_abd=35, stab=0.6)),
        (1.00, dict(pz=-0.03, ppitch=0, s_pitch=2, L_sw=0, R_sw=0, L_abd=52, R_abd=52, L_el=14, R_el=14, h_pitch=0, stab=1.0)),
    ]
    return pozy, lot


def wslizg(styl):
    return [
        (0.00, dict(pz=-0.05, ppitch=10, s_pitch=6, L_gy=-0.30, L_lift=0.0, R_gy=0.20, R_pitch=35, L_sw=30, R_sw=-30, L_el=70, R_el=70)),
        (0.16, dict(pz=-0.18, L_pitch=0, R_gy=0.05, R_lift=0.18, R_pitch=10)),
        (0.30, dict(pz=-0.55, proll=28, ppitch=-20, s_pitch=-18, R_gy=-0.55, R_lift=0.10, R_pitch=-20, R_gx=-0.05,
                    L_w=0.7, L_bx=0.22, L_by=0.25, L_bz=-0.40, L_pitch=20, L_roll=50,
                    L_abd=20, L_sw=55, L_el=20, R_abd=0, R_sw=-35, R_el=50, h_pitch=20, stab=0.6)),
        (0.42, dict(pz=-0.80, proll=42, ppitch=-28, s_pitch=-24, R_gy=-0.85, R_lift=0.08, L_w=1.0, L_bx=0.25, L_by=0.35, L_bz=-0.25)),
        (0.68, dict(pz=-0.80, R_gy=-0.86)),
        (0.82, dict(pz=-0.50, proll=12, ppitch=10, s_pitch=26, R_gy=-0.55, R_lift=0.0, R_pitch=0, L_w=0.5, L_by=0.30, L_bz=-0.55,
                    L_abd=40, L_sw=10, R_abd=30, R_sw=-10, stab=0.9)),
        (1.00, dict(pz=-0.04, py=-0.28, proll=0, ppitch=0, s_pitch=4, R_gy=-0.42, R_gx=-0.125, L_w=0.0, L_gy=-0.40, L_pitch=0, L_roll=0,
                    L_abd=52, L_sw=0, L_el=14, R_abd=52, R_sw=0, R_el=14, h_pitch=0, stab=1.0)),
    ]


def stoi(styl):
    """Stanie (pętla 3 s): przenoszenie ciężaru z nogi na nogę, oddech (klatka), drobny ruch głowy; stopy płasko na murawie."""
    b = dict(pz=-0.002, L_gx=0.13, R_gx=-0.13, L_gy=-0.12, R_gy=-0.14, L_yaw=8, R_yaw=-6, L_abd=54, R_abd=54, L_el=12, R_el=14, s_pitch=1.5)
    return [(0.0, dict(b, px=0.0, proll=0.0, h_yaw=0)), (0.25, dict(px=0.016, proll=-1.4, pz=-0.005, s_pitch=2.3, L_sw=2, R_sw=-1, h_yaw=4)),
            (0.5, dict(px=0.0, proll=0.0, pz=-0.002, s_pitch=1.5, L_sw=0, R_sw=0, h_yaw=0)), (0.75, dict(px=-0.016, proll=1.4, pz=-0.005, s_pitch=2.3, L_sw=-1, R_sw=2, h_yaw=-3)),
            (1.0, dict(px=0.0, proll=0.0, pz=-0.002, s_pitch=1.5, L_sw=0, R_sw=0, h_yaw=0))]


def bramkarz_gotowy(styl):
    baza = dict(pz=-0.17, ppitch=12, s_pitch=16, L_gx=0.23, R_gx=-0.23, L_gy=-0.15, R_gy=-0.15, L_pitch=8, R_pitch=8, L_yaw=12, R_yaw=-12,
                L_kp=14, R_kp=-14, L_abd=30, R_abd=30, L_sw=-48, R_sw=-48, L_el=55, R_el=55, L_tw=-10, R_tw=-10, h_pitch=-2)
    return [(0.0, baza), (0.25, dict(pz=-0.19, L_pitch=14, proll=2, px=0.012)), (0.5, dict(pz=-0.17, L_pitch=8, proll=0, px=0.0)),
            (0.75, dict(pz=-0.19, R_pitch=14, proll=-2, px=-0.012)), (1.0, dict(pz=-0.17, R_pitch=8, proll=0, px=0.0))]


def parada(styl, wysoka):
    b = bramkarz_gotowy(styl)[0][1]
    lot_z = 0.22 if wysoka else -0.35
    pozy = [
        (0.00, dict(b)),
        (0.14, dict(pz=-0.26, proll=8, px=0.05, L_pitch=0, R_pitch=20, L_kp=20, L_abd=0, R_abd=10, L_sw=-40, R_sw=-40)),  # przeniesienie ciężaru na bliższą nogę (antycypacja)
        (0.30, dict(pz=lot_z, proll=55 if wysoka else 62, px=0.18, ppitch=0, s_pitch=4, s_roll=10,
                    L_w=0.9, L_bx=0.12, L_by=0.0, L_bz=-0.92, R_w=0.9, R_bx=-0.25, R_by=0.05, R_bz=-0.82, R_pitch=30, L_pitch=30,
                    L_abd=-130 if wysoka else -100, R_abd=-120 if wysoka else -95, L_sw=-20, R_sw=-30, L_el=8, R_el=10, h_roll=10, stab=0.4)),
        (0.46, dict(pz=-0.62 if wysoka else -0.78, proll=78, px=0.22)),
        (0.56, dict(pz=-0.84, proll=86, px=0.24, L_bz=-0.85, R_bz=-0.78, R_bx=-0.05, R_by=-0.15, h_roll=0)),
        (0.62, dict(pz=-0.80)),
        (0.72, dict(pz=-0.85, R_by=-0.30, R_bx=0.05, L_abd=-110, R_abd=25, R_sw=-20, R_el=40)),
        (1.00, dict(pz=-0.85)),
    ]
    return pozy


def aut(styl):
    r = 0.16
    def rece(y, z, ex=1.0, ez=-0.4):
        return dict(L_ik=1, R_ik=1, L_hx=r, R_hx=-r, L_hy=y, R_hy=y, L_hz=z, R_hz=z, L_ex=ex, R_ex=-ex, L_ez=ez, R_ez=ez)
    return [
        (0.00, dict(L_gy=-0.36, L_gx=0.13, R_gy=0.12, R_gx=-0.13, R_pitch=28, **rece(-0.30, 1.25))),
        (0.18, dict(pz=-0.04, **rece(-0.15, 1.95, 1.0, 0.2))),
        (0.42, dict(pz=-0.08, ppitch=-8, s_pitch=-24, h_pitch=8, stab=0.7, **rece(0.18, 1.80, 1.0, 0.6))),
        (0.58, dict(pz=-0.05, ppitch=6, s_pitch=14, **rece(-0.40, 1.80, 1.0, 0.0))),
        (0.76, dict(pz=-0.03, ppitch=10, s_pitch=18, R_pitch=36, **rece(-0.60, 1.30, 1.0, -0.6))),
        (1.00, dict(pz=-0.015, ppitch=0, s_pitch=2, h_pitch=0, stab=1.0, L_ik=0, R_ik=0, R_pitch=20)),
    ]


def radosc_skok(styl):
    hop = 0.30 * styl.get('podskok', 1.0) ** 0.5
    t0, t1 = 0.35, 0.35 + 2 * math.sqrt(2 * hop / G) / 1.0
    def lot(u, w):
        if t0 < u < t1:
            tau = u - t0; vz = math.sqrt(2 * G * hop); z = -0.02 + vz * tau - G * tau * tau / 2; w['pz'] = z
            w['L_lift'] = w['R_lift'] = max(0.0, z + 0.04)
    return [
        (0.0, dict(pz=-0.02, R_abd=52)),
        (0.25, dict(pz=-0.22, ppitch=14, s_pitch=10, R_abd=40, R_sw=20, R_el=110, L_sw=30, L_el=40, h_pitch=-10)),
        (0.35, dict(pz=-0.02, ppitch=-4, s_pitch=-10, R_abd=-40, R_sw=-30, R_el=40, R_piesc=1, L_abd=-20, L_el=30, h_pitch=-25, L_pitch=35, R_pitch=35, stab=0.0)),
        (0.46, dict(R_abd=-125, R_sw=-10, R_el=15)),
        (t1 - 0.05, dict(L_pitch=10, R_pitch=10)),
        (t1, dict(pz=-0.02, L_pitch=0, R_pitch=0)),
        (min(0.95, t1 + 0.1), dict(pz=-0.18, ppitch=10, R_abd=-100, R_el=40)),
        (1.0, dict(pz=-0.02, ppitch=0, s_pitch=2, R_abd=52, R_sw=0, R_el=14, R_piesc=0, L_abd=52, L_sw=0, L_el=14, h_pitch=0, stab=1.0)),
    ], lot


def radosc_piesc(styl):
    b = dict(pz=-0.10, L_gx=0.20, R_gx=-0.20, ppitch=6, s_pitch=-12, h_pitch=-18, stab=0.3, R_piesc=1, L_piesc=1, L_abd=25, L_el=100, L_sw=-20)
    return [(0.0, dict(b, R_abd=30, R_sw=-40, R_el=120)), (0.3, dict(pz=-0.16, R_abd=40, R_sw=25, R_el=125, s_pitch=6, h_pitch=-4)),
            (0.5, dict(pz=-0.10, R_abd=-40, R_sw=-60, R_el=60, s_pitch=-14, h_pitch=-22)), (0.8, dict(pz=-0.16, R_abd=40, R_sw=25, R_el=125, s_pitch=6, h_pitch=-4)),
            (1.0, dict(pz=-0.10, R_abd=30, R_sw=-40, R_el=120, s_pitch=-12, h_pitch=-18))]


def radosc_kolana(styl):
    return [
        (0.00, dict(pz=-0.05, ppitch=10, L_gy=-0.30, R_gy=0.15, R_pitch=35, L_sw=30, R_sw=-30, L_el=60, R_el=60)),
        (0.20, dict(pz=-0.35, ppitch=-5, s_pitch=-5, L_pitch=0, R_gy=0.30, R_pitch=60, R_lift=0.05)),
        (0.36, dict(pz=-0.48, ppitch=-18, s_pitch=-26, h_pitch=-30, stab=0.0,
                    L_w=1, R_w=1, L_bx=0.14, R_bx=-0.14, L_by=0.50, R_by=0.50, L_bz=-0.42, R_bz=-0.42, L_pitch=80, R_pitch=80,
                    L_abd=-60, R_abd=-60, L_sw=-10, R_sw=-10, L_el=20, R_el=20, L_piesc=1, R_piesc=1)),
        (0.80, dict(pz=-0.50, s_pitch=-30, h_pitch=-34)),
        (1.00, dict(pz=-0.50, s_pitch=-28, h_pitch=-30)),
    ]


def radosc_samolot(nazwa, styl):
    c = lokomocja(nazwa, 'trucht', dict(styl, rece=0.0))
    stara = c.poza
    from szkielet import Q, X, Y, Z
    def poza(sz, t, dt):
        r = stara(sz, t, dt)
        fi = t / c.T
        for st, sg in (('l', 1), ('r', -1)):
            sz.reka_fk(st, -38, -8, 0, 8)
        przech = 14 * math.sin(2 * math.pi * fi)  # „przechył skrzydeł”
        sz.wzgledny('spine_02', Q((Y, przech * 0.6)))
        return r
    c.poza = poza; c.opis = 'cieszynka „samolot” (trucht, ręce rozłożone, przechył)'
    return c


def katalog(styl, nazwa_stylu):
    """Wszystkie klipy dla danego stylu: lista obiektów z .n, .klatki, .petla, .poza(), .przygotuj_wtorny()."""
    sfx = '' if nazwa_stylu == 'neutralny' else '@' + nazwa_stylu
    K = []
    K.append(lokomocja('chod' + sfx, 'chod', styl))
    K.append(lokomocja('trucht' + sfx, 'trucht', styl))
    K.append(lokomocja('sprint' + sfx, 'sprint', styl))
    zm = nazwa_stylu == 'zmeczony'  # zmęczenie: tylko chód/trucht/sprint/start/hamowanie
    if not zm: K.append(lokomocja('biegTylem' + sfx, 'biegTylem', styl))
    K.append(przyspieszenie('przyspieszenie' + sfx, styl))
    K.append(hamowanie('hamowanie' + sfx, styl))
    if not zm:
        K.append(krok_boczny('krokBocznyL' + sfx, styl, 1)); K.append(krok_boczny('krokBocznyP' + sfx, styl, -1))
        K.append(bieg_luk('sprintLukL' + sfx, styl, 1)); K.append(bieg_luk('sprintLukP' + sfx, styl, -1))
    if nazwa_stylu in ('neutralny', 'dynamiczny', 'oszczedny'):
        K.append(Akcja('strzal' + sfx, 28, strzal(styl), styl=styl, opis='strzał podbiciem: rozbieg, noga postawna obok piłki, zamach (biodro–kolano–kostka), uderzenie, wybrzmienie'))
        K.append(Akcja('podanie' + sfx, 22, podanie_wew(styl), styl=styl, opis='podanie wewnętrzną częścią stopy (rotacja zewnętrzna biodra)'))
        K.append(Akcja('podanieGorne' + sfx, 28, strzal(styl, 'gorne'), styl=styl, opis='podanie górne: odchylenie, kontakt pod piłką, wysokie wybrzmienie'))
        p, f = glowka(styl); K.append(Akcja('glowka' + sfx, 36, p, nadpisz=f, styl=styl, opis='główka z wyskoku: przysiad, wymach rąk, lot balistyczny, łuk i „cios” tułowiem'))
        K.append(Akcja('wslizg' + sfx, 36, wslizg(styl), styl=styl, slizg_dozwolony=True, opis='wślizg: obniżenie na lewe biodro, prawa noga wyprostowana, podparcie ręką, powstanie'))
        K.append(Akcja('aut' + sfx, 30, aut(styl), styl=styl, opis='wrzut z autu: obie stopy na murawie, piłka za głową, łuk pleców, bicz'))
    if nazwa_stylu == 'neutralny':
        K.append(Akcja('stoi', 90, stoi(styl), petla=True, styl=styl, opis='stanie: przenoszenie ciężaru, oddech; stopy płasko na murawie'))
        K.append(Akcja('bramkarzGotowy', 30, bramkarz_gotowy(styl), petla=True, styl=styl, opis='bramkarz: postawa gotowości (pętla)'))
        for wys, nn in ((False, 'paradaNiska'), (True, 'paradaWysoka')):
            p = parada(styl, wys); K.append(Akcja(nn + 'L', 30, p, styl=styl, opis='parada w lewo', slizg_dozwolony=True)); K.append(Akcja(nn + 'P', 30, lustro(p), styl=styl, opis='parada w prawo', slizg_dozwolony=True))
        p, f = radosc_skok(styl); K.append(Akcja('radoscSkok', 30, p, nadpisz=f, styl=styl, opis='cieszynka: wyskok z pięścią'))
        K.append(Akcja('radoscPiesc', 30, radosc_piesc(styl), petla=True, styl=styl, opis='cieszynka: „pompowanie” pięścią (pętla)'))
        K.append(Akcja('radoscKolana', 40, radosc_kolana(styl), styl=styl, slizg_dozwolony=True, opis='cieszynka: wślizg na kolanach, ręce w górę'))
        K.append(radosc_samolot('radoscSamolot', styl))
    for k in K:
        if not hasattr(k, 'v_proj'): k.v_proj = 0.0
        if k.n.startswith(('parada', 'radoscSkok')): k.prog_skoku = 70  # wyrzut rąk bramkarza ~1500°/s — realny
    return K
