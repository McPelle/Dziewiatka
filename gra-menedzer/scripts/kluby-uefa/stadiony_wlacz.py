"""Stosuje KC_DANE/stadiony_uefa.json (stadiony_uefa.py) do src/data/kluby-europejskie/uzupelnienia.ts — tylko pewne przypadki:
  • ten sam obiekt (położenie z danych klubu ≤ 1,5 km od położenia UEFA; bez położenia — ta sama nazwa) i brak pojemności
    w danych → pojemność UEFA (pole `pojemnosc`, zgodne z typy.ts: „pojemność UEFA”);
  • inny obiekt (≥ 3 km), OSTATNI mecz u siebie w sezonie 2025/26 albo 2026/27 → `stadionZastepczy` {nazwa, miasto, pojemność}
    = obiekt, na którym klub gra mecze pucharowe (własny nie spełnia kategorii UEFA, przebudowa — Betis na La Cartuja,
    nowy stadion, którego nie ma jeszcze w artykule — Gent; wojna — kluby ukraińskie w Polsce) — generator pucharów pokazuje
    go w karcie meczu (gra.ts → otoczenie) zamiast stadionu z danych klubu, bez dopowiadania przyczyny.
UEFA podaje nazwy niekomercyjne („Football Arena Munich”), dlatego o tożsamości obiektu decyduje położenie, nie nazwa.
Użycie: KC_DANE=… [GRA=…] python3 -I stadiony_wlacz.py [--sucho]"""
import json, math, os, re, sys, unicodedata

TU = os.path.dirname(os.path.abspath(__file__))
KC = os.environ["KC_DANE"]
GRA = os.environ.get("GRA") or os.path.abspath(os.path.join(TU, "..", ".."))
D = os.path.join(GRA, "src/data/kluby-europejskie")
SUCHO = "--sucho" in sys.argv
SU = json.load(open(f"{KC}/stadiony_uefa.json"))
js = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":"))
n = lambda s: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower())
# polskie egzonimy miast-gospodarzy obiektów zastępczych (tylko utrwalone formy)
MIASTA_PL = {"Luxembourg": "Luksemburg", "Belgrade": "Belgrad", "Vienna": "Wiedeń", "Prague": "Praga", "Bucharest": "Bukareszt", "Chisinau": "Kiszyniów",
             "Yerevan": "Erywań", "Kyiv": "Kijów", "Lisbon": "Lizbona", "Copenhagen": "Kopenhaga", "Brussels": "Bruksela", "Athens": "Ateny", "Nicosia": "Nikozja",
             "Warsaw": "Warszawa", "Krakow": "Kraków", "Budapest": "Budapeszt", "Rome": "Rzym", "Milan": "Mediolan", "Turin": "Turyn", "Munich": "Monachium",
             "Cologne": "Kolonia", "Geneva": "Genewa", "Zurich": "Zurych", "Vilnius": "Wilno", "Riga": "Ryga", "Tallinn": "Tallinn", "Bratislava": "Bratysława",
             "Ljubljana": "Lublana", "Sofia": "Sofia", "Skopje": "Skopje", "Tirana": "Tirana", "Podgorica": "Podgorica", "Sarajevo": "Sarajewo", "Zagreb": "Zagrzeb",
             "Baku": "Baku", "Tbilisi": "Tbilisi", "Minsk": "Mińsk", "Andorra la Vella": "Andora", "Gibraltar": "Gibraltar", "Valletta": "Valletta", "Ta' Qali": "Ta' Qali",
             "Reykjavik": "Reykjavík", "Dublin": "Dublin", "Belfast": "Belfast", "Cardiff": "Cardiff", "Glasgow": "Glasgow", "Edinburgh": "Edynburg",
             "Serravalle": "Serravalle", "Tórshavn": "Thorshavn", "Toftir": "Toftir", "Pristina": "Prisztina", "Debrecen": "Debreczyn", "Mostar": "Mostar"}


# obiekty w Polsce (kluby ukraińskie grają tu mecze „u siebie”) — polskie nazwy zamiast angielskich z UEFA
STADIONY_PL = {"Municipal Henryk Reyman’s Stadium in Krakow": "Stadion Miejski im. Henryka Reymana", "Municipal Stadium in Katowice": "Stadion Miejski w Katowicach",
               "Arena Lublin": "Arena Lublin", "Polish Army Stadium": "Stadion Wojska Polskiego", "Stadion Narodowy": "Stadion Narodowy"}
MIASTA_PL.update({"Krakow": "Kraków", "Katowice": "Katowice", "Lublin": "Lublin", "Warsaw": "Warszawa", "Rzeszow": "Rzeszów", "Lodz": "Łódź", "Seville": "Sewilla",
                  "Ghent": "Gandawa", "Brussels": "Bruksela", "Athens": "Ateny"})


def km(a, b, c, d):
    p = math.pi / 180
    x = (math.sin((c - a) * p / 2) ** 2 + math.cos(a * p) * math.cos(c * p) * math.sin((d - b) * p / 2) ** 2)
    return 12742 * math.asin(math.sqrt(x))


szcz = {m.group(1): json.loads(m.group(2)) for m in re.finditer(r'^  "([^"]+)": (\{.*\}),?$', open(f"{D}/szczegoly.ts", encoding="utf-8").read(), re.M)}
p = f"{D}/uzupelnienia.ts"; wiersze = open(p, encoding="utf-8").read().split("\n")
zm = {"pojemnosc": 0, "stadionZastepczy": 0, "ten_sam": 0, "bez_rozstrzygniecia": 0}
for i, l in enumerate(wiersze):
    if not l.startswith('  {"id"'):
        continue
    r = json.loads(l.strip().rstrip(",")); u = SU.get(r["id"])
    if not u or not u.get("pojemnosc"):
        continue
    s = szcz.get(r["id"], {})
    if s.get("lat") is not None and u.get("lat") is not None:
        odl = km(s["lat"], s["lon"], u["lat"], u["lon"])
        ten = odl <= 1.5 if odl <= 1.5 or odl >= 3 else None
    else:
        ten = True if r.get("stadion") and (n(r["stadion"]) in n(u["nazwa"]) or n(u["nazwa"]) in n(r["stadion"])) else None
    if ten is None:
        zm["bez_rozstrzygniecia"] += 1; continue
    if ten:
        zm["ten_sam"] += 1
        if not r.get("pojemnosc"):
            r["pojemnosc"] = u["pojemnosc"]; zm["pojemnosc"] += 1
            r.setdefault("zrodla", []).append(u["zr"])
    elif r.get("stadion") and u["ostatni"] >= "2025-07-01" and not r.get("stadionZastepczy"):
        miasto = u.get("miasto") or ""
        miasto = r.get("miasto") if r.get("miasto") and n(r["miasto"]) == n(miasto) else MIASTA_PL.get(miasto, miasto)
        r["stadionZastepczy"] = {"nazwa": STADIONY_PL.get(u["nazwa"], u["nazwa"].strip()), "miasto": miasto, "pojemnosc": u["pojemnosc"]}
        r.setdefault("zrodla", []).append(u["zr"]); zm["stadionZastepczy"] += 1
    wiersze[i] = "  " + js(r) + ("," if l.rstrip().endswith(",") else "")
if not SUCHO:
    open(p + ".tmp", "w", encoding="utf-8").write("\n".join(wiersze)); os.replace(p + ".tmp", p)
print("stadiony UEFA:", zm, "(sucho)" if SUCHO else "")
