# Wycinanie okien z nagrań CMU i przeliczenie na „wzorce” w osiach rigu gry (lewa = +X, przód = −Y, góra = +Z; podłoga z = 0).
# Na klatkę (30 kl./s): środek bioder, obroty „delta od spoczynku” (miednica, kręgosłup ×3, szyja, głowa, stopy) w konwencji rigu
# D = B·M·Aᵀ (A: spoczynek ASF → spoczynek rigu, B: świat nagrania → świat rigu z kierunkiem patrzenia), kierunki segmentów rąk
# (obojczyk, ramię, przedramię, dłoń), punkty nóg (biodro, kolano, kostka, staw palców, czubek) i kontakty stóp z podłożem.
# Dryf (wolnozmienne przemieszczenie bioder) jest odejmowany: klip „w miejscu”, a dryf zapisany jako przemieszczenie ciała S(t)
# (metryki ślizgu liczą stopy w świecie = w miejscu + S(t), dokładnie jak w klipach lokomocji generatora).
import json, math, os, sys
import numpy as np
TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, TU)
from cmu import wczytaj, podloga, KORZEN, FPS

A = np.array([[1.0, 0, 0], [0, 0, -1], [0, 1, 0]])  # ASF (X lewo, Y góra, Z przód) → rig (X lewo, Z góra, −Y przód)

# nazwa wzorca: (próba, od [s], do [s], kierunek odniesienia, opis)
#   kierunek: 'start' — średni kierunek bioder w pierwszych 0,3 s; 'stopa:r' — kierunek prędkości prawej stopy w chwili
#   jej maksimum (strzał: piłka leci „do przodu” postaci); 'ruch' — średni kierunek przemieszczenia bioder.
#   Strzały: okno zaczyna się 0,43 s przed maksimum prędkości stopy (kontakt) — tyle, ile gra czeka na kontakt (Mecz3D: zamach).
OKNA = {
    'strzal_10_02': ('10_02', 2.47, 3.57, 'stopa:r', 'strzał podbiciem (wykonawca A)'),
    'strzal_10_05': ('10_05', 2.04, 3.14, 'stopa:r', 'strzał podbiciem (wykonawca A, próba 2 — szybszy rozbieg)'),
    'strzal_11_01': ('11_01', 2.94, 4.04, 'stopa:r', 'strzał podbiciem (wykonawca B)'),
    'wstawanie_brzuch': ('140_01', 0.90, 4.80, 'start', 'wstawanie z leżenia na brzuchu'),
    'wstawanie_plecy': ('140_08', 1.30, 5.60, 'start', 'wstawanie z leżenia na plecach'),
    'lawka_wstaje': ('113_15', 3.80, 6.10, 'start', 'wstawanie z siedzenia'),
    'gwiazda': ('49_06', 0.60, 4.00, 'start', 'gwiazda (przewrót bokiem)'),
    'zmiana_l': ('127_13', 0.0, 1.55, 'ruch', 'bieg ze zmianą kierunku w lewo'),
    'zmiana_p': ('127_14', 0.0, 1.30, 'ruch', 'bieg ze zmianą kierunku w prawo'),
    'zlosc': ('18_10', 2.60, 5.60, 'start', 'gestykulacja ze złością'),
    'hamowanie_nagle': ('16_08', 0.0, 1.95, 'ruch', 'nagłe zatrzymanie z biegu'),
}

SEGMENTY_RAK = {'obojczyk': 'clavicle', 'ramie': 'humerus', 'przedramie': 'radius', 'dlon': 'hand'}


def Ry(t): c, s = math.cos(t), math.sin(t); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def kwat(M):
    """3×3 → kwaternion (w, x, y, z)."""
    t = np.trace(M)
    if t > 0:
        s = math.sqrt(t + 1.0) * 2; w = 0.25 * s; x = (M[2, 1] - M[1, 2]) / s; y = (M[0, 2] - M[2, 0]) / s; z = (M[1, 0] - M[0, 1]) / s
    elif M[0, 0] > M[1, 1] and M[0, 0] > M[2, 2]:
        s = math.sqrt(1.0 + M[0, 0] - M[1, 1] - M[2, 2]) * 2; w = (M[2, 1] - M[1, 2]) / s; x = 0.25 * s; y = (M[0, 1] + M[1, 0]) / s; z = (M[0, 2] + M[2, 0]) / s
    elif M[1, 1] > M[2, 2]:
        s = math.sqrt(1.0 + M[1, 1] - M[0, 0] - M[2, 2]) * 2; w = (M[0, 2] - M[2, 0]) / s; x = (M[0, 1] + M[1, 0]) / s; y = 0.25 * s; z = (M[1, 2] + M[2, 1]) / s
    else:
        s = math.sqrt(1.0 + M[2, 2] - M[0, 0] - M[1, 1]) * 2; w = (M[1, 0] - M[0, 1]) / s; x = (M[0, 2] + M[2, 0]) / s; y = (M[1, 2] + M[2, 1]) / s; z = 0.25 * s
    q = np.array([w, x, y, z]); return q / np.linalg.norm(q)


def wygladz(x, okno):
    """Średnia ruchoma z odbiciem na brzegach (dryf bez kołysania bioder)."""
    n = len(x); h = max(1, okno // 2); out = np.zeros_like(x)
    for i in range(n):
        idx = [min(n - 1, abs(j)) if j < n else 2 * (n - 1) - j for j in range(i - h, i + h + 1)]
        out[i] = x[idx].mean(axis=0)
    return out


def wytnij(nazwa, proba, t0, t1, kier, opis):
    asf, kl = wczytaj(proba); f0 = podloga(kl)
    i0, i1 = max(0, round(t0 * FPS)), min(len(kl), round(t1 * FPS) + 1)
    okno = kl[i0:i1]
    dl_nogi = (asf.kosci['lfemur']['len'] + asf.kosci['ltibia']['len'] + asf.kosci['rfemur']['len'] + asf.kosci['rtibia']['len']) / 2 * 0.0254 / 0.45
    mid = np.array([(p['lhipjoint'] + p['rhipjoint']) / 2 for p, _ in okno])
    # kierunek odniesienia
    def przod_bioder(p):
        l = p['lhipjoint'] - p['rhipjoint']; l[1] = 0; l /= np.linalg.norm(l)
        return np.cross(l, np.array([0, 1.0, 0]))  # lewo × góra = przód
    if kier == 'start':
        f = sum(przod_bioder(p) for p, _ in okno[:max(2, round(0.3 * FPS))])
    elif kier == 'ruch':
        f = mid[-1] - mid[0]
    else:
        st = kier.split(':')[1]; n = st + 'toes'
        v = [np.linalg.norm(okno[i + 1][0][n] - okno[i - 1][0][n]) for i in range(1, len(okno) - 1)]
        k = 1 + int(np.argmax(v)); f = okno[k + 1][0][n] - okno[k - 1][0][n]
    f = np.array([f[0], 0, f[2]]); f /= np.linalg.norm(f)
    th = math.atan2(f[0], f[2]); B = A @ Ry(-th)
    P = lambda x: B @ (x - np.array([mid[0][0], f0, mid[0][2]]))  # punkt → rig (początek pod biodrami w 1. klatce, podłoga z=0)
    D = lambda M: B @ M @ A.T
    kier_ = lambda a, b: (lambda v: v / max(1e-9, np.linalg.norm(v)))(B @ (b - a))
    # dryf: wolnozmienne przemieszczenie bioder w poziomie (rig), odejmowane od wszystkich punktów
    midr = np.array([P(m) for m in mid]); dryf = wygladz(midr.copy(), round(0.6 * FPS)); dryf[:, 2] = 0
    dryf -= dryf[0]
    klatki = []
    for i, (p, r) in enumerate(okno):
        d = dryf[i]; Pp = lambda x: (P(x) - d)
        k = {'biodra': Pp(mid[i]), 'q': {}, 'kier': {}, 'nogi': {}}
        for nz, kosc in (('miednica', 'root'), ('kregoslup1', 'lowerback'), ('kregoslup2', 'upperback'), ('kregoslup3', 'thorax'), ('szyja', 'lowerneck'), ('glowa', 'head'), ('stopa_l', 'lfoot'), ('stopa_r', 'rfoot')):
            k['q'][nz] = kwat(D(r[kosc]))
        for s in 'lr':
            for nz, kosc in SEGMENTY_RAK.items():
                b = s + kosc; a = asf.rodzic[b]
                k['kier'][nz + '_' + s] = kier_(p[a], p[b])
            for nz, kosc in (('biodro', 'hipjoint'), ('kolano', 'femur'), ('kostka', 'tibia'), ('palce', 'foot'), ('czubek', 'toes')):
                k['nogi'][nz + '_' + s] = Pp(p[s + kosc])
        k['dryf'] = d
        klatki.append(k)
    # kontakty: punkt nisko i wolno (świat: w miejscu + dryf)
    for s in 'lr':
        for pkt in ('kostka', 'palce'):
            wys0 = np.percentile([k['nogi'][pkt + '_' + s][2] for k in klatki], 5)
            for i, k in enumerate(klatki):
                a, b = max(0, i - 1), min(len(klatki) - 1, i + 1)
                w = lambda j: klatki[j]['nogi'][pkt + '_' + s] + klatki[j]['dryf']
                v = np.linalg.norm((w(b) - w(a))[:2]) / max(1, b - a) * FPS
                k.setdefault('kontakt', {})[pkt + '_' + s] = bool(k['nogi'][pkt + '_' + s][2] < wys0 + 0.035 and v < 0.6)
    R = lambda v: [round(float(x), 4) for x in v]
    out = {'nazwa': nazwa, 'zrodlo': f'CMU {proba}', 'opis': opis, 'fps': FPS, 'okno_s': [t0, t1], 'dl_nogi_m': round(dl_nogi, 4),
           'atrybucja': 'mocap.cs.cmu.edu (NSF EIA-0196217)', 'klatki': []}
    for k in klatki:
        out['klatki'].append({'b': R(k['biodra']), 'S': R(k['dryf']), 'q': {a: R(b) for a, b in k['q'].items()}, 'k': {a: R(b) for a, b in k['kier'].items()},
                              'n': {a: R(b) for a, b in k['nogi'].items()}, 'c': [n for n, v in k['kontakt'].items() if v]})
    return out


def zapisz_wszystkie(tylko=None):
    kat = os.path.join(KORZEN, 'wzorce'); os.makedirs(kat, exist_ok=True)
    for nazwa, (proba, t0, t1, kier, opis) in OKNA.items():
        if tylko and nazwa not in tylko: continue
        w = wytnij(nazwa, proba, t0, t1, kier, opis)
        json.dump(w, open(os.path.join(kat, nazwa + '.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
        kl = w['klatki']; b = np.array([k['b'] for k in kl])
        print(f"WZORZEC {nazwa:18s} {len(kl):3d} kl. nogi {w['dl_nogi_m']:.3f} m  biodra z {b[:, 2].min():.2f}–{b[:, 2].max():.2f}  dryf {np.linalg.norm(kl[-1]['S']):.2f} m  {os.path.getsize(os.path.join(kat, nazwa + '.json')) // 1024} KB")


if __name__ == '__main__':
    zapisz_wszystkie(sys.argv[1:] or None)
