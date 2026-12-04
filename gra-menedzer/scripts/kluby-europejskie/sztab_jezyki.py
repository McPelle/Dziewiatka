"""Sztab pierwszej drużyny dla klubów, których artykuł en.wikipedii go nie podaje — artykuły klubu w innych wersjach językowych
(język kraju klubu + de, it, es, fr, pt, nl, ru, uk, tr, pl, cs, hu, hr, sr…; tytuły z sitelinków Wikidanych: sitelinki.json).
Sekcje o tytule „Trainerstab / Staff tecnico / Cuerpo técnico / Encadrement / Тренерский штаб / Teknik kadro / Sztab…”, wiersze
tabel albo listy „rola: osoba”. Przyjmujemy TYLKO wiersze, których rola trafia w słownik ról (→ angielski odpowiednik, tłumaczony
dalej w grze przez rolaPl) i których osoba wygląda na imię i nazwisko (2–5 słów, bez cyfr) — reszta odpada (nic nie zgadujemy).
Wynik: sztab_jezyki.json {qid: {zr: url, sztab: [{rola, nazwa, art?}]}} → buduj.py (gdy en nie ma sztabu)."""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wiki
from parsuj import czysc, link, sekcje
from kity_jezyki import KRAJ

B = os.environ.get("KE_DANE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), ".dane")
JEZ = ["de", "it", "es", "fr", "pt", "nl", "ru", "uk", "tr", "pl", "cs", "hu", "hr", "sr", "ro", "el", "bg", "sv", "da", "no", "fi", "sl", "sk"]

SEKCJA = re.compile(r"trainerstab|betreuerstab|funktionsteam|staff|organigramma|cuerpo t[ée]cnico|equipo t[ée]cnico|encadrement|[ée]quipe technique|"
                    r"comiss[ãa]o t[ée]cnica|equipa t[ée]cnica|technische staf|begeleidingsstaf|тренерский штаб|тренерсько|тренерський штаб|"
                    r"teknik (?:kadro|heyet|ekip)|sztab|realizační tým|trenérský|szakmai stáb|edzői stáb|stručni stožer|стручни штаб|"
                    r"stru[čc]ni [sš]tab|колектив|personal tehnic|staff tehnic|τεχνικό επιτελείο|треньорски щаб|ledarstab|tränarstab|trænerstab|"
                    r"støtteapparat|trenerteam|valmennus|strokovni štab|realizačný tým|ledning", re.I)
ZLA = re.compile(r"frauen|femminil|femenin|f[ée]minin|women|jugend|giovanil|juvenil|youth|academy|akademi|u-?\d\d|reserv|ehemalig|storia|histor|former|"
                 r"präsid|vorstand|dirigen|board|consiglio|junta|direction|direkcja|zarząd", re.I)

ROLE = [  # (wzorzec roli w danym języku, rola po angielsku — słownik gry engine/klubyEuropejskieRealne.rolaPl)
    (r"torwart|portier|porter|gardien|guarda.?redes|goleiro|вратар|воротар|kaleci|keeper|bramkar|brankář|brankar|kapus|golman|вратар|målvakt|målmand|maalivah|vratar", "goalkeeper coach"),
    (r"co-?trainer|assisten|in seconda|vice ?allenatore|segundo entrenador|ayudante|adjoint|adjunto|auxiliar|помощник|помічник|асистент|ассистент|"
     r"yardımcı|asystent|drugi trener|pomocn|asisztens|segédedző|помошник|assisterande|assisterende|apuvalmentaja|pomočnik|second coach|секунд", "assistant coach"),
    (r"athleti|kondition|fitness|preparatore atletico|preparador f[ií]sico|pr[ée]parateur physique|физическ|фізичн|kondisyon|conditie|"
     r"przygotowania (?:fizycznego|motorycznego)|kondi[čc]n|erőnléti|kondicij|кондиционен|fystränare|fysisk tr|fyzick", "fitness coach"),
    (r"reha", "rehabilitation coach"),
    (r"physiother|fisioterap|kin[ée]sith[ée]rap|физиотерап|фізіотерап|fizyoterap|fysiother|fizjoterap|fyzioterap|gyógytorn|fizioterap|fysioterap", "physiotherapist"),
    (r"masseur|massaggiat|masajista|массажист|масажист|masör|masażysta|masér|masszőr|maser", "masseur"),
    (r"mannschaftsarzt|teamarzt|vereinsarzt|^arzt|medico|m[ée]dico|m[ée]decin|врач|лікар|doktor|clubarts|^arts|lekarz|lékař|orvos|liječnik|лекар|läkare|læge|^lege", "team doctor"),
    (r"video", "video analyst"),
    (r"analy|analis|аналит|аналіт|elemző", "analyst"),
    (r"sportdirektor|sportvorstand|direttore sportivo|director deportivo|directeur sportif|diretor (?:desportivo|de futebol|esportivo)|"
     r"спортивн(?:ый|ий) директор|sportif direktör|technisch directeur|dyrektor sportowy|sportovní ředitel|sportigazgató|sportski direktor|"
     r"спортен директор|sportchef|sportsdirektør|sportssjef|sportni direktor", "sporting director"),
    (r"teammanager|team.?manager|delegato|delegado|administrat|администратор|адміністратор|takım sorumlusu|kierownik drużyny|vedoucí týmu|"
     r"csapatvezető|menadžer tima|tim menad|lagledare|holdleder|lagleder", "team manager"),
    (r"zeugwart|magazzinier|utiller|kit ?man|kierownik (?:sprzętu|techniczny)|materiálník|szertáros|ekonom|materialforvalter|materialare", "kit manager"),
    (r"scout|osservator|ojeador|recruteur|скаут|skaut|megfigyel|izviđač", "scout"),
    (r"chef-?trainer|^trainer$|^allenatore$|^entrenador$|^entra[iî]neur$|^treinador$|главный тренер|головний тренер|teknik direkt[öo]r|"
     r"hoofdtrainer|^trener$|pierwszy trener|vezetőedző|hlavní trenér|glavni trener|главен треньор|huvudtränare|cheftræner|hovedtrener|"
     r"päävalmentaja|^antrenor$|antrenor principal|^тренер$|head coach|glavni trener|^manager$", "head coach"),
]
OSOBA = re.compile(r"^[A-ZÀ-ÞĀ-ſА-ЯЁЇІЄҐΑ-Ω][\w'’.\-]+(?: [\w'’.\-]+){1,4}$")


def rola_en(r):
    r = (r or "").strip().lower()
    for w, en in ROLE:
        if re.search(w, r):
            return en
    return None


def wiersze(fr):
    """Pary (rola, komórka osoby) z tabel (||, \n|) i list („* rola: osoba”, „; rola: osoba”)."""
    for w in re.split(r"\n\|-.*", fr):
        kom = [c for c in re.split(r"\n[|!]|\|\||!!", "\n" + w) if c.strip()]
        kom = [re.sub(r"^\s*(?:style|scope|align|colspan|rowspan|width|bgcolor|class)=[^|]*\|", "", c) for c in kom if not re.match(r"\s*\{\|", c)]
        if len(kom) >= 2:
            for i in range(len(kom) - 1):
                yield czysc(kom[i]), kom[i + 1]
                yield czysc(kom[i + 1]), kom[i]
    for m in re.finditer(r"^[*;:#]+\s*([^:\n–—-]{3,60}?)\s*[:–—-]\s*(.+)$", fr, re.M):
        yield czysc(m.group(1)), m.group(2)


def sztab_z(tx):
    for _, tyt, a, b in sekcje(tx):
        if not SEKCJA.search(tyt) or ZLA.search(tyt):
            continue
        out, widz = [], set()
        for r, kto in wiersze(tx[a:b]):
            en = rola_en(r)
            if not en:
                continue
            for cz in re.split(r"<br\s*/?>|;|\n", kto):
                art, _ = link(cz)
                nazwa = re.sub(r"\s*\(.*?\)", "", czysc(cz)).strip(" ,")
                if not nazwa or not OSOBA.match(nazwa) or rola_en(nazwa) or re.search(r"\d", nazwa) or (en, nazwa) in widz:
                    continue
                widz.add((en, nazwa)); out.append({"rola": en, "nazwa": nazwa, "art": art, "rolaZr": r[:60]})
        if len(out) >= 2:
            return out
    return []


if __name__ == "__main__":
    L = json.load(open(f"{B}/kluby_wiki.json"))
    SL = json.load(open(f"{B}/sitelinki.json"))
    bez = [k for k in L if not k["sztab"] and k["kraj3"] != "POL"]
    print("klubów bez sztabu w en:", len(bez), flush=True)
    wyn = json.load(open(f"{B}/sztab_jezyki.json")) if os.path.exists(f"{B}/sztab_jezyki.json") else {}
    for j in dict.fromkeys([None] + JEZ):
        po = {}
        for k in bez:
            jj = j or KRAJ.get(k["kraj3"])
            if k["qid"] in wyn or not jj:
                continue
            t = (SL.get(k["qid"]) or {}).get(jj)
            if t:
                po.setdefault(jj, {})[t] = k["qid"]
        for jj, tyt in po.items():
            w = wiki.wikitekst(list(tyt), host=f"{jj}.wikipedia.org")
            for t, (cel, tx, _) in w.items():
                q = tyt[t]
                if q in wyn:
                    continue
                s = sztab_z(tx)
                if s:
                    wyn[q] = {"zr": f"https://{jj}.wikipedia.org/wiki/" + cel.replace(" ", "_"), "sztab": s}
            print(jj, "artykułów", len(tyt), "ze sztabem (razem)", len(wyn), flush=True)
        json.dump(wyn, open(f"{B}/sztab_jezyki.json", "w"), ensure_ascii=False, indent=1)
    print("KONIEC: kluby ze sztabem z innych języków", len(wyn))
