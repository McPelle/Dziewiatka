// G61 (sesja 3): tabela danych klubów hali i plaży — pole / prawdziwe / modelowe / brak — generowana z danych gry (bez ręcznych wpisów).
// Uruchom: npx tsx scripts/luki-fp/tabela.ts [plik.md]  — domyślnie docs/LUKI_HALA_PLAZA.md. Źródła danych tylko w plikach danych i README.
import fs from "node:fs"; import path from "node:path";
import { nowaGra } from "../../src/engine/swiat";
import { ligaFP } from "../../src/engine/futsalPlaza/liga";
import { GRUPY_I_LIGI, GRUPY_II_LIGI } from "../../src/engine/futsalPlaza/piramida";
import { KLUBY_FE_2026, KLUBY_FI_2026, KLUBY_FII_2026, KLUBY_FZPN_2026, KLUBY_PE_2026 } from "../../src/engine/futsalPlaza/kluby2026";
import { HALE_FUTSAL_EKSTRAKLASY_2026 } from "../../src/data/haleFutsalu";
import { KADRY_FE } from "../../src/data/kadryFutsalFE";
import { KADRY_PE } from "../../src/data/kadryPlazaPE";

const PLIK_H = fs.readFileSync(path.resolve(__dirname, "../../src/data/herbyFutsal.ts"), "utf8");
const HERBY = new Set([...PLIK_H.matchAll(/^\s*"([^"]+)":\s*require/gm), ...PLIK_H.matchAll(/^ {2}"([^"]+)",$/gm)].map((x) => x[1]));
for (const [, rez, pierwszy] of PLIK_H.matchAll(/"([^"]+ II[^"]*)": "([^"]+)"/g)) if (HERBY.has(pierwszy)) HERBY.add(rez); // rezerwy: herb pierwszej drużyny
const s: any = nowaGra("Tabela luk");
const realne = new Set([KLUBY_FE_2026, KLUBY_PE_2026, ...Object.values(KLUBY_FI_2026), ...Object.values(KLUBY_FII_2026), ...Object.values(KLUBY_FZPN_2026)].flat().map((k) => k.nazwa));
const hala = new Map(HALE_FUTSAL_EKSTRAKLASY_2026.map((h) => [h.klub, h])), kadry = new Map<string, { trener?: string; czesciowa?: true }>([...KADRY_FE, ...KADRY_PE].map((k) => [k.druzyna, k]));
const POLA = ["Nazwa", "Miasto", "Herb", "Barwy", "Hala / arena", "Adres", "Skład", "Trener"];
const proc: Record<string, { p: number[]; n: number }> = { futsal: { p: POLA.map(() => 0), n: 0 }, plaza: { p: POLA.map(() => 0), n: 0 } };
const LIGI: [string, string, string?][] = [["fEkstra", "Futsal Ekstraklasa"], ...GRUPY_I_LIGI.map((g) => ["fI", `I liga futsalu, ${g.id}`, g.woj[0]] as [string, string, string]), ...GRUPY_II_LIGI.map((g) => ["fII", `II liga futsalu, ${g.id}`, g.woj[0]] as [string, string, string]),
  ...Object.keys(KLUBY_FZPN_2026).map((x) => ["fZPN", `III liga futsalu, ${x}`, x] as [string, string, string]), ["pEkstra", "Ekstraklasa piłki plażowej"]];
const w: string[] = ["# Luki danych — kluby hali i plaży (G61, sesja 3)", "",
  "Stan generowany skryptem `scripts/luki-fp/tabela.ts` z danych gry. **P** — prawdziwe (dane ze źródła w plikach danych), **M** — modelowe (wygenerowane przez grę), **—** — brak (w grze pole neutralne albo model do zastąpienia).",
  "Nic nie jest zmyślane: pozycje M i — to lista do uzupełnienia przy kolejnych łatkach (źródła i daty prób — w sekcji „Próby”).", ""];
let luki = 0, wszystkie = 0;
for (const [kod, nazwaL, reg] of LIGI) {
  const L: any = ligaFP(s, kod as never, 2026, reg);
  w.push(`## ${nazwaL} (${L.druzyny.length} drużyn)`, "", "| Klub | Nazwa | Miasto | Herb | Barwy | Hala / arena | Adres | Skład | Trener |", "|---|---|---|---|---|---|---|---|---|");
  for (const d of L.druzyny) {
    const r = realne.has(d.nazwa), h = hala.get(d.nazwa);
    const k = kadry.get(d.nazwa);
    const pola = [r ? "P" : "M", r ? "P" : "M", HERBY.has(d.nazwa) ? "P" : "—", HERBY.has(d.nazwa) ? "M (z herbu)" : "M", h ? "P" : "—", h?.adres ? "P" : "—", k ? (k.czesciowa ? "P* (część — kadra turnieju)" : "P*") : "M", k?.trener ? "P*" : "—"];
    const pr = proc[kod.startsWith("f") ? "futsal" : "plaza"]; pr.n++; pola.forEach((x, i) => { if (x.startsWith("P")) pr.p[i]++; });
    wszystkie += pola.length; luki += pola.filter((x) => x !== "P").length;
    w.push(`| ${d.nazwa} | ${pola.join(" | ")} |`);
  }
  w.push("");
}
w.push("## Kompletność pól (odsetek prawdziwych)", "", `| Pole | Futsal (${proc.futsal.n} drużyn) | Plaża (${proc.plaza.n} drużyn) |`, "|---|---|---|",
  ...POLA.map((pl, i) => `| ${pl} | ${Math.round(100 * proc.futsal.p[i] / Math.max(1, proc.futsal.n))}% | ${Math.round(100 * proc.plaza.p[i] / Math.max(1, proc.plaza.n))}% |`),
  "", "P* — prawdziwe dane zapisane w plikach danych (src/data/kadryFutsalFE.ts), jeszcze niepodłączone do świata gry (w grze dziś skład z osób świata).", "");
w.push("## Kadry reprezentacji (futsal, plaża)", "", "| Pole | Stan |", "|---|---|",
  "| Herb federacji | P dla krajów z plikiem (data/reprezentacje-zagraniczne/herby.ts, G60 sesji 7); inne — neutralne pole |",
  "| Strój kadry | — (mecze kadr hali i plaży nie mają sceny 3D ani widoku stroju) |",
  "| Powołania futsal (prawdziwi zawodnicy) | — (jedyne źródło: Wikipedia pl i en, powołania na dwumecz z Irlandią Północną, XI 2026 — bez drugiego niezależnego źródła; PZPN 403) |",
  "| Trener kadry futsalu | — (Błażej Korczyński wg Wikipedii pl i en — bez drugiego niezależnego źródła; PZPN 403) |",
  "| Powołania plaża (prawdziwi zawodnicy) | P* częściowo — skład meczowy z oficjalnego serwisu BSWW (24.05.2026, EBSL El Puerto de Santa María): 12 nazwisk, imię tylko u bramkarza (F. Mańka), bez klubów — src/data/kadryPolskiFP.ts |",
  "| Trener kadry plażowej | P* — Andrzej Szłapa (BSWW beachsoccer.com/teams/Poland i Wikipedia pl, zgodne) — src/data/kadryPolskiFP.ts |", "",
  `**Razem:** ${wszystkie} pól, z czego nie-prawdziwych (M lub —): **${luki}**. Po każdej łatce podać, ile ubyło.`, "",
  "## Próby (źródła, data)", "", "- 25.12.2026 — stan wyjściowy tabeli (bez nowych wyszukiwań; herby klubów sprawdza sesja 7 w G64).",
  "- 25.12.2026 — lista uczestników Ekstraklasy piłki plażowej 2026: Wikipedia (pl, en — liczba drużyn 10, mistrz 2025 KP Łódź) NIE podaje składu sezonu 2026; komunikaty PZPN z listą — pzpn.pl odmawia (403), laczynaspilka.pl odmawia (403); wyszukiwarka bez innych źródeł. Zostaje 6 drużyn z kpzpn.pl (finały MP 2026), 4 modelowe.",
  "- 25.12.2026 — I liga futsalu 2026/27 (grupy, drużyny): terminarze PZPN tylko jako PDF na pzpn.pl (403); serwisy z wyników wyszukiwania dotyczą piłki 11-osobowej. Drużyny I ligi modelowe.",
  "- 25.12.2026 — kadry i trenerzy 16 drużyn Futsal Ekstraklasy z oficjalnego serwisu ligi (270 zawodników; strony oznaczone sezonem 2027/2028, wariantu 2026/27 brak w treści) — src/data/kadryFutsalFE.ts.",
  "- 25.12.2026 — weryfikacja sezonu kadr Futsal Ekstraklasy na 4 drużynach (Piast, Jagiellonia, Legia, Rekord): strony klubów („Sezon 26/27”, „Sezon 2026/27”, „Kadra sezon 2026/2027”, komunikaty Rekordu XII 2026) i protokoły meczów ligi 29.08–03.10.2026 zgodne z kadrami — etykieta 2027/2028 błędna, kadry = 2026/27.",
  "- 25.12.2026 — kadry Polski: futsal — Wikipedia pl i en (trener B. Korczyński, powołania XI 2026), brak drugiego niezależnego źródła (pzpn.pl 403; uefa.com bez sprawdzonego adresu) → luka; plaża — beachsoccer.com (trener A. Szłapa, skład meczu 24.05.2026 bez imion i klubów), Wikipedia pl zgodna co do trenera; skład z klubami w Wikipedii z 2023 (nieaktualny).",
  "- 25.12.2026 — hale i adresy Futsal Ekstraklasy: FC Reiter Toruń — adres SP 28 z listy szkół Miasta Torunia (sp28.torun.pl 503); Jaxan Śląsk Wrocław — hala AWF potwierdzona meczami domowymi jesieni 2026 (strona /hala klubu z UPWr nieaktualna), adres ze strony AWF; TEXOM EUROBUS Przemyśl — strona drużyny w serwisie ligi podaje tylko adres kontaktowy klubu (Czarneckiego 7, nie jako hala), strony meczów domowych 05.09–28.11.2026 bez hali, mosir.przemysl.pl nieosiągalny (DNS) — luka.",
  "- 25.12.2026 — I liga futsalu 2026/27 (druga próba): futsal-polska.pl 403, 90minut.pl 503 (dwa razy), wzpn.pl i slzpn.katowice.pl 403; Wikipedia — brak artykułu 2026/27, jest tylko sezon 2025/26 (spadek z FE: Dreman Opole Komprachcice, Widzew Łódź, Ruch Chorzów; awans: Wiara Lecha, KKF Motus, Jagiellonia); strony klubów w Wikipedii (Ruch, Widzew, Dreman, Team Lębork, Red Devils Chojnice, Futsal Team Brzeg) bez potwierdzenia grupy 2026/27 → drużyny I ligi zostają modelowe (bez dwóch zgodnych źródeł).",
  "- 25.12.2026 — plaża: BSWW Euro Winners Cup 2026 — jedyny polski klub KP Łódź (trener J. Bistuła, 6 zgłoszonych zawodników) → src/data/kadryPlazaPE.ts; 4 brakujące drużyny Ekstraklasy 2026 i areny turniejów — kpzpn.pl bez wpisów o plaży, lodzkizpn.pl i pomorskizpn.pl nieosiągalne (DNS), PZPN 403 → luka.",
  "- 30.12.2026 — I, II i III ligi futsalu 2026/27: regionalnyfutbol.pl (wszystkie grupy; I liga i II liga gr. 2 zgodne z drugim serwisem), Ekstraklasa plażowa 2026: Pomorski ZPN i bscpoddebice.pl — kluby prawdziwe w grze (KLUBY_FI/FII/FZPN/PE_2026). I liga PD, II liga gr. 4 i III liga świętokrzyska A potwierdzone drugim serwisem (kieleckapilka.pl). Herby: 32 kluby (ten sam klub 11-osobowy albo rezerwy). Hal nie podają profile klubów w serwisach regionalnyfutbol.pl, pomorskifutbol.pl i kieleckapilka.pl. Brakuje: pozostałe herby, hale, adresy, składy klubów poniżej Ekstraklasy; III liga: lubelskie, opolskie, podlaskie, warmińsko-mazurskie.",
  "- 25.12.2026 — punktacja plaży 3/2/1/0 w turniejach BSWW potwierdzona (beachsoccer.com, „Laws of the game”) — poza tabelą klubów.", "");
const out = path.resolve(process.cwd(), process.argv[2] ?? "docs/LUKI_HALA_PLAZA.md"); fs.writeFileSync(out, w.join("\n"));
console.log(`zapisano ${out}: ${wszystkie} pól, luk ${luki}`);
