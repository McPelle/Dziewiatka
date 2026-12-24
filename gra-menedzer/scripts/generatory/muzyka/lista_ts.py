# lista.json (kompozytor.py) → src/ui/muzykaLista.ts — metadane 50 utworów dla odtwarzacza (plik, przeznaczenie, tempo, tonacja).
#   python3 scripts/generatory/muzyka/lista_ts.py muzyka-pliki/lista.json
import json, sys
GAT = {"orkiestra": "hymn", "hymn": "hymn", "poprock": "indie", "elektro": "electro", "synth": "synthwave", "lofi": "lofi", "jazz": "lofi", "ambient": "ambient",
       "dramat": "ambient", "funk": "funk", "epicki": "trance", "rock": "rock", "latin": "funk", "reggae": "chill", "indie": "indie", "folk": "hymn",
       "pastoralka": "chill", "koleda": "ambient", "walc": "hymn", "bigband": "funk", "bebny": "hymn"}
NAZWA = {"orkiestra": "orkiestra", "hymn": "hymn", "poprock": "pop-rock", "elektro": "elektro", "synth": "synthwave", "lofi": "lo-fi", "jazz": "jazz", "ambient": "ambient",
         "dramat": "fortepian i smyczki", "funk": "funk", "epicki": "epicki", "rock": "rock", "latin": "latino", "reggae": "reggae", "indie": "indie rock", "folk": "mazurek",
         "pastoralka": "pastorałka", "koleda": "kolęda", "walc": "walc", "bigband": "big band", "bebny": "bębny i chór"}
l = json.load(open(sys.argv[1]))
w = ["// PLIK GENEROWANY (scripts/generatory/muzyka/lista_ts.py z lista.json kompozytora) — nie edytować ręcznie.",
     "// 50 własnych utworów „Dziewiątki” (FluidSynth + FluidR3_GM, MIT): pliki MP3 64 kb/s w muzyka/ (leniwie, po jednym).",
     "export interface UtworPliku { id: string; tytul: string; wykonawca: string; gatunek: string; styl: string; przeznaczenie: string; bpm: number; tonika: number; moll: boolean; progresja: number[]; metrum: number; plik: string; ziarno: number }",
     "export const UTWORY_PLIKI: UtworPliku[] = ["]
for i, x in enumerate(l):
    moll = x["skala"] in ("moll", "dor", "harm")
    ton = x["tonika"] - 12 if x["tonika"] >= 58 else x["tonika"]
    w.append("  " + json.dumps(dict(id=x["id"], tytul=x["tytul"], wykonawca=x["wykonawca"], gatunek=GAT[x["styl"]], styl=NAZWA[x["styl"]], przeznaczenie=x["przeznaczenie"],
             bpm=x["bpm"], tonika=ton, moll=moll, progresja=x["progresja"], metrum=x["metrum"], plik=x["plik"], ziarno=1000 + i * 37), ensure_ascii=False) + ",")
w.append("];")
open("src/ui/muzykaLista.ts", "w").write("\n".join(w) + "\n")
print("ok", len(l))
