"""Oryginalne herby obcych klubów z TheSportsDB (publiczne API, klucz testowy „123”, robots.txt: Allow) — zapas dla klubów,
których nie dało się pewnie dopasować w Wikipedii (pobierz.py / reczne.py) ani w katalogu uefa.com (uefa.py).

  npx tsx scripts/herby-obce/braki.ts .dane/braki_kadry.json             # lista klubów bez oryginału (kadry reprezentacji)
  python3 -I scripts/herby-obce/sportsdb.py [--wejscie .dane/braki_kadry.json] [--sucho] [--arkusz PLIK.png]
  python3 -I scripts/herby-obce/buduj.py                                  # wpina wynik (blok „thesportsdb.com”)

Dopasowanie (bez zgadywania — brak pewności = brak herbu, gra zostawia emblemat w barwach):
  - zapytanie searchteams.php?t=<nazwa> (i wariant z pola „szukaj” w dane/artykuly_reczne.json, np. „Everton de Viña del Mar”),
  - wynik: strSport = Soccer, kraj klubu (strCountry) = kraj z kadry (kod FIFA/ISO → nazwa angielska, KRAJE poniżej);
    bez kraju w danych — tylko nazwa identyczna i jedyny wynik,
  - nazwa: wszystkie znaczące człony nazwy z gry obecne w strTeam/strTeamAlternate (nazwy.tokeny), dwa różne kluby = odrzucenie,
  - drużyny kobiece / młodzieżowe w wyniku odrzucane, gdy nazwa z gry ich nie wskazuje.
Herb: strBadge (PNG z przezroczystością), wariant /small (250 px) → wytnij.przetworz (bez tła, 96 px, test strażnika herb-tlo).
Sieć: uczciwy User-Agent (siec.UA), pamięć podręczna .dane/cache, odstęp ≥ 2,2 s (limit darmowy 30/min), 429 = koniec przebiegu.
Wynik: .dane/sdb_rozw.json (nazwa → {id, team, kraj, badge, slug|powod}), pliki assets/herby/obce/sdb-*.png.
"""
from __future__ import annotations

import json, os, re, sys, urllib.parse

os.environ.setdefault("HERBY_429", "stop")
os.environ.setdefault("ODSTEP_API", "2.2")
KAT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, KAT)
from siec import DANE, Przerwij, log, pobierz, wczytaj, zapisz  # noqa: E402
from nazwy import luzny, zloz  # noqa: E402

API = "https://www.thesportsdb.com/api/v1/json/123/searchteams.php?t="
WYJ = os.path.join(os.path.abspath(os.path.join(KAT, "../..")), "assets/herby/obce")
KRAJE = {
    "ALG": "Algeria", "AND": "Andorra", "ARG": "Argentina", "ARU": "Aruba", "ASM": "American Samoa", "ATG": "Antigua and Barbuda", "AUS": "Australia",
    "AUT": "Austria", "BAH": "Bahamas", "BDI": "Burundi", "BER": "Bermuda", "BFA": "Burkina Faso", "BHR": "Bahrain", "BHU": "Bhutan", "BLZ": "Belize",
    "BOL": "Bolivia", "BOT": "Botswana", "BRB": "Barbados", "BRU": "Brunei", "CAM": "Cambodia", "CAN": "Canada", "CAY": "Cayman Islands", "CHA": "Chad",
    "CHI": "Chile", "CHN": "China", "CIV": "Ivory Coast", "CMR": "Cameroon", "COL": "Colombia", "CRC": "Costa Rica", "CUB": "Cuba", "CZE": "Czech Republic",
    "DEN": "Denmark", "DJI": "Djibouti", "DMA": "Dominica", "EGY": "Egypt", "ENG": "England", "EQG": "Equatorial Guinea", "ERI": "Eritrea", "ESP": "Spain",
    "EST": "Estonia", "ESW": "Eswatini", "ETH": "Ethiopia", "FIJ": "Fiji", "FRA": "France", "GAB": "Gabon", "GER": "Germany", "GHA": "Ghana", "GRN": "Grenada",
    "GUA": "Guatemala", "GUM": "Guam", "GUY": "Guyana", "HKG": "Hong Kong", "HON": "Honduras", "IDN": "Indonesia", "IND": "India", "IRQ": "Iraq", "ISR": "Israel",
    "ITA": "Italy", "JAM": "Jamaica", "JPN": "Japan", "KEN": "Kenya", "KOR": "South Korea", "KSA": "Saudi Arabia", "KUW": "Kuwait", "KVX": "Kosovo", "LAO": "Laos",
    "LBR": "Liberia", "LBY": "Libya", "LCA": "Saint Lucia", "LES": "Lesotho", "LTU": "Lithuania", "LUX": "Luxembourg", "LVA": "Latvia", "MACAU": "Macau",
    "MAD": "Madagascar", "MALAYSIA": "Malaysia", "MDA": "Moldova", "MEX": "Mexico", "MLI": "Mali", "MLT": "Malta", "MRI": "Mauritius", "MWI": "Malawi",
    "NAM": "Namibia", "NCA": "Nicaragua", "NCL": "New Caledonia", "NED": "Netherlands", "NGA": "Nigeria", "NIC": "Nicaragua", "NIG": "Niger", "NOR": "Norway",
    "NZL": "New Zealand", "OMA": "Oman", "PAK": "Pakistan", "PAN": "Panama", "PAR": "Paraguay", "PER": "Peru", "PHI": "Philippines", "PNG": "Papua New Guinea",
    "POL": "Poland", "POR": "Portugal", "PRK": "North Korea", "ROU": "Romania", "RSA": "South Africa", "RWA": "Rwanda", "SAM": "Samoa", "SDN": "Sudan",
    "SEN": "Senegal", "SEY": "Seychelles", "SLE": "Sierra Leone", "SOL": "Solomon Islands", "SOM": "Somalia", "SRI": "Sri Lanka", "SSD": "South Sudan",
    "SUD": "Sudan", "SUI": "Switzerland", "SVG": "Saint Vincent and the Grenadines", "TAH": "Tahiti", "TAN": "Tanzania", "TGA": "Tonga", "THA": "Thailand",
    "TJK": "Tajikistan", "TLS": "East Timor", "TUR": "Turkey", "UAE": "United Arab Emirates", "UGA": "Uganda", "UKR": "Ukraine", "USA": "USA", "UZB": "Uzbekistan",
    "VAN": "Vanuatu", "VEN": "Venezuela", "VIE": "Vietnam", "ZAM": "Zambia", "SCO": "Scotland", "WAL": "Wales", "BEL": "Belgium", "BRA": "Brazil", "GRE": "Greece",
    "CRO": "Croatia", "SRB": "Serbia", "SVK": "Slovakia", "SVN": "Slovenia", "HUN": "Hungary", "BUL": "Bulgaria", "CYP": "Cyprus", "IRL": "Ireland",
    "ECU": "Ecuador", "URU": "Uruguay", "SLV": "El Salvador", "DOM": "Dominican Republic", "HAI": "Haiti", "TRI": "Trinidad and Tobago", "QAT": "Qatar",
    "JOR": "Jordan", "IRN": "Iran", "SYR": "Syria", "LIB": "Lebanon", "MAR": "Morocco", "TUN": "Tunisia", "GHA2": "Ghana",
    # (10.12) pozostałe kraje UEFA i kilka z karier — kluby europejskie, kariery, wypożyczenia, sparingi
    "MNE": "Montenegro", "ALB": "Albania", "ARM": "Armenia", "AZE": "Azerbaijan", "BLR": "Belarus", "BIH": "Bosnia and Herzegovina",
    "FRO": "Faroe Islands", "FIN": "Finland", "GEO": "Georgia", "GIB": "Gibraltar", "ISL": "Iceland", "KAZ": "Kazakhstan", "LIE": "Liechtenstein",
    "MKD": "North Macedonia", "NIR": "Northern Ireland", "SMR": "San Marino", "SWE": "Sweden", "RUS": "Russia", "ALG2": "Algeria", "KGZ": "Kyrgyzstan",
    "TKM": "Turkmenistan", "UAE2": "United Arab Emirates", "MAS": "Malaysia", "SIN": "Singapore", "AUS2": "Australia",
}
# nazwy krajów, które TheSportsDB zapisuje inaczej
ALIAS_KRAJU = {"Ivory Coast": {"Côte d'Ivoire", "Cote d'Ivoire"}, "Czech Republic": {"Czechia"}, "USA": {"United States", "United States of America"},
               "Eswatini": {"Swaziland"}, "East Timor": {"Timor-Leste"}, "Tahiti": {"French Polynesia"}, "Macau": {"Macao"},
               "North Korea": {"Korea DPR"}, "South Korea": {"Korea Republic", "Korea"}, "Cape Verde": {"Cabo Verde"}, "North Macedonia": {"Macedonia", "FYR Macedonia"},
               "Bosnia and Herzegovina": {"Bosnia-Herzegovina", "Bosnia"}}
SLABE = {"fc", "cf", "sc", "ac", "cd", "club", "football", "soccer", "f", "c", "s", "the", "de", "afc", "sk", "fk", "if", "as", "us", "sv", "ss", "ud", "cs"}
# odrzucone po ocenie (nie wiadomo, który to klub / inny klub tego samego miasta / następca o innym herbie) — powód w komentarzu
ODRZUCONE = {"Rzeszów": "nazwa samego miasta (Resovia czy Stal?)", "Klaipėda": "nazwa samego miasta", "Veraguas": "kilka klubów prowincji",
             "Phù Đổng": "klub przeniesiony i przemianowany (Ninh Bình) — inny herb", "Bati Academy": "wynik: inna akademia",
             "Abi al Ashar": "niepewna transliteracja", "Beau Bassin-Rose Hill": "wynik: inny klub (Pamplemousses)"}
KOBIECE = re.compile(r"\b(women|ladies|femenino|féminin|feminin|frauen|w)\b", re.I)
MLODZIEZ = re.compile(r"\b(u\d\d|youth|academy|reserves?|ii|b)\b", re.I)


def kraj_ok(kod: str | None, kraj: str) -> bool:
    if not kod:
        return False
    n = KRAJE.get(kod.upper())
    if not n:
        return False
    return kraj == n or kraj in ALIAS_KRAJU.get(n, set()) or (n in ("England", "Scotland", "Wales") and kraj == "United Kingdom")


def tokeny(n: str) -> set[str]:
    return {t for t in zloz(n).split() if t not in SLABE and len(t) > 1}


def pasuje(nazwa: str, team: dict) -> bool:
    nt = tokeny(nazwa)
    if not nt:
        return False
    etyk = [team.get("strTeam") or ""] + [x.strip() for x in (team.get("strTeamAlternate") or "").split(",") if x.strip()]
    return any(nt <= tokeny(e) | {luzny(e)} for e in etyk) or any(zloz(e) == zloz(nazwa) for e in etyk)


def szukaj(t: str) -> list[dict]:
    b = pobierz(API + urllib.parse.quote(t), "api")
    if not b:
        return []
    try:
        return json.loads(b).get("teams") or []
    except Exception:
        return []


def main():
    arg = sys.argv[1:]
    wej = arg[arg.index("--wejscie") + 1] if "--wejscie" in arg else os.path.join(DANE, "braki_kadry.json")
    sucho = "--sucho" in arg
    B = json.load(open(wej, encoding="utf-8"))
    rp = os.path.join(KAT, "dane", "artykuly_reczne.json")
    RECZ = {w["nazwa"]: w for w in json.load(open(rp, encoding="utf-8"))} if os.path.exists(rp) else {}
    SR = wczytaj("sdb_rozw.json")
    import wytnij  # noqa: E402 — przetworz() i zapis palety jak dla Wikipedii
    from herby import zapisz as zapisz_png  # noqa: E402
    stat = {}
    try:
        for i, w in enumerate(B):
            n, kod = w["nazwa"], w.get("kraj")
            if n in SR and (SR[n].get("slug") or SR[n].get("powod") not in (None, "przerwane", "sucho", "nie pobrany")):
                continue
            if n in ODRZUCONE:
                SR[n] = {"powod": "odrzucone: " + ODRZUCONE[n]}; continue
            zap = [n]
            r = RECZ.get(n)
            if r and r.get("kraj") == kod:
                zap += [r.get("szukaj") or r["art"], re.sub(r"\s*\([^)]*\)$", "", r["art"]), re.sub(r"\b(F\.?C\.?|S\.?C\.?|A\.?F\.?C\.?)$", "", r["art"]).strip()]
            kand = {}
            for z in dict.fromkeys(x for x in zap if x):
                for t in szukaj(z):
                    if t.get("strSport") != "Soccer":
                        continue
                    if KOBIECE.search(t.get("strTeam", "")) and not KOBIECE.search(n):
                        continue
                    if MLODZIEZ.search(t.get("strTeam", "")) and not MLODZIEZ.search(n):
                        continue
                    if kod and not kraj_ok(kod, t.get("strCountry") or ""):
                        continue
                    wprost = z != n  # zapytanie z ręcznie sprawdzonej nazwy artykułu — człony nazwy z gry mogą się różnić (Everton → Everton de Viña del Mar)
                    if not (pasuje(n, t) or (wprost and pasuje(z, t))):
                        continue
                    # nazwa jednoczłonowa („Aubagne”, „Escorpiones”) → klub z dodatkowym członem tylko z zapytania ręcznie sprawdzonego
                    # albo gdy nazwa z gry jest dokładnie jedną z nazw klubu w bazie
                    alt = [t.get("strTeam") or ""] + [x.strip() for x in (t.get("strTeamAlternate") or "").split(",") if x.strip()]
                    if not wprost and len(tokeny(n)) == 1 and len(tokeny(t.get("strTeam") or "")) > 1 and zloz(n) not in {zloz(a) for a in alt}:
                        continue
                    if not kod and zloz(t.get("strTeam", "")) != zloz(n):
                        continue
                    kand[t["idTeam"]] = t
                if kand:
                    break
            if len(kand) != 1:
                SR[n] = {"powod": "brak wyniku" if not kand else "niejednoznaczne: " + ", ".join(sorted(t["strTeam"] for t in kand.values()))[:200]}
                stat[SR[n]["powod"][:13]] = stat.get(SR[n]["powod"][:13], 0) + 1
                continue
            t = next(iter(kand.values()))
            wpis = {"kod": kod, "id": t["idTeam"], "team": t["strTeam"], "kraj": t.get("strCountry"), "liga": t.get("strLeague"), "badge": t.get("strBadge")}
            if not t.get("strBadge"):
                wpis["powod"] = "brak herbu w bazie"; SR[n] = wpis; stat["bez herbu"] = stat.get("bez herbu", 0) + 1; continue
            if sucho:
                SR[n] = {**wpis, "powod": "sucho"}; continue
            b = pobierz(t["strBadge"].rstrip("/") + "/small", "plik") or pobierz(t["strBadge"], "plik")
            if not b:
                wpis["powod"] = "nie pobrany"; SR[n] = wpis; continue
            im, jak = wytnij.przetworz(b, b"<svg" in b[:2000])
            if im is None:
                wpis["powod"] = f"odrzucony: {jak}"; SR[n] = wpis; stat["odrzucony"] = stat.get("odrzucony", 0) + 1; continue
            wpis["slug"] = "sdb-" + t["idTeam"]
            zapisz_png(im, os.path.join(WYJ, wpis["slug"] + ".png"))
            SR[n] = wpis; stat["ok"] = stat.get("ok", 0) + 1
            if i % 20 == 0:
                zapisz("sdb_rozw.json", SR); log(f"[sportsdb] {i}/{len(B)} {stat}")
    except Przerwij as e:
        log(f"[przerwane] {e}")
    zapisz("sdb_rozw.json", SR)
    print(f"[sportsdb] {stat}")
    if "--arkusz" in arg:
        from PIL import Image, ImageDraw
        ok = [(n, v) for n, v in SR.items() if v.get("slug") and os.path.exists(os.path.join(WYJ, v["slug"] + ".png"))]
        k = 8; c = Image.new("RGBA", (k * 190, ((len(ok) + k - 1) // k) * 150 + 10), (15, 26, 46, 255)); d = ImageDraw.Draw(c)
        for j, (n, v) in enumerate(ok):
            x, y = (j % k) * 190, (j // k) * 150
            im = Image.open(os.path.join(WYJ, v["slug"] + ".png")).convert("RGBA"); c.alpha_composite(im, (x + 47, y + 8))
            d.text((x + 4, y + 108), n[:30], fill=(255, 255, 255)); d.text((x + 4, y + 122), f"{v['team'][:24]} ({v['kraj'][:12]})", fill=(160, 190, 230))
        c.save(arg[arg.index("--arkusz") + 1])


if __name__ == "__main__":
    main()
