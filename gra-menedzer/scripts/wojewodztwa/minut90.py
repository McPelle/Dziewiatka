#!/usr/bin/env python3
"""Dodatkowe etapy „90minut” i „model+” (nie zmieniają rdzenia generuj.py) — dane klubów z publicznych kart
„Skarb – O klubie” serwisu 90minut.pl (rozgrywki regionalne 2026/27: IV liga → klasa B).

  python3 scripts/wojewodztwa/minut90.py --woj lodzkie           # pobierz: dane/<woj>/minut90.json (po etapie „model”)
  python3 scripts/wojewodztwa/minut90.py --woj lodzkie --scal    # „model+”: uzupełnij model.json (po KAŻDYM etapie „model”)

Pola z karty klubu: „Data założenia” (rok), „Barwy” (opis → odcienie jak w etapie „stroje”), „Stadion: pojemność …
/ boisko …” (pojemność, wymiary). Uzupełniamy TYLKO braki (Wikipedia, protokoły regiowyniki.pl i europlan mają
pierwszeństwo) i zapisujemy źródło (URL karty) przy każdym polu. Karty są redagowane przez użytkowników serwisu —
dlatego bez zgadywania: rok 1880–2026, pojemność 50–60 000, barwy tylko gdy opis daje ≥ 2 kolory.

Dopasowanie drużyn: dla każdej naszej grupy wybierana jest grupa 90minut o największej liczbie wspólnych nazw;
w jej obrębie pary po podobieństwie nazw (bez form prawnych KS/LKS/GKS…, z zachowaniem oznaczeń rezerw II/III),
a gdy w grupie zostaje dokładnie po jednej drużynie bez pary — para „z eliminacji” (ta sama grupa, ten sam sezon).

Dostęp: strona 90minut.pl odpowiada przez zwykłe HTTP (połączenie HTTPS z sieci generatora jest zrywane) —
publiczne strony bez logowania, uczciwy User-Agent, odstęp 2 s, pamięć podręczna. Strony w ISO-8859-2.
"""
import argparse, html, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import ODSTEP, katalog_woj, konfig, log, norm, pobierz, wczytaj_json, zapisz_json

B = "http://www.90minut.pl"
ODSTEP["www.90minut.pl"] = 2.0
SEZON = int(os.environ.get("DZ_SEZON_90", "109"))  # 2026/2027 w numeracji 90minut; hak aktualizacja-swiata
INDEKS = {"łódzkie": 4, "mazowieckie": 6, "lubelskie": 2, "wielkopolskie": 14, "podkarpackie": 8, "świętokrzyskie": 12}
PREF = {"ks", "lks", "gks", "mks", "uks", "luks", "gls", "lzs", "kp", "fc", "sks", "ts", "rks", "mlks", "glks", "ap", "zks", "oks", "pks", "wks",
        "cks", "kks", "ulks", "mgks", "klub", "sportowy", "ogks", "mgls", "gminny", "ludowy", "aks", "kts", "gkp", "sp", "ksp", "umks", "gluks", "mluks"}
KAT = [("IV liga", "IV"), ("V liga", "V"), ("Klasa okręgowa", "OKR"), ("Liga okręgowa", "OKR"), ("Klasa A", "A"), ("Klasa B", "B"), ("Klasa C", "C")]


def strona(url, c):
    b = pobierz(url, c, binarny=True)
    return b.decode("iso-8859-2", "replace") if b else ""


def linki(t):
    return [(html.unescape(re.sub(r"<[^>]+>", "", tx)).strip(), h) for h, tx in re.findall(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', t, re.S)]


def tok(n):
    n = re.sub(r"\([^)]*\)", " ", n)
    n = re.sub(r"\b(18|19|20)\d\d\b", " ", n)
    return {t for t in norm(n).split() if t not in PREF}


def podob(a, b):
    ta, tb = tok(a), tok(b)
    if not ta or not tb:
        return 0.0
    rez = lambda s: s & {"ii", "iii", "iv"}
    if rez(ta) != rez(tb):
        return 0.0
    j = len(ta & tb) / len(ta | tb)
    if (ta <= tb or tb <= ta) and min(len(ta), len(tb)) >= 2:
        j = max(j, 0.6)
    return j


def karta(id_klub, c):
    url = f"{B}/skarb.php?id_klub={id_klub}&id_sezon={SEZON}"
    t = strona(url, c)
    if not t:
        return None
    wiersze = [re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", w))).strip() for w in re.findall(r"<td[^>]*>(.*?)</td>", t, re.S)]
    pole = lambda n: next((w[len(n):].strip() for w in wiersze if w.startswith(n)), "")
    s = "\n".join(wiersze)
    out = {"url": url}
    z = pole("Data założenia:")
    r = re.search(r"\b(18[89]\d|19\d\d|20[0-2]\d)\b", z)
    if r and 1880 <= int(r.group(1)) <= 2026:
        out["rok"] = int(r.group(1)); out["zalozenie"] = z[:80]
    b = pole("Barwy:")
    if b and not b.startswith(("Adres", "telefon", "WWW")):
        out["barwy"] = b[:80]
    st = pole("Stadion:")
    if st:
        p = re.search(r"pojemność\s*-\s*([\d  .]+?)\s*miejsc", st)
        if p:
            v = int(re.sub(r"\D", "", p.group(1)) or 0)
            if 50 <= v <= 60000:
                out["pojemnosc"] = v
        w = re.search(r"boisko\s*-\s*(\d{2,3})\s*m?\s*x\s*(\d{2,3})", st)
        if w:
            out["wymiary"] = f"{w.group(1)} x {w.group(2)} m"
        o = re.search(r"oświetlenie\s*-\s*([^/\n]+)", st)
        if o:
            out["oswietlenie"] = o.group(1).strip()
    return out


def pobierz_wszystko(woj, kf):
    d = katalog_woj(woj); c = os.path.join(d, "cache")
    m = wczytaj_json(os.path.join(d, "model.json"))
    nr = INDEKS.get(kf["woj"])
    if not nr:
        sys.exit("Brak indeksu 90minut dla województwa (INDEKS w minut90.py).")
    ind = strona(f"{B}/ligireg-{nr}.html", c)
    ligi = []
    for tx, h in linki(ind):
        if "2026/2027" in tx and "/liga/" in h:
            kat = next((k for p, k in KAT if re.search(r"(^|\s)" + re.escape(p) + r"\b", tx, re.I)), None)
            if kat:
                ligi.append({"etykieta": tx, "kat": kat, "url": B + h})
    for l in ligi:
        t = strona(l["url"], c)
        l["druzyny"] = []
        for tx, h in linki(t):
            mm = re.search(r"skarb\.php\?id_klub=(\d+)&(?:amp;)?id_sezon=" + str(SEZON), h)
            if mm and tx and (tx, mm.group(1)) not in l["druzyny"]:
                l["druzyny"].append((tx, mm.group(1)))
    log(f"90minut: {len(ligi)} grup, {sum(len(l['druzyny']) for l in ligi)} drużyn")
    pary = {}
    for kl_, g in m["ligi"].items():
        nasze = {fid: m["kluby"][fid]["nazwaZrodlo"] for fid in g["druzyny"]}
        kand = [l for l in ligi if l["kat"] == g["kat"]] or ligi
        best = max(kand, key=lambda l: sum(1 for n in nasze.values() if any(podob(n, x) >= 0.6 for x, _ in l["druzyny"])), default=None)
        if not best:
            continue
        wolne = dict(best["druzyny"])  # nazwa → id
        oceny = sorted(((podob(n, x), fid, x) for fid, n in nasze.items() for x in wolne), reverse=True)
        uz_f, uz_x = set(), set()
        for sc, fid, x in oceny:
            if sc < 0.55 or fid in uz_f or x in uz_x:
                continue
            pary[fid] = {"id": wolne[x], "nazwa90": x, "grupa90": best["etykieta"], "dopasowanie": round(sc, 2)}
            uz_f.add(fid); uz_x.add(x)
        rf = [f for f in nasze if f not in uz_f]; rx = [x for x in wolne if x not in uz_x]
        rz = lambda n: bool(re.search(r"\b(II|III|IV)\b", n))
        if len(rf) == 1 and len(rx) == 1 and len(wolne) == len(nasze) and rz(nasze[rf[0]]) == rz(rx[0]):
            pary[rf[0]] = {"id": wolne[rx[0]], "nazwa90": rx[0], "grupa90": best["etykieta"], "dopasowanie": "eliminacja"}
    out = wczytaj_json(os.path.join(d, "minut90.json"), {})
    for fid, p in pary.items():
        out[fid] = {**p, "karta": karta(p["id"], c) or {}}
        zapisz_json(os.path.join(d, "minut90.json"), out)
    zapisz_json(os.path.join(d, "minut90.json"), out)
    k = [v["karta"] for v in out.values()]
    log(f"90minut: dopasowano {len(out)}/{len(m['kluby'])} drużyn; rok {sum(1 for x in k if x.get('rok'))}, barwy {sum(1 for x in k if x.get('barwy'))}, pojemność {sum(1 for x in k if x.get('pojemnosc'))}")
    bez = [m["kluby"][f]["nazwaZrodlo"] for f in m["kluby"] if f not in out]
    if bez:
        log("  bez pary: " + ", ".join(bez[:60]))


def scal(woj):
    from generuj import barwy_z_opisu
    d = katalog_woj(woj)
    m = wczytaj_json(os.path.join(d, "model.json")); mn = wczytaj_json(os.path.join(d, "minut90.json"), {})
    licz = {"rok": 0, "pojemnosc": 0, "barwy": 0, "wymiary": 0}
    rez = re.compile(r"\s+(II|III|IV)(?=\s|$)")
    for fid, c in m["kluby"].items():
        v = (mn.get(fid) or {}).get("karta") or {}
        if not v:
            continue
        u = v["url"]
        pierwsza = not rez.search(c["nazwaZrodlo"])
        if not c.get("rok") and v.get("rok") and pierwsza:
            c["rok"] = v["rok"]; c["rokZ"] = f"90minut.pl: {u} („Data założenia: {v.get('zalozenie', '')}”)"; licz["rok"] += 1
        if not c.get("pojemnosc") and v.get("pojemnosc") and pierwsza:
            c["pojemnosc"] = v["pojemnosc"]; c["pojemnoscZ"] = "90minut.pl: " + u; licz["pojemnosc"] += 1
        if not c.get("wymiary") and v.get("wymiary") and pierwsza:
            c["wymiary"] = v["wymiary"]; licz["wymiary"] += 1
        if not c.get("barwy") and v.get("barwy") and barwy_z_opisu(v["barwy"]):
            c["barwy"] = barwy_z_opisu(v["barwy"]); c["barwyZ"] = f"90minut.pl: {u} („{v['barwy']}”; odcienie przybliżone wg opisu)"; licz["barwy"] += 1
    # rezerwy dziedziczą rok i barwy pierwszej drużyny (jak w etapie „model”)
    po = {c["nazwaZrodlo"]: c for c in m["kluby"].values()}
    for c in m["kluby"].values():
        b = rez.sub("", c["nazwaZrodlo"])
        if b != c["nazwaZrodlo"] and po.get(b):
            for pole in ("rok", "barwy"):
                if po[b].get(pole) and not c.get(pole):
                    c[pole] = po[b][pole]
    m["model+"] = {"zrodlo": "90minut.pl (karty klubów)", "uzupelniono": licz}
    zapisz_json(os.path.join(d, "model.json"), m)
    log(f"model+ (90minut): uzupełniono {licz}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--woj", required=True)
    ap.add_argument("--scal", action="store_true")
    a = ap.parse_args()
    kf = konfig(a.woj)
    if a.scal:
        scal(a.woj)
    else:
        pobierz_wszystko(a.woj, kf)


if __name__ == "__main__":
    main()
