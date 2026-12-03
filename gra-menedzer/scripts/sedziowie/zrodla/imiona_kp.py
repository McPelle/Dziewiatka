#!/usr/bin/env python3
"""Uzupełnienie imion sędziów K-PZPN (obsady podają same nazwiska) wyłącznie z publicznych źródeł z pełnym imieniem i nazwiskiem:
1) listy KS PZPN (src/data/sedziowieKs.ts — sędziowie z K-PZPN na szczeblu centralnym),
2) 90minut.pl — protokoły III ligi 2026/27 (surowe/90minut_iii_liga_2026_27.tsv; okręgi Bydgoszcz, Toruń, Włocławek),
3) wpisy kpzpn.pl (WordPress REST, wyszukiwanie „sędzi”, „kolegium”, „obsad”) — pary „Imię Nazwisko” dla nazwisk z obsad.
Nazwisko przyjmujemy tylko, gdy wszystkie źródła dają JEDNO imię (inaczej — niejednoznaczne, pomijane).
Wynik: surowe/kpzpn_sedziowie_2026_27.tsv.  Uruchamiać: python3 -I imiona_kp.py <katalog_cache>"""
import html, json, os, re, sys, time, urllib.request

UA = {"User-Agent": "Mozilla/5.0 (badanie danych do gry; dane publiczne)"}
CACHE = sys.argv[1] if len(sys.argv) > 1 else "/tmp/kp_cache"
TU = os.path.dirname(os.path.abspath(__file__)); SUR = os.path.join(TU, "surowe"); REPO = os.path.abspath(os.path.join(TU, "../../.."))
os.makedirs(CACHE, exist_ok=True)

def get(url, plik):
    p = os.path.join(CACHE, plik)
    if os.path.exists(p): return open(p, encoding="utf-8").read()
    t = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read().decode("utf-8", "replace")
    open(p, "w", encoding="utf-8").write(t); time.sleep(0.6); return t

obsady = {}
for l in open(os.path.join(SUR, "kpzpn_obsady_2026_27.tsv"), encoding="utf-8"):
    if l.startswith("#"): continue
    n, kl, g, a, okr = l.rstrip("\n").split("\t")
    obsady[n] = (kl, int(g), int(a), okr)

imiona = set()
for plik in ("src/data/nazwy.ts", "src/data/sedziowieKs.ts", "src/data/sedziowieZpnRealni.ts"):
    t = open(os.path.join(REPO, plik), encoding="utf-8").read()
    imiona |= set(re.findall(r'imie: "([A-ZŁŚŻŹĆŃÓ][a-ząćęłńóśźż]+)"', t))
    if plik.endswith("nazwy.ts"):
        blok = t.split("export const IMIONA")[1].split("];")[0]; imiona |= set(re.findall(r'"([A-ZŁŚŻŹĆŃÓ][a-ząćęłńóśźż]+)"', blok))

znal = {}  # nazwisko → {imię: [źródła]}
def dodaj(imie, nazw, zr):
    if nazw in obsady and imie in imiona: znal.setdefault(nazw, {}).setdefault(imie, set()).add(zr)

ks = open(os.path.join(REPO, "src/data/sedziowieKs.ts"), encoding="utf-8").read()
centralni = {f"{i} {n}" for i, n in re.findall(r'imie: "([^"]+)", nazwisko: "([^"]+)"', ks)}  # sędziowie KS PZPN — już w grze, nie dublujemy
for imie, nazw, zpn in re.findall(r'imie: "([^"]+)", nazwisko: "([^"]+)", zpn: "([^"]+)"', ks):
    if "Kujawsko" in zpn: dodaj(imie, nazw, "KS PZPN")
p90 = os.path.join(SUR, "90minut_iii_liga_2026_27.tsv")
if os.path.exists(p90):
    for l in open(p90, encoding="utf-8"):
        if l.startswith("#"): continue
        c = l.rstrip("\n").split("\t")
        if len(c) >= 3 and c[2] in ("Bydgoszcz", "Toruń", "Włocławek", "Inowrocław", "Grudziądz"):
            cz = c[1].split(" ")
            if len(cz) == 2: dodaj(cz[0], cz[1], "90minut III liga")
for haslo in ("sędzi", "kolegium", "obsad", "arbit"):
    for strona in range(1, 12):
        try:
            t = get(f"https://kpzpn.pl/?rest_route=/wp/v2/posts&search={urllib.parse.quote(haslo)}&per_page=100&page={strona}&_fields=link,content,title", f"kp_{haslo}_{strona}.json")
            d = json.loads(t)
        except Exception:
            break
        if not isinstance(d, list) or not d: break
        for x in d:
            tekst = html.unescape(re.sub(r"<[^>]+>", " ", x["content"]["rendered"] + " " + x["title"]["rendered"]))
            for m in re.finditer(r"\b([A-ZŁŚŻŹĆŃÓ][a-ząćęłńóśźż]+)\s+([A-ZŁŚŻŹĆŃÓĘĄ][a-ząćęłńóśźż]+(?:-[A-ZŁŚŻŹĆŃÓ][a-ząćęłńóśźż]+)?)\b", tekst):
                okno = tekst[max(0, m.start() - 140): m.end() + 140].lower()  # tylko w kontekście sędziowskim (nie zawodnik/trener)
                if re.search(r"sędzi|sedzi|arbit|asystent|obserwator|kolegium|gwizd", okno) and not re.search(r"trener|zawodnik|bramkarz|napastnik|obrońca|pomocnik|prezes|strzel", okno):
                    dodaj(m.group(1), m.group(2), "kpzpn.pl")
        if len(d) < 100: break

ok = niejedn = 0
with open(os.path.join(SUR, "kpzpn_sedziowie_2026_27.tsv"), "w", encoding="utf-8") as f:
    f.write("# K-PZPN 2026/27 — sędziowie z obsad (nazwisko) + imię potwierdzone w publicznym źródle. imię\tnazwisko\tklasa\tmecze_g\tmecze_a\tokręgi\tźródło imienia\n")
    for n, (kl, g, a, okr) in sorted(obsady.items()):
        im = znal.get(n, {})
        if len(im) == 1:
            imie, zr = next(iter(im.items()))
            if f"{imie} {n}" in centralni: continue
            ok += 1
            f.write(f"{imie}\t{n}\t{kl}\t{g}\t{a}\t{okr}\t{','.join(sorted(zr))}\n")
        elif len(im) > 1: niejedn += 1
print(f"nazwisk w obsadach: {len(obsady)}, z imieniem: {ok}, niejednoznacznych: {niejedn}")
