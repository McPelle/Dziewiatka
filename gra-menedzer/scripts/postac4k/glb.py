# Odczyt i zapis glTF binarnego (GLB) bez zależności poza numpy. Obsługa akcesorów rzadkich (sparse) — morfy starego modelu.
import json, struct
import numpy as np

TYP_N = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
KOMP = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8, 5122: np.int16, 5120: np.int8}
KOMP_ODW = {np.dtype(np.float32): 5126, np.dtype(np.uint16): 5123, np.dtype(np.uint32): 5125, np.dtype(np.uint8): 5121, np.dtype(np.int16): 5122, np.dtype(np.int8): 5120}

class Glb:
    def __init__(self, sciezka):
        b = open(sciezka, "rb").read()
        jl = struct.unpack("<I", b[12:16])[0]
        self.j = json.loads(b[20:20 + jl])
        o = 20 + jl
        bl = struct.unpack("<I", b[o:o + 4])[0]
        self.bin = b[o + 8:o + 8 + bl]

    def widok(self, i):
        bv = self.j["bufferViews"][i]; o = bv.get("byteOffset", 0)
        return self.bin[o:o + bv["byteLength"]], bv.get("byteStride")

    def akcesor(self, i):
        a = self.j["accessors"][i]; n = TYP_N[a["type"]]; dt = KOMP[a["componentType"]]
        if "bufferView" in a:
            dane, stride = self.widok(a["bufferView"]); o = a.get("byteOffset", 0)
            el = np.dtype(dt).itemsize * n
            if stride and stride != el:
                wyn = np.zeros((a["count"], n), dt)
                for k in range(a["count"]): wyn[k] = np.frombuffer(dane, dt, n, o + k * stride)
            else: wyn = np.frombuffer(dane, dt, a["count"] * n, o).reshape(a["count"], n).copy()
        else: wyn = np.zeros((a["count"], n), dt)
        if "sparse" in a:
            s = a["sparse"]; ic = s["indices"]; vc = s["values"]
            di, _ = self.widok(ic["bufferView"]); dv, _ = self.widok(vc["bufferView"])
            idx = np.frombuffer(di, KOMP[ic["componentType"]], s["count"], ic.get("byteOffset", 0)).astype(np.int64)
            val = np.frombuffer(dv, dt, s["count"] * n, vc.get("byteOffset", 0)).reshape(s["count"], n)
            wyn = wyn.astype(dt); wyn[idx] = val
        if a.get("normalized") and dt != np.float32:
            wyn = wyn.astype(np.float32) / float(np.iinfo(dt).max)
        return wyn

class Pisarz:
    """Buduje bufor binarny i listy bufferViews/accessors."""
    def __init__(self):
        self.czesci = []; self.dl = 0; self.widoki = []; self.akcesory = []

    def _dodaj_widok(self, dane: bytes, cel=None):
        while self.dl % 4: self.czesci.append(b"\0"); self.dl += 1
        w = {"buffer": 0, "byteOffset": self.dl, "byteLength": len(dane)}
        if cel: w["target"] = cel
        self.czesci.append(dane); self.dl += len(dane); self.widoki.append(w)
        return len(self.widoki) - 1

    def akcesor(self, tab, typ, cel=None, minmax=False, normalized=False):
        tab = np.ascontiguousarray(tab)
        n = TYP_N[typ]; cnt = tab.shape[0] if tab.ndim > 1 or n == 1 else tab.shape[0] // n
        el = tab.dtype.itemsize * n
        if cel == 34962 and el % 4:
            # atrybut wierzchołka: element wyrównany do 4 bajtów (glTF) — dopełnienie i byteStride
            st = (el + 3) // 4 * 4; buf = np.zeros((tab.shape[0], st), np.uint8)
            buf[:, :el] = np.frombuffer(tab.tobytes(), np.uint8).reshape(tab.shape[0], el)
            bv = self._dodaj_widok(buf.tobytes(), cel); self.widoki[bv]["byteStride"] = st
        else: bv = self._dodaj_widok(tab.tobytes(), cel)
        a = {"bufferView": bv, "componentType": KOMP_ODW[tab.dtype], "count": int(tab.shape[0]), "type": typ}
        if normalized: a["normalized"] = True
        if minmax:
            t2 = tab.reshape(tab.shape[0], -1)
            a["min"] = [float(x) for x in t2.min(0)]; a["max"] = [float(x) for x in t2.max(0)]
        self.akcesory.append(a); return len(self.akcesory) - 1

    def akcesor_rzadki(self, tab, typ="VEC3", kwant=True):
        """Morf: zapis rzadki (tylko niezerowe wiersze) — mały plik przy wielu celach twarzy. kwant: int16 znormalizowane
        (KHR_mesh_quantization; zakres ±1 m, krok 0,03 mm)."""
        tab = np.ascontiguousarray(tab, np.float32)
        nz = np.nonzero(np.abs(tab).max(1) > 2e-5)[0]
        a = {"componentType": 5126, "count": int(tab.shape[0]), "type": typ}
        if kwant:
            q = np.clip(np.round(tab * 32767), -32767, 32767).astype(np.int16)
            a["componentType"] = 5122; a["normalized"] = True
            a["min"] = [int(x) for x in q.min(0)]; a["max"] = [int(x) for x in q.max(0)]  # glTF: min/max w liczbach surowych
            tab = q
        else:
            a["min"] = [float(x) for x in tab.min(0)]; a["max"] = [float(x) for x in tab.max(0)]
        if len(nz):
            idt = np.uint16 if tab.shape[0] < 65536 else np.uint32
            a["sparse"] = {"count": int(len(nz)),
                           "indices": {"bufferView": self._dodaj_widok(nz.astype(idt).tobytes()), "componentType": KOMP_ODW[np.dtype(idt)]},
                           "values": {"bufferView": self._dodaj_widok(tab[nz].tobytes())}}
        self.akcesory.append(a); return len(self.akcesory) - 1

    def surowe(self, dane: bytes):
        return self._dodaj_widok(dane)

    def zapisz(self, j, sciezka):
        while self.dl % 4: self.czesci.append(b"\0"); self.dl += 1
        binarne = b"".join(self.czesci)
        j["buffers"] = [{"byteLength": len(binarne)}]; j["bufferViews"] = self.widoki; j["accessors"] = self.akcesory
        js = json.dumps(j, separators=(",", ":")).encode()
        while len(js) % 4: js += b" "
        calosc = 12 + 8 + len(js) + 8 + len(binarne)
        with open(sciezka, "wb") as f:
            f.write(struct.pack("<III", 0x46546C67, 2, calosc))
            f.write(struct.pack("<II", len(js), 0x4E4F534A)); f.write(js)
            f.write(struct.pack("<II", len(binarne), 0x004E4942)); f.write(binarne)
