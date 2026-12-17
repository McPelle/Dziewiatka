#!/usr/bin/env python3
"""PRAWDZIWE zespoły sędziowskie UEFA z obsad meczów LM / LE / LK (publiczne API match.uefa.com — z niego korzysta uefa.com;
każdy mecz ma listę „referees” z rolami: REFEREE, ASSISTANT_REFEREE_ONE/TWO, FOURTH_OFFICIAL, VIDEO_ASSISTANT_REFEREE,
ASSISTANT_VIDEO_ASSISTANT_REFEREE, REFEREE_OBSERVER, UEFA_DELEGATE).

Sezony 2024/25, 2025/26 i 2026/27 (do dziś), od I rundy eliminacji do finału. Wynik (mały, do repo):
  surowe/uefa_zespoly.json = {
    "osoby": {id: [imię, nazwisko, kod kraju, "M"|"K"]},
    "sedziowie": {id sędziego głównego: {"mecze": n, "ostatni": "RRRR-MM-DD", "role": {rola: {id osoby: liczba meczów}}}},
    "role": {id osoby: {rola: liczba}},   # kto w jakiej roli pracował (pule federacji)
    "mecze": n, "zakres": "...", "zrodlo": "https://match.uefa.com/v5/matches?competitionId=…&seasonYear=…"
  }
Zespół sędziego = osoby, z którymi UEFA wyznaczała go najczęściej (gra bierze najczęstszych asystentów, 4. sędziego, VAR i AVAR).
Użycie (z katalogu gra-menedzer):  python3 -I scripts/sedziowie/zrodla/pobierz_uefa_obsady.py
Uczciwy User-Agent, pamięć podręczna (KE_DANE/cache albo scripts/kluby-europejskie/.dane/cache), odstęp 0,7 s."""
import collections, json, os, sys
TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(TU, "..", "..", "kluby-europejskie"))
import wiki  # noqa: E402

wiki.ODSTEP = 0.7
ROLE = {"REFEREE": "glowny", "ASSISTANT_REFEREE_ONE": "as", "ASSISTANT_REFEREE_TWO": "as", "FOURTH_OFFICIAL": "czwarty",
        "VIDEO_ASSISTANT_REFEREE": "var", "ASSISTANT_VIDEO_ASSISTANT_REFEREE": "avar", "REFEREE_OBSERVER": "obserwator", "UEFA_DELEGATE": "delegat"}
osoby, sedz, role = {}, {}, collections.defaultdict(collections.Counter)
n_meczow = 0
for comp in (1, 14, 2019):
    for sezon in (2025, 2026, 2027):
        off = 0
        while True:
            d = wiki.pobierz(f"https://match.uefa.com/v5/matches?competitionId={comp}&seasonYear={sezon}&limit=100&offset={off}&order=ASC")
            if not isinstance(d, list) or not d:
                break
            for m in d:
                refs = m.get("referees") or []
                if not refs:
                    continue
                gl = None
                ludzie = []
                for r in refs:
                    p = r.get("person") or {}
                    t = p.get("translations") or {}
                    rola = ROLE.get(r.get("role"))
                    if not rola or not p.get("id"):
                        continue
                    osoby[p["id"]] = [(t.get("firstName") or {}).get("EN", "").strip(), (t.get("lastName") or {}).get("EN", "").strip(),
                                      p.get("countryCode") or "", "K" if p.get("gender") == "FEMALE" else "M"]
                    role[p["id"]][rola] += 1
                    ludzie.append((rola, p["id"]))
                    if rola == "glowny":
                        gl = p["id"]
                if not gl:
                    continue
                n_meczow += 1
                data = ((m.get("kickOffTime") or {}).get("date") or "")[:10]
                s = sedz.setdefault(gl, {"mecze": 0, "ostatni": "", "role": {}})
                s["mecze"] += 1
                s["ostatni"] = max(s["ostatni"], data)
                for rola, pid in ludzie:
                    if pid != gl:
                        s["role"].setdefault(rola, collections.Counter())[pid] += 1
            off += 100
            if len(d) < 100:
                break
        print(f"rozgrywki {comp} sezon {sezon}: meczów z obsadą {n_meczow}, osób {len(osoby)}", flush=True)
wyj = {"osoby": osoby, "sedziowie": {k: {**v, "role": {r: dict(c.most_common()) for r, c in v["role"].items()}} for k, v in sedz.items()},
       "role": {k: dict(v) for k, v in role.items()}, "mecze": n_meczow, "zakres": "LM, LE, LK: sezony 2024/25, 2025/26, 2026/27 (stan na dzień pobrania)",
       "zrodlo": "https://match.uefa.com/v5/matches?competitionId={1|14|2019}&seasonYear={2025|2026|2027}"}
with open(os.path.join(TU, "surowe", "uefa_zespoly.json"), "w", encoding="utf-8") as f:
    json.dump(wyj, f, ensure_ascii=False, separators=(",", ":"))
print("meczów", n_meczow, "sędziów głównych", len(sedz), "osób", len(osoby))
