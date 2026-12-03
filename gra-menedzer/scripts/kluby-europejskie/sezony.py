"""Stroje 2026/27 z artykułów sezonowych en.wikipedii („2026–27 <klub> season”, sekcja Kits: {{Football kit}}):
uzupełnia brakujące komplety (trzeci, czasem domowy/wyjazdowy) i dodaje stroje bramkarzy, jeśli artykuł je podaje.
Uruchamiać PO parsuj.py (dopisuje do kluby_wiki.json) i PRZED kity.py / kity_klas.py / buduj.py."""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wiki
from parsuj import znajdz_szablon, szablony_param, czysc

B = os.environ.get("KE_DANE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), ".dane")
KIT = ["pattern_la", "pattern_b", "pattern_ra", "pattern_sh", "pattern_so", "leftarm", "body", "rightarm", "shorts", "socks"]
SEZON = "2026–27"


def rola(tytul, i):
    t = (tytul or "").lower()
    if re.search(r"goal ?keep|\bgk\b", t):
        return "bk"
    if re.search(r"third|3rd|alternate", t):
        return "3"
    if re.search(r"away|2nd|second", t):
        return "2"
    if re.search(r"home|1st|first", t):
        return "1"
    if re.search(r"fourth|4th|special|european|cup|anniversary|training", t):
        return None
    return None


def kity_z(tx):
    out, i, n = {}, 0, 0
    while True:
        t, i = znajdz_szablon(tx, r"Football kit(?! box)", i)
        if t is None:
            break
        nazwa, p = szablony_param(t)
        if not re.fullmatch(r"football kit", nazwa.strip().lower()):
            continue
        n += 1
        st = {x: re.sub(r"<!--.*?-->", "", p.get(x, ""), flags=re.S).strip() for x in KIT}
        if not any(st.values()):
            continue
        r = rola(czysc(p.get("title", "")), n)
        if r == "bk":
            out.setdefault("bk", []).append(st)
        elif r and r not in out:
            out[r] = st
    return out


if __name__ == "__main__":
    L = json.load(open(f"{B}/kluby_wiki.json"))
    tyt = {}
    for k in L:
        for t in (k["artykul"], k["tytul"], k["nazwaEn"]):
            tyt.setdefault(f"{SEZON} {t} season", k["qid"])
    wyn = wiki.wikitekst(list(tyt))
    zebr = {}
    for wej, (cel, tx, _) in wyn.items():
        q = tyt[wej]
        if q in zebr or not re.match(r"2026[–-]27 ", cel):
            continue
        kk = kity_z(tx)
        if kk:
            zebr[q] = {"art": cel, "kity": kk}
    json.dump(zebr, open(f"{B}/kity_sezon.json", "w"), ensure_ascii=False, indent=1)
    # scalenie: komplety sezonowe są pewnie 2026/27 → zastępują infoboks; brakujące numery uzupełniają
    dod = {"1": 0, "2": 0, "3": 0, "bk": 0}
    for k in L:
        z = zebr.get(k["qid"])
        k["kitSezon"] = None
        if not z:
            continue
        k["kitSezon"] = "https://en.wikipedia.org/wiki/" + z["art"].replace(" ", "_")
        for nr, st in z["kity"].items():
            if nr == "bk":
                for j, s in enumerate(st[:2]):
                    k["kit"][f"bk{j + 1}"] = dict(s, _sezon="2026/27")
                dod["bk"] += 1
                continue
            if nr not in k["kit"]:
                dod[nr] += 1
            k["kit"][nr] = dict(st, _sezon="2026/27")
    json.dump(L, open(f"{B}/kluby_wiki.json", "w"), ensure_ascii=False, indent=1)
    print("artykułów sezonowych z kompletami", len(zebr), "nowe komplety", dod)
