// Audyt JUNIORÓW (sesja 5, 2.1.20): przejście z akademii do pierwszej drużyny lub rezerw i kontrakty wg przepisów.
//   npx tsx scripts/audyt-szkolenia/juniorzy.ts
// Kontrole (✓/✗):
//  J1 awans do pierwszej drużyny: gra w seniorach od 16 lat (od 15 — zgody), 14-latek odrzucony; umowa wg szczebla, niepełnoletni
//     najwyżej 3 lata (RSTP FIFA art. 18 ust. 2).
//  J2 do rezerw (klub z rezerwami): ten sam klub — bez transferu i ekwiwalentu (kasa bez zmian), umowa wg szczebla rezerw;
//     klub bez rezerw — odmowa.
//  J3 pierwszy kontrakt zawodowy w akademii: od 16 lat, niepełnoletni najwyżej 3 lata.
//  J4 absolwent (po wieku juniora) bliski poziomu rezerw przechodzi do rezerw zamiast odchodzić.
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra, zakresUmiej } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { juniorzyNowySezon, promujJuniora, promujJunioraDoRezerw, rezerwyDlaJuniora, WIEK_MAKS_JUNIORA } from "../../src/engine/juniorzy";
import { podpiszPierwszyKontrakt } from "../../src/engine/akademia/umowy";
import { stanAkademii } from "../../src/engine/akademia";
import type { StanGry } from "../../src/engine/types";

console.warn = () => {}; const log = console.log; console.log = () => {};
const wyn: boolean[] = [];
const ok = (k: string, w: boolean, opis: string) => { wyn.push(w); log(`${w ? "✓" : "✗"} ${k}: ${opis}`); };
const gra = (zRezerwami: boolean): StanGry => {
  ustawZiarno(2026);
  const s = nowaGra("Audyt juniorów", SCIEZKI.find((x) => x.id === "krakow-i")!);
  const matki = new Set(Object.values(s.kluby).filter((k) => k.rezerwaDla && !k.wycofany).map((k) => k.rezerwaDla!));
  const kand = Object.values(s.kluby).filter((k) => !k.rezerwaDla && !k.pozaLiga && !k.pozaPiramida && k.poziom <= 4 && matki.has(k.id) === zRezerwami).sort((a, b) => a.id.localeCompare(b.id));
  rozpocznijKariere(s, kand[0].id);
  return s;
};
const juniorWWieku = (s: StanGry, wiek: number) => { const k = s.kluby[s.mojKlub]; const z = (k.juniorzy ?? []).map((id) => s.zawodnicy[id]).find((x) => x)!; z.wiek = wiek; return z; };

{ // J1
  const s = gra(false); const z14 = juniorWWieku(s, 14); const b14 = promujJuniora(s, z14.id);
  const s2 = gra(false); const z17 = juniorWWieku(s2, 17); const b17 = promujJuniora(s2, z17.id);
  const lata = (z17.kontraktDo ?? 0) - s2.sezon;
  ok("J1 awans do pierwszej drużyny", !!b14 && !b17 && s2.kluby[s2.mojKlub].zawodnicy.includes(z17.id) && lata <= 3,
    `14 l.: ${b14 ? "odmowa" : "PRZYJĘTY"}; 17 l.: ${b17 ?? "w kadrze"}, umowa ${z17.kontraktTyp} do ${z17.kontraktDo} (${lata} l.)`);
}
{ // J2
  const s = gra(true); const rez = rezerwyDlaJuniora(s); const k = s.kluby[s.mojKlub]; const kasa0 = k.kasa;
  const z = juniorWWieku(s, 17); const b = promujJunioraDoRezerw(s, z.id);
  const sb = gra(false); const bb = promujJunioraDoRezerw(sb, juniorWWieku(sb, 17).id);
  ok("J2 do rezerw", !!rez && !b && z.klubId === rez!.id && rez!.zawodnicy.includes(z.id) && !(k.juniorzy ?? []).includes(z.id) && k.kasa === kasa0 && ((z.kontraktDo ?? 0) - s.sezon) <= 3 && !!bb,
    `${k.nazwa} → ${rez?.nazwa ?? "(brak rezerw)"}: ${b ?? "przeniesiony"}, umowa ${z.kontraktTyp} do ${z.kontraktDo}, kasa ${k.kasa === kasa0 ? "bez zmian" : "ZMIENIONA"}; klub bez rezerw: ${bb ? "odmowa" : "PRZYJĘTY"}`);
}
{ // J3
  const s = gra(false); const st = stanAkademii(s)!; s.kluby[s.mojKlub].kasa = 10_000_000;
  const z15 = juniorWWieku(s, 15); const b15 = podpiszPierwszyKontrakt(s, st, z15.id, 5);
  const s2 = gra(false); const st2 = stanAkademii(s2)!; s2.kluby[s2.mojKlub].kasa = 10_000_000;
  const z16 = juniorWWieku(s2, 16); const b16 = podpiszPierwszyKontrakt(s2, st2, z16.id, 5); const u = st2.umowy[z16.id];
  ok("J3 pierwszy kontrakt zawodowy", !!b15 && !b16 && !!u && u.do - u.od <= 3, `15 l.: ${b15 ? "odmowa" : "PODPISANY"}; 16 l. (prośba 5 lat): ${b16 ?? `do ${u?.do} (${(u?.do ?? 0) - (u?.od ?? 0)} l.)`}`);
}
{ // J4
  const s = gra(true); const rez = rezerwyDlaJuniora(s)!; const k = s.kluby[s.mojKlub];
  const z = juniorWWieku(s, WIEK_MAKS_JUNIORA + (s.wiekUr ? 1 : 0));
  z.umiej = Math.max(zakresUmiej(rez.poziom)[0] - 3, zakresUmiej(k.poziom)[0] - 20); // ponad progiem rezerw − 6, poniżej pierwszej − 4
  (z as { _nabor?: number })._nabor = undefined;
  juniorzyNowySezon(s);
  ok("J4 absolwent do rezerw", z.klubId === rez.id && rez.zawodnicy.includes(z.id) && !!s.zawodnicy[z.id],
    `absolwent ${z.wiek} l., OVR ${Math.floor(z.umiej)} → ${z.klubId === rez.id ? rez.nazwa : z.klubId === k.id ? "pierwsza drużyna" : s.zawodnicy[z.id] ? "inny klub" : "odszedł"}`);
}
log(wyn.every(Boolean) ? "OK — audyt juniorów" : `BŁĘDY: ${wyn.filter((x) => !x).length}`);
