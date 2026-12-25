# Linia włosów i boki postaci 4K jako MASKA Z ZANIKANIEM, wypalona w Blenderze (sesja 5, decyzja koordynatora: koniec
# z poprawkami parametrów kart — brzeg włosów z gęstych pojedynczych włosków przy skórze, nie z ostrej krawędzi farby).
#
# Uruchomienie (z katalogu gra-menedzer; Blender 4.5 LTS, GPL, download.blender.org):
#   blender -b --factory-startup -P scripts/postac4k/liniaWlosow/wypiek.py -- <katalog_wyjścia> [fryzura] [rozdzielczość]
# Potem: python3 scripts/postac4k/liniaWlosow/pakuj.py <katalog_wyjścia>  →  src/ui/three/zasoby/liniaWlosowDane.ts
#
# Co robi:
#  1. czyta skórę postaci 4K z gry (src/ui/three/modelPilkarza.ts → GLB, prymityw „Skora”) w układzie twarzy shadera
#     (vTw = (pozycja − T)·S, twarzModelu.ts) i buduje z niej drzewo BVH (mathutils) — korzenie włosków leżą NA skórze 4K;
#  2. losuje dziesiątki tysięcy pojedynczych włosków (korzeń, kierunek wzrostu, długość, grubość 0,03–0,08 mm) według pól
#     fryzury: linia włosów (łuk przez czoło, RÓG na skroni, pionowo w dół przed uchem, bokobrody do połowy ucha, wokół
#     ucha, kark), gęstość narastająca od brzegu (pojedyncze włoski → gęsto), boki krótkie i stopniowane (skóra prześwituje);
#  3. każdy włosek to wstążka z siatki, prowadzona po powierzchni skóry (rzut promieniem z BVH na każdym odcinku), a potem
#     rozwinięta do mapy kątowej głowy: X = |azymut|/180°, Y = (elewacja − EL0)/(EL1 − EL0) — ta sama mapa, którą czyta shader;
#  4. Cycles renderuje rozwiniętą siatkę kamerą ortogonalną (emisja, przezroczyste tło, wiele próbek AA na piksel) —
#     alfa = pokrycie skóry włoskami (miękki brzeg wynika z gęstości włosków, nie z rozmycia), RGB = jasność włoska
#     (nasada ciemniej, końcówka jaśniej, rozrzut między włoskami). Wynik: surowe mapy float32 (.npy) dla pakuj.py.
# Mapa jest symetryczna (|azymut|) — jedna tekstura na obie strony głowy; kolor włosów osoby dokłada shader (uWlosyT).
import sys, os, math, json, base64, re, struct
import numpy as np
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ARG = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
WYJ = ARG[0] if ARG else "/tmp/liniaWlosow"
FRYZURA = ARG[1] if len(ARG) > 1 else "undercut"
ROZ = int(ARG[2]) if len(ARG) > 2 else 2048          # szerokość renderu (wysokość = ROZ/2); pakuj.py zmniejsza 2× (AA)
GRA = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".."))
os.makedirs(WYJ, exist_ok=True)

# ——— układ mapy (lustro w shaderze: twarzModelu.ts GLSL_TWARZ i portyPostaci.ts) ———
C = np.array([0.0, 0.012, -0.072])   # środek głowy portretu (twarz3d.ts, liniaT)
EL0, EL1 = -56.0, 52.0               # zakres elewacji mapy [°]; powyżej EL1 — pod kartami (pełne pokrycie), poniżej EL0 — szyja
T, S = np.array([0.0, 1.7736, 0.1379]), 0.9   # DOPAS_T, DOPAS_S (wlosy/wlosyModelu.ts)
R0 = 92.0                            # promień głowy [mm] do metryki pola (odległość od linii włosów w mm)
rng = np.random.default_rng(20261224)


# ——— 1. skóra 4K z gry ———
def skora_4k():
    t = open(os.path.join(GRA, "src/ui/three/modelPilkarza.ts"), encoding="utf-8").read()
    b = base64.b64decode(re.search(r'PILKARZ_GLB = "([^"]+)"', t).group(1))
    jl = struct.unpack_from("<I", b, 12)[0]; j = json.loads(b[20:20 + jl]); bin_ = b[20 + jl + 8:]
    def acc(i):
        a = j["accessors"][i]; bv = j["bufferViews"][a["bufferView"]]
        n = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[a["type"]]
        dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a["componentType"]]
        st = bv.get("byteStride", n * np.dtype(dt).itemsize); off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        sz = n * np.dtype(dt).itemsize
        if st == sz: return np.frombuffer(bin_, dt, a["count"] * n, off).reshape(-1, n)
        return np.array([np.frombuffer(bin_, dt, n, off + k * st) for k in range(a["count"])])
    for p in j["meshes"][0]["primitives"]:
        if j["materials"][p["material"]]["name"] == "Skora":
            P = acc(p["attributes"]["POSITION"]).astype(np.float64).reshape(-1, 3)
            I = acc(p["indices"]).astype(np.int64).reshape(-1, 3)
            return (P - T) * S, I
    raise SystemExit("brak prymitywu Skora w GLB")


V, F = skora_4k()
BVH = BVHTree.FromPolygons([Vector(v) for v in V], [tuple(int(i) for i in f) for f in F])
print(f"skóra 4K: {len(V)} wierzchołków, {len(F)} trójkątów")


def kier(az, el):  # stopnie → wersor (az = atan2(x, z) jak w shaderze)
    a, e = np.radians(az), np.radians(el)
    return np.stack([np.cos(e) * np.sin(a), np.sin(e), np.cos(e) * np.cos(a)], -1)


def na_skore(d):  # promień ze środka głowy: pierwsze trafienie w skórę (od środka — czaszka przed małżowiną)
    h = BVH.ray_cast(Vector(C), Vector(d))
    return (np.array(h[0]), np.array(h[1])) if h[0] is not None else (None, None)


def azel(p):
    q = p - C; r = np.linalg.norm(q, axis=-1)
    return np.degrees(np.arctan2(q[..., 0], q[..., 2])), np.degrees(np.arcsin(np.clip(q[..., 1] / r, -1, 1)))


# ——— 2. pola fryzury (w stopniach azymutu |az| i elewacji; odległość od linii włosów w mm) ———
# Linia włosów od środka czoła do środka karku (dolny brzeg owłosionej skóry, połowa głowy x ≥ 0). Pomiar skóry 4K
# (skr/mapa.py): oczy el ≈ −8°, ucho az 80–110°, el −32…−2° (środek ≈ 96°, −17°).
LINIA = [
    (0, 29.0), (14, 28.6), (28, 27.3), (40, 25.2), (49, 22.6),       # łagodny łuk przez czoło
    (55, 20.2), (59.5, 19.6),                                        # lekkie zakole przed skronią
    (61.8, 17.4),                                                    # RÓG skroni
    (62.0, 10.0), (62.2, 2.0), (62.3, -6.0), (62.5, -12.5),         # pionowo w dół przed uchem (stały azymut = pion na głowie;
                                                                     # w pozie głowa lekko pochylona — linia nie może uciekać w tył)
    (62.9, -16.8), (64.5, -18.6), (70.0, -19.2), (75.5, -18.4),      # krótki bokobrod — płaski koniec na wysokości środka ucha
    (77.8, -12.0), (79.5, -4.5), (83.0, 0.6), (90.0, 2.8), (98.0, 2.4), (105.0, -1.0),   # przed i nad uchem (sesja 5, tura 2: pas
    (110.0, -7.5), (113.0, -16.0), (115.5, -26.0),                   # gołej skóry nad uchem węższy o ~2,5° ≈ 4 mm); za uchem
    (128.0, -33.0), (145.0, -38.5), (162.0, -41.5), (180.0, -42.5),  # kark
]
# Fryzury (kanał atlasu w pakuj.py: R undercut, G krotkie, B boki, A maszynka). karty: strefa kart fryzury (wlosy/karty.ts) —
# (el0, el1 [°], |u.x|0, |u.x|1) albo None; dl_gora/dl_bok — długość włosków [mm]; fade — gęstość boków nisko/wysoko; przod — kierunek
# włosków z przodu głowy (0 zaczesane do tyłu, 1 do przodu, na czoło).
STYLE = {
    "undercut": dict(karty=(17.0, 27.0, 0.56, 0.7), dl_gora=(7.0, 5.0), dl_bok=(3.4, 2.2), fade=(0.45, 0.55), gest_bok=1.3, przod=0.0),
    "krotkie": dict(karty=(10.0, 24.0, 0.66, 0.82), dl_gora=(7.0, 3.0), dl_bok=(4.6, 1.6), fade=(0.72, 0.28), gest_bok=1.35, przod=0.75),
    "boki": dict(karty=(10.0, 28.0, 0.66, 0.86), dl_gora=(7.0, 5.0), dl_bok=(3.8, 2.2), fade=(0.55, 0.45), gest_bok=1.3, przod=0.3),
    "maszynka": dict(karty=None, dl_gora=(3.0, 0.8), dl_bok=(2.4, 0.8), fade=(0.8, 0.2), gest_bok=1.25, przod=0.4),
}
ST = STYLE[FRYZURA]
LA = np.array([p[0] for p in LINIA]); LE = np.array([p[1] for p in LINIA])


def linia_sdf(az, el):
    """Odległość [mm] od linii włosów: > 0 na owłosionej skórze, < 0 na twarzy/szyi. az, el — tablice [°], az ≥ 0."""
    az = np.abs(np.asarray(az, float)); el = np.asarray(el, float)
    k = math.pi / 180 * R0; cz = np.cos(np.radians(el))[..., None]
    ax, ay = LA[:-1], LE[:-1]; bx, by = LA[1:], LE[1:]
    px = (az[..., None] - ax) * cz * k; py = (el[..., None] - ay) * k
    vx = (bx - ax) * cz * k; vy = (by - ay) * k
    t = np.clip((px * vx + py * vy) / (vx * vx + vy * vy + 1e-12), 0, 1)
    d = np.sqrt((px - t * vx) ** 2 + (py - t * vy) ** 2).min(-1)
    # strona: wielokąt owłosionej skóry = linia + góra głowy (180°, 90°), (0°, 90°); parzystość przecięć promienia w górę
    PA = np.concatenate([LA, [180.0, 0.0]]); PE = np.concatenate([LE, [90.0, 90.0]])
    a0, e0, a1, e1 = PA, PE, np.roll(PA, -1), np.roll(PE, -1)
    x = az[..., None]; y = el[..., None]
    prz = ((a0 <= x) != (a1 <= x)) & (y < e0 + (x - a0) * (e1 - e0) / np.where(a1 == a0, 1e-9, a1 - a0))
    w = (prz.sum(-1) % 2) == 1
    return np.where(w, d, -d)


def ss(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def strefa_kart(az, el):
    """1 — pod kartami włosów (np. dłuższa góra undercutu, wlosy/karty.ts: el(u) 0,35–0,6 rad, |u.x| < 0,55–0,75); shader: uKartW."""
    if ST["karty"] is None: return np.zeros_like(np.asarray(el, float))
    e0, e1, u0, u1 = ST["karty"]; ux = np.cos(np.radians(el)) * np.abs(np.sin(np.radians(az)))
    return ss(e0, e1, el) * (1 - ss(u0, u1, ux))


def pole(az, el):
    """gęstość [włosków/cm²], długość [mm], grubość [mm], jasność — dla punktów (az, el)."""
    d = linia_sdf(az, el); g = strefa_kart(az, el); a = np.abs(az)
    przod = 1 - ss(40, 54, a)                                  # czoło i zakola (do rogu skroni — tam już wąski brzeg boku)
    bokobrod = ss(58, 64, a) * (1 - ss(74, 80, a)) * (1 - ss(-2, 8, el))
    # brzeg: pojedyncze włoski już ~2 mm przed linią (przód) / 1 mm (boki), gęsto po 6–9 mm (przód) / 3–4 mm (boki)
    pas_p, pas_b = ss(-2.2, 6.0, d), ss(-0.8, 2.6, d)
    kark = ss(100, 125, a)                                     # za uchem i kark: fade — skóra przechodzi we włosy na ~1,5 cm
    pas_k = ss(-1.5, 15.0, d) ** 1.3
    brzeg = przod * pas_p + (1 - przod) * ((1 - kark) * pas_b + kark * pas_k)
    # boki undercutu: stopniowanie (fade) — rzadziej nisko przy uchu i na karku, gęściej ku górze boku
    fade = ST["fade"][0] + ST["fade"][1] * ss(-16.0, 12.0, el) + 0.08 * ss(4.0, 25.0, d)
    gest = 700.0 * brzeg * (g * 1.35 + (1 - g) * fade * ST["gest_bok"] * (0.8 + 0.2 * bokobrod))   # boki/kark gęściej (ciemne krótkie boki, N10)
    gest = np.where(d < -2.5, 0.0, gest)
    (g0, g1), (b0, b1) = ST["dl_gora"], ST["dl_bok"]
    dl = g * (g0 + g1 * ss(0, 20, d)) + (1 - g) * (b0 + b1 * ss(-12, 18, el)) * (1 - 0.2 * bokobrod)
    dl = dl * (0.55 + 0.45 * ss(-2, 5, d))                       # przy samym brzegu krótsze, cieńsze włoski (meszek)
    gr = 0.045 + 0.075 * ss(-1.5, 4.0, d)   # grubość „optyczna” (włos + jego cień na skórze), 0,05–0,12 mm
    jas = 0.92 + 0.18 * (1 - ss(-1.5, 4.0, d))                   # meszek przy brzegu nieco jaśniejszy
    return gest, dl, gr, jas, d, g


def kierunek_wzrostu(p, n, az, el, g):
    """Kierunek włoska (styczny do skóry): góra zaczesana do tyłu, boki w dół i do tyłu, bokobrody w dół, kark w dół do środka."""
    a = abs(az); sx = 1.0 if p[0] >= 0 else -1.0
    pz = ST["przod"] * float(ss(-0.1, 0.6, (p[2] - C[2]) / (np.linalg.norm(p - C) + 1e-9)))   # przód głowy (jak karty.przodG)
    tyl = np.array([0.0, 0.35, -1.0]) * (1 - pz) + np.array([sx * 0.15, 0.05, 1.0]) * pz
    bok = np.array([0.0, -1.0, -0.55])
    bokobrod = np.array([0.0, -1.0, -0.12])
    kark = np.array([-sx * 0.35, -1.0, 0.1])
    w_bb = float(ss(58, 64, a) * (1 - ss(76, 82, a)) * (1 - ss(-4, 10, el)))
    w_k = float(ss(118, 140, a) * (1 - ss(-5, 15, el)))
    w_b = (1 - g) * (1 - w_bb) * (1 - w_k)
    v = tyl * g + (bok * w_b + bokobrod * w_bb + kark * w_k) * (1 - g)
    v = v - n * np.dot(v, n); l = np.linalg.norm(v)
    return v / l if l > 1e-6 else np.cross(n, [1.0, 0, 0])


# ——— 3. włoski ———
def losuj_korzenie():
    # próbkowanie równomierne po sferze kierunków w pasie [EL0−4°, EL1+6°], az 0…180° (połowa x ≥ 0; drugą połowę dają kopie lustrzane),
    # akceptacja wg gęstości (gest·pole), pole elementu kąta bryłowego ≈ R0²·cos(el)·dα·dε
    N = 900_000
    az = rng.uniform(0, 180, N); s = rng.uniform(math.sin(math.radians(EL0 - 4)), math.sin(math.radians(EL1 + 6)), N); el = np.degrees(np.arcsin(s))
    gest, dl, gr, jas, d, g = pole(az, el)
    pole_cm2 = (2 * math.pi * 180 / 360) * (math.sin(math.radians(EL1 + 6)) - math.sin(math.radians(EL0 - 4))) * (R0 / 10) ** 2
    oczek = gest * pole_cm2 / N                                   # oczekiwana liczba włosków na próbkę (< 1)
    print(f"pole pasa {pole_cm2:.0f} cm², maks. {oczek.max():.3f} włoska/próbkę")
    k = rng.random(N) < oczek
    return az[k], el[k], dl[k], gr[k], jas[k], g[k]


def wloski():
    az, el, dl, gr, jas, g = losuj_korzenie()
    print(f"włosków: {len(az)}")
    D = kier(az, el); wynik = []
    for i in range(len(az)):
        p, n = na_skore(D[i])
        if p is None: continue
        L = dl[i] * (0.7 + 0.6 * rng.random()) / 1000.0; seg = 5 if L > 0.004 else 3
        lift = math.radians(8 + 14 * rng.random()); skret = rng.normal(0, 0.25)
        t = kierunek_wzrostu(p, n, az[i], el[i], g[i]); pk = [p.copy()]; nk = [n.copy()]; h = [0.0]
        b = np.cross(n, t)
        t = t * math.cos(skret * 0.6) + b * math.sin(skret * 0.6)
        for s in range(seg):
            q = pk[-1] + t * (L / seg)
            p2, n2 = na_skore((q - C) / np.linalg.norm(q - C))
            if p2 is None: break
            a2, e2 = azel(p2)
            t2 = kierunek_wzrostu(p2, n2, float(a2), float(e2), g[i]); bb = np.cross(n2, t2)
            t = 0.65 * (t - n2 * np.dot(t, n2)) + 0.35 * t2 + bb * skret * 0.08; t /= np.linalg.norm(t)
            pk.append(p2); nk.append(n2); h.append(h[-1] + math.sin(lift) * L / seg)
        if len(pk) < 2: continue
        sz = gr[i] / 1000.0 * (0.8 + 0.4 * rng.random()); ton = jas[i] * (0.8 + 0.35 * rng.random())
        wynik.append((np.array(pk), np.array(nk), np.array(h), sz, ton))
    return wynik


def rozwin(p, a_ref):  # punkty na skórze → mapa (X ∈ [0, 1] dla az 0…180°, Y ∈ [0, 1] dla EL0…EL1); az ciągły wzdłuż włoska (szew 180°)
    a, e = azel(p)
    a = a_ref + (a - a_ref + 180.0) % 360.0 - 180.0
    return a / 180.0, (e - EL0) / (EL1 - EL0)


def siatka_wloskow(W):
    """Wstążki w płaszczyźnie mapy: X·2 (szerokość 2 j.), Y·1, Z = wysokość nad skórą (końcówki nad nasadami)."""
    verts, cols, faces = [], [], []
    for pk, nk, h, sz, ton in W:
        k = len(pk); tt = np.gradient(pk, axis=0); tt /= np.linalg.norm(tt, axis=1, keepdims=True) + 1e-12
        bb = np.cross(nk, tt); bb /= np.linalg.norm(bb, axis=1, keepdims=True) + 1e-12
        s = np.linspace(0, 1, k); w = sz * (1 - 0.75 * s) / 2   # zwężenie ku końcówce
        L = pk - bb * w[:, None]; P = pk + bb * w[:, None]
        a_ref = abs(float(azel(pk[0])[0]))   # korzeń na połowie x ≥ 0 (az 0…180°); włoski z drugiej połowy dają kopie lustrzane
        lx, ly = rozwin(L, a_ref); px, py = rozwin(P, a_ref)
        for kopia in (0, 1, 2):   # lustro mapy: |az| (kopia odbita przez środek czoła i przez środek karku)
            if kopia == 1 and min(lx.min(), px.min()) > 0.02: continue
            if kopia == 2 and max(lx.max(), px.max()) < 0.98: continue
            f = (lambda x: x) if kopia == 0 else (lambda x: -x) if kopia == 1 else (lambda x: 2 - x)
            if kopia == 0 and (max(lx.max(), px.max()) < -0.01 or min(lx.min(), px.min()) > 1.01): continue
            b0 = len(verts)
            for j in range(k):
                z = h[j] * 100 + rng.random() * 1e-4
                verts.append((f(lx[j]) * 2, ly[j], z)); verts.append((f(px[j]) * 2, py[j], z))
                c = ton * (0.62 + 0.38 * s[j]); cols += [c, c]          # nasada ciemniej, końcówka jaśniej
            for j in range(k - 1):
                faces.append((b0 + 2 * j, b0 + 2 * j + 1, b0 + 2 * j + 3, b0 + 2 * j + 2))
    me = bpy.data.meshes.new("wloski"); me.from_pydata(verts, [], faces); me.update()
    at = me.color_attributes.new("ton", "FLOAT_COLOR", "POINT")
    c = np.clip(np.array(cols, np.float32), 0, 1); rgba = np.stack([c, c, c, np.ones_like(c)], -1)
    at.data.foreach_set("color", rgba.ravel())
    print(f"siatka: {len(verts)} wierzchołków, {len(faces)} czworokątów")
    return me


def render(me):
    sc = bpy.context.scene
    for o in list(sc.objects): bpy.data.objects.remove(o, do_unlink=True)
    ob = bpy.data.objects.new("wloski", me); sc.collection.objects.link(ob)
    mat = bpy.data.materials.new("emisja"); mat.use_nodes = True; nt = mat.node_tree; nt.nodes.clear()
    at = nt.nodes.new("ShaderNodeAttribute"); at.attribute_name = "ton"
    em = nt.nodes.new("ShaderNodeEmission"); out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(at.outputs["Color"], em.inputs["Color"]); nt.links.new(em.outputs[0], out.inputs[0]); me.materials.append(mat)
    cam = bpy.data.cameras.new("orto"); cam.type = "ORTHO"; cam.ortho_scale = 2.0
    co = bpy.data.objects.new("orto", cam); co.location = (1.0, 0.5, 50.0); sc.collection.objects.link(co); sc.camera = co
    cam.clip_start = 0.1; cam.clip_end = 100.0
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 96; sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 0; sc.cycles.pixel_filter_type = "BLACKMAN_HARRIS"; sc.cycles.filter_width = 1.2
    sc.render.film_transparent = True; sc.render.resolution_x = ROZ; sc.render.resolution_y = ROZ // 2; sc.render.resolution_percentage = 100
    sc.view_settings.view_transform = "Raw"; sc.view_settings.look = "None"
    sc.world = bpy.data.worlds.new("czarny"); sc.world.color = (0, 0, 0)
    sc.render.image_settings.file_format = "OPEN_EXR"; sc.render.image_settings.color_depth = "32"
    plik = os.path.join(WYJ, f"{FRYZURA}_{ROZ}.exr"); sc.render.filepath = plik
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(plik); a = np.array(im.pixels[:], np.float32).reshape(ROZ // 2, ROZ, 4)[::-1]  # wiersz 0 = góra (EL1)
    np.save(os.path.join(WYJ, f"{FRYZURA}_{ROZ}.npy"), a)
    print("zapisano", plik, a.shape, "pokrycie średnie", float(a[..., 3].mean()))


def mapy_pol():
    """Pola fryzury w pikselach mapy (dla pakuj.py: strefa kart, odległość od linii) — te same funkcje co włoski."""
    n = ROZ // 4; X, Y = np.meshgrid((np.arange(2 * n) + 0.5) / (2 * n) * 180, EL1 - (np.arange(n) + 0.5) / n * (EL1 - EL0))
    gest, dl, gr, jas, d, g = pole(X, Y)
    np.save(os.path.join(WYJ, f"{FRYZURA}_pola.npy"), np.stack([d, g, gest], -1).astype(np.float32))


mapy_pol()
render(siatka_wloskow(wloski()))
json.dump({"fryzura": FRYZURA, "EL0": EL0, "EL1": EL1, "C": C.tolist(), "roz": ROZ}, open(os.path.join(WYJ, f"{FRYZURA}.json"), "w"))
