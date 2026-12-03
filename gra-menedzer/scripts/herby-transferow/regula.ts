// Reguła strażnika „herb-nazwy” (scripts/straznik/sprawdz.ts): każde miejsce UI, które wypisuje NAZWĘ klubu z transferu,
// historii kariery, wypożyczenia, rynku zagranicznego czy kadry, musi mieć obok herb z centralnego komponentu
// ui/HerbKlubuNazwa.tsx (albo <Herb klub> dla obiektu klubu). Wzorce poniżej; okno: 8 linii nad i 2 pod wierszem.
// Świadomy wyjątek: komentarz `herb-nazwy: ok` w tej samej linii.
//   npx tsx scripts/herby-transferow/regula.ts      (samodzielnie; kod wyjścia 1 = są naruszenia)
import * as fs from "fs";
import * as path from "path";

export interface Naruszenie { plik: string; linia: number; tekst: string; znany: boolean }

const WZORCE: [RegExp, string][] = [
  [/`(z|do): \$\{/, "„z:/do:” klubu w transferze"],
  [/wyp\. z:/, "wypożyczony z"],
  [/\{x\.od\}\s*→|→\s*\{x\.do\}/, "ruch zagraniczny od → do"],
  [/(?<![=$])\{(w|h|k|kk|wpis)\.klub\}/, "klub z historii kariery / kadry"], // nie: prop `klub={w.klub}`, klucz `${w.klub}`
  [/\$\{o\.zagr\}|\{o\.zagr\}/, "oferta z zagranicy"],
  [/\{z\.wypozyczonyZ\}|\$\{z\.wypozyczonyZ\}/, "wypożyczony z"],
];
/** Pliki innych agentów, do których hak jest opisany w raporcie (dopóki go nie wstawią — UWAGA, nie BŁĄD). */
const ZNANE_HAKI: Record<string, string> = {
  "src/ui/KarieraTrenera.tsx": "przed <Text …>{obecny ? \"▸ \" : \"\"}{w.klub}</Text> wstaw <HerbKlubuNazwa s={s} nazwa={w.klub} rozmiar={16} /> (import z ./HerbKlubuNazwa)",
  "src/ui/Muzeum.tsx": "przy nazwie klubu z kariery wstaw <HerbKlubuNazwa s={s} nazwa={…} />",
};
const POMIN = [/^src\/ui\/three\//, /^src\/ui\/HerbKlubuNazwa\.tsx$/, /^src\/ui\/herbZNazwy\.ts$/];

export function sprawdzHerbyNazw(korzen: string): Naruszenie[] {
  const wyn: Naruszenie[] = [];
  const idz = (kat: string) => {
    for (const w of fs.readdirSync(kat, { withFileTypes: true })) {
      const p = path.join(kat, w.name);
      if (w.isDirectory()) { idz(p); continue; }
      if (!/\.tsx$/.test(w.name)) continue;
      const rel = path.relative(korzen, p).split(path.sep).join("/");
      if (POMIN.some((r) => r.test(rel))) continue;
      const tekst = fs.readFileSync(p, "utf8"); const linie = tekst.split("\n");
      // komponenty z tego pliku, które same rysują HerbKlubuNazwa (np. „Miniatura” z herbem i koszulką) — liczą się jak herb
      const owijki = tekst.split(/^(?=(?:export )?function \w+)/m).filter((b) => /HerbKlubuNazwa|<Herb\s/.test(b))
        .map((b) => b.match(/^(?:export )?function (\w+)/)?.[1]).filter((x): x is string => !!x && x !== "HerbKlubuNazwa");
      const herbWOknie = new RegExp(`HerbKlubuNazwa|<Herb\\s|<HerbEuro\\s${owijki.map((o) => `|<${o}\\s`).join("")}`);
      linie.forEach((l, i) => {
        if (/herb-nazwy:\s*ok/.test(l) || /^\s*(\/\/|\*)/.test(l)) return;
        const traf = WZORCE.find(([r]) => r.test(l)); if (!traf) return;
        const okno = linie.slice(Math.max(0, i - 8), i + 3).join("\n");
        if (herbWOknie.test(okno)) return;
        wyn.push({ plik: rel, linia: i + 1, tekst: `${traf[1]} bez herbu (użyj <HerbKlubuNazwa nazwa={…} />)${ZNANE_HAKI[rel] ? ` — hak: ${ZNANE_HAKI[rel]}` : ""}`, znany: !!ZNANE_HAKI[rel] });
      });
    }
  };
  idz(path.join(korzen, "src/ui"));
  return wyn;
}

if (require.main === module) {
  const w = sprawdzHerbyNazw(path.join(__dirname, "../.."));
  for (const x of w) console.log(`${x.znany ? "UWAGA" : "BŁĄD "} ${x.plik}:${x.linia} ${x.tekst}`);
  console.log(`naruszeń: ${w.filter((x) => !x.znany).length} (+${w.filter((x) => x.znany).length} znanych haków)`);
  process.exit(w.some((x) => !x.znany) ? 1 : 0);
}
