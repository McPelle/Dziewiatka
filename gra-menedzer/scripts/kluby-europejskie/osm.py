"""Otoczenie OSM stadionów klubów europejskich — te same moduły co pipeline polskich stadionów (scripts/stadiony: siec, analiza,
koduj; bez ich modyfikacji). Wejście: współrzędne stadionu z Wikidanych (P625). Wyjście: osm_euro.json {id: {ot, ks, ob}}.
Dane © autorzy OpenStreetMap (ODbL)."""
import base64, json, os, sys, time
B = os.environ.get("KE_DANE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), ".dane")
G = os.environ.get("GRA") or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
sys.path.insert(0, os.path.join(G, "scripts", "stadiony"))
import siec, analiza, koduj  # noqa: E402



def zawiera_srodek(p):
    """Wielokąt obejmuje środek boiska (0, 0)? — obrys całego kompleksu / budynek-pierścień wokół murawy. Plan otoczenia gry
    odrzuca budynki z wierzchołkiem w strefie stadionu, a taki obrys ma wszystkie wierzchołki poza nią i stanąłby na murawie."""
    w = False
    for i in range(len(p)):
        (x1, z1), (x2, z2) = p[i], p[i - 1]
        if (z1 > 0) != (z2 > 0) and 0 < (x2 - x1) * (0 - z1) / (z2 - z1) + x1:
            w = not w
    return w


wej = json.load(open(sys.argv[1]))  # [{id, nazwa, lat, lon}]
wyj_p = os.path.join(B, "osm_euro.json")
wyn = json.load(open(wyj_p)) if os.path.exists(wyj_p) else {}
for x in (sys.argv[sys.argv.index("--ponow") + 1].split(",") if "--ponow" in sys.argv else []):
    wyn.pop(x, None)  # ponowne pobranie wskazanych klubów
limit = time.time() + 60 * float(sys.argv[2] if len(sys.argv) > 2 and not sys.argv[2].startswith("--") else 60)
for i, k in enumerate(wej):
    if k["id"] in wyn or time.time() > limit:
        continue
    try:
        m = siec.pobierz_obszar(k["lat"], k["lon"], analiza.R, "api")
        if not m:
            wyn[k["id"]] = {"blad": "brak danych OSM"}; continue
        a = analiza.analiza_stadionu(k["lat"], k["lon"], m, None) or {}
        osm_id = (a.get("boisko") or {}).get("osm")
        out = analiza.otoczenie({"nazwa": k["id"], "poziom": 1}, k["lat"], k["lon"], osm_id, m)
        out["b"] = [b for b in out["b"] if not zawiera_srodek(b["p"])]
        wyn[k["id"]] = {"ot": base64.b64encode(koduj.koduj(out)).decode(), "uklad": a, "budynki": len(out["b"]), "drzewa": len(out["drz"])}
        siec.log("ok", i, k["id"], "budynki", len(out["b"]), "boisko", bool(out["boisko"]))
    except Exception as e:  # pojedynczy klub nie zatrzymuje całości
        wyn[k["id"]] = {"blad": str(e)[:200]}
        siec.log("błąd", k["id"], e)
    if i % 10 == 0:
        json.dump(wyn, open(wyj_p, "w"))
json.dump(wyn, open(wyj_p, "w"))
print("KONIEC", sum(1 for v in wyn.values() if "ot" in v), "z", len(wej))
