"""Herby obcych klubów: oryginał (SVG/PNG/JPG z Wikipedii/Commons) → PNG RGBA bez tła, 96 px, paleta — jak inne herby gry.

  python3 -I scripts/herby-obce/wytnij.py [--wszystkie]   → assets/herby/obce/<slug>.png + .dane/wyciete.json

Proces (narzędzia gry, bez nowych dróg):
  - SVG: render cairosvg do 512 px (wektor → ostre krawędzie), potem zmniejszenie z premultiplikacją alfy
    (scripts/wojewodztwa/herby.py: _premul_resize) — bez rozmycia i bez ciemnej obwódki;
  - obraz z przezroczystością: zostaje jak jest (kadr do kształtu);
  - białe tło: scripts/oryginaly/wytnij_tlo.py: biel (zalewanie bieli od krawędzi); tło jednolite w innym kolorze: kolor();
  - wynik sprawdzony tym samym testem co strażnik (scripts/herby-audyt-tla/audyt.py: ocena — BRAK_ALFY/PROSTOKAT/SZACHOWNICA
    = odrzucony; herb zostaje wtedy emblematem gry, lepiej niż herb na kwadracie).
"""
from __future__ import annotations

import gzip, hashlib, io, json, os, re, sys, unicodedata

import numpy as np
from PIL import Image

KAT = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.abspath(os.path.join(KAT, "../.."))
sys.path.insert(0, KAT)
sys.path.insert(0, os.path.join(GRA, "scripts/wojewodztwa"))
sys.path.insert(0, os.path.join(GRA, "scripts/oryginaly"))
sys.path.insert(0, os.path.join(GRA, "scripts/herby-audyt-tla"))
from siec import DANE, _klucz, wczytaj, zapisz  # noqa: E402
from herby import _premul_resize, bez_dziur, zapisz as zapisz_png  # noqa: E402
from wytnij_tlo import biel, kolor  # noqa: E402
from audyt import ocena  # noqa: E402

BOK = 96
WYJ = os.path.join(GRA, "assets/herby/obce")
Image.MAX_IMAGE_PIXELS = 60_000_000


def slug(s: str) -> str:
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    s = re.sub(r"\.(svg|png|jpe?g|gif|webp|tiff?)$", "", s)
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s[:60].strip("-") or hashlib.sha1(s.encode()).hexdigest()[:10]


def wczytaj_obraz(b: bytes, svg: bool) -> Image.Image | None:
    if svg:
        import cairosvg
        try:
            png = cairosvg.svg2png(bytestring=b, output_width=512)
            im = Image.open(io.BytesIO(png)).convert("RGBA")
            if max(im.size) > 1400:  # bardzo wysoki/wąski — render ponownie po dłuższym boku
                png = cairosvg.svg2png(bytestring=b, output_height=512)
                im = Image.open(io.BytesIO(png)).convert("RGBA")
            return im
        except Exception:
            import subprocess, tempfile
            with tempfile.TemporaryDirectory() as d:
                open(f"{d}/a.svg", "wb").write(b)
                r = subprocess.run(["inkscape", f"{d}/a.svg", "--export-type=png", f"--export-filename={d}/a.png", "-w", "512"], capture_output=True, timeout=120)
                if r.returncode or not os.path.exists(f"{d}/a.png"):
                    return None
                return Image.open(f"{d}/a.png").convert("RGBA")
    try:
        im = Image.open(io.BytesIO(b))
        im.seek(0)
        return im.convert("RGBA")
    except Exception:
        return None


def kadr(a: np.ndarray) -> np.ndarray | None:
    ys, xs = np.where(a[..., 3] > 8)
    if not len(ys):
        return None
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def bez_tla(im: Image.Image) -> tuple[Image.Image | None, str]:
    a = np.array(im).astype(np.uint8)
    o = ocena(a.astype(np.int32))
    if o["przezroczyste"] >= 0.005 and o["rogi"] < 3:
        return im, "alfa"
    # białe tło od krawędzi
    for nazwa, maska in (("biel", lambda: biel(im, 226)), ("biel2", lambda: biel(im, 200))):
        m = maska()
        if m.mean() > 0.08 and m.mean() < 0.995:
            b = a.copy(); b[..., 3] = np.where(m, b[..., 3], 0)
            if ocena(b.astype(np.int32))["rogi"] < 3:
                return Image.fromarray(b, "RGBA"), nazwa
    # jednolite tło w kolorze narożników
    k = max(2, min(a.shape[:2]) // 50)
    rogi = np.concatenate([a[:k, :k, :3].reshape(-1, 3), a[:k, -k:, :3].reshape(-1, 3), a[-k:, :k, :3].reshape(-1, 3), a[-k:, -k:, :3].reshape(-1, 3)]).astype(int)
    med = np.median(rogi, 0)
    if (np.abs(rogi - med).sum(-1) < 40).mean() > 0.9:
        m = kolor(im, tuple(int(x) for x in med), 50)
        if 0.08 < m.mean() < 0.995:
            b = a.copy(); b[..., 3] = np.where(m, b[..., 3], 0)
            if ocena(b.astype(np.int32))["rogi"] < 3:
                return Image.fromarray(b, "RGBA"), "kolor"
    return None, "tlo"


def przetworz(b: bytes, svg: bool) -> tuple[Image.Image | None, str]:
    im = wczytaj_obraz(b, svg)
    if im is None:
        return None, "nieczytelny"
    if min(im.size) < 24:
        return None, "za maly"
    im2, jak = bez_tla(im)
    if im2 is None:
        return None, jak
    im2 = bez_dziur(im2)  # białe pola wewnątrz herbu, przezroczyste w źródle albo wycięte z tłem — wracają jako biel
    a = kadr(np.array(im2))
    if a is None:
        return None, "pusty"
    out = Image.fromarray(a, "RGBA")
    L = max(out.size); s = (BOK - 4) / L
    if L != BOK - 4:
        out = _premul_resize(out, (max(1, round(out.width * s)), max(1, round(out.height * s))))
    c = Image.new("RGBA", (out.width + 4, out.height + 4), (0, 0, 0, 0)); c.paste(out, (2, 2))
    o = ocena(np.array(c).astype(np.int32))
    twarde = [w for w in ("BRAK_ALFY", "PROSTOKAT", "SZACHOWNICA") if w in str(o)]
    if twarde:
        return None, "+".join(twarde)
    if (np.array(c)[..., 3] > 128).mean() < 0.12:
        return None, "cienki"  # sam napis / ledwie widoczny kształt
    return c, jak


def main():
    L = wczytaj("logo.json"); I = wczytaj("pliki.json"); W = wczytaj("wyciete.json")
    wszystkie = "--wszystkie" in sys.argv
    os.makedirs(WYJ, exist_ok=True)
    zajete = {v["slug"]: k for k, v in W.items() if v.get("slug")}
    stat = {}
    for q, l in L.items():
        k = f"{l['wiki']}|{l['plik']}"
        v = I.get(k)
        if not v or not v.get("pobrany"):
            continue
        if k in W and not wszystkie and (not W[k].get("slug") or os.path.exists(os.path.join(WYJ, W[k]["slug"] + ".png"))):
            continue
        plik = _klucz(v["pobrany"])
        if not os.path.exists(plik):
            continue
        with gzip.open(plik, "rb") as f:
            b = f.read()
        if b == b"__404__":
            continue
        try:
            im, jak = przetworz(b, b"<svg" in b[:2000])
        except Exception as e:  # noqa
            im, jak = None, f"blad {type(e).__name__}"
        stat[jak if im is None else "ok:" + jak] = stat.get(jak if im is None else "ok:" + jak, 0) + 1
        if im is None:
            W[k] = {"slug": None, "powod": jak}; continue
        s = slug(l["plik"])
        if s in zajete and zajete[s] != k and zajete[s].split("|", 1)[1] != k.split("|", 1)[1]:  # ten sam plik z innej wiki = ten sam herb
            s = s[:50] + "-" + hashlib.sha1(k.encode()).hexdigest()[:6]
        zajete[s] = k
        zapisz_png(im, os.path.join(WYJ, s + ".png"))
        W[k] = {"slug": s, "jak": jak}
    zapisz("wyciete.json", W)
    print(stat)


if __name__ == "__main__":
    main()
