"""Twarze na podobieństwo — krok 3: wzmianki o WYGLĄDZIE w tekstach artykułów Wikipedii (pl, en). Bez zdjęć.

Czyta wikitekst artykułów dopasowanych w kroku 2 (cache/wikidane.json; paczki po 50 tytułów, API MediaWiki,
uczciwy User-Agent, odstęp 1 s, pamięć podręczna) i szuka zdań o: włosach (kolor, długość, dredy, kucyk),
łysinie / ogolonej głowie, brodzie i wąsach, okularach, tatuażach. Pliki graficzne ([[Plik:…]], [[File:…]],
galerie, infoboksowe „image=”) są wycinane PRZED analizą — nie czytamy ani nie pobieramy zdjęć.

Wynik: cache/teksty_trafienia.json — kandydaci (osoba, cecha, wartość, zdanie, artykuł). Do gry trafia tylko to, co
przejdzie ścisłe reguły w buduj.py (wzorce jednoznaczne + przegląd w potwierdzone.json). Niepewnych cech nie zgadujemy.

  python3 scripts/twarze-podobienstwo/teksty.py [--offline]
"""
from __future__ import annotations

import json, os, re, sys, urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import siec  # noqa: E402

TU = os.path.dirname(os.path.abspath(__file__))
WIKIDANE = os.path.join(TU, "cache", "wikidane.json")
WYNIK = os.path.join(TU, "cache", "teksty_trafienia.json")
OFFLINE = "--offline" in sys.argv
PACZKA = 50  # tytułów na zapytanie (limit API dla treści wielu stron)

# (cecha, wzorzec) — tylko kandydaci; decyzja w buduj.py
WZORCE = {
    "pl": [
        ("okulary", r"\bokular"),
        ("tatuaz", r"tatua[żz]|wytatuowan"),
        ("lysy", r"\błys(y|ego|ym|ina|inę|iną|ieje|iał)\b|ogolon\w* (na łyso|głow)|na łyso"),
        ("zarost", r"\b(brod[ąaęy]|brodacz|zarost\w*|wąs(y|ami|ach|ów|em|ik)?)\b"),
        ("dredy", r"\bdred\w*"),
        ("wlosy", r"\bwłos(y|ów|ami|ach|em|a|ek)?\b|\bfryzur\w*|\bkucyk\w*|\birokez\w*|\bczupryn\w*"),
        ("kolor", r"\brude włos\w*|\brudowłos\w*|\brudzielec\b|\bblond\w*|\bplatynow\w* włos\w*"),
    ],
    "en": [
        ("okulary", r"\b(glasses|spectacles|bespectacled)\b"),
        ("tatuaz", r"\btattoo\w*"),
        ("lysy", r"\b(bald|balding|baldness|bald-headed)\b|shaved head|shaven head"),
        ("zarost", r"\b(beard\w*|moustache\w*|mustache\w*|goatee)\b"),
        ("dredy", r"\bdread\w*"),
        ("wlosy", r"\bhair(style|cut|do)?s?\b|\bponytail|\bman bun\b|\bmohawk|\bcornrows?\b|\bafro (hair|hairstyle)"),
        ("kolor", r"\bginger\b|red[- ]haired|redhead|\bblond\w*|peroxide"),
    ],
}


# Kategorie „… pochodzenia X” (pl) i „… of X descent” (en) — jawna, strukturalna informacja o pochodzeniu (tylko do rozkładu karnacji).
# Przymiotnik → kraj (nazwa jak w grze). Pomijamy kategorie religijne/etniczne bez kraju (np. „żydowskiego”).
POCH_PL = {
    "nigeryjskiego": "Nigeria", "kongijskiego": "Kongo", "jamajskiego": "Jamajka", "marokańskiego": "Maroko", "togijskiego": "Togo",
    "senegalskiego": "Senegal", "kameruńskiego": "Kamerun", "surinamskiego": "Surinam", "iworyjskiego": "Wybrzeże Kości Słoniowej",
    "meksykańskiego": "Meksyk", "nikaraguańskiego": "Nikaragua", "tureckiego": "Turcja", "gwatemalskiego": "Gwatemala",
    "argentyńskiego": "Argentyna", "angolskiego": "Angola", "algierskiego": "Algieria", "boliwijskiego": "Boliwia", "honduraskiego": "Honduras",
    "wenezuelskiego": "Wenezuela", "burkińskiego": "Burkina Faso", "komoryjskiego": "Komory", "dominikańskiego": "Dominikana",
    "salwadorskiego": "Salwador", "chilijskiego": "Chile", "bissauskiego": "Gwinea Bissau", "arubańskiego": "Aruba", "malijskiego": "Mali",
    "portorykańskiego": "Portoryko", "kolumbijskiego": "Kolumbia", "kostarykańskiego": "Kostaryka", "kabowerdeńskiego": "Republika Zielonego Przylądka",
    "syryjskiego": "Syria", "indonezyjskiego": "Indonezja", "ghańskiego": "Ghana", "gabońskiego": "Gabon", "trynidadzkiego": "Trynidad i Tobago",
    "palestyńskiego": "Palestyna", "ormiańskiego": "Armenia", "gwinejskiego": "Gwinea", "gambijskiego": "Gambia", "tunezyjskiego": "Tunezja",
    "egipskiego": "Egipt", "irańskiego": "Iran", "irackiego": "Irak", "libańskiego": "Liban", "brazylijskiego": "Brazylia", "peruwiańskiego": "Peru",
    "ekwadorskiego": "Ekwador", "urugwajskiego": "Urugwaj", "paragwajskiego": "Paragwaj", "kubańskiego": "Kuba", "haitańskiego": "Haiti",
    "japońskiego": "Japonia", "koreańskiego": "Korea Południowa", "chińskiego": "Chiny", "wietnamskiego": "Wietnam", "tajskiego": "Tajlandia",
    "filipińskiego": "Filipiny", "kenijskiego": "Kenia", "ugandyjskiego": "Uganda", "erytrejskiego": "Erytrea", "etiopskiego": "Etiopia",
    "somalijskiego": "Somalia", "sudańskiego": "Sudan", "beninskiego": "Benin", "liberyjskiego": "Liberia", "sierraleońskiego": "Sierra Leone",
    "zambijskiego": "Zambia", "zimbabweńskiego": "Zimbabwe", "mozambickiego": "Mozambik", "tanzańskiego": "Tanzania", "rwandyjskiego": "Rwanda",
    "burundyjskiego": "Burundi", "nigerskiego": "Niger", "czadyjskiego": "Czad", "madagaskarskiego": "Madagaskar", "mauretańskiego": "Mauretania",
    "martynikańskiego": "Martynika", "gwadelupskiego": "Gwadelupa", "barbadoskiego": "Barbados", "grenadyjskiego": "Grenada", "panamskiego": "Panama",
    "azerskiego": "Azerbejdżan", "gruzińskiego": "Gruzja", "uzbeckiego": "Uzbekistan", "kazachskiego": "Kazachstan", "afgańskiego": "Afganistan",
    "pakistańskiego": "Pakistan", "indyjskiego": "Indie", "lankijskiego": "Sri Lanka", "bangladeskiego": "Bangladesz", "libijskiego": "Libia",
    "albańskiego": "Albania", "kosowskiego": "Kosowo", "bośniackiego": "Bośnia", "włoskiego": "Włochy", "hiszpańskiego": "Hiszpania",
    "portugalskiego": "Portugalia", "greckiego": "Grecja", "cypryjskiego": "Cypr", "chorwackiego": "Chorwacja", "serbskiego": "Serbia",
    "czarnogórskiego": "Czarnogóra", "macedońskiego": "Macedonia", "bułgarskiego": "Bułgaria", "rumuńskiego": "Rumunia",
}
POCH_EN = {
    "Nigerian": "Nigeria", "Congolese": "Kongo", "Democratic Republic of the Congo": "Kongo", "Jamaican": "Jamajka", "Moroccan": "Maroko",
    "Togolese": "Togo", "Senegalese": "Senegal", "Cameroonian": "Kamerun", "Surinamese": "Surinam", "Ivorian": "Wybrzeże Kości Słoniowej",
    "Mexican": "Meksyk", "Turkish": "Turcja", "Guatemalan": "Gwatemala", "Argentine": "Argentyna", "Angolan": "Angola", "Algerian": "Algieria",
    "Bolivian": "Boliwia", "Honduran": "Honduras", "Venezuelan": "Wenezuela", "Burkinabé": "Burkina Faso", "Comorian": "Komory",
    "Dominican Republic": "Dominikana", "Salvadoran": "Salwador", "Chilean": "Chile", "Bissau-Guinean": "Gwinea Bissau", "Malian": "Mali",
    "Puerto Rican": "Portoryko", "Colombian": "Kolumbia", "Costa Rican": "Kostaryka", "Cape Verdean": "Republika Zielonego Przylądka",
    "Syrian": "Syria", "Indonesian": "Indonezja", "Ghanaian": "Ghana", "Gabonese": "Gabon", "Trinidad and Tobago": "Trynidad i Tobago",
    "Palestinian": "Palestyna", "Armenian": "Armenia", "Guinean": "Gwinea", "Gambian": "Gambia", "Tunisian": "Tunezja", "Egyptian": "Egipt",
    "Iranian": "Iran", "Iraqi": "Irak", "Lebanese": "Liban", "Brazilian": "Brazylia", "Peruvian": "Peru", "Ecuadorian": "Ekwador",
    "Uruguayan": "Urugwaj", "Paraguayan": "Paragwaj", "Cuban": "Kuba", "Haitian": "Haiti", "Japanese": "Japonia", "Korean": "Korea Południowa",
    "South Korean": "Korea Południowa", "Chinese": "Chiny", "Vietnamese": "Wietnam", "Thai": "Tajlandia", "Filipino": "Filipiny",
    "Kenyan": "Kenia", "Ugandan": "Uganda", "Eritrean": "Erytrea", "Ethiopian": "Etiopia", "Somali": "Somalia", "Sudanese": "Sudan",
    "Beninese": "Benin", "Liberian": "Liberia", "Sierra Leonean": "Sierra Leone", "Zambian": "Zambia", "Zimbabwean": "Zimbabwe",
    "Mozambican": "Mozambik", "Tanzanian": "Tanzania", "Rwandan": "Rwanda", "Burundian": "Burundi", "Nigerien": "Niger", "Chadian": "Czad",
    "Malagasy": "Madagaskar", "Mauritanian": "Mauretania", "Martiniquais": "Martynika", "Guadeloupean": "Gwadelupa", "Barbadian": "Barbados",
    "Grenadian": "Grenada", "Panamanian": "Panama", "Azerbaijani": "Azerbejdżan", "Georgian (country)": "Gruzja", "Uzbekistani": "Uzbekistan",
    "Kazakhstani": "Kazachstan", "Afghan": "Afganistan", "Pakistani": "Pakistan", "Indian": "Indie", "Sri Lankan": "Sri Lanka",
    "Bangladeshi": "Bangladesz", "Libyan": "Libia", "Albanian": "Albania", "Kosovan": "Kosowo", "Bosnia and Herzegovina": "Bośnia",
    "Italian": "Włochy", "Spanish": "Hiszpania", "Portuguese": "Portugalia", "Greek": "Grecja", "Cypriot": "Cypr", "Croatian": "Chorwacja",
    "Serbian": "Serbia", "Montenegrin": "Czarnogóra", "Macedonian": "Macedonia", "Bulgarian": "Bułgaria", "Romanian": "Rumunia",
    "Sudanese": "Sudan", "Somalian": "Somalia", "Curaçao": "Curaçao", "Aruban": "Aruba",
}


def pochodzenie_z_kategorii(wikitekst: str, jezyk: str) -> list[tuple[str, str]]:
    out = []
    if jezyk == "pl":
        for m in re.finditer(r"\[\[Kategoria:([^\]|]*pochodzenia ([a-ząćęłńóśźż]+))", wikitekst):
            if m.group(2) in POCH_PL:
                out.append((POCH_PL[m.group(2)], m.group(1)))
    else:
        for m in re.finditer(r"\[\[Category:([^\]|]* of ([A-Z][\w\-é]+(?: [A-Za-z\-]+)*?) descent)", wikitekst):
            if m.group(2) in POCH_EN:
                out.append((POCH_EN[m.group(2)], m.group(1)))
    return out


def czysc(w: str) -> str:
    """Wikitekst → zwykły tekst; pliki graficzne i galerie usuwane jako pierwsze (nie analizujemy zdjęć)."""
    w = re.sub(r"<gallery.*?</gallery>", " ", w, flags=re.S | re.I)
    w = re.sub(r"\[\[(Plik|File|Image|Grafika|Obraz):[^\[\]]*(\[\[[^\]]*\]\][^\[\]]*)*\]\]", " ", w, flags=re.I)
    w = re.sub(r"<ref[^>]*/>", " ", w)
    w = re.sub(r"<ref.*?</ref>", " ", w, flags=re.S)
    w = re.sub(r"<!--.*?-->", " ", w, flags=re.S)
    for _ in range(6):  # szablony (infoboksy, przypisy) — zagnieżdżone, od środka
        w2 = re.sub(r"\{\{[^{}]*\}\}", " ", w)
        if w2 == w:
            break
        w = w2
    w = re.sub(r"\{\|.*?\|\}", " ", w, flags=re.S)  # tabele
    w = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", w)
    w = re.sub(r"\[https?://\S+ ?([^\]]*)\]", r"\1", w)
    w = re.sub(r"'{2,}", "", w)
    w = re.sub(r"<[^>]+>", " ", w)
    w = re.sub(r"^=+.*?=+\s*$", "\n", w, flags=re.M)
    return w


def zdania(t: str):
    for akap in t.split("\n"):
        for z in re.split(r"(?<=[.!?])\s+(?=[A-ZŁŚŻŹĆŃÓĘĄ\"„(])", akap):
            z = " ".join(z.split())
            if 20 <= len(z) <= 600:
                yield z


def pobierz_teksty(jezyk: str, tytuly: list[str]) -> dict[str, str]:
    api = f"https://{jezyk}.wikipedia.org/w/api.php"
    out: dict[str, str] = {}
    if OFFLINE:
        siec.ZABLOKOWANE.add(f"{jezyk}.wikipedia.org")
    for i in range(0, len(tytuly), PACZKA):
        paczka = tytuly[i:i + PACZKA]
        url = api + "?" + urllib.parse.urlencode({"action": "query", "prop": "revisions", "rvprop": "content", "rvslots": "main",
                                                  "titles": "|".join(paczka), "redirects": "1", "format": "json", "formatversion": "2", "maxlag": "5"})
        t = siec.pobierz(url)
        if not t:
            continue
        try:
            d = json.loads(t)
        except Exception:  # noqa: BLE001
            continue
        mapa = {r["to"]: r["from"] for r in d.get("query", {}).get("redirects", [])}
        for norm in d.get("query", {}).get("normalized", []):
            mapa.setdefault(norm["to"], norm["from"])
        for p in d.get("query", {}).get("pages", []):
            rev = (p.get("revisions") or [{}])[0]
            tekst = rev.get("slots", {}).get("main", {}).get("content") or rev.get("content")
            if tekst:
                out[mapa.get(p["title"], p["title"])] = tekst
                out[p["title"]] = tekst
        if (i // PACZKA) % 10 == 0:
            siec.log(f"  {jezyk}: {i + len(paczka)}/{len(tytuly)}")
    return out


def main():
    wd = json.load(open(WIKIDANE, encoding="utf-8"))
    trafienia = []
    stat = {"pl": 0, "en": 0}
    for jezyk in ("pl", "en"):
        klucz = jezyk + "wiki"
        # najpierw osoby z polskich lig, kadr i sztabów, potem seniorskie kadry rywali, na końcu młodzieżowe
        prio = {"kadra-zagr": 1, "kadra-zagr-mlodziez": 2}
        if jezyk == "pl":  # pl: kolejność alfabetyczna (zgodna z pamięcią podręczną pierwszego przebiegu)
            tytuly = sorted({w[klucz] for w in wd if w.get(klucz)})
        else:
            tytuly = list(dict.fromkeys(t for _, t in sorted({(prio.get(w["grupa"], 0), w[klucz]) for w in wd if w.get(klucz)})))
        teksty = pobierz_teksty(jezyk, tytuly)
        stat[jezyk] = len({t for t in tytuly if t in teksty})
        for w in wd:
            tyt = w.get(klucz)
            if not tyt or tyt not in teksty:
                continue
            for kraj, kat in pochodzenie_z_kategorii(teksty[tyt], jezyk):
                trafienia.append({"nazwa": w["nazwa"], "ur": w.get("ur"), "q": w["q"], "grupa": w["grupa"], "jezyk": jezyk, "artykul": tyt, "cecha": "pochodzenie", "wartosc": kraj, "zdanie": "Kategoria: " + kat})
            for z in zdania(czysc(teksty[tyt])):
                for cecha, wz in WZORCE[jezyk]:
                    if re.search(wz, z, flags=0 if cecha == "lysy" and jezyk == "en" else re.I):
                        trafienia.append({"nazwa": w["nazwa"], "ur": w.get("ur"), "q": w["q"], "grupa": w["grupa"], "jezyk": jezyk, "artykul": tyt, "cecha": cecha, "zdanie": z})
    json.dump(trafienia, open(WYNIK, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    from collections import Counter
    siec.log(f"artykuły przeczytane: {stat}; zdań-kandydatów: {len(trafienia)}; wg cechy: {dict(Counter(t['cecha'] for t in trafienia))}")
    siec.log(f"osób z kandydatami: {len({t['q'] for t in trafienia})}; sieć: {siec.STAT}; zablokowane: {sorted(siec.ZABLOKOWANE)}")


if __name__ == "__main__":
    main()
