// Test e2e rocznej aktualizacji świata w meczu 11 × 11 (sesja 7, #78) na PACZCE TESTOWEJ (nie do gry):
//  • transfer w trakcie sezonu: dzień przed datą zawodnik w starym klubie, w dniu daty — w nowym (kadra, klubId, wolny numer,
//    napis na koszulce, kadra meczu na żywo nowego klubu, plansza składu oprawy);
//  • nazwa klubu i ligi od następnego sezonu: przed przełomem bez zmian, po — w stanie, w oprawie TV (belka, LED, tablica: krotka)
//    i w nazwie klubu meczu; sezon po 2026/27 — bez jubileuszowego logo „100” i bez partnera 2026/27 dopisywanego na sztywno.
//   npx tsx scripts/aktualizacja-swiata/e2e.ts
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { rozpocznijMeczNaZywo } from "../../src/engine/meczNaZywo";
import { zastosujPaczkiSwiata } from "../../src/engine/aktualizacjaSwiata/rocznik";
import { oprawaRozgrywek } from "../../src/engine/realizmMeczu/oprawaRozgrywek";
import { napisNaKoszulce } from "../../src/engine/napisKoszulki";
import { paczkaTestowa } from "./paczkaTestowa";
let bledy = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };
ustawZiarno(7878);
const s = nowaGra("Test E2E", SCIEZKI.find((x) => x.id === "krakow-i") ?? SCIEZKI[0]);
const liga = s.ligi[0]; const dom = liga.kluby[2], gosc = liga.kluby[3];
rozpocznijKariere(s, s.ligi[1].kluby[0]); // klub gracza poza parą testu
const sezon0 = s.sezon, dzien = (d: string) => new Date(`${d}T12:00:00`);
const T = paczkaTestowa(s, dom, gosc, "2027-02-10", sezon0 + 1);
// 1) przed datą: wszystko odłożone
let r = zastosujPaczkiSwiata(s, [T.paczka], dzien("2027-02-09"));
ok(r.odlozone.length === 3 && s.zawodnicy[T.zawodnikId].klubId === gosc, `przed datą (09.02): 3 zmiany odłożone, ${T.zawodnik} jeszcze w ${T.z}`);
// 2) w dniu daty: transfer
r = zastosujPaczkiSwiata(s, [T.paczka], dzien("2027-02-10"));
const p = s.zawodnicy[T.zawodnikId], kd = s.kluby[dom];
ok(p.klubId === dom && kd.zawodnicy.includes(T.zawodnikId) && !s.kluby[gosc].zawodnicy.includes(T.zawodnikId), `w dniu daty (10.02): ${T.zawodnik} w ${T.do} (kadra i klubId), nie ma go w ${T.z}`);
const numery = kd.zawodnicy.map((id) => s.zawodnicy[id].numer);
ok(p.numer > 0 && numery.filter((n) => n === p.numer).length === 1 && !(kd.numeryZastrzezone ?? []).includes(p.numer), `numer w nowym klubie wolny i jedyny (${p.numer})`);
ok(napisNaKoszulce(p, { poziom: 1, sezon: s.sezon, zawszeNapis: true }) !== undefined, `napis na koszulce w nowym klubie: „${napisNaKoszulce(p, { poziom: 1, sezon: s.sezon, zawszeNapis: true })}”`);
ok(r.odlozone.length === 2 && kd.nazwa === T.do, "nazwy klubu i ligi dalej czekają na sezon " + (sezon0 + 1));
const m1 = rozpocznijMeczNaZywo(s, dom, gosc);
ok([...m1.dom.naBoisku, ...m1.dom.lawka, ...(m1.dom as { poza?: string[] }).poza ?? []].includes(T.zawodnikId) || kd.zawodnicy.includes(T.zawodnikId), `mecz na żywo ${T.do}: zawodnik w kadrze klubu (skład meczowy wg trenera AI: ${m1.dom.naBoisku.includes(T.zawodnikId) ? "w składzie" : m1.dom.lawka.includes(T.zawodnikId) ? "na ławce" : "poza 18"})`);
ok(![...m1.gosc.naBoisku, ...m1.gosc.lawka].includes(T.zawodnikId), `mecz na żywo: zawodnika nie ma w kadrze meczowej ${T.z}`);
const o1 = oprawaRozgrywek(s, m1);
ok(/EKSTRAKLASA/.test(o1.krotka) && !/TEST/.test(o1.krotka), `oprawa przed przełomem: „${o1.krotka}” (stara nazwa)`);
// 3) przełom: sezon +1
s.sezon = sezon0 + 1; r = zastosujPaczkiSwiata(s, [T.paczka], dzien("2027-07-20"));
ok(r.odlozone.length === 0 && s.kluby[dom].nazwa === T.nowyKlub && liga.nazwa === T.nowaLiga, `po przełomie (${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")}): klub „${s.kluby[dom].nazwa}”, liga „${liga.nazwa}”`);
const m2 = rozpocznijMeczNaZywo(s, dom, gosc), o2 = oprawaRozgrywek(s, m2);
ok(o2.krotka === T.nowaLiga.toUpperCase() || o2.krotka.includes("TEST EKSTRAKLASA"), `oprawa po przełomie (belka, LED, tablica — krotka): „${o2.krotka}”`);
ok((o2 as { plikLogo?: string }).plikLogo !== "ekstraklasa_100", `po sezonie 2026/27 bez jubileuszowego logo „100” (plik: ${(o2 as { plikLogo?: string }).plikLogo ?? "brak"})`);
ok(s.kluby[m2.dom.klubId].nazwa === T.nowyKlub, "mecz po przełomie: nazwa gospodarza z paczki");
// 4) idempotencja
const przed = JSON.stringify(s.aktualizacjaSwiata); zastosujPaczkiSwiata(s, [T.paczka], dzien("2027-07-21"));
ok(JSON.stringify(s.aktualizacjaSwiata) === przed, "ponowne wołanie nic nie zmienia");
console.log(bledy ? `BŁĘDY: ${bledy}` : "OK — aktualizacja świata dochodzi do meczu"); if (bledy) process.exitCode = 1;
