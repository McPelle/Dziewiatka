"""Dokładne środki, wymiary i kierunki boisk klubów z mapy (OpenStreetMap, ODbL) → scripts/stadiony/dane/srodki_boisk.json
Surowe zrzuty podają środek jako średnią wierzchołków z pierwszym liczonym dwa razy: przesunięcie o 1/10 długości i szerokości (ok. 10 × 7 m).
Użycie: python3 scripts/stadiony/srodki_boisk.py  (dociąga tylko brakujące; paczki po 60 dróg, najpierw wyższe ligi; przy odmowie serwera czeka minutę)"""
import json, math, os, sys, time, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from obrysy import metry, ramka
TU = os.path.dirname(os.path.abspath(__file__)); WY = f"{TU}/dane/srodki_boisk.json"
P = 60
SERWERY = ["https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]
def main():
    ob = json.load(open(f"{TU}/dane/obiekty.json", encoding="utf8")); wyn = json.load(open(WY, encoding="utf8")) if os.path.exists(WY) else {}
    kl = {k["nazwa"]: k["poziom"] for k in json.load(open(f"{TU}/.cache/kluby.json", encoding="utf8"))}
    ids = list(dict.fromkeys(i for _, i in sorted({(kl.get(n, 9), o["boisko"]["osm"]) for n, o in ob.items() if (o.get("boisko") or {}).get("osm") and o["boisko"]["osm"] not in wyn}))); print("do pobrania", len(ids))
    for i in range(0, len(ids), P):
        q = f"[out:json][timeout:60];way(id:{','.join(ids[i:i + P])});out geom;"; r = None
        for s in SERWERY * 2:
            try:
                r = json.load(urllib.request.urlopen(urllib.request.Request(s, urllib.parse.urlencode({"data": q}).encode(), {"User-Agent": "stadium-research/1.0"}), timeout=150)); break
            except Exception as e: print(s, e); time.sleep(60)
        if r is None: print("przerwane na", i); break
        for w in r["elements"]:
            g = [(p["lat"], p["lon"]) for p in w.get("geometry", []) if p]
            if len(g) < 4: continue
            la, lo = g[0]; m = metry(la, lo); dl, sz, (x, y), a = ramka([m(p) for p in g]); P_ = [m(p) for p in g]; wyn[str(w["id"])] = [round(la + y / 110574, 7), round(lo + x / (m((la, lo + 1))[0]), 7), round(dl, 1), round(sz, 1), round(math.degrees(a) % 180, 1), round(sum(q[0] for q in P_) / len(P_) - x, 1), round(sum(q[1] for q in P_) / len(P_) - y, 1)]  # środek (szer., dł. geogr.), wymiary, kierunek, błąd średniej wierzchołków na wschód i północ (m)
        json.dump(wyn, open(WY, "w", encoding="utf8"), separators=(",", ":"), sort_keys=True); print(i, len(wyn), flush=True); time.sleep(5)

def zastosuj():
    """Dopisuje przesunięcie do dokładnego środka w danych otoczenia (format 2 → 3); wpisy w formacie 3 zostają bez zmian."""
    import base64, koduj
    ob = json.load(open(f"{TU}/dane/obiekty.json", encoding="utf8")); s = json.load(open(WY, encoding="utf8")); ot = koduj.wczytaj_otoczenie(); n = 0
    for k, v in ot.items():
        q = s.get((ob.get(k, {}).get("boisko") or {}).get("osm")); b = base64.b64decode(v)
        if not q or b[0] != 2: continue
        a = b[1] / 256 * 2 * math.pi; e, p = q[5], q[6]
        if abs((math.degrees(a) - q[4] + 90) % 180 - 90) > 3: continue  # inne boisko niż w danych otoczenia
        x, z = e * math.cos(a) + p * math.sin(a), e * math.sin(a) - p * math.cos(a)
        ot[k] = base64.b64encode(bytes([3, b[1], max(0, min(255, round(x * 2) + 128)), max(0, min(255, round(z * 2) + 128))]) + b[2:]).decode(); n += 1
    koduj.zapisz_otoczenie(ot); print("poprawione", n, "z", len(ot))

if __name__ == "__main__": zastosuj() if "--zastosuj" in sys.argv else main()
