# Arkusz zbiorczy zrzutów oprawy (PIL): wiersz = scenariusz, kolumny = etapy (start, live, przerwa, koniec, powtorka).
#   python3 -I scripts/oprawa-rozgrywek/arkusz.py KATALOG_ZRZUTOW [--etapy start,live,koniec]
import sys, os
from PIL import Image, ImageDraw

kat = sys.argv[1]
etapy = (sys.argv[sys.argv.index("--etapy") + 1] if "--etapy" in sys.argv else "start,live,przerwa,koniec,powtorka").split(",")
pliki = sorted(f for f in os.listdir(kat) if f.endswith(".png") and not f.startswith("arkusz"))
scen = []
for f in pliki:
    sid = f.rsplit("_", 1)[0]
    if sid not in scen: scen.append(sid)
W, H, PAS = 195, 422, 22  # miniatura 1/4 zrzutu 780×1688
ark = Image.new("RGB", (W * len(etapy), (H + PAS) * len(scen)), "#101418")
d = ImageDraw.Draw(ark)
for r, sid in enumerate(scen):
    for c, e in enumerate(etapy):
        p = os.path.join(kat, f"{sid}_{e}.png")
        y = r * (H + PAS)
        d.text((c * W + 6, y + 5), f"{sid} · {e}", fill="#e8eef2")
        if os.path.exists(p):
            ark.paste(Image.open(p).convert("RGB").resize((W, H)), (c * W, y + PAS))
ark.save(os.path.join(kat, "arkusz.png"))
print("arkusz:", os.path.join(kat, "arkusz.png"), ark.size, len(scen), "scenariuszy")
