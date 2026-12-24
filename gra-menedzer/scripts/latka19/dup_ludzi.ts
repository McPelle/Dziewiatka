// Sesja 7: unikalność ludzi świata — wszystkie kluby świata obsadzone (zapewnijLudziKlubu), 0 powtórzeń imion i DNA.
import { swiat } from "./scenariusz";
import { zapewnijLudziKlubu, stanLudziSwiata } from "../../src/engine/ludzieSwiata";
import { ujednolicOsoby, duplikatyOsob } from "../../src/engine/osobyGenerowane/unikalnosc";
const s = swiat(1901);
for (const id of Object.keys(s.kluby)) zapewnijLudziKlubu(s, id);
const zmienionych = ujednolicOsoby(s).zmienionych; // przejście dnia (dzien.ts): nowe osoby z imiennikiem dostają nowe imię
const glob = duplikatyOsob(s); console.log(`globalnie (wszystkie grupy): ${glob.osob} osób, imienników ${glob.duplikaty}${glob.przyklady.length ? " — " + glob.przyklady.join(", ") : ""}, DNA ${glob.dnaDuplikaty}`); if (glob.duplikaty || glob.dnaDuplikaty) process.exitCode = 1;
const os = Object.values(stanLudziSwiata(s).osoby);
const po = new Map<string, typeof os>(), pd = new Map<number, number>();
for (const o of os) { const k = `${o.imie} ${o.nazwisko}`; po.set(k, [...(po.get(k) ?? []), o]); pd.set(o.dna, (pd.get(o.dna) ?? 0) + 1); }
const dupI = [...po.values()].filter((l) => l.length > 1), dupD = [...pd.values()].filter((n) => n > 1).length;
console.log(`osób ${os.length}, kluby ${Object.keys(s.kluby).length}, powtórzone imiona ${dupI.length}, powtórzone DNA ${dupD}`);
for (const l of dupI.slice(0, Number(process.env.POKAZ ?? 5))) console.log("  ", l.map((o) => `${o.imie} ${o.nazwisko} [${o.klucz} ${o.funkcja}]`).join(" | "));
if (dupI.length || dupD) process.exitCode = 1;
// zbieżność z zawodnikami: rejestr ich nie omija (zawodnicy różnią się między trybami — parytet), robi to strażnik imion,
// który zostawia osobę świata, a zmienia imię zawodnikowi
const zaw = new Set(Object.values(s.zawodnicy).map((z) => `${z.imie} ${z.nazwisko}`));
const zGen = os.filter((o) => o.klucz.startsWith("swiat:") && zaw.has(`${o.imie} ${o.nazwisko}`)).length;
console.log(`ludzie z generatora o imieniu i nazwisku zawodnika: ${zGen} (strażnik zmienił ${zmienionych} osób)`);
if (zGen) process.exitCode = 1;
