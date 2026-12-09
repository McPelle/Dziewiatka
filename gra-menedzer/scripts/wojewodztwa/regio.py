"""Parser publicznych stron regiowyniki.pl (kalendarz rozgrywek, tabele, protokoły meczów, karty obiektów).
Bez logowania; karty drużyn przekierowują do innego serwisu — nie są używane (stadion bierzemy z protokołu meczu domowego)."""
import re
from wspolne import html_tekst, pobierz

BAZA = "https://regiowyniki.pl"
import os
SEZON = os.environ.get("DZ_SEZON_REGIO", "2026/2027")  # hak programu aktualizacja-swiata (tryb sezon)

KATEGORIE = {  # katalog regiowyniki → szczebel gry
    "4_Liga": "IV", "5_Liga": "V", "Klasa_okregowa": "OKR", "Liga_okregowa": "OKR",
    "Klasa_A": "A", "Klasa_B": "B", "Klasa_C": "C", "Puchar_Polski": "PP",
}


def indeks(slug_woj: str, cache: str, sezon=SEZON):
    """Lista rozgrywek województwa: [{kat, grupa, url}]."""
    url = f"{BAZA}/kalendarz/Pilka_Nozna/{sezon}/{slug_woj}/"
    t = pobierz(url, cache)
    if not t:
        return []
    out, widziane = [], set()
    for kat, grupa in re.findall(rf'href="/kalendarz/Pilka_Nozna/{re.escape(sezon)}/{re.escape(slug_woj)}/([^/"]+)/([^/"]+)/"', t):
        if (kat, grupa) in widziane:
            continue
        widziane.add((kat, grupa))
        if kat in KATEGORIE:
            out.append({"kat": KATEGORIE[kat], "katalog": kat, "grupa": grupa,
                        "url": f"{BAZA}/kalendarz/Pilka_Nozna/{sezon}/{slug_woj}/{kat}/{grupa}/"})
    return out


def _tabela(t: str):
    i = t.find('id="tabletotal"')
    if i < 0:
        return []
    j = t.find('role="tabpanel"', i + 20)
    seg = t[i:j if j > 0 else None]
    druzyny = []
    for m in re.finditer(r'tablegroupteam(\d+)">(.*?)</li>', seg, re.S):
        blok = m.group(2)
        nm = re.search(r'<a href="(/druzyna/[^"]+)"\s+class="xhidden-xs">([^<]+)</a>', blok)
        poz = re.search(r'class="label[^"]*nr"[^>]*>(\d+)<', blok)
        pkt = re.findall(r'<div class="col-xs-1[^"]*">(?:<strong>)?(\d+)', blok)
        druzyny.append({"id": m.group(1), "nazwa": html_tekst(nm.group(2)).strip() if nm else "?",
                        "href": nm.group(1) if nm else "", "poz": int(poz.group(1)) if poz else None,
                        "mecze": int(pkt[1]) if len(pkt) > 1 else None})
    return druzyny


def _mecze(t: str):
    mecze = []
    for blok in t.split('<li class="list-group-item">')[1:]:
        m = re.search(r'href="(/mecz/(\d+)/[^"]+)"', blok)
        flagi = re.findall(r'flags/(\d+)\.jpg" border="0" alt="([^"]*)"', blok)
        if not m or len(flagi) < 2:
            continue
        gole = re.findall(r'goals digits">(\d+)<', blok)
        mecze.append({"id": m.group(2), "url": BAZA + m.group(1), "dom": flagi[0][0], "wyj": flagi[-1][0],
                      "domNazwa": flagi[0][1], "wyjNazwa": flagi[-1][1], "rozegrany": len(gole) >= 2})
    return mecze


def liga(url: str, cache: str):
    t = pobierz(url, cache)
    if not t:
        return None
    tyt = re.search(r'<div class="text-center text-muted" style="padding:5px;">([^<]+)</div>', t)
    rundy = [html_tekst(x).strip() for x in re.findall(r"data-target='#collapse\d+'[^>]*>\s*(.*?)</a>", t, re.S)]
    terminy = re.findall(r'<div class="col-xs-6 col-sm-3">([^<]*)</div>', t)
    return {"url": url, "tytul": html_tekst(tyt.group(1)).strip() if tyt else "", "druzyny": _tabela(t), "mecze": _mecze(t),
            "rundy": [r for r in rundy if r][:40], "terminy": terminy[:60]}


def mecz(url: str, cache: str):
    t = pobierz(url, cache)
    if not t:
        return None
    m = re.search(r'<a href="(/stadion/[^"]+/(\d+)/informacje/[^"]*)"[^>]*>\s*<strong itemprop="name">([^<]*)</strong>', t)
    if not m:
        return {"stadion": None}
    loc = re.search(r'itemprop="locality">([^<]*)<', t)
    ul = re.search(r'itemprop="street-address">([^<]*)<', t)
    data = re.search(r'(\d{1,2} [a-ząćęłńóśźż]+ 20\d\d, \d\d:\d\d)', t)
    return {"stadion": html_tekst(m.group(3)).strip(), "stadionId": m.group(2), "stadionUrl": BAZA + m.group(1),
            "miejscowosc": html_tekst(loc.group(1)).strip() if loc else "", "ulica": html_tekst(ul.group(1)).strip() if ul else "",
            "data": data.group(1) if data else ""}


ETYKIETY_OBIEKTU = {"Miejscowość", "Ulica", "Pojemność", "Wymiary", "Oświetlenie", "Nawierzchnia", "Adres", "Kod pocztowy", "Województwo"}


def stadion(url: str, cache: str):
    t = pobierz(url, cache)
    if not t:
        return None
    s = html_tekst(t)
    def pole(n):
        m = re.search(rf"\n{n}\n\s*([^\n]*)\n", s)
        v = (m.group(1).strip() if m else "")
        # puste pole na karcie obiektu: wyrażenie przeskakuje pustą linię i łapie etykietę następnego pola („Pojemność”)
        return "" if v in ("?", "-") or v.rstrip(":") in ETYKIETY_OBIEKTU else v
    poj = pole("Pojemność")
    return {"miejscowosc": pole("Miejscowość"), "ulica": pole("Ulica"), "pojemnosc": int(poj) if poj.isdigit() else None,
            "wymiary": pole("Wymiary"), "oswietlenie": pole("Oświetlenie")}


def herb_url(fid: str) -> str:
    return f"https://static.regiowyniki.pl/flags/{fid}.jpg"
