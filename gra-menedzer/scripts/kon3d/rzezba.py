# Rzeźba konia jako pole odległości (SDF): kształty anatomiczne (mięśnie, kości, stawy) łączone gładkim minimum z własnym
# promieniem przejścia → jedna, gładka powierzchnia (marching cubes) bez szwów. Własna geometria, bez modeli zewnętrznych.
# Uruchomienie (python3 + numpy + scikit-image): python3 scripts/kon3d/rzezba.py <plik.obj> [krok_m=0.004]
# Osie jak w grze: x — bok, h — wysokość, z — przód (łeb w +z). Wymiary: koń policyjny (półkrew) ok. 1,65 m w kłębie.
import sys, math, json
import numpy as np
from skimage import measure

def nrm(v): v = np.asarray(v, float); return v / np.linalg.norm(v)
def baza(os_dl, gora=(0, 1, 0)):
    """Ortonormalna baza z osią długą (os_dl) — kolumny: bok, „góra”, oś długa."""
    w = nrm(os_dl); u = np.cross(gora, w)
    if np.linalg.norm(u) < 1e-6: u = np.array([1.0, 0, 0])
    u = nrm(u); v = np.cross(w, u); return np.stack([u, v, w], 1)

def sd_elips(p, c, r, R=None):
    q = p - c
    if R is not None: q = q @ R
    q = q / r; k0 = np.linalg.norm(q, axis=-1); k1 = np.linalg.norm(q / r, axis=-1)
    return k0 * (k0 - 1.0) / np.maximum(k1, 1e-9)
def sd_stozek(p, a, b, ra, rb, splaszcz=1.0):
    """Zaokrąglony stożek (kapsuła o zmiennym promieniu) od a do b; splaszcz < 1 — przekrój eliptyczny (bok węższy)."""
    a = np.asarray(a, float); b = np.asarray(b, float); R = baza(b - a); q = (p - a) @ R
    q[..., 0] /= splaszcz
    L = np.linalg.norm(b - a); x = np.sqrt(q[..., 0] ** 2 + q[..., 1] ** 2); y = q[..., 2]
    # iq: sdRoundCone (2D: x promień, y wzdłuż osi)
    s = (ra - rb) / L; c2 = math.sqrt(max(1e-9, 1 - s * s))
    k = -x * s + y * c2  # rzut na tworzącą (b - a jednostkowe w y)
    d_a = np.sqrt(x * x + y * y) - ra; d_b = np.sqrt(x * x + (y - L) ** 2) - rb
    d_m = x * c2 + y * s - ra
    t = k / L
    out = np.where(k < 0, d_a, np.where(k > c2 * L, d_b, d_m))
    return out * np.where(splaszcz < 1, (1 + splaszcz) / 2, 1.0)
def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0.0) / k; return np.minimum(a, b) - h * h * k * 0.25
def smax(a, b, k):
    return -smin(-a, -b, k)

GLOWA_OS = nrm((0, -0.56, 0.35))
def RotX(a):  # obrót w płaszczyźnie h–z (pochylenie osi „z” w dół dla a > 0)
    c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]]).T
RG = baza(GLOWA_OS)

ELEM = []  # (rodzaj, funkcja, k)
def E(c, r, k, R=None): ELEM.append(('u', lambda p, c=np.array(c, float), r=np.array(r, float), R=R: sd_elips(p, c, r, R), k))
def C(a, b, ra, rb, k, sp=1.0): ELEM.append(('u', lambda p, a=a, b=b, ra=ra, rb=rb, sp=sp: sd_stozek(p, a, b, ra, rb, sp), k))
def SUB(f, k): ELEM.append(('s', f, k))

# ——— tułów (linia brzucha wznosi się ku słabiźnie; linia grzbietu gładka: kłąb → siodło → lędźwie → zad) ———
E((0, 1.26, 0.27), (0.25, 0.33, 0.34), 0)           # klatka piersiowa (spód przy popręgu ok. 0,89 m)
E((0, 1.27, -0.13), (0.285, 0.29, 0.36), 0.14)        # kłoda (żebra)
E((0, 1.34, -0.42), (0.25, 0.23, 0.26), 0.14)        # lędźwie, słabizna podciągnięta
E((0, 1.10, -0.02), (0.23, 0.15, 0.40), 0.16)       # brzuch (najniżej tuż za popręgiem, łagodnie ku słabiźnie)
E((0, 1.43, -0.63), (0.235, 0.19, 0.30), 0.12)       # zad (kłąb zadu ok. 1,62 m)
# linia grzbietu: łańcuch elips wzdłuż gładkiej krzywej (kłąb 1,65 → siodło 1,56 → lędźwie → kłąb zadu 1,62 → nasada ogona)
GRZBIET = [(0.50, 1.60, 0.05), (0.44, 1.645, 0.06), (0.30, 1.615, 0.10), (0.10, 1.565, 0.14), (-0.15, 1.56, 0.15), (-0.40, 1.585, 0.15),
           (-0.58, 1.62, 0.13), (-0.76, 1.595, 0.11), (-0.92, 1.52, 0.07)]
def krzywa(pk, n):
    out = []
    for i in range(len(pk) - 1):
        p0, p1, p2, p3 = pk[max(0, i - 1)], pk[i], pk[i + 1], pk[min(len(pk) - 1, i + 2)]
        for j in range(n):
            t = j / n; out.append(tuple(0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t ** 3) for k in range(3)))
    return out + [pk[-1]]
for z, h, rb in krzywa(GRZBIET, 3):
    E((0, h - 0.11, z), (rb, 0.11, 0.09), 0.10)
for s in (-1, 1):
    # zad i kończyna miedniczna: masa zadu (pośladek, „szynka”) zaokrąglona z tyłu, z przodu fałd słabizny i kolano
    E((s * 0.125, 1.25, -0.69), (0.15, 0.31, 0.262), 0.12, RotX(0.12))                       # masa uda i pośladka
    # kończyna miedniczna: pionowa linia od guza kulszowego przez guz piętowy wzdłuż tyłu nadpęcia (postawa prawidłowa)
    C((s * 0.095, 1.40, -0.93), (s * 0.12, 0.80, -0.875), 0.105, 0.06, 0.10, 0.85)            # mięsień półścięgnisty (tył uda → goleń)
    E((s * 0.15, 1.10, -0.68), (0.10, 0.20, 0.16), 0.10, RotX(-0.45))                         # mięsień dwugłowy (bok uda)
    E((s * 0.16, 1.01, -0.46), (0.07, 0.085, 0.08), 0.09)                                     # kolano (rzepka) — wysunięte do przodu, fałd słabizny
    C((s * 0.145, 0.98, -0.62), (s * 0.13, 0.63, -0.85), 0.112, 0.056, 0.09, 0.85)              # podudzie (goleń, mięśnie u góry), skośnie ku tyłowi
    E((s * 0.13, 0.565, -0.865), (0.044, 0.07, 0.06), 0.04)                                  # staw skokowy
    E((s * 0.13, 0.61, -0.93), (0.027, 0.032, 0.03), 0.03)                                   # guz piętowy
    C((s * 0.13, 0.54, -0.867), (s * 0.13, 0.20, -0.861), 0.036, 0.031, 0.03, 0.8)           # nadpęcie
    C((s * 0.13, 0.49, -0.899), (s * 0.13, 0.22, -0.891), 0.021, 0.023, 0.02, 0.8)           # ścięgna zginaczy
    E((s * 0.13, 0.17, -0.867), (0.042, 0.05, 0.052), 0.03)                                  # staw pęcinowy
    C((s * 0.13, 0.155, -0.865), (s * 0.13, 0.085, -0.827), 0.033, 0.037, 0.02, 0.9)          # pęcina
    # kończyna piersiowa
    E((s * 0.145, 1.30, 0.52), (0.06, 0.25, 0.13), 0.15, RotX(-0.64))                      # łopatka z mięśniami
    E((s * 0.145, 1.12, 0.65), (0.065, 0.07, 0.06), 0.12)                                    # guzek ramienny
    E((s * 0.085, 1.06, 0.62), (0.10, 0.15, 0.10), 0.11)                                   # mięśnie piersiowe
    E((s * 0.145, 1.00, 0.51), (0.075, 0.12, 0.13), 0.10, RotX(0.5))                          # ramię + trójgłowy
    E((s * 0.145, 0.965, 0.425), (0.04, 0.045, 0.04), 0.04)                                  # łokieć
    C((s * 0.152, 0.95, 0.515), (s * 0.152, 0.55, 0.532), 0.094, 0.05, 0.08, 0.85)          # przedramię
    E((s * 0.145, 0.50, 0.532), (0.048, 0.055, 0.048), 0.035)                                # nadgarstek
    C((s * 0.145, 0.47, 0.537), (s * 0.145, 0.20, 0.533), 0.036, 0.031, 0.03, 0.8)           # nadpęcie
    C((s * 0.145, 0.45, 0.505), (s * 0.145, 0.22, 0.5), 0.021, 0.023, 0.02, 0.8)           # ścięgna
    E((s * 0.145, 0.17, 0.527), (0.04, 0.048, 0.05), 0.03)                                  # staw pęcinowy
    C((s * 0.145, 0.155, 0.53), (s * 0.145, 0.085, 0.57), 0.032, 0.036, 0.02, 0.9)           # pęcina
# ——— szyja ———
E((0, 1.37, 0.63), (0.165, 0.27, 0.19), 0.12, RotX(-0.80))   # nasada szyi
E((0, 1.58, 0.81), (0.115, 0.19, 0.145), 0.10, RotX(-0.75))
E((0, 1.76, 0.935), (0.082, 0.14, 0.11), 0.08, RotX(-0.6))
C((0, 1.57, 0.40), (0, 1.84, 0.74), 0.08, 0.06, 0.10, 0.8)     # grzebień szyi — łuk (linia górna wypukła)
C((0, 1.84, 0.74), (0, 1.93, 0.93), 0.06, 0.05, 0.08, 0.8)
C((0, 1.20, 0.73), (0, 1.66, 0.99), 0.085, 0.055, 0.08, 0.9)    # spód szyi (mięsień ramienno-głowowy, tchawica)
# ——— łeb ———
E((0, 1.865, 1.00), (0.098, 0.10, 0.11), 0.06)                # mózgoczaszka, szerokie czoło                # mózgoczaszka, potylica
for s in (-1, 1):
    E((s * 0.062, 1.70, 0.985), (0.07, 0.14, 0.145), 0.04)  # ganasze (szeroka, okrągła żuchwa) (żuchwa, szeroka i płaska)
    E((s * 0.083, 1.795, 1.09), (0.022, 0.02, 0.03), 0.02)     # łuk oczodołu
    C((s * 0.088, 1.735, 1.07), (s * 0.066, 1.62, 1.16), 0.016, 0.009, 0.02, 0.9)   # grzebień twarzowy (pod okiem ku nozdrzom)
E((0, 1.64, 1.145), (0.076, 0.07, 0.21), 0.06, RG)           # grzbiet nosa
C((0, 1.80, 1.05), (0, 1.43, 1.285), 0.084, 0.055, 0.05, 0.78) # twarz
E((0, 1.395, 1.28), (0.062, 0.078, 0.088), 0.05, RG)
E((0, 1.378, 1.300), (0.058, 0.03, 0.06), 0.02)                   # górna warga (ruchliwa, nad szparą ust)
E((0, 1.352, 1.262), (0.046, 0.022, 0.05), 0.02)                  # dolna warga         # chrapy i pysk
C((0, 1.68, 0.975), (0, 1.37, 1.215), 0.056, 0.042, 0.055, 0.9) # żuchwa (spód)
E((0, 1.335, 1.235), (0.04, 0.03, 0.04), 0.03)               # broda
SUB(lambda p: sd_elips(p, np.array((0, 1.366, 1.25)), np.array((0.056, 0.0042, 0.09))), 0.004)  # szpara ust (górna i dolna warga)
for s in (-1, 1):
    # chrapy: skrzydełko nozdrza (wałek nad otworem) i otwór w kształcie przecinka — szeroki u góry, wąski, skośny ku dołowi
    E((s * 0.05, 1.452, 1.318), (0.022, 0.016, 0.03), 0.02, RotX(-0.5))
    SUB(lambda p, s=s: sd_stozek(p, (s * 0.047, 1.445, 1.335), (s * 0.036, 1.40, 1.335), 0.012, 0.0045, 0.5), 0.008)
    SUB(lambda p, s=s: sd_elips(p, np.array((s * 0.096, 1.765, 1.105)), np.array((0.012, 0.022, 0.03))), 0.008)   # oczodół
    E((s * 0.094, 1.786, 1.104), (0.012, 0.007, 0.03), 0.006)      # powieka górna (wałek nad gałką)
    E((s * 0.093, 1.746, 1.106), (0.010, 0.005, 0.026), 0.006)     # powieka dolna (gałka osobno)
    # uszy: stożek spłaszczony, wklęsła małżowina od przodu
    C((s * 0.05, 1.965, 0.985), (s * 0.072, 2.095, 0.982), 0.034, 0.013, 0.025, 0.62)
    E((s * 0.062, 2.03, 0.986), (0.03, 0.045, 0.02), 0.02)                                   # brzuśc małżowiny
    SUB(lambda p, s=s: sd_stozek(p, (s * 0.056, 1.99, 1.004), (s * 0.072, 2.09, 0.994), 0.023, 0.007, 0.6), 0.004)
# ——— ogon (nasada) ———
C((0, 1.54, -0.90), (0, 1.32, -1.0), 0.05, 0.034, 0.05)

KOPYTA = [(s * 0.145, 0.595) for s in (-1, 1)] + [(s * 0.13, -0.805) for s in (-1, 1)]
def sd_kopyto(p, x, z):
    a = np.array((x, 0.0, z)); b = np.array((x, 0.088, z - 0.018))
    d = sd_stozek(p, a, b, 0.064, 0.049, 1.0)
    d = smax(d, -(p[..., 1] - 0.002), 0.004)     # płaska podeszwa
    d = smax(d, p[..., 1] - 0.092, 0.01)         # korona
    return d

def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
UNIES = 0.09  # łeb i górna szyja wyżej (koń policyjny w gotowości): gładkie odkształcenie przestrzeni, szyja wygina się łukiem
def pole(p):
    p = p.copy(); p[..., 1] -= UNIES * ss(0.5, 0.98, p[..., 2]) * ss(1.2, 1.6, p[..., 1])
    d = np.full(p.shape[:-1], 1e3, np.float32)
    for rodz, f, k in ELEM:
        v = f(p)
        d = smin(d, v, k) if rodz == 'u' else smax(d, -v, k)
    for x, z in KOPYTA: d = smin(d, sd_kopyto(p, x, z), 0.012)
    return d

if __name__ == '__main__':
    out = sys.argv[1]; h = float(sys.argv[2]) if len(sys.argv) > 2 else 0.004
    xs = np.arange(-0.36, 0.36 + h, h); ys = np.arange(-0.01, 2.3 + h, h); zs = np.arange(-1.12, 1.46 + h, h)
    V = np.full((len(xs), len(ys), len(zs)), 1.0, np.float32)
    # rzadko: najpierw zgrubnie (bloki B³), pełna rozdzielczość tylko w blokach przy powierzchni (|d| < przekątna bloku)
    B = 16; nb = [int(math.ceil(len(a) / B)) for a in (xs, ys, zs)]
    for bi in range(nb[0]):
        for bj in range(nb[1]):
            for bk in range(nb[2]):
                sx, sy, sz = slice(bi * B, min(len(xs), bi * B + B)), slice(bj * B, min(len(ys), bj * B + B)), slice(bk * B, min(len(zs), bk * B + B))
                cx, cy, cz = xs[sx].mean(), ys[sy].mean(), zs[sz].mean()
                d0 = float(pole(np.array([[cx, cy, cz]]))[0])
                if abs(d0) > B * h * 0.9 + 0.02:
                    V[sx, sy, sz] = math.copysign(abs(d0) - B * h, d0); continue
                X, Y, Z = np.meshgrid(xs[sx], ys[sy], zs[sz], indexing='ij')
                V[sx, sy, sz] = pole(np.stack([X, Y, Z], -1))
    v, f, n, _ = measure.marching_cubes(V, 0.0, spacing=(h, h, h))
    v += np.array([xs[0], ys[0], zs[0]])
    with open(out, 'w') as fo:
        fo.write('\n'.join('v %.5f %.5f %.5f' % tuple(x) for x in v)); fo.write('\n')
        fo.write('\n'.join('f %d %d %d' % (a + 1, b + 1, c + 1) for a, b, c in f)); fo.write('\n')
    print('wierzcholki', len(v), 'trojkaty', len(f))
