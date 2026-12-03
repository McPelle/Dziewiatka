#!/usr/bin/env python3
"""Dodatkowy etap „kibice+” (uzupełnia etap „kibice” generatora, nie zmienia go): karty ekip kibicowskich z publicznego
serwisu stadionowioprawcy.net (sekcja „Ekipy”, mapa strony WordPress) — tylko pola strukturalne karty: zgody, układy,
kosy, grupy (u = ultras, h = chuligani, fc = fankluby).

  python3 scripts/wojewodztwa/kibice_so.py --woj lodzkie            # pobierz karty ekip klubów województwa → dane/<woj>/kibice_so.json
  python3 scripts/wojewodztwa/kibice_so.py --woj lodzkie --scal     # dopisz do dane/<woj>/kibice.json (po etapie „kibice”)

Zasady (jak w danych ręcznych gry): nazwy grup trafiają WYŁĄCZNIE do flag/opisu trybun (GrupyKlubu), nigdy do incydentów;
z kart nie bierzemy opisów zdarzeń. Relacja zostaje tylko wtedy, gdy drugi klub istnieje w grze (zrzut gry albo
kluby województwa) — inaczej trafia do „pominiete” w pliku wyniku. Nic nie jest dopisywane bez źródła (URL karty).
"""
import argparse, html, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import DANE, katalog_woj, log, norm, pobierz, slug, wczytaj_json, zapisz_json

SO = "https://stadionowioprawcy.net"
REZ = re.compile(r"\s+(II|III|IV)(?=\s|$)")
# oczywiste literówki na kartach SO (para potwierdzona na karcie drugiej strony)
ALIAS = {"RKS Radomski": "RKS Radomsko"}


def ekipy(c):
    t = pobierz(f"{SO}/wp-sitemap-posts-ekipy-1.xml", c) or ""
    return re.findall(r"<loc>(https://stadionowioprawcy\.net/ekipy/[^<]+)</loc>", t)


def _lista(seg):
    seg = re.sub(r"<[^>]+>", ",", seg)
    return [html.unescape(x).strip() for x in seg.split(",") if html.unescape(x).strip()]


def karta(url, c):
    t = pobierz(url, c)
    if not t:
        return None
    m = re.search(r'<div class="single__ekipa__content[^"]*"(.*?)</div>', t, re.S)
    blok = t[t.find("Rok założenia"):] if "Rok założenia" in t else (m.group(1) if m else "")
    blok = blok[:4000]
    out = {"url": url}
    nz = re.search(r"<title>\s*(?:&raquo;|»)?\s*([^<|]+?)\s*(?:[|–-]\s*Stadionowi|</title>)", t)
    out["nazwa"] = html.unescape(nz.group(1)).strip(" »") if nz else ""
    for pole, wz in (("zgody", r"Zgody:(.*?)(?=<span class=\"far|<span class=\"fas|$)"), ("uklady", r"Układy:(.*?)(?=<span class=\"far|<span class=\"fas|$)"),
                     ("kosy", r"Kosy:(.*?)(?=<span class=\"far|<span class=\"fas|$)")):
        x = re.search(wz, blok, re.S)
        if x:
            seg = re.split(r"<br|</div>|-->", x.group(1))[0]
            seg = re.sub(r"\([^)]*\)", "", re.sub(r"<[^>]+>", ",", seg))
            out[pole] = _lista(seg)
    g = re.search(r"Grupy:\s*<span[^>]*>(.*?)</span>", blok, re.S)
    if g:
        out["grupy"] = [html.unescape(x).strip() for x in re.split(r",\s*(?![^()]*\))", re.sub(r"<[^>]+>", "", g.group(1))) if x.strip()]
    r = re.search(r"Rok założenia:\s*<span[^>]*>(\d{4})", blok)
    if r:
        out["rok"] = int(r.group(1))
    b = re.search(r"Barwy:\s*<span[^>]*>([^<]+)", blok)
    if b:
        out["barwy"] = html.unescape(b.group(1)).strip()
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--woj", required=True)
    ap.add_argument("--scal", action="store_true")
    a = ap.parse_args()
    d = katalog_woj(a.woj); c = os.path.join(d, "cache")
    kl = wczytaj_json(os.path.join(d, "kluby.json"))
    baza = sorted({REZ.sub("", k["nazwaZrodlo"]).strip() for k in kl.values()})
    if a.scal:
        so = wczytaj_json(os.path.join(d, "kibice_so.json"), {})
        kb = wczytaj_json(os.path.join(d, "kibice.json"), {"grupy": {}, "relacje": [], "derby": [], "afiliacje": {}, "zrodla": []})
        zr = wczytaj_json(os.path.join(DANE, "_zrzut_gry.json"), {}) or {}
        w_grze = {norm(n): n for n in (zr.get("kluby") or {})}
        w_grze.update({norm(n): n for n in baza})
        pom = []
        para = {tuple(sorted((r["a"], r["b"]))) for r in kb["relacje"]}
        from wspolne import GRA
        gk = open(os.path.join(GRA, "src/data/grupyKibicow.ts"), encoding="utf-8").read()
        maja = set(re.findall(r'\n "([^"]+)": \{', gk))  # kluby z danymi ręcznymi — mają pierwszeństwo, nie dublujemy
        for klub, v in so.items():
            if klub in maja:
                pom.append(f"{klub}: ma dane ręczne w grupyKibicow.ts — karta SO nieużyta"); continue
            g = kb["grupy"].setdefault(klub, {})
            for x in v.get("grupy", []):
                m = re.match(r"(.*?)\s*\((u|h|fc|f)\)\s*$", x)
                nazwa, typ = (m.group(1).strip(), m.group(2)) if m else (x.strip(), "")
                pole = {"u": "ultras", "h": "chuligani", "fc": "fanklub", "f": "fanklub"}.get(typ, "flagi")
                if nazwa and nazwa not in g.setdefault(pole, []):
                    g[pole].append(nazwa)
                if nazwa and nazwa not in g.setdefault("flagi", []):
                    g["flagi"].append(nazwa)
            for pole, typ in (("zgody", "zgoda"), ("uklady", "uklad"), ("kosy", "kosa")):
                for y in v.get(pole, []):
                    y2 = w_grze.get(norm(ALIAS.get(y, y)))
                    if not y2 or y2 == klub:
                        pom.append(f"{klub} — {y} ({typ}): klubu nie ma w grze"); continue
                    sek = "kosy" if typ == "kosa" else "zgody"
                    if y2 not in g.setdefault(sek, []):
                        g[sek].append(y2)
                    k2 = tuple(sorted((klub, y2)))
                    if k2 not in para:
                        para.add(k2)
                        kb["relacje"].append({"a": klub, "b": y2, "typ": typ, "nazwa": f"{ {'zgoda': 'Zgoda', 'uklad': 'Układ', 'kosa': 'Kosa'}[typ]} {klub} – {y2}"})
            kb["grupy"][klub] = {k: v2 for k, v2 in g.items() if v2}
        # symetria: druga strona relacji bez danych ręcznych dostaje wpis lustrzany (zgoda/układ ↔ zgoda, kosa ↔ kosa)
        for r in kb["relacje"]:
            for x, y in ((r["a"], r["b"]), (r["b"], r["a"])):
                if x in maja or x not in w_grze.values():
                    continue
                sek = "kosy" if r["typ"] == "kosa" else "zgody"
                lst = kb["grupy"].setdefault(x, {}).setdefault(sek, [])
                if y not in lst:
                    lst.append(y)
        kb["zrodla"] = [z for z in kb.get("zrodla", []) if not z.startswith("stadionowioprawcy")] + [f"stadionowioprawcy.net (karty ekip): {v['url']}" for v in so.values()]
        kb["pominiete"] = pom
        zapisz_json(os.path.join(d, "kibice.json"), kb)
        log(f"kibice+: scalono {len(so)} kart ekip; relacji razem {len(kb['relacje'])}; pominięte {len(pom)}")
        return
    adresy = ekipy(c)
    po_slugu = {u.rstrip("/").rsplit("/", 1)[-1]: u for u in adresy}
    wynik = {}
    for n in baza:
        u = po_slugu.get(slug(n))
        if not u:
            continue
        k = karta(u, c)
        if not k:
            continue
        if norm(k.get("nazwa", "")) and norm(k["nazwa"]) != norm(n):
            log(f"  ? {n}: karta „{k['nazwa']}” — pominięta (inna nazwa)"); continue
        wynik[n] = k
        log(f"  {n}: zgody {k.get('zgody', [])}, układy {k.get('uklady', [])}, kosy {k.get('kosy', [])}, grupy {len(k.get('grupy', []))}")
    zapisz_json(os.path.join(d, "kibice_so.json"), wynik)
    log(f"kibice+: {len(wynik)} kart ekip ({len(adresy)} ekip w serwisie)")


if __name__ == "__main__":
    main()
