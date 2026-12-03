"""Parsowanie infoboksów piłkarzy z Wikipedii.

pl („Piłkarz infobox”): wiersze „! lata ! [[klub]] ! mecze ! gole”. „→ [[X]]” BEZ „(wyp.)” to zespół rezerw/filia
tego samego klubu (np. „→ [[Lech II Poznań]]”) — NIE wypożyczenie (tu wcześniejsza baza się myliła). „→ [[X]] (wyp.)” =
wypożyczenie. Kariera reprezentacyjna: „! lata ! {{reprezentacja|FIN|rodzaj=U-21|pn}} ! m ! g”.
en („Infobox football biography”): years1/clubs1/caps1/goals1; „→ [[X]] (loan)” = wypożyczenie;
nationalyears/nationalteam/nationalcaps/nationalgoals. Data aktualizacji: pl „data seniorzy”, en „club-update”.
"""
from __future__ import annotations

import re

MIESIACE = {"stycznia": 1, "lutego": 2, "marca": 3, "kwietnia": 4, "maja": 5, "czerwca": 6, "lipca": 7,
            "sierpnia": 8, "września": 9, "października": 10, "listopada": 11, "grudnia": 12}


def _bez_ref(t: str) -> str:
    t = re.sub(r"<ref[^>/]*/>", "", t)
    t = re.sub(r"<ref[^>]*>.*?</ref>", "", t, flags=re.S)
    return re.sub(r"<!--.*?-->", "", t, flags=re.S)


def _link(t: str) -> str:
    """[[A|B]] → A (cel linku — kanoniczna nazwa klubu), [[A]] → A; reszta bez znaczników."""
    m = re.search(r"\[\[([^\]|]+)(?:\|([^\]]+))?\]\]", t)
    if m:
        return m.group(1).strip()
    return re.sub(r"[\[\]'{}]", "", t).strip()


def _link_tekst(t: str) -> str:
    m = re.search(r"\[\[([^\]|]+)(?:\|([^\]]+))?\]\]", t)
    if m:
        return (m.group(2) or m.group(1)).strip()
    return re.sub(r"[\[\]'{}]", "", t).strip()


def _lata(t: str):
    t = t.replace("–", "-").replace("—", "-").replace("&ndash;", "-").strip()
    m = re.match(r"(\d{4})\s*(?:-\s*(\d{4})?)?", t)
    if not m:
        return None, None, False
    od = int(m.group(1))
    if "-" in t:
        return od, (int(m.group(2)) if m.group(2) else None), True
    return od, od, True


def _liczba(t: str):
    t = re.sub(r"[()\s]", "", t or "")
    return int(t) if t.isdigit() else None


def _data(t: str):
    m = re.search(r"(\d{1,2}) (\w+) (\d{4})", t or "")
    if m and m.group(2) in MIESIACE:
        return f"{int(m.group(3)):04d}-{MIESIACE[m.group(2)]:02d}-{int(m.group(1)):02d}"
    m = re.search(r"(\d{4})-(\d{2})-(\d{2})", t or "")
    return m.group(0) if m else None


def _pole(tx: str, nazwa: str) -> str:
    m = re.search(r"\|\s*%s\s*=(.*?)(?=\n\s*\|\s*[\w ąćęłńóśźż]+?\s*=|\n\}\})" % re.escape(nazwa), tx, re.S)
    return m.group(1) if m else ""


def pl(tx: str) -> dict | None:
    if not tx or "nfobox" not in tx:
        return None
    tx = _bez_ref(tx)
    wyn = {"kluby": [], "mlodziez": [], "kadry": [], "akt": _data(_pole(tx, "data seniorzy")), "akt_r": _data(_pole(tx, "data reprezentacja"))}
    for pole, cel in (("kariera seniorska", "kluby"), ("kariera juniorska", "mlodziez"), ("kariera reprezentacyjna", "kadry")):
        blok = _pole(tx, pole)
        for linia in blok.split("\n"):
            linia = linia.strip()
            if not linia.startswith("!"):
                continue
            c = [x.strip() for x in linia.strip("!").split("!")]
            if len(c) < 2:
                continue
            od, do, ok = _lata(c[0])
            kom = c[1]
            e = {"od": od, "do": do, "m": _liczba(c[2]) if len(c) > 2 else None, "g": _liczba(c[3]) if len(c) > 3 else None}
            if cel == "kadry":
                r = re.search(r"\{\{\s*reprezentacja\s*\|\s*([A-Z]{3})(?:\s*\|\s*rodzaj\s*=\s*([^|}]+))?", kom)
                if r:
                    e["kod"], e["rodzaj"] = r.group(1), (r.group(2) or "").strip()
                else:
                    e["tekst"] = _link_tekst(kom)
            else:
                e["klub"] = _link(kom)
                e["tekst"] = _link_tekst(kom)
                e["pod"] = kom.lstrip().startswith("→")          # zespół podrzędny albo wypożyczenie
                e["wyp"] = bool(re.search(r"\(wyp\.?\)|wypo", kom))
            if cel != "mlodziez" and od is None:
                continue
            wyn[cel].append(e)
    return wyn


def en(tx: str) -> dict | None:
    if not tx or "nfobox" not in tx:
        return None
    tx = _bez_ref(tx)
    wyn = {"kluby": [], "mlodziez": [], "kadry": [], "akt": None, "akt_r": None}
    m = re.search(r"\|\s*club-update\s*=\s*([^\n|]+)", tx)
    wyn["akt"] = _data(m.group(1)) if m else None

    def pole(n):
        m = re.search(r"\|\s*%s\s*=([^\n]*)" % re.escape(n), tx)
        return m.group(1).strip() if m else ""
    for i in range(1, 40):
        y, c = pole(f"years{i}"), pole(f"clubs{i}")
        if not c:
            continue
        od, do, ok = _lata(y)
        if od is None:
            continue
        wyn["kluby"].append({"od": od, "do": do, "klub": _link(c), "tekst": _link_tekst(c), "pod": c.startswith("→"),
                             "wyp": "loan" in c.lower(), "m": _liczba(pole(f"caps{i}")), "g": _liczba(pole(f"goals{i}"))})
    for i in range(1, 30):
        y, c = pole(f"nationalyears{i}"), pole(f"nationalteam{i}")
        if not c:
            continue
        od, do, ok = _lata(y)
        wyn["kadry"].append({"od": od, "do": do, "tekst": _link_tekst(c), "m": _liczba(pole(f"nationalcaps{i}")), "g": _liczba(pole(f"nationalgoals{i}"))})
    for i in range(1, 20):
        y, c = pole(f"youthyears{i}"), pole(f"youthclubs{i}")
        if c:
            od, do, ok = _lata(y)
            wyn["mlodziez"].append({"od": od, "do": do, "klub": _link(c), "tekst": _link_tekst(c)})
    return wyn
