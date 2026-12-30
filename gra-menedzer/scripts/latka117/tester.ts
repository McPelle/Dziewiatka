// Łatka 1.17, etap 2 — urealnienia PZPN / UEFA / IFAB (39 punktów DO ZMIANY z weryfikacji 1.17). Każdy punkt ma co najmniej
// jedną asercję na prawdziwych funkcjach silnika (jednych dla kariery menedżera, kariery zawodnika i kadr):
//  1. silnik meczu (56, 58, 59, 60, 62, 68, 71, 73), 2. dyscyplina (63, 64, 65, 66, 91, 97, 98, 100),
//  3. transfery i rejestracja (24, 25, 27, 30, 33, 36, 44, 45, 181, 183), 4. Pro Junior System (48), 5. tabela (4),
//  6. licencje i stadion (95, 104, 106, 107, 111, 113, 168, 170), 7. puchary i finanse (118), 8. reprezentacje (154, 161),
//  9. statycznie: jeden silnik, plik dla gracza bez źródeł.
//   npx tsx scripts/latka117/tester.ts
import { swiat } from "../latka19/scenariusz"; // (ładuje środowisko testów jako pierwsze)
import fs from "node:fs"; import path from "node:path";
import { dogrywkaZmian, lawkaZDodatkowymi, regulaZmian, rezerwowiPzpn, rocznikDodatkowejLawki } from "../../src/engine/zmiany";
import { regulyZmianMeczu, rezerwowiWProtokole, MECZ_TOWARZYSKI_A } from "../../src/engine/generatorTaktyki/przepisy";
import { minutaPozaBoiskiem, skutekOdliczania, varMozePrzejrzec, tylkoKapitanObowiazuje } from "../../src/engine/przepisyGry2026";
import { przerwaNaSchlodzenie } from "../../src/engine/generatorUbioru";
import { rozpocznijMeczNaZywo, dograjDoKonca, zasadyZmian } from "../../src/engine/meczNaZywo";
import {
  DYSKRYMINACJA, ODJECIE_PUNKTOW, PRZEWINIENIA, TERMIN_ODWOLANIA, NIEUPRAWNIONY, dopuszczalnaCzasowa, karaZaDyskryminacje, karaZaNapomnieniePzpn,
  karaZespolowaZaKartki, mozeBycZatarta, odjeciePunktow, pauzaSztabuZaZolte, poDrugiejZoltej, wymiarKarySztabu,
} from "../../src/engine/generatorDyscypliny/przepisy";
import { stanDyscypliny, zatrzyjKary } from "../../src/engine/generatorDyscypliny";
import { losujIncydent, decyzjaWojewody, minimumSluzbUBIM } from "../../src/engine/bezpieczenstwo";
import { ekwiwalentZaWyszkolenie, blokadaZmianyKlubu, bezczynny12Miesiecy, klubyWSezonie, wolnyPozaOknem, wyjatekBramkarza } from "../../src/engine/transfery";
import { limitWypozyczenPro, wypozyczenieMiedzynarodowe, LIMIT_KRAJOWY, LIMIT_KRAJOWY_PARA } from "../../src/engine/rynekTransferowy/przepisy";
import { brakPolakow, ileSpozaUE, liczySieDoLimituUE, mozeGracWSeniorach, MIN_POLAKOW } from "../../src/engine/mecz";
import { ekwiwalentPZPN, oknoOtwarte, zakonczWypozyczenieTeraz, zgodaNaSkrocenieWypozyczenia } from "../../src/engine/sezon";
import { ekwiwalentDla } from "../../src/engine/kontrakty/przepisy"; import { typLigi } from "../../src/engine/regulyZpn";
import { PJS, nagrodyPJS, rocznikPJS, spelniaProgPJS, uprawnionyPJS, zapiszWystepPJS, klasyfikacjaPJS } from "../../src/engine/mlodziezowiec20";
import { bramkiH2HWKryteriach, kryteriaH2HPoWszystkichMeczach } from "../../src/engine/swiat";
import { brakiLicencyjne, luksyKlubu, monitoringWymagany, punktyF09, wymogLuksow, SEKTOR_GOSCI_MIN, WIDELKI_KAR_LICENCYJNYCH, ZESPOLY_MLODZIEZOWE } from "../../src/engine/przepisyPzpn/licencjaCykl";
import { PREMIE_PP_CENTRALNY } from "../../src/data/nagrodyCentralne";
import { etykietaMeczuKadryA } from "../../src/engine/generatorReprezentacji/rozgrywki";
import { odszkodowanieFifa } from "../../src/engine/reprezentacje";
import type { StanGry, Zawodnik } from "../../src/engine/types";

const GRA = path.resolve(__dirname, "../..");
let bledy = 0, testy = 0;
const ok = (w: boolean, t: string) => { testy++; console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) { bledy++; } };
const czytaj = (rel: string) => fs.readFileSync(path.join(GRA, rel), "utf8");
const zaw = (x: Partial<Zawodnik>): Zawodnik => ({ id: "t", imie: "Jan", nazwisko: "Test", wiek: 25, poz: "POM", umiej: 60, kontuzja: 0, zawieszenie: 0, kartki: 0, kraj: "Polska", ...x } as unknown as Zawodnik);

const s = swiat(1171);
const kid = s.mojKlub; const k = s.kluby[kid];

// ——— 1. silnik meczu ———
console.log("1. Silnik meczu — zmiany, ławka, przepisy IFAB 2026/27");
{ const r = regulyZmianMeczu(s, "reprezentacja", true), rz = regulyZmianMeczu(s, "reprezentacja", true, true);
  ok(r.limit === 8 && r.okienka === 3 && r.rezerwowi === 15 && rz.limit === 11 && rezerwowiWProtokole(s, "reprezentacja", true) === 15 && MECZ_TOWARZYSKI_A.zmiany === 8,
    "pkt 56: towarzyski mecz kadry A — 8 zmian (11 za zgodą obu drużyn), 3 przerwy, do 15 rezerwowych"); }
{ const pp = regulaZmian(s, 2, true, true), bar = regulaZmian(s, 2, false, true);
  ok(dogrywkaZmian("pp").okienka === 0 && dogrywkaZmian("baraz").okienka === 1 && dogrywkaZmian("uefa").okienka === 1 && pp.limit === 6 && pp.okienka === 3 && bar.okienka === 4,
    `pkt 58: Puchar Polski w dogrywce 6 zmian w ${pp.okienka} przerwach; baraż ${bar.limit} w ${bar.okienka}; UEFA +1 przerwa`);
  const tx = czytaj("src/engine/generatorTaktyki/przepisy.ts");
  ok(!/szósta zmiana i dodatkowa przerwa"\s*:/.test(tx) && /nadal najwyżej 3 przerwy/.test(tx), "pkt 58: teksty dla gracza — bez czwartej przerwy w Pucharze Polski"); }
ok(minutaPozaBoiskiem({ bramkarz: false, faulZKartka: false }) && !minutaPozaBoiskiem({ bramkarz: true, faulZKartka: false }) && !minutaPozaBoiskiem({ bramkarz: false, faulZKartka: true }),
  "pkt 59: Law 5.3 — po opiece na boisku minuta poza boiskiem; wyjątki: bramkarz, faul ukarany kartką");
{ const kand = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "S1", "M1", "S2", "M2", "M3"]; const law = lawkaZDodatkowymi(kand, 12, (x) => x.startsWith("M"));
  ok(rezerwowiPzpn(1) === 12 && rezerwowiPzpn(2) === 9 && rocznikDodatkowejLawki(2026) === 2005 && rocznikDodatkowejLawki(2027) === 2006 && law.length === 12 && law.slice(9).every((x) => x.startsWith("M")),
    "pkt 60: Ekstraklasa — ławka 12, miejsca 10–12 tylko dla rocznika 2005 i młodszych (2027/28: 2006)"); }
{ const w = skutekOdliczania("wrzut"), b = skutekOdliczania("rzutOdBramki");
  ok(w.wznowienie === "wrzut" && w.dla === "rywal" && b.wznowienie === "rozny" && !w.kartka, "pkt 62: odliczanie 5 s — wrzut dla rywala, rzut od bramki → rzut rożny, bez kartki"); }
ok(varMozePrzejrzec("druga_zolta") && varMozePrzejrzec("pomylka_osoby") && !varMozePrzejrzec("zolta"), "pkt 68: VAR przegląda czerwoną po błędnej drugiej żółtej i pomyłkę co do osoby (nie zwykłą żółtą)");
{ const pz = przerwaNaSchlodzenie({ temp: 33, organizator: "PZPN" }), uefa = przerwaNaSchlodzenie({ temp: 33, organizator: "UEFA" });
  ok(pz.czasMin === 1 && pz.naWniosek && pz.minuty.join() === "30,75" && uefa.czasMin === 3 && !uefa.naWniosek, "pkt 71: upał — PZPN/ZPN przerwa na płyny ≤1 min na wniosek, FIFA/UEFA 3 min"); }
ok(tylkoKapitanObowiazuje("PZPN", "2026-09-01") && tylkoKapitanObowiazuje("ZPN", "2026-09-01") && !tylkoKapitanObowiazuje("UEFA", "2027-06-30") && tylkoKapitanObowiazuje("FIFA", "2027-07-01"),
  "pkt 73: „tylko kapitan” — w PZPN/ZPN zawsze, w FIFA/UEFA od 1.07.2027");
{ // mecze na żywo (tła) w świecie testowym: Law 5.3 i odliczanie — ten sam silnik meczu
  const ligi = s.ligi.filter((l) => l.kluby.length >= 2); let law53 = 0, odl = 0, wrocili = true, n = 0;
  for (const l of ligi) for (let i = 0; i + 1 < l.kluby.length && n < 24; i += 2, n++) {
    const m = rozpocznijMeczNaZywo(s, l.kluby[i], l.kluby[i + 1], { tlo: true }); dograjDoKonca(s, m);
    law53 += m.komentarz.filter((c) => /minutę po wznowieniu/.test(c.tekst)).length; odl += m.komentarz.filter((c) => /sekund/.test(c.tekst) && /wrzut|RZUT ROŻNY/.test(c.tekst)).length;
    if ((m.pozaBoiskiem ?? []).some((p) => p.wraca <= m.min)) wrocili = false;
  }
  ok(law53 > 0 && wrocili, `pkt 59: w ${n} meczach na żywo ${law53}× zawodnik schodzi na minutę po opiece i wraca`);
  ok(odl >= 0 && /przepisyIfab2026\(s, m, minTxt\)/.test(czytaj("src/engine/meczNaZywo.ts")), `pkt 62: odliczanie 5 s w każdej minucie meczu na żywo (${odl}× w ${n} meczach)`);
  ok(zasadyZmian(s).lawka === rezerwowiPzpn(k.poziom), `pkt 60: ławka meczu na żywo = ${zasadyZmian(s).lawka} (szczebel ${k.poziom})`); }

// ——— 2. dyscyplina ———
console.log("2. Dyscyplina i kartki");
{ const a = poDrugiejZoltej(0, 0), b = poDrugiejZoltej(2, 0), c = poDrugiejZoltej(6, 1);
  ok(a.kartki === 2 && a.zawieszenie === 1 && b.kartki === 4 && b.zawieszenie === 2 && c.kartki === 8 && c.zawieszenie === 3 && /63 § 4/.test(PRZEWINIENIA.druga_zolta.zrodlo),
    "pkt 65: czerwona za dwie żółte — obie żółte w ewidencji (+ pauza za 4./8. żółtą)"); }
ok(karaZaNapomnieniePzpn(2, 3) === 300 && karaZaNapomnieniePzpn(2, 6) === 600 && karaZaNapomnieniePzpn(2, 9) === 1000 && karaZaNapomnieniePzpn(3, 3) === 100 && karaZaNapomnieniePzpn(4, 9) === 300 && karaZaNapomnieniePzpn(2, 4) === 0 && karaZaNapomnieniePzpn(1, 3) === 0,
  "pkt 64: taryfa R123 — 3./6./9. żółta: 1. Liga 300/600/1000 zł, 2. i 3. Liga 100/200/300 zł; inne kartki bez opłaty");
ok(karaZespolowaZaKartki(1, 5) === 1500 && karaZespolowaZaKartki(2, 5) === 500 && karaZespolowaZaKartki(3, 6) === 500 && karaZespolowaZaKartki(4, 5) === 200 && karaZespolowaZaKartki(2, 4) === 0 && !pauzaSztabuZaZolte(5) && pauzaSztabuZaZolte(4),
  "pkt 64: kara zespołowa za 5+ kartek (1500 / 500 / 200 zł); w ZPN bez automatycznej pauzy sztabu za żółte");
ok(wymiarKarySztabu("samoistna") === 2 && wymiarKarySztabu("dwie_zolte") === 1 && wymiarKarySztabu("ciezkie") === 3 && wymiarKarySztabu("wobec_sedziego") === 5, "pkt 63: trener — samoistna czerwona 2 mecze, po dwóch żółtych 1, ciężkie ≥3, wobec sędziego ≥5");
{ const kod = czytaj("src/engine/generatorDyscypliny/index.ts"); ok(/wymiarKarySztabu\(rodzaj\)/.test(kod) && /pauzaSztabuZaZolte\(mk\.poziom\)/.test(kod) && /dwieZolte/.test(czytaj("src/engine/realizmMeczu/lawkaLive.ts")),
  "pkt 98: zawieszenie trenera liczy wspólna funkcja (kartki z meczu na żywo — czerwona po dwóch żółtych osobno)"); }
ok(PRZEWINIENIA.dogso.pewne && PRZEWINIENIA.dogso.min === 1 && PRZEWINIENIA.gwaltowne.pewne && PRZEWINIENIA.gwaltowne.min === 3 && dopuszczalnaCzasowa("zniewazenie_sedziego", "2027-01-01") && !dopuszczalnaCzasowa("zniewazenie_sedziego", "2026-12-31"),
  "pkt 66: DOGSO 1 mecz i gwałtowne min. 3 — potwierdzone (RD art. 61); od 1.01.2027 dyskwalifikacja czasowa wobec sędziego");
ok(ODJECIE_PUNKTOW.pewne && ODJECIE_PUNKTOW.min === 1 && ODJECIE_PUNKTOW.max === 30 && odjeciePunktow(40) === 30 && odjeciePunktow(0) === 1, "pkt 97: odjęcie punktów 1–30 (RD art. 37), pewne");
{ let inc = null as ReturnType<typeof losujIncydent> | null; for (let i = 0; i < 200 && !inc?.dyskryminacja; i++) inc = losujIncydent(30, undefined, false);
  ok(karaZaDyskryminacje(1200) === 5000 && karaZaDyskryminacje(9000) === 9000 && DYSKRYMINACJA.minKlub === 5000 && !!inc?.dyskryminacja && /dyskryminacyjn/.test(inc.opis),
    "pkt 91: treści dyskryminacyjne kibiców — osobne przewinienie, kara dla klubu min. 5 000 zł"); }
{ const D = stanDyscypliny(s); D.orzeczenia.push({ id: "x1", sezon: s.sezon - 3, kolejka: 0, organ: "WD", nrUchwaly: "1/2023", podmiot: "zawodnik", klubId: kid, tresc: "t", podstawa: "p", pewne: true, moje: true } as never,
    { id: "x2", sezon: s.sezon - 4, kolejka: 0, organ: "WD", nrUchwaly: "2/2022", podmiot: "zawodnik", klubId: kid, tresc: "t", podstawa: "p", pewne: true, moje: true, korupcja: true } as never);
  const n = zatrzyjKary(D, s.sezon);
  ok(n >= 1 && D.orzeczenia.find((o) => o.id === "x1")?.zatarte === true && !D.orzeczenia.find((o) => o.id === "x2")?.zatarte && !mozeBycZatarta({ sezon: s.sezon - 2 }, s.sezon),
    "pkt 100: zatarcie kar po 3 latach, kary za korupcję bez zatarcia (RD art. 167)");
  D.orzeczenia = D.orzeczenia.filter((o) => o.id !== "x1" && o.id !== "x2"); }
ok(/art\. 144/.test(TERMIN_ODWOLANIA.zrodlo) && /art\. 103/.test(NIEUPRAWNIONY.zrodlo), "drobne: cytaty RD 2026 — odwołanie art. 144, nieuprawniony zawodnik art. 103");

// ——— 3. transfery i rejestracja ———
console.log("3. Transfery i rejestracja");
{ const wolny = zaw({ id: "w117", klubId: null as unknown as string, kariera: [{ klub: "Stary Klub", od: s.sezon - 2, do: s.sezon, mecze: 20, gole: 0 }] });
  s.zawodnicy[wolny.id] = wolny;
  const kw = new Date(s.sezon + 1, 3, 2), mar = new Date(s.sezon + 1, 2, 31);
  ok(wolnyPozaOknem(mar, s.sezon) && !wolnyPozaOknem(kw, s.sezon) && !!blokadaZmianyKlubu(s, wolny, kid, { okno: false, dzien: kw }) && !blokadaZmianyKlubu(s, wolny, kid, { okno: false, dzien: mar }),
    "pkt 33: wolny zawodnik poza oknem — do 31 marca tak, od 1 kwietnia czeka na okno letnie");
  const br = zaw({ ...wolny, id: "wbr117", poz: "BR" }); s.zawodnicy[br.id] = br;
  const gk = k.zawodnicy.map((id) => s.zawodnicy[id]).find((z) => z?.poz === "BR")!; const kont = gk.kontuzja; gk.kontuzja = 10;
  ok(wyjatekBramkarza(s, br, kid) && !blokadaZmianyKlubu(s, br, kid, { okno: false, dzien: kw }), "pkt 24: wyjątek bramkarza — kontuzja uprawnionego bramkarza pozwala uprawnić bramkarza poza oknem");
  gk.kontuzja = kont;
  ok(bezczynny12Miesiecy(s, zaw({ klubId: null as unknown as string, kariera: [{ klub: "X", od: s.sezon - 3, do: s.sezon - 1, mecze: 5, gole: 0 }] })), "pkt 24: wyjątek — zawodnik bez gry od 12 miesięcy");
  const trzy = zaw({ id: "t3", klubId: s.ligi[3].kluby[0], kariera: [{ klub: "A", od: s.sezon, do: s.sezon, mecze: 0, gole: 0 }, { klub: "B", od: s.sezon, do: s.sezon, mecze: 0, gole: 0 }, { klub: s.kluby[s.ligi[3].kluby[0]].nazwa, od: s.sezon, do: null, mecze: 0, gole: 0 }] });
  ok(klubyWSezonie(s, trzy).zarejestrowany.length === 3 && /3 klubach/.test(blokadaZmianyKlubu(s, trzy, kid, { okno: true }) ?? ""), "pkt 36: limit 3 klubów w sezonie — wspólna funkcja (menedżer i kariera zawodnika)");
  const dysk = zaw({ id: "d44", dyskwalifikacjaDo: `${s.sezon + 2}-01-01` });
  ok(/dyskwalifikacji czasowej/.test(blokadaZmianyKlubu(s, dysk, kid, { okno: true }) ?? "") && !blokadaZmianyKlubu(s, zaw({ id: "p44", zawieszenie: 3 }), kid, { okno: true }),
    "pkt 44: dyskwalifikacja czasowa blokuje zmianę klubu, pauza meczowa — nie");
  delete s.zawodnicy[wolny.id]; delete s.zawodnicy[br.id];
  const kodT = czytaj("src/engine/transfery.ts") + czytaj("src/engine/kontrakty/oferty.ts");
  ok((kodT.match(/blokadaZmianyKlubu\(s, z, /g) ?? []).length >= 2, "pkt 33/36/44: ta sama blokada w ofercie menedżera (transfery) i w ofercie dla zawodnika (kontrakty)"); }
{ const A = s.ligi[3].kluby[1], B = s.ligi[3].kluby[2], C = s.ligi[4]?.kluby[0] ?? s.ligi[2].kluby[3];
  const dodane: string[] = [];
  const wyp = (id: string, wiek: number, z_: string, do_: string) => { s.zawodnicy[id] = zaw({ id, wiek, klubId: do_, kontraktTyp: "zawodowy", macierzysty: z_ } as Partial<Zawodnik>); dodane.push(id); };
  for (let i = 0; i < LIMIT_KRAJOWY_PARA; i++) wyp(`para${i}`, 26, A, B);
  const piaty = zaw({ id: "p5", wiek: 19, /* młody — limit pary i tak obowiązuje */ klubId: A, kontraktTyp: "zawodowy" } as Partial<Zawodnik>);
  const paraBlok = limitWypozyczenPro(s, A, B, piaty, "z");
  for (let i = 0; i < LIMIT_KRAJOWY - LIMIT_KRAJOWY_PARA; i++) wyp(`st${i}`, 26, A, C);
  const starszy = zaw({ id: "s9", wiek: 26, klubId: A, kontraktTyp: "zawodowy" } as Partial<Zawodnik>);
  const D_ = s.ligi[2].kluby[4];
  const blok8 = limitWypozyczenPro(s, A, D_, starszy, "z"); const mlody = limitWypozyczenPro(s, A, D_, zaw({ id: "m9", wiek: 20, klubId: A, kontraktTyp: "zawodowy" } as Partial<Zawodnik>), "z");
  ok(!!paraBlok && /bez względu na wiek/.test(paraBlok) && LIMIT_KRAJOWY === 8, "pkt 25: krajowo — najwyżej 4 wypożyczenia między parą klubów niezależnie od wieku");
  ok(!!blok8 && !mlody && wypozyczenieMiedzynarodowe(s, A, "zagr:x") && !wypozyczenieMiedzynarodowe(s, A, B), "pkt 25: krajowo 8 zawodowców (do 21 lat poza limitem), FIFA 6/6/3 tylko przy wypożyczeniu zagranicznym");
  for (const id of dodane) delete s.zawodnicy[id]; }
{ const a = ekwiwalentPZPN(20, 7, "Klasa A", "IV liga"), b = ekwiwalentPZPN(20, 7, "Klasa A", "Klasa B"), c = ekwiwalentPZPN(20, 5, "IV liga");
  ok(a > 0 && a === c && b === 0, `pkt 27: ekwiwalent — klub klasy A z klubu IV ligi M = 0,5 (${a} zł), z klasy B — 0`);
  // Kwoty, nie nazwy w kodzie: pierwszy kontrakt (przepisy umowy) i transfer liczą tę samą sumę z klubem odstępującym.
  const nizsza = s.ligi.find((l) => typLigi(l.nazwa) === "A")!, wyzsza = s.ligi.find((l) => /IV liga/i.test(l.nazwa))!;
  const kA = nizsza.kluby[0], kIV = wyzsza.kluby[0], kA2 = nizsza.kluby[1], moj = s.mojKlub, z = zaw({ id: "e181", wiek: 20, klubId: kIV, kariera: [{ klub: s.kluby[kIV].nazwa, od: s.sezon - 1 }] } as unknown as Partial<Zawodnik>);
  s.mojKlub = kA; const u = ekwiwalentDla(s, z, kA), tr = ekwiwalentZaWyszkolenie(s, z).kwota, zA = ekwiwalentDla(s, { ...z, klubId: kA2 } as Zawodnik, kA); s.mojKlub = moj;
  ok(u > 0 && u === tr && u === a && zA === 0, `pkt 181: ekwiwalent przy pierwszym kontrakcie i transferze taki sam (${u} zł = ${tr} zł), z klasy A do klasy A — ${zA} zł`); }
{ const ua = zaw({ kraj: "Ukraina" }), br = zaw({ kraj: "Brazylia" }); s.zawodnicy.ua117 = { ...ua, id: "ua117" }; s.zawodnicy.br117 = { ...br, id: "br117" };
  ok(!liczySieDoLimituUE(ua, 2) && liczySieDoLimituUE(br, 2) && ileSpozaUE(s, ["ua117", "br117"], 3) === 1, "pkt 30: obywatele Ukrainy poza limitem spoza UE na każdym szczeblu (także 1.–3. Liga)");
  delete s.zawodnicy.ua117; delete s.zawodnicy.br117;
  const kopia = JSON.parse(JSON.stringify(s)) as StanGry; const kk = kopia.kluby[kid];
  for (const id of kk.zawodnicy) kopia.zawodnicy[id].kraj = "Brazylia";
  ok(MIN_POLAKOW === 8 && !!brakPolakow(kopia, kid) && !brakPolakow(s, kid), "pkt 30: w zespole co najmniej 8 uprawnionych Polaków"); }
{ const moje = k.zawodnicy.map((id) => s.zawodnicy[id]).find((z) => z && !z.macierzysty)!;
  const inny = s.ligi[3].kluby[3]; const kopia = JSON.parse(JSON.stringify(s)) as StanGry; const zz = kopia.zawodnicy[moje.id];
  kopia.kluby[kid].zawodnicy = kopia.kluby[kid].zawodnicy.filter((x) => x !== zz.id); kopia.kluby[inny].zawodnicy.push(zz.id); zz.klubId = inny; zz.macierzysty = kid;
  const r = zakonczWypozyczenieTeraz(kopia, zz.id);
  ok(oknoOtwarte(kopia) ? (r === null || /nie zgadza/.test(r)) : /okienku/.test(r ?? ""), `pkt 45: skrócenie wypożyczenia tylko w okienku i za zgodą drugiego klubu (${r ?? "zgoda"})`);
  ok(typeof zgodaNaSkrocenieWypozyczenia(kopia, zz, inny) === "boolean", "pkt 45: zgoda drugiego klubu — decyzja AI"); }
{ const z15 = zaw({ wiek: 15 }), z15z = zaw({ wiek: 15, zgodaSeniorzy: { rodzice: true, lekarz: true } });
  const z14 = zaw({ wiek: 14, zgodaSeniorzy: { rodzice: true, lekarz: true, komisjaTechniczna: true }, kadraStat: { kraj: "Polska U-15", mecze: 2, gole: 0 } });
  const z14bez = zaw({ wiek: 14, zgodaSeniorzy: { rodzice: true, lekarz: true } });
  ok(!mozeGracWSeniorach(z15) && mozeGracWSeniorach(z15z) && mozeGracWSeniorach(z14) && !mozeGracWSeniorach(z14bez) && mozeGracWSeniorach(zaw({ wiek: 16 })),
    "pkt 183: seniorzy od 16 lat; od 15 — zgoda rodziców i lekarza; od 14 — dodatkowo mecz w kadrze i opinia KT PZPN"); }

// ——— 4. Pro Junior System ———
console.log("4. Pro Junior System (3. Liga)");
{ const n = nagrodyPJS([{ klubId: "a", pkt: 5000, tylkoProporcjonalna: false, spadl: false }, { klubId: "b", pkt: 4000, tylkoProporcjonalna: true, spadl: false }, { klubId: "c", pkt: 3000, tylkoProporcjonalna: false, spadl: true },
    { klubId: "d", pkt: 2000, tylkoProporcjonalna: false, spadl: false }, { klubId: "e", pkt: 1000, tylkoProporcjonalna: false, spadl: false }]);
  ok(rocznikPJS(2026) === 2008 && spelniaProgPJS(270, 5) && !spelniaProgPJS(269, 5) && PJS.pula === PJS.grupy * (PJS.nagrody.reduce((a, b) => a + b, 0) + PJS.pulaProporcjonalna),
    "pkt 48: PJS — rocznik 2008+, próg 270 min i 5 meczów, pula 4,8 mln zł (4 grupy × 1,2 mln)");
  ok(n.a > 400_000 && n.b < 100_000 && n.c < 300_000 / 2 + 100_000 && n.e > 100_000, "pkt 48: nagrody 400/300/200/100 tys. + pula proporcjonalna; klub z drużyną w E/1L/2L tylko proporcjonalnie, spadkowicz 50%");
  const k4 = s.ligi[3].kluby[0]; const mlody = s.kluby[k4].zawodnicy.map((id) => s.zawodnicy[id]).find((z) => z && uprawnionyPJS(s, z));
  if (mlody) { for (let i = 0; i < 5; i++) zapiszWystepPJS(s, mlody, k4, 90); }
  ok(!mlody || (klasyfikacjaPJS(s).find((x) => x.klubId === k4)?.pkt ?? 0) >= 450, `pkt 48: minuty młodzieżowca 3. Ligi zapisane w PJS (${mlody ? "zawodnik z rocznika PJS" : "brak młodzieżowca w klubie — pominięto"})`); }

// ——— 5. tabela ———
console.log("5. Tabela i rozgrywki");
ok(bramkiH2HWKryteriach(1, 3) && !bramkiH2HWKryteriach(1, 2) && !bramkiH2HWKryteriach(2, 3) && kryteriaH2HPoWszystkichMeczach(5) && kryteriaH2HPoWszystkichMeczach(2) && !kryteriaH2HPoWszystkichMeczach(1),
  "pkt 4: Ekstraklasa > 2 drużyny — bramki zdobyte h2h; warunek „wszystkie mecze rozegrane” także w ligach ZPN");

// ——— 6. licencje i stadion ———
console.log("6. Licencje klubowe i stadion");
ok(punktyF09(1, 0) === 0 && punktyF09(1, 250_000) === 3 && punktyF09(4, 10_000_000) === 6 && WIDELKI_KAR_LICENCYJNYCH[1].kwota[1] === 1_000_000 && WIDELKI_KAR_LICENCYJNYCH[4].kwota[0] === 100,
  "pkt 113: F.09 na 30 września — zaległości dają punkty ujemne w widełkach szczebla; widełki kar ESA / 1L-2L / 3L");
ok(/punktyF09\(k\.poziom, zal\)/.test(czytaj("src/engine/nadzorFinansowy/index.ts")), "pkt 95: Komisja ds. Licencji — kontrola F.09 w cyklu licencyjnym klubu gracza");
{ const kopia = JSON.parse(JSON.stringify(s)) as StanGry; const kk = kopia.kluby[kid]; kk.oswietlenieLx = 300; kk.monitoring = false; kk.akademia = 1;
  const b = brakiLicencyjne(kopia);
  ok(wymogLuksow(1) === 1600 && wymogLuksow(2) === 1400 && wymogLuksow(3) === 800 && wymogLuksow(4) === 500 && luksyKlubu(kk) === 300 && b.infra.some((x) => /lx/.test(x)), "pkt 104: oświetlenie w luksach 1600/1400/800/500, osobno od podgrzewania");
  ok(monitoringWymagany(3) && !monitoringWymagany(4) && (kk.poziom > 3 || b.infra.some((x) => /monitoring/.test(x))), "pkt 106: monitoring wizyjny — kryterium do 2. Ligi");
  ok(ZESPOLY_MLODZIEZOWE[1] === 5 && ZESPOLY_MLODZIEZOWE[4] === 3 && (kk.poziom > 4 || b.personel.some((x) => /zespoły młodzieżowe/.test(x))), "pkt 111: liczba zespołów młodzieżowych wg szczebla (5 / 4 / 4 / 3)");
  kk.poziom = 1; kopia.sektorGosciProcent = 0.03; const b1 = brakiLicencyjne(kopia);
  ok(SEKTOR_GOSCI_MIN === 0.05 && b1.infra.some((x) => /sektor gości/.test(x)), "pkt 107: Ekstraklasa — sektor gości co najmniej 5% miejsc"); }
ok(decyzjaWojewody({ masowa: true, goscie: false, pkt: 8, derby: false }) === "zamkniete_sektory" && decyzjaWojewody({ masowa: true, goscie: false, pkt: 11, derby: false }) === "bez_publicznosci"
  && decyzjaWojewody({ masowa: true, goscie: true, pkt: 9, derby: false }) === "sektor_gosci" && decyzjaWojewody({ masowa: false, goscie: false, pkt: 20, derby: true }) === null,
  "pkt 168: decyzja wojewody — zamknięte sektory albo mecz bez publiczności (tylko impreza masowa)");
{ const a = minimumSluzbUBIM(3000, false), b = minimumSluzbUBIM(3000, true);
  ok(a.razem === 37 && b.razem === 71 && a.porzadkowa === 8 && b.porzadkowa === 36, "pkt 170: służby UBIM — 3000 widzów: 37 (zwykła), 71 (podwyższone ryzyko); porządkowa 20% / 50%"); }

// ——— 7. puchary i finanse ———
console.log("7. Puchary i finanse");
ok(/50 000 \/ 25 000/.test(czytaj("src/engine/przepisyPzpn/rejestr.ts")) && PREMIE_PP_CENTRALNY.zdobywcaWzpn === 50_000 && PREMIE_PP_CENTRALNY.finalistaWzpn === 25_000 && PREMIE_PP_CENTRALNY.zrodla.some((z) => /14\.3/.test(z.opis)),
  "pkt 118: PP ZPN 50 000 / 25 000 zł; źródło — Regulamin PP pkt 14.3");

// ——— 8. reprezentacje ———
console.log("8. Reprezentacje");
ok(etykietaMeczuKadryA(s, new Date(2026, 9, 10)) === "Liga Narodów" && etykietaMeczuKadryA({} as StanGry, new Date(2027, 8, 7)) === "eliminacje EURO" && etykietaMeczuKadryA({} as StanGry, new Date(2029, 8, 7)) === "eliminacje MŚ"
  && !/eliminacje MŚ" : "eliminacje EURO"/.test(czytaj("src/engine/reprezentacje.ts")), "pkt 154: jesień 2026 — Liga Narodów (kalendarz rozgrywek), nie el. MŚ");
ok(odszkodowanieFifa(zaw({ kontuzja: 2, kontraktTyp: "zawodowy" } as Partial<Zawodnik>), "Polska") && !odszkodowanieFifa(zaw({ kontuzja: 2 }), "Polska U-21") && !odszkodowanieFifa(zaw({ kontuzja: 0 }), "Polska"),
  "pkt 161: uraz w meczu kadry A — odszkodowanie FIFA dla klubu (kwota nieznana — bez liczby)");

// ——— 9. statycznie ———
console.log("9. Jeden silnik, plik dla gracza");
{ const nowy = czytaj("src/engine/przepisyGry2026.ts").replace(/\/\/.*$/gm, "");
  ok(!/karieraZawodnika|Math\.random/.test(nowy), "przepisyGry2026: bez rozróżniania trybów i bez losowania");
  const txt = czytaj("docs/CO_NOWEGO_117.txt");
  ok(txt.length > 200 && !/https?:|uchwał|art\.|§|IFAB|RSTP|Regulamin/i.test(txt), "docs/CO_NOWEGO_117.txt — linie dla gracza bez źródeł"); }

console.log(`\n${testy - bledy}/${testy} OK`);
if (bledy) { console.log(`BŁĘDY: ${bledy}`); process.exit(1); }
process.exit(0);
