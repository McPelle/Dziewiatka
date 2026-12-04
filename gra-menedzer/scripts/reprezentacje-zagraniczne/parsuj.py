"""Parsowanie artykułów reprezentacji (en.wikipedia): infobox (federacja, trener, kapitan, rekordziści, stadion, ranking max/min,
pierwszy mecz, najwyższe zwycięstwo/porażka, turnieje, stroje), sztab, aktualna kadra (nat fs g player), bilans z Polską
(tabela head-to-head w artykule „Poland national football team”). Wynik: .dane/parsed.json, .dane/kluby_wiki.json (format
wejścia scripts/kluby-europejskie/kity.py), .dane/ranking.json."""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import B
from kraje_rz import kraje, KAT
import wt

A = json.load(open(f"{B}/artykuly.json"))
POZ = {"GK": "BR", "DF": "OBR", "MF": "POM", "FW": "NAP"}


def data_ur(s):
    m = re.search(r"\{\{\s*birth date(?: and age)?\s*\|([^}]*)\}\}", s or "", re.I)
    if not m:
        return ""
    cz = [c.strip() for c in m.group(1).split("|") if "=" not in c and c.strip()]
    if len(cz) >= 3 and all(c.isdigit() for c in cz[:3]):
        return "%04d-%02d-%02d" % (int(cz[0]), int(cz[1]), int(cz[2]))
    return ""


def zawodnicy(tx):
    """Lista z bloku aktualnej kadry (sekcja „Current squad”, inaczej pierwszy blok nat fs g)."""
    sek = wt.sekcje(tx)
    fr = None
    for poz, tyt, a, b in sek:
        if re.search(r"current squad|current roster|^squad$|current team", tyt, re.I):
            fr = tx[a:b]; break
    if fr is None:
        m = re.search(r"\{\{\s*nat fs g start.*?\{\{\s*nat fs (?:g )?end\s*\}\}", tx, re.I | re.S)
        fr = m.group(0) if m else ""
    out, i = [], 0
    while True:
        t, i = wt.znajdz_szablon(fr, r"nat fs g player|nat fs player", i)
        if t is None:
            break
        _, p = wt.szablony_param(t)
        nm = p.get("name", "")
        ms = re.search(r"\{\{\s*sortname\s*\|([^|{}]*)\|([^|{}]*)((?:\|[^{}]*)?)\}\}", nm, re.I)
        if ms:   # {{sortname|Imię|Nazwisko|dab=soccer}} (np. Australia, USA) → link „Imię Nazwisko (soccer)”
            im_, na_ = ms.group(1).strip(), ms.group(2).strip()
            dab = re.search(r"dab\s*=\s*([^|}]+)", ms.group(3) or "")
            nolink = re.search(r"nolink\s*=", ms.group(3) or "")
            nm = f"{im_} {na_}" if nolink else f"[[{im_} {na_}{f' ({dab.group(1).strip()})' if dab else ''}|{im_} {na_}]]"
            p["sortname"] = p.get("sortname") or f"{na_}, {im_}"
        art, nazwa = wt.link(nm)
        klub_art, klub = wt.link(p.get("club", ""))
        out.append({"nr": int(re.sub(r"\D", "", p.get("no", "")) or 0) or None, "poz": POZ.get(p.get("pos", "").strip().upper()), "nazwa": wt.czysc(nazwa), "sort": p.get("sortname", "").strip(),
                    "art": art, "dataUr": data_ur(p.get("age", "")), "mecze": int(p["caps"]) if re.fullmatch(r"\d+", p.get("caps", "").strip()) else None,
                    "gole": int(p["goals"]) if re.fullmatch(r"\d+", p.get("goals", "").strip()) else None, "klub": wt.czysc(klub), "klubArt": klub_art,
                    "klubKraj": p.get("clubnat", "").strip().upper() or None, "kapitan": bool(re.search(r"captain", p.get("other", ""), re.I))})
    # zdanie o powołaniu (dla jakich meczów) — kontekst kadry
    m = re.search(r"(The following players (?:were|have been) (?:called up|named)[^.\n]*\.)", fr)
    m2 = re.search(r"(?:correct|updated) (?:as )?(?:of|on) ([^,.'\n]*\d{4})", fr, re.I)
    return out, wt.czysc(m.group(1)) if m else "", (m2.group(1).strip() if m2 else "")


def infobox(tx):
    t, _ = wt.znajdz_szablon(tx, r"Infobox national football team")
    if not t:
        return {}
    _, p = wt.szablony_param(t)
    return p


def kity(p):
    k = {}
    for nr in "123":
        st = {}
        for pole in ("pattern_la", "pattern_b", "pattern_ra", "pattern_sh", "pattern_so", "leftarm", "body", "rightarm", "shorts", "socks"):
            v = wt.czysc(p.get(pole + nr, "")).strip().lstrip("#")
            if v:
                st[pole] = v
        if st.get("body"):
            k[nr] = st
    return k


def rekord(s):
    """„[[Lothar Matthäus]] (150)” → {nazwa, liczba}."""
    c = wt.czysc(s)
    m = re.match(r"(.*?)\s*\((\d+)\)", c)
    return {"nazwa": m.group(1).strip(), "liczba": int(m.group(2))} if m else ({"nazwa": c} if c else None)


def mecz(s):
    """Pierwszy mecz / najwyższe zwycięstwo itp. — tekst czytelny (drużyny, wynik, miejsce, data)."""
    s = re.sub(r"\{\{\s*(?:fb|fb-rt|fbu|fbu-rt)\s*\|(?:\d+\|)?([A-Z]{3})[^}]*\}\}", r"\1", s or "")
    s = re.sub(r"\{\{\s*flagicon\s*\|[^}]*\}\}", "", s)
    return wt.czysc(s)


ROLE = re.compile(r"(head coach|manager|assistant|coach|goalkeep|fitness|physio|analyst|doctor|director|scout|conditioning|sporting|technical|kit|team manager|trainer|rehab|masseur|nutrition|performance|psycholog|press|media|chief|medic)", re.I)


def sztab(tx):
    out = []
    for poz, tyt, a, b in wt.sekcje(tx):
        if not re.search(r"staff|personnel|coaching|technical|management", tyt, re.I) or re.search(r"former|history|list|women|board|kit|record", tyt, re.I):
            continue
        fr = tx[a:b]
        for w in re.split(r"\n\|-.*", fr):
            kom = [c for c in re.split(r"\n[|!]|\|\||!!", "\n" + w) if c.strip()]
            kom = [re.sub(r"^\s*(?:style|scope|align|colspan|rowspan)=[^|]*\|", "", c) for c in kom if not re.match(r"\s*(class|style|scope|colspan|rowspan|align)=", c)]
            if len(kom) < 2:
                continue
            rola = wt.czysc(kom[0])
            if not ROLE.search(rola) or len(rola) > 60:
                continue
            for kto in re.split(r"<br\s*/?>", kom[1]):
                kraj = re.search(r"\{\{\s*flagicon\s*\|\s*([A-Za-z ]+)", kto)
                nazwa = wt.czysc(re.sub(r"\{\{\s*flagicon[^}]*\}\}", "", kto))
                if nazwa and len(nazwa) < 50 and not ROLE.search(nazwa) and not re.search(r"\d{4}|vacant|tba", nazwa, re.I):
                    out.append({"rola": rola, "nazwa": nazwa, "kraj": kraj.group(1).strip() if kraj else None, "art": wt.link(kto)[0]})
        if out:
            break
    return out


def turnieje(p):
    """Udziały w turniejach z infoboksu (MŚ, turniej kontynentalny, Liga Narodów, ME U-21 itd.)."""
    out = {}
    for klucz, v in p.items():
        m = re.match(r"(.*?)\s*(apps|first|best)$", klucz)
        if m and v.strip():
            nazwa = m.group(1).strip() or "?"
            out.setdefault(nazwa, {})[m.group(2)] = wt.czysc(v)
    if "regional name" in p:
        out["regional_name"] = {"nazwa": wt.czysc(p["regional name"])}
    if "2ndregional name" in p:
        out["regional_name2"] = {"nazwa": wt.czysc(p["2ndregional name"])}
    return {k: v for k, v in out.items() if v}


def h2h_polski():
    tx = A.get("Poland national football team", {}).get("tekst", "")
    i = tx.find("==Head-to-head record==")
    fr = tx[i:tx.find("\n==", i + 10)] if i >= 0 else ""
    out = {}
    for w in re.split(r"\n\|-", fr):
        if "||" not in w:
            continue
        pierwsza, reszta = w.split("||", 1)
        kody = re.findall(r"\{\{\s*fb\s*\|\s*([A-Z]{3})", pierwsza)
        if not kody:
            continue
        kom = [wt.czysc(re.sub(r"data-sort-value=[^|]*\|", "", c)) for c in reszta.split("||")]
        try:
            pld, wg, rem, por, bz, bs = (int(re.sub(r"\D", "", x)) for x in kom[:6])
        except ValueError:
            continue
        # z perspektywy RYWALA (odwrócone)
        rek = {"mecze": pld, "z": por, "r": rem, "p": wg, "bz": bs, "bs": bz}
        if len(kody) > 1:
            rek["lacznieZ"] = kody[1:]  # bilans łącznie z poprzednikiem (FRG, TCH, URS, YUG)
        out[kody[0]] = rek
    m = re.search(r"Statistics updated as of ([^.]*)", fr)
    return out, (m.group(1) if m else ""), "https://en.wikipedia.org/wiki/Poland_national_football_team#Head-to-head_record"


def ranking():
    tx = A.get("Module:SportsRankings/data/FIFA World Rankings", {}).get("tekst", "")
    d = re.search(r"data\.updated\s*=\s*\{\s*day\s*=\s*(\d+),\s*month\s*=\s*'(\w+)',\s*year\s*=\s*(\d+)", tx)
    rows = {m.group(1): {"miejsce": int(m.group(2)), "zmiana": int(m.group(3)), "pkt": float(m.group(4))}
            for m in re.finditer(r'\{\s*"([^"]+)",\s*(\d+),\s*(-?\d+),\s*([\d.]+)\s*\}', tx)}
    return {"data": f"{d.group(1)} {d.group(2)} {d.group(3)}" if d else "", "wiersze": rows,
            "zrodlo": "https://en.wikipedia.org/wiki/Module:SportsRankings/data/FIFA_World_Rankings (za: https://inside.fifa.com/fifa-rankings/world-ranking/men)"}


wyn, kw = {}, []
h2h, h2h_data, h2h_url = h2h_polski()
ALIAS_H2H = {"KVX": "KOS", "FRO": "FAR"}
for k in kraje():
    kraj = {"pl": k["pl"], "en": k["en"], "kod": k["kod"], "konf": k["konf"], "ms2026": k["ms2026"], "kat": {}}
    for kat, tytuly in [("A", [k["art"]])] + list(k["warianty"].items()):
        a = None
        for tytul in tytuly:
            x = A.get(tytul)
            # artykuł musi być o TEJ kategorii (przekierowania U-18 → U-19 itp. pomijamy — brak artykułu kadry)
            if x and len(x["tekst"]) > 500 and (kat == "A" or re.search(r"under-?\s?%s\b" % kat[1:], x["tytul"], re.I)):
                a = x; break
        if not a:
            continue
        docel = a["tytul"]
        tx = a["tekst"]
        p = infobox(tx)
        sklad, powolanie, stan = zawodnicy(tx)
        art_url = "https://en.wikipedia.org/wiki/" + docel.replace(" ", "_")
        d = {"artykul": docel, "url": art_url, "qid": a.get("qid"),
             "federacja": wt.czysc(p.get("association", "")), "federacjaArt": wt.link(p.get("association", ""))[0],
             "trener": wt.czysc(p.get("coach", "") or p.get("head coach", "") or p.get("manager", "")), "trenerArt": wt.link(p.get("coach", "") or p.get("head coach", ""))[0],
             "kapitan": wt.czysc(p.get("captain", "")), "najwiecejMeczow": rekord(p.get("most caps", "")), "krolStrzelcow": rekord(p.get("top scorer", "")),
             "stadion": wt.czysc(p.get("home stadium", "")), "stadionArt": wt.link(p.get("home stadium", ""))[0],
             "przydomek": wt.czysc(p.get("nickname", "")), "www": re.sub(r"^\{\{URL\|([^|}]*).*", r"\1", (p.get("website", "") or "").strip()),
             "fifaMax": wt.czysc(p.get("fifa max", "")), "fifaMaxData": wt.czysc(p.get("fifa max date", "")), "fifaMin": wt.czysc(p.get("fifa min", "")), "fifaMinData": wt.czysc(p.get("fifa min date", "")),
             "pierwszyMecz": mecz(p.get("first game", "")), "najwyzszeZwyciestwo": mecz(p.get("largest win", "")), "najwyzszaPorazka": mecz(p.get("largest loss", "")),
             "turnieje": turnieje(p), "herb": wt.czysc(p.get("badge", "")), "sztab": sztab(tx), "kadra": sklad, "powolanie": powolanie, "stanKadry": stan}
        if kit := kity(p):
            d["kity"] = kit
            kw.append({"qid": f"{k['kod']}:{kat}", "artykul": docel, "kit": kit})
        kraj["kat"][kat] = d
    hk = h2h.get(k["kod"]) or h2h.get(ALIAS_H2H.get(k["kod"], ""))
    if k["kod"] != "POL":
        kraj["bilansZPolska"] = {**(hk or {"mecze": 0, "z": 0, "r": 0, "p": 0, "bz": 0, "bs": 0, "uwaga": "brak w pełnym zestawieniu PZPN — nie grali z Polską"}), "stan": h2h_data, "zrodlo": h2h_url}
    wyn[k["kod"]] = kraj
json.dump(wyn, open(f"{B}/parsed.json", "w"), ensure_ascii=False, indent=0)
json.dump(kw, open(f"{B}/kluby_wiki.json", "w"), ensure_ascii=False)
json.dump(ranking(), open(f"{B}/ranking.json", "w"), ensure_ascii=False, indent=0)
ile = {kat: sum(1 for x in wyn.values() if kat in x["kat"]) for kat in ["A"] + list(KAT)[1:]}
ilez = {kat: sum(len(x["kat"][kat]["kadra"]) for x in wyn.values() if kat in x["kat"]) for kat in ile}
print("kraje", len(wyn), "artykuły", ile, "zawodnicy", ilez, "h2h", sum(1 for x in wyn.values() if "bilansZPolska" in x), "kity", len(kw))
