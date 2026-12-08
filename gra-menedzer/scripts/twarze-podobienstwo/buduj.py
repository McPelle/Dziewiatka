"""Twarze na podobieństwo — krok 4: budowa pliku danych gry src/data/cechyRealnych.ts (BEZ zdjęć, bez źródeł w UI).

Łączy: cache/osoby.json (dane gry: wiek, kraj, wzrost i waga), cache/wikidane.json (cechy strukturalne Wikidanych),
potwierdzone.json (cechy z tekstów Wikipedii po przeglądzie zdań z cache/teksty_trafienia.json).
Zasady:
  * cecha trafia do gry tylko, gdy źródło podaje ją wprost; niepewne — pomijane (zostaje DNA);
  * karnacja NIE jest ustawiana wprost — z obywatelstw / kraju w sporcie powstaje lista `pochodzenie`, która
    w grze tylko poszerza rozkład losowania (mieszane pochodzenie), a miejsce urodzenia samo w sobie nie wystarcza;
  * imiennicy (ten sam klucz, różne daty urodzenia) — zostają tylko cechy zgodne u obu;
  * w pliku gry nie ma URL-i ani nazw źródeł (te są w cache/raport.json).

  python3 scripts/twarze-podobienstwo/buduj.py
"""
from __future__ import annotations

import json, os, re, unicodedata
from collections import Counter, defaultdict

TU = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.abspath(os.path.join(TU, "..", ".."))
OSOBY = os.path.join(TU, "cache", "osoby.json")
WIKIDANE = os.path.join(TU, "cache", "wikidane.json")
POTW = os.path.join(TU, "potwierdzone.json")
TRAF = os.path.join(TU, "cache", "teksty_trafienia.json")
RAPORT = os.path.join(TU, "cache", "raport.json")
DOCEL = os.path.join(GRA, "src", "data", "cechyRealnych.ts")
TWARZ = os.path.join(GRA, "src", "engine", "karnacja.ts")  # regiony karnacji: AFRYKA, AZJA, POLUDNIE


def norm_nazwy(t: str) -> str:
    """Jak normNazwy w twarzParametry.ts: małe litery, NFKD bez znaków łączących, ł→l, bez spacji i myślników."""
    t = unicodedata.normalize("NFKD", t.lower())
    t = "".join(c for c in t if not ("̀" <= c <= "ͯ"))
    return re.sub(r"[\s-]", "", t.replace("ł", "l"))


def grupy_regionow() -> dict[str, re.Pattern]:
    """Te same wyrażenia co w engine/karnacja.ts (AFRYKA, AZJA, POLUDNIE) — jedno źródło prawdy."""
    src = open(TWARZ, encoding="utf-8").read()
    out = {}
    for g in ("AFRYKA", "AZJA", "POLUDNIE"):
        m = re.search(rf"export const {g} = /(.*?)/;", src)
        out[g] = re.compile(m.group(1)) if m else re.compile(r"(?!)")
    return out


def region(kraj: str, G) -> str:
    for g in ("AFRYKA", "AZJA", "POLUDNIE"):
        if G[g].search(kraj or ""):
            return g
    return "EUROPA"


WLOSY_WD = {  # P1884 (etykieta en) → kolor bazowy (paleta KOLORY_WLOSOW w twarzParametry.ts)
    "black hair": "#16110d", "black": "#16110d", "dark brown hair": "#2a1d14", "brown hair": "#3d2b1c", "brown": "#3d2b1c",
    "light brown hair": "#5b3f26", "chestnut hair": "#5b3f26", "auburn hair": "#6e3420", "blond": "#a27b48", "blond hair": "#a27b48",
    "dark blond hair": "#7c5a35", "light blond hair": "#cdb07a", "platinum blond": "#d8c49a", "red hair": "#8c401f", "ginger": "#8c401f",
    "red": "#8c401f", "strawberry blond": "#a8673a",
}
LYSY_WD = {"bald", "baldness", "bald head", "shaved head"}
ZAROST_WD = {"beard": 3, "full beard": 3, "stubble": 1, "goatee": 4, "moustache": 6, "mustache": 6, "chevron moustache": 6, "clean-shaven": 0}
OCZY_WD = {"blue": "#3c5f7d", "blue eyes": "#3c5f7d", "light blue": "#6d8aa8", "brown": "#4b3424", "brown eyes": "#4b3424", "dark brown": "#2f2a26",
           "green": "#5a7a5a", "green eyes": "#5a7a5a", "hazel": "#7a8a6a", "hazel eyes": "#7a8a6a", "grey": "#6d8aa8", "gray": "#6d8aa8",
           "grey eyes": "#6d8aa8", "gray eyes": "#6d8aa8", "black eyes": "#2f2a26"}


def bmi(w, k):
    if not w or not k:
        return None
    if not (150 <= w <= 210 and 50 <= k <= 125):
        return None
    return round(k / (w / 100) ** 2, 1)


def main():
    G = grupy_regionow()
    osoby = json.load(open(OSOBY, encoding="utf-8"))
    wd = {(w["nazwa"], w.get("ur")): w for w in json.load(open(WIKIDANE, encoding="utf-8"))} if os.path.exists(WIKIDANE) else {}
    potw = json.load(open(POTW, encoding="utf-8")) if os.path.exists(POTW) else []
    przyd_ix = defaultdict(list)
    if os.path.exists(os.path.join(TU, "cache", "przydomki.json")):
        for p in json.load(open(os.path.join(TU, "cache", "przydomki.json"), encoding="utf-8")):
            przyd_ix[(p["nazwa"], p.get("ur"))].append(p)
    potw_ix = defaultdict(list)
    for p in potw:
        potw_ix[(p["nazwa"], p.get("ur"))].append(p)

    # pochodzenie z kategorii artykułów („… pochodzenia nigeryjskiego”, „… of Ghanaian descent”) — jawne, strukturalne
    poch_kat = defaultdict(set)
    if os.path.exists(TRAF):
        for t in json.load(open(TRAF, encoding="utf-8")):
            if t.get("cecha") == "pochodzenie" and t.get("wartosc"):
                poch_kat[(t["nazwa"], t.get("ur"))].add(t["wartosc"])

    wpisy: dict[str, dict[str | None, dict]] = defaultdict(dict)  # klucz → ur → cechy
    zrodla = defaultdict(dict)  # (klucz, ur) → cecha → źródło (do raportu, nie do gry)
    stat = Counter()
    for o in osoby:
        k = norm_nazwy(o["nazwa"].replace(" ", ""))
        ur = o.get("ur")
        if ur in wpisy[k]:
            continue  # ta sama osoba w kilku zestawieniach (np. klub + kadra) — pierwszy wpis (dane ligowe) wygrywa
        c: dict = {}
        z: dict = {}
        w = wd.get((o["nazwa"], ur))
        # wzrost i waga → BMI (twarz: tusza/szczupłość). Dane gry (sprawdzone źródła) mają pierwszeństwo.
        b = bmi(o.get("wzrost"), o.get("waga"))
        if b:
            z["bmi"] = "dane gry (budowa-realna / kadry)"
        elif w:
            b = bmi(w.get("wzrost") or o.get("wzrost"), w.get("masa"))
            if b:
                z["bmi"] = f"wikidata {w['q']} P2048/P2067"
        if b:
            c["bmi"] = b
        if w:
            wl = [x.lower() for x in w.get("wlosy", [])]
            for x in wl:
                if x in LYSY_WD:
                    c["lysy"] = 1
                    z["lysy"] = f"wikidata {w['q']} P1884"
                elif x in WLOSY_WD and "wlosy" not in c:
                    c["wlosy"] = WLOSY_WD[x]
                    z["wlosy"] = f"wikidata {w['q']} P1884 ({x})"
                elif x not in WLOSY_WD:
                    stat["wd_wlosy_nieznane:" + x] += 1
            for x in (v.lower() for v in w.get("zarost", [])):
                if x in ZAROST_WD:
                    c["zarost"] = ZAROST_WD[x]
                    z["zarost"] = f"wikidata {w['q']} P8852 ({x})"
            for x in (v.lower() for v in w.get("oczy", [])):
                if x in OCZY_WD:
                    c["oczy"] = OCZY_WD[x]
                    z["oczy"] = f"wikidata {w['q']} P1340 ({x})"
            # pochodzenie: obywatelstwa i kraj w sporcie (miejsce urodzenia samo NIE wystarcza — emigracja, repatriacja)
            rk = region(o["kraj"], G)
            kand = set(w.get("obywatelstwa", []) + w.get("krajSport", [])) | poch_kat.get((o["nazwa"], ur), set())
            # obywatelstwo dawnej metropolii (np. Portugalia u piłkarza z Gwinei Bissau, Francja u Senegalczyka) jest administracyjne,
            # nie mówi o przodkach — dla narodowości z Afryki/Azji nie dokładamy krajów z Europy i Południa Europy/Ameryki
            poch = sorted({p for p in kand if p and p != o["kraj"] and region(p, G) not in ("EUROPA", rk)
                           and not (rk in ("AFRYKA", "AZJA") and region(p, G) == "POLUDNIE")})
            if poch:
                c["pochodzenie"] = poch
                z["pochodzenie"] = f"wikidata {w['q']} P27/P1532 + kategorie artykułów: {sorted(poch_kat.get((o['nazwa'], ur), set()))}"
        for p in przyd_ix.get((o["nazwa"], ur), []):  # przydomki z Wikidanych (P1449) opisujące wygląd — przydomki.py
            c.setdefault(p["cecha"], p["wartosc"])
            z.setdefault(p["cecha"], f"wikidata {p['q']} P1449 („{p['przydomek']}”)")
        for p in potw_ix.get((o["nazwa"], ur), []):
            c[p["cecha"]] = p["wartosc"]
            z[p["cecha"]] = f"tekst: {p.get('artykul', '')} — „{p.get('dowod', '')[:160]}”"
        wpisy[k][ur] = c
        zrodla[(k, ur)] = z

    dane: dict[str, dict] = {}
    imiennicy = 0
    for k, po_ur in wpisy.items():
        lista = [c for c in po_ur.values()]
        if len(lista) == 1:
            c = lista[0]
        else:  # imiennicy: tylko cechy identyczne u wszystkich
            imiennicy += 1
            wsp = set.intersection(*(set(x) for x in lista))
            c = {f: lista[0][f] for f in wsp if all(x[f] == lista[0][f] for x in lista)}
        if c:
            dane[k] = c
    for c in dane.values():
        for f in c:
            stat["cecha:" + f] += 1
    stat["osob_z_cechami"] = len(dane)
    stat["osob_lacznie"] = len({norm_nazwy(o["nazwa"].replace(" ", "")) for o in osoby})
    stat["klucze_imiennikow"] = imiennicy
    stat["wikidane_dopasowane"] = len(wd)

    tekst = json.dumps(dane, ensure_ascii=False, separators=(",", ":"), sort_keys=True)
    ts = f"""// WYGENEROWANE: scripts/twarze-podobienstwo/buduj.py — nie edytuj ręcznie (README tamże).
// Cechy wyglądu REALNYCH osób (Ekstraklasa, 1. i 2. Liga, trenerzy, kadry Polski i reprezentacji rywali) do twarzy 3D
// generowanych NA PODOBIEŃSTWO — BEZ ŻADNYCH ZDJĘĆ (zasada użytkownika). Tylko dane podane wprost w publicznych źródłach
// tekstowych / strukturalnych; czego źródło nie podaje — zostaje z DNA osoby. Źródeł nie pokazujemy w grze
// (lista źródeł każdej cechy: scripts/twarze-podobienstwo/cache/raport.json).
// Klucz: znormalizowane imię+nazwisko (jak normNazwy w ui/three/twarzParametry.ts), np. „Jan Kowalski” → "jankowalski".
// Moduł danych — nie importuje silnika ani UI (bez cykli).
export interface CechyRealne {{
  /** karnacja wprost 0 (bardzo jasna) … 7 (bardzo ciemna) — NIE ustawiana przez generator (tylko ręcznie, gdy źródło podaje) */
  skora?: number;
  /** kraje pochodzenia (obywatelstwa, kraj w sporcie) z innego regionu niż narodowość w grze — poszerzają rozkład karnacji */
  pochodzenie?: string[];
  /** kolor włosów "#rrggbb" */
  wlosy?: string;
  /** długość włosów 0 (ogolone) … 3 (długie) */
  dlugosc?: number;
  /** 0 pełne owłosienie … 1 łysy */
  lysy?: number;
  /** 0 gładko, 1 kilkudniowy, 2 krótka broda, 3 pełna broda, 4 kozia bródka, 5 wąsy + kilkudniowy, 6 wąsy */
  zarost?: number;
  /** fryzura (kod ParametryTwarzy.fryzura): 4 loki/afro, 5 dredy, 6 długie związane (kok/kucyk) */
  fryzura?: number;
  /** kolor oczu "#rrggbb" */
  oczy?: string;
  /** okulary na co dzień: 1 cienkie metalowe, 2 grube oprawki, 3 prostokątne */
  okulary?: number;
  /** tatuaże na rękach: 1 jedna ręka, 2 obie */
  tatuaze?: number;
  /** BMI z prawdziwego wzrostu i wagi — tusza / szczupłość twarzy */
  bmi?: number;
}}

export const CECHY_REALNYCH: Record<string, CechyRealne> = JSON.parse({json.dumps(tekst, ensure_ascii=False)});

let wlaczone = true;
/** Czy cechy realnych osób są włączone (wyłączane tylko w narzędziach: zrzuty „przed/po”, testy). */
export function cechyRealneWlaczone(): boolean {{ return wlaczone; }}
export function ustawCechyRealne(v: boolean): void {{ wlaczone = v; }}
"""
    open(DOCEL, "w", encoding="utf-8").write(ts)
    raport = {"statystyka": dict(sorted(stat.items())),
              "zrodla": {f"{k}|{ur}": z for (k, ur), z in zrodla.items() if z}}
    json.dump(raport, open(RAPORT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(json.dumps(dict(sorted(stat.items())), ensure_ascii=False, indent=1))
    print(f"zapisano {DOCEL} ({len(ts) // 1024} kB)")


if __name__ == "__main__":
    main()
