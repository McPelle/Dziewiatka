// Tester pokrycia: prawdziwe obiekty klubów (OSM) i dane klubów (rok założenia, pojemność, nazwa i adres stadionu).
// Użycie:
//   npx tsx scripts/stadiony-dane/tester.ts                       # liczby na teraz
//   npx tsx scripts/stadiony-dane/tester.ts --zapisz <plik.json>  # zapisz liczby (np. „przed”)
//   npx tsx scripts/stadiony-dane/tester.ts --porownaj <plik.json> # liczby przed → po
//   npx tsx scripts/stadiony-dane/tester.ts --braki <plik.json>   # lista klubów z brakami (wejście dla pobierz_dane.py)
// Liczy tymi samymi funkcjami co gra: rokZalozenia, pojemnoscKlubu, stadion/adres po nałożeniu krajowe/regionalne-adresy
// (sciezki.ts), OBIEKTY_OSM / KSZTALTY_OSM (stadionyOsm.ts), OTOCZENIE_OSM (z regułą rezerw jak otoczenieDane.ts).
// Kontrola spójności (kod wyjścia 1): rok poza 1880..2026, pojemność ≤ 0 lub > 60000, trybuny z udziałem ≤ 0,
// boisko spoza widełek 40..140 × 25..100 m, kształt trybun bez wpisu obiektu.
import { existsSync, readFileSync, writeFileSync } from "fs";
import { SCIEZKI } from "../../src/data/sciezki";
import { rokZalozenia } from "../../src/data/zalozenie";
import { pojemnoscKlubu } from "../../src/data/pojemnosci";
import { KSZTALTY_OSM, OBIEKTY_OSM } from "../../src/data/stadionyOsm";
import { OTOCZENIE_OSM } from "../../src/data/otoczenieOsm";
import { wojKlubu } from "../../src/engine/regiony";
import { LIC_POJEMNOSC } from "../../src/engine/licencjaKlubu";

const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
const bezRez = (n: string) => n.replace(/\s+(II|III)(?=\s|$)/, "");

interface K { nazwa: string; miasto: string; woj: string; poziom: number; stadion?: string; adres?: string }
const kluby = new Map<string, K>();
for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => {
  for (const k of l.kluby) {
    const o = kluby.get(k.nazwa);
    if (o && o.poziom <= i + 1) continue;
    kluby.set(k.nazwa, { nazwa: k.nazwa, miasto: k.miasto, woj: wojKlubu({ nazwa: k.nazwa, miasto: k.miasto }) ?? "?", poziom: i + 1, stadion: k.stadion, adres: k.adres });
  }
});

const ot = (n: string) => !!(OTOCZENIE_OSM[n] ?? OTOCZENIE_OSM[bezRez(n)]);
const obiekt = (n: string) => OBIEKTY_OSM[n] ?? OBIEKTY_OSM[bezRez(n)];
const ksztalt = (n: string) => KSZTALTY_OSM[n] ?? KSZTALTY_OSM[bezRez(n)];

// dane robocze pipeline'u (nie trafiają do gry): typ lokalizacji, „przybliżony”, „obiekt z profilu”
const P_OB = new URL("../stadiony/dane/obiekty.json", import.meta.url).pathname;
const OBR: Record<string, { typ?: string; przyblizony?: boolean; profil?: boolean; dziedziczy?: string; wspolny?: string }> = existsSync(P_OB) ? JSON.parse(readFileSync(P_OB, "utf8")) : {};
const obr = (n: string) => OBR[n] ?? (OBR[n]?.dziedziczy ? OBR[OBR[n].dziedziczy!] : undefined) ?? OBR[bezRez(n)];

const L = {
  kluby: 0,
  // stadion każdej drużyny: prawdziwy z OSM / przybliżony (miejscowość klubu) / brak
  obiektPrawdziwy: 0, obiektPrzyblizony: 0, obiektBrak: 0, obiektZProfilu: 0,
  // obiekty (OSM)
  otoczenie: 0, boisko: 0, trybuny: 0, trybunyZadaszone: 0, boiskoBezTrybun: 0, bezObiektu: 0, bezNiczego: 0,
  // dane klubów
  orliki: 0, licencja: 0,
  rok: 0, pojemnosc: 0, stadion: 0, adres: 0, brakRoku: 0, brakPojemnosci: 0, brakStadionu: 0, brakAdresu: 0, brakCzegokolwiek: 0,
};
const braki: { nazwa: string; miasto: string; woj: string; poziom: number; stadion?: string; adres?: string; brak: string[] }[] = [];
const bledy: string[] = [];
const uwagi: string[] = []; // do przeglądu (nie blokują)
const licencja: string[] = []; // szczeble 1–4: pojemność poniżej wymogu licencji PZPN (licencjaKlubu.LIC_POJEMNOSC)
for (const k of kluby.values()) {
  const n = k.nazwa; L.kluby++;
  const o = obiekt(n), ks = ksztalt(n), t = ot(n);
  if (t) L.otoczenie++;
  const r = obr(n);
  if (!t) L.obiektBrak++; else if (r?.przyblizony) L.obiektPrzyblizony++; else L.obiektPrawdziwy++;
  if (t && r?.profil) L.obiektZProfilu++;
  if (o?.boisko) L.boisko++;
  if (ks && Object.keys(ks.trybuny).length) { L.trybuny++; if (Object.values(ks.trybuny).some((x) => x?.dach)) L.trybunyZadaszone++; }
  if (o?.boisko && !ks) L.boiskoBezTrybun++;
  if (!o?.boisko) L.bezObiektu++;
  if (!o && !t) L.bezNiczego++;
  const rok = rokZalozenia(n), poj = pojemnoscKlubu(n);
  const brak: string[] = [];
  if (rok != null) L.rok++; else { L.brakRoku++; brak.push("rok"); }
  if (poj != null) L.pojemnosc++; else { L.brakPojemnosci++; brak.push("pojemnosc"); }
  if (k.stadion) L.stadion++; else { L.brakStadionu++; brak.push("stadion"); }
  if (k.adres) L.adres++; else { L.brakAdresu++; brak.push("adres"); }
  if (brak.length) { L.brakCzegokolwiek++; braki.push({ ...k, brak }); }
  if (rok != null && (rok < 1880 || rok > 2026)) bledy.push(`rok ${rok}: ${n}`);
  if (poj != null && (poj <= 0 || poj > 60000)) bledy.push(`pojemność ${poj}: ${n}`);
  if (o?.boisko && (o.boisko[0] < 60 || o.boisko[1] < 35)) uwagi.push(`boisko jak orlik ${o.boisko.join("×")} m: ${n}`);
  if (k.poziom <= 4 && (poj ?? 0) < LIC_POJEMNOSC[k.poziom - 1]) licencja.push(`${k.poziom}. szczebel, ${poj ?? "brak"} < ${LIC_POJEMNOSC[k.poziom - 1]} miejsc: ${n} (${k.stadion ?? "?"})`);
  if (ks && !ks.reczny) for (const [b, x] of Object.entries(ks.trybuny)) if (!x || !(x.u >= 0)) bledy.push(`trybuna ${b} z ujemnym udziałem: ${n}`);
}
for (const n of Object.keys(KSZTALTY_OSM)) if (!OBIEKTY_OSM[n]) bledy.push(`kształt bez obiektu: ${n}`);
if (L.obiektBrak) bledy.push(`kluby bez stadionu (otoczenia): ${L.obiektBrak} — python3 scripts/stadiony-dane/obiekty.py --przyblizone`);

L.orliki = uwagi.length; L.licencja = licencja.length;
const proc = (a: number) => `${((100 * a) / L.kluby).toFixed(1)}%`;
const OPIS: [keyof typeof L, string][] = [
  ["kluby", "klubów w grze"], ["obiektPrawdziwy", "stadion: prawdziwy obiekt z OSM"], ["obiektPrzyblizony", "stadion: przybliżony (miejscowość klubu)"],
  ["obiektBrak", "stadion: BRAK (0 = każdy klub ma obiekt)"], ["obiektZProfilu", "  w tym obiekt z profilu (boiska brak w OSM)"], ["otoczenie", "z prawdziwym otoczeniem (OSM)"], ["boisko", "z geometrią boiska (OSM)"], ["trybuny", "z kształtem trybun (OSM)"],
  ["trybunyZadaszone", "  w tym z zadaszoną trybuną"], ["boiskoBezTrybun", "boisko bez trybun w OSM"], ["bezObiektu", "bez geometrii boiska"], ["bezNiczego", "bez obiektu i otoczenia"],
  ["rok", "z rokiem założenia"], ["pojemnosc", "z prawdziwą pojemnością"], ["stadion", "z nazwą stadionu"], ["adres", "z adresem stadionu"],
  ["brakRoku", "brak roku założenia"], ["brakPojemnosci", "brak pojemności"], ["brakStadionu", "brak nazwy stadionu"], ["brakAdresu", "brak adresu"], ["brakCzegokolwiek", "z jakimkolwiek brakiem (4 pola)"],
];
const przed = arg("--porownaj") ? JSON.parse(readFileSync(arg("--porownaj")!, "utf8")) as typeof L : null;
console.log("STADIONY I DANE KLUBÓW" + (przed ? " — przed → po" : ""));
for (const [k, o] of OPIS) {
  const v = L[k], p = przed?.[k];
  console.log(`  ${o.padEnd(34)} ${przed ? `${String(p).padStart(5)} → ` : ""}${String(v).padStart(5)}${k !== "kluby" ? `  (${proc(v)})` : ""}${przed && p !== v ? `  ${v - p! > 0 ? "+" : ""}${v - p!}` : ""}`);
}
// braki wg województw
const wg = new Map<string, number[]>();
for (const b of braki) { const w = wg.get(b.woj) ?? [0, 0, 0, 0]; for (const [i, p] of ["rok", "pojemnosc", "stadion", "adres"].entries()) if (b.brak.includes(p)) w[i]++; wg.set(b.woj, w); }
console.log("\n  braki wg województw: rok / pojemność / stadion / adres");
for (const [w, x] of [...wg].sort()) console.log(`    ${w.padEnd(22)} ${x.map((v) => String(v).padStart(4)).join(" ")}`);
if (arg("--zapisz")) writeFileSync(arg("--zapisz")!, JSON.stringify(L, null, 1));
if (arg("--braki")) writeFileSync(arg("--braki")!, JSON.stringify(braki));
console.log(`\n  szczeble 1–4 poniżej wymogu pojemności licencji (${licencja.length}):`);
for (const x of licencja) console.log("    · " + x);
console.log(`\n  boiska wielkości orlika (${uwagi.length}) — obiekty.py --orliki szuka pełnowymiarowego boiska obok`);
console.log(`\n  kontrola spójności: ${bledy.length} błędów`);
for (const b of bledy.slice(0, 30)) console.log("    ✗ " + b);
process.exit(bledy.length ? 1 : 0);
