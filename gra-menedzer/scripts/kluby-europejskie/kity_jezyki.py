"""Brakujące komplety (głównie trzeci) z infoboksów Wikipedii w innych językach (es, it, fr, de, pt, uk, ru, tr + język kraju klubu).
Te wiki używają tych samych parametrów co en ({{Infobox}}/{{Football kit}}: pattern_b3, body3…). Przyjmujemy komplet TYLKO,
gdy jest pewnie z bieżącego sezonu: kod nakładki 2627 (lub 26 dla lig w roku kalendarzowym), albo komplet bez nakładki,
a komplet domowy w tym samym infoboksie ma kod bieżącego sezonu. Uruchamiać po sezony.py, przed kity.py."""
import collections, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wiki

B = os.environ.get("KE_DANE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), ".dane")
KIT = ["pattern_la", "pattern_b", "pattern_ra", "pattern_sh", "pattern_so", "leftarm", "body", "rightarm", "shorts", "socks"]
JEZ = ["es", "it", "fr", "de", "pt", "uk", "ru", "tr", "nl", "pl"]
KRAJ = {"NOR": "no", "SVN": "sl", "MDA": "ro", "FRO": "fo", "EST": "et", "LUX": "lb", "GEO": "ka", "CZE": "cs", "SWE": "sv", "BIH": "bs",
        "ARM": "hy", "MKD": "mk", "AND": "ca", "ISL": "is", "LTU": "lt", "SUI": "de", "MLT": "mt", "ALB": "sq", "MNE": "sh", "SMR": "it",
        "AUT": "de", "BEL": "nl", "SRB": "sr", "SVK": "sk", "KOS": "sq", "KAZ": "kk", "BLR": "be", "DEN": "da", "NED": "nl", "POR": "pt",
        "UKR": "uk", "CYP": "el", "GRE": "el", "CRO": "hr", "HUN": "hu", "AZE": "az", "FIN": "fi", "BUL": "bg", "ROU": "ro", "LVA": "lv",
        "ISR": "he", "TUR": "tr", "ESP": "es", "ITA": "it", "FRA": "fr", "GER": "de"}
KALENDARZ = {"NOR", "SWE", "FIN", "ISL", "IRL", "FRO", "EST", "LVA", "LTU", "KAZ", "BLR", "MDA", "GEO", "ARM"}


def sezon_kodu(st, kraj):
    """'2026/27' gdy kod nakładki wskazuje bieżący sezon, '' gdy brak kodu, None gdy kod innego sezonu."""
    kody = [st.get(p) or "" for p in ("pattern_b", "pattern_la")]
    if not any(kody):
        return ""
    for c in kody:
        if re.search(r"2627(?!\d)", c) or (kraj in KALENDARZ and re.search(r"(?<!\d)(?:20)?26(?![\d])", c)):
            return "2026/27"
    if any(re.search(r"\d{2}", c) for c in kody):
        return None
    return ""  # nakładka bez roku (np. _whitestripes) — sezon nieokreślony


# pt.wikipedia ({{Info/Clube de futebol}}) — własne nazwy parametrów, te same nakładki z Commons
PT = {"skin": "pattern_b", "skin_be": "pattern_la", "skin_bd": "pattern_ra", "skin_calção": "pattern_sh", "skin_meia": "pattern_so",
      "corpo": "body", "braçoesquerdo": "leftarm", "braçodireito": "rightarm", "calções": "shorts", "meias": "socks"}
TRENER = ["manager", "head_coach", "mgrname", "treinador", "entrenador", "allenatore", "trainer", "entraîneur", "trener", "тренер",
          "главный тренер", "головний тренер", "teknik direktör", "edzo", "edző", "antrenor", "trenér", "valmentaja", "tränare"]


def kity(tx):
    out = {}
    for nr in "123":
        st = {}
        for p in KIT:
            m = re.search(r"\|\s*%s%s\s*=\s*([^|\n}]*)" % (p, nr), tx)
            if m:
                st[p] = re.sub(r"<!--.*?-->", "", m.group(1)).strip()
        for a, p in PT.items():
            m = re.search(r"\|\s*%s%s\s*=\s*([^|\n}]*)" % (re.escape(a), nr), tx)
            if m and not st.get(p):
                st[p] = re.sub(r"<!--.*?-->", "", m.group(1)).strip()
        if any(st.values()):
            out[nr] = st
    return out


if __name__ == "__main__":
    L = json.load(open(f"{B}/kluby_wiki.json"))
    sl = json.load(open(f"{B}/sitelinki.json")) if os.path.exists(f"{B}/sitelinki.json") else {}
    bez = [k for k in L if (not all(n in k["kit"] for n in "123") or not any(k["ib"].get(x) for x in ("manager", "head_coach", "mgrname")))
           and k["kraj3"] != "POL"]
    brak = [k["qid"] for k in bez if k["qid"] not in sl]
    for i in range(0, len(brak), 50):
        d = wiki.api({"action": "wbgetentities", "ids": "|".join(brak[i:i + 50]), "props": "sitelinks"}, "www.wikidata.org")
        for q, e in d["entities"].items():
            sl[q] = {s[:-4]: v["title"] for s, v in e.get("sitelinks", {}).items() if s.endswith("wiki")}
    json.dump(sl, open(f"{B}/sitelinki.json", "w"), ensure_ascii=False)
    jezyki = list(dict.fromkeys(JEZ + [KRAJ[k["kraj3"]] for k in bez if k["kraj3"] in KRAJ]))
    kand = {}  # qid → [(jezyk, tytuł, {nr: st})]
    for j in jezyki:
        tyt = {sl[k["qid"]][j]: k["qid"] for k in bez if j in sl.get(k["qid"], {})}
        if not tyt:
            continue
        w = wiki.wikitekst(list(tyt), host=f"{j}.wikipedia.org")
        for t, (cel, tx, _) in w.items():
            kk = kity(tx)
            tr = None
            for n in TRENER:
                m = re.search(r"\|\s*%s\s*=\s*([^\n]*)" % re.escape(n), tx[:20000], re.I)
                if m and re.search(r"\w", re.sub(r"<ref.*?(?:/>|</ref>)|<!--.*?-->", "", m.group(1))):
                    tr = m.group(1); break
            if kk or tr:
                kand.setdefault(tyt[t], []).append((j, cel, kk, tr))
    dod, zrodla, trenerzy = collections.Counter(), {}, {}
    for k in bez:  # pierwszeństwo: Wikipedia w języku kraju klubu (najaktualniejsza), potem pozostałe
        kand[k["qid"]] = sorted(kand.get(k["qid"], []), key=lambda x: x[0] != KRAJ.get(k["kraj3"]))
        for nr in "123":
            if nr in k["kit"]:
                continue
            for j, cel, kk, _ in kand.get(k["qid"], []):
                if nr not in kk:
                    continue
                s = sezon_kodu(kk[nr], k["kraj3"])
                s1 = sezon_kodu(kk.get("1", {}), k["kraj3"])
                bez_strojow = not any(n in k["kit"] for n in "123")
                if s == "2026/27" or (s == "" and s1 == "2026/27") or (bez_strojow and s == "" and s1 == ""):  # klub bez żadnych strojów: aktualny infoboks bez oznaczenia sezonu
                    k["kit"][nr] = dict(kk[nr], _sezon="2026/27" if s == "2026/27" or s1 == "2026/27" else "", _zrodlo=f"https://{j}.wikipedia.org/wiki/" + cel.replace(" ", "_"))
                    dod[nr] += 1
                    zrodla[f"{k['qid']}|{nr}"] = k["kit"][nr]["_zrodlo"]
                    break
        if not any(k["ib"].get(x) for x in ("manager", "head_coach", "mgrname")):
            for j, cel, _, tr in kand.get(k["qid"], []):
                if tr:
                    trenerzy[k["qid"]] = {"wiki": j, "tekst": tr.strip(), "zrodlo": f"https://{j}.wikipedia.org/wiki/" + cel.replace(" ", "_")}
                    break
    json.dump(trenerzy, open(f"{B}/trenerzy_jezyki.json", "w"), ensure_ascii=False, indent=1)
    json.dump(L, open(f"{B}/kluby_wiki.json", "w"), ensure_ascii=False, indent=1)
    json.dump(zrodla, open(f"{B}/kity_jezyki.json", "w"), ensure_ascii=False, indent=1)
    print("klubów z brakami", len(bez), "przyjęte komplety (bieżący sezon)", dict(dod), "trenerzy", {q: t["tekst"][:60] for q, t in trenerzy.items()})
