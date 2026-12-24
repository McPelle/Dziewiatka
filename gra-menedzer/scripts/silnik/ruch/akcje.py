# Akcje meczowe z póz kluczowych: każda poza to zestaw parametrów biomechanicznych (miednica, kręgosłup, głowa, stopy na murawie
# albo względem ciała, ręce FK albo IK). Parametry interpolowane monotonicznym splajnem sześciennym (Fritsch–Carlson): między
# dwiema równymi wartościami nic nie „pływa” — postawiona stopa stoi (blokada stopy), a fazy zamachu/uderzenia nie przestrzeliwują.
# Każda akcja ma antycypację (zamach, przysiad), fazę główną i wybrzmienie/powrót do postawy (łatwe przenikanie do stoi/truchtu).
import math
from mathutils import Quaternion, Vector
from szkielet import X, Y, Z, Q, PODLOGA
from chod import Sprezyna, opusc_miednice, nad_murawa

G = 9.81
NEUTRAL = dict(px=0.0, py=0.0, pz=-0.012, pyaw=0.0, ppitch=0.0, proll=0.0, s_pitch=2.0, s_yaw=0.0, s_roll=0.0,
               h_pitch=0.0, h_yaw=0.0, h_roll=0.0, stab=1.0)
for _s, _x in (('L', 1), ('R', -1)):
    NEUTRAL.update({_s + '_gx': _x * 0.125, _s + '_gy': -0.13, _s + '_lift': 0.0, _s + '_pitch': 0.0, _s + '_yaw': _x * 6.0, _s + '_roll': 0.0,
                    _s + '_kp': _x * 4.0, _s + '_kpe': 0.0, _s + '_w': 0.0, _s + '_bx': _x * 0.1, _s + '_by': -0.05, _s + '_bz': -0.9,
                    _s + '_abd': 52.0, _s + '_sw': 0.0, _s + '_tw': 0.0, _s + '_el': 14.0, _s + '_ik': 0.0,
                    _s + '_hx': _x * 0.16, _s + '_hy': -0.3, _s + '_hz': 1.2, _s + '_ex': _x * 1.0, _s + '_ez': -0.5, _s + '_piesc': 0.0, _s + '_wskaz': 0.0})


def monotoniczny(klucze, t):
    """klucze: [(t, v)] posortowane. Interpolacja Fritscha–Carlsona (bez przestrzeleń, płasko między równymi wartościami)."""
    n = len(klucze)
    if n == 1 or t <= klucze[0][0]: return klucze[0][1]
    if t >= klucze[-1][0]: return klucze[-1][1]
    xs = [k[0] for k in klucze]; ys = [k[1] for k in klucze]
    d = [(ys[i + 1] - ys[i]) / max(1e-9, xs[i + 1] - xs[i]) for i in range(n - 1)]
    m = [d[0]] + [0.0 if d[i - 1] * d[i] <= 0 else (d[i - 1] + d[i]) / 2 for i in range(1, n - 1)] + [d[-1]]
    for i in range(n - 1):
        if d[i] == 0: m[i] = m[i + 1] = 0.0
        else:
            a, b = m[i] / d[i], m[i + 1] / d[i]; s = a * a + b * b
            if s > 9: tt = 3 / math.sqrt(s); m[i] = tt * a * d[i]; m[i + 1] = tt * b * d[i]
    for i in range(n - 1):
        if xs[i] <= t <= xs[i + 1]:
            h = xs[i + 1] - xs[i]; u = (t - xs[i]) / h
            h00 = 2 * u ** 3 - 3 * u ** 2 + 1; h10 = u ** 3 - 2 * u ** 2 + u; h01 = -2 * u ** 3 + 3 * u ** 2; h11 = u ** 3 - u ** 2
            return h00 * ys[i] + h10 * h * m[i] + h01 * ys[i + 1] + h11 * h * m[i + 1]


class Akcja:
    """Klip z póz kluczowych. pozy: [(t, {param: wartość})] — brakujące parametry zostają z poprzedniej pozy (albo NEUTRAL)."""
    def __init__(self, nazwa, klatki, pozy, petla=False, nadpisz=None, styl=None, opis='', slizg_dozwolony=False):
        self.slizg_dozwolony = slizg_dozwolony
        self.n, self.klatki, self.petla, self.nadpisz, self.s, self.opis = nazwa, klatki, petla, nadpisz, styl or {}, opis
        self.T = klatki / 30.0
        self.tory = {}
        biez = dict(NEUTRAL)
        if pozy[0][0] > 0: pozy = [(0.0, {})] + pozy
        for t, p in pozy:
            biez.update(p)
            for k, v in biez.items(): self.tory.setdefault(k, []).append((t, v))
        if petla:  # domknięcie pętli: koniec = początek
            for k, tor in self.tory.items():
                if tor[-1][0] < 1.0: tor.append((1.0, tor[0][1]))
        self.wtorny = None

    def wartosci(self, t):
        u = t / self.T
        w = {k: monotoniczny(tor, u) for k, tor in self.tory.items()}
        if self.nadpisz: self.nadpisz(u, w)
        return w

    def przygotuj_wtorny(self, sz, dt):
        self.wtorny = {'kl': Sprezyna(150, 14), 'gl': Sprezyna(220, 20), 'tul': Sprezyna(110, 12)}
        self._pz = None

    def poza(self, sz, t, dt):
        s = self.s; w = self.wartosci(t); sz.reset()
        rece = s.get('rece', 1.0); pochyl = s.get('pochylenieBieg', 1.0)
        # —— miednica
        qM = Q((Z, w['pyaw']), (X, w['ppitch'] * pochyl), (Y, w['proll']))
        sz.miednica(Vector((w['px'], w['py'], w['pz'])), qM)
        # ruch wtórny: przyspieszenie pionowe miednicy → ugięcie tułowia i „dociążenie” obojczyków/głowy
        wt = self.wtorny; az = 0.0
        if wt is not None:
            if self._pz is None: self._pz = [w['pz'], w['pz']]
            az = (w['pz'] - 2 * self._pz[1] + self._pz[0]) / max(1e-6, dt * dt); self._pz = [self._pz[1], w['pz']]
            fl = wt['tul'].krok(max(-25, min(25, -az * 0.25)), dt); kl = wt['kl'].krok(max(-15, min(15, -az * 0.15)), dt)
        else: fl = kl = 0.0
        sp, sy, sr = w['s_pitch'] * pochyl + fl * 0.3, w['s_yaw'], w['s_roll']
        for n_, f in (('spine_01', 0.35), ('spine_02', 0.35), ('spine_03', 0.3)):
            sz.wzgledny(n_, Q((Z, sy * f), (X, sp * f), (Y, sr * f)))
        # —— ręce: FK (konwencja klipów gry) albo IK dłoni (z blendem)
        for st, S_, sg in (('l', 'L', 1), ('r', 'R', -1)):
            sz.wzgledny('clavicle_' + st, Q((Y, sg * kl * 0.4)))
            ab = w[S_ + '_abd']; swg = w[S_ + '_sw'] * (1 + (rece - 1) * 0.6)
            sz.reka_fk(st, ab, swg, w[S_ + '_tw'], w[S_ + '_el'])
            if w[S_ + '_ik'] > 0.001:
                cel = Vector((w[S_ + '_hx'], w[S_ + '_hy'], w[S_ + '_hz']))
                if w[S_ + '_ik'] < 0.999:
                    obecna = sz.pozycja('hand_' + st); cel = obecna.lerp(cel, w[S_ + '_ik'])
                sz.reka(st, cel, Vector((w[S_ + '_ex'], 0.35, w[S_ + '_ez'])).normalized())
            if w[S_ + '_piesc'] > 0.01: piesc(sz, st, w[S_ + '_piesc'])
            elif w.get(S_ + '_wskaz', 0) > 0.01: piesc(sz, st, w[S_ + '_wskaz'], bez=('index',))  # palec wskazujący wyprostowany
        # —— nogi: punkt palców na murawie (blokada) albo względem miednicy; blend wagą _w
        cele = []
        for st, S_, sx in (('l', 'L', 1), ('r', 'R', -1)):
            Dyaw = Q((Z, w[S_ + '_yaw'])); D = Dyaw @ Q((X, w[S_ + '_pitch']), (Y, w[S_ + '_roll']))
            st_p = sz.stopa[st]
            Gp = Vector((w[S_ + '_gx'], w[S_ + '_gy'], PODLOGA))
            if w[S_ + '_pitch'] >= 0:
                A = Gp + D @ (st_p['kostka'] - st_p['palce']); Dp = Dyaw
            else:
                kotw = Gp + Dyaw @ (st_p['pieta'] - st_p['palce']); A = kotw + D @ (st_p['kostka'] - st_p['pieta']); Dp = D
            A.z += w[S_ + '_lift']
            if w[S_ + '_lift'] > 0.02: Dp = D  # stopa w powietrzu: palce razem ze stopą
            bw = w[S_ + '_w']
            if bw > 0.001:  # tryb „względem ciała” (leżenie, lot, wślizg)
                H = sz.pozycja('pelvis'); Rm = sz.delta('pelvis')
                Ab = H + Rm @ Vector((w[S_ + '_bx'], w[S_ + '_by'], w[S_ + '_bz']))
                A = A.lerp(Ab, bw); Db = Rm @ D
                D = D.slerp(Db, bw); Dp = Dp.slerp(Db, bw)
            biegun = sz.delta('pelvis') @ (Q((X, -w[S_ + '_kpe']), (Z, w[S_ + '_kp'])) @ Vector((0, -1, 0)))  # kpe: biegun kolana w górę (noga uniesiona w przód)
            A = nad_murawa(sz, st, A, D, Dp)
            cele.append((st, A, D, biegun, Dp))
        if all(w[S_ + '_w'] < 0.5 for S_ in 'LR'): opusc_miednice(sz, cele)
        brak = 0.0
        for c in cele: brak = max(brak, sz.noga(*c))
        # —— głowa: stabilizacja w świecie (stab) + własne pochylenie (patrzenie na piłkę)
        hq = Q((Z, w['h_yaw']), (X, w['h_pitch']), (Y, w['h_roll']))
        gl = wt['gl'].krok(max(-12, min(12, -az * 0.12)), dt) if wt is not None else 0.0
        if w['stab'] > 0.001:
            cel = hq; Dcur = sz.delta('head'); kor = cel @ Dcur.inverted()
            sz.swiatowy_delta('neck_01', Quaternion().slerp(kor, 0.5 * w['stab']) @ sz.delta('neck_01'))
            sz.swiatowy_delta('head', Q((X, gl * 0.3)) @ sz.delta('head').slerp(cel, w['stab']))
        else:
            sz.wzgledny('neck_01', Q((X, w['h_pitch'] * 0.5 + gl * 0.3), (Z, w['h_yaw'] * 0.5)))
            sz.wzgledny('head', Q((X, w['h_pitch'] * 0.5), (Z, w['h_yaw'] * 0.5), (Y, w['h_roll'])))
        return {'brak_zasiegu': brak}


def piesc(sz, st, k, bez=()):
    for pal in ('index', 'middle', 'ring', 'pinky'):
        if pal in bez: continue
        for i, kat in (('01', 70), ('02', 85), ('03', 55)):
            n = f'{pal}_{i}_{st}'
            if n in sz.lok: sz.ustaw(n, sz.lok[n] @ Quaternion(Vector((1, 0, 0)), math.radians(kat * k)))
    for i, kat in (('02', 25), ('03', 35)):
        n = f'thumb_{i}_{st}'
        if n in sz.lok: sz.ustaw(n, sz.lok[n] @ Quaternion(Vector((1, 0, 0)), math.radians(kat * k)))


def lustro(pozy):
    """Odbicie lustrzane póz (lewa ↔ prawa): zamiana stron i znaków osi bocznych."""
    out = []
    for t, p in pozy:
        q = {}
        for k, v in p.items():
            if k[:2] in ('L_', 'R_'):
                k2 = ('R_' if k[0] == 'L' else 'L_') + k[2:]
                if k[2:] in ('gx', 'yaw', 'roll', 'kp', 'bx', 'hx', 'ex'): v = -v
                q[k2] = v
            elif k in ('px', 'pyaw', 'proll', 's_yaw', 's_roll', 'h_yaw', 'h_roll'): q[k] = -v
            else: q[k] = v
        out.append((t, q))
    return out
