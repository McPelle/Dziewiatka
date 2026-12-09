"""Scalanie PRZEJRZANYCH propozycji (uzupelnij.py → propozycje.json) do słowników gry.

python3 scripts/audyt-wojewodztw/scal.py <propozycje.json> [--sucho]

Zasady przeglądu (ręcznego, wpisane poniżej — nic nie jest scalane bez nich):
  • futbolowo.pl „Data powstania”: tylko lata ≤ 2008 — późniejsze daty to często data założenia profilu w serwisie
    (kilka klubów z tą samą datą dzienną), więc nie są dowodem roku założenia klubu,
  • artykuł Wikipedii o INNYM klubie (akademia/UKS przy dużym klubie) — odrzucony,
  • pojemność z karty obiektu regiowyniki.pl: odrzucone wartości niewiarygodne dla boiska klasy B (np. 10 000),
  • stadion z protokołu ostatniego meczu domowego: przyjęty (tak samo zbiera go generator województw); odrzucone
    dopasowania z miejscowością spoza województwa.
Wpisy trafiają na koniec słowników (sekcja „audyt województw — grudzień 2026”) — małe, lokalne zmiany; pliki są czytane
tuż przed zapisem, a istniejące klucze nie są nadpisywane.
"""
import json, os, re, sys

GRA = os.environ.get("DZ_GRA") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")  # DZ_GRA: hak aktualizacja-swiata (kopia danych)
ODRZUC = {
    ("UKS Ruch Chorzów", "zalozenie"), ("UKS Ruch Chorzów", "barwy"),  # artykuł o Ruchu Chorzów, nie o UKS
    ("AP Olimpia Grudziądz", "zalozenie"), ("AP Olimpia Grudziądz", "barwy"),  # artykuł o Olimpii, nie o akademii
    ("Kabel Kraków", "pojemnosc"),  # 10 000 na karcie obiektu — niewiarygodne
    ("LZS Olesno", "stadion"),  # protokół wskazuje Olesno (opolskie) — niepewne dopasowanie
}
NAGLOWEK = "  // audyt województw — grudzień 2026 (scripts/audyt-wojewodztw; źródło przy wpisie)"


def czysc_adres(a):
    cz = [c.strip() for c in a.split(",")]
    cz = [re.sub(r"(^|\s)(bn|-)(\s|$)", " ", c).strip() for c in cz]
    return ", ".join(c for c in cz if c)


def wstaw(plik, stala, wpisy, sucho):
    """Dopisuje linie przed zamknięciem `export const STALA ... = {` … `};` (bez nadpisywania kluczy)."""
    sc = os.path.join(GRA, "src/data", plik)
    t = open(sc, encoding="utf-8").read()
    i = t.find(f"export const {stala}")
    j = t.find("\n};", i)
    blok = t[i:j]
    nowe = [(k, l) for k, l in wpisy if f'"{k}":' not in blok]
    uzup = 0
    if stala == "REGIONALNE_DANE":  # klub ma już wpis z samym adresem → dopisz tylko nazwę stadionu (adres zostaje)
        for k, l in wpisy:
            m = re.search(rf'^(  {re.escape(json.dumps(k, ensure_ascii=False))}:\s*\{{\s*)(adres:[^\n]*)$', blok, re.M)
            if m and "stadion:" not in m.group(0):
                st = re.search(r"stadion: (\"(?:[^\"\\]|\\.)*\")", l).group(1)
                zr = l.split("// ", 1)[1]
                blok = blok.replace(m.group(0), f"{m.group(1)}stadion: {st}, {m.group(2)} // stadion: {zr}", 1)
                uzup += 1
        t = t[:i] + blok + t[j:]
        j = i + len(blok)
    if not nowe and not uzup:
        return 0
    if not nowe:
        if not sucho:
            open(sc, "w", encoding="utf-8").write(t)
        return uzup
    dodaj = ("\n" + NAGLOWEK if NAGLOWEK not in blok else "") + "".join("\n" + l for _, l in nowe)
    if not sucho:
        open(sc, "w", encoding="utf-8").write(t[:j] + dodaj + t[j:])
    return len(nowe) + uzup


def main():
    prop = json.load(open(sys.argv[1], encoding="utf-8"))
    sucho = "--sucho" in sys.argv
    zal, poj, bar, adr = [], [], [], []
    for n, v in sorted(prop.items()):
        q = json.dumps(n, ensure_ascii=False)
        for pole, x in v.items():
            if pole == "woj" or (n, pole) in ODRZUC:
                continue
            zr = x["zr"]
            if pole == "zalozenie":
                if "futbolowo" in zr and x["v"] > 2008:
                    continue
                zal.append((n, f"  {q}: {x['v']}, // {zr}"))
            elif pole == "pojemnosc":
                poj.append((n, f"  {q}: {x['v']}, // {zr}"))
            elif pole == "barwy":
                bar.append((n, f"  {q}: [\"{x['v'][0]}\", \"{x['v'][1]}\"], // {zr}"))
            elif pole == "stadion":
                a = czysc_adres(x.get("adres", ""))
                adres = f", adres: {json.dumps(a, ensure_ascii=False)}" if a else ""
                adr.append((n, f"  {q}: {{ stadion: {json.dumps(x['v'].strip(), ensure_ascii=False)}{adres} }}, // {zr}"))
    print("rok założenia:", wstaw("zalozenie.ts", "ZALOZENIE_KLUBOW", zal, sucho))
    print("pojemność:", wstaw("pojemnosci.ts", "POJEMNOSC_KLUBOW", poj, sucho))
    print("barwy:", wstaw("barwy.ts", "BARWY_KLUBOW", bar, sucho))
    print("stadion/adres:", wstaw("regionalne-adresy.ts", "REGIONALNE_DANE", adr, sucho))
    if sucho:
        for l in zal + poj + bar + adr:
            print(l[1])


if __name__ == "__main__":
    main()
