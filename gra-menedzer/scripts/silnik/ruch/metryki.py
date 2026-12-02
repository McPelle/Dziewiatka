# Metryki jakości klipu (liczone z FK, bez renderu) + cechy do dopasowania ruchu (motion matching).
#  • ślizg stopy: punkt stopy na murawie (pięta/palce/czubek ≤ 1,2 cm nad murawą) w dwóch kolejnych klatkach nie może się
#    przesuwać w świecie (klip w miejscu + przemieszczenie ciała z planu kroków; akcje — ciało w miejscu);
#  • penetracja murawy przez stopę; przeprost kolana (zgięcie ze znakiem względem osi bocznej miednicy);
#  • skoki: największy obrót kości między klatkami (°/klatkę) — wykrywa „przeskoki” i przekręcenia kwaternionów;
#  • zasięg IK: o ile kostka nie dosięgła celu (noga za krótka → stopa odrywa się / ślizga).
import math
from mathutils import Vector
from szkielet import PODLOGA

PROG_KONTAKT = 0.012
OPIS_CECH = ('Układ three.js postaci (x w lewo postaci, y w górę, z do przodu), metry i m/s. Na klatkę 18 liczb: '
             'kostka L (x,y,z), kostka P (x,y,z), prędkość kostki L (x,y,z), prędkość kostki P (x,y,z), wysokość miednicy, '
             'prędkość miednicy (x,y,z), kontakt L (0/1), kontakt P (0/1). Prędkości w świecie (z ruchem ciała).')


def do_three(v): return [round(v.x, 3), round(v.z, 3), round(-v.y, 3)]


def analizuj(sz, k, klatki, info, dt):
    plan = getattr(k, 'p', None)
    def S(t): return plan.S(t) if plan is not None else Vector()
    def V(t): return plan.v(t) if plan is not None else Vector()
    pkt = []; kolana = []; kost = []; mied = []
    for i, (lok, loc) in enumerate(klatki):
        sz.lok = {n: q for n, q in lok.items()}; sz.lok.setdefault('Root', sz.lok.get('Root', None) or __import__('mathutils').Quaternion())
        sz.loc_m = loc; sz._M = None
        t = i * dt; off = S(t)
        fr = {}
        for st in 'lr':
            fr[st] = {p: sz.punkt_stopy(st, p) + off for p in ('pieta', 'palce', 'czubek')}
            H = sz.pozycja('thigh_' + st); K = sz.pozycja('calf_' + st); A = sz.pozycja('foot_' + st)
            u, c = K - H, A - K
            kat = math.degrees(u.angle(c)) if u.length > 0 and c.length > 0 else 0.0
            lat = sz.delta('pelvis') @ Vector((1, 0, 0))
            if u.cross(c).dot(lat) < 0: kat = -kat
            kolana.append(kat)
            fr[st + '_A'] = A + off
        mied.append(sz.pozycja('pelvis') + off)
        pkt.append(fr)
    # ślizg i penetracja
    slizg_cm = 0.0; slizg_max = 0.0; pen = 0.0; pen_gdzie = ''; sl_gdzie = ''
    for i, fr in enumerate(pkt):
        for st in 'lr':
            for p, P in fr[st].items():
                if P.z - PODLOGA < pen: pen = P.z - PODLOGA; pen_gdzie = f'{st}:{p}@{i}'
                if i > 0:
                    P0 = pkt[i - 1][st][p]
                    if P.z - PODLOGA < PROG_KONTAKT and P0.z - PODLOGA < PROG_KONTAKT:
                        d = Vector((P.x - P0.x, P.y - P0.y)).length
                        if d / dt > slizg_max: slizg_max = d / dt; sl_gdzie = f'{st}:{p}@{i}'
                        if p != 'czubek': slizg_cm += d * 100 / 2  # pięta i palce (śr. z dwóch punktów)
    # skoki obrotów między klatkami
    skok = 0.0; skok_kosc = ''
    for i in range(1, len(klatki)):
        for n, q in klatki[i][0].items():
            q0 = klatki[i - 1][0][n]; d = abs(q.dot(q0)); d = min(1.0, d)
            a = math.degrees(2 * math.acos(d))
            if a > skok: skok, skok_kosc = a, n
    brak = max([x.get('brak_zasiegu', 0.0) for x in info] + [0.0])
    m = {'slizg_cm': round(slizg_cm, 2), 'slizg_max_ms': round(slizg_max, 3), 'penetracja_cm': round(pen * 100, 2),
         'kolano_min_st': round(min(kolana), 1), 'kolano_max_st': round(max(kolana), 1), 'skok_max_st': round(skok, 1), 'skok_kosc': skok_kosc,
         'zasieg_brak_cm': round(brak * 100, 2), 'gdzie': {'penetracja': pen_gdzie, 'slizg': sl_gdzie},
         'miednica_z_zakres_cm': round((max(p.z for p in mied) - min(p.z for p in mied)) * 100, 1)}
    pr = []
    if slizg_cm > 2.0 and not getattr(k, 'slizg_dozwolony', False): pr.append('ŚLIZG')
    if pen < -0.012: pr.append('PENETRACJA')
    if min(kolana) < -1.0: pr.append('PRZEPROST')
    if skok > getattr(k, 'prog_skoku', 50): pr.append('SKOK')  # akcje eksplozywne (parady) mają wyższy próg
    if brak > 0.015: pr.append('ZASIĘG')
    m['problemy'] = pr
    # cechy do dopasowania ruchu
    rows = []
    n = len(pkt)
    for i in range(n):
        a, b = max(0, i - 1), min(n - 1, i + 1)
        h = (b - a) * dt or dt
        row = []
        for st in 'lr': row += do_three(pkt[i][st + '_A'] - mied[i] * 0 - S(i * dt))  # względem korzenia postaci
        for st in 'lr': row += do_three((pkt[b][st + '_A'] - pkt[a][st + '_A']) / h)
        row += [round(mied[i].z + 1.03, 3)] + do_three((mied[b] - mied[a]) / h)
        for st in 'lr': row.append(1 if min(P.z for P in pkt[i][st].values()) - PODLOGA < PROG_KONTAKT else 0)
        rows.append(row)
    return m, rows
