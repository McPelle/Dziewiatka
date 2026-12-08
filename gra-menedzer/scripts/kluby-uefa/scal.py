"""Scala dane pośrednie pipeline'u scripts/kluby-europejskie: uczestnicy 2026/27 (KE_DANE) + kluby z bazy spoza 2026/27
(KX_DANE, wynik dodatkowe.py → pobierz_kluby → uefa_poprzedni → parsuj → wikidane → sezony… → kity_klas) do jednego katalogu
(KC_DANE), z którego buduj.py robi pliki gry. Pierwszeństwo mają dane uczestników 2026/27 (KE). Dla klubów spoza 2026/27:
  • uefaTylko = [] — zgłoszenia UEFA z poprzednich sezonów tylko wzbogacają zawodników OBECNEJ kadry z Wikipedii,
    nie dodają do kadry tych, którzy odeszli,
  • mapa_baza: QID → id z baza.ts (z dodatkowe.py, bez dopasowania po nazwie).
Użycie: KE_DANE=… KX_DANE=… KC_DANE=… python3 -I scal.py"""
import json, os, shutil
KE, KX, KC = os.environ["KE_DANE"], os.environ["KX_DANE"], os.environ["KC_DANE"]
os.makedirs(KC, exist_ok=True)
for d in ("cache", "art", "kitimg"):
    p = os.path.join(KC, d)
    if not os.path.exists(p):
        os.symlink(os.path.realpath(os.path.join(KE, d)), p)


def j(kat, n, dom):
    p = os.path.join(kat, n)
    return json.load(open(p)) if os.path.exists(p) else dom


def zapisz(n, d):
    json.dump(d, open(os.path.join(KC, n), "w"), ensure_ascii=False)


# listy klubów
for n in ("kluby_scal.json", "kluby_wiki.json", "lista.json"):
    a, b = j(KE, n, []), j(KX, n, [])
    qa = {k.get("qid") for k in a}
    for k in b:
        if n != "lista.json":
            k["uefaTylko"] = []
        if k.get("qid") not in qa:
            a.append(k)
    zapisz(n, a)
# zgłoszenia UEFA: 2026/27 ma pierwszeństwo
a = j(KE, "uefa_zawodnicy.json", []); ida = {z["id"] for z in a}
zapisz("uefa_zawodnicy.json", a + [z for z in j(KX, "uefa_zawodnicy.json", []) if z["id"] not in ida])
shutil.copy(os.path.join(KE, "uefa_druzyny.json"), os.path.join(KC, "uefa_druzyny.json"))
# słowniki płaskie
for n in ("tytuly_qid.json", "uefa_qid.json", "smaczki.json", "osm_euro.json", "kity_klas.json", "trenerzy_jezyki.json", "wzrost_wiki.json",
          "kariera_wiki.json", "sztab_jezyki.json", "kity_jezyki.json", "kity_sezon.json", "kity_sezon_jezyki.json", "sitelinki.json", "kit_url.json"):
    d = j(KX, n, {}); d.update(j(KE, n, {}))
    zapisz(n, d)
# słowniki zagnieżdżone
for n in ("wikidane.json", "dociagnij.json", "osm_adresy.json"):
    a, b = j(KE, n, {}), j(KX, n, {})
    for k, v in b.items():
        if isinstance(v, dict):
            x = dict(v); x.update(a.get(k, {})); a[k] = x
        elif k not in a:
            a[k] = v
    zapisz(n, a)
mb = j(KE, "mapa_baza.json", {})
for k in j(KX, "lista.json", []):
    if k.get("_bazaId") and k.get("qid") not in mb:
        mb[k["qid"]] = [k["_bazaId"], 1.0]
zapisz("mapa_baza.json", mb)
for n in ("osm_braki.json",):
    if os.path.exists(os.path.join(KE, n)):
        shutil.copy(os.path.join(KE, n), os.path.join(KC, n))
print("scalono:", len(j(KC, "kluby_scal.json", [])), "klubów")
