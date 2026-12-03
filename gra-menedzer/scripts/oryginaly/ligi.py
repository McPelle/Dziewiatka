"""Oficjalne nazwy lig (z nazwą sponsora tytularnego) — kontrola wobec stron związków (ZPN), 16 województw.

Dla każdej ligi od IV ligi w dół: nazwa oficjalna w grze (src/data/nazwyLigOficjalne.ts, dla generatora — NAZWY_GEN /
konfig `nazwyOficjalne`), sponsor tytularny (słowa nazwy spoza słownika rozgrywek i nazw miejscowości), potwierdzenie
na stronie ZPN: publiczna wyszukiwarka serwisu (WordPress `?s=`) → artykuły z sezonu 2026/27, w których nazwa sponsora
występuje razem ze szczeblem rozgrywek. Strony za wyzwaniem anty-botowym (np. malopolskizpn.pl — Cloudflare) i
niedostępne z sieci (pilkaopolska.pl, slaskizpn.pl) — bez obchodzenia: status „źródło ZPN niedostępne”.
Kontrola formalna: nazwa oficjalna bez polskich znaków tam, gdzie nazwa miejscowości je ma („Nowy Sacz” → „Nowy Sącz”).

API: etap(dane, woj=None, napraw=False) -> dict; sponsor(oficjalna, wewnetrzna) -> str
--napraw: poprawki formalne (polskie znaki w nazwach miejscowości) w src/data/nazwyLigOficjalne.ts (10 województw).
"""
from __future__ import annotations

import html as _h, os, re, urllib.parse

import zrodla
from gra import DANE, GRA, WOJ_STARE, WOJ_PIPELINE, WOJ_DIR, norm
from wspolne import bez_ogonkow, html_tekst, wczytaj_json, zapisz_json

PLIK = os.path.join(GRA, "src/data/nazwyLigOficjalne.ts")
WYSZUKIWARKA = {  # publiczne wyszukiwarki serwisów ZPN (bez logowania)
    "dolnośląskie": "https://dzpn.pl/?s={q}", "lubuskie": "https://lubuskizpn.pl/?s={q}", "pomorskie": "https://pomorski-zpn.pl/?s={q}",
    "kujawsko-pomorskie": "https://kpzpn.pl/?s={q}", "warmińsko-mazurskie": "https://wmzpn.pl/?s={q}", "podlaskie": "https://podlaskizpn.org/?s={q}",
    "śląskie": "https://slzpn.pl/?s={q}", "zachodniopomorskie": "https://zzpn.pl/szukaj?q={q}",
}
NIEDOSTEPNE = {"małopolskie": "malopolskizpn.pl — wyzwanie anty-botowe (Cloudflare), nie obchodzimy",
               "opolskie": "pilkaopolska.pl — brak odpowiedzi z sieci generatora"}
OGOLNE = set("""iv v liga ligi klasa klasy a b c okregowa okregowe okregowych grupa gr i ii iii vi vii viii ix x xi xii xiii 1 2 3 4 5 6 7 8 9 10 11 12 13
 zachod wschod polnoc poludnie pilka nozna seniorow zpn k pzpn ozpn dzpn lzpn zzpn wmzpn pzpn slaska slaskiej malopolska opolska lubuska pomorska
 dolnoslaska podlaska kujawsko pomorska warminsko mazurska zachodniopomorska wlkp wielkopolska lodzka lubelska mazowiecka podkarpacka swietokrzyska
 podokreg podokregu regionalna regionalnej okreg okregu w i oraz""".split())


def sponsor(oficjalna: str, wewnetrzna: str) -> str:
    miejsca = set(norm(re.sub(r"[()—–-]", " ", wewnetrzna)).split())
    sl = [w for w in re.findall(r"[\wąćęłńóśźżĄĆĘŁŃÓŚŹŻ.&-]+", oficjalna)
          if norm(w) and norm(w) not in OGOLNE and norm(w) not in miejsca and not re.fullmatch(r"\d+\.?", w)]
    sl = [w for w in sl if norm(w) not in {"a-klasa", "b-klasa", "c-klasa", "a klasa", "b klasa"}]
    return " ".join(sl).strip(" .\"„”")


def _szczebel(n):
    s = norm(n)
    if re.search(r"\biv\b|\b4 liga|\bi liga slaska", s): return ["iv lig", "4 lig", "4. lig", "i liga slaska"]
    if re.search(r"\bv\b liga|\b5 liga|ii liga slaska", s): return ["v lig", "5 lig", "ii liga slaska"]
    if "okregow" in s or "iii liga slaska" in s: return ["okregow", "iii liga slaska"]
    if re.search(r"\b(klasa a|a klasa|a-klas)\b", n.lower()) or "klasa a" in s or "a klasa" in s: return ["klasa a", "a klasa", "a klasy", "klasy a"]
    if "klasa b" in s or "b klasa" in s: return ["klasa b", "b klasa", "b klasy", "klasy b"]
    if "klasa c" in s or "c klasa" in s: return ["klasa c", "c klasa", "c klasy", "klasy c"]
    return []


def potwierdz(woj, sp, oficjalna):
    """Szuka sponsora na stronie ZPN; zwraca (url, fragment) gdy sponsor i szczebel występują razem w tekście."""
    if woj not in WYSZUKIWARKA or not sp:
        return None
    q = sp.split()[0] if len(sp.split()[0]) >= 4 else sp
    url = WYSZUKIWARKA[woj].format(q=urllib.parse.quote(q))
    t = zrodla.pobierz(url)
    if not t:
        return None
    host = urllib.parse.urlparse(url).netloc
    linki = list(dict.fromkeys(re.findall(rf'href="(https?://{re.escape(host)}/(?:20(?:2[5-7])/[^"#?]+|[^"#?]*aktualnosc[^"#?]+))"', t)))[:4]
    szcz = _szczebel(oficjalna)
    ns = norm(sp)
    for u in [None] + linki:
        tx = t if u is None else (zrodla.pobierz(u) or "")
        tekst = norm(_h.unescape(html_tekst(tx)))
        if ns and ns in tekst and (not szcz or any(norm(x) in tekst for x in szcz)):
            i = tekst.find(ns)
            return (u or url, tekst[max(0, i - 80): i + 120])
    return None


def ligi_pipeline(woj):
    """Ligi województwa z generatora (model.json) + nazwy oficjalne z konfiguracji (nazwyOficjalne) — tylko do raportu."""
    slug = WOJ_PIPELINE[woj]
    m = wczytaj_json(os.path.join(WOJ_DIR, "dane", slug, "model.json"), {}) or {}
    st = wczytaj_json(os.path.join(WOJ_DIR, "dane", slug, "struktura.json"), {}) or {}
    kf = wczytaj_json(os.path.join(WOJ_DIR, "konfig", slug + ".json"), {}) or {}
    no = kf.get("nazwyOficjalne") or {}
    out = []
    zr = m.get("ligi") or {f"{l.get('katalog')}/{l.get('grupa')}": l for l in (st.get("ligi") or [])}
    for klucz, l in zr.items():
        kat = l.get("kat")
        if kat in ("PP", None):
            continue
        of = no.get(klucz) or no.get(kat)
        if of and "{et}" in of:
            of = of.replace("{et}", l.get("et") or "")
        out.append({"woj": woj, "nazwa": l.get("nazwa") or klucz, "oficjalna": of, "poziom": {"IV": 5, "V": 6, "OKR": 7, "A": 8, "B": 9, "C": 10}.get(kat, 0)})
    return out


def etap(dane, woj=None, napraw=False, log=print):
    wynik = {"ligi": [], "poprawki": []}
    ligi = [l for l in dane["ligi"] if not woj or l["woj"] == woj]
    wpiete = {l["woj"] for l in dane["ligi"]}
    for w in WOJ_PIPELINE:
        if w not in wpiete and (not woj or woj == w):
            ligi += ligi_pipeline(w)
    cache = wczytaj_json(os.path.join(DANE, "ligi_potwierdzenia.json"), {}) or {}
    for l in ligi:
        of = l.get("oficjalna")
        r = {"woj": l["woj"], "poziom": l["poziom"], "nazwa": l["nazwa"], "oficjalna": of}
        if not of:
            r["status"] = "brak nazwy oficjalnej"
        else:
            sp = sponsor(of, l["nazwa"])
            r["sponsor"] = sp or None
            # polskie znaki: słowo nazwy oficjalnej = słowo nazwy wewnętrznej bez ogonków, ale bez nich
            wew = {bez_ogonkow(x).lower(): x for x in re.findall(r"[\wąćęłńóśźżĄĆĘŁŃÓŚŹŻ]+", l["nazwa"]) if bez_ogonkow(x) != x}
            zle = [(x, wew[x.lower()]) for x in re.findall(r"[\w]+", of) if x.lower() in wew and x != wew[x.lower()] and bez_ogonkow(x) == x]
            if zle:
                r["bladZnakow"] = zle
            if l["woj"] in NIEDOSTEPNE:
                r["status"], r["zrodlo"] = "źródło ZPN niedostępne", NIEDOSTEPNE[l["woj"]]
            elif l["woj"] not in WOJ_STARE:
                r["status"] = "z konfiguracji generatora (źródło w konfig/<woj>.json)"
            elif not sp:
                r["status"] = "bez sponsora tytularnego (wg danych gry)"
            else:
                k = f"{l['woj']}|{norm(sp)}|{'/'.join(_szczebel(of))}"
                if k not in cache:
                    p = potwierdz(l["woj"], sp, of)
                    cache[k] = {"url": p[0], "fragment": p[1]} if p else {}
                    zapisz_json(os.path.join(DANE, "ligi_potwierdzenia.json"), cache)
                if cache[k]:
                    r["status"], r["zrodlo"], r["fragment"] = "potwierdzona (ZPN)", cache[k]["url"], cache[k]["fragment"]
                else:
                    r["status"] = "sponsor niepotwierdzony na stronie ZPN"
        wynik["ligi"].append(r)
    if napraw:
        t = open(PLIK, encoding="utf-8").read()
        for r in wynik["ligi"]:
            if r["woj"] not in WOJ_STARE or not r.get("bladZnakow"):
                continue
            nowa = r["oficjalna"]
            for zle, dobre in r["bladZnakow"]:
                nowa = re.sub(rf"\b{re.escape(zle)}\b", dobre, nowa)
            stara_l = f'"{r["nazwa"]}": "{r["oficjalna"]}"'.replace('"', '"')
            esc = lambda s: s.replace('"', '\\"')
            stara_l = f'"{esc(r["nazwa"])}": "{esc(r["oficjalna"])}"'
            if stara_l in t:
                t = t.replace(stara_l, f'"{esc(r["nazwa"])}": "{esc(nowa)}"')
                wynik["poprawki"].append({"liga": r["nazwa"], "bylo": r["oficjalna"], "jest": nowa, "powod": "polskie znaki w nazwie miejscowości (jak w nazwie podokręgu)"})
                r["oficjalna"] = nowa
        if wynik["poprawki"]:
            open(PLIK, "w", encoding="utf-8").write(t)
        log(f"ligi: {len(wynik['poprawki'])} poprawek formalnych w nazwyLigOficjalne.ts")
    from collections import Counter
    log("ligi: " + ", ".join(f"{k}: {v}" for k, v in Counter(r["status"] for r in wynik["ligi"]).most_common()))
    return wynik
