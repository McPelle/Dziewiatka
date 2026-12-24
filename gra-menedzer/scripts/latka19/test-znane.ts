// Sesja 7 (przegląd kodu, 24.12): rozmiar s.unikalneOsoby.znane po sezonach i skrót bez zmiany wyników.
//   npx tsx scripts/latka19/test-znane.ts
// Dwa przebiegi z tego samego ziarna przez 6 przełomów: A — nowy format (skrót base36), B — po każdym przełomie lista
// przepisana na stary format (tablica liczb, jak w 2.1.19–2.1.20). Stan po każdym przełomie (bez samej listy) musi być identyczny.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowySezon } from "../../src/engine/sezon";
import { spakujZnane, rozpakujZnane } from "../../src/engine/osobyGenerowane/unikalnosc";
import type { StanGry } from "../../src/engine/types";

let bl = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bl++; };
type Zn = { unikalneOsoby?: { licznik: number; znane?: number[] | string } };
const zestaw = [0, 1, 7, 35, 36, 4294967295, 123456789, 7, 2 ** 31];
const sp = spakujZnane(zestaw), roz = rozpakujZnane(sp);
ok(roz.size === new Set(zestaw).size && [...new Set(zestaw)].every((d) => roz.has(d >>> 0)), `skrót ↔ zbiór: ten sam zbiór (${sp})`);
ok(rozpakujZnane([5, 9]).has(9) && rozpakujZnane("").size === 0 && spakujZnane([-1]) === (4294967295).toString(36), "stary format (tablica) czytany jak dotąd; pusty skrót; DNA ujemne → bez znaku");

const log = console.log; const cisza = <T>(f: () => T) => { console.log = () => {}; try { return f(); } finally { console.log = log; } };
const swiat = () => cisza(() => { ustawZiarno(4242); const s = nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === "krakow-i")!) as StanGry; if (!s.kluby[s.mojKlub]) s.mojKlub = s.ligi[2].kluby[0]; return s; });
const hasz = (s: StanGry) => { const k = structuredClone(s) as StanGry & Zn; delete k.unikalneOsoby?.znane; return createHash("sha1").update(JSON.stringify(k)).digest("hex").slice(0, 12); };
// przebiegi (każdy od tego samego ziarna): skrót / stary format / skrót z zapisem i wczytaniem po 3. przełomie
const SEZ = 6;
const przebieg = (stary: boolean, zapis: boolean) => {
  let s = swiat(); const h: string[] = []; let r = 0;
  for (let i = 0; i < SEZ; i++) {
    cisza(() => nowySezon(s));
    const z = (s as StanGry & Zn).unikalneOsoby!; if (stary) z.znane = [...rozpakujZnane(z.znane ?? [])];
    r = JSON.stringify(z.znane).length; h.push(hasz(s));
    if (zapis && i === 2) s = JSON.parse(JSON.stringify(s)) as StanGry;
  }
  return { h, r, n: rozpakujZnane((s as StanGry & Zn).unikalneOsoby!.znane!).size, rozm: JSON.stringify(s).length, sezon: s.sezon };
};
// każdy wariant w osobnym procesie (pamięć podręczna modułów silnika — dwa przebiegi w jednym procesie nie są porównywalne)
const W = process.env.ZNANE_WARIANT;
if (W) { log("@@" + JSON.stringify(przebieg(W === "B" || W === "D", W === "C" || W === "D"))); process.exit(0); }
type P = ReturnType<typeof przebieg>;
const uruchom = (w: string): P => { const r = spawnSync("npx", ["tsx", __filename], { encoding: "utf8", env: { ...process.env, ZNANE_WARIANT: w }, timeout: 900000, maxBuffer: 1 << 26 });
  const l = (r.stdout ?? "").split("\n").find((x) => x.startsWith("@@")); if (!l) { console.log(r.stderr?.slice(-800)); process.exit(1); } return JSON.parse(l.slice(2)) as P; };
const A = uruchom("A"), B = uruchom("B"), C = uruchom("C"), D = uruchom("D");
console.log(`   po ${SEZ} sezonach (${A.sezon}): znane ${A.n} DNA — skrót ${A.r} B, tablica ${B.r} B; zapis ${A.rozm} B (stary format ${B.rozm} B)`);
ok(A.h.every((h, i) => h === B.h[i]), `${SEZ} przełomów: stan identyczny w obu formatach po każdym przełomie (${A.h[SEZ - 1]})`);
ok(A.r * 1.8 < B.r, `skrót co najmniej ~1,8× mniejszy od tablicy (${A.r} vs ${B.r} B)`);
ok(A.n < 8000, `lista obejmuje tylko osoby obecne w świecie (${A.n} < 8000 — nie rośnie z sezonami)`);
// zapis → wczytanie (JSON) w połowie: ten sam wynik w obu formatach (sam JSON.parse w środku przebiegu gubi pamięć podręczną
// silnika przypiętą do obiektu stanu — to dotyczy obu formatów jednakowo; porównujemy skrót ze starym formatem po wczytaniu)
ok(C.h.every((h, i) => h === D.h[i]), `zapis → wczytanie (po 3. przełomie) → dalej: stan identyczny dla skrótu i starego formatu (${C.h[SEZ - 1]})`);
console.log(`   (informacyjnie: wczytanie w środku przebiegu vs bez zapisu — ${A.h.every((h, i) => h === C.h[i]) ? "identyczne" : "różne także w starym formacie: " + (A.h.every((h, i) => h === D.h[i]) ? "NIE" : "tak")})`);
console.log(bl ? `BŁĘDY: ${bl}` : "OK — skrót znanych DNA bez zmiany wyników"); if (bl) process.exitCode = 1;
