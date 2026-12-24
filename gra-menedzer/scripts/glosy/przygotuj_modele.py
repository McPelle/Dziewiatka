#!/usr/bin/env python3
# Przygotowanie głosów gry (uruchamiane RAZ przez dewelopera; wynik w gra-menedzer/glosy-modele/, kopiowany przez
# scripts/build-strona.mjs do folderu strony jako glosy/ — gra pobiera je z NASZEJ strony, nie z cudzych serwerów).
#
#  1. Pobiera z publicznego Hugging Face (rhasspy/piper-voices, przypięta rewizja) polskie modele Piper:
#     pl_PL-darkman-medium (męski) i pl_PL-gosia-medium (żeński) — licencje: repozytorium MIT, nagrania CC0
#     (Nabu Casa / OHF-Voice voice-datasets, crowdsourcing), modele bazowe do dostrajania: rdh nl_BE (CC0) oraz
#     hifi_tts_92 (Hi-Fi TTS, CC BY 4.0 — wymaga uznania autorstwa: ekran licencji gry).
#     Sesja 7 (23.12.2026): pl_PL-mc_speech-medium (męski, druga barwa dla komentatorów i spikerów) — w rewizji 97f2183
#     repozytorium model wytrenowano od nowa z bazy rdh (CC0; karta modelu), nagrania „The MC Speech Dataset” (czyzi0) są
#     w domenie publicznej (README autora: github.com/czyzi0/the-mc-speech-dataset). Wcześniejszą wersję (baza lessac) odrzucano.
#     Odrzucone (licencje): bass (bazą jest en_US-lessac — zbiór Blizzard 2013, tylko do badań),
#     mls_6892 (bazą jest en_US-ryan — RyanSpeech, licencja niekomercyjna).
#  2. Sprawdza SHA-256 oryginałów.
#  3. Kwantyzuje „tylko wagi”: int8 na kanał wyjściowy + DequantizeLinear (obliczenia nadal w float32) — 63 MB → 16,6 MB
#     na model; zrozumiałość sprawdzona rozpoznawaniem mowy (whisper): WER jak w oryginale.
#  4. Pakuje gzipem (gra rozpakowuje przez DecompressionStream) i kopiuje onnxruntime-web (MIT) z npm.
#  5. Zapisuje manifest.json (rozmiary, sumy SHA-256) i LICENCJE.txt.
# Użycie: python3 scripts/glosy/przygotuj_modele.py [katalog_cache]   (wymaga: pip install onnx numpy)
import gzip, hashlib, io, json, os, sys, tarfile, time, urllib.request
import numpy as np
import onnx
from onnx import helper, numpy_helper

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
WY = os.path.join(REPO, "glosy-modele")
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(REPO, ".cache-glosy")
UA = "Dziewiatka-gra/1.0 (przygotowanie modeli glosu; jednorazowe pobranie)"
HF_REW = "9642c3d66c983be64ac78d7c95eaa30aee17f638"
MODELE = {
    "darkman": {"sciezka": "pl/pl_PL/darkman/medium/pl_PL-darkman-medium", "sha256": "cf757ee307e3a7c23d5d8f69934deab51683d01c1c6be376d3e13146020f1530", "plec": "M"},
    "gosia": {"sciezka": "pl/pl_PL/gosia/medium/pl_PL-gosia-medium", "sha256": "d322ded1f1daffeab41bbacd43d6f62ac83a4a5d4d63a297aa39f345f506b358", "plec": "K"},
    "mc": {"sciezka": "pl/pl_PL/mc_speech/medium/pl_PL-mc_speech-medium", "sha256": "4c926111b26753c1b0804bebc239ab490e9d5a16d1b1f5b6aed291cd884e370a", "plec": "M", "rew": "97f2183611472245675bc257b5849a85ad0e853e"},
}
ORT_WERSJA = "1.31.1"
ORT_TGZ = f"https://registry.npmjs.org/onnxruntime-web/-/onnxruntime-web-{ORT_WERSJA}.tgz"
ORT_PLIKI = ["ort.wasm.bundle.min.mjs", "ort-wasm-simd-threaded.wasm"]


def pobierz(url, cel):
    if os.path.exists(cel): return cel
    os.makedirs(os.path.dirname(cel), exist_ok=True)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=300) as r, open(cel + ".tmp", "wb") as f:
        while True:
            b = r.read(1 << 20)
            if not b: break
            f.write(b)
    os.replace(cel + ".tmp", cel)
    time.sleep(1)  # uprzejmy odstęp między pobraniami
    return cel


def sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""): h.update(b)
    return h.hexdigest()


def kwantyzuj(src, dst):
    m = onnx.load(src)
    g = m.graph
    nowe_init, nowe_wezly, usun = [], [], []
    for init in list(g.initializer):
        w = numpy_helper.to_array(init)
        if w.dtype != np.float32 or w.size < 1024: continue
        n = init.name
        if w.ndim >= 2:
            mx = np.abs(w.reshape(w.shape[0], -1)).max(axis=1); mx[mx == 0] = 1e-8
            sc = (mx / 127).astype(np.float32)
            q = np.clip(np.round(w / sc.reshape([-1] + [1] * (w.ndim - 1))), -127, 127).astype(np.int8)
            nowe_init += [numpy_helper.from_array(q, n + "_q"), numpy_helper.from_array(sc, n + "_s"), numpy_helper.from_array(np.zeros(w.shape[0], np.int8), n + "_z")]
            nowe_wezly.append(helper.make_node("DequantizeLinear", [n + "_q", n + "_s", n + "_z"], [n], axis=0, name=n + "_dq"))
        else:
            sc = np.array((np.abs(w).max() or 1e-8) / 127, dtype=np.float32)
            q = np.clip(np.round(w / sc), -127, 127).astype(np.int8)
            nowe_init += [numpy_helper.from_array(q, n + "_q"), numpy_helper.from_array(sc, n + "_s")]
            nowe_wezly.append(helper.make_node("DequantizeLinear", [n + "_q", n + "_s"], [n], name=n + "_dq"))
        usun.append(init)
    for u in usun: g.initializer.remove(u)
    g.initializer.extend(nowe_init)
    for i, w in enumerate(nowe_wezly): g.node.insert(i, w)
    onnx.save(m, dst)


def zapisz_gz(src_bytes, dst):
    with open(dst, "wb") as f:
        f.write(gzip.compress(src_bytes, compresslevel=9, mtime=0))


def main():
    os.makedirs(os.path.join(WY, "ort"), exist_ok=True)
    manifest = {"wersja": 1, "modele": {}, "pliki": []}
    try: stary = json.load(open(os.path.join(WY, "manifest.json")))
    except Exception: stary = {"modele": {}}
    for nazwa, m in MODELE.items():
        # model już przygotowany (plik .gz i wpis w manifeście) — bez ponownego pobierania (PRZEBUDUJ=1 wymusza);
        # oszczędza serwery Hugging Face (limit 429) przy dopisywaniu kolejnego głosu
        if not os.environ.get("PRZEBUDUJ") and nazwa in stary.get("modele", {}) and os.path.exists(os.path.join(WY, f"{nazwa}.onnx.gz")):
            manifest["modele"][nazwa] = stary["modele"][nazwa]; continue
        base = f"https://huggingface.co/rhasspy/piper-voices/resolve/{m.get('rew', HF_REW)}/{m['sciezka']}"
        onx = pobierz(base + ".onnx", os.path.join(CACHE, nazwa + ".onnx"))
        js = pobierz(base + ".onnx.json", os.path.join(CACHE, nazwa + ".onnx.json"))
        if sha(onx) != m["sha256"]: sys.exit(f"Zła suma SHA-256: {onx}")
        q = os.path.join(CACHE, nazwa + ".int8.onnx")
        if not os.path.exists(q): kwantyzuj(onx, q)
        plik = f"{nazwa}.onnx.gz"
        zapisz_gz(open(q, "rb").read(), os.path.join(WY, plik))
        cfg = json.load(open(js))
        manifest["modele"][nazwa] = {"plik": plik, "sr": cfg["audio"]["sample_rate"], "plec": m["plec"], "inference": cfg["inference"]}
    tgz = pobierz(ORT_TGZ, os.path.join(CACHE, f"onnxruntime-web-{ORT_WERSJA}.tgz"))
    with tarfile.open(tgz) as t:
        for p in ORT_PLIKI:
            b = t.extractfile(f"package/dist/{p}").read()
            if p.endswith(".wasm"): zapisz_gz(b, os.path.join(WY, "ort", p + ".gz"))
            else: open(os.path.join(WY, "ort", p), "wb").write(b)
        assert '"license": "MIT"' in t.extractfile("package/package.json").read().decode()
        open(os.path.join(WY, "ort", "LICENSE"), "w").write(ORT_MIT)  # paczka npm nie zawiera pliku LICENSE — tekst MIT z repozytorium microsoft/onnxruntime
    for root, _, pliki in os.walk(WY):
        for p in sorted(pliki):
            if p in ("manifest.json",): continue
            pe = os.path.join(root, p); rel = os.path.relpath(pe, WY).replace(os.sep, "/")
            if rel.endswith((".gz", ".mjs")): manifest["pliki"].append({"nazwa": rel, "rozmiar": os.path.getsize(pe), "sha256": sha(pe)})
    manifest["rozmiar"] = sum(p["rozmiar"] for p in manifest["pliki"])
    manifest["ort"] = ORT_WERSJA
    json.dump(manifest, open(os.path.join(WY, "manifest.json"), "w"), ensure_ascii=False, indent=1)
    open(os.path.join(WY, "LICENCJE.txt"), "w").write(LICENCJE)
    print(json.dumps(manifest, ensure_ascii=False, indent=1))


ORT_MIT = """MIT License

Copyright (c) Microsoft Corporation

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
"""

LICENCJE = """Głosy gry „Dziewiątka” — licencje składników (pliki w tym folderze)

1. Modele głosu pl_PL-darkman-medium i pl_PL-gosia-medium (Piper, VITS)
   Źródło: https://huggingface.co/rhasspy/piper-voices (rewizja """ + HF_REW + """), licencja repozytorium: MIT.
   Nagrania: Nabu Casa / Open Home Foundation „voice-datasets” (https://github.com/OHF-Voice/voice-datasets) — CC0 1.0.
   Model bazowy darkman: rdh (nl_BE) — CC0. Model bazowy gosia: hifi_tts_92 (Hi-Fi TTS, czytała Cori Samuel) — CC BY 4.0,
   https://www.openslr.org/109/ — Bakhturina E., Lavrukhin V., Ginsburg B., Zhang Y., „Hi-Fi Multi-Speaker English TTS Dataset”, 2021.
   Zmiany: kwantyzacja wag do int8 (na kanał) i kompresja gzip; brak innych zmian.
2. Model głosu pl_PL-mc_speech-medium (Piper, VITS; w grze: „mc”, męski)
   Źródło: https://huggingface.co/rhasspy/piper-voices (rewizja 97f2183611472245675bc257b5849a85ad0e853e), licencja repozytorium: MIT.
   Nagrania: „The MC Speech Dataset” (czyzi0, https://github.com/czyzi0/the-mc-speech-dataset) — domena publiczna (teksty i nagrania).
   Model bazowy: rdh (nl_BE) — CC0 (karta modelu). Zmiany: kwantyzacja wag do int8 (na kanał) i kompresja gzip.
3. onnxruntime-web """ + ORT_WERSJA + """ — Microsoft Corporation, licencja MIT (plik ort/LICENSE).
4. Fonetyzacja, generator głosów i przetwarzanie dźwięku — kod gry (src/ui/glosy/), bez espeak-ng.
"""

if __name__ == "__main__":
    main()
