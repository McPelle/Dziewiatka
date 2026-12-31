// Klauzule umów transferowych i kontraktów — jeden silnik dla klubu gracza i klubów AI (obie kariery):
//  • procent od następnego transferu (sell-on): ustalany przy transferze, zapisany na zawodniku (Zawodnik.odsprzedaz), wypłacany
//    poprzedniemu klubowi przy kolejnym transferze definitywnym — gracz → AI, AI → gracz, AI → AI, kupno przez gracza, odstępne,
//    wyjazd za granicę i dalszy transfer za granicą (generatorRynku/zagranica, RuchZagr.ods); wpis w księdze (kategoria „transfery”)
//    i wiadomość dla gracza;
//  • negocjacja: sprzedający liczy sell-on w wartości oferty (sezon.negocjujTransfer), oferty AI niosą sell-on do umowy;
//  • klauzula odstępnego: jedna kwota szczebla (rynekTransferowy/wycena → klauzulaKwota) w umowach gracza, AI i kariery zawodnika;
//  • P67: premie w kontrakcie zawodnika kupionego przez gracza (gol, mecz, podpis, awans, utrzymanie, występy, lojalność)
//    ustawione w negocjacji i wypłacane tym samym kodem co u klubów AI; zakup bez rozmów (odstępne, odkup) — oczekiwania
//    zawodnika wg reguły umów AI, premie poprzedniego klubu nie przechodzą;
//  • P68: dane ekranu „Ile mamy na sprzedanych” zgodne z Zawodnik.odsprzedaz, prawami odkupu/pierwokupu i księgą;
//  • punkt 41: premie za mecz na ekranie po meczu (Wynik.premie — engine/kontrakty/premieMeczu) = przyrost księgi „premie”
//    w kolejce i ubytek kasy w miejscu wypłaty; obie kariery (menedżer — premie klubu, zawodnik — jego własne);
//  • determinizm: ten sam scenariusz z tym samym ziarnem → identyczny wynik.
//   npx tsx scripts/klauzule-kontraktow/tester.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { readFileSync } from "node:fs";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { cenaWywolawcza, negocjujTransfer, oknoOtwarte, rozliczPremieKontraktowe, rozpocznijKariere, wykupKlauzula, zagrajKolejke } from "../../src/engine/sezon";
import { premiePunktoweKolejki } from "../../src/engine/kontrakty/zapisy";
import { sumaPremiiMeczu, zbierajPremieMeczu } from "../../src/engine/kontrakty/premieMeczu";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, mojZawodnik, dalejDzienZawodnika } from "../../src/engine/karieraZawodnika";
import { decyzjaMedyczna, przetworzNegocjacje, zaproponujKontrakt, zlozOferte, type WarunkiKontraktu } from "../../src/engine/transfery";
import { premieUmowy, premieUmowyAI } from "../../src/engine/aiKlubu/premieUmowy";
import { migawkaZapisow, rozliczZapisySezonu, ustawZapisy, zapisyZawodnika } from "../../src/engine/kontrakty/zapisy";
import { prawaZeSprzedazy } from "../../src/engine/rynekTransferowy/prawaZeSprzedazy";
import { stanRynkuTr } from "../../src/engine/rynekTransferowy/stan";
import { wykonajOdkup } from "../../src/engine/rynekTransferowy/operacje";
import { dalejDzien } from "../../src/engine/dzien";
import { wykonajTransferAI, odsprzedazAI } from "../../src/engine/generatorRynku/umowy";
import { prowizjaAgentaDla } from "../../src/engine/generatorRynku/agenci"; import { koniecUmowy } from "../../src/engine/swiat";
import { przyjmijOferteRynku } from "../../src/engine/generatorRynku";
import { dalszeTransferyZagranica, odsprzedazZagr, ruchWyjazdu, wyjazdZaGranice } from "../../src/engine/generatorRynku/zagranica";
import { stanRynku } from "../../src/engine/generatorRynku/stan";
import { rng, type Rng } from "../../src/engine/generatorRynku/los";
import { stanKsiegi, uzgodnij } from "../../src/engine/ksiegaFinansow/ksiega";
import { klauzulaKwota, wycenaTransferowa } from "../../src/engine/rynekTransferowy/wycena";
import { warunkiKlubu } from "../../src/engine/kontrakty/warunki";
import type { Klub, StanGry, Wynik, Zawodnik } from "../../src/engine/types";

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
    // P71: kupujący płaci też agentowi zawodnika (ta sama funkcja co u gracza) — poza kwotą i prowizją żadnych innych kosztów
    const lata = [1, 2, 3, 4, 5].find((l) => koniecUmowy(s, l, z.wiek) === z.kontraktDo) ?? 0; // długość z podpisanej umowy (losowana przy transferze)
    const prow = z.agent ? prowizjaAgentaDla(z.agent, z.pensja, lata, z) : 0;
    ok(lata > 0 && C.kasa - c0 === -100_000 - prow && B.kasa - b0 >= 90_000 && !z.odsprzedaz, `powrót do beneficjenta: bez wypłaty sam sobie, klauzula wygasła (C ${C.kasa - c0}, w tym agent ${prow}, B ${B.kasa - b0})`);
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

  // P67a) gracz kupuje w negocjacjach i sam ustawia premie: gol, mecz, podpis, awans, utrzymanie, występy, lojalność
  { const z = zKlubu(C, 3); const pz = m.kasa;
    const b = zlozOferte(s, z.id, { kwota: Math.max(50_000, cenaWywolawcza(s, z.id) * 4), pensja: 0, lata: 2 });
    ok(!b, `P67 negocjacja: oferta złożona${b ? ` (${b})` : ""}`);
    const n = (s.negocjacje ?? []).find((x) => x.zawodnikId === z.id)!;
    const premie = { bonusGol: 1_234, bonusMecz: 321, premia: 5_000, premiaAwans: 7_000, premiaUtrzymanie: 3_000, wystepyProg: 1, wystepyKwota: 2_000, premiaLojalnosc: 1_500 };
    for (let i = 0; i < 12 && n && n.etap !== "zakonczona" && n.etap !== "zerwana"; i++) {
      if (n.etap === "zawodnik" && !n.propozycja) { const w: WarunkiKontraktu = { ...n.zadania!, pensja: Math.round(n.zadania!.pensja * 1.5), ...premie }; zaproponujKontrakt(s, n.id, w); }
      if (n.uraz) decyzjaMedyczna(s, n.id, "kontynuuj");
      n.odpowiedz = -1; przetworzNegocjacje(s);
    }
    ok(n?.etap === "zakonczona" && z.klubId === m.id, `P67 negocjacja: zawodnik kupiony (${n?.etap}; ${n?.dziennik.at(-1)?.slice(0, 60)})`);
    ok(z.bonusy?.gol === 1_234 && z.bonusy.mecz === 321, `P67 negocjacja: premie za gola i występ z propozycji gracza w kontrakcie (${JSON.stringify(z.bonusy)})`);
    const zp = zapisyZawodnika(z);
    ok(zp?.premiaAwans === 7_000 && zp.premiaUtrzymanie === 3_000 && zp.wystepyKwota === 2_000 && zp.premiaLojalnosc === 1_500 && zp.klubId === m.id, "P67 negocjacja: premie za awans, utrzymanie, występy i lojalność zapisane w kontrakcie z klubem gracza");
    ok(pz - m.kasa >= n.oferta.kwota + 5_000, `P67 negocjacja: premia za podpis zapłacona przy transferze (${pz - m.kasa} zł)`);
    // wypłata: ten sam kod co u AI — gracz i klub AI z identycznymi premiami płacą tyle samo, z księgi („premie”)
    const za = zKlubu(D, 4); za.bonusy = { gol: 1_234, mecz: 321 }; ustawZapisy(s, za, { ...premie } as unknown as WarunkiKontraktu, D.id);
    for (const x of [z, za]) { x.bonusLicz = { g: x.gole, m: x.mecze }; x.gole += 2; x.mecze += 1; }
    rozliczPremieKontraktowe(s); // wyrównanie liczników innych zawodników
    for (const x of [z, za]) { x.gole += 2; x.mecze += 1; }
    const km = m.kasa, kd = D.kasa, pm = stanKsiegi(s).kluby[m.id]?.sumy.premie?.[1] ?? 0;
    rozliczPremieKontraktowe(s);
    ok(km - m.kasa === 2 * 1_234 + 321 && kd - D.kasa === km - m.kasa, `P67 wypłata premii za gole i występy: gracz ${km - m.kasa} zł, klub AI ${kd - D.kasa} zł (rozliczPremieKontraktowe)`);
    ok((stanKsiegi(s).kluby[m.id]?.sumy.premie?.[1] ?? 0) - pm === km - m.kasa, "P67 wypłata premii: w księdze klubu gracza (kategoria „premie”)");
    const mg = migawkaZapisow(s); mg[z.id]!.poziom = m.poziom + 1; mg[za.id]!.poziom = D.poziom + 1; // awans obu klubów
    for (const id of Object.keys(mg)) if (id !== z.id && id !== za.id) delete mg[id];
    const km2 = m.kasa, kd2 = D.kasa;
    rozliczZapisySezonu(s, mg, () => false);
    const oczek = 7_000 + 3_000 + (z.prosiOTransfer ? 0 : 1_500) + (z.mecze >= 1 ? 2_000 : 0);
    ok(km2 - m.kasa === oczek && kd2 - D.kasa === 7_000 + 3_000 + (za.prosiOTransfer ? 0 : 1_500) + 2_000, `P67 wypłata zapisów po sezonie (awans, utrzymanie, występy, lojalność): gracz ${km2 - m.kasa} zł, klub AI ${kd2 - D.kasa} zł (rozliczZapisySezonu)`); }

  // P67b) zakup bez rozmów (odstępne, odkup): premie z oczekiwań wg reguły umów AI, premie poprzedniego klubu nie przechodzą
  { const z = zKlubu(B, 4); z.pensja = Math.max(z.pensja, 2_000); premieUmowyAI(s, z, B); z.bonusy = { gol: 99_999, mecz: 9_999 }; z.klauzula = 200_000; z.morale = 50; delete z.odsprzedaz;
    const b = wykupKlauzula(s, z.id);
    const reg = premieUmowy(m.poziom, z.poz, z.pensja);
    ok(!b && z.klubId === m.id, `P67 odstępne: zawodnik w klubie gracza${b ? ` (${b})` : ""}`);
    ok((z.bonusy?.gol ?? 0) === reg.gol && (z.bonusy?.mecz ?? 0) === reg.mecz, `P67 odstępne: premie wg reguły umów AI (premieUmowy: ${JSON.stringify(reg)}), nie z umowy poprzedniego klubu (${JSON.stringify(z.bonusy)})`);
    ok(!z.zapisy || z.zapisy.klubId === m.id, "P67 odstępne: zapisy umowy dotyczą klubu gracza");
    const zo = zKlubu(A, 5); zo.bonusy = { gol: 77_777, mecz: 7_777 }; delete zo.odsprzedaz;
    stanRynkuTr(s).prawa.push({ z: zo.id, dla: m.id, u: A.id, typ: "odkup", kw: 150_000, doS: s.sezon + 1 });
    const pr = prawaZeSprzedazy(s).pozycje.find((p) => p.zId === zo.id && p.typ === "odkup");
    ok(!!pr && pr.kwota === 150_000 && pr.gdzie === A.nazwa && pr.wycena === wycenaTransferowa(s, zo) && pr.szac === Math.max(0, pr.wycena - 150_000), "P68 ekran: prawo odkupu — kto, gdzie, kwota, wycena i przewaga (prawa rynku transferowego)");
    const bo = wykonajOdkup(s, zo.id); const ro = premieUmowy(m.poziom, zo.poz, zo.pensja);
    ok(!bo && zo.klubId === m.id && (zo.bonusy?.gol ?? 0) === ro.gol && (zo.bonusy?.mecz ?? 0) === ro.mecz, `P67 odkup: premie wg reguły umów AI${bo ? ` (${bo})` : ""}`);
    ok(!prawaZeSprzedazy(s).pozycje.some((p) => p.zId === zo.id), "P68 ekran: po odkupie prawo znika z listy"); }

  // P68) „Ile mamy na sprzedanych”: sell-on i wychowanek — szacunek = wycena × %, wpływ = księga („transfery”)
  { const z = zKlubu(A, 6); z.odsprzedaz = { klubId: m.id, proc: 20 };
    const d0 = prawaZeSprzedazy(s); const p = d0.pozycje.find((x) => x.zId === z.id && x.typ === "odsprzedaz");
    ok(!!p && p.proc === 20 && p.gdzie === A.nazwa && p.szac === Math.round(wycenaTransferowa(s, z) * 0.2 / 100) * 100, `P68 ekran: % od następnej sprzedaży — kto, gdzie, %, szacunek = wycena × % (${p?.szac} zł)`);
    const ks0 = ksTr(s, m.id), k0 = m.kasa;
    wykonajTransferAI(s, z, A, B, { kwota: 700_000, typ: "kupno" }, rng("p68"));
    const d1 = prawaZeSprzedazy(s);
    ok(d1.wplynelo - d0.wplynelo === 140_000 && m.kasa - k0 === 140_000 && ksTr(s, m.id) - ks0 === 140_000, `P68 ekran: wpływ z sell-on = kasa = księga „transfery” (${d1.wplynelo - d0.wplynelo} zł)`);
    ok(d1.wplywy[0]?.n.includes(z.nazwisko) && d1.wplywy[0].typ === "odsprzedaz" && !d1.pozycje.some((x) => x.zId === z.id && x.typ === "odsprzedaz"), "P68 ekran: wypłacone prawo przechodzi do „Już wpłynęło”");
    const w = zKlubu(C, 5); w.wychowanek = m.nazwa; delete w.odsprzedaz;
    const pw = prawaZeSprzedazy(s).pozycje.find((x) => x.zId === w.id && x.typ === "solidarnosc");
    ok(!!pw && pw.szac === Math.round(wycenaTransferowa(s, w) * 0.015 / 100) * 100 && pw.gdzie === C.nazwa, `P68 ekran: wychowanek w innym klubie — wkład solidarnościowy przy wyjeździe (${pw?.szac} zł)`);
    const ks1 = ksTr(s, m.id), w1 = prawaZeSprzedazy(s).wplynelo;
    wyjazdZaGranice(s, w, { kraj: "Niemcy", nazwa: "Testklub2", realny: false } as never, 1_000_000);
    const d2 = prawaZeSprzedazy(s);
    ok(d2.wplynelo - w1 === 15_000 && ksTr(s, m.id) - ks1 === 15_000, `P68 solidarność przy wyjeździe: wpływ zapisany i w księdze „transfery” (${d2.wplynelo - w1} / ${ksTr(s, m.id) - ks1} zł)`);
    const rz = stanRynku(s).zagr.at(-1)!;
    const solZ = d2.pozycje.find((x) => x.kto === rz.n && x.typ === "solidarnosc" && x.zagranica);
    ok(!rz.sol?.some(([n]) => n === m.nazwa) || (!!solZ && solZ.wycena === rz.kw), "P68 ekran: udział w solidarności z dalszych transferów za granicą (RuchZagr.sol)");
    ok(d2.ksiegaTransferySezon != null && d2.ksiegaTransferySezon >= d2.wplyneloSezon, `P68 ekran: wpływy z praw w sezonie mieszczą się we wpływach transferowych księgi (${d2.wplyneloSezon} ≤ ${d2.ksiegaTransferySezon})`);
    wynik.p68 = `${d2.wplynelo}|${d2.szacRazem}`; }

  return { wynik, kasa: Object.values(s.kluby).slice(0, 40).map((k) => k.kasa).join(",") };
}

const r1 = scenariusz(7);
log("— determinizm");
const r2 = scenariusz(7);
ok(JSON.stringify(r1) === JSON.stringify(r2), "ten sam scenariusz z tym samym ziarnem → te same wypłaty i kasy klubów");

// Punkt 41: premie za mecz na ekranie po meczu (ui/mecz/Relacja → PremieMeczu czyta Wynik.premie) — obie kariery
function premieZaMecz(kariera: "menedżer" | "zawodnik", ziarno: number) {
  ustawZiarno(ziarno);
  let s: StanGry;
  if (kariera === "menedżer") { s = nowaGra("Tester Premii", SCIEZKI.find((x) => x.id === "krakow-i")!); rozpocznijKariere(s, s.ligi[1].kluby[0]); s.taktyka.auto = true; } // I liga: premia za gola wg szczebla
  else { s = swiatDlaKreatora("krakow-i"); const kl = klubyStartowe(s, "amator")[0]!; s = stworzKariereZawodnika(s, { imie: "Piotr", nazwisko: "Premiowy", dataUr: "01.03.2004", pozS: "SP", noga: "prawa", wzrost: 182, start: "amator", klubId: kl.klubId, numer: 9 });
    for (let d = 0; d < 60 && s.kolejka < 1; d++) dalejDzienZawodnika(s); } // po 1. kolejce: postać zawodnika w składzie (trener)
  const m = s.kluby[s.mojKlub]; const ja = kariera === "zawodnik" ? mojZawodnik(s).id : undefined;
  // umowy kadry: premie za gola i występ (bonusy) i za punkty (zapis umowy) — liczniki wyrównane, płaci tylko ten mecz
  for (const id of m.zawodnicy) { const z = s.zawodnicy[id]; if (!z) continue; z.bonusy = { gol: 1_000, mecz: 150 }; z.bonusLicz = { g: z.gole, m: z.mecze };
    ustawZapisy(s, z, { premiaPunkt: 40 } as unknown as WarunkiKontraktu, m.id); const x = zapisyZawodnika(z); if (x) x.mLicz = z.mecze; }
  uzgodnij(s, "inne"); // księga śledzi klub gracza od teraz
  const prem = () => stanKsiegi(s).kluby[m.id]?.sumy.premie?.[1] ?? 0;
  let pr0 = prem(); const r = s.kolejka, rp0 = s.relacjaPuchar;
  if (ja) for (let d = 0; d < 14 && s.kolejka === r; d++) { pr0 = prem(); dalejDzienZawodnika(s); } // kariera zawodnika: dzień po dniu, księga z dnia meczu
  else zagrajKolejke(s);
  let w: Wynik | undefined; for (const l of s.ligi) { w = l.wyniki[r]?.find((x) => x.dom === m.id || x.gosc === m.id); if (w) break; }
  // runda pucharu w ramach kolejki (kariera zawodnika: drugi mecz dnia) — osobny raport z własnymi premiami
  const wp = s.relacjaPuchar && s.relacjaPuchar !== rp0 && s.relacjaPuchar.w !== w ? s.relacjaPuchar.w : undefined;
  const suma = w ? sumaPremiiMeczu(w) + (wp ? sumaPremiiMeczu(wp) : 0) : -1, dks = prem() - pr0;
  ok(!!w && suma > 0 && suma === dks, `P41 ${kariera}: premie na ekranach po meczach kolejki = przyrost księgi „premie” w kolejce (${suma} / ${dks} zł; liga ${(w?.premie ?? []).length} pozycji${wp ? `, puchar ${(wp.premie ?? []).length}` : ""})`);
  const gole = (w?.zdarzenia ?? []).filter((e) => e.typ === "gol" && e.klubId === m.id);
  const golU = (w?.premie ?? []).filter((p) => p.za === "gol").reduce((a, p) => a + p.ile, 0);
  ok(golU === gole.length && (w?.premie ?? []).filter((p) => p.za === "gol").every((p) => p.kwota === p.ile * 1_000), `P41 ${kariera}: premie z umowy za gole — tyle, ile goli w meczu (${golU} / ${gole.length}), stawka z kontraktu`);
  const wyst = (w?.premie ?? []).filter((p) => p.za === "wystep");
  ok(wyst.length > 0 && wyst.every((p) => p.ile === 1 && p.kwota === 150 && (w?.oceny ?? []).some((o) => o.id === p.id)), `P41 ${kariera}: premie za występ — zawodnicy, którzy zagrali (${wyst.length})`);
  const moje = w?.dom === m.id ? w.gd : w?.gg ?? 0, ich = w?.dom === m.id ? w.gg : w?.gd ?? 0, pkt = moje > ich ? 3 : moje === ich ? 1 : 0;
  const pkP = (w?.premie ?? []).filter((p) => p.za === "punkty");
  ok(pkt === 0 ? pkP.length === 0 : pkP.length === wyst.length && pkP.every((p) => p.ile === pkt && p.kwota === 40 * pkt), `P41 ${kariera}: premie za punkty z zapisu umowy (${pkt} pkt, ${pkP.length} zawodników)`);
  if (ja) { const moja = sumaPremiiMeczu(w!, ja); const z = s.zawodnicy[ja];
    ok((w?.oceny ?? []).some((o) => o.id === ja) && moja === (w?.premie ?? []).filter((p) => p.id === ja).reduce((a, p) => a + p.kwota, 0) && moja >= 150, `P41 zawodnik: własne premie z jego kontraktu na ekranie (${moja} zł; zagrał: ${(w?.oceny ?? []).some((o) => o.id === ja)}, ${z.nazwisko})`); }
  // kasa: ta sama kwota schodzi z kasy w miejscu wypłaty (rozliczPremieKontraktowe, premiePunktoweKolejki) i trafia do raportu
  for (const id of m.zawodnicy) { const y = s.zawodnicy[id]; const x = y && zapisyZawodnika(y); if (x) x.mLicz = y.mecze; } // liczniki występów po pucharze wyrównane
  const z = s.zawodnicy[ja ?? m.zawodnicy[0]!]!; z.bonusLicz = { g: z.gole, m: z.mecze }; z.gole += 2; z.mecze += 1;
  const k0 = m.kasa, pr1 = prem(), koniec = zbierajPremieMeczu();
  rozliczPremieKontraktowe(s); premiePunktoweKolejki(s, [{ dom: m.id, gosc: "-", gd: 1, gg: 0 }]);
  const zebrane = koniec(); const sz = sumaPremiiMeczu({ premie: zebrane });
  ok(sz === Math.round(k0 - m.kasa) && sz === prem() - pr1 && sz === 2 * 1_000 + 150 + 3 * 40, `P41 ${kariera}: zapis premii = ubytek kasy = przyrost księgi w miejscu wypłaty (${sz} / ${Math.round(k0 - m.kasa)} / ${prem() - pr1} zł)`);
  return JSON.stringify(w?.premie ?? []) + `|${m.kasa}`;
}
{ const a = [premieZaMecz("menedżer", 41), premieZaMecz("zawodnik", 41)];
  log("— P41 determinizm");
  const b = [premieZaMecz("menedżer", 41), premieZaMecz("zawodnik", 41)];
  ok(a[0] === b[0] && a[1] === b[1], "P41: ta sama kolejka z tym samym ziarnem → te same premie na ekranie i kasa (obie kariery)"); }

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
// P67: każdy zakup przez gracza bez rozmów o warunkach ustawia premie tą samą regułą (premieUmowyBezNegocjacji → premieUmowy)
const bezNeg: [string, number][] = [["src/engine/sezon.ts", 2], ["src/engine/rynekTransferowy/operacje.ts", 2], ["src/engine/transfery.ts", 1]];
ok(bezNeg.every(([p, n]) => (czyt(p).match(/premieUmowyBezNegocjacji\(s, z, (moj|m)\)/g) ?? []).length >= n), "P67: kupno od ręki, odstępne, odkup, pierwokup i wykup z wypożyczenia — premie z reguły umów (premieUmowyBezNegocjacji)");
ok(/z\.bonusy = \{ gol: p\.bonusGol, mecz: p\.bonusMecz \}[\s\S]{0,200}ustawZapisy\(s, z, p, s\.mojKlub\)/.test(czyt("src/engine/transfery.ts")), "P67: negocjacja kupna — premie i zapisy z propozycji gracza (te same pola co EdytorZapisow)");
ok(sciezki.every(([p, re]) => re.test(czyt(p))), "każda ścieżka transferu (AI↔AI, gracz kupuje/sprzedaje, odstępne, wykup, odkup, pierwokup, zagranica) woła wyplacOdsprzedaz");
ok(/wykonajTransferAI\(s, z, stary, k/.test(czyt("src/engine/kontrakty/oferty.ts")), "kariera zawodnika: transfer postaci przez ten sam wykonajTransferAI (sell-on jak u AI)");
ok(!/karieraZawodnika|mojKlub/.test(czyt("src/engine/sezon.ts").split("export function wyplacOdsprzedaz")[1]!.split("/** Sugerowana")[0]!.replace(/s\.mojKlub/g, "")), "wypłata sell-on nie rozróżnia trybów (tylko adresat wiadomości)");

if (bledy.length) { log(`\n✗ ${bledy.length} błędów`); process.exit(1); }
log("\nOK — klauzule kontraktów: sell-on w obie strony, odstępne szczebla, premie kupionych (P67), ekran praw ze sprzedaży (P68), premie za mecz na ekranie (P41), jeden silnik");
