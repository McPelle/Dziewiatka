"""europlan-online.de — publiczna baza stadionów (to samo źródło, z którego uzupełniano pojemności w poprzednich
województwach). Strony lig (index.php?s=liga&id=…) zawierają znaczniki mapy: klub, obiekt, link, współrzędne;
karta obiektu: adres, „Kapazität” (w Polsce — pojemność podawana przez związek), nawierzchnia, bieżnia, oświetlenie,
a także „Stadien im Umkreis” — obiekty w okolicy (tak docieramy do boisk klubów niższych klas)."""
import html as _h
import re
from wspolne import pobierz

B = "https://www.europlan-online.de/"


def _znaczniki(s: str):
    out = []
    for m in re.finditer(r"fromLonLat\(\[\s*([\d.]+)\s*,\s*([\d.]+)\s*\]\)\s*\),\s*name:\s*'(.*?)'\s*\}\)", s, re.S):
        blok = m.group(3).replace("\\/", "/")
        kl = re.search(r"<strong>(.*?)</strong><br/>(.*?)<br/><a href=\"([^\"]+stadion-(\d+)\.html)\"", blok)
        if kl:
            out.append({"klub": _h.unescape(kl.group(1)).strip(), "obiekt": _h.unescape(kl.group(2)).strip(),
                        "url": B + kl.group(3), "id": kl.group(4), "lon": float(m.group(1)), "lat": float(m.group(2))})
    return out


def liga(lid: str, cache: str):
    s = pobierz(f"{B}index.php?s=liga&id={lid}", cache)
    if not s:
        return [], []
    dzieci = re.findall(r'href="index.php\?s=liga&id=(\d+)"', s)
    return _znaczniki(s), dzieci


def stadion(url: str, cache: str):
    s = pobierz(url, cache)
    if not s:
        return None
    i = s.find("Stadiondaten"); j = s.rfind("Anschrift", 0, i)
    t = re.sub(r"<script.*?</script>", "", s[j:i + 3000], flags=re.S)
    t = re.sub(r"\s+", " ", _h.unescape(re.sub(r"<[^>]+>", " | ", t)))
    def pole(n):
        m = re.search(rf"{n}:\s*([^|]*)", t)
        return m.group(1).strip() if m else ""
    kap = re.sub(r"[^\d]", "", pole("Kapazität").split("(")[0])
    sitz = re.search(r"(\d[\d.]*)\s*Sitzpl", t)
    adr = re.search(r"Anschrift \|(.*?)\| Stadiondaten", t)
    cz = [x.strip() for x in adr.group(1).split("|") if x.strip()] if adr else []
    return {"pojemnosc": int(kap) if kap else None, "siedzace": int(sitz.group(1).replace(".", "")) if sitz else None,
            "nawierzchnia": pole("Untergrund"), "biezn": pole("Laufbahn"), "oswietlenie": pole("Flutlicht vorhanden"),
            "obiekt": cz[0] if cz else "", "adres": ", ".join(cz[1:]), "okolica": _znaczniki(s)}


def szukaj(fraza: str, cache: str):
    """Wyszukiwarka europlan: [{klub, liga, url}]."""
    import urllib.parse
    s = pobierz(B + "index.php?s=search&search=" + urllib.parse.quote(fraza), cache)
    if not s:
        return []
    out = []
    for m in re.finditer(r'<div class="result">.*?<strong>(.*?)</strong>.*?Liga: <a[^>]*>(.*?)</a>.*?href="([^"]+stadion-(\d+)\.html)"[^>]*>&raquo;', s, re.S):
        out.append({"klub": _h.unescape(re.sub("<[^>]+>", "", m.group(1))).strip(), "liga": _h.unescape(re.sub("<[^>]+>", "", m.group(2))).strip(),
                    "url": (m.group(3) if m.group(3).startswith("http") else B + m.group(3).lstrip("/")), "id": m.group(4)})
    return out
