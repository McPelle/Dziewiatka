// Kluby zagraniczne na rynku — tak jak reszta gry: PRAWDZIWE kluby europejskie wyłącznie z danych gry (europa-kluby.ts,
// te same co w pucharach), a poza tym opisowo („klub z zaplecza ligi niemieckiej”), bez wymyślania nazw.
//  • wyjazdy: najlepsi z Ekstraklasy / I ligi sprzedawani za granicę (kwota z rynkowej wartości × długość kontraktu;
//    pieniądze spoza świata gry), wychowanek → wkład solidarnościowy FIFA dla klubu-wychowawcy,
//  • przyjazdy: kluby szczebla centralnego biorą cudzoziemców (wolnych albo za niewielkie kwoty),
//  • emigracja zarobkowa w niższych ligach: amator wyjeżdża do pracy (Niemcy, Holandia, Anglia…) i gra tam w okręgówce;
//    po roku–dwóch część wraca i szuka klubu (lista wolnych).
import { blokadaOdejsciaPolaka } from "../mecz";
import { brakMiejscaDlaPolakow } from "../kadryLimity/zgloszenie";
import { wolnoRejestrowac } from "../nadzorFinansowy";
import { EURO_NIZSZE, EURO_SREDNIE, EURO_TOP, type EuroKlub } from "../../data/europa-kluby";
import { losujNarodowosc } from "../../data/narodowosci";
import { IMIONA, NAZWISKA } from "../../data/nazwy";
import { chronieniZawodnicy, KADRA, kontraktTyp, koniecUmowy, dlugoscKontraktu, nadajNumerNowemu, nowyZawodnik, pensjaDla, przejscieDoKlubu, zakresUmiej } from "../swiat";
import { cenaKupna } from "../sezon";
import { zapiszTransfer } from "../rejestrTransferow";
import { dopKlubu, imieINazwisko } from "../odmiana";
import { zl } from "../losuj";
import { kandydatUefa, kierunekUefa, nadajTozsamoscUefa, oznaczOdejscieUefa, etykietaUefa } from "../klubyUefa/rynek";
import { stanRynku } from "./stan";
import { zapiszWplywZPrawa } from "../rynekTransferowy/stan";
import type { Klub, Pozycja, StanGry, Zawodnik } from "../types";
import { sufitKupca, wycenaTransferowa } from "../rynekTransferowy/wycena";
import { bezImiennika } from "../osobyGenerowane/realne";
import { mozeWyjechac } from "../przepisyPzpn/maloletni";
import { premieUmowyAI } from "../aiKlubu/premieUmowy";
import { chronionyBramkarzAI } from "../kadryLimity/bramkarze"; // B5
import { SKALA_GT_ZAGRANICA } from "../generatorFinansow/stawki";
import { rozliczenieSzkoleniowe } from "../kontrakty/przepisy";
import { ksieguj } from "../ksiegaFinansow/ksiega";
import { wiadomosc, wyplacOdsprzedaz, wyplacUdzialOdsprzedazy } from "../sezon";
import { odsprzedazAI } from "./umowy";
import { losStaly, type Rng } from "./los";
import type { RuchZagr } from "./typy";
import { wypozyczeniZZagr } from "../przepisyKadrowe/stan";
/** Czy niepełnoletni w ogóle może wyjechać (jakikolwiek kierunek w UE/EOG). */
const wyjazdMaloletniegoMozliwy = (z: Zawodnik) => mozeWyjechac(z, "Niemcy").dozwolony;

export const KRAJ_DOP: Record<string, string> = {
  Hiszpania: "Hiszpanii", Anglia: "Anglii", Niemcy: "Niemiec", Włochy: "Włoch", Francja: "Francji", Portugalia: "Portugalii", Holandia: "Holandii",
  Szkocja: "Szkocji", Turcja: "Turcji", Belgia: "Belgii", Grecja: "Grecji", Bułgaria: "Bułgarii", Czechy: "Czech", Serbia: "Serbii", Chorwacja: "Chorwacji",
  Norwegia: "Norwegii", Azerbejdżan: "Azerbejdżanu", Austria: "Austrii", Rumunia: "Rumunii", Kazachstan: "Kazachstanu", Cypr: "Cypru", Węgry: "Węgier",
  Słowacja: "Słowacji", Dania: "Danii", Szwecja: "Szwecji", Szwajcaria: "Szwajcarii", USA: "USA", Irlandia: "Irlandii", Ukraina: "Ukrainy",
  Brazylia: "Brazylii", Argentyna: "Argentyny", Nigeria: "Nigerii", Senegal: "Senegalu", Litwa: "Litwy", Słowenia: "Słowenii",
};
const LIGA_PRZYM: Record<string, string> = {
  Hiszpania: "hiszpańskiej", Anglia: "angielskiej", Niemcy: "niemieckiej", Włochy: "włoskiej", Francja: "francuskiej", Portugalia: "portugalskiej",
  Holandia: "holenderskiej", Szkocja: "szkockiej", Turcja: "tureckiej", Belgia: "belgijskiej", Grecja: "greckiej", Bułgaria: "bułgarskiej", Czechy: "czeskiej",
  Serbia: "serbskiej", Chorwacja: "chorwackiej", Norwegia: "norweskiej", Austria: "austriackiej", Rumunia: "rumuńskiej", Kazachstan: "kazachskiej",
  Cypr: "cypryjskiej", Węgry: "węgierskiej", Słowacja: "słowackiej", Dania: "duńskiej", Szwecja: "szwedzkiej", Szwajcaria: "szwajcarskiej",
  USA: "amerykańskiej", Ukraina: "ukraińskiej", Brazylia: "brazylijskiej", Argentyna: "argentyńskiej", Nigeria: "nigeryjskiej", Senegal: "senegalskiej",
  Litwa: "litewskiej", Słowenia: "słoweńskiej", Azerbejdżan: "azerskiej",
};
/** Kierunek zagraniczny: klub z danych gry albo opis („klub z zaplecza ligi niemieckiej”). */
export interface Kierunek { nazwa: string; kraj: string; realny: boolean }

const BEZ_KRAJOW = new Set(["Izrael"]); // poza polityką — tych kierunków generator nie używa
const pula = (t: EuroKlub[]) => t.filter((k) => !BEZ_KRAJOW.has(k.kraj));
const OPISY_SREDNIE: [string, string][] = [ // [kraj, opis]
  ["Niemcy", "klub z zaplecza ligi niemieckiej"], ["Niemcy", "beniaminek ligi niemieckiej"], ["Włochy", "klub z zaplecza ligi włoskiej"], ["Włochy", "klub ze środka tabeli ligi włoskiej"],
  ["Belgia", "klub z ligi belgijskiej"], ["Holandia", "klub z ligi holenderskiej"], ["Turcja", "klub ze środka tabeli ligi tureckiej"], ["Anglia", "klub z zaplecza ligi angielskiej"],
  ["Francja", "klub z ligi francuskiej"], ["Dania", "klub z ligi duńskiej"], ["Szwajcaria", "klub z ligi szwajcarskiej"], ["USA", "klub z ligi amerykańskiej"],
  ["Hiszpania", "klub z zaplecza ligi hiszpańskiej"], ["Portugalia", "klub ze środka tabeli ligi portugalskiej"], ["Austria", "klub z ligi austriackiej"],
];
const OPISY_EGZOTYKA: [string, string][] = [
  ["Cypr", "klub z ligi cypryjskiej"], ["Kazachstan", "klub z ligi kazachskiej"], ["Grecja", "klub z ligi greckiej"], ["Węgry", "klub z ligi węgierskiej"],
  ["Słowacja", "klub z ligi słowackiej"], ["Rumunia", "klub z ligi rumuńskiej"], ["Bułgaria", "klub z ligi bułgarskiej"], ["Czechy", "klub ze środka tabeli ligi czeskiej"],
  ["Azerbejdżan", "klub z ligi azerskiej"], ["Szwecja", "klub z ligi szwedzkiej"], ["Norwegia", "klub z ligi norweskiej"], ["Słowenia", "klub z ligi słoweńskiej"],
];

/** Dokąd realnie wyjeżdża zawodnik z danym OVR i wiekiem (silniejszy i młodszy → mocniejszy kierunek).
 *  Niepełnoletni (16–17) — tylko kierunki z UE/EOG (RSTP FIFA art. 19, przepisyPzpn/maloletni.ts). */
export function kierunekWyjazdu(z: Zawodnik, r: Rng): Kierunek {
  if (z.wiek >= 18) return kierunekBezOgraniczen(z, r);
  for (let proba = 0; proba < 8; proba++) { const k = kierunekBezOgraniczen(z, r); if (mozeWyjechac(z, k.kraj).dozwolony) return k; }
  const ue = OPISY_SREDNIE.filter(([kraj]) => mozeWyjechac(z, kraj).dozwolony);
  const [kraj, nazwa] = r.wybierz(ue.length ? ue : [["Niemcy", "klub z zaplecza ligi niemieckiej"]]); return { nazwa, kraj, realny: false };
}
function kierunekBezOgraniczen(z: Zawodnik, r: Rng): Kierunek {
  const u = z.umiej + (z.wiek <= 22 ? 3 : 0) - (z.wiek >= 30 ? 4 : 0);
  // prawdziwe kluby LM/LE/LK z pełnymi danymi (engine/klubyUefa/rynek.ts) — klasa klubu dobrana do zawodnika; stara lista w zapasie
  const uefa = (tab: EuroKlub[]): Kierunek => { const k = kierunekUefa(u, r); if (k) return { nazwa: k.nazwa, kraj: k.kraj, realny: true }; const e = r.wybierz(pula(tab)); return { nazwa: e.nazwa, kraj: e.kraj, realny: true }; };
  if (u >= 84 && r.szansa(0.5)) return uefa(r.szansa(0.25) ? EURO_TOP : EURO_SREDNIE);
  if (u >= 78) {
    if (r.szansa(0.45)) return uefa(r.szansa(0.3) ? EURO_SREDNIE : EURO_NIZSZE);
    const [kraj, nazwa] = r.wybierz(OPISY_SREDNIE); return { nazwa, kraj, realny: false };
  }
  if (u >= 72 && r.szansa(0.6)) {
    if (r.szansa(0.25)) return uefa(EURO_NIZSZE);
    const [kraj, nazwa] = r.wybierz(OPISY_SREDNIE); return { nazwa, kraj, realny: false };
  }
  const [kraj, nazwa] = r.wybierz(OPISY_EGZOTYKA); return { nazwa, kraj, realny: false };
}
/** Etykieta klubu zagranicznego w rejestrze: „Sparta Praga (Czechy)” / „klub z ligi cypryjskiej”. */
export const etykietaZagr = (k: Kierunek) => (k.realny ? `${k.nazwa} (${k.kraj})` : k.nazwa);
/** „do Sparty Praga” / „do klubu z ligi cypryjskiej” — opis kierunku w zdaniu. */
export function doKierunku(k: Kierunek): string {
  if (!k.realny) return `do ${k.nazwa.replace(/^klub /, "klubu ").replace(/^beniaminek /, "beniaminka ")}`;
  const d = dopKlubu(k.nazwa);
  return d !== k.nazwa ? `do ${d}` : `do ${KRAJ_DOP[k.kraj] ?? k.kraj} — nowy klub: ${k.nazwa}`;
}

/** Kwota sprzedaży za granicę (zł): wartość rynkowa × efekt kontraktu; pieniądze spoza świata gry (bez mnożnika szczebla). */
export function kwotaZagraniczna(s: StanGry, z: Zawodnik, k: Kierunek, r: Rng): number {
  const baza = z.klubId ? cenaKupna(s, z.id) : 0;
  const mn = k.realny ? 1.05 + r.f() * 0.35 : 0.75 + r.f() * 0.4;
  // 2.1.21 (MODEL, GT 2025/26: transfery Ekstraklasy 301 mln zł — głównie sprzedaże za granicę): rynek zagraniczny płaci
  // ponad krajowy cennik (stawki.SKALA_GT_ZAGRANICA); stary zapis — od kolejnego sezonu (flaga skali GT)
  // tylko sprzedawca z Ekstraklasy: w I lidze GT podaje 19,3 mln zł wszystkich transferów ligi na sezon — bez skali
  const gt = s.skalaGT && z.klubId && s.kluby[z.klubId]?.poziom === 1 ? SKALA_GT_ZAGRANICA : 1;
  return Math.round(baza * mn * gt / 10_000) * 10_000;
}

/** Kandydaci do wyjazdu: szczebel centralny, czołówka ligi (bez wypożyczonych i chronionych). */
export function kandydaciWyjazdu(s: StanGry): Zawodnik[] {
  const chron = chronieniZawodnicy(s);
  const zZagr = wypozyczeniZZagr(s); // wypożyczeni z zagranicy: klub w Polsce nie jest właścicielem (RSTP art. 10)
  const out: Zawodnik[] = [];
  for (const k of Object.values(s.kluby)) {
    if (k.poziom > 2 || k.pozaLiga || k.pozaPiramida || k.wycofany || k.rezerwaDla || k.zawodnicy.length <= 18) continue;
    for (const id of k.zawodnicy) {
      const z = s.zawodnicy[id];
      if (z && kandydatWyjazdu(s, k, z, chron, zZagr)) out.push(z);
    }
  }
  return out;
}
/** Czy zawodnik klubu szczebla centralnego (1–2) nadaje się na wyjazd za granicę — warunki z kandydaciWyjazdu (poziom
 *  czołówki ligi, wiek ≤ 31, nie wypożyczony, B5, B3, RSTP art. 19). Wspólne z aiKlubu/sprzedazZPrzymusu (P78). */
export function kandydatWyjazdu(s: StanGry, k: Klub, z: Zawodnik, chron: Set<string>, zZagr: Set<string>): boolean {
  if (k.poziom > 2) return false;
  const prog = k.poziom === 1 ? zakresUmiej(1)[1] - 7 : zakresUmiej(2)[1] - 1;
  if (z.macierzysty || zZagr.has(z.id) || z.przyszlyKlub || chron.has(z.id) || z.umiej < prog || z.wiek > 31) return false;
  if (chronionyBramkarzAI(s, k, z)) return false; // B5: klub AI nie sprzedaje za granicę jednego z dwóch ostatnich bramkarzy
  if (k.id !== s.mojKlub && blokadaOdejsciaPolaka(s, k.id, z)) return false; // B3: klub AI zostaje z 8 Polakami (klub gracza — blokada przy przyjęciu oferty)
  if (z.wiek < 18 && !wyjazdMaloletniegoMozliwy(z)) return false; // RSTP FIFA art. 19: przed 16. r.ż. nie; 16–17 tylko w UE/EOG (obywatel UE/EOG)
  return true;
}

/** Klauzula sell-on w umowie sprzedaży za granicę (ta sama reguła co między klubami gry — umowy.odsprzedazAI; kupiec
 *  zagraniczny = „wyżej”). Los stały dla zawodnika i sezonu: oferta dla gracza i wyjazd z klubu AI liczą to samo. MODEL. */
export function odsprzedazZagr(s: StanGry, z: Zawodnik, poziomSprzedawcy: number): number | undefined {
  return odsprzedazAI(z.wiek, poziomSprzedawcy, 0, losStaly(`ods-zagr|${z.id}|${s.sezon}`));
}
/** Zapis wyjazdu do rejestru rynku (dalsze transfery: solidarność FIFA i sell-on) — wspólny dla klubu gracza i AI. */
export function ruchWyjazdu(s: StanGry, z: Zawodnik, od: Klub, dokad: string, kraj: string, kwota: number, ods?: number): RuchZagr {
  const sol = udzialySolidarnosci(s, z);
  return { z: z.id, n: `${imieINazwisko(z)}`, od: od.nazwa, do: dokad, kraj, s: s.sezon, kw: kwota, t: "wyjazd", ...sol, ...(ods && kwota > 0 ? { ods: [od.id, ods] as [string, number], w: z.wiek } : {}) };
}

/** Udział klubu-wychowawcy w wkładzie solidarnościowym przy wyjeździe wychowanka za granicę (gra: ~3 sezony w wieku 15–21 → 1,5%). */
export const SOLIDARNOSC_WYJAZD = 0.015;
/** Wykonanie sprzedaży za granicę (klub AI): kasa, rejestr, wkład solidarnościowy, zawodnik opuszcza świat gry. */
export function wyjazdZaGranice(s: StanGry, z: Zawodnik, k: Kierunek, kwota: number): string {
  const klub = z.klubId ? s.kluby[z.klubId] : undefined;
  if (!klub) return "";
  klub.kasa += kwota;
  if (kwota > 0) wyplacOdsprzedaz(s, z, kwota, klub.id, null); // stara klauzula sell-on — także przy transferze za granicę
  klub.zawodnicy = klub.zawodnicy.filter((x) => x !== z.id);
  zapiszTransfer(s, z, klub.nazwa, etykietaZagr(k), "kupno", kwota || undefined);
  if (s.kapitan === z.id) s.kapitan = null;
  // R009 / RSTP FIFA zał. 5: wkład solidarnościowy 5% przy transferze międzynarodowym — część dla klubu-wychowawcy
  // (gra: wychowanek z UEFA „homegrown” = ~3 sezony w wieku 15–21 → 1,5% kwoty), gdy to inny klub niż sprzedający.
  let solid = "";
  if (z.wychowanek && z.wychowanek !== klub.nazwa && kwota > 0) {
    const w = Object.values(s.kluby).find((x) => x.nazwa === z.wychowanek);
    if (w) {
      const kw = Math.round(kwota * SOLIDARNOSC_WYJAZD / 100) * 100; w.kasa += kw; klub.kasa -= kw;
      ksieguj(s, w.id, kw, "transfery"); ksieguj(s, klub.id, -kw, "transfery"); // P68: wpływ z praw w księdze (jak sell-on i solidarność z dalszych transferów)
      if (w.id === s.mojKlub) zapiszWplywZPrawa(s, { n: imieINazwisko(z), typ: "solidarnosc", kw, proc: SOLIDARNOSC_WYJAZD * 100, gdzie: etykietaZagr(k) });
      solid = w.id === s.mojKlub ? ` Wkład solidarnościowy FIFA dla Was (wychowanek): ${zl(kw)}.` : "";
    }
  }
  stanRynku(s).zagr.push(ruchWyjazdu(s, z, klub, etykietaZagr(k), k.kraj, kwota, kwota > 0 ? odsprzedazZagr(s, z, klub.poziom) : undefined));
  przytnijZagr(s);
  z.klubId = null; s.wolni = s.wolni.filter((x) => x !== z.id);
  delete s.zawodnicy[z.id]; // poza światem gry (jak zakończenie kariery) — historia zostaje w rejestrze transferów
  return solid;
}

/** Udziały klubów gry w wkładzie solidarnościowym FIFA przy DALSZYCH transferach międzynarodowych zawodnika, który
 *  wyjeżdża za granicę: RSTP FIFA zał. 5 art. 1 — 5% każdej kwoty transferu międzynarodowego w trakcie kontraktu
 *  dzielone między kluby szkolące, 0,25% kwoty za sezon w wieku 12–15 i 0,5% za sezon w wieku 16–23 (wszystkie kluby,
 *  w tym ten, który go teraz sprzedaje). Ten sam podział lat co przy wyjeździe (kontrakty/przepisy: rozliczenieSzkoleniowe). */
export function udzialySolidarnosci(s: StanGry, z: Zawodnik): Pick<RuchZagr, "sol" | "w"> {
  const BAZA = 1_000_000; // kwota odniesienia: udział (zł) / BAZA × 100 = % kwoty
  const sol = rozliczenieSzkoleniowe(s, z, BAZA, 1, "").solidarnosc.filter((u) => u.kwota > 0).map((u): [string, number] => [u.klub, u.kwota / BAZA * 100]);
  return sol.length ? { sol, w: z.wiek } : {};
}

/** MODEL: szansa na sezon, że zawodnik, który wyjechał za granicę, zmieni klub w transferze międzynarodowym
 *  (gra nie śledzi go poza światem gry). */
const SZANSA_DALSZEGO = 0.2;
/** MODEL: kwota dalszego transferu względem poprzedniej (×0,5–1,5) i wiek, po którym dalszych transferów już nie ma. */
const DALSZY_MIN = 0.5, DALSZY_ROZRZUT = 1, WIEK_KONCA = 33;
export const WIEK_KONCA_ZAGR = WIEK_KONCA; // P68: ekran praw — do tego wieku dalsze transfery za granicą

/** Po sezonie (generatorRynku → koniecSezonuRynku): dalsze transfery za granicą zawodników, którzy wyjechali ze świata gry,
 *  i wkład solidarnościowy FIFA dla klubów gry, które ich szkoliły (RSTP zał. 5 — ten sam podział dla klubu gracza i AI). */
export function dalszeTransferyZagranica(s: StanGry, r: Rng): void {
  const poNazwie = new Map(Object.values(s.kluby).map((k) => [k.nazwa, k] as const));
  for (const x of stanRynku(s).zagr) {
    if (x.t !== "wyjazd" || (!x.sol?.length && !x.ods) || x.w == null || x.s >= s.sezon) continue;
    if (x.w + (s.sezon - x.s) > WIEK_KONCA || !r.szansa(SZANSA_DALSZEGO)) continue;
    const kw = Math.round((x.dal?.kw ?? x.kw) * (DALSZY_MIN + r.f() * DALSZY_ROZRZUT) / 10_000) * 10_000;
    if (kw <= 0) continue;
    x.dal = { s: s.sezon, kw };
    if (x.ods) { wyplacUdzialOdsprzedazy(s, { klubId: x.ods[0], proc: x.ods[1] }, kw, null, x.n, `za granicą (${x.kraj || "zagranica"})`); delete x.ods; } // sell-on: jednorazowy, przy pierwszym dalszym transferze
    for (const [nazwa, proc] of x.sol ?? []) {
      const k = poNazwie.get(nazwa); if (!k || k.wycofany) continue;
      const wplyw = Math.round(kw * proc / 100 / 100) * 100; if (wplyw <= 0) continue;
      k.kasa += wplyw; ksieguj(s, k.id, wplyw, "transfery");
      if (k.id === s.mojKlub) zapiszWplywZPrawa(s, { n: x.n, typ: "solidarnosc", kw: wplyw, proc, gdzie: x.kraj || "zagranica" }); // P68
      if (k.id === s.mojKlub) wiadomosc(s, `🌍 ${x.n}, którego szkoliliście, zmienia klub za granicą (${x.kraj || "zagranica"}) za ${zl(kw)}. Wkład solidarnościowy FIFA: ${proc.toLocaleString("pl")}% kwoty (0,25% za sezon szkolenia w wieku 12–15, 0,5% w wieku 16–23) — na konto wpływa ${zl(wplyw)}.`);
    }
  }
}

function przytnijZagr(s: StanGry) { const st = stanRynku(s); if (st.zagr.length > 80) st.zagr = st.zagr.slice(-80); }

const POZ_MIN: Record<Pozycja, number> = { BR: 2, OBR: 6, POM: 6, NAP: 3 };
/** Przyjazd cudzoziemca do klubu szczebla centralnego (wolny albo za niewielką kwotę). */
export function przyjazdZZagranicy(s: StanGry, k: Klub, r: Rng): Zawodnik | null {
  if (!wolnoRejestrowac(s, k.id)) return null; // 2.1.19: zakaz rejestracji (nadzorFinansowy)
  if (brakMiejscaDlaPolakow(s, k.id)) return null; // B3 / łatka 1.17: cudzoziemiec nie zajmuje miejsca potrzebnego 8 Polakom
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const brak = (Object.keys(POZ_MIN) as Pozycja[]).find((p) => kadra.filter((z) => z.poz === p).length < POZ_MIN[p]) ?? r.wybierz(KADRA);
  const z = nowyZawodnik(s, k.poziom, brak);
  // prawdziwy zawodnik z kadry klubu LM/LE/LK (gdy dane już wczytane) — engine/klubyUefa/rynek.ts
  const real = r.szansa(0.55) ? kandydatUefa(s, k.poziom, brak, r) : undefined;
  if (real) nadajTozsamoscUefa(s, z, real);
  else if (!z.kraj || z.kraj === "Polska") {
    const n = losujNarodowosc((a, b) => a + r.f() * (b - a));
    z.kraj = n.kraj; if (n.imiona.length) z.imie = r.wybierz(n.imiona); if (n.nazwiska.length) z.nazwisko = r.wybierz(n.nazwiska);
    if (n.imiona.length && n.nazwiska.length) Object.assign(z, bezImiennika(z.imie, z.nazwisko, () => r.wybierz(n.imiona), () => r.wybierz(n.nazwiska))); // nie imiennik prawdziwej osoby
  }
  const zKlubu = r.szansa(0.45);
  // rynekTransferowy/wycena: kwota odstępnego dla klubu zagranicznego wg cennika szczebla kupującego (sufit szczebla)
  const kw = zKlubu ? Math.round(Math.min(sufitKupca(s, k.poziom), wycenaTransferowa(s, z, k.poziom) * (0.25 + r.f() * 0.35)) / 1000) * 1000 : 0;
  if (kw > k.kasa * 0.5) { delete s.zawodnicy[z.id]; return null; } // nowyZawodnik wpisał go do świata — nie zostawiamy „ducha”
  const skad = real ? real.klub : `klub z ligi ${LIGA_PRZYM[z.kraj!] ?? "zagranicznej"}`;
  if (real) oznaczOdejscieUefa(s, real.osoba);
  else z.kariera = [{ klub: skad, od: s.sezon - r.int(1, 3), do: s.sezon, mecze: r.int(10, 60), gole: z.poz === "NAP" ? r.int(3, 20) : r.int(0, 5) }];
  k.kasa -= kw;
  z.klubId = k.id; k.zawodnicy.push(z.id);
  z.pensja = pensjaDla(z.umiej, k.poziom, s); z.kontraktTyp = kontraktTyp(k.poziom); z.kontraktDo = koniecUmowy(s, dlugoscKontraktu(k.poziom, false, z.wiek), z.wiek);
  premieUmowyAI(s, z, k); // 2.1.25: premie jak w umowach gracza (klubu gracza w karierze menedżera nie dotyczy)
  const skadEt = real ? etykietaUefa(real) : `${skad} (${z.kraj})`;
  przejscieDoKlubu(s, z, k.nazwa); zapiszTransfer(s, z, skadEt, k.nazwa, kw > 0 ? "kupno" : "wolny", kw || undefined);
  nadajNumerNowemu(s, k, z);
  stanRynku(s).zagr.push({ z: z.id, n: `${imieINazwisko(z)}`, od: skadEt, do: k.nazwa, kraj: real?.kraj ?? z.kraj!, s: s.sezon, kw, t: "przyjazd" });
  przytnijZagr(s);
  return z;
}

// ——— Emigracja zarobkowa (niższe ligi) ———
const EMIGRACJA: [string, string, string][] = [ // [kraj, „gdzie”, kraj do rejestru]
  ["w Niemczech", "pod Dortmundem", "Niemcy"], ["w Niemczech", "w Zagłębiu Ruhry", "Niemcy"], ["w Niemczech", "pod Hamburgiem", "Niemcy"], ["w Niemczech", "w Bawarii", "Niemcy"],
  ["w Holandii", "pod Rotterdamem", "Holandia"], ["w Holandii", "w okolicach Venlo", "Holandia"], ["w Holandii", "pod Eindhoven", "Holandia"],
  ["w Anglii", "pod Londynem", "Anglia"], ["w Anglii", "w okolicach Birmingham", "Anglia"], ["w Szkocji", "w Edynburgu", "Szkocja"],
  ["w Norwegii", "pod Oslo", "Norwegia"], ["w Irlandii", "w Dublinie", "Irlandia"], ["w Belgii", "pod Antwerpią", "Belgia"], ["w Danii", "pod Kopenhagą", "Dania"],
];
const PRACA = ["na budowie", "w magazynie", "w firmie transportowej", "przy montażu okien", "w szklarniach", "na produkcji", "w warsztacie samochodowym", "w firmie wykończeniowej"];

/** Amator wyjeżdża do pracy za granicę (zwykle zimą albo latem) — znika z kadry i ze świata gry. */
export function emigracja(s: StanGry, z: Zawodnik, r: Rng): string | null {
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  if (!k) return null;
  const [gdzieKraj, gdzie, kraj] = r.wybierz(EMIGRACJA);
  const praca = r.wybierz(PRACA);
  k.zawodnicy = k.zawodnicy.filter((x) => x !== z.id);
  zapiszTransfer(s, z, k.nazwa, `wyjazd do pracy (${kraj})`, "rozwiazanie");
  stanRynku(s).zagr.push({ z: z.id, n: `${imieINazwisko(z)}`, od: k.nazwa, do: `${gdzieKraj}, ${gdzie}`, kraj, s: s.sezon, kw: 0, t: "emigracja" });
  przytnijZagr(s);
  const t = `✈️ ${imieINazwisko(z)} (${z.wiek} l.) wyjeżdża do pracy ${gdzieKraj} — ${praca} ${gdzie}. ${r.wybierz(["Pogra tam w miejscowej okręgówce.", "Mówi, że wróci „jak odłoży na mieszkanie”.", "Kartę zawodnika zostawia w klubie — „może kiedyś wrócę”.", "Prezes macha ręką: „Nie on pierwszy, nie ostatni”."])}`;
  if (s.kapitan === z.id) s.kapitan = null;
  if (k.id === s.mojKlub) { s.taktyka.sklad = s.taktyka.sklad.filter((x) => x !== z.id); }
  z.klubId = null; delete s.zawodnicy[z.id];
  return t;
}

/** Powrót z emigracji: doświadczony amator wraca do kraju i szuka klubu (trafia na listę wolnych). */
export function powrotZEmigracji(s: StanGry, poziom: number, r: Rng): Zawodnik {
  const z = nowyZawodnik(s, poziom, r.wybierz(KADRA), { wiek: r.int(24, 33) });
  if (z.kraj && z.kraj !== "Polska") Object.assign(z, bezImiennika(r.wybierz(IMIONA), r.wybierz(NAZWISKA), () => r.wybierz(IMIONA), () => r.wybierz(NAZWISKA))); // nie imiennik prawdziwej osoby
  delete z.kraj; delete z.agent;
  const [, gdzie, kraj] = r.wybierz(EMIGRACJA);
  z.kariera = [{ klub: `amatorski klub ${gdzie} (${kraj})`, od: s.sezon - r.int(1, 3), do: s.sezon, mecze: r.int(8, 40), gole: z.poz === "NAP" ? r.int(2, 15) : r.int(0, 4) }];
  z.klubId = null; if (!s.wolni.includes(z.id)) s.wolni.push(z.id);
  stanRynku(s).zagr.push({ z: z.id, n: `${imieINazwisko(z)}`, od: `amatorski klub ${gdzie}`, do: "bez klubu (szuka drużyny)", kraj, s: s.sezon, kw: 0, t: "powrot" });
  przytnijZagr(s);
  return z;
}
