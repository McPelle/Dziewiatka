// Sesja 2: 4 kariery (menedżer, zawodnik, własny klub, hala/plaża) ze startem z zapisu 2.1.18 — 2 sezony gry; tryb „ciagly” gra bez
// przerwy, tryb „zapisy” na koniec każdego miesiąca zapisuje (JSON jak autozapis) i wczytuje (ui/zapis zapisZTekstu — migracje,
// przygotuj). Każdy dzień z tym samym ziarnem w obu trybach (ustawZiarno: Math.random, Date.now). Wynik: skrót stanu na koniec
// każdego miesiąca → porównanie dwóch przebiegów (porownajKariery.mjs): 0 różnic = zapis i wczytanie nie zmieniają gry.
//   npx tsx scripts/zapis-migracje/czteryKariery.ts <menedzer|zawodnik|wlasnyKlub|halaPlaza> <ciagly|zapisy> <wyj.json> [sezony=2]
import { ustawZiarno, hash } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import zlib from "node:zlib";
import * as Z from "../../src/ui/zapis";
import { dalejDzien } from "../../src/engine/dzien";
import { dalejDzienZawodnika, mojZawodnik } from "../../src/engine/karieraZawodnika";
import { nowySezon } from "../../src/engine/sezon";
import { dataGry } from "../../src/engine/extranet";
import { zastosujZakladanie } from "../../src/engine/zakladanieKlubu";
import { przejdzDoDyscypliny } from "../../src/engine/futsalPlaza/glowna";
import type { StanGry } from "../../src/engine/types";

const [kariera, tryb, wyj, sezT = "2"] = process.argv.slice(2); const SEZ = Number(sezT);
const kz = kariera === "zawodnik" || kariera === "halaPlaza";
const KAT = process.env.DZ_STARE_ZAPISY || path.join(os.tmpdir(), "dz-stare-zapisy");
const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
ustawZiarno(2118);
let s = cisza(() => Z.zapisZTekstu(zlib.gunzipSync(fs.readFileSync(path.join(KAT, `2.1.18-${kz ? "zawodnik" : "menedzer"}.json.gz`))).toString("utf8")));
if (kariera === "wlasnyKlub") cisza(() => zastosujZakladanie(s, s.mojKlub, { forma: "spzoo", obiekt: "budowa", kadra: "otwarty", sztab: "sam" }));
if (kariera === "halaPlaza") { const z = mojZawodnik(s)!; const k = z.klubId ? s.kluby[z.klubId] : undefined; if (k) k.zawodnicy = k.zawodnicy.filter((x) => x !== z.id); z.klubId = undefined; cisza(() => przejdzDoDyscypliny(s, z.id, "futsal")); }
// start obu trybów z tego samego zapisu po przygotowaniu (wczytanie raz — jak gracz po aktualizacji)
s = cisza(() => Z.zapisZTekstu(JSON.stringify(s)));
// skrót stanu niezależny od kolejności kluczy (kolejność pól obiektu to nie stan gry: np. uraz usunięty i dodany na nowo)
// kolnierzSol (pamięć rozstrzygnięcia kołnierzy, tylko grafika strojów) poza skrótem: nowe kluby z przełomu dostają ją
// dopiero przy wczytaniu (ui/zapisKolnierze → kolnierzeSwiata) — zgłoszone do obszaru strojów, bez wpływu na grę
const kanon = (x: unknown): string => JSON.stringify(x, (_k, v) => _k === "kolnierzSol" ? undefined : v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v);
const skroty: { miesiac: string; hasz: number; kb: number }[] = []; let d = 0, sezonow = 0;
const miesiac = (x: StanGry) => { const t = dataGry(x); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}`; };
let m0 = miesiac(s); const t0 = Date.now();
const MAX = Number(process.env.DZ_MAX_DNI || 900); // DZ_MAX_DNI: krótki przebieg (tester, sekcja 263)
while (sezonow < SEZ && d < MAX) {
  ustawZiarno(2118_000 + d);
  if (s.koniecSezonu) { cisza(() => (kz ? dalejDzienZawodnika(s) : nowySezon(s))); if (!kz) s.koniecSezonu = false; sezonow++; }
  else cisza(() => (kz ? dalejDzienZawodnika(s) : dalejDzien(s)));
  d++;
  if (process.env.DZ_DNI && d <= Number(process.env.DZ_DNI)) { const t = JSON.stringify(s); fs.appendFileSync(wyj + ".dni", `${d} ${hash(kanon(s))}\n`); if (Number(process.env.DZ_DNI) === d) fs.writeFileSync(wyj + ".dzien.json", t); } // diagnoza: skrót każdego dnia
  const m = miesiac(s);
  if (process.env.DZ_RT_DZIEN && Number(process.env.DZ_RT_DZIEN) === d) s = JSON.parse(JSON.stringify(s)); // diagnoza: sama kopia JSON w dniu d (pamięć modułów)
  if (m !== m0) {
    Z.doZapisu(s); // oba tryby: zegar sprzętu w stanie (tylko zapis — bez wpływu na grę), skróty porównywalne
    if (tryb === "zapisy") { ustawZiarno(9_000_000 + d); s = process.env.DZ_SUROWO ? JSON.parse(JSON.stringify(s)) : cisza(() => Z.zapisZTekstu(JSON.stringify(s))); } // jak autozapis (zapisz → doZapisu)
    const t = JSON.stringify(s); skroty.push({ miesiac: m0, hasz: hash(kanon(s)), kb: Math.round(t.length / 1024) });
    if (process.env.DZ_ZRZUT && Number(process.env.DZ_ZRZUT_NR ?? 0) === skroty.length - 1) fs.writeFileSync(process.env.DZ_ZRZUT, t); // diagnoza: pełny stan miesiąca nr
    m0 = m;
  }
}
fs.writeFileSync(wyj, JSON.stringify({ kariera, tryb, dni: d, sezonow, s: Math.round((Date.now() - t0) / 1000), skroty }));
console.log(`${kariera} ${tryb}: ${d} dni, ${sezonow} sezony, ${skroty.length} miesięcy`);
