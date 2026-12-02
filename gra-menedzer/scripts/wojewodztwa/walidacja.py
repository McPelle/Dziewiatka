"""Etap „walidacja”: liczba drużyn w grupach = źródło, brak duplikatów, każdy klub ma miejscowość, raport braków
→ dane/<woj>/raport.txt (oraz wydruk)."""
import os, re
from collections import Counter
from wspolne import DANE, GRA, log, wczytaj_json, norm, pobierz, html_tekst
import html as _html


def etap_walidacja(woj, kf, odswiez=False):
    d = os.path.join(DANE, woj)
    st = wczytaj_json(os.path.join(d, "struktura.json")); m = wczytaj_json(os.path.join(d, "model.json"))
    if not st or not m:
        log("brak struktury/modelu — uruchom wcześniejsze etapy"); return
    R, bledy = [], 0
    R.append(f"RAPORT GENERATORA — {kf['woj']} (sezon 2026/2027)\nŹródło struktury: {st['zrodlo']}\n")
    R.append("1. GRUPY (liczba drużyn: gra / źródło)")
    zr = {f"{l['katalog']}/{l['grupa']}": l for l in st["ligi"]}
    for k, l in m["ligi"].items():
        n_zr = zr[k]["liczba"]; n_gra = len(l["druzyny"])
        mecze = zr[k].get("mecze"); oczek = n_zr * (n_zr - 1) if n_zr else 0
        uw = "" if n_gra == n_zr else "  <-- NIEZGODNE"
        if mecze is not None and oczek and mecze not in (oczek, oczek // 2):
            uw += f"  (terminarz: {mecze} meczów, oczekiwano {oczek // 2} lub {oczek})"
        bledy += n_gra != n_zr
        R.append(f"   {l['nazwa']:<55} {n_gra:>3} / {n_zr:<3}{uw}")
    # porównanie z oficjalnymi terminarzami ZPN (gdy podane w konfiguracji: tabeleZpn)
    if kf.get("tabeleZpn"):
        R.append("   — kontrola z oficjalnymi terminarzami ZPN (liczba drużyn: gra / ZPN):")
        for k, url in kf["tabeleZpn"].items():
            n_zpn, uzyty = None, ""
            for suf in ("-1.html", ".html", "-RW-1.html", "-RW.html"):
                tx = pobierz(url + suf, os.path.join(d, "cache"))
                if tx:
                    s = _html.unescape(re.sub(r"<[^>]+>", "|", tx)); s = re.sub(r"\|\s*\|+", "|", s)
                    dr = set()
                    for a, b in re.findall(r"\|\d+\|([^|]+)\| - \|([^|]+)\|", s):
                        dr.add(a.strip()); dr.add(b.strip())
                    dr.discard("pauza"); dr.discard("PAUZA")
                    n_zpn, uzyty = len(dr), url + suf
                    break
            if k in m["ligi"]:
                n_gra = len(m["ligi"][k]["druzyny"])
                uw = "" if n_zpn == n_gra else ("  <-- RÓŻNICA" if n_zpn is not None else "  (brak strony ZPN)")
                R.append(f"   {m['ligi'][k]['nazwa']:<55} {n_gra:>3} / {n_zpn if n_zpn is not None else '?':<3}{uw}")
    pominiete = [k for k in zr if k not in m["ligi"]]
    if pominiete:
        R.append(f"   pominięte grupy (konfiguracja „pominGrupy”): {', '.join(pominiete)}")
    R.append(f"   puchary ZPN/podokręgów w źródle: {', '.join(p['etykieta'] or p['url'].rstrip('/').split('/')[-1] for p in m['puchary']) or 'brak'}")
    # duplikaty
    kl = m["kluby"]
    nazwy = Counter(c["nazwa"] for c in kl.values())
    dup = [n for n, c in nazwy.items() if c > 1]
    w_grupach = Counter(fid for l in m["ligi"].values() for fid in l["druzyny"])
    wielo = [kl[f]["nazwa"] for f, c in w_grupach.items() if c > 1]
    R.append(f"\n2. DUPLIKATY: nazwy {len(dup)} {dup[:10]}; klub w kilku grupach {len(wielo)} {wielo[:10]}")
    kol = [f"{c['nazwaZrodlo']} → {c['nazwa']}" for c in kl.values() if c.get("kolizja")]
    R.append(f"   kolizje z klubami innych województw (doprecyzowano nazwą miejscowości): {len(kol)}" + ("".join(f"\n     {x}" for x in kol)))
    bledy += len(dup) + len(wielo)
    # kompletność
    n = len(kl)
    def ile(f): return sum(1 for c in kl.values() if f(c))
    brak_m = [c["nazwa"] for c in kl.values() if not c.get("miasto")]
    brak_geo = [c["nazwa"] for c in kl.values() if c.get("miasto") and not c.get("lat")]
    bledy += len(brak_m)
    R.append(f"\n3. KOMPLETNOŚĆ ({n} klubów)")
    for et, f in (("miejscowość", lambda c: c.get("miasto")), ("współrzędne miejscowości", lambda c: c.get("lat")),
                  ("stadion (nazwa)", lambda c: c.get("stadion")), ("adres obiektu", lambda c: c.get("adres")),
                  ("pojemność", lambda c: c.get("pojemnosc")), ("wymiary boiska", lambda c: c.get("wymiary")),
                  ("rok założenia", lambda c: c.get("rok")), ("artykuł Wikipedii", lambda c: c.get("wiki")),
                  ("barwy (Wikipedia)", lambda c: c.get("barwy")), ("barwy z herbu", lambda c: c.get("barwyHerbu")),
                  ("komplety strojów", lambda c: c.get("stroje")), ("przydomek", lambda c: c.get("przydomek")),
                  ("herb", lambda c: c.get("herb"))):
        R.append(f"   {et:<28} {ile(f):>4}/{n}  ({100 * ile(f) // max(n, 1)}%)")
    R.append(f"   BEZ miejscowości: {brak_m or '—'}")
    R.append(f"   bez współrzędnych: {brak_geo or '—'}")
    R.append(f"   bez herbu: {sorted(c['nazwa'] for c in kl.values() if not c.get('herb'))}")
    R.append(f"   bez stadionu w protokołach: {sorted(c['nazwa'] for c in kl.values() if not c.get('stadion'))}")
    # ścieżki
    R.append(f"\n4. ŚCIEŻKI KARIERY ({len(m['sciezki'])})")
    for s in m["sciezki"]:
        R.append(f"   {s['nazwa']:<45} " + " → ".join(m["ligi"][x]["nazwa"] for x in s["ligi"]))
    # konfiguracja / regulaminy
    R.append("\n5. REGULAMINY I KONFIGURACJA")
    R.append(f"   ZPN: {kf.get('zpn', {}).get('zrodlo', 'BRAK')}")
    R.append(f"   reguły awansów: {', '.join(kf.get('reguly', {})) or 'BRAK (gra użyje zasad domyślnych)'}")
    for b in kf.get("braki", []):
        R.append(f"   BRAK: {b}")
    # stadiony 3D
    st3 = wczytaj_json(os.path.join(GRA, "scripts/stadiony/dane/status.json"), {}) or {}
    if st3:
        ok = sum(1 for c in kl.values() if st3.get(c["nazwa"]) == "ok")
        R.append(f"\n6. STADIONY 3D (OSM, scripts/stadiony): {ok}/{n} klubów z prawdziwym otoczeniem")
    R.append(f"\nBŁĘDY KRYTYCZNE: {bledy}")
    tekst = "\n".join(R) + "\n"
    open(os.path.join(d, "raport.txt"), "w", encoding="utf-8").write(tekst)
    log(tekst)
