# Prawdziwe barwy klubów z publicznych kart „Skarb – O klubie” serwisu 90minut.pl (pole „Barwy:”) dla klubów, którym audyt
# strojów wykazał E14 (barwy zgadywane) albo E04 (domowy poza barwami). Przegląda tabele rozgrywek regionalnych 2026/27
# (ligireg-1…16: IV liga → klasa C), paruje drużyny z klubami gry po podobieństwie nazw (moduł scripts/wojewodztwa/minut90:
# tok/podob, zwykłe HTTP, ISO-8859-2, uczciwy User-Agent, odstęp 2 s, pamięć podręczna cache/ — gitignorowana) i czyta kartę.
# Karty redagują użytkownicy serwisu → barwy tylko, gdy opis daje ≥ 1 kolor rozpoznany słownikiem; para niejednoznaczna = brak.
# Wyjście: wynik/barwy_90minut.json {nazwa: {barwy, slowa, strona}}; ponowne uruchomienie = kolejny cykl (z pamięci + braki).
# Użycie: python3 -I scripts/stroje-audyt/barwy_90minut.py [wynik/po.json]
import importlib.util, json, os, re, sys
TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(TU, "..", "wojewodztwa"))
import minut90 as m90  # noqa: E402
_s = importlib.util.spec_from_file_location("barwy_zrodla", os.path.join(TU, "barwy_zrodla.py"))
bz = importlib.util.module_from_spec(_s); _s.loader.exec_module(bz)  # słownik kolorów (kolory_z, para)
C = os.path.join(TU, "cache", "90minut")
# Pary sprawdzone ręcznie (adres z karty 90minut = miejscowość klubu gry; nazwa w serwisie inna niż w terminarzu):
RECZNE = {
    "LKS Piotrowice": "4656",            # LKS Piotrowice (k. Oświęcimia), ul. Kościelna 10, Piotrowice, gm. Przeciszów
    "Korona Harmęże": "6650",            # LKS Harmęże, ul. Borowskiego 31, Harmęże
    "Jasienianka Jasień": "5298",        # LKS Jasień Brzeski (Jasień, gm. Brzesko)
    "Błękitni Przyborów": "11145",       # GKS Przyborów (k. Brzeska), Przyborów 183, gm. Szczurowa
    "Jedność 32 Przyszowice": "5237",    # karta rezerw (Jedność 32 II Przyszowice), ul. Szkolna 1, Przyszowice
    "LKS Tworków": "16160",              # karta rezerw (LKS II Tworków)
    "LKS Mszalnica-Kamionka Wielka": "16017",  # LKS Mszalnica, Mszalnica 166, Kamionka Wielka
}
REZ = re.compile(r"\s+(II|III|IV|2)\b")


def druzyny():
    out = {}  # id_klub → nazwa 90minut
    for nr in range(1, 17):
        for tx, h in m90.linki(m90.strona(f"{m90.B}/ligireg-{nr}.html", C)):
            if "2026/2027" not in tx or "/liga/" not in h: continue
            url = h if h.startswith("http") else m90.B + h
            for t2, h2 in m90.linki(m90.strona(url, C)):
                mm = re.search(r"skarb\.php\?id_klub=(\d+)", h2)
                if mm and t2: out.setdefault(mm.group(1), t2)
    return out


def main():
    po = json.load(open(sys.argv[1] if len(sys.argv) > 1 else os.path.join(TU, "wynik", "po.json")))
    cel = [n for n, e in po["kluby"].items() if any(x.startswith(("E14_", "E04_")) for x in e)]
    # rezerwy dziedziczą barwy pierwszego zespołu; szukamy ich kart tylko wtedy, gdy rezerwy wciąż są bez barw (E14)
    cel = [n for n in cel if not REZ.search(n) or n == "Korona III Kielce" or any(x.startswith("E14_") for x in po["kluby"][n])]
    plik = os.path.join(TU, "wynik", "barwy_90minut.json")
    wynik = json.load(open(plik)) if os.path.exists(plik) else {}
    d = druzyny(); bz.siec.log(f"drużyn 90minut 2026/27: {len(d)}")
    braki = []
    for n in cel:
        if n in wynik: continue
        oc = sorted(((m90.podob(n, t), i, t) for i, t in d.items()), reverse=True)
        if n in RECZNE: oc = [(1.0, RECZNE[n], d.get(RECZNE[n], n))]
        if not oc or oc[0][0] < 0.55 or (len(oc) > 1 and oc[1][0] == oc[0][0] and oc[1][2] != oc[0][2]):
            braki.append((n, "brak pary" if not oc or oc[0][0] < 0.55 else f"niejednoznaczne: {oc[0][2]} / {oc[1][2]}")); continue
        miasto = [t for t in m90.tok(n) if t not in m90.tok(oc[0][2])]
        k = m90.karta(oc[0][1], C) or {}
        b = k.get("barwy", "")
        kol, slowa = bz.kolory_z(b)
        if not kol and REZ.search(n):  # rezerwy: karta pierwszego zespołu (ten sam klub)
            pierwsza = REZ.sub("", n.replace("II/KS", "KS")).strip()
            op = sorted(((m90.podob(pierwsza, t), i, t) for i, t in d.items() if not REZ.search(t)), reverse=True)
            if op and op[0][0] >= 0.55 and not (len(op) > 1 and op[1][0] == op[0][0]):
                k = m90.karta(op[0][1], C) or {}; b = k.get("barwy", ""); kol, slowa = bz.kolory_z(b)
                if kol: oc = [op[0]]
        if not kol: braki.append((n, f"karta bez barw ({oc[0][2]})")); continue
        wynik[n] = {"barwy": bz.para(kol), "slowa": slowa[:80], "strona": f"90minut.pl: {oc[0][2]} — {k.get('url')}",
                    **({"uwaga": "nazwa różna: " + " ".join(miasto)} if miasto else {})}
        bz.siec.log(f"[ok] {n} ← {oc[0][2]}: {slowa}")
    json.dump(wynik, open(plik, "w"), ensure_ascii=False, indent=1)
    open(os.path.join(TU, "wynik", "barwy_90minut_braki.txt"), "w").write("\n".join(f"{a}\t{b}" for a, b in braki) + "\n")
    bz.siec.log(f"znalezione: {len(wynik)}, braki: {len(braki)}")


if __name__ == "__main__":
    main()
