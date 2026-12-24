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
OBRABEK = {"Koszulka": 0.003, "Spodenki": 0.0058, "Getry": 0.0015, "Spodnie": 0.008}
BRZEG_SPODENEK = 0.67  # = krojStroju.KROJ_SPODENEK.brzeg — ~9 cm nad środkiem rzepki (FILMY_ANALIZA §10, K11)
CIECIE_SPODENEK = BRZEG_SPODENEK + 0.006  # cięcie tkaniny: podwinięty obrąbek kończy się dokładnie na BRZEG_SPODENEK
OFF = {"Spodnie": 0.016, "Koszulka": 0.0105, "Spodenki": 0.0085, "Buty": 0.0045, "Getry": 0.006, "Skarpety": 0.0045, "Wlosy": 0.016}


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
    dl = np.linalg.norm(N, axis=1); zero = dl < 1e-14
    if zero[np.unique(tri)].any():  # wierzchołki tylko w trójkątach zdegenerowanych (szwy, zwinięte odcinki) — normalna od sąsiadów
        E = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]])
        for _ in range(8):
            z = np.nonzero(zero)[0]
            if len(z) == 0: break
            Nn = N / np.maximum(1e-14, np.linalg.norm(N, axis=1))[:, None]; S = np.zeros_like(N); np.add.at(S, E[:, 0], Nn[E[:, 1]])
            N[zero] = S[zero]; zero = np.linalg.norm(N, axis=1) < 1e-14
        N[zero] = [0.0, 1.0, 0.0]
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


def podzial_cc(Q, nV):
    """Jeden krok Catmulla–Clarka na czworokątach (z brzegiem): macierz wag M (nowe × stare wierzchołki) i nowe czworokąty.
    Ta sama macierz przenosi położenia, wagi kości i morfy (podział liniowy w danych wierzchołka) — bez kanciastych brył."""
    from collections import defaultdict
    Q = np.asarray(Q); nF = len(Q)
    ef = defaultdict(list)
    for fi, q in enumerate(Q):
        for k in range(4): a, b = int(q[k]), int(q[(k + 1) % 4]); ef[(min(a, b), max(a, b))].append(fi)
    ed = {e: i for i, e in enumerate(ef)}; nE = len(ed)
    M = np.zeros((nV + nE + nF, nV))
    Fm = np.zeros((nF, nV))
    for fi, q in enumerate(Q): Fm[fi, q] += 0.25
    M[nV + nE:] = Fm
    sas = defaultdict(set); fv = defaultdict(list); brz = defaultdict(list)
    for (a, b), fs in ef.items():
        r = np.zeros(nV); r[a] += 0.5; r[b] += 0.5
        if len(fs) == 2: r = 0.5 * r + 0.5 * Fm[fs].mean(0)
        else: brz[a].append(b); brz[b].append(a)
        M[nV + ed[(a, b)]] = r; sas[a].add(b); sas[b].add(a)
    for fi, q in enumerate(Q):
        for v in q: fv[int(v)].append(fi)
    for v in range(nV):
        if not sas[v]: M[v, v] = 1; continue
        if v in brz:
            M[v, v] += 0.75
            for u in brz[v][:2]: M[v, u] += 0.125
            continue
        nv = len(sas[v]); Fv = Fm[fv[v]].mean(0); R = np.zeros(nV)
        for u in sas[v]: R[v] += 0.5 / nv; R[u] += 0.5 / nv
        M[v] = (Fv + 2 * R) / nv; M[v, v] += (nv - 3) / nv
    Qn = []
    for fi, q in enumerate(Q):
        for k in range(4):
            a, b, c = int(q[(k - 1) % 4]), int(q[k]), int(q[(k + 1) % 4])
            Qn.append([b, nV + ed[(min(b, c), max(b, c))], nV + nE + fi, nV + ed[(min(a, b), max(a, b))]])
    return M, np.array(Qn)


def tekstura_zebow(W_=1024, H_=256):
    """Łuk zębowy (u: od tylnego trzonowca przez siekacze do drugiego trzonowca, v: 0 brzeg sieczny → 1 dziąsło):
    16 zębów o szerokościach anatomicznych (siekacz przyśrodkowy 8,5 mm … trzonowce 10 mm), szkliwo lekko kremowe,
    półprzezroczysty brzeg sieczny, ciemne przestrzenie międzyzębowe, dziąsło z brodawkami; głębiej w jamie ust ciemniej."""
    szer = [10, 10, 9, 7, 7, 7.5, 6.5, 8.5]; szer = szer + szer[::-1]
    gr = np.cumsum([0] + szer) / sum(szer)
    u = (np.arange(W_) + 0.5) / W_; v = (np.arange(H_) + 0.5) / H_
    k = np.clip(np.searchsorted(gr, u) - 1, 0, 15); t = (u - gr[k]) / (gr[k + 1] - gr[k])
    U, V_ = np.meshgrid(t, v); K = np.tile(k, (H_, 1)); Uu = np.tile(u, (H_, 1))
    linia = 0.84 - 0.1 * (1 - (2 * U - 1) ** 2)  # brzeg dziąsła: łuk nad koroną, brodawka między zębami niżej
    zab = V_ < linia
    przod = np.clip(1 - np.abs(2 * Uu - 1), 0, 1)  # 1 — siekacze, 0 — trzonowce (tył jamy ust)
    szkl = np.array([0.88, 0.8, 0.66])
    c = np.where(zab[..., None], szkl, np.array([0.72, 0.36, 0.36]))
    brzegZ = np.abs(2 * U - 1)
    c = c * np.where(zab, (1 - 0.3 * brzegZ ** 2) * (1 - 0.75 * np.clip((brzegZ - 0.7) / 0.3, 0, 1) ** 1.3), 1)[..., None]  # wypukła korona, szczeliny między zębami
    c = np.where(zab[..., None], c * (1 - 0.12 * np.clip((V_ - linia + 0.12) / 0.12, 0, 1))[..., None], c)  # szyjka zęba
    sie = np.clip(1 - V_ / 0.1, 0, 1) * zab
    c = c * (1 - sie[..., None] * 0.25) + sie[..., None] * 0.25 * np.array([0.62, 0.62, 0.62])  # brzeg sieczny przezierny
    c = c * 0.85 * (0.18 + 0.82 * przod ** 1.5)[..., None]  # okluzja jamy ust: trzonowce w cieniu
    return (np.clip(c, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)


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


def _rzut_z(V, T, x0, y0, nx, ny, h):
    """Rzut prostopadły (kamera z przodu, +z): na siatce xy (krok h) najbliższy trójkąt, jego współrzędne barycentryczne i z."""
    Z = np.full((ny, nx), -1e9); I = np.full((ny, nx), -1, np.int64); B = np.zeros((ny, nx, 3))
    for k, t in enumerate(T):
        p = V[t]; xs, ys = p[:, 0], p[:, 1]
        i0, i1 = max(0, int((xs.min() - x0) / h)), min(nx - 1, int((xs.max() - x0) / h) + 1)
        j0, j1 = max(0, int((ys.min() - y0) / h)), min(ny - 1, int((ys.max() - y0) / h) + 1)
        if i0 > i1 or j0 > j1: continue
        gx, gy = np.meshgrid(x0 + h * np.arange(i0, i1 + 1), y0 + h * np.arange(j0, j1 + 1))
        d = (ys[1] - ys[2]) * (xs[0] - xs[2]) + (xs[2] - xs[1]) * (ys[0] - ys[2])
        if abs(d) < 1e-14: continue
        a = ((ys[1] - ys[2]) * (gx - xs[2]) + (xs[2] - xs[1]) * (gy - ys[2])) / d
        b = ((ys[2] - ys[0]) * (gx - xs[2]) + (xs[0] - xs[2]) * (gy - ys[2])) / d
        c = 1 - a - b; ok = (a >= -1e-6) & (b >= -1e-6) & (c >= -1e-6)
        z = a * p[0, 2] + b * p[1, 2] + c * p[2, 2]
        sub = Z[j0:j1 + 1, i0:i1 + 1]; lep = ok & (z > sub)
        sub[lep] = z[lep]; I[j0:j1 + 1, i0:i1 + 1][lep] = k
        Bs = B[j0:j1 + 1, i0:i1 + 1]; Bs[lep] = np.stack([a[lep], b[lep], c[lep]], -1)
    return Z, I, B


def rzesy_i_lzy(V, Tsk, Toko, srodek, ziarno=11):
    """Rzęsy (wstążki: każdy włos 3 odcinki, wstążka skośna do powieki, zwężenie ku końcowi, podkręcenie w górę) i film
    łzowy (lśniący pasek wzdłuż dolnej krawędzi powieki, przy gałce). Brzeg powiek z rzutu z przodu: granica, gdzie gałka
    przestaje być widoczna spod skóry. Każdy punkt dostaje trójkąt skóry + wagi barycentryczne (morfy mrugania i wagi kości
    idą za powieką). Zwraca listę (P, UV, T, tri_skory (m×3), bary (m×3)) dla rzęs i dla łez."""
    rng = np.random.default_rng(ziarno)
    h = 0.00012; x0, y0 = srodek[0] - 0.026, srodek[1] - 0.02; nx, ny = int(0.052 / h), int(0.04 / h)
    Zs, Is, Bs = _rzut_z(V, Tsk, x0, y0, nx, ny, h)
    Zo, Io, _ = _rzut_z(V, Toko, x0, y0, nx, ny, h)
    oko = (Io >= 0) & (Zo > Zs)
    jj, ii = np.nonzero(oko)
    # tylko spójny obszar przy środku gałki
    ci, cj = int((srodek[0] - x0) / h), int((srodek[1] - y0) / h)
    xmin, xmax = ii.min(), ii.max()
    def brzeg(i, gora):
        j = cj
        col = oko[:, i]
        if not col[j]:
            js = np.nonzero(col)[0]
            if not len(js): return None
            j = js[np.argmin(np.abs(js - cj))]
        while 0 < j < ny - 1 and col[j]: j += 1 if gora else -1
        j += 1 if gora else -1  # o krok w skórę
        return j
    wyn = {}
    for gora in (True, False):
        pts = []
        for i in range(xmin + 2, xmax - 1):
            j = brzeg(i, gora)
            if j is None or Is[j, i] < 0: continue
            pts.append((i, j))
        pts = np.array(pts)
        # wygładzenie krzywej brzegu (schodki siatki rzutu)
        jy = np.convolve(np.pad(pts[:, 1].astype(float), 6, mode="edge"), np.ones(13) / 13, "valid")
        wyn[gora] = (pts[:, 0], np.round(jy).astype(int))
    def punkt(i, j):
        k = Is[j, i]; b = Bs[j, i]; t = Tsk[k]
        return (V[t] * b[:, None]).sum(0), t, b
    lewe = srodek[0] > 0  # oko lewe (+x): strona skroniowa to +x
    out = []
    # ——— rzęsy ———
    P_, UV_, T_, TR_, B_ = [], [], [], [], []
    for gora, ile, dl0, dl1, fi0, fi1, u0, u1, sz_ in ((True, 110, 0.0080, 0.0042, 0.25, 1.15, 0.07, 0.95, 0.00016), (False, 40, 0.0021, 0.0011, 0.45, 0.7, 0.2, 0.93, 0.00008)):
        I_, J_ = wyn[gora]; nI = len(I_)
        xs = (I_ - I_.min()) / max(1, I_.max() - I_.min())
        u_sk = xs if lewe else 1 - xs  # 0 przyśrodkowo (nos) → 1 skroniowo
        for _ in range(ile):
            u = u0 + (u1 - u0) * rng.random() ** 0.9
            k = int(np.argmin(np.abs(u_sk - u)))
            k2 = min(nI - 1, k + 1); kp = max(0, k - 1)
            p, tr, b = punkt(I_[k], J_[k])
            pa, _, _ = punkt(I_[k2], J_[k2]); pb, _, _ = punkt(I_[kp], J_[kp])
            tg = pa - pb; tg /= max(1e-9, np.linalg.norm(tg))
            wy = np.array([0, 1.0 if gora else -1.0, 0]); wy -= tg * (wy @ tg); wy /= np.linalg.norm(wy)
            fw = np.cross(tg, wy); fw *= np.sign(fw[2]) or 1
            # profil długości: najdłuższe w środkowo-skroniowej części, krótkie przy kącikach
            prof = np.sin(np.pi * np.clip((u - u0 + 0.03) / (u1 - u0 + 0.06), 0, 1)) ** 0.6 * (0.85 + 0.25 * u)
            L = (dl1 + (dl0 - dl1) * prof) * (0.82 + 0.3 * rng.random())
            fi_a = fi0 + rng.normal(0, 0.08); fi_b = fi1 + rng.normal(0, 0.15)
            boczny = (0.2 * (u - 0.5) * (1 if lewe else -1) + rng.normal(0, 0.08))
            korz = p + fw * rng.normal(0.0002, 0.0001) - wy * 0.00035
            szer0 = sz_ * (0.8 + 0.4 * rng.random())
            N_SEG = 3
            pt = korz.copy(); osie = []
            for s_ in range(N_SEG + 1):
                f = s_ / N_SEG
                fi = fi_a + (fi_b - fi_a) * f ** 1.6
                d = fw * np.cos(fi) + wy * np.sin(fi) + np.array([boczny, 0, 0]) * f
                d /= np.linalg.norm(d)
                osie.append((pt.copy(), d, f))
                pt = pt + d * L / N_SEG
            for wst in range(1):  # jedna wstążka skośna (widoczna z przodu i z profilu) — mniej wierzchołków z morfami
                base = len(P_)
                for (q, d, f) in osie:
                    w = szer0 * (1 - 0.75 * f)
                    bok = tg * 0.8 + np.cross(d, tg) * 0.6
                    bok = bok - d * (bok @ d); bok /= max(1e-9, np.linalg.norm(bok))
                    for sg in (-1, 1):
                        P_.append(q + bok * w * sg); UV_.append((0.5 + 0.5 * sg, f)); TR_.append(tr); B_.append(b)
                for s_ in range(N_SEG):
                    a0 = base + 2 * s_
                    T_.append([a0, a0 + 1, a0 + 3]); T_.append([a0, a0 + 3, a0 + 2])
    out.append((np.array(P_), np.array(UV_), np.array(T_), np.array(TR_), np.array(B_)))
    # ——— film łzowy: pasek wzdłuż dolnego brzegu, od skóry do gałki (meniskus), od kącika do kącika ———
    I_, J_ = wyn[False]
    P_, UV_, T_, TR_, B_ = [], [], [], [], []
    kroki = np.linspace(0, len(I_) - 1, 40).astype(int)
    for n_, k in enumerate(kroki):
        p, tr, b = punkt(I_[k], J_[k])
        jo = J_[k] + 4  # ~0,5 mm w stronę gałki
        zo = Zo[min(ny - 1, jo), I_[k]]
        q = np.array([p[0], y0 + h * jo, max(zo, p[2] - 0.0012) + 0.00015])
        r_ = p + np.array([0, 0.00005, 0.0002])
        P_ += [r_, q]; UV_ += [(n_ / 39, 0), (n_ / 39, 1)]; TR_ += [tr, tr]; B_ += [b, b]
        if n_: a0 = 2 * (n_ - 1); T_.append([a0, a0 + 2, a0 + 3]); T_.append([a0, a0 + 3, a0 + 1])
    out.append((np.array(P_), np.array(UV_), np.array(T_), np.array(TR_), np.array(B_)))
    return out


def _w_wielokacie(q, pr, marg=0.0):
    """Czy punkty q (n×2) leżą wewnątrz zamkniętego wielokąta pr (promień parzystości), z marginesem marg (próbki przesunięte)."""
    def wew(p):
        x, y = p[:, 0][:, None], p[:, 1][:, None]; a = pr; b = np.roll(pr, -1, 0)
        c = ((a[:, 1] > y) != (b[:, 1] > y)) & (x < (b[:, 0] - a[:, 0]) * (y - a[:, 1]) / (b[:, 1] - a[:, 1] + 1e-12) + a[:, 0])
        return c.sum(1) % 2 == 1
    ok = wew(q)
    for dx, dy in ((marg, 0), (-marg, 0), (0, marg)): ok &= wew(q + [dx, dy])
    return ok


def _profil_buta2(Wp, Wm, H, Wo, Xo, rr, sp=0.004, rc=0.006, pochyl=0.0):
    """Przekrój buta (u, y) o STAŁEJ liczbie punktów w każdym odcinku (podeszwa, ścianki, łuki dachu, brzeg otworu, wnętrze
    otworu) — otwór na nogę maleje do zera płynnie (bez zmiany topologii i „skręcania” siatki między przekrojami).
    Wp/Wm — półszerokość po stronie +u/−u, H — wysokość dachu/brzegu, Wo/Xo — półszerokość i środek otworu (0 = dach zamknięty),
    rr — promień łuku dachu. Kierunek: od środka podeszwy ku +u. Liczba punktów: NK_PROFIL."""
    rr = max(0.002, min(rr, (H - sp - rc) * 0.95, Wp - 0.001, Wm - 0.001))
    a = np.clip((Wo - 0.0015) / 0.004, 0, 1)  # 0 → dach zamknięty (odcinki otworu leżą płasko na dachu)
    rb = 0.0016 * a; dep = 0.02 * a  # promień zaokrąglenia brzegu kołnierza, głębokość wnętrza otworu
    gp, gm = Wp - rr - pochyl * (H - rr - sp), -(Wm - rr - pochyl * (H - rr - sp))  # krańce płaskiej części dachu
    if Wo > 0: Woe = Wo
    else: Woe = 0.0
    Woe = max(Woe, 0.35 * max(0.0, min(gp - Xo, Xo - gm)))
    Woe = min(Woe, gp - Xo - rb - 1e-4, Xo - gm - rb - 1e-4) if (gp - Xo > rb and Xo - gm > rb) else 0.0
    pts = []
    def odc(p0, p1, n):
        for k in range(n): pts.append((p0[0] + (p1[0] - p0[0]) * k / n, p0[1] + (p1[1] - p0[1]) * k / n))
    def luk(cx, cy, r, a0, a1, n):
        for k in range(n): t_ = a0 + (a1 - a0) * k / n; pts.append((cx + r * np.cos(t_), cy + r * np.sin(t_)))
    odc((0.0, sp), (Wp - rc, sp), 6); luk(Wp - rc, sp + rc, rc, -np.pi / 2, 0, 4)
    lp, lm = pochyl * (H - rr - sp), pochyl * (H - rr - sp)  # ścianki zbiegają się ku górze (przekrój korka, nie „bochenek”)
    odc((Wp, sp + rc), (Wp - lp, H - rr), 7); luk(Wp - lp - rr, H - rr, rr, 0, np.pi / 2, 9)
    xr = Xo + Woe + rb
    odc((gp, H), (xr, H), 4); luk(xr, H - rb, rb, np.pi / 2, np.pi, 3)
    odc((Xo + Woe, H - rb), (Xo + Woe, H - dep), 3); odc((Xo + Woe, H - dep), (Xo - Woe, H - dep), 5)
    odc((Xo - Woe, H - dep), (Xo - Woe, H - rb), 3); luk(Xo - Woe - rb, H - rb, rb, 0, np.pi / 2, 3)
    odc((Xo - Woe - rb, H), (gm, H), 4); luk(-Wm + lm + rr, H - rr, rr, np.pi / 2, np.pi, 9)
    odc((-Wm + lm, H - rr), (-Wm, sp + rc), 7); luk(-Wm + rc, sp + rc, rc, np.pi, 1.5 * np.pi, 4)
    odc((-Wm + rc, sp), (0.0, sp), 6)
    return np.array(pts)


NK_PROFIL = 77


def but_loft(Vs, A, B, Sk=None, NT=64, NK=NK_PROFIL):
    """Korek (but piłkarski) z PROJEKTU, jak prawdziwy niski korek FG: cholewka zakrywa całe podbicie aż do języka przy kostce,
    otwór tylko wokół kostki (zapiętek ~6,8 cm, pod kostkami ~5,8 cm, język ~9,5 cm), przekrój owalny (kopyto), nosek migdałowy
    i uniesiony, szerokość jak stopa w śródstopiu (~10 cm). Przekroje wzdłuż stopy (pięta → nosek). Kształt NIE idzie za
    nierównościami stopy: to, co ze stopy w skarpecie wystaje poza projekt (niewidoczne pod butem), wciska `wcisnij`.
    Zwraca (P, UV, T, wcisnij)."""
    os_ = B - A; os_[1] = 0; os_ /= np.linalg.norm(os_); bok = np.cross([0, 1, 0], os_); bok /= np.linalg.norm(bok)
    zn = 1.0 if (A[0] > 0) else -1.0
    t = (Vs - A) @ os_; u = (Vs - A) @ bok; nis = Vs[:, 1] < 0.09
    t0, t1 = t[nis].min() - 0.010, t[nis].max() + 0.013; L = t1 - t0
    xs = (np.percentile(u[nis], 99) + np.percentile(u[nis], 1)) / 2
    plus_med = (bok[0] * zn) < 0  # strona +u jest przyśrodkowa (ku osi ciała)?
    sm = 1.0 if plus_med else -1.0
    fv = (t - t0) / L; cu = (u - xs) * sm  # +: strona przyśrodkowa
    def zakres(a_, b_, y_=0.05):
        m = (fv > a_) & (fv < b_) & (Vs[:, 1] < y_); return np.percentile(cu[m], 99), -np.percentile(cu[m], 1)
    Wm_b, Wb_b = zakres(0.6, 0.76)  # śródstopie (najszersze miejsce)
    Wm_p, Wb_p = zakres(0.06, 0.22, 0.04)  # pięta
    # obrys w planie (ułamek szerokości): pięta wąska i okrągła, najszerzej w śródstopiu, nosek migdałowy (duży palec dłuższy)
    fp = np.array([0.0, 0.03, 0.08, 0.2, 0.32, 0.45, 0.58, 0.7, 0.8, 0.88, 0.94, 0.98, 1.0])
    el = lambda f0, f: np.sqrt(np.clip(1 - ((np.clip(f, f0, 1) - f0) / (1 - f0)) ** 2, 0.06, 1))  # nosek: łuk elipsy (zaokrąglony, nie szpic)
    pm = np.array([0.25, 0.62, 0.88, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0]) * el(0.79, fp)
    pb = np.array([0.25, 0.62, 0.88, 1.0, 1.0, 1.0, 1.0, 1.0, 0.97, 0.97, 0.97, 0.97, 0.97]) * el(0.75, fp)
    def szer(f, Wp_, Wb_, Wpp, Wbp):
        g = np.clip((f - 0.2) / 0.45, 0, 1); g = g * g * (3 - 2 * g)
        return (Wpp + (Wp_ - Wpp) * g) * np.interp(f, fp, pm), (Wbp + (Wb_ - Wbp) * g) * np.interp(f, fp, pb)
    LUZ = 0.0035  # skarpeta + cholewka
    # linia kołnierza (otwór na nogę) i język: f → wysokość brzegu
    fk = np.array([0.0, 0.05, 0.14, 0.24, 0.31, 0.37, 0.42, 0.46])
    hk = np.array([0.068, 0.068, 0.060, 0.058, 0.062, 0.074, 0.088, 0.097])
    F_GARDLO = 0.45
    # linia grzbietu (podbicie → nosek): gładka krzywa tuż nad stopą (bez goleni), nosek ~2,8 cm
    ff = np.linspace(F_GARDLO, 1.0, 24); hg = []
    for f in ff:
        m = (np.abs(fv - f) < 0.02) & (Vs[:, 1] < 0.1)
        hg.append(Vs[m, 1].max() + 0.004 if m.any() else 0.03)
    hg = np.array(hg); c_ = np.polyfit(ff, hg, 3); hfit = np.polyval(c_, ff); hfit += max(0.0, np.max(hg[ff < 0.9] - hfit[ff < 0.9]))
    hfit[0] = max(hfit[0], hk[-1])
    sk_ = Sk if Sk is not None else Vs
    tS = (sk_ - A) @ os_; uS = (sk_ - A) @ bok; yS = sk_[:, 1]
    rows = []; UV = []
    for i in range(NT):
        f = i / (NT - 1); tt = t0 + f * L
        wm, wb = szer(f, Wm_b + LUZ, Wb_b + LUZ, Wm_p + LUZ, Wb_p + LUZ)
        Hk = np.interp(f, fk, hk)
        Wo = 0.0; Xo = 0.0
        if f < F_GARDLO:
            ms = (np.abs(tS - tt) < 0.012) & (np.abs(yS - Hk) < 0.01)
            if ms.sum() >= 3:
                Wo = (uS[ms].max() - uS[ms].min()) / 2 + 0.004; Xo = (uS[ms].max() + uS[ms].min()) / 2 - xs
            H = Hk
        else:
            H = max(0.028, np.interp(f, ff, hfit))
        if f > 0.9: H = 0.004 + (H - 0.004) * (0.6 + 0.4 * np.sqrt(max(0.0, 1 - ((f - 0.9) / 0.1) ** 2)))
        if f < 0.1: z = np.sqrt(max(0.04, 1 - (1 - f / 0.1) ** 2)); wm *= z; wb *= z  # pięta w planie: półkole
        rows.append([f, tt, wm, wb, H, Wo, Xo])
    R = np.array(rows)
    # otwór: obwiednia szerokości skarpety z sąsiednich przekrojów (bez „dziur” w pomiarze), potem łuk (U) przy języku
    tyl = R[:, 0] < F_GARDLO
    Wr = R[:, 5].copy(); Wr = np.array([Wr[max(0, i - 3):i + 4].max() if tyl[i] else 0.0 for i in range(NT)])
    for _ in range(6): Wr[1:-1] = np.where(tyl[1:-1], np.maximum(Wr[1:-1], (Wr[:-2] + 2 * Wr[1:-1] + Wr[2:]) / 4), 0)
    zw = np.clip(1 - np.clip((R[:, 0] - (F_GARDLO - 0.11)) / 0.11, 0, 1) ** 1.6, 0, 1)  # przód otworu łagodnym łukiem ku językowi
    R[:, 5] = Wr * zw * tyl
    # zapiętek: otwór (wg skarpety) domyka się łukiem za ścięgnem Achillesa — miseczka pięty obejmuje nogę od tyłu
    iv = next((i for i in range(NT) if R[i, 5] > 0.0035), None)
    if iv:
        for i in range(iv):
            g_ = np.clip((R[i, 0] - 0.015) / max(1e-3, R[iv, 0] - 0.015), 0, 1)
            R[i, 5] = R[iv, 5] * np.sqrt(g_ * (2 - g_)); R[i, 6] = R[iv, 6]
    for c, n_ in ((2, 4), (3, 4), (4, 4), (5, 4), (6, 10)):
        for _ in range(n_): R[1:-1, c] = (R[:-2, c] + 2 * R[1:-1, c] + R[2:, c]) / 4
    R[R[:, 0] >= F_GARDLO, 5] = 0.0  # przed językiem dach zamknięty (bez przecieku otworu z wygładzania)
    P = []; PR = []
    for f, tt, wm, wb, H, Wo, Xo in R:
        Wp, Wmn = (wm, wb) if plus_med else (wb, wm)
        ul = 0.014 * np.clip((f - 0.7) / 0.3, 0, 1) ** 2  # „toe spring” (czubek uniesiony ~1,4 cm)
        # przekrój: z przodu owalny dach (kopyto), przy otworze ścianki zachodzą łukiem do kostki (zapiętek obejmuje piętę)
        rr = 0.016 + (0.62 * min(Wp, Wmn) - 0.016) * np.clip((f - 0.3) / 0.25, 0, 1)
        if Wo > 0.0035: rr = max(rr, min(Wp - (Xo + Wo), Wmn - (Wo - Xo)) - 0.002)
        po = 0.22 * np.clip((f - 0.47) / 0.25, 0, 1)
        pr = _profil_buta2(max(0.004, Wp), max(0.004, Wmn), H, Wo, Xo, rr, pochyl=po)
        PR.append((_profil_buta2(max(0.004, Wp), max(0.004, Wmn), H, 0.0, 0.0, rr, pochyl=po), ul, H if Wo > 0.0035 else H + 0.008))  # obrys pełny (otwór = noga)
        for uu, yy in pr:
            p = A + os_ * tt + bok * (xs + uu); p[1] = yy + ul; P.append(p)
        UV += [(f, k / NK) for k in range(NK)]

    def wcisnij(X, tylko_otwor=False):
        """Punkty (skarpeta pod butem) wystające poza cholewkę — wciśnięte do środka (≥1,5 mm pod powierzchnią);
        nad krawędzią otworu bez zmian, przejście łagodne (1 cm)."""
        X = X.copy(); tX = (X - A) @ os_; f_ = (tX - t0) / L; i_ = np.clip(np.round(f_ * (NT - 1)).astype(int), 0, NT - 1)
        for i in np.unique(i_):
            pr, ul, rim = PR[i]; k = np.nonzero(i_ == i)[0]
            if tylko_otwor and R[i, 5] <= 0.0035: continue  # kołnierz dzianinowy: tylko przy otworze (przód — język i gardło bez zmian)
            q = np.c_[(X[k] - A) @ bok - xs, X[k, 1] - ul]
            w = np.clip((rim - 0.0005 - q[:, 1]) / 0.003, 0, 1)
            pod = (w > 0) & (q[:, 1] < max(pr[:, 1]) + 0.05)
            if not pod.any(): continue
            ok = _w_wielokacie(q, pr, 0.0015); zle = np.nonzero(pod & ~ok)[0]
            if len(zle) == 0: continue
            c = np.array([np.mean(pr[:, 0]), min(0.5 * max(pr[:, 1]), 0.03)])
            lo = np.zeros(len(zle)); hi = np.ones(len(zle))
            for _ in range(14):
                mid = (lo + hi) / 2; qq = c + (q[zle] - c) * mid[:, None]
                ins = _w_wielokacie(qq, pr, 0.0015); lo = np.where(ins, mid, lo); hi = np.where(ins, hi, mid)
            qn = c + (q[zle] - c) * lo[:, None]; ww = w[zle][:, None]
            qn = q[zle] * (1 - ww) + qn * ww
            kk = k[zle]; X[kk] = A + os_[None] * tX[kk][:, None] + bok[None] * (xs + qn[:, :1]); X[kk, 1] = qn[:, 1] + ul
        return X
    P = np.array(P); c0 = P[:NK].mean(0); P[:NK, [0, 2]] = c0[[0, 2]] + (P[:NK, [0, 2]] - c0[[0, 2]]) * 0.15; P = list(P)  # tył pięty: szew pionowy (bez fałdy wachlarza)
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
    # ——— język: płat cholewki pod sznurowaniem, wystaje ~1,2 cm nad gardło buta (przylega do przodu skarpety nad kostką) ———
    tS_ = (sk_ - A) @ os_; uS_ = (sk_ - A) @ bok - xs; fS_ = (tS_ - t0) / L
    Hg = float(R[np.argmin(np.abs(R[:, 0] - F_GARDLO)), 4])  # wysokość gardła (przód otworu)
    NHj, NUj = 9, 9; hj = np.linspace(Hg - 0.03, Hg + 0.013, NHj); Wj = 0.017
    przod_ = (fS_ > 0.3) & (fS_ < 0.62)
    Pj = np.zeros((NHj, NUj, 3))
    for a_, h_ in enumerate(hj):
        for b_, u_ in enumerate(np.linspace(-Wj, Wj, NUj)):
            m = przod_ & (np.abs(sk_[:, 1] - h_) < 0.008) & (np.abs(uS_ - u_) < 0.009)
            t_ = tS_[m].max() if m.any() else t0 + F_GARDLO * L
            wz = 1 - (u_ / Wj) ** 2  # lekko wypukły
            p = A + os_ * (t_ + 0.0022 + 0.0015 * wz) + bok * (xs + u_); p[1] = h_; Pj[a_, b_] = p
    for _ in range(3):  # wygładzenie płata
        Pj[1:-1, :, :] = (Pj[:-2] + 2 * Pj[1:-1] + Pj[2:]) / 4; Pj[:, 1:-1] = (Pj[:, :-2] + 2 * Pj[:, 1:-1] + Pj[:, 2:]) / 4
    gr = 0.0018; nrmj = np.zeros_like(Pj); nrmj[:] = os_  # grubość płata (do przodu)
    gora = hj[-1]; zaok = np.clip((hj - (gora - 0.006)) / 0.006, 0, 1)  # zaokrąglony górny brzeg (rogi języka)
    for a_ in range(NHj):
        for b_, u_ in enumerate(np.linspace(-1, 1, NUj)):
            Pj[a_, b_, 1] -= 0.006 * zaok[a_] * u_ ** 4
    przodj = Pj + nrmj * gr / 2; tylj = Pj - nrmj * gr / 2
    o0 = len(P); P = np.vstack([P, przodj.reshape(-1, 3), tylj.reshape(-1, 3)]); oT = o0 + NHj * NUj
    Tj = []
    for a_ in range(NHj - 1):
        for b_ in range(NUj - 1):
            i00 = a_ * NUj + b_; i01 = i00 + 1; i10 = i00 + NUj; i11 = i10 + 1
            Tj += [[o0 + i00, o0 + i10, o0 + i01], [o0 + i01, o0 + i10, o0 + i11], [oT + i00, oT + i01, oT + i10], [oT + i01, oT + i11, oT + i10]]
    for b_ in range(NUj - 1):  # górny brzeg
        i0 = (NHj - 1) * NUj + b_; Tj += [[o0 + i0, oT + i0, o0 + i0 + 1], [o0 + i0 + 1, oT + i0, oT + i0 + 1]]
    for a_ in range(NHj - 1):  # boki
        for b_ in (0, NUj - 1):
            i0 = a_ * NUj + b_; i1 = i0 + NUj; Tj += [[o0 + i0, oT + i0, o0 + i1], [o0 + i1, oT + i0, oT + i1]] if b_ == NUj - 1 else [[o0 + i0, o0 + i1, oT + i0], [o0 + i1, oT + i1, oT + i0]]
    T = np.vstack([T, np.array(Tj)])
    UV = list(UV) + [(0.45, 0.5)] * (2 * NHj * NUj)
    # ——— sznurówki: poprzeczki na podbiciu (końce w oczkach) i kokardka przy języku — leżą na gotowej cholewce ———
    Q = P[:NT * NK].reshape(NT, NK, 3)
    def _wiersz(i, uu):
        q = Q[i]; ql = (q - A) @ bok - xs; tt_ = float(((q - A) @ os_).mean())
        g = q[:, 1] > q[:, 1].max() - 0.025; o = np.argsort(ql[g]); return tt_, np.interp(uu, ql[g][o], q[g][o][:, 1])
    def na_cholewce(f, uu, nad):  # punkt na dachu cholewki (interpolacja między przekrojami — bez skoków)
        x = np.clip(f, 0, 1) * (NT - 1); i = min(int(x), NT - 2); a_ = x - i
        t0_, y0_ = _wiersz(i, uu); t1_, y1_ = _wiersz(i + 1, uu)
        p = A + os_ * (t0_ * (1 - a_) + t1_ * a_) + bok * (xs + uu); p[1] = y0_ * (1 - a_) + y1_ * a_ + nad; return p
    rury = []
    def rura(C, a=0.0024, b=0.0011, ns=8, zamk=False):
        n_ = len(C); Tg = np.gradient(C, axis=0) if not zamk else (np.roll(C, -1, 0) - np.roll(C, 1, 0))
        Tg /= np.linalg.norm(Tg, axis=1, keepdims=True) + 1e-12
        G = np.array([0.0, 1.0, 0.0]); S = np.cross(Tg, G); S /= np.linalg.norm(S, axis=1, keepdims=True) + 1e-12; Gn = np.cross(S, Tg)
        pk = []; uvk = []
        for i_ in range(n_):
            for k_ in range(ns):
                al = 2 * np.pi * k_ / ns; pk.append(C[i_] + S[i_] * a * np.cos(al) + Gn[i_] * b * np.sin(al)); uvk.append((i_ / max(1, n_ - 1), k_ / ns))
        tk = []
        for i_ in range(n_ if zamk else n_ - 1):
            for k_ in range(ns):
                a_ = i_ * ns + k_; b_ = i_ * ns + (k_ + 1) % ns; c_ = ((i_ + 1) % n_) * ns + k_; d_ = ((i_ + 1) % n_) * ns + (k_ + 1) % ns
                tk += [[a_, c_, b_], [b_, c_, d_]]
        rury.append((np.array(pk), np.array(uvk), np.array(tk)))
    W0 = min(R[int(0.55 * (NT - 1)), 2], R[int(0.55 * (NT - 1)), 3])
    for j in range(6):  # poprzeczki od języka ku palcom, coraz węższe
        f = 0.475 + j * 0.043; w = W0 * (0.36 - 0.05 * j / 5)
        uu = np.linspace(-w, w, 11); nad = 0.0016 + 0.0012 * np.cos(np.linspace(-np.pi / 2, np.pi / 2, 11)) - 0.0018 * (np.abs(uu) > 0.92 * w)
        rura(np.array([na_cholewce(f + 0.004 * (k / 10 - 0.5) * (1 if j % 2 else -1), u_, n_) for k, (u_, n_) in enumerate(zip(uu, nad))]))
    for zn_ in (-1, 1):  # kokardka: dwie pętle i krótkie końce
        kat = np.linspace(0, 2 * np.pi, 17)[:-1]
        rura(np.array([na_cholewce(0.458 + 0.016 * np.sin(a_), zn_ * (0.0105 + 0.0095 * np.cos(a_)), 0.0035) for a_ in kat]), a=0.0021, zamk=True)
        rura(np.array([na_cholewce(0.46 + 0.045 * k / 6, zn_ * (0.002 + 0.006 * k / 6), 0.003) for k in range(7)]), a=0.002)
    Ps_, UVs_, Ts_ = [], [], []; o_ = 0
    for pk, uvk, tk in rury: Ps_.append(pk); UVs_.append(uvk); Ts_.append(tk + o_); o_ += len(pk)
    sznur = (np.concatenate(Ps_), np.concatenate(UVs_), np.concatenate(Ts_))
    return P, np.array(UV), T, wcisnij, sznur


def kolnierz_dzianinowy(Sk, y0=0.052, y1=0.118, NH=14, NK=48, luz=0.0025):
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
        d = Sk[m][:, [0, 2]] - srodek(y); rs = np.linalg.norm(d, axis=1); d = d[rs < 0.058]; rs = rs[rs < 0.058]  # sama kostka (bez stopy)
        ks = np.arctan2(d[:, 1], d[:, 0])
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
BRZEG_CZAPKI = []  # wierzchołki brzegu czapki włosów (normalne skóry na styku)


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
    # 2.1.20 (E2, twarz wg N10 przez bryłę): „rzezba” — cele MakeHuman twarzy przesuwają ≤ 5–9 mm przy pełnej wadze, a DNA daje
    # z nich miękką, chłopięcą bryłę. Własny morf (pola gaussowskie przy punktach twarzy zmierzonych na tej siatce: oko 1,770 m,
    # czubek nosa 1,725 m): łuk brwiowy do przodu, kości policzkowe na zewnątrz, zapadnięcie pod nimi, szerszy kąt żuchwy (~2–2,5 mm
    # przy wadze 1 — po ×2: 4–5 mm). Waga z DNA (twarzModelu: dorośli mężczyźni mocniej) — bryła jak twarze zawodników Gry B (N10), bez skanów
    def _pole(c, r, d):
        out = np.zeros((n, 3))
        for zn in (1, -1):
            cc = np.array([c[0] * zn, c[1], c[2]]); q = (Vg[:n] - cc) / np.array(r); w = np.exp(-(q ** 2).sum(1))
            out += w[:, None] * np.array([d[0] * zn, d[1], d[2]])[None]
        return out
    rz = (_pole((0.03, 1.792, 0.165), (0.024, 0.009, 0.03), (0.0, 0.0006, 0.0022))
          + _pole((0.056, 1.748, 0.128), (0.02, 0.013, 0.03), (0.0018, 0.0, 0.0012))
          + _pole((0.05, 1.703, 0.118), (0.016, 0.014, 0.03), (-0.0016, 0.0, -0.0012))
          + _pole((0.058, 1.655, 0.06), (0.02, 0.018, 0.035), (0.0025, 0.0, 0.0005)))
    rz *= 2.0 * ((Vg[:n, 1] > 1.6) & (Vg[:n, 2] > -0.02))[:, None]  # ×2: ~4–5 mm przy wadze 1
    morfy["rzezba"] = rz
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
    # wysokość brzegu co 15° wokół osi szyi (−180° = tył … 0° = przód), zmierzona na dawnym GLB; boki (±60…±105°) podniesione
    # na ciało 4K (mięsień czworoboczny wyżej): brzeg ~7,8 cm od osi szyi, nie 9,7 cm (kołnierz nie wchodzi na barki)
    DEK = [1.6291, 1.629, 1.6282, 1.6261, 1.6245, 1.622, 1.616, 1.610, 1.600, 1.5913, 1.5878, 1.5862, 1.5849, 1.5861, 1.5878, 1.5914, 1.600, 1.610, 1.616, 1.622, 1.6245, 1.6261, 1.6282, 1.6291, 1.6291]
    def f_szyja(idx):
        X = sw[1][idx]; a = np.degrees(np.arctan2(X[:, 0], X[:, 2] - 0.02))
        return X[:, 1] - np.interp(a, np.arange(-180, 181, 15), DEK)
    gl = jp["head"]
    def f_wlosy(idx):
        q = sw[1][idx] - (gl + np.array([0, 0.035, -0.02])); r = np.linalg.norm(q, axis=1)
        el = np.arcsin(np.clip(q[:, 1] / np.maximum(r, 1e-6), -1, 1)); az = np.degrees(np.abs(np.arctan2(q[:, 0], q[:, 2])))
        lim = np.interp(az, [0, 30, 50, 65, 80, 110, 150, 180], np.radians([30, 27, 18, 5, -12, -22, -38, -45]))
        lim = lim - np.radians(9) * np.clip((az - 45) / 30, 0, 1)  # 2.1.20: boki i tył niżej — szew czapki w skórze bez włosów (czapka 4K = skóra z tą samą farbą)
        # 2.1.20 (E2): małżowina bez czapki włosów — linia włosów obchodzi ucho łukiem (pomiar siatki: środek ±0,083 / 1,762 / 0,05)
        X_ = sw[1][idx]; du = np.sqrt(((np.abs(X_[:, 0]) - 0.083) / 0.024) ** 2 + ((X_[:, 1] - 1.765) / 0.052) ** 2 + ((X_[:, 2] - 0.05) / 0.038) ** 2)
        return el - lim - 0.55 * np.clip(1.25 - du, 0, 1)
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
    # nogawka: współczesny krój (krojStroju / bielizna3d: prosty brzeg na BRZEG_SPODENEK = 0,67 m, ~9 cm nad rzepką);
    # pas skóry pod lajkry (malowane shaderem bielizny od brzegu nogawki w dół) do 0,62 m
    for L in (CIECIE_SPODENEK, 0.62): T, TU = tnij(T, TU, w("noga", "tulow"), f_y, L)
    t_getr = 0.07  # górna krawędź siatki getra tuż pod rzepką (wyżej — getr malowany na skórze: WYSOKOSC_GETRA, ubior3d)
    for L in (t_getr, 0.78, 0.93): T, TU = tnij(T, TU, w("noga"), pole_kosci("calf", "foot"), L)
    T, TU = tnij(T, TU, w("noga"), f_y, 0.045)  # dół skarpety na stopie (w bucie) — równy brzeg
    T, TU = tnij(T, TU, w("glowa", "tulow"), f_wlosy, 0.0)
    W, Vg = sw[0], sw[1]
    for k, X in zip(nazwy, sw[2:]): morfy[k] = X
    VT = np.array(VTl)
    n = len(Vg)
    tri_all, tri_uv = T, TU
    log("po cięciach:", len(T), "trójkątów,", n, "wierzchołków")
    Nall = normalne(Vg, tri_all)
    # 2.1.20 (E2 POWRÓT 1, pkt 3): cięcia (linia włosów przez czoło, y ≈ 1,83) zostawiają zawinięte, cienkie trójkąty — normalne
    # wierzchołków na linii cięcia odwrócone o 90–180° (jasna pozioma linia przez czoło i ślad na skroni w świetle meczu).
    # Normalna skierowana do wnętrza głowy → średnia dobrych sąsiadów (w ostateczności kierunek promieniowy)
    Ek = np.concatenate([tri_all[:, [0, 1]], tri_all[:, [1, 2]], tri_all[:, [2, 0]]]); Ek = np.concatenate([Ek, Ek[:, ::-1]])
    przyCieciu = np.abs(f_wlosy(np.arange(n))) < 0.03  # tylko pas przy linii cięcia włosów (uszy, wargi, powieki, palce mają ostre krawędzie celowo)
    srG = jp["head"] + np.array([0, 0.035, -0.02]); rad = Vg - srG; rad /= np.maximum(1e-9, np.linalg.norm(rad, axis=1))[:, None]
    Nn = Nall / np.maximum(1e-14, np.linalg.norm(Nall, axis=1))[:, None]
    zle = przyCieciu & ((Nn * rad).sum(1) < 0.2)  # normalna do wnętrza głowy (zawinięte trójkąty na linii cięcia)
    zle0 = int(zle.sum())
    for _ in range(4):
        if not zle.any(): break
        dobre = ~zle; Sn = np.zeros_like(Nn); np.add.at(Sn, Ek[:, 0], Nn[Ek[:, 1]] * dobre[Ek[:, 1]][:, None])
        ma = np.linalg.norm(Sn, axis=1) > 1e-9; nap = zle & ma
        Nn[nap] = Sn[nap] / np.linalg.norm(Sn[nap], axis=1)[:, None]; zle = zle & ~ma
    Nn[zle] = rad[zle]
    # cienkie trójkąty po obu stronach cięcia: normalne ważone polem skaczą o ~15° na 1,5 mm (grzbiet światła przez całe czoło) —
    # wygładzenie normalnych w pasie cięcia (Laplace w przestrzeni normalnych, sąsiedzi z całej siatki)
    pas = np.abs(f_wlosy(np.arange(n))) < 0.06
    for _ in range(6):
        Sn = np.zeros_like(Nn); np.add.at(Sn, Ek[:, 0], Nn[Ek[:, 1]]); Sn /= np.maximum(1e-14, np.linalg.norm(Sn, axis=1))[:, None]
        Nn[pas] = Nn[pas] * 0.4 + Sn[pas] * 0.6; Nn /= np.maximum(1e-14, np.linalg.norm(Nn, axis=1))[:, None]
    Nall = Nn
    log("normalne odwrócone na linii cięcia włosów:", zle0, "poprawione; wygładzony pas cięcia:", int(pas.sum()), "wierzchołków")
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
            else: r = "Spodenki" if c[1] > CIECIE_SPODENEK else "Lajkry"
        else:  # noga
            tt = tc(c, "thigh", "calf", s_); t2 = tc(c, "calf", "foot", s_)
            if c[1] > 1.045: r = "Koszulka"
            elif c[1] > 0.975: r = "KS"
            elif c[1] > CIECIE_SPODENEK: r = "Spodenki"
            elif c[1] > 0.62: r = "Lajkry"
            elif t2 < t_getr: r = "Skora"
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
    # 2.1.20 (E2 POWRÓT 1, pkt 2): przód krocza — spodenki jak „pielucha” z wybrzuszeniem: wypukłość to bryła ciała MakeHuman
    # (pod spodenkami niewidoczna), więc spłaszczona sama skóra: płasko na wysokości przodu ud, dołek między udami wypełniony,
    # relaksacja; powłoki strojów idą za nią (warunek ≥ 4 mm od skóry nie odtwarza już wybrzuszenia)
    przod_k = (Vg[:, 2] > 0.0) & (np.abs(Vg[:, 0]) < 0.065) & (Vg[:, 1] > 0.76) & (Vg[:, 1] < 0.95)
    uda_i = np.nonzero((Vg[:, 2] > -0.02) & (np.abs(Vg[:, 0]) > 0.065) & (np.abs(Vg[:, 0]) < 0.13) & (Vg[:, 1] > 0.74) & (Vg[:, 1] < 1.01))[0]
    zcel = Vg[:, 2].copy()
    for i_ in np.nonzero(przod_k)[0]:
        ok = np.abs(Vg[uda_i, 1] - Vg[i_, 1]) < 0.01
        if ok.any():
            zb = Vg[uda_i[ok], 2].max() - 0.003
            zcel[i_] = zb if Vg[i_, 1] < 0.91 else min(Vg[i_, 2], zb + 0.1 * abs(Vg[i_, 0]))
    Vg[przod_k, 2] = zcel[przod_k]
    for _ in range(40): Vg = wygladz(Vg, kr, przod_k, 1, 0.5)
    Nn_ = normalne(Vg, tri_all); Nall[przod_k] = Nn_[przod_k]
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
    # (pkt 2) pomiar odstępu rękawa i barków od skóry (Gra B N3: rękaw ≤ 1,5 cm). Ograniczanie odstępu łamało strażnika 164
    # (parada z ręką w górze: skóra barku/ramienia wychodzi ponad ciaśniejszy rękaw) — zostaje pomiar
    dK = np.einsum("ij,ij->i", Pk - Vg, Nall); mKo = wierzch(["Koszulka", "KS"])
    for opis_, mm_ in (("rękaw", mKo & np.isin(np.arange(n), np.unique(tri_all[Z == "reka"]))), ("barki y>1.38", mKo & (Vg[:, 1] > 1.38))):
        if mm_.any(): log(f"  odstęp {opis_}: mediana {np.median(dK[mm_])*1000:.1f} mm, p90 {np.percentile(dK[mm_], 90)*1000:.1f}, maks {dK[mm_].max()*1000:.1f}")
    Ps = powloka(["Spodenki", "KS"], OFF["Spodenki"], 30, luzS)
    # spodenki: tył przerzucony nad wcięciem między pośladkami (poziomo, z obu pośladków), krok bez wcinania
    mSp = wierzch(["Spodenki"]) & ~brzeg(["Spodenki", "KS"]) & (np.abs(Vg[:, 0]) < 0.07) & (Vg[:, 2] < 0.0)
    iS = np.nonzero(mSp)[0]; S = Ps[wierzch(["Spodenki", "KS"]) & (Vg[:, 2] < 0)]
    for i in iS:
        ok = (np.abs(S[:, 1] - Ps[i, 1]) < 0.012) & (np.abs(S[:, 0]) < 0.09)
        if ok.any(): Ps[i, 2] = min(Ps[i, 2], S[ok, 2].min() + 0.004 * (np.abs(Ps[i, 0]) / 0.07))
    Ps = wygladz_taubin(Ps, kr, mSp, 8)
    # (pkt 2) przód spodenek wisi prosto z bioder i podbrzusza (Gra B N3), nie wchodzi łukiem w krocze („pielucha”):
    # z ≥ najbardziej wysunięty punkt powyżej − 0,15·dy (okno gaussowskie w x), potem wygładzenie
    mPr = wierzch(["Spodenki"]) & ~brzeg(["Spodenki", "KS"]) & (Vg[:, 2] > 0.0) & (np.abs(Vg[:, 0]) < 0.13) & (Vg[:, 1] < 0.95)
    Sp_ = Ps[wierzch(["Spodenki", "KS"]) & (Vg[:, 2] > 0.0)]; iP = np.nonzero(mPr)[0]
    for i0 in range(0, len(iP), 400):
        ii = iP[i0:i0 + 400]; P = Ps[ii]
        dy = Sp_[None, :, 1] - P[:, None, 1]; dx = np.abs(Sp_[None, :, 0] - P[:, None, 0])
        wx = np.exp(-(dx / 0.02) ** 2); gor = (dy > 0) & (dy < 0.2)
        zp = np.where(gor, Sp_[None, :, 2] - 0.15 * dy - (1 - wx) * 0.05, -9).max(1)
        Ps[ii, 2] = np.maximum(P[:, 2], np.minimum(zp, P[:, 2] + 0.03))
    Ps = wygladz_taubin(Ps, kr, mPr, 10)
    # zakładka koszulki na spodenkach: spodenki pod koszulką tuż przy skórze (nigdy nie przebijają koszulki)
    mKS = wierzch(["KS"])
    Ps[mKS] = Vg[mKS] + Nall[mKS] * 0.003
    # nogawka nigdy bliżej skóry niż 3 mm (strażnik parytetu: zapas ≥ 2 mm wokół uda) — po mostkowaniu i wygładzeniu
    mSpW = wierzch(["Spodenki"]) & ~mKS; dS = np.einsum("ij,ij->i", Ps - Vg, Nall); zS = mSpW & (dS < 0.003)
    Ps[zS] += Nall[zS] * (0.003 - dS[zS])[:, None]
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
    # zakładka (skóra pod brzegiem stroju, niewidoczna) wciśnięta 2,5 mm pod powierzchnię — w skrajnych pozach (parada, ręce w górze)
    # nie przebija tkaniny (strażnik parytetu 164); wierzchołki wspólne z widoczną skórą zostają na miejscu (bez stopnia)
    widoczna = np.isin(reg, skora_reg) & ~pod_
    v_pod = np.setdiff1d(np.unique(tri_all[pod_]), np.unique(tri_all[widoczna]))
    Vb_ = Vg.copy()  # 2.1.20: pozycje sprzed wciśnięcia zakładki — bose stopy (plaża) bez stopnia przy kolanie i kostce
    Vg[v_pod] -= Nall[v_pod] * 0.0025
    # skóra pod getrem (cała łydka): getr to osobna warstwa tkaniny — opuszczony odsłania TĘ SAMĄ skórę co kolano, ręce i twarz
    # (jeden materiał skóry; bez malowania „skóry” kolorem w shaderze getra — wymóg gracza: jednolita skóra)
    plan.append(("Koszulka", np.nonzero(np.isin(reg, ["Koszulka", "KS"]))[0], Pk))
    plan.append(("Spodenki", np.nonzero(np.isin(reg, ["Spodenki", "KS"]))[0], Ps))
    plan.append(("Getry", np.nonzero(reg == "Getry")[0], Pg))
    plan.append(("Skarpety", np.nonzero(reg == "Skarpety")[0], Pg))
    # 2.1.20 (sesja 5): bose stopy (plaża — FIFA Beach Soccer Laws, Przepis 4: bez obuwia) — skóra stopy z palcami MakeHuman pod
    # skarpetą i butem (te same wierzchołki, wagi i morfy), widoczna tylko przy opcji „boso” (pilkarzModel)
    # G5.19 (2.1.20): długie spodnie osób spoza drużyn (sztab, ochrona, policja, dziennikarze…) — ta sama postać 4K co zawodnik.
    # Trójkąty nóg od pasa do kostki (spodenki, zakładka pod koszulką, lajkry, kolano, getr, skarpeta) jako WŁASNE kopie
    # (osobne UV), powłoka 12 mm nad skórą wygładzona (tkanina nad kolanem i łydką), dół schowany przy cholewce buta.
    # Zawodnik ma tę część ukrytą (pilkarzModel: widoczna tylko u osoby w ubraniu cywilnym).
    ym_ = Vg[tri_all].mean(1)[:, 1]
    sp_t = np.nonzero((np.isin(reg, ["Spodenki", "KS", "Lajkry", "Getry", "Skarpety"]) | ((reg == "Skora") & (Z == "noga"))) & (ym_ < 1.045) & (ym_ > 0.085))[0]
    mSn = np.zeros(n, bool); mSn[np.unique(tri_all[sp_t])] = True
    Pn_ = wygladz_taubin(Vg + Nall * OFF["Spodnie"], kr, mSn, 60)
    dN = np.einsum("ij,ij->i", Pn_ - Vg, Nall); zN = mSn & (dN < 0.008); Pn_[zN] += Nall[zN] * (0.008 - dN[zN])[:, None]
    dol = mSn & (Vg[:, 1] < 0.14); kD = np.clip((0.14 - Vg[:, 1]) / 0.05, 0, 1)[:, None]
    Pn_[dol] = (Pn_ * (1 - kD) + (Vg + Nall * 0.006) * kD)[dol]
    t_spodni = np.arange(len(tri_all), len(tri_all) + len(sp_t))
    tri_all = np.concatenate([tri_all, tri_all[sp_t]]); tri_uv = np.concatenate([tri_uv, tri_uv[sp_t]])
    plan.append(("Spodnie", t_spodni, Pn_))
    # 2.1.20: WŁASNE kopie trójkątów (osobne UV) — wspólne z getrem dostawały UV walca dzianiny getra (pętla UV tkanin) i skóra łydki
    # miała rozciągniętą teksturę w prążki (widoczne przy opuszczonym getrze i boso na plaży)
    sg_t = np.nonzero(reg == "Getry")[0]; t_sg = np.arange(len(tri_all), len(tri_all) + len(sg_t))
    tri_all = np.concatenate([tri_all, tri_all[sg_t]]); tri_uv = np.concatenate([tri_uv, tri_uv[sg_t]])
    plan.append(("Skora", t_sg, Vg))
    st_t = np.nonzero(np.isin(reg, ["Skarpety", "Buty", "Getry"]))[0]; t_st = np.arange(len(tri_all), len(tri_all) + len(st_t))
    tri_all = np.concatenate([tri_all, tri_all[st_t]]); tri_uv = np.concatenate([tri_uv, tri_uv[st_t]])
    # bose stopy (plaża): łydka + stopa, własne kopie z UV skóry (UV skarpety/buta/getra nadpisuje pętla tkanin), na pozycjach sprzed
    # wciśnięcia zakładki (Vb_) z normalnymi skóry — przykrywa wciśniętą łydkę siatki „Skora”; styk z kolanem bez stopnia
    plan.append(("Stopy", t_st, Vb_))
    # kostka: rzadka siatka łydki styka się z gęstą stopą — normalne skakały (ostra linia światła nad kostką); wygładzenie w pasie
    NallB = Nall.copy(); pasB = np.zeros(len(NallB), bool); vB = np.unique(tri_all[st_t]); pasB[vB[(Vb_[vB, 1] > 0.06) & (Vb_[vB, 1] < 0.22)]] = True
    for _ in range(8):
        Sn = np.zeros_like(NallB); np.add.at(Sn, Ek[:, 0], NallB[Ek[:, 1]]); Sn /= np.maximum(1e-14, np.linalg.norm(Sn, axis=1))[:, None]
        NallB[pasB] = NallB[pasB] * 0.4 + Sn[pasB] * 0.6; NallB /= np.maximum(1e-14, np.linalg.norm(NallB, axis=1))[:, None]
    # czapka włosów: skóra głowy nad linią włosów (pole f_wlosy > 0), odsunięta; morf „lysy” dociąga ją do czaszki
    czapka_t = np.nonzero((reg == "Skora") & (kb == "head") & (f_wlosy(np.arange(n))[T].mean(1) > 0))[0]
    mC = np.zeros(n, bool); mC[np.unique(tri_all[czapka_t])] = True
    from collections import Counter
    ek = Counter()
    for t in czapka_t:
        a, b, c = tri_all[t]
        for e in ((a, b), (b, c), (c, a)): ek[tuple(sorted(e))] += 1
    mb = np.zeros(n, bool)
    for (a, b), k in ek.items():
        if k == 1: mb[a] = mb[b] = True
    # 2.1.20 (E2): brzeg czapki bez wygładzania (dokładnie na krawędzi skóry czoła) — szew na czole i skroniach
    Pc0 = wygladz(Vg, kr, mC & ~mb, 3)
    Nc = normalne(Pc0, tri_all)
    BRZEG_CZAPKI[:] = []; BRZEG_CZAPKI.extend(np.nonzero(mb)[0].tolist())
    dcz = np.full(n, 1e9); dcz[mb] = 0
    for _ in range(30):
        nd_ = np.full(n, 1e9); np.minimum.at(nd_, a_, dcz[b_] + dl); dcz = np.minimum(dcz, nd_)
    rampa = np.clip(dcz / 0.035, 0, 1)
    offc = 0.0008 + (OFF["Wlosy"] - 0.0008) * rampa  # brzeg czapki przy skórze (bez schodka na linii włosów)
    Pc = Pc0 + Nc * offc[:, None]
    lysy_d = -Nc * (offc - 0.0012)[:, None]
    plan.append(("Wlosy", czapka_t, Pc))
    # ——— gałki oczne (część „Oczy”): wierzchołki dopisane do tablic globalnych (wagi i morfy z 3 wierzchołków bazy) ———
    Pe, VTe, Te, TUe, Ie, We = oczy_mhclo(Vm)
    Pe = do_gry(Pe * 0.1)
    if os.environ.get("POSTAC4K_OKO"): np.savez(os.environ["POSTAC4K_OKO"], V=Vg, T=tri_all[:len(reg)], reg=reg, Pe=Pe, N=Nall, **{"m_" + k: morfy[k] for k in nazwy if k.startswith("e_mrug")})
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
    # brzeg rogówki (MakeHuman: osobna pętla 20 krawędzi, przesunięta względem otworu gałki) → zespawany z otworem gałki:
    # bez szczeliny (prześwitu tła) na granicy tęczówki i białka
    def _brzeg_v(tt):
        from collections import Counter
        ek = Counter()
        for t in tt:
            for e in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): ek[(min(e), max(e))] += 1
        return np.unique(np.array([e for e, k in ek.items() if k == 1]))
    bo, br = _brzeg_v(tri_all[oczy_t[~rog]]), _brzeg_v(tri_all[oczy_t[rog]])
    for v in br:
        u = bo[np.argmin(np.linalg.norm(Vg[bo] - Vg[v], axis=1))]
        Vg[v] = Vg[u]; W[v] = W[u]; Nall[v] = Nall[u]
        for k in nazwy: morfy[k][v] = morfy[k][u]
    # gałka 4K: kula proceduralna zamiast gałki MakeHuman (ta nie jest kulą — promień 0,88–1,07 — i ma pas rozciągniętych UV:
    # poziome smugi na białku w zbliżeniu). Przednia część (do 115° od osi wzroku) 18 pierścieni × 48 segmentów, normalne
    # promieniowe, UV z rzutu z przodu dopasowanego (afinicznie) do UV tęczówki MakeHuman — tęczówka zostaje na swoim miejscu.
    # Wagi kości i morfy z najbliższych wierzchołków dawnej gałki (IDW).
    oczy_kula = []
    for zn in (1, -1):
        tt = oczy_t[~rog]; tt = tt[np.sign(Vg[tri_all[tt]].mean(1)[:, 0]) == zn]
        iv = np.unique(tri_all[tt]); X = Vg[iv]
        A_ = np.c_[2 * X, np.ones(len(X))]; sol = np.linalg.lstsq(A_, (X ** 2).sum(1), rcond=None)[0]; c_ = sol[:3]
        przod = X[:, 2] > np.percentile(X[:, 2], 70)
        R_ = float(np.median(np.linalg.norm(X[przod] - c_, axis=1)))
        uv_v = {}
        for t in tt:
            for k in range(3): uv_v.setdefault(int(tri_all[t, k]), int(tri_uv[t, k]))
        ivs = np.array(list(uv_v)); pz = Vg[ivs, 2] > np.percentile(Vg[ivs, 2], 75)
        Aff = np.linalg.lstsq(np.c_[Vg[ivs[pz], 0] - c_[0], Vg[ivs[pz], 1] - c_[1], np.ones(pz.sum())], VT[[uv_v[v] for v in ivs[pz]]], rcond=None)[0]
        NR, NS = 18, 48; th = np.radians(115) * (np.arange(NR + 1) / NR) ** 1.15; ph = np.arange(NS) / NS * 2 * np.pi
        Dk = np.array([[np.sin(a) * np.cos(b), np.sin(a) * np.sin(b), np.cos(a)] for a in th for b in ph])
        Dk[:NS] = (0, 0, 1)
        Pk = c_ + R_ * Dk
        Tk = []
        for r_ in range(NR):
            for q in range(NS):
                a0, b0 = r_ * NS + q, r_ * NS + (q + 1) % NS; a1, b1 = a0 + NS, b0 + NS
                if r_: Tk.append([a0, a1, b0])
                Tk.append([b0, a1, b1])
        Tk = np.array(Tk)
        UVk = np.c_[Pk[:, 0] - c_[0], Pk[:, 1] - c_[1], np.ones(len(Pk))] @ Aff
        Ii, Wi = idw(Pk, X, k=6); gl_ = iv[Ii]
        n_k = len(Vg); vt_k = len(VT)
        Vg = np.concatenate([Vg, Pk]); W = np.concatenate([W, (W[gl_] * Wi[:, :, None]).sum(1)])
        for k in nazwy: morfy[k] = np.concatenate([morfy[k], (morfy[k][gl_] * Wi[:, :, None]).sum(1)])
        VT = np.concatenate([VT, UVk]); kt = np.arange(len(tri_all), len(tri_all) + len(Tk))
        tri_all = np.concatenate([tri_all, Tk + n_k]); tri_uv = np.concatenate([tri_uv, Tk + vt_k])
        n = len(Vg); Nall = np.concatenate([Nall, Dk]); oczy_kula.append(kt)
    plan = [(nm_, ti_, (Vg if P_ is plan[0][2] else P_)) for nm_, ti_, P_ in plan]
    plan.append(("Oczy", np.concatenate(oczy_kula), Vg)); plan.append(("Rogowka", oczy_t[rog], Vg))
    # ——— rzęsy i film łzowy (E2): wierzchołki z wagami i morfami z trójkąta skóry powieki (barycentrycznie) ———
    Tsk_oko = tri_all[:len(reg)][reg == "Skora"]
    for zn in (1, -1):
        Toko_ = tri_all[oczy_t]; Toko_ = Toko_[np.sign(Vg[Toko_].mean(1)[:, 0]) == zn]
        Tsk_ = Tsk_oko[np.sign(Vg[Tsk_oko].mean(1)[:, 0]) == zn]
        cO = Vg[np.unique(Toko_)].mean(0)
        for nm_cz, (Pr, UVr, Tr, TRr, Br) in zip(("Rzesy", "Rogowka"), rzesy_i_lzy(Vg, Tsk_, Toko_, cO, ziarno=11 if zn > 0 else 12)):
            n_r = len(Vg); vt_r = len(VT)
            Vg = np.concatenate([Vg, Pr]); W = np.concatenate([W, (W[TRr] * Br[:, :, None]).sum(1)])
            for k in nazwy: morfy[k] = np.concatenate([morfy[k], (morfy[k][TRr] * Br[:, :, None]).sum(1)])
            VT = np.concatenate([VT, UVr]); r_t = np.arange(len(tri_all), len(tri_all) + len(Tr))
            tri_all = np.concatenate([tri_all, Tr + n_r]); tri_uv = np.concatenate([tri_uv, Tr + vt_r])
            n = len(Vg); Nall = np.concatenate([Nall, normalne(Vg, tri_all)[n_r:]])
            plan = [(nm_, ti_, (Vg if P_ is plan[0][2] else P_)) for nm_, ti_, P_ in plan]
            plan.append((nm_cz, r_t, Vg))
    # ——— G5.16: zęby i język z geometrii pomocniczej MakeHuman (CC0: helper-upper/lower-teeth, helper-tongue) — wagi kości
    # (szczęka) i wszystkie morfy (mimika: otwarcie ust, uśmiech, krzyk) z bazy; podział Catmulla–Clarka ×2 / ×1 (bez brył);
    # UV wzdłuż łuku → tekstura zębów (tekstura_zebow); tylko LOD 0 (zbliżenie)
    def _czworokaty(gn):
        Qs = [F[k] for k, g_ in enumerate(G) if g_ == gn and len(F[k]) == 4]
        iv = np.unique(np.array(Qs).ravel()); mapa = {int(v): i for i, v in enumerate(iv)}
        return iv, np.array([[mapa[int(v)] for v in q] for q in Qs])
    dolne = None
    for nm_cz, grupy_cz, it_cz in (("Zeby", ("helper-upper-teeth", "helper-lower-teeth"), 2), ("Jezyk", ("helper-tongue",), 1)):
        for gn in grupy_cz:
            iv, Q = _czworokaty(gn); M = np.eye(len(iv))
            for _ in range(it_cz):
                M1, Q = podzial_cc(Q, M.shape[0]); M = M1 @ M
            Pz = M @ Vg[iv]; Wz = M @ W[iv]
            if gn == "helper-upper-teeth": Pz = Pz + np.array([0, -0.0045, 0.0008])  # siekacze 1–2 mm spod wargi przy otwartych ustach (pomocnik MH siedzi wysoko); Wz = np.clip(Wz, 0, None); Wz /= np.maximum(1e-9, Wz.sum(1, keepdims=True))
            Tz = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])
            if nm_cz == "Zeby":  # UV: kąt na łuku (środek łuku z tyłu jamy ust) i wysokość korony; dolny łuk odwrócony (dziąsło na dole)
                zc = Pz[:, 2].min() - 0.25 * (Pz[:, 2].max() - Pz[:, 2].min())
                fi = np.arctan2(Pz[:, 0], Pz[:, 2] - zc); u_ = 0.5 + fi / (2 * np.abs(fi).max() + 1e-9)
                y0, y1 = Pz[:, 1].min(), Pz[:, 1].max(); vv = (Pz[:, 1] - y0) / max(1e-9, y1 - y0)
                if gn == "helper-lower-teeth": vv = 1 - vv
                UVz = np.c_[u_, vv]  # wiersz obrazu = v: 0 brzeg sieczny … 1 dziąsło
            else:
                UVz = np.full((len(Pz), 2), 0.5)
            n_z = len(Vg); vt_z = len(VT)
            Vg = np.concatenate([Vg, Pz]); W = np.concatenate([W, Wz])
            for k in nazwy:
                Dz = M @ morfy[k][iv]
                if nm_cz == "Jezyk" and dolne is not None:  # język leży na dnie jamy ust — idzie za żuchwą (dolny łuk zębów)
                    Dd = morfy[k][dolne].mean(0)
                    if np.linalg.norm(Dd) > 1e-4: Dz = Dz * 0.2 + Dd * 0.8
                morfy[k] = np.concatenate([morfy[k], Dz])
            if gn == "helper-lower-teeth": dolne = np.arange(len(Vg) - len(Pz), len(Vg))
            VT = np.concatenate([VT, UVz]); z_t = np.arange(len(tri_all), len(tri_all) + len(Tz))
            tri_all = np.concatenate([tri_all, Tz + n_z]); tri_uv = np.concatenate([tri_uv, Tz + vt_z])
            n = len(Vg); Nz = normalne(Vg, tri_all)[n_z:]
            if np.mean(np.sum(Nz * (Pz - Pz.mean(0)), 1)) < 0:  # zwrot ścian na zewnątrz bryły
                tri_all[z_t] = tri_all[z_t][:, ::-1]; tri_uv[z_t] = tri_uv[z_t][:, ::-1]; Nz = normalne(Vg, tri_all)[n_z:]
            Nall = np.concatenate([Nall, Nz])
            plan = [(nm_, ti_, (Vg if P_ is plan[0][2] else P_)) for nm_, ti_, P_ in plan]
            plan.append((nm_cz, z_t, Vg))
            log(f"{nm_cz} ({gn}): {len(Pz)} wierzchołków, {len(Tz)} trójkątów, kość: {kn[int(np.argmax(Wz.sum(0)))]}, "
                f"otwarcie szczęki: {np.abs(morfy['e_szczeka'][n_z:]).max() * 1000 if 'e_szczeka' in morfy else -1:.1f} mm")
    # ——— buty (loft): wierzchołki dopisane do tablic, wagi i morfy z najbliższej skóry stopy ———
    kosci_stopy = [i for i, nm_ in enumerate(kn) if nm_.startswith(("foot", "ball"))]
    stopa_v = np.isin(np.argmax(W, 1), kosci_stopy)
    for st_, zn in (("l", 1), ("r", -1)):
        mf = np.zeros(len(Vg), bool); mf[:len(Pg)] = stopa_v[:len(Pg)] & (np.sign(Vg[:len(Pg), 0]) == zn)
        Vs = Vg[mf]; iVs = np.nonzero(mf)[0]
        A_, B_ = jp["foot_" + st_], jp["ball_" + st_]
        msk = np.zeros(len(Pg), bool); msk[np.unique(tri_all[np.nonzero(reg == "Skarpety")[0]])] = True; msk &= np.sign(Vg[:len(Pg), 0]) == zn
        if os.environ.get("POSTAC4K_ZRZUT") and zn > 0: np.savez(os.environ["POSTAC4K_ZRZUT"], Vs=Vs, A=A_, B=B_, Sk=Pg[msk])
        Pbut, UVb, Tb, wcisnij, (Psz, UVsz, Tsz) = but_loft(Vs, A_, B_, Sk=Pg[msk])
        Pg[msk] = wcisnij(Pg[msk])  # skarpeta pod butem — w środku cholewki (niewidoczna; kształt buta z projektu)
        Ii, Wi = idw(Pbut, Vs); gl_ = iVs[Ii]
        n_b = len(Vg); vt_b = len(VT)
        Wb_ = (W[gl_] * Wi[:, :, None]).sum(1); Wb_[:, [j for j in range(W.shape[1]) if j not in kosci_stopy]] = 0  # but sztywny ze stopą (bez goleni)
        Wb_ /= np.maximum(1e-9, Wb_.sum(1, keepdims=True))
        Vg = np.concatenate([Vg, Pbut]); W = np.concatenate([W, Wb_])
        for k in nazwy: morfy[k] = np.concatenate([morfy[k], (morfy[k][gl_] * Wi[:, :, None]).sum(1)])
        VT = np.concatenate([VT, UVb]); but_t = np.arange(len(tri_all), len(tri_all) + len(Tb))
        tri_all = np.concatenate([tri_all, Tb + n_b]); tri_uv = np.concatenate([tri_uv, Tb + vt_b])
        n = len(Vg); Nall = np.concatenate([Nall, normalne(Vg, tri_all)[n_b:]])
        plan = [(nm_, ti_, (Vg if P_ is plan[0][2] else P_)) for nm_, ti_, P_ in plan]
        plan.append(("Buty", but_t, Vg))
        # sznurówki (osobna część — kolor sznurówek z generatora korków; wagi z cholewki: zginają się ze stopą)
        Ii, Wi = idw(Psz, Pbut); gl3 = n_b + Ii
        n_s = len(Vg); vt_s = len(VT)
        Vg = np.concatenate([Vg, Psz]); W = np.concatenate([W, (W[gl3] * Wi[:, :, None]).sum(1)])
        for k in nazwy: morfy[k] = np.concatenate([morfy[k], (morfy[k][gl3] * Wi[:, :, None]).sum(1)])
        VT = np.concatenate([VT, UVsz]); sz_t = np.arange(len(tri_all), len(tri_all) + len(Tsz))
        tri_all = np.concatenate([tri_all, Tsz + n_s]); tri_uv = np.concatenate([tri_uv, Tsz + vt_s])
        n = len(Vg); Nall = np.concatenate([Nall, normalne(Vg, tri_all)[n_s:]])
        plan = [(nm_, ti_, (Vg if P_ is plan[0][2] else P_)) for nm_, ti_, P_ in plan]
        plan.append(("Sznurowki", sz_t, Vg))
        # kołnierz dzianinowy (wariant korka „ze skarpetą” — widoczność wg DNA w grze)
        Skn = Pg[msk]; Pk2, UVk, Tk = kolnierz_dzianinowy(Skn); Pk2 = wcisnij(Pk2, tylko_otwor=True)  # dół kołnierza w bucie
        iS = np.nonzero(msk)[0]; Ii, Wi = idw(Pk2, Skn); gl2 = iS[Ii]
        n_k = len(Vg); vt_k = len(VT)
        Vg = np.concatenate([Vg, Pk2]); W = np.concatenate([W, (W[gl2] * Wi[:, :, None]).sum(1)])
        for k in nazwy: morfy[k] = np.concatenate([morfy[k], (morfy[k][gl2] * Wi[:, :, None]).sum(1)])
        VT = np.concatenate([VT, UVk]); kol_t = np.arange(len(tri_all), len(tri_all) + len(Tk))
        tri_all = np.concatenate([tri_all, Tk + n_k]); tri_uv = np.concatenate([tri_uv, Tk + vt_k])
        n = len(Vg); Nall = np.concatenate([Nall, normalne(Vg, tri_all)[n_k:]])
        plan = [(nm_, ti_, (Vg if P_ is plan[0][2] else P_)) for nm_, ti_, P_ in plan]
        plan.append(("KolnierzButa", kol_t, Vg))
    # ——— UV tkaniny strojów (2.1.20, E2): rzut walcowy w metrach zamiast UV atlasu ciała — dzianina bez rozciągnięć i „ząbków”
    # na szwach wysp atlasu (pas, pachy). Tułów: walec wokół osi pionowej; rękawy: walec wokół osi ramienia (szew = wszycie
    # rękawa); nogawki i getry: walec wokół osi uda/łydki. Całkowita liczba kafli mapy na obwodzie ≈ obwód × powtórzenia
    # (tkaniny.ts: 32/30/34 na 1 UV; tułów 0,95 m → 30, rękaw → 12, nogawka → 18, pas spodenek → 28, getr → 12) — oczko kwadratowe.
    # Jednostka: 1 UV = 1 m (gęstość oczek jak w atlasie MakeHuman). Wzory, numer, sponsor — z położenia (bez zmian).
    def _walec(Pk_, os0, os1, kafle, powt):
        a_ = os1 - os0; a_ = a_ / np.linalg.norm(a_); e1 = np.cross(a_, [0, 0, 1.0]); e1 = e1 / (np.linalg.norm(e1) or 1); e2 = np.cross(a_, e1)
        d_ = Pk_ - os0; v = d_ @ a_; ang = np.arctan2(d_ @ e2, d_ @ e1)
        return np.stack([(ang / (2 * np.pi)) * kafle / powt, v / 1.0], -1)
    POWT = {"Koszulka": 32, "Spodenki": 30, "Getry": 34, "Spodnie": 30}
    nowe_plan = []
    for nm_, ti_, P_ in plan:
        if nm_ not in POWT or not len(ti_): nowe_plan.append((nm_, ti_, P_)); continue
        pw = POWT[nm_]; C3 = P_[tri_all[ti_]]; Cm = C3.mean(1); UVc = np.zeros(C3.shape[:2] + (2,)); ramie_all = np.zeros(len(ti_), bool)
        for st_, zn in (("l", 1), ("r", -1)):
            if nm_ == "Koszulka":
                ramie = (Cm[:, 0] * zn > 0.17) & (Cm[:, 1] > 1.1)
                # POWRÓT 1: szczyt barku daleko od osi ramienia — walec ramienia rozciągał tam dzianinę (widoczne plamy ze schodkowym
                # brzegiem po trójkątach na barkach); takie trójkąty zostają w UV tułowia
                A_r, B_r = jp["upperarm_" + st_], jp["lowerarm_" + st_]; d_r = B_r - A_r; t_r = (Cm - A_r) @ d_r / (d_r @ d_r)
                rad_r = np.linalg.norm(Cm - (A_r + t_r[:, None] * d_r), axis=1)
                ramie &= (rad_r < 0.075) & (t_r > -0.05)
                ramie_all |= ramie
                for k in range(3): UVc[ramie, k] = _walec(C3[ramie, k], A_r, B_r, 12, pw)
            else:
                kos = ("thigh_", "calf_") if nm_ == "Spodenki" else ("thigh_", "foot_") if nm_ == "Spodnie" else ("calf_", "foot_")
                noga = (Cm[:, 0] * zn > 0) & (Cm[:, 1] < (0.86 if nm_ in ("Spodenki", "Spodnie") else 9))
                for k in range(3): UVc[noga, k] = _walec(C3[noga, k], jp[kos[0] + st_], jp[kos[1] + st_], 18 if nm_ in ("Spodenki", "Spodnie") else 12, pw)
        tul = np.ones(len(ti_), bool)
        if nm_ == "Koszulka": tul = ~ramie_all
        else: tul = Cm[:, 1] >= (0.86 if nm_ in ("Spodenki", "Spodnie") else 9)
        osT0, osT1 = np.array([0, 0.8, 0.02]), np.array([0, 1.8, 0.02])
        for k in range(3): UVc[tul, k] = _walec(C3[tul, k], osT0, osT1, 30 if nm_ == "Koszulka" else 28, pw)
        # szew walca (kąt ±π): w trójkącie przez szew — przeniesienie u o okres, bez „rozmazanego” trójkąta
        for grupa_ in (tul,):
            okres = (30 if nm_ == "Koszulka" else 28) / pw
            U = UVc[grupa_, :, 0]; zle = (U.max(1) - U.min(1)) > okres / 2
            U[zle] = np.where(U[zle] < 0, U[zle] + okres, U[zle]); UVc[grupa_, :, 0] = U
        for zn in (1, -1):
            gr = ~tul & (Cm[:, 0] * zn > 0)
            okres = (12 if nm_ == "Koszulka" else 18 if nm_ in ("Spodenki", "Spodnie") else 12) / pw
            U = UVc[gr, :, 0]; zle = (U.max(1) - U.min(1)) > okres / 2
            U[zle] = np.where(U[zle] < 0, U[zle] + okres, U[zle]); UVc[gr, :, 0] = U
        # wspólne UV wierzchołka w obrębie grupy (tułów / rękaw / nogawka) i przesunięcia szwu — duplikaty tylko na szwach
        grp = np.where(tul, 0, np.where(Cm[:, 0] > 0, 1, 2))
        klucze = {}; nowe_uv = []; idx_uv = np.zeros((len(ti_), 3), np.int64)
        for t_i in range(len(ti_)):
            for k in range(3):
                kl = (int(tri_all[ti_[t_i], k]), int(grp[t_i]), round(float(UVc[t_i, k, 0]), 4))
                j_ = klucze.get(kl)
                if j_ is None: j_ = klucze[kl] = len(nowe_uv); nowe_uv.append(UVc[t_i, k])
                idx_uv[t_i, k] = j_
        baza = len(VT); VT = np.concatenate([VT, np.array(nowe_uv)])
        tri_uv[ti_] = baza + idx_uv
        nowe_plan.append((nm_, ti_, P_))
    plan = nowe_plan
    # ——— budowa prymitywów ———
    porz = ["Skora", "Koszulka", "Spodenki", "Getry", "Buty", "Wlosy", "Lajkry", "Skarpety", "Przedramie", "Dlonie", "Oczy", "Rogowka", "KolnierzButa", "Sznurowki", "Rzesy", "Spodnie", "Stopy", "Zeby", "Jezyk"]
    prym = {}
    for nm, ti, P in plan:
        prym.setdefault(nm, []).append((ti, P))
    pis = glb.Pisarz()
    # obraz skóry (E1: tekstura MakeHuman ze starego modelu — ten sam układ UV MakeHuman; E2 podmienia na 4K)
    img_dane, _ = st.widok(J["images"][0]["bufferView"])
    # 2.1.20 (E2 POWRÓT 1, pkt 3): jasna kreska na skroni / linia przez czoło w świetle meczu — w teksturze MakeHuman (dawny model)
    # jasne smugi w obszarze czoła i skroni. W UV tych trójkątów jasne detale obcięte do lokalnej średniej (ciemne pory zostają);
    # raz — obraz po obróbce ma nazwę „skora_e2czolo” (szablon szkieletu to bieżący model gry)
    if J["images"][0].get("name") != "skora_e2czolo":
        import io as _io
        from PIL import Image as _Im, ImageDraw as _Dr, ImageFilter as _Fl
        imS = _Im.open(_io.BytesIO(img_dane)).convert("RGB"); W_, H_ = imS.size
        maska = _Im.new("L", (W_, H_), 0); dr = _Dr.Draw(maska)
        t_sk = np.concatenate([ti_ for nm_, ti_, _ in plan if nm_ == "Skora"])
        Cs = Vg[tri_all[t_sk]].mean(1)
        czolo = t_sk[(Cs[:, 1] > 1.78) & (Cs[:, 1] < 1.89) & (Cs[:, 2] > 0.03) & (np.abs(Cs[:, 0]) < 0.085)]
        for t_ in czolo: dr.polygon([(float(VT[tri_uv[t_, k], 0] * W_), float(VT[tri_uv[t_, k], 1] * H_)) for k in range(3)], fill=255)
        maska = maska.filter(_Fl.MaxFilter(9)).filter(_Fl.GaussianBlur(6))
        A0 = np.asarray(imS, np.float32); Bl = np.asarray(imS.filter(_Fl.GaussianBlur(10)), np.float32)
        M_ = np.asarray(maska, np.float32)[..., None] / 255.0
        A1 = A0 * (1 - M_) + np.minimum(A0, Bl * 1.025) * M_
        bo_ = _io.BytesIO(); _Im.fromarray(np.clip(A1, 0, 255).astype(np.uint8)).save(bo_, "WEBP", quality=90, method=6); img_dane = bo_.getvalue()
        log("tekstura skóry: czoło i skronie bez jasnych smug —", len(czolo), "trójkątów UV")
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
    nj_mat.append({"name": "Sznurowki", "pbrMetallicRoughness": {"baseColorFactor": [0.92, 0.92, 0.92, 1], "metallicFactor": 0, "roughnessFactor": 0.7}, "extras": {"postac4k": 1}})
    nj_mat.append({"name": "Rzesy", "doubleSided": True, "pbrMetallicRoughness": {"baseColorFactor": [0.03, 0.025, 0.02, 1], "metallicFactor": 0, "roughnessFactor": 0.55}, "extras": {"postac4k": 1}})
    nj_mat.append({"name": "Spodnie", "pbrMetallicRoughness": {"baseColorFactor": [0.1, 0.12, 0.18, 1], "metallicFactor": 0, "roughnessFactor": 0.85}, "extras": {"postac4k": 1}})
    nj_mat.append({"name": "Stopy", "pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": 0.6}, "extras": {"postac4k": 1}})
    nj_mat.append({"name": "Zeby", "pbrMetallicRoughness": {"baseColorTexture": {"index": 2}, "metallicFactor": 0, "roughnessFactor": 0.45}, "extras": {"postac4k": 1}})
    nj_mat.append({"name": "Jezyk", "pbrMetallicRoughness": {"baseColorFactor": [0.14, 0.045, 0.045, 1], "metallicFactor": 0, "roughnessFactor": 0.5}, "extras": {"postac4k": 1}})
    nj_mat.append({"name": "Rogowka", "alphaMode": "BLEND", "pbrMetallicRoughness": {"baseColorFactor": [1, 1, 1, 0.06], "metallicFactor": 0, "roughnessFactor": 0.02}, "extras": {"postac4k": 1}})
    import io
    from PIL import Image
    bo = io.BytesIO(); Image.open(os.path.join(os.environ.get("POSTAC4K_TMP", "/tmp/postac4k"), "tex/oko_2048.png")).save(bo, "WEBP", quality=85, method=6, exact=True)  # exact: RGB pod alfą 0 (białko) bez zmian — inaczej poziome smugi
    oko_bv = pis.surowe(bo.getvalue())
    bo = io.BytesIO(); Image.fromarray(tekstura_zebow()).save(bo, "WEBP", quality=88, method=6); zeby_bv = pis.surowe(bo.getvalue())
    raport = {"czesci": {}, "morfy": len(nazwy), "korona": float(korona), "skala": float(s)}
    for nm in porz:
        if nm not in prym: continue
        listy = prym[nm]
        kl = {}; pos = []; nor = []; uv = []; jo = []; we = []; src = []; idx = []
        for ti, P in listy:
            Np = Nall if P is Vg else NallB if P is Vb_ else normalne(P, tri_all[ti])
            # 2.1.20 (E2): cała czapka z normalnymi skóry pod nią — rampa odsunięcia (35 mm od brzegu) miała normalne ku górze
            # i świeciła jaśniejszym pasem nad czołem („kask” w świetle meczu); czapka to powłoka skóry, światło ma być jak na skórze
            if nm == "Wlosy" and BRZEG_CZAPKI: Np = Nall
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
    nj["images"] = [{"bufferView": img_bv, "mimeType": "image/webp", "name": "skora_e2czolo"}, {"bufferView": oko_bv, "mimeType": "image/webp", "name": "oko"}, {"bufferView": zeby_bv, "mimeType": "image/webp", "name": "zeby"}]
    nj["textures"] = [{"extensions": {"EXT_texture_webp": {"source": 0}}, "sampler": 0}, {"extensions": {"EXT_texture_webp": {"source": 1}}, "sampler": 0}, {"extensions": {"EXT_texture_webp": {"source": 2}}, "sampler": 0}]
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
