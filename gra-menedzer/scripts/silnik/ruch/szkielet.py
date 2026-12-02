# Szkielet „game_engine” (MPFB) w przestrzeni armatury Blendera: FK liczone ręcznie (bez depsgrafu) i analityczne IK nóg/rąk.
# Konwencje jak w klipach gry (anim.py / nowe_mecz.py): przód postaci = −Y, góra = +Z, lewa strona postaci = +X.
# Poza = słownik kość → kwaternion lokalny (pose basis) + przesunięcie miednicy (w osiach armatury).
import math
from mathutils import Matrix, Quaternion, Vector

X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
PODLOGA = -0.008  # najniższy punkt podeszwy modelu w pozie spoczynkowej (siatka) — poziom murawy


def Q(*obroty):
    """Lista (oś, stopnie) w osiach armatury → kwaternion (składane od lewej: pierwszy obrót wykonany pierwszy)."""
    q = Quaternion()
    for os_, deg in obroty:
        q = Quaternion(os_, math.radians(deg)) @ q
    return q


class Szkielet:
    def __init__(self, arm):
        self.arm = arm
        self.B = arm.data.bones
        self.kolejnosc = [b.name for b in self.B]  # rodzic przed dziećmi
        self.rest = {b.name: b.matrix_local.copy() for b in self.B}
        self.restR = {n: m.to_quaternion() for n, m in self.rest.items()}
        self.rodzic = {b.name: (b.parent.name if b.parent else None) for b in self.B}
        self.wzgl = {n: (self.rest[p].inverted() @ self.rest[n] if p else self.rest[n]) for n, p in self.rodzic.items()}
        self.dl = {b.name: b.length for b in self.B}
        # punkty stopy (spoczynek): kostka, pięta, staw palców, czubek — na poziomie murawy
        self.stopa = {}
        for st in 'lr':
            A = self.rest['foot_' + st].translation.copy(); Bl = self.rest['ball_' + st].translation.copy()
            self.stopa[st] = {'kostka': A, 'pieta': Vector((A.x, 0.055, PODLOGA)), 'palce': Vector((Bl.x, Bl.y, PODLOGA)),
                              'czubek': Vector((Bl.x, -0.226, PODLOGA))}
        # spoczynkowa oś zgięcia kolana (z prawie prostej nogi w pozie A)
        self.n0 = {}
        for st in 'lr':
            H = self.rest['thigh_' + st].translation; K = self.rest['calf_' + st].translation; A = self.rest['foot_' + st].translation
            self.n0[st] = (K - H).cross(A - K).normalized()
        self.reset()

    def reset(self):
        self.lok = {n: Quaternion() for n in self.kolejnosc}
        self.loc_m = Vector()  # przesunięcie miednicy w osiach armatury
        self._M = None

    # —— FK
    def fk(self):
        if self._M is not None: return self._M
        M = {}
        lp = self.restR['pelvis'].to_matrix().inverted() @ self.loc_m
        for n in self.kolejnosc:
            L = self.lok[n].to_matrix().to_4x4()
            if n == 'pelvis': L = Matrix.Translation(lp) @ L
            p = self.rodzic[n]
            M[n] = (M[p] @ self.wzgl[n] if p else self.rest[n]) @ L
        self._M = M; return M

    def ustaw(self, n, q):
        self.lok[n] = q; self._M = None

    def pozycja(self, n, ogon=False):
        M = self.fk()[n]
        return M @ Vector((0, self.dl[n], 0)) if ogon else M.translation.copy()

    def obrotS(self, n):
        return self.fk()[n].to_quaternion()

    def delta(self, n):
        """Obrót kości w świecie względem spoczynku (D: W = D @ R_rest)."""
        return self.obrotS(n) @ self.restR[n].inverted()

    # —— ustawianie
    def wzgledny(self, n, q):
        """Obrót „w osiach armatury” względem rodzica (konwencja klipów gry: lok = R⁻¹ q R)."""
        R = self.restR[n]; self.ustaw(n, R.inverted() @ q @ R)

    def swiatowy(self, n, W):
        """Ustaw kość tak, by jej obrót w świecie był W (kwaternion przestrzeni armatury, z pozą spoczynkową)."""
        p = self.rodzic[n]
        Wp = self.fk()[p].to_quaternion() if p else Quaternion()
        rel = self.wzgl[n].to_quaternion()
        self.ustaw(n, (Wp @ rel).inverted() @ W)

    def swiatowy_delta(self, n, D):
        self.swiatowy(n, D @ self.restR[n])

    def miednica(self, poz, q):
        """poz: przesunięcie miednicy (świat), q: obrót miednicy w świecie (delta)."""
        self.loc_m = Vector(poz); self._M = None
        self.swiatowy_delta('pelvis', q)

    # —— IK nogi: kostka w punkcie A, obrót stopy w świecie D, kolano w stronę bieguna
    def noga(self, st, A, D_stopy, biegun, D_palcow=None):
        H = self.pozycja('thigh_' + st)
        a, b = self.dl['thigh_' + st], self.dl['calf_' + st]
        d = A - H; Lr = d.length; dh = d.normalized()
        L = min(max(Lr, abs(a - b) + 1e-3), (a + b) * 0.998)
        ca = (a * a + L * L - b * b) / (2 * a * L); sa = math.sqrt(max(0.0, 1 - ca * ca))
        p = biegun - dh * biegun.dot(dh)
        if p.length < 1e-6: p = Vector((0, -1, 0)) - dh * (-dh.y)
        p.normalize()
        K = H + dh * (a * ca) + p * (a * sa); A2 = H + dh * L
        n = (K - H).cross(A2 - K).normalized()
        Hr, Kr, Ar = (self.rest[x + st].translation for x in ('thigh_', 'calf_', 'foot_'))
        for kosc, (u, u0) in (('thigh_' + st, (K - H, Kr - Hr)), ('calf_' + st, (A2 - K, Ar - Kr))):
            F = rama(u, n); F0 = rama(u0, self.n0[st])
            self.swiatowy_delta(kosc, (F @ F0.transposed()).to_quaternion())
        self.swiatowy_delta('foot_' + st, D_stopy)
        self.swiatowy_delta('ball_' + st, D_palcow if D_palcow is not None else D_stopy)
        return Lr - L  # >0: kostka nie sięga celu (noga za krótka)

    # —— IK ręki (dłoń w punkcie W, łokieć w stronę bieguna)
    def reka(self, st, W, biegun):
        S = self.pozycja('upperarm_' + st)
        a, b = self.dl['upperarm_' + st], self.dl['lowerarm_' + st]
        d = W - S; L = min(max(d.length, abs(a - b) + 1e-3), (a + b) * 0.995); dh = d.normalized()
        ca = (a * a + L * L - b * b) / (2 * a * L); sa = math.sqrt(max(0.0, 1 - ca * ca))
        p = biegun - dh * biegun.dot(dh); p.normalize()
        E = S + dh * a * ca + p * a * sa
        self.celuj('upperarm_' + st, E - S)
        E2 = self.pozycja('lowerarm_' + st)
        self.celuj('lowerarm_' + st, (S + dh * L) - E2)

    def reka_fk(self, st, abd, sw, tw, el):
        """Ręka z kątów anatomicznych w układzie klatki piersiowej (spine_03): abd — konwencja klipów gry (52 = wzdłuż ciała,
        0 = poza A, −40 = poziomo w bok, −130 = w górę), sw — wymach w płaszczyźnie strzałkowej (+ do tyłu), tw — obrót poziomy,
        el — zgięcie łokcia (0–150°) wokół osi zawiasu prostopadłej do ramienia (przedramię zawsze do przodu/środka, nigdy na zewnątrz)."""
        sg = 1 if st == 'l' else -1
        Dc = self.delta('spine_03')
        fi = math.radians(52 - abd)
        d0 = Vector((sg * math.sin(fi), 0, -math.cos(fi)))
        du = Dc @ (Q((X, sw), (Z, sg * tw)) @ d0)
        f = Dc @ Vector((0, -1, 0)); lat = Dc @ Vector((-1, 0, 0))
        h = (du.cross(f) + lat * 0.3).normalized()
        el = max(0.0, min(150.0, el))
        df = Quaternion(h, math.radians(el)) @ du
        self.celuj('upperarm_' + st, du, baza=Dc @ Vector((sg, 0, 0)))  # skręt liczony od poziomu (bez przeskoku przy rękach w górze)
        self.celuj('lowerarm_' + st, df)

    def celuj(self, n, kier, baza=None):
        """Minimalny obrót kości tak, by jej oś (głowa→ogon) wskazywała kierunek `kier` (świat). `baza`: kierunek pośredni
        (np. ręka poziomo w bok) — obrót składany z dwóch krótkich łuków, żeby skręt nie przeskakiwał przy kątach ~180°."""
        self.ustaw(n, Quaternion()); R = self.obrotS(n)
        cur = R @ Vector((0, 1, 0))
        if baza is not None:
            q1 = cur.rotation_difference(baza.normalized()); q = baza.normalized().rotation_difference(kier.normalized()) @ q1
        else:
            q = cur.rotation_difference(kier.normalized())
        self.ustaw(n, R.inverted() @ q @ R)

    def punkt_stopy(self, st, nazwa):
        """Punkt stopy (pięta/palce/czubek) w świecie przy bieżącej pozie."""
        P0 = self.stopa[st][nazwa]
        kosc = 'ball_' + st if nazwa == 'czubek' else 'foot_' + st
        M = self.fk()[kosc]; R0 = self.rest[kosc]
        return M @ (R0.inverted() @ P0)


def rama(u, n):
    e1 = u.normalized(); e2 = (n - e1 * n.dot(e1)).normalized(); e3 = e1.cross(e2)
    return Matrix((e1, e2, e3)).transposed()
