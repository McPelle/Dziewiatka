// Sesja 7 (2.1.22): prawdziwi prezesi klubów E/I/II (data/prezesiKlubow) — tylko nowe gry; stare zapisy bez zmian.
//   npx tsx scripts/latka19/test-prezesi.ts
// Sprawdza: (1) nowa gra — prezes klubu z danymi ma prawdziwe imię i nazwisko w rozmowach, życiu klubu i rejestrze ludzi świata;
// DNA, wiek i charakter z klucza „prezes:<klubId>” — decyzje zarządu i zwolnienia liczone z DNA bez zmian; (2) unikalność: 0 imienników;
// (3) stary zapis (2.1.19, bez znacznika s.prezesiRealni) — prezesi generowani jak dotąd, po wczytaniu, dniach i przełomie.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { readFileSync } from "node:fs";
import { join as sciezkaGry } from "node:path";
const GRA = sciezkaGry(__dirname, "../..");   // katalog gry wg położenia skryptu — działa z dowolnego katalogu startowego
import { gunzipSync } from "node:zlib";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { dalejDzien } from "../../src/engine/dzien";
import { nowySezon } from "../../src/engine/sezon";
import { przygotujZTekstu } from "../../src/ui/zapis";
import { PREZESI_KLUBOW } from "../../src/data/prezesiKlubow";
import { osobaZKlucza, prezesZKlucza, rozmowcaPrezes, osobowoscOsoby } from "../../src/engine/generatorRozmow/osobowosc";
import { osobaSwiata } from "../../src/engine/ludzieSwiata/odczyt";
import { osobyKlubu } from "../../src/engine/generatorZyciaKlubu/ludzie";
import { duplikatyOsob } from "../../src/engine/osobyGenerowane/unikalnosc";
import type { StanGry } from "../../src/engine/types";

let bl = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bl++; };
const log = console.log; const cisza = <T>(f: () => T): T => { console.log = () => {}; try { return f(); } finally { console.log = log; } };
const nm = (o?: { imie: string; nazwisko: string }) => (o ? `${o.imie} ${o.nazwisko}` : "—");

// (1) nowa gra
ustawZiarno(4242);
const s = cisza(() => nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === "krakow-i")!) as StanGry);
const zDanymi = Object.values(s.kluby).filter((k) => PREZESI_KLUBOW[k.nazwa] && !PREZESI_KLUBOW[k.nazwa].rezerwyKlubu);
ok(s.prezesiRealni === 1 && zDanymi.length >= 30, `nowa gra: znacznik prawdziwych prezesów, klubów z prezesem ze źródłem w świecie: ${zDanymi.length}`);
const gracz = zDanymi.find((k) => k.poziom === 1)!; s.mojKlub = gracz.id;
cisza(() => { for (let i = 0; i < 3; i++) dalejDzien(s); });
const P = PREZESI_KLUBOW[gracz.nazwa], gen = osobaZKlucza(`prezes:${gracz.id}`, 0.12), rp = rozmowcaPrezes(s);
const zyc = osobyKlubu(s, gracz.id).find((o) => o.rola === "prezes"), ls = osobaSwiata(s, gracz.id, "prezes");
ok(nm(rp) === nm(P) && nm(zyc) === nm(P) && nm(ls) === nm(P), `klub gracza (${gracz.nazwa}): prezes ${nm(P)} — rozmowy, życie klubu i ludzie świata (zamiast generowanego ${nm(gen)})`);
ok(rp.dna === gen.dna && zyc?.dna === gen.dna && (ls?.dna ?? 0) >>> 0 === gen.dna >>> 0, "DNA prezesa z klucza „prezes:<klubId>” — bez zmian (zarząd, zwolnienia, twarz)");
ok(JSON.stringify(osobowoscOsoby(s, "prezes", rp.dna, { wiek: rp.wiek })) === JSON.stringify(osobowoscOsoby(s, "prezes", gen.dna, { wiek: Math.max(gen.wiek, 42) })), "charakter prezesa (osobowość z DNA i wieku) — ten sam co generowanego");
const zle = zDanymi.filter((k) => { const o = osobaSwiata(s, k.id, "prezes"); return o && nm(o) !== nm(PREZESI_KLUBOW[k.nazwa]); });
ok(zle.length === 0, `rejestr ludzi świata: prezesi wszystkich klubów z danymi = źródło (${zDanymi.filter((k) => osobaSwiata(s, k.id, "prezes")).length} obsadzonych; złych ${zle.length}${zle.length ? ": " + zle.slice(0, 3).map((k) => k.nazwa).join(", ") : ""})`);
const d0 = duplikatyOsob(s); cisza(() => nowySezon(s)); const d1 = duplikatyOsob(s);
const prawdziwe = new Set(Object.values(PREZESI_KLUBOW).map((p) => nm(p)));
const zPrezesem = [...d0.przyklady, ...d1.przyklady].filter((x) => prawdziwe.has(x.replace(/ \(.*$/, "")));
// imiennicy spoza prezesów (np. dwie osoby życia klubu gracza z tym samym imieniem) — znani także bez prawdziwych prezesów: audyt
// unikalności (scripts/latka19/audyt-10-sezonow.ts); tu: prawdziwi prezesi nie dokładają żadnego
ok(zPrezesem.length === 0 && d0.dnaDuplikaty === 0 && d1.dnaDuplikaty === 0 && d1.duplikaty <= d0.duplikaty, `unikalność: żaden imiennik z imieniem prawdziwego prezesa; DNA bez powtórzeń; imiennicy ${d0.duplikaty} → po przełomie ${d1.duplikaty} (${[...d0.przyklady, ...d1.przyklady].join(", ") || "brak"})`);
ok(nm(osobaSwiata(s, gracz.id, "prezes")) === nm(P) || osobaSwiata(s, gracz.id, "prezes")?.klucz !== `prezes:${gracz.id}`, "po przełomie: ten sam prawdziwy prezes albo następca (nowa osoba, inny klucz) — nigdy ta sama osoba pod innym imieniem");

// (3) stary zapis: bez znacznika — prezesi generowani jak dotąd
ustawZiarno(2119);
for (const t of ["menedzer", "zawodnik"]) {
  const tekst = gunzipSync(readFileSync(sciezkaGry(GRA, `scripts/parytet-trybow/dane/zapis2119_${t}.json.gz`))).toString("utf8");
  const z = cisza(() => { const r = przygotujZTekstu(tekst) as unknown as { s?: StanGry }; return (r.s ?? r) as StanGry; });
  const przed = new Map(Object.keys(z.kluby).map((id) => [id, nm(osobaSwiata(z, id, "prezes"))]));
  cisza(() => { for (let i = 0; i < 10; i++) dalejDzien(z); });
  const zmien = [...przed].filter(([id, n]) => n !== "—" && nm(osobaSwiata(z, id, "prezes")) !== n);
  const realni = Object.keys(z.kluby).filter((id) => prezesZKlucza(z, id).realny);
  ok(!z.prezesiRealni && realni.length === 0 && zmien.length === 0, `stary zapis (${t}): bez znacznika, prezesi generowani (${[...przed.values()].filter((n) => n !== "—").length} w rejestrze; zmienionych po 10 dniach ${zmien.length}; prawdziwych 0)`);
}
console.log(bl ? `BŁĘDY: ${bl}` : "OK — prawdziwi prezesi tylko w nowych grach"); if (bl) process.exitCode = 1;
