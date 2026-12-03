#!/usr/bin/env python3
"""Flagi kibiców — krok 2b: wyciąg z pobranych stron stadionowioprawcy.net (tylko pamięć podręczna, bez sieci).

  python3 -I scripts/kibice/flagi/wyciagnij.py      # → scripts/kibice/flagi/dane/wyciag.json

Dla każdego klubu gry:
- karta ekipy: barwy, grupy (u = ultras, h = ekipa, fc = fanklub) — nazwy wyłącznie jako napisy flag,
- opisy flag w raportach meczowych: zdanie z „flagą” i napisem w cudzysłowie, przypisane klubowi (nazwa, „gospodarze”,
  „goście”); zdania o zdarzeniach (skrojenie, przechwycenie, spalenie flagi, zakazy, zajścia) są POMIJANE w całości,
- raporty meczowe z sekcją zdjęć klubu (adresy zdjęć — tylko do odczytu wyglądu flag przez człowieka/narzędzie, zdjęcia
  nie trafiają do gry).
"""
import glob, gzip, hashlib, html, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne_flagi import CACHE_SO, DANE, Dopasowanie, barwy, dozwolony, kluby_gry, norm  # noqa: E402

SO = "https://stadionowioprawcy.net"
ZDARZENIA = re.compile(r"skroj|skrojon|stracon|stracil|tracą|traci|wpad|przechwyc|spłon|spalon|pal[iąi]|zdobyt|zdobyl|odebran|ukrad|kradzie|żywot|wlasciciel|właściciel|"
                       r"frajer|zabron|zakaz|zatrzyma|policj|bójk|bojk|zadym|ustawk|atak|napad|pobi|kontrol|zamieszk|starci|rozbit|wyniesien|wynieśl|zawinię|zawinie|"
                       r"pamięci|pamieci|\[\*\]|zmarł|zmarl|śmier|smier|zginął|zginal", re.I)
CUDZ = re.compile(r"[„\"]([^„”\"]{2,60})[”\"]")


def czytaj(url):
    p = os.path.join(CACHE_SO, hashlib.sha1(url.encode()).hexdigest() + ".html.gz")
    if not os.path.exists(p):
        return None
    with gzip.open(p, "rt", encoding="utf-8", errors="replace") as f:
        return f.read()


def tekst(fr):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", fr))).strip()


def karta(url, t):
    i = t.find("Rok założenia")
    blok = t[i:i + 6000] if i >= 0 else ""
    nz = re.search(r"<title>\s*(?:&raquo;|»)?\s*([^<|]+?)\s*(?:[|–-]\s*Stadionowi|</title>)", t)
    out = {"url": url, "nazwa": html.unescape(nz.group(1)).strip(" »") if nz else ""}
    b = re.search(r"Barwy:\s*</?span[^>]*>\s*(?:<span[^>]*>)?([^<]+)", blok)
    if b:
        out["barwy"] = html.unescape(b.group(1)).strip()
    g = re.search(r"Grupy:\s*</span>\s*<span[^>]*>(.*?)</span>", blok, re.S) or re.search(r"Grupy:\s*<span[^>]*>(.*?)</span>", blok, re.S)
    if g:
        out["grupy"] = [x.strip() for x in re.split(r",\s*(?![^()]*\))", tekst(g.group(1))) if x.strip()]
    return out


def tytul_meczu(t):
    j = t.find("single_post_content")
    m = (re.search(r'<div class="slider__title">(.*?)</div>', t[j:], re.S) if j > 0 else None) or re.search(r"<title>(.*?)</title>", t, re.S)
    x = tekst(m.group(1)) if m else ""
    x = re.sub(r"^[»\s]+|\s*[|–-]\s*Stadionowi.*$", "", x)
    x = re.sub(r"^[A-ZŁŚ0-9/ ]{1,12}:\s*", "", x)  # „PP: ”, „LE: ”, „Final PP: ”
    m2 = re.match(r"(.+?)\s+[–-]\s+(.+?)\s+(\d{2}\.\d{2}\.\d{4})", x)
    return (m2.group(1).strip(), m2.group(2).strip(), m2.group(3)) if m2 else None


def rdzenie(nazwa):
    """Rdzenie słów nazwy klubu do rozpoznania odmiany w zdaniu („Stal” → „stal”, „Stali”, „Stalówki”)."""
    out = set()
    for w in re.findall(r"[A-ZĄĆĘŁŃÓŚŹŻ][\wąćęłńóśźż]+", nazwa):
        if norm(w) in {"ks", "gks", "mks", "lks", "kks", "rks", "fc"} or len(w) < 4:
            continue
        out.add(w.lower()[: max(4, len(w) - 2)])
    return out


def raport(url, t):
    tm = tytul_meczu(t)
    if not tm:
        return None
    a, b, data = tm
    j = t.find("single_post_content")
    i = t.find('class="slider__footer"', j) if j > 0 else -1
    if i < 0:
        return None
    koniec = min([x for x in (t.find('id="comments"', i), t.find("wpdiscuz", i), t.find('class="post__box', i)) if x > 0] or [i + 60000])
    body = t[i:koniec]
    akap = re.findall(r"<p>(.*?)</p>", body, re.S)
    zdj, druz = {a: [], b: []}, None
    ra, rb = rdzenie(a), rdzenie(b)
    opisy = []
    for p in akap:
        x = tekst(p)
        lab = tekst(re.sub(r"<img[^>]*>", "", p)).rstrip(":").strip()
        if lab and len(lab) < 60 and (re.sub(r"<img[^>]*>", "", p).strip().endswith(":") or re.search(r":\s*(<br\s*/?>)", p)):
            nl = lab.lower()
            if any(r in nl for r in ra) and not any(r in nl for r in rb):
                druz = a
            elif any(r in nl for r in rb) and not any(r in nl for r in ra):
                druz = b
        for im in re.findall(r'<img[^>]+src="([^"]+)"', p):
            if druz and ("/foto/" in im or "wp-content/uploads" in im) and not re.search(r"logo|baner|rek|-\d+x\d+\.", im):
                zdj[druz].append(im)
        # opisy flag z napisem — tylko zdania bez zdarzeń
        for zd in re.split(r"(?<=[.!?])\s+", x):
            if ZDARZENIA.search(zd) or re.search(r"okrzyk|przyśpiew|przyspiew|skandow|usłysz|uslysz|śpiew|spiew|hasła|szalik", zd, re.I):
                continue
            # tylko napis flagi podany wprost: „flaga „X””, „flagę z napisem „X””, „nowa flaga „X”” (bez sektorówek i transparentów opraw)
            nap = [m.strip() for m in re.findall(r"\bflag(?:a|ę|i|ą)?\s+(?:z\s+napisem\s+|o\s+treści\s+|z\s+hasłem\s+)?[„\"]([^„”\"]{2,40})[”\"]", zd, re.I)]
            if not nap:
                continue
            nl = zd.lower()
            kto = None
            if re.search(r"gospodarz|miejscow", nl) and not re.search(r"gości|goście|przyjezdn|wyjazdowicz", nl):
                kto = a
            elif re.search(r"gości|goście|przyjezdn|wyjazdowicz", nl) and not re.search(r"gospodarz|miejscow", nl):
                kto = b
            elif any(r in nl for r in ra) and not any(r in nl for r in rb):
                kto = a
            elif any(r in nl for r in rb) and not any(r in nl for r in ra):
                kto = b
            if kto:
                for n in nap:
                    if dozwolony(n):
                        opisy.append({"klub": kto, "t": n, "zdanie": zd[:400]})
    return {"url": url, "a": a, "b": b, "data": data, "zdjecia": zdj, "opisy": opisy}


def main():
    kl = kluby_gry()
    dop = Dopasowanie(kl)
    lista = []
    for nazwa in ("posts-ekipy-1", "posts-oprawy-1", "posts-post-1", "posts-post-2", "posts-post-3", "posts-post-4", "posts-post-5"):
        t = czytaj(f"{SO}/wp-sitemap-{nazwa}.xml") or ""
        lista += re.findall(r"<loc>([^<]+)</loc>", t)
    wyn, niedop = {}, {}
    def wpis(n):
        return wyn.setdefault(n, {"karta": None, "opisy": [], "raporty": []})
    for url in lista:
        t = czytaj(url)
        if not t:
            continue
        if "/ekipy/" in url:
            k = karta(url, t)
            n = dop(k["nazwa"])
            if n:
                wpis(n)["karta"] = k
            else:
                niedop[k["nazwa"]] = url
            continue
        r = raport(url, t)
        if not r:
            continue
        for strona in (r["a"], r["b"]):
            n = dop(strona)
            if not n:
                niedop.setdefault(strona, url)
                continue
            e = wpis(n)
            zd = r["zdjecia"].get(strona, [])
            if zd:
                e["raporty"].append({"url": url, "data": r["data"], "dom": strona == r["a"], "zdjecia": zd[:12]})
            for o in r["opisy"]:
                if o["klub"] == strona:
                    e["opisy"].append({"t": o["t"], "url": url, "data": r["data"], "zdanie": o["zdanie"]})
    os.makedirs(DANE, exist_ok=True)
    with open(os.path.join(DANE, "wyciag.json"), "w", encoding="utf-8") as f:
        json.dump({"kluby": wyn, "niedopasowane": niedop}, f, ensure_ascii=False, indent=1)
    print(f"kluby z danymi: {len(wyn)}  karty: {sum(1 for v in wyn.values() if v['karta'])}  opisy flag: {sum(len(v['opisy']) for v in wyn.values())}  "
          f"z raportami ze zdjęciami: {sum(1 for v in wyn.values() if v['raporty'])}  niedopasowane nazwy: {len(niedop)}")


if __name__ == "__main__":
    main()
