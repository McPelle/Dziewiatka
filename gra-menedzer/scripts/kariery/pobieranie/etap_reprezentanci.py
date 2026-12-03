"""Etap reprezentantów Polski (90minut.pl/reprezentanci.php): wszyscy reprezentanci A — mecze, gole, data debiutu i
ostatniego meczu, id profilu 90minut. Rywal w debiucie: lista meczów reprezentacji z sezonu debiutu (rep_mecze.php).

  python3 scripts/kariery/pobieranie/etap_reprezentanci.py [--offline]

Wynik: scripts/kariery/.dane/reprezentanci.json  { id90: {nazwa, rok, m, g, debiut, ostatni, rywal} }
"""
import html, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import m90, siec  # noqa: E402

DANE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".dane")
LITERY = "A B C D E F G H I J K L M N O P R S T U W Z".split()


def data_iso(t: str):
    m = re.search(r"(\d{1,2}) (\w+) (\d{4})", t or "")
    if m and m.group(2) in m90.MIESIACE:
        return f"{int(m.group(3)):04d}-{m90.MIESIACE[m.group(2)]:02d}-{int(m.group(1)):02d}"
    return None


def sezon_daty(iso: str) -> int:
    r, mies = int(iso[:4]), int(iso[5:7])
    return r if mies >= 7 else r - 1


def mecze_sezonu(sezon: int) -> dict:
    """{data ISO: rywal} — mecze reprezentacji Polski A w sezonie (rep_mecze.php)."""
    ids = 77 + 2 * (sezon - 2010)
    if ids < 1:
        return {}
    h = m90.get(f"/rep_mecze.php?id_sezon={ids}")
    wyn = {}
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", h, re.S):
        t = m90.txt(row)
        m = re.match(r"(\d{4}-\d{2}-\d{2}) \d{1,2}:\d{2} (.*?) (\d+)-(\d+)\s*(.*)$", t)
        if not m or len(t) > 200 or "Polska" not in t:
            continue
        przed, po = m.group(2), m.group(5).strip()
        if po.startswith("Polska"):
            k = re.search(r"\s(?:LN|tow\.|el\.\S+|f\.\S+|bar\.\S*|[a-zA-ZŚ]+\.[A-ZŚ]\S*)\s(.+)$", przed)
            rywal = k.group(1).strip() if k else None
        else:
            rywal = re.sub(r"\s+(pd\.|k\.|dogr\.).*$", "", po).strip()
        if rywal:
            wyn.setdefault(m.group(1), rywal)
    return wyn


def main():
    wyn = {}
    for l in LITERY:
        h = m90.get(f"/reprezentanci.php?l={l}")
        for row in re.findall(r"<tr[^>]*>(.*?)</tr>", h, re.S):
            tds = [m90.txt(x) for x in re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)]
            idm = re.search(r"kariera\.php\?id=(\d+)", row)
            if not idm or len(tds) < 7:
                continue
            wyn[idm.group(1)] = {"id90": idm.group(1), "nazwa": tds[1], "rok": tds[2], "m": int(tds[3]) if tds[3].isdigit() else None,
                                 "g": int(tds[4]) if tds[4].isdigit() else None, "debiut": data_iso(tds[5]), "ostatni": data_iso(tds[6])}
        siec.log(f"[reprezentanci] {l}: {len(wyn)}")
    # rywal w debiucie — tylko dla debiutów od 2010/11 (zawodnicy obecni w grze)
    sez = sorted({sezon_daty(x["debiut"]) for x in wyn.values() if x.get("debiut") and x["debiut"] >= "2010-07-01"})
    rywale = {}
    for s in sez:
        rywale.update(mecze_sezonu(s))
    for x in wyn.values():
        if x.get("debiut") in rywale:
            x["rywal"] = rywale[x["debiut"]]
    json.dump(wyn, open(os.path.join(DANE, "reprezentanci.json"), "w", encoding="utf-8"), ensure_ascii=False)
    siec.log(f"[reprezentanci] {len(wyn)} reprezentantów, z rywalem w debiucie: {sum(1 for x in wyn.values() if x.get('rywal'))}; {siec.STAT}")


if __name__ == "__main__":
    main()
