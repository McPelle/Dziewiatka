// Sesja 7: każda osoba unikalna — 10 sezonów w obu trybach, 0 imienników (ta sama para imię + nazwisko u różnych DNA)
// i 0 powtórzeń DNA (to samo DNA u różnych osób) we wszystkich grupach: zawodnicy, juniorzy, sztaby, sędziowie, ludzie świata…
//   npx tsx scripts/latka19/imiennicy10.ts [--sezony 10]
import { symuluj, type Tryb } from "../latka167/symulacja";
import { kazdaOsoba } from "../../src/engine/dna";
import type { StanGry } from "../../src/engine/types";
const SEZ = Number(process.argv[process.argv.indexOf("--sezony") + 1]) || 10;
function policz(s: StanGry) {
  // imiennik = ta sama para imię + nazwisko u ≥2 różnych osób, z których co najmniej jedna jest generowana; dwie PRAWDZIWE osoby
  // o tym samym imieniu i nazwisku (np. dwóch piłkarzy Michał Nalepa, ur. 1993 i 1995) to fakt z danych — liczone osobno
  const imie = new Map<string, { gen: Set<number>; real: Set<number> }>(), dna = new Map<number, Set<string>>(); let osob = 0;
  kazdaOsoba(s, (x) => {
    const o = x as { dna?: number; imie?: string; nazwisko?: string; realny?: boolean; real?: boolean };
    if (typeof o.imie !== "string" || typeof o.nazwisko !== "string" || typeof o.dna !== "number") return;
    const k = `${o.imie.trim()} ${o.nazwisko.trim()}`; osob++;
    const e = imie.get(k) ?? imie.set(k, { gen: new Set(), real: new Set() }).get(k)!; (o.realny || o.real ? e.real : e.gen).add(o.dna);
    (dna.get(o.dna) ?? dna.set(o.dna, new Set()).get(o.dna)!).add(k);
  });
  for (const e of imie.values()) for (const d of e.real) e.gen.delete(d); // kopia prawdziwej osoby bez znacznika w innej strukturze
  const dI = [...imie.entries()].filter(([, e]) => e.gen.size + (e.real.size ? 1 : 0) > 1 && e.gen.size > 0);
  const prawdziwi = [...imie.values()].filter((e) => e.real.size > 1 && !e.gen.size).length;
  const dD = [...dna.values()].filter((v) => v.size > 1).length;
  return { osob, dI, dD, prawdziwi };
}
(async () => {
  let zle = 0;
  for (const tryb of ["menedzer", "zawodnik"] as Tryb[]) {
    const p = await symuluj(tryb, { sezony: SEZ, ziarno: 1919 });
    const w = policz(p.s);
    console.log(`${tryb}: ${SEZ} sezonów, ${w.osob} wpisów osób, imienników ${w.dI.length}, powtórzeń DNA ${w.dD} (prawdziwi imiennicy z danych: ${w.prawdziwi})${w.dI.length ? ` — np. ${w.dI.slice(0, 4).map(([k]) => k).join(", ")}` : ""}`);
    zle += w.dI.length + w.dD;
  }
  console.log(zle ? "BŁĄD" : "OK — każda osoba unikalna"); if (zle) process.exitCode = 1;
})();
