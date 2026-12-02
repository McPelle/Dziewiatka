# Silnik chodu/biegu sterowany środkiem masy i planem kroków (bez gotowych klipów, bez mocapu).
#  • plan kroków: dla każdej nogi przedziały podporu [t_on, t_off] i punkt podparcia (staw palców) na murawie;
#    w klipie „w miejscu” podparta stopa przesuwa się do tyłu dokładnie z prędkością projektową → w grze (timeScale = v / v_proj)
#    stopa stoi w miejscu względem murawy (brak ślizgania — warunek sprawdzany w metrykach).
#  • środek masy: w biegu model sprężyna–masa (lot balistyczny z = z0 + v t − g t²/2, w podporze ugięcie dobrane tak,
#    by prędkość pionowa była ciągła — siła reakcji podłoża największa w połowie podporu); w chodzie odwrócone wahadło
#    (najwyżej w połowie podporu). Pochylenie tułowia = styl + atan(a/g) (pochylenie w przyspieszenie, odchylenie przy hamowaniu).
#  • stopa: lądowanie na pięcie (chód), śródstopiu (trucht) albo palcach (sprint), przetoczenie przez staw palców
#    (palce zostają płasko na murawie, pięta się odrywa), wymach nogi krzywą Hermite’a ze styczną = prędkość murawy
#    („pawback” — stopa przy lądowaniu cofa się względem ciała), prześwit palców, zgięcie kolana z IK (biegun do przodu).
#  • ręce w przeciwfazie do nóg z opóźnieniem, łokcie zgięte wg tempa; barki skręcone przeciwnie do miednicy;
#    głowa stabilizowana w świecie (wzrok poziomo), ruch wtórny (tłumiona sprężyna) dla tułowia, obojczyków i głowy.
import math
from mathutils import Quaternion, Vector
from szkielet import X, Y, Z, Q, PODLOGA

G = 9.81


def herm(p0, m0, p1, m1, u):
    u2, u3 = u * u, u * u * u
    return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1


def gladko(x):
    x = min(1.0, max(0.0, x)); return x * x * x * (x * (6 * x - 15) + 10)


def lin(a, b, u): return a + (b - a) * u


def krzywa(punkty, u):
    """Gładka (Catmull–Rom) krzywa przez punkty [(u, wartość)] — profil kąta stopy itp."""
    if u <= punkty[0][0]: return punkty[0][1]
    for i in range(len(punkty) - 1):
        (u0, a), (u1, b) = punkty[i], punkty[i + 1]
        if u <= u1:
            s = (u - u0) / max(1e-9, u1 - u0)
            pa = punkty[i - 1][1] if i > 0 else a; pb = punkty[i + 2][1] if i + 2 < len(punkty) else b
            m0 = (b - pa) * 0.5; m1 = (pb - a) * 0.5
            return herm(a, m0, b, m1, s)
    return punkty[-1][1]


# Rodzaje chodu: parametry biomechaniczne (zakresy z literatury biomechaniki biegu; skalowane stylem DNA)
RODZAJE = {
    #           v     kad(kroki/min) duty  dz0    lean  rece  lokiec  wys_wymach  szer  stopa_lad  bias   yaw  przech  kolce
    'chod':    dict(v=1.45, kad=112, duty=0.61, dz0=-0.012, lean=3, rece=18, lokiec=22, wymach=0.10, szer=0.085, lad=-16, bias=-0.03, yaw=5, obl=4, palce=38, typ='chod'),
    'trucht':  dict(v=3.2, kad=168, duty=0.38, dz0=-0.045, lean=7, rece=30, lokiec=78, wymach=0.22, szer=0.06, lad=-5, bias=-0.02, yaw=6, obl=4, palce=34, typ='bieg'),
    'sprint':  dict(v=6.5, kad=200, duty=0.27, dz0=-0.06, lean=13, rece=55, lokiec=88, wymach=0.46, szer=0.05, lad=10, bias=0.05, yaw=8, obl=3, palce=45, typ='bieg'),
    'biegTylem': dict(styczna=0.35, v=2.6, kad=176, duty=0.36, dz0=-0.07, lean=12, rece=16, lokiec=70, wymach=0.16, szer=0.09, lad=8, bias=0.0, yaw=4, obl=3, palce=26, typ='bieg', wstecz=True),
}


class Plan:
    """Plan kroków w czasie [0, T): kontakty nóg + przemieszczenie murawy S(t) w klipie (w miejscu: murawa jedzie do tyłu)."""
    def __init__(self, T, kontakty, predkosc, petla):
        self.T = T; self.k = kontakty; self.v = predkosc; self.petla = petla  # predkosc(t) → Vector (prędkość ciała, świat)
        n = 400; self._S = [Vector()]
        for i in range(n):
            t0 = T * i / n; t1 = T * (i + 1) / n
            self._S.append(self._S[-1] + (self.v(t0) + self.v(t1)) * 0.5 * (t1 - t0))
        self._n = n

    def S(self, t):
        """Przemieszczenie ciała od t=0 (dla pętli: rozwinięte okresowo; bez pętli: poza [0,T] ekstrapolacja liniowa)."""
        if not self.petla:
            if t < 0: return self.v(0.0) * t
            if t > self.T: return self._S[-1] + self.v(self.T) * (t - self.T)
        cykle = math.floor(t / self.T); tt = t - cykle * self.T
        f = tt / self.T * self._n; i = min(self._n - 1, int(f)); u = f - i
        return self._S[-1] * cykle + self._S[i].lerp(self._S[i + 1], u)

    def kontakty(self, st):
        """Kontakty nogi (dla pętli powielone na sąsiednie okresy)."""
        ks = [k for k in self.k if k['st'] == st]
        if not self.petla: return ks
        out = []
        for c in (-1, 0, 1):
            for k in ks:
                d = dict(k); d['on'] += c * self.T; d['off'] += c * self.T
                d['G'] = k['G'] + Vector()  # punkt w układzie ciała w chwili lądowania
                out.append(d)
        return sorted(out, key=lambda d: d['on'])

    def stopa(self, st, t):
        """(stan, punkt palców w układzie klipu, u-faza, kontakt_przed, kontakt_po)."""
        ks = self.kontakty(st)
        for k in ks:
            if k['on'] <= t <= k['off']:
                G = k['G'] - (self.S(t) - self.S(k['on']))  # murawa przesuwa się do tyłu względem ciała
                return 'podpor', G, (t - k['on']) / (k['off'] - k['on']), k, None
        poprz = [k for k in ks if k['off'] < t]; nast = [k for k in ks if k['on'] > t]
        if not poprz or not nast:
            k = (poprz or nast)[-1 if poprz else 0]
            G = k['G'] - (self.S(t) - self.S(k['on'])) if poprz else k['G']
            if poprz: G = k['G'] - (self.S(k['off']) - self.S(k['on']))
            return 'stoi', G, 0.0, k, None
        a, b = poprz[-1], nast[0]
        Ga = a['G'] - (self.S(a['off']) - self.S(a['on'])); Gb = b['G']
        dt = b['on'] - a['off']; u = (t - a['off']) / dt
        # względem ciała: start i cel się przesuwają — styczne = prędkość murawy (−v ciała) w chwilach oderwania i lądowania
        m0 = -self.v(a['off']) * dt * a.get('styczna', 1.0); m1 = -self.v(b['on']) * dt * b.get('pawback', 0.85) * b.get('styczna', 1.0)
        P = Vector([herm(Ga[i], m0[i], Gb[i], m1[i], u) for i in range(3)])
        return 'wymach', P, u, a, b


def plan_cykliczny(R, styl, kier=Vector((0, -1, 0)), boczny=False):
    """Plan zapętlonego biegu/chodu: kadencja i długość kroku z prędkości i stylu (krok, kadencja)."""
    v = R['v']
    kad = R['kad'] * styl['kadencja'] / styl['krok']  # dłuższy krok → mniej kroków przy tej samej prędkości
    T_cyklu = 120.0 / kad  # dwa kroki
    klatki = max(12, round(T_cyklu * 30)); T = klatki / 30.0
    duty = R['duty'] * styl.get('duty', 1.0)
    tc = duty * T
    vel = kier * v
    dst = v * tc  # długość odcinka podporu
    kont = []
    for st, f0 in (('l', 0.0), ('r', 0.5)):
        sx = 1 if st == 'l' else -1
        if boczny:
            # krok dostawny w bok (kier = ±X): noga prowadząca szeroko, druga dostawiana
            prow = (st == 'l') == (kier.x > 0)
            x = (0.24 if prow else -0.02) * (1 if kier.x > 0 else -1) - kier.x * dst * 0.5
            G = Vector((x + sx * 0.0, -0.13, PODLOGA))
        else:
            wst = -1 if R.get('wstecz') else 1
            G = Vector((sx * (R['szer'] * styl.get('szer', 1.0) + 0.004), -0.14 - wst * dst * 0.5 + R['bias'] * wst, PODLOGA))
        kont.append({'st': st, 'on': f0 * T, 'off': f0 * T + tc, 'G': G, 'pawback': 0.85, 'styczna': R.get('styczna', 1.0)})
    return Plan(T, kont, lambda t: vel, True), klatki, T, tc


def nad_murawa(sz, st, A, D, Dp):
    """Ograniczenie kontaktu: żaden punkt stopy (pięta, staw palców, czubek) nie wchodzi pod murawę — kostka podnoszona."""
    p = sz.stopa[st]
    pieta = A + D @ (p['pieta'] - p['kostka']); palce = A + D @ (p['palce'] - p['kostka']); czubek = palce + Dp @ (p['czubek'] - p['palce'])
    m = min(pieta.z, palce.z, czubek.z)
    if m < PODLOGA: A = A + Vector((0, 0, PODLOGA - m))
    return A


ZAPAS = 0.993  # noga nigdy całkiem prosta (kolano min. ~13°: bez przeprostu i „strzelania” kolana)


def opusc_miednice(sz, cele):
    """Gdy kostka jest poza zasięgiem nogi (np. przy odbiciu), miednica opada dokładnie tyle, ile trzeba — zamiast odrywać stopę."""
    spad = 0.0
    for st, A, *_ in cele:
        H = sz.pozycja('thigh_' + st); Lm = (sz.dl['thigh_' + st] + sz.dl['calf_' + st]) * ZAPAS
        d = A - H
        if d.length > Lm:
            disc = d.z * d.z - (d.length_squared - Lm * Lm)
            if disc >= 0: spad = max(spad, -d.z - math.sqrt(disc))
    if spad > 0:
        sz.loc_m = sz.loc_m - Vector((0, 0, spad)); sz._M = None
    return spad


class Sprezyna:
    """Tłumiony oscylator (ruch wtórny): x'' = k (cel − x) − c x'. Dla pętli symulowany kilka okresów do ustalenia."""
    def __init__(self, k=120.0, c=14.0):
        self.k, self.c, self.x, self.v = k, c, 0.0, 0.0

    def krok(self, cel, dt):
        for _ in range(4):
            h = dt / 4; a = self.k * (cel - self.x) - self.c * self.v; self.v += a * h; self.x += self.v * h
        return self.x


class Chod:
    def __init__(self, nazwa, R, styl, plan, klatki, T, tc, petla=True, luk=0.0, akcel=None, boczny=None, kier_y=-1):
        self.n, self.R, self.s, self.p = nazwa, R, styl, plan
        self.klatki, self.T, self.tc, self.petla, self.luk, self.akcel, self.boczny = klatki, T, tc, petla, luk, akcel, boczny
        self.wtorny = None
        self.kier_y = kier_y

    # —— środek masy (pionowo): sprężyna–masa (bieg) lub odwrócone wahadło (chód)
    def com_z(self, t):
        R, s = self.R, self.s
        dz0 = R['dz0'] * s.get('ugiecie', 1.0)
        if R['typ'] == 'chod':
            Ts = self.T / 2; fi = (t % Ts) / Ts  # 0 = lądowanie pięty, 0,5 = połowa pojedynczego podporu
            amp = 0.022 * s['podskok']
            return dz0 + amp * (0.5 - 0.5 * math.cos(2 * math.pi * (fi - 0.12 if fi > 0.12 else fi + 0.88))) - amp * 0.5
        # bieg: jaki odcinek (podpór którejś nogi czy lot)
        ks = [k for st in 'lr' for k in self.p.kontakty(st)]
        if sum(1 for k in ks if k['on'] <= t <= k['off']) >= 2: return dz0  # podwójny podpór (start, zatrzymanie)
        for k in ks:
            if k['on'] <= t <= k['off']:
                tc = k['off'] - k['on']
                nast = min((kk['on'] for kk in ks if kk['on'] > k['off'] - 1e-9 and kk is not k), default=k['off'] + 0.1)
                poprz = max((kk['off'] for kk in ks if kk['off'] < k['on'] + 1e-9 and kk is not k), default=k['on'] - 0.1)
                tf_po = max(0.0, nast - k['off']); tf_przed = max(0.0, k['on'] - poprz)
                v_lad = G * tf_przed / 2 * s['podskok']; v_odb = G * tf_po / 2 * s['podskok']
                u = (t - k['on']) / tc
                return dz0 + herm(0.0, -v_lad * tc, 0.0, v_odb * tc, u) * 1.0 - 0.012 * s.get('ugiecie', 1.0) * math.sin(math.pi * u)
        # lot
        offs = [k['off'] for k in ks if k['off'] <= t]; ons = [k['on'] for k in ks if k['on'] >= t]
        if not offs or not ons: return dz0
        t0, t1 = max(offs), min(ons); tf = t1 - t0; vz = G * tf / 2 * s['podskok']; tau = t - t0
        return dz0 + vz * tau - G * tau * tau / 2 * s['podskok']

    def poza(self, sz, t, dt):
        R, s, p = self.R, self.s, self.p
        sz.reset()
        T = self.T
        v = p.v(t); vabs = v.length
        acc = (p.v(min(T, t + 0.02)) - p.v(max(0, t - 0.02))) / 0.04 if not self.petla else Vector()
        # faza lewej nogi (0 = lądowanie) dla ruchu miednicy i rąk
        fi = (t % T) / T
        c2 = math.cos(2 * math.pi * fi)
        # —— miednica: wysokość z modelu ŚM, kołysanie boczne, przód-tył (hamowanie w 1. połowie podporu)
        z = self.com_z(t)
        boczne = (0.026 if R['typ'] == 'chod' else 0.012) * s['biodra'] * math.sin(2 * math.pi * (fi + 0.08))
        przod = 0.0
        if R['typ'] == 'bieg':
            for st in 'lr':
                stan, Gp, u, *_ = p.stopa(st, t)
                if stan == 'podpor': przod += 0.012 * (1 - math.cos(2 * math.pi * u)) * 0.5 * self.kier_y * -1
        lean_acc = math.degrees(math.atan2(acc.dot(Vector((0, -1, 0))), G)) if acc.length > 1e-3 else 0.0
        lean = R['lean'] * s['pochylenieBieg'] * s.get('lean', 1.0) + lean_acc * 0.85
        if R.get('wstecz'): lean = R['lean'] * s['pochylenieBieg']
        yaw = -R['yaw'] * s['biodra'] * c2  # lewe biodro do przodu przy lądowaniu lewej
        obl = R['obl'] * s['biodra'] * math.sin(2 * math.pi * fi) * (-1)
        luk = self.luk
        pozM = Vector((boczne, przod, z))
        if luk:  # bieg po łuku: całe ciało pochylone do środka zakrętu (obrót wokół linii stóp)
            h = 0.95; pozM += Vector((-math.sin(math.radians(luk)) * h * 0.85, 0, -(1 - math.cos(math.radians(luk))) * h))
        if self.boczny: pozM.z += -0.06
        qM = Q((Z, yaw), (X, lean * 0.4), (Y, obl - luk))
        sz.miednica(pozM, qM)
        # —— kręgosłup: przeciwskręt barków, reszta pochylenia, ruch wtórny (sprężyny) od przyspieszeń miednicy
        w = self.wtorny
        sk = -yaw * (1.0 + 0.6 * s['barki'])
        lat = w['lat'].krok(-boczne * 220, dt) if w else 0.0
        fl = w['fl'].krok((z - R['dz0']) * -180, dt) if w else 0.0
        sz.wzgledny('spine_01', Q((Z, sk * 0.3), (X, lean * 0.25 + fl * 0.3), (Y, -obl * 0.5 + lat * 0.4 + luk * 0.25)))
        sz.wzgledny('spine_02', Q((Z, sk * 0.35), (X, lean * 0.2 + fl * 0.3), (Y, -obl * 0.3 + lat * 0.4 + luk * 0.1)))
        sz.wzgledny('spine_03', Q((Z, sk * 0.35), (X, lean * 0.15 + fl * 0.4), (Y, lat * 0.2)))
        # —— ręce: przeciwfaza do nóg z opóźnieniem ~6% cyklu; łokcie bardziej zgięte z przodu
        fa = fi - 0.06
        amp = R['rece'] * s['rece']
        for st, sg in (('l', 1), ('r', -1)):
            ph = math.cos(2 * math.pi * (fa + (0.0 if st == 'l' else 0.5)))  # lewa noga z przodu przy ph=1 → lewa ręka z tyłu
            sw = amp * ph + amp * 0.12  # X dodatni = ręka do tyłu
            przed = max(0.0, -ph)
            lok = R['lokiec'] * s.get('lokiec', 1.0) + 18 * przed * (R['lokiec'] / 80)
            odw = (6 + 8 * przed) if R['typ'] == 'bieg' else 3  # lekko w poprzek ciała z przodu
            if self.boczny: sw, lok, odw = 8 * ph - 10, 45, -60  # ręce lekko na boki (równowaga)
            ob = w['obl' + st].krok(-fl * 0.4 + ph * 3, dt) if w else 0.0
            sz.wzgledny('clavicle_' + st, Q((Y, sg * ob * 0.6)))
            sz.reka_fk(st, 52 - odw * 0.25, sw, odw, lok)
        # —— nogi: plan kroków → punkt palców / pięty → kostka; IK z biegunem kolana do przodu (z odchyleniem stopy)
        brak = 0.0; cele = []
        for st in 'lr':
            sx = 1 if st == 'l' else -1
            stan, Gp, u, ka, kb = p.stopa(st, t)
            toe = (R.get('toe', 6 if R['typ'] == 'chod' else 4)) * sx
            if stan == 'podpor' and ka.get('prof'):
                kat = krzywa(ka['prof'], u); wys = 0.0
            elif stan == 'podpor':
                if R['typ'] == 'chod': prof = [(0, R['lad']), (0.14, 0), (0.55, 0), (1.0, R['palce'])]
                elif R['lad'] > 0: prof = [(0, R['lad']), (0.35, R['lad'] * 0.5), (0.6, R['lad'] * 0.9), (1.0, R['palce'])]
                else: prof = [(0, R['lad']), (0.12, 0), (0.42, 0), (1.0, R['palce'])]
                kat = krzywa(prof, u)
                wys = 0.0
            elif stan == 'wymach':
                kat = krzywa([(0, R['palce']), (0.35, R['palce'] * 0.55 if R['typ'] == 'bieg' else 5), (0.75, -12 if R['typ'] == 'chod' else -4), (1.0, R['lad'])], u)
                H = R['wymach'] * s.get('wymach', 1.0)
                if ka is not None and kb is not None: H *= min(1.0, (kb['on'] - ka['off']) / 0.36) ** 1.5  # krótki wymach — niżej
                wys = H * math.sin(math.pi * min(1.0, u ** 0.8))
                if R['typ'] == 'chod': wys = H * math.sin(math.pi * u) ** 0.8
            else:
                kat, wys = 0.0, 0.0
            Dyaw = Q((Z, toe))
            Dst = Q((X, kat)); D = Dyaw @ Dst
            st_p = sz.stopa[st]
            if kat >= 0:  # oparcie na stawie palców (pięta w górę) — palce płasko
                kotw = Gp
                A = kotw + D @ (st_p['kostka'] - st_p['palce'])
                Dp = Dyaw if stan != 'wymach' else D
            else:  # oparcie na pięcie (palce w górę)
                kotw = Gp + Dyaw @ (st_p['pieta'] - st_p['palce'])
                A = kotw + D @ (st_p['kostka'] - st_p['pieta'])
                Dp = D
            A.z += wys
            if stan == 'wymach': Dp = Q((X, kat * gladko(min(1.0, u / 0.3)))) if kat > 0 and u < 0.3 else Dp  # palce odrywają się płynnie
            if stan == 'wymach' and self.boczny is None and R['typ'] == 'bieg':
                A.y += 0.10 * math.sin(math.pi * u) * (s.get('wymach', 1.0)) * (1 if not R.get('wstecz') else -1)  # pięta pod pośladek (z tyłu)
            biegun = Q((Z, toe * 0.8 + yaw)) @ Vector((0, -1, 0.0))
            if stan == 'wymach': Dp = Dyaw @ Dp if kat > 0 and u < 0.3 else Dp
            A = nad_murawa(sz, st, A, D, Dp)
            cele.append((st, A, D, biegun, Dp))
        opusc_miednice(sz, cele)
        for st, A, D, biegun, Dp in cele: brak = max(brak, sz.noga(st, A, D, biegun, Dp))
        # —— głowa: stabilizacja w świecie (wzrok poziomo, lekko w dół w biegu), szyja przejmuje połowę korekty
        cel = Q((X, 4 + (6 if R.get('wstecz') else 0) + s.get('glowa', 0)), (Y, -luk * 0.45))
        Dcur = sz.delta('head'); kor = cel @ Dcur.inverted()
        pol = Quaternion().slerp(kor, 0.5)
        sz.swiatowy_delta('neck_01', pol @ sz.delta('neck_01'))
        drg = w['glowa'].krok(fl * 0.5, dt) if w else 0.0
        sz.swiatowy_delta('head', Q((X, drg * 0.3)) @ cel)
        return {'brak_zasiegu': brak}

    def przygotuj_wtorny(self, sz, dt):
        self.wtorny = {'lat': Sprezyna(90, 11), 'fl': Sprezyna(140, 16), 'obll': Sprezyna(160, 15), 'oblr': Sprezyna(160, 15), 'glowa': Sprezyna(200, 18)}
        if self.petla:  # rozbieg sprężyn przez 3 okresy, żeby pętla się domykała
            for _ in range(3):
                for f in range(self.klatki): self.poza(sz, f * dt, dt)
