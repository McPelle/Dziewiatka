"""Raport HTML/JSON: województwo × % oryginalnych herbów, % zweryfikowanych nazw klubów, % lig z oryginalną nazwą + listy braków."""
from __future__ import annotations

import html, json, os
from collections import defaultdict

from gra import WYNIK, WOJ_STARE, WOJ_NOWE, WSZYSTKIE, DANE

KRYT = ("pusty", "tło", "niska", "zdublowany")


def _p(a, b):
    return round(100 * a / b, 1) if b else None


def zapisz(wynik, kluby, dane):
    os.makedirs(WYNIK, exist_ok=True)
    tab = defaultdict(lambda: defaultdict(int))
    braki_h, braki_n, braki_l = [], [], []
    if "herby" in wynik["etapy"]:
        for k in kluby:
            t = tab[k["woj"]]
            t["druzyny"] += 1
            if k["status"] == "oryginalny":
                t["herbOryg"] += 1
                if not [u for u in k["uwagi"] if u.startswith(KRYT)]:
                    t["herbOk"] += 1
            if k.get("duplikatZ"):
                t["herbDup"] += 1
            u = ([f"GENEROWANY (HerbGen)"] if k["status"] == "generowany" else []) + k["uwagi"]
            if u:
                braki_h.append((k["woj"], k["liga"], k["nazwa"], "; ".join(u), k.get("herb") or ""))
    nz = wynik.get("nazwy") or {}
    for kl, r in (nz.get("kluby") or {}).items():
        t = tab[r["woj"]]
        t["nazwySpr"] += 1
        if r["status"] in ("zweryfikowana", "wariant"):
            t["nazwyOk"] += 1
        if r.get("pelna"):
            t["pelne"] += 1
        if r["status"] != "zweryfikowana":
            braki_n.append((r["woj"], r["liga"], kl.split("|", 1)[1], r["status"] + (f" — w źródle: „{r['wariant']}”" if r.get("wariant") else ""), r.get("zrodlo") or ""))
    lg = wynik.get("ligi") or {}
    for r in lg.get("ligi", []):
        t = tab[r["woj"]]
        t["ligi"] += 1
        if r.get("oficjalna") and r["oficjalna"] != r["nazwa"]:
            t["ligiOryg"] += 1
        if r["status"].startswith("potwierdzona"):
            t["ligiPotw"] += 1
        if not r["status"].startswith("potwierdzona"):
            braki_l.append((r["woj"], r["poziom"], r["nazwa"], r.get("oficjalna") or "—", r["status"] + (f"; błąd znaków {r['bladZnakow']}" if r.get("bladZnakow") else "")))
    wiersze = []
    for w in WSZYSTKIE:
        t = tab[w]
        wiersze.append({"woj": w, "grupa": "10 z danych ręcznych" if w in WOJ_STARE else "6 z generatora",
                        "druzyny": t["druzyny"], "herbOryginalny%": _p(t["herbOryg"], t["druzyny"]), "herbBezZastrzezen%": _p(t["herbOk"], t["druzyny"]),
                        "herbyZdublowane": t["herbDup"], "nazwyZweryfikowane%": _p(t["nazwyOk"], t["nazwySpr"]), "pelneNazwy": t["pelne"],
                        "ligi": t["ligi"], "ligiZOryginalnaNazwa%": _p(t["ligiOryg"], t["ligi"]), "ligiPotwierdzoneZPN%": _p(t["ligiPotw"], t["ligi"])})
    out = {"czas": wynik["czas"], "tabela": wiersze,
           "herby": {"lista": [dict(zip(("woj", "liga", "nazwa", "uwagi", "klucz"), x)) for x in braki_h]},
           "nazwy": {"braki": [dict(zip(("woj", "liga", "nazwa", "status", "zrodlo"), x)) for x in braki_n],
                     "duplikaty": nz.get("duplikaty", []), "pisownie": nz.get("pisownie", [])},
           "ligi": {"braki": [dict(zip(("woj", "poziom", "nazwa", "oficjalna", "status"), x)) for x in braki_l], "poprawki": lg.get("poprawki", []),
                    "wszystkie": lg.get("ligi", [])},
           "przekazanie": PRZEKAZANIE}
    json.dump(out, open(os.path.join(WYNIK, "raport.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    for nazwa, lst in (("herby", braki_h), ("nazwy", braki_n), ("ligi", braki_l)):
        with open(os.path.join(WYNIK, f"braki-{nazwa}.txt"), "w", encoding="utf-8") as f:
            for x in sorted(lst, key=lambda x: [str(y) for y in x]):
                f.write(" | ".join(str(y) for y in x) + "\n")
    _html(out)
    eksport_pipeline(kluby, nz, lg, wynik["etapy"])
    print(f"raport → {WYNIK}/raport.html, raport.json, braki-herby.txt, braki-nazwy.txt, braki-ligi.txt")


def eksport_pipeline(kluby, nz, lg, etapy):
    """Wyniki dla 6 województw z generatora: scripts/oryginaly/dane/dla_pipeline/<slug>.json (czyta je pipeline / drugi agent)."""
    from gra import WOJ_PIPELINE
    from wspolne import wczytaj_json, zapisz_json
    d = os.path.join(DANE, "dla_pipeline"); os.makedirs(d, exist_ok=True)
    for w, slug in WOJ_PIPELINE.items():
        p = os.path.join(d, slug + ".json")
        stare = wczytaj_json(p, {}) or {}
        out = {"woj": w, "opis": "Wyniki scripts/oryginaly/sprawdz.py — do wykorzystania przez scripts/wojewodztwa (herby, nazwy, ligi).",
               "herby": stare.get("herby", []), "nazwy": stare.get("nazwy", []), "ligi": stare.get("ligi", [])}
        if "herby" in etapy:
            out["herby"] = [{"id": k.get("id"), "nazwa": k["nazwa"], "liga": k["liga"], "klucz": k.get("herb"), "status": k["status"], "uwagi": k["uwagi"],
                             "duplikatZ": k.get("duplikatZ", []), "jakosc": k.get("jakosc")} for k in kluby if k["woj"] == w and (k["status"] != "oryginalny" or k["uwagi"])]
        if nz.get("kluby"):
            out["nazwy"] = [{"nazwa": kl.split("|", 1)[1], **r} for kl, r in nz["kluby"].items() if r["woj"] == w and r["status"] != "zweryfikowana"]
        if lg.get("ligi"):
            out["ligi"] = [r for r in lg["ligi"] if r["woj"] == w]
        zapisz_json(p, out)


PRZEKAZANIE = ("6 województw z generatora (łódzkie, lubelskie, mazowieckie, podkarpackie, świętokrzyskie, wielkopolskie): poprawki nie są "
               "wpisywane do plików gry tym narzędziem. Pipeline województw korzysta ze wspólnego modułu scripts/oryginaly "
               "(herby_jakosc.ocena/slaby/odcisk — kontrola jakości i duplikatów, zrodla.herb_wiki/herb_futbolowo/infoboks — kandydaci z "
               "licencją i źródłem, zrodla.przygotuj = ten sam proces wycinania co etap `herby`) oraz z danych "
               "scripts/oryginaly/dane/dla_pipeline/<woj>.json (lista drużyn z uwagami: herb generowany/zdublowany/słaby, nazwy "
               "nieznalezione w tabelach, ligi bez potwierdzonej nazwy). Herby 6 nowych województw prowadzi osobny agent (podział koordynatora).")


def _html(out):
    e = html.escape
    def pc(v):
        if v is None:
            return "<td class=n>—</td>"
        c = "ok" if v >= 98 else ("sr" if v >= 85 else "zle")
        return f"<td class={c}>{v:.1f}%</td>"
    r = ["<!DOCTYPE html><html lang=pl><meta charset=utf-8><title>Dziewiątka — oryginalność herbów, nazw klubów i lig</title>",
         "<style>body{font:14px system-ui;background:#0f1713;color:#e8efe9;margin:24px}table{border-collapse:collapse;margin:12px 0}"
         "td,th{border:1px solid #2c3b33;padding:4px 8px;text-align:right}th{background:#1b2a22}td:first-child,th:first-child{text-align:left}"
         ".ok{background:#1f5133}.sr{background:#5a4c18}.zle{background:#6a2222}.n{color:#777}details{margin:8px 0}summary{cursor:pointer;font-weight:600}"
         "code{color:#9fd3b0}.l td{text-align:left;font-size:12px}</style>",
         f"<h1>Oryginalność: herby, nazwy klubów, nazwy lig</h1><p>Stan: {e(out['czas'])}. Drużyny od IV ligi w dół (z rezerwami). "
         "Herb oryginalny = plik herbu (nie HerbGen); „bez zastrzeżeń” = bez krytycznych uwag (pusty obraz, niewycięte tło, niska rozdzielczość źródła, "
         "ten sam herb u innego klubu). Nazwa zweryfikowana = drużyna w tabeli grupy 2026/27 (regiowyniki.pl / systemy ZPN). "
         "Liga z oryginalną nazwą = nazwa oficjalna wg ZPN (z ewentualnym sponsorem) zamiast nazwy roboczej; potwierdzona = sponsor+szczebel znalezione na stronie ZPN.</p>",
         "<table><tr><th>województwo</th><th>grupa</th><th>drużyny</th><th>herb oryginalny</th><th>herb bez zastrzeżeń</th><th>herby zdublowane</th>"
         "<th>nazwy zweryfikowane</th><th>pełne nazwy (Wikipedia)</th><th>ligi</th><th>ligi z oryginalną nazwą</th><th>potwierdzone na stronie ZPN</th></tr>"]
    for w in out["tabela"]:
        r.append(f"<tr><td>{e(w['woj'])}</td><td>{e(w['grupa'])}</td><td>{w['druzyny']}</td>{pc(w['herbOryginalny%'])}{pc(w['herbBezZastrzezen%'])}"
                 f"<td>{w['herbyZdublowane']}</td>{pc(w['nazwyZweryfikowane%'])}<td>{w['pelneNazwy']}</td><td>{w['ligi']}</td>{pc(w['ligiZOryginalnaNazwa%'])}{pc(w['ligiPotwierdzoneZPN%'])}</tr>")
    r.append("</table>")
    r.append(f"<h2>Przekazanie dla generatora województw</h2><p>{e(out['przekazanie'])}</p>")
    def lista(tyt, rows, kol):
        r.append(f"<details><summary>{e(tyt)} ({len(rows)})</summary><table class=l><tr>" + "".join(f"<th>{e(k)}</th>" for k in kol) + "</tr>")
        for x in rows[:3000]:
            r.append("<tr>" + "".join(f"<td>{e(str(x.get(k, '')))}</td>" for k in kol) + "</tr>")
        r.append("</table></details>")
    lista("Herby — braki i uwagi", out["herby"]["lista"], ["woj", "liga", "nazwa", "uwagi", "klucz"])
    lista("Nazwy klubów — niezweryfikowane / inna pisownia w źródle", out["nazwy"]["braki"], ["woj", "liga", "nazwa", "status", "zrodlo"])
    lista("Nazwy — ten sam klub pod różnymi nazwami w grze", [{"warianty": " / ".join(f"{a} ({b})" for a, b in d)} for d in out["nazwy"]["duplikaty"]], ["warianty"])
    lista("Nazwy — rozbieżne pisownie w słownikach gry", [{**p, "wGrze": ", ".join(p["wGrze"])} for p in out["nazwy"]["pisownie"]], ["plik", "klucz", "wGrze"])
    lista("Ligi — niepotwierdzone / bez nazwy oficjalnej", out["ligi"]["braki"], ["woj", "poziom", "nazwa", "oficjalna", "status"])
    lista("Ligi — wprowadzone poprawki", out["ligi"]["poprawki"], ["liga", "bylo", "jest", "powod"])
    zr = os.path.join(DANE, "herby_zrodla.json")
    if os.path.exists(zr):
        z = json.load(open(zr, encoding="utf-8"))
        lista("Herby — wprowadzone (źródło, licencja)", [{"klucz": k, **v} for k, v in z.items()], ["klub", "woj", "klucz", "tryb", "zrodlo", "licencja"])
    r.append("</html>")
    open(os.path.join(WYNIK, "raport.html"), "w", encoding="utf-8").write("\n".join(r))
