// Lista WSZYSTKICH lig/grup w grze (IV liga → klasa C, 16 województw) z informacją, skąd pochodzi emblemat w grze:
//   oryginał ligi  — oficjalny emblemat tych rozgrywek (src/ui/logaLigGen.ts albo klucz l4*/okr*/a*/b* w logoKlucz.ts),
//   znak podokręgu — oficjalny znak organizatora grupy (podokręg/OZPN), używany w jej rozgrywkach,
//   znak ZPN      — oficjalny znak wojewódzkiego ZPN (rozgrywki bez własnego emblematu),
//   generowany    — brak oryginału: emblemat generowany (LogoLigi.tsx).
//   npx tsx scripts/loga-lig/lista.ts [--woj mazowieckie] [--json] [--braki]
// --json zapisuje scripts/loga-lig/lista.json (atomowo).
import * as fs from "fs";
import * as path from "path";
import { SCIEZKI } from "../../src/data/sciezki";
import { wojLigi } from "../../src/engine/regiony";
import { kluczLogoLigi } from "../../src/ui/logoKlucz";
import { nazwaLigi } from "../../src/data/nazwyLigOficjalne";

const GRA = path.join(__dirname, "../..");
export type Zrodlo = "oryginał ligi" | "znak podokręgu" | "znak ZPN" | "generowany";
export interface PozycjaLigi { woj: string; nazwa: string; oficjalna: string; poziom: number; plik: string | null; zrodlo: Zrodlo }

// logaLigGen.ts zawiera require() plików PNG — czytany jako tekst (bez React Native)
const gen = fs.readFileSync(path.join(GRA, "src/ui/logaLigGen.ts"), "utf-8");
const dokl = new Map([...gen.matchAll(/^  ("(?:[^"\\]|\\.)*"): \{ src: require\("\.\.\/\.\.\/(assets\/ligi\/[^"]+)"\)/gm)].map((m) => [JSON.parse(m[1]) as string, m[2]]));
const wzory = [...gen.matchAll(/^  \[\/(.*)\/, \{ src: require\("\.\.\/\.\.\/(assets\/ligi\/[^"]+)"\)/gm)].map((m) => [new RegExp(m[1]), m[2]] as const);
const tsx = fs.readFileSync(path.join(GRA, "src/ui/LogoLigi.tsx"), "utf-8");
const PLIKI = Object.fromEntries([...tsx.matchAll(/(\w+): require\("\.\.\/\.\.\/assets\/ligi\/([^"]+)"\)/g)].map((m) => [m[1], "assets/ligi/" + m[2]]));
// emblematy z logaLigGen, które są znakiem ORGANIZATORA (podokręgu / ZPN), nie samej ligi
const PODOKREG = /_pod_/;
const ZNAK_ZPN_GEN = /\/zpn_|_zpn\./;

export function emblemat(nazwa: string, poziom?: number): { plik: string | null; zrodlo: Zrodlo } {
  const e = dokl.get(nazwa) ?? wzory.find(([w]) => w.test(nazwa))?.[1];
  if (e) return { plik: e, zrodlo: PODOKREG.test(e) ? "znak podokręgu" : ZNAK_ZPN_GEN.test(e) ? "znak ZPN" : "oryginał ligi" };
  const k = kluczLogoLigi(nazwa, poziom);
  if (!k) return { plik: null, zrodlo: "generowany" };
  return { plik: PLIKI[k] ?? null, zrodlo: /^zpn/.test(k) ? "znak ZPN" : "oryginał ligi" };
}

export function lista(): PozycjaLigi[] {
  const wyn = new Map<string, PozycjaLigi>();
  for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => {
    if (wyn.has(l.nazwa)) return;
    const poz = (l as { poziom?: number }).poziom ?? i + 1;
    if (poz <= 4 && !/IV liga|V liga|okręg|Klasa [ABC]/i.test(l.nazwa)) return; // ligi centralne — osobne, oryginalne logo
    if (/Ekstraklasa|[123]\.\s*Liga|^I+ liga/i.test(l.nazwa)) return;
    const woj = wojLigi(l.nazwa)?.join("/") ?? "(ścieżka domyślna)";
    wyn.set(l.nazwa, { woj, nazwa: l.nazwa, oficjalna: nazwaLigi(l.nazwa), poziom: poz, ...emblemat(l.nazwa, poz) });
  });
  return [...wyn.values()].sort((a, b) => a.woj.localeCompare(b.woj, "pl") || a.poziom - b.poziom || a.nazwa.localeCompare(b.nazwa, "pl"));
}

if (require.main === module) {
  const arg = process.argv.slice(2);
  const wojF = arg.includes("--woj") ? arg[arg.indexOf("--woj") + 1] : null;
  const L = lista().filter((x) => !wojF || x.woj === wojF);
  const braki = L.filter((x) => x.plik && !fs.existsSync(path.join(GRA, x.plik)));
  const naWoj: Record<string, Record<Zrodlo, number>> = {};
  for (const x of L) { const r = (naWoj[x.woj] ??= { "oryginał ligi": 0, "znak podokręgu": 0, "znak ZPN": 0, "generowany": 0 }); r[x.zrodlo]++; }
  if (!arg.includes("--krotko")) for (const x of L) if (!arg.includes("--braki") || x.zrodlo !== "oryginał ligi")
    console.log(`[${x.woj}] ${x.nazwa}  «${x.oficjalna}»  → ${x.zrodlo}${x.plik ? " " + path.basename(x.plik) : ""}`);
  console.log(`\n${"województwo".padEnd(22)}  ligi  oryg.ligi  podokręg  znak ZPN  generowany`);
  const s = { n: 0, o: 0, p: 0, z: 0, g: 0 };
  for (const [w, r] of Object.entries(naWoj).sort((a, b) => a[0].localeCompare(b[0], "pl"))) {
    const n = r["oryginał ligi"] + r["znak podokręgu"] + r["znak ZPN"] + r["generowany"];
    s.n += n; s.o += r["oryginał ligi"]; s.p += r["znak podokręgu"]; s.z += r["znak ZPN"]; s.g += r["generowany"];
    console.log(`${w.padEnd(22)} ${String(n).padStart(5)} ${String(r["oryginał ligi"]).padStart(10)} ${String(r["znak podokręgu"]).padStart(9)} ${String(r["znak ZPN"]).padStart(9)} ${String(r["generowany"]).padStart(11)}`);
  }
  console.log(`${"RAZEM".padEnd(22)} ${String(s.n).padStart(5)} ${String(s.o).padStart(10)} ${String(s.p).padStart(9)} ${String(s.z).padStart(9)} ${String(s.g).padStart(11)}`);
  if (arg.includes("--json")) {
    const cel = path.join(__dirname, "lista.json");
    fs.writeFileSync(cel + ".tmp", JSON.stringify(L, null, 1)); fs.renameSync(cel + ".tmp", cel);
  }
  if (braki.length) { console.log("BŁĄD — brak pliku:", braki.map((x) => `${x.nazwa} → ${x.plik}`)); process.exit(1); }
}
