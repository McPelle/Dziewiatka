// Tester audytu r9 (punkty 5, 6, 7, 12, 13, 26, 30) — przypadki graniczne każdego punktu + jeden sezon bota (Ekstraklasa).
//
//   npx tsx scripts/przepisy-r9/tester.ts [--ziarno 9] [--bez-sezonu]
//
//  #5  art. 19 RSTP: 18 lat, wyjątki (rodzice, UE/EOG 16–17, strefa 50+50/100 km, uchodźca, wymiana szkolna), zgoda FIFA od 10 lat,
//      rynek: kierunek wyjazdu niepełnoletniego zawsze dozwolony;
//  #6/#13 delegat: na szczeblu centralnym zawsze (PZPN, spoza województw klubów), koszt gospodarza 0; ZPN — tylko mecz ryzyka;
//  #7  agenci: limity 5%/3% (ponad 800 tys. zł), podwójna reprezentacja 10%/6% (klub połowa), klub zwalniający 10%, małoletni;
//  #12 minuty Młodzieżowca 2.0 z przebiegu meczu (zmiana, czerwona, wejście w doliczonym / dogrywce = 1 min), progi, pule;
//  #26 obserwator: centralnie zawsze, w A–C rzadko i malejąco (empirycznie na 20 000 kluczy);
//  #30 mnożniki PP / UEFA (eliminacje i faza zasadnicza) / kadry, wypożyczenie +20%, spadkowicz 50%;
//  sezon bota: minuty prawdziwe (nie 90 × występ), delegaci w raportach, rozliczenie puli ≤ kwot puli, teksty bez źródeł.
// Kod wyjścia 1 przy błędach.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native)
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { dalejDzien } from "../../src/engine/dzien";
import { nowySezon, odpowiedzKonferencja } from "../../src/engine/sezon";
import type { DruzynaMeczu } from "../../src/engine/statystykiLigowe/typy";
import type { StanGry, Zawodnik } from "../../src/engine/types";
import { startKariery } from "../testy-gry/kariera";
import { ocenaArt19, mozeWyjechac } from "../../src/engine/przepisyPzpn/maloletni";
import { delegatNaMecz, kosztDelegata } from "../../src/engine/przepisyPzpn/delegat";
import { przepisyStan } from "../../src/engine/przepisyPzpn/typy";
import { przepisyKlubu } from "../../src/engine/przepisyPzpn/rejestr";
import { czestoscObserwacji, obserwacjaMeczu, ocenaLamana } from "../../src/engine/generatorSedziow/obserwacje";
import type { Szczebel } from "../../src/engine/obsadaSedziowska";
import { rozliczenieAgenta, prowizjaZwalniajacego, limitRoczny } from "../../src/engine/generatorRynku/agenciFifa";
import { prowizjaAgentaDla } from "../../src/engine/generatorRynku/agenci";
import { zarejestrujMecz } from "../../src/engine/statystykiLigowe";
import {
  stanM20, rozliczM20, m20MeczKadry, zRozgrywkamiUefa, klasyfikacjaM20, uprawnionyM20, PULE_M20,
  minutyRegulaminowe, mnoznikKadry, mnoznikKlubowy, mnoznikWychowanka, spelniaProg, kwotaZPuli, wypozyczenieZPremia,
} from "../../src/engine/mlodziezowiec20";
import { zakazany } from "../bez-zrodel/wzorce";

const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const ZIARNO = Number(arg("ziarno", "9")), BEZ_SEZONU = argv.includes("--bez-sezonu");
const log = console.log; console.warn = () => {};
const bledy: string[] = []; let testow = 0;
const ok = (war: unknown, opis: string) => { testow++; if (!war) bledy.push(opis); };
const blisko = (a: number, b: number, tol = 1) => Math.abs(a - b) <= tol;
ustawZiarno(ZIARNO);

// ——— #5 art. 19 ———
{
  const pl = ["Polska"];
  const A = (o: Partial<Parameters<typeof ocenaArt19>[0]>) => ocenaArt19({ wiek: 17, obywatelstwa: pl, krajZ: "Polska", krajDo: "Niemcy", ...o });
  ok(A({ wiek: 18, krajDo: "Anglia" }).dozwolony, "#5: pełnoletni — dowolny kierunek");
  ok(A({}).dozwolony && A({}).wyjatek === "ueEog", "#5: 17 lat, Polak → Niemcy (UE) — wyjątek unijny");
  ok(!A({ wiek: 15 }).dozwolony, "#5: 15 lat → Niemcy bez wyjątku — zakaz");
  ok(!A({ krajDo: "Anglia" }).dozwolony, "#5: 17 lat → Anglia (poza UE/EOG) — zakaz");
  ok(!A({ krajDo: "Szwajcaria" }).dozwolony, "#5: 17 lat → Szwajcaria — wariant ostrożny: zakaz");
  ok(A({ krajDo: "Norwegia" }).dozwolony, "#5: 17 lat → Norwegia (EOG) — dozwolony");
  ok(!A({ obywatelstwa: ["Ukraina"] }).dozwolony, "#5: 17 lat, obywatel spoza UE → Niemcy — zakaz (wariant ostrożny)");
  ok(A({ wiek: 13, krajDo: "Anglia", rodzicePrzeprowadzka: true }).wyjatek === "rodzice", "#5: przeprowadzka rodziców");
  ok(A({ wiek: 14, krajDo: "Czechy", strefa: [50, 50, 100], zgodaObuFederacji: true }).wyjatek === "strefa50", "#5: strefa 50/50/100 km — granica włącznie");
  ok(!A({ wiek: 14, krajDo: "Czechy", strefa: [50, 51, 100], zgodaObuFederacji: true }).dozwolony, "#5: klub 51 km od granicy — zakaz");
  ok(!A({ wiek: 14, krajDo: "Czechy", strefa: [20, 20, 101], zgodaObuFederacji: true }).dozwolony, "#5: dom–klub 101 km — zakaz");
  ok(!A({ wiek: 14, krajDo: "Czechy", strefa: [20, 20, 60] }).dozwolony, "#5: strefa bez zgody obu federacji — zakaz");
  ok(A({ wiek: 12, uchodzca: "uznany" }).dozwolony, "#5: uchodźca");
  ok(A({ wiek: 15, wymianaSzkolna: true, klubAmatorski: true }).tylkoAmatorski, "#5: wymiana szkolna — tylko amatorski");
  ok(!A({ wiek: 15, wymianaSzkolna: true }).dozwolony, "#5: wymiana szkolna do klubu zawodowego — zakaz");
  ok(A({ wiek: 10, rodzicePrzeprowadzka: true }).zatwierdzenieFifa && !A({ wiek: 9, rodzicePrzeprowadzka: true }).zatwierdzenieFifa, "#5: zgoda FIFA od 10 lat");
  ok(A({ krajDo: "Polska" }).dozwolony, "#5: transfer krajowy — art. 19 nie dotyczy");
  ok(!mozeWyjechac({ wiek: 16, kraj: "Polska" }, "Turcja").dozwolony && mozeWyjechac({ wiek: 16, kraj: "Polska" }, "Włochy").dozwolony, "#5: rynek — 16-latek tylko do UE/EOG");
}

// ——— #7 agenci ———
{
  const r1 = rozliczenieAgenta(10, 100_000 / 30, 1); // 100 tys. zł rocznie, agent „żąda” 10%
  ok(r1.model === "zaZawodnika" && blisko(r1.kwota, 5000, 10), `#7: ≤800 tys. zł (200 000 USD) — klub płaci za zawodnika, maks. 5% (${r1.kwota})`);
  const r2 = rozliczenieAgenta(10, 1_200_000 / 30, 2);
  ok(r2.model === "podwojna" && blisko(r2.kwota, (80_000 + 24_000) / 2 * 2, 20), `#7: 1,2 mln zł — podwójna 10%/6%, klub połowa (${r2.kwota})`);
  ok(blisko(limitRoczny(1_000_000, 4), 800_000 * 0.04 + 200_000 * 0.03, 1), "#7: stawka 4% — nadwyżka nadal ≤3%");
  ok(rozliczenieAgenta(6, 3000, 3, { wiek: 17, kontraktTyp: "amator" }).kwota === 0, "#7: małoletni amator — brak prowizji");
  ok(rozliczenieAgenta(6, 3000, 3, { wiek: 17, kontraktTyp: "zawodowy" }).kwota > 0, "#7: małoletni z umową zawodową — prowizja dozwolona");
  ok(prowizjaZwalniajacego(1_000_000, 15) === 100_000, "#7: klub zwalniający — maks. 10% kwoty");
  ok(prowizjaAgentaDla(undefined, 5000, 2) === 0, "#7: bez agenta — 0");
  for (let i = 0; i < 40; i++) {
    const a = `Agent Testowy ${i}`; const pensja = 2000 + i * 900; const k = prowizjaAgentaDla(a, pensja, 2);
    ok(k <= Math.round(limitRoczny(pensja * 30, 5) * 2 / 10) * 10 + 10, `#7: agent ${i} — prowizja ${k} ponad limit 5%`);
  }
}

// ——— #12/#30 zasady ———
{
  ok(minutyRegulaminowe(95, 120) === 1 && minutyRegulaminowe(90, 90) === 1, "#12: wejście w doliczonym / dogrywce = 1 min");
  ok(minutyRegulaminowe(60, 90) === 30 && minutyRegulaminowe(0, 120) === 90, "#12: tylko czas regulaminowy");
  ok(mnoznikWychowanka(3) === 2 && mnoznikWychowanka(5) === 2.2 && mnoznikWychowanka(12) === 2.5, "#12: wychowanek ×2 +0,1/sezon ponad 3, maks. ×2,5");
  ok(spelniaProg(1, 270, 5) && !spelniaProg(1, 270, 4) && !spelniaProg(2, 449, 10) && spelniaProg(3, 450, 10), "#12: progi 270/5 i 450/10");
  ok(mnoznikKlubowy("PP") === 1 && mnoznikKlubowy("LM", true) === 0.75 && mnoznikKlubowy("LM") === 2 && mnoznikKlubowy("LE", true) === 0.5 && mnoznikKlubowy("LE") === 1.5 && mnoznikKlubowy("LK", true) === 0.25 && mnoznikKlubowy("LK") === 1, "#30: mnożniki UEFA");
  ok(mnoznikKadry("A", "EURO") === 3 && mnoznikKadry("A", "EL_MS") === 2 && mnoznikKadry("A", "LN") === 2 && mnoznikKadry("A", "TOW") === 0, "#30: kadra A");
  ok(mnoznikKadry("U21", "ME_U21") === 1 && mnoznikKadry("U21", "EL_U21") === 0.5 && mnoznikKadry("U19", "ME_U19") === 0, "#30: U-21 / młodsze kadry");
  ok(wypozyczenieZPremia(3, 4) && !wypozyczenieZPremia(2, 4) && wypozyczenieZPremia(1, 3) && !wypozyczenieZPremia(4, 3), "#30: wypożyczenia z premią 20%");
  ok(kwotaZPuli(10_000_000, 50, 100, true) === 2_500_000 && kwotaZPuli(10_000_000, 50, 100, false, true) === 2_500_000, "#12: spadkowicz / druga drużyna 50%");
}

// ——— #6/#13 delegat, #26 obserwator, #12 minuty z przebiegu — na świecie gry ———
{
  const s = nowaGra("Tester", SCIEZKI[ZIARNO % SCIEZKI.length]);
  s.mojKlub = s.ligi[0].kluby[0];
  for (const poz of [1, 2, 3, 4]) {
    const L = s.ligi[poz - 1]; if (!L) continue;
    ok(kosztDelegata(s, poz).gospodarz === 0, `#6: poziom ${poz} — gospodarz nie płaci delegata`);
    for (let i = 0; i + 1 < Math.min(10, L.kluby.length); i += 2) {
      const d = delegatNaMecz(s, L.kluby[i], L.kluby[i + 1]);
      ok(d && d.organ === "PZPN" && d.dna != null, `#13: poziom ${poz} — brak delegata PZPN z DNA`);
    }
  }
  const niska = s.ligi[s.ligi.length - 1];
  ok(kosztDelegata(s, niska.poziom).gospodarz > 0, "#6: szczebel ZPN — delegat (mecz ryzyka) na koszt gospodarza");
  ok(delegatNaMecz(s, niska.kluby[0], niska.kluby[1]) === null, "#13: klasa najniższa, zwykły mecz — bez delegata");

  const SZ: Szczebel[] = ["ekstraklasa", "3liga", "4liga", "okregowa", "A", "B", "C"]; const N = 20000; const obs: Record<string, number> = {};
  for (const sz of SZ) { let k = 0; for (let i = 0; i < N; i++) if (obserwacjaMeczu(sz, `t|${sz}|${i}`).jest) k++; obs[sz] = k / N; ok(Math.abs(obs[sz] - czestoscObserwacji(sz)) < 0.02, `#26: ${sz} — ${obs[sz]} ≠ ${czestoscObserwacji(sz)}`); }
  ok(obs.ekstraklasa === 1 && obs["3liga"] === 1, "#26: szczebel centralny — obserwator zawsze");
  ok(obs.A < 0.25 && obs.B < obs.A && obs.C < obs.B, `#26: klasy A–C rzadko i malejąco (${obs.A}/${obs.B}/${obs.C})`);
  ok(ocenaLamana(7.9, 8.4, false) === 8.2 && ocenaLamana(7.9, 8.4, true) === null && ocenaLamana(7.9, 8.1, false) === null, "#26: ocena łamana raz w sezonie");

  // syntetyczny mecz Ekstraklasy: minuty z przebiegu
  const [dom, gosc] = s.ligi[0].kluby;
  const mlodzi = (kid: string) => s.kluby[kid].zawodnicy.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z && uprawnionyM20(z));
  const ziomki = (kid: string) => s.kluby[kid].zawodnicy.filter((id) => !!s.zawodnicy[id]);
  let md = mlodzi(dom); const zd = ziomki(dom), zg = ziomki(gosc);
  if (md.length < 3) { for (const id of zd.slice(0, 3)) { const z = s.zawodnicy[id]; z.wiek = 18; z.kraj = "Polska"; } md = mlodzi(dom); }
  ok(md.length >= 3, "#12: test potrzebuje 3 młodzieżowców");
  const [a, b, c] = md; a.wychowanek = undefined; b.wychowanek = undefined; c.wychowanek = undefined; a.macierzysty = undefined; b.macierzysty = undefined; c.macierzysty = undefined;
  const reszta = zd.filter((id) => ![a.id, b.id, c.id].includes(id));
  const startD = [a.id, ...reszta.slice(0, 10)];
  const mecz = (dl: number, zmiany: { min: number; wchodzi: string; schodzi: string }[], czerwona?: [string, number]) => ({
    dom, gosc, gd: 1, gg: 0, dlugosc: dl, asysty: {},
    zdarzenia: czerwona ? [{ min: czerwona[1], klubId: dom, typ: "czerwona" as const, zawodnikId: czerwona[0], opis: "faul" }] : [],
    druzyny: [{ klubId: dom, start: startD, koniec: null, zagrali: [...startD, ...zmiany.map((x) => x.wchodzi)] }, { klubId: gosc, start: zg.slice(0, 11), koniec: null, zagrali: zg.slice(0, 11) }] as [DruzynaMeczu, DruzynaMeczu],
    zmiany: zmiany.map((x) => ({ ...x, klubId: dom })),
  });
  const st = stanM20(s);
  zarejestrujMecz(s, mecz(90, [{ min: 60, wchodzi: b.id, schodzi: reszta[0] }, { min: 92, wchodzi: c.id, schodzi: reszta[1] }]));
  const w = (z: Zawodnik, kid = dom) => st.k[kid]?.z[z.id];
  ok(w(a)?.m === 90 && w(b)?.m === 30 && w(c)?.m === 1, `#12: minuty 90/30/1 (doliczony) — są ${w(a)?.m}/${w(b)?.m}/${w(c)?.m}`);
  zarejestrujMecz(s, mecz(90, [], [a.id, 37]));
  ok(w(a)?.m === 127 && w(a)?.n === 2, `#12: czerwona w 37. min — ${w(a)?.m}`);
  zarejestrujMecz(s, { ...mecz(120, [{ min: 105, wchodzi: b.id, schodzi: reszta[0] }]), puchar: "polski" });
  ok(w(b)?.m === 31 && w(b)?.p === 31, `#30: PP — wejście w dogrywce = 1 min (${w(b)?.m})`);
  // UEFA klubu gracza: rywal spoza piramidy, kontekst eliminacji LM
  const obcy = "obcy-uefa"; (s.kluby as Record<string, unknown>)[obcy] = { ...s.kluby[gosc], id: obcy, nazwa: "Klub Zagraniczny", poziom: 99 };
  const mU = mecz(90, []); mU.gosc = obcy; mU.druzyny[1].klubId = obcy;
  const pA = w(a)!.p;
  zRozgrywkamiUefa("LM", true, () => zarejestrujMecz(s, { ...mU, puchar: "polski" }));
  ok(blisko(w(a)!.p - pA, 90 * 0.75, 0.01) && w(a)!.n === 4, `#30: eliminacje LM ×0,75 (${w(a)!.p - pA})`);
  zarejestrujMecz(s, { ...mU, puchar: "polski" }); // bez kontekstu — nie liczymy (nie wiadomo, jakie rozgrywki)
  ok(w(a)!.n === 4, "#30: mecz UEFA bez kontekstu rozgrywek — pominięty");
  // kadra A, turniej finałowy
  const pK = w(a)!.p; m20MeczKadry(s, "A", "EURO", [a.id], [], "test-euro");
  ok(blisko(w(a)!.p - pK, 270, 0.01) && w(a)!.n === 4 && w(a)!.kad === 90, "#30: EURO ×3, minuty kadry poza progiem meczów");
  m20MeczKadry(s, "A", "TOW", [a.id], [], "test-tow"); ok(w(a)!.kad === 90, "#30: mecz towarzyski — 0 pkt");
  // próg: a ma 4 mecze — poniżej progu Ekstraklasy (5) → 0 pkt zaliczonych
  const kl0 = klasyfikacjaM20(s, 1).find((x) => x.klubId === dom);
  ok(kl0 && kl0.zawodnicy.find((x) => x.zid === a.id)?.prog === false, "#12: 4 mecze — poniżej progu");
  // wypożyczenie: zawodnik dom wypożyczony z klubu 1. Ligi
  const maci = s.ligi[1].kluby[0]; b.macierzysty = maci;
  const pB = w(b)!.p; zarejestrujMecz(s, mecz(90, [{ min: 0, wchodzi: b.id, schodzi: reszta[0] }])); b.macierzysty = undefined;
  ok(blisko(st.k[maci]?.z[b.id]?.p ?? 0, (w(b)!.p - pB) * 0.2, 0.01) && st.k[maci]?.z[b.id]?.w === dom, "#30: premia 20% dla klubu wypożyczającego");
  zarejestrujMecz(s, mecz(90, [])); // + mecz z wypożyczeniem = 6 meczów
  const kl1 = klasyfikacjaM20(s, 1).find((x) => x.klubId === dom)!;
  ok(kl1.zawodnicy.find((x) => x.zid === a.id)?.prog === true && kl1.pkt > 0, "#12: 6 meczów / 400+ min — próg spełniony");
  const kasa0 = s.kluby[dom].kasa; const wiad: string[] = [];
  s.mojKlub = dom; rozliczM20(s, (t) => wiad.push(t));
  ok(s.kluby[dom].kasa - kasa0 > 0 && s.kluby[dom].kasa - kasa0 <= PULE_M20[1], `#12: wypłata w granicach puli (${s.kluby[dom].kasa - kasa0})`);
  ok(wiad.some((t) => t.includes("Młodzieżowiec 2.0")), "#12: wiadomość o rozliczeniu");
  const p2 = w(a)!.p; zarejestrujMecz(s, mecz(90, [])); ok(w(a)!.p === p2, "#12: po rozliczeniu sezonu punkty nie rosną");
  const kasa1 = s.kluby[dom].kasa; rozliczM20(s, () => {}); ok(s.kluby[dom].kasa === kasa1, "#12: rozliczenie tylko raz");
}

// ——— sezon bota ———
if (!BEZ_SEZONU) {
  const sc0 = SCIEZKI[ZIARNO % SCIEZKI.length];
  const s: StanGry = startKariery({ nr: 0, ziarno: ZIARNO, woj: "", sciezkaId: sc0.id, poziom: 1, typ: "istniejacy", tryb: "kariera", klubIdx: ZIARNO % 5 });
  log(`▶ sezon bota: ${s.kluby[s.mojKlub].nazwa} (${s.ligi[0].nazwa})`);
  let i = 0; const t0 = Date.now();
  while (!s.koniecSezonu && i < 420) { ustawZiarno(ZIARNO * 7919 + i); dalejDzien(s); i++; let n = 0; while (s.konferencja && n++ < 30) odpowiedzKonferencja(s, 0); }
  ok(s.koniecSezonu, `sezon bota: nie skończył się w 420 dniach (${i})`);
  const st = stanM20(s);
  let wierszy = 0, pelne = 0, niepelne = 0, ponad = 0;
  for (const lv of [1, 2, 3]) {
    const kl = klasyfikacjaM20(s, lv);
    ok(kl.length >= 6, `sezon bota: szczebel ${lv} — tylko ${kl.length} klubów z punktami`);
    for (const x of kl) for (const z of x.zawodnicy) { if (z.wyp) continue; wierszy++; if (z.min === z.mecze * 90) pelne++; else niepelne++; if (z.min > z.mecze * 90) ponad++; }
  }
  ok(wierszy > 50, `sezon bota: ${wierszy} wierszy zawodników`);
  ok(niepelne > pelne * 0.3, `sezon bota: minuty wyglądają na 90 × występ (pełne ${pelne}, niepełne ${niepelne})`);
  ok(ponad === 0, `sezon bota: ${ponad} zawodników z minutami > 90 × mecze`);
  const del = przepisyStan(s).delegaci ?? [];
  ok(del.length >= 10, `sezon bota: raportów delegata ${del.length}`);
  ok(!s.wiadomosci.some((w) => /delegat/i.test(w.tekst) && /gospodarz (płaci|pokrywa)/i.test(w.tekst) && !/nie/i.test(w.tekst)), "sezon bota: wiadomość sugeruje, że gospodarz płaci delegata (szczebel centralny)");
  ok((stanM20(s).info ?? []).filter((x) => Math.floor(x / 100) === s.sezon).length >= 2, `sezon bota: śródsezonowych informacji Młodzieżowca 2.0 ${(stanM20(s).info ?? []).length} (oczekiwane: półmetek i 5 kolejek przed końcem; same wiadomości mogą wypaść z limitu 60)`);
  for (const sek of przepisyKlubu(s)) for (const t of sek.wiersze) { const z = zakazany(t); ok(!z, `teksty przepisów (${sek.klucz}): niedozwolony wzorzec „${z}” w „${t.slice(0, 80)}…”`); }
  const kasy = Object.fromEntries(Object.values(s.kluby).map((k) => [k.id, k.kasa]));
  const sezon0 = s.sezon;
  try { nowySezon(s); } catch (e) { bledy.push(`nowySezon rzucił: ${(e as Error).message}`); }
  ok(s.sezon === sezon0 + 1, "sezon bota: nowy sezon");
  ok(przepisyStan(s).m20?.sezon !== sezon0 || przepisyStan(s).m20?.rozl, "sezon bota: pula nierozliczona");
  const msg = s.wiadomosci.find((w) => w.tekst.startsWith("⚽ Młodzieżowiec 2.0 — rozliczenie"));
  log(`  ${i} dni, ${Math.round((Date.now() - t0) / 1000)} s; wierszy ${wierszy} (pełne 90' ${pelne}, niepełne ${niepelne}); delegatów ${del.length}`);
  if (msg) log(`  ${msg.tekst.slice(0, 220)}`);
  void kasy; void st;
}

log(`\nTestów: ${testow}. ${bledy.length ? `✗ ${bledy.length} błędów:\n  ` + bledy.slice(0, 60).join("\n  ") : "✓ wszystko zgodne"}`);
process.exit(bledy.length ? 1 : 0);
