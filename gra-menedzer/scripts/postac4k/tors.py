# 2.3.0 UBIÓR (G123): goła skóra tułowia pod zdjętą koszulką. Potok postaci (generuj.py) liczy całe ciało, a skórę zakrytą strojem usuwa — tu bierzemy właśnie tę usuniętą część: ta sama siatka
# MakeHuman (CC0), skala, wagi kości, UV i morfy budowy ciała, więc tułów pasuje do szyi, rąk i sylwetki każdej osoby.
#   MPFB_DATA=<mpfb2>/src/mpfb/data python3 scripts/postac4k/tors.py src/ui/three/modelTorsu.ts [--sprawdz src/ui/three/modelPilkarza.ts]
import base64, json, re, struct, sys
import numpy as np
import mh
from generuj import MIEDNICA_Y, macro_cele, morfy_ciala, morfy_twarzy, normalne, podzial_cc, zloz

def main():
    V0, VT, F, FT, G = mh.wczytaj_obj(); n = len(V0); grupy = mh.grupy_wierzcholkow(); rig = mh.rig_game_engine(); wagi = mh.wagi_game_engine()
    Vm = zloz(V0, macro_cele()); V = Vm * 0.1; cialo = grupy["body"]; pod = V[cialo, 1].min(); s = MIEDNICA_Y / (mh.pozycja_stawu(rig["pelvis"]["head"], V, grupy)[1] - pod)
    Vg = (V - np.array([0, pod, 0])) * s; kosci = [b for b in wagi if b in rig]; W = np.zeros((n, len(kosci)))
    for k, b in enumerate(kosci):
        for v, w in wagi[b]: W[v, k] += w
    Wn = W / np.maximum(1e-9, W.sum(1, keepdims=True)); st0 = np.array([mh.pozycja_stawu(rig[b]["head"], Vm, grupy) for b in kosci]); M = {}
    for k, D in morfy_ciala(n, V0).items():
        if k in ("kobieta", "mlody"): continue  # kobiety zawsze zostają w warstwie sportowej (podKoszulka.ts)
        dJ = np.array([mh.pozycja_stawu(rig[b]["head"], Vm + D, grupy) for b in kosci]) - st0; M[k] = (D - Wn @ dJ) * 0.1 * s
    szy = np.isin(np.arange(n), cialo) & (Vg[:, 1] > 1.45) & (Vg[:, 1] < 1.68) & (np.abs(Vg[:, 0]) < 0.2)
    for k, D in morfy_twarzy(n).items():  # budowa szyi i podbródka — bez tego skóra szyi osoby przecinała tułów
        if np.abs(D[szy] * 0.1 * s).max() > 0.0009: M[k] = D * 0.1 * s
    J = {b: (mh.pozycja_stawu(rig[b]["head"], V, grupy) - np.array([0, pod, 0])) * s for b in kosci}
    # zakres: od bioder (pod spodenkami) do 4 cm nad dekoltem i 60% ramienia — zakładka pod skórą szyi i przedramienia
    w_ciele = np.zeros(n, bool); w_ciele[cialo] = True; ax = np.abs(Vg[:, 0]); L = np.array([J["upperarm_l"], J["lowerarm_l"]]); o = L[1] - L[0]; P = Vg.copy(); P[:, 0] = ax; t = ((P - L[0]) @ o) / (o @ o); bok = np.linalg.norm(P - L[0] - t[:, None] * o, axis=1)
    reka = (t > 0.02) & (bok < 0.12) & (ax > 0.2); dek = 1.587 + 0.042 * (1 - np.cos(np.arctan2(Vg[:, 0], Vg[:, 2] - 0.02))) / 2; ok = w_ciele & (Vg[:, 1] > 0.93) & (Vg[:, 1] < dek + 0.062) & (~reka | (t < 0.7)) & ((ax < 0.3) | reka)
    Q, QT = [], []
    for f, ft, g in zip(F, FT, G):
        if len(f) == 4 and all(ok[i] for i in f): Q.append(f); QT.append(ft)
    print("czworokąty:", len(Q), "zakres y", Vg[np.unique(Q), 1].min().round(3), Vg[np.unique(Q), 1].max().round(3))
    # podział Catmulla-Clarka (jak reszta ciała): gładkie mięśnie i brodawki, nie graniastosłup
    Q = np.array(Q); QT = np.array(QT); w = podzial(Q, n); X = w["X"]
    Vs = X(Vg); Ws = X(Wn); Ms = {k: X(D) for k, D in M.items()}
    # dół pleców nad pasem spodenek: bruzda pośladków wypełniona do obwiedni (jak powłoki strojów w generuj.py)
    sm = lambda a, b, v: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1)); tyl = Vs[:, 2] < 0.0; obw = tyl & (np.abs(Vs[:, 0]) > 0.035) & (np.abs(Vs[:, 0]) < 0.075); wz = (1 - sm(0.02, 0.05, np.abs(Vs[:, 0]))) * (1 - sm(1.12, 1.17, Vs[:, 1])) * tyl; ny = np.argsort(Vs[obw, 1]); yo, zo = Vs[obw, 1][ny], Vs[obw, 2][ny]; yb = np.arange(0.92, 1.22, 0.01); zb = np.array([np.mean(zo[np.abs(yo - y) < 0.015]) if (np.abs(yo - y) < 0.015).any() else np.nan for y in yb]); d = ~np.isnan(zb); Vs[:, 2] += wz * (np.interp(Vs[:, 1], yb[d], zb[d]) - 0.002 - Vs[:, 2])
    # narożniki UV: wierzchołek dzielony na szwie
    klucz, pos, uv, idx = {}, [], [], []
    UQ = uv_podzial(QT, VT)
    for q, u in zip(w["Q"], UQ):
        r = []
        for v, (a, b) in zip(q, u):
            k = (int(v), round(float(a), 5), round(float(b), 5))
            if k not in klucz: klucz[k] = len(pos); pos.append(int(v)); uv.append((a, b))
            r.append(klucz[k])
        idx += [r[0], r[1], r[2], r[0], r[2], r[3]]
    pos = np.array(pos); uv = np.array(uv); tri = np.concatenate([w["Q"][:, [0, 1, 2]], w["Q"][:, [0, 2, 3]]]); N = normalne(Vs, tri); N /= np.maximum(1e-12, np.linalg.norm(N, axis=1))[:, None]
    ile = len(pos); print("wierzchołki:", ile, "trójkąty:", len(idx) // 3)
    A = np.argsort(-Ws, axis=1)[:, :4]; w4 = np.take_along_axis(Ws, A, 1); w4 /= w4.sum(1, keepdims=True)
    uzyte = sorted(set(A[pos][w4[pos] > 0.002].tolist())); mapa = {k: i for i, k in enumerate(uzyte)}; ji = np.array([[mapa.get(int(k), 0) for k in r] for r in A[pos]], np.uint8); jw = np.where(w4[pos] > 0.002, w4[pos], 0); jw = np.round(jw / jw.sum(1, keepdims=True) * 255).astype(np.uint8)
    skl = {}; buf = b""
    def doloz(nazwa, a):
        nonlocal buf
        while len(buf) % 4: buf += b"\0"
        skl[nazwa] = [len(buf), int(a.size)]; buf += a.tobytes()
    doloz("poz", np.round(Vs[pos] * 1e4).astype(np.int16)); doloz("nor", np.round(N[pos] * 127).astype(np.int8)); doloz("uv", np.round(uv * 65535).astype(np.uint16)); doloz("j", ji); doloz("w", jw); doloz("idx", np.array(idx, np.uint16)); sk = {}
    for k, D in Ms.items():
        m = float(np.abs(D[pos]).max()) or 1e-6; sk[k] = round(m, 6); q = np.round(D[pos] / m * 127).astype(np.int8); niez = np.nonzero(np.abs(q).max(1))[0]  # morfy twarzy ruszają samą szyję — tylko niezerowe wiersze
        if len(niez) < 0.6 * ile: doloz("i_" + k, niez.astype(np.uint16)); q = q[niez]
        doloz("m_" + k, q); print("morf", k, round(m, 4), len(q))
    opis = {"ile": ile, "kosci": [kosci[k] for k in uzyte], "morfy": sk, "skl": skl}
    open(sys.argv[1], "w").write("// Skóra tułowia (scripts/postac4k/tors.py; MakeHuman/MPFB CC0 — docs/ATRYBUCJE_POSTAC4K.md). Plik generowany.\nexport const TORS_OPIS = " + json.dumps(opis, separators=(",", ":")) + ";\nexport const TORS_B64 = \"" + base64.b64encode(buf).decode() + "\";\n"); print("kB:", len(buf) // 1024)
    if "--sprawdz" in sys.argv:
        s0 = open(sys.argv[sys.argv.index("--sprawdz") + 1]).read(); b = base64.b64decode(re.search(r'PILKARZ_GLB = "([^"]+)"', s0).group(1)); nj = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + nj]); p0 = 20 + nj + 8
        def akc(i):
            a = j["accessors"][i]; bv = j["bufferViews"][a["bufferView"]]; T = {5126: np.float32, 5122: np.int16, 5123: np.uint16, 5120: np.int8, 5121: np.uint8}[a["componentType"]]; k = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[a["type"]]; o0 = p0 + bv.get("byteOffset", 0) + a.get("byteOffset", 0); st = bv.get("byteStride", 0) or k * np.dtype(T).itemsize
            r = np.array([np.frombuffer(b, T, k, o0 + i_ * st) for i_ in range(a["count"])]).astype(float); return r / {np.int16: 32767, np.uint16: 65535, np.int8: 127, np.uint8: 255}.get(T, 1) if a.get("normalized") else r
        for nd in j["nodes"]:
            if "mesh" not in nd: continue
            for pr in j["meshes"][nd["mesh"]]["primitives"]:
                nz = j["materials"][pr["material"]]["name"]
                if nz not in ("Skora", "Przedramie", "Koszulka"): continue
                R = akc(pr["attributes"]["POSITION"]) * np.array(nd.get("scale", [1, 1, 1])) + np.array(nd.get("translation", [0, 0, 0])); C = R[(R[:, 1] > 1.0) & (R[:, 1] < 1.62)][::7]
                if len(C): d = np.array([np.linalg.norm(Vs - c, axis=1).min() for c in C]); print("odległość", nz, len(C), "mediana mm", (np.median(d) * 1000).round(2), "maks", (d.max() * 1000).round(1))

def podzial(Q, nV):
    uz = np.unique(Q); m = np.full(nV, -1); m[uz] = np.arange(len(uz)); M, Qn = podzial_cc(m[Q], len(uz)); return {"X": lambda A: M @ A[uz], "Q": Qn}
def uv_podzial(QT, VT):
    out = []
    for q in QT:
        a = VT[q]; c = a.mean(0); e = [(a[i] + a[(i + 1) % 4]) / 2 for i in range(4)]
        for i in range(4): out.append([tuple(a[i]), tuple(e[i]), tuple(c), tuple(e[i - 1])])
    return out
if __name__ == "__main__": main()
