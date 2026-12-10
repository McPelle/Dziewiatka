// Zasada rezerw: drużyna rezerw (II, III, …) ma herb PIERWSZEJ drużyny (ui/Herb.tsx: kluczHerbu → nazwaPierwszejDruzyny).
// Dla każdej ścieżki (nowaGra) porównuje plik herbu rezerw z plikiem herbu pierwszej drużyny tego samego świata
// (a gdy pierwszej drużyny w świecie nie ma — z herbem po nazwie). Różny plik (MD5) albo herb tylko u jednej z nich = naruszenie.
//   npx tsx scripts/herby-brakujace/rezerwy.ts [--json plik.json] [--szybko]
// --szybko: bez nowaGra — kluby wprost z danych ścieżek (data/sciezki.ts), ~20 s zamiast kilku minut (ligi centralne pominięte).
// „Oba bez herbu” NIE jest naruszeniem: rezerwy i 1. drużyna dostają ten sam emblemat generowany z nazwy 1. drużyny
// (ui/Herb.tsx) — wypisywane osobno jako informacja (brak oryginału klubu, nie zasady rezerw).
import "./png";
import "../../src/data/sciezki";
import { createHash } from "crypto";
import { existsSync, readFileSync, writeFileSync } from "fs";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { HERBY } from "../../src/data/herby";
import { HERB_PO_NAZWIE } from "../../src/data/herbyNazwy";
import type { Klub } from "../../src/engine/types";

// Kopia logiki ui/Herb.tsx (tamten plik importuje react-native).
const REZERWA = /\s+(II|III|IV|2|3)(?=\s|\/|$)/;
function nazwaPierwszejDruzyny(nazwa: string): string | null {
  if (!REZERWA.test(nazwa)) return null;
  return nazwa.replace("II/KS", "KS").replace(REZERWA, "").replace(/\s+/g, " ").trim();
}
function kluczHerbu(klub: Pick<Klub, "nazwa" | "herb">): string | undefined {
  const pierwsza = nazwaPierwszejDruzyny(klub.nazwa);
  if (pierwsza && HERB_PO_NAZWIE[pierwsza] && HERBY[HERB_PO_NAZWIE[pierwsza]]) return HERB_PO_NAZWIE[pierwsza];
  if (klub.herb && HERBY[klub.herb]) return klub.herb;
  const k = HERB_PO_NAZWIE[klub.nazwa];
  return k && HERBY[k] ? k : undefined;
}
const md5 = new Map<string, string>();
const odcisk = (k?: string) => {
  if (!k) return undefined;
  if (md5.has(k)) return md5.get(k);
  const f = (HERBY[k] as { uri?: string })?.uri;
  const h = f && existsSync(f) ? createHash("md5").update(readFileSync(f)).digest("hex") : undefined;
  md5.set(k, h ?? ""); return h;
};
const arg = (n: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : undefined; };
interface Wynik { rezerwy: string; pierwsza: string; kluczRez?: string; kluczPierwszej?: string; problem: string; sciezka: string }
const wyniki = new Map<string, Wynik>();
let nRez = 0; const rez = new Set<string>();
const SZYBKO = process.argv.includes("--szybko");
type KlubT = Pick<Klub, "nazwa" | "herb">;
const swiaty: [string, KlubT[]][] = SZYBKO
  ? SCIEZKI.map((sc) => [sc.nazwa, sc.ligi.flatMap((l) => l.kluby.map((k) => ({ nazwa: k.nazwa, herb: (k as { herb?: string }).herb })))])
  : [];
const info = new Map<string, Wynik>();
function sprawdzSwiat(nazwaSc: string, kluby: KlubT[]) {
  const poNazwie = new Map<string, KlubT>(); for (const k of kluby) poNazwie.set(k.nazwa, k);
  for (const k of kluby) {
    const p = nazwaPierwszejDruzyny(k.nazwa); if (!p) continue;
    if (!rez.has(k.nazwa)) { rez.add(k.nazwa); nRez++; }
    if (wyniki.has(k.nazwa) || info.has(k.nazwa)) continue;
    const kr = kluczHerbu(k);
    const pk = poNazwie.get(p);
    const kp = pk ? kluczHerbu(pk) : (HERB_PO_NAZWIE[p] && HERBY[HERB_PO_NAZWIE[p]] ? HERB_PO_NAZWIE[p] : undefined);
    if (!kp && !kr) { info.set(k.nazwa, { rezerwy: k.nazwa, pierwsza: p, problem: "oba bez oryginału — wspólny emblemat generowany (zgodne z zasadą)", sciezka: nazwaSc }); continue; }
    let problem = "";
    if (!kp) problem = pk ? "pierwsza drużyna bez herbu, rezerwy z herbem" : "pierwszej drużyny brak w świecie i w mapie nazw (herb rezerw własny)";
    else if (!kr) problem = "rezerwy bez herbu, pierwsza drużyna z herbem";
    else if (kr !== kp && odcisk(kr) !== odcisk(kp)) problem = "inny plik herbu niż pierwsza drużyna";
    if (problem) wyniki.set(k.nazwa, { rezerwy: k.nazwa, pierwsza: p, kluczRez: kr, kluczPierwszej: kp, problem, sciezka: nazwaSc });
  }
}
if (SZYBKO) for (const [n, k] of swiaty) sprawdzSwiat(n, k);
else for (const sc of SCIEZKI) sprawdzSwiat(sc.nazwa, Object.values(nowaGra("Test", sc).kluby));
console.log(`Drużyn rezerw w światach gry: ${nRez}; naruszeń zasady „herb pierwszej drużyny”: ${wyniki.size}`);
const grupy = new Map<string, Wynik[]>();
for (const w of wyniki.values()) { const g = grupy.get(w.problem) ?? []; g.push(w); grupy.set(w.problem, g); }
for (const [p, l] of grupy) { console.log(`\n${p}: ${l.length}`); for (const w of l) console.log(`  ${w.rezerwy} → ${w.pierwsza}  [rez: ${w.kluczRez ?? "—"}, 1.: ${w.kluczPierwszej ?? "—"}]  (${w.sciezka})`); }
if (info.size) { console.log(`\nInformacyjnie — ${[...info.values()][0].problem}: ${info.size}`); for (const w of info.values()) console.log(`  ${w.rezerwy} → ${w.pierwsza}  (${w.sciezka})`); }
const plik = arg("--json"); if (plik) writeFileSync(plik, JSON.stringify([...wyniki.values()], null, 1));
if (wyniki.size) process.exitCode = 1;
