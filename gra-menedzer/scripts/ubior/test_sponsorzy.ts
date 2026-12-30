// 2.2.0 (OD43): umowa klubu na koszulkę → znak na stroju w meczu i w podglądzie; koniec umowy → znak znika; komplet umów mieści się w miejscach dozwolonych w rozgrywkach,
// reszta ma ekspozycję na stadionie albo w programie; awans i spadek → miejsca wg nowej ligi.   npx tsx scripts/ubior/tester.ts sponsorzy
import { nowaGra } from "../../src/engine/swiat";
import { reklamyStroju } from "../../src/engine/generatorReklamStroju";
import type { MeczOpis } from "../../src/engine/generatorNaszywek/typy";
import { sponsorzyStroju } from "../../src/ui/sponsorzyStroju";
import type { Sponsor, SponsorTyp } from "../../src/engine/types";

export function sprawdzSponsorow(ok: (w: boolean, opis: string) => void): string {
  const s = nowaGra("Sponsorzy"), id = s.mojKlub && s.kluby[s.mojKlub] ? s.mojKlub : (s.mojKlub = Object.keys(s.kluby)[0]), k = s.kluby[id], oryg = k.poziom, um = (nazwa: string, typ: SponsorTyp, wartosc: number, sezonDo = s.sezon + 1): Sponsor => ({ nazwa, typ, wartosc, sezonDo });
  const naStroju = (o: object) => Object.values(o).filter(Boolean) as string[]; let n = 0;
  const MECZE: [string, MeczOpis][] = [["liga", null as never], ["PP", "STS Puchar Polski" as never], ["LM", "Liga Mistrzów" as never]];
  for (const poziom of [1, 2, 3, 4, 5, 7, 9]) { k.poziom = poziom;
    for (const [typ, miejsca] of [["glowny", ["piers"]], ["rekaw", ["rekaw"]], ["plecy", ["plecyGora", "plecyDol"]], ["spodenki", ["spodenki"]]] as [SponsorTyp, string[]][]) {
      const nz = `Testowa ${typ}`; s.sponsorzy = [um(nz, typ, 5000), um("Sprzęt Testowy", "producent", 0)];
      const podglad = sponsorzyStroju(s, k), mecz = reklamyStroju(s, MECZE[0][1], id).naKoszulce; n++;
      ok(naStroju(podglad).includes(nz) && naStroju(mecz).includes(nz), `poziom ${poziom}: umowa „${typ}” bez znaku (podgląd ${JSON.stringify(podglad)}, mecz ${JSON.stringify(mecz)})`);
      if (typ !== "glowny") void miejsca; ok(podglad.producent === "Sprzęt Testowy" && mecz.producent === "Sprzęt Testowy", `poziom ${poziom}: brak znaku producenta`);
      s.sponsorzy = [um(nz, typ, 5000, s.sezon - 1)]; ok(!naStroju(sponsorzyStroju(s, k)).includes(nz) && !naStroju(reklamyStroju(s, MECZE[0][1], id).naKoszulce).includes(nz), `poziom ${poziom}: znak „${typ}” został po końcu umowy`); }
    // dziesięć umów naraz: na stroju tylko dozwolone miejsca, każda umowa ma ekspozycję, najcenniejszy główny na piersi (poza rozgrywkami bez reklam)
    s.sponsorzy = [um("Główny X", "glowny", 9000), um("Rękaw X", "rekaw", 4000), um("Plecy X", "plecy", 3500), um("Spodenki X", "spodenki", 3000), um("Partner X", "techniczny", 2800), um("Napoje X", "napoje", 2000), um("Medyk X", "medyczny", 1500), um("Finanse X", "finansowy", 1400), um("Trybuna X", "trybuna", 1000), um("Bandy X", "bandy", 900)];
    for (const [nm, m] of MECZE) { const r = reklamyStroju(s, m, id), L = Object.entries(r.naKoszulce).filter(([q, v]) => q !== "producent" && v); n++;
      ok(L.every(([q]) => r.zasady.miejsca.includes(q as never)) && new Set(L.map(([, v]) => v)).size === L.length, `poziom ${poziom} ${nm}: miejsca ${L.map(([q]) => q)} poza dozwolonymi albo powtórka`);
      ok(s.sponsorzy.every((u) => r.ekspozycja.some((e) => e.nazwa === u.nazwa)), `poziom ${poziom} ${nm}: umowa bez ekspozycji`); if (nm === "liga") ok(L.length >= Math.min(5, r.zasady.miejsca.length), `poziom ${poziom}: tylko ${L.length} miejsc na stroju`); if (r.naKoszulce.piers) ok(r.naKoszulce.piers === "Główny X", `${nm}: na piersi ${r.naKoszulce.piers}`); } }
  k.poziom = oryg; return `SPONSORZY NA STROJU: ${n} układów — umowa → znak w meczu i podglądzie, koniec umowy → bez znaku`;
}
