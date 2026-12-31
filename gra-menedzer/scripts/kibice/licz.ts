// Ile klubów gry ma zgody, układy, kosy i flagi — i jak mocno są potwierdzone. Reguła: oficjalna strona klubu / grupy albo dwa zgodne, niezależne
// serwisy; dwie karty tego samego serwisu to wciąż jedno źródło. Tylko pierwsze drużyny (rezerwy dziedziczą). Niczego nie zmienia w danych.
//   npx tsx scripts/kibice/licz.ts [plik.md]     (domyślnie docs/LUKI_KIBICE_220.md)
import { readFileSync, writeFileSync } from "fs"; import { join } from "path";
import { SCIEZKI } from "../../src/data/sciezki"; import { wojKlubu, wojSciezki } from "../../src/engine/regiony"; import { RELACJE_KIBICOW } from "../../src/data/relacjeKibicow"; import { FLAGI_KIBICOW } from "../../src/data/flagiKibicow"; import { relacjaDanych, toRezerwy } from "../../src/engine/kibiceRelacje/siec";
type Stan = 0 | 1 | 2; // 2 — potwierdzone regułą, 1 — jedno źródło albo bez zapisanego źródła, 0 — brak
const czytaj = (p: string) => JSON.parse(readFileSync(join(__dirname, p), "utf8")), Z = czytaj("zrodla.json").relacje as Record<string, { url: string; typ: string; stan: string }[]>, F = czytaj("flagi_zrodla.json").kluby as Record<string, { t: string; zrodlo?: string }[]>;
const dom = (x = "") => { try { return new URL(x).hostname.replace(/^www\./, ""); } catch { return ""; } }, SERWISY = new Set(["stadionowioprawcy.net", "pl.wikipedia.org"]);
/** oficjalna strona = domena spoza serwisów zbiorczych (dziś w danych żadnej nie ma) */
const mocne = (d: string[]) => { const s = new Set(d.filter(Boolean)); return s.size >= 2 || [...s].some((x) => !SERWISY.has(x)); };
interface W { woj: string; poziom: number; zgoda: Stan; kosa: Stan; flaga: Stan }
const kluby = new Map<string, W>(), PIERWSZE = new Set<string>();
for (const sc of SCIEZKI) { const w0 = wojSciezki(sc.nazwa) ?? ""; sc.ligi.forEach((l, i) => { for (const k of l.kluby) { if (toRezerwy(k.nazwa)) continue; PIERWSZE.add(k.nazwa); const w = (i >= 4 ? w0 : "") || wojKlubu(k as never) || "nieustalone", b = kluby.get(k.nazwa); if (!b) kluby.set(k.nazwa, { woj: w, poziom: i + 1, zgoda: 0, kosa: 0, flaga: 0 }); else { b.poziom = Math.min(b.poziom, i + 1); if (b.woj === "nieustalone") b.woj = w; } } }); }
const typPary = { zgoda: { mocne: 0, slabe: 0, bez: 0 }, kosa: { mocne: 0, slabe: 0, bez: 0 } }; let pary = 0; const byla = new Set<string>();
for (const r of RELACJE_KIBICOW) { const kl = [r.a, r.b].sort().join(" | "); if (byla.has(kl)) continue; byla.add(kl); const t = relacjaDanych(r.a, r.b); if (!t || (!PIERWSZE.has(r.a) && !PIERWSZE.has(r.b))) continue; pary++;
  const q = t === "kosa" ? "kosa" : "zgoda", d = [...(Z[`${r.a} | ${r.b}`] ?? []), ...(Z[`${r.b} | ${r.a}`] ?? [])].filter((x) => x.stan === "aktualna" && (x.typ === "kosa") === (t === "kosa")).map((x) => dom(x.url)), s: Stan = mocne(d) ? 2 : 1; typPary[q][s === 2 ? "mocne" : d.length ? "slabe" : "bez"]++;
  for (const n of [r.a, r.b]) { const w = kluby.get(n); if (w && w[q] < s) w[q] = s; } }
let flag = 0, flagM = 0; for (const [n, l] of Object.entries(FLAGI_KIBICOW)) { const w = kluby.get(n); if (!w || !l.length) continue; for (const f of l) { flag++; const d = (F[n] ?? []).filter((x) => x.t === f.t).map((x) => dom(x.zrodlo)), m = mocne(d); if (m) flagM++; w.flaga = Math.max(w.flaga, m ? 2 : 1) as Stan; } }
const NAZ = ["", "Ekstraklasa", "1. liga", "2. liga", "3. liga", "4. liga", "5. liga / okręgówka", "okręgówka / klasa A", "klasa A / B", "klasa B / C", "klasa C"];
const tab = (kto: string, klucz: (w: W) => string | number, naz: (k: string) => string) => { const g = new Map<string, W[]>(); for (const w of kluby.values()) { const k = String(klucz(w)), l = g.get(k); if (l) l.push(w); else g.set(k, [w]); } const wiersz = (n: string, l: W[]) => { const c = (p: "zgoda" | "kosa" | "flaga", s: Stan) => l.filter((x) => x[p] === s).length; return `| ${n} | ${l.length} | ${(["zgoda", "kosa", "flaga"] as const).map((p) => `${c(p, 2)} / ${c(p, 1)} / ${c(p, 0)}`).join(" | ")} | ${l.filter((x) => !x.zgoda && !x.kosa && !x.flaga).length} |`; };
  return [`| ${kto} | kluby | zgody i układy | kosy | flagi | nic |`, "|---|---:|---:|---:|---:|---:|", ...[...g].sort((a, b) => a[0].localeCompare(b[0], "pl", { numeric: true })).map(([k, l]) => wiersz(naz(k), l)), wiersz("**razem**", [...kluby.values()])].join("\n"); };
const LISTA = (p: "zgoda" | "kosa" | "flaga") => [1, 2, 3, 4].map((n) => { const l = [...kluby].filter(([, w]) => w.poziom === n && w[p] === 0).map(([k]) => k).sort((a, b) => a.localeCompare(b, "pl")); return `- ${NAZ[n]} (${l.length}): ${l.join(", ") || "komplet"}`; }).join("\n");
const md = `# Zgody, kosy i flagi kibiców — stan danych i luki

Plik z \`npx tsx scripts/kibice/licz.ts\` (tylko liczy, danych nie zmienia). Pierwsze drużyny; rezerwy biorą relacje i flagi pierwszej drużyny.
W kolumnach: **potwierdzone / jedno źródło / brak**. Potwierdzone = oficjalna strona albo dwa zgodne, niezależne serwisy. Dwie karty jednego serwisu to jedno źródło.

## Pary i flagi
- Pary w grze: ${pary}. Zgody i układy: ${typPary.zgoda.mocne} potwierdzone, ${typPary.zgoda.slabe} z jednego źródła, ${typPary.zgoda.bez} bez zapisanego źródła. Kosy: ${typPary.kosa.mocne} potwierdzone, ${typPary.kosa.slabe} z jednego źródła, ${typPary.kosa.bez} bez zapisanego źródła.
- Flagi: ${flag}, w tym ${flagM} potwierdzonych regułą; reszta ma jedno źródło.

## Województwa
${tab("województwo", (w) => w.woj, (k) => k)}

## Szczeble
${tab("szczebel", (w) => w.poziom, (k) => NAZ[+k] ?? k)}

## Luki na szczeblu centralnym i w 3. lidze (brak jakichkolwiek danych)
### Zgody i układy
${LISTA("zgoda")}
### Kosy
${LISTA("kosa")}
### Flagi
${LISTA("flaga")}

Niżej (od 4. ligi) lista luk jest zbyt długa do pliku; te same kluby wypisuje \`npx tsx scripts/kibice/licz.ts\` z \`WSZYSTKIE=1\`.
`;
const cel = process.argv[2] ?? join(__dirname, "../../docs/LUKI_KIBICE_220.md"); { let dop = ""; try { const s0 = readFileSync(cel, "utf8"), i = s0.indexOf("\n## Kibic z bliska"); if (i >= 0) dop = s0.slice(i); } catch { /* nowy plik */ } writeFileSync(cel, md.trimEnd() + "\n" + dop); } /* ręczne dopiski na końcu pliku zostają */ console.log(md.split("\n## Luki")[0]);
if (process.env.WSZYSTKIE) for (const [k, w] of kluby) if (!w.zgoda && !w.kosa && !w.flaga) console.log(`${w.woj};${w.poziom};${k}`);
