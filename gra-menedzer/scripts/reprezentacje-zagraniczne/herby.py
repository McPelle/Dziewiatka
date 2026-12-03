"""Prawdziwe herby/emblematy federacji (211 reprezentacji) — pobranie oryginału, wycięcie tła, 256 px (jak pipeline herbów klubów).

Źródła (pierwsze trafienie wygrywa; każde z zapisem URL i licencji):
  1. uefa.com — logo federacji członkowskiej UEFA (img.uefa.com/imgml/uefacom/elements/logos/ma/<KOD>.svg, wektor),
  2. en.wikipedia — plik z infoboksu reprezentacji (pole Badge; Commons albo lokalny plik en.wiki z licencją),
  3. Wikidata — P154 (logo) federacji (plik z Commons),
  4. inne wersje językowe Wikipedii (fr, es, de, pt, pl, ar, ru) — plik z infoboksu artykułu reprezentacji (przez sitelinki Wikidanych).
Pobieranie: uczciwy UA, pamięć podręczna, odstępy, Retry-After (wiki.py). Przy 429 jednego hosta skrypt przechodzi do kolejnych krajów
z innych źródeł (UEFA) — kolejne uruchomienie dokańcza braki z pamięci podręcznej.

Wyjście: assets/herby/reprezentacje/<KOD>.png (RGBA, dłuższy bok 256 px, tło wycięte) + .dane/herby.json {kod: {plik, zrodlo, licencja, strona}}.
Uruchomienie: python3 -I herby.py [--tylko KOD,KOD] [--odswiez]
"""
import io, json, os, re, subprocess, sys, tempfile, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import wiki, B, GRA
from kraje_rz import kraje
sys.path.insert(0, os.path.join(GRA, "scripts", "oryginaly"))
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
import wytnij_tlo  # noqa: E402

OUT = os.path.join(GRA, "assets", "herby", "reprezentacje")
os.makedirs(OUT, exist_ok=True)
META_P = f"{B}/herby.json"
META = json.load(open(META_P)) if os.path.exists(META_P) else {}
P = json.load(open(f"{B}/parsed.json")) if os.path.exists(f"{B}/parsed.json") else {}
WD = json.load(open(f"{B}/wikidane.json")) if os.path.exists(f"{B}/wikidane.json") else {}
ART = json.load(open(f"{B}/artykuly.json")) if os.path.exists(f"{B}/artykuly.json") else {}
UEFA_KOD = {"KVX": "KOS"}
BOK = 256
args = sys.argv[1:]
TYLKO = set(args[args.index("--tylko") + 1].split(",")) if "--tylko" in args else None
ODSWIEZ = "--odswiez" in args


def czysc_lic(s):
    return re.sub(r"<[^>]+>", "", s or "").strip()


def plik_info(plik, host="en.wikipedia.org"):
    """URL miniatury PNG (szer. 512), strona opisu i licencja pliku (extmetadata)."""
    d = wiki.api({"action": "query", "titles": "File:" + plik, "prop": "imageinfo", "iiprop": "url|extmetadata|mime", "iiurlwidth": "512"}, host)
    try:
        ii = d["query"]["pages"][0]["imageinfo"][0]
    except (KeyError, IndexError, TypeError):
        return None
    em = ii.get("extmetadata") or {}
    lic = czysc_lic((em.get("LicenseShortName") or {}).get("value")) or czysc_lic((em.get("UsageTerms") or {}).get("value"))
    nonfree = (em.get("NonFree") or {}).get("value")
    # oryginał dla SVG (render lokalny) i małych plików niewolnych — miniatury upload.wikimedia.org często odpowiadają 429
    oryg = (ii.get("mime") == "image/svg+xml" or nonfree) and ii.get("url")
    return {"url": oryg or ii.get("thumburl") or ii.get("url"), "strona": ii.get("descriptionurl"), "licencja": lic + (" (plik niewolny — znak federacji, użycie jak herby klubów)" if nonfree else ""), "mime": ii.get("mime")}


def svg_png(b):
    with tempfile.TemporaryDirectory() as t:
        s, p = os.path.join(t, "a.svg"), os.path.join(t, "a.png")
        open(s, "wb").write(b)
        subprocess.run(["inkscape", s, "-h", "512", "-o", p], capture_output=True, timeout=120)
        return Image.open(p).convert("RGBA") if os.path.exists(p) else None


def obrobka(im):
    """Wycięcie tła (gdy obraz nieprzezroczysty: biel albo zalewanie od krawędzi), ciasny kadr, dłuższy bok 256 px."""
    im = im.convert("RGBA")
    a = np.asarray(im)
    if a[..., 3].min() > 250:  # brak przezroczystości → tło do wycięcia
        rogi = np.concatenate([a[:3, :3, :3].reshape(-1, 3), a[:3, -3:, :3].reshape(-1, 3), a[-3:, :3, :3].reshape(-1, 3), a[-3:, -3:, :3].reshape(-1, 3)])
        if rogi.min() > 225:
            im = wytnij_tlo.wykoncz(im, wytnij_tlo.biel(im))
        elif rogi.std() < 12:
            im = wytnij_tlo.wykoncz(im, wytnij_tlo.zalewanie(im, 40))
    bb = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    if bb:
        im = im.crop(bb)
    w, h = im.size
    s = BOK / max(w, h)
    return im.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)


def bialy(im):
    a = np.asarray(im.convert("RGBA")).astype(np.float32)
    m = a[..., 3] > 128
    if m.sum() < 50:
        return True
    rgb = a[..., :3][m]
    return float((rgb.min(axis=1) > 200).mean()) > 0.85


def z_url(url):
    import urllib.request, urllib.error
    import hashlib
    kl = os.path.join(wiki.KAT, "bin_" + hashlib.sha1(url.encode()).hexdigest())
    if os.path.exists(kl):
        b = open(kl, "rb").read()
    else:
        import time
        b = None
        for proba in range(8):
            czek = wiki._ost[0] + wiki.ODSTEP - time.time()
            if czek > 0:
                time.sleep(czek)
            wiki._ost[0] = time.time()
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": wiki.UA}), timeout=60) as r:
                    b = r.read()
                break
            except urllib.error.HTTPError as e:
                if e.code == 404:
                    return None
                if e.code == 429:
                    ra = e.headers.get("Retry-After")
                    time.sleep(min(int(ra) if ra and ra.isdigit() else 15 * (proba + 1), 120))
                    continue
                return None
            except Exception:
                time.sleep(5)
        if not b:
            return None
        open(kl, "wb").write(b)
    if b[:5] == b"<?xml" or b.lstrip()[:4] == b"<svg" or b"<svg" in b[:400]:
        return svg_png(b)
    try:
        return Image.open(io.BytesIO(b))
    except Exception:
        return None


def plik_z_wikitekstu(tx, federacja=False):
    m = re.search(r"\|\s*(?:" + ("image|Image|" if federacja else "") + r"Badge|badge|logo|Logo|emblème|escudo|Escudo|logotipo|Wappen|Logo federacji|herb|شعار|Эмблема|эмблема)\s*=\s*(?:\[\[(?:File|Image|Fichier|Archivo|Datei|Plik|Ficheiro|ملف|Файл):)?([^|\]\n]+\.(?:svg|png|jpg|jpeg|gif))", tx or "", re.I)
    f = m.group(1).strip() if m else None
    return None if f and re.match(r"(Flag|Flagge|Drapeau|Bandera|Bandeira|Flaga)[ _]", f, re.I) else f


def kandydaci(k):
    kod = k["kod"]
    if k["konf"] == "UEFA" and kod not in ("RUS",):
        u = UEFA_KOD.get(kod, kod)
        yield {"url": f"https://img.uefa.com/imgml/uefacom/elements/logos/ma/{u}.svg", "strona": "https://www.uefa.com/insideuefa/national-associations/",
               "licencja": "logo federacji członkowskiej (znak towarowy federacji; wektor z uefa.com)", "zrodlo": "uefa.com"}
    a = (P.get(kod) or {}).get("kat", {}).get("A", {})
    f = re.sub(r"^(File|Image):", "", a.get("herb") or plik_z_wikitekstu((ART.get(k["art"]) or {}).get("tekst")) or "", flags=re.I).strip()
    if re.match(r"(Flag|Flagge|Drapeau|Bandera)[ _]", f, re.I):
        f = ""  # flaga państwowa w infoboksie zamiast herbu federacji — pomijamy
    if f:
        i = plik_info(f)
        if i and i["url"]:
            yield {**i, "zrodlo": "en.wikipedia (infoboks reprezentacji)"}
    q = ((WD.get("federacje") or {}).get(a.get("federacjaArt") or "") or {}).get("qid")
    if q:
        d = wiki.pobierz("https://www.wikidata.org/wiki/Special:EntityData/%s.json" % q)
        try:
            ent = d["entities"][q]
            for c in ent["claims"].get("P154", []):
                plik = c["mainsnak"]["datavalue"]["value"]
                i = plik_info(plik, "commons.wikimedia.org")
                if i and i["url"]:
                    yield {**i, "zrodlo": f"Wikidata {q} P154 (Commons)"}
        except (KeyError, TypeError):
            pass
    # artykuł federacji (en + inne wersje językowe przez sitelinki): logo z infoboksu związku
    if q:
        d = wiki.pobierz("https://www.wikidata.org/wiki/Special:EntityData/%s.json" % q)
        try:
            slf = d["entities"][q]["sitelinks"]
        except (KeyError, TypeError):
            slf = {}
        for jez in ("en", "fr", "de", "es", "it", "pt"):
            t = (slf.get(f"{jez}wiki") or {}).get("title")
            if not t:
                continue
            host = f"{jez}.wikipedia.org"
            f3 = plik_z_wikitekstu((wiki.wikitekst([t], host).get(t) or (None, ""))[1], federacja=True)
            if f3:
                i = plik_info(f3, host)
                if i and i["url"]:
                    yield {**i, "zrodlo": f"{jez}.wikipedia (infoboks federacji: {t})"}
    # inne wersje językowe: artykuł reprezentacji przez sitelinki elementu Wikidanych
    qa = (ART.get(k["art"]) or {}).get("qid")
    if qa:
        d = wiki.pobierz("https://www.wikidata.org/wiki/Special:EntityData/%s.json" % qa)
        try:
            sl = d["entities"][qa]["sitelinks"]
        except (KeyError, TypeError):
            sl = {}
        for jez in ("fr", "es", "de", "pt", "pl", "ar", "ru"):
            t = (sl.get(f"{jez}wiki") or {}).get("title")
            if not t:
                continue
            host = f"{jez}.wikipedia.org"
            w = wiki.wikitekst([t], host)
            tx = (w.get(t) or (None, ""))[1]
            f2 = plik_z_wikitekstu(tx)
            if f2:
                i = plik_info(f2, host)
                if i and i["url"]:
                    yield {**i, "zrodlo": f"{jez}.wikipedia (infoboks: {t})"}
                    return


def main():
    ok = brak = 0
    for k in kraje():
        kod = k["kod"]
        if TYLKO and kod not in TYLKO:
            continue
        cel = os.path.join(OUT, f"{kod}.png")
        if os.path.exists(cel) and kod in META and not ODSWIEZ:
            ok += 1
            continue
        zrobione = False
        try:
            for c in kandydaci(k):
                if re.search(r"/(?:\d+px-)?(?:Flag|Flagge|Drapeau|Bandera|Bandeira|Flaga)_", c["url"]):
                    continue  # flaga państwowa (np. przekierowanie pliku) — to nie herb federacji
                im = z_url(c["url"])
                if im is None:
                    continue
                im = obrobka(im)
                if im.size[0] < 24 or im.size[1] < 24:
                    continue
                if bialy(im) and c["zrodlo"] == "uefa.com":
                    continue  # biała wersja znaku (na ciemne tło) — szukamy kolorowej w kolejnych źródłach
                im.save(cel, optimize=True)
                META[kod] = {"plik": f"assets/herby/reprezentacje/{kod}.png", "zrodlo": c["zrodlo"], "url": c["url"], "strona": c.get("strona"), "licencja": c.get("licencja") or ""}
                zrobione = True
                break
        except Exception as e:  # pojedynczy kraj nie zatrzymuje całości
            print("błąd", kod, str(e)[:160], flush=True)
        if zrobione:
            ok += 1
            print("ok", kod, META[kod]["zrodlo"], flush=True)
        else:
            brak += 1
            if ODSWIEZ and kod in META:   # dawny wybór był błędny (flaga / biała wersja) — usuwamy; gra pokaże emblemat zastępczy
                META.pop(kod)
                if os.path.exists(cel):
                    os.remove(cel)
            print("BRAK", kod, flush=True)
        json.dump(META, open(META_P, "w"), ensure_ascii=False, indent=0)
    print("herby", ok, "brak", brak, flush=True)


if __name__ == "__main__":
    main()
