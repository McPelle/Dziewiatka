"""Parsowanie artykułów klubów (en.wikipedia): infobox (dane, stroje), kadra pierwszej drużyny, sztab."""
import json, os, re, sys
B = os.environ.get("KE_DANE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), ".dane")


def szablony_param(tx):
    """Podział treści szablonu na parametry (z uwzględnieniem zagnieżdżeń)."""
    czesci, gl, buf, i = [], 0, "", 0
    while i < len(tx):
        d = tx[i:i + 2]
        if d in ("{{", "[["):
            gl += 1; buf += d; i += 2; continue
        if d in ("}}", "]]"):
            gl -= 1; buf += d; i += 2; continue
        if tx[i] == "|" and gl == 0:
            czesci.append(buf); buf = ""; i += 1; continue
        buf += tx[i]; i += 1
    czesci.append(buf)
    par = {}
    for c in czesci[1:]:
        if "=" in c:
            k, v = c.split("=", 1)
            par[k.strip().lower()] = v.strip()
    return czesci[0].strip(), par


def znajdz_szablon(tx, nazwa_re, start=0):
    m = re.compile(r"\{\{\s*(" + nazwa_re + r")", re.I).search(tx, start)
    if not m:
        return None, -1
    i, gl = m.start(), 0
    while i < len(tx):
        if tx.startswith("{{", i):
            gl += 1; i += 2; continue
        if tx.startswith("}}", i):
            gl -= 1; i += 2
            if gl == 0:
                return tx[m.start() + 2:i - 2], i
            continue
        i += 1
    return None, -1


def czysc(s):
    if not s:
        return ""
    s = re.sub(r"<ref[^>]*/>", "", s)
    s = re.sub(r"<ref[^>]*>.*?</ref>", "", s, flags=re.S)
    s = re.sub(r"<!--.*?-->", "", s, flags=re.S)
    s = re.sub(r"<br\s*/?>", "; ", s)
    for _ in range(4):
        s = re.sub(r"\{\{\s*(?:nowrap|lang|small|nobold|transl|lang-[a-z]+)\s*\|(?:[a-z-]+\|)?([^{}|]*)(?:\|[^{}]*)?\}\}", r"\1", s, flags=re.I)
        s = re.sub(r"\{\{\s*(?:start date and age|start date|birth date and age|birth date)\s*\|(?:df=\w+\|)?(?:mf=\w+\|)?(\d{4})[^{}]*\}\}", r"\1", s, flags=re.I)
        s = re.sub(r"\{\{[^{}]*\}\}", "", s)
    s = re.sub(r"\[\[(?:File|Image|Plik):[^\]]*\]\]", "", s, flags=re.I)
    s = re.sub(r"\[\[[^\]|]*\|([^\]]*)\]\]", r"\1", s)
    s = re.sub(r"\[\[([^\]]*)\]\]", r"\1", s)
    s = re.sub(r"\[https?://\S+\s([^\]]*)\]", r"\1", s)
    s = re.sub(r"<[^>]+>", "", s)
    s = re.sub(r"'''?", "", s)
    s = s.replace("&nbsp;", " ")
    return re.sub(r"\s+", " ", s).strip(" ;,")


def link(s):
    m = re.search(r"\[\[([^\]|#]+)(?:\|([^\]]*))?\]\]", s or "")
    return (m.group(1).strip(), (m.group(2) or m.group(1)).strip()) if m else (None, czysc(s))


def sekcje(tx):
    """[(poziom, tytuł, start, koniec)]"""
    ms = list(re.finditer(r"^(={2,5})\s*(.*?)\s*\1\s*$", tx, re.M))
    out = []
    for i, m in enumerate(ms):
        out.append((len(m.group(1)), czysc(m.group(2)), m.end(), ms[i + 1].start() if i + 1 < len(ms) else len(tx)))
    return out


ZLE = re.compile(r"loan|reserve|youth|academy|under|u-?\d\d|women|ladies|retired|former|notable|b team|ii\b|second team|development|records|captain|history|staff|kit|personnel|management|statistics|appearances|scorers|transfers", re.I)
DOBRE = re.compile(r"squad|first.team|current|players|roster", re.I)


def kadra(tx):
    sek = sekcje(tx)
    gracze, wyp = [], []
    stos = {}
    for poz, tyt, a, b in sek:
        fr = tx[a:b]
        stos = {p: t for p, t in stos.items() if p < poz}
        stos[poz] = tyt
        przodkowie = [t for p, t in stos.items() if p < poz]
        if any(ZLE.search(t) and not DOBRE.search(t) or re.search(r"\bU-?\d\d\b|reserve|women|youth|academy|\bII\b|\bB\b", t, re.I) for t in przodkowie):
            continue
        if not re.search(r"\{\{\s*(?:fs player|football squad player)", fr, re.I):
            continue
        if re.search(r"loan", tyt, re.I) and not re.search(r"first", tyt, re.I):
            wyp += gr(fr)
        elif DOBRE.search(tyt) and not ZLE.search(tyt):
            gracze += gr(fr)
    if not gracze:  # pierwsza ciągła lista
        m = re.search(r"\{\{\s*fs start.*?\{\{\s*fs end\s*\}\}", tx, re.I | re.S)
        if m:
            gracze = gr(m.group(0))
    widz, out = set(), []
    for g in gracze:
        k = (g.get("nazwa"), g.get("nr"))
        if k not in widz:
            widz.add(k); out.append(g)
    return out, wyp


def gr(fr):
    out, i = [], 0
    while True:
        t, i = znajdz_szablon(fr, r"(?:fs player|football squad player)", i)  # „football squad player” — alias (Nottingham Forest)
        if t is None:
            break
        _, p = szablony_param(t)
        art, nazwa = link(p.get("name", ""))
        inne = czysc(p.get("other", ""))
        out.append({"nr": re.sub(r"\D", "", p.get("no", "")) or None, "nat": p.get("nat", "").strip().upper() or None,
                    "poz": p.get("pos", "").strip().upper() or None, "nazwa": nazwa, "art": art, "uwagi": inne or None})
    return out


def infobox(tx):
    t, _ = znajdz_szablon(tx, r"Infobox football club")
    if not t:
        return {}
    _, p = szablony_param(t)
    return p


ROLE = re.compile(r"(head coach|manager|assistant|coach|goalkeep|fitness|physio|analyst|doctor|director|scout|conditioning|sporting|technical|kit|team manager|trainer|rehab|masseur|nutrition|performance|psycholog)", re.I)


def sztab(tx):
    """Sztab szkoleniowy z tabel w sekcjach typu „Technical staff / Club staff / Coaching staff”."""
    out = []
    for poz, tyt, a, b in sekcje(tx):
        if not re.search(r"staff|personnel|coaching|technical|management", tyt, re.I) or re.search(r"former|history|list|women|youth|academy|board|kit", tyt, re.I):
            continue
        fr = tx[a:b]
        wiersze = re.split(r"\n\|-.*", fr)
        for w in wiersze:
            kom = [c for c in re.split(r"\n[|!]|\|\||!!", "\n" + w) if c.strip()]
            kom = [c for c in kom if not re.match(r"\s*(class|style|scope|colspan|rowspan|align)=", c)]
            kom = [re.sub(r"^\s*(?:style|scope|align|colspan|rowspan)=[^|]*\|", "", c) for c in kom]
            if len(kom) < 2:
                continue
            rola, kto = czysc(kom[0]), kom[1]
            if len(kom) >= 3 and not ROLE.search(rola) and ROLE.search(czysc(kom[1])):
                rola, kto = czysc(kom[1]), kom[2]
            art, nazwa = link(kto)
            nazwa = czysc(kto)
            if ROLE.search(rola) and nazwa and len(nazwa) < 60 and not ROLE.search(nazwa) and not re.search(r"\d{4}", nazwa):
                out.append({"rola": rola, "nazwa": nazwa, "art": art})
        if out:
            break
    return out


def wsp(t):
    """{{coord|40|27|11.0|N|3|41|18.1|W}} albo {{coord|40.45|-3.68}} → (lat, lon)."""
    m = re.search(r"\{\{\s*coord\s*\|([^}]*)\}\}", t or "", re.I)
    if not m:
        return None
    cz = [c.strip() for c in m.group(1).split("|") if "=" not in c]
    try:
        if len(cz) >= 2 and all(re.fullmatch(r"-?[\d.]+", c) for c in cz[:2]) and (len(cz) < 3 or not re.fullmatch(r"[NSEW]", cz[2])) and (len(cz) < 4 or not re.fullmatch(r"[NSEW]", cz[3] if len(cz) > 3 else "")):
            if len(cz) >= 3 and re.fullmatch(r"[\d.]+", cz[2]):
                pass
            else:
                return float(cz[0]), float(cz[1])
        lat = lon = None; buf = []
        for c in cz:
            if c in "NSEW" and c:
                v = sum(float(x) / 60 ** i for i, x in enumerate(buf))
                if c in "NS": lat = v if c == "N" else -v
                else: lon = v if c == "E" else -v
                buf = []
            elif re.fullmatch(r"-?[\d.]+", c):
                buf.append(c)
        return (round(lat, 5), round(lon, 5)) if lat is not None and lon is not None else None
    except ValueError:
        return None


KIT = ["pattern_la", "pattern_b", "pattern_ra", "pattern_sh", "pattern_so", "leftarm", "body", "rightarm", "shorts", "socks"]

if __name__ == "__main__":
    L = json.load(open(f"{B}/lista.json"))
    for k in L:
        tx = open(f"{B}/art/{k['qid']}.txt").read()
        ib = infobox(tx)
        k["ib"] = {x: czysc(ib.get(x, "")) for x in ("full_name", "nickname", "short_name", "founded", "ground", "stadium", "capacity", "chairman", "chairman_title",
                                                    "manager", "manager_title", "head_coach", "owner", "league", "website", "mgrtitle", "mgrname", "chrtitle", "chrname", "president")}
        k["coord"] = wsp(ib.get("coordinates", "") or ib.get("coords", ""))
        k["ib_link"] = {x: link(ib.get(x, ""))[0] for x in ("ground", "stadium", "manager", "head_coach", "mgrname", "chairman", "chrname")}
        k["kit"] = {}
        for n in "123":
            st = {p: re.sub(r"<!--.*?-->", "", ib.get(p + n, ""), flags=re.S).strip() for p in KIT}
            if any(st.values()):
                k["kit"][n] = st
        k["kadra"], k["wypozyczeni"] = kadra(tx)
        k["sztab"] = sztab(tx)
    json.dump(L, open(f"{B}/kluby_wiki.json", "w"), ensure_ascii=False, indent=1)
    import collections
    print("kadra", sum(len(k["kadra"]) for k in L), "bez kadry", [k["artykul"] for k in L if len(k["kadra"]) < 15])
    print("sztab", sum(1 for k in L if k["sztab"]), "strojów", collections.Counter(len(k["kit"]) for k in L))
    print("trener", sum(1 for k in L if k["ib"]["manager"] or k["ib"]["head_coach"] or k["ib"]["mgrname"]))
