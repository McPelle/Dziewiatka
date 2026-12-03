#!/usr/bin/env python3
"""Dobieranie ORYGINALNYCH herbów drużynom bez herbu w województwach generowanych (scripts/wojewodztwa/dane/<woj>/).

  python3 scripts/herby-logotypy/herby_dobierz.py [--woj X ...] [--sucho] [--ulepsz]

Kolejność źródeł (tylko publiczne strony bez logowania, uczciwy User-Agent, pamięć podręczna dane/<woj>/cache):
 1. futbolowo.pl — herb z profilu klubu zebranego przez etap `futbolowo` (futbolowo.json), gdy etap `herby` go nie przetworzył,
 2. wyszukiwarka futbolowo.pl (publiczne pole „Znajdź stronę swojego klubu”: futbolowo.pl/search/<nazwa>) — tylko trafienia,
    których nazwa po odjęciu form prawnych (KS/LKS/GKS…) ma DOKŁADNIE te same słowa co nazwa drużyny (z miejscowością);
    herb 500 px z magazynu futbolowo (ten sam plik co na stronie klubu),
 3. bazaherbow.pl — publiczna baza herbów (Podkarpacie i in.), plik w pełnej rozdzielczości, dopasowanie jak w pkt 2,
 4. herby_reczne.json (ten katalog) — źródła znalezione ręcznie (strona klubu/gminy, Wikimedia Commons, baza herbów ZPN,
    serwisy wyników), KAŻDE z adresem pliku i strony, na której herb jest opublikowany jako herb tego klubu.
Obróbka: ten sam proces co w grze (scripts/wojewodztwa/herby.py: wytnij — białe tło od krawędzi, kadrowanie, premultiplikacja
alfy, 256 px, PNG assets/herby/<id>.png); SVG → Inkscape. Zaślepki/jednolite obrazy odrzucane.
Zapis: dopisuje pojedyncze wpisy do dane/<woj>/herby.json (czyta plik tuż przed zapisem; cudzych wpisów nie zmienia):
  {"status": "nowy", "klucz": id, "zrodlo": URL pliku, "zrodloTyp": "futbolowo"|"reczne", "strona": URL strony, "opis": …, "kolory": …}
Domyślnie tylko drużyny BEZ herbu; --ulepsz: także herby z tabeli regiowyniki.pl (100 px) → ostrzejszy plik z futbolowo.pl, TYLKO gdy to ten sam znak
(podobieństwo z obecnym plikiem ≥ PROG_PODOBIENSTWA, podobienstwo.py), albo źródło ręczne.
"""
import argparse, io, json, os, re, subprocess, sys, tempfile
from collections import Counter

TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(TU), "wojewodztwa"))
from wspolne import DANE, GRA, log, pobierz, wczytaj_json, zapisz_json  # noqa: E402
import herby as herbylib  # noqa: E402
import pokrycie  # noqa: E402

RECZNE = os.path.join(TU, "herby_reczne.json")
PROG_PODOBIENSTWA = 0.6  # kalibracja: ten sam herb z regiowyniki/futbolowo 0,8–1,0; różne kluby ≤ 0,16


def svg_png(b: bytes):
    with tempfile.TemporaryDirectory() as d:
        we, wy = os.path.join(d, "h.svg"), os.path.join(d, "h.png")
        open(we, "wb").write(b)
        subprocess.run(["inkscape", we, "--export-type=png", f"--export-filename={wy}", "-w", "600"], check=True, capture_output=True, timeout=120)
        return open(wy, "rb").read()


def obrob_specjalnie(b: bytes, e: dict):
    """Ręcznie wybrana obróbka herbu z NIEbiałym, niejednolitym tłem (wynik obejrzany na arkuszu):
    grabcut — OpenCV GrabCut (scripts/oryginaly/wytnij_tlo.py), opcjonalnie z ramką herbu w ułamkach obrazu."""
    sys.path.insert(0, os.path.join(os.path.dirname(TU), "oryginaly"))
    import wytnij_tlo as wt
    from PIL import Image
    im = Image.open(io.BytesIO(b)).convert("RGBA")
    if e["obrobka"] == "grabcut":
        out = wt.wykoncz(im, wt.grabcut(im, ramka=tuple(e["ramka"]) if e.get("ramka") else None))
    else:
        raise ValueError(e["obrobka"])
    L = max(out.size)
    if L != 256:
        s = 256 / L
        out = herbylib._premul_resize(out, (max(1, round(out.width * s)), max(1, round(out.height * s))))
    return out


def obrob(b: bytes, url: str):
    if b[:5] in (b"<?xml", b"<svg ") or url.lower().split("?")[0].endswith(".svg"):
        b = svg_png(b)
    if b[:4] == b"RIFF" or b[:6] in (b"GIF87a", b"GIF89a") or url.lower().endswith((".webp", ".gif", ".avif")):
        from PIL import Image
        im = Image.open(io.BytesIO(b)).convert("RGBA"); bio = io.BytesIO(); im.save(bio, "PNG"); b = bio.getvalue()
    if herbylib.jest_zaslepka(b, Counter()):
        return None
    return herbylib.wytnij(tlo_jednolite_na_biale(b))


def tlo_jednolite_na_biale(b: bytes) -> bytes:
    """Herb na jednolitym, NIEbiałym kwadracie (np. czarne tło pliku): tło połączone z krawędzią (kolor krawędzi ± 28)
    → przezroczyste; dalej to samo wycinanie co w grze. Białe tło i obrazy z przezroczystością — bez zmian."""
    import numpy as np
    from collections import deque
    from PIL import Image
    im = Image.open(io.BytesIO(b)).convert("RGBA")
    a = np.array(im).astype(int)
    if (a[..., 3] < 250).mean() > 0.02:
        return b
    kraw = np.concatenate([a[0, :, :3], a[-1, :, :3], a[:, 0, :3], a[:, -1, :3]])
    if kraw.std(0).max() > 12 or kraw.mean() > 215:
        return b
    kol = kraw.mean(0)
    h, w = a.shape[:2]
    blisko = (np.abs(a[..., :3] - kol).max(-1) <= 28)
    tlo = np.zeros((h, w), bool); dq = deque()
    for y in range(h):
        for x in (0, w - 1):
            if blisko[y, x] and not tlo[y, x]: tlo[y, x] = True; dq.append((y, x))
    for x in range(w):
        for y in (0, h - 1):
            if blisko[y, x] and not tlo[y, x]: tlo[y, x] = True; dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and blisko[ny, nx] and not tlo[ny, nx]:
                tlo[ny, nx] = True; dq.append((ny, nx))
    a[tlo, 3] = 0  # tło przezroczyste (kolor zostaje ciemny, więc białe napisy przy krawędzi nie znikną przy wycinaniu bieli)
    # półtony na granicy tła (wygładzanie) — częściowa przezroczystość wg odległości od koloru tła
    gr = np.zeros_like(tlo); gr[1:] |= tlo[:-1]; gr[:-1] |= tlo[1:]; gr[:, 1:] |= tlo[:, :-1]; gr[:, :-1] |= tlo[:, 1:]
    gr &= ~tlo
    odl = np.abs(a[..., :3] - kol).max(-1)
    a[gr, 3] = np.clip(odl[gr] * 255 // 90, 40, 255)
    bio = io.BytesIO(); Image.fromarray(a.astype("uint8"), "RGBA").save(bio, "PNG")
    return bio.getvalue()


FORMY = {"ks", "lks", "gks", "mks", "kks", "uks", "luks", "lzs", "glks", "mlks", "ulks", "sks", "oks", "zks", "gzs", "rks", "kp", "fc", "tks",
         "mkks", "akp", "aks", "ts", "gls", "mgks", "klks", "lkss", "ssr", "kts", "sts", "mluks", "glzs", "ap", "kkp", "mkp", "pks", "wks", "gss", "mts", "ulks", "gks", "lkp", "mgts"} - {"ap"}  # AP = akademia (inny podmiot niż klub)
_PL = str.maketrans("ąćęłńóśźż", "acelnoszz")


def tokeny(n: str):
    n = re.sub(r"\(.*?\)", " ", n.lower()).translate(_PL)
    n = re.sub(r"\b(ii|iii|iv)\b", " ", n)
    return frozenset(w for w in re.split(r"[^a-z0-9]+", n) if w and w not in FORMY)


def futbolowo_szukaj(nazwa: str, cache: str):
    """[(url herbu 500 px, url strony klubu, nazwa na futbolowo)] — tylko trafienia o identycznym zbiorze słów (≥ 2 słowa:
    sama nazwa miejscowości bywa niejednoznaczna — takie kluby sprawdzane ręcznie, herby_reczne.json)."""
    import urllib.parse
    tk = tokeny(nazwa)
    if len(tk) < 2:
        return []
    zap = " ".join(w for w in re.split(r"\s+", re.sub(r"\b(II|III|IV)\b", " ", nazwa)) if w and w.lower().translate(_PL) not in FORMY)
    t = pobierz("https://futbolowo.pl/search/" + urllib.parse.quote(zap), cache)
    try:
        d = json.loads(t or "{}").get("data") or {}
    except ValueError:
        return []
    wyn = d.get("results") or {}
    assets = d.get("assets") or {}
    traf = []
    for r in (wyn.values() if isinstance(wyn, dict) else []):
        if r.get("type") != "club" or tokeny(r.get("name", "")) != tk:
            continue
        a = assets.get(r.get("asset") or "") if isinstance(assets, dict) else None
        if not a:
            continue
        a = re.sub(r"/assets/\d+/", "/assets/500/", a.replace("\\/", "/"))
        sites = r.get("sites") or []
        strona = f"https://{sites[0]['domain']}.{sites[0].get('suffix', 'futbolowo.pl')}/" if sites else None
        traf.append((a, strona, r.get("name")))
    # kilka wpisów o tej samej nazwie (np. strona seniorów i drugiej drużyny tego samego klubu) — pierwszy wg wyszukiwarki
    return traf[:1]


def zapisz_wpis(woj, fid, wpis, im):
    plik = os.path.join(GRA, "assets/herby", f"{fid}.png")
    if os.path.exists(plik):  # plik o tym id już jest (np. z wcześniejszej rundy) — kopia przed nadpisaniem
        import shutil
        os.makedirs(os.path.join(TU, "dane", "kopie"), exist_ok=True)
        shutil.copy2(plik, os.path.join(TU, "dane", "kopie", f"{fid}.png"))
    herbylib.zapisz(im, plik)
    p = os.path.join(DANE, woj, "herby.json")
    hw = wczytaj_json(p, {})  # świeży odczyt — pipeline województw może pracować równolegle
    stary = hw.get(fid) or {}
    if stary.get("zrodlo"):
        wpis["poprzednieZrodlo"] = stary["zrodlo"]
    hw[fid] = {"status": "nowy", "klucz": fid, **wpis, "kolory": herbylib.dominujace(im)}
    zapisz_json(p, hw)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--woj", nargs="*", default=pokrycie.WOJ)
    ap.add_argument("--sucho", action="store_true")
    ap.add_argument("--ulepsz", action="store_true")
    ap.add_argument("--podglad", help="katalog: przy --sucho zapisz tam wycięte herby (kontrola wzrokowa przed zapisem do gry)")
    a = ap.parse_args()
    rec = wczytaj_json(RECZNE, {})
    import bazaherbow
    bh_indeks = bazaherbow.indeks(os.path.join(TU, "dane", "cache"))
    for woj in a.woj:
        c = os.path.join(DANE, woj, "cache")
        stan = pokrycie.stan(woj)
        fw = wczytaj_json(os.path.join(DANE, woj, "futbolowo.json"), {})
        r = {k: v for k, v in (rec.get(woj) or {}).items() if not k.startswith("_")}
        nowe = Counter()
        for x in stan:
            fid = x["id"]
            ulepsz = bool(x["jakosc"])
            zastap = bool((r.get(fid) or {}).get("zastap"))  # ręcznie: obecny herb ma niewycięte tło / gorszą wersję
            teraz = wczytaj_json(os.path.join(DANE, woj, "herby.json"), {}).get(fid) or {}
            if zastap and r[fid].get("url") == teraz.get("zrodlo") and r[fid].get("obrobka") == teraz.get("obrobka"):
                continue  # już zastąpiony
            if x["jakosc"] and not zastap and not (a.ulepsz and x["jakosc"] == "100px" and not x["zrodlo"].startswith("herb pierwszej")):
                continue
            ulepsz = ulepsz and not zastap
            kand = []
            if (r.get(fid) or {}).get("url"):
                e = r[fid]
                kand.append((e["url"], {"zrodloTyp": "reczne", "strona": e.get("strona"), "opis": e.get("opis"), "obrobka": e.get("obrobka")}))
            if (r.get(fid) or {}).get("bezAutomatu"):
                # ręczna blokada: automat (wyszukiwarka futbolowo, bazaherbow, profil futbolowo) nie zmienia herbu tej drużyny —
                # np. trafienie po nazwie należy do innego klubu (UKS SMS Łódź ≠ AKS SMS Łódź)
                continue
            if not (r.get(fid) or {}).get("url"):
                tk = tokeny(x["nazwa"])
                bh = [b for b in bh_indeks if len(tk) >= 2 and tokeny(b["nazwa"]) == tk]
                for b in bh[:1]:
                    kand.append((b["plik"], {"zrodloTyp": "bazaherbow", "strona": b["strona"], "opis": f"bazaherbow.pl: „{b['nazwa']}” ({b['powiat']})"}))
                for u, strona, nz in futbolowo_szukaj(x["nazwa"], c)[:1]:
                    for roz in ("500", "300", "150"):  # największy dostępny rozmiar pliku herbu
                        kand.append((u.replace("/assets/500/", f"/assets/{roz}/"), {"zrodloTyp": "futbolowo-szukaj", "strona": strona, "opis": f"futbolowo.pl: klub „{nz}”"}))
            for u in ([] if (r.get(fid) or {}).get("pominFutbolowo") else (fw.get(fid) or {}).get("herb", [])):
                kand.append((u, {"zrodloTyp": "futbolowo", "strona": (fw.get(fid) or {}).get("url")}))
            zakaz = (r.get(fid) or {}).get("zakazaneUrl") or []
            kand = [(u, m) for u, m in kand if not any(z in u for z in zakaz)]
            if ulepsz:  # zamiana ma sens tylko na plik większy niż 100 px
                kand = [(u, m) for u, m in kand if not re.search(r"/assets/(45|70|130)/", u)]
            for u, meta in kand:
                b = pobierz(u, c, binarny=True)
                if not b:
                    log(f"  ! {x['nazwa']}: nie pobrano {u}"); continue
                try:
                    im = obrob_specjalnie(b, r[fid]) if meta.get("zrodloTyp") == "reczne" and r[fid].get("obrobka") else obrob(b, u)
                except Exception as e:  # noqa: BLE001
                    log(f"  ! {x['nazwa']}: {e}"); im = None
                if im is None:
                    log(f"  ! {x['nazwa']}: obraz odrzucony (zaślepka/brak herbu) {u}"); continue
                if ulepsz and meta["zrodloTyp"] != "reczne":  # zamiana herbu 100 px: tylko gdy to TEN SAM znak (porównanie z obecnym plikiem gry)
                    from PIL import Image
                    from podobienstwo import podobienstwo
                    stary = Image.open(os.path.join(GRA, "assets/herby", f"{fid}.png"))
                    pod = podobienstwo(stary, im)
                    if pod < PROG_PODOBIENSTWA:
                        log(f"  ~ {x['nazwa']}: inny znak niż obecny herb (podobieństwo {pod:.2f}) — bez zmian {u}"); break
                    meta = {**meta, "podobienstwo": round(pod, 3)}
                log(f"  + {woj} [{fid}] {x['nazwa']} ← {u}")
                if a.sucho and a.podglad:
                    os.makedirs(a.podglad, exist_ok=True)
                    im.save(os.path.join(a.podglad, f"{woj}__{fid}__{re.sub(r'[^A-Za-z0-9]+', '_', x['nazwa'])}.png"))
                if not a.sucho:
                    zapisz_wpis(woj, fid, {"zrodlo": u, **{k: v for k, v in meta.items() if v}}, im)
                nowe[meta["zrodloTyp"]] += 1
                break
        log(f"{woj}: dopisane {dict(nowe)}")


if __name__ == "__main__":
    main()
