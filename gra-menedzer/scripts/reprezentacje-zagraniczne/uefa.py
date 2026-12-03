"""Publiczne API uefa.com (match.uefa.com, comp.uefa.com — te same, z których korzysta strona): mecze reprezentacji UEFA
(Liga Narodów 2026/27, el. MŚ 2026, ME U-21 2027, ME U-19 2027, ME U-17 2027) → stadiony meczów domowych każdej kadry
(nazwa, miasto, pojemność, położenie), sędziowie; zgłoszone kadry (data ur., pozycja, numer, klub, część wzrostu/wagi).
Wynik: .dane/uefa_mecze.json, .dane/uefa_zawodnicy.json, .dane/uefa_druzyny.json."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import B, wiki
wiki.ODSTEP = 0.5
ROZ = [("A", 2014, 2027, "Liga Narodów UEFA 2026/27"), ("A", 17, 2026, "el. MŚ 2026 (UEFA)"), ("A", 3, 2028, "el. ME 2028"), ("U21", 13, 2027, "el. ME U-21 2027"),
       ("U19", 24, 2027, "el. ME U-19 2027"), ("U19", 24, 2026, "ME U-19 2026"), ("U17", 23, 2027, "el. ME U-17 2027"), ("U17", 23, 2026, "ME U-17 2026")]
mecze, zaw = [], {}
for kat, c, rok, nazwa in ROZ:
    o = 0
    while True:
        d = wiki.pobierz(f"https://match.uefa.com/v5/matches?competitionId={c}&seasonYear={rok}&limit=100&offset={o}&order=ASC")
        if not isinstance(d, list) or not d:
            break
        for m in d:
            st = m.get("stadium") or {}
            mecze.append({"kat": kat, "roz": nazwa, "id": m["id"], "data": (m.get("kickOffTime") or {}).get("date"), "status": m.get("status"),
                          "dom": (m.get("homeTeam") or {}).get("countryCode"), "gosc": (m.get("awayTeam") or {}).get("countryCode"),
                          "typDom": (m.get("homeTeam") or {}).get("teamTypeDetail"), "logo": (m.get("homeTeam") or {}).get("associationLogoUrl"),
                          "wynik": m.get("score", {}).get("total") if m.get("score") else None,
                          "stadion": {"id": st.get("id"), "nazwa": ((st.get("translations") or {}).get("officialName") or {}).get("EN") or ((st.get("translations") or {}).get("name") or {}).get("EN"),
                                      "miasto": (((st.get("city") or {}).get("translations") or {}).get("name") or {}).get("EN"), "kraj": st.get("countryCode"),
                                      "pojemnosc": st.get("capacity"), "lat": (st.get("geolocation") or {}).get("latitude"), "lon": (st.get("geolocation") or {}).get("longitude")} if st else None,
                          "sedziowie": [{"rola": r.get("role"), "nazwa": ((r.get("person") or {}).get("translations") or {}).get("name", {}).get("EN"), "kraj": (r.get("person") or {}).get("countryCode")} for r in m.get("referees") or []]})
        o += 100
        if len(d) < 100:
            break
    o = 0
    while True:
        d = wiki.pobierz(f"https://comp.uefa.com/v2/players?competitionId={c}&seasonYear={rok}&offset={o}&limit=100")
        if not isinstance(d, list) or not d:
            break
        for z in d:
            w = zaw.setdefault(z["id"], {k: v for k, v in z.items() if k not in ("translations", "imageUrl")})
            w.setdefault("_roz", [])
            if [kat, rok] not in w["_roz"]:
                w["_roz"].append([kat, rok])
        o += 100
        if len(d) < 100 or o > 6000:
            break
    print(nazwa, "mecze", len(mecze), "zawodnicy", len(zaw), flush=True)
json.dump(mecze, open(f"{B}/uefa_mecze.json", "w"), ensure_ascii=False)
json.dump(list(zaw.values()), open(f"{B}/uefa_zawodnicy.json", "w"), ensure_ascii=False)
ids = sorted({z.get("clubId") for z in zaw.values() if z.get("clubId")} | {z.get("nationalTeamId") for z in zaw.values() if z.get("nationalTeamId")})
druz = {}
for i in range(0, len(ids), 40):
    d = wiki.pobierz("https://comp.uefa.com/v2/teams?teamIds=" + ",".join(ids[i:i + 40]) + "&language=EN")
    for t in d or []:
        druz[t["id"]] = {k: t.get(k) for k in ("id", "internationalName", "countryCode", "teamTypeDetail", "associationLogoUrl", "teamCode")}
json.dump(druz, open(f"{B}/uefa_druzyny.json", "w"), ensure_ascii=False)
print("drużyn", len(druz))
