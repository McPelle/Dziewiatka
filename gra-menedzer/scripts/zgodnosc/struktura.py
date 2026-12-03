"""Struktura rozgrywek województw 2026/27 z regiowyniki.pl (indeks + tabele: liczba drużyn w każdej grupie).
Używa parsera z scripts/wojewodztwa (bez zmian — tylko import). Województwa z generatora mają już struktura.json —
wtedy plik jest tylko czytany. Wynik: <katalog>/struktura/<woj>.json.
  python3 -I scripts/zgodnosc/struktura.py <katalog_wyjścia> [woj,woj…]"""
import json, os, sys
TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(TU), "wojewodztwa"))
import regio  # noqa: E402
from wspolne import log, pobierz  # noqa: E402
import re  # noqa: E402

WOJ = {  # klucz (jak konfig/ generatora) → katalog regiowyniki
    "malopolskie": "Malopolskie", "pomorskie": "Pomorskie", "zachodniopomorskie": "Zachodniopomorskie",
    "kujawsko-pomorskie": "Kujawsko-Pomorskie", "warminsko-mazurskie": "Warminsko-Mazurskie", "podlaskie": "Podlaskie",
    "lubuskie": "Lubuskie", "opolskie": "Opolskie", "dolnoslaskie": "Dolnoslaskie", "slaskie": "Slaskie",
    "swietokrzyskie": "Swietokrzyskie", "lodzkie": "Lodzkie", "lubelskie": "Lubelskie", "mazowieckie": "Mazowieckie",
    "podkarpackie": "Podkarpackie", "wielkopolskie": "Wielkopolskie",
}


def main():
    wyj = os.path.join(sys.argv[1], "struktura"); os.makedirs(wyj, exist_ok=True)
    tylko = sys.argv[2].split(",") if len(sys.argv) > 2 else list(WOJ)
    for woj in tylko:
        cel = os.path.join(wyj, f"{woj}.json")
        gen = os.path.join(os.path.dirname(TU), "wojewodztwa", "dane", woj, "struktura.json")
        if os.path.exists(gen):  # gotowe dane generatora — tylko odczyt
            d = json.load(open(gen, encoding="utf-8"))
            ligi = [{"kat": l["kat"], "grupa": l["grupa"], "etykieta": l.get("etykieta", ""), "liczba": l.get("liczba", len(l.get("druzyny", []))), "url": l["url"]} for l in d["ligi"]]
            json.dump({"zrodlo": "scripts/wojewodztwa/dane/" + woj + "/struktura.json (regiowyniki.pl)", "ligi": ligi}, open(cel, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
            log(woj, "z generatora:", len(ligi)); continue
        if os.path.exists(cel):
            log(woj, "już pobrane"); continue
        cache = os.path.join(sys.argv[1], "cache", woj); os.makedirs(cache, exist_ok=True)
        # katalogi z nazwą sponsora (np. „Superscore_IV_Liga” w W-M) — regio.KATEGORIE ich nie zna: dopisujemy wg wzorca
        t = pobierz(f"{regio.BAZA}/kalendarz/Pilka_Nozna/{regio.SEZON}/{WOJ[woj]}/", cache) or ""
        for kat in set(re.findall(rf'/kalendarz/Pilka_Nozna/{re.escape(regio.SEZON)}/{re.escape(WOJ[woj])}/([^/"]+)/', t)):
            if kat in regio.KATEGORIE:
                continue
            for wz, sz in ((r"(^|_)(IV|4)_Liga", "IV"), (r"(^|_)(V|5)_Liga", "V"), (r"okregow", "OKR"), (r"Klasa_A$", "A"), (r"Klasa_B$", "B"), (r"Klasa_C$", "C")):
                if re.search(wz, kat, re.I):
                    regio.KATEGORIE[kat] = sz; log(f"  {woj}: katalog {kat} → {sz}"); break
        ind = [r for r in regio.indeks(WOJ[woj], cache) if r["kat"] != "PP"]
        ligi = []
        for r in ind:
            d = regio.liga(r["url"], cache)
            if not d:
                continue
            czesci = [x.strip() for x in d["tytul"].split("|")]
            ligi.append({"kat": r["kat"], "grupa": r["grupa"], "etykieta": czesci[-1] if czesci else r["grupa"], "liczba": len(d["druzyny"]), "url": r["url"]})
            log(f"  {woj} {r['kat']:>3} {ligi[-1]['etykieta']:<40} {ligi[-1]['liczba']}")
        json.dump({"zrodlo": "regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/" + WOJ[woj], "ligi": ligi}, open(cel, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
