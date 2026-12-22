# Generator nowej postaci 4K (etap E1: siatka, szkielet, proporcje i morfy z DNA).
#
# Wejście (pobierane przez pobierz.sh, licencja CC0 — LICENSE.ASSETS.md w obu archiwach):
#   • MakeHuman/MPFB: siatka bazowa base.obj (13 380 wierzchołków ciała: palce z paznokciami, uszy, powieki, usta),
#     cele kształtu (makro: płeć, wiek, mięśnie, waga, pochodzenie; twarz: nos, broda, policzki, oczy, uszy…; mimika FACS),
#     rig „game_engine” (53 kości) i jego wagi, grupy wierzchołków (sześciany stawów).
#   • stary model gry (modelPilkarza.ts → GLB): WYŁĄCZNIE szkielet (orientacje kości w pozie spoczynkowej) i klipy animacji —
#     ten sam szkielet = te same animacje, retarget sesji meczu (Mecz3D) bez zmian.
# Wyjście: GLB w kontrakcie modelu gry (węzeł „Human”, 10 materiałów-części, nazwy morfów) + nowe części i morfy:
#   Skora, Koszulka, Spodenki, Getry, Buty, Wlosy, Lajkry, Skarpety, Przedramie, Dlonie  (kontrakt strojów — bez zmian nazw)
#   Oczy (gałki z rogówką), Rzesy (E2/E3)
# Uruchomienie: python3 -I scripts/postac4k/generuj.py <wyjście.glb> [--stary <stary.glb>] [--raport <json>]
import json, math, os, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mh, glb  # noqa: E402

# ———————————————————————————— parametry postaci bazowej (wysportowany mężczyzna, 23–25 lat) ————————————————————————————
MIESNIE = 0.62      # makro „muscle” MakeHuman (0,5 = przeciętny, 1 = maks.)
WAGA = 0.5          # makro „weight” (0,5 = przeciętna)
MIEDNICA_Y = 1.0290  # wysokość stawu biodrowego starego modelu (klipy przesuwają miednicę w tych jednostkach)

# grubość warstw [m] — strój leży NA ciele, skóra pod nim jest usuwana (bez przenikania), z zakładką przy brzegach
# głębokość podwinięcia obrąbka [m] (od brzegu powłoki w stronę skóry)
OBRABEK = {"Koszulka": 0.006, "Spodenki": 0.008, "Getry": 0.0015}
BRZEG_SPODENEK = 0.705  # = krojStroju.KROJ_SPODENEK.brzeg (spodenki meczowe UEFA/FIFA/PZPN 2020+: ~dłoń nad kolanem)
OFF = {"Koszulka": 0.0105, "Spodenki": 0.0085, "Buty": 0.0045, "Getry": 0.006, "Skarpety": 0.0045, "Wlosy": 0.016}


def log(*a):
    print(*a, file=sys.stderr)


# ———————————————————————————— kształt ————————————————————————————
def macro_cele():
    """Wagi celów makro dla bazy: mężczyzna, młody, mięśnie MIESNIE, waga WAGA, europejskie pochodzenie, proporcje idealne."""
    m_hi = max(0.0, (MIESNIE - 0.5) * 2); m_av = 1 - m_hi
    cele = {
        "macrodetails/universal-male-young-averagemuscle-averageweight": m_av,
        "macrodetails/universal-male-young-maxmuscle-averageweight": m_hi,
        "macrodetails/caucasian-male-young": 1.0,
        "macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions": m_av,
        "macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions": m_hi,
    }
    return cele


def zloz(V0, cele):
    V = V0.copy()
    for k, w in cele.items():
        if abs(w) > 1e-9: V += w * mh.wczytaj_cel(k, len(V0))
    return V


def para(n, plus, minus=None, w=1.0, nmax=None):
    """Morf dwukierunkowy: waga +1 ≈ cel „plus”, −1 ≈ cel „minus” (średnia antysymetryczna)."""
    D = mh.wczytaj_cel(plus, n)
    if minus: D = (D - mh.wczytaj_cel(minus, n)) * 0.5
    return D * w


def obie(n, wzor, a, b=None, w=1.0):
    """Cel z wersjami l-/r- (obie strony naraz)."""
    D = para(n, wzor.format("l") + a, wzor.format("l") + b if b else None, w) + para(n, wzor.format("r") + a, wzor.format("r") + b if b else None, w)
    return D


def morfy_twarzy(n):
    """Nazwy morfów portretu (twarzParametry.ts: MORFY_TOZSAMOSCI) → cele MakeHuman. Każda twarz = suma tych morfów z DNA."""
    T = {}
    T["nos_dl"] = para(n, "nose/nose-scale-vert-incr", "nose/nose-scale-vert-decr")
    T["nos_szer"] = para(n, "nose/nose-scale-horiz-incr", "nose/nose-scale-horiz-decr")
    T["nos_garb"] = para(n, "nose/nose-hump-incr", "nose/nose-hump-decr")
    T["nos_czubek"] = para(n, "nose/nose-point-up", "nose/nose-point-down")
    T["nos_wysun"] = para(n, "nose/nose-trans-forward", "nose/nose-trans-backward")
    T["nos_skrzydla"] = para(n, "nose/nose-flaring-incr", "nose/nose-flaring-decr")
    T["nos_luk"] = para(n, "nose/nose-curve-convex", "nose/nose-curve-concave")
    T["nos_dol"] = para(n, "nose/nose-base-down", "nose/nose-base-up")
    T["szczeka"] = para(n, "chin/chin-bones-incr", "chin/chin-bones-decr")
    T["broda_wysun"] = para(n, "chin/chin-prominent-incr", "chin/chin-prominent-decr")
    T["broda_dl"] = para(n, "chin/chin-height-incr", "chin/chin-height-decr")
    T["broda_szer"] = para(n, "chin/chin-width-incr", "chin/chin-width-decr")
    T["broda_dolek"] = para(n, "chin/chin-cleft-incr")
    T["kosci_pol"] = obie(n, "cheek/{}-cheek-bones-", "incr", "decr")
    T["policzki"] = obie(n, "cheek/{}-cheek-volume-", "incr", "decr")
    T["pol_zapad"] = obie(n, "cheek/{}-cheek-inner-", "decr", "incr")
    T["oczy_rozstaw"] = obie(n, "eyes/{}-eye-trans-", "out", "in")
    T["oczy_wiel"] = obie(n, "eyes/{}-eye-scale-", "incr", "decr")
    T["oczy_kat"] = obie(n, "eyes/{}-eye-corner1-", "down", "up") * 0.5 + obie(n, "eyes/{}-eye-corner2-", "up", "down") * 0.5
    T["oczy_powieka"] = obie(n, "eyes/{}-eye-eyefold-", "down", "up")
    T["oczy_wory"] = obie(n, "eyes/{}-eye-bag-", "incr", "decr")
    T["oczy_glab"] = obie(n, "eyes/{}-eye-push1-", "in", "out")
    T["brwi_kat"] = para(n, "eyebrows/eyebrows-angle-up", "eyebrows/eyebrows-angle-down")
    T["brwi_wys"] = para(n, "eyebrows/eyebrows-trans-up", "eyebrows/eyebrows-trans-down")
    T["brwi_luk"] = para(n, "eyebrows/eyebrows-trans-forward", "eyebrows/eyebrows-trans-backward")
    T["czolo_wys"] = para(n, "forehead/forehead-scale-vert-incr", "forehead/forehead-scale-vert-decr")
    T["czolo_poch"] = para(n, "forehead/forehead-trans-backward", "forehead/forehead-trans-forward")
    T["skronie"] = para(n, "forehead/forehead-temple-incr", "forehead/forehead-temple-decr")
    T["uszy_wiel"] = obie(n, "ears/{}-ear-scale-", "incr", "decr")
    T["uszy_odst"] = obie(n, "ears/{}-ear-wing-", "incr", "decr")
    T["usta_szer"] = para(n, "mouth/mouth-scale-horiz-incr", "mouth/mouth-scale-horiz-decr")
    T["usta_gorna"] = para(n, "mouth/mouth-upperlip-volume-incr", "mouth/mouth-upperlip-volume-decr")
    T["usta_dolna"] = para(n, "mouth/mouth-lowerlip-volume-incr", "mouth/mouth-lowerlip-volume-decr")
    T["usta_kaciki"] = para(n, "mouth/mouth-angles-up", "mouth/mouth-angles-down")
    T["glowa_szer"] = para(n, "head/head-scale-horiz-incr", "head/head-scale-horiz-decr")
    T["glowa_dl"] = para(n, "head/head-scale-vert-incr", "head/head-scale-vert-decr")
    T["glowa_kwadr"] = para(n, "head/head-square")
    T["glowa_okr"] = para(n, "head/head-round")
    T["tusza"] = para(n, "head/head-fat-incr", "head/head-fat-decr")
    T["szyja"] = para(n, "neck/neck-scale-horiz-incr", "neck/neck-scale-horiz-decr") * 0.6 + para(n, "neck/neck-scale-depth-incr", "neck/neck-scale-depth-decr") * 0.6
    return T


def morfy_ciala(n, Vbaza0):
    """Morfy makro (całe ciało): wiek, płeć, pochodzenie, budowa. Różnice względem bazy (mężczyzna, młody)."""
    m_hi = max(0.0, (MIESNIE - 0.5) * 2); m_av = 1 - m_hi
    U = lambda plec, wiek, mi, wa: mh.wczytaj_cel(f"macrodetails/universal-{plec}-{wiek}-{mi}-{wa}", n)
    baza = U("male", "young", "averagemuscle", "averageweight") * m_av + U("male", "young", "maxmuscle", "averageweight") * m_hi
    T = {}
    # wiek: 25 → 90 lat (makro „old”); gra waży wpływ wg generatora starzenia (morf „stary” 0..1)
    T["stary"] = U("male", "old", "averagemuscle", "averageweight") * m_av + U("male", "old", "maxmuscle", "averageweight") * m_hi - baza \
        + mh.wczytaj_cel("macrodetails/caucasian-male-old", n) - mh.wczytaj_cel("macrodetails/caucasian-male-young", n)
    # dojrzewanie (juniorzy 15–18): ~1/3 drogi do „child” — delikatniejsze rysy, węższe barki
    T["mlody"] = (U("male", "child", "averagemuscle", "averageweight") - U("male", "young", "averagemuscle", "averageweight")) * 0.35
    T["kobieta"] = U("female", "young", "averagemuscle", "averageweight") * m_av + U("female", "young", "maxmuscle", "averageweight") * m_hi - baza \
        + mh.wczytaj_cel("macrodetails/caucasian-female-young", n) - mh.wczytaj_cel("macrodetails/caucasian-male-young", n)
    T["afryka"] = mh.wczytaj_cel("macrodetails/african-male-young", n) - mh.wczytaj_cel("macrodetails/caucasian-male-young", n)
    T["azja"] = mh.wczytaj_cel("macrodetails/asian-male-young", n) - mh.wczytaj_cel("macrodetails/caucasian-male-young", n)
    # budowa ciała z DNA (sylwetka3d): waga (BMI), chudość, mięśnie (mezomorfik), wiotkość
    T["c_waga"] = U("male", "young", "averagemuscle", "maxweight") - U("male", "young", "averagemuscle", "averageweight")
    T["c_chudy"] = U("male", "young", "averagemuscle", "minweight") - U("male", "young", "averagemuscle", "averageweight")
    T["c_miesnie"] = U("male", "young", "maxmuscle", "averageweight") - baza
    T["c_wiotki"] = U("male", "young", "minmuscle", "averageweight") - baza
    T["c_brzuch"] = mh.wczytaj_cel("stomach/stomach-pregnant-incr", n) * 0.35
    T["c_barki"] = para(n, "torso/measure-shoulder-dist-incr", "torso/measure-shoulder-dist-decr")
    T["c_klatka"] = para(n, "torso/torso-muscle-pectoral-incr", "torso/torso-muscle-pectoral-decr")
    T["c_vshape"] = para(n, "torso/torso-vshape-incr", "torso/torso-vshape-decr")
    return T


def morfy_mimiki(n):
    """Mimika (jednostki FACS MakeHuman) w nazwach modelu gry (twarzModelu.ts: MIMIKA_PELNA). L = lewa strona postaci (+x)."""
    E = lambda u: mh.wczytaj_cel("expression/units/caucasian/" + u, n)
    return {
        "_usm": E("mouth-corner-puller"), "e_szczeka": E("mouth-open"),
        "e_brwiDL": E("eyebrows-left-down"), "e_brwiDP": E("eyebrows-right-down"),
        "e_brwiWew": E("eyebrows-left-inner-up") + E("eyebrows-right-inner-up"),
        "e_smutek": E("mouth-depression"), "e_mrugL": E("eye-left-closure"), "e_mrugP": E("eye-right-closure"),
        "e_szerOczy": E("eye-left-opened-up") + E("eye-right-opened-up"), "e_rozciag": E("mouth-retraction"), "e_zacisk": E("mouth-compression"),
        "e_mruzL": E("eye-left-slit"), "e_mruzP": E("eye-right-slit"), "e_nosZmarszcz": E("nose-compression"),
        "e_policzkiUn": E("mouth-upward-retraction"), "e_wargaGora": E("mouth-elevation"), "e_brodaUn": E("mouth-depression-retraction"),
        "e_warDolDol": E("mouth-eversion"), "e_brwiZewL": E("eyebrows-left-extern-up"), "e_brwiZewP": E("eyebrows-right-extern-up"),
        "e_ustaDziob": E("mouth-protusion"), "e_ustaSciag": E("mouth-pursing"), "e_nozdrza": E("nose-left-dilatation") + E("nose-right-dilatation"),
        "e_szyjaNap": E("neck-platysma"),
    }


# ———————————————————————————— geometria ————————————————————————————
def normalne(V, tri):
    N = np.zeros_like(V)
    a, b, c = V[tri[:, 0]], V[tri[:, 1]], V[tri[:, 2]]
    fn = np.cross(b - a, c - a)
    for k in range(3): np.add.at(N, tri[:, k], fn)
    return N / np.maximum(1e-12, np.linalg.norm(N, axis=1))[:, None]


def sasiedzi(nv, tri):
    e = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]])
    e = np.concatenate([e, e[:, ::-1]])
    e = np.unique(e, axis=0)
    return e


def wygladz(V, krawedzie, maska, it, lam=0.5):
    """Laplace na wierzchołkach z maski (sąsiedzi z całej siatki)."""
    V = V.copy(); n = len(V)
    a, b = krawedzie[:, 0], krawedzie[:, 1]
    deg = np.bincount(a, minlength=n).astype(np.float64)
    for _ in range(it):
        S = np.zeros_like(V); np.add.at(S, a, V[b])
        L = S / np.maximum(1, deg)[:, None] - V
        V[maska] += lam * L[maska]
    return V


def wygladz_taubin(V, krawedzie, maska, it, lam=0.55, mu=-0.58):
    """Wygładzanie Taubina (λ|μ): usuwa drobne wypukłości (sutki, mięśnie brzucha, wcięcie pośladków) bez kurczenia bryły —
    tkanina przerzucona nad szczegółami ciała, nie oblepiająca ich."""
    for _ in range(it):
        V = wygladz(V, krawedzie, maska, 1, lam); V = wygladz(V, krawedzie, maska, 1, mu)
    return V


def idw(P, Q, k=12):
    """Indeksy i wagi k najbliższych punktów Q dla każdego punktu P (odwrotność odległości²) — gładkie przenoszenie
    morfów i wag skóry na części dodane (but, kołnierz) bez „szarpania” pojedynczym najbliższym wierzchołkiem."""
    I = np.zeros((len(P), k), np.int64); Wt = np.zeros((len(P), k))
    for a in range(0, len(P), 512):
        d = ((P[a:a + 512, None, :] - Q[None, :, :]) ** 2).sum(2); ii = np.argsort(d, 1)[:, :k]
        dd = np.take_along_axis(d, ii, 1); w = 1 / np.maximum(dd, 1e-8); I[a:a + 512] = ii; Wt[a:a + 512] = w / w.sum(1, keepdims=True)
    return I, Wt


def trojkaty(F):
    T = []
    for f in F:
        if len(f) == 3: T.append(f)
        else: T.append([f[0], f[1], f[2]]); T.append([f[0], f[2], f[3]])
    return T


def oczy_mhclo(Vmh, sciezka=None):
    """Gałki oczne MakeHuman „high-poly eyes” (CC0) dopasowane do siatki (plik .mhclo: 3 wierzchołki bazy + wagi + przesunięcie
    w skali bazy). Zwraca: pozycje (układ MH), UV, trójkąty z UV, odniesienia (indeksy, wagi) — morfy i wagi skóry idą za bazą."""
    kat = sciezka or os.path.join(mh.MH_DATA, "eyes/high-poly")
    V, VT, F, FT, _ = mh.wczytaj_obj(os.path.join(kat, "high-poly.obj"))
    ref = []; skala = {}; w_verts = False
    for l in open(os.path.join(kat, "high-poly.mhclo"), encoding="utf8"):
        s_ = l.split()
        if not s_ or s_[0].startswith("#"): continue
        if s_[0] in ("x_scale", "y_scale", "z_scale"): skala[s_[0][0]] = (int(s_[1]), int(s_[2]), float(s_[3])); continue
        if s_[0] == "verts": w_verts = True; continue
        if w_verts and len(s_) == 9: ref.append([float(x) for x in s_])
    ref = np.array(ref); I = ref[:, :3].astype(int); Wr = ref[:, 3:6]; O = ref[:, 6:9]
    sk = np.array([abs(Vmh[skala[a][0], k] - Vmh[skala[a][1], k]) / skala[a][2] for k, a in enumerate("xyz")])
    P = (Vmh[I] * Wr[:, :, None]).sum(1) + O * sk
    T, TU = [], []
    for f, ft in zip(F, FT):
        for t in ([(0, 1, 2)] if len(f) == 3 else [(0, 1, 2), (0, 2, 3)]):
            T.append([f[t[0]], f[t[1]], f[t[2]]]); TU.append([ft[t[0]], ft[t[1]], ft[t[2]]])
    return P, VT, np.array(T), np.array(TU), I, Wr


def _profil_buta(Wp, Wm, H, Wo, Xo, rr, nk, sp=0.004, rc=0.006):
    """Zamknięty kontur przekroju buta (u, y), próbkowany równo po długości łuku (nk punktów, start: środek podeszwy, kierunek
    +u). Wp/Wm — połowa szerokości po stronie +u / −u, H — wysokość brzegu/dachu, Wo/Xo — półszerokość i środek otworu na nogę
    (0 = zamknięty dach), rr — promień zaokrąglenia dachu."""
    pts = []
    def luk(cx, cy, r, a0, a1, n=8):
        for a in np.linspace(a0, a1, n): pts.append((cx + r * np.cos(a), cy + r * np.sin(a)))
    rr = max(0.002, min(rr, (H - sp) * 0.6, Wp * 0.8, Wm * 0.8))
    pts.append((0.0, sp)); pts.append((Wp - rc, sp)); luk(Wp - rc, sp + rc, rc, -np.pi / 2, 0, 5)
    if Wo > 0.003:
        luk(Wp - rr, H - rr, rr, 0, np.pi / 2, 8)
        ze = Xo + Wo + 0.003  # zewnętrzny brzeg kołnierza (grubość ~3 mm), wewnętrzna ścianka przy skarpecie
        pts.append((min(ze, Wp - rr), H)); luk(Xo + Wo + 0.0015, H - 0.0015, 0.0015, np.pi / 2, np.pi, 4)
        pts.append((Xo + Wo, H - 0.02)); pts.append((Xo - Wo, H - 0.02))  # dno otworu — wewnątrz skarpety (niewidoczne)
        luk(Xo - Wo - 0.0015, H - 0.0015, 0.0015, 0, np.pi / 2, 4); pts.append((max(Xo - Wo - 0.003, -Wm + rr), H))
        luk(-Wm + rr, H - rr, rr, np.pi / 2, np.pi, 8)
    else:
        luk(Wp - rr, H - rr, rr, 0, np.pi / 2, 10); luk(-Wm + rr, H - rr, rr, np.pi / 2, np.pi, 10)
    luk(-Wm + rc, sp + rc, rc, np.pi, 1.5 * np.pi, 5); pts.append((0.0, sp))
    P = np.array(pts); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    s_ = np.linspace(0, d[-1], nk + 1)[:-1]
    return np.c_[np.interp(s_, d, P[:, 0]), np.interp(s_, d, P[:, 1])]


def but_loft(Vs, A, B, Sk=None, NT=60, NK=56):
    """Korek (but piłkarski) z PROJEKTU — szyty jak prawdziwy: przekroje wzdłuż stopy (pięta → nosek), z tyłu otwarte
    (ścianka zewnętrzna, zaokrąglony brzeg kołnierza, ścianka wewnętrzna przy skarpecie — otwór tam, gdzie noga wchodzi
    do buta), z przodu zamknięte (podbicie, nosek). Niski korek: kołnierz ~6,3 cm na pięcie, ~5 cm pod kostkami; wąski obrys
    z noskiem przesuniętym ku stronie przyśrodkowej, uniesiony czubek. Stopa w skarpecie zawsze mieści się w środku."""
    os_ = B - A; os_[1] = 0; os_ /= np.linalg.norm(os_); bok = np.cross([0, 1, 0], os_); bok /= np.linalg.norm(bok)
    zn = 1.0 if (A[0] > 0) else -1.0
    t = (Vs - A) @ os_; u = (Vs - A) @ bok; nis = Vs[:, 1] < 0.09
    t0, t1 = t[nis].min() - 0.011, t[nis].max() + 0.01; L = t1 - t0  # pięta w skarpecie (4,5 mm) + cholewka w środku
    xs = (np.percentile(u[nis], 99) + np.percentile(u[nis], 1)) / 2; Wmax = (np.percentile(u[nis], 99) - np.percentile(u[nis], 1)) / 2 + 0.004
    plus_med = (bok[0] * zn) < 0  # strona +u jest przyśrodkowa (ku osi ciała)?
    fp = np.array([0.0, 0.04, 0.12, 0.3, 0.45, 0.62, 0.72, 0.82, 0.9, 0.95, 0.985, 1.0])
    w_med = np.array([0.15, 0.55, 0.64, 0.58, 0.68, 0.95, 1.0, 0.9, 0.7, 0.48, 0.24, 0.05])
    w_bok = np.array([0.15, 0.58, 0.72, 0.7, 0.78, 0.97, 1.0, 0.8, 0.52, 0.32, 0.13, 0.05])
    h_dach = np.array([0.064, 0.064, 0.06, 0.055, 0.052, 0.049, 0.044, 0.037, 0.031, 0.027, 0.022, 0.014])
    h_kol = np.array([0.064, 0.063, 0.052, 0.05, 0.056, 0.056, 0.056, 0.056, 0.056, 0.056, 0.056, 0.056])  # kołnierz (tył)
    unies = np.array([0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.001, 0.003, 0.006, 0.009, 0.011])
    rows = []; UV = []
    for i in range(NT):
        f = i / (NT - 1); tt = t0 + f * L
        m = np.abs(t - tt) < max(0.008, L / NT)
        # cholewka OPINA stopę w skarpecie (skarpeta 4,5 mm + cholewka 2 mm), jak w prawdziwych korkach — bez nadmiaru objętości;
        # profil projektowy tylko zaokrągla nosek i piętę (obwiednia palców = jeden nosek)
        mm = (np.abs(t - tt) < max(0.012, L / NT)) & nis
        if mm.any():
            wm = np.max((u[mm] - xs) * (1 if plus_med else -1)) + 0.0065; wb = np.max((u[mm] - xs) * (-1 if plus_med else 1)) + 0.0065
        else:
            wm = np.interp(f, fp, w_med) * Wmax; wb = np.interp(f, fp, w_bok) * Wmax
        if f > 0.78:  # nosek: zwężenie wg projektu (smukły, asymetryczny — nie palce)
            wm = min(wm, np.interp(f, fp, w_med) * Wmax + 0.002); wb = min(wb, np.interp(f, fp, w_bok) * Wmax + 0.002)
        Wp, Wmn = (wm, wb) if plus_med else (wb, wm)
        H = np.interp(f, fp, h_dach); Hk = np.interp(f, fp, h_kol)
        if mm.any() and f > 0.3: H = Vs[mm, 1].max() + 0.0065  # dach cholewki tuż nad stopą w skarpecie
        if f < 0.6: H = min(H, np.interp(f, fp, h_dach) + 0.008)  # podbicie przy sznurowaniu — nie wspina się po nodze
        # otwór: przekrój skarpety na wysokości kołnierza w tym przekroju
        Wo = 0.0; Xo = 0.0
        if Sk is not None and f < 0.46:
            tS = (Sk - A) @ os_; uS = (Sk - A) @ bok
            ms = (np.abs(tS - tt) < 0.01) & (np.abs(Sk[:, 1] - Hk) < 0.008)
            if ms.sum() >= 3:
                zw = np.clip((0.44 - f) / 0.12, 0, 1); zw = zw * zw * (3 - 2 * zw)  # otwór zamyka się na podbiciu (sznurowanie)
                Wo = ((uS[ms].max() - uS[ms].min()) / 2 + 0.0015) * zw; Xo = (uS[ms].max() + uS[ms].min()) / 2 - xs
                H = Hk * zw + H * (1 - zw)
        rows.append([f, tt, Wp, Wmn, H, Wo, Xo, np.interp(f, fp, unies)])
    R = np.array(rows)
    for c in (2, 3, 4, 5, 6):
        for _ in range(12): R[1:-1, c] = (R[:-2, c] + 2 * R[1:-1, c] + R[2:, c]) / 4
    P = []
    for f, tt, Wp, Wmn, H, Wo, Xo, ul in R:
        rr = 0.018 + 0.03 * np.clip((f - 0.45) / 0.35, 0, 1)  # przód: owalny przekrój cholewki (nie „chodak”), tył: zapiętek
        z = 1.0
        if f < 0.06: z = np.sqrt(max(0.05, 1 - (1 - f / 0.06) ** 2))
        if f > 0.93: z = max(0.05, 1 - ((f - 0.93) / 0.07) ** 2) ** 0.35
        pr = _profil_buta(max(0.004, Wp * z), max(0.004, Wmn * z), H, Wo if Wo > 0.0035 else 0.0, Xo, rr, NK)
        for uu, yy in pr:
            p = A + os_ * tt + bok * (xs + uu); p[1] = yy + ul; P.append(p)
        UV += [(f, k / NK) for k in range(NK)]
    T = []
    for i in range(NT - 1):
        for k in range(NK):
            a_ = i * NK + k; b_ = i * NK + (k + 1) % NK; c_ = (i + 1) * NK + k; d_ = (i + 1) * NK + (k + 1) % NK
            T += [[a_, b_, c_], [b_, d_, c_]]
    # zamknięcie pięty i noska (wachlarz do środka przekroju)
    P = np.array(P)
    for ring, odwr in ((0, True), (NT - 1, False)):
        c = P[ring * NK:(ring + 1) * NK].mean(0); P = np.vstack([P, c]); ci = len(P) - 1; UV.append((ring / (NT - 1), 0.5))
        for k in range(NK):
            a_, b_ = ring * NK + k, ring * NK + (k + 1) % NK
            T.append([ci, b_, a_] if odwr else [ci, a_, b_])
    T = np.array(T)
    # wyrównanie powierzchni wzdłuż buta (bez fałdek na przejściach przekrojów); podeszwa zostaje płaska
    kr_ = sasiedzi(len(P), T); m_ = (P[:, 1] > 0.006) & (np.arange(len(P)) >= int(NT * 0.5) * NK)  # zapiętek i kołnierz bez wygładzania
    for _ in range(4):
        P = wygladz(P, kr_, m_, 1, 0.5); P = wygladz(P, kr_, m_, 1, -0.52)
    tri = P[T]; nrm = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); cen = tri.mean(1)
    osp = A + os_ * ((cen - A) @ os_)[:, None] + bok * xs; osp[:, 1] = 0.025
    if (np.einsum("ij,ij->i", nrm, cen - osp) < 0).mean() > 0.5: T = T[:, [0, 2, 1]]
    return P, np.array(UV), T


def kolnierz_dzianinowy(Sk, y0=0.04, y1=0.118, NH=14, NK=48, luz=0.0025):
    """Kołnierz z dzianiny (korek „ze skarpetą”): gładki pierścień opinający skarpetę od wnętrza buta (y0) do nad kostkę (y1),
    z przodu niżej (wycięcie nad podbiciem); górny brzeg podwinięty do środka (grubość ~3 mm). Zwraca (P, UV, trójkąty)."""
    pas = (Sk[:, 1] > 0.08) & (Sk[:, 1] < 0.125)  # sama kostka (bez stopy)
    A = np.c_[Sk[pas, 1], np.ones(pas.sum())]
    cx = np.linalg.lstsq(A, Sk[pas, 0], rcond=None)[0]; cz = np.linalg.lstsq(A, Sk[pas, 2], rcond=None)[0]
    srodek = lambda y: np.array([cx[0] * y + cx[1], cz[0] * y + cz[1]])
    # promień wg wysokości i kąta: zawsze obejmuje skarpetę (95. percentyl w oknie), siatka promieni wygładzona w obu kierunkach
    wys_ = np.linspace(y0, y1, NH); R = np.zeros((NH, NK))
    for j, y in enumerate(wys_):
        m = np.abs(Sk[:, 1] - np.clip(y, Sk[:, 1].min() + 0.004, 0.2)) < 0.01
        d = Sk[m][:, [0, 2]] - srodek(y); ks = np.arctan2(d[:, 1], d[:, 0]); rs = np.linalg.norm(d, axis=1)
        for k in range(NK):
            a = 2 * np.pi * k / NK; ok = np.abs((ks - a + np.pi) % (2 * np.pi) - np.pi) < 0.35
            R[j, k] = np.percentile(rs[ok], 95) if ok.sum() > 2 else np.nan
    for j in range(NH):  # luki — z sąsiadów
        r_ = R[j]; nanm = np.isnan(r_)
        if nanm.all(): R[j] = np.nanmean(R) ; continue
        idx = np.arange(NK); R[j, nanm] = np.interp(idx[nanm], idx[~nanm], r_[~nanm], period=NK)
    for _ in range(6):
        R = np.maximum(R, (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4 * 0 + R)  # nie zmniejszaj poniżej skarpety
        Rs = (np.roll(R, 1, 1) + np.roll(R, -1, 1) + 2 * R) / 4; Rs[1:-1] = (Rs[:-2] + 2 * Rs[1:-1] + Rs[2:]) / 4
        R = np.maximum(R * 0.6, Rs) if False else np.maximum(Rs, R - 0.0008)
    rad_wys = lambda y: np.array([np.interp(y, wys_, R[:, k]) for k in range(NK)])
    P = []; UV = []
    rows = list(np.linspace(y0, y1, NH)) + [y1 + 0.0015, y1]
    for j, y in enumerate(rows):
        wew = j >= NH; rk = rad_wys(min(y, y1))
        for k in range(NK):
            a = 2 * np.pi * k / NK
            r = rk[k] + (luz if not wew else (luz * 0.5 if j == NH else 0.0006))
            yy = y - 0.014 * max(0.0, np.sin(a)) ** 2 * np.clip((y - (y1 - 0.035)) / 0.035, 0, 1)  # przód niżej
            c = srodek(yy)
            P.append([c[0] + r * np.cos(a), yy, c[1] + r * np.sin(a)]); UV.append((k / NK, j / (NH + 1)))
    T = []
    for j in range(len(rows) - 1):
        for k in range(NK):
            a_ = j * NK + k; b_ = j * NK + (k + 1) % NK; c_ = (j + 1) * NK + k; d_ = (j + 1) * NK + (k + 1) % NK
            T += [[a_, c_, b_], [b_, c_, d_]]
    P = np.array(P); T = np.array(T)
    cen = P[T].mean(1); nrm = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); nz_ = (NH - 1) * NK * 2
    cc = np.array([srodek(y) for y in cen[:, 1]])
    if (np.einsum("ij,ij->i", nrm[:nz_][:, [0, 2]], (cen[:nz_][:, [0, 2]] - cc[:nz_])) < 0).mean() > 0.5: T = T[:, [0, 2, 1]]
    return P, np.array(UV), T


# ———————————————————————————— główna procedura ————————————————————————————
def main():
    arg = sys.argv[1:]
    wyj = arg[0]
    stary = arg[arg.index("--stary") + 1] if "--stary" in arg else os.path.join(os.environ.get("POSTAC4K_TMP", "/tmp/postac4k"), "stary/pilkarz.glb")
    raport_p = arg[arg.index("--raport") + 1] if "--raport" in arg else None
    V0, VT, F, FT, G = mh.wczytaj_obj(); n = len(V0)
    grupy = mh.grupy_wierzcholkow(); rig = mh.rig_game_engine(); wagi = mh.wagi_game_engine()
    log("baza MH:", n, "wierzchołków,", len(F), "ścian")
    Vm = zloz(V0, macro_cele())
    # skala: MH w decymetrach → metry, potem dopasowanie wysokości stawu biodrowego do klipów (MIEDNICA_Y nad podeszwą)
    V = Vm * 0.1
    cialo = grupy["body"]
    podeszwa = V[cialo, 1].min()
    j_pel = mh.pozycja_stawu(rig["pelvis"]["head"], V, grupy)
    s = MIEDNICA_Y / (j_pel[1] - podeszwa)
    def do_gry(X, przes=True):
        return (X - (np.array([0, podeszwa, 0]) if przes else 0)) * s
    Vg = do_gry(V); Vg0 = Vg.copy()
    korona = Vg[cialo, 1].max()
    log(f"skala {s:.4f}, korona {korona:.3f} m, miednica {MIEDNICA_Y}")

    # ——— szkielet: orientacje ze starego modelu, położenia stawów z nowej siatki ———
    st = glb.Glb(stary); J = st.j
    joints = J["skins"][0]["joints"]; nazwa = {i: J["nodes"][i]["name"] for i in range(len(J["nodes"]))}
    rodzic = {}
    for i, nd in enumerate(J["nodes"]):
        for c in nd.get("children", []): rodzic[c] = i
    import numpy.linalg as la
    def quat_mat(q):
        x, y, z, w = q
        return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    cel_poz = {}
    for i in joints:
        b = nazwa[i]
        cel_poz[i] = do_gry(mh.pozycja_stawu(rig[b]["head"], V * 1, grupy) if b in rig else np.zeros(3))
    # rodzic „Human.rig” bez transformacji; Root w (0, ~0, 0)
    Rw = {}; Pw = {}
    kolej = []
    def dfs(i):
        kolej.append(i)
        for c in J["nodes"][i].get("children", []):
            if c in cel_poz: dfs(c)
    root = [i for i in joints if nazwa[i] == "Root"][0]; dfs(root)
    nowe_t = {}
    for i in kolej:
        nd = J["nodes"][i]; R = quat_mat(nd.get("rotation", [0, 0, 0, 1]))
        p = rodzic.get(i)
        if p in Rw:
            t = la.inv(Rw[p]) @ (cel_poz[i] - Pw[p])
            Pw[i] = cel_poz[i]; Rw[i] = Rw[p] @ R
        else:
            t = np.array(nd.get("translation", [0, 0, 0])); Pw[i] = t.copy(); Rw[i] = R
        nowe_t[i] = t
    # ——— wagi skóry (game_engine) ———
    bi = {nazwa[i]: k for k, i in enumerate(joints)}
    W = np.zeros((n, len(joints)))
    for b, lst in wagi.items():
        for v, w in lst: W[v, bi[b]] += w
    # ——— morfy (gęste, układ gry: ×0,1 × s) ———
    log("morfy…")
    morfy = {}
    for k, D in morfy_twarzy(n).items(): morfy[k] = D * 0.1 * s
    # morfy makro bez przesuwania szkieletu: od przesunięcia wierzchołka odejmujemy przesunięcie stawów (ważone wagami skóry)
    # — morf zmienia KSZTAŁT (rysy, budowa), a wzrost i proporcje kości ustawia sylwetka3d; inaczej np. „afryka” podnosiła
    # głowę o 7 cm względem kości głowy (oczy, włosy i kołnierz rozjeżdżały się w animacji)
    Wn = W / np.maximum(1e-9, W.sum(1, keepdims=True))
    def bez_szkieletu(D):
        Dg = D * 0.1 * s; dJ = np.zeros((len(joints), 3))
        for k_, i in enumerate(joints):
            b = nazwa[i]
            if b in rig: dJ[k_] = (mh.pozycja_stawu(rig[b]["head"], Vm + D, grupy) - mh.pozycja_stawu(rig[b]["head"], Vm, grupy)) * 0.1 * s
        return Dg - Wn @ dJ
    for k, D in morfy_ciala(n, V0).items(): morfy[k] = bez_szkieletu(D)
    mim = morfy_mimiki(n)
    # uśmiech L/P: jednostka symetryczna rozdzielona po stronach (miękkie przejście 2 cm przy osi)
    u = mim.pop("_usm") * 0.1 * s; x = Vg[:, 0]; wl = np.clip(0.5 + x / 0.02, 0, 1)
    morfy["e_usmL"] = u * wl[:, None]; morfy["e_usmP"] = u * (1 - wl)[:, None]
    for k, D in mim.items(): morfy[k] = D * 0.1 * s
    morfy["grzywka"] = np.zeros((n, 3)); morfy["lysy"] = np.zeros((n, 3))  # czapka włosów (niżej)
    stare = [k for k in J["meshes"][0]["extras"]["targetNames"] if k in morfy]
    nazwy = [k for k in stare] + [k for k in morfy if k not in stare]
    log("morfów:", len(nazwy))
    # ——— trójkąty ciała ———
    body_f = [k for k, g in enumerate(G) if g == "body"]
    T, TU = [], []
    for k in body_f:
        f, ft = F[k], FT[k]
        for t in ([(0, 1, 2)] if len(f) == 3 else [(0, 1, 2), (0, 2, 3)]):
            T.append([f[t[0]], f[t[1]], f[t[2]]]); TU.append([ft[t[0]], ft[t[1]], ft[t[2]]])
    T = np.array(T); TU = np.array(TU)
    jp = {nazwa[i]: Pw[i] for i in kolej}
    kn = [nazwa[i] for i in joints]
    # ——— pola cięć (gładkie linie brzegów stroju zamiast zębatych krawędzi trójkątów) ———
    # Każde pole to skalar na wierzchołkach; trójkąty przecinające poziom są dzielone dokładnie na linii (nowe wierzchołki
    # interpolowane: położenie, UV, wagi, wszystkie morfy) — brzeg rękawa, kołnierz, nogawka, getr, czapka włosów.
    sw = [W, Vg, *[morfy[k] for k in nazwy]]  # tablice per wierzchołek (interpolowane)
    VTl = [tuple(x) for x in VT]
    def t_os(X, a, b):
        A, B = jp[a], jp[b]; d = B - A; return (X - A) @ d / (d @ d)
    def kosc_tr(tr):
        return np.array([kn[i] for i in np.argmax(sw[0][tr].sum(1), 1)])
    def tnij(T, TU, maska, f, L):
        """Dzieli trójkąty z maski wzdłuż izolinii f = L (f: funkcja wierzchołka → wartość). Części dziedziczą strefę rodzica."""
        nonlocal sw, Z
        fv = f(np.arange(len(sw[1])))
        kesz = {}; keszu = {}
        nowe_v = []; nowe_uv = []
        nv0 = len(sw[1])
        def wierz(a, b):
            k = (min(a, b), max(a, b))
            if k in kesz: return kesz[k]
            t = (L - fv[a]) / (fv[b] - fv[a]); nowe_v.append((a, b, t)); kesz[k] = nv0 + len(nowe_v) - 1; return kesz[k]
        def uvw(a, b, ua, ub, t):
            if ua < 0 or ub < 0: return -1
            k = (ua, ub, round(t, 6))
            if k in keszu: return keszu[k]
            p = np.array(VTl[ua]) * (1 - t) + np.array(VTl[ub]) * t; VTl.append(tuple(p)); keszu[k] = len(VTl) - 1; return keszu[k]
        To, TUo, Zo = [], [], []
        for i in range(len(T)):
            tr, tu = T[i], TU[i]
            if not maska[i]: To.append(tr); TUo.append(tu); Zo.append(Z[i]); continue
            st_ = [fv[v] >= L for v in tr]
            if all(st_) or not any(st_): To.append(tr); TUo.append(tu); Zo.append(Z[i]); continue
            # samotny wierzchołek (po innej stronie niż dwa pozostałe) na pozycji 0
            k = [j for j in range(3) if st_.count(st_[j]) == 1][0]
            o = [(k + j) % 3 for j in range(3)]
            a, b, c = tr[o[0]], tr[o[1]], tr[o[2]]; ua, ub, uc = tu[o[0]], tu[o[1]], tu[o[2]]
            ab = wierz(a, b); ac = wierz(a, c)
            tab = (L - fv[a]) / (fv[b] - fv[a]); tac = (L - fv[a]) / (fv[c] - fv[a])
            uab = uvw(ua, ub, ua, ub, tab); uac = uvw(ua, uc, ua, uc, tac)
            To += [[a, ab, ac], [ab, b, c], [ab, c, ac]]; TUo += [[ua, uab, uac], [uab, ub, uc], [uab, uc, uac]]; Zo += [Z[i]] * 3
        if nowe_v:
            a = np.array([x[0] for x in nowe_v]); b = np.array([x[1] for x in nowe_v]); t = np.array([x[2] for x in nowe_v])[:, None]
            sw = [np.concatenate([X, X[a] * (1 - t) + X[b] * t]) for X in sw]
        Z = np.array(Zo)
        return np.array(To), np.array(TUo)
    def strona(X):
        return np.where(X[:, 0] > 0, 1, -1)
    def pole_kosci(a, b):
        def f(idx):
            X = sw[1][idx]; L = t_os(X, a + "_l", b + "_l"); R = t_os(X, a + "_r", b + "_r")
            return np.where(X[:, 0] > 0, L, R)
        return f
    def maska_kosci(T, *prefiksy):
        kb = kosc_tr(T); return np.array([any(x.startswith(p) for p in prefiksy) for x in kb])
    # szyja: płaszczyzna pochylona (z przodu niżej — wcięcie szyjne, z tyłu wyżej — kark)
    P0 = jp["neck_01"] + np.array([0, -0.006, 0]); nsz = np.array([0, 1, 0.22])  # dekolt okrągły pod szyją (kołnierz 3D: kolnierzSzyja3d); nsz /= np.linalg.norm(nsz)
    # linia dekoltu = dawna koszulka gry (shader kołnierza kolnierz3d i kolnierzSzyja3d liczą ściągacz od tej wysokości):
    # wysokość brzegu co 15° wokół osi szyi (−180° = tył … 0° = przód), zmierzona na dawnym GLB
    DEK = [1.6291, 1.629, 1.6282, 1.6261, 1.6245, 1.618, 1.6066, 1.6018, 1.5967, 1.5913, 1.5878, 1.5862, 1.5849, 1.5861, 1.5878, 1.5914, 1.5972, 1.6011, 1.6071, 1.618, 1.6245, 1.6261, 1.6282, 1.6291, 1.6291]
    def f_szyja(idx):
        X = sw[1][idx]; a = np.degrees(np.arctan2(X[:, 0], X[:, 2] - 0.02))
        return X[:, 1] - np.interp(a, np.arange(-180, 181, 15), DEK)
    gl = jp["head"]
    def f_wlosy(idx):
        q = sw[1][idx] - (gl + np.array([0, 0.035, -0.02])); r = np.linalg.norm(q, axis=1)
        el = np.arcsin(np.clip(q[:, 1] / np.maximum(r, 1e-6), -1, 1)); az = np.degrees(np.abs(np.arctan2(q[:, 0], q[:, 2])))
        lim = np.interp(az, [0, 30, 50, 65, 80, 110, 150, 180], np.radians([30, 27, 18, 5, -12, -22, -38, -45]))
        return el - lim
    f_y = lambda idx: sw[1][idx][:, 1]
    # strefa trójkąta (raz, przed cięciami): ręka, dłoń, tułów, noga, głowa — brzegi stroju wyznaczają WYŁĄCZNIE pola cięć
    def strefa(b):
        if b.startswith(("hand", "index", "middle", "ring", "pinky", "thumb")): return "dlon"
        if b.startswith(("upperarm", "lowerarm")): return "reka"
        if b.startswith(("thigh", "calf", "foot", "ball")): return "noga"
        if b == "head": return "glowa"
        return "tulow"
    Z = np.array([strefa(x) for x in kosc_tr(T)])
    # pachwina/pośladki z wagą miednicy, a leżące poniżej krocza — to noga (nogawka tnie je po osi uda)
    Cz = Vg[T].mean(1)
    Z[(Z == "tulow") & (Cz[:, 1] < jp["thigh_l"][1] - 0.02)] = "noga"
    w = lambda *zz: np.isin(Z, zz)
    T, TU = tnij(T, TU, w("reka"), pole_kosci("upperarm", "lowerarm"), 0.52)
    for zz in (("tulow", "glowa", "reka"),): T, TU = tnij(T, TU, w(*zz), f_szyja, 0.0)
    for L in (0.975, 1.045): T, TU = tnij(T, TU, w("tulow", "noga"), f_y, L)
    # nogawka: współczesny krój (krojStroju 2.1.11 / bielizna3d: prosty brzeg na BRZEG_SPODENEK = 0,705 m, ~2/3 uda zakryte);
    # pas skóry pod lajkry (malowane shaderem bielizny od brzegu nogawki w dół) do 0,62 m
    for L in (BRZEG_SPODENEK, 0.62): T, TU = tnij(T, TU, w("noga", "tulow"), f_y, L)
    for L in (0.07, 0.78, 0.93): T, TU = tnij(T, TU, w("noga"), pole_kosci("calf", "foot"), L)
    T, TU = tnij(T, TU, w("noga"), f_y, 0.045)  # dół skarpety na stopie (w bucie) — równy brzeg
    T, TU = tnij(T, TU, w("glowa", "tulow"), f_wlosy, 0.0)
    W, Vg = sw[0], sw[1]
    for k, X in zip(nazwy, sw[2:]): morfy[k] = X
    VT = np.array(VTl)
    n = len(Vg)
    tri_all, tri_uv = T, TU
    log("po cięciach:", len(T), "trójkątów,", n, "wierzchołków")
    Nall = normalne(Vg, tri_all)
    # ——— regiony: strefa + wartości pól w środku trójkąta (linie cięć są gładkie, więc i brzegi części) ———
    C = Vg[T].mean(1); kb = kosc_tr(T); sgn = np.where(C[:, 0] > 0, "l", "r")
    def tc(c, a, b, s_): return float(t_os(c[None], a + "_" + s_, b + "_" + s_)[0])
    reg = []
    for i in range(len(T)):
        c = C[i]; z = Z[i]; s_ = sgn[i]
        szyja = f_szyja(np.array([0]))[0] if False else (c[1] - np.interp(np.degrees(np.arctan2(c[0], c[2] - 0.02)), np.arange(-180, 181, 15), DEK) > 0)
        if z == "dlon": r = "Dlonie"
        elif z == "reka": r = "Koszulka" if tc(c, "upperarm", "lowerarm", s_) < 0.52 and not szyja else "Przedramie"
        elif z == "glowa": r = "Skora" if szyja or c[1] > P0[1] + 0.06 else "Koszulka"
        elif z == "tulow":
            if szyja: r = "Skora"
            elif c[1] > 1.045: r = "Koszulka"
            elif c[1] > 0.975: r = "KS"
            else: r = "Spodenki" if c[1] > BRZEG_SPODENEK else "Lajkry"
        else:  # noga
            tt = tc(c, "thigh", "calf", s_); t2 = tc(c, "calf", "foot", s_)
            if c[1] > 1.045: r = "Koszulka"
            elif c[1] > 0.975: r = "KS"
            elif c[1] > BRZEG_SPODENEK: r = "Spodenki"
            elif c[1] > 0.62: r = "Lajkry"
            elif t2 < 0.07: r = "Skora"
            elif t2 < 0.78: r = "Getry"
            elif t2 < 0.93: r = "Skarpety"
            else: r = "Buty" if c[1] < 0.045 else "Skarpety"  # skarpeta antypoślizgowa na stopie — wchodzi do buta
        reg.append(r)
    reg = np.array(reg)
    # ——— powłoki strojów i warstwy skóry ———
    kr = sasiedzi(n, tri_all)
    a_, b_ = kr[:, 0], kr[:, 1]; dl = np.linalg.norm(Vg[a_] - Vg[b_], axis=1)
    def wierzch(rr):
        m = np.zeros(n, bool); m[np.unique(tri_all[np.isin(reg, rr)])] = True; return m
    skora_reg = ["Skora", "Przedramie", "Dlonie", "Lajkry"]
    mS = wierzch(["Koszulka", "Spodenki", "KS"])
    gran = wierzch(skora_reg) & mS
    dist = np.full(n, 1e9); dist[gran] = 0
    for _ in range(60):
        nd_ = np.full(n, 1e9); np.minimum.at(nd_, a_, dist[b_] + dl); dist = np.minimum(dist, nd_)
    zakl = dist < 0.035
    def brzeg(rr):
        """Wierzchołki brzegu regionu (krawędź w jednym trójkącie regionu)."""
        from collections import Counter
        ek = Counter()
        for t in tri_all[np.isin(reg, rr)]:
            for e in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): ek[(min(e), max(e))] += 1
        m = np.zeros(n, bool)
        for (a, b), k in ek.items():
            if k == 1: m[a] = m[b] = True
        return m
    # wcięcie między pośladkami: dla powłok stroju zastępujemy je „mostem” (wierzchołki wyciągnięte na obwiednię i rozłożone
    # równomiernie relaksacją) — bez zagiętych trójkątów na środku pleców i spodenek
    Vmost = Vg.copy()
    lata = (Vg[:, 2] < -0.02) & (np.abs(Vg[:, 0]) < 0.06) & (Vg[:, 1] > 0.74) & (Vg[:, 1] < 1.12)
    tyl_i = np.nonzero((Vg[:, 2] < -0.02) & (Vg[:, 1] > 0.72) & (Vg[:, 1] < 1.14) & (np.abs(Vg[:, 0]) < 0.2))[0]
    for i in np.nonzero(lata)[0]:
        ok = (np.abs(Vg[tyl_i, 1] - Vg[i, 1]) < 0.01)
        if ok.any(): Vmost[i, 2] = min(Vmost[i, 2], (Vg[tyl_i[ok], 2] + 0.12 * np.abs(Vg[tyl_i[ok], 0] - Vg[i, 0])).min())
    for _ in range(80): Vmost = wygladz(Vmost, kr, lata, 1, 0.5)
    def powloka(rr, off, it, luz=None):
        m = wierzch(rr)
        # brzeg przypięty do linii cięcia (równy obrąbek); wnętrze wygładzone (bez pępka, mięśni)
        P = wygladz_taubin(Vmost, kr, m & ~brzeg(rr), it)
        Nn = normalne(P, tri_all)
        o = np.full(n, off) if luz is None else off + luz(Vg)
        P = P + Nn * o[:, None]
        d = np.einsum("ij,ij->i", P - Vg, Nall); za_malo = m & (d < 0.004)
        P[za_malo] += Nall[za_malo] * (0.004 - d[za_malo])[:, None]
        return P
    luzK = lambda X: np.clip((1.12 - X[:, 1]) / 0.12, 0, 1) * 0.011  # dół koszulki luźniej i NAD spodenkami
    luzS = lambda X: np.clip((0.80 - X[:, 1]) / 0.09, 0, 1) * 0.007 - np.clip((X[:, 1] - 0.93) / 0.05, 0, 1) * 0.004
    Pk = powloka(["Koszulka", "KS"], OFF["Koszulka"], 60, luzK)  # tkanina przerzucona nad zagłębieniami (kręgosłup, pośladki)
    # opadanie: koszulka wisi z najbardziej wysuniętych punktów powyżej (łopatki, klatka, mięśnie najszersze) — nie oblepia
    # pośladków, talii ani brzucha (jak prawdziwa koszulka meczowa); kierunek przód/tył i boki osobno
    bK = brzeg(["Koszulka", "KS"])
    mK = wierzch(["Koszulka", "KS"]) & ~(bK & (Vg[:, 1] > 1.1)) & (Vg[:, 1] < 1.32) & (Vg[:, 1] > 0.9)  # dolny obrąbek też opada
    tul = wierzch(["Koszulka", "KS", "Spodenki"]) & (Vg[:, 1] > 0.9) & (Vg[:, 1] < 1.45)
    mK = mK & np.isin(np.arange(n), np.unique(tri_all[np.isin(Z, ["tulow", "noga"])]))
    S = Pk[tul]; iS = np.nonzero(mK)[0]
    for i0 in range(0, len(iS), 400):
        ii = iS[i0:i0 + 400]; P = Pk[ii]
        dy = S[None, :, 1] - P[:, None, 1]; dx = np.abs(S[None, :, 0] - P[:, None, 0])
        # obwiednia stożkowa: tkanina zbliża się do ciała co najwyżej pod nachyleniem 0,3 (spływa z łopatek / klatki), okno w x
        # ważone (gaussowsko) — ciągła powierzchnia bez schodków
        wx = np.exp(-(dx / 0.025) ** 2); gor = (dy > 0) & (dy < 0.35)
        tylS = S[None, :, 2] < 0
        zt = np.where(gor & tylS, S[None, :, 2] + 0.3 * dy + (1 - wx) * 0.05, 9).min(1)
        zp = np.where(gor & ~tylS, S[None, :, 2] - 0.3 * dy - (1 - wx) * 0.05, -9).max(1)
        # poziomo (tył, nad pośladkami i lędźwiami): tkanina rozpięta nad wcięciem z pośladka na pośladek (nachylenie 0,12)
        poz = (np.abs(dy) < 0.012) & tylS & (dx < 0.14)
        zh = np.where(poz, S[None, :, 2] + 0.12 * dx, 9).min(1); zt = np.minimum(zt, np.where(P[:, 1] < 1.12, zh, 9))
        tyl = P[:, 2] < 0
        nz = np.where(tyl, np.minimum(P[:, 2], np.where(zt < 8, zt, P[:, 2])), np.maximum(P[:, 2], np.where(zp > -8, zp, P[:, 2])))
        Pk[ii, 2] = P[:, 2] + np.clip(nz - P[:, 2], -0.04, 0.04)
    Pk = wygladz_taubin(Pk, kr, mK & ~bK, 40)
    hem = mK & bK  # obrąbek: wygładzony wzdłuż samej linii brzegu (bez ząbków)
    kb_ = kr[hem[kr[:, 0]] & hem[kr[:, 1]]]
    for _ in range(20):
        S_ = np.zeros_like(Pk); np.add.at(S_, kb_[:, 0], Pk[kb_[:, 1]]); dg = np.bincount(kb_[:, 0], minlength=n)
        m_ = hem & (dg > 0); Pk[m_] = Pk[m_] * 0.5 + 0.5 * (S_[m_] / dg[m_][:, None]); Pk[m_, 1] = Vg[m_, 1] + (Pk[m_, 1] - Vg[m_, 1]) * 0  # linia na stałej wysokości
    Ps = powloka(["Spodenki", "KS"], OFF["Spodenki"], 30, luzS)
    # spodenki: tył przerzucony nad wcięciem między pośladkami (poziomo, z obu pośladków), krok bez wcinania
    mSp = wierzch(["Spodenki"]) & ~brzeg(["Spodenki", "KS"]) & (np.abs(Vg[:, 0]) < 0.07) & (Vg[:, 2] < 0.0)
    iS = np.nonzero(mSp)[0]; S = Ps[wierzch(["Spodenki", "KS"]) & (Vg[:, 2] < 0)]
    for i in iS:
        ok = (np.abs(S[:, 1] - Ps[i, 1]) < 0.012) & (np.abs(S[:, 0]) < 0.09)
        if ok.any(): Ps[i, 2] = min(Ps[i, 2], S[ok, 2].min() + 0.004 * (np.abs(Ps[i, 0]) / 0.07))
    Ps = wygladz_taubin(Ps, kr, mSp, 8)
    # zakładka koszulki na spodenkach: spodenki pod koszulką tuż przy skórze (nigdy nie przebijają koszulki)
    mKS = wierzch(["KS"])
    Ps[mKS] = Vg[mKS] + Nall[mKS] * 0.003
    Pg = Vg + Nall * OFF["Getry"]
    # but: cholewka bez palców (mocne wygładzenie stopy), podeszwa płaska — kształt końcowy nadaje korki3d (przebudujButy)
    mB = wierzch(["Buty"])
    Pb = wygladz(Vg, kr, mB & ~brzeg(["Buty"]), 40, 0.6)
    Nb = normalne(Pb, tri_all); Pb = Pb + Nb * OFF["Buty"]
    d = np.einsum("ij,ij->i", Pb - Vg, Nall); zm = mB & (d < 0.003); Pb[zm] += Nall[zm] * (0.003 - d[zm])[:, None]
    Pb = wygladz_taubin(Pb, kr, mB & ~brzeg(["Buty"]), 4)
    plan = []
    for r in skora_reg: plan.append((r, np.nonzero(reg == r)[0], Vg))
    pod_ = np.isin(reg, ["Koszulka", "Spodenki", "KS"]) & zakl[tri_all].all(1)
    # skóra pod brzegiem stroju w TEJ SAMEJ części co skóra obok (jeden odcień: ramię pod rękawem = przedramię, udo = lajkry)
    plan.append(("Przedramie", np.nonzero(pod_ & (Z == "reka"))[0], Vg))
    plan.append(("Lajkry", np.nonzero(pod_ & (Z == "noga") & (Vg[tri_all].mean(1)[:, 1] < 0.9))[0], Vg))
    plan.append(("Skora", np.nonzero(pod_ & ~(Z == "reka") & ~((Z == "noga") & (Vg[tri_all].mean(1)[:, 1] < 0.9)))[0], Vg))
    # skóra pod getrem (cała łydka): getr to osobna warstwa tkaniny — opuszczony odsłania TĘ SAMĄ skórę co kolano, ręce i twarz
    # (jeden materiał skóry; bez malowania „skóry” kolorem w shaderze getra — wymóg gracza: jednolita skóra)
    plan.append(("Skora", np.nonzero(reg == "Getry")[0], Vg))
    plan.append(("Koszulka", np.nonzero(np.isin(reg, ["Koszulka", "KS"]))[0], Pk))
    plan.append(("Spodenki", np.nonzero(np.isin(reg, ["Spodenki", "KS"]))[0], Ps))
    plan.append(("Getry", np.nonzero(reg == "Getry")[0], Pg))
    plan.append(("Skarpety", np.nonzero(reg == "Skarpety")[0], Pg))
    # czapka włosów: skóra głowy nad linią włosów (pole f_wlosy > 0), odsunięta; morf „lysy” dociąga ją do czaszki
    czapka_t = np.nonzero((reg == "Skora") & (kb == "head") & (f_wlosy(np.arange(n))[T].mean(1) > 0))[0]
    mC = np.zeros(n, bool); mC[np.unique(tri_all[czapka_t])] = True
    Pc0 = wygladz(Vg, kr, mC, 3)
    Nc = normalne(Pc0, tri_all)
    from collections import Counter
    ek = Counter()
    for t in czapka_t:
        a, b, c = tri_all[t]
        for e in ((a, b), (b, c), (c, a)): ek[tuple(sorted(e))] += 1
    mb = np.zeros(n, bool)
    for (a, b), k in ek.items():
        if k == 1: mb[a] = mb[b] = True
    dcz = np.full(n, 1e9); dcz[mb] = 0
    for _ in range(30):
        nd_ = np.full(n, 1e9); np.minimum.at(nd_, a_, dcz[b_] + dl); dcz = np.minimum(dcz, nd_)
    rampa = np.clip(dcz / 0.035, 0, 1)
    offc = 0.0015 + (OFF["Wlosy"] - 0.0015) * rampa
    Pc = Pc0 + Nc * offc[:, None]
    lysy_d = -Nc * (offc - 0.0012)[:, None]
    plan.append(("Wlosy", czapka_t, Pc))
    # ——— gałki oczne (część „Oczy”): wierzchołki dopisane do tablic globalnych (wagi i morfy z 3 wierzchołków bazy) ———
    Pe, VTe, Te, TUe, Ie, We = oczy_mhclo(Vm)
    Pe = do_gry(Pe * 0.1)
    n_o = len(Vg); vt_o = len(VT); plan_vg = Vg
    Vg = np.concatenate([Vg, Pe]); W = np.concatenate([W, (W[Ie] * We[:, :, None]).sum(1)])
    for k in nazwy: morfy[k] = np.concatenate([morfy[k], (morfy[k][Ie] * We[:, :, None]).sum(1)])
    VT = np.concatenate([VT, VTe]); oczy_t = np.arange(len(tri_all), len(tri_all) + len(Te))
    tri_all = np.concatenate([tri_all, Te + n_o]); tri_uv = np.concatenate([tri_uv, TUe + vt_o])
    Nall = np.concatenate([Nall, normalne(Vg, tri_all)[n_o:]]); n = len(Vg)
    Vg_st = plan_vg
    plan = [(nm_, ti_, (Vg if P_ is Vg_st else P_)) for nm_, ti_, P_ in plan]
    # rogówka: kopułka nad tęczówką (w UV MakeHuman — krążek w rogu obrazu) → osobna, przezroczysta i lśniąca część „Rogowka”
    uvc = VT[tri_uv[oczy_t]].mean(1); rog = (uvc[:, 0] > 0.86) & (uvc[:, 1] < 0.14)
    plan.append(("Oczy", oczy_t[~rog], Vg)); plan.append(("Rogowka", oczy_t[rog], Vg))
    # ——— buty (loft): wierzchołki dopisane do tablic, wagi i morfy z najbliższej skóry stopy ———
    kosci_stopy = [i for i, nm_ in enumerate(kn) if nm_.startswith(("foot", "ball"))]
    stopa_v = np.isin(np.argmax(W, 1), kosci_stopy)
    for st_, zn in (("l", 1), ("r", -1)):
        mf = np.zeros(len(Vg), bool); mf[:len(Pg)] = stopa_v[:len(Pg)] & (np.sign(Vg[:len(Pg), 0]) == zn)
        Vs = Vg[mf]; iVs = np.nonzero(mf)[0]
        A_, B_ = jp["foot_" + st_], jp["ball_" + st_]
        msk = np.zeros(len(Pg), bool); msk[np.unique(tri_all[np.nonzero(reg == "Skarpety")[0]])] = True; msk &= np.sign(Vg[:len(Pg), 0]) == zn
        Pbut, UVb, Tb = but_loft(Vs, A_, B_, Sk=Pg[msk])
        Ii, Wi = idw(Pbut, Vs); gl_ = iVs[Ii]
        n_b = len(Vg); vt_b = len(VT)
        Vg = np.concatenate([Vg, Pbut]); W = np.concatenate([W, (W[gl_] * Wi[:, :, None]).sum(1)])
        for k in nazwy: morfy[k] = np.concatenate([morfy[k], (morfy[k][gl_] * Wi[:, :, None]).sum(1)])
        VT = np.concatenate([VT, UVb]); but_t = np.arange(len(tri_all), len(tri_all) + len(Tb))
        tri_all = np.concatenate([tri_all, Tb + n_b]); tri_uv = np.concatenate([tri_uv, Tb + vt_b])
        n = len(Vg); Nall = np.concatenate([Nall, normalne(Vg, tri_all)[n_b:]])
        plan = [(nm_, ti_, (Vg if P_ is plan[0][2] else P_)) for nm_, ti_, P_ in plan]
        plan.append(("Buty", but_t, Vg))
        # kołnierz dzianinowy (wariant korka „ze skarpetą” — widoczność wg DNA w grze)
        Skn = Pg[msk]; Pk2, UVk, Tk = kolnierz_dzianinowy(Skn)
        iS = np.nonzero(msk)[0]; Ii, Wi = idw(Pk2, Skn); gl2 = iS[Ii]
        n_k = len(Vg); vt_k = len(VT)
        Vg = np.concatenate([Vg, Pk2]); W = np.concatenate([W, (W[gl2] * Wi[:, :, None]).sum(1)])
        for k in nazwy: morfy[k] = np.concatenate([morfy[k], (morfy[k][gl2] * Wi[:, :, None]).sum(1)])
        VT = np.concatenate([VT, UVk]); kol_t = np.arange(len(tri_all), len(tri_all) + len(Tk))
        tri_all = np.concatenate([tri_all, Tk + n_k]); tri_uv = np.concatenate([tri_uv, Tk + vt_k])
        n = len(Vg); Nall = np.concatenate([Nall, normalne(Vg, tri_all)[n_k:]])
        plan = [(nm_, ti_, (Vg if P_ is plan[0][2] else P_)) for nm_, ti_, P_ in plan]
        plan.append(("KolnierzButa", kol_t, Vg))
    # ——— budowa prymitywów ———
    porz = ["Skora", "Koszulka", "Spodenki", "Getry", "Buty", "Wlosy", "Lajkry", "Skarpety", "Przedramie", "Dlonie", "Oczy", "Rogowka", "KolnierzButa"]
    prym = {}
    for nm, ti, P in plan:
        prym.setdefault(nm, []).append((ti, P))
    pis = glb.Pisarz()
    # obraz skóry (E1: tekstura MakeHuman ze starego modelu — ten sam układ UV MakeHuman; E2 podmienia na 4K)
    img_dane, _ = st.widok(J["images"][0]["bufferView"])
    img_bv = pis.surowe(img_dane)
    prims = []
    # materiały: stare 10 (kontrakt strojów) + nowe części postaci 4K
    KONTRAKT = ["Skora", "Koszulka", "Spodenki", "Getry", "Buty", "Wlosy", "Lajkry", "Skarpety", "Przedramie", "Dlonie"]
    nj_mat = [json.loads(json.dumps(m)) for m in J["materials"] if m["name"] in KONTRAKT]  # szablon może być już postacią 4K
    for m in nj_mat:
        m.pop("extras", None); m["pbrMetallicRoughness"]["baseColorTexture"] = {"index": 0} if m["name"] == "Skora" else m["pbrMetallicRoughness"].get("baseColorTexture")
        if m["pbrMetallicRoughness"]["baseColorTexture"] is None: m["pbrMetallicRoughness"].pop("baseColorTexture")
    for m in nj_mat:
        m["extras"] = {"postac4k": 1}
    nj_mat.append({"name": "Oczy", "pbrMetallicRoughness": {"baseColorTexture": {"index": 1}, "metallicFactor": 0, "roughnessFactor": 0.08}, "extras": {"postac4k": 1}})
    nj_mat.append({"name": "KolnierzButa", "pbrMetallicRoughness": {"baseColorFactor": [0.08, 0.08, 0.08, 1], "metallicFactor": 0, "roughnessFactor": 0.85}, "extras": {"postac4k": 1}})
    nj_mat.append({"name": "Rogowka", "alphaMode": "BLEND", "pbrMetallicRoughness": {"baseColorFactor": [1, 1, 1, 0.06], "metallicFactor": 0, "roughnessFactor": 0.02}, "extras": {"postac4k": 1}})
    import io
    from PIL import Image
    bo = io.BytesIO(); Image.open(os.path.join(os.environ.get("POSTAC4K_TMP", "/tmp/postac4k"), "tex/oko_2048.png")).save(bo, "WEBP", quality=90, method=6)
    oko_bv = pis.surowe(bo.getvalue())
    raport = {"czesci": {}, "morfy": len(nazwy), "korona": float(korona), "skala": float(s)}
    for nm in porz:
        if nm not in prym: continue
        listy = prym[nm]
        kl = {}; pos = []; nor = []; uv = []; jo = []; we = []; src = []; idx = []
        for ti, P in listy:
            Np = Nall if P is Vg else normalne(P, tri_all[ti])
            for t in ti:
                for k in range(3):
                    v = int(tri_all[t, k]); vt = int(tri_uv[t, k]); key = (v, vt, id(P))
                    if key not in kl:
                        kl[key] = len(pos); pos.append(P[v]); nor.append(Np[v]); uv.append(VT[vt] if vt >= 0 else (0, 0)); src.append(v)
                    idx.append(kl[key])
            # obrąbek: podwinięcie tkaniny przy każdym brzegu powłoki — pasek od brzegu do skóry (grubość materiału, bez szczeliny)
            if nm in OBRABEK:
                gl_ = OBRABEK[nm]; ek = {}
                for t in ti:
                    a0, b0, c0 = (int(x) for x in tri_all[t])
                    for e in ((a0, b0, t), (b0, c0, t), (c0, a0, t)): ek.setdefault((min(e[0], e[1]), max(e[0], e[1])), []).append(e)
                wew = {}
                def wewn(v, t):
                    if v not in wew:
                        k = [kk for kk in range(3) if tri_all[t, kk] == v][0]; vt = int(tri_uv[t, k])
                        c_ = P[tri_all[t]].mean(0); d_ = P[v] - c_; d_ = d_ - Np[v] * (d_ @ Np[v]); d_ /= max(1e-9, np.linalg.norm(d_))
                        nn_ = d_ * 0.9 - Np[v] * 0.3; nn_ /= np.linalg.norm(nn_)
                        wew[v] = len(pos); pos.append(P[v] - Np[v] * gl_); nor.append(nn_); uv.append(VT[vt] if vt >= 0 else (0, 0)); src.append(v)
                    return wew[v]
                for lst in ek.values():
                    if len(lst) != 1: continue
                    a0, b0, t = lst[0]
                    if nm == "Koszulka" and (P[a0, 1] + P[b0, 1]) / 2 > 1.45: continue  # dekolt: obrąbek daje kołnierz 3D
                    ka = kl[(a0, int(tri_uv[t, list(tri_all[t]).index(a0)]), id(P))]; kb_ = kl[(b0, int(tri_uv[t, list(tri_all[t]).index(b0)]), id(P))]
                    ai, bi = wewn(a0, t), wewn(b0, t)
                    idx += [ka, bi, kb_, ka, ai, bi]
        src = np.array(src); pos = np.array(pos, np.float32); nor = np.array(nor, np.float32)
        uv = np.array(uv, np.float32); uv[:, 1] = 1 - uv[:, 1]
        w4 = np.argsort(-W[src], 1)[:, :4]; ww = np.take_along_axis(W[src], w4, 1); ww = ww / np.maximum(1e-9, ww.sum(1, keepdims=True))
        idx = np.array(idx, np.uint32 if len(pos) > 65535 else np.uint16)
        # kwantyzacja (KHR_mesh_quantization): normalne int8, UV uint16, wagi uint8 (suma dokładnie 255) — pozycje float (kod gry
        # czyta je w metrach: krój spodenek, cholewka buta, naszywki na piersi)
        nq = np.clip(np.round(nor / np.maximum(1e-9, np.linalg.norm(nor, axis=1, keepdims=True)) * 127), -127, 127).astype(np.int8)
        uq = np.clip(np.round(np.clip(uv, 0, 1) * 65535), 0, 65535).astype(np.uint16)
        wq = np.floor(ww * 255).astype(np.int32); r_ = 255 - wq.sum(1); wq[np.arange(len(wq)), 0] += r_; w4 = np.where(wq > 0, w4, 0); wq = wq.astype(np.uint8)
        a = {"POSITION": pis.akcesor(pos, "VEC3", 34962, minmax=True), "NORMAL": pis.akcesor(nq, "VEC3", 34962, normalized=True),
             "TEXCOORD_0": pis.akcesor(uq, "VEC2", 34962, normalized=True), "JOINTS_0": pis.akcesor(w4.astype(np.uint8), "VEC4", 34962),
             "WEIGHTS_0": pis.akcesor(wq, "VEC4", 34962, normalized=True)}
        tg = []
        for mn in nazwy:
            D = morfy[mn][src].astype(np.float32)
            if mn == "lysy" and nm == "Wlosy": D = lysy_d[src].astype(np.float32)
            tg.append({"POSITION": pis.akcesor_rzadki(D)})
        mat_i = [m["name"] for m in nj_mat].index(nm)
        ex = {"postac4k": 1, **({"kroj2111": True} if nm == "Spodenki" else {"skoraPod": True} if nm == "Getry" else {})}  # nogawka już we współczesnym kroju — krojStroju jej nie wydłuża
        prims.append({**({"extras": ex} if ex else {}), "attributes": a, "indices": pis.akcesor(idx, "SCALAR", 34963), "material": mat_i, "targets": tg, "mode": 4})
        raport["czesci"][nm] = {"wierzcholki": int(len(pos)), "trojkaty": int(len(idx) // 3)}
    # ——— JSON: węzły i animacje ze starego modelu, nowe przesunięcia kości, macierze wiązania ———
    nj = json.loads(json.dumps(J))
    for i, t in nowe_t.items(): nj["nodes"][i]["translation"] = [float(x) for x in t]
    ib = []
    for i in joints:
        M = np.eye(4); M[:3, :3] = Rw[i]; M[:3, 3] = Pw[i]
        ib.append(la.inv(M).T.reshape(-1))
    ib = np.array(ib, np.float32)
    nj["meshes"] = [{"name": "base", "primitives": prims, "extras": {"targetNames": nazwy, "postac4k": 1}}]
    nj["skins"][0]["inverseBindMatrices"] = pis.akcesor(ib, "MAT4")
    # animacje: przepisanie akcesorów (wejścia/wyjścia) do nowego bufora
    mapa = {}
    def przepisz(i):
        if i in mapa: return mapa[i]
        a = J["accessors"][i]; dane = st.akcesor(i)
        typ = a["type"]
        k = pis.akcesor(dane.astype(dane.dtype), typ, minmax=(a.get("min") is not None))
        mapa[i] = k; return k
    for an in nj["animations"]:
        for sm in an["samplers"]:
            sm["input"] = przepisz(sm["input"]); sm["output"] = przepisz(sm["output"])
    nj["images"] = [{"bufferView": img_bv, "mimeType": "image/webp", "name": "skora_e1"}, {"bufferView": oko_bv, "mimeType": "image/webp", "name": "oko"}]
    nj["textures"] = [{"extensions": {"EXT_texture_webp": {"source": 0}}, "sampler": 0}, {"extensions": {"EXT_texture_webp": {"source": 1}}, "sampler": 0}]
    nj["materials"] = nj_mat
    nj["extensionsUsed"] = sorted(set(nj.get("extensionsUsed", [])) | {"KHR_mesh_quantization"})
    nj["extensionsRequired"] = sorted(set(nj.get("extensionsRequired", [])) | {"KHR_mesh_quantization"})
    nj["asset"] = {"generator": "Dziewiątka postac4k (MakeHuman CC0)", "version": "2.0"}
    pis.zapisz(nj, wyj)
    raport["rozmiar"] = os.path.getsize(wyj)
    oL = Vg0[grupy["helper-l-eye"]].mean(0); oP = Vg0[grupy["helper-r-eye"]].mean(0)
    raport["glowa"] = {"okoL": oL.round(4).tolist(), "okoP": oP.round(4).tolist(), "korona": float(korona),
                       "nos": Vg0[cialo][np.argmax(Vg0[cialo][:, 2] * (Vg0[cialo][:, 1] > 1.6))].round(4).tolist()}
    raport["stawy"] = {nazwa[i]: [round(float(x), 4) for x in Pw[i]] for i in kolej}
    log(json.dumps({k: v for k, v in raport.items() if k != "stawy"}, ensure_ascii=False))
    if raport_p: json.dump(raport, open(raport_p, "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
