"""Usuwanie NIEBIAŁEGO tła z herbów wklejonych jako prostokąt (zdjęcie/kolor/gradient za tarczą) — warianty do oceny wzrokowej.

Proces podstawowy gry (białe tło od krawędzi) to scripts/wojewodztwa/herby.wytnij; tu są narzędzia dla herbów, gdzie tło
nie jest białe. Każdy wynik trzeba obejrzeć (arkusz.py) — automaty potrafią zjeść fragment herbu.

API (PIL.Image RGBA na wejściu i wyjściu):
  zalewanie(im, tol=48)              — tło = piksele połączone z ramką obrazu, podobne kolorem do sąsiada (gradienty/szum)
  biel(im, prog=226)                 — tylko biel połączona z brzegiem (jak herby.wytnij), bez skalowania
  grabcut(im, margines=0.01, it=8)   — OpenCV GrabCut: ramka = tło, środek = „prawdopodobnie herb”
  ksztalt(im, rodzaj, ramka)         — maska geometryczna: "kolo"/"elipsa" (tarcze okrągłe) wpisana w ramkę (x0,y0,x1,y1) w ułamkach
  kolor(im, rgb, tol, mediana)    — tło w zadanym kolorze połączone z ramką (czarne narożniki, kropkowane tło)
  wielokat(im, punkty)               — maska ręczna z wielokąta (punkty w ułamkach szerokości/wysokości)
  wykoncz(im, maska, piorko=1.0)     — alfa z maski (wygładzona krawędź, usunięte drobne wyspy), kadr ciasny + 2% marginesu
"""
from __future__ import annotations

from collections import deque

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def _rgba(im):
    return im.convert("RGBA") if im.mode != "RGBA" else im


def zalewanie(im, tol=48):
    a = np.asarray(_rgba(im)).astype(np.int32)
    h, w = a.shape[:2]
    rgb = a[..., :3]
    tlo = a[..., 3] < 16
    dq = deque((y, x) for y in range(h) for x in (0, w - 1)) + deque((y, x) for x in range(w) for y in (0, h - 1))
    for y, x in list(dq):
        tlo[y, x] = True
    while dq:
        y, x = dq.popleft()
        c = rgb[y, x]
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not tlo[ny, nx] and np.abs(rgb[ny, nx] - c).sum() <= tol:
                tlo[ny, nx] = True; dq.append((ny, nx))
    return ~tlo


def biel(im, prog=226):
    a = np.asarray(_rgba(im)).astype(np.int32)
    jas = (a[..., :3] >= prog).all(-1) | (a[..., 3] < 16)
    h, w = jas.shape
    tlo = np.zeros_like(jas)
    dq = deque()
    for y in range(h):
        for x in (0, w - 1):
            if jas[y, x] and not tlo[y, x]: tlo[y, x] = True; dq.append((y, x))
    for x in range(w):
        for y in (0, h - 1):
            if jas[y, x] and not tlo[y, x]: tlo[y, x] = True; dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and jas[ny, nx] and not tlo[ny, nx]:
                tlo[ny, nx] = True; dq.append((ny, nx))
    return ~tlo


def kolor(im, rgb=(0, 0, 0), tol=60, mediana=0):
    """Tło = piksele połączone z ramką obrazu i bliskie zadanemu kolorowi (np. czarne narożniki, kropkowane tło po medianie)."""
    src = _rgba(im)
    if mediana:
        src = src.filter(ImageFilter.MedianFilter(mediana))
    a = np.asarray(src).astype(np.int32)
    blisko = (np.abs(a[..., :3] - np.array(rgb)).sum(-1) <= tol) | (a[..., 3] < 16)
    h, w = blisko.shape
    tlo = np.zeros_like(blisko)
    dq = deque()
    for y in range(h):
        for x in (0, w - 1):
            if blisko[y, x] and not tlo[y, x]: tlo[y, x] = True; dq.append((y, x))
    for x in range(w):
        for y in (0, h - 1):
            if blisko[y, x] and not tlo[y, x]: tlo[y, x] = True; dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and blisko[ny, nx] and not tlo[ny, nx]:
                tlo[ny, nx] = True; dq.append((ny, nx))
    return ~tlo


def grabcut(im, margines=0.01, it=8, ramka=None):
    import cv2
    a = np.asarray(_rgba(im).convert("RGB"))[..., ::-1].copy()
    h, w = a.shape[:2]
    if ramka:
        x0, y0, x1, y1 = ramka
        r = (int(x0 * w), int(y0 * h), max(2, int((x1 - x0) * w)), max(2, int((y1 - y0) * h)))
    else:
        m = max(1, int(margines * max(w, h)))
        r = (m, m, w - 2 * m, h - 2 * m)
    mask = np.zeros((h, w), np.uint8)
    bg, fg = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(a, mask, r, bg, fg, it, cv2.GC_INIT_WITH_RECT)
    return (mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)


def ksztalt(im, rodzaj="kolo", ramka=(0, 0, 1, 1)):
    w, h = im.size
    m = Image.new("L", (w, h), 0)
    x0, y0, x1, y1 = ramka
    ImageDraw.Draw(m).ellipse((x0 * w, y0 * h, x1 * w - 1, y1 * h - 1), fill=255)
    return np.asarray(m) > 127


def wielokat(im, punkty):
    w, h = im.size
    m = Image.new("L", (w, h), 0)
    ImageDraw.Draw(m).polygon([(x * w, y * h) for x, y in punkty], fill=255)
    return np.asarray(m) > 127


def _najwieksza(maska, prog=0.01):
    import cv2
    n, lab, st, _ = cv2.connectedComponentsWithStats(maska.astype(np.uint8), 8)
    if n <= 1:
        return maska
    duze = [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] >= prog * maska.sum()]
    return np.isin(lab, duze)


def wykoncz(im, maska, piorko=1.0, wypelnij=True, wyspy=0.01):
    import cv2
    im = _rgba(im)
    m = _najwieksza(maska, wyspy)
    if wypelnij:  # dziury całkowicie otoczone herbem wracają (tło nie wchodzi do środka tarczy)
        inv = (~m).astype(np.uint8)
        n, lab, st, _ = cv2.connectedComponentsWithStats(inv, 4)
        h, w = m.shape
        for i in range(1, n):
            x, y, ww, hh, _ = st[i]
            if x > 0 and y > 0 and x + ww < w and y + hh < h:
                m = m | (lab == i)
    al = Image.fromarray((m * 255).astype(np.uint8), "L")
    if piorko:
        al = al.filter(ImageFilter.GaussianBlur(piorko))
    a = np.asarray(im).copy()
    a[..., 3] = np.minimum(a[..., 3], np.asarray(al))
    out = Image.fromarray(a, "RGBA")
    if wypelnij:  # alfa źródła mogła mieć już wycięte białe pola w środku tarczy — wracają jako biel
        import os, sys
        sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../wojewodztwa"))
        from herby import bez_dziur
        out = bez_dziur(out)
    bb = out.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    if bb:
        out = out.crop(bb)
    mg = max(1, round(max(out.size) * 0.02))
    c = Image.new("RGBA", (out.width + 2 * mg, out.height + 2 * mg), (0, 0, 0, 0)); c.paste(out, (mg, mg))
    return c


def otoczka(maska):
    """Otoczka wypukła maski — dla wypukłych tarcz, w których element w kolorze tła styka się z ramką (np. czarny pas)."""
    import cv2
    m = _najwieksza(maska, 0.05).astype(np.uint8)
    pts = cv2.findNonZero(m)
    out = np.zeros_like(m)
    if pts is not None:
        cv2.fillConvexPoly(out, cv2.convexHull(pts), 1)
    return out.astype(bool)
