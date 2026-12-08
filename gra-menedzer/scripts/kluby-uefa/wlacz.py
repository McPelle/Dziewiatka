"""Włącza do plików gry (src/data/kluby-europejskie/*.ts) wynik przebudowy buduj.py na danych scalonych (scal.py) — BEZ
nadpisywania tego, co już jest (ręczne korekty innych agentów, dopelnij.py, poprawki herbów zostają):
  • nowe kluby (spoza LM/LE/LK 2026/27, z dodatkowe.py) — dopisane rekordy we wszystkich plikach,
  • istniejące kluby — tylko PUSTE pola uzupełnione z przebudowy (data ur., kraj, poz. szczegółowa, numer, wzrost, waga
    zawodnika; brakujące klucze szczegółów),
  • daty urodzenia z daty_ur.py (KC_DANE/daty_ur.json) — z przekluczowaniem karier (historia.ts) i uwag kadry (szczegoly.ts),
    bo klucz zawodnika to „klub|nazwisko|data ur.”,
  • barwy klubu, gdy brak w źródłach barw (Wikidane P6364, infoboks): z kompletu domowego 2026/27 z infoboksu
    (koszulka + kolor wzoru / spodenki) — źródło dopisane w `zrodla`.
Użycie: GT=<katalog gry z przebudowy> KC_DANE=<dane scalone> [GRA=<repo gry>] python3 -I wlacz.py [--sucho]"""
import json, os, re, sys

TU = os.path.dirname(os.path.abspath(__file__))
GT = os.environ["GT"]
KC = os.environ.get("KC_DANE", "")
GRA = os.environ.get("GRA") or os.path.abspath(os.path.join(TU, "..", ".."))
D, DT = os.path.join(GRA, "src/data/kluby-europejskie"), os.path.join(GT, "src/data/kluby-europejskie")
SUCHO = "--sucho" in sys.argv
js = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":"))
REK = re.compile(r'^  ("(?:[^"\\]|\\.)*"): (.*?)(,?)$')


class Plik:
    """Plik danych „jeden rekord = jeden wiersz” (słownik `  "klucz": wartość,` albo lista `  {…},`)."""

    def __init__(self, sciezka, lista=False):
        self.p, self.lista = sciezka, lista
        self.wiersze = open(sciezka, encoding="utf-8").read().split("\n")
        self.rek = {}  # klucz → (indeks wiersza, wartość)
        for i, l in enumerate(self.wiersze):
            if lista:
                if l.startswith("  {"):
                    v = json.loads(l.strip().rstrip(","))
                    self.rek[v["id"]] = (i, v)
            else:
                m = REK.match(l)
                if m:
                    self.rek[json.loads(m.group(1))] = (i, json.loads(m.group(2)))
        self.nowe = []

    def ustaw(self, k, v):
        if k in self.rek and self.rek[k][0] >= 0:
            i, _ = self.rek[k]
            self.wiersze[i] = "  " + js(v) + "," if self.lista else f"  {json.dumps(k, ensure_ascii=False)}: {js(v)},"
            self.rek[k] = (i, v)
        else:  # nowy rekord (także ponowne ustawienie nowego) — jeden wpis na klucz
            self.nowe = [x for x in self.nowe if x[0] != k] + [(k, v)]; self.rek[k] = (-1, v)

    def usun(self, k):
        i, _ = self.rek.pop(k)
        if i >= 0:
            self.wiersze[i] = None
        else:
            self.nowe = [x for x in self.nowe if x[0] != k]

    def get(self, k):
        return self.rek.get(k, (0, None))[1]

    def zapisz(self):
        w = [l for l in self.wiersze if l is not None]
        kon = max(i for i, l in enumerate(w) if l.strip() in ("];", "};"))
        dod = ["  " + js(v) + "," if self.lista else f"  {json.dumps(k, ensure_ascii=False)}: {js(v)}," for k, v in self.nowe if self.rek.get(k, (None,))[0] == -1]
        w = w[:kon] + dod + w[kon:]
        if not SUCHO:
            open(self.p + ".tmp", "w", encoding="utf-8").write("\n".join(w))
            os.replace(self.p + ".tmp", self.p)


zm = {"kluby_nowe": 0, "pola_kadr": 0, "daty_ur": 0, "historia_nowe": 0, "historia_przeklucz": 0, "szczegoly_klucze": 0, "otoczenie_nowe": 0, "herby_nazwy": 0, "barwy_z_kompletu": 0}
U, UT = Plik(f"{D}/uzupelnienia.ts", True), Plik(f"{DT}/uzupelnienia.ts", True)
K, KT = Plik(f"{D}/kadry.ts"), Plik(f"{DT}/kadry.ts")
H, HT = Plik(f"{D}/historia.ts"), Plik(f"{DT}/historia.ts")
S, ST = Plik(f"{D}/szczegoly.ts"), Plik(f"{DT}/szczegoly.ts")
O, OT = Plik(f"{D}/otoczenie.ts"), Plik(f"{DT}/otoczenie.ts")
istniejace = set(U.rek)

# 1) nowe kluby — całe rekordy
for kid, (_, v) in UT.rek.items():
    if kid not in istniejace:
        U.ustaw(kid, v); zm["kluby_nowe"] += 1
        for a, b in ((K, KT), (S, ST), (O, OT)):
            x = b.get(kid)
            if x is not None and a.get(kid) is None:
                a.ustaw(kid, x)
                if a is O:
                    zm["otoczenie_nowe"] += 1

DU_PRZEB = {}
# 2) istniejące kluby — puste pola zawodników i brakujące klucze szczegółów
for kid in istniejace:
    w, wt = K.get(kid), KT.get(kid)
    if w and wt:
        po = {(z[0], z[1]): z for z in wt}
        zmiana = False
        for z in w:
            t = po.get((z[0], z[1]))
            if not t:
                continue
            for i in (3, 5, 6, 7, 8):
                if not z[i] and t[i]:
                    z[i] = t[i]; zmiana = True; zm["pola_kadr"] += 1
            if not z[2] and t[2]:  # data ur. z przebudowy (Wikidane / UEFA) — przez krok 3, bo zmienia klucz kariery
                DU_PRZEB[f"{kid}|{z[0]}|{z[1]}"] = {"dataUr": t[2]}
        if zmiana:
            K.ustaw(kid, w)
    s, st = S.get(kid), ST.get(kid)
    if s is not None and st:
        dod = {a: b for a, b in st.items() if a not in s and a != "adresStadionu"}
        if dod:
            s.update(dod); S.ustaw(kid, s); zm["szczegoly_klucze"] += len(dod)

# 3) daty urodzenia (daty_ur.py) + przekluczowanie karier i uwag
DU = json.load(open(os.path.join(KC, "daty_ur.json"))) if KC and os.path.exists(os.path.join(KC, "daty_ur.json")) else {}
DU = {**DU_PRZEB, **DU}
for kid in list(K.rek):
    w = K.get(kid); zmiana = False
    for z in w:
        d = DU.get(f"{kid}|{z[0]}|{z[1]}")
        if z[2] or not d:
            continue
        z[2] = d["dataUr"]; zmiana = True; zm["daty_ur"] += 1
        stary, nowy = f"{kid}|{z[1]}|", f"{kid}|{z[1]}|{z[2]}"
        if H.get(stary) is not None and H.get(nowy) is None and sum(1 for y in w if y[1] == z[1] and not y[2]) == 0:
            H.ustaw(nowy, H.get(stary)); H.usun(stary); zm["historia_przeklucz"] += 1
        s = S.get(kid)
        if s and s.get("uwagiKadry", {}).get(f"{z[1]}|") is not None:
            s["uwagiKadry"][f"{z[1]}|{z[2]}"] = s["uwagiKadry"].pop(f"{z[1]}|"); S.ustaw(kid, s)
        u = U.get(kid)
        if u is not None and d.get("zr") and d["zr"] not in u.setdefault("zrodla", []) and len(u["zrodla"]) < 40:
            u["zrodla"].append(d["zr"]); U.ustaw(kid, u)
    if zmiana:
        K.ustaw(kid, w)

# kariery z przebudowy — tylko dla zawodników, którzy są w kadrach po włączeniu (klucz „klub|nazwisko|data ur.”)
klucze = {f"{kid}|{z[1]}|{z[2] or ''}" for kid in K.rek for z in K.get(kid)}
datowane = {}  # „klub|nazwisko|” (przebudowa bez daty) → klucz z datą z daty_ur.py, gdy nazwisko w klubie jednoznaczne
for kid in K.rek:
    w = K.get(kid)
    for z in w:
        if z[2] and sum(1 for y in w if y[1] == z[1]) == 1:
            datowane[f"{kid}|{z[1]}|"] = f"{kid}|{z[1]}|{z[2]}"
for k, (_, v) in HT.rek.items():
    k2 = k if k in klucze else datowane.get(k)
    if k2 and H.get(k2) is None:
        H.ustaw(k2, v); zm["historia_nowe"] += 1

# 4) barwy z kompletu domowego, gdy brak
for kid in list(U.rek):
    u = U.get(kid)
    dom = (u.get("stroje") or {}).get("domowy")
    if u.get("barwy") or not dom or not dom.get("koszulka"):
        continue
    a = dom["koszulka"].lower()
    b = next((x.lower() for x in (dom.get("kolor2"), dom.get("spodenki"), dom.get("getry")) if x and x.lower() != a), "#ffffff" if a != "#ffffff" else "#000000")
    u["barwy"] = [a, b]
    art = ((S.get(kid) or {}).get("zrodla") or {}).get("dane") or "https://en.wikipedia.org"
    zr = f"{art} (barwy: komplet domowy z infoboksu — Kit_body / body, shorts)"
    if zr not in u.setdefault("zrodla", []):
        u["zrodla"].append(zr)
    U.ustaw(kid, u); zm["barwy_z_kompletu"] += 1

# 5) herby — tylko nowe nazwy
ht = open(f"{D}/herby.ts", encoding="utf-8").read()
m = re.search(r"(HERBY_EURO_NAZWY: Record<string, string> = )(\{.*\});", ht, re.S)
HN = json.loads(m.group(2))
HNT = json.loads(re.search(r"HERBY_EURO_NAZWY: Record<string, string> = (\{.*\});", open(f"{DT}/herby.ts", encoding="utf-8").read(), re.S).group(1))
for a, b in HNT.items():
    if a not in HN:  # istniejące nazwy (z ręcznymi korektami, np. „Milan”) zostają
        HN[a] = b; zm["herby_nazwy"] += 1
if not SUCHO:
    open(f"{D}/herby.ts", "w", encoding="utf-8").write(ht[:m.start(2)] + json.dumps(HN, ensure_ascii=False, indent=0).replace("\n", " ") + ";\n" + ht[m.end():].lstrip(";\n"))

for p in (U, K, H, S, O):
    p.zapisz()
print("włączono:", zm, "(sucho)" if SUCHO else "")
