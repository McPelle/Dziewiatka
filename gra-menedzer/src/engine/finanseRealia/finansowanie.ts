// P88 — kredyt bankowy, pożyczka od właściciela, faktoring wpływów z praw medialnych i ryzyko dla licencji.
// • Oprocentowanie umowne nie wyżej niż odsetki maksymalne (Kodeks cywilny, art. 359 § 2¹: 2 × (stopa referencyjna NBP
//   + 3,5 pkt proc.)). Marże banku i faktora — model gry (README); stopa referencyjna NBP z komunikatu NBP.
// • Licencja (Podręcznik licencyjny PZPN dla klubów Ekstraklasy 2026/27): 12.3.1 — kapitał własny netto dodatni albo
//   poprawiony o ≥10% od 31 grudnia roku poprzedniego; 12.3.4 — do kapitału liczą się pożyczki podporządkowane wobec
//   wszystkich innych zobowiązań przez co najmniej 12 miesięcy i nieoprocentowane; IND.02 — naruszenie zasady kapitału;
//   12.15.4 — naruszenie wskaźnika nie oznacza automatycznie odmowy licencji, gdy klub przedstawi wiarygodną prognozę;
//   12.20.2(b) — naruszenie wskaźnika kapitału własnego netto może skutkować nadzorem finansowym.
// • Kapitał własny netto w grze (model): kasa klubu minus zadłużenie z kredytu, faktoringu i oprocentowanej pożyczki
//   właściciela (gra nie prowadzi bilansu majątku). Jedna funkcja dla wszystkich klubów i obu trybów.
import type { Klub, StanGry } from "../types";
import { budzetKlubu, wlascicielKlubu } from "../generatorFinansow/budzet";
import { wplac } from "../ksiegaFinansow/ksiega";
import { KWN_POPRAWA, ODSETKI_MAKS, ODSETKI_USTAWOWE, STOPA_REF_NBP } from "./stale";

export interface KredytKlubu { saldo: number; stopa: number; rata: number; zostalo: number; od: number }
export interface PozyczkaWlasciciela { saldo: number; podporzadkowana: boolean; stopa: number; od: number; rata: number; zostalo: number }
export interface FaktoringTV { sezon: number; wartosc: number; zaliczka: number; doPotracenia: number }
export interface FinanseKlubuR {
  kredyt?: KredytKlubu; pozyczka?: PozyczkaWlasciciela; faktoring?: FaktoringTV;
  /** kapitał własny netto (model) na koniec poprzedniego sezonu */ kwnPoprz?: number;
  /** sezon, w którym nałożono nadzór finansowy (12.20) */ nadzor?: number;
  dotacja?: import("./dotacje").DotacjaKlubu;
}
export const finanseK = (k: Klub): FinanseKlubuR => ((k as Klub & { finR?: FinanseKlubuR }).finR ??= {});
const odczyt = (k: Klub): FinanseKlubuR => (k as Klub & { finR?: FinanseKlubuR }).finR ?? {};
const ogr = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const zaokr = (x: number) => Math.round(x / 100) * 100;
const kolejekKlubu = (s: StanGry, k: Klub) => Math.max(1, s.ligi[k.poziom - 1]?.terminarz.length ?? 30);

/** Rata annuitetowa na kolejkę: `n` kolejek, roczna stopa rozłożona na `naRok` kolejek. */
export function rataAnnuitetowa(kwota: number, stopa: number, n: number, naRok: number): number {
  const r = stopa / Math.max(1, naRok);
  return r <= 0 ? kwota / n : (kwota * r) / (1 - Math.pow(1 + r, -n));
}
/** Oferta banku (model): do 25% rocznego budżetu, marża 3 pkt proc. (+3 przy ujemnej kasie, +2 pod nadzorem), nie wyżej niż
 *  odsetki maksymalne; okres 1–3 sezony. Bank odmawia przy kasie poniżej −10% budżetu albo z niespłaconym kredytem. */
export function ofertaKredytu(s: StanGry, k: Klub): { maks: number; stopa: number; odmowa?: string } {
  const b = budzetKlubu(s, k), f = odczyt(k);
  if (f.kredyt && f.kredyt.saldo > 1) return { maks: 0, stopa: 0, odmowa: "klub spłaca już kredyt" };
  if (k.kasa < -0.1 * b.przychodyRazem) return { maks: 0, stopa: 0, odmowa: "zbyt duże zadłużenie — bank odmawia" };
  const marza = 0.03 + (k.kasa < 0 ? 0.03 : 0) + (f.nadzor != null && f.nadzor >= s.sezon - 1 ? 0.02 : 0);
  return { maks: zaokr(0.25 * b.przychodyRazem), stopa: Math.min(ODSETKI_MAKS, STOPA_REF_NBP + marza) };
}
export function zaciagnijKredyt(s: StanGry, k: Klub, kwota: number, sezony = 2): { ok: boolean; tekst: string } {
  const o = ofertaKredytu(s, k); if (o.odmowa) return { ok: false, tekst: `🏦 Bank: ${o.odmowa}.` };
  const kw = zaokr(ogr(kwota, 0, o.maks)); if (kw <= 0) return { ok: false, tekst: "🏦 Kwota kredytu musi być dodatnia." };
  const naRok = kolejekKlubu(s, k), n = Math.max(1, Math.round(ogr(sezony, 1, 3) * naRok));
  finanseK(k).kredyt = { saldo: kw, stopa: o.stopa, rata: rataAnnuitetowa(kw, o.stopa, n, naRok), zostalo: n, od: s.sezon };
  wplac(s, k.id, kw, "inne");
  return { ok: true, tekst: `🏦 Kredyt ${kw.toLocaleString("pl-PL")} zł na ${sezony} ${sezony === 1 ? "sezon" : "sezony"}, oprocentowanie ${(o.stopa * 100).toFixed(2).replace(".", ",")}% rocznie (stopa referencyjna NBP + marża banku) — rata co kolejkę.` };
}
/** Pożyczka właściciela (inwestor lub spółka-matka): podporządkowana i nieoprocentowana na ≥12 miesięcy (liczy się do
 *  kapitału — 12.3.4) albo zwykła, na odsetkach ustawowych, spłacana w ratach przez 2 sezony. Do 20% budżetu (model). */
export function ofertaPozyczki(s: StanGry, k: Klub): { maks: number; odmowa?: string } {
  const wl = wlascicielKlubu(k); if (wl !== "inwestor" && wl !== "spolka") return { maks: 0, odmowa: "klub nie ma właściciela-inwestora (pożyczkę może dać tylko właściciel spółki)" };
  if (odczyt(k).pozyczka && odczyt(k).pozyczka!.saldo > 1) return { maks: 0, odmowa: "właściciel czeka na spłatę poprzedniej pożyczki" };
  return { maks: zaokr(0.2 * budzetKlubu(s, k).przychodyRazem) };
}
export function pozyczkaWlasciciela(s: StanGry, k: Klub, kwota: number, podporzadkowana: boolean): { ok: boolean; tekst: string } {
  const o = ofertaPozyczki(s, k); if (o.odmowa) return { ok: false, tekst: `🤝 Właściciel: ${o.odmowa}.` };
  const kw = zaokr(ogr(kwota, 0, o.maks)); if (kw <= 0) return { ok: false, tekst: "🤝 Kwota pożyczki musi być dodatnia." };
  const naRok = kolejekKlubu(s, k), n = 2 * naRok, stopa = podporzadkowana ? 0 : ODSETKI_USTAWOWE;
  finanseK(k).pozyczka = { saldo: kw, podporzadkowana, stopa, od: s.sezon, rata: podporzadkowana ? 0 : rataAnnuitetowa(kw, stopa, n, naRok), zostalo: podporzadkowana ? 0 : n };
  wplac(s, k.id, kw, "wlasciciel");
  return { ok: true, tekst: podporzadkowana
    ? `🤝 Pożyczka właściciela ${kw.toLocaleString("pl-PL")} zł — podporządkowana i bez odsetek na co najmniej 12 miesięcy: do licencji liczy się jak kapitał. Spłata najwcześniej po sezonie, gdy kasa pozwoli.`
    : `🤝 Pożyczka właściciela ${kw.toLocaleString("pl-PL")} zł na odsetkach ustawowych (${(stopa * 100).toFixed(2).replace(".", ",")}%), spłata w ratach przez 2 sezony.` };
}
/** Faktoring praw medialnych: faktor płaci teraz pozostałe w sezonie wpływy z praw TV minus dyskonto (stopa referencyjna
 *  + 4 pkt proc. marży, za średni czas do zapłaty — model), a kolejne raty praw TV w tym sezonie idą do faktora. */
export function ofertaFaktoringu(s: StanGry, k: Klub, tvRoczne: number): { wartosc: number; zaliczka: number; dyskonto: number; odmowa?: string } {
  const n = kolejekKlubu(s, k), zost = Math.max(0, n - s.kolejka);
  if (tvRoczne <= 0) return { wartosc: 0, zaliczka: 0, dyskonto: 0, odmowa: "klub nie ma praw medialnych" };
  if (odczyt(k).faktoring?.sezon === s.sezon) return { wartosc: 0, zaliczka: 0, dyskonto: 0, odmowa: "wpływy z praw TV w tym sezonie są już scedowane" };
  if (zost < 2) return { wartosc: 0, zaliczka: 0, dyskonto: 0, odmowa: "do końca sezonu zostało za mało wpływów" };
  const wartosc = (tvRoczne / n) * zost, czas = (zost / 2) / n; // średnio pół pozostałego sezonu do zapłaty
  const dyskonto = Math.min(ODSETKI_MAKS, STOPA_REF_NBP + 0.04) * czas * wartosc;
  return { wartosc: Math.round(wartosc), zaliczka: Math.round(wartosc - dyskonto), dyskonto: Math.round(dyskonto) };
}
export function faktoringTV(s: StanGry, k: Klub, tvRoczne: number): { ok: boolean; tekst: string } {
  const o = ofertaFaktoringu(s, k, tvRoczne); if (o.odmowa) return { ok: false, tekst: `📄 Faktor: ${o.odmowa}.` };
  finanseK(k).faktoring = { sezon: s.sezon, wartosc: o.wartosc, zaliczka: o.zaliczka, doPotracenia: o.wartosc };
  wplac(s, k.id, o.zaliczka, "tv");
  return { ok: true, tekst: `📄 Faktoring praw medialnych: ${o.zaliczka.toLocaleString("pl-PL")} zł od razu (dyskonto ${o.dyskonto.toLocaleString("pl-PL")} zł). Do końca sezonu raty praw TV trafiają do faktora.` };
}
/** Spłata pożyczki właściciela przez klub gracza (całe saldo naraz). Podporządkowana — najwcześniej po sezonie od udzielenia
 *  (jak spłata na przełomie: s.sezon > od; Podręcznik Licencyjny PZPN — pożyczka podporządkowana co najmniej 12 miesięcy);
 *  na odsetkach — w każdej chwili. Warunek: kasa wystarcza na całe saldo. */
export function splacPozyczkeWlasciciela(s: StanGry, k: Klub): { ok: boolean; tekst: string } {
  const p = odczyt(k).pozyczka;
  if (!p || p.saldo <= 1) return { ok: false, tekst: "🤝 Klub nie ma pożyczki właściciela do spłaty." };
  if (p.podporzadkowana && !(s.sezon > p.od)) return { ok: false, tekst: "🤝 Pożyczka podporządkowana — spłata najwcześniej po sezonie od udzielenia (co najmniej 12 miesięcy)." };
  const kw = Math.round(p.saldo);
  if (k.kasa < kw) return { ok: false, tekst: `🤝 Za mało pieniędzy na spłatę pożyczki (${kw.toLocaleString("pl-PL")} zł).` };
  wplac(s, k.id, -kw, "wlasciciel"); p.saldo = 0; p.zostalo = 0; p.rata = 0;
  return { ok: true, tekst: `🤝 Spłacono pożyczkę właściciela (${kw.toLocaleString("pl-PL")} zł).` };
}

/** Co kolejkę (każdy klub): raty kredytu i pożyczki, potrącenie praw TV przez faktora. `tvRoczne` — prawa TV klubu. */
export function obslugaFinansowania(s: StanGry, k: Klub, kolejek: number, tvRoczne: number): void {
  const f = (k as Klub & { finR?: FinanseKlubuR }).finR; if (!f) return;
  const n = Math.max(1, kolejek);
  for (const kod of ["kredyt", "pozyczka"] as const) {
    const x = f[kod]; if (!x || x.zostalo <= 0 || x.saldo <= 0) continue;
    const ods = x.saldo * x.stopa / n, rata = Math.min(x.rata, x.saldo + ods);
    x.saldo = Math.max(0, x.saldo + ods - rata); x.zostalo--;
    wplac(s, k.id, -rata, kod === "kredyt" ? "inne" : "wlasciciel");
    if (x.zostalo <= 0 || x.saldo < 1) { x.saldo = 0; x.zostalo = 0; }
  }
  const fk = f.faktoring;
  if (fk && fk.sezon === s.sezon && fk.doPotracenia > 0 && tvRoczne > 0) {
    const t = Math.min(fk.doPotracenia, tvRoczne / n); fk.doPotracenia -= t; wplac(s, k.id, -t, "tv");
  }
}
/** Kapitał własny netto klubu (model gry) — kasa minus zadłużenie finansowe; pożyczka podporządkowana i nieoprocentowana
 *  nie pomniejsza kapitału (12.3.4). */
export function kapitalWlasnyNetto(k: Klub): number {
  const f = odczyt(k);
  const pozyczka = f.pozyczka && !(f.pozyczka.podporzadkowana && f.pozyczka.stopa === 0) ? f.pozyczka.saldo : 0;
  return Math.round(k.kasa - (f.kredyt?.saldo ?? 0) - pozyczka - (f.faktoring?.doPotracenia ?? 0));
}
export interface OcenaKapitalu { kwn: number; poprz?: number; spelnia: boolean; powod: string; dotyczy: boolean }
/** Zasada kapitału własnego netto (12.3.1) — licencja Ekstraklasy (szczebel 1). */
export function ocenaKapitalu(k: Klub): OcenaKapitalu {
  const kwn = kapitalWlasnyNetto(k), poprz = odczyt(k).kwnPoprz, dotyczy = k.poziom === 1;
  if (kwn >= 0) return { kwn, poprz, spelnia: true, powod: "kapitał własny netto dodatni", dotyczy };
  if (poprz != null && poprz < 0 && kwn >= poprz * (1 - KWN_POPRAWA)) return { kwn, poprz, spelnia: true, powod: "kapitał ujemny, ale poprawa o co najmniej 10% wobec poprzedniego roku", dotyczy };
  return { kwn, poprz, spelnia: false, powod: "ujemny kapitał własny netto bez poprawy o 10% — naruszenie wskaźnika IND.02", dotyczy };
}
/** Przełom sezonu: ocena kapitału do licencji (Ekstraklasa — nadzór finansowy przy naruszeniu), spłata pożyczki
 *  podporządkowanej po ≥12 miesiącach, gdy kasa pozwala, i zamknięcie faktoringu. Zwraca komunikaty klubu gracza. */
export function przelomFinansowania(s: StanGry, k: Klub): string[] {
  const out: string[] = [], f = (k as Klub & { finR?: FinanseKlubuR }).finR;
  const oc = ocenaKapitalu(k);
  if (oc.dotyczy && !oc.spelnia) {
    finanseK(k).nadzor = s.sezon;
    out.push(`📋 Komisja ds. Licencji Klubowych: ${oc.powod} (${oc.kwn.toLocaleString("pl-PL")} zł). Licencja z nadzorem finansowym — klub musi przedstawić wiarygodną prognozę finansową i współpracować z Działem Licencji.`);
  }
  if (f || oc.kwn < 0) finanseK(k).kwnPoprz = oc.kwn;
  const p = f?.pozyczka;
  if (p && p.podporzadkowana && p.saldo > 0 && s.sezon > p.od && k.kasa > p.saldo * 1.5) {
    wplac(s, k.id, -p.saldo, "wlasciciel"); out.push(`🤝 Spłacono pożyczkę podporządkowaną właściciela (${Math.round(p.saldo).toLocaleString("pl-PL")} zł).`); p.saldo = 0;
  }
  if (f?.faktoring && f.faktoring.sezon <= s.sezon) delete f.faktoring;
  return out;
}
