// Sesja 7 (2.1.23, decyzja 24.12): powrót gracza do dawnego klubu — te same osoby życia klubu (imię, nazwisko, DNA), starsze o lata
// nieobecności; kto przekroczyłby wiek emerytalny — następca (nowa osoba, nowe id). Odejście 2028 → powrót 2035, także z zapisem
// i wczytaniem w czasie nieobecności. Archiwum: tylko tożsamości (≤ ~10 KB na klub).
//   npx tsx scripts/latka19/test-powrot-klubu.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijKariere, przejmijKlub, nowySezon } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { osobyKlubu } from "../../src/engine/generatorZyciaKlubu/ludzie";
import { duplikatyOsob } from "../../src/engine/osobyGenerowane/unikalnosc";
import { przygotujZTekstu } from "../../src/ui/zapis";
import type { StanGry } from "../../src/engine/types";

let bl = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bl++; };
const log = console.log; const cisza = <T>(f: () => T): T => { console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = log; } };
type O = { id: string; imie: string; nazwisko: string; dna: number };
const zycie = (s: StanGry) => (s as StanGry & { zycieKlubu?: never }).zycieKlubu;
const zapisane = (s: StanGry) => ((s as StanGry & { zycieKlubu?: { osoby?: O[] } }).zycieKlubu?.osoby ?? []);
for (const zapis of [false, true]) {
  ustawZiarno(4242);
  let s = cisza(() => nowaGra("Trener Testowy", SCIEZKI.find((x) => x.id === "krakow-i")!) as StanGry);
  const A = s.ligi[3].kluby[2], B = s.ligi[3].kluby[5];
  cisza(() => { rozpocznijKariere(s, A); for (let i = 0; i < 20; i++) dalejDzien(s); });
  const przed = new Map(zapisane(s).map((o) => [o.id, `${o.imie} ${o.nazwisko}|${o.dna >>> 0}`]));
  const wiekPrzed = new Map(osobyKlubu(s, A, zycie(s)).map((o) => [o.id, o.wiek]));
  const sez0 = s.sezon;
  cisza(() => { przejmijKlub(s, B); for (let i = 0; i < 5; i++) dalejDzien(s); });
  const arch = (s as StanGry & { zycieDawne?: Record<string, { osoby: unknown[] }> }).zycieDawne?.[A];
  const kb = arch ? JSON.stringify(arch).length / 1024 : 0;
  ok(!!arch && arch.osoby.length === przed.size && kb <= 10, `${zapis ? "[zapis] " : ""}odejście ${sez0}: archiwum dawnego klubu — ${arch?.osoby.length ?? 0} osób, ${kb.toFixed(1)} KB`);
  cisza(() => { for (let i = 0; i < 7; i++) { nowySezon(s); for (let d = 0; d < 3; d++) dalejDzien(s); if (zapis && i === 3) { const r = przygotujZTekstu(JSON.stringify(s)) as unknown as { s?: StanGry }; s = (r.s ?? r) as StanGry; } } });
  const lata = s.sezon - sez0;
  cisza(() => { przejmijKlub(s, A); for (let i = 0; i < 3; i++) dalejDzien(s); });
  const po = new Map(zapisane(s).map((o) => [o.id, `${o.imie} ${o.nazwisko}|${o.dna >>> 0}`])), wiekPo = new Map(osobyKlubu(s, A, zycie(s)).map((o) => [o.id, o.wiek]));
  const te = [...przed].filter(([id]) => po.has(id)), zmienione = te.filter(([id, n]) => po.get(id) !== n), nastepcy = [...przed.keys()].filter((id) => !po.has(id) && [...po.keys()].some((x) => x.startsWith(`${id}#n`)));
  const zlyWiek = [...wiekPrzed].filter(([id, w]) => przed.has(id) && wiekPo.has(id) && /:zycie:/.test(id) && !/:gosc:/.test(id) && wiekPo.get(id) !== w + lata);
  ok(te.length > przed.size / 2 && zmienione.length === 0, `${zapis ? "[zapis] " : ""}powrót ${s.sezon}: te same osoby — ${te.length}/${przed.size} wróciło, zmienionych imion/DNA ${zmienione.length}${zmienione.length ? " (" + zmienione.slice(0, 2).map(([id, n]) => `${id}: ${n} → ${po.get(id)}`).join("; ") + ")" : ""}; następców ${nastepcy.length}`);
  ok(zlyWiek.length === 0, `${zapis ? "[zapis] " : ""}starsi o ${lata} lat (osoby z generatora życia klubu): złych ${zlyWiek.length}${zlyWiek.length ? " — " + zlyWiek.slice(0, 2).map(([id, w]) => `${id} ${w}→${wiekPo.get(id)}`).join("; ") : ""}`);
  console.log("   niewróceni:", [...przed.keys()].filter((id) => !po.has(id)).join(", "));
  const d = duplikatyOsob(s);
  ok(d.duplikaty === 0 && d.dnaDuplikaty === 0 && !(s as StanGry & { zycieDawne?: Record<string, unknown> }).zycieDawne?.[A], `${zapis ? "[zapis] " : ""}po powrocie: imiennicy ${d.duplikaty}, DNA ${d.dnaDuplikaty} (${d.przyklady.join(", ") || "brak"}); archiwum klubu zdjęte`);
}
console.log(bl ? `BŁĘDY: ${bl}` : "OK — powrót do dawnego klubu: te same osoby"); if (bl) process.exitCode = 1;
