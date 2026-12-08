"""Uzupełnianie braków danych klubów istniejących województw (audyt kompletności).

python3 scripts/audyt-wojewodztw/uzupelnij.py <macierz.json> <katalog_wyjścia> [--woj dolnośląskie,...] [--etap regio,wiki,futbolowo]

Wejście: macierz-<etykieta>.json z macierz.ts (pole klubyBraki). Wyjście: <katalog>/propozycje.json — dla klubów
z brakami: rok założenia, pojemność, barwy, stadion/adres, każde ze źródłem (URL). Do gry trafiają dopiero po
przejrzeniu (scal.py). Źródła (publiczne, bez logowania, uczciwy User-Agent, odstępy, pamięć podręczna):
  • regiowyniki.pl — tabela grupy → ostatni mecz domowy → protokół (stadion, adres) → karta obiektu (pojemność),
  • pl.wikipedia.org — kategoria „Kluby piłkarskie w województwie …” → infoboks (rok, barwy, pojemność),
  • futbolowo.pl — publiczne strony klubów: profil (data powstania, barwy).
Moduły pobierania i parsowania są wspólne z generatorem województw (scripts/wojewodztwa — tylko import, bez zmian).
"""
import json, os, re, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "wojewodztwa"))
import regio, wiki  # noqa: E402
import futbolowo as fb  # noqa: E402
from wspolne import norm, log  # noqa: E402

REGIO = {"dolnośląskie": "Dolnoslaskie", "kujawsko-pomorskie": "Kujawsko-Pomorskie", "lubuskie": "Lubuskie", "małopolskie": "Malopolskie",
         "opolskie": "Opolskie", "podlaskie": "Podlaskie", "pomorskie": "Pomorskie", "śląskie": "Slaskie",
         "warmińsko-mazurskie": "Warminsko-Mazurskie", "zachodniopomorskie": "Zachodniopomorskie",
         # pozostałe 6 województw (regiowyniki.pl, sprawdzone 8.12.2026 — indeksy rozgrywek 2026/27 dostępne)
         "lubelskie": "Lubelskie", "łódzkie": "Lodzkie", "mazowieckie": "Mazowieckie", "podkarpackie": "Podkarpackie",
         "wielkopolskie": "Wielkopolskie", "świętokrzyskie": "Swietokrzyskie"}
MIEJSCOWNIK = {"dolnośląskie": "dolnośląskim", "kujawsko-pomorskie": "kujawsko-pomorskim", "lubuskie": "lubuskim", "małopolskie": "małopolskim",
               "opolskie": "opolskim", "podlaskie": "podlaskim", "pomorskie": "pomorskim", "śląskie": "śląskim",
               "warmińsko-mazurskie": "warmińsko-mazurskim", "zachodniopomorskie": "zachodniopomorskim",
               "lubelskie": "lubelskim", "łódzkie": "łódzkim", "mazowieckie": "mazowieckim", "podkarpackie": "podkarpackim",
               "wielkopolskie": "wielkopolskim", "świętokrzyskie": "świętokrzyskim"}
PREFIKSY = {"ks", "lks", "gks", "mks", "uks", "luks", "gls", "lzs", "kp", "fc", "sks", "ts", "rks", "mlks", "glks", "ap", "zks", "oks", "pks", "wks", "cks", "kks", "ulks", "mgks", "klub", "sportowy", "ogks", "mgls", "gminny", "ludowy"}
REZ = re.compile(r"\b(II|III|IV)\b")


def tokeny(n):
    n = REZ.sub(" ", n)
    n = re.sub(r"\b(18|19|20)\d\d\b", " ", n)
    return [t for t in norm(n).split() if t not in PREFIKSY]


def klucz(n):
    return " ".join(tokeny(n))


def podobne(a, b):
    ta, tb = set(tokeny(a)), set(tokeny(b))
    if not ta or not tb:
        return 0.0
    return len(ta & tb) / len(ta | tb)


def main():
    macierz, wyj = sys.argv[1], sys.argv[2]
    args = sys.argv[3:]
    woje = list(REGIO)
    etapy = ["regio", "wiki", "futbolowo"]
    for i, a in enumerate(args):
        if a == "--woj":
            woje = args[i + 1].split(",")
        if a == "--etap":
            etapy = args[i + 1].split(",")
    os.makedirs(wyj, exist_ok=True)
    m = json.load(open(macierz, encoding="utf-8"))
    plik_prop = os.path.join(wyj, "propozycje.json")
    prop = json.load(open(plik_prop, encoding="utf-8")) if os.path.exists(plik_prop) else {}

    def zapisz():
        json.dump(prop, open(plik_prop, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    def daj(nazwa, woj, pole, wartosc, zrodlo, extra=None):
        p = prop.setdefault(nazwa, {"woj": woj})
        if pole in p:
            return
        p[pole] = {"v": wartosc, "zr": zrodlo, **(extra or {})}

    for woj in woje:
        cache = os.path.join(wyj, "cache", REGIO[woj])
        kluby = [k for k in m["klubyBraki"] if k["woj"] == woj]
        potrzeba = {k["nazwa"]: k for k in kluby if not k["rezerwa"] and set(k["braki"]) & {"zalozenie", "pojemnosc", "barwyReal", "stadion"}}
        log(f"=== {woj}: {len(potrzeba)} klubów z brakami (bez rezerw)")

        # ——— regiowyniki: stadion, adres, pojemność ———
        if "regio" in etapy:
            ind = regio.indeks(REGIO[woj], cache)
            druzyny = {}  # id → (nazwa, mecze ligi)
            for l in ind:
                if l["kat"] == "PP":
                    continue
                d = regio.liga(l["url"], cache)
                if not d:
                    continue
                for t in d["druzyny"]:
                    druzyny.setdefault(t["id"], (t["nazwa"], d["mecze"], l["url"]))
            po_kluczu = {}
            for fid, (nm, _, _) in druzyny.items():
                po_kluczu.setdefault(klucz(nm), fid)
            log(f"  regiowyniki: {len(ind)} rozgrywek, {len(druzyny)} drużyn")
            for nazwa, k in potrzeba.items():
                if not set(k["braki"]) & {"pojemnosc", "stadion"}:
                    continue
                fid = po_kluczu.get(klucz(nazwa))
                if not fid:
                    best = max(druzyny.items(), key=lambda x: podobne(nazwa, x[1][0]), default=None)
                    if best and podobne(nazwa, best[1][0]) >= 0.99:
                        fid = best[0]
                if not fid:
                    continue
                nm, mecze, lurl = druzyny[fid]
                dom = [x for x in mecze if x["dom"] == fid]
                dom.sort(key=lambda x: (not x["rozegrany"], -int(x["id"])))
                info = None
                for x in dom[:2]:
                    info = regio.mecz(x["url"], cache)
                    if info and info.get("stadion"):
                        info["meczUrl"] = x["url"]
                        break
                if not info or not info.get("stadion"):
                    continue
                if "stadion" in k["braki"]:
                    adres = ", ".join(v for v in (info.get("ulica"), info.get("miejscowosc")) if v)
                    daj(nazwa, woj, "stadion", info["stadion"], info["meczUrl"], {"adres": adres, "regioNazwa": nm})
                if "pojemnosc" in k["braki"]:
                    st = regio.stadion(info["stadionUrl"], cache) or {}
                    p = st.get("pojemnosc")
                    if p and 30 <= p <= 60000:
                        daj(nazwa, woj, "pojemnosc", p, info["stadionUrl"], {"regioNazwa": nm, "stadion": info["stadion"]})
            zapisz()
            log(f"  regio: stadion {sum(1 for v in prop.values() if v['woj'] == woj and 'stadion' in v)}, pojemność {sum(1 for v in prop.values() if v['woj'] == woj and 'pojemnosc' in v)}")

        # ——— Wikipedia: rok, barwy, pojemność ———
        if "wiki" in etapy:
            tytuly = wiki.czlonkowie_kategorii(f"Kategoria:Kluby piłkarskie w województwie {MIEJSCOWNIK[woj]}", cache, glebokosc=2)
            po_kl = {}
            for t in tytuly:
                po_kl.setdefault(klucz(re.sub(r"\s*\([^)]*\)", "", t)), []).append(t)
            log(f"  wiki: {len(tytuly)} artykułów")
            for nazwa, k in potrzeba.items():
                if not set(k["braki"]) & {"zalozenie", "barwyReal", "pojemnosc"}:
                    continue
                kand = po_kl.get(klucz(nazwa), [])
                if len(kand) != 1:
                    continue
                t = kand[0]
                tekst = wiki.raw(t, cache)
                inf = wiki.infobox(tekst)
                if not inf:
                    continue
                # potwierdzenie: miejscowość klubu w treści artykułu
                if k["miasto"] and k["miasto"].split()[0] not in (tekst or ""):
                    continue
                url = "https://pl.wikipedia.org/wiki/" + t.replace(" ", "_")
                if "zalozenie" in k["braki"] and inf.get("rokZalozenia"):
                    daj(nazwa, woj, "zalozenie", inf["rokZalozenia"], url)
                if "barwyReal" in k["braki"]:
                    if len(inf.get("barwyHex", [])) >= 2:
                        daj(nazwa, woj, "barwy", inf["barwyHex"][:2], url)
                    elif inf.get("barwy"):
                        sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "wojewodztwa"))
                        from generuj import barwy_z_opisu
                        b = barwy_z_opisu(inf["barwy"])
                        if b:
                            daj(nazwa, woj, "barwy", b, url, {"opis": inf["barwy"]})
                if "pojemnosc" in k["braki"]:
                    p = inf.get("pojemnosc")
                    if not p and inf.get("stadionArtykul"):
                        p = wiki.pojemnosc_stadionu(inf["stadionArtykul"], cache)
                    if p and 30 <= p <= 60000:
                        daj(nazwa, woj, "pojemnosc", p, url)
            zapisz()
            log(f"  wiki: rok {sum(1 for v in prop.values() if v['woj'] == woj and 'zalozenie' in v)}, barwy {sum(1 for v in prop.values() if v['woj'] == woj and 'barwy' in v)}")

        # ——— futbolowo: rok, barwy ———
        if "futbolowo" in etapy:
            znane, sprawdzone = {}, set()
            plik_id = os.path.join(wyj, f"futbolowo_id_{REGIO[woj]}.json")
            if os.path.exists(plik_id):
                z = json.load(open(plik_id, encoding="utf-8"))
                znane, sprawdzone = z["znane"], set(z["strony"])
            for nazwa, k in potrzeba.items():
                if not set(k["braki"]) & {"zalozenie", "barwyReal"} or fb.klucz(nazwa) in znane:
                    continue
                for sub in fb.subdomeny(nazwa, "")[:3]:
                    if sub in sprawdzone:
                        continue
                    sprawdzone.add(sub)
                    tab = fb.tabela(sub, cache)
                    if tab is None:
                        continue
                    for cid, nm in tab.items():
                        znane.setdefault(fb.klucz(nm), [cid, sub])
                    break
                json.dump({"znane": znane, "strony": sorted(sprawdzone)}, open(plik_id, "w", encoding="utf-8"), ensure_ascii=False)
            for nazwa, k in potrzeba.items():
                if not set(k["braki"]) & {"zalozenie", "barwyReal"}:
                    continue
                z = znane.get(fb.klucz(nazwa))
                if not z:
                    continue
                pr = fb.profil(z[0], z[1], cache) or {}
                if not pr or fb.klucz(pr.get("nazwa", "")) != fb.klucz(nazwa):
                    continue
                if "zalozenie" in k["braki"] and pr.get("rok"):
                    daj(nazwa, woj, "zalozenie", pr["rok"], pr["url"], {"data": pr.get("data")})
                if "barwyReal" in k["braki"] and len(pr.get("barwy", [])) >= 2:
                    daj(nazwa, woj, "barwy", pr["barwy"][:2], pr["url"])
            zapisz()
            log(f"  futbolowo: {len(znane)} znanych klubów; rok {sum(1 for v in prop.values() if v['woj'] == woj and 'zalozenie' in v)}, barwy {sum(1 for v in prop.values() if v['woj'] == woj and 'barwy' in v)}")
    zapisz()
    log("propozycje:", plik_prop)


if __name__ == "__main__":
    main()
