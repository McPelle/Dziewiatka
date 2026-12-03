"""Pomocnicze parsowanie wikitekstu — skopiowane z scripts/kluby-europejskie/parsuj.py (szablony, czyszczenie, linki, sekcje)."""
import json, os, re, sys
import json, os, re, sys


def szablony_param(tx):
    """Podział treści szablonu na parametry (z uwzględnieniem zagnieżdżeń)."""
    czesci, gl, buf, i = [], 0, "", 0
    while i < len(tx):
        d = tx[i:i + 2]
        if d in ("{{", "[["):
            gl += 1; buf += d; i += 2; continue
        if d in ("}}", "]]"):
            gl -= 1; buf += d; i += 2; continue
        if tx[i] == "|" and gl == 0:
            czesci.append(buf); buf = ""; i += 1; continue
        buf += tx[i]; i += 1
    czesci.append(buf)
    par = {}
    for c in czesci[1:]:
        if "=" in c:
            k, v = c.split("=", 1)
            par[k.strip().lower()] = v.strip()
    return czesci[0].strip(), par


def znajdz_szablon(tx, nazwa_re, start=0):
    m = re.compile(r"\{\{\s*(" + nazwa_re + r")", re.I).search(tx, start)
    if not m:
        return None, -1
    i, gl = m.start(), 0
    while i < len(tx):
        if tx.startswith("{{", i):
            gl += 1; i += 2; continue
        if tx.startswith("}}", i):
            gl -= 1; i += 2
            if gl == 0:
                return tx[m.start() + 2:i - 2], i
            continue
        i += 1
    return None, -1


def czysc(s):
    if not s:
        return ""
    s = re.sub(r"<ref[^>]*/>", "", s)
    s = re.sub(r"<ref[^>]*>.*?</ref>", "", s, flags=re.S)
    s = re.sub(r"<!--.*?-->", "", s, flags=re.S)
    s = re.sub(r"<br\s*/?>", "; ", s)
    for _ in range(4):
        s = re.sub(r"\{\{\s*(?:ill|interlanguage link|illm)\s*\|([^{}|]*)(?:\|[^{}]*)?\}\}", r"\1", s, flags=re.I)
        s = re.sub(r"\{\{\s*(?:nowrap|lang|small|nobold|transl|lang-[a-z]+)\s*\|(?:[a-z-]+\|)?([^{}|]*)(?:\|[^{}]*)?\}\}", r"\1", s, flags=re.I)
        s = re.sub(r"\{\{\s*(?:start date and age|start date|birth date and age|birth date)\s*\|(?:df=\w+\|)?(?:mf=\w+\|)?(\d{4})[^{}]*\}\}", r"\1", s, flags=re.I)
        s = re.sub(r"\{\{[^{}]*\}\}", "", s)
    s = re.sub(r"\[\[(?:File|Image|Plik):[^\]]*\]\]", "", s, flags=re.I)
    s = re.sub(r"\[\[[^\]|]*\|([^\]]*)\]\]", r"\1", s)
    s = re.sub(r"\[\[([^\]]*)\]\]", r"\1", s)
    s = re.sub(r"\[https?://\S+\s([^\]]*)\]", r"\1", s)
    s = re.sub(r"<[^>]+>", "", s)
    s = re.sub(r"'''?", "", s)
    s = s.replace("&nbsp;", " ")
    return re.sub(r"\s+", " ", s).strip(" ;,")


def link(s):
    m = re.search(r"\[\[([^\]|#]+)(?:\|([^\]]*))?\]\]", s or "")
    return (m.group(1).strip(), (m.group(2) or m.group(1)).strip()) if m else (None, czysc(s))


def sekcje(tx):
    """[(poziom, tytuł, start, koniec)]"""
    ms = list(re.finditer(r"^(={2,5})\s*(.*?)\s*\1\s*$", tx, re.M))
    out = []
    for i, m in enumerate(ms):
        out.append((len(m.group(1)), czysc(m.group(2)), m.end(), ms[i + 1].start() if i + 1 < len(ms) else len(tx)))
    return out


ZLE = re.compile(r"loan|reserve|youth|academy|under|u-?\d\d|women|ladies|retired|former|notable|b team|ii\b|second team|development|records|captain|history|staff|kit|personnel|management|statistics|appearances|scorers|transfers", re.I)
DOBRE = re.compile(r"squad|first.team|current|players|roster", re.I)

def sztab(tx):
    """Sztab szkoleniowy z tabel w sekcjach typu „Technical staff / Club staff / Coaching staff”."""
    out = []
    for poz, tyt, a, b in sekcje(tx):
        if not re.search(r"staff|personnel|coaching|technical|management", tyt, re.I) or re.search(r"former|history|list|women|youth|academy|board|kit", tyt, re.I):
            continue
        fr = tx[a:b]
        wiersze = re.split(r"\n\|-.*", fr)
        for w in wiersze:
            kom = [c for c in re.split(r"\n[|!]|\|\||!!", "\n" + w) if c.strip()]
            kom = [c for c in kom if not re.match(r"\s*(class|style|scope|colspan|rowspan|align)=", c)]
            kom = [re.sub(r"^\s*(?:style|scope|align|colspan|rowspan)=[^|]*\|", "", c) for c in kom]
            if len(kom) < 2:
                continue
            rola, kto = czysc(kom[0]), kom[1]
            if len(kom) >= 3 and not ROLE.search(rola) and ROLE.search(czysc(kom[1])):
                rola, kto = czysc(kom[1]), kom[2]
            art, nazwa = link(kto)
            nazwa = czysc(kto)
            if ROLE.search(rola) and nazwa and len(nazwa) < 60 and not ROLE.search(nazwa) and not re.search(r"\d{4}", nazwa):
                out.append({"rola": rola, "nazwa": nazwa, "art": art})
        if out:
            break
    return out


