#!/usr/bin/env python3
# Pomorski ZPN — brak publicznej imiennej listy sędziów 2026/27. Źródła:
#  • komunikaty obsad sędziów (PDF, strona /obsady-sędziowskie/ pomorski-zpn.pl) — runda jesienna 2026: same NAZWISKA
#    (przy imiennikach z inicjałem, np. „Cyrson A.”), kolumny „Sędzia główny / asystent 1 / asystent 2”;
#  • „Przyznane licencje sędziów na sezon 2022-23” (PDF w dziale Sędziowie) — imię, nazwisko, miejscowość.
# Imię przypisujemy tylko, gdy nazwisko (i inicjał, jeśli podany) wskazuje JEDNĄ osobę z listy licencji.
# Wynik: surowe/pomorski_sedziowie_2026_27.tsv. Uczciwy UA, cache, odstęp 1 s.
# Użycie: python3 -I pobierz_obsady_pom.py <katalog_cache>
import html, os, re, subprocess, sys, time, urllib.request, urllib.parse

UA = {"User-Agent": "Dziewiatka-gra/1.0 (zbieranie publicznych obsad sedziowskich; niekomercyjnie)"}
CACHE = sys.argv[1] if len(sys.argv) > 1 else "/tmp/pom_cache"
SUR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "surowe")
os.makedirs(CACHE, exist_ok=True)
STRONA = "https://www.pomorski-zpn.pl/obsady-s%C4%99dziowskie/"
LICENCJE = "https://storage.sbmsvc.com/pomorski-zpn/documents/19._Przyznane_Licencje_S%C4%99dzi%C3%B3w_na_sezon_2022-23.pdf"

def pobierz(url):
    plik = os.path.join(CACHE, re.sub(r"[^A-Za-z0-9._-]", "_", url)[-150:])
    if not os.path.exists(plik):
        dane = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
        open(plik, "wb").write(dane); time.sleep(1.0)
    return plik

def tekst_pdf(plik):
    return subprocess.run(["pdftotext", "-layout", plik, "-"], capture_output=True, text=True).stdout

JESIEN = re.compile(r"(sierpnia|wrze[śs]nia|pa[źz]dziernika|listopada|grudnia|_0?[89]_|_1[0-2]_|VIII|IX|X|XI|XII)", re.I)
def komunikaty():
    t = open(pobierz(STRONA), encoding="utf-8").read()
    for m in re.finditer(r'<a[^>]+href="([^"]+\.pdf)"[^>]*>(.*?)</a>', t, re.S):
        url, op = m.group(1), re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", m.group(2)))).strip()
        nazwa = urllib.parse.unquote(url)
        if "2026" in nazwa and "obsad" in nazwa.lower() and JESIEN.search(nazwa):
            okr = "Malbork" if re.search(r"\.M_|Malbork", nazwa) else "Słupsk" if re.search(r"\.S_|S[łl]upsk", nazwa) else "Gdańsk"
            yield url, okr

KLASA = [(re.compile(r"\bIV\s+Liga", re.I), "4liga"), (re.compile(r"Klasa\s+Okr[eę]gowa|Liga\s+Okr[eę]gowa", re.I), "okregowa"),
         (re.compile(r"Klasa\s+[„\"]?A\b", re.I), "A"), (re.compile(r"Klasa\s+[„\"]?B\b", re.I), "B"),
         (re.compile(r"Junior|Trampkarz|M[łl]odzik|Puchar|Kobiet|Ekstraliga|Liga\s+Kobiet|III\s+Liga|Futsal|Turniej", re.I), None)]
NAZW = re.compile(r"^[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+(?:-[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+)?(?: [A-ZĄĆĘŁŃÓŚŹŻ][a-z]?\.)?$")
WIERSZ = re.compile(r"20\d\d-\d\d-\d\d\s+\d{1,2}[:.]\d\d")

def obsady(plik):
    kl, n = None, 0
    for l in tekst_pdf(plik).splitlines():
        if not WIERSZ.search(l):
            if "Sędzia" in l and "Gospodarze" in l:
                n = l.count("Sędzia")
                continue
            for rx, k in KLASA:
                if rx.search(l) and not WIERSZ.search(l):
                    kl = k; break
            continue
        if not kl or not n:
            continue
        reszta = WIERSZ.split(l, 1)[1]
        pola = [p.strip() for p in re.split(r"\s{2,}", reszta.strip()) if p.strip()]
        osoby = pola[-n:] if len(pola) >= n else []
        for j, o in enumerate(osoby):
            if NAZW.match(o):
                yield o, kl, "g" if j == 0 else "a"

def licencje():
    lic = []
    for l in tekst_pdf(pobierz(LICENCJE)).splitlines():
        m = re.match(r"\s*\d+\.\s+(\S+)\s+(\S+(?:-\S+)?)\s{2,}(.*)$", l)
        if m:
            im, nz = m.group(1), m.group(2)
            lic.append((im[:1].upper() + im[1:].lower(), nz[:1].upper() + nz[1:].lower() if nz.isupper() else nz, m.group(3).strip().title()))
    return lic

RANK = {"4liga": 0, "okregowa": 1, "A": 2, "B": 3}
def main():
    lic = licencje()
    staty = {}
    for url, okr in komunikaty():
        try:
            plik = pobierz(url)
        except Exception as e:
            print("pomijam", url[-60:], e); continue
        for o, kl, rola in obsady(plik):
            s = staty.setdefault(o, {"kl": None, "g": 0, "a": 0, "okr": {}})
            s[rola] += 1; s["okr"][okr] = s["okr"].get(okr, 0) + 1
            if rola == "g" and (s["kl"] is None or RANK[kl] < RANK[s["kl"]]): s["kl"] = kl
    wyn, bez = [], 0
    INI = re.compile(r" [A-ZĄĆĘŁŃÓŚŹŻ][a-z]?\.$")
    z_inicjalem = {INI.sub("", o) for o in staty if INI.search(o)}  # kolegium dopisuje inicjał, gdy ma kilku sędziów o tym nazwisku
    for o, s in sorted(staty.items()):
        nz, ini = (o.rsplit(" ", 1) + [""])[:2] if INI.search(o) else (o, "")
        if not ini and nz in z_inicjalem:
            bez += 1; continue  # samo nazwisko przy imiennikach — nie wiadomo, kto
        kand = [x for x in lic if x[1] == nz and (not ini or x[0].startswith(ini.rstrip(".")))]
        if len(kand) != 1:
            bez += 1; continue
        okr = max(s["okr"], key=s["okr"].get)
        wyn.append((kand[0][0], nz, s["kl"] or "", s["g"], s["a"], okr, kand[0][2]))
    with open(os.path.join(SUR, "pomorski_sedziowie_2026_27.tsv"), "w", encoding="utf-8") as f:
        f.write("# Pomorski ZPN — sędziowie z komunikatów obsad (jesień 2026) + imię z listy licencji 2022/23. imię\tnazwisko\tklasa (najwyższa jako główny)\tmecze_g\tmecze_a\tpodokręg\tmiejscowość\n")
        for w in wyn: f.write("\t".join(map(str, w)) + "\n")
    print("nazwisk w obsadach:", len(staty), "z imieniem:", len(wyn), "bez jednoznacznego imienia:", bez, "licencji:", len(lic))

if __name__ == "__main__":
    main()
