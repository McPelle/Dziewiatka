# Korki postaci 4K — własny projekt od zera (grafika 4K, etap 5): kopyto z krzywych bocznych i szerokości (pierścienie superelips od noska przez
# piętę po kołnierz), pięć brył wg kategorii linii z generatora korków (szybkość, kontrola, siła, komfort, klasyka) × trzy wiązania (z przodu, bez, z boku),
# podeszwy FG/SG/AG/MG/TF/IC, sznurówki z kokardą i dzianinowy kołnierz. Bez skanów i bez wzorów prawdziwych marek. Układ: but lewy, z od pięty (0) do noska (0,302 m), y od podłoża, x bok zewnętrzny +. Model gry: x + 0,2165, z − 0,057.
import numpy as np
from scipy.interpolate import PchipInterpolator, CubicSpline

#   zB     yB     zT     yT     bok.z  bok.w  srodek  a     nd   ng   siodlo
KLUCZE = np.array([
 [.3008, .0200, .3010, .0285, .0105, .0110, -.0072, .48, 2.1, 2.0, 0],
 [.2975, .0150, .2986, .0355, .0210, .0220, -.0070, .45, 2.3, 2.0, 0],
 [.2900, .0116, .2922, .0408, .0294, .0302, -.0062, .41, 2.6, 2.05, 0],
 [.2765, .0092, .2795, .0450, .0370, .0374, -.0047, .37, 3.2, 2.15, 0],
 [.2550, .0074, .2595, .0484, .0430, .0428, -.0030, .33, 3.9, 2.25, 0],
 [.2300, .0063, .2355, .0522, .0472, .0460, -.0014, .31, 4.2, 2.25, 0],
 [.2050, .0060, .2135, .0580, .0488, .0466, 0, .30, 4.2, 2.15, 0],
 [.1750, .0064, .1920, .0676, .0474, .0428, .0004, .31, 4.0, 2.0, 0],
 [.1400, .0080, .1745, .0802, .0418, .0358, .0010, .33, 3.8, 1.9, 0],
 [.1000, .0092, .1610, .0922, .0378, .0332, .0008, .37, 3.6, 1.86, 0],
 [.0600, .0090, .1540, .0996, .0366, .0346, .0004, .43, 3.1, 1.9, -.0005],
 [.0260, .0096, .1506, .1030, .0364, .0352, 0, .47, 2.4, 2.0, -.0030],
 [.0070, .0165, .1494, .1040, .0374, .0364, 0, .50, 2.1, 2.05, -.0070],
 [.0004, .0305, .1485, .1049, .0388, .0380, 0, .50, 2.1, 2.1, -.0122],
 [.0012, .0480, .1477, .1057, .0402, .0395, 0, .50, 2.15, 2.1, -.0180],
 [.0052, .0645, .1470, .1064, .0410, .0404, 0, .50, 2.15, 2.1, -.0240],
 [.0088, .0800, .1463, .1071, .0414, .0408, 0, .50, 2.15, 2.1, -.0295],
]); BAZA = KLUCZE.copy()
BRYLY = ["szybkosc", "kontrola", "sila", "komfort", "klasyka"] # kolejność jak WzorButa3d.bryla
MODELE = [("szybkosc", "przod"), ("szybkosc", "bez"), ("szybkosc", "bok"), ("kontrola", "przod"), ("kontrola", "bez"), ("sila", "przod"), ("komfort", "przod"), ("komfort", "bok"), ("klasyka", "przod"), ("klasyka", "bok")]
# szerokość noska (wiersze 0–4), wysokość noska i podbicia (0–7), pięta: cofnięcie i poszerzenie zapiętka, brzeg z tyłu i boczne wcięcie kołnierza
ODM = {
 "szybkosc": dict(sz=[.72, .84, .91, .955, .975, .985, .985, .985], gora=[-.0030, -.0050, -.0050, -.0040, -.0028, -.0020, -.0015, -.0010], tyl=0, zap=0, brzeg=.0055, bok=.0020),
 "kontrola": dict(sz=[1.05, 1.03, 1.02, 1.01, 1, 1, 1, 1], gora=[.0010, .0012, .0012, .0010, .0005, 0, 0, 0], tyl=.0004, zap=0, brzeg=.0030, bok=.0065),
 "sila": dict(sz=[1.42, 1.24, 1.12, 1.055, 1.02, 1.01, 1.005, 1], gora=[.0052, .0052, .0042, .0034, .0028, .0024, .0017, .0010], tyl=-.0016, zap=.0014, brzeg=.0010, bok=.0035),
 "komfort": dict(sz=[1.20, 1.12, 1.07, 1.04, 1.025, 1.02, 1.015, 1.01], gora=[.0032, .0040, .0036, .0030, .0026, .0022, .0018, .0014], tyl=-.0004, zap=.0006, brzeg=-.0035, bok=-.0020),
 "klasyka": dict(sz=[1.10, 1.06, 1.035, 1.015, 1.005, 1, 1, 1], gora=[.0044, .0050, .0042, .0028, .0014, .0006, 0, 0], tyl=.0004, zap=-.0004, brzeg=-.0020, bok=-.0010)}
STAN = {"b": "kontrola", "w": "przod"}
def ustaw(b, w="przod"):
    """wybór bryły i wiązania — przelicza kopyto; spód (zB, yB) wspólny, więc podeszwy pasują po korekcie szerokości"""
    global KLUCZE, KK, _SP, _CS
    q = BAZA.copy(); o = ODM[b]; q[:8, 4:6] *= np.array(o["sz"])[:, None]; q[:8, 3] += o["gora"]; q[11:16, 0] += o["tyl"]; q[11:16, 4:6] += o["zap"]; q[13:, 1] += o["brzeg"] * np.array([.05, .3, .65, 1]); q[13:, 10] += o["bok"] * np.array([.3, .55, .8, 1])
    if b == "sila": q[:3, 8] += .3; q[:2, 0] -= .0010; q[:2, 2] -= .0010
    if b == "szybkosc": q[15:, 0] -= [.0006, .0022] # wyższy, lekko odchylony języczek pięty
    if b == "klasyka": q[14:, 0] -= [.0002, .0014, .0022]
    KLUCZE = q; KK = _k(); _SP = PchipInterpolator(KK, KLUCZE, axis=0); _CS = CubicSpline(KK, KLUCZE[:, :4], axis=0, bc_type="natural"); STAN.update(b=b, w=w)
def skroc(z): return np.where(z < .2, z, .2 + (z - .2) * .90) # krótszy nosek: całość (z podeszwą) ściśnięta przed śródstopiem — but 291 mm
def _k():
    B, T = KLUCZE[:, :2], KLUCZE[:, 2:4]; d = 0.6 * np.linalg.norm(np.diff(B, axis=0), axis=1) + 0.4 * np.linalg.norm(np.diff(T, axis=0), axis=1); s = np.concatenate([[0], np.cumsum(d)]); return s / s[-1]
KK = _k(); _SP = PchipInterpolator(KK, KLUCZE, axis=0); _CS = CubicSpline(KK, KLUCZE[:, :4], axis=0, bc_type="natural")
def klucz(k):
    v = _SP(k); w = _CS(k); v[..., :4] = 0.35 * v[..., :4] + 0.65 * w; return v

def pierscien(k, nf=721):
    """punkty pierścieni (len(k), nf, 3): kąt 0 — spód/tył, π — góra (grzbiet), dalej bok wewnętrzny; bez detali"""
    k = np.atleast_1d(k); v = klucz(k); f = np.linspace(0, 2 * np.pi, nf); c, s = np.cos(f), np.sin(f); P = np.zeros((len(k), nf, 3))
    for i in range(len(k)):
        zB, yB, zT, yT, lat, med, cx, a, nd, ng, sg = v[i]; H = np.hypot(zT - zB, yT - yB); ez, ey = (zT - zB) / H, (yT - yB) / H
        dol = c > 0; n = np.where(dol, nd, ng); t = np.abs(c) ** (2 / n); w = np.abs(s) ** (2 / n) * np.where(s >= 0, lat, med) * np.sign(s)
        u = np.where(dol, a * H * (1 - t), a * H + (1 - a) * H * t); r = u / H
        P[i, :, 0] = cx + w - 0.0035 * r ** 3 * np.clip((k[i] - 0.25) / 0.2, 0, 1) * np.clip((0.95 - k[i]) / 0.2, 0, 1) # grzbiet podbicia lekko do środka
        sag = sg * np.sin(np.pi * np.clip(r, 0, 1)) ** 1.15; P[i, :, 1] = yB + ey * u + ez * sag; P[i, :, 2] = zB + ez * u - ey * sag
    return P

def przeprobkuj(P, m, waga):
    """pierścienie w równych odstępach długości ważonej (spód pod podeszwą — mało miejsca w teksturze); zwraca punkty (n, m+1, 3)"""
    d = np.linalg.norm(np.diff(P, axis=1), axis=2) * 0.5 * (waga[:, 1:] + waga[:, :-1]); s = np.concatenate([np.zeros((len(P), 1)), np.cumsum(d, 1)], 1); o = np.zeros((len(P), m + 1, 3))
    # wyrównanie: połowa wagi dokładnie na grzbiecie (kąt π), żeby środek tekstury był na języku
    j = (P.shape[1] - 1) // 2
    for i in range(len(P)):
        g = np.concatenate([s[i, :j] / s[i, j] * 0.5, 0.5 + (s[i, j:] - s[i, j]) / (s[i, -1] - s[i, j]) * 0.5]); q = np.linspace(0, 1, m + 1)
        for a in range(3): o[i, :, a] = np.interp(q, g, P[i, :, a])
    return o
def waga_spodu(P):
    """1 na widocznej cholewce, 0,16 na płaskim spodzie zakrytym podeszwą (pierścienie pięty zaczynają się z tyłu — bez spodu)"""
    T = np.gradient(P, axis=1); L = np.linalg.norm(T, axis=2) + 1e-12; plask = np.abs(T[..., 0]) / L; y0 = P[..., 1].min(1, keepdims=True); j = P.shape[1] // 2
    os_ = P[:, j] - P[:, 0]; pion = np.clip((os_[:, 1] / np.linalg.norm(os_, axis=1) - 0.62) / 0.2, 0, 1)[:, None]; nisko = np.clip((0.0075 - (P[..., 1] - y0)) / 0.003, 0, 1)
    return 1 - 0.84 * nisko * np.clip((plask - 0.5) / 0.3, 0, 1) * pion
def powierzchnia(k, m):
    P = pierscien(k); return jezyk(przeprobkuj(P, m, waga_spodu(P)))
def normalne(P):
    du = np.gradient(P, axis=1); du[:, 0] = du[:, -1] = (P[:, 1] - P[:, -2]) / 2; dv = np.gradient(P, axis=0); n = np.cross(dv, du); return n / (np.linalg.norm(n, axis=2, keepdims=True) + 1e-12)

# ——— układ tekstury cholewki: U dookoła (0 i 1 — spód / tył pięty, 0,5 — język), V od noska (0) do kołnierza (V_RANT), wyżej zawinięty brzeg i podszewka
V_RANT = 0.955
K_NISKA = np.array([0, .014, .03, .05, .073, .10, .13, .165, .205, .25, .295, .345, .40, .46, .52, .58, .64, .70, .755, .81, .86, .905, .945, .975, 1.0])
_UP = np.array([0, .012, .024, .034, .042, .050, .062, .082, .11, .145, .185, .23, .28, .33, .375, .41, .436, .454, .470, .486, .5]); U_NISKA = np.concatenate([.5 - _UP[::-1], .5 + _UP[1:]])
def brzeg(P, N):
    """zawinięty brzeg i podszewka: 4 rzędy za ostatnim pierścieniem (na zewnątrz, góra, do środka, w dół wnętrza)"""
    T = np.array([0, 1.0, 0]); n = N[-1] * np.array([1, 0.35, 1]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; e = P[-1]; return np.stack([e + n * .0008 + T * .0008, e - n * .0012 + T * .0018, e - n * .0034 + T * .0006, e - n * .0050 - T * .0170])
V_BRZEG = np.array([.964, .973, .983, 1.0])
def os_szn(g):
    """linia środka rozcięcia pod sznurówki: z przodu — grzbiet, z boku — skos po stronie zewnętrznej"""
    return (.0150 + .215 * np.clip(np.asarray(g, float), -.01, .09)) if STAN["w"] == "bok" else 0 * np.asarray(g, float)
def jezyk(P):
    """górny brzeg: język wystaje ponad oczka i odchyla się do przodu (klasyka — dłuższy), narożniki listwy oczek niżej; bez sznurówek — ciągły kołnierz"""
    nv, nu = P.shape[:2]; j = nu // 2; de = np.linalg.norm(np.diff(P, axis=1), axis=2); se = np.concatenate([np.zeros((nv, 1)), np.cumsum(de, 1)], 1); e = np.abs(se[:, j:j + 1] - se - float(os_szn(0.0)))
    dv = np.linalg.norm(np.diff(P, axis=0), axis=2); V = np.concatenate([np.zeros((1, nu)), np.cumsum(dv, 0)]); c = V[-1:] - V; T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=2, keepdims=True) + 1e-12; N = normalne(P)
    T = T * 0.50 + np.array([0, 0.80, -0.30]) * 0.50; f = np.clip(1 - c / 0.024, 0, 1); f = f * f * (3 - 2 * f); w = 1 - _sm(0.0128, 0.0160, e); k = _sm(0.0160, 0.0185, e) * (1 - _sm(0.026, 0.050, e))
    if STAN["w"] == "bez": return P - T * (f * 0.0030 * (1 - _sm(0.010, 0.026, e)))[..., None]
    dl = {"klasyka": .0150, "sila": .0085, "szybkosc": .0075}.get(STAN["b"], .0100) * (.8 if STAN["w"] == "bok" else 1)
    return P + T * (f * (dl * w - 0.0042 * k))[..., None] + N * (f * f * (.0034 if STAN["b"] == "klasyka" else .0022) * w)[..., None]
def _sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

class Cholewka:
    """gęsta siatka powierzchni bazowej w układzie tekstury (nv × nu) z miarami: e — odległość po obwodzie od grzbietu (+ bok zewnętrzny),
    g — odległość wzdłuż grzbietu od szczytu języka, c — odległość od kołnierza po południku"""
    def __init__(s, nv, nu):
        s.k = np.linspace(0, 1, nv); s.P = powierzchnia(s.k, nu - 1); P = s.P; j = (nu - 1) / 2
        de = np.linalg.norm(np.diff(P, axis=1), axis=2); se = np.concatenate([np.zeros((nv, 1)), np.cumsum(de, 1)], 1); m = 0.5 * (se[:, int(np.floor(j))] + se[:, int(np.ceil(j))]); s.e = m[:, None] - se # u rośnie: bok zewnętrzny (x > 0) → wewnętrzny
        gr = 0.5 * (P[:, int(np.floor(j))] + P[:, int(np.ceil(j))]); dg = np.linalg.norm(np.diff(gr, axis=0), axis=1); G = np.concatenate([[0], np.cumsum(dg)]); s.g = (G[-1] - G)[:, None] * np.ones((1, nu)); s.G = G[-1] - G
        dv = np.linalg.norm(np.diff(P, axis=0), axis=2); V = np.concatenate([np.zeros((1, nu)), np.cumsum(dv, 0)]); s.c = V[-1:] - V; s.N = normalne(P)

# ——— rzeźba cholewki: wysokości w milimetrach i maski (nakładka, tkanina, nić) w układzie tekstury
G_SZN, OCZKA = 0.078, 6 # długość rozcięcia pod sznurówki (od szczytu języka), liczba par oczek
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def pol_jezyka(g): return 0.0158 - 0.0052 * np.clip(g / G_SZN, 0, 1) # połowa szerokości rozcięcia
def oczko(i): g = 0.0125 + (G_SZN - 0.0165) * i / (OCZKA - 1); return g, pol_jezyka(g) + 0.0050
def szew(d, wzdluz, szer=0.00055, krok=0.0031, dl=0.0021):
    """przeszycie: ściegi 2 mm co 3 mm w lekkim wgłębieniu; d — odległość od linii szwu"""
    f = np.abs((wzdluz / krok) % 1 - 0.5) * krok; nic = np.exp(-(d / (szer * 0.62)) ** 2) * (1 - sm(dl / 2 - 0.0003, dl / 2 + 0.0002, f)); return 0.34 * nic - 0.24 * np.exp(-(d / (szer * 2.1)) ** 2), nic
def szum(sk, x, y, z, ziarno=0):
    """szum wartości 3D (gładki)"""
    X = np.stack([x, y, z], -1) / sk + 100.0; i = np.floor(X).astype(np.int64); f = X - i; f = f * f * (3 - 2 * f); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                h = (i[..., 0] + a) * 73856093 ^ (i[..., 1] + b) * 19349663 ^ (i[..., 2] + c) * 83492791 ^ ziarno * 2654435; h = (h ^ (h >> 13)) * 1274126177 & 0x7fffffff; v = ((h ^ (h >> 16)) & 0xffff) / 65535.0
                r = r + v * (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if b else 1 - f[..., 1]) * (f[..., 2] if c else 1 - f[..., 2])
    return r

def rzezba(C):
    """wysokości w mm i maski dla bryły i wiązania ze STAN; mikrofaktura materiału (dzianina, licówka, folia, zamsz) jest w grze, nie w mapie"""
    b, wiaz = STAN["b"], STAN["w"]; szn = wiaz != "bez"
    P, g, c = C.P, C.g, C.c; e = C.e - os_szn(g); eg = C.e; x, y, z = P[..., 0], P[..., 1], P[..., 2]; nv, nu = x.shape; U = np.linspace(0, 1, nu)[None, :] * np.ones((nv, 1)); K = C.k[:, None] * np.ones((1, nu)); zew = eg > 0
    h = np.zeros_like(x); nakl = np.zeros_like(x); tk = np.zeros_like(x); nic = np.zeros_like(x)
    dt = np.hypot(np.maximum(g - G_SZN, 0), e) - pol_jezyka(g); listwa = {"komfort": .0135, "klasyka": .0125, "szybkosc": .0095}.get(b, .0112)
    swob = sm(listwa + .001, listwa + .006, dt) if szn else sm(-.002, .004, np.hypot(np.maximum(g - .05, 0), e * 1.1) - .012); kol = np.exp(-((c - .0042) / .0042) ** 2); pod = sm(.0085, .0112, y)
    def dodaj(m, wys, kolor=1.0): nonlocal h, nakl; h = h + wys * m; nakl = np.maximum(nakl, m * kolor)
    def szyj(d, wz, m, krok=.0031): nonlocal h, nic; p, q = szew(d, wz, krok=krok); h = h + p * m; nic = np.maximum(nic, q * m)
    tyl = z < .13
    if b == "szybkosc": # smukły: fale opływu, dwa ostrza z boku, cienka folia na nosku, niska skorupka pięty z żebrami
        w = U + .020 * np.sin(K * 7.0 + .6) + .012 * np.sin(K * 15.0); f = (w * 58) % 1; fala = np.where(f < .72, f / .72, (1 - f) / .28); fala = fala * fala * (3 - 2 * fala); sila = sm(.10, .22, K) * (1 - sm(.50, .66, K)) * sm(.010, .017, y) * swob * (.55 + .45 * np.sin(U * 2 * np.pi * 3.0 + K * 9.0) ** 2); h += (fala - .5) * .62 * sila
        for q0, sz, wys in ((0.0, .0068, .9), (.0185, .0042, .7)):
            t = np.clip((y - .010) / .062, 0, 1); zo = .112 + q0 + .050 * t ** 1.35 - .012 * np.sin(np.pi * t); d = np.abs(z - zo) - sz * (1 - .72 * t); dodaj((1 - sm(-.0007, .0005, d)) * pod * (1 - sm(.058, .070, y)) * swob, wys * (.75 + .25 * np.clip(-d / .004, 0, 1)))
        h += .30 * (1 - sm(.262, .264, z - .25 * np.abs(eg)))* -1 + .30
        dz = .043 - .034 * np.clip(z / .112, 0, 1.2) ** 1.25 + .006 * np.exp(-(z / .012) ** 2) - y; zap = sm(-.0004, .0006, dz) * tyl; h += zap * (.85 + .30 * np.sin(np.clip(dz / .0055, 0, 5) * 2 * np.pi) * sm(.003, .006, dz)); nakl = np.maximum(nakl, zap)
    elif b == "kontrola": # wypukłe pola kontroli, opaska śródstopia, miękka pięta z wytłoczeniem i uchwytem
        rz = np.floor(c / .0074); a = ((eg + .0034 * (rz % 2)) / .0068) % 1 - .5; q = (c / .0074) % 1 - .5; r = np.hypot(a * 1.30, q * (.92 + .5 * q)); sila = sm(.158, .196, z) * (1 - sm(.283, .297, z)) * sm(.013, .020, y) * swob * np.where(zew, .75, 1.0); h += .85 * sila * (1 - sm(.20, .37, r)); nakl = np.maximum(nakl, .9 * sila * (1 - sm(.25, .33, r)))
        zo = .108 + .52 * (y - .010) - .0035 * np.sin((y - .01) * 70); d = np.abs(z - zo) - (.0135 - .055 * np.clip(y - .01, 0, .07)); m = (1 - sm(-.0005, .0005, d)) * pod * swob; dodaj(m, .75, .85); szyj(d + .0018, y, m)
        a = ((eg + .0014 * (np.floor(c / .0028) % 2)) / .0028) % 1 - .5; q = (c / .0028) % 1 - .5; h -= .30 * sm(.060, .075, z) * (1 - sm(.150, .170, z)) * sm(.016, .024, y) * swob * (1 - m) * (1 - sm(.16, .30, np.hypot(a, q)))
        dz = .058 - .040 * np.clip(z / .080, 0, 1.3) ** 1.6 - y; zap = sm(-.004, .004, dz) * tyl; h += 1.0 * zap # wytłoczenie bez ostrej krawędzi
        for p0 in (.004, .009, .014): h += .55 * np.exp(-((dz - p0) / .0011) ** 2) * tyl
        r = np.hypot(np.abs(eg - np.sign(eg) * C.e.max(1, keepdims=True)) / .0060, (c - .012) / .0105); m = (1 - sm(.92, 1.0, r)) * (z < .05); dodaj(m, .9); szyj((r - .80) * .008, c, m) # uchwyt na pięcie
    elif b == "sila": # masywny: gumowe żebra uderzenia, zderzak noska, plaster boczny i duża ramka pięty
        q = z + .34 * np.sqrt(eg * eg + .010 ** 2) - .0034; f = (q - .196) / .0108; fr = f % 1; zeb = np.where(fr < .30, fr / .30, 1 - (fr - .30) / .70); pas = sm(.194, .198, q) * (1 - sm(.292, .297, q)) * sm(.014, .022, y) * swob * np.where(zew, .55, 1.0); h += 1.45 * pas * zeb ** 1.4; nakl = np.maximum(nakl, .85 * pas * sm(.55, .85, zeb))
        d = np.minimum(.0125 * (1 - .25 * np.cos(eg * 30)) + .0140 - y, z - .2100 - .9 * (y - .010)); m = sm(-.0004, .0006, d); dodaj(m, 1.10); h -= .35 * m * (np.abs((y / .0032) % 1 - .5) < .14)
        a, q = z / .0092, y / .0080; r_ = np.floor(q); fx = np.abs((a + .5 * (r_ % 2)) % 1 - .5); fy = np.abs(q % 1 - .5); hex_ = sm(.36, .46, np.maximum(fx * 1.05, fy)); bokS = sm(.108, .118, z) * (1 - sm(.170, .186, z - .25 * (y - .01))) * sm(.016, .022, y) * swob; h += bokS * (.55 * hex_ - .2)
        dz = np.minimum(.063 - .030 * np.clip(z / .088, 0, 1.4) ** 2.2 - y, .1130 + .22 * (y - .012) - z); zap = sm(-.0003, .0006, dz) * (z < .14); okno = np.minimum(dz - .0085, y - .0210); ok_ = sm(-.0003, .0005, okno) * (z > .012); dodaj(zap * (1 - ok_), 1.75); h += zap * .35 * np.exp(-((dz - .0040) / .0012) ** 2); h -= .3 * zap * ok_ * (np.abs((z / .0040 + y / .0040) % 1 - .5) < .2)
    elif b == "komfort": # okrągły: nosek „T” podwójnie szyty, listwy do podeszwy, perforacja, wyściełany kołnierz
        q = z + .30 * np.sqrt(eg * eg + .012 ** 2) - .0036; d = .2420 - q; m = (1 - sm(-.0004, .0004, d)) * pod; dodaj(m, .75, .9); szyj(d + .0022, eg, m); szyj(d + .0052, eg, m)
        t_ = 1 - sm(-.0004, .0004, np.abs(eg) - .0085); m2 = t_ * (1 - m) * sm(.196, .200, z) * swob; dodaj(m2, .75, .9); szyj(np.abs(eg) - .0063, z, m2) # pasek „T” ku sznurówkom
        for z0, sk in ((.112, .42), (.158, .30)):
            zo = z0 + sk * (y - .010); d = np.abs(z - zo) - .0088; m = (1 - sm(-.0004, .0004, d)) * pod * (1 - sm(.066, .074, y)) * swob; dodaj(m, .70); szyj(d + .0018, y, m)
        a = ((z + .0021 * (np.floor(y / .0042) % 2)) / .0042) % 1 - .5; q = (y / .0042) % 1 - .5; per = sm(.186, .194, z) * (1 - sm(.226, .232, z)) * sm(.018, .024, y) * swob * (1 - nakl); h -= .8 * per * (1 - sm(.15, .24, np.hypot(a, q)))
        dz = .052 - .034 * np.clip(z / .070, 0, 1.35) ** 2.4 - y; zap = sm(-.0004, .0005, dz) * tyl; h += .85 * zap; nakl = np.maximum(nakl, zap); szyj(dz - .0021, z, zap); szyj(dz - .0050, z, zap)
        h += 1.5 * np.exp(-((c - .010) / .0065) ** 2) * (1 - zap) * sm(.004, .010, dt) + .55 * np.cos(2 * np.pi * c / .0105) * sm(.002, .006, c) * (1 - sm(.024, .028, c)) * (z < .060) * (1 - zap)
    else: # klasyka: pikowana skóra, szew fartuszka, boczny trapez, skórzany zapiętek z paskiem z tyłu
        q = z + .52 * np.sqrt(eg * eg + .013 ** 2) - .0115; s0, kr = .206, .0112; f = (q - s0) / kr; pas = sm(s0 - .001, s0 + .001, q) * (1 - sm(.302, .306, q)) * sm(.014, .022, y); fr = np.abs(f % 1 - .5); h += .95 * pas * swob * (1 - (2 * np.abs((f % 1) - .5)) ** 2.6); szyj((.5 - fr) * kr, eg, pas * swob)
        t = np.clip((y - .010) / .060, 0, 1); zl, zp = .098 + .040 * t, .140 + .026 * t; d = np.maximum(zl - z, z - zp); m = (1 - sm(-.0004, .0004, d)) * pod * swob; dodaj(m, .75); szyj(d + .0022, y, m); szyj(d + .0048, y, m)
        dz = np.minimum(.061 - .012 * np.clip(z / .07, 0, 1.3) ** 3 - y, .0720 + .10 * (y - .012) - z); zap = sm(-.0004, .0004, dz) * tyl; h += .75 * zap; nakl = np.maximum(nakl, zap); szyj(dz - .0021, z + y, zap); szyj(dz - .0046, z + y, zap)
        d = np.abs(np.abs(eg) - C.e.max(1, keepdims=True)) - .0075; m = (1 - sm(-.0004, .0004, d)) * (z < .05) * sm(.010, .014, y); h += .6 * m; szyj(d + .0016, y, m) # pionowy pasek z tyłu
    if szn: # język, listwa z oczkami
        jz = 1 - sm(-.0013, .0002, dt); h = h * (1 - jz) - 2.3 * jz; nakl = nakl * (1 - jz); tk = np.maximum(tk, jz)
        if b == "klasyka": h += jz * .5 * np.cos(2 * np.pi * e / .0105) * sm(.004, .016, g)
        else: h += jz * (.45 * np.clip(np.cos(2 * np.pi * g / .0125) * np.cos(2 * np.pi * e / .0135), -1, .6) * sm(.004, .016, g) + .35 * sm(.020, .004, g))
        h += jz * .05 * np.sin(2 * np.pi * e / .0013); li = sm(.0001, .0012, dt) * (1 - sm(listwa - .0004, listwa + .0003, dt)); h += .8 * li; nakl = np.maximum(nakl, .75 * li)
        if b in ("komfort", "klasyka", "kontrola"): szyj(dt - listwa + .0017, g + np.abs(e) * .2, li)
        szyj(dt - .0015, g + np.abs(e) * .2, li * .8)
        for i in range(OCZKA): go, eo = oczko(i); r = np.hypot(g - go, np.abs(e) - eo); h += .35 * np.exp(-((r - .0030) / .0007) ** 2) - 2.0 * (1 - sm(.0019, .0025, r)); tk = np.maximum(tk, 1 - sm(.0019, .0025, r))
    else: # bez sznurówek: elastyczna wstawka z żeberkami i dwie taśmy podbicia
        r = np.hypot(np.maximum(g - .052, 0), eg * 1.05) - .0195; w = 1 - sm(-.0006, .0006, r); h = h * (1 - w) + w * (-.7 + .55 * np.cos(2 * np.pi * g / .0042)); nakl = nakl * (1 - w); tk = np.maximum(tk, w); szyj(r - .0020, g + np.abs(eg), 1.0)
        for g0 in ((.030, .052) if b == "kontrola" else (.044,)): d = np.abs(g - g0 - .10 * np.abs(eg)) - .0055; m = (1 - sm(-.0004, .0005, d)) * (1 - sm(.052, .060, np.abs(eg))); h = np.where(m > .5, np.maximum(h, 0) + .8 * m, h); nakl = np.maximum(nakl, m); tk = tk * (1 - m)
    h = h * sm(.0085, .0150, y); tk = tk * (1 - zap); poza = sm(.0005, .003, dt) if szn else 1.0 # obszycie i wyściółka kołnierza (poza językiem)
    h += (1.5 if b == "komfort" else 1.15) * kol * poza * (1 - zap * .6); szyj(c - .0098, eg + z, poza * (1 - nakl)); tk = np.maximum(tk, (1 - sm(.0075, .0088, c)) * poza)
    return h, np.clip(nakl, 0, 1), np.clip(tk, 0, 1), np.clip(nic, 0, 1)

# ——— kosc: punkty na powierzchni (sznurówki)
def punkt(C, g, e, h):
    """położenie i normalna w odległości g od szczytu języka i e od grzbietu (+ zewnątrz), h nad powierzchnią (m); wektorowo"""
    g, e, h = np.broadcast_arrays(np.asarray(g, float), np.asarray(e, float) + os_szn(g), np.asarray(h, float)); o = np.zeros(g.shape + (3,)); nn = np.zeros_like(o); G = C.G
    for q in np.ndindex(g.shape):
        t = np.interp(g[q], G[::-1], np.arange(len(G))[::-1]); i = int(min(len(G) - 2, max(0, np.floor(t)))); f = t - i; P = N = 0
        for w, r in ((1 - f, i), (f, i + 1)):
            u = np.interp(-e[q], -C.e[r], np.arange(C.e.shape[1])); a = int(min(C.e.shape[1] - 2, max(0, np.floor(u)))); v = u - a; P = P + w * ((1 - v) * C.P[r, a] + v * C.P[r, a + 1]); N = N + w * ((1 - v) * C.N[r, a] + v * C.N[r, a + 1])
        N = N / np.linalg.norm(N); o[q] = P + N * h[q]; nn[q] = N
    return o, nn

def tasma(S, N, szer=0.0060, gr=0.0011, skret=None):
    """płaska sznurówka wzdłuż S (n,3) z normalnymi N: przekrój z zaokrąglonymi brzegami; zwraca P, I, UV (u w poprzek, v — długość w m)"""
    T = np.gradient(S, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); B = np.cross(T, N); B /= np.linalg.norm(B, axis=1, keepdims=True); M = np.cross(B, T)
    if skret is not None: c, s_ = np.cos(skret)[:, None], np.sin(skret)[:, None]; B, M = B * c + M * s_, M * c - B * s_
    PR = [(-.5, 0), (-.40, .85), (0, 1.0), (.40, .85), (.5, 0), (0, -.35)]; n = len(S); P = np.stack([S + B * (a * szer) + M * (b * gr) for a, b in PR], 1); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(S, axis=0), axis=1))]); UV = np.stack([np.broadcast_to(np.array([0, .12, .5, .88, 1, .5]), (n, 6)), np.repeat(d[:, None], 6, 1)], -1)
    I = []
    for i in range(n - 1):
        for j in range(6): a, b, c, e = i * 6 + j, i * 6 + (j + 1) % 6, (i + 1) * 6 + (j + 1) % 6, (i + 1) * 6 + j; I += [(a, b, c), (a, c, e)]
    for q, o in ((0, 1), ((n - 1) * 6, -1)): # zaślepki
        for j in range(1, 5): I.append((q, q + j, q + j + 1) if o < 0 else (q, q + j + 1, q + j))
    return P.reshape(-1, 3), np.array(I), UV.reshape(-1, 2)
def splot(pkt, n):
    p = np.array(pkt, float); t = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p[:, :2], axis=0), axis=1) + 1e-6)]); f = CubicSpline(t / t[-1], p, axis=0); return f(np.linspace(0, 1, n))
def sznurowki(C, n=9):
    """krzyżowe sznurowanie przez 6 par oczek i kokarda u góry; współrzędne (g, e, h) na powierzchni buta"""
    cz = []
    for i in range(OCZKA - 1):
        (g0, e0), (g1, e1) = oczko(i), oczko(i + 1)
        for s_, nad in ((1, 1 if i % 2 else 0), (-1, 0 if i % 2 else 1)):
            t = np.linspace(0, 1, n); e = s_ * (e0 * (1 - t) - e1 * t); g = g0 + (g1 - g0) * (0.5 - 0.5 * np.cos(np.pi * t)) * 0.55 + (g1 - g0) * t * 0.45; h = 0.0008 + 0.0012 * np.exp(-((t - 0.5) / 0.20) ** 2) * nad + 0.0004 * np.sin(np.pi * t); h[0] = h[-1] = -0.0016; h[1] = h[-2] = 0.0008; S, N = punkt(C, g, e, h); cz.append(tasma(S, N))
    g0, e0 = oczko(0); t = np.linspace(0, 1, n); S, N = punkt(C, g0 - 0.0015 * np.sin(np.pi * t), e0 * (1 - 2 * t), np.where((t == 0) | (t == 1), -0.0016, 0.0024)); cz.append(tasma(S, N)) # poprzeczka pod węzłem
    for s_ in (1, -1): # pętle i końcówki kokardy — leżą na bucie i opadają na boki
        S = splot([(g0 + .001, 0, .0040), (g0 + .0025, s_ * .0115, .0050), (g0 + .0095, s_ * .0235, .0042), (g0 + .0205, s_ * .0325, .0028), (g0 + .0285, s_ * .0330, .0022), (g0 + .0260, s_ * .0245, .0021), (g0 + .0140, s_ * .0130, .0027), (g0 + .0020, s_ * .0022, .0036)], 22); Q, N = punkt(C, S[:, 0], S[:, 1], S[:, 2]); cz.append(tasma(Q, N, .0054, .0011, np.linspace(0, s_ * 0.5, len(S))))
        S = splot([(g0 + .001, 0, .0042), (g0 + .009, s_ * .0085, .0044), (g0 + .022, s_ * .0165, .0032), (g0 + .036, s_ * .0225, .0021), (g0 + .049, s_ * .0305, .0015)], 13); Q, N = punkt(C, S[:, 0], S[:, 1], S[:, 2]); cz.append(tasma(Q, N, .0052, .0011, np.linspace(0, s_ * -0.35, len(S))))
    t = np.linspace(-1, 1, 7); S, N = punkt(C, g0 + 0.0052 * t, 0.0018 * t, 0.0038 + 0.0016 * (1 - t * t)); cz.append(tasma(S, N, .0082, .0036)) # węzeł
    P, I, U, o = [], [], [], 0
    for p, i, u in cz: P.append(p); I.append(i + o); U.append(u); o += len(p)
    return np.concatenate(P), np.concatenate(I), np.concatenate(U)

# ——— podeszwa
_ZF = np.array([0, .05, .10, .14, .175, .205, .23, .255, .2765, .2905, .302]); _YF = np.array([.0086, .0085, .0089, .0079, .0064, .0060, .0063, .0074, .0092, .0118, .0165]); y_f = PchipInterpolator(_ZF, _YF)
_HT = PchipInterpolator([-.01, .0, .03, .075, .105, .15, .19, .25, .285, .31], [.0145, .0145, .0130, .0092, .0090, .0074, .0064, .0066, .0088, .0098])
def obrys(D, hf, M=84):
    """przecięcie cholewki powierzchnią y = y_f(z) + hf(z): zamknięty obrys (M punktów) od środka pięty bokiem zewnętrznym do noska i z powrotem"""
    H = D[..., 1] - y_f(np.clip(D[..., 2], 0, .302)) - hf(D[..., 2]); j = D.shape[1] // 2; L, W = [], []
    for i in range(len(D)):
        for wy, kol in ((L, range(1, j)), (W, range(D.shape[1] - 2, j, -1))):
            r = H[i, list(kol)]; q = np.nonzero((r[:-1] < 0) & (r[1:] >= 0))[0]
            if len(q) and H[i, 0] < 0: a = q[-1]; k0, k1 = list(kol)[a], list(kol)[a + 1]; f = -r[a] / (r[a + 1] - r[a]); wy.append(D[i, k0] * (1 - f) + D[i, k1] * f)
    O = np.concatenate([np.array(L)[::-1], np.array(W)]); O = np.concatenate([O, O[:1]]); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(O, axis=0), axis=1))]); q = np.linspace(0, d[-1], M + 1)[:-1]; R = np.stack([np.interp(q, d, O[:, a]) for a in range(3)], 1); return R
def _norm2(O): T = np.roll(O, -1, 0) - np.roll(O, 1, 0); n = np.stack([T[:, 2], 0 * T[:, 0], -T[:, 0]], 1); n /= np.linalg.norm(n, axis=1, keepdims=True); c = O.mean(0); return n * np.sign(((O - c) * n).sum(1).mean())

UKLADY = { # (z, x, obrót°, rodzaj): 0 ostrze, 1 stożek, 2 wkręt, 3 krótki, 4 ząbek
 "FG": [(.264, .0190, 18, 0), (.264, -.0205, -14, 0), (.229, .0345, 10, 0), (.229, -.0335, -6, 0), (.190, .0365, -6, 0), (.190, -.0330, 8, 0), (.213, .0, 0, 1), (.0290, .0160, 20, 0), (.0290, -.0160, -20, 0), (.0660, .0205, 6, 0), (.0660, -.0190, -6, 0)],
 "SG": [(.257, .0215, 0, 2), (.257, -.0215, 0, 2), (.197, .0345, 0, 2), (.197, -.0325, 0, 2), (.0360, .0165, 0, 2), (.0360, -.0165, 0, 2), (.232, .0, 0, 3), (.226, .0350, 8, 3), (.226, -.0335, -6, 3), (.0640, .0, 0, 3)],
 "AG": [(z, x * (1.0 if z < .245 else .72), 0, 3) for z in (.180, .203, .226, .249, .270) for x in (-.0320, -.0110, .0110, .0335)] + [(z, x, 0, 3) for z in (.026, .046, .066) for x in (-.0165, .0170)] + [(.036, 0, 0, 3), (.056, 0, 0, 3)],
 "MG": [(.268, .0170, 12, 5), (.268, -.0195, -10, 5), (.244, .0305, 8, 5), (.244, -.0315, -6, 5), (.216, .0360, 0, 5), (.216, -.0345, 0, 5), (.188, .0365, -4, 5), (.188, -.0325, 6, 5), (.252, .0, 0, 3), (.230, .0115, 0, 3), (.230, -.0125, 0, 3), (.202, .0120, 0, 3), (.202, -.0120, 0, 3), (.0240, .0145, 20, 5), (.0240, -.0145, -20, 5), (.0480, .0195, 0, 5), (.0480, -.0190, 0, 5), (.0700, .0195, 6, 5), (.0700, -.0185, -6, 5), (.0460, .0, 0, 3)],
 "IC": []}
def _tf(D):
    o = []; 
    for a, z in enumerate(np.arange(.012, .296, .0118)):
        if .088 < z < .128: continue
        w = _polsz(z)
        for x in np.arange(-.042, .0421, .0105) + (.00525 if a % 2 else 0):
            if -w[1] + .006 < x < w[0] - .006: o.append((z, x, 0, 4))
    return o
def _polsz(z): v = PchipInterpolator([0, .01, .03, .064, .10, .14, .19, .23, .26, .285, .302], [[.004, .004], [.022, .022], [.030, .030], [.032, .031], [.032, .028], [.038, .031], [.046, .042], [.045, .044], [.038, .039], [.025, .028], [.004, .010]])(z); return v
KSZTALT = {0: (.0128, .0088, .0090, .0046, .0118), 1: (.0098, .0098, .0062, .0062, .0108), 2: (.0118, .0118, .0084, .0084, .0142), 3: (.0088, .0088, .0056, .0056, .0078), 4: (.0062, .0062, .0044, .0044, .0036), 5: (.0104, .0072, .0076, .0044, .0086)}
def podeszwa(D, rodzaj, M=84):
    """płyta z rantem i kołki: P, I płyty, I kołków"""
    hT = lambda z: _HT(np.clip(z, -.01, .31)) + (.0050 if rodzaj == "IC" else .0042 if rodzaj == "TF" else 0); A = obrys(D, hT, M); B = obrys(D, lambda z: 0 * z + .0016, M); nA, nB = _norm2(A), _norm2(B); hala = rodzaj in ("IC", "TF"); wb = .0026 if hala else .0018; mi = .75 if hala else .30; B[:, [0, 2]] = B[:, [0, 2]] * (1 - mi) + A[:, [0, 2]] * mi; PO = [obrys(D, lambda z, q=q: .0016 + (hT(z) - .0016) * q, M) for q in (.68, .34)];
    for q_, o_ in zip((.68, .34), PO): o_[:, [0, 2]] = o_[:, [0, 2]] * (1 - mi) + (A * q_ + B * (1 - q_))[:, [0, 2]] * mi
    nB = _norm2(B); gr = .0062 if rodzaj == "IC" else .0056 if rodzaj == "TF" else .0044; up = np.array([0, 1.0, 0])
    # rant na czubku szerszy — noski brył różnią się kształtem
    def rz(O, n, wy, dy, y=None): Q = O + n * (wy + (wy > 0) * (.0024 if hala else .0012) * sm(.262, .290, O[:, 2]))[:, None]; Q[:, 1] = (O[:, 1] if y is None else y) + dy; return Q
    yB = y_f(np.clip(B[:, 2], 0, .302)); cz = B * np.array([.0, 1, 1]) ; os_ = np.stack([0 * B[:, 0], yB, np.clip(B[:, 2], .018, .284)], 1)
    R = [rz(A, nA, -.0034, -.0032), rz(A, nA, wb - .0006, .0002), rz(A, nA, wb, -.0008)] + [rz(q, _norm2(q), wb + .0003, 0) for q in PO] + [rz(B, nB, wb + .0001, .0004, yB), rz(B, nB, wb - .0003, -gr + .0012, yB), rz(B, nB, -.0004, -gr, yB)]
    for t, dy in ((.28, .0), (.62, .0006), (1.0, .0010)): Q = rz(B, nB, -.0004, 0, yB) * (1 - t) + os_ * t; Q[:, 1] = y_f(np.clip(Q[:, 2], 0, .302)) - gr + dy; R.append(Q)
    P = np.concatenate(R); I = []; n = len(R)
    for r in range(n - 1):
        for i in range(M): a, b, c, d = r * M + i, r * M + (i + 1) % M, (r + 1) * M + (i + 1) % M, (r + 1) * M + i; I += [(a, b, c), (a, c, d)]
    I = np.array(I); PP, IK, o = [P], [], len(P); lista = _tf(D) if rodzaj == "TF" else UKLADY[rodzaj]; SG = {0: 14, 1: 14, 2: 14, 3: 10, 4: 5, 5: 12}
    for z, x, ob, r in lista:
        bz, bx, tz, tx, hh = KSZTALT[r]; ns = SG[r]; f = np.linspace(0, 2 * np.pi, ns, endpoint=False) + (np.pi / 4 if ns < 6 else 0); w = 2 / (3.0 if r in (0, 5) else 2.0); c, s_ = np.sign(np.cos(f)) * np.abs(np.cos(f)) ** w, np.sign(np.sin(f)) * np.abs(np.sin(f)) ** w; a = np.radians(ob); y0 = float(y_f(np.clip(z, 0, .302))) - gr + .0012; pr = [(1.22, 0, 0), (1.0, .0016, 0)] if r != 4 else [(1.0, 0, 0)]
        pier = [(bz / 2 * m, bx / 2 * m, d) for m, d, _ in pr] + ([(tz / 2 * 1.04, tx / 2 * 1.05, hh - .0009), (tz / 2 * .82, tx / 2 * .80, hh)] if r != 4 else [(tz / 2, tx / 2, hh)])
        if r == 2: pier = [(bz / 2 * 1.16, bx / 2 * 1.16, 0), (bz / 2 * 1.16, bx / 2 * 1.16, .0030), (bz / 2 * .98, bx / 2 * .98, .0036), (tz / 2 * 1.02, tx / 2 * 1.02, hh - .0010), (tz / 2 * .84, tx / 2 * .84, hh)]
        b0 = o
        for rz_, rx_, d in pier: u, v = c * rz_, s_ * rx_; PP.append(np.stack([x + v * np.cos(a) + u * np.sin(a), np.full(ns, y0 - d), z + u * np.cos(a) - v * np.sin(a)], 1)); o += ns
        PP.append(np.array([[x, y0 - pier[-1][2] - (.0002 if r != 4 else 0), z]])); o += 1
        for q in range(len(pier) - 1):
            for i in range(ns): A_, B_, C_, D_ = b0 + q * ns + i, b0 + q * ns + (i + 1) % ns, b0 + (q + 1) * ns + (i + 1) % ns, b0 + (q + 1) * ns + i; IK += [(A_, C_, B_), (A_, D_, C_)]
        q = len(pier) - 1; IK += [(b0 + q * ns + i, o - 1, b0 + q * ns + (i + 1) % ns) for i in range(ns)]
    return np.concatenate(PP), I, np.array(IK, int).reshape(-1, 3)
def orientuj(P, I, srodek):
    """ścianki na zewnątrz: porównanie z kierunkiem od osi buta"""
    a, b, c = P[I[:, 0]], P[I[:, 1]], P[I[:, 2]]; n = np.cross(b - a, c - a); zl = (n * ((a + b + c) / 3 - srodek((a + b + c) / 3))).sum(1) < 0; J = I.copy(); J[zl] = J[zl][:, ::-1]; return J
def szerokosci(D, n=24):
    """połowa szerokości na wysokości rantu (bok zewnętrzny, wewnętrzny) wzdłuż buta — do dopasowania wspólnych podeszew do bryły"""
    A = obrys(D, lambda q: _HT(np.clip(q, -.01, .31)), 400); zz = np.linspace(.004, .298, n); o = []
    for v in zz: w = A[np.abs(A[:, 2] - v) < .004]; o.append((max(w[:, 0].max(), .004), max(-w[:, 0].min(), .004)) if len(w) else (.004, .004))
    return np.array(o)
ustaw("kontrola")
def pod_rantem(P, N):
    """cholewka pod rantem podeszwy cofnięta do wnętrza (3 mm) — nie przebija płyty"""
    zz = np.clip(P[..., 2], 0, .302); g = y_f(zz) + _HT(np.clip(P[..., 2], -.01, .31)); w = 1 - sm(.283, .296, P[..., 2]); return P - N * (w * .0030 * (1 - sm(-.0018, .0004, P[..., 1] - g)))[..., None] + np.array([0, 1.0, 0]) * (w * .0012 * (1 - sm(.0015, .0045, P[..., 1] - y_f(zz))))[..., None] # sam czubek bez cofania (zawijał trójkąty szczytu)
