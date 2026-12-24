// Klauzule umów transferowych i kontraktów — jeden silnik dla klubu gracza i klubów AI (obie kariery):
//  • procent od następnego transferu (sell-on): ustalany przy transferze, zapisany na zawodniku (Zawodnik.odsprzedaz), wypłacany
//    poprzedniemu klubowi przy kolejnym transferze definitywnym — gracz → AI, AI → gracz, AI → AI, kupno przez gracza, odstępne,
//    wyjazd za granicę i dalszy transfer za granicą (generatorRynku/zagranica, RuchZagr.ods); wpis w księdze (kategoria „transfery”)
//    i wiadomość dla gracza;
//  • negocjacja: sprzedający liczy sell-on w wartości oferty (sezon.negocjujTransfer), oferty AI niosą sell-on do umowy;
//  • klauzula odstępnego: jedna kwota szczebla (rynekTransferowy/wycena → klauzulaKwota) w umowach gracza, AI i kariery zawodnika;
//  • determinizm: ten sam scenariusz z tym samym ziarnem → identyczny wynik.
//   npx tsx scripts/klauzule-kontraktow/tester.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { readFileSync } from "node:fs";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { cenaWywolawcza, negocjujTransfer, oknoOtwarte, rozpocznijKariere, wykupKlauzula } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { wykonajTransferAI, odsprzedazAI } from "../../src/engine/generatorRynku/umowy";
import { przyjmijOferteRynku } from "../../src/engine/generatorRynku";
import { dalszeTransferyZagranica, odsprzedazZagr, ruchWyjazdu, wyjazdZaGranice } from "../../src/engine/generatorRynku/zagranica";
import { stanRynku } from "../../src/engine/generatorRynku/stan";
import { rng, type Rng } from "../../src/engine/generatorRynku/los";
import { stanKsiegi, uzgodnij } from "../../src/engine/ksiegaFinansow/ksiega";
import { klauzulaKwota, wycenaTransferowa } from "../../src/engine/rynekTransferowy/wycena";
import { warunkiKlubu } from "../../src/engine/kontrakty/warunki";
import type { Klub, StanGry, Zawodnik } from "../../src/engine/types";

const log = console.log; console.log = () => {}; console.warn = () => {};
const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) log(`✓ ${opis}`); else { bledy.push(opis); log(`✗ ${opis}`); } };

/** Transfery księgi (wpływy − wydatki) klubu. */
const ksTr = (s: StanGry, id: string) => { const t = stanKsiegi(s).kluby[id]?.sumy.transfery; return t ? t[0] - t[1] : 0; };
const zawsze: Rng = { f: () => 0.5, int: (a) => a, wybierz: (t) => t[0], szansa: () => true, wazone: (t) => t[0], tasuj: (t) => [...t] };

function scenariusz(ziarno: number) {
  ustawZiarno(ziarno);
  const s: StanGry = nowaGra("Tester", SCIEZKI.find((x) => x.id === "krakow-i")!);
  rozpocznijKariere(s, s.ligi[1].kluby[0]); // I liga — kluby ligi gracza śledzi księga
  for (let i = 0; i < 200 && !oknoOtwarte(s); i++) dalejDzien(s);
  const m = s.kluby[s.mojKlub]; m.kasa += 20_000_000; // test logiki, nie budżetu
  const liga = s.ligi[1].kluby.filter((id) => id !== m.id).map((id) => s.kluby[id]);
  const [A, B, C, D] = liga as [Klub, Klub, Klub, Klub];
  for (const k of [A, B, C, D]) k.kasa += 20_000_000;
  // miejsce w kadrze na zakupy (limit kadry szczebla) — nadmiar zawodników gracza na listę wolnych
  // (najdrożsi odchodzą, żeby budżet płac — bilansKolejki — przyjął nowe pensje)
  m.zawodnicy.sort((a, b) => (s.zawodnicy[a]?.pensja ?? 0) - (s.zawodnicy[b]?.pensja ?? 0));
  for (const id of m.zawodnicy.splice(20)) { const z = s.zawodnicy[id]; if (z) { z.klubId = null; s.wolni.push(id); } }
  s.taktyka.sklad = s.taktyka.sklad.filter((id) => m.zawodnicy.includes(id));
  for (const id of m.zawodnicy) s.zawodnicy[id].pensja = Math.min(s.zawodnicy[id].pensja, 300); // test klauzul, nie budżetu płac
  uzgodnij(s, "inne"); // księga: kluby ligi gracza śledzone od dziś
  const wiad = () => s.wiadomosci.map((w) => w.tekst).join("\n");
  const zKlubu = (k: Klub, i = 0) => k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z && !z.macierzysty && z.kontraktTyp !== "amator")[i];
  const wynik: Record<string, number | string> = {};

  // 1) AI → AI, beneficjent: klub gracza (np. dawna sprzedaż z sell-on 20%)
  { const z = zKlubu(A); z.odsprzedaz = { klubId: m.id, proc: 20 };
    const k0 = m.kasa, a0 = A.kasa, ks0 = ksTr(s, m.id), ksA = ksTr(s, A.id);
    wykonajTransferAI(s, z, A, B, { kwota: 500_000, typ: "kupno" }, rng("t1"));
    ok(m.kasa - k0 === 100_000, `AI→AI: klub gracza dostaje 20% kwoty (${m.kasa - k0} zł)`);
    ok(A.kasa - a0 <= 400_000 && A.kasa - a0 >= 350_000, `AI→AI: sprzedający AI oddaje udział (netto ${A.kasa - a0} zł, przed prowizją agenta)`);
    ok(ksTr(s, m.id) - ks0 === 100_000 && ksTr(s, A.id) - ksA <= -100_000, "AI→AI: wpis w księdze „transfery” u beneficjenta (+) i sprzedającego (−)");
    ok(/Klauzula odsprzedaży: .*wpływa do Waszej kasy/.test(wiad()), "AI→AI: wiadomość dla gracza o wpływie z sell-on");
    ok(!z.odsprzedaz, "AI→AI: klauzula jednorazowa — po wypłacie zniknęła");
    wynik.t1 = m.kasa - k0; }

  // 2) gracz sprzedaje (oferta AI z sell-on 20% dla gracza; stara klauzula 15% dla klubu AI C) → potem AI odsprzedaje dalej
  { const z = zKlubu(m, 3); z.odsprzedaz = { klubId: C.id, proc: 15 };
    const c0 = C.kasa, k0 = m.kasa;
    s.oferty.push({ zawodnikId: z.id, klubId: B.id, kwota: 300_000, waznaDo: s.kolejka + 2, odDnia: s.licznikDni, odsprzedazProc: 20 });
    const b = przyjmijOferteRynku(s, s.oferty.length - 1);
    ok(!b, `gracz→AI: sprzedaż przyjęta${b ? ` (${b})` : ""}`);
    ok(C.kasa - c0 === 45_000, `gracz→AI: klub AI z dawną klauzulą dostaje 15% (${C.kasa - c0} zł)`);
    ok(m.kasa - k0 === 255_000, `gracz→AI: gracz dostaje kwotę minus udział (${m.kasa - k0} zł)`);
    ok(/Klauzula odsprzedaży: 45\s000\szł \(15%\) trafia do/.test(wiad()), "gracz→AI: wiadomość dla gracza o oddanym udziale");
    ok(z.odsprzedaz?.klubId === m.id && z.odsprzedaz.proc === 20, "gracz→AI: nowa klauzula 20% od następnego transferu zapisana dla gracza");
    const k1 = m.kasa;
    wykonajTransferAI(s, z, B, D, { kwota: 400_000, typ: "kupno" }, rng("t2"));
    ok(m.kasa - k1 === 80_000, `kolejny transfer (AI→AI): gracz dostaje swoje 20% (${m.kasa - k1} zł)`);
    wynik.t2 = `${C.kasa - c0}|${m.kasa - k0}`; }

  // 2b) powrót do klubu-beneficjenta (np. odkup, wykup): klauzula wygasa bez wypłaty — udział dotyczy transferu do klubu trzeciego
  { const z = zKlubu(B, 1); z.odsprzedaz = { klubId: C.id, proc: 20 };
    const c0 = C.kasa, b0 = B.kasa;
    wykonajTransferAI(s, z, B, C, { kwota: 100_000, typ: "kupno" }, rng("t2b"));
    ok(C.kasa - c0 === -100_000 && B.kasa - b0 >= 90_000 && !z.odsprzedaz, `powrót do beneficjenta: bez wypłaty sam sobie, klauzula wygasła (C ${C.kasa - c0}, B ${B.kasa - b0})`);
    const z0 = zKlubu(D, 3); z0.odsprzedaz = { klubId: m.id, proc: 20 };
    wykonajTransferAI(s, z0, D, A, { kwota: 0, typ: "wolny" }, rng("t2c"));
    ok(z0.odsprzedaz?.klubId === m.id, "transfer bez kwoty (wolny): klauzula czeka na płatny transfer"); delete z0.odsprzedaz; }

  // 3) gracz kupuje: stara klauzula klubu C (10%) wypłacona, nowa (sell-on 25% dla sprzedającego A) zapisana; gracz sprzedaje dalej
  { const z = zKlubu(A, 1); z.odsprzedaz = { klubId: C.id, proc: 10 };
    const c0 = C.kasa;
    const r = negocjujTransfer(s, z.id, { kwota: 200_000, odsprzedazProc: 25, pensja: z.pensja * 2, lata: 2 }, { uzgodnione: true });
    ok(r.ok, `gracz kupuje: transfer sfinalizowany${r.ok ? "" : ` (${r.powod})`}`);
    ok(C.kasa - c0 === 20_000, `gracz kupuje: stara klauzula 10% wypłacona klubowi C (${C.kasa - c0} zł)`);
    ok(z.odsprzedaz?.klubId === A.id && z.odsprzedaz.proc === 25, "gracz kupuje: wynegocjowane 25% od następnego transferu dla sprzedającego");
    const a0 = A.kasa, k0 = m.kasa;
    s.oferty.push({ zawodnikId: z.id, klubId: D.id, kwota: 600_000, waznaDo: s.kolejka + 2, odDnia: s.licznikDni });
    przyjmijOferteRynku(s, s.oferty.length - 1);
    ok(A.kasa - a0 === 150_000 && m.kasa - k0 === 450_000, `gracz odsprzedaje: A dostaje 25% (${A.kasa - a0} zł), gracz resztę (${m.kasa - k0} zł)`);
    wynik.t3 = `${C.kasa - c0}|${A.kasa - a0}`; }

  // 4) klauzula odstępnego (gracz wykupuje): sell-on liczony od kwoty odstępnego
  { const z = zKlubu(B, 2); z.klauzula = 300_000; z.odsprzedaz = { klubId: C.id, proc: 10 }; z.morale = 50;
    const c0 = C.kasa;
    const b = wykupKlauzula(s, z.id);
    ok(!b && z.klubId === m.id, `odstępne: gracz aktywuje klauzulę${b ? ` (${b})` : ""}`);
    ok(C.kasa - c0 === 30_000, `odstępne: 10% kwoty odstępnego dla klubu z sell-on (${C.kasa - c0} zł)`); }

  // 5) za granicę: AI sprzedaje za granicę — stara klauzula gracza wypłacona; nowa klauzula w umowie wyjazdu, wypłata przy dalszym transferze
  { const z = zKlubu(C); z.odsprzedaz = { klubId: m.id, proc: 20 };
    const k0 = m.kasa;
    wyjazdZaGranice(s, z, { kraj: "Niemcy", nazwa: "Testklub", realny: false } as never, 1_000_000);
    ok(m.kasa - k0 === 200_000, `AI→zagranica: gracz dostaje 20% kwoty wyjazdu (${m.kasa - k0} zł)`);
    // wyjazd z sell-on: rekord rynku z klauzulą dla gracza (oferta zagraniczna dla gracza) i dla klubu AI — ten sam zapis
    const zg = zKlubu(m, 4), za = zKlubu(D, 1);
    const st = stanRynku(s);
    st.zagr.push({ ...ruchWyjazdu(s, zg, m, "Testklub (Niemcy)", "Niemcy", 800_000, 15), s: s.sezon - 1 });
    st.zagr.push({ ...ruchWyjazdu(s, za, D, "Testklub (Niemcy)", "Niemcy", 800_000, 10), s: s.sezon - 1 });
    const k1 = m.kasa, d1 = D.kasa, ks1 = ksTr(s, m.id);
    dalszeTransferyZagranica(s, zawsze); // f = 0,5 → kwota dalszego transferu = 800 000 × 1,0
    const mojeSol = st.zagr.at(-2)!.sol?.length ? 1 : 0, ichSol = st.zagr.at(-1)!.sol?.length ? 1 : 0;
    ok(mojeSol ? m.kasa - k1 >= 120_000 : m.kasa - k1 === 120_000, `dalszy transfer za granicą: gracz dostaje 15% (${m.kasa - k1} zł)`);
    ok(ichSol ? D.kasa - d1 >= 80_000 : D.kasa - d1 === 80_000, `dalszy transfer za granicą: klub AI dostaje 10% (${D.kasa - d1} zł)`);
    ok(!st.zagr.at(-1)!.ods && !st.zagr.at(-2)!.ods, "dalszy transfer za granicą: klauzula jednorazowa");
    ok(ksTr(s, m.id) - ks1 >= 120_000, "dalszy transfer za granicą: wpływ w księdze „transfery”");
    ok(/za granicą \(Niemcy\)/.test(wiad()), "dalszy transfer za granicą: wiadomość dla gracza");
    const o1 = odsprzedazZagr(s, za, 2), o2 = odsprzedazZagr(s, za, 2);
    ok(o1 === o2, "sell-on w umowie wyjazdu: los stały (oferta gracza i wyjazd AI liczą to samo)");
    wynik.t5 = `${m.kasa - k1}|${D.kasa - d1}`; }

  // 6) negocjacja: sprzedający wlicza sell-on w wartość oferty (ta sama kwota z klauzulą przechodzi, bez — kontroferta)
  { const z = zKlubu(D, 2); delete z.odsprzedaz;
    const ask = cenaWywolawcza(s, z.id), w = wycenaTransferowa(s, z);
    const kw = Math.round((ask - 0.1 * w) / 100) * 100;
    const bez = negocjujTransfer(s, z.id, { kwota: kw, pensja: z.pensja * 3, lata: 2 });
    ok(!bez.ok && bez.etap === "klub", `negocjacja: ${kw} zł bez sell-on — klub odmawia/kontruje (${bez.powod?.slice(0, 50)})`);
    const kasaD = D.kasa;
    const z30 = negocjujTransfer(s, z.id, { kwota: kw, odsprzedazProc: 30, pensja: z.pensja * 3, lata: 2 });
    ok(z30.etap !== "klub", `negocjacja: ta sama kwota + 30% od następnego transferu — klub się zgadza (${z30.ok ? "transfer" : z30.etap})`);
    ok(!z30.ok || z.odsprzedaz?.proc === 30 && D.kasa > kasaD, "negocjacja: klauzula zapisana na zawodniku"); }

  // 7) klauzula odstępnego: jedna kwota szczebla w umowach gracza, AI i kariery zawodnika
  { const z = zKlubu(A, 2);
    ok(klauzulaKwota(s, z, 1) >= 400_000 && klauzulaKwota(s, z, 2) >= 100_000 && klauzulaKwota(s, z, 3) >= 30_000, "odstępne: minimum szczebla (Ekstraklasa 400 tys., I liga 100 tys., II liga 30 tys. — MODEL)");
    const z45 = Object.values(s.zawodnicy).find((x) => x.klubId === A.id && x.umiej >= 45 && x.umiej < 60)!;
    if (z45) { const wk = warunkiKlubu(s, z45, A.id, "zawodowy", rng("t7"));
      ok(wk.max.klauzula === klauzulaKwota(s, z45, A.poziom), `kariera zawodnika: limit odstępnego klubu = klauzulaKwota szczebla (${wk.max.klauzula} zł)`); }
    ok(odsprzedazAI(21, 2, 1, zawsze) === 10 && odsprzedazAI(30, 1, 2, { ...zawsze, szansa: () => false }) === undefined, "sell-on AI: młody sprzedany wyżej — klub zastrzega udział (reguła odsprzedazAI)"); }

  return { wynik, kasa: Object.values(s.kluby).slice(0, 40).map((k) => k.kasa).join(",") };
}

const r1 = scenariusz(7);
log("— determinizm");
const r2 = scenariusz(7);
ok(JSON.stringify(r1) === JSON.stringify(r2), "ten sam scenariusz z tym samym ziarnem → te same wypłaty i kasy klubów");

// Statycznie: każda ścieżka transferu definitywnego woła wspólną wypłatę (jeden silnik, gracz i AI, obie kariery)
const czyt = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const sciezki: [string, RegExp][] = [
  ["src/engine/generatorRynku/umowy.ts", /wyplacOdsprzedaz\(s, z, w\.kwota/],
  ["src/engine/generatorRynku/umowy.ts", /wyplacOdsprzedaz\(s, z, kw, wlasciciel\.id, kupiec\.id\)/],
  ["src/engine/generatorRynku/zagranica.ts", /wyplacOdsprzedaz\(s, z, kwota, klub\.id, null\)/],
  ["src/engine/generatorRynku/index.ts", /wyplacOdsprzedaz\(s, z, o\.kwota, moj\.id, (null|kupiec\.id)\)/],
  ["src/engine/sezon.ts", /wyplacOdsprzedaz\(s, z, o\.kwota, stary\.id, moj\.id\)/],
  ["src/engine/sezon.ts", /wyplacOdsprzedaz\(s, z, z\.klauzula, stary\.id, moj\.id\)/],
  ["src/engine/sezon.ts", /wyplacOdsprzedaz\(s, zz, kwota, moj\.id, kupiec\.id\)/],
  ["src/engine/rynekTransferowy/operacje.ts", /wyplacOdsprzedaz\(s, z, pr\.kw/],
  ["src/engine/rynekTransferowy/operacje.ts", /wyplacOdsprzedaz\(s, z, p\.kw, u\.id, m\.id\)/],
  ["src/engine/transfery.ts", /wyplacOdsprzedaz\(s, z, z\.wykup\.kwota/],
];
ok(sciezki.every(([p, re]) => re.test(czyt(p))), "każda ścieżka transferu (AI↔AI, gracz kupuje/sprzedaje, odstępne, wykup, odkup, pierwokup, zagranica) woła wyplacOdsprzedaz");
ok(/wykonajTransferAI\(s, z, stary, k/.test(czyt("src/engine/kontrakty/oferty.ts")), "kariera zawodnika: transfer postaci przez ten sam wykonajTransferAI (sell-on jak u AI)");
ok(!/karieraZawodnika|mojKlub/.test(czyt("src/engine/sezon.ts").split("export function wyplacOdsprzedaz")[1]!.split("/** Sugerowana")[0]!.replace(/s\.mojKlub/g, "")), "wypłata sell-on nie rozróżnia trybów (tylko adresat wiadomości)");

if (bledy.length) { log(`\n✗ ${bledy.length} błędów`); process.exit(1); }
log("\nOK — klauzule kontraktów: sell-on w obie strony, odstępne szczebla, jeden silnik");
