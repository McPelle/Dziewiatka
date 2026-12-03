# Klip z wzorca mocap (CMU → wzorce/*.json) na rigu gry: przeniesienie ruchu przez efektory i obroty „delta od spoczynku”.
#  • miednica: środek bioder rigu = środek bioder nagrania × skala (długość nogi rigu / nagrania), obrót = delta nagrania;
#  • kręgosłup, szyja, głowa: delty w świecie (oba szkielety w spoczynku stoją prosto);
#  • ręce: kierunki segmentów (ramię, przedramię, dłoń) — niezależne od różnicy póz spoczynkowych (T-poza ↔ A-poza);
#  • nogi: punkt stawu palców z nagrania + orientacja stopy (z korektą „płaskiej stopy” z faz podporu) → kostka → IK rigu,
#    kolano w stronę kolana z nagrania; w podporze staw palców przyklejony do murawy (blokada stopy w świecie: w miejscu + S(t)),
#    pięta na murawie → stopa płasko; żaden punkt stopy pod murawą; miednica opada, gdy noga nie sięga (bez przeprostu).
#  • styl (DNA): tempo (kadencja), amplituda rąk (rece), zakres ruchu tułowia (pochylenieBieg), pionowe wychylenia (podskok).
import json, math, os
from mathutils import Quaternion, Vector, Matrix
from szkielet import X, Y, Z, Q, PODLOGA
from chod import Sprezyna, nad_murawa, opusc_miednice

PROMIEN_CIALA = {'pelvis': 0.075, 'spine_03': 0.095, 'head': 0.095, 'hand_l': 0.025, 'hand_r': 0.025, 'lowerarm_l': 0.04, 'lowerarm_r': 0.04}
KAT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'wzorce')


def _q(a): return Quaternion((a[0], a[1], a[2], a[3]))
def _v(a): return Vector((a[0], a[1], a[2]))


def plaska(D):
    """Sam obrót wokół pionu (stopa płasko na murawie, ten sam kierunek palców)."""
    f = D @ Vector((0, -1, 0)); f.z = 0
    if f.length < 1e-6: return Quaternion()
    return Vector((0, -1, 0)).rotation_difference(f.normalized())


class PlanMocap:
    def __init__(self, S, T, petla=False):
        self._S = S; self.T = T; self.petla = petla; self.k = []
    def S(self, t):
        n = len(self._S); f = max(0.0, min(n - 1.0, t * 30.0)); i = min(n - 2, int(f)); u = f - i
        return self._S[i].lerp(self._S[i + 1], u) if n > 1 else Vector()
    def v(self, t):
        h = 1 / 30; return (self.S(t + h) - self.S(t - h)) / (2 * h)


class KlipMocap:
    def __init__(self, nazwa, wzorzec, styl=None, opis='', lustro=False, petla=False, przytnij=None, w_miejscu=1.0, slizg_dozwolony=False,
                 koniec_stoi=True, tempo=1.0):
        w = json.load(open(os.path.join(KAT, wzorzec + '.json')))
        kl = w['klatki']
        if przytnij: kl = kl[przytnij[0]:przytnij[1]]
        self.w = w; self.src = kl; self.n = nazwa; self.s = styl or {}; self.lustro = lustro; self.petla = petla
        self.tempo = self.s.get('kadencja', 1.0) * tempo  # tempo > 1: szybciej niż w nagraniu (np. wstawanie piłkarza w meczu)
        self.klatki = max(8, round((len(kl) - 1) / self.tempo)); self.T = self.klatki / 30.0
        self.opis = opis or w.get('opis', '')
        self.zrodlo = f"{w['zrodlo']} ({w['atrybucja']})"
        self.slizg_dozwolony = slizg_dozwolony; self.w_miejscu = w_miejscu; self.koniec_stoi = koniec_stoi
        self.v_proj = 0.0
        self._sz = None

    # —— dane źródła w chwili t (z lustrem L↔P)
    def _probka(self, t):
        f = max(0.0, min(len(self.src) - 1.0, t * 30.0 * self.tempo)); i = min(len(self.src) - 2, int(f)); u = f - i
        a, b = self.src[i], self.src[i + 1]
        L = lambda k1, k2: _v(a[k1][k2]).lerp(_v(b[k1][k2]), u) if k2 else _v(a[k1]).lerp(_v(b[k1]), u)
        out = {'b': _v(a['b']).lerp(_v(b['b']), u), 'S': _v(a['S']).lerp(_v(b['S']), u), 'q': {}, 'k': {}, 'n': {},
               'c': set(a['c']) if u < 0.5 else set(b['c'])}
        for k in a['q']:
            qa, qb = _q(a['q'][k]), _q(b['q'][k])
            if qa.dot(qb) < 0: qb = -qb
            out['q'][k] = qa.slerp(qb, u)
        for k in a['k']: out['k'][k] = L('k', k).normalized()
        for k in a['n']: out['n'][k] = L('n', k)
        if self.lustro: out = lustro_probki(out)
        return out

    def przygotuj(self, sz):
        """Skala, korekta orientacji stóp i blokady kontaktów (raz na klip)."""
        self._sz = sz
        nog = (sz.dl['thigh_l'] + sz.dl['calf_l'] + sz.dl['thigh_r'] + sz.dl['calf_r']) / 2
        self.sk = nog / self.w['dl_nogi_m']
        H = {st: sz.rest['thigh_' + st].translation for st in 'lr'}
        self.mid_rest = (H['l'] + H['r']) / 2
        self.pel_rest = sz.rest['pelvis'].translation.copy()
        n = self.klatki + 1
        self.pr = [self._probka(i / 30.0) for i in range(n)]
        sk = self.sk
        # przemieszczenie ciała S(t) (dryf, w skali rigu); w_miejscu < 1 zostawia część ruchu w klipie
        self.p = PlanMocap([p['S'] * sk * self.w_miejscu for p in self.pr], self.T)
        self._reszta = [p['S'] * sk * (1 - self.w_miejscu) for p in self.pr]
        # korekta stopy: w klatkach z pełnym kontaktem (pięta i palce) stopa ma być płasko → mediana odchyłki pochylenia i przechyłu
        self.korekta = {}
        for st in 'lr':
            stp = sz.stopa[st]; v0 = stp['palce'] - stp['pieta']; l0 = Vector((1, 0, 0))
            pit, rol = [], []
            for p in self.pr:
                if 'kostka_' + st in p['c'] and 'palce_' + st in p['c']:
                    D = p['q']['stopa_' + st]; v = D @ v0; l = D @ l0
                    pit.append(math.degrees(math.atan2(v.z, Vector((v.x, v.y)).length))); rol.append(math.degrees(math.atan2(l.z, Vector((l.x, l.y)).length)))
            pit.sort(); rol.sort()
            mp = pit[len(pit) // 2] if pit else 0.0; mr = rol[len(rol) // 2] if rol else 0.0
            # obrót w osiach spoczynkowych stopy (X — oś boczna, Y — wzdłuż): znak dobrany tak, by odchyłka malała
            best = None
            for sp in (1, -1):
                for sr in (1, -1):
                    C = Q((X, sp * mp)) @ Q((Y, sr * mr))
                    if pit:
                        e = 0.0
                        for p in self.pr[:40]:
                            D = p['q']['stopa_' + st] @ C; v = D @ v0; l = D @ l0
                            e += abs(math.atan2(v.z, Vector((v.x, v.y)).length)) + abs(math.atan2(l.z, Vector((l.x, l.y)).length))
                    else: e = 0
                    if best is None or e < best[0]: best = (e, C)
            self.korekta[st] = best[1] if pit else Quaternion()
        # blokady: odcinki kontaktu stawu palców → stały punkt w świecie (średnia), z płynnym wejściem/wyjściem
        self.blok = {}
        for st in 'lr':
            odc = []; i = 0
            while i < n:
                if 'palce_' + st in self.pr[i]['c']:
                    j = i
                    while j + 1 < n and 'palce_' + st in self.pr[j + 1]['c']: j += 1
                    odc.append((i, j)); i = j + 1
                else: i += 1
            b = [None] * n
            for i0, i1 in odc:
                sw = Vector()
                for i in range(i0, i1 + 1): sw += self._palce_m(i, st) + self.p.S(i / 30.0)
                sw /= (i1 - i0 + 1); sw.z = PODLOGA
                for i in range(i0, i1 + 1): b[i] = sw
            self.blok[st] = b

    def _palce_m(self, i, st):
        p = self.pr[i]; P = p['n']['palce_' + st] * self.sk + self._reszta[i]; P.z += PODLOGA
        return P

    def przygotuj_wtorny(self, sz, dt):
        self.przygotuj(sz)

    def poza(self, sz, t, dt):
        i = max(0, min(self.klatki, round(t * 30)))
        p = self.pr[i]; s = self.s; sk = self.sk; sz.reset()
        # —— miednica (środek bioder), styl: pionowe wychylenia względem pierwszej klatki
        cel = p['b'] * sk + self._reszta[i]; cel.z += PODLOGA
        z0 = self.pr[0]['b'].z * sk + PODLOGA
        cel.z = z0 + (cel.z - z0) * s.get('podskok', 1.0) ** 0.35
        Dp = p['q']['miednica']
        sz.miednica(cel - self.pel_rest - Dp @ (self.mid_rest - self.pel_rest), Dp)
        # —— kręgosłup i głowa (styl: zakres ruchu tułowia względem miednicy)
        pk = s.get('pochylenieBieg', 1.0)
        for kosc, k in (('spine_01', 'kregoslup1'), ('spine_02', 'kregoslup2'), ('spine_03', 'kregoslup3'), ('neck_01', 'szyja'), ('head', 'glowa')):
            D = p['q'][k]
            if abs(pk - 1) > 1e-3 and kosc.startswith('spine'):
                R = D @ Dp.inverted(); D = Quaternion().slerp(R, pk) @ Dp if pk <= 1 else (R @ Quaternion().slerp(R, pk - 1)) @ Dp
            sz.swiatowy_delta(kosc, D)
        # —— ręce: kierunki segmentów; styl `rece` — wychylenie od ręki opuszczonej wzdłuż tułowia
        rece = s.get('rece', 1.0)
        Dc = sz.delta('spine_03')
        for st, sg in (('l', 1), ('r', -1)):
            du = p['k']['ramie_' + st]
            if abs(rece - 1) > 1e-3:
                dn = Dc @ Vector((sg * 0.25, 0.05, -1)).normalized()
                q = dn.rotation_difference(du); ang = q.angle * min(1.35, max(0.5, rece))
                du = Quaternion(q.axis, ang) @ dn if q.angle > 1e-4 else du
            sz.celuj('upperarm_' + st, du, baza=Dc @ Vector((sg, 0, 0)))
            sz.celuj('lowerarm_' + st, p['k']['przedramie_' + st])
            # dłoń zostaje w osi przedramienia (celowanie dłonią z nagrania dawało przeskoki przy obrotach przedramienia)
        # —— nic poza stopami nie wchodzi pod murawę (leżenie, wstawanie, gwiazda): miednica w górę o największy niedobór
        nizej = min(sz.pozycja(n, ogon=(n == 'head')).z - r - PODLOGA for n, r in PROMIEN_CIALA.items())
        if nizej < 0: sz.loc_m = sz.loc_m + Vector((0, 0, -nizej)); sz._M = None
        # —— nogi
        cele = []
        for st in 'lr':
            D = p['q']['stopa_' + st] @ self.korekta[st]
            pal = 'palce_' + st in p['c']; pie = 'kostka_' + st in p['c']
            P = self._palce_m(i, st)
            b = self.blok[st][i]
            if b is not None: P = b - self.p.S(t)
            if pal and pie: D = plaska(D)
            Dt = plaska(D) if pal and not pie else D  # pięta w górze: palce płasko na murawie
            stp = sz.stopa[st]
            A = P + D @ (stp['kostka'] - stp['palce'])
            if P.z < PODLOGA + 0.002 and b is not None: A = P + D @ (stp['kostka'] - stp['palce'])
            K = p['n']['kolano_' + st] * sk; H = p['n']['biodro_' + st] * sk; Am = p['n']['kostka_' + st] * sk
            biegun = (K - (H + Am) * 0.5)
            if biegun.length < 1e-4: biegun = sz.delta('pelvis') @ Vector((0, -1, 0))
            biegun.normalize()
            A = nad_murawa(sz, st, A, D, Dt)
            cele.append((st, A, D, biegun, Dt))
        opusc_miednice(sz, cele)
        brak = 0.0
        for c in cele: brak = max(brak, sz.noga(*c))
        return {'brak_zasiegu': brak}


def lustro_probki(p):
    """Odbicie L↔P względem płaszczyzny strzałkowej (x → −x): punkty, kierunki i obroty (q: x i z... w osiach rigu oś boczna = X)."""
    M = lambda v: Vector((-v.x, v.y, v.z))
    Mq = lambda q: Quaternion((q.w, q.x, -q.y, -q.z))  # odbicie x → −x: składowe obrotu wokół Y i Z zmieniają znak
    o = {'b': M(p['b']), 'S': M(p['S']), 'q': {}, 'k': {}, 'n': {}, 'c': set()}
    zam = lambda k: k[:-1] + ('r' if k.endswith('l') else 'l') if k.endswith(('_l', '_r')) else k
    for k, q in p['q'].items(): o['q'][zam(k)] = Mq(q)
    for k, v in p['k'].items(): o['k'][zam(k)] = M(v)
    for k, v in p['n'].items(): o['n'][zam(k)] = M(v)
    for c in p['c']: o['c'].add(zam(c))
    return o
