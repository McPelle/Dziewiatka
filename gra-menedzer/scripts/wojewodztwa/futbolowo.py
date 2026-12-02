"""futbolowo.pl — publiczne strony klubów (bez logowania). Profil klubu /club/<id>: „Data powstania” i „Barwy” (kolory hex),
miejscowość i województwo. Identyfikatory klubów zbieramy z tabel /tabela i /terminarz stron klubów danej ligi
(adres strony klubu odgadujemy z jego nazwy: np. „Łysica Bodzentyn” → lysicabodzentyn.futbolowo.pl)."""
import re
from wspolne import bez_ogonkow, html_tekst, norm, pobierz


def subdomeny(nazwa: str, miasto: str):
    baza = re.sub(r"\b(II|III|IV)\b|\b(19|20)\d\d\b", " ", nazwa)
    sl = [w for w in re.split(r"[\s\-\"'.()]+", bez_ogonkow(baza).lower()) if w]
    out = []
    if sl:
        out.append("".join(sl))
        if len(sl) > 1:
            out.append("-".join(sl))
        rdzen = [w for w in sl if w not in ("ks", "lks", "gks", "mks", "uks", "lzs", "gls", "mlks", "ulks", "glks", "sks", "oks", "kks", "zks")]
        if rdzen and rdzen != sl:
            out.append("".join(rdzen))
            out.append("ks" + "".join(rdzen))
        if len(rdzen) >= 3:
            out.append("".join(rdzen[-2:]))  # „Olimpia Pogoń Staszów” → pogonstaszow
    return [s for s in dict.fromkeys(out) if 3 <= len(s) <= 50]


def tabela(sub: str, cache: str):
    """{id: nazwa} z /tabela i /terminarz strony klubu (None, gdy strony nie ma)."""
    out = {}
    jest = False
    for p in ("tabela", "terminarz"):
        t = pobierz(f"https://{sub}.futbolowo.pl/{p}", cache, proby=1)
        if not t or "futbolowo" not in t:
            if p == "tabela":
                return None
            continue
        jest = True
        for m in re.finditer(r'href="[^"]*/club/(\d+)"[^>]*>(.*?)</a>', t, re.S):
            nm = re.sub(r"\s+", " ", html_tekst(m.group(2))).strip()
            if nm:
                out.setdefault(m.group(1), nm)
    return out if jest else None


def profil(cid: str, sub: str, cache: str):
    t = pobierz(f"https://{sub}.futbolowo.pl/club/{cid}", cache)
    if not t:
        return None
    nz = re.search(r"<title>([^<]*?) - informacje o klubie", t)
    d = re.search(r'id="data_created">\s*([^<]*?)\s*<', t) or re.search(r'data_created">\s*([^<]*?)\s*<', t)
    seg = t[t.find("data_colors"):t.find("data_colors") + 3000] if "data_colors" in t else ""
    kol = re.findall(r'colorsCircle"\s*style="background:\s*(#[0-9A-Fa-f]{6})', seg)
    if not kol:
        i = t.find("Barwy")
        kol = re.findall(r'colorsCircle"\s*style="background:\s*(#[0-9A-Fa-f]{6})', t[i:i + 2000]) if i > 0 else []
    miasto = re.search(r'data_city">\s*([^<]*?)\s*<', t)
    herb = re.search(r'src="(https://static\.futbolowo\.pl/assets/)130(/[^"]+)"[^>]*id="clubCrest"', t)
    rok = None
    if d:
        r = re.search(r"\b(18[6-9]\d|19\d\d|20[0-2]\d)\b", d.group(1))
        rok = int(r.group(1)) if r else None
    return {"nazwa": html_tekst(nz.group(1)).strip() if nz else "", "rok": rok, "data": d.group(1).strip() if d else "",
            "barwy": [k.lower() for k in kol][:3], "herb": [herb.group(1) + r + herb.group(2) for r in ("500", "300", "130")] if herb else [], "miasto": miasto.group(1).strip() if miasto else "",
            "url": f"https://{sub}.futbolowo.pl/club/{cid}"}


def klucz(n: str) -> str:
    n = re.sub(r"\b(II|III|IV)\b|\b(18|19|20)\d\d\b", " ", n)
    sl = [w for w in norm(n).split() if w not in ("ks", "lks", "gks", "mks", "uks", "lzs", "gls", "mlks", "ulks", "glks", "sks", "oks", "kks", "zks", "kp", "ts", "klub", "sportowy")]
    return " ".join(sl)


def zgodne(a: str, b: str) -> bool:
    """Klucze nazw zgodne: równe albo krótsza nazwa (≥2 słowa) zawiera się w dłuższej („klimontowianka klimontow” ⊂ „klimontowianka pbi klimontow”)."""
    if a == b:
        return True
    x, y = set(a.split()), set(b.split())
    m = min(len(x), len(y))
    return m >= 2 and (x <= y or y <= x)


def szukaj_klucza(k: str, znane: dict):
    if k in znane:
        return znane[k]
    tr = [v for kk, v in znane.items() if kk != "_strony" and zgodne(k, kk)]
    return tr[0] if len(tr) == 1 else None
