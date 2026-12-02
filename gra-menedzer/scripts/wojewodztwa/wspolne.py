"""Wspólne narzędzia generatora województw: ścieżki, grzeczne pobieranie z pamięcią podręczną, normalizacja nazw.

Zasady źródeł (patrz README.md): tylko publiczne strony bez logowania, uczciwy User-Agent (bez podszywania się pod
przeglądarkę), opóźnienia między zapytaniami do tego samego serwera, wszystko w pamięci podręcznej (wznawianie).
"""
import gzip, hashlib, json, os, re, sys, time, unicodedata, urllib.error, urllib.parse, urllib.request

KATALOG = os.path.dirname(os.path.abspath(__file__))                    # scripts/wojewodztwa
GRA = os.path.dirname(os.path.dirname(KATALOG))                         # gra-menedzer
DANE = os.path.join(KATALOG, "dane")
KONFIG = os.path.join(KATALOG, "konfig")
UA = "DziewiatkaGeneratorWojewodztw/1.0 (generator danych gry hobbystycznej; zapytania z opoznieniem i pamiecia podreczna)"

# Minimalny odstęp między zapytaniami do jednego hosta (sekundy).
ODSTEP = {"regiowyniki.pl": 1.2, "static.regiowyniki.pl": 0.6, "pl.wikipedia.org": 2.5, "nominatim.openstreetmap.org": 1.1, "photon.komoot.io": 1.0, "futbolowo.pl": 0.9, "www.europlan-online.de": 1.3, "static.futbolowo.pl": 0.6}
_ostatnio: dict = {}


def katalog_woj(woj: str) -> str:
    d = os.path.join(DANE, woj)
    os.makedirs(os.path.join(d, "cache"), exist_ok=True)
    return d


def wczytaj_json(sciezka, domyslnie=None):
    try:
        with open(sciezka, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return domyslnie


def zapisz_json(sciezka, dane):
    tmp = sciezka + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(dane, f, ensure_ascii=False, indent=1, sort_keys=False)
    os.replace(tmp, sciezka)


def log(*a):
    print(*a, flush=True)


def _czekaj(host):
    if host.endswith(".futbolowo.pl"):
        host = "futbolowo.pl"  # jedna kolejka dla wszystkich stron klubów
    odstep = ODSTEP.get(host, 1.5)
    t = _ostatnio.get(host, 0)
    dt = time.time() - t
    if dt < odstep:
        time.sleep(odstep - dt)
    _ostatnio[host] = time.time()


def pobierz(url: str, cache_dir: str, binarny=False, odswiez=False, proby=4, dane_post=None, timeout=45):
    """Pobiera URL (GET; POST gdy dane_post) z pamięcią podręczną (gzip). Zwraca str/bytes albo None (404/blokada).
    Błędy blokady (403/429) NIE są obchodzone — po kilku próbach z rosnącą przerwą zwracamy None i notujemy."""
    klucz = hashlib.sha1((url + (json.dumps(dane_post, sort_keys=True) if dane_post else "")).encode()).hexdigest()
    plik = os.path.join(cache_dir, klucz + (".bin.gz" if binarny else ".html.gz"))
    brak = plik + ".brak"
    if not odswiez:
        if os.path.exists(plik):
            with gzip.open(plik, "rb") as f:
                b = f.read()
            return b if binarny else b.decode("utf-8", "replace")
        if os.path.exists(brak):
            return None
    host = urllib.parse.urlparse(url).netloc
    body = urllib.parse.urlencode(dane_post).encode() if dane_post else None
    for proba in range(proby):
        _czekaj(host)
        try:
            req = urllib.request.Request(url, data=body, headers={"User-Agent": UA, "Accept-Language": "pl"})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                b = r.read()
            os.makedirs(cache_dir, exist_ok=True)
            with gzip.open(plik, "wb") as f:
                f.write(b)
            return b if binarny else b.decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            if e.code == 404:
                open(brak, "w").write("404")
                return None
            if e.code in (429, 503, 502, 500, 504, 629):
                time.sleep(10 * (proba + 1))
                continue
            log(f"  ! {e.code} {url} — pomijam (bez obchodzenia blokad)")
            open(brak, "w").write(str(e.code))
            return None
        except Exception as e:  # sieć
            log(f"  ! błąd sieci {url}: {e}")
            if proby == 1:
                if "Name or service not known" in str(e):
                    open(brak, "w").write("dns")
                return None
            time.sleep(5 * (proba + 1))
    return None


def bez_ogonkow(s: str) -> str:
    s = s.replace("ł", "l").replace("Ł", "L")
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", bez_ogonkow(s).lower()).strip("-")


def norm(s: str) -> str:
    """Klucz porównań nazw (bez ogonków, wielkości liter, interpunkcji)."""
    return re.sub(r"[^a-z0-9]+", " ", bez_ogonkow(s).lower()).strip()


def html_tekst(fragment: str) -> str:
    import html as _h
    s = re.sub(r"<script.*?</script>|<style.*?</style>", "", fragment, flags=re.S)
    s = re.sub(r"<br\s*/?>", "\n", s)
    s = re.sub(r"<[^>]+>", "\n", s)
    s = _h.unescape(s)
    return re.sub(r"\n\s*\n+", "\n", s)


def konfig(woj: str) -> dict:
    p = os.path.join(KONFIG, woj + ".json")
    k = wczytaj_json(p)
    if not k:
        sys.exit(f"Brak konfiguracji {p} — skopiuj konfig/_wzor.json i uzupełnij (patrz README.md).")
    return k
