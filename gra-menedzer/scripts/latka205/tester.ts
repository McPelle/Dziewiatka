// Tester łatki 2.0.5 „Koniec kariery” — jeden silnik w obu trybach (engine/koniecKariery).
//  A. Setki symulowanych karier (model sezon po sezonie: wiek, spadek wiekowy, urazy, minuty) — rozkład wieku końca
//     kariery wg szczebla: zawodowcy kończą najwcześniej, w klasach A–C gra się po 40. i 45.; nikt nie przekracza granicy.
//  B. Oba tryby: ten sam świat (ziarno) w karierze menedżera i zawodnika — ocena końca każdego zawodnika identyczna przez
//     kolejne sezony (setki karier), ta sama ocena dla postaci gracza co dla AI; determinizm (dwa przebiegi = to samo).
//  C. Kariera menedżera: nowySezon — emerytury kadry wg wspólnej reguły, ceremonia legendy (mecz pożegnalny, numer),
//     były zawodnik w sztabie (ta sama osoba: DNA, nazwisko), archiwum emerytur, teksty z generatora rozmów.
//  D. Kariera zawodnika: propozycja zarządu (ta sama ocena), zakończenie, podsumowanie (statystyki, oś czasu, galeria,
//     historia klubu), ścieżki (kurs UEFA C → licencja, sędzia, agent), staż (B, B+A), świat liczy się dalej.
//  E. Przejście zawodnik → trener: ta sama osoba (imię, DNA, wiek, wygląd z edytora) w karierze menedżera; licencja;
//     zapis/wczytanie przed i po przejściu; dni w karierze menedżera.
//  F. Migracja: stary zapis kariery zakończonej w 2.0.0 (bez podsumowania) dostaje podsumowanie i ścieżki.
//  H. Brak ofert z prawdziwego rynku (engine/kontrakty: brakOfert) — ten sam w obu trybach; oferta albo miejsce w kadrze
//     zeruje czynnik, wolny zawodnik bez chętnych klubów ma czynnik 1; sezon.ts i kariera zawodnika liczą go tą samą funkcją.
//  G. Teksty: rozmowy z zarządem i pożegnania — każda inna (strażnik unikalności), bez błędów korektora.
//   npx tsx scripts/latka205/tester.ts [--kariery 400] [--dni 90]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { createHash } from "node:crypto";
import { performance } from "node:perf_hooks";
import type { StanGry, Zawodnik } from "../../src/engine/types";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI as SCIEZKI_GRY } from "../../src/data/sciezki";
import { rozpocznijKariere, nowySezon } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { udzialSpadku } from "../../src/engine/spadekWiekowy";
import { zakresUmiej } from "../../src/engine/zakresUmiej";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, mojZawodnik, kzStan, zakonczKariereZawodnika, weteranPoSezonie, ocenaKoncaZawodnika, dalejDzienPoKarierze, czyKoniecKariery } from "../../src/engine/karieraZawodnika";
import { ocenaKonca, maksKonca, progKonca, sciezkaAI, sciezkiDostepne, wybierzSciezke, licencjaPoKarierze, ofertyTrenera, przejdzDoKarieryMenedzera, mozeObjac, nastepnyKurs, stazZawodniczy, rozmowaZarzadu, pozegnanieKibicow, ZASADY, KOLEJNOSC_SCIEZEK, rynekKonca, type SciezkaPoKarierze } from "../../src/engine/koniecKariery";
import { brakOfert } from "../../src/engine/kontrakty";
import { stanPersonelu } from "../../src/engine/generatorSztabu/stan";
import { przygotujZTekstu } from "../../src/ui/zapis";
import { parametryTwarzy } from "../../src/ui/three/twarzParametry";
import { wygladOsoby, ustawWygladOsoby } from "../../src/engine/wygladOsoby";
import { wiekTreneraGracza } from "../../src/ui/wiekOsoby";
import { bezZrodel } from "../../src/engine/bezZrodel";
import { sprawdzTekst } from "../lowca-bledow/korektor";

const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const KARIERY = Number(arg("kariery", "400"));
const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const r6 = (x: unknown) => JSON.stringify(x, (_k, v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v));
const t0 = performance.now();
const kwantyl = (t: number[], q: number) => { const x = [...t].sort((a, b) => a - b); return x[Math.min(x.length - 1, Math.floor(q * x.length))]; };

// ——— A. setki karier: rozkład wieku końca kariery wg szczebla ———
console.log(`A. ${KARIERY} karier na każdą grupę szczebli — model sezon po sezonie (wspólna ocenaKonca)`);
function symulujKariere(id: string, poziom: number, poz: Zawodnik["poz"]): number {
  const [a, b] = zakresUmiej(poziom);
  const z = { id, dna: Number.parseInt(createHash("md5").update(id).digest("hex").slice(0, 8), 16), imie: "A", nazwisko: "B", poz, wiek: 27, umiej: a + (b - a) * 0.55, kontuzja: 0, urazy: 0, mecze: 20, cechy: [] } as unknown as Zawodnik;
  for (let sez = 2026; sez < 2026 + 40; sez++) {
    z.wiek++;
    const h = Number.parseInt(createHash("md5").update(`${id}|${sez}`).digest("hex").slice(0, 8), 16) / 2 ** 32;
    z.umiej *= 1 - udzialSpadku(z.wiek, poz === "BR") * (0.6 + h * 0.8);
    z.kontuzja = h < 0.12 ? Math.round(h * 100) : 0; if (z.kontuzja) z.urazy = (z.urazy ?? 0) + 1;
    z.mecze = z.umiej >= a ? 20 : z.umiej >= a - 5 ? 10 : 3;
    const o = ocenaKonca(z, poziom, sez, { meczeSezonu: z.mecze, kolejek: 30, najnizszy: poziom >= 9 });
    if (o.konczy) return z.wiek;
  }
  return 99;
}
const GRUPY: [string, number][] = [["Ekstraklasa / I liga", 1], ["II–III liga", 4], ["IV liga / okręgówka", 6], ["klasy A–C", 8]];
const POZ: Zawodnik["poz"][] = ["BR", "OBR", "POM", "NAP"];
const mediany: number[] = [];
const wyniki1: Record<string, number[]> = {};
for (const [nazwa, p] of GRUPY) {
  const w: number[] = [];
  for (let i = 0; i < KARIERY; i++) w.push(symulujKariere(`kar${p}-${i}`, p, POZ[i % 4]));
  wyniki1[nazwa] = w;
  const med = kwantyl(w, 0.5), p10 = kwantyl(w, 0.1), p90 = kwantyl(w, 0.9), max = Math.max(...w);
  const po40 = w.filter((x) => x >= 40).length / w.length, po45 = w.filter((x) => x >= 45).length / w.length;
  mediany.push(med);
  console.log(`   ${nazwa.padEnd(22)} mediana ${med} l. · p10 ${p10} · p90 ${p90} · max ${max} · gra po 40.: ${(po40 * 100).toFixed(0)}% · po 45.: ${(po45 * 100).toFixed(0)}%`);
  ok(max <= maksKonca(p, "BR") + 4, `${nazwa}: nikt nie gra ponad granicę szczebla (+4)`);
}
ok(mediany[0] >= 33 && mediany[0] <= 37, `zawodowcy kończą średnio w wieku 33–37 lat (mediana ${mediany[0]})`);
ok(mediany.every((m, i) => i === 0 || m >= mediany[i - 1]), `im niższy szczebel, tym dłuższa kariera (mediany ${mediany.join(" → ")})`);
ok(mediany[3] >= 39 && mediany[3] <= 46, `klasy A–C: mediana 39–46 lat (${mediany[3]})`);
{ const w = wyniki1["klasy A–C"]; ok(w.filter((x) => x >= 45).length / w.length >= 0.15 && w.some((x) => x >= 48), `klasy A–C: co najmniej 15% gra po 45., są 48–50-latkowie (realia niższych lig)`); }
{ const w2: number[] = []; for (let i = 0; i < 60; i++) w2.push(symulujKariere(`kar8-${i}`, 8, POZ[i % 4])); ok(r6(w2) === r6(wyniki1["klasy A–C"].slice(0, 60)), "determinizm: te same osoby i sezony → te same decyzje"); }
ok(progKonca(8, "BR") > progKonca(8, "POM") && maksKonca(8, "BR") > maksKonca(8, "POM"), "bramkarze grają dłużej niż pomocnicy");

// ——— B. oba tryby — ten sam świat, te same decyzje ———
console.log("B. Oba tryby: ten sam świat (ziarno) → identyczne decyzje dla setek karier; postać gracza — ta sama ocena");
ustawZiarno(2055); const M = cisza(() => nowaGra("Trener Parytetu", SCIEZKI_GRY.find((x) => x.id === "krakow-i")!));
ustawZiarno(2055); const Z = cisza(() => swiatDlaKreatora("krakow-i"));
function przebiegSwiata(s: StanGry): { konczy: number; decyzje: string } {
  const st = JSON.parse(JSON.stringify(s)) as StanGry; let konczy = 0; const dec: string[] = [];
  for (let sez = 0; sez < 6; sez++) for (const k of Object.values(st.kluby)) for (const id of k.zawodnicy) {
    const z = st.zawodnicy[id]; if (!z || (z as { _kon?: boolean })._kon) continue;
    z.wiek++; z.umiej *= 1 - udzialSpadku(z.wiek, z.poz === "BR");
    const o = ocenaKonca(z, k.poziom, st.sezon + sez, { meczeSezonu: z.mecze, kolejek: 30, rynek: rynekKonca(st, z) });
    if (o.konczy) { (z as { _kon?: boolean })._kon = true; konczy++; dec.push(`${id}:${z.wiek}:${o.glowny}:${sciezkaAI(z, k.poziom, false, st.sezon + sez)}`); }
  }
  return { konczy, decyzje: createHash("sha1").update(dec.join("|")).digest("hex") };
}
const bm = przebiegSwiata(M), bz = przebiegSwiata(Z);
const ileZaw = Object.values(M.kluby).reduce((a, k) => a + k.zawodnicy.length, 0);
ok(bm.konczy > 100 && bm.decyzje === bz.decyzje && bm.konczy === bz.konczy, `świat menedżera i zawodnika: ${ileZaw} zawodników × 6 sezonów — ${bm.konczy} końców karier, decyzje identyczne`);
ok(przebiegSwiata(M).decyzje === bm.decyzje, "determinizm: drugi przebieg świata menedżera — te same decyzje");
// rozkład ścieżek po karierze (ta sama funkcja wag co propozycje dla gracza)
{ const licz: Record<string, number> = {}; for (const z of Object.values(M.zawodnicy).slice(0, 3000)) { const sc = sciezkaAI(z, 5, false, 2030); licz[sc] = (licz[sc] ?? 0) + 1; }
  console.log(`   ścieżki emerytów (3000 osób): ${KOLEJNOSC_SCIEZEK.map((k) => `${k} ${licz[k] ?? 0}`).join(" · ")}`);
  ok(KOLEJNOSC_SCIEZEK.every((k) => (licz[k] ?? 0) > 0), "każda ścieżka po karierze występuje w świecie"); }

// ——— C. kariera menedżera: nowySezon — emerytury kadry ———
console.log("C. Kariera menedżera: emerytury w kadrze (wspólna reguła, ceremonia, sztab, archiwum)");
function swiatMenedzera(ziarno: number): { s: StanGry; legenda: string; starzy: string[] } {
  ustawZiarno(ziarno);
  const s = cisza(() => nowaGra("Robert Emerytalny", SCIEZKI_GRY.find((x) => x.id === "krakow-i")!));
  const liga = s.ligi.find((l) => l.poziom === 7) ?? s.ligi[s.ligi.length - 1];
  cisza(() => rozpocznijKariere(s, liga.kluby[1] ?? liga.kluby[0]));
  const k = s.kluby[s.mojKlub];
  cisza(() => stanPersonelu(s));
  const ids = k.zawodnicy.slice(0, 6);
  // legenda: wychowanek z 320 meczami w klubie, 49 lat — koniec pewny (wiek ponad granicą szczebla)
  const L = s.zawodnicy[ids[0]]; L.wiek = 55; L.wychowanek = k.nazwa; L.numer = L.numer || 7; L.kariera = [{ klub: k.nazwa, od: 2004, do: null, mecze: 320, gole: 41 }];
  for (const id of ids.slice(1)) { const z = s.zawodnicy[id]; z.wiek = 51 + (id.length % 3); z.umiej = Math.max(5, zakresUmiej(k.poziom)[0] - 8); }
  return { s, legenda: ids[0], starzy: ids };
}
const c1 = swiatMenedzera(3101);
const kc = c1.s.kluby[c1.s.mojKlub]; const numerL = c1.s.zawodnicy[c1.legenda].numer; const dnaL = c1.s.zawodnicy[c1.legenda].dna;
cisza(() => nowySezon(c1.s));
const em = (c1.s.emerytury ?? []).filter((e) => e.klubId === kc.id);
ok(!c1.s.zawodnicy[c1.legenda] && em.some((e) => e.id === c1.legenda && e.zasluzony), "legenda klubu kończy karierę (wspólna reguła) i trafia do archiwum jako zasłużona");
ok((kc.numeryZastrzezone ?? []).includes(numerL), `numer legendy (${numerL}) zastrzeżony`);
ok(c1.s.wiadomosci.some((w) => /Mecz pożegnalny/.test(w.tekst)), "wiadomość: mecz pożegnalny");
ok(em.length >= 3, `emerytury w kadrze: ${em.length} (powody: ${[...new Set(em.map((e) => e.powod))].join(", ")}; ścieżki: ${em.map((e) => e.sciezka).join(", ")})`);
const swiatEm = (c1.s.emerytury ?? []).length;
ok(swiatEm > em.length + 20, `emerytury w całym świecie po sezonie: ${swiatEm}`);
{ // były zawodnik w sztabie: ta sama osoba (DNA)
  const st = stanPersonelu(c1.s); const byli = st.osoby.filter((o) => o.id.startsWith("ps:byly:"));
  // wymuszenie (jeśli losowanie ścieżek nikogo nie wprowadziło): ten sam mechanizm dla kolejnego emeryta
  let byly = byli[0];
  if (!byly) { const { wejdzDoSztabu } = require("../../src/engine/koniecKariery") as typeof import("../../src/engine/koniecKariery"); const z = { ...JSON.parse(JSON.stringify(Object.values(c1.s.zawodnicy)[0])), id: "test-byly", imie: "Edward", nazwisko: "Weteranowski", dna: 123456789, wiek: 44, poz: "POM" } as Zawodnik; wejdzDoSztabu(c1.s, z, "skaut", kc, { mecze: 200 }); byly = stanPersonelu(c1.s).osoby.find((o) => o.id === "ps:byly:test-byly")!; }
  ok(!!byly && !!byly.byly && byly.byly.klub === kc.nazwa, `były zawodnik w sztabie klubu: ${byly?.imie} ${byly?.nazwisko} (${byly?.rola}, wcześniej ${byly?.byly?.mecze} meczów)`);
  const zr = em.find((e) => `ps:byly:${e.id}` === byly?.id);
  ok(!zr || zr.dna === byly.dna, "ta sama osoba w sztabie: DNA emeryta = DNA członka sztabu");
  void dnaL;
}
{ const c2 = swiatMenedzera(3101); cisza(() => nowySezon(c2.s)); ok(r6((c2.s.emerytury ?? []).map((e) => [e.id, e.wiek, e.powod, e.sciezka])) === r6((c1.s.emerytury ?? []).map((e) => [e.id, e.wiek, e.powod, e.sciezka])), "determinizm: ten sam seed → te same emerytury i ścieżki w świecie menedżera"); }

// ——— D. kariera zawodnika: propozycja, zakończenie, podsumowanie, ścieżki ———
console.log("D. Kariera zawodnika: propozycja zarządu, ceremonia, podsumowanie, ścieżki po karierze");
function swiatZawodnika(ziarno: number, wiek = 23): StanGry {
  ustawZiarno(ziarno);
  let s = cisza(() => swiatDlaKreatora("krakow-i"));
  const kl = klubyStartowe(s, "amator");
  s = cisza(() => stworzKariereZawodnika(s, { imie: "Marian", nazwisko: "Długogrający", dataUr: `11.05.${s.sezon - 23}`, pozS: "SO", noga: "prawa", wzrost: 184, start: "amator", klubId: kl[kl.length - 1].klubId, numer: 4,
    wyglad: { wersja: 1, v: { siwienieOd: 33, lysienie: 0.5, lysienieOd: 35 } } as never }));
  const z = mojZawodnik(s); z.wiek = wiek; z.dataUr = `11.05.${s.sezon - wiek}`; // weteran „po latach” (bez symulacji 20 sezonów)
  return s;
}
let s = swiatZawodnika(4401);
{
  const z = mojZawodnik(s); const k = s.kluby[s.mojKlub];
  // postać gracza: ta sama ocena co AI (ta sama funkcja i argumenty)
  z.wiek = 47; z.dataUr = `11.05.${s.sezon - 47}`; z.umiej = Math.max(4, zakresUmiej(k.poziom)[0] - 9); z.kariera = [{ klub: k.nazwa, od: s.sezon - 20, do: null, mecze: 180, gole: 12 }];
  const oz = ocenaKoncaZawodnika(s, s.sezon), oa = ocenaKonca(z, k.poziom, s.sezon, { najnizszy: k.poziom >= s.ligi.length, rynek: rynekKonca(s, z) });
  ok(r6(oz) === r6(oa), `postać gracza: ta sama ocena końca co zawodnik AI (szansa ${oz.szansa.toFixed(2)}, główny powód: ${oz.glowny})`);
  const wym = { ...oz, konczy: true };
  weteranPoSezonie(s, wym);
  const kz = kzStan(s);
  ok(!!kz.propozycjaKonca && kz.propozycjaKonca.tekst.length > 60 && !kz.koniec, `propozycja zarządu (gracz decyduje, bez przymusu): „${kz.propozycjaKonca?.tekst.slice(0, 110)}…”`);
  z.wychowanek = k.nazwa; z.kariera = [{ klub: k.nazwa, od: s.sezon - 24, do: null, mecze: 320, gole: 25 }];
  zakonczKariereZawodnika(s, "propozycjaKlubu");
  ok(czyKoniecKariery(s) && !!s.poKarierze && !k.zawodnicy.includes(z.id), "koniec kariery: zawodnik schodzi z kadry, powstaje życie po karierze");
  const p = s.poKarierze!.podsumowanie;
  ok(p.mecze >= 320 && p.kluby.length >= 1 && p.os.some((w) => w.rodzaj === "koniec") && p.os.some((w) => w.rodzaj === "start") && p.galeria.length >= 1, `podsumowanie: ${p.mecze} meczów, ${p.gole} goli, ${p.kluby.length} klub(y), oś czasu ${p.os.length} wpisów, galeria ${p.galeria.length} portretów`);
  ok(!!p.ceremonia?.meczPozegnalny && p.ceremonia.zastrzezonyNumer === z.numer && p.historiaKlubu.legenda, `ceremonia: mecz pożegnalny, numer ${p.ceremonia?.zastrzezonyNumer} zastrzeżony, legenda klubu (${p.historiaKlubu.opis})`);
  ok((p.ceremonia?.opisy.length ?? 0) >= 2, `pożegnanie z kibicami (generator rozmów): „${p.ceremonia?.opisy[0]?.slice(0, 100)}…”`);
  ok(kzStan(s).odtworzenia?.length ? false : true, "strażnik nie przywraca zawodnika po zakończeniu kariery");
  // świat liczy się dalej (ten sam silnik) — kilka dni po karierze
  const sc = sciezkiDostepne(s);
  ok(sc.length === 9 && sc.find((x) => x.sciezka === "trener")?.warunek.includes("UEFA C") === true, `9 ścieżek po karierze; trener: ${sc.find((x) => x.sciezka === "trener")?.warunek}`);
  ok(sc.find((x) => x.sciezka === "sedzia")?.dostepna === false, `sędzia w wieku ${z.wiek} lat — granica wieku kolegium (${sc.find((x) => x.sciezka === "sedzia")?.warunek})`);
}
// staż: 5 lat III ligi → od razu UEFA B; 7 lat Ekstraklasy/I ligi → B+A
{ const z = mojZawodnik(s);
  ok(nastepnyKurs([], stazZawodniczy(s, { ...z, kariera: [] }, { 2020: 4, 2021: 3, 2022: 4, 2023: 4, 2024: 3 }), s.sezon)?.kod === "B", "staż 5 sezonów na III lidze lub wyżej → kurs UEFA B bez UEFA C (uchwała PZPN § 30)");
  ok(nastepnyKurs([], stazZawodniczy(s, { ...z, kariera: [] }, Object.fromEntries([2015, 2016, 2017, 2018, 2019, 2020, 2021].map((r) => [r, 1]))), s.sezon)?.kod === "BA", "staż 7 sezonów w Ekstraklasie/I lidze → kurs UEFA B+A (§ 18)");
  ok(nastepnyKurs([{ kod: "lic-B", nazwa: "", od: s.sezon }], { centralny: 0, doIII: 0 }, s.sezon)?.czekajDo === s.sezon + 1, "UEFA A dopiero rok po dyplomie UEFA B (§ 14)");
  ok(nastepnyKurs([{ kod: "lic-PRO", nazwa: "", od: 2020 }], { centralny: 0, doIII: 0 }, s.sezon) === null, "po UEFA Pro nie ma kolejnego kursu"); }

// ——— E. przejście zawodnik → trener (ta sama osoba) ———
console.log("E. Przejście zawodnik → trener (kariera menedżera tą samą osobą)");
{
  const z0 = JSON.parse(JSON.stringify(mojZawodnik(s))) as Zawodnik;
  ok(!!mozeObjac(s, s.ligi[s.ligi.length - 1].kluby[0]), `bez licencji nie można objąć klubu: „${mozeObjac(s, s.ligi[s.ligi.length - 1].kluby[0])}”`);
  const opis = wybierzSciezke(s, "trener");
  ok(!!s.poKarierze?.kurs && /UEFA C/.test(s.poKarierze.kurs.nazwa), `ścieżka trenera: ${s.poKarierze?.kurs?.nazwa} (${s.poKarierze?.kurs?.dni} dni) — „${opis.slice(0, 90)}…”`);
  // zapis i wczytanie w trakcie kursu
  ustawWygladOsoby(z0.dna!, null);
  s = przygotujZTekstu(JSON.stringify(s));
  ok(!!s.poKarierze?.kurs && !!wygladOsoby(z0.dna!), "zapis/wczytanie w trakcie kursu: kurs trwa, wygląd z edytora wraca do rejestru");
  let dni = 0; const sez0 = s.sezon;
  for (; dni < 200 && !licencjaPoKarierze(s); dni++) cisza(() => dalejDzienPoKarierze(s));
  ok(licencjaPoKarierze(s) === "C", `po ${dni} dniach świata (ten sam silnik dnia) — licencja UEFA C (${s.poKarierze?.uprawnienia.map((u) => u.nazwa).join(", ")})`);
  const of = ofertyTrenera(s);
  ok(of.length > 0 && of.every((o) => o.wymagana === "C"), `oferty pracy z licencją C: ${of.slice(0, 3).map((o) => `${o.klub} (${o.liga})`).join("; ")}`);
  const cel = of[0];
  const hPrzed = r6(parametryTwarzy({ dna: z0.dna!, seed: z0.imie + z0.nazwisko, wiek: 50, rola: "trener" }));
  cisza(() => przejdzDoKarieryMenedzera(s, cel.klubId));
  ok(!s.karieraZawodnika && s.mojKlub === cel.klubId && s.trener === `${z0.imie} ${z0.nazwisko}`, `kariera menedżera: ${s.trener} prowadzi ${s.kluby[s.mojKlub].nazwa}`);
  ok(s.trenerDna === z0.dna && s.trenerDataUr === z0.dataUr && s.trenerWzrost === z0.wzrost, "ta sama osoba: DNA (twarz), data urodzenia, wzrost");
  ok(wiekTreneraGracza(s) === s.sezon - Number(z0.dataUr!.slice(-4)), `wiek trenera = wiek byłego zawodnika (${wiekTreneraGracza(s)} l.)`);
  ok(s.trenerLicencja === "C" && /meczów/.test(s.trenerBylyPilkarz ?? ""), `licencja UEFA C z kursu, kariera piłkarska w profilu: „${s.trenerBylyPilkarz}”`);
  ok(!s.zawodnicy[z0.id] && !Object.values(s.kluby).some((k) => k.zawodnicy.includes(z0.id)), "były zawodnik nie gra już w świecie (kopia w historii)");
  // zapis → wczytanie po przejściu (nowe uruchomienie: rejestr wyglądu pusty)
  ustawWygladOsoby(z0.dna!, null);
  s = przygotujZTekstu(JSON.stringify(s));
  ok(s.trener === `${z0.imie} ${z0.nazwisko}` && !!s.poKarierze?.przejscie && !!wygladOsoby(z0.dna!), "zapis/wczytanie po przejściu: trener, historia kariery zawodnika i wygląd zachowane");
  ok(r6(parametryTwarzy({ dna: s.trenerDna!, seed: s.trenerSeed ?? s.trener, wiek: 50, rola: "trener" })) === hPrzed, "twarz trenera (wiek 50) = twarz byłego zawodnika w wieku 50 lat");
  let blad = "";
  for (let d = 0; d < 20; d++) { try { cisza(() => dalejDzien(s)); } catch (e) { blad = String(e); break; } }
  ok(!blad && !s.karieraZawodnika, `20 dni kariery menedżera po przejściu bez błędów${blad ? `: ${blad}` : ""}`);
  void sez0;
}

// ——— D2. inne ścieżki (sędzia, agent) — determinizm i postęp ———
console.log("D2. Inne ścieżki: sędzia (młodszy emeryt), agent FIFA, ekspert TV — postęp i determinizm");
function sciezkaTest(ziarno: number, sc: SciezkaPoKarierze, wiek: number): { opis: string; upr: string[]; hasz: string } {
  const st = swiatZawodnika(ziarno, wiek);
  const z = mojZawodnik(st); z.kariera = [{ klub: st.kluby[st.mojKlub].nazwa, od: st.sezon - 10, do: null, mecze: 150, gole: 8 }];
  zakonczKariereZawodnika(st, "wybor");
  const opis = wybierzSciezke(st, sc);
  for (let d = 0; d < 400 && st.poKarierze?.kurs; d++) cisza(() => dalejDzienPoKarierze(st));
  return { opis, upr: st.poKarierze!.uprawnienia.map((u) => u.nazwa), hasz: createHash("sha1").update(r6(st.poKarierze)).digest("hex") };
}
{ const a = sciezkaTest(5150, "sedzia", 31); ok(a.upr.some((u) => /klasy B/.test(u)), `sędzia: ${a.upr.join(", ")}`);
  const b = sciezkaTest(5150, "sedzia", 31); ok(a.hasz === b.hasz, "determinizm ścieżki sędziego (ten sam seed → ten sam przebieg)"); }
{ const a = sciezkaTest(5151, "agent", 34); ok(a.upr.some((u) => /agenta/.test(u)), `agent: ${a.upr.join(", ")}`); }

// ——— F. migracja starego zapisu (2.0.0: koniec bez podsumowania) ———
console.log("F. Migracja zapisu");
{
  const st = swiatZawodnika(6001, 36);
  const kz = kzStan(st); const z = mojZawodnik(st);
  kz.koniec = { data: "01.06.2027", sezon: st.sezon, wiek: z.wiek, powod: "wybor", opis: "stary koniec" };
  const t = JSON.stringify(st, (k, v) => (k === "poKarierze" || k === "emerytury" ? undefined : v));
  const w = przygotujZTekstu(t);
  ok(!!w.poKarierze && w.poKarierze.podsumowanie.imie === z.imie && Array.isArray(w.poKarierze.uprawnienia), "stary zapis zakończonej kariery (2.0.0) → podsumowanie i życie po karierze");
  const m = przygotujZTekstu(JSON.stringify(c1.s, (k, v) => (k === "emerytury" ? undefined : v)));
  ok(!m.poKarierze && !m.emerytury && !!m.mojKlub, "stary zapis kariery menedżera bez pól 2.0.5 wczytuje się bez zmian");
}

// ——— G. teksty: każda rozmowa inna, poprawna polszczyzna, bez źródeł w UI ———
console.log("G. Teksty z generatora rozmów");
{
  const st = swiatZawodnika(7001); const k = st.kluby[st.mojKlub];
  const zbior = new Set<string>(); const uwagi: string[] = [];
  const zs = Object.values(st.zawodnicy).slice(0, 150);
  for (const z of zs) {
    for (const t of [rozmowaZarzadu(st, z, k, { lat: 12, mecze: 230, powod: "wiek — organizm coraz wolniej się regeneruje", oferta: "miejsce w sztabie" }), pozegnanieKibicow(st, z, k, { lat: 12, mecze: 230 })]) {
      zbior.add(t); for (const u of sprawdzTekst(t)) if (u.waga === "blad") uwagi.push(`${u.opis}: ${u.fragment}`);
    }
  }
  ok(zbior.size === zs.length * 2, `${zs.length * 2} rozmów i pożegnań — wszystkie różne (${zbior.size})`);
  ok(uwagi.length === 0, `korektor: ${uwagi.length} błędów${uwagi.length ? `: ${uwagi.slice(0, 3).join(" | ")}` : ""}`);
  ok(ZASADY.every((x) => !/uchwał|§|fifa\.com|pzpn\.pl/i.test(bezZrodel(x.tresc))), "treść zasad dla gracza bez źródeł (bezZrodel)");
  ok(ZASADY.filter((x) => x.pewnosc === "model").length >= 1 && ZASADY.every((x) => x.zrodlo.length > 10), `zasady: ${ZASADY.length} (zweryfikowane ${ZASADY.filter((x) => x.pewnosc === "zweryfikowane").length}, model ${ZASADY.filter((x) => x.pewnosc === "model").length}) — każda ze źródłem w kodzie`);
}

// ——— H. brak ofert z prawdziwego rynku (engine/kontrakty, 2.0.2) ———
console.log("H. Brak ofert z rynku kontraktów — jeden silnik dla obu karier");
{
  const wet = Object.values(M.zawodnicy).filter((z) => z.klubId && z.wiek >= 30);
  const rozne = wet.filter((z) => brakOfert(M, z) !== brakOfert(Z, Z.zawodnicy[z.id]));
  const rozk = [0, 0.1, 0.3, 1].map((p) => wet.filter((z) => brakOfert(M, z) === p).length);
  ok(wet.length > 200 && !rozne.length, `brakOfert identyczny w świecie menedżera i zawodnika (${wet.length} weteranów; 0: ${rozk[0]}, 0,1: ${rozk[1]}, 0,3: ${rozk[2]}, 1: ${rozk[3]})`);
  const hash = (s: StanGry) => createHash("sha1").update(JSON.stringify([s.oferty, s.kontrakty ?? null])).digest("hex");
  const h0 = hash(M); for (const z of wet.slice(0, 200)) brakOfert(M, z);
  ok(hash(M) === h0, "brakOfert nie zmienia stanu (nie składa ofert, nie losuje)");
  // poza hierarchią kadry, bez kontraktu — rynek decyduje; oferta z licytacji zeruje czynnik
  const z = wet.find((x) => typeof x.kontraktDo === "number" && brakOfert(M, x) >= 0.2)!;
  const przed = brakOfert(M, z);
  M.oferty = [...(M.oferty ?? []), { zawodnikId: z.id } as never];
  ok(!!z && przed >= 0.2 && brakOfert(M, z) === 0 && rynekKonca(M, z) === 0, `oferta z rynku zeruje „brak ofert” (${z?.imie} ${z?.nazwisko}, ${z?.wiek} l.: ${przed.toFixed(2)} → 0)`);
  M.oferty = M.oferty.filter((o) => o.zawodnikId !== z.id);
  // wolny zawodnik, którego nikt nie chce: czynnik 1 i wyższa szansa końca niż z ofertą
  const w = { ...JSON.parse(JSON.stringify(z)), id: "h-wolny", klubId: null, umiej: 1, wiek: 36 } as Zawodnik;
  const brak = brakOfert(M, w);
  const k = M.kluby[z.klubId!];
  const oBez = ocenaKonca(w, k.poziom, M.sezon, { rynek: brak }), oZ = ocenaKonca(w, k.poziom, M.sezon, { rynek: 0 });
  ok(brak >= 0.2 && oBez.czynniki.oferty === brak && oBez.szansa > oZ.szansa, `wolny zawodnik 36 l.: brak ofert ${brak.toFixed(2)}, szansa końca ${oBez.szansa.toFixed(2)} (z ofertą ${oZ.szansa.toFixed(2)})`);
  ok(rynekKonca(M, { ...w, wiek: 25 }) === 0, "przed 30. rokiem życia rynek nie wpływa na decyzję (bez liczenia)");
  // postać gracza: ta sama funkcja rynku co zawodnicy świata
  const sg = swiatZawodnika(8101, 34); const zg = mojZawodnik(sg);
  ok(ocenaKoncaZawodnika(sg).czynniki.oferty === brakOfert(sg, zg), `postać gracza: „brak ofert” z tego samego rynku (${brakOfert(sg, zg).toFixed(2)})`);
}

console.log(`\n${bledy.length ? `✗ błędów: ${bledy.length}` : "✓ bez błędów"} · ${((performance.now() - t0) / 1000).toFixed(0)} s`);
process.exit(bledy.length ? 1 : 0);
