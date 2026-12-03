"""Smaczki klubów europejskich (publiczne API Wikipedii, z URL źródła przy każdym zbiorze):
- mecze z polskimi klubami w pucharach — tabele „Europejskie puchary” na pl.wikipedii (artykuł klubu albo osobny
  „<klub> w europejskich pucharach”), wiersze z {{flaga|POL}}: sezon, rozgrywki, runda, rywal, dom, wyjazd, dwumecz;
- największe sukcesy w Europie — sekcja „Sukcesy” (pl.wikipedia): trofea i finały rozgrywek UEFA/FIFA z latami;
- legendy — sekcje „Znani piłkarze” (pl) / „Notable players”, „Club legends”, „Hall of fame” (en): nazwiska z linkami;
- stadion — infoboks artykułu stadionu (en): przydomek, rekord frekwencji, otwarcie, architekt, nawierzchnia.
Wynik: smaczki.json {qid: {...}}. Uruchamiać przed buduj.py (dowolnie po parsuj.py)."""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wiki
from parsuj import czysc, link, sekcje, znajdz_szablon, szablony_param

B = os.environ.get("KE_DANE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), ".dane")
EURO = re.compile(r"Lig[aię] Mistrzów|Puchar(?:u|em)? Europy|Lig[aię] Europy|Puchar(?:u|em)? UEFA|Lig[aię] Konferencji|Zdobywców Pucharów|Superpuchar(?:u|em)? (?:Europy|UEFA)|"
                  r"Intertoto|Miast Targowych|Interkontynentaln|Klubow(?:e|ych) [Mm]istrzostw|Puchar(?:u|em)? Mitropa|Pucharu? Latin", re.I)


def url(host, t):
    return f"https://{host}/wiki/" + t.replace(" ", "_")


def wynik(s):
    s = czysc(s).replace("-", "–").replace(":", "–")
    m = re.search(r"\d+\s*–\s*\d+(?:\s*\([^)]*\))?", s)
    return re.sub(r"\s+", "", m.group(0)).replace("(", " (") if m else (s[:20] or "")


def tabele_pl(tx):
    """Wiersze tabel wikitable z uwzględnieniem rowspan (sezon, rozgrywki rozciągnięte na kilka wierszy)."""
    out = []
    for m in re.finditer(r"\{\|.*?\n\|\}", tx, re.S):
        tb = m.group(0)
        naglowki = [czysc(re.sub(r"^[^|]*\|(?!\|)", "", h) if "style=" in h or "scope=" in h else h).lower()
                    for h in re.findall(r"^!\s*(.*)$", tb, re.M)]
        wiersze = re.split(r"\n\|-[^\n]*", tb)[1:]
        span = {}  # kolumna → [pozostało, wartość]
        for w in wiersze:
            kom = [c for c in re.split(r"\n\||\|\|", "\n" + w.split("\n|}")[0]) if c.strip() and not c.lstrip().startswith("!")]
            if not kom:
                continue
            wiersz, i = [], 0
            kom = list(kom)
            while kom or any(v[0] > 0 for c, v in span.items() if c >= len(wiersz)):
                c = len(wiersz)
                if c in span and span[c][0] > 0:
                    wiersz.append(span[c][1]); span[c][0] -= 1; continue
                if not kom:
                    break
                k = kom.pop(0)
                rs = re.match(r'\s*(?:[a-z]+="[^"]*"\s*)*rowspan="?(\d+)"?[^|]*\|(?!\|)(.*)', k, re.S)
                if rs:
                    val = rs.group(2); span[c] = [int(rs.group(1)) - 1, val]
                else:
                    val = re.sub(r'^\s*(?:style|align|class|bgcolor)="[^"]*"\s*\|(?!\|)', "", k)
                wiersz.append(val)
            out.append((naglowki, wiersz))
    return out


def mecze_z_polska(tx):
    wyn = []
    for nag, w in tabele_pl(tx):
        for i, c in enumerate(w):
            if re.search(r"\{\{\s*(?:flaga|flagicon|fb)\s*\|\s*(?:POL|Polska|Poland)\s*\}\}", c, re.I):
                rywal = link(re.sub(r"\{\{[^}]*\}\}", "", c))[1]
                rest = [czysc(x) for x in w]
                sezon = next((x for x in rest[:i] if re.search(r"\d{4}", x)), "")
                rozgr = next((x for x in rest[:i] if re.search(r"Puchar|Liga|Intertoto|Superpuchar|League|Cup|UEFA", x)), "")
                if not rozgr:  # nazwa rozgrywek tylko w linku sezonu, np. [[Liga Mistrzów UEFA (2016/2017)|2016/17]]
                    for x in w[:i]:
                        mm = re.search(r"\[\[([^\]|]*?(?:Puchar|Liga|Intertoto|Superpuchar|League|Cup)[^\]|]*?)\s*(?:\(\d{4}[^)]*\)|\d{4}[–/-]\d{2,4})?\s*(?:\||\]\])", x)
                        if mm:
                            rozgr = re.sub(r"\s+UEFA$|\s+w piłce nożnej$", "", mm.group(1).strip()); break
                runda = rest[i - 1] if i >= 1 and len(rest[i - 1]) <= 12 and rest[i - 1] not in (sezon, rozgr) else ""
                wyn_k = [wynik(x) for x in w[i + 1:i + 4]]
                naglowki = nag[i + 1:i + 4] if len(nag) >= i + 4 else []
                if not rywal or not any(re.search(r"\d–\d", x) for x in wyn_k):
                    continue
                # kolejność kolumn musi być pewna (dom, wyjazd, dwumecz) — inaczej wiersz pomijamy, zamiast zgadywać
                if not naglowki or not re.match(r"dom|home|h$|u siebie", naglowki[0]):
                    continue
                wyn.append({"sezon": re.sub(r"\s+", "", sezon)[:9], "rozgrywki": rozgr[:60], "runda": runda, "rywal": rywal,
                            "wyniki": wyn_k, "kolumny": naglowki})
    # bez duplikatów (ten sam mecz w artykule i w osobnym artykule)
    widz, out = set(), []
    for x in wyn:
        k = (x["sezon"], x["rywal"], tuple(x["wyniki"]))
        if k not in widz:
            widz.add(k); out.append(x)
    return out


KODY = {"LM": "Puchar Europy / Liga Mistrzów", "LE": "Puchar UEFA / Liga Europy", "LK": "Liga Konferencji Europy", "PZ": "Puchar Zdobywców Pucharów",
        "SP": "Superpuchar Europy", "PI": "Puchar Interkontynentalny", "PS": "Klubowe mistrzostwa świata", "IT": "Puchar Intertoto",
        "PM": "Puchar Miast Targowych"}


def sukcesy_pl(tx):
    """Trofea i finały europejskie/światowe: szablon {{Trofea międzynarodowe}} albo lista w sekcji Sukcesy."""
    out = []
    t, _ = znajdz_szablon(tx, r"Trofea międzynarodowe")
    if t:
        _, p = szablony_param(t)
        for kod, nazwa in KODY.items():
            for rodz, opis in (("zdobywca", "zwycięstwo"), ("finalista", "finał"), ("inne", None)):
                lata = czysc(p.get(f"{kod.lower()}{rodz}", "")) or czysc(p.get(f"{kod}{rodz}".lower(), ""))
                if not re.search(r"\d{4}", lata):
                    continue
                if rodz == "inne":
                    opis = czysc(p.get(f"{kod}innepoz".lower(), "")) or "inne"
                n = len(re.findall(r"\d{4}", lata))
                out.append(f"{nazwa} — {opis} ({n}): {lata}"[:200])
        stan = czysc(p.get("stan", ""))
        if out and stan:
            out.append(f"(stan na {stan} wg źródła)")
    for poz, tyt, a, b in sekcje(tx):
        if not re.search(r"Sukces|Trofea|Osiągnięcia", tyt, re.I):
            continue
        rozgr = None
        for ln in tx[a:b].split("\n"):
            m = re.match(r"^(\*+|;)\s*(.*)$", ln)
            if not m:
                continue
            gl, t = len(m.group(1)), czysc(m.group(2))
            if gl == 1 or m.group(1) == ";":
                rozgr = t if EURO.search(t) else None
                if rozgr and re.search(r"\d{4}", t):
                    out.append(t[:160]); rozgr = None
            elif rozgr and re.search(r"\d{4}", t):
                out.append(f"{rozgr.rstrip(':')} — {t}"[:200])
    return list(dict.fromkeys(out))[:12]


def legendy(tx, wzorzec):
    out = []
    for poz, tyt, a, b in sekcje(tx):
        if not re.search(wzorzec, tyt, re.I) or re.search(r"women|kobiet|youth|młodzie|coach|trener|manager|president|prezes|chairman", tyt, re.I):
            continue
        fr = tx[a:b]
        for m in re.finditer(r"\[\[([^\]|#:]+)(?:\|([^\]]*))?\]\]", fr):
            cel, tekst = m.group(1).strip(), (m.group(2) or m.group(1)).strip()
            if re.search(r"\d|national|reprezentac|piłka|football|F\.C\.|FC\b|club|klub|List of|Lista|Hall of", cel, re.I) or len(tekst.split()) > 4:
                continue
            out.append(czysc(tekst))
        if out:
            break
    return list(dict.fromkeys(o for o in out if o))[:16]


def stadion_en(tx):
    t, _ = znajdz_szablon(tx, r"Infobox (?:stadium|venue|sports venue)")
    if not t:
        return {}
    _, p = szablony_param(t)
    o = {}
    for kl, nazwy in (("przydomek", ("nickname",)), ("rekordFrekwencji", ("record_attendance", "attendance_record")),
                      ("otwarcie", ("opened",)), ("architekt", ("architect",)), ("nawierzchnia", ("surface",)), ("dawneNazwy", ("former_names",))):
        for n in nazwy:
            v = czysc(re.sub(r"\{\{\s*(?:formatnum:|nowrap\|)\s*([^{}|]*)[^{}]*\}\}", r"\1", p.get(n, ""), flags=re.I))
            if v:
                o[kl] = v[:160]; break
    return o


if __name__ == "__main__":
    L = json.load(open(f"{B}/kluby_wiki.json"))
    L = [k for k in L if k["kraj3"] != "POL"]
    sl = json.load(open(f"{B}/sitelinki.json")) if os.path.exists(f"{B}/sitelinki.json") else {}
    brak = [k["qid"] for k in L if k["qid"] not in sl]
    for i in range(0, len(brak), 50):
        d = wiki.api({"action": "wbgetentities", "ids": "|".join(brak[i:i + 50]), "props": "sitelinks"}, "www.wikidata.org")
        for q, e in d["entities"].items():
            sl[q] = {s[:-4]: v["title"] for s, v in e.get("sitelinks", {}).items() if s.endswith("wiki")}
    json.dump(sl, open(f"{B}/sitelinki.json", "w"), ensure_ascii=False)
    WYN = {k["qid"]: {} for k in L}
    # pl.wikipedia: artykuł klubu + osobny artykuł o pucharach
    pl = {sl[k["qid"]]["pl"]: k["qid"] for k in L if "pl" in sl.get(k["qid"], {})}
    art = wiki.wikitekst(list(pl), host="pl.wikipedia.org")
    osobne = {}
    for t, (cel, tx, _) in art.items():
        q = pl[t]
        m = re.search(r"\{\{\s*(?:osobny artykuł|Zobacz też|Główny artykuł)\s*\|\s*([^}|]*w (?:europejskich pucharach|pucharach europejskich|rozgrywkach międzynarodowych|rozgrywkach europejskich)[^}|]*)", tx, re.I)
        osobne[(m.group(1).strip() if m else f"{cel} w europejskich pucharach")] = q
        s = sukcesy_pl(tx)
        if s:
            WYN[q]["sukcesyEuropa"] = s; WYN[q]["zrSukcesy"] = url("pl.wikipedia.org", cel)
        lg = legendy(tx, r"Znani|Znan[ie] piłkarze|Legend|Galeria sław")
        if lg:
            WYN[q]["legendy"] = lg; WYN[q]["zrLegendy"] = url("pl.wikipedia.org", cel)
        mz = mecze_z_polska(tx)
        if mz:
            WYN[q]["meczeZPolska"] = mz; WYN[q]["zrMecze"] = [url("pl.wikipedia.org", cel)]
    art2 = wiki.wikitekst(list(osobne), host="pl.wikipedia.org")
    for t, (cel, tx, _) in art2.items():
        q = osobne[t]
        mz = mecze_z_polska(tx)
        if mz:
            stare = WYN[q].get("meczeZPolska", [])
            klucze = {(x["sezon"], x["rywal"]) for x in mz}
            WYN[q]["meczeZPolska"] = mz + [x for x in stare if (x["sezon"], x["rywal"]) not in klucze]
            WYN[q]["zrMecze"] = [url("pl.wikipedia.org", cel)] + WYN[q].get("zrMecze", [])
    # en.wikipedia: legendy (gdy pl nie ma), stadion
    for k in L:
        q = k["qid"]
        p = f"{B}/art/{q}.txt"
        if not os.path.exists(p):
            continue
        tx = open(p).read()
        for wz in (r"notable|legend|hall of fame|famous|greatest|former players|past players", r"player records|appearance|goalscor|top scorers", r"player of the (?:year|season|century)"):
            if "legendy" in WYN[q]:
                break
            lg = legendy(tx, wz)
            if lg:
                WYN[q]["legendy"] = lg; WYN[q]["zrLegendy"] = url("en.wikipedia.org", k.get("tytul") or k["artykul"])
        if not WYN[q].get("meczeZPolska"):
            mz = mecze_z_polska(tx)
            if mz:
                WYN[q]["meczeZPolska"] = mz; WYN[q]["zrMecze"] = [url("en.wikipedia.org", k.get("tytul") or k["artykul"])]
    st = {}
    for k in L:
        t = k["ib_link"].get("ground") or k["ib_link"].get("stadium")
        if t:
            st.setdefault(t, []).append(k["qid"])
    sa = wiki.wikitekst(list(st))
    for t, (cel, tx, _) in sa.items():
        o = stadion_en(tx)
        if o:
            for q in st[t]:
                WYN[q]["stadion"] = dict(o, zr=url("en.wikipedia.org", cel))
    json.dump(WYN, open(f"{B}/smaczki.json", "w"), ensure_ascii=False, indent=1)
    print("klubów z meczami z polskimi:", sum(1 for v in WYN.values() if v.get("meczeZPolska")), "meczów/dwumeczów:", sum(len(v.get("meczeZPolska", [])) for v in WYN.values()))
    print("sukcesy w Europie:", sum(1 for v in WYN.values() if v.get("sukcesyEuropa")), "legendy:", sum(1 for v in WYN.values() if v.get("legendy")),
          "stadion (infoboks):", sum(1 for v in WYN.values() if v.get("stadion")), "rekord frekwencji:", sum(1 for v in WYN.values() if v.get("stadion", {}).get("rekordFrekwencji")),
          "przydomek stadionu:", sum(1 for v in WYN.values() if v.get("stadion", {}).get("przydomek")))
