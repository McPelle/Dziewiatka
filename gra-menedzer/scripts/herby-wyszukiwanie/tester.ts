// Tester wyszukiwania herbów klubów świata gry (ui/herbKlucz.ts — jedna funkcja kluczHerbu dla Herb.tsx, scen 3D, motywu, mapy).
// Buduje świat nowej kariery (engine/swiat: nowaGra — ten sam generator co ekran „Nowa kariera”) dla KAŻDEJ ścieżki
// (16 województw: IV liga → klasa C, rezerwy, ligi krajowe) i dla każdego polskiego klubu sprawdza:
//   • oryginał — kluczHerbu daje klucz, którego plik PNG istnieje na dysku,
//   • ZAŚLEPKA MIMO ORYGINAŁU — kluczHerbu nic nie daje (Herb.tsx rysuje emblemat gry), choć oryginał JEST w danych:
//     pole `herb`, herbyNazwy (HERB_PO_NAZWIE, z oryginałami herbyOryginalyNazwy i województwami z generatora),
//     herbyZagraniczne (HERBY_DODATKOWE) — po nazwie dokładnej, znormalizowanej (wielkość liter, diakrytyki, interpunkcja),
//     dla rezerw po nazwie pierwszej drużyny,
//   • bez oryginału — w danych nie ma żadnego herbu tego klubu (dozwolone, tylko raport).
// Wyrocznia „czy oryginał istnieje” jest napisana tu NIEZALEŻNIE od ui/herbKlucz.ts (własna normalizacja).
// Dla porównania liczy też, ile zaślepek dawała poprzednia kolejność (pole herb → herbyNazwy, bez HERBY_DODATKOWE i normalizacji).
// Obowiązkowo: 7 klubów klasy A (Tarnów IV) ze zgłoszenia gracza — każdy z oryginałem.
//   npx tsx scripts/herby-wyszukiwanie/tester.ts [--lista] [--sciezka tarnow-i]      EXIT 0 = zielono
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native)
import "../herby-brakujace/png"; // require("…png") → { uri } (przed danymi herbów)
import { existsSync } from "fs";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { HERBY } from "../../src/data/herby";
import { HERB_PO_NAZWIE } from "../../src/data/herbyNazwy";
import { HERB_NAZWY_ORYG } from "../../src/data/herbyOryginalyNazwy";
import { HERBY_DODATKOWE } from "../../src/data/herbyZagraniczne";
import { kluczHerbu } from "../../src/ui/herbKlucz";
import type { Klub } from "../../src/engine/types";

console.log = ((o) => (...a: unknown[]) => { if (typeof a[0] === "string" && a[0].startsWith("§")) o(String(a[0]).slice(1), ...a.slice(1)); })(console.log);
console.warn = () => {}; console.info = () => {};
const out = (t = "") => console.log("§" + t);
const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
const LISTA = process.argv.includes("--lista"), TYLKO = arg("--sciezka");

// ——— wyrocznia (niezależna od ui/herbKlucz.ts) ———
const plik = (k: string | undefined): boolean => { if (!k) return false; const f = (HERBY[k] as { uri?: string } | undefined)?.uri; return !!f && existsSync(f); };
const norm = (n: string) => n.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const PRAWNE = new Set(["ks", "lks", "gks", "mks", "mlks", "glks", "ulks", "luks", "guks", "uks", "lzs", "kks", "rks", "wks", "oks", "ts", "kp", "aks", "gts", "kts", "sks", "wts", "mgks", "gwks", "zks", "gkp", "fc", "klub", "sportowy"]);
const bezPrawnych = (z: string) => z.split(" ").filter((t) => !PRAWNE.has(t) && !/^(18|19|20)\d\d$/.test(t)).join(" ");
const pierwsza = (n: string) => { const r = /\s+(II|III|IV|2|3)(?=\s|\/|$)/; return r.test(n) ? n.replace("II/KS", "KS").replace(r, "").replace(/\s+/g, " ").trim() : null; };
const MAPY: [string, Record<string, string>][] = [["herbyNazwy", HERB_PO_NAZWIE], ["herbyOryginalyNazwy", HERB_NAZWY_ORYG], ["herbyZagraniczne", HERBY_DODATKOWE]];
const wgNorm = new Map<string, Set<string>>(), wgLuz = new Map<string, Set<string>>();
for (const [, m] of MAPY) for (const [n, k] of Object.entries(m)) {
  if (!plik(k)) continue;
  const z = norm(n); (wgNorm.get(z) ?? wgNorm.set(z, new Set()).get(z)!).add(k);
  const l = bezPrawnych(z); if (l && l !== z) (wgLuz.get(l) ?? wgLuz.set(l, new Set()).get(l)!).add(k);
}
/** Czy oryginalny herb tego klubu jest gdziekolwiek w danych? Zwraca opis trafienia albo null. */
function oryginalWDanych(k: Klub): string | null {
  if (plik(k.herb)) return `pole herb ${k.herb}`;
  const nazwy = [k.nazwa, pierwsza(k.nazwa)].filter(Boolean) as string[];
  for (const n of nazwy) for (const [zr, m] of MAPY) if (plik(m[n])) return `${zr}["${n}"]`;
  for (const n of nazwy) { const s = wgNorm.get(norm(n)); if (s?.size) return `nazwa znormalizowana „${norm(n)}” → ${[...s][0]}`; }
  return null;
}
/** Ta sama nazwa bez skrótu formy prawnej (KS/LKS/KP…) i ta sama miejscowość — to bywa INNY klub („KS Kamień” w wielkopolsce
 *  ≠ „KP Kamień” w śląskim), więc nie liczy się jako oryginał; tylko raport do ręcznej weryfikacji danych. */
function kandydatBezSkrotu(k: Klub): string | null {
  const m = norm(k.miasto ?? "");
  for (const n of [k.nazwa, pierwsza(k.nazwa)].filter(Boolean) as string[]) {
    const l = bezPrawnych(norm(n)); const s = wgLuz.get(l) ?? wgNorm.get(l);
    if (l && m && ` ${l} `.includes(` ${m} `) && s?.size === 1) return `„${l}” → ${[...s][0]}`;
  }
  return null;
}
/** Poprzednia kolejność (przed poprawką) — tylko do porównania w raporcie. */
function kluczStary(k: Klub): string | undefined {
  const p = pierwsza(k.nazwa);
  if (p && HERB_PO_NAZWIE[p] && HERBY[HERB_PO_NAZWIE[p]]) return HERB_PO_NAZWIE[p];
  if (k.herb && HERBY[k.herb]) return k.herb;
  const x = HERB_PO_NAZWIE[k.nazwa]; return x && HERBY[x] ? x : undefined;
}

// ——— przejście po światach wszystkich ścieżek ———
const PREF = (n: string) => n.split(" — ")[0].trim();
const sciezki = SCIEZKI.filter((s) => (TYLKO ? s.id === TYLKO : true));
const widziane = new Set<string>();
const wynik = { kluby: 0, oryginal: 0, bezOryginalu: 0, zaslepkaMimo: 0, bezPliku: 0, stareZaslepki: 0 };
const bledy: string[] = [], kandydaci: string[] = [], bez = new Map<string, string[]>(), naprawione: string[] = [];
const wojewodztwa = new Set<string>();
const swiatyKlubow = new Map<string, Klub>(); // nazwa → klub (do kontroli 7 klubów ze zgłoszenia)
const t0 = performance.now();
for (const sc of sciezki) {
  ustawZiarno(20261216);
  const s = nowaGra("Tester", sc);
  wojewodztwa.add(PREF(sc.nazwa));
  for (const liga of s.ligi) for (const id of liga.kluby) {
    const k = s.kluby[id]; if (!k || !k.prawdziwy) continue; // kluby wylosowane (fikcyjne nazwy) nie mają oryginału z definicji
    const klucz = `${k.nazwa}|${k.miasto}`; if (widziane.has(klucz)) continue; widziane.add(klucz);
    swiatyKlubow.set(k.nazwa, k);
    wynik.kluby++;
    const kh = kluczHerbu(k), dane = oryginalWDanych(k);
    if (kh && !plik(kh)) { wynik.bezPliku++; bledy.push(`${k.nazwa} (${liga.nazwa}): klucz ${kh} bez pliku PNG`); continue; }
    if (dane && !kluczStary(k)) { wynik.stareZaslepki++; naprawione.push(`${k.nazwa} (${liga.nazwa}) ← ${dane}`); }
    if (kh) { wynik.oryginal++; continue; }
    if (dane) { wynik.zaslepkaMimo++; bledy.push(`${k.nazwa} (${liga.nazwa}, ${PREF(sc.nazwa)}): zaślepka, a w danych ${dane}`); continue; }
    wynik.bezOryginalu++; const kb = kandydatBezSkrotu(k); if (kb) kandydaci.push(`${k.nazwa} (${liga.nazwa}) ? ${kb}`);
    const w = PREF(sc.nazwa); (bez.get(w) ?? bez.set(w, []).get(w)!).push(k.nazwa);
  }
}

// ——— 7 klubów ze zgłoszenia gracza (klasa A Tarnów IV) ———
const ZGLOSZENIE: [string, string][] = [
  ["LKS Rzuchowa", "5573"], ["LKS Szynwałd", "5672"], ["KS Koszyce Wielkie", "5569"], ["Pogórze Pleśna", "5666"],
  ["Tarnovia II Tarnów", HERB_PO_NAZWIE["Tarnovia Tarnów"]], ["GKS II Wierzchosławice", HERB_PO_NAZWIE["GKS Wierzchosławice"]], ["KS Radlna", "5570"],
];
out("=== Kluby ze zgłoszenia (Klasa A Tarnów IV) ===");
let zgl = 0;
for (const [n, ocz] of ZGLOSZENIE) {
  const k = swiatyKlubow.get(n) ?? ({ nazwa: n, miasto: "", herb: undefined } as unknown as Klub);
  const kh = kluczHerbu(k); const ok = !!kh && plik(kh) && kh === ocz;
  if (!ok) zgl++;
  out(`  ${ok ? "OK " : "BŁĄD"} ${n.padEnd(26)} → ${kh ?? "zaślepka"}${kh !== ocz ? ` (oczekiwano ${ocz})` : ""}${swiatyKlubow.has(n) ? "" : " — klubu nie ma w świecie!"}`);
  if (!swiatyKlubow.has(n) && !TYLKO) zgl++;
}

// straż: nie zgadujemy herbu po nazwie bez skrótu formy prawnej (inny klub, inne województwo)
const kamien = swiatyKlubow.get("KS Kamień");
if (kamien && kluczHerbu(kamien) === "nowy-sla-kp-kamien") { zgl++; out("  BŁĄD KS Kamień (wielkopolska) dostaje herb KP Kamień (śląskie)"); }

out(`\n=== Herby klubów świata gry (${sciezki.length} ścieżek, ${wojewodztwa.size} regionów, ${((performance.now() - t0) / 1000).toFixed(0)} s) ===`);
out(`klubów polskich (prawdziwych, bez powtórzeń): ${wynik.kluby}`);
out(`  oryginalny herb:                 ${wynik.oryginal}`);
out(`  ZAŚLEPKA MIMO ORYGINAŁU W DANYCH: ${wynik.zaslepkaMimo}   (przed poprawką: ${wynik.stareZaslepki})`);
out(`  klucz bez pliku PNG:             ${wynik.bezPliku}`);
out(`  bez oryginału w danych (emblemat gry w barwach klubu — dozwolone): ${wynik.bezOryginalu}`);
for (const [w, l] of [...bez].sort((a, b) => b[1].length - a[1].length)) out(`    ${w}: ${l.length}${LISTA ? " — " + l.join(" · ") : ""}`);
if (kandydaci.length) out(`  w tym z herbem klubu o tej samej nazwie bez skrótu formy prawnej (inny klub? do sprawdzenia, nie przypisywany): ${kandydaci.length}${LISTA ? "\n    " + kandydaci.join("\n    ") : ""}`);
if (naprawione.length) out(`\nNaprawione tą poprawką (przykłady${LISTA ? "" : ", 25 z " + naprawione.length}):\n  ${naprawione.slice(0, LISTA ? 1e9 : 25).join("\n  ")}`);
if (bledy.length) out(`\nBŁĘDY:\n  ${bledy.slice(0, LISTA ? 1e9 : 60).join("\n  ")}`);
const zle = wynik.zaslepkaMimo + wynik.bezPliku + zgl;
out(`\n${zle ? "CZERWONO" : "ZIELONO"}: zaślepek mimo oryginału ${wynik.zaslepkaMimo}, kluczy bez pliku ${wynik.bezPliku}, błędów zgłoszenia ${zgl}`);
process.exit(zle ? 1 : 0);
