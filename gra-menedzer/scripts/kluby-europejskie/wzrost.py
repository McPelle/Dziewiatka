"""Wzrost i waga zawodników, których nie podaje UEFA ani Wikidane: infoboksy artykułów (publiczne API Wikipedii).
en: {{Infobox football biography | height = {{height|m=1.88}}}}, it: {{Sportivo | Altezza = 188 | Peso = 80}},
es: {{Ficha de futbolista | altura = 1,88 m | peso = 80 kg}}, de: {{Infobox Fußballspieler | Größe = 188}}.
Wynik: wzrost_wiki.json {qid: {wzrost?, waga?, zr: [url…]}}. Uruchamiać po wikidane.py, przed buduj.py."""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wiki

B = os.environ.get("KE_DANE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), ".dane")
JEZ = ("en", "it", "es", "de")


def liczba(s):
    s = (s or "").replace(",", ".")
    m = re.search(r"\d+(?:\.\d+)?", s)
    return float(m.group(0)) if m else None


def cm(v):
    if v is None:
        return None
    if 1.4 < v < 2.2:
        v *= 100
    return int(round(v)) if 150 <= v <= 210 else None


def param(tx, nazwy):
    for n in nazwy:
        m = re.search(r"\|\s*%s\s*=\s*([^\n|]*(?:\{\{[^}]*\}\}[^\n|]*)?)" % n, tx, re.I)
        if m and m.group(1).strip():
            return re.sub(r"<!--.*?-->|<ref.*?(?:/>|</ref>)", "", m.group(1)).strip()
    return None


def z_en(tx):
    v = param(tx, ["height"])
    if not v:
        return None, None
    m = re.search(r"\{\{\s*(?:height|convert)\s*\|\s*(?:m\s*=\s*)?([\d.]+)\s*(?:\|\s*(m|cm))?", v, re.I)
    if m:
        x = float(m.group(1))
        return cm(x if (m.group(2) or "m") == "cm" or x > 3 else x), None
    m = re.search(r"\{\{\s*height\s*\|\s*ft\s*=\s*(\d+)\s*\|\s*in\s*=\s*([\d.]+)", v, re.I)
    if m:
        return cm((int(m.group(1)) * 12 + float(m.group(2))) * 2.54), None
    m = re.search(r"(\d\.\d{2})\s*m", v)
    return (cm(float(m.group(1))) if m else None), None


def z_it(tx):
    return cm(liczba(param(tx, ["Altezza"]))), liczba(param(tx, ["Peso"]))


def z_es(tx):
    return cm(liczba(param(tx, ["altura"]))), liczba(param(tx, ["peso"]))


def z_de(tx):
    return cm(liczba(param(tx, ["Größe", "Grösse"]))), None


PARS = {"en": z_en, "it": z_it, "es": z_es, "de": z_de}

if __name__ == "__main__":
    W = json.load(open(f"{B}/wikidane.json"))
    OS = W["osoby"]
    UZ = {z["id"]: z for z in json.load(open(f"{B}/uefa_zawodnicy.json"))}
    UQ = json.load(open(f"{B}/uefa_qid.json"))
    zu = {q: UZ.get(u, {}) for u, q in UQ.items() if q}
    TQ = json.load(open(f"{B}/tytuly_qid.json"))
    kadry = set(UQ.values())
    for k in json.load(open(f"{B}/kluby_wiki.json")):
        for g in k["kadra"]:
            t = g.get("art")
            if t and TQ.get(t[0].upper() + t[1:]):
                kadry.add(TQ[t[0].upper() + t[1:]])
    potrz = [q for q, o in OS.items() if q in kadry and not (o.get("wzrost") or zu.get(q, {}).get("height")) or not (o.get("waga") or zu.get(q, {}).get("weight"))]
    print("osób bez wzrostu lub wagi:", len(potrz), flush=True)
    sl = {}
    for i in range(0, len(potrz), 50):
        d = wiki.api({"action": "wbgetentities", "ids": "|".join(potrz[i:i + 50]), "props": "sitelinks"}, "www.wikidata.org")
        for q, e in d.get("entities", {}).items():
            sl[q] = {s[:-4]: v["title"] for s, v in e.get("sitelinks", {}).items() if s[:-4] in JEZ and s.endswith("wiki")}
    wyn = {}
    for j in JEZ:
        tyt = {}
        for q in potrz:
            o = wyn.get(q, {})
            if j in sl.get(q, {}) and (not o.get("wzrost") or not o.get("waga")) and (j != "de" or not o.get("wzrost")) and (j != "en" or True):
                tyt[sl[q][j]] = q
        w = wiki.wikitekst(list(tyt), host=f"{j}.wikipedia.org")
        n = 0
        for t, (cel, tx, _) in w.items():
            q = tyt[t]
            h, m = PARS[j](tx[:8000])
            o = wyn.setdefault(q, {"zr": []})
            uzyte = False
            if h and not o.get("wzrost"):
                o["wzrost"] = h; uzyte = True
            if m and 50 <= m <= 110 and not o.get("waga"):
                o["waga"] = int(round(m)); uzyte = True
            if uzyte:
                o["zr"].append(f"https://{j}.wikipedia.org/wiki/" + cel.replace(" ", "_")); n += 1
        print(j, "artykułów", len(tyt), "z danymi", n, flush=True)
        json.dump({q: o for q, o in wyn.items() if o.get("wzrost") or o.get("waga")}, open(f"{B}/wzrost_wiki.json", "w"), ensure_ascii=False)
    wyn = {q: o for q, o in wyn.items() if o.get("wzrost") or o.get("waga")}
    json.dump(wyn, open(f"{B}/wzrost_wiki.json", "w"), ensure_ascii=False)
    print("razem osób z nowym wzrostem/wagą:", len(wyn), "wzrost", sum(1 for o in wyn.values() if o.get("wzrost")), "waga", sum(1 for o in wyn.values() if o.get("waga")))
