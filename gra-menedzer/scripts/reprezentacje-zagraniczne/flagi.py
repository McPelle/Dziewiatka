"""Flagi państwowe (symbole państwowe — domena publiczna) jako SVG z Wikimedia Commons (upload.wikimedia.org, bez obchodzenia
limitów). Pliki wektorowe → .dane/flagi/<kod>.svg; plik i adres źródła → .dane/flagi.json. Rysowane w grze jako wektor (SvgXml)."""
import hashlib, json, os, sys, time, urllib.parse, urllib.request, urllib.error
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import B, wiki
from kraje_rz import kraje

SPECJALNE = {  # nazwy plików Commons odbiegające od „Flag of <en>.svg”
    "CZE": ["Flag of the Czech Republic.svg"], "NED": ["Flag of the Netherlands.svg"], "FRO": ["Flag of the Faroe Islands.svg"],
    "IRL": ["Flag of Ireland.svg"], "NIR": ["Flag of Northern Ireland (1953–1972).svg"], "USA": ["Flag of the United States.svg"],
    "COD": ["Flag of the Democratic Republic of the Congo.svg"], "CIV": ["Flag of Côte d'Ivoire.svg"], "KOR": ["Flag of South Korea.svg"],
    "MKD": ["Flag of North Macedonia.svg"], "WAL": ["Flag of Wales.svg", "Flag of Wales (1959–present).svg"], "CPV": ["Flag of Cape Verde.svg", "Flag of Cabo Verde.svg"],
    "BIH": ["Flag of Bosnia and Herzegovina.svg"], "TUR": ["Flag of Turkey.svg"],
    "UAE": ["Flag of the United Arab Emirates.svg"], "BAH": ["Flag of the Bahamas.svg"], "GAM": ["Flag of The Gambia.svg"], "CTA": ["Flag of the Central African Republic.svg"], "COM": ["Flag of the Comoros.svg"],
    "CAY": ["Flag of the Cayman Islands.svg"], "TCA": ["Flag of the Turks and Caicos Islands.svg"], "VIR": ["Flag of the United States Virgin Islands.svg"],
    "VGB": ["Flag of the British Virgin Islands.svg"], "COK": ["Flag of the Cook Islands.svg"], "SOL": ["Flag of the Solomon Islands.svg"],
    "DOM": ["Flag of the Dominican Republic.svg"], "PHI": ["Flag of the Philippines.svg"], "MDV": ["Flag of Maldives.svg"],
    "CHN": ["Flag of the People's Republic of China.svg"], "TPE": ["Flag of Chinese Taipei for Olympic games.svg"], "CGO": ["Flag of the Republic of the Congo.svg"],
    "TAH": ["Flag of French Polynesia.svg"], "TLS": ["Flag of East Timor.svg", "Flag of Timor-Leste.svg"], "PLE": ["Flag of Palestine.svg"],
    "STP": ["Flag of São Tomé and Príncipe.svg"], "NCL": [], "KGZ": ["Flag of Kyrgyzstan.svg"],
}
os.makedirs(f"{B}/flagi", exist_ok=True)
wyn = {}
for k in kraje():
    cel = f"{B}/flagi/{k['kod']}.svg"
    for nazwa in SPECJALNE.get(k["kod"], [f"Flag of {k['en']}.svg"]):
        f = nazwa.replace(" ", "_"); h = hashlib.md5(f.encode()).hexdigest()
        url = f"https://upload.wikimedia.org/wikipedia/commons/{h[0]}/{h[:2]}/{urllib.parse.quote(f)}"
        if not os.path.exists(cel):
            try:
                time.sleep(0.6)
                with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": wiki.UA}), timeout=60) as r:
                    open(cel, "wb").write(r.read())
            except urllib.error.HTTPError as e:
                try:   # upload.wikimedia.org odmawia (429) → ten sam plik przez commons.wikimedia.org/wiki/Special:FilePath
                    time.sleep(2)
                    with urllib.request.urlopen(urllib.request.Request("https://commons.wikimedia.org/wiki/Special:FilePath/" + urllib.parse.quote(f), headers={"User-Agent": wiki.UA}), timeout=60) as r:
                        open(cel, "wb").write(r.read())
                except urllib.error.HTTPError:
                    print("brak", k["kod"], nazwa, e.code); continue
        wyn[k["kod"]] = {"plik": nazwa, "url": url, "strona": "https://commons.wikimedia.org/wiki/File:" + f}
        break
# zapas, gdy Commons odmawia (429) albo pliku brak: Flagpedia/flagcdn.com — wektorowe flagi państwowe (domena publiczna)
ISO2 = {"CPV": "cv", "HON": "hn", "SYR": "sy", "AFG": "af", "NCL": "nc", "TAH": "pf"}
for k in kraje():
    kod = k["kod"]; cel = f"{B}/flagi/{kod}.svg"
    if kod in wyn or kod not in ISO2:
        continue
    url = f"https://flagcdn.com/{ISO2[kod]}.svg"
    try:
        time.sleep(1)
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": wiki.UA}), timeout=60) as r:
            open(cel, "wb").write(r.read())
        wyn[kod] = {"plik": f"{ISO2[kod]}.svg", "url": url, "strona": "https://flagpedia.net"}
    except urllib.error.HTTPError as e:
        print("brak (flagcdn)", kod, e.code)
json.dump(wyn, open(f"{B}/flagi.json", "w"), indent=0, ensure_ascii=False)
print("flagi", len(wyn), "z", len(kraje()))
