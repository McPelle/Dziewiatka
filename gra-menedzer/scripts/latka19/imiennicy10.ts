// Sesja 7: każda osoba unikalna — 10 sezonów w obu trybach, 0 imienników (ta sama para imię + nazwisko u różnych DNA)
// i 0 powtórzeń DNA (to samo DNA u różnych osób) we wszystkich grupach: zawodnicy, juniorzy, sztaby, sędziowie, ludzie świata…
//   npx tsx scripts/latka19/imiennicy10.ts [--sezony 10]
import { symuluj, type Tryb } from "../latka167/symulacja";
import { duplikatyOsob } from "../../src/engine/osobyGenerowane/unikalnosc";
import type { StanGry } from "../../src/engine/types";
const SEZ = Number(process.argv[process.argv.indexOf("--sezony") + 1]) || 10;
function policz(s: StanGry) {
  // decyzja 23.12 wieczór: 0 imienników GLOBALNIE wśród osób generowanych (prawdziwi imiennicy z danych zostają), DNA globalnie;
  // zbieranie osób jak bariera unikalności (osobyGenerowane: trenerzy klubów AI, sztaby, sędziowie, komentatorzy, ludzie świata…)
  const d = duplikatyOsob(s);
  return { osob: d.osob, dI: d.przyklady.map((p) => [p, null] as const).slice(0, Math.max(d.duplikaty, 0)), dD: d.dnaDuplikaty, prawdziwi: 0, ile: d.duplikaty };
}
(async () => {
  let zle = 0;
  for (const tryb of ["menedzer", "zawodnik"] as Tryb[]) {
    const p = await symuluj(tryb, { sezony: SEZ, ziarno: 1919 });
    const w = policz(p.s);
    console.log(`${tryb}: ${SEZ} sezonów, ${w.osob} wpisów osób, imienników ${w.ile}, powtórzeń DNA ${w.dD}${w.dI.length ? ` — np. ${w.dI.slice(0, 4).map(([k]) => k).join(", ")}` : ""}`);
    zle += w.ile + w.dD;
  }
  console.log(zle ? "BŁĄD" : "OK — każda osoba unikalna"); if (zle) process.exitCode = 1;
})();
