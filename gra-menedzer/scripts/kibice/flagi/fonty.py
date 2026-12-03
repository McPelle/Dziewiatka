#!/usr/bin/env python3
"""Fonty napisów na flagach (SIL Open Font License 1.1) → src/ui/zasoby/fontyFlag.ts (base64, ładowany leniwie).

  python3 -I scripts/kibice/flagi/fonty.py

Źródło: github.com/google/fonts (ofl/pirataone, ofl/caveatbrush, ofl/kaushanscript), podzbiór znaków łacina + polskie
(pyftsubset --flavor=woff). Licencje: scripts/kibice/flagi/fonty/OFL-*.txt (OFL pozwala osadzać fonty w programie;
nazwy zarezerwowane nie są używane — fonty występują w grze pod nazwami FlagaGotyk/FlagaPedzel/FlagaSkrypt jako podzbiory).
"""
import base64, os
TU = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.normpath(os.path.join(TU, "..", "..", ".."))
FONTY = [("gotyk", "FlagaGotyk", "podzbiór Pirata One — (c) 2012 Rodrigo Fuenzalida, Nicolas Massi, OFL 1.1 (nazwa zmieniona: RFN „Pirata”)"),
         ("pedzel", "FlagaPedzel", "podzbiór Caveat Brush — (c) 2015 Google Inc., OFL 1.1"),
         ("skrypt", "FlagaSkrypt", "podzbiór Kaushan Script — (c) 2011 Pablo Impallari, Igino Marini, OFL 1.1 (nazwa zmieniona: RFN „Kaushan Script”)")]
out = ["// GENEROWANE: scripts/kibice/flagi/fonty.py — fonty napisów flag kibiców (podzbiory łacina + polskie znaki, WOFF).",
       "// Licencja: SIL Open Font License 1.1 (teksty: scripts/kibice/flagi/fonty/OFL-*.txt).",
       *[f"//   {k}: {opis}" for k, _, opis in FONTY],
       "export const FONTY_FLAG: Record<string, { rodzina: string; woff: string }> = {"]
for k, rodz, _ in FONTY:
    b = base64.b64encode(open(os.path.join(TU, "fonty", k + ".woff"), "rb").read()).decode()
    out.append(f'  {k}: {{ rodzina: "{rodz}", woff: "{b}" }},')
out.append("};\n")
open(os.path.join(GRA, "src", "ui", "zasoby", "fontyFlag.ts"), "w").write("\n".join(out))
print("zapisano src/ui/zasoby/fontyFlag.ts")
