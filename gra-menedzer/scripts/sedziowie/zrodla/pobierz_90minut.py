#!/usr/bin/env python3
"""Sędziowie z 90minut.pl (publiczne protokoły meczów, bez logowania): kto sędziował mecze III ligi 2026/27 (imię, nazwisko,
okręg) i debiuty sędziów w Ekstraklasie (pierwszy mecz w rozgrywkach „Ekstraklasa” z profilu sędziego).
Wynik: surowe/90minut_iii_liga_2026_27.tsv, surowe/90minut_debiuty_ekstraklasa.tsv. Pamięć podręczna stron — katalog z argv[1].
Uruchamiać: python3 -I scripts/sedziowie/zrodla/pobierz_90minut.py <katalog_cache>  (grzecznie: 0,4 s między zapytaniami)."""
import os, re, sys, time, urllib.request, html

BAZA = "http://www.90minut.pl"
CACHE = sys.argv[1] if len(sys.argv) > 1 else "/tmp/90minut_cache"
TU = os.path.dirname(os.path.abspath(__file__))
SUR = os.path.join(TU, "surowe")
os.makedirs(CACHE, exist_ok=True)

def pobierz(sciezka):
    plik = os.path.join(CACHE, re.sub(r"[^a-zA-Z0-9]+", "_", sciezka) + ".html")
    if os.path.exists(plik):
        return open(plik, encoding="utf-8").read()
    for proba in range(3):
        try:
            req = urllib.request.Request(BAZA + sciezka, headers={"User-Agent": "Mozilla/5.0 (badanie danych do gry; kontakt przez redakcje)"})
            raw = urllib.request.urlopen(req, timeout=40).read()
            break
        except Exception:
            time.sleep(3 * (proba + 1))
    else:
        return ""
    t = raw.decode("iso-8859-2", errors="replace")
    open(plik, "w", encoding="utf-8").write(t)
    time.sleep(0.4)
    return t

def tekst(h):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", h))).strip()

def mecze_ligi(id_ligi):
    t = pobierz(f"/liga/1/liga{id_ligi}.html")
    return sorted(set(re.findall(r"mecz\.php\?id_mecz=(\d+)", t)))

def sedzia_meczu(id_mecz):
    t = pobierz(f"/mecz.php?id_mecz={id_mecz}")
    m = re.search(r'href="/sedzia\.php\?id=(\d+)[^"]*"[^>]*>([^<]+)</a>', t)
    if not m:
        return None
    nazwa = html.unescape(m.group(2)).strip()
    okr = re.search(r"\(([^)]*)\)\s*$", nazwa)
    return m.group(1), re.sub(r"\s*\([^)]*\)\s*$", "", nazwa), okr.group(1) if okr else ""

def iii_liga():
    wiersze = {}
    for gr, lid in (("I", 14742), ("II", 14743), ("III", 14744), ("IV", 14745)):
        for mid in mecze_ligi(lid):
            s = sedzia_meczu(mid)
            if not s:
                continue
            sid, nazwa, okr = s
            w = wiersze.setdefault(sid, [nazwa, okr, gr, 0])
            w[3] += 1
    with open(os.path.join(SUR, "90minut_iii_liga_2026_27.tsv"), "w", encoding="utf-8") as f:
        f.write("# 90minut.pl — sędziowie główni meczów III ligi 2026/27 (protokoły; stan na dzień pobrania). id\timię i nazwisko\tokręg\tgrupa\tmecze\n")
        for sid, (n, o, g, m) in sorted(wiersze.items(), key=lambda x: (x[1][1], x[1][0])):
            f.write(f"{sid}\t{n}\t{o}\t{g}\t{m}\n")
    return wiersze

def debiut(sid):
    t = pobierz(f"/sedzia.php?id={sid}")
    ur = re.search(r"Data urodzenia\s*</td>\s*<td[^>]*>([^<]+)", t)
    sezony = re.findall(rf'sedzia\.php\?id={sid}&id_sezon=(\d+)"[^>]*>(\d{{4}}/\d{{2}})<', t)
    for id_sez, nazwa in sorted(set(sezony), key=lambda x: int(x[0])):
        s = pobierz(f"/sedzia.php?id={sid}&id_sezon={id_sez}")
        for wiersz in re.findall(r"<tr[^>]*>(.*?)</tr>", s, flags=re.S):
            w = tekst(wiersz)
            m = re.match(r"(\d{4}-\d{2}-\d{2})(?: \d{1,2}:\d{2})? (Ekstraklasa[^,]*), (Kolejka \d+) (.+?) (\d+-\d+) (.+?) \d+ \(", w)
            if m:
                return {"data": m.group(1), "rozgrywki": m.group(2), "kolejka": m.group(3), "mecz": f"{m.group(4)} – {m.group(6)}", "wynik": m.group(5),
                        "sezon": nazwa, "ur": tekst(ur.group(1)) if ur else ""}
    return {"ur": tekst(ur.group(1)) if ur else ""}

def debiuty():
    sedz = {}
    for lid in (14675, 14676):  # Ekstraklasa i I liga 2026/27 — sędziowie z obecnych list
        for mid in mecze_ligi(lid):
            s = sedzia_meczu(mid)
            if s:
                sedz[s[0]] = s
    with open(os.path.join(SUR, "90minut_debiuty_ekstraklasa.tsv"), "w", encoding="utf-8") as f:
        f.write("# 90minut.pl — profile sędziów (mecze Ekstraklasy i I ligi 2026/27): pierwszy mecz w Ekstraklasie. id\tsędzia\tokręg\tur\tdata\tsezon\tkolejka\tmecz\twynik\n")
        for sid, (_, n, o) in sorted(sedz.items(), key=lambda x: x[1][1]):
            d = debiut(sid)
            f.write("\t".join([sid, n, o, d.get("ur", ""), d.get("data", ""), d.get("sezon", ""), d.get("kolejka", ""), d.get("mecz", ""), d.get("wynik", "")]) + "\n"); f.flush()
            print(n, d.get("data", "—"), d.get("mecz", ""), flush=True)

if __name__ == "__main__":
    co = sys.argv[2] if len(sys.argv) > 2 else "wszystko"
    if co in ("iii", "wszystko"):
        w = iii_liga(); print("III liga: sędziów", len(w), flush=True)
    if co in ("debiuty", "wszystko"):
        debiuty()
