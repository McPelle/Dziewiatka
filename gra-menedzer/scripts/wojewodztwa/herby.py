"""Herby klubów — ten sam proces co dla wcześniejszych województw: herb z tabeli regiowyniki.pl (flags/<id>.jpg),
usunięcie białego tła wypełnieniem od krawędzi (jak scripts/dane/wytnij-herby.py), ciasne kadrowanie, skalowanie
z premultiplikacją alfy do 256 px (jak w rundach „ostrych herbów”), zapis PNG do assets/herby/<id>.png.
Zaślepki (ten sam obraz u wielu drużyn, jednolite tło) są odrzucane."""
import hashlib, io, os
from collections import Counter, deque
import numpy as np
from PIL import Image


def jest_zaslepka(b: bytes, licznik: Counter) -> bool:
    h = hashlib.md5(b).hexdigest()
    if licznik[h] >= 3:
        return True
    try:
        im = np.asarray(Image.open(io.BytesIO(b)).convert("RGB")).astype(int)
    except Exception:
        return True
    return im.std() < 6  # jednolity kwadrat


def bez_dziur(im: Image.Image) -> Image.Image:
    """Białe pola WEWNĄTRZ herbu (pole tarczy, obwódka, tło napisu), które źródło miało już przezroczyste albo które
    wycięto razem z tłem, wracają jako biel; przezroczyste zostaje tylko tło połączone z krawędzią obrazu.
    Logika i progi: scripts/herby-dziury/napraw.py (strażnik: scripts/herby-dziury/tester.ts).
    Potem krawędź: jasna otoczka resztek tła zdjęta, schodkowa alfa wygładzona — scripts/herby-krawedzie/napraw.py
    (strażnik: scripts/herby-krawedzie/tester.ts)."""
    import importlib.util
    kat = os.path.dirname(os.path.abspath(__file__))
    sp = importlib.util.spec_from_file_location("herby_dziury_napraw", os.path.join(kat, "../herby-dziury/napraw.py"))
    m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
    sp2 = importlib.util.spec_from_file_location("herby_krawedzie_napraw", os.path.join(kat, "../herby-krawedzie/napraw.py"))
    k = importlib.util.module_from_spec(sp2); sp2.loader.exec_module(k)
    return k.bez_halo(m.bez_dziur(im))


def _premul_resize(im: Image.Image, size):
    a = np.array(im).astype(np.float64); al = a[..., 3:4] / 255
    pm = np.concatenate([a[..., :3] * al, a[..., 3:4]], -1)
    ch = [Image.fromarray(pm[..., i].astype(np.float32), "F").resize(size, Image.LANCZOS) for i in range(4)]
    r = np.stack([np.array(c) for c in ch], -1)
    alfa = np.clip(r[..., 3], 0, 255)
    rgb = np.where(alfa[..., None] > 0.5, r[..., :3] / np.maximum(alfa[..., None] / 255, 1e-6), 0)
    return Image.fromarray(np.clip(np.concatenate([np.clip(rgb, 0, 255), alfa[..., None]], -1) + 0.5, 0, 255).astype(np.uint8), "RGBA")


def wytnij(b: bytes, bok=256) -> Image.Image | None:
    im = Image.open(io.BytesIO(b)).convert("RGBA")
    a = np.array(im).astype(np.int32)
    h, w = a.shape[:2]
    jasne = (a[..., 0] >= 226) & (a[..., 1] >= 226) & (a[..., 2] >= 226)
    tlo = np.zeros((h, w), bool)
    dq = deque()
    for x in range(w):
        for y in (0, h - 1):
            if jasne[y, x] and not tlo[y, x]: tlo[y, x] = True; dq.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if jasne[y, x] and not tlo[y, x]: tlo[y, x] = True; dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and jasne[ny, nx] and not tlo[ny, nx]:
                tlo[ny, nx] = True; dq.append((ny, nx))
    a0 = a[..., 3].copy()
    a[..., 3] = np.where(tlo, 0, a0)  # zachowaj przezroczystość oryginału (PNG)
    # miękka krawędź: jasne piksele graniczące z tłem → półprzezroczyste wg jasności
    granica = np.zeros_like(tlo)
    granica[1:, :] |= tlo[:-1, :]; granica[:-1, :] |= tlo[1:, :]; granica[:, 1:] |= tlo[:, :-1]; granica[:, :-1] |= tlo[:, 1:]
    jas = a[..., :3].min(-1)
    miekkie = granica & ~tlo & (jas >= 200)
    a[..., 3] = np.where(miekkie, np.minimum(a0, np.clip((255 - jas) * 255 // 55, 60, 255)), a[..., 3])
    if (a[..., 3] > 3).sum() < 0.08 * h * w:
        return None  # prawie nic nie zostało — to nie herb
    # zalewanie od krawędzi nie dotyka dziur, które źródło miało już przezroczyste (biel wycięta wcześniej) — wracają jako biel
    a = np.array(bez_dziur(Image.fromarray(a.astype(np.uint8), "RGBA"))).astype(np.int32)
    ys, xs = np.where(a[..., 3] > 3)
    a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    out = Image.fromarray(a.astype(np.uint8), "RGBA")
    L = max(out.size)
    if L != bok:
        s = bok / L
        out = _premul_resize(out, (max(1, round(out.width * s)), max(1, round(out.height * s))))
    m = round(bok * 0.02)
    c = Image.new("RGBA", (out.width + 2 * m, out.height + 2 * m), (0, 0, 0, 0)); c.paste(out, (m, m))
    return c


def zapisz(im: Image.Image, plik: str):
    q = im.quantize(colors=256, method=Image.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
    q.save(plik, optimize=True)


def dominujace(im: Image.Image, n=2):
    """Dwa dominujące kolory herbu (bez przezroczystych i prawie białych/szarych obwódek) → ['#rrggbb', '#rrggbb']."""
    a = np.array(im.convert("RGBA")).reshape(-1, 4)
    a = a[a[:, 3] > 200][:, :3].astype(np.int32)  # int: bez przepełnienia uint8 przy porównaniu kolorów
    if len(a) < 50:
        return None
    q = (a // 32) * 32 + 16
    c = Counter(map(tuple, q))
    wyn = []
    for kol, _ in c.most_common(12):
        if any(sum(abs(kol[i] - w[i]) for i in range(3)) < 90 for w in wyn):
            continue
        wyn.append(kol)
        if len(wyn) == n:
            break
    if len(wyn) < 2:
        return None
    return ["#%02x%02x%02x" % tuple(int(x) for x in k) for k in wyn]
