"""Stroje z infoboksów en.wikipedii: kolory części + nakładki wzorów (Commons: Kit_body*.png itd.) → wzór, barwy, kołnierz."""
import io, json, os, re, sys, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wiki
from PIL import Image
import numpy as np

B = os.environ.get("KE_DANE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), ".dane")
CZ = {"pattern_b": "Kit_body", "pattern_la": "Kit_left_arm"}  # wzór i rękawy; kolory spodenek/getr podaje infobox
KOL = {"pattern_b": "body", "pattern_la": "leftarm", "pattern_ra": "rightarm", "pattern_sh": "shorts", "pattern_so": "socks"}
L = json.load(open(f"{B}/kluby_wiki.json"))
pliki = set()
for k in L:
    for st in k["kit"].values():
        for p, pre in CZ.items():
            if st.get(p):
                pliki.add("File:%s%s.png" % (pre, st[p].replace(" ", "_")))
        # spodenki/getry tylko, gdy infobox nie podaje ich koloru
        for p, pre, kol in (("pattern_sh", "Kit_shorts", "shorts"), ("pattern_so", "Kit_socks", "socks")):
            if st.get(p) and not st.get(kol):
                pliki.add("File:%s%s.png" % (pre, st[p].replace(" ", "_")))
pliki = sorted(pliki)
import hashlib
url = {}
for t in pliki:
    f = t[5:].replace(" ", "_")
    h = hashlib.md5(f.encode()).hexdigest()
    url[t] = f"https://upload.wikimedia.org/wikipedia/commons/{h[0]}/{h[:2]}/{urllib.parse.quote(f)}"
print("plików", len(pliki), "dostępnych", len(url), flush=True)
os.makedirs(f"{B}/kitimg", exist_ok=True)
wiki.ODSTEP = 0.5
for i, (t, u) in enumerate(sorted(url.items())):
    cel = f"{B}/kitimg/" + re.sub(r"[^A-Za-z0-9_.-]", "_", t[5:])
    if not os.path.exists(cel) and not os.path.exists(cel + ".404") and not (os.path.exists(cel + ".err") and "--bez-bledow" in sys.argv):
        b = wiki.pobierz(u, json_=False) if False else None
        # obrazy binarne — osobno, bez dekodowania tekstu
        import urllib.request, urllib.error, time
        for proba in range(1):
            try:
                time.sleep(0.4)
                with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": wiki.UA}), timeout=60) as r:
                    open(cel, "wb").write(r.read())
                break
            except urllib.error.HTTPError as e:
                if e.code == 404:
                    open(cel + ".404", "w").close(); break
                time.sleep(3 * (proba + 1))
            except Exception as e:
                time.sleep(3 * (proba + 1))
        else:
            open(cel + ".err", "w").close()
    if i % 200 == 0:
        print("obrazy", i, flush=True)
json.dump(url, open(f"{B}/kit_url.json", "w"))
print("KONIEC", flush=True)
