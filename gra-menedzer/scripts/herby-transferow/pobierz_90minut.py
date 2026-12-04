"""Barwy klubów (głównie polskich akademii i szkółek) z karty klubu na 90minut.pl → dane/reczne.json (ze źródłem).

Nazwy z bazy prawdziwych karier (src/data/karieryRealne.ts) pochodzą z kart zawodników 90minut.pl, a pobieranie karier
(scripts/kariery/pobieranie/etap_90minut.py → scripts/kariery/.dane/m90.json) zapisało przy każdym klubie jego `kid`
= id_klub z 90minut.pl. Karta klubu (skarb.php?id_klub=…) ma pola „Rok założenia:” i „Barwy:” (np. „biało-niebieskie”).
Barwy słowne → kolory tym samym słownikiem co pobierz_plwiki.py (SLOWNIK). Puste pole „Barwy:” = nic nie dopisujemy
(nie zgadujemy). Nazwy już obecne w reczne.json pomijamy.

  npx tsx scripts/herby-transferow/tester.ts --bez-symulacji --braki /tmp/braki.json
  python3 -I scripts/herby-transferow/pobierz_90minut.py /tmp/braki.json        # dopisuje do dane/reczne.json
  npx tsx scripts/herby-transferow/buduj.ts

Zasady: zwykły odczyt strony (bez logowania), uczciwy User-Agent, odstęp ≥ 2 s, pamięć podręczna .dane/cache_90minut
(poza repo), po serii błędów przerywamy (to, co zebrane, zostaje zapisane).
"""
from __future__ import annotations

import hashlib, json, os, re, sys, time, urllib.request

KAT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, KAT)
from pobierz_plwiki import SLOWNIK  # noqa: E402

CACHE = os.path.join(KAT, ".dane", "cache_90minut")
RECZNE = os.path.join(KAT, "dane", "reczne.json")
M90 = os.path.join(KAT, "..", "kariery", ".dane", "m90.json")
UA = "DziewiatkaHerbyTransferow/1.0 (barwy klubow do gry hobbystycznej; zapytania z opoznieniem i pamiecia podreczna)"
ODSTEP = float(os.environ.get("ODSTEP", "2.0"))
_ost = [0.0]


def pobierz(kid: str) -> str | None:
    os.makedirs(CACHE, exist_ok=True)
    url = f"http://www.90minut.pl/skarb.php?id_klub={kid}"
    p = os.path.join(CACHE, hashlib.sha1(url.encode()).hexdigest())
    if os.path.exists(p):
        return open(p, encoding="utf-8").read()
    for proba in range(4):
        czek = _ost[0] + ODSTEP - time.time()
        if czek > 0:
            time.sleep(czek)
        _ost[0] = time.time()
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=30) as r:
                b = r.read()
            t = b.decode("iso-8859-2", "replace")
            open(p, "w", encoding="utf-8").write(t)
            return t
        except Exception as e:  # noqa: BLE001
            print("błąd", kid, e, file=sys.stderr)
            time.sleep(5 * (proba + 1))
    return None


def pole(html: str, nazwa: str) -> str:
    """Wartość pola karty klubu: „Barwy: <b>biało-niebieskie</b></td>” / „Rok założenia: <b>1998</b></td>”."""
    m = re.search(re.escape(nazwa) + r":\s*(.*?)</td>", html, re.S)
    return re.sub(r"<[^>]+>|&nbsp;", " ", m.group(1)).strip(" -\t\n") if m else ""


def kolory(slowa: str) -> list[str]:
    """„niebiesko-czerwono-żółte” → [niebieski, czerwony, żółty] (kolejność jak w opisie). Trafienie odrzucamy tylko, gdy
    leży wewnątrz wcześniejszego (dłuższego) rdzenia — „ciemnoniebiesk” nie daje drugi raz „niebiesk”."""
    s = slowa.lower()
    kol: list[tuple[int, int, str]] = []
    for rdzen, c in SLOWNIK:
        for m in re.finditer(rdzen, s):
            if not any(a <= m.start() < b for a, b, _ in kol):
                kol.append((m.start(), m.end(), c))
    return list(dict.fromkeys(c for _, _, c in sorted(kol)))[:3]


def main():
    nazwy = json.load(open(sys.argv[1])) if len(sys.argv) > 1 else None
    m90 = json.load(open(M90))
    kid: dict[str, str] = {}
    for o in (m90.values() if isinstance(m90, dict) else m90):
        for w in (o.get("kariera") or o.get("k") or []) if isinstance(o, dict) else []:
            if isinstance(w, dict) and w.get("klub") and w.get("kid"):
                kid.setdefault(w["klub"], str(w["kid"]))
    if not kid:  # odporność na zmianę układu m90.json: wyszukanie par „klub” + „kid” w surowym tekście
        for k, i in re.findall(r'"klub": "([^"]+)", "kid": "(\d+)"', open(M90).read()):
            kid.setdefault(k, i)
    reczne = json.load(open(RECZNE))
    juz = {r[0] for r in reczne}
    cele = [n for n in (nazwy if nazwy is not None else kid) if n in kid and n not in juz]
    print(f"nazw z id 90minut: {len(cele)}", file=sys.stderr)
    nowe, puste, bledy = 0, 0, 0
    for n in cele:
        h = pobierz(kid[n])
        if h is None:
            bledy += 1
            if bledy >= 8:
                print("za dużo błędów — przerywam", file=sys.stderr)
                break
            continue
        b, rok = pole(h, "Barwy"), pole(h, "Rok założenia")
        k = kolory(b)
        if not k:
            puste += 1
            continue
        r = int(m.group(0)) if (m := re.search(r"\b(18|19|20)\d{2}\b", rok)) else 0
        reczne.append([n, k[0], k[1] if len(k) > 1 else k[0], r,
                       f"http://www.90minut.pl/skarb.php?id_klub={kid[n]} — Barwy: {b}"])
        juz.add(n)
        nowe += 1
        json.dump(reczne, open(RECZNE, "w"), ensure_ascii=False, indent=1)
    print(f"dopisane: {nowe} · bez barw na 90minut: {puste} · błędy: {bledy}", file=sys.stderr)


if __name__ == "__main__":
    main()
