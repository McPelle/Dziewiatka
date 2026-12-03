#!/usr/bin/env python3
"""Sędziowie z publicznych wpisów stron ZPN (WordPress REST, bez logowania) — dla kolegiów, które nie publikują list:
wyszukuje wpisy od 1.07.2025 ze słowami „sędzi/arbit/obsad” i wyciąga osoby wprost wskazane jako sędziowie
(„sędzia główny: Imię Nazwisko”, „Imię Nazwisko – sędzia asystent”, „sędziował Imię Nazwisko”, „arbitrem był …”).
Klasa — z kontekstu wpisu (III/IV liga, okręgówka, A, B; brak → IV liga, bo wpisy ZPN dotyczą głównie IV ligi i PP).
Wynik: surowe/wpisy_<KOD>_sedziowie.tsv (imię, nazwisko, rola, klasa, data wpisu, adres).
Uruchamiać: python3 -I sedziowie_z_wpisow.py <katalog_cache> <domena> <KOD> [<domena> <KOD> ...]"""
import html, json, os, re, sys, time, urllib.parse, urllib.request

UA = {"User-Agent": "Mozilla/5.0 (badanie danych do gry; dane publiczne)"}
TU = os.path.dirname(os.path.abspath(__file__)); SUR = os.path.join(TU, "surowe"); REPO = os.path.abspath(os.path.join(TU, "../../.."))
D = "A-ZŁŚŻŹĆŃÓĘĄ"; M = "a-ząćęłńóśźżü"
NAZW = rf"[{D}][{M}]+(?:-[{D}][{M}]+)?"

def imiona():
    s = set()
    for plik in ("src/data/nazwy.ts", "src/data/sedziowieKs.ts", "src/data/sedziowieZpnRealni.ts"):
        t = open(os.path.join(REPO, plik), encoding="utf-8").read()
        s |= set(re.findall(r'imie: "([^"]+)"', t))
        if plik.endswith("nazwy.ts"): s |= set(re.findall(rf'"([{D}][{M}]+)"', t.split("export const IMIONA")[1].split("];")[0]))
    return s

WZORCE = [
    rf"(?:sędzi(?:a|ą|ował[a]?|owali)(?: główn(?:y|ym))?|arbitr(?:em|a)?|prowadził[a]? (?:zawody|mecz|spotkanie))\s*(?:był[a]?\s*)?[:\-–]?\s*({NAZW})\s+({NAZW})",
    rf"({NAZW})\s+({NAZW})\s*(?:\([^)]*\)\s*)?[–\-:]\s*sędzi(?:a|ą)\s+(główn|asystent|techniczn)",
    rf"({NAZW})\s+({NAZW})\s*(?:\([^)]*\))?\s*,?\s*(?:jako\s+)?sędzi(?:a|ą)\s+(główn|asystent)",
]

def klasa(okno):
    o = okno.lower()
    for wz, k in ((r"iii lig", "3liga"), (r"\biv lig|4 lig", "4liga"), (r"v lig|5 lig", "4liga"), (r"okręgow|okregow", "okregowa"), (r"klas[aiy] a\b|a-klas|a klas", "A"), (r"klas[aiy] b\b|b-klas|b klas", "B")):
        if re.search(wz, o): return k
    return "4liga"

def main(cache, pary):
    im = imiona(); os.makedirs(cache, exist_ok=True)
    ks = open(os.path.join(REPO, "src/data/sedziowieKs.ts"), encoding="utf-8").read()
    centralni = {f"{i} {n}" for i, n in re.findall(r'imie: "([^"]+)", nazwisko: "([^"]+)"', ks)}
    for dom, kod in pary:
        wyn = {}
        for haslo in ("sędzi", "arbit", "obsad"):
            for strona in range(1, 30):
                plik = os.path.join(cache, re.sub(r"\W+", "_", f"{dom}_{haslo}_{strona}") + ".json")
                if os.path.exists(plik): t = open(plik, encoding="utf-8").read()
                else:
                    url = f"https://{dom}/?rest_route=/wp/v2/posts&search={urllib.parse.quote(haslo)}&per_page=100&page={strona}&after=2025-07-01T00:00:00&_fields=link,date,content,title"
                    try: t = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read().decode("utf-8", "replace")
                    except Exception: break
                    open(plik, "w", encoding="utf-8").write(t); time.sleep(0.6)
                try: d = json.loads(t)
                except Exception: break
                if not isinstance(d, list) or not d: break
                for x in d:
                    tekst = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", x["title"]["rendered"] + " . " + x["content"]["rendered"])))
                    for wz in WZORCE:
                        for m in re.finditer(wz, tekst):
                            imie, nazw = m.group(1), m.group(2)
                            if imie not in im or nazw in im or f"{imie} {nazw}" in centralni: continue
                            rola = "asystent" if (m.lastindex or 0) >= 3 and m.group(3).startswith("asyst") else "glowny"
                            okno = tekst[max(0, m.start() - 400): m.end() + 200]
                            if re.search(r"trener|zawodnik|piłkar[zk]|prezes", tekst[max(0, m.start() - 60): m.end() + 30].lower()): continue
                            k = f"{imie} {nazw}"
                            w = wyn.setdefault(k, {"rola": rola, "klasy": [], "data": x["date"][:10], "url": x["link"]})
                            w["klasy"].append(klasa(okno))
                            if rola == "glowny": w["rola"] = "glowny"
                            if x["date"][:10] > w["data"]: w["data"], w["url"] = x["date"][:10], x["link"]
                if len(d) < 100: break
        rang = ["3liga", "4liga", "okregowa", "A", "B"]
        with open(os.path.join(SUR, f"wpisy_{kod}_sedziowie.tsv"), "w", encoding="utf-8") as f:
            f.write(f"# {dom} — sędziowie wskazani we wpisach od 1.07.2025 (WordPress REST). imię\tnazwisko\trola\tklasa\tdata\tadres\n")
            for k, w in sorted(wyn.items()):
                kl = min(w["klasy"], key=rang.index)
                imie, nazw = k.split(" ", 1)
                f.write(f"{imie}\t{nazw}\t{w['rola']}\t{kl}\t{w['data']}\t{w['url']}\n")
        print(dom, kod, "osób:", len(wyn), flush=True)

if __name__ == "__main__":
    a = sys.argv[2:]
    main(sys.argv[1], list(zip(a[::2], a[1::2])))
