"""Ocena jakości i podobieństwa plików herbów (wspólny moduł — używany przez sprawdz.py i dostępny dla pipeline'u województw).

API (wszystko na PIL.Image albo ścieżce PNG):
  ocena(obraz_lub_sciezka) -> dict   — rozmiar, przezroczystość tła, biała obwódka, efektywna rozdzielczość, ostrość, uwagi
  odcisk(obraz_lub_sciezka) -> int   — 256-bitowy odcisk percepcyjny (dHash 16×16 na szarym tle, z kanałem alfa)
  podobne(a, b, prog=PROG_DUPLIKATU) -> bool — ten sam obraz (po skalowaniu/kompresji) wg odległości Hamminga odcisków
  slaby(ocena) -> list[str]          — powody, dla których herb odstaje od reszty gry (pusta lista = OK)

Progi ustawione na herbach już obecnych w grze (Ekstraklasa–III liga: przezroczyste PNG z czystymi krawędziami;
regionalne: wycięte `scripts/wojewodztwa/herby.wytnij` do 256 px). „Efektywna rozdzielczość” to najmniejszy bok,
z którego przeskalowanie w dół i z powrotem prawie nie zmienia obrazu — herb 100 px z regiowyniki powiększony do 256 px
ma efektywnie ~100 px (rozmyty), oryginał z Wikipedii/strony klubu — 192+ px.
"""
from __future__ import annotations

import numpy as np
from PIL import Image

PROG_DUPLIKATU = 22          # bity różnicy (z 256) — ten sam obraz po przeskalowaniu/kompresji/wycięciu tła
MIN_EFEKTYWNA = 160          # poniżej: źródło ~100 px (jak tabele regiowyniki) — rozmyty względem herbów z Wikipedii/stron klubów
MAX_BIALA_OBWODKA = 0.6      # o ile zewnętrzny pierścień (1 px) jest bielszy niż pierścień 4–5 px głębiej (cienka biała ramka po tle)
MIN_PRZEZROCZYSTE = 0.03     # herb bez żadnego przezroczystego tła = tło niewycięte


def _wczytaj(x) -> Image.Image:
    im = x if isinstance(x, Image.Image) else Image.open(x)
    return im.convert("RGBA")


def _kadr(im: Image.Image) -> Image.Image:
    bb = im.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
    return im.crop(bb) if bb else im


def _na_szarym(im: Image.Image, bok: int) -> np.ndarray:
    tlo = Image.new("RGBA", im.size, (128, 128, 128, 255))
    tlo.alpha_composite(im)
    w, h = im.size; s = bok / max(w, h)
    m = tlo.convert("RGB").resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)
    c = Image.new("RGB", (bok, bok), (128, 128, 128)); c.paste(m, ((bok - m.width) // 2, (bok - m.height) // 2))
    return np.asarray(c).astype(np.float32)


def odcisk(x) -> int:
    im = _kadr(_wczytaj(x))
    g = _na_szarym(im, 64).mean(-1)
    g = np.asarray(Image.fromarray(g.astype(np.uint8)).resize((17, 16), Image.LANCZOS)).astype(np.int16)
    bity = (g[:, 1:] > g[:, :-1]).flatten()
    return int("".join("1" if b else "0" for b in bity), 2)


def hamming(a: int, b: int) -> int:
    return bin(a ^ b).count("1")


def podobne(a, b, prog=PROG_DUPLIKATU) -> bool:
    ha = a if isinstance(a, int) else odcisk(a)
    hb = b if isinstance(b, int) else odcisk(b)
    return hamming(ha, hb) <= prog


def _efektywna(rgb: np.ndarray, maska: np.ndarray) -> int:
    """Najmniejszy bok, z którego obraz (256 px) da się odtworzyć prawie bez straty. Najpierw lekkie rozmycie
    (σ 0,6), żeby szum ditheringu palety (herby gry są zapisywane z paletą 256 kolorów) nie udawał szczegółów.
    Skalibrowane na herbach pipeline'u województw: regiowyniki (100 px) → 96–128, futbolowo/Wikipedia → 160–256."""
    from PIL import ImageFilter
    im = Image.fromarray(rgb.astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
    rgb = np.asarray(im).astype(np.float32)
    for s in (64, 80, 96, 112, 128, 160, 192, 224):
        r = np.asarray(im.resize((s, s), Image.LANCZOS).resize((256, 256), Image.LANCZOS)).astype(np.float32)
        if np.abs(r - rgb).mean() < 1.5:  # cały kwadrat (jak przy kalibracji)
            return s
    return 256


def ocena(x) -> dict:
    im0 = _wczytaj(x)
    a0 = np.asarray(im0)[..., 3]
    przezr = float((a0 < 16).mean())
    narozniki = [a0[0, 0], a0[0, -1], a0[-1, 0], a0[-1, -1]]
    im = _kadr(im0)
    w, h = im.size
    rgb = _na_szarym(im, 256)
    al = np.asarray(im.resize((round(w * 256 / max(w, h)) or 1, round(h * 256 / max(w, h)) or 1), Image.LANCZOS))[..., 3]
    maska = np.zeros((256, 256), bool)
    oy, ox = (256 - al.shape[0]) // 2, (256 - al.shape[1]) // 2
    maska[oy:oy + al.shape[0], ox:ox + al.shape[1]] = al > 128
    # biała obwódka PO TLE (cienka, 1–2 px): zewnętrzny pierścień kształtu prawie biały, a pierścień 4–5 px głębiej nie —
    # zaprojektowane białe obramowania herbów są grubsze i nie są liczone (skala 256 px)
    A = maska
    def eroduj(m, n):
        for _ in range(n):
            pr = np.pad(m, 1, constant_values=False)
            m = m & pr[:-2, 1:-1] & pr[2:, 1:-1] & pr[1:-1, :-2] & pr[1:-1, 2:]
        return m
    e1, e3, e5 = eroduj(A, 1), eroduj(A, 3), eroduj(A, 5)
    jas = rgb.min(-1)
    r1, r5 = A & ~e1, e3 & ~e5
    w1 = float((jas[r1] >= 215).mean()) if r1.any() else 0.0
    w5 = float((jas[r5] >= 215).mean()) if r5.any() else 0.0
    biala = max(0.0, w1 - w5)
    pelne = np.asarray(im)[..., :3][np.asarray(im)[..., 3] > 128]
    pusty = bool(len(pelne) == 0 or pelne.astype(np.float32).std() < 8)
    # ostrość: wariancja laplasjanu jasności w obrębie herbu (256 px)
    g = rgb.mean(-1)
    lap = (np.roll(g, 1, 0) + np.roll(g, -1, 0) + np.roll(g, 1, 1) + np.roll(g, -1, 1) - 4 * g)
    ostrosc = float(lap[maska].var()) if maska.any() else 0.0
    return {
        "szer": im0.width, "wys": im0.height, "bok": max(w, h),
        "przezroczyste": round(przezr, 3), "narozniki_przezroczyste": int(sum(1 for n in narozniki if n < 16)),
        "biala_obwodka": round(biala, 3), "efektywna": _efektywna(rgb, maska) if maska.any() else 0,
        "ostrosc": round(ostrosc, 1), "pusty": pusty,
    }


def slaby(o: dict) -> list[str]:
    p = []
    if o.get("pusty"):
        p.append("pusty/jednolity obraz")
    if o["przezroczyste"] < MIN_PRZEZROCZYSTE and o["narozniki_przezroczyste"] < 2:
        p.append("tło niewycięte")
    if o["biala_obwodka"] > MAX_BIALA_OBWODKA:
        p.append(f"biała obwódka? {round(100 * o['biala_obwodka'])}% (do obejrzenia — bywa elementem herbu)")
    if o["bok"] < 96:
        p.append(f"mały plik {o['bok']} px")
    if o["efektywna"] < MIN_EFEKTYWNA:
        p.append(f"niska rozdzielczość źródła (efektywnie ~{o['efektywna']} px)")
    return p
