// P79 + P73.
//  P79 — wypożyczony a mecz z klubem macierzystym: przepis PZPN/FIFA takiego zakazu nie przewiduje (nie znaleziono), to
//        klauzula UMOWY wypożyczenia → opcja umowy (bezMacierz) + MODEL częstości; ten sam warunek dla gracza (realia5 —
//        przed kolejką) i dla klubów AI (dobór XI i ławki: kolejka, mecz na żywo).
//  P73 — odszkodowanie dla zawodnika za przedterminowe rozwiązanie umowy z winy klubu (RSTP art. 17 ust. 1 pkt ii):
//        pozostała wartość umowy, pomniejszona o zarobki w nowym klubie, +3 pensje przy zaległościach (≤ reszta);
//        klub gracza i klub AI; wpis w księdze; porozumienie stron — bez roszczenia.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import type { StanGry, Zawodnik } from "../../src/engine/types";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, zwolnijZawodnika } from "../../src/engine/sezon";
import { SCIEZKI } from "../../src/data/sciezki";
import { skladKlubuAI } from "../../src/engine/generatorTaktyki/wybor";
import { rozpocznijMeczNaZywo } from "../../src/engine/meczNaZywo";
import { przedKolejkaListy2 } from "../../src/engine/realia5";
import { maKlauzuleMacierzystego, zarejestrujWypozyczenie, bezWypozyczonychOdRywala, CZESTOSC_KLAUZULI_MACIERZYSTEGO } from "../../src/engine/przepisyKadrowe/wypozyczenia";
import { dzienKontraktow } from "../../src/engine/kontrakty";
import { zglosOdszkodowanie, kolejekDoKonca, DNI_DECYZJI } from "../../src/engine/kontrakty/odszkodowanie";
import { rozpatrzSpory } from "../../src/engine/kontrakty/spory";
import { rozwiazZaPorozumieniem, warunkiRozwiazania } from "../../src/engine/rynekTransferowy/operacje";
import { stanKsiegi } from "../../src/engine/ksiegaFinansow/ksiega";
import { uzgodnij } from "../../src/engine/ksiegaFinansow";

const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };

function gra(): StanGry {
  ustawZiarno(7973);
  const s = nowaGra("Trener Testowy", SCIEZKI.find((x) => x.id === "tarnow-i")!);
  rozpocznijKariere(s, s.ligi[0].kluby[0]);
  return s;
}
function wypozycz(s: StanGry, z: Zawodnik, doKlubu: string) {
  const m = s.kluby[z.klubId!];
  m.zawodnicy = m.zawodnicy.filter((x) => x !== z.id);
  z.macierzysty = m.id; z.wypozyczenieDo = s.sezon; z.klubId = doKlubu;
  s.kluby[doKlubu].zawodnicy.push(z.id);
}
const najlepszy = (s: StanGry, klubId: string) => s.kluby[klubId].zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.poz !== "BR" && !z.macierzysty).sort((a, b) => b.umiej - a.umiej)[0];
const dzien = (s: StanGry, d: number) => { s.licznikDni = (s.licznikDni ?? 0) + d; };

// ——— P79 ———
console.log("P79. Klauzula zakazu gry przeciw klubowi macierzystemu");
{
  const s = gra();
  const ids = s.ligi.flatMap((l) => l.kluby);
  let n = 0, tak = 0;
  for (const id of Object.keys(s.zawodnicy).slice(0, 2000)) {
    const z = s.zawodnicy[id]; if (!z.klubId || z.macierzysty) continue;
    const mac = ids.find((k) => k !== z.klubId)!;
    z.macierzysty = mac; n++; if (maKlauzuleMacierzystego(s, z)) tak++; z.macierzysty = undefined;
  }
  const udz = tak / Math.max(1, n);
  ok(n >= 500 && Math.abs(udz - CZESTOSC_KLAUZULI_MACIERZYSTEGO) < 0.06, `MODEL częstości klauzuli: ${(udz * 100).toFixed(1)}% z ${n} (cel ${CZESTOSC_KLAUZULI_MACIERZYSTEGO * 100}%)`);

  const [A, B, C] = s.ligi[0].kluby.filter((id) => id !== s.mojKlub);
  const z = najlepszy(s, A); z.umiej = 99; z.forma = 10; z.kondycja = 100;
  wypozycz(s, z, B);
  zarejestrujWypozyczenie(s, z.id, A, B, { bezMacierz: true });
  ok(maKlauzuleMacierzystego(s, z), "opcja umowy bezMacierz=true — klauzula obowiązuje");
  const f = "4-4-2";
  const zRyw = bezWypozyczonychOdRywala(s, B, A, () => skladKlubuAI(s, B, f));
  const bezRyw = bezWypozyczonychOdRywala(s, B, C, () => skladKlubuAI(s, B, f));
  ok(zRyw.length === 11 && !zRyw.includes(z.id), "skład AI przeciw klubowi macierzystemu — bez wypożyczonego");
  ok(bezRyw.includes(z.id), "skład AI przeciw innemu rywalowi — wypożyczony gra (najlepszy w kadrze)");
  ok(!s.niedostepni[z.id], "po doborze składu wypożyczony nie zostaje oznaczony jako niedostępny");
  const live = rozpocznijMeczNaZywo(s, B, A);
  ok(![...live.dom.naBoisku, ...live.dom.lawka].includes(z.id), "mecz na żywo AI z klubem macierzystym — ani w XI, ani na ławce");
  const live2 = rozpocznijMeczNaZywo(s, B, C);
  ok([...live2.dom.naBoisku, ...live2.dom.lawka].includes(z.id), "mecz na żywo z innym rywalem — wypożyczony w kadrze meczowej");
  ok(!s.niedostepni[z.id], "po starcie meczu na żywo stan niedostępnych przywrócony");
  zarejestrujWypozyczenie(s, z.id, A, B, { bezMacierz: false });
  ok(!maKlauzuleMacierzystego(s, z), "opcja umowy bezMacierz=false — bez klauzuli");
  ok(bezWypozyczonychOdRywala(s, B, A, () => skladKlubuAI(s, B, f)).includes(z.id), "umowa bez klauzuli — wypożyczony gra przeciw klubowi macierzystemu");

  // Gracz: ten sam warunek przed kolejką (realia5)
  const liga = s.ligi.find((l) => l.kluby.includes(s.mojKlub))!;
  const para = liga.terminarz[s.kolejka].find((p) => p.includes(s.mojKlub))!;
  const rywal = para[0] === s.mojKlub ? para[1] : para[0];
  const w1 = najlepszy(s, rywal); wypozycz(s, w1, s.mojKlub); zarejestrujWypozyczenie(s, w1.id, rywal, s.mojKlub, { bezMacierz: true });
  const w2 = najlepszy(s, rywal); wypozycz(s, w2, s.mojKlub); zarejestrujWypozyczenie(s, w2.id, rywal, s.mojKlub, { bezMacierz: false });
  delete s.niedostepni[w1.id]; delete s.niedostepni[w2.id];
  przedKolejkaListy2(s);
  ok(!!s.niedostepni[w1.id] && /macierzyst/.test(s.niedostepni[w1.id]), "gracz: wypożyczony z klauzulą niedostępny na mecz z klubem macierzystym");
  ok(!s.niedostepni[w2.id] || !/macierzyst/.test(s.niedostepni[w2.id]), "gracz: wypożyczony bez klauzuli może zagrać");
}

// ——— P73 ———
console.log("P73. Odszkodowanie dla zawodnika (RSTP art. 17 ust. 1 pkt ii)");
{
  const s = gra(); const mk = s.kluby[s.mojKlub];
  uzgodnij(s, "inne", "start"); // księga istnieje
  const n = s.ligi[mk.poziom - 1].terminarz.length;
  const kadra = () => mk.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && !z.macierzysty && z.kontraktTyp !== "amator");
  // 1) zwolnienie bez przyczyny, zawodnik bez nowego klubu → pełna reszta umowy
  const z1 = kadra()[0]; z1.kontraktDo = s.sezon + 2; z1.pensja = 10_000;
  const reszta1 = z1.pensja * kolejekDoKonca(s, z1.kontraktDo, n);
  mk.kasa = 50_000_000; const kasa0 = mk.kasa;
  ok(zwolnijZawodnika(s, z1.id) === null, "zwolnienie zawodnika przez klub");
  ok(mk.kasa === kasa0, "zwolnienie: bez natychmiastowej odprawy (roszczenie do izby)");
  ok(s.kontrakty?.odszk?.some((r) => r.zid === z1.id && r.reszta === reszta1 && !r.zaleglosci) ?? false, `roszczenie = pozostała wartość umowy (${reszta1} zł)`);
  const pens0 = stanKsiegi(s).kluby[mk.id]?.sumy.pensje?.[1] ?? 0;
  dzien(s, DNI_DECYZJI - 1); dzienKontraktow(s);
  ok(mk.kasa === kasa0, "przed terminem decyzji — bez wypłaty");
  dzien(s, 1); dzienKontraktow(s);
  ok(mk.kasa === kasa0 - reszta1, `po decyzji: klub zapłacił ${kasa0 - mk.kasa} zł (= reszta, brak nowej umowy)`);
  ok((stanKsiegi(s).kluby[mk.id]?.sumy.pensje?.[1] ?? 0) - pens0 === reszta1, "wpis w księdze (pensje zawodników)");
  ok(s.wiadomosci.some((w) => /odszkodowanie/.test(w.tekst) && /Izba/.test(w.tekst)), "wiadomość o decyzji izby");
  ok(!s.kontrakty?.odszk?.some((r) => r.zid === z1.id), "roszczenie rozliczone");

  // 2) zawodnik podpisał nową umowę — odszkodowanie pomniejszone
  const z2 = kadra()[0]; z2.kontraktDo = s.sezon + 1; z2.pensja = 8_000;
  const reszta2 = z2.pensja * kolejekDoKonca(s, z2.kontraktDo, n);
  ok(zwolnijZawodnika(s, z2.id) === null, "drugie zwolnienie");
  const nowy = s.ligi[1].kluby[0]; s.kluby[nowy].zawodnicy.push(z2.id); s.wolni = s.wolni.filter((x) => x !== z2.id);
  z2.klubId = nowy; z2.kontraktDo = s.sezon + 3; z2.pensja = 3_000;
  const nN = s.ligi[s.kluby[nowy].poziom - 1].terminarz.length;
  const nowe = 3_000 * Math.min(kolejekDoKonca(s, z2.kontraktDo, nN), reszta2 / 8_000);
  const k2 = mk.kasa; dzien(s, DNI_DECYZJI); dzienKontraktow(s);
  ok(k2 - mk.kasa === Math.max(0, reszta2 - nowe), `pomniejszenie o nową umowę: ${k2 - mk.kasa} = ${reszta2} − ${nowe}`);

  // 3) zaległości (just cause, art. 14bis) + nowa umowa → +3 pensje, nie więcej niż reszta
  const z3 = kadra()[0]; z3.kontraktDo = s.sezon + 1; z3.pensja = 6_000;
  const reszta3 = z3.pensja * kolejekDoKonca(s, z3.kontraktDo, n);
  zglosOdszkodowanie(s, z3, mk.id, true);
  mk.zawodnicy = mk.zawodnicy.filter((x) => x !== z3.id);
  s.kluby[nowy].zawodnicy.push(z3.id); z3.klubId = nowy; z3.kontraktDo = s.sezon; z3.pensja = 5_000;
  const nowe3 = 5_000 * Math.min(kolejekDoKonca(s, z3.kontraktDo, nN), reszta3 / 6_000);
  const ocz3 = Math.min(reszta3, Math.max(0, reszta3 - nowe3) + Math.round((3 * 6_000 * n) / 12));
  const k3 = mk.kasa; dzien(s, DNI_DECYZJI); dzienKontraktow(s);
  ok(k3 - mk.kasa === ocz3 && ocz3 <= reszta3, `zaległości: pomniejszone + 3 pensje (${k3 - mk.kasa} zł, limit ${reszta3})`);

  // 4) porozumienie stron — odprawa od razu, bez roszczenia
  const z4 = kadra()[0]; z4.kontraktDo = s.sezon + 1; z4.prosiOTransfer = true;
  const w4 = warunkiRozwiazania(s, z4.id);
  ok(w4.pelna === z4.pensja * kolejekDoKonca(s, z4.kontraktDo, n), "warunki rozwiązania: jednostronnie = pozostała wartość umowy");
  const k4 = mk.kasa;
  ok(rozwiazZaPorozumieniem(s, z4.id) === null && k4 - mk.kasa === w4.porozumienie, `porozumienie stron: odprawa ${w4.porozumienie} zł od razu`);
  ok(!s.kontrakty?.odszk?.some((r) => r.zid === z4.id), "porozumienie stron — bez roszczenia z art. 17");

  // 5) klub AI płaci (izba: rozwiązanie z winy klubu AI — kariera zawodnika / spór)
  const ai = s.kluby[s.ligi[0].kluby.find((id) => id !== s.mojKlub)!];
  ai.kasa = 20_000_000;
  let z5: Zawodnik | undefined;
  for (const id of ai.zawodnicy) {
    const z = s.zawodnicy[id]; if (!z || z.macierzysty || z.kontraktTyp === "amator") continue;
    z.kontraktDo = s.sezon + 1;
    s.kontrakty!.spory.push({ id: `sp-${id}`, zid: id, klubId: ai.id, powod: "rozwiazanie", kwota: 0, zasadny: true, oplata: 0, zlozony: 0, decyzja: 0, st: "toczy" });
    const p = s.kontrakty!.portfele[id] ??= { saldo: 0, zalegle: 0, kolejkiZaleglosci: 0, premie: 0, pensje: 0, sezony: [] }; p.kolejkiZaleglosci = 9;
    rozpatrzSpory(s);
    if (!z.klubId) { z5 = z; break; }
  }
  ok(!!z5 && (s.kontrakty?.odszk?.some((r) => r.zid === z5!.id && r.klubId === ai.id && r.zaleglosci) ?? false), "spór uwzględniony (klub AI) → roszczenie o odszkodowanie z zaległościami");
  if (z5) {
    const r5 = s.kontrakty!.odszk!.find((r) => r.zid === z5!.id)!;
    const ka = ai.kasa, saldo = s.kontrakty!.portfele[z5.id].saldo;
    dzien(s, DNI_DECYZJI); dzienKontraktow(s);
    ok(ka - ai.kasa === r5.reszta, `klub AI zapłacił resztę umowy (${ka - ai.kasa} zł)`);
    ok(s.kontrakty!.portfele[z5.id].saldo - saldo === r5.reszta, "kwota trafiła do portfela zawodnika");
  }
}

if (bledy.length) { console.log(`\n✗ BŁĘDY (${bledy.length}):\n - ${bledy.join("\n - ")}`); process.exit(1); }
console.log("\nOK — P79 i P73");
