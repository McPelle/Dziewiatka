// G61 (sesja 3): tabela danych klubów hali i plaży — pole / prawdziwe / modelowe / brak — generowana z danych gry (bez ręcznych wpisów).
// Uruchom: npx tsx scripts/luki-fp/tabela.ts [plik.md]  — domyślnie docs/LUKI_HALA_PLAZA.md. Źródła danych tylko w plikach danych i README.
import fs from "node:fs"; import path from "node:path";
import { nowaGra } from "../../src/engine/swiat";
import { ligaFP } from "../../src/engine/futsalPlaza/liga";
import { KLUBY_FE_2026, KLUBY_PE_2026 } from "../../src/engine/futsalPlaza/kluby2026";
import { HALE_FUTSAL_EKSTRAKLASY_2026 } from "../../src/data/haleFutsalu";

const HERBY = new Set(fs.readFileSync(path.resolve(__dirname, "../../src/data/herbyFutsal.ts"), "utf8").match(/^\s*"([^"]+)":\s*require/gm)?.map((l) => l.match(/"([^"]+)"/)![1]) ?? []);
const s: any = nowaGra("Tabela luk");
const realne = new Set([...KLUBY_FE_2026, ...KLUBY_PE_2026].map((k) => k.nazwa));
const hala = new Map(HALE_FUTSAL_EKSTRAKLASY_2026.map((h) => [h.klub, h]));
const LIGI: [string, string][] = [["fEkstra", "Futsal Ekstraklasa"], ["fI", "I liga futsalu"], ["pEkstra", "Ekstraklasa piłki plażowej"]];
const w: string[] = ["# Luki danych — kluby hali i plaży (G61, sesja 3)", "",
  "Stan generowany skryptem `scripts/luki-fp/tabela.ts` z danych gry. **P** — prawdziwe (dane ze źródła w plikach danych), **M** — modelowe (wygenerowane przez grę), **—** — brak (w grze pole neutralne albo model do zastąpienia).",
  "Nic nie jest zmyślane: pozycje M i — to lista do uzupełnienia przy kolejnych łatkach (źródła i daty prób — w sekcji „Próby”).", ""];
let luki = 0, wszystkie = 0;
for (const [kod, nazwaL] of LIGI) {
  const L: any = ligaFP(s, kod, 2026, undefined);
  w.push(`## ${nazwaL} (${L.druzyny.length} drużyn)`, "", "| Klub | Nazwa | Miasto | Herb | Barwy | Hala / arena | Adres | Skład | Trener |", "|---|---|---|---|---|---|---|---|---|");
  for (const d of L.druzyny) {
    const r = realne.has(d.nazwa), h = hala.get(d.nazwa);
    const pola = [r ? "P" : "M", r ? "P" : "M", HERBY.has(d.nazwa) ? "P" : "—", HERBY.has(d.nazwa) ? "M (z herbu)" : "M", h ? "P" : "—", h?.adres ? "P" : "—", "M", "—"];
    wszystkie += pola.length; luki += pola.filter((x) => x !== "P").length;
    w.push(`| ${d.nazwa} | ${pola.join(" | ")} |`);
  }
  w.push("");
}
w.push("## Kadry reprezentacji (futsal, plaża)", "", "| Pole | Stan |", "|---|---|",
  "| Herb federacji | P dla krajów z plikiem (data/reprezentacje-zagraniczne/herby.ts, G60 sesji 7); inne — neutralne pole |",
  "| Strój kadry | — (mecze kadr hali i plaży nie mają sceny 3D ani widoku stroju) |",
  "| Powołania (prawdziwi zawodnicy) | — (kadry z osób świata gry; prawdziwe powołania — G61 pkt 3) |",
  "| Trener kadry | — |", "",
  `**Razem:** ${wszystkie} pól, z czego nie-prawdziwych (M lub —): **${luki}**. Po każdej łatce podać, ile ubyło.`, "",
  "## Próby (źródła, data)", "", "- 25.12.2026 — stan wyjściowy tabeli (bez nowych wyszukiwań; herby klubów sprawdza sesja 7 w G64).", "");
const out = path.resolve(process.cwd(), process.argv[2] ?? "docs/LUKI_HALA_PLAZA.md"); fs.writeFileSync(out, w.join("\n"));
console.log(`zapisano ${out}: ${wszystkie} pól, luk ${luki}`);
