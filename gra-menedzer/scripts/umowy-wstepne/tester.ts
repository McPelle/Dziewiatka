// Tester P71/P72 — umowy wstępne klubów AI i limit prowizji agenta (obie kariery).
//  • AI zawiera umowy wstępne tylko z zawodnikami w ostatnich 6 miesiącach umowy (ostatni sezon, od rundy wiosennej),
//  • po wygaśnięciu kontraktu zawodnik przechodzi do nowego klubu (rejestr: umowa wstępna), żadna umowa nie wisi po przełomie,
//  • zawodnik klubu gracza: wiadomość przy podpisie i przy odejściu; gracz nie przedłuży mu umowy ani nie podpisze drugiej wstępnej,
//  • prowizja agenta (gracz i AI — jeden kod) w limitach 5% / 3% rocznej pensji, małoletni bez umowy zawodowej — 0 zł,
//  • determinizm: ten sam los → te same umowy wstępne i salda,
//  • kariera zawodnika: rynek AI działa tak samo, postać nie dostaje umowy wstępnej od AI.
//   npx tsx scripts/umowy-wstepne/tester.ts [--ziarno 11]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { performance } from "node:perf_hooks";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, nowySezon, przedluzKontrakt, prowizjaAgenta } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { wpisyTransferow } from "../../src/engine/rejestrTransferow";
import { zlozOferte, oknoUmowyWstepnej } from "../../src/engine/transfery";
import { umowyWstepneAI } from "../../src/engine/umowyWstepneAI";
import { prowizjaAgentaDla } from "../../src/engine/generatorRynku/agenci";
import { limitRoczny, rozliczenieAgenta, KOLEJEK_W_ROKU } from "../../src/engine/generatorRynku/agenciFifa";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, dalejDzienZawodnika } from "../../src/engine/karieraZawodnika";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const ZIARNO = +arg("--ziarno", "11");
const log = console.log; const cisza = () => { console.log = () => {}; console.warn = () => {}; }; const glos = () => { console.log = log; };
let bledy = 0;
function ok(w: boolean, opis: string, szcz: string[] = []) { glos(); log(`${w ? "✓" : "✗"} ${opis}`); if (!w) { bledy++; for (const x of szcz.slice(0, 6)) log(`   ✗ ${x}`); } }

/** Limit z przepisu liczony niezależnie (5% do progu, 3% od nadwyżki, pojedyncza reprezentacja; podwójna — klub płaci połowę 10%/6%). */
function limitKlubu(pensjaKol: number, lata: number): number {
  const roczna = pensjaKol * KOLEJEK_W_ROKU;
  const poj = limitRoczny(roczna, 100) * lata, podw = limitRoczny(roczna, 100, true) * lata / 2;
  return Math.max(poj, podw) + 10; // +10 zł zaokrąglenia
}

interface Umowa { id: string; nazw: string; do: string; zKlubu: string; gracza: boolean; sezon: number; prowizja: number; kDo: number; zmiana?: string }
interface Wynik { umowy: Umowy; bledyOkna: string[]; bledyLimitu: string[]; bledyRealizacji: string[]; brakWiad: string[]; postac: string[]; podpis: string; dodatkowe: string[] }
type Umowy = Map<string, Umowa>;

function obserwuj(s: StanGry, u: Umowy, w: Wynik) {
  const len = s.ligi[s.kluby[s.mojKlub].poziom - 1]?.terminarz.length ?? 30;
  for (const z of Object.values(s.zawodnicy)) {
    const st = u.get(z.id); if (st && s.sezon === st.sezon && z.kontraktDo !== st.kDo && !st.zmiana) st.zmiana = `kolejka ${s.kolejka}, dzień ${s.licznikDni}: umowa ${st.kDo}→${z.kontraktDo} w ${s.kluby[z.klubId ?? ""]?.nazwa ?? "—"}${z.przyszlyKlub ? "" : ", umowa wstępna zdjęta"}`;
    const p = z.przyszlyKlub; if (!p || p.klubId === s.mojKlub || u.has(z.id)) continue;
    const k = s.kluby[z.klubId ?? ""];
    const um: Umowa = { id: z.id, nazw: `${z.imie} ${z.nazwisko}`, do: p.klubId, zKlubu: z.klubId ?? "", gracza: z.klubId === s.mojKlub, sezon: s.sezon, prowizja: p.prowizja ?? -1, kDo: z.kontraktDo };
    u.set(z.id, um);
    if (!(z.kontraktDo <= s.sezon) || s.kolejka < Math.ceil(len / 2) || !k) w.bledyOkna.push(`${um.nazw}: umowa ${z.kontraktDo}, kolejka ${s.kolejka}/${len}`);
    const oczek = z.agent ? prowizjaAgentaDla(z.agent, p.warunki.pensja, p.warunki.lata, { wiek: z.wiek, kontraktTyp: z.kontraktTyp }) : 0;
    if (um.prowizja < 0 || um.prowizja > limitKlubu(p.warunki.pensja, p.warunki.lata)) w.bledyLimitu.push(`${um.nazw}: prowizja ${um.prowizja} > limit ${limitKlubu(p.warunki.pensja, p.warunki.lata)}`);
    if (z.agent && Math.abs(oczek - um.prowizja) > 10 && s.kluby[p.klubId] && s.kluby[p.klubId].poziom <= 3) w.bledyLimitu.push(`${um.nazw}: prowizja ${um.prowizja} ≠ wspólny kod ${oczek}`);
    if (s.karieraZawodnika?.zawodnikId === z.id) w.postac.push(um.nazw);
  }
}

function sprawdzPoPrzelomie(s: StanGry, u: Umowy, w: Wynik, stary: number) {
  const wp = wpisyTransferow(s);
  for (const um of u.values()) {
    if (um.sezon !== stary) continue;
    const z = s.zawodnicy[um.id]; if (!z) continue; // zakończył karierę
    if (!s.kluby[um.do] || s.kluby[um.do].wycofany) continue; // klub wycofany — umowa upada (MODEL)
    if (z.klubId !== um.do) w.bledyRealizacji.push(`${um.nazw}: w ${z.klubId ? s.kluby[z.klubId]?.nazwa : "wolnych"}, miał przejść do ${s.kluby[um.do]?.nazwa} (umowa do ${z.kontraktDo}${z.realny ? ", realny" : ""}${um.zmiana ? `; ${um.zmiana}` : ""}; ruchy: ${wp.filter((x) => x.z === um.id).slice(-3).map((x) => `${x.s} ${x.od ?? "—"}→${x.do ?? "—"} ${x.t}`).join("; ")})`);
    else if (!wp.some((x) => x.z === um.id && x.t === "umowaWstepna")) w.bledyRealizacji.push(`${um.nazw}: brak wpisu w rejestrze transferów`);
    if (um.gracza && !s.wiadomosci.some((x) => x.tekst.includes(um.nazw) && x.tekst.includes("umowy wstępnej"))) w.brakWiad.push(`${um.nazw}: brak wiadomości o odejściu`);
  }
  for (const z of Object.values(s.zawodnicy)) if (z.przyszlyKlub && z.przyszlyKlub.klubId !== s.mojKlub && (z.przyszlyKlub.od ?? 0) < s.sezon * 100) w.bledyRealizacji.push(`${z.nazwisko}: umowa wstępna z poprzedniego sezonu wisi po przełomie`);
}

function nowyWynik(): Wynik { return { umowy: new Map(), bledyOkna: [], bledyLimitu: [], bledyRealizacji: [], brakWiad: [], postac: [], podpis: "", dodatkowe: [] }; }

function menedzer(): Wynik {
  ustawZiarno(ZIARNO); cisza();
  const w = nowyWynik();
  const s = nowaGra("Jan Tester", SCIEZKI.find((x) => x.id === "krakow-i")!);
  rozpocznijKariere(s, s.ligi[1].kluby[ZIARNO % s.ligi[1].kluby.length]);
  const moj = () => s.kluby[s.mojKlub];
  // dwóch najlepszych dorosłych zawodników gracza: ostatni sezon umowy (ryzyko odejścia za darmo)
  const najl = moj().zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && !z.macierzysty && z.wiek >= 18).sort((a, b) => b.umiej - a.umiej).slice(0, 2);
  for (const z of najl) { z.kontraktDo = s.sezon; z.morale = 30; }
  const stary = s.sezon; let wymuszone = false, sprawdzoneGracza = false;
  for (let d = 0; d < 420 && s.sezon === stary; d++) {
    if (s.koniecSezonu) { nowySezon(s); break; }
    dalejDzien(s);
    // okno: przed nim AI nie podpisuje (oknoUmowyWstepnej), w nim — raz wymuszona seria (mnożnik testowy) dla klubu gracza
    if (!wymuszone && najl.every((z) => !oknoUmowyWstepnej(s, z) || z.przyszlyKlub)) { umowyWstepneAI(s, { mnoznik: 80, tylko: new Set(najl.map((z) => z.id)) }); wymuszone = true; }
    obserwuj(s, w.umowy, w);
    if (!sprawdzoneGracza) for (const um of w.umowy.values()) if (um.gracza) {
      sprawdzoneGracza = true;
      if (!s.wiadomosci.some((x) => x.tekst.includes(um.nazw) && x.tekst.includes("umowę wstępną"))) w.brakWiad.push(`${um.nazw}: brak wiadomości przy podpisie`);
      const bp = przedluzKontrakt(s, um.id); if (!bp || !bp.includes("umowę wstępną")) w.dodatkowe.push(`przedłużenie mimo umowy wstępnej z innym klubem: ${bp}`);
      break;
    }
  }
  // gracz: druga umowa wstępna z zawodnikiem AI, który już ją podpisał → odmowa
  const zajety = [...w.umowy.values()].find((u) => !u.gracza && s.zawodnicy[u.id]?.przyszlyKlub);
  if (zajety) { const b = zlozOferte(s, zajety.id, { kwota: 0, pensja: 1000, lata: 2 }, { wstepna: true }); if (!b) w.dodatkowe.push("gracz podpisał drugą umowę wstępną z zawodnikiem już związanym"); }
  if (s.sezon === stary && s.koniecSezonu) nowySezon(s);
  sprawdzPoPrzelomie(s, w.umowy, w, stary);
  w.podpis = [...w.umowy.values()].map((u) => `${u.id}>${u.do}:${u.prowizja}`).sort().join("|") + "#" + Object.values(s.kluby).map((k) => Math.round(k.kasa)).join(",");
  glos();
  return w;
}

function zawodnik(): Wynik {
  ustawZiarno(ZIARNO + 1); cisza();
  const w = nowyWynik();
  const s = swiatDlaKreatora("krakow-i"); const kl = klubyStartowe(s, "amator")[0];
  stworzKariereZawodnika(s, { imie: "Adam", nazwisko: "Wstępny", dataUr: "01.01.2005", pozS: "NAP", noga: "prawa", wzrost: 180, start: "amator", klubId: kl.klubId });
  const stary = s.sezon;
  for (let d = 0; d < 460; d++) {
    const r = dalejDzienZawodnika(s);
    if (r.typ === "nowySezon" || s.sezon !== stary) break;
    obserwuj(s, w.umowy, w);
  }
  sprawdzPoPrzelomie(s, w.umowy, w, stary);
  glos();
  return w;
}

function wypisz(nazwa: string, w: Wynik) {
  const u = [...w.umowy.values()];
  log(`— ${nazwa}: ${u.length} umów wstępnych AI (${u.filter((x) => x.gracza).length} z klubem gracza)`);
  ok(u.length > 0, `${nazwa}: kluby AI zawierają umowy wstępne`);
  ok(!w.bledyOkna.length, `${nazwa}: tylko zawodnicy w ostatnich 6 mies. umowy (od rundy wiosennej)`, w.bledyOkna);
  ok(!w.bledyLimitu.length, `${nazwa}: prowizja agenta w limicie (wspólny kod gracza i AI)`, w.bledyLimitu);
  ok(!w.bledyRealizacji.length, `${nazwa}: po wygaśnięciu umowy zawodnik przechodzi do nowego klubu`, w.bledyRealizacji);
  ok(!w.postac.length, `${nazwa}: postać gracza bez umów wstępnych AI`, w.postac);
}

// 1) limit prowizji — czyste funkcje (gracz: prowizjaAgenta, negocjacje: prowizjaAgentaDla, AI: ten sam kod)
{
  const b: string[] = [];
  for (const pensja of [50, 400, 2000, 8000, 30000, 60000, 120000]) for (const lata of [1, 2, 3, 5]) {
    for (const p of [1, 3, 5, 8, 10]) { const r = rozliczenieAgenta(p, pensja, lata); if (r.kwota > limitKlubu(pensja, lata)) b.push(`stawka ${p}%: ${r.kwota} > ${limitKlubu(pensja, lata)} (pensja ${pensja}, ${lata} l.)`); }
    const g = prowizjaAgenta(pensja, lata); if (g > limitKlubu(pensja, lata)) b.push(`prowizjaAgenta bez profilu: ${g}`);
    const g2 = prowizjaAgenta(pensja, lata, { agent: "Jan Agentowy", wiek: 25, kontraktTyp: "zawodowy" }); if (g2 !== prowizjaAgentaDla("Jan Agentowy", pensja, lata, { wiek: 25, kontraktTyp: "zawodowy" })) b.push(`prowizjaAgenta ≠ prowizjaAgentaDla (${g2})`);
  }
  if (prowizjaAgentaDla("Jan Agentowy", 3000, 3, { wiek: 16, kontraktTyp: "amator" }) !== 0) b.push("małoletni bez umowy zawodowej — prowizja ≠ 0");
  ok(!b.length, "limit prowizji agenta: 5% / 3% (podwójna 10% / 6%, klub połowę), małoletni 0 zł — gracz i AI jednym kodem", b);
}

const t0 = performance.now();
const TYLKO_Z = process.argv.includes("--tylko-zawodnik");
const m1 = TYLKO_Z ? nowyWynik() : menedzer();
if (!TYLKO_Z) {
wypisz("kariera menedżera", m1);
ok(m1.umowy.size > 0 && [...m1.umowy.values()].some((u) => u.gracza), "menedżer: AI podbiera zawodnika klubu gracza umową wstępną");
ok(!m1.brakWiad.length, "menedżer: gracz dostaje wiadomość przy podpisie i przy odejściu", m1.brakWiad);
ok(!m1.dodatkowe.length, "menedżer: bez przedłużenia i bez drugiej umowy wstępnej z zawodnikiem już związanym", m1.dodatkowe);
const m2 = menedzer();
ok(m1.podpis === m2.podpis, "determinizm: ten sam los → te same umowy wstępne i salda klubów");
}
const z1 = zawodnik();
wypisz("kariera zawodnika", z1);
glos();
log(`\n${bledy ? `✗ ${bledy} błędów` : "✓ 0 błędów"} (${((performance.now() - t0) / 1000).toFixed(0)} s)`);
process.exit(bledy ? 1 : 0);
