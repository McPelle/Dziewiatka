# Siatki modelu piłkarza (src/ui/three/modelPilkarza.ts, GLB w base64) → pliki .npz dla generatorów grafiki 4K.
# Użycie: python -I siatki_modelu.py <skora.npz> <stroj.npz>
# skora.npz: P, N, T, I (siatka „Skora”), PO, IO (gałki oczne) — skora_twarzy.py, ao_glowy.py; stroj.npz: <część>_P/_N/_T/_I/_J/_W — tkanina_symulacja.py,
# fald_rzezba.py, faldy_rzut.py, korki_pakuj.py (położenia, normalne, UV, trójkąty, kości i wagi części stroju, stóp i butów w pozie spoczynkowej).
import sys, os, re, base64, json, struct, numpy as np
TU = os.path.dirname(os.path.abspath(__file__)); s = open(os.path.join(TU, "..", "..", "src", "ui", "three", "modelPilkarza.ts"), encoding="utf8").read()
b = base64.b64decode(max(re.findall(r'"([A-Za-z0-9+/=]{1000,})"', s), key=len)); L = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + L]); B = b[20 + L + 8:]
TYP = {5120: ("i1", 1), 5121: ("u1", 1), 5122: ("<i2", 2), 5123: ("<u2", 2), 5125: ("<u4", 4), 5126: ("<f4", 4)}; ILE = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
def tab(i):
    a = j["accessors"][i]; v = j["bufferViews"][a["bufferView"]]; t, sz = TYP[a["componentType"]]; n = ILE[a["type"]]; od = v.get("byteOffset", 0) + a.get("byteOffset", 0); st = v.get("byteStride", 0) or n * sz
    x = np.frombuffer(B, t, a["count"] * n, od).reshape(a["count"], n) if st == n * sz else np.stack([np.frombuffer(B, t, n, od + k * st) for k in range(a["count"])])
    return x.astype(float) / {5120: 127, 5121: 255, 5122: 32767, 5123: 65535}[a["componentType"]] if a.get("normalized") else x.astype(float)
C = {}
for me in j["meshes"]:
    for p in me["primitives"]:
        n = j["materials"][p["material"]]["name"]
        if n not in C: a = p["attributes"]; C[n] = (tab(a["POSITION"]), tab(a["NORMAL"]), tab(a["TEXCOORD_0"]), tab(p["indices"]).reshape(-1, 3).astype(int), tab(a["JOINTS_0"]), tab(a["WEIGHTS_0"]))
P, N, T, I = C["Skora"][:4]; np.savez(sys.argv[1], P=P, N=N, T=T, I=I, PO=C["Oczy"][0], IO=C["Oczy"][3])
np.savez(sys.argv[2], **{f"{n}_{k}": v for n in ("Skora", "Koszulka", "Spodenki", "Getry", "Przedramie", "Dlonie", "Lajkry", "Stopy", "Skarpety", "Buty", "Spodnie") for k, v in zip("PNTIJW", C[n])}); print("części:", {n: len(v[0]) for n, v in C.items()})
