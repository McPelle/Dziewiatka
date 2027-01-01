# Szafa osób na meczu (plan 9.6): mapy ubrań cywilnych i służbowych — własny projekt od zera, bez wzorów prawdziwych marek. Dla każdego rodzaju dwie mapy wspólne
# dla wszystkich osób: „n” (normalna + zagłębienia) i „m” (R — druga barwa, G — taśma odblaskowa / metal, B — nić i szczelina). Barwy, napisy i numery daje gra.
# Układ góry: przód (640 px) | tył (640 px) | rękaw (256 px) × 768 px; x ±0,30 m, y 0,90–1,62 m; rękaw: od barku (góra) do nadgarstka, dookoła osi ramienia.
# Układ spodni: przód (320) | tył (320) × 1024 px; jedna nogawka od środka kroku na zewnątrz 0–0,32 m, y 0,06–1,084 m. Użycie: python3 odziez_mapy.py <katalog wyjściowy> [rodzaj …]
import sys, os, numpy as np
from PIL import Image
WY = sys.argv[1]; os.makedirs(WY, exist_ok=True)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def rozmyj(a, s):
    if s <= 0: return a
    r = int(3 * s) + 1; k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum(); p = np.pad(a, r, mode="edge"); p = np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), 0, p); return np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), 1, p)
class Pole:
    """pole wysokości (mm) i maski na siatce (x w m, y w m)"""
    def __init__(s, w, h, x0, x1, y0, y1, ziarno): s.X, s.Y = np.meshgrid(np.linspace(x0, x1, w), np.linspace(y1, y0, h)); s.px = (x1 - x0) / w; s.H = np.zeros((h, w)); s.R = np.zeros((h, w)); s.G = np.zeros((h, w)); s.B = np.zeros((h, w)); s.r = np.random.default_rng(ziarno)
    def szew(s, d, gl=.55, sz=.0012, m=1.0): s.H -= gl * np.exp(-(d / sz) ** 2) * m; s.B = np.maximum(s.B, .55 * np.exp(-(d / (sz * .8)) ** 2) * m)
    def nic(s, d, wz, m=1.0, krok=.0034, sila=1.0): f = np.abs((wz / krok) % 1 - .5) * krok; n = np.exp(-(d / .0006) ** 2) * (1 - sm(.0009, .0013, f)) * m; s.H += .25 * n - .22 * np.exp(-(d / .0016) ** 2) * m; s.B = np.maximum(s.B, n * sila)
    def plat(s, d, wys, kolor=0, m=1.0): k = sm(-.0004, .0006, d) * m; s.H += wys * k; s.R = np.maximum(s.R, k * kolor) if kolor else s.R; return k # d > 0: wewnątrz łaty
    def faldy(s, ile, ob, kat, dl, sz, wys, m=1.0):
        """ukośne, nierówne fałdy: ob = (x0, x1, y0, y1) — środki, kat (°) ± rozrzut, długość i szerokość (m), wysokość (mm)"""
        for _ in range(ile):
            x, y = s.r.uniform(ob[0], ob[1]), s.r.uniform(ob[2], ob[3]); a = np.radians(s.r.normal(*kat)); L = s.r.uniform(*dl) / 2; w = s.r.uniform(*sz); h = s.r.uniform(*wys); u = (s.X - x) * np.cos(a) + (s.Y - y) * np.sin(a); v = -(s.X - x) * np.sin(a) + (s.Y - y) * np.cos(a) + .22 * L * np.sin(u / L * s.r.uniform(1.2, 2.4) + s.r.uniform(0, 6)) * s.r.uniform(.2, .8)
            okno = np.exp(-(u / L) ** 2 * 1.4) * np.clip(1 - np.abs(u) / (1.6 * L), 0, 1); s.H += h * m * okno * (np.exp(-(v / w) ** 2) - .45 * np.exp(-((v + 1.9 * w) / (1.3 * w)) ** 2))
    def szum(s, sk, wys): n = s.r.normal(size=s.H.shape); n = rozmyj(n, sk / s.px); s.H += wys * n / (n.std() + 1e-9) * .5
    def zapisz(s): h = s.H * 1e-3; gx = np.gradient(h, axis=1) / s.px; py = np.abs(s.Y[0, 0] - s.Y[1, 0]); gy = -np.gradient(h, axis=0) / py; w = 1 / np.sqrt(1 + gx ** 2 + gy ** 2); wk = np.clip((s.H - rozmyj(s.H, .006 / s.px)) / 2.2, -1, 1); ao = np.clip(.86 + .5 * np.minimum(wk, 0) + .14 * np.maximum(wk, 0), 0, 1); return np.stack([.5 - .5 * gx * w, .5 - .5 * gy * w, ao], -1), np.clip(np.stack([s.R, s.G, s.B], -1), 0, 1)
SX = .30; Y0, Y1 = .90, 1.62; HEM = .955 # dół kurtki i bluzy (niżej niż koszulka)
def gora(z): return Pole(640, 768, -SX, SX, Y0, Y1, z), Pole(640, 768, -SX, SX, Y0, Y1, z + 1), Pole(256, 768, 0, 1, 0, .60, z + 2) # rękaw: X — obwód 0..1, Y — odległość od nadgarstka (m)
def szwy_gory(F, T, zamek=True):
    for P in (F, T): a = np.abs(P.X); P.szew(a - (.197 - .02 * sm(1.30, 1.48, P.Y)), m=sm(1.30, 1.34, P.Y) * (P.Y < 1.56)); P.szew(P.Y - (1.545 - .32 * a), gl=.4, m=(a > .06) * (a < .21)) # wszycie rękawa, szew barku
    if zamek: a = np.abs(F.X); F.plat(.0062 - a, .5, .0); F.szew(a - .0062, .4, .0009); f = (F.Y / .0030) % 1; z = a < .0021; F.H += z * (.8 * (np.abs(f - .5) < .27)); F.G = np.maximum(F.G, z * .8); F.B = np.maximum(F.B, (a > .0021) * (a < .0060) * .5)
def luzne_faldy(F, T, R, k=1.0, dol=True): # dol — poziome fałdy nad ściągaczem albo brzegiem kurtki; marynarka i płaszcz ich nie mają
    for zn in (-1, 1): F.faldy(7, (min(zn * .06, zn * .17), max(zn * .06, zn * .17), 1.12, 1.34), (90 - zn * 34, 9), (.10, .22), (.006, .013), (.8 * k, 2.2 * k)); T.faldy(6, (min(zn * .05, zn * .16), max(zn * .05, zn * .16), 1.08, 1.32), (90 + zn * 26, 10), (.10, .24), (.006, .014), (.8 * k, 2.0 * k))
    for P in (F, T): (P.faldy(9, (-.17, .17, HEM + .03, HEM + .11), (4, 14), (.06, .16), (.005, .010), (.9 * k, 2.2 * k)) if dol else None); P.szum(.030, .5 * k)
    R.X = R.X * .30; R.px = .30 / 256; R.faldy(12, (0, .30, .20, .34), (8, 24), (.05, .13), (.005, .010), (1.0 * k, 2.4 * k)); R.faldy(8, (0, .30, .03, .12), (0, 14), (.06, .16), (.005, .009), (1.0 * k, 2.2 * k)); R.faldy(7, (0, .30, .40, .56), (40, 20), (.08, .16), (.007, .013), (.8 * k, 1.8 * k)); R.szum(.025, .4 * k)
def sciagacz(P, d, wys, m=1.0, krok=.0045, os=None): k = sm(0, .0012, d) * m; o = P.X if os is None else os; P.H = P.H * (1 - .75 * k) + k * (wys + .55 * np.cos(2 * np.pi * o / krok)); P.szew(d, .7, .0014, m); P.R = np.maximum(P.R, k * .0)
def kieszen_skosna(P, zn, y=1.045): # góra wlotu ku środkowi, dół ku bokowi — tak wchodzi dłoń (wzór: kurtki trenerów; dawniej skos był odwrotny)
    u, v = -(P.X * zn - .122) * np.cos(1.22) + (P.Y - y) * np.sin(1.22), (P.X * zn - .122) * np.sin(1.22) + (P.Y - y) * np.cos(1.22); m = np.abs(u) < .070; P.plat(np.minimum(.007 - np.abs(v), .071 - np.abs(u)), .6); P.szew(v, 1.0, .0011, m); P.nic(np.abs(v) - .0055, u, m)
def kurtka(z=11, puch=False):
    F, T, R = gora(z)
    if puch: # puchówka: poziome komory
        for P in (F, T): f = ((P.Y - .02 * np.cos(P.X * 9)) / .062) % 1; P.H += 7.0 * np.sqrt(np.clip(1 - (2 * f - 1) ** 2, 0, 1)); P.szew(np.minimum(f, 1 - f) * .062, .8, .0014); P.faldy(46, (-.2, .2, HEM, 1.52), (88, 26), (.02, .05), (.003, .006), (.5, 1.5)); P.szum(.012, .5)
        R.X = R.X * .30; R.px = .30 / 256; f = (R.Y / .060) % 1; R.H += 6.0 * np.sqrt(np.clip(1 - (2 * f - 1) ** 2, 0, 1)); R.szew(np.minimum(f, 1 - f) * .060, .8, .0014); R.faldy(40, (0, .30, .02, .56), (88, 26), (.02, .05), (.003, .006), (.5, 1.4)); szwy_gory(F, T)
    else:
        luzne_faldy(F, T, R); szwy_gory(F, T); [kieszen_skosna(F, zn) for zn in (-1, 1)]
        for P in (F, T): d = P.Y - (1.415 + .05 * np.abs(P.X)); P.szew(d, m=(np.abs(P.X) < .19)); P.nic(d - .0045, P.X, np.abs(P.X) < .19)
    for P in (F, T): P.szew(P.Y - (HEM + .028), .6); P.nic(P.Y - (HEM + .032), P.X)
    R.szew(R.Y - .030, .6); R.nic(R.Y - .034, R.X); return F, T, R
def bluza(z=31):
    F, T, R = gora(z); luzne_faldy(F, T, R, 1.35); szwy_gory(F, T, False); a = np.abs(F.X); gk = 1.135; dk = HEM + .055
    d = np.minimum(np.minimum(gk - F.Y, F.Y - dk), .135 - .062 * sm(dk + .02, gk, F.Y) - a); F.plat(d, 1.3); F.nic(d - .005, F.Y + a, d > 0); F.szew(d, .7, .0014, (F.Y > dk - .001)) # kieszeń „kangur”
    for P in (F, T): sciagacz(P, HEM + .052 - P.Y, .6)
    sciagacz(R, .060 - R.Y, .5)
    for zn in (-1, 1): x0 = zn * (.030 + .004 * np.sin(F.Y * 60 + zn)); d = np.abs(F.X - x0); m = (F.Y > 1.345 + .014 * zn) * (F.Y < 1.535); k = np.sqrt(np.clip(1 - (d / .0030) ** 2, 0, 1)) * m; F.H += 2.6 * k; F.R = np.maximum(F.R, (d < .0030) * m) # sznurki kaptura
    return F, T, R
def sweter(z=51):
    F, T, R = gora(z); luzne_faldy(F, T, R, 1.1); szwy_gory(F, T, False)
    for P in (F, T): sciagacz(P, HEM + .055 - P.Y, .6)
    sciagacz(R, .065 - R.Y, .5); return F, T, R
def kamizelka(z=71):
    """kamizelka odblaskowa na kurtce: dwa pasy poprzeczne, dwa przez barki, ciemna lamówka, rzep z przodu; rękaw — kurtka pod spodem"""
    F, T, R = gora(z); luzne_faldy(F, T, R, .9)
    for P in (F, T):
        a = np.abs(P.X); br = .188 - .030 * sm(1.24, 1.40, P.Y) + .012 * sm(1.46, 1.56, P.Y); d = br - a; k = sm(-.0005, .0007, d); P.H += 2.4 * k; P.R = np.maximum(P.R, 1 - k); lam = k * (1 - sm(.0085, .0092, d)); P.R = np.maximum(P.R, lam); P.nic(d - .0070, P.Y, k); dol = P.Y - (HEM + .009); P.R = np.maximum(P.R, 1 - sm(-.0004, .0004, dol))
        w = k * (1 - lam); pas = np.maximum(np.maximum(np.abs(P.Y - 1.075) < .025, np.abs(P.Y - 1.215) < .025), (np.abs(a - .105) < .025) * (P.Y > 1.215)) * w * (P.Y < 1.53); P.G = np.maximum(P.G, pas); P.H += .35 * pas; [P.nic(np.abs(P.Y - y) - .0225, P.X, w) for y in (1.075, 1.215)]; P.nic(np.abs(a - .105) - .0225, P.Y, w * (P.Y > 1.24))
    F.plat(.018 - np.abs(F.X), .8); F.nic(np.abs(F.X) - .0155, F.Y); F.szew(F.X - .018, .8); d = np.minimum(.040 - np.abs(F.X + .105), .030 - np.abs(F.Y - 1.30)); F.H += 0 * d; R.R[:] = 1
    a = np.abs(F.X); F.R = np.maximum(F.R, sm(-.0006, .0006, F.Y - 1.478 - .95 * a) * (a < .125)); d = np.abs(F.Y - 1.472 - .95 * a); lam = (d < .006) * (a < .125); F.R = np.maximum(F.R, lam); F.H += .6 * lam; F.G *= 1 - np.maximum(lam, F.R) * (F.Y > 1.45); T.R = np.maximum(T.R, sm(-.0006, .0006, T.Y - 1.598) * (np.abs(T.X) < .125)); return F, T, R # dekolt w szpic: widać kurtkę pod spodem
def mundur(z=91):
    """mundur służby: kieszenie z patkami na piersi, naramienniki, pas główny, rzepy na napis"""
    F, T, R = gora(z); luzne_faldy(F, T, R, .9); szwy_gory(F, T)
    for zn in (-1, 1): x = F.X * zn; d = np.minimum(.048 - np.abs(x - .092), .062 - np.abs(F.Y - 1.275)); F.plat(d, 1.0); F.nic(d - .004, F.X + F.Y, d > 0); p = np.minimum(.050 - np.abs(x - .092), np.minimum(1.342 - F.Y, F.Y - (1.300 - .016 * (1 - np.abs(x - .092) / .05)))); F.plat(p, 1.2); F.szew(p, .8, .0013, (p > -.002)); F.nic(p - .004, F.X + F.Y, p > 0); g = np.hypot(x - .092, F.Y - 1.306); F.H += 1.2 * (g < .0055); F.B = np.maximum(F.B, (np.abs(g - .0055) < .0012) * .8)
    for P in (F, T): a = np.abs(P.X); d = np.minimum(.018 - np.abs(P.Y - (1.552 - .30 * a)), np.minimum(a - .075, .205 - a)); P.plat(d, 1.2); P.nic(d - .003, P.X, d > 0); b = np.abs(P.Y - 1.035) - .023; k = sm(.0006, -.0006, b); P.H = P.H * (1 - .7 * k) + 3.0 * k; P.B = np.maximum(P.B, k * .92); P.R = np.maximum(P.R, 0)
    d = np.minimum(.022 - np.abs(F.X), .020 - np.abs(F.Y - 1.035)); F.plat(d, 1.5); F.G = np.maximum(F.G, sm(0, .001, d) * .35)
    for zn in (-1, 1): d = np.minimum(.030 - np.abs(F.X * zn - .125), .038 - np.abs(F.Y - 1.020)); F.H += 7 * sm(0, .006, d); F.B = np.maximum(F.B, sm(0, .001, d) * .9) # ładownice przy pasie
    R.szew(R.Y - .035, .6); R.nic(R.Y - .039, R.X); return F, T, R
def odl(P, pkt): # odległość od łamanej (m)
    d = np.full(P.X.shape, 9.0)
    for (x1, y1), (x2, y2) in zip(pkt, pkt[1:]): l = (x2 - x1) ** 2 + (y2 - y1) ** 2; t = np.clip(((P.X - x1) * (x2 - x1) + (P.Y - y1) * (y2 - y1)) / l, 0, 1); d = np.minimum(d, np.hypot(P.X - x1 - t * (x2 - x1), P.Y - y1 - t * (y2 - y1)))
    return d
def marynarka(z=111):
    """marynarka: to, co jest wszyte w tkaninę — zaszewki, szwy, luźne fałdy — i miękki cień wokół klap, kołnierza i patek (te części mają własną siatkę: three/marynarka4k.ts);
    R — koszula w wycięciu, B — krawat (>0,75) i cień przy brzegach: dla dalszych planów, gdzie klap w siatce już nie ma. Linie jak KROJ_MARYNARKI."""
    F, T, R = gora(z); luzne_faldy(F, T, R, .55, False); a = np.abs(F.X); y0, xg, yg, zk = 1.139, .0575, 1.516, .012
    u = np.clip((F.Y - y0) / (yg - y0), 0, 1); wyc = np.where(F.Y < yg, -zk + (xg + zk) * u ** .98, xg + .35 * (F.Y - yg)); w = sm(.0007, -.0007, a - wyc) * (F.Y > y0); F.R = np.maximum(F.R, w)
    kr = .0150 + .0245 * sm(0, .72, (1.564 - F.Y) / .434); k = sm(.0007, -.0007, a - kr) * w * (F.Y < 1.603); F.B = np.maximum(F.B, k)
    LUK = [(-.014, 1.138), (.010, 1.151), (.036, 1.186), (.066, 1.250), (.096, 1.328), (.120, 1.402), (.136, 1.462), (.0983, 1.4956), (.124, 1.509), (.128, 1.545)]
    for zn in (-1, 1): d = odl(F, [(zn * x, y) for x, y in LUK]); F.B = np.maximum(F.B, (.52 * np.exp(-(d / .0032) ** 2) + .16 * np.exp(-(d / .009) ** 2)) * (1 - w) * (1 - .8 * (F.X * zn < 0) * (F.Y < 1.19))) # brzeg klapy, czubek, wcięcie i kołnierz
    for zn in (-1, 1):
        x = F.X * zn; c = np.minimum(.071 - np.abs(x - .118), .025 - np.abs(F.Y - (1.004 + .10 * (x - .118)))); F.B = np.maximum(F.B, .55 * np.exp(-(np.minimum(np.abs(c), np.abs(c + .002)) / .0030) ** 2)) # patki
        F.szew(x - .090 - .012 * sm(1.10, 1.30, F.Y), .32, .0011, sm(1.035, 1.05, F.Y) * sm(1.315, 1.29, F.Y)) # zaszewka przodu
    c = np.minimum(.049 - np.abs(F.X - .106), .0115 - np.abs(F.Y - (1.338 + .16 * (F.X - .106)))); F.B = np.maximum(F.B, .5 * np.exp(-(c / .0026) ** 2)) # butonierka
    for y in (1.128, 1.026): g = np.hypot(F.X, F.Y - y); F.B = np.maximum(F.B, .7 * sm(.0135, .0095, g))
    F.B = np.maximum(F.B, .5 * np.exp(-((F.X + .0175) / .0026) ** 2) * (F.Y < 1.135)); T.szew(T.X, .42, .0012); T.B = np.maximum(T.B, .5 * np.exp(-((T.X - .002) / .0028) ** 2) * (T.Y < 1.085)) # brzeg poły, szew pleców i rozcięcie
    for P in (F, T): b = np.abs(P.X); P.szew(b - (.197 - .02 * sm(1.30, 1.48, P.Y)), .45, m=sm(1.30, 1.34, P.Y) * (P.Y < 1.56)); P.szew(P.Y - (1.545 - .32 * b), .28, m=(b > .115) * (b < .205))
    R.szew(R.X - .279, .42, .0012, (R.Y < .50)); return F, T, R
def plaszcz(z=131):
    """płaszcz na garnitur: wielkie, miękkie fałdy grubej wełny, szew pleców, wszycie rękawa; cień wokół klap i krawędź zakładu. Linie jak KROJ_PLASZCZA (three/marynarka4k.ts); poły od bioder w dół mają własną siatkę."""
    F, T, R = gora(z); luzne_faldy(F, T, R, .7, False); a = np.abs(F.X); y0, xg, yg, zk = 1.275, .0640, 1.520, .014
    for P in (F, T): P.faldy(7, (-.17, .17, 1.02, 1.30), (82, 12), (.16, .30), (.014, .026), (.8, 1.8))
    u = np.clip((F.Y - y0) / (yg - y0), 0, 1); wyc = np.where(F.Y < yg, -zk + (xg + zk) * u ** .98, xg + .35 * (F.Y - yg)); w = sm(.0007, -.0007, a - wyc) * (F.Y > y0); F.R = np.maximum(F.R, w)
    kr = .0150 + .0245 * sm(0, .72, (1.564 - F.Y) / .434); k = sm(.0007, -.0007, a - kr) * w * (F.Y < 1.603); F.B = np.maximum(F.B, k)
    LUK = [(-.016, 1.274), (.012, 1.288), (.044, 1.318), (.082, 1.362), (.120, 1.408), (.149, 1.452), (.1082, 1.4912), (.134, 1.507), (.137, 1.545)]
    for zn in (-1, 1): d = odl(F, [(zn * x, y) for x, y in LUK]); F.B = np.maximum(F.B, (.52 * np.exp(-(d / .0036) ** 2) + .16 * np.exp(-(d / .010) ** 2)) * (1 - w) * (1 - .8 * (F.X * zn < 0) * (F.Y < 1.31)))
    for y in (1.262, 1.142, 1.022): g = np.hypot(F.X, F.Y - y); F.B = np.maximum(F.B, .7 * sm(.0145, .0105, g))
    F.B = np.maximum(F.B, .5 * np.exp(-((F.X + .0175) / .0028) ** 2) * (F.Y < 1.272)); T.szew(T.X, .5, .0013); T.B = np.maximum(T.B, .5 * np.exp(-((T.X - .002) / .0030) ** 2) * (T.Y < 1.085))
    for P in (F, T): b = np.abs(P.X); P.szew(b - (.197 - .02 * sm(1.30, 1.48, P.Y)), .5, m=sm(1.30, 1.34, P.Y) * (P.Y < 1.56)); P.szew(P.Y - (1.545 - .32 * b), .3, m=(b > .125) * (b < .205))
    R.szew(R.X - .279, .45, .0013, (R.Y < .50)); R.szew(R.Y - .038, .3, .0012); return F, T, R
def spodnie(rodz, z):
    P = [Pole(320, 1024, 0, .32, .06, 1.084, z + i) for i in (0, 1)]
    for i, Q in enumerate(P):
        k = {"jeansy": 1.0, "garnitur": .45, "bojowki": .95, "dresy": 1.15}[rodz]; Q.faldy(9, (.03, .22, .10, .22), (4, 10), (.08, .18), (.006, .011), (1.4 * k, 3.2 * k)); Q.faldy(8, (.03, .22, .44, .60), (0 if i else 8, 16), (.07, .16), (.005, .010), (.8 * k, (2.4 if i else 1.5) * k)); Q.faldy(7, (.02, .16, .84, 1.00), (28 if i == 0 else -20, 12), (.08, .16), (.006, .011), (.8 * k, 2.0 * k)); Q.faldy(6, (.05, .22, .62, .84), (80, 14), (.12, .26), (.009, .016), (.5 * k, 1.2 * k)); Q.szum(.03, .5 * k)
        if rodz != "garnitur": Q.szew(Q.Y - .088, .5); Q.nic(Q.Y - .096, Q.X) # spodnie od garnituru: dół podszyty od środka, bez widocznej nici
        p = sm(-.0004, .0006, Q.Y - 1.035); Q.H += .9 * p; Q.szew(Q.Y - 1.035, .7)
    F, T = P
    if rodz == "jeansy":
        d = np.hypot(F.X - .215, (F.Y - 1.035) * 1.1) - .088; m = (F.Y < 1.034) * (F.X < .21); F.szew(d, 1.0, .0012, m); F.nic(d - .004, np.arctan2(F.Y - 1.03, F.X - .2) * .09, m); F.nic(d - .010, np.arctan2(F.Y - 1.03, F.X - .2) * .09, m)
        x = .030 * sm(.90, .93, F.Y); F.nic(F.X - x, F.Y, (F.Y > .89) * (F.Y < 1.034)); F.nic(F.X - x - .006, F.Y, (F.Y > .89) * (F.Y < 1.034)); d = np.minimum(.066 - np.abs(T.X - .105), np.minimum(.985 - T.Y, T.Y - (.852 - .022 * (1 - np.abs(T.X - .105) / .066)))); T.plat(d, .9); T.nic(d - .004, T.X + T.Y, d > 0); T.nic(d - .010, T.X + T.Y, d > 0)
        for Q in P: Q.R = np.maximum(Q.R, (.85 * np.exp(-((Q.X - .095) / .055) ** 2) * (np.exp(-((Q.Y - .74) / .13) ** 2) + .55 * np.exp(-((Q.Y - .50) / .07) ** 2))) * (1 if Q is F else .55)); Q.R *= .75 + .5 * rozmyj(Q.r.random(Q.R.shape), 4) # przetarcia
    if rodz == "garnitur":
        KY = [.06, .12, .24, .30, .36, .42, .48, .54, .60, .66, .72, .78, .84, .90, .96, 1.02]; KX = [.214, .211, .206, .200, .193, .184, .175, .168, .153, .143, .137, .133, .126, .119, .108, .100] # kant: środek nogawki na tej wysokości (pomiar siatki w pozie spoczynkowej)
        for i, Q in enumerate(P): d = np.abs(Q.X - np.interp(Q.Y, KY, KX)); Q.H += (2.1 if i == 0 else 1.7) * np.exp(-d / .0042) * sm(.96, .88, Q.Y) + .8 * np.exp(-(d / .016) ** 2) * sm(.96, .88, Q.Y)
    if rodz == "bojowki":
        for Q, x0 in ((F, .19), (T, .19)): d = np.minimum(.062 - np.abs(Q.X - x0), np.minimum(.800 - Q.Y, Q.Y - .640)); Q.plat(d, 2.2); Q.nic(d - .004, Q.X + Q.Y, d > 0); p = np.minimum(.064 - np.abs(Q.X - x0), np.minimum(.806 - Q.Y, Q.Y - .756)); Q.plat(p, 1.4); Q.szew(p, .8, .0013, p > -.002); Q.nic(p - .004, Q.X + Q.Y, p > 0)
        for y in (.585, .435): F.szew(F.Y - y - .02 * F.X, .7); F.nic(F.Y - y - .02 * F.X - .004, F.X)
        for Q in P: k = sm(.0006, -.0006, np.abs(Q.Y - 1.058) - .021); Q.H = Q.H * (1 - k) + 2.6 * k; Q.B = np.maximum(Q.B, k * .9)
    if rodz == "dresy":
        # lampas rysuje shader (odziez4k): w mapie przodu i tyłu wychodził na biodrze w dwie kreski, czyli owal zamiast prostej linii po boku nogi
        F.szew(F.X - .16, .8, .0012, F.Y < .24)
    return P
def uloz(L): a = [p.zapisz() for p in L]; return [np.concatenate([q[k] for q in a], 1) for k in (0, 1)]
ZEST = {"kurtka": lambda: uloz(kurtka()), "puchowka": lambda: uloz(kurtka(13, True)), "bluza": lambda: uloz(bluza()), "sweter": lambda: uloz(sweter()), "kamizelka": lambda: uloz(kamizelka()), "mundur": lambda: uloz(mundur()), "marynarka": lambda: uloz(marynarka()), "plaszcz": lambda: uloz(plaszcz())}
ZEST.update({f"sp-{r}": (lambda r=r, z=z: uloz(spodnie(r, z))) for r, z in (("jeansy", 201), ("garnitur", 211), ("bojowki", 221), ("dresy", 231))})
TYLKO = sys.argv[2:] # bez nazw — wszystkie
for n, f in ZEST.items():
    if TYLKO and n not in TYLKO: continue
    for t, a in zip("nm", f()): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f"{WY}/{n}-{t}.png")
    print(n, a.shape, flush=True)
