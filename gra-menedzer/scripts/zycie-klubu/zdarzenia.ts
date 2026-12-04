// Tester zdarzeń klubowych (src/engine/generatorZyciaKlubu/zdarzenia + ustroj):
//   npx tsx scripts/zycie-klubu/zdarzenia.ts [--sezony N] [--poziomy 1,4,9] [--probka N] [--odpowiedzi losowe|domyslne]
// Symuluje kilka sezonów dzień po dniu (dalejDzien + nowySezon) dla klubu gracza na wybranych szczeblach (domyślnie
// Ekstraklasa, III liga i najniższa klasa — klasa B) i sprawdza:
//  • zero powtórek w krótkim czasie: ten sam kod przed upływem cooldownu, ten sam tekst w ciągu 200 dni;
//  • zgodność ze szczeblem i ustrojem: walne zebranie członków / komisja rewizyjna / składki tylko w stowarzyszeniu,
//    rada nadzorcza / akcjonariusze / zgromadzenie wspólników tylko w spółce, sołtys / OSP / bus / kanapki / koszenie przez
//    prezesa nie w Ekstraklasie, telewizja klubowa / gala sponsorów nie w klasie B;
//  • brak treści zakazanych (polityka, wulgaryzmy, prawdziwe marki i media), brak niewypełnionych szablonów;
//  • sprawy prywatne („afery”, ślub, dziecko) — nigdy prawdziwi zawodnicy;
//  • limit wiadomości na tydzień, unikalność DNA gości, liczba różnych zdarzeń (katalog + warianty).
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { ustawAutoBadania } from "../../src/engine/extranet";
import { decyzjeZycia, katalogZdarzen, LIMIT_TYG, odpowiedzZycia, sluchaczeZycia, stanZycia, ustrojKlubu, defZdarzenia } from "../../src/engine/generatorZyciaKlubu";
import { Los } from "../../src/engine/generatorSwiata/los";
import type { StanGry } from "../../src/engine/types";
import { CD_DOMYSLNY } from "../../src/engine/generatorZyciaKlubu/zdarzenia";

const argv = process.argv.slice(2);
const opt = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const SEZONY = Number(opt("sezony", "2"));
const POZIOMY = opt("poziomy", "1,4,0").split(",").map(Number); // 0 = najniższa liga ścieżki (klasa B)
const PROBKA = Number(opt("probka", "14"));
const ODP = opt("odpowiedzi", "losowe");
console.warn = () => {};
const linia = (t = "") => console.log(t);
let bledy = 0, ostrz = 0;
const blad = (t: string) => { bledy++; if (bledy <= 60) console.log(`  ✗ BŁĄD: ${t}`); };
const uwaga = (t: string) => { ostrz++; if (ostrz <= 30) console.log(`  ! ${t}`); };

const ZAKAZANE = /orlen|lotos|biedronk|lidl|żabk|polsat|tvn|tvp\b|canal\+|onet|interia|wp\.pl|przegląd sportowy|sport\.pl|meczyki|kurwa|chuj|pierdol|jeb[aię]|pedał|ciot|żyd|murzyn|cygan|\bpis\b|platforma obywatelska|konfederacj|lewic|tusk|kaczyński|nawrocki|prezydent duda|andrzej duda|\bnike\b|adidas|\bpuma\b|macron|coca|pepsi|red bull|tiktok|facebook|instagram|youtube/i;
// słowo → dozwolone (forma/szczebel)
const REGULY: { re: RegExp; ok: (u: { forma: string; sz: string; spolka: boolean; rada: boolean }) => boolean; opis: string }[] = [
  { re: /walne(go|m)? zebrani[ea] członków|komisj[aię] rewizyjn|składk[ia] członkowsk|statut(u|cie)? stowarzyszenia/i, ok: (u) => !u.spolka, opis: "organy stowarzyszenia w spółce" },
  { re: /rad[ayzę] nadzorcz/i, ok: (u) => u.spolka && u.rada, opis: "rada nadzorcza poza spółką z RN" },
  { re: /akcjonariusz/i, ok: (u) => u.forma === "sa" || (u.forma === "spolkaMiejska" && u.sz === "elita"), opis: "akcjonariusze poza SA" },
  { re: /zgromadzeni[ea] wspólników/i, ok: (u) => u.spolka, opis: "zgromadzenie wspólników poza spółką" },
  { re: /sołty|\bOSP\b|ochotnicza straż|koło gospodyń|kanapki|\bbus(a|em|ie)?\b|kontener|zrzutka|kosi(ł|ła)? boisko|prezes[^.]{0,30}kosi/i, ok: (u) => u.sz !== "elita", opis: "realia wiejskie/amatorskie w Ekstraklasie" },
  { re: /telewizj[aię] klubow|gala partnerów|klub biznesu|biegły rewident|loż[ay] VIP/i, ok: (u) => u.sz !== "gminny", opis: "realia zawodowe w klasie B/A" },
];

function graj(poziomWej: number, ziarno: number) {
  ustawZiarno(ziarno);
  const sc = SCIEZKI[ziarno % Math.max(1, SCIEZKI.length - 1)];
  const s: StanGry = nowaGra("Tester", sc);
  const poziom = poziomWej === 0 ? s.ligi.length : poziomWej;
  const liga = s.ligi[poziom - 1];
  const id = liga.kluby[new Los("zd-test", ziarno).int(0, liga.kluby.length - 1)];
  rozpocznijKariere(s, id);
  const nazwa = `${s.kluby[id].nazwa} (${liga.nazwa}, ${sc.nazwa})`;
  linia(`\n══════ ${nazwa} ══════`);
  const tyg = new Map<number, number>(); const los = new Los("zd-odp", ziarno);
  let biez = 0; const fn = () => { biez++; }; sluchaczeZycia.push(fn);
  let dni = 0, dec = 0, odp = 0;
  for (let sez = 0; sez < SEZONY; sez++) {
    let d = 0;
    while (!s.koniecSezonu && !s.zwolniony && d++ < 520) {
      ustawAutoBadania(s, true);
      try { dalejDzien(s); } catch (e) { blad(`wyjątek dalejDzien: ${(e as Error).message}`); break; }
      dni++;
      for (const x of decyzjeZycia(s)) if (x.decyzja.start === s.licznikDni) dec++;
      if (ODP === "losowe") for (const x of decyzjeZycia(s)) if (los.szansa(0.35)) { odp++; odpowiedzZycia(s, x.id, los.z(x.decyzja.opcje).id); }
      const t = Math.floor((s.licznikDni ?? 0) / 7); tyg.set(t, (tyg.get(t) ?? 0) + biez); biez = 0;
    }
    if (s.zwolniony) { uwaga("trener zwolniony — koniec symulacji tej kariery"); break; }
    if (sez < SEZONY - 1) { try { nowySezon(s); } catch (e) { blad(`wyjątek nowySezon: ${(e as Error).message}`); break; } }
  }
  sluchaczeZycia.splice(sluchaczeZycia.indexOf(fn), 1);
  const st = stanZycia(s); const k = s.kluby[s.mojKlub];
  const u = ustrojKlubu(s, s.mojKlub)!;
  const kron = [...(st.kronika ?? [])].reverse();
  linia(`  ${dni} dni · ustrój: ${u.nazwaFormy} (${u.organWlascicielski}${u.rada ? ", rada nadzorcza" : ""}${u.opp ? ", OPP" : ""}) · gmina ${u.gmina.tys.toFixed(0)} tys. (${u.gmina.wlodarz})`);
  linia(`  kronika: ${kron.length} wpisów, decyzji zdarzeń/studia: ${dec}, odpowiedzi: ${odp}, łańcuchy w toku: ${(st.lancuchy ?? []).length}, goście z DNA: ${(st.goscie ?? []).length}, mierniki: ${JSON.stringify(st.mier)}`);
  const maks = Math.max(0, ...tyg.values()); linia(`  wiadomości studia/tydzień: maks. ${maks}`);
  if (maks > LIMIT_TYG + 3) blad(`${nazwa}: za dużo wiadomości w tygodniu (${maks})`);
  // powtórki
  const ostKod = new Map<string, number>(); const ostTekst = new Map<string, number>();
  for (const w of kron) {
    if (w.decyzja) continue;
    const def = defZdarzenia(w.kod);
    if (def && !def.daty && !def.krok) {
      const p = ostKod.get(w.kod); const cd = def.cd ?? CD_DOMYSLNY;
      if (p != null && w.d - p < Math.min(cd, 60)) blad(`${nazwa}: powtórka „${w.kod}” po ${w.d - p} dniach (cd ${cd})`);
      ostKod.set(w.kod, w.d);
    }
    const pt = ostTekst.get(w.tekst); if (pt != null && w.d - pt < 200) blad(`${nazwa}: ten sam tekst po ${w.d - pt} dniach: ${w.tekst.slice(0, 80)}`);
    ostTekst.set(w.tekst, w.d);
    // zgodność ze szczeblem i ustrojem — wg szczebla w dniu wpisu (awans/spadek zmienia szczebel) — sprawdzamy tylko bieżący sezon
    if (w.sezon === s.sezon) for (const r of REGULY) if (r.re.test(w.tekst) && !r.ok({ forma: u.forma, sz: u.szczebel, spolka: u.spolka, rada: u.rada })) blad(`${nazwa}: ${r.opis} [${w.kod}]: ${w.tekst.slice(0, 110)}`);
    if (ZAKAZANE.test(w.tekst)) blad(`${nazwa}: treść zakazana [${w.kod}]: ${w.tekst.slice(0, 110)}`);
    if (/undefined|NaN|\[object|null\b/.test(w.tekst)) blad(`${nazwa}: niewypełniony szablon [${w.kod}]: ${w.tekst.slice(0, 110)}`);
  }
  // sprawy prywatne — tylko zawodnicy generowani
  const prawdziwi = Object.values(s.zawodnicy).filter((z) => z.realny).map((z) => `${z.imie} ${z.nazwisko}`);
  for (const w of kron) if (["aferaWpis", "aferaNocneWyjscie", "slubZapowiedz", "slubKawalerski", "slubSzpaler", "dzieckoNarodziny", "zawodnikWZagranicy"].includes(w.kod) || w.kod.startsWith("zd:afera")) {
    const kto = prawdziwi.find((n) => w.tekst.includes(n)); if (kto) blad(`${nazwa}: sprawa prywatna prawdziwego zawodnika (${kto}) [${w.kod}]`);
  }
  // DNA gości
  const dna = new Map<number, string>();
  for (const g of st.osoby ?? []) { const p = dna.get(g.dna); if (p && p !== g.id) blad(`${nazwa}: kolizja DNA ${g.id} / ${p}`); dna.set(g.dna, g.id); }
  // próbka
  const kat = new Map<string, number>(); for (const w of kron) kat.set(w.kat, (kat.get(w.kat) ?? 0) + 1);
  linia(`  kategorie: ${[...kat.entries()].sort((a, b) => b[1] - a[1]).map(([a, b]) => `${a}:${b}`).join(" ")}`);
  for (const w of new Los("zd-probka", ziarno).kilka(kron, PROBKA).sort((a, b) => a.d - b.d)) linia(`  [${w.data}] (${w.kat}${w.decyzja ? ", decyzja" : ""}) ${w.tekst}`);
  return { kody: new Set(kron.map((w) => w.kod)), k: k.nazwa };
}

const wszystkie = new Set<string>();
let z = 7;
for (const p of POZIOMY) { const r = graj(p, z++); for (const k of r.kody) wszystkie.add(k); }
const kat = katalogZdarzen();
linia(`\n══════ PODSUMOWANIE ══════`);
linia(`  katalog: ${kat.length} zdarzeń (${kat.filter((d) => d.dec).length} z decyzją, ${kat.filter((d) => d.krok).length} kroków łańcuchów, ${kat.filter((d) => d.daty).length} ze stałą datą)`);
linia(`  w symulacji wystąpiło ${[...wszystkie].filter((k) => defZdarzenia(k)).length} różnych zdarzeń katalogu`);
linia(`\n${bledy ? `✗ BŁĘDY: ${bledy}` : "✓ OK — brak błędów"}${ostrz ? ` (ostrzeżeń: ${ostrz})` : ""}`);
process.exit(bledy ? 1 : 0);
