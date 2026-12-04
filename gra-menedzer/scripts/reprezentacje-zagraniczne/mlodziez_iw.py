"""Kadry młodzieżowe z innych wersji językowych Wikipedii (publiczne API, uczciwy User-Agent, pamięć podręczna, odstęp — wiki.py).
Artykuły kadr U-21 … U-15 (QID z parsed.json → sitelinki Wikidanych) w językach pisanych alfabetem łacińskim (de, es, fr, it, nl, pl,
pt, cs, sk, hr, sr-latn/sh, bs, sl, hu, ro, tr, da, sv, no, fi, et, lv, lt, is, sq, ca …). Parser ogólny: wiersz tabeli / szablonu
z osobą (link) i datą urodzenia (szablony dat różnych wersji językowych, zapis dd.mm.rrrr, rrrr-mm-dd, „12 stycznia 2010” itd.).
Bierzemy WYŁĄCZNIE zawodników z datą, której rocznik mieści się w kategorii w sezonie 2026/27 — reszta (stare listy) odpada.
Wynik: .dane/mlodziez_iw.json {kod: {kat: [[poz, imię, nazwisko, data, klub, źródło]]}} — wejście buduj.py (mlodziez.oczysc)."""
import json, os, re, sys, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import B, wiki
import mlodziez
import unicodedata
P = json.load(open(f"{B}/parsed.json"))
bez = lambda x: "".join(c for c in unicodedata.normalize("NFD", x) if unicodedata.category(c) != "Mn").lower().strip()
# nazwy, które nie są zawodnikami: kluby z danych (UEFA, Wikipedia) — chroni przed klubem wziętym za osobę
ZLE = set()
for _z in json.load(open(f"{B}/uefa_druzyny.json")).values():
    ZLE.add(bez(_z.get("internationalName") or ""))
for _k in P.values():
    for _d in _k["kat"].values():
        for _z in _d.get("kadra", []):
            if _z.get("klub"):
                ZLE.add(bez(_z["klub"]))
wiki.ODSTEP = 1.0
JEZ = ["de", "es", "fr", "it", "nl", "pl", "pt", "cs", "sk", "hr", "sh", "bs", "sl", "hu", "ro", "tr", "da", "sv", "no", "nn", "fi", "et", "lv", "lt",
       "is", "sq", "ca", "gl", "eu", "lb", "ga", "cy", "mt", "id", "ms", "sw", "af", "az", "uz", "tk"]
MIES = {}
for i, ms in enumerate([
        "jan januar january janvier enero gennaio januari janeiro leden január ianuarie ocak tammikuu jaanuar janvāris sausio stycznia styczeń siječnja januára januarja janar gener urtarrila",
        "feb februar february février febrero febbraio februari fevereiro únor február februarie şubat subat helmikuu veebruar februāris vasario lutego luty veljače februára februarja shkurt febrer otsaila",
        "mär mar märz march mars marzo maart março březen marec március martie mart maaliskuu märts marts kovo marca marzec ožujka marca marec mars març martxoa",
        "apr april avril abril aprile april abril duben apríl április aprilie nisan huhtikuu aprill aprīlis balandžio kwietnia kwiecień travnja apríla aprila prill abril apirila",
        "mai may mai mayo maggio mei maio květen máj május mai mayıs mayis toukokuu mai maijs gegužės maja maj svibnja mája maja maj maig maiatza",
        "jun juni june juin junio giugno juni junho červen jún június iunie haziran kesäkuu juuni jūnijs birželio czerwca czerwiec lipnja júna junija qershor juny ekaina",
        "jul juli july juillet julio luglio juli julho červenec júl július iulie temmuz heinäkuu juuli jūlijs liepos lipca lipiec srpnja júla julija korrik juliol uztaila",
        "aug august august août agosto agosto augustus agosto srpen august augusztus august ağustos agustos elokuu august augusts rugpjūčio sierpnia sierpień kolovoza augusta avgusta gusht agost abuztua",
        "sep sept september septembre septiembre settembre september setembro září september szeptember septembrie eylül syyskuu september septembris rugsėjo września wrzesień rujna septembra septembra shtator setembre iraila",
        "okt oct oktober october octobre octubre ottobre oktober outubro říjen október október octombrie ekim lokakuu oktoober oktobris spalio października październik listopada októbra oktobra tetor octubre urria",
        "nov november novembre noviembre novembre november novembro listopad november november noiembrie kasım kasim marraskuu november novembris lapkričio listopada listopad studenoga novembra novembra nëntor novembre azaroa",
        "dez dec dezember december décembre diciembre dicembre december dezembro prosinec december december decembrie aralık aralik joulukuu detsember decembris gruodžio grudnia grudzień prosinca decembra decembra dhjetor desembre abendua"]):
    for m in ms.split():
        MIES.setdefault(m.rstrip("."), i + 1)
# „listopada” jest i chorwackim „studenoga”… — polskie formy dopisane w kolejności miesięcy powyżej (listopad = 11)
MIES["listopada"] = 11; MIES["listopad"] = 11


SZABLON_UR = re.compile(r"\{\{\s*(?:birth[ _]date(?: and age)?2?|bda|dob|geburtsdatum|geburtstag|date de naissance-?|âge|age|fecha de nacimiento|edad|data nascita|età|dni|data de nascimento|idade|geboortedatum|leeftijd|datum narození|věk|data urodzenia|wiek|datum rođenja|starost|születési dátum|életkor|vârsta|data nașterii|doğum tarihi ve yaşı|doğum tarihi|yaş|syntymäaika|ikä|födelsedatum och ålder|fødselsdato|alder)\s*\|[^{}]*\}\}", re.I)


def daty(t):
    """Daty urodzenia WYŁĄCZNIE z szablonów daty urodzenia/wieku (różne wersje językowe) → [(rrrr, mm, dd, pozycja w tekście)].
    Zwykłe daty w tekście (debiut, mecz, nominacja trenera) pomijamy — dawały fałszywe trafienia."""
    out = []
    for m in SZABLON_UR.finditer(t):
        nums = [int(x) for x in re.findall(r"(?<![\d.])(\d{1,4})(?![\d.])", m.group(0))]
        y = [n for n in nums if 1980 <= n <= 2016]
        if not y:
            continue
        i = nums.index(y[0]); r = nums[i + 1:i + 3]; l = nums[max(0, i - 2):i]
        if len(r) == 2 and 1 <= r[0] <= 12 and 1 <= r[1] <= 31:
            out.append((y[0], r[0], r[1], m.start()))
        elif len(l) == 2 and 1 <= l[1] <= 12 and 1 <= l[0] <= 31:
            out.append((y[0], l[1], l[0], m.start()))
        else:   # „12|janvier|2010”
            mm = re.search(r"\|\s*(\d{1,2})\s*\|\s*([^|{}\d]+?)\s*\|\s*(\d{4})", m.group(0))
            if mm and mm.group(2).lower().rstrip(".") in MIES:
                out.append((int(mm.group(3)), MIES[mm.group(2).lower().rstrip(".")], int(mm.group(1)), m.start()))
    return [d for d in out if 1 <= d[1] <= 12 and 1 <= d[2] <= 31]


KLUBOWE = re.compile(r"\b(FC|FK|NK|SK|SC|AC|AS|CF|CD|SV|VfB|VfL|TSG|KV|KRC|RC|SL|SS|US|BK|IF|IK|AIK|GIF|Club|Klub|Clube|United|City|Athletic|Sporting|Real|Dynamo|Dinamo|Spartak|Lokomotiv|Olympi|Union|Borussia|Bayer|Eintracht|Werder|Hertha|Akademie|Academy|Akademija|Akademia|Calcio|Fútbol|Futebol|Football|Fußball|Voetbal|Stade|Olympique|Racing|Rapid|Austria|Sturm|Red Bull|Salzburg|Ajax|PSV|Feyenoord|Benfica|Porto|Juventus|Inter|Milan|Roma|Lazio|Napoli|Barcelona|Madrid|Sevilla|Valencia|Villarreal|Bilbao|Celtic|Rangers|Partizan|Zvezda|Hajduk|Zagreb|Sarajevo|Željezni|Borac|Zrinjski|Defiance|Galaxy|Rovers|Wanderers|Town|County|Albion|Hotspur|Orient|Juniors|Reserves|Sounders|Timbers|Earthquakes|Revolution|Fire|Crew|Whitecaps|Impact|Toronto|Unión|Deportivo|Atlético|Universidad|Nacional|Independiente|Estudiantes|Olimpia|Cerro|Liga|Esporte|Grêmio|Santos|Palmeiras|Flamengo|Corinthians|Vasco)\b")


def osoba(link):
    """[[Cel|Tekst]] → nazwa osoby (gdy wygląda na imię i nazwisko), inaczej None."""
    cel, _, tekst = link.partition("|")
    n = re.sub(r"\s*\(.*?\)", "", tekst or cel).strip()
    if not re.fullmatch(r"[A-ZÀ-ÞĀ-ž][\w'’.\-]+(?:\s+[\w'’.\-]+){1,3}", n) or KLUBOWE.search(n) or re.search(r"\d", n):
        return None
    if re.search(r":|national|Nationalmannschaft|selección|équipe|nazionale|reprezentac|landshold|landslag|válogatott|reprezentacija|Mannschaft", cel, re.I):
        return None
    return n


POZ = [(r"\b(GK|TW|POR|BR|G|Torwart|Tor|Gardien|Portero|Portiere|Doelman|Bramkarz|Golman|Vratar|Brankár|Kapus|Portar|Kaleci|Målvakt|Maalivahti)\b", "BR"),
       (r"\b(DF|DEF|AB|D|Abwehr|Verteidiger|Défenseur|Defensa|Difensore|Verdediger|Obrońca|Obrana|Branič|Hátvéd|Fundaș|Defans|Försvarare|Puolustaja|Obrambeni|Branitelj)\b", "OBR"),
       (r"\b(MF|MED|MIL|C|M|Mittelfeld|Milieu|Centrocampista|Medio|Middenvelder|Pomocnik|Záložník|Középpályás|Mijlocaș|Orta saha|Mittfältare|Keskikenttä|Vezni)\b", "POM"),
       (r"\b(FW|DEL|ST|A|ATT|Sturm|Stürmer|Attaquant|Delantero|Attaccante|Aanvaller|Napastnik|Útočník|Csatár|Atacant|Forvet|Anfallare|Hyökkääjä|Napadač)\b", "NAP")]


def wiersze(tx):
    """Kawałki wikitekstu odpowiadające jednemu zawodnikowi: wiersze tabel (|-), szablony graczy, linie list."""
    tx = re.sub(r"<ref[^>]*/>|<ref[^>]*>.*?</ref>", "", tx, flags=re.S)
    kaw = re.split(r"\n\|-|\n\{\{\s*(?=[^{}]*(?:player|spieler|joueur|jugador|giocatore|speler|zawodnik|igrač|jogador))|\n\*", tx, flags=re.I)
    return kaw


def parsuj(tx, kat):
    L = mlodziez.najstarszy(kat)
    out, widz = [], set()
    for k in wiersze(tx):
        if len(k) > 1500:
            continue
        ds = [d for d in daty(k) if L <= d[0] <= L + (3 if kat == "U21" else 2)]
        if not ds:
            continue
        poz_d = ds[0][3]
        linki = re.findall(r"\[\[([^\[\]]+)\]\]", k)
        przed = [m.group(1) for m in re.finditer(r"\[\[([^\[\]]+)\]\]", k[:poz_d])]
        naz = next((o for o in (osoba(l) for l in reversed(przed)) if o), None)
        if not naz:   # nazwisko bez linku: pole szablonu name=/nombre=/nom=
            m = re.search(r"\|\s*(?:name|nombre|nom|nome|naam|imię|ime|név|isim|namn|nimi)\s*=\s*([^|\n}]+)", k, re.I)
            naz = osoba(m.group(1).strip().strip("[]")) if m else None
        if not naz or naz in widz or bez(naz) in ZLE:
            continue
        widz.add(naz)
        poz = ""   # pozycja tylko z parametru szablonu albo osobnej komórki tabeli (nie z kodów flag, np. {{POR}})
        mp = re.search(r"\|\s*(?:pos|posición|posicion|position|posizione|posição|positie|pozycja|pozicija|poste)\s*=\s*([^|\n}]+)", k, re.I)
        kand = ([mp.group(1).strip()] if mp else []) + [c.strip() for c in re.split(r"\|\||\n[|!]", k) if len(c.strip()) <= 14]
        for c in kand:
            c = re.sub(r"\[\[[^\]]*\]\]|\{\{[^}]*\}\}|'+", "", c).strip()
            for wz, p in POZ:
                if re.fullmatch(wz, c, re.I):
                    poz = p; break
            if poz:
                break
        kl = [l.partition("|")[2] or l for l in linki if KLUBOWE.search(l) and not osoba(l)]
        klub = re.sub(r"\s*\(.*?\)", "", kl[0]).strip() if kl else ""
        y, m_, d, _ = ds[0]
        cz = naz.split()
        out.append([poz, " ".join(cz[:-1]), cz[-1], "%04d-%02d-%02d" % (y, m_, d), klub])
    return out


if __name__ == "__main__":
    q2 = {}
    for kod, k in P.items():
        for kat, d in k["kat"].items():
            if kat in ("U21", "U20", "U19", "U18", "U17", "U16", "U15") and d.get("qid"):
                q2[d["qid"]] = (kod, kat)
    qs = sorted(q2); sl = {}
    for i in range(0, len(qs), 50):
        d = wiki.pobierz("https://www.wikidata.org/w/api.php?" + urllib.parse.urlencode({"action": "wbgetentities", "ids": "|".join(qs[i:i + 50]), "props": "sitelinks", "format": "json"}))
        for q, e in (d or {}).get("entities", {}).items():
            sl[q] = {k[:-4]: v["title"] for k, v in e.get("sitelinks", {}).items() if k.endswith("wiki") and k[:-4] in JEZ}
    wyn, n = {}, 0
    for jez in JEZ:
        tyt = {t: q for q, v in sl.items() for j, t in v.items() if j == jez}
        if not tyt:
            continue
        try:
            w = wiki.wikitekst(list(tyt), host=f"{jez}.wikipedia.org")
        except Exception as e:   # wersja językowa niedostępna — pomijamy
            print(jez, "błąd", e); continue
        for t, (cel, tx, _) in w.items():
            kod, kat = q2[tyt[t]]
            for r in parsuj(tx, kat):
                r.append(f"https://{jez}.wikipedia.org/wiki/{urllib.parse.quote(cel.replace(' ', '_'))}")
                wyn.setdefault(kod, {}).setdefault(kat, []).append(r); n += 1
        print(jez, len(tyt), "artykułów, zawodników razem", n, flush=True)
        json.dump(wyn, open(f"{B}/mlodziez_iw.json", "w"), ensure_ascii=False)   # zapis po każdym języku (przerwanie nie gubi wyników)
    json.dump(wyn, open(f"{B}/mlodziez_iw.json", "w"), ensure_ascii=False)
    print("zapisano", n)
