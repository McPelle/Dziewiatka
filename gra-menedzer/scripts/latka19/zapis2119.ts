// Sesja 7 (2.1.21): zgodność starych zapisów po zmianie id osoby świata (klucz + zakres + imię). Zapis z 2.1.19 → wczytanie na tej
// wersji → dni gry i przełom sezonu: 0 zmienionych id / imion osób już obsadzonych, 0 osieroconych slotów, 0 duplikatów osób.
// Zapisy tworzy się w drzewie 2.1.19 (git worktree origin/claude/zrodla-gry): symuluj(tryb, { sezony: 2, ziarno: 2119 }) → JSON.stringify(s).
//   npx tsx scripts/latka19/zapis2119.ts <zapis_menedzer.json[.gz]> [<zapis_zawodnik.json[.gz]> …]
// Zapisy wzorcowe 2.1.19 (generowane, nie do gry): scripts/parytet-trybow/dane/zapis2119_{menedzer,zawodnik}.json.gz — sekcja parytetu.
import { ustawZiarno } from "../testy-gry/srodowisko";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { StanGry } from "../../src/engine/types";
import { przygotujZTekstu } from "../../src/ui/zapis";
import { dalejDzien } from "../../src/engine/dzien";
import { nowySezon } from "../../src/engine/sezon";
import { duplikatyOsob } from "../../src/engine/osobyGenerowane/unikalnosc";
import { zbierz } from "../../src/engine/osobyGenerowane/indeks";
let bl = 0; const ok = (w: boolean, o: string) => { console.log(`${w ? "✓" : "✗"} ${o}`); if (!w) bl++; };
type L = { osoby: Record<string, { imie: string; nazwisko: string; dna: number; zakres: string }>; sloty: Record<string, string>; zakresy: Record<string, number> };
const ludzie = (s: StanGry) => (s as unknown as { ludzieSwiata?: L }).ludzieSwiata;
const pliki = process.argv.slice(2); if (!pliki.length) { console.log("podaj pliki zapisów 2.1.19"); process.exit(1); }
ustawZiarno(2119);
for (const f of pliki) {
  const tekst = f.endsWith(".gz") ? gunzipSync(readFileSync(f)).toString("utf8") : readFileSync(f, "utf8"); const przed = JSON.parse(tekst) as StanGry; const L0 = ludzie(przed)!; let dup0: number | undefined;
  const imiona0 = new Map<number, string>(); for (const w of zbierz(przed as unknown as Record<string, unknown>, null)) if (typeof w.o.dna === "number") imiona0.set(w.o.dna >>> 0, `${w.o.imie} ${w.o.nazwisko}`);
  const log = console.log; console.log = () => {};
  let s: StanGry; try { const r = przygotujZTekstu(tekst) as unknown as { s?: StanGry }; s = (r.s ?? r) as StanGry; } finally { console.log = log; }
  // chronieni = osoby, których silnik nie wolno przemianować (zbierz z granicą licznika: zmien = false — widziane przez gracza, realne,
  // stałe); niewidoczni zawodnicy i sztaby mogą ustąpić imiennikom (polityka 2.1.19, sekcja 86 parytetu) — to nie błąd zgodności
  const licz = (s as unknown as { unikalneOsoby?: { licznik?: number } }).unikalneOsoby?.licznik ?? null;
  const chronieni = new Set(zbierz(s as unknown as Record<string, unknown>, licz).filter((w) => !w.zmien && typeof w.o.dna === "number").map((w) => w.o.dna! >>> 0));
  const spr = (etap: string) => {
    const L1 = ludzie(s)!; let zmien = 0, brak = 0;
    for (const [id, o] of Object.entries(L0.osoby)) { const n = L1.osoby[id]; if (!n) { if (!L1.osoby[id] && Object.values(L1.osoby).some((x) => x.dna === o.dna)) brak++; continue; } if (n.imie !== o.imie || n.nazwisko !== o.nazwisko || n.dna !== o.dna) zmien++; }
    const sier = Object.entries(L1.sloty).filter(([, id]) => !L1.osoby[id]).length;
    const nowe = Object.values(L1.osoby).filter((o) => L0.zakresy[o.zakres] != null && !L0.osoby[Object.keys(L1.osoby).find((k) => L1.osoby[k] === o)!] && Object.values(L0.osoby).some((x) => x.dna === o.dna)).length;
    const d = duplikatyOsob(s); dup0 ??= d.duplikaty;
    // imiona wszystkich osób z DNA (zawodnicy, sztaby, sędziowie…) z zapisu — bez zmian (nikt istniejący nie jest przemianowany)
    // życie klubu: slot roli przy nowym sezonie tworzy osobę z tym samym DNA (stan także na czystej 2.1.19 — luka osobna, raportowana)
    let przem = 0, przemZycie = 0; for (const w of zbierz(s as unknown as Record<string, unknown>, null)) { const n0 = imiona0.get((w.o.dna ?? -1) >>> 0); if (n0 && chronieni.has((w.o.dna ?? -1) >>> 0) && n0 !== `${w.o.imie} ${w.o.nazwisko}`) { if (w.gdzie === "zycie") { przemZycie++; if (process.env.DBG) console.log("   zycie:", String((w.o as { id?: unknown }).id), n0, "→", `${w.o.imie} ${w.o.nazwisko}`, w.o.dna); continue; } przem++; if (process.env.DBG) console.log("   przem:", w.gdzie, n0, "→", `${w.o.imie} ${w.o.nazwisko}`); } }
    ok(zmien === 0 && brak === 0 && nowe === 0 && sier === 0 && przem === 0 && d.dnaDuplikaty === 0,
      `${f.split("/").pop()} ${etap}: osoby z zapisu — zmienione ${zmien}, ta sama osoba pod nowym id ${brak + nowe}; osierocone sloty ${sier}; przemianowani chronieni (widziani, realni, stali) ${przem}; życie klubu (jak w 2.1.19, luka) ${przemZycie}; imiennicy ${d.duplikaty} (po wczytaniu ${dup0}), DNA ${d.dnaDuplikaty} (${Object.keys(L1.osoby).length} osób)`);
  };
  spr("po wczytaniu");
  console.log = () => {}; try { for (let i = 0; i < 10; i++) dalejDzien(s); } finally { console.log = log; }
  spr("po 10 dniach");
  console.log = () => {}; try { for (let i = 0; i < 400 && !s.koniecSezonu; i++) dalejDzien(s); if (s.koniecSezonu) nowySezon(s); } finally { console.log = log; }
  spr("po przełomie sezonu");
}
console.log(bl ? `BŁĘDY: ${bl}` : "OK — stare zapisy 2.1.19: istniejące osoby świata bez zmian id i imion"); if (bl) process.exitCode = 1;
