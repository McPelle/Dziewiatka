#!/usr/bin/env python3
"""Etap dodatkowy „herbyzpn” — ORYGINALNE herby z oficjalnej bazy herbów związku (np. „Baza Herbów Wielkopolskiego ZPN”,
wielkopolskizpn.pl/baza-herbow-wielkopolskiego-zpn — pliki przesłane przez kluby, publicznie do pobrania).

Uruchamiany PO etapie `herby` (nie zmienia rdzenia generuj.py):
  python3 scripts/wojewodztwa/herby_zpn.py --woj wielkopolskie

Konfiguracja: pole `bazaHerbow` (URL strony z listą plików) w konfig/<woj>.json.
Dopasowanie: nazwa pliku w bazie („KS Wełna Skoki (PNG)”) ↔ nazwa drużyny (bez form prawnych KS/LKS/MKS…, bez cyfr roku),
tylko jednoznaczne trafienia. Formaty rastrowe (PNG > JPG > GIF); PDF/AI/EPS/CDR pomijane, SVG — przez Inkscape, gdy jest.
Ten sam proces co w etapie `herby` (herby.wytnij: białe tło od krawędzi, kadrowanie, premultiplikacja alfy, 256 px).
Nadpisuje TYLKO herby wygenerowane wcześniej z gorszego źródła (regiowyniki 100 px / futbolowo); herbów istniejących w grze
(status „istnieje”) nie rusza. Wynik w herby.json: status „nowy”, zrodlo = URL pliku z bazy związku.
"""
import argparse, html, os, re, subprocess, sys, tempfile
from urllib.parse import urljoin

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import GRA, katalog_woj, konfig, log, norm, pobierz, wczytaj_json, zapisz_json
import herby as herbylib

FORMY = {"ks", "lks", "gks", "mks", "kks", "uks", "luks", "lzs", "glks", "mlks", "mgks", "kp", "fc", "sks", "ts", "tms", "rks", "glzs", "mluks",
         "gos", "kkp", "mkp", "pks", "lgks", "lmks", "nks", "wks", "bks", "jks", "cks", "zks", "oks", "gts", "tsk", "puks", "scs", "spkis", "mts",
         "ssnc", "tp", "tg", "ate", "hks", "ku", "azs", "sa", "lks", "gss", "ap", "klks", "mlks", "kks", "pks", "tsg", "as"}
PRIORYTET = {"png": 0, "jpg": 1, "jpeg": 1, "jfif": 2, "gif": 3, "svg": 4}


def tokeny(nazwa: str) -> frozenset:
    s = re.sub(r"\([^)]*\)", " ", nazwa)
    s = re.sub(r"\s+-\s+wersja.*$", " ", s, flags=re.I)
    s = s.replace("Wlkp.", "Wielkopolski").replace("Wlkp", "Wielkopolski")
    t = [w for w in norm(s).split() if w not in FORMY and not re.fullmatch(r"\d+", w)]
    t = [{"wielkopolska": "wielkopolski", "wielkopolskie": "wielkopolski"}.get(w, w) for w in t]
    return frozenset(t)


def baza(url: str, cache: str):
    t = pobierz(url, cache)
    if not t:
        return []
    out = []
    for h, tyt in re.findall(r'<a\s+href="(/files/document/\d+/[^"]+)"\s+title="([^"]*)"', t):
        tyt = html.unescape(tyt).strip()
        m = re.search(r"\(([A-Za-z]+)[^)]*\)", tyt)
        fmt = (m.group(1).lower() if m else h.rsplit(".", 1)[-1].lower())
        ext = h.rsplit(".", 1)[-1].lower()
        if ext not in PRIORYTET:
            continue
        alt = bool(re.search(r"alternatyw|monochrom|akademi|szkółk|szkolk|rocznicow|jubileusz|ciemne|czarne|białe|biale|turkus|wersja 2|wersja 3", tyt, re.I))
        out.append({"url": urljoin(url, h), "tytul": tyt, "ext": ext, "fmt": fmt, "alt": alt, "tok": tokeny(tyt)})
    return out


def rasteryzuj_svg(b: bytes) -> bytes | None:
    if not shutil_which("inkscape"):
        return None
    with tempfile.TemporaryDirectory() as d:
        we, wy = os.path.join(d, "h.svg"), os.path.join(d, "h.png")
        open(we, "wb").write(b)
        try:
            subprocess.run(["inkscape", we, "--export-type=png", f"--export-filename={wy}", "-w", "600"], check=True, capture_output=True, timeout=120)
            return open(wy, "rb").read()
        except Exception:
            return None


def shutil_which(x):
    import shutil
    return shutil.which(x)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--woj", required=True)
    ap.add_argument("--sucho", action="store_true", help="tylko pokaż dopasowania")
    a = ap.parse_args()
    kf = konfig(a.woj)
    if not kf.get("bazaHerbow"):
        log("brak pola bazaHerbow w konfiguracji — pomijam"); return
    d = katalog_woj(a.woj); c = os.path.join(d, "cache")
    kl = wczytaj_json(os.path.join(d, "kluby.json"))
    hw = wczytaj_json(os.path.join(d, "herby.json"), {})
    pliki = baza(kf["bazaHerbow"], c)
    log(f"baza herbów: {len(pliki)} plików rastrowych/SVG")
    po_tok = {}
    for p in pliki:
        po_tok.setdefault(p["tok"], []).append(p)
    traf, niejedn = 0, 0
    for fid, k in kl.items():
        nz = k["nazwaZrodlo"]
        if re.search(r"\s(II|III|IV)(\s|/|$)", nz):
            continue  # rezerwy dziedziczą herb pierwszej drużyny (etap model)
        h = hw.get(fid) or {}
        if h.get("status") == "istnieje":
            continue
        if "bazaZpn" in (h.get("zrodloTyp") or ""):
            continue
        tk = tokeny(nz)
        if not tk:
            continue
        kand = po_tok.get(tk)
        if not kand:
            # nazwa drużyny bez członu z bazy (np. sponsor „Pinsel-Peter Krobianka Krobia” ↔ „LZS Pinsel-Peter Krobianka Krobia”)
            # lub baza z dodatkowym członem („Polonia 1912 Leszno”); tylko gdy jednoznaczne i ≥2 wspólne tokeny z miejscowością
            pas = [t for t in po_tok if len(tk) >= 2 and (tk <= t or t <= tk) and len(tk & t) >= 2 and abs(len(t) - len(tk)) <= 1]
            if len(pas) == 1:
                kand = po_tok[pas[0]]
            elif len(pas) > 1:
                niejedn += 1; log(f"  ? {nz}: niejednoznaczne {[po_tok[x][0]['tytul'] for x in pas][:4]}"); continue
        if not kand:
            continue
        # szkółki/akademie/UKS (inne podmioty niż klub seniorski) — tylko gdy nazwa drużyny też je zawiera
        mlodziez = r"^(UKS|AP|APR|SMS|AKADEMIA|ACADEMY|SZKÓŁKA|SZKOLKA|FUNDACJA)\b"
        kand = [p for p in kand if not re.search(mlodziez, p["tytul"], re.I) or re.search(mlodziez, nz, re.I)]
        if not kand:
            continue
        kand = sorted(kand, key=lambda p: (p["alt"], PRIORYTET[p["ext"]]))
        im = None
        for p in kand:
            b = pobierz(p["url"], c, binarny=True)
            if not b:
                continue
            if p["ext"] == "svg":
                b = rasteryzuj_svg(b)
                if not b:
                    continue
            try:
                im = herbylib.wytnij(b)
            except Exception:
                im = None
            if im is not None:
                break
        if im is None:
            continue
        traf += 1
        log(f"  {nz} ← {p['tytul']}")
        if a.sucho:
            continue
        herbylib.zapisz(im, os.path.join(GRA, "assets/herby", f"{fid}.png"))
        hw[fid] = {"status": "nowy", "klucz": fid, "zrodlo": p["url"], "zrodloTyp": "bazaZpn", "kolory": herbylib.dominujace(im),
                   **({"poprzednieZrodlo": h["zrodlo"]} if h.get("zrodlo") else {})}
    if not a.sucho:
        zapisz_json(os.path.join(d, "herby.json"), hw)
    log(f"herby z bazy związku: {traf} dopasowanych, {niejedn} niejednoznacznych (pominięte)")


if __name__ == "__main__":
    main()
