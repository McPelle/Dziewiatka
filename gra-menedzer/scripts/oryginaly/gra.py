"""Stan danych gry dla kontroli oryginalności: drużyny (16 województw), ligi, pliki herbów.

API:
  wczytaj(odswiez=False) -> dict          — zrzut z `zrzut.ts` (kluby wpiętych województw: woj, poziom, liga, nazwa, herb, plik…)
  kluby_pipeline(woj) -> list[dict]       — drużyny województwa jeszcze niewpiętego (scripts/wojewodztwa/dane/<woj>/), te same pola
  WOJ_STARE / WOJ_NOWE / WOJ_PIPELINE     — 10 województw z danych ręcznych i 6 z generatora (slug katalogu pipeline'u)
  tozsamosc(nazwa) -> str                 — klucz „ten sam klub” (rezerwy → pierwsza drużyna, bez form prawnych, bez ogonków)
"""
from __future__ import annotations

import json, os, re, subprocess, sys

TU = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.dirname(os.path.dirname(TU))
WOJ_DIR = os.path.join(GRA, "scripts", "wojewodztwa")
sys.path.insert(0, WOJ_DIR)
from wspolne import norm, wczytaj_json  # noqa: E402  (moduły pipeline'u — tylko import, bez zmian)

WYNIK = os.environ.get("ORYGINALY_WYNIK", os.environ.get("DZ_SCRATCH", "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad") + "/oryginaly")
DANE = os.path.join(TU, "dane")
WOJ_STARE = ["dolnośląskie", "kujawsko-pomorskie", "lubuskie", "małopolskie", "opolskie", "podlaskie", "pomorskie",
             "śląskie", "warmińsko-mazurskie", "zachodniopomorskie"]
WOJ_PIPELINE = {"łódzkie": "lodzkie", "lubelskie": "lubelskie", "mazowieckie": "mazowieckie", "podkarpackie": "podkarpackie",
                "świętokrzyskie": "swietokrzyskie", "wielkopolskie": "wielkopolskie"}
WOJ_NOWE = list(WOJ_PIPELINE)
WSZYSTKIE = WOJ_STARE + WOJ_NOWE
FORMY = {"ks", "lks", "gks", "mks", "uks", "luks", "lzs", "glks", "mlks", "mgks", "kp", "fc", "sks", "ts", "rks", "glzs", "gls", "ulks",
         "kks", "zks", "oks", "pks", "wks", "cks", "mkp", "gkp", "lkp", "ksp", "sp", "klub", "sportowy", "gminny", "ludowy", "miejski"}
REZERWA = re.compile(r"\s+(II|III|IV|2|3)(?=\s|/|$)")


def woj_klucz(w: str) -> str:
    """'śląskie' / 'slaskie' / 'Śląskie' → 'śląskie' (nazwa jak w grze)."""
    n = norm(w).replace(" ", "-")
    for x in WSZYSTKIE:
        if norm(x).replace(" ", "-") == n:
            return x
    raise SystemExit(f"Nieznane województwo: {w} (dostępne: {', '.join(WSZYSTKIE)})")


def pierwsza(n: str) -> str | None:
    return re.sub(r"\s+", " ", REZERWA.sub("", n.replace("II/KS", "KS"))).strip() if REZERWA.search(n) else None


def rdzen(n: str) -> list[str]:
    s = re.sub(r"\([^)]*\)", " ", n)
    return [w for w in norm(s).split() if w not in FORMY and not re.fullmatch(r"\d+|ii|iii|iv", w)]


def tozsamosc(n: str) -> str:
    return " ".join(sorted(rdzen(pierwsza(n) or n)))


def wczytaj(odswiez=False) -> dict:
    os.makedirs(WYNIK, exist_ok=True)
    p = os.path.join(WYNIK, "zrzut.json")
    if odswiez or not os.path.exists(p):
        subprocess.run(["npx", "tsx", os.path.join(TU, "zrzut.ts"), p], cwd=GRA, check=True)
    return wczytaj_json(p)


def kluby_pipeline(woj: str) -> list[dict]:
    """Drużyny z danych pipeline'u (model.json, a gdy go brak — kluby.json + herby.json). Herb „oryginalny” = plik w assets."""
    d = os.path.join(WOJ_DIR, "dane", WOJ_PIPELINE[woj])
    m = wczytaj_json(os.path.join(d, "model.json"), {}) or {}
    kl = wczytaj_json(os.path.join(d, "kluby.json"), {}) or {}
    hw = wczytaj_json(os.path.join(d, "herby.json"), {}) or {}
    ligi = {}
    for kl_id, l in (m.get("ligi") or {}).items():
        for fid in l.get("druzyny", []):
            ligi.setdefault(fid, (l.get("nazwa") or kl_id, {"IV": 5, "V": 6, "OKR": 7, "A": 8, "B": 9, "C": 10}.get(l.get("kat"), 0)))
    out = []
    zrodla = (m.get("kluby") or {}) or kl
    for fid, k in zrodla.items():
        nazwa = k.get("nazwa") or k.get("nazwaZrodlo")
        h = hw.get(fid) or {}
        klucz = k.get("herb") if m else (h.get("klucz") if h.get("status") in ("nowy", "istnieje") else None)
        plik = os.path.join(GRA, "assets/herby", f"{klucz}.png") if klucz else None
        if plik and not os.path.exists(plik):
            plik = None
        liga, poz = ligi.get(fid, ("?", 0))
        out.append({"woj": woj, "poziom": poz, "liga": liga, "nazwa": nazwa, "miasto": k.get("miasto") or k.get("miejscowoscStadionu"),
                    "herb": klucz if plik else None, "plik": plik, "herbJak": k.get("herbZ") or ("pipeline: " + (h.get("zrodloTyp") or h.get("zrodlo") or h.get("status") or "brak")),
                    "zrodloHerbu": h.get("zrodlo"), "pierwsza": pierwsza(nazwa), "id": fid, "pipeline": True})
    return out


def wszystkie_kluby(dane: dict) -> list[dict]:
    """Drużyny 16 województw: wpięte z gry, pozostałe z pipeline'u."""
    kl = list(dane["kluby"])
    wpiete = {k["woj"] for k in kl}
    for w in WOJ_NOWE:
        if w not in wpiete:
            kl += kluby_pipeline(w)
    return kl
