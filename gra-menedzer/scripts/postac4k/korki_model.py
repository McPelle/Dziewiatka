# Korki postaci 4K — własny projekt od zera (grafika 4K, etap 5): kopyto z krzywych bocznych i szerokości (pierścienie superelips od noska przez
# piętę po kołnierz), sznurowana cholewka z językiem, podeszwa z kołkami FG/SG/AG/TF/IC, sznurówki z kokardą i dzianinowy kołnierz. Bez skanów i bez
# wzorów prawdziwych marek. Układ: but lewy, z od pięty (0) do noska (0,302 m), y od podłoża, x bok zewnętrzny +. Model gry: x + 0,2165, z − 0,057.
import numpy as np
from scipy.interpolate import PchipInterpolator, CubicSpline

#   zB     yB     zT     yT     bok.z  bok.w  srodek  a     nd   ng   siodlo
KLUCZE = np.array([
 [.3012, .0215, .3013, .0265, .0070, .0075, -.0075, .50, 2.0, 2.0, 0],
 [.2982, .0155, .2992, .0325, .0165, .0175, -.0073, .46, 2.1, 2.0, 0],
 [.2905, .0118, .2925, .0375, .0255, .0265, -.0064, .41, 2.5, 2.05, 0],
 [.2765, .0092, .2795, .0418, .0342, .0352, -.0048, .37, 3.2, 2.15, 0],
 [.2550, .0074, .2595, .0455, .0418, .0420, -.0030, .33, 3.9, 2.25, 0],
 [.2300, .0063, .2355, .0500, .0468, .0460, -.0014, .31, 4.2, 2.25, 0],
 [.2050, .0060, .2135, .0566, .0488, .0466, 0, .30, 4.2, 2.15, 0],
 [.1750, .0064, .1920, .0672, .0474, .0428, .0004, .31, 4.0, 2.0, 0],
 [.1400, .0080, .1745, .0802, .0436, .0376, .0010, .33, 3.8, 1.9, 0],
 [.1000, .0092, .1610, .0922, .0405, .0364, .0008, .37, 3.6, 1.86, 0],
 [.0600, .0090, .1525, .1010, .0402, .0380, .0004, .43, 3.2, 1.9, -.0005],
 [.0270, .0098, .1470, .1065, .0412, .0398, 0, .47, 2.5, 2.0, -.0030],
 [.0085, .0170, .1445, .1090, .0425, .0415, 0, .50, 2.2, 2.05, -.0075],
 [.0018, .0320, .1435, .1105, .0432, .0424, 0, .50, 2.15, 2.1, -.0130],
 [.0010, .0510, .1430, .1116, .0434, .0426, 0, .50, 2.15, 2.1, -.0195],
 [.0030, .0680, .1425, .1124, .0430, .0422, 0, .50, 2.15, 2.1, -.0262],
 [.0066, .0845, .1420, .1132, .0424, .0416, 0, .50, 2.15, 2.1, -.0325],
])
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
def jezyk(P):
    """górny brzeg: język wystaje 10 mm ponad oczka i odchyla się do przodu, narożniki listwy oczek 4 mm niżej"""
    nv, nu = P.shape[:2]; j = nu // 2; de = np.linalg.norm(np.diff(P, axis=1), axis=2); se = np.concatenate([np.zeros((nv, 1)), np.cumsum(de, 1)], 1); e = np.abs(se - se[:, j:j + 1])
    dv = np.linalg.norm(np.diff(P, axis=0), axis=2); V = np.concatenate([np.zeros((1, nu)), np.cumsum(dv, 0)]); c = V[-1:] - V; T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=2, keepdims=True) + 1e-12; N = normalne(P)
    T = T * 0.55 + np.array([0, 0.835, 0.0]) * 0.45; f = np.clip(1 - c / 0.024, 0, 1); f = f * f * (3 - 2 * f); w = 1 - _sm(0.0128, 0.0160, e); k = _sm(0.0160, 0.0185, e) * (1 - _sm(0.026, 0.050, e))
    return P + T * (f * (0.0100 * w - 0.0042 * k))[..., None] + N * (f * f * 0.0022 * w)[..., None]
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
STYLE = ["syntetyk", "dzianina", "skora"]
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

def rzezba(C, styl, sznurowana=True):
    P, e, g, c = C.P, C.e, C.g, C.c; x, y, z = P[..., 0], P[..., 1], P[..., 2]; nv, nu = x.shape; U = np.linspace(0, 1, nu)[None, :] * np.ones((nv, 1)); K = C.k[:, None] * np.ones((1, nu)); bok = np.sign(e)
    h = np.zeros_like(x); nakl = np.zeros_like(x); tk = np.zeros_like(x); nic = np.zeros_like(x)
    dt = np.hypot(np.maximum(g - G_SZN, 0), e) - pol_jezyka(g) # < 0: język, > 0: odległość od krawędzi rozcięcia
    listwa = 0.0112 # listwa z oczkami
    swob = sm(listwa + 0.001, listwa + 0.006, dt) if sznurowana else sm(-0.002, 0.004, np.hypot(np.maximum(g - 0.05, 0), e * 1.1) - 0.012)
    kol = np.exp(-((c - 0.0042) / 0.0042) ** 2)
    # pięta: usztywniony zapiętek
    yz = 0.055 - 0.043 * np.clip(z / 0.088, 0, 1.3) ** 1.7 + 0.004 * np.exp(-((z - 0.045) / 0.018) ** 2); dz = yz - y; zap = sm(-0.0004, 0.0005, dz) * (z < 0.12)
    # strefy
    przod = sm(0.150, 0.190, z) * swob; bokS = sm(0.055, 0.085, z) * (1 - sm(0.185, 0.215, z)) * sm(0.012, 0.020, y) * swob
    if styl == "syntetyk":
        h += 0.035 * np.sin(2 * np.pi * e / 0.0011) * np.sin(2 * np.pi * c / 0.0011) # splot folii
        w = U + 0.020 * np.sin(K * 7.0 + 0.6) + 0.012 * np.sin(K * 15.0) # fale opływu: od noska wachlarzem ku oczkom i pięcie
        f = (w * 58) % 1; fala = np.where(f < 0.72, f / 0.72, (1 - f) / 0.28); fala = fala * fala * (3 - 2 * fala); sila = sm(0.10, 0.22, K) * (1 - sm(0.50, 0.66, K)) * sm(0.010, 0.017, y) * swob * (0.55 + 0.45 * np.sin(U * 2 * np.pi * 3.0 + K * 9.0) ** 2)
        h += (fala - 0.5) * 0.62 * sila; nakl = np.maximum(nakl, 0)
        # boczna „płetwa” z TPU: dwa wygięte ostrza od podeszwy śródstopia ku górnym oczkom
        for q0, sz, wys in ((0.0, 0.0068, 0.9), (0.0185, 0.0042, 0.7)):
            t = np.clip((y - 0.010) / 0.062, 0, 1); zo = 0.112 + q0 + 0.050 * t ** 1.35 - 0.012 * np.sin(np.pi * t); d = np.abs(z - zo) - sz * (1 - 0.72 * t); m = (1 - sm(-0.0007, 0.0005, d)) * sm(0.0085, 0.0115, y) * (1 - sm(0.058, 0.070, y)) * swob; h += wys * m * (0.75 + 0.25 * np.clip(-d / 0.004, 0, 1)); nakl = np.maximum(nakl, m)
    elif styl == "dzianina":
        kx, ky = e / 0.0021, c / 0.00155; fx = kx % 1; v = np.abs(fx - 0.5) * 2; oc = np.cos(2 * np.pi * (ky + v * 0.5)); h += (0.16 * (1 - v ** 2) + 0.12 * oc * (1 - v ** 4)) * swob
        # wypukłe łezki strefy kontroli
        rz = np.floor(c / 0.0068); a = ((e + 0.0031 * (rz % 2)) / 0.0062) % 1 - 0.5; b = (c / 0.0068) % 1 - 0.5; r = np.hypot(a * 1.35, b * (0.92 + 0.5 * b)); sila = sm(0.165, 0.200, z) * (1 - sm(0.283, 0.296, z)) * sm(0.013, 0.020, y) * swob; h += 0.75 * sila * (1 - sm(0.20, 0.36, r)); nakl = np.maximum(nakl, 0.9 * sila * (1 - sm(0.24, 0.32, r)))
        # siatka wentylacyjna w śródstopiu
        a = ((e + 0.0014 * (np.floor(c / 0.0028) % 2)) / 0.0028) % 1 - 0.5; b = (c / 0.0028) % 1 - 0.5; h -= 0.35 * bokS * (1 - sm(0.16, 0.30, np.hypot(a, b))); tk = np.maximum(tk, 0.45 * swob)
    else:
        n = szum(0.00095, x, y, z, 1) * 0.6 + szum(0.0005, x, y, z, 2) * 0.4; h += 0.16 * (np.abs(n - 0.5) * 2) ** 0.7
        # pikowanie skóry na przodostopiu: poduszki między łukami szwów
        q = (z + 0.52 * np.sqrt(e * e + 0.013 ** 2) - 0.0115); s0, kr = 0.206, 0.0112; f = (q - s0) / kr; pas = sm(s0 - 0.001, s0 + 0.001, q) * (1 - sm(0.302, 0.306, q)) * sm(0.014, 0.022, y); fr = np.abs(f % 1 - 0.5); h += 0.95 * pas * swob * (1 - (2 * np.abs((f % 1) - 0.5)) ** 2.6)
        d = (0.5 - fr) * kr; a, b = szew(d, e); h += a * pas * swob; nic = np.maximum(nic, b * pas * swob)
        # nakładka boczna — trapez z podwójnym szwem
        t = np.clip((y - 0.010) / 0.060, 0, 1); zl, zp = 0.098 + 0.040 * t, 0.140 + 0.026 * t; d = np.maximum(zl - z, z - zp); m = (1 - sm(-0.0004, 0.0004, d)) * sm(0.0085, 0.011, y) * swob; h += 0.75 * m; nakl = np.maximum(nakl, m); a, b = szew(d + 0.0022, y); h += a * m; nic = np.maximum(nic, b * m)
    if sznurowana:
        jz = 1 - sm(-0.0013, 0.0002, dt); h = h * (1 - jz) - 2.3 * jz; tk = np.maximum(tk, jz)
        pik = np.cos(2 * np.pi * g / 0.0125) * np.cos(2 * np.pi * e / 0.0135); h += jz * (0.45 * np.clip(pik, -1, 0.6) * sm(0.004, 0.016, g) + 0.35 * sm(0.020, 0.004, g) + 0.05 * np.sin(2 * np.pi * e / 0.0013))
        li = sm(0.0001, 0.0012, dt) * (1 - sm(listwa - 0.0004, listwa + 0.0003, dt)); h += 0.8 * li; nakl = np.maximum(nakl, 0.75 * li); a, b = szew(dt - listwa + 0.0017, g + np.abs(e) * 0.2); h += a * li; nic = np.maximum(nic, b * li); a, b = szew(dt - 0.0015, g + np.abs(e) * 0.2); h += a * li * 0.8; nic = np.maximum(nic, b * li)
        for i in range(OCZKA):
            go, eo = oczko(i); r = np.hypot(g - go, np.abs(e) - eo); h += 0.35 * np.exp(-((r - 0.0030) / 0.0007) ** 2) - 2.0 * (1 - sm(0.0019, 0.0025, r)); tk = np.maximum(tk, 1 - sm(0.0019, 0.0025, r))
    else: # bez sznurówek: elastyczna wstawka z żeberkami
        r = np.hypot(np.maximum(g - 0.052, 0), e * 1.05) - 0.0195; w = 1 - sm(-0.0006, 0.0006, r); h = h * (1 - w) + w * (-0.7 + 0.55 * np.cos(2 * np.pi * g / 0.0042)); tk = np.maximum(tk, w); a, b = szew(r - 0.0020, g + np.abs(e)); h += a; nic = np.maximum(nic, b)
    if styl == "skora": a, b = szew(dz - 0.0021, z); h += 0.75 * zap + a * zap; nic = np.maximum(nic, b * zap); nakl = np.maximum(nakl, zap)
    else: h += zap * (1.0 + 0.35 * np.sin(np.clip(dz / 0.013, 0, 3.0) * np.pi * 2) * sm(0.002, 0.006, dz)); nakl = np.maximum(nakl, zap); tk = tk * (1 - zap)
    # obszycie i wyściółka kołnierza (poza językiem)
    poza = sm(0.0005, 0.003, dt) if sznurowana else 1.0
    h += 1.15 * kol * poza * (1 - zap * 0.6); a, b = szew(c - 0.0098, e + z); h += a * poza * (1 - nakl); nic = np.maximum(nic, b * poza * (1 - nakl)); tk = np.maximum(tk, (1 - sm(0.0075, 0.0088, c)) * poza)
    return h, np.clip(nakl, 0, 1), np.clip(tk, 0, 1), np.clip(nic, 0, 1)

# ——— kosc: punkty na powierzchni (sznurówki)
def punkt(C, g, e, h):
    """położenie i normalna w odległości g od szczytu języka i e od grzbietu (+ zewnątrz), h nad powierzchnią (m); wektorowo"""
    g, e, h = np.broadcast_arrays(np.asarray(g, float), np.asarray(e, float), np.asarray(h, float)); o = np.zeros(g.shape + (3,)); nn = np.zeros_like(o); G = C.G
    for q in np.ndindex(g.shape):
        t = np.interp(g[q], G[::-1], np.arange(len(G))[::-1]); i = int(min(len(G) - 2, max(0, np.floor(t)))); f = t - i; P = N = 0
        for w, r in ((1 - f, i), (f, i + 1)):
            u = np.interp(-e[q], -C.e[r], np.arange(C.e.shape[1])); a = int(min(C.e.shape[1] - 2, max(0, np.floor(u)))); v = u - a; P = P + w * ((1 - v) * C.P[r, a] + v * C.P[r, a + 1]); N = N + w * ((1 - v) * C.N[r, a] + v * C.N[r, a + 1])
        N = N / np.linalg.norm(N); o[q] = P + N * h[q]; nn[q] = N
    return o, nn

def tasma(S, N, szer=0.0056, gr=0.0016, skret=None):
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
            t = np.linspace(0, 1, n); e = s_ * (e0 * (1 - t) - e1 * t); g = g0 + (g1 - g0) * (0.5 - 0.5 * np.cos(np.pi * t)) * 0.55 + (g1 - g0) * t * 0.45; h = 0.0009 + 0.0016 * np.exp(-((t - 0.5) / 0.16) ** 2) * nad + 0.0006 * np.sin(np.pi * t); h[0] = h[-1] = -0.0016; h[1] = h[-2] = 0.0004 + 0.0006; S, N = punkt(C, g, e, h); cz.append(tasma(S, N))
    g0, e0 = oczko(0); t = np.linspace(0, 1, n); S, N = punkt(C, g0 - 0.0015 * np.sin(np.pi * t), e0 * (1 - 2 * t), np.where((t == 0) | (t == 1), -0.0016, 0.0024)); cz.append(tasma(S, N)) # poprzeczka pod węzłem
    for s_ in (1, -1): # pętle i końcówki kokardy
        S = splot([(g0 + 0.001, 0, .0042), (g0 - .001, s_ * .010, .0080), (g0 + .004, s_ * .022, .0092), (g0 + .013, s_ * .0335, .0060), (g0 + .0205, s_ * .0350, .0034), (g0 + .0190, s_ * .0265, .0028), (g0 + .0095, s_ * .0140, .0034), (g0 + .0015, s_ * .0020, .0040)], 22); Q, N = punkt(C, S[:, 0], S[:, 1], S[:, 2]); cz.append(tasma(Q, N, .0052, .0015, np.linspace(0, s_ * 0.5, len(S))))
        S = splot([(g0 + .001, 0, .0048), (g0 + .007, s_ * .008, .0072), (g0 + .018, s_ * .0145, .0058), (g0 + .031, s_ * .0190, .0036), (g0 + .042, s_ * .0265, .0022)], 13); Q, N = punkt(C, S[:, 0], S[:, 1], S[:, 2]); cz.append(tasma(Q, N, .0050, .0014, np.linspace(0, s_ * -0.35, len(S))))
    t = np.linspace(-1, 1, 7); S, N = punkt(C, g0 + 0.0052 * t, 0.0018 * t, 0.0052 + 0.0022 * (1 - t * t)); cz.append(tasma(S, N, .0082, .0036)) # węzeł
    P, I, U, o = [], [], [], 0
    for p, i, u in cz: P.append(p); I.append(i + o); U.append(u); o += len(p)
    return np.concatenate(P), np.concatenate(I), np.concatenate(U)

# ——— podeszwa
_ZF = np.array([0, .05, .10, .14, .175, .205, .23, .255, .2765, .2905, .302]); _YF = np.array([.0086, .0085, .0089, .0079, .0064, .0060, .0063, .0074, .0092, .0118, .0165]); y_f = PchipInterpolator(_ZF, _YF)
_HT = PchipInterpolator([-.01, .0, .03, .075, .105, .15, .19, .25, .285, .31], [.0125, .0125, .0110, .0070, .0072, .0052, .0040, .0042, .0060, .0066])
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
BRYLY = {0: (.0128, .0088, .0090, .0046, .0118), 1: (.0098, .0098, .0062, .0062, .0108), 2: (.0118, .0118, .0084, .0084, .0142), 3: (.0088, .0088, .0056, .0056, .0078), 4: (.0062, .0062, .0044, .0044, .0036)}
def podeszwa(D, rodzaj, M=84):
    """płyta z rantem i kołki: P, I płyty, I kołków"""
    hT = lambda z: _HT(np.clip(z, -.01, .31)) + (.0035 if rodzaj == "IC" else .0008 if rodzaj == "TF" else 0); A = obrys(D, hT, M); B = obrys(D, lambda z: 0 * z + .0016, M); nA, nB = _norm2(A), _norm2(B); gr = .0062 if rodzaj == "IC" else .0050 if rodzaj == "TF" else .0040; up = np.array([0, 1.0, 0])
    def rz(O, n, wy, dy, y=None): Q = O + n * wy; Q[:, 1] = (O[:, 1] if y is None else y) + dy; return Q
    yB = y_f(np.clip(B[:, 2], 0, .302)); cz = B * np.array([.0, 1, 1]) ; os_ = np.stack([0 * B[:, 0], yB, np.clip(B[:, 2], .018, .284)], 1)
    R = [rz(A, nA, -.0026, .0001), rz(A, nA, .0009, .0001), rz(A, nA, .0014, -.0010), rz(B, nB, .0016, .0004, yB), rz(B, nB, .0012, -gr + .0012, yB), rz(B, nB, -.0004, -gr, yB)]
    for t, dy in ((.28, .0), (.62, .0006), (1.0, .0010)): Q = rz(B, nB, -.0004, 0, yB) * (1 - t) + os_ * t; Q[:, 1] = y_f(np.clip(Q[:, 2], 0, .302)) - gr + dy; R.append(Q)
    P = np.concatenate(R); I = []; n = len(R)
    for r in range(n - 1):
        for i in range(M): a, b, c, d = r * M + i, r * M + (i + 1) % M, (r + 1) * M + (i + 1) % M, (r + 1) * M + i; I += [(a, b, c), (a, c, d)]
    I = np.array(I); PP, IK, o = [P], [], len(P); lista = _tf(D) if rodzaj == "TF" else UKLADY[rodzaj]; SG = {0: 14, 1: 14, 2: 14, 3: 10, 4: 5}
    for z, x, ob, r in lista:
        bz, bx, tz, tx, hh = BRYLY[r]; ns = SG[r]; f = np.linspace(0, 2 * np.pi, ns, endpoint=False) + (np.pi / 4 if ns < 6 else 0); w = 2 / (3.0 if r == 0 else 2.0); c, s_ = np.sign(np.cos(f)) * np.abs(np.cos(f)) ** w, np.sign(np.sin(f)) * np.abs(np.sin(f)) ** w; a = np.radians(ob); y0 = float(y_f(np.clip(z, 0, .302))) - gr + .0012; pr = [(1.22, 0, 0), (1.0, .0016, 0)] if r != 4 else [(1.0, 0, 0)]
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
