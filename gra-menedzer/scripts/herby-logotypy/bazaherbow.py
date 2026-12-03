"""bazaherbow.pl — publiczna baza herbów klubów (Podkarpacie, Lubelszczyzna, Małopolska, Świętokrzyskie, „Inne”):
indeks z list województw (nazwa klubu, powiat, strona profilu, plik herbu w pełnej rozdzielczości z wp-content/uploads).
Bez logowania; pliki pobierane bezpośrednio (nie przez /download/ ani zablokowane w robots.txt /dlm_uploads/)."""
import html, os, re, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "wojewodztwa"))
from wspolne import pobierz  # noqa: E402

LISTY = ["wojewodztwo-podkarpackie", "wojewodztwo-swietokrzyskie", "wojewodztwo-lubelskie", "wojewodztwo-malopolskie", "inne"]


def indeks(cache: str):
    out = []
    for lista in LISTY:
        for nr in range(1, 40):
            url = f"https://bazaherbow.pl/{lista}/" + (f"page/{nr}/" if nr > 1 else "")
            t = pobierz(url, cache, proby=2)
            if not t:
                break
            n0 = len(out); znane = {x["strona"] for x in out}
            for m in re.finditer(r'<a class="bh-cc"\s+href="(https://bazaherbow\.pl/[^"]+/)"[^>]*aria-label="Przejdź do profilu: ([^"]+)"(.*?)</a>', t, re.S):
                blok = m.group(3)
                img = re.search(r'data-src="(https://bazaherbow\.pl/wp-content/uploads/[^"]+?)(-\d+x\d+)?\.(png|jpe?g|webp|gif)"', blok) \
                    or re.search(r'src="(https://bazaherbow\.pl/wp-content/uploads/[^"]+?)(-\d+x\d+)?\.(png|jpe?g|webp|gif)"', blok)
                loc = re.search(r'bh-cc-loc">([^<]*)<', blok)
                if img and m.group(1) not in znane:
                    znane.add(m.group(1))
                    out.append({"nazwa": html.unescape(m.group(2)).strip(), "strona": m.group(1), "plik": img.group(1) + "." + img.group(3),
                                "powiat": html.unescape(loc.group(1)).strip() if loc else "", "lista": lista})
            if len(out) == n0 or f"/{lista}/page/{nr + 1}/" not in t:
                break
    return out
