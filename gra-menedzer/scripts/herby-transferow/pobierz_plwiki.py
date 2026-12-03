"""Barwy klubów z infoboksu polskiej Wikipedii (CC BY-SA — tylko kody/nazwy kolorów, fakt; bez grafik).

Nazwy w bazie prawdziwych karier i w karierach zawodników klubów europejskich to w większości tytuły artykułów pl.wikipedii
(linki z tabel kariery) albo polskie etykiety Wikidanych — więc artykuł zwykle istnieje pod tą samą nazwą.
Z sekcji 0 artykułu ({{Klub piłkarski infobox}}, {{Klub sportowy infobox}} …) bierzemy:
  1) `barwy = {{colorbox|#FFFFFF}} {{colorbox|#006600}} biało-zielone` → kody z colorbox,
  2) słowne `barwy = biało-zielone` → słownik kolorów,
  3) zapas: `koszulka1` / `spodenki1` (komplet domowy).

  python3 -I scripts/herby-transferow/pobierz_plwiki.py braki.json   → scripts/herby-transferow/dane/plwiki.json (dopisuje)

Zasady: index.php?action=raw (zwykły odczyt źródła strony, jedno zapytanie naraz), uczciwy User-Agent, odstęp ≥ 1 s,
pamięć podręczna .dane/cache_plwiki (poza repo), przy 429/503 czekamy Retry-After, ale nie krócej niż 5, 10, 20… s; po 9 odmowach z rzędu kończymy.
"""
from __future__ import annotations

import gzip, hashlib, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

KAT = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(KAT, ".dane", "cache_plwiki")
WYJ = os.path.join(KAT, "dane", "plwiki.json")
UA = "DziewiatkaHerbyTransferow/1.0 (barwy klubow do gry hobbystycznej; zapytania z opoznieniem i pamiecia podreczna)"
ODSTEP = float(os.environ.get("ODSTEP", "1.5"))
_ost = [0.0]

SLOWNIK = [  # rdzeń przymiotnika → kolor (kolejność: dłuższe najpierw)
    ("ciemnoniebiesk", "#00308f"), ("jasnoniebiesk", "#6cabdd"), ("ciemnozielon", "#006400"), ("jasnozielon", "#7cc242"),
    ("granatow", "#14213d"), ("bordow", "#800020"), ("pomarańczow", "#ff7f00"), ("fioletow", "#6a0dad"), ("błękitn", "#4aa3df"),
    ("niebiesk", "#0057b8"), ("czerwon", "#e30613"), ("zielon", "#008a3e"), ("żółt", "#ffd700"), ("czarn", "#000000"),
    ("biał", "#ffffff"), ("srebrn", "#c0c0c0"), ("złot", "#d4af37"), ("szar", "#808080"), ("brązow", "#7b3f00"),
    ("różow", "#ff69b4"), ("amarantow", "#e52b50"), ("wiśniow", "#9b111e"), ("seledynow", "#8fd400"), ("purpurow", "#800080"),
    ("kremow", "#fffdd0"), ("turkusow", "#30d5c8"), ("karmazynow", "#dc143c"), ("lazurow", "#007fff"), ("oliwkow", "#808000"),
]


def log(*a):
    print(*a, file=sys.stderr, flush=True)


def pobierz(tytul: str) -> str:
    url = "https://pl.wikipedia.org/w/index.php?" + urllib.parse.urlencode({"title": tytul.replace(" ", "_"), "action": "raw", "section": "0"})
    plik = os.path.join(CACHE, hashlib.sha1(url.encode()).hexdigest() + ".gz")
    if os.path.exists(plik):
        with gzip.open(plik, "rb") as f:
            return f.read().decode()
    odmowy = 0
    while True:
        dt = time.time() - _ost[0]
        if dt < ODSTEP:
            time.sleep(ODSTEP - dt)
        _ost[0] = time.time()
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=40) as r:
                b = r.read().decode()
            if b.startswith("You are making too many"):
                raise urllib.error.HTTPError(url, 429, "limit", None, None)  # type: ignore[arg-type]
            break
        except urllib.error.HTTPError as e:
            if e.code == 404:
                b = ""; break
            if e.code in (429, 503):
                odmowy += 1
                if odmowy >= 9:
                    raise SystemExit("limit Wikipedii — przerwano (dane częściowe zapisane)")
                ra = e.headers.get("Retry-After", "") if getattr(e, "headers", None) else ""
                cz = max(int(ra) if str(ra).isdigit() else 0, 5 * 2 ** (odmowy - 1))  # wspólny adres IP — czekamy coraz dłużej
                log(f"[limit] {e.code} — czekam {min(cz, 300)} s ({odmowy}/9)"); time.sleep(min(cz, 300)); continue
            log(f"[błąd] {e.code} {tytul}"); return ""
        except Exception as e:  # noqa
            odmowy += 1; log(f"[błąd] {e}"); time.sleep(15)
            if odmowy >= 5:
                raise SystemExit("błędy sieci — przerwano")
    if b.lstrip().startswith("<!DOCTYPE") or b.lstrip().startswith("<html"):
        return ""  # strona błędu zamiast wikitekstu — nie zapisujemy w pamięci podręcznej
    os.makedirs(CACHE, exist_ok=True)
    with gzip.open(plik, "wb") as f:
        f.write(b.encode())
    return b


def tekst(tytul: str) -> tuple[str, str]:
    b = pobierz(tytul)
    m = re.match(r"\s*#(?:REDIRECT|PATRZ|PRZEKIERUJ)\s*\[\[([^\]|#]+)", b, re.I)
    if m:
        t2 = m.group(1).strip(); return t2, pobierz(t2)
    return tytul, b


def parametr(w: str, nazwa: str) -> str | None:
    m = re.search(r"\|\s*" + nazwa + r"\s*=([^\n]*)", w)
    return m.group(1).strip() if m else None


def barwy_z(w: str) -> tuple[list[str], str] | None:
    if not re.search(r"\{\{\s*(Klub piłkarski|Klub sportowy|Infobox klub|Klub futsalowy)[^|}]*infobox", w, re.I) and "infobox" not in w.lower():
        return None
    b = parametr(w, "barwy") or ""
    hexy = [("#" + h.lower()) for h in re.findall(r"\{\{\s*(?:colorbox|color box|kolor)\s*\|\s*#?([0-9A-Fa-f]{6})", b, re.I)]
    if hexy:
        return list(dict.fromkeys(hexy))[:3], "colorbox"
    slowa = re.sub(r"<[^>]+>|\[\[|\]\]|\{\{[^}]*\}\}", " ", b).lower()
    kol: list[tuple[int, str]] = []
    for rdzen, c in SLOWNIK:
        for m in re.finditer(rdzen, slowa):
            if not any(p <= m.start() < p + 14 for p, _ in kol):
                kol.append((m.start(), c))
    if kol:
        return list(dict.fromkeys(c for _, c in sorted(kol)))[:3], "slowa"
    k = parametr(w, "koszulka1") or parametr(w, "body1") or ""
    s = parametr(w, "spodenki1") or parametr(w, "shorts1") or ""
    mk = re.match(r"#?([0-9A-Fa-f]{6})\b", k)
    if mk:
        out = ["#" + mk.group(1).lower()]
        ms = re.match(r"#?([0-9A-Fa-f]{6})\b", s)
        if ms and ("#" + ms.group(1).lower()) != out[0]:
            out.append("#" + ms.group(1).lower())
        return out, "stroj"
    return None


def warianty(n: str) -> list[str]:
    w = [n]
    m = re.match(r"^(.*?)\s*\(([^()]+)\)$", n)
    if m:
        w += [f"{m.group(1)} {m.group(2)}", m.group(1)]
    return list(dict.fromkeys(x for x in w if x.strip()))


def main():
    nazwy = json.load(open(sys.argv[1]))
    wynik = json.load(open(WYJ)) if os.path.exists(WYJ) else {}
    do = [n for n in nazwy if n not in wynik]
    log(f"nazw {len(nazwy)}, do sprawdzenia {len(do)}")
    try:
        for i, n in enumerate(do):
            traf = None
            kolejka = warianty(n)
            while kolejka:
                t = kolejka.pop(0)
                tt, w = tekst(t)
                if not w:
                    continue
                r = None if re.search(r"\{\{\s*(disambig|ujednoznacznienie|strona ujednoznaczniająca)", w, re.I) else barwy_z(w)
                if not r and not t.endswith("(piłka nożna)"):
                    kolejka.insert(0, f"{t} (piłka nożna)")  # artykuł istnieje, ale to klub wielosekcyjny / ujednoznacznienie
                    continue
                if r:
                    traf = {"barwy": r[0], "zrodloBarw": "plwiki:" + r[1], "artykul": tt}
                    m = re.search(r"\|\s*(?:data założenia|rok założenia|założony)\s*=\s*[^\n]*?(1[89]\d\d|20[0-2]\d)", w)
                    if m:
                        traf["rok"] = int(m.group(1))
                    break
            wynik[n] = traf or {}
            if i % 50 == 49:
                json.dump(wynik, open(WYJ, "w"), ensure_ascii=False, indent=0, sort_keys=True)
                log(f"  {i + 1}/{len(do)} · z barwami {sum(1 for v in wynik.values() if v.get('barwy'))}")
    finally:
        json.dump(wynik, open(WYJ, "w"), ensure_ascii=False, indent=0, sort_keys=True)
    log(f"zapisano {WYJ}: {len(wynik)} nazw · z barwami {sum(1 for v in wynik.values() if v.get('barwy'))}")


if __name__ == "__main__":
    main()
