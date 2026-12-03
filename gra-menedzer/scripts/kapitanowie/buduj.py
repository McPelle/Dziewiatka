"""Buduje src/data/kapitanowieRealni.ts z wyniki/kapitanowie.json (pobierz.py).

Reguła scalania: Wikipedia angielska (szablony Fs player — zwykle aktualizowana w trakcie sezonu) jest pierwsza;
polska uzupełnia tylko role, których brak w angielskiej, i tylko nowymi nazwiskami. Gra dopasowuje nazwiska do kadry
klubu przy starcie — kogo nie ma w kadrze, tego pomija (resztę hierarchii dobiera AI: kapitanowie/index.ts).
"""
import json, os
TU = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(TU, "wyniki", "kapitanowie.json"), encoding="utf-8"))
wiersze = []
for klub, v in d.items():
    en = {int(k): x for k, x in v["en"].items() if x}
    pl = {int(k): x for k, x in v["pl"].items() if x}
    rol = dict(en)
    for k, x in pl.items():
        if k not in rol and x not in rol.values():
            rol[k] = x
    if not rol:
        continue
    lista = [rol.get(1, ""), rol.get(2, ""), rol.get(3, "")]
    while lista and not lista[-1]:
        lista.pop()
    zr = [z for z in v["zrodla"] if z]
    wiersze.append(f'  {json.dumps(klub, ensure_ascii=False)}: {json.dumps(lista, ensure_ascii=False)}, // {" ; ".join(zr)}')
out = os.path.join(TU, "..", "..", "src", "data", "kapitanowieRealni.ts")
with open(out, "w", encoding="utf-8") as f:
    f.write("// Prawdziwa hierarchia kapitanów (kapitan, wicekapitan, 3. kapitan) klubów Ekstraklasy, 1. i 2. Ligi — stan początkowy 2026/27.\n")
    f.write("// Wygenerowane: python3 scripts/kapitanowie/pobierz.py && python3 scripts/kapitanowie/buduj.py (nie edytuj ręcznie).\n")
    f.write("// Źródła (tylko tutaj, nigdy w UI): składy w artykułach Wikipedii (en: szablony Fs player „captain/vice-captain/third captain”,\n")
    f.write("// pl: „Skład piłkarski … inne=kapitan / Wicekapitan”). Pusty wpis = rola nieznana (dobiera AI). Klucz = nazwa klubu w grze.\n")
    f.write("export const KAPITANOWIE_REALNI: Record<string, string[]> = {\n")
    f.write("\n".join(wiersze) + "\n};\n")
print(len(wiersze), "klubów →", os.path.normpath(out))
