"""Polska Wikipedia (publiczne strony /wiki/ i ?action=raw; licencja CC BY-SA — fakty: rok założenia, barwy, przydomek,
stadion, pojemność, kolory strojów z infoboksu). Wolno (≥2,5 s między zapytaniami), z pamięcią podręczną."""
import re, urllib.parse
from wspolne import html_tekst, norm, pobierz

W = "https://pl.wikipedia.org"


def czlonkowie_kategorii(kat: str, cache: str, glebokosc=1, _widziane=None):
    """Tytuły artykułów w kategorii (z podkategoriami do zadanej głębokości)."""
    _widziane = _widziane if _widziane is not None else set()
    if kat in _widziane:
        return []
    _widziane.add(kat)
    t = pobierz(f"{W}/wiki/{urllib.parse.quote(kat.replace(' ', '_'))}", cache)
    if not t:
        return []
    out = []
    i = t.find('id="mw-pages"')
    if i >= 0:
        seg = t[i:t.find('id="catlinks"', i) if t.find('id="catlinks"', i) > 0 else None]
        out += [html_tekst(x).strip() for x in re.findall(r'<li><a href="/wiki/[^"]+" title="([^"]+)"', seg)]
    if glebokosc > 0:
        j = t.find('id="mw-subcategories"')
        if j >= 0:
            seg = t[j:i if i > j else None]
            for sub in re.findall(r'<a href="/wiki/(Kategoria:[^"]+)" title="[^"]+"', seg):
                out += czlonkowie_kategorii(urllib.parse.unquote(sub).replace("_", " "), cache, glebokosc - 1, _widziane)
    return sorted(set(out))


def klucz_tytulu(t: str) -> str:
    return norm(re.sub(r"\s*\((piłka nożna|klub piłkarski|sekcja piłkarska|klub sportowy)[^)]*\)", "", t))


def dopasuj(nazwa: str, miasto: str, tytuly_po_kluczu: dict):
    """Artykuł o klubie: dokładna nazwa (bez dopisków), potem nazwa bez cyfr rezerw/roku."""
    for k in (norm(nazwa), norm(re.sub(r"\b(II|III|IV)\b", "", nazwa))):
        if k in tytuly_po_kluczu:
            return tytuly_po_kluczu[k]
    return None


def raw(tytul: str, cache: str):
    return pobierz(f"{W}/w/index.php?title={urllib.parse.quote(tytul.replace(' ', '_'))}&action=raw", cache)


def _pole(inf: str, n: str) -> str:
    m = re.search(rf"\|[ \t]*{re.escape(n)}[ \t]*=[ \t]*([^\n]*)", inf)
    return m.group(1).strip() if m else ""


def _czysc(v: str) -> str:
    v = re.sub(r"<ref[^>]*/>|<ref.*?</ref>", "", v, flags=re.S)
    v = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", v)
    v = re.sub(r"\{\{[^{}]*\}\}", "", v)
    v = re.sub(r"<br\s*/?>", "; ", v)
    v = re.sub(r"<[^>]+>|'''?", "", v)
    return re.sub(r"\s+", " ", v).strip(" ;,")


def infobox(tekst: str) -> dict:
    if not tekst:
        return {}
    m = re.search(r"\{\{\s*(Klub sportowy infobox|Klub piłkarski infobox)(.*?)\n\}\}", tekst, re.S)
    if not m:
        return {}
    inf = m.group(2) + "\n}}"
    out = {}
    rok = re.search(r"\b(18[6-9]\d|19\d\d|20[0-2]\d)\b", _czysc(_pole(inf, "data założenia")))
    if rok:
        out["rokZalozenia"] = int(rok.group(1))
    for n in ("barwa1", "barwa2", "barwa3"):
        v = _pole(inf, n).strip().lstrip("#")
        if re.fullmatch(r"[0-9A-Fa-f]{6}", v):
            out.setdefault("barwyHex", []).append("#" + v.lower())
    b = _czysc(_pole(inf, "barwy"))
    if b:
        out["barwy"] = b
    p = _czysc(_pole(inf, "przydomek"))
    if p:
        out["przydomek"] = p
    ob = _pole(inf, "obiekt sportowy") or _pole(inf, "stadion")
    lk = re.search(r"\[\[([^|\]]+)", ob)
    if ob:
        out["stadion"] = _czysc(ob)
    if lk:
        out["stadionArtykul"] = lk.group(1).strip()
    poj = re.search(r"([\d  .]{3,})", _czysc(_pole(inf, "pojemność")))
    if poj:
        out["pojemnosc"] = int(re.sub(r"\D", "", poj.group(1)))
    # komplety strojów (Szablon:Strój): koszulka/spodenki/skarpety, wzory paski_*
    for nr in ("1", "2", "3"):
        s = {}
        for pole in ("lewareka", "koszulka", "prawareka", "spodenki", "skarpety", "paski_kos"):
            v = _pole(inf, pole + nr).strip().lstrip("#")
            if v:
                s[pole] = v
        if any(re.fullmatch(r"[0-9A-Fa-f]{6}", s.get(x, "")) for x in ("lewareka", "koszulka", "spodenki")):
            out.setdefault("stroje", []).append(s)
    return out


def pojemnosc_z_tekstu(tekst: str):
    """Pojemność z sekcji o stadionie: „Obiekt może pomieścić ok. 1 000 widzów”, „posiada obecnie ok. 2 – 2,5 tys. miejsc”.
    Gdy tekst opisuje dawną i obecną pojemność — bierzemy liczbę po „obecnie/dziś/aktualnie”."""
    if not tekst:
        return None
    LICZ = r"(\d+(?:,\d)?\s*tys\.|\d{1,3}(?:[  ]\d{3})?)"
    def wart(v):
        if "tys" in v:
            return int(float(v.split()[0].replace(",", ".")) * 1000)
        return int(re.sub(r"\D", "", v))
    for m in re.finditer(r"==+\s*[^=]*(?:[Ss]tadion|[Oo]biekt|[Bb]oisk)[^=]*==+\n(.*?)(?=\n==[^=]|\Z)", tekst, re.S):
        s = _czysc(m.group(1)).replace("&nbsp;", " ")
        kand = []
        for x in re.finditer(r"(?:pomie[śs]ci[ćc]|pojemno[śs][ćc]\w*|mie[śs]ci)\D{0,40}?" + LICZ, s):
            kand.append((x.start(), wart(x.group(1))))
        for x in re.finditer(LICZ + r"\s*(?:miejsc|widzów|kibiców)", s):
            kand.append((x.start(), wart(x.group(1))))
        kand = [k for k in kand if 50 <= k[1] <= 60000]
        if not kand:
            continue
        ob = [i.start() for i in re.finditer(r"obecnie|dzi[śs]|aktualnie|po (?:przebudowie|modernizacji)", s)]
        if ob:
            po = [k for k in kand if k[0] > ob[0]]
            if po:
                return min(po)[1]
        return min(kand)[1]
    return None


def pojemnosc_stadionu(tytul: str, cache: str):
    t = raw(tytul, cache)
    if not t:
        return None
    m = re.search(r"\|\s*pojemność\s*=\s*([^\n|]*)", t)
    if not m:
        return None
    v = re.search(r"(\d[\d  .]*\d|\d)", _czysc(m.group(1)))
    return int(re.sub(r"\D", "", v.group(1))) if v else None
