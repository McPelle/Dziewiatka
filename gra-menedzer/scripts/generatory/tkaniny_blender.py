# Tkaniny strojów z Blendera (węzły proceduralne OSL + wypiekanie Cycles) — 2.1.18, zasada „gotowe, otwarte narzędzia” (WSPOLNE_ZASADY).
# Material Maker (MIT) niedostępny w środowisku budowania (sieć: github.com 403) → ten sam przepis w Blenderze (GPL; wynik — nasze tekstury,
# bez cudzych zasobów: wszystko liczone z funkcji okresowych, kafelkowalne bez szwu).
#
# Uruchomienie (z katalogu gra-menedzer):
#   blender -b --factory-startup -P scripts/generatory/tkaniny_blender.py -- <katalog_wyjścia> [rozmiar ...]
# Wypieka (EMIT, 16 próbek AA) dla każdej tkaniny wysokość + szorstkość + okluzję splotu do surowych map float32 (.npy):
#   koszulka   — dzianina dżersejowa poliestru sublimowanego: 48 kolumn × 60 rzędów oczek „V” na kafel, mikroperforacja co drugie oczko
#   spodenki   — splot skośny 2/1 poliestru, 144 nitki na kafel (gęstość jak dawna mapa 256 px; 64 dawało grube „fale” w zbliżeniu)
#   prazek     — ściągacz kołnierza 1×1: 4 prążki na kafel w poprzek × cała wysokość ściągacza (14 rzędów), PŁYTKI (gra B: N3/N10)
# Mapy normalnych i ORM składa tkaniny_pakuj.py (numpy/PIL, zawijanie krawędzi), który zapisuje WebP/PNG wg tieru i tkaninyDane.ts.
import sys, os, math
import bpy

WYJ = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "/tmp/tkaniny"
ROZMIARY = [int(x) for x in sys.argv[sys.argv.index("--") + 2:]] if "--" in sys.argv and len(sys.argv) > sys.argv.index("--") + 2 else [1024]
os.makedirs(WYJ, exist_ok=True)

# Każda tkanina: shader OSL zwraca H (wysokość 0..1), R (szorstkość 0..1), O (okluzja splotu 0..1); u, v ∈ [0,1) = jeden kafel.
WSPOLNE = r'''
float elipsa(float du, float dv, float kat, float a, float b) {
  float c = cos(kat), s = sin(kat); float x = du * c + dv * s, y = -du * s + dv * c;
  float d = (x / a) * (x / a) + (y / b) * (y / b);
  return sqrt(clamp(1.0 - d, 0.0, 1.0)) * clamp(1.0 - pow(fabs(x / a), 6.0), 0.0, 1.0);
}
float los(float i, float j, float ki, float kj) { return cellnoise(point(mod(i, ki) + 0.5, mod(j, kj) + 0.5, 7.0)); }
float wlokna(float a, float b, float fu, float fv, float okr) { return pnoise(point(a * fu, b * fv, 0.3), point(fu, fv, 1000.0)) * 0.5 + 0.5; }
'''
SHADERY = {
  "koszulka": WSPOLNE + r'''
shader tk(point Pp = P, output float H = 0, output float R = 0, output float O = 0) {
  float tu = mod(Pp[0], 1.0), tv = mod(Pp[1], 1.0), K = 48.0, W = 60.0, nach = 0.38;
  float U = tu * K, V = tv * W, h = 0, dz = 0;
  for (int di = -1; di <= 1; di++) for (int dj = -1; dj <= 1; dj++) {
    float ci = floor(U) + di, cj = floor(V) + dj, x = U - ci, y = V - cj, w = 0.85 + 0.25 * los(ci, cj, K, W);
    h = max(h, max(elipsa(x - 0.31, y - 0.55, M_PI / 2 - nach, 0.66, 0.2), elipsa(x - 0.69, y - 0.55, M_PI / 2 + nach, 0.66, 0.2)) * w);
    if (mod(ci + cj, 2.0) < 0.5) dz = max(dz, 1.0 - smoothstep(0.08, 0.15, hypot(x - 0.5, y - 0.18))); }
  float f = wlokna(tu, tv, K / 6.0, W / 2.0, 1.0);
  H = h * (0.88 + 0.12 * f) * (1.0 - 0.85 * dz);
  R = 0.5 + 0.06 * (1.0 - h) + 0.04 * (f - 0.5);    // poliester sublimowany: satyna 0,45–0,55 (FILMY_ANALIZA §10.5)
  O = 1.0 - 0.35 * (1.0 - h) - 0.4 * dz;
}''',
  "spodenki": WSPOLNE + r'''
shader tk(point Pp = P, output float H = 0, output float R = 0, output float O = 0) {
  float tu = mod(Pp[0], 1.0), tv = mod(Pp[1], 1.0), T = 144.0;   // wielokrotność 3 — splot 2/1 zawija się bez szwu
  float U = tu * T, V = tv * T, i = floor(U), j = floor(V), x = U - i, y = V - j;
  int osnowa = mod(i - j, 3.0) > 0.5;              // splot skośny 2/1: osnowa nad dwoma wątkami, pod jednym — ukośny prążek
  float po = sqrt(clamp(1.0 - pow(2.0 * x - 1.0, 2.0), 0.0, 1.0)), pw = sqrt(clamp(1.0 - pow(2.0 * y - 1.0, 2.0), 0.0, 1.0));
  float f = wlokna(tu, tv, T / 2.0, T / 2.0, 1.0);
  H = (osnowa ? 0.55 + 0.45 * po : 0.35 + 0.4 * pw) * (0.9 + 0.1 * f);
  R = 0.62 + 0.08 * (1.0 - H);
  O = 1.0 - 0.3 * (1.0 - H);
}''',
  "prazek": WSPOLNE + r'''
shader tk(point Pp = P, output float H = 0, output float R = 0, output float O = 0) {
  float tu = mod(Pp[0], 1.0), tv = mod(Pp[1], 1.0), Z = 4.0, RZ = 14.0;
  float U = tu * Z, x = U - floor(U);
  float zeb = 0.5 + 0.5 * cos((x - 0.25) * 2.0 * M_PI);   // prążek 1×1: lico (oczka) w górze, lewa strona w dole — łagodny profil cosinusowy
  float V = tv * RZ, y = V - floor(V), oczko = 0.5 + 0.5 * cos((y - 0.5) * 2.0 * M_PI);
  float f = wlokna(tu, tv, Z * 2.0, RZ, 1.0);
  H = 0.75 * zeb + 0.15 * zeb * oczko + 0.1 * f;            // rzędy oczek ledwie widoczne (płytko, jak w grze B)
  R = 0.8 - 0.05 * zeb;
  O = 1.0 - 0.25 * (1.0 - zeb);
}''',
}
PROPORCJE = {"koszulka": (1, 1), "spodenki": (1, 1), "prazek": (1, 2)}  # prążek: wąski kafel (4 prążki) × wysokość ściągacza


def scena():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.device = "CPU"; s.cycles.shading_system = True; s.cycles.samples = 16
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0.5, 0.5, 0)); return s, bpy.context.active_object


def wypiecz(s, ob, nazwa, kanal, n):
    sw, sh = PROPORCJE[nazwa]; w, h = n * sw, n * sh
    tx = bpy.data.texts.new(nazwa + ".osl"); tx.write(SHADERY[nazwa])
    m = bpy.data.materials.new(nazwa + kanal); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    kw = nt.nodes.new("ShaderNodeTexCoord"); sc = nt.nodes.new("ShaderNodeScript"); sc.mode = "INTERNAL"; sc.script = tx
    em = nt.nodes.new("ShaderNodeEmission"); wy = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(kw.outputs["UV"], sc.inputs["Pp"]); nt.links.new(sc.outputs[kanal], em.inputs["Color"]); nt.links.new(em.outputs["Emission"], wy.inputs["Surface"])
    im = bpy.data.images.new(f"{nazwa}_{kanal}_{n}", w, h, float_buffer=True, is_data=True)
    tn = nt.nodes.new("ShaderNodeTexImage"); tn.image = im; nt.nodes.active = tn
    ob.data.materials.clear(); ob.data.materials.append(m)
    s.render.bake.margin = 0; bpy.ops.object.bake(type="EMIT")
    import numpy as np  # surowe wartości float32 (bez zarządzania kolorem i 8-bitowej kwantyzacji) — wiersze od góry jak w obrazie
    a = np.array(im.pixels[:], dtype=np.float32).reshape(h, w, 4)[::-1, :, 0].copy()
    sc_ = os.path.join(WYJ, f"{nazwa}_{kanal}_{n}.npy"); np.save(sc_, a)
    print("wypieczone", sc_, w, h, float(a.min()), float(a.max()))


ROZM_TKANIN = {"koszulka": [512, 1024], "spodenki": [512, 1024], "prazek": [128]}  # wg tieru: średni 512 (wbudowane), wysoki/4K 1024 (pliki)
s, ob = scena()
for nazwa in [n_ for n_ in SHADERY if not os.environ.get("TKANINY") or n_ in os.environ["TKANINY"].split(",")]:  # TKANINY=spodenki — tylko wybrane
    for n in (ROZMIARY if "--" in sys.argv and len(sys.argv) > sys.argv.index("--") + 2 else ROZM_TKANIN[nazwa]):
        for kanal in ("H", "R", "O"):
            wypiecz(s, ob, nazwa, kanal, n)
