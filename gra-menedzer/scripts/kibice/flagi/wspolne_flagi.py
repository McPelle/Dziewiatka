"""Wspólne narzędzia zbierania flag kibiców: lista klubów gry, dopasowanie nazw, barwy, filtr treści."""
import json, os, re, sys

TU = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.dirname(os.path.dirname(os.path.dirname(TU)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(TU)), "wojewodztwa"))
from wspolne import norm  # noqa: E402

DANE = os.path.join(TU, "dane")
CACHE_SO = os.path.join(os.path.dirname(TU), "dane", "cache", "flagi_so")

# formy prawne i słowa ogólne pomijane przy dopasowaniu (jak scripts/kibice/scal.py)
FORMY = {"ks", "mks", "gks", "lks", "kks", "rks", "mzks", "mlks", "glks", "ts", "kp", "klub", "sportowy", "sp", "z", "o", "oo", "ssa", "sa", "uks",
         "zks", "wks", "fc", "ofk", "mkp", "ckp", "pilka", "nozna", "pilkarski", "sekcja", "pilkarska", "sportowe", "stowarzyszenie", "towarzystwo", "s", "a"}
ALIAS = {"GKS Jastrzębie": "GKS 62 Jastrzębie", "Resovia Rzeszów": "Resovia", "AZS Podlasie Biała Podlaska": "Podlasie Biała Podlaska", "Dolcan Ząbki": "Ząbkovia Ząbki",
         "Dyskobolia Grodzisk Wielkopolski": "Nasza Dyskobolia Grodzisk Wielkopolski", "RKS Radomski": "RKS Radomsko", "Grys Słupsk": "Gryf Słupsk",
         "Beskid Anrychów": "Beskid Andrychów", "Mławska Wiara": "Mławianka Mława", "Stal Gorzów": "Stal Gorzów Wielkopolski"}


def kluby_gry():
    """{nazwa: {woj, miasto, poziom, pierwsza?}} — z scripts/kibice/dane/kluby.json (npx tsx scripts/kibice/lista.ts)."""
    with open(os.path.join(os.path.dirname(TU), "dane", "kluby.json"), encoding="utf-8") as f:
        return json.load(f)["kluby"]


def slowa(s):
    s = re.sub(r"\((?:piłka nożna|klub piłkarski|sekcja piłkarska|klub sportowy)[^)]*\)", "", s)
    return frozenset(w for w in norm(s).split() if w not in FORMY and not re.fullmatch(r"(18|19|20)\d\d", w))


class Dopasowanie:
    """Nazwa ze źródła → nazwa klubu gry. Kluby o tej samej nazwie w różnych województwach rozróżnia miejscowość
    (nazwy w grze mają wtedy dopisek miejscowości) albo województwo źródła; niejednoznaczne → None."""

    def __init__(self, kluby):
        self.k = kluby
        self.pelna, self.sl = {}, {}
        for n, v in kluby.items():
            if v.get("pierwsza"):
                continue
            self.pelna.setdefault(norm(n), []).append(n)
            self.sl.setdefault(slowa(n), []).append(n)
        self.lista = [(n, slowa(n)) for v in self.pelna.values() for n in v]

    def _wybierz(self, kand, woj):
        kand = sorted(set(kand))
        if len(kand) <= 1:
            return kand[0] if kand else None
        if woj:
            w = [n for n in kand if self.k[n]["woj"] == woj]
            if len(w) == 1:
                return w[0]
        poz = sorted(kand, key=lambda n: self.k[n]["poziom"])
        if self.k[poz[1]]["poziom"] - self.k[poz[0]]["poziom"] >= 2:
            return poz[0]
        return None

    def __call__(self, ref, woj=None):
        ref = ALIAS.get(ref.strip(), ref)
        ref = re.sub(r"\s*\((?:piłka nożna|klub piłkarski)[^)]*\)", "", ref).strip()
        if norm(ref) in self.pelna:
            return self._wybierz(self.pelna[norm(ref)], woj)
        s = slowa(ref)
        if not s:
            return None
        if s in self.sl:
            return self._wybierz(self.sl[s], woj)
        kand = [n for n, sn in self.lista if len(s) >= 2 and s <= sn and any(w in s for w in norm(self.k[n]["miasto"]).split())]
        if not kand:
            kand = [n for n, sn in self.lista if len(s) >= 2 and len(s - sn) == 0]
        return self._wybierz(kand, woj) if kand else None


# barwy: rdzeń przymiotnika → kolor (odcienie przybliżone)
KOLORY = [("biał", "#ffffff"), ("czerwon", "#d01c1f"), ("niebiesk", "#1f4fb5"), ("granat", "#16295e"), ("błękit", "#4fa8e8"), ("zielon", "#14883b"),
          ("żółt", "#f6d10a"), ("złot", "#d4a72c"), ("czarn", "#111111"), ("pomarańcz", "#f07d00"), ("bordow", "#7a1630"), ("fiolet", "#6a2c91"),
          ("srebr", "#b9b9b9"), ("szar", "#7f7f7f"), ("brąz", "#6b3e1e"), ("różow", "#e46aa0"), ("turkus", "#1aa6a6"), ("seledyn", "#8fd18f")]


def kolor(slowo):
    s = slowo.lower()
    for r, h in KOLORY:
        if s.startswith(r) or s.startswith(r[:-1] + "o"):
            return h
    return None


def barwy(opis):
    """„żółto-biało-niebieskie” → ['#f6d10a', '#ffffff', '#1f4fb5'] (kolejność jak w opisie)."""
    if not opis:
        return []
    out = []
    for cz in re.split(r"[-–\s,/]+", opis.lower()):
        c = kolor(cz)
        if c:
            out.append(c)
    return out


# Filtr treści: polityka, rasizm, antysemityzm, homofobia, wulgaryzmy, symbole zakazane, przemoc, osoby (upamiętnienia)
# słowa całe (krótkie skróty) i rdzenie (dowolna końcówka: „geju”, „kurwa”, „pamięci”)
ZAKAZANE_SLOWA = re.compile(r"\b(88|14/88|1488|ss|ns|nsdap|acab|hwdp|1312|jp|psy|upa|rip|r\.i\.p|war|ss-|sa)\b", re.I)
ZAKAZANE = re.compile(
    r"\b(white|aryan|ariy|jude|juden|żyd|zyd|jew|ciot|pedał|pedal|pedzi|gej|lgbt|tęcz|tecz|antifa|jeb|kurw|chuj|huj|pizd|pierd|fuck|cip|dziwk|szmat|cwel|kutas|"
    r"zabij|śmier|smier|death|kill|wojn|banderow|wołyń|wolyn|smoleńsk|smolensk|katyń|katyn|wyklęt|wyklet|niepodleg|marsz|ojczyzn|bóg honor|bog honor|narod|nacjonal|"
    r"polska walcząca|celtic|swastyk|policj|milicj|pamięci|pamieci|tusk|kaczyń|kaczyn|rząd|rzad|sejm|islam|muzułm|muzulm|imigran|uchodź|uchodz|murzyn|czarnuch|cygan|banan|rasist|"
    r"anty|ustawk|hooligans? war)", re.I)


def dozwolony(tekst):
    t = tekst.strip()
    if not t or len(t) > 64:
        return False
    # „White Red Brothers”, „White Blue Fans” — barwy klubu, nie hasło; samo „white …” nadal odrzucane
    t = re.sub(r"(?i)\bwhite(?=[\s-]+(red|blue|green|black|czerwon|niebiesk|zielon))", "biało", t)
    if ZAKAZANE.search(t) or ZAKAZANE_SLOWA.search(t) or "[*]" in t:
        return False
    return True
