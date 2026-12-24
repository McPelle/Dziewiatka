// P1 (sesja 5, 2.1.23): specjaliści poza piramidą — stary zapis bez pola i brak dublowania osób.
//   npx tsx scripts/audyt-szkolenia/sztabPozaPiramida.ts [zapis_menedzer.json.gz] [--sezony 3]
//  Z1 zapis 2.1.19 (bez s.sztabPozaPiramida) wczytuje się i przechodzi przełomy sezonu bez błędu.
//  Z2 po każdym przełomie: każda osoba (id) jest w dokładnie jednym miejscu — etat klubu, rynek sztabu (sztabWolni)
//     albo poza piramidą; wracający z zagranicy/kadry nie dubluje się z rynkiem ani z klubem.
//  Z3 poza piramidą: id, imię i nazwisko zachowane od wyjścia do powrotu (ta sama osoba na rynku).
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { przygotujZTekstu } from "../../src/ui/zapis";
import { nowySezon } from "../../src/engine/sezon";
import type { Pracownik, StanGry } from "../../src/engine/types";

const log = console.log; console.log = () => {}; console.warn = () => {};
const wyn: boolean[] = []; const ok = (k: string, w: boolean, o: string) => { wyn.push(w); log(`${w ? "✓" : "✗"} ${k}: ${o}`); };
const argv = process.argv.slice(2);
const plik = argv.find((a, i) => !a.startsWith("--") && argv[i - 1] !== "--sezony") ?? "scripts/parytet-trybow/dane/zapis2119_menedzer.json.gz";
const SEZONY = Number(argv[argv.indexOf("--sezony") + 1] ?? 3) || 3;
ustawZiarno(2119);
const t = plik.endsWith(".gz") ? gunzipSync(readFileSync(plik)).toString("utf8") : readFileSync(plik, "utf8");
const bylo = (JSON.parse(t) as StanGry).sztabPozaPiramida;
const r = przygotujZTekstu(t) as unknown as { s?: StanGry }; const s = (r.s ?? r) as StanGry;
const kto = new Map<string, string>(); // id → imię i nazwisko przy pierwszym wyjściu
let blad = "", dubli = 0, przemian = 0, maxPoza = 0, wrocilo = 0;
const poprzedniPoza = new Set<string>();
try {
  for (let i = 0; i < SEZONY; i++) {
    nowySezon(s);
    const miejsca = new Map<string, string[]>();
    const dodaj = (p: Pracownik | undefined, gdzie: string) => { if (!p?.id) return; (miejsca.get(p.id) ?? miejsca.set(p.id, []).get(p.id)!).push(gdzie); };
    for (const k of Object.values(s.kluby)) for (const p of Object.values(k.sztab ?? {})) dodaj(p, `klub:${k.id}`);
    for (const p of s.sztabWolni ?? []) dodaj(p, "rynek");
    const poza = s.sztabPozaPiramida ?? []; maxPoza = Math.max(maxPoza, poza.length);
    for (const p of poza) { dodaj(p, "poza"); const n = `${p.imie} ${p.nazwisko}`; if (kto.has(p.id) && kto.get(p.id) !== n) przemian++; kto.set(p.id, n); }
    for (const id of poprzedniPoza) if (!poza.some((p) => p.id === id)) { wrocilo++; const gdzie = miejsca.get(id) ?? []; const p = [...(s.sztabWolni ?? []), ...Object.values(s.kluby).flatMap((k) => Object.values(k.sztab ?? {}))].find((x) => x?.id === id);
      if (p && kto.has(id) && kto.get(id) !== `${p.imie} ${p.nazwisko}`) przemian++; if (gdzie.length > 1) dubli++; }
    poprzedniPoza.clear(); for (const p of poza) poprzedniPoza.add(p.id);
    for (const [, g] of miejsca) if (g.length > 1) dubli++;
  }
} catch (e) { blad = (e as Error).message; }
ok("Z1 stary zapis bez pola sztabPozaPiramida", bylo === undefined && !blad, `pole w zapisie: ${bylo === undefined ? "brak" : "jest"}; ${SEZONY} przełomy ${blad ? `BŁĄD: ${blad}` : "bez błędu"}`);
ok("Z2 każda osoba w jednym miejscu (klub / rynek / poza piramidą)", dubli === 0, `dublowań ${dubli}; poza piramidą maks. ${maxPoza}, wróciło ${wrocilo}`);
ok("Z3 tożsamość zachowana poza piramidą i po powrocie", przemian === 0 && kto.size > 0, `osób poza piramidą ${kto.size}, zmian imienia ${przemian}`);
log(`\n${wyn.filter(Boolean).length}/${wyn.length} ✓`);
process.exit(wyn.every(Boolean) ? 0 : 1);
