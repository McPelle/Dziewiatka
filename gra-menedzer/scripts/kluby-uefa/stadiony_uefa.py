"""Stadiony, na których kluby grały mecze u siebie w pucharach UEFA (lipiec 2024 – grudzień 2026), z publicznego API
match.uefa.com (z którego korzysta uefa.com — mecze, obiekt, pojemność UEFA, położenie). Jedno zapytanie na klub (id UEFA).
Wynik KC_DANE/stadiony_uefa.json: {id klubu: {"nazwa", "miasto", "pojemnosc", "lat", "lon", "mecze", "ostatni", "zr"}} —
obiekt ostatniego meczu u siebie. Stosuje stadiony_wlacz.py:
  • nazwa = stadion klubu z danych → pojemność UEFA, gdy w danych brak (np. Estadi Nacional w Andorze),
  • inny obiekt → stadionZastepczy (klub gra w pucharach na cudzym stadionie: Mondorf → Stade Achille Hammerel).
Uczciwy UA, pamięć podręczna i odstępy (wiki.py)."""
import collections, json, os, re, sys
TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(TU, "..", "kluby-europejskie"))
import wiki  # noqa: E402

KC = os.environ["KC_DANE"]
wiki.ODSTEP = 0.7
L = json.load(open(f"{KC}/lista.json"))
MB = json.load(open(f"{KC}/mapa_baza.json"))
wyn = {}
for i, k in enumerate(L):
    uid = k.get("uefaId")
    kid = MB.get(k.get("qid"), [None])[0] or k.get("_bazaId")
    if not uid or not kid or k.get("kraj3") == "POL":
        continue
    d, off = [], 0
    while True:  # strony po 50 meczów
        x = wiki.pobierz(f"https://match.uefa.com/v5/matches?teamId={uid}&fromDate=2024-06-01&toDate=2026-12-31&limit=50&offset={off}&order=ASC")
        if not isinstance(x, list):
            break
        d += x; off += 50
        if len(x) < 50:
            break
    dom = sorted([m for m in d if (m.get("homeTeam") or {}).get("id") == uid and m.get("stadium")], key=lambda m: m["kickOffTime"]["date"])
    if not dom:
        continue
    c = collections.Counter(m["stadium"]["id"] for m in dom)
    naj = dom[-1]["stadium"]["id"]  # obiekt OSTATNIEGO meczu u siebie (Barcelona: Montjuïc → znów Camp Nou)
    m = dom[-1]; st = m["stadium"]; tr = st.get("translations", {})
    wyn[kid] = {"nazwa": (tr.get("officialName") or tr.get("name") or {}).get("EN"), "miasto": ((st.get("city") or {}).get("translations", {}).get("name") or {}).get("EN"),
                "pojemnosc": st.get("capacity"), "lat": (st.get("geolocation") or {}).get("latitude"), "lon": (st.get("geolocation") or {}).get("longitude"),
                "mecze": c[naj], "ostatni": m["kickOffTime"]["date"], "zr": f"https://match.uefa.com/v5/matches?teamId={uid} (stadion {naj})"}
    if i % 40 == 0:
        print(i, len(wyn), flush=True)
json.dump(wyn, open(f"{KC}/stadiony_uefa.json", "w"), ensure_ascii=False, indent=1)
print("klubów z obiektem meczów u siebie:", len(wyn))
