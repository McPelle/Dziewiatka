"""Pobieranie z publicznych API Wikipedii / Wikidanych: pamięć podręczna, odstęp, Retry-After (bez obchodzenia limitów)."""
import hashlib, json, os, time, urllib.parse, urllib.request, urllib.error

UA = "DziewiatkaDataBot/1.0 (football data research; low rate)"
KAT = os.path.join(os.environ.get("KE_DANE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), ".dane"), "cache")
os.makedirs(KAT, exist_ok=True)
_ost = [0.0]
ODSTEP = 1.1


def pobierz(url, dane=None, json_=True, ttl=None):
    klucz = hashlib.sha1((url + (dane or "")).encode()).hexdigest()
    p = os.path.join(KAT, klucz)
    if os.path.exists(p):
        with open(p, "rb") as f:
            b = f.read()
        return json.loads(b) if json_ else b.decode("utf-8", "replace")
    for proba in range(40):
        czek = _ost[0] + ODSTEP - time.time()
        if czek > 0:
            time.sleep(czek)
        _ost[0] = time.time()
        req = urllib.request.Request(url, data=dane.encode() if dane else None, headers={"User-Agent": UA, "Accept-Encoding": "identity"})
        if dane:
            req.add_header("Content-Type", "application/x-www-form-urlencoded")
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                b = r.read()
            break
        except urllib.error.HTTPError as e:
            if e.code in (429, 503, 502, 504):
                ra = e.headers.get("Retry-After")
                t = int(ra) if ra and ra.isdigit() else 10 * (proba + 1)
                time.sleep(min(t + 1 + 5 * proba, 180))
                continue
            if e.code == 404:
                return None
            raise
        except Exception:
            time.sleep(5 * (proba + 1))
    else:
        raise RuntimeError("nie udało się: " + url)
    with open(p, "wb") as f:
        f.write(b)
    return json.loads(b) if json_ else b.decode("utf-8", "replace")


def api(params, host="en.wikipedia.org"):
    q = dict(params)
    q.setdefault("format", "json")
    q.setdefault("formatversion", "2")
    return pobierz("https://%s/w/api.php?%s" % (host, urllib.parse.urlencode(q)))


def wikitekst(tytuly, host="en.wikipedia.org"):
    """{tytuł_wejściowy: (tytuł_docelowy, wikitekst, qid)} — partie po 40 tytułów, z przekierowaniami."""
    wyn = {}
    tytuly = list(dict.fromkeys(tytuly))
    for i in range(0, len(tytuly), 40):
        cz = tytuly[i:i + 40]
        d = api({"action": "query", "prop": "revisions|pageprops", "rvprop": "content", "rvslots": "main", "ppprop": "wikibase_item",
                 "redirects": "1", "titles": "|".join(cz)}, host)
        mapa = {t: t for t in cz}
        for n in d["query"].get("normalized", []):
            for k, v in list(mapa.items()):
                if v == n["from"]:
                    mapa[k] = n["to"]
        for r in d["query"].get("redirects", []):
            for k, v in list(mapa.items()):
                if v == r["from"]:
                    mapa[k] = r["to"]
        strony = {s["title"]: s for s in d["query"]["pages"]}
        for k, v in mapa.items():
            s = strony.get(v)
            if not s or s.get("missing"):
                continue
            tx = s["revisions"][0]["slots"]["main"]["content"] if s.get("revisions") else ""
            wyn[k] = (v, tx, (s.get("pageprops") or {}).get("wikibase_item"))
    return wyn


def encje(qids, props="claims|labels|sitelinks", jezyki="pl|en"):
    wyn = {}
    qids = [q for q in dict.fromkeys(qids) if q]
    for i in range(0, len(qids), 50):
        cz = qids[i:i + 50]
        d = pobierz("https://www.wikidata.org/w/api.php?" + urllib.parse.urlencode(
            {"action": "wbgetentities", "ids": "|".join(cz), "props": props, "languages": jezyki, "format": "json", "sitefilter": "plwiki|enwiki"}))
        wyn.update(d.get("entities", {}))
    return wyn


def qidy(tytuly, host="en.wikipedia.org"):
    """{tytuł: qid} — przez pageprops (partie po 50, z przekierowaniami)."""
    wyn = {}
    tytuly = [t for t in dict.fromkeys(tytuly) if t]
    for i in range(0, len(tytuly), 50):
        cz = tytuly[i:i + 50]
        d = api({"action": "query", "prop": "pageprops", "ppprop": "wikibase_item", "redirects": "1", "titles": "|".join(cz)}, host)
        mapa = {t: t for t in cz}
        for key in ("normalized", "redirects"):
            for n in d["query"].get(key, []):
                for k, v in list(mapa.items()):
                    if v == n["from"]:
                        mapa[k] = n["to"]
        strony = {s["title"]: s for s in d["query"]["pages"]}
        for k, v in mapa.items():
            s = strony.get(v)
            if s and not s.get("missing"):
                q = (s.get("pageprops") or {}).get("wikibase_item")
                if q:
                    wyn[k] = q
    return wyn
