# Pakuje obrazy z przyciski.py (webp) do modułu gry: python pakuj.py <katalog z webp> <…/hud/ikony3d.ts>
import base64, glob, os, sys
P = sorted(glob.glob(sys.argv[1] + "/*.webp")); assert len(P) == 15, len(P)
with open(sys.argv[2], "w") as f:
    f.write("// PLIK GENEROWANY (scripts/sterowanie-dotyk/ikony3d: przyciski.py → pakuj.py). Przyciski i gałka wyrenderowane w 3D z modelu\n// zawodnika naszej gry; oprawa ma średnicę 1/1.04 boku obrazu, a cała scena mieści się w tarczy (sprawdza skrypt).\nexport const IKONY3D = {\n")
    for p in P: f.write(f'  "{os.path.basename(p)[:-5]}": "data:image/webp;base64,{base64.b64encode(open(p, "rb").read()).decode()}",\n')
    f.write("} as const;\n")
