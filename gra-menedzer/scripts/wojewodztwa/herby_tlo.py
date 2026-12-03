#!/usr/bin/env python3
"""Etap dodatkowy „herbytlo” — kontrola kanału alfa herbów i usuwanie JEDNOLITEGO kolorowego tła (nie tylko białego).

Etap `herby` (herby.wytnij) wycina tylko białe tło; herby z futbolowo.pl / regiowyniki.pl / bazy związku bywają
wklejone na kwadrat w kolorze (czarnym, czerwonym, granatowym…). Ten etap:
  1. wykrywa herby-„kwadraty” (≥3 narożniki nieprzezroczyste i ≥90% pikseli kryjących),
  2. jeśli obwódka obrazu źródłowego jest jednolita (≥85% pikseli obwódki w odległości < tol od mediany koloru) —
     wypełnia tło od krawędzi tym kolorem (tolerancja), ustawia alfa 0 i przepuszcza przez herby.wytnij (kadrowanie,
     premultiplikacja alfy, 256 px) — ten sam proces co dotąd,
  3. herby kwadratowe z natury (obwódka niejednolita: szachownica, pasy) zostawia bez zmian i wypisuje do kontroli.
Źródłem jest zawsze oryginalny plik z pamięci podręcznej (URL z herby.json), nie wynikowy PNG.

  python3 scripts/wojewodztwa/herby_tlo.py --woj wielkopolskie [--sucho]
"""
import argparse, io, os, sys
from collections import deque

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import GRA, katalog_woj, konfig, log, pobierz, wczytaj_json, zapisz_json
import herby as herbylib


def kwadrat(plik) -> bool:
    a = np.array(Image.open(plik).convert("RGBA"))[..., 3]
    h, w = a.shape
    m = max(1, round(min(h, w) * 0.03))
    rogi = [a[m:m + 3, m:m + 3].mean(), a[m:m + 3, -m - 3:-m].mean(), a[-m - 3:-m, m:m + 3].mean(), a[-m - 3:-m, -m - 3:-m].mean()]
    return sum(r > 200 for r in rogi) >= 3 and (a > 200).mean() > 0.9


def bez_tla(b: bytes, tol=48):
    im = Image.open(io.BytesIO(b)).convert("RGBA")
    a = np.array(im).astype(np.int32)
    h, w = a.shape[:2]
    r = max(2, round(min(h, w) * 0.012))  # cienka ramka obrazu (linia, artefakty JPEG) — pomijana przy ocenie tła
    obw = np.concatenate([a[r, r:w - r, :3], a[h - 1 - r, r:w - r, :3], a[r:h - r, r, :3], a[r:h - r, w - 1 - r, :3]])
    med = np.median(obw, axis=0)
    d = np.abs(obw - med).sum(-1)
    if (d < tol).mean() < 0.85:
        return None  # obwódka niejednolita — herb kwadratowy z natury
    blisko = np.abs(a[..., :3] - med).sum(-1) < tol
    blisko[:r, :] = blisko[-r:, :] = True; blisko[:, :r] = blisko[:, -r:] = True
    tlo = np.zeros((h, w), bool); dq = deque()
    for x in range(w):
        for y in (0, h - 1):
            if blisko[y, x] and not tlo[y, x]: tlo[y, x] = True; dq.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if blisko[y, x] and not tlo[y, x]: tlo[y, x] = True; dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and blisko[ny, nx] and not tlo[ny, nx]:
                tlo[ny, nx] = True; dq.append((ny, nx))
    if tlo.mean() < 0.04 or tlo.mean() > 0.85:
        return None
    a[..., 3] = np.where(tlo, 0, a[..., 3])
    buf = io.BytesIO(); Image.fromarray(a.astype(np.uint8), "RGBA").save(buf, "PNG")
    return herbylib.wytnij(buf.getvalue())


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--woj", required=True)
    ap.add_argument("--sucho", action="store_true")
    a = ap.parse_args()
    konfig(a.woj)
    d = katalog_woj(a.woj); c = os.path.join(d, "cache")
    hw = wczytaj_json(os.path.join(d, "herby.json"), {})
    popr, zostaw = [], []
    for fid, h in hw.items():
        plik = os.path.join(GRA, "assets/herby", f"{fid}.png")
        if h.get("status") != "nowy" or not os.path.exists(plik) or not kwadrat(plik):
            continue
        url = h.get("zrodlo") or ""
        b = pobierz(url, c, binarny=True) if url.startswith("http") else None
        if url.startswith("https://pl.wikipedia") or "pl.wikipedia:" in url:
            b = None
        im = bez_tla(b) if b else None
        if im is None:
            zostaw.append(fid); continue
        popr.append(fid)
        if not a.sucho:
            herbylib.zapisz(im, plik)
            h["tlo"] = "usunięte jednolite tło (herbytlo)"; h["kolory"] = herbylib.dominujace(im)
    if not a.sucho:
        zapisz_json(os.path.join(d, "herby.json"), hw)
    log(f"herby — tło: poprawione {len(popr)} {popr}; kwadratowe z natury / bez źródła (do kontroli): {zostaw}")


if __name__ == "__main__":
    main()
