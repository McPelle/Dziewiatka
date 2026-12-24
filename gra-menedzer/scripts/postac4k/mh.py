# Wczytywanie zasobów MakeHuman/MPFB (CC0): siatka bazowa, cele kształtu (.target.gz), grupy wierzchołków, rig game_engine i wagi.
# Układ wyjściowy = układ gry (glTF): Y w górę, +Z do przodu, metry; stopy na y = 0 (po ustawieniu w generuj.py).
import gzip, json, os
import numpy as np

MPFB = os.environ.get("MPFB_DATA", os.path.join(os.environ.get("POSTAC4K_TMP", "/tmp/postac4k"), "mh_dl/mpfb2-master/src/mpfb/data"))

MH_DATA = os.environ.get("MH_DATA", os.path.join(os.environ.get("POSTAC4K_TMP", "/tmp/postac4k"), "mh_dl/makehuman-master/makehuman/data"))

def wczytaj_obj(sciezka=None):
    """base.obj: wierzchołki (MH: Y w górę, decymetry), UV, ściany (czworokąty/trójkąty) z grupą i indeksami UV."""
    sciezka = sciezka or os.path.join(MPFB, "3dobjs/base.obj")
    V, VT, F, FT, G = [], [], [], [], []
    grupa = None
    for l in open(sciezka, encoding="utf8"):
        if l.startswith("v "): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith("vt "): VT.append([float(x) for x in l.split()[1:3]])
        elif l.startswith("g "): grupa = l.split(None, 1)[1].strip()
        elif l.startswith("f "):
            cz = [c.split("/") for c in l.split()[1:]]
            F.append([int(c[0]) - 1 for c in cz]); FT.append([int(c[1]) - 1 if len(c) > 1 and c[1] else -1 for c in cz]); G.append(grupa)
    return np.array(V, np.float64), np.array(VT, np.float64), F, FT, G

def do_gry(V):
    """MH (Y w górę, decymetry, przód +Z) → gra (metry)."""
    return V * 0.1

def wczytaj_cel(nazwa, n):
    """Cel kształtu MH: plik 'kategoria/nazwa' (bez .target.gz) → gęsta tablica przesunięć (n×3) w układzie MH."""
    D = np.zeros((n, 3))
    p = os.path.join(MPFB, "targets", nazwa + ".target.gz")
    with gzip.open(p, "rt") as f:
        for l in f:
            if not l.strip() or l[0] == "#": continue
            s = l.split(); D[int(s[0])] = [float(s[1]), float(s[2]), float(s[3])]
    return D

def grupy_wierzcholkow():
    g = json.load(open(os.path.join(MPFB, "mesh_metadata/basemesh_vertex_groups.json")))
    wyn = {}
    for k, zakresy in g.items():
        idx = []
        for a, b in zakresy: idx.extend(range(a, b + 1))
        wyn[k] = np.array(idx, np.int64)
    return wyn

def rig_game_engine():
    return json.load(open(os.path.join(MPFB, "rigs/standard/rig.game_engine.json")))

def wagi_game_engine():
    return json.load(open(os.path.join(MPFB, "rigs/standard/weights.game_engine.json")))["weights"]

def pozycja_stawu(opis, V, grupy):
    """Położenie głowy/ogona kości wg strategii MPFB (CUBE = średnia wierzchołków sześcianu stawu, MEAN = średnia listy)."""
    if opis["strategy"] == "CUBE": return V[grupy[opis["cube_name"]]].mean(0)
    return V[np.array(opis["vertex_indices"])].mean(0)
