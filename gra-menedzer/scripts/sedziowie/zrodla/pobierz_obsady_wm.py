#!/usr/bin/env python3
"""Warmińsko-Mazurski ZPN — publiczne obsady sędziowskie (wmzpn.pl, pliki XLSX/PDF „Obsada Nr …”, runda jesienna 2025/26 —
najnowsze opublikowane; w 2026/27 KS WMZPN nie publikuje obsad). Obsady podają pełne imię i nazwisko oraz miejscowość.
Wynik: surowe/wmzpn_obsady_2025_26.tsv (imię, nazwisko, miejscowość, najwyższa klasa, mecze jako główny, jako asystent).
Uruchamiać: python3 -I pobierz_obsady_wm.py <katalog_cache>   (pdftotext do PDF)."""
import json, os, re, subprocess, sys, time, urllib.request, zipfile

UA = {"User-Agent": "Mozilla/5.0 (badanie danych do gry; dane publiczne)"}
CACHE = sys.argv[1] if len(sys.argv) > 1 else "/tmp/wm_cache"
TU = os.path.dirname(os.path.abspath(__file__)); SUR = os.path.join(TU, "surowe")
os.makedirs(CACHE, exist_ok=True)
OS = re.compile(r"([A-ZŁŚŻŹĆŃÓ][a-ząćęłńóśźż]+(?:-[A-ZŁŚŻŹĆŃÓ][a-ząćęłńóśźż]+)?) ([A-ZŁŚŻŹĆŃÓ][a-ząćęłńóśźż]+(?:-[A-ZŁŚŻŹĆŃÓ][a-ząćęłńóśźż]+)?) \(([^()]*)\)")
RANGA = ["4liga", "okregowa", "A", "B"]

def klasa(h):
    h = h.lower()
    if re.search(r"junior|trampkarz|młodzik|orlik|żak|skrzat|kobiet|futsal|ladies|dziewcz|u-?\d", h): return None
    if "iv liga" in h: return "4liga"
    if "okręgow" in h: return "okregowa"
    if re.search(r"klasa a\b", h): return "A"
    if re.search(r"klasa b\b", h): return "B"
    return None

def pliki():
    out = []
    for p in range(1, 6):
        try: d = json.loads(urllib.request.urlopen(urllib.request.Request(f"https://wmzpn.pl/?rest_route=/wp/v2/media&search=obsad&per_page=100&page={p}&after=2025-07-01T00:00:00", headers=UA), timeout=60).read())
        except Exception: break
        if not isinstance(d, list) or not d: break
        out += [x["source_url"] for x in d if re.search(r"Obsada-Nr", x["source_url"])]
        time.sleep(0.5)
    return sorted(set(out))

def main():
    dane = {}
    def dodaj(imie, nazw, miasto, kl, rola):
        w = dane.setdefault((imie, nazw), {"m": miasto, "kl": "B", "g": 0, "a": 0, "byl": False})
        if miasto and not w["m"]: w["m"] = miasto
        w[rola] += 1
        if rola == "g" and (not w["byl"] or RANGA.index(kl) < RANGA.index(w["kl"])): w["kl"], w["byl"] = kl, True
    for url in pliki():
        f = os.path.join(CACHE, os.path.basename(url))
        if not os.path.exists(f):
            open(f, "wb").write(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()); time.sleep(0.5)
        if f.endswith(".xlsx"):
            z = zipfile.ZipFile(f); ss = re.findall(r"<si>(.*?)</si>", z.read("xl/sharedStrings.xml").decode("utf-8"), re.S)
            ss = ["".join(re.findall(r"<t[^>]*>([^<]*)</t>", x)) for x in ss]
            for arkusz in [n for n in z.namelist() if n.startswith("xl/worksheets/sheet")]:
                x = z.read(arkusz).decode("utf-8")
                for wiersz in re.findall(r"<row[^>]*>(.*?)</row>", x, re.S):
                    kom = {}
                    for ref, typ, v in re.findall(r'<c r="([A-Z]+)\d+"([^>]*)>(?:<f>.*?</f>)?<v>([^<]*)</v>', wiersz):
                        kom[ref] = ss[int(v)] if 't="s"' in typ else v
                    kl = klasa(kom.get("B", ""))
                    if not kl: continue
                    osoby = [OS.match(v.strip()) for k, v in sorted(kom.items(), key=lambda kv: (len(kv[0]), kv[0])) if k > "G" or len(k) > 1]
                    osoby = [m for m in osoby if m]
                    for j, m in enumerate(osoby[:3]): dodaj(m.group(1), m.group(2), m.group(3), kl, "g" if j == 0 else "a")  # kolejność: główny, asystenci
        else:
            t = subprocess.run(["pdftotext", "-layout", f, "-"], capture_output=True, text=True).stdout
            kl = None
            for linia in t.splitlines():
                if re.search(r"^\s*\d{5} - ", linia): kl = klasa(linia); continue
                if kl:
                    for m in OS.finditer(linia): dodaj(m.group(1), m.group(2), m.group(3), kl, "a")  # w PDF rola nieczytelna z układu
    with open(os.path.join(SUR, "wmzpn_obsady_2025_26.tsv"), "w", encoding="utf-8") as f:
        f.write("# WMZPN — obsady sędziowskie, runda jesienna 2025/26 (wmzpn.pl). imię\tnazwisko\tmiejscowość\tklasa (najwyższa jako główny)\tmecze_g\tmecze_a\n")
        for (i, n), w in sorted(dane.items(), key=lambda x: (x[0][1], x[0][0])):
            f.write(f"{i}\t{n}\t{w['m']}\t{w['kl'] if w['byl'] else ''}\t{w['g']}\t{w['a']}\n")
    print("osób:", len(dane), "z rolą główną:", sum(1 for w in dane.values() if w["byl"]))

if __name__ == "__main__":
    main()
