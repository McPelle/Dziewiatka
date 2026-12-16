// Test determinizmu i stałego DNA personelu: dwa przebiegi tej samej kariery (to samo ziarno) → identyczny stan po N dniach,
// a każda osoba personelu (s.personel, Klub.sztab, życie klubu, murawa) ma przez cały czas jedno i to samo DNA.
//   npx tsx scripts/sztab/determinizm.ts [--dni 60] [--poziomy 1,4,8] [--ziarno 77]
import "../testy-gry/srodowisko";
import { createHash } from "node:crypto";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { nowaGra } from "../../src/engine/swiat";
import { dalejDzien } from "../../src/engine/dzien";
import { zapewnijDna } from "../../src/engine/dna";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const DNI = Number(arg("dni", "60")), ZIARNO = Number(arg("ziarno", "77"));
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const bledy: string[] = [];

/** Wszystkie wystąpienia osób personelu: klucz tożsamości → zbiór DNA (z każdej struktury). */
function dnaPersonelu(s: StanGry): Map<string, Set<number>> {
  const m = new Map<string, Set<number>>();
  // klucz: id osoby (dwie różne osoby mogą mieć to samo imię i nazwisko — np. koordynator akademii i analityk danych), bez id — imię i nazwisko
  const dodaj = (o?: { id?: string; imie?: string; nazwisko?: string; dna?: number }) => { if (!o?.nazwisko || o.dna == null) return; const k = o.id ? `${o.imie} ${o.nazwisko} [${o.id}]` : `${o.imie} ${o.nazwisko}`; (m.get(k) ?? m.set(k, new Set()).get(k)!).add(o.dna); };
  for (const o of s.personel?.osoby ?? []) dodaj(o);
  const k = s.kluby[s.mojKlub]; for (const p of Object.values(k.sztab ?? {})) dodaj(p);
  for (const o of (s as { zycieKlubu?: { osoby?: { imie?: string; nazwisko?: string; dna?: number }[] } }).zycieKlubu?.osoby ?? []) if ((s.personel?.osoby ?? []).some((p) => p.id === (o as { id?: string }).id)) dodaj(o);
  const g = (s as { murawa?: { greenkeeper?: { imie?: string; nazwisko?: string; dna?: number } } }).murawa?.greenkeeper; if (g && (s.personel?.osoby ?? []).some((p) => p.nazwisko === g.nazwisko && p.imie === g.imie)) dodaj(g);
  return m;
}

let NR = 0;
function przebieg(poziom: number): { hasz: string; zmianDna: number; historia: Map<string, Set<number>>; osob: number } {
  ustawZiarno(ZIARNO);
  const s = cisza(() => nowaGra("Trener"));
  const liga = s.ligi.find((l) => l.poziom === poziom) ?? s.ligi[0];
  cisza(() => rozpocznijKariere(s, liga.kluby[2] ?? liga.kluby[0]));
  const historia = new Map<string, Set<number>>();
  let zmianDna = 0;
  for (let d = 0; d < DNI; d++) {
    cisza(() => dalejDzien(s));
    zmianDna += zapewnijDna(s as never) - 0; // po dniu strażnik nie powinien już niczego zmieniać
    for (const [k, v] of dnaPersonelu(s)) { const h = historia.get(k) ?? historia.set(k, new Set()).get(k)!; for (const x of v) h.add(x); }
  }
  const hasz = createHash("sha1").update(JSON.stringify(s)).digest("hex");
  if (process.env.DET_ZRZUT) require("node:fs").writeFileSync(`${process.env.DET_ZRZUT}_${poziom}_${++NR}.json`, JSON.stringify(s));
  return { hasz, zmianDna, historia, osob: s.personel?.osoby.length ?? 0 };
}

// Każdy przebieg w osobnym procesie: stan modułów (pamięci podręczne generatorów) nie przecieka między przebiegami.
// (W jednym procesie drugi przebieg różni się dziś tylko pytaniami konferencji — pamięć modułu konferencji, poza tym modułem.)
const jeden = arg("jeden", "");
if (jeden) {
  const r = przebieg(Number(jeden));
  console.log("WYNIK " + JSON.stringify({ hasz: r.hasz, zmianDna: r.zmianDna, osob: r.osob, wiele: [...r.historia].filter(([, v]) => v.size > 1).map(([k, v]) => `${k}: ${v.size}`) }));
  process.exit(0);
}
const { execFileSync } = require("node:child_process") as typeof import("node:child_process");
const uruchom = (poziom: number) => {
  const out = execFileSync("npx", ["tsx", __filename, "--jeden", String(poziom), "--dni", String(DNI), "--ziarno", String(ZIARNO)], { encoding: "utf8", maxBuffer: 1 << 26, env: { ...process.env, DET_ZRZUT: "" } });
  const w = out.split("\n").find((l) => l.startsWith("WYNIK "));
  if (!w) throw new Error("brak wyniku przebiegu: " + out.slice(-500));
  return JSON.parse(w.slice(6)) as { hasz: string; zmianDna: number; osob: number; wiele: string[] };
};
for (const poziom of arg("poziomy", "1,4,8").split(",").map(Number)) {
  const a = uruchom(poziom), b = uruchom(poziom);
  console.log(`poziom ${poziom}: ${DNI} dni, personel ${a.osob}, hasz ${a.hasz.slice(0, 10)} / ${b.hasz.slice(0, 10)}, zmiany DNA po dniu ${a.zmianDna}, osób z >1 DNA ${a.wiele.length}`);
  if (a.hasz !== b.hasz) bledy.push(`poziom ${poziom}: dwa przebiegi tej samej kariery dają różny stan`);
  if (a.zmianDna) bledy.push(`poziom ${poziom}: zapewnijDna po dniu zmienił ${a.zmianDna} DNA`);
  for (const k of a.wiele) bledy.push(`poziom ${poziom}: ${k} różnych DNA`);
}
console.log(bledy.length ? `✗ błędy:\n  ${bledy.slice(0, 30).join("\n  ")}` : "✓ determinizm i stałe DNA personelu");
process.exit(bledy.length ? 1 : 0);
