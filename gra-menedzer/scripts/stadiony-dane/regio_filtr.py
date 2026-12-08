#!/usr/bin/env python3
"""Filtr propozycji regiowyniki.pl (audyt-wojewodztw/uzupelnij.py --etap regio) → format scal.py — TYLKO obiekt własny klubu.

  python3 -I scripts/stadiony-dane/regio_filtr.py <macierz.json> <uzup/propozycje.json> <uzup/cache> <wyjście.json> [--pokaz]

uzupelnij.py bierze stadion z protokołu ostatniego meczu domowego, a pojemność z karty tego obiektu. Mecz „domowy” bywa
rozgrywany na cudzym boisku (zastępczym, sąsiedniej wsi, ośrodku innego klubu) — wtedy ani nazwa, ani pojemność nie są
klubu. Przyjmujemy wpis tylko, gdy:
  • miejscowość obiektu (karta obiektu albo adres z protokołu) = miejscowość klubu z gry;
  • nazwa obiektu nie jest ogólna („Boisko piłkarskie”, „Ludowy Klub Sportowy”, sama nazwa klubu bez słowa „stadion/boisko…”);
  • nazwa z oznaczeniem klubu (KS, LKS, MKS…) zawiera wyróżniające słowo nazwy TEGO klubu (inaczej to obiekt innego klubu);
  • w mieście z wieloma klubami (Kraków, Wieliczka…) nazwa obiektu musi zawierać słowo nazwy klubu albo zgadzać się
    z nazwą stadionu, którą gra już zna (pojemność do znanego stadionu);
  • pojemność 30–60 000 i nie większa niż wymóg dwóch szczebli wyżej × 10 (np. 10 000 miejsc dla klasy B = cudzy stadion).
Adres: ulica + numer z protokołu (wieś bez ulic: „Miejscowość 12”); „bn”/„-” bez numeru → sama ulica, gdy jest.
"""
import json, os, re, sys

TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(TU, "..", "wojewodztwa"))
sys.path.insert(0, os.path.join(TU, "..", "audyt-wojewodztw"))
import regio  # noqa: E402
from wspolne import norm  # noqa: E402
from uzupelnij import REGIO  # noqa: E402  (województwo → katalog pamięci regiowyniki)

KLUBOWA = re.compile(r"\b(l?ks|gks|mks|uks|gts|kks|lzs|wks|lts|oss|pks|rks|ssl|glks|wlks|mlks|luks|klub|fc|ap|akademia|ts)\b", re.I)
PREF = re.compile(r"^(l?ks|gks|mks|uks|gts|kks|lzs|wks|ts|ap|ks|ss|fc|luks|mlks|glks|ulks|gls|kp|sks|mkp|ckp|rks|pks|oss|lts)\b\.?\s*", re.I)
SLOWO_OBIEKTU = re.compile(r"stadion|boisk|arena|ośrod|osir|centrum|kompleks|park|obiekt", re.I)
OGOLNA = re.compile(r"^(boisko|stadion)( (piłkarskie|sportowe|sportowy|piłkarski|gminne|gminny|miejski|miejskie|trawiaste|główne|szkolne|wiejskie))*$|^(ludowy |gminny |uczniowski )*klub sportowy$", re.I)
MAKS_POJ = {1: 60000, 2: 60000, 3: 30000, 4: 20000, 5: 10000, 6: 6000, 7: 5000, 8: 3000, 9: 2000, 10: 2000}


def wyrazy(nazwa, miasto):
    m = {norm(x) for x in re.split(r"[\s-]+", miasto or "") if x}
    return {norm(x) for x in re.split(r"[\s\-/\"„”.]+", PREF.sub("", nazwa)) if len(x) > 2 and norm(x) not in m and not re.match(r"^(II|III|IV|\d+)$", x)}


def tokeny(s):
    return {norm(x) for x in re.split(r"[\s\-/\"„”.,()]+", s or "") if len(x) > 2}


def adres(ul, msc):
    ul = (ul or "").strip(); msc = (msc or "").strip()
    ul = re.sub(r"\s+(bn|b\.n\.|-)$", "", ul, flags=re.I).strip()
    if not ul or ul in ("-", "bn"): return None
    if re.fullmatch(r"\d+[a-zA-Z]?", ul): return f"{msc} {ul}"  # wieś bez ulic
    if not re.search(r"\d", ul): return None  # sama ulica bez numeru — za mało
    return f"{ul}, {msc}" if msc else ul


def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    macierz, prop_p, cache, wyj = a
    pokaz = "--pokaz" in sys.argv
    kl = {k["nazwa"]: k for k in json.load(open(macierz, encoding="utf-8"))["klubyBraki"]}
    bez_naw = lambda m: re.sub(r"\s*\(.*?\)", "", m or "").strip()
    ile_w_miescie = {}  # kluby (bez rezerw) tej samej miejscowości w tym samym województwie
    for k in kl.values():
        if not k.get("rezerwa"): ile_w_miescie[(k["woj"], norm(bez_naw(k["miasto"])))] = ile_w_miescie.get((k["woj"], norm(bez_naw(k["miasto"]))), 0) + 1
    prop = json.load(open(prop_p, encoding="utf-8"))
    wyn, odrz = {}, []
    for nazwa, v in sorted(prop.items()):
        k = kl.get(nazwa)
        if not k: continue
        miasto = bez_naw(k["miasto"]); nazwa_b = bez_naw(nazwa)
        wk = wyrazy(nazwa_b, miasto); wm = tokeny(miasto)
        for pole in ("stadion", "pojemnosc"):
            x = v.get(pole)
            if not x or "regioNazwa" not in x: continue
            st_n = (x["v"] if pole == "stadion" else x.get("stadion", "")).replace("\u200b", "").strip()
            zr = x["zr"]
            # miejscowość obiektu: karta obiektu (pojemność) albo adres z protokołu (stadion)
            if pole == "pojemnosc":
                karta = regio.stadion(zr, os.path.join(cache, REGIO[k["woj"]])) or {}
                msc, ul = karta.get("miejscowosc", ""), karta.get("ulica", "")
            else:
                cz = [c.strip() for c in (x.get("adres") or "").split(",")]
                msc, ul = (cz[-1] if cz else ""), (", ".join(cz[:-1]) if len(cz) > 1 else "")
            tn = tokeny(st_n)
            # słowa nazwy obiektu poza ogólnymi, skrótami i miejscowością — gdy klub nie ma własnego słowa (LKS Bulowice),
            # obiekt z oznaczeniem klubu musi nie mieć żadnego innego (Boisko LKS Arkadia ≠ LKS Olszyny)
            obce = {t for t in tn - wm - tokeny(msc) if not KLUBOWA.fullmatch(t) and not SLOWO_OBIEKTU.search(t)
                    and t not in ("sportowe", "sportowy", "pilkarski", "pilkarskie", "sportu", "gminny", "gminne", "miejski", "miejskie", "imienia")}
            wlasny = bool(wk & tn) if wk else not obce
            powod = None
            if norm(msc) != norm(miasto) and not (wlasny and wk & tn and (wm <= tn or tokeny(msc) <= tokeny(nazwa_b))):
                powod = f"obiekt w {msc or '?'}"  # inna miejscowość — tylko gdy nazwa obiektu to wprost nazwa klubu z miejscowością
            elif OGOLNA.match(st_n) or len(st_n) < 6: powod = "nazwa ogólna"
            elif not SLOWO_OBIEKTU.search(st_n): powod = "nazwa bez słowa obiektu"
            elif KLUBOWA.search(st_n) and not wlasny: powod = "obiekt innego klubu"
            elif ile_w_miescie.get((k["woj"], norm(miasto)), 0) > 1 and not (wk & tn) and not (
                    pole == "pojemnosc" and (tokeny(k.get("stadion")) - {"stadion", "boisko", "miejski", "sportowy", "sportowe"}) & tn):
                powod = "miasto z wieloma klubami, nazwa bez słowa klubu"
            elif pole == "pojemnosc" and not (30 <= x["v"] <= MAKS_POJ.get(k["poziom"], 2000)): powod = f"pojemność {x['v']} nierealna dla szczebla {k['poziom']}"
            if powod:
                odrz.append((nazwa, pole, st_n, x["v"] if pole == "pojemnosc" else msc, powod)); continue
            w = wyn.setdefault(nazwa, {"woj": k["woj"]})
            if pole == "stadion":
                w["stadion"] = {"v": st_n.replace('"', "„", 1).replace('"', "”", 1), "zr": zr}
                ad = adres(ul, msc)
                if ad: w["adres"] = {"v": ad, "zr": zr}
            else:
                w["pojemnosc"] = {"v": x["v"], "zr": zr}
    json.dump(wyn, open(wyj, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("przyjęte:", {p: sum(1 for w in wyn.values() if p in w) for p in ("stadion", "adres", "pojemnosc")}, "odrzucone:", len(odrz), "→", wyj)
    if pokaz:
        for n, w in wyn.items(): print("  +", n, {p: q["v"] for p, q in w.items() if p != "woj"})
        for o in odrz: print("  -", *o)


if __name__ == "__main__":
    main()
