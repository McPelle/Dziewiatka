# Dodatkowe metryki studia (uzupełniają scripts/silnik/ruch/metryki.py):
#  • przeprost łokcia: kąt zgięcia ze znakiem (oś zawiasu z pozy spoczynkowej) — ujemny = łokieć wygięty „na zewnątrz”;
#  • penetracja ciała: stawy (kolana, łokcie, dłonie, miednica, klatka, głowa) z promieniem ciała nie mogą wejść pod murawę
#    (ważne w upadkach, paradach, wślizgach, wstawaniu);
#  • zakres miednicy w pionie i największa prędkość dłoni/stopy (kontrola dynamiki: strzał ~15–20 m/s stopy, rzut ~12–15 m/s dłoni).
import math
from mathutils import Vector, Quaternion
from szkielet import PODLOGA

PROMIEN = {'calf_l': 0.05, 'calf_r': 0.05, 'lowerarm_l': 0.035, 'lowerarm_r': 0.035, 'hand_l': 0.02, 'hand_r': 0.02,
           'pelvis': 0.07, 'spine_03': 0.09, 'head': 0.09}


def analizuj(sz, k, klatki):
    plan = getattr(k, 'p', None)
    S = (lambda t: plan.S(t)) if plan is not None else (lambda t: Vector())
    lok_min = 999.0; pen = 0.0; pen_gdzie = ''; v_dlon = 0.0; v_stopa = 0.0; prev = None
    # oś zawiasu łokcia w spoczynku
    n0 = {}
    for st in 'lr':
        S0 = sz.rest['upperarm_' + st].translation; E0 = sz.rest['lowerarm_' + st].translation; W0 = sz.rest['hand_' + st].translation
        n0[st] = (E0 - S0).cross(W0 - E0)
    for i, (lok, loc) in enumerate(klatki):
        sz.lok = dict(lok); sz.lok.setdefault('Root', Quaternion()); sz.loc_m = loc; sz._M = None
        pts = {}
        for st in 'lr':
            Sh = sz.pozycja('upperarm_' + st); E = sz.pozycja('lowerarm_' + st); W = sz.pozycja('hand_' + st)
            u, c = E - Sh, W - E
            kat = math.degrees(u.angle(c)) if u.length > 1e-6 and c.length > 1e-6 else 0.0
            os_ = sz.delta('upperarm_' + st) @ n0[st]
            if u.cross(c).dot(os_) < 0 and kat > 3: kat = -kat
            lok_min = min(lok_min, kat)
            pts['hand_' + st] = sz.pozycja('hand_' + st, ogon=True); pts['toe_' + st] = sz.pozycja('ball_' + st, ogon=True)
        for n, r in PROMIEN.items():
            z = sz.pozycja(n, ogon=(n == 'head')).z - r - PODLOGA
            if z < pen: pen = z; pen_gdzie = f'{n}@{i}'
        off = S(i / 30.0)
        if prev is not None:
            for st in 'lr':
                v_dlon = max(v_dlon, ((pts['hand_' + st] + off) - prev['hand_' + st]).length * 30)
                v_stopa = max(v_stopa, ((pts['toe_' + st] + off) - prev['toe_' + st]).length * 30)
        prev = {n: p + off for n, p in pts.items()}
    return {'przeprost_lokcia_st': round(lok_min, 1), 'penetracja_ciala_cm': round(pen * 100, 1), 'penetracja_ciala_gdzie': pen_gdzie,
            'v_dloni_max_ms': round(v_dlon, 1), 'v_stopy_max_ms': round(v_stopa, 1)}
