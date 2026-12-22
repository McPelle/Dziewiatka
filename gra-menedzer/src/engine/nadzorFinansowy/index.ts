// Nadzór finansowy klubów (P24 / P83 / P82) — JEDNE reguły dla każdego klubu piramidy: klubu gracza (4 kariery) i klubów AI.
// Źródła i uproszczenia: README.md w tym katalogu (KROK 0). Wołane raz na kolejkę (≈ tydzień) z tydzienWydzialu.
//  • P24 zakaz rejestracji za długi (RSTP FIFA, lipiec 2025): art. 12bis ust. 2–3 — zaległość > 30 dni i wezwanie z terminem
//    ≥ 10 dni; art. 24 ust. 4 — 45 dni na zapłatę od decyzji; ust. 2 lit. a — zakaz rejestracji nowych zawodników do zapłaty,
//    łącznie najwyżej 3 pełne kolejne okresy rejestracyjne; ust. 3 lit. b — wyłączenie przy postępowaniu upadłościowym/
//    restrukturyzacyjnym; ust. 8 lit. c — zdjęcie od razu po zapłacie; art. 25 ust. 3 — wyjątki (powrót z wypożyczenia,
//    zawodnik już zarejestrowany w klubie).
//  • P83 kontrola w sezonie (Podręcznik Licencyjny PZPN, Ekstraklasa 2026/27, uchwała VI/133): pkt 12.19.9–12.19.10 —
//    przeterminowane zobowiązania na 30 września → punkty ujemne w bieżącym sezonie + nadzór finansowy; pkt 12.20 — w nadzorze
//    kwartalne informacje, a dwumiesięczne zaległości (12.20.6 e) → środek kontroli z pkt 6.2.4 (gra: zakaz transferów
//    6.2.4 b do końca Sezonu Licencyjnego, zdejmowany po spłacie — 6.2.6).
//  • P82 niewypłacalność (Prawo upadłościowe — Dz.U. 2026 poz. 913; Prawo restrukturyzacyjne — Dz.U. 2026 poz. 533;
//    PLE pkt 4.3.4–4.3.8): opóźnienie > 3 miesiące = domniemanie niewypłacalności (art. 11 ust. 1a), 30 dni na wniosek
//    (art. 21 ust. 1; otwarcie restrukturyzacji zwalnia z odpowiedzialności — ust. 3), układ bez uszczuplenia zobowiązań
//    wobec piłkarzy i spłata do 12 miesięcy od zatwierdzenia (PLE 4.3.8), niewykonanie → upadłość likwidacyjna →
//    licencja wygasa (PLE 4.3.4 d) → drużyna wycofana z rozgrywek (zgloszenie.ts).
import type { Klub, StanGry, Zawodnik } from "../types";
import { dataGry } from "../extranet";
import { oknoWDniu } from "../generatorRynku/okna";
import { wycofajDruzyne } from "../zgloszenie";
import { punktyF09 } from "../przepisyPzpn/licencjaCykl";
import { koniecPracyTreneraPoUpadlosci } from "./trener"; // widełki pkt 6.2.4 f (WIDELKI_KAR_LICENCYJNYCH)

const DZIEN = 86_400_000;
export const RSTP = { zwlokaDni: 30, wezwanieDni: 10, zaplataDni: 45, maxOkresow: 3 } as const;
export const NADZOR = { zaleglosciDni: 60 } as const; // PLE 12.20.6 e: dwumiesięczne zaległości
export const UPADLOSC = { domniemanieDni: 90, wniosekDni: 30, ukladMiesiecy: 12 } as const;
/** Szczeble z licencją PZPN (Ekstraklasa, 1.–3. Liga) — kryterium F.09 i nadzór finansowy. */
export const zLicencja = (poziom: number) => poziom >= 1 && poziom <= 4;

export type EtapUpadlosci = "niewyplacalny" | "restrukturyzacja" | "uklad" | "upadlosc";
export interface StanKlubuNF {
  od?: number;          // dzień (ms) początku przeterminowanej zaległości
  wezwanie?: number;    // RSTP 12bis ust. 3: termin z wezwania (≥ 10 dni)
  decyzja?: number;     // decyzja izby — od niej 45 dni na zapłatę (RSTP 24 ust. 4–5)
  zakaz?: { od: number; pelne: number; trwa: boolean; okno: boolean; start?: boolean; wygasl?: boolean }; // RSTP 24 ust. 2 a
  nadzor?: number;      // sezon licencyjny (rok jesieni) objęty nadzorem finansowym
  zakazLic?: number;    // PLE 6.2.4 b: zakaz transferów do końca sezonu licencyjnego (rok jesieni)
  f09?: number;         // sezon, w którym rozliczono stan na 30 września
  kw?: number;          // ostatni rozliczony kwartał nadzoru (rok*10+kwartał)
  lic?: number;         // sezon, w którym rozliczono decyzję licencyjną (30 kwietnia)
  upad?: { etap: EtapUpadlosci; od: number; termin?: number };
}
export interface StanNF { kluby: Record<string, StanKlubuNF> }

export const stanNF = (s: StanGry): StanNF => ((s as unknown as { nadzorFin?: StanNF }).nadzorFin ??= { kluby: {} });
const sk = (s: StanGry, id: string) => (stanNF(s).kluby[id] ??= {});
const aktywny = (k?: Klub) => !!k && !k.rezerwaDla && !k.pozaLiga && !k.pozaPiramida && !k.wycofany;
const plk = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;

/** Tolerancja płynności: ~2 tygodnie płac (min. 3000 zł) — ten sam próg co Izba w wydzialGier (dotąd tylko klub gracza). */
export function tolerancja(s: StanGry, k: Klub): number {
  const place = k.zawodnicy.reduce((a, id) => a + (s.zawodnicy[id]?.pensja ?? 0), 0);
  return Math.max(3000, place * 2);
}
/** Kwota przeterminowanych zobowiązań wobec zawodników (0 = brak). */
export const zaleglosc = (s: StanGry, k: Klub) => (k.kasa < -tolerancja(s, k) ? -k.kasa : 0);
const splacone = (k: Klub) => k.kasa >= 0; // zapłata całej kwoty (RSTP 25 ust. 2 a)

/** Czy klub ma dziś zakaz rejestracji (null = nie). Wyjątki RSTP 25 ust. 3 — zawodnik już związany z klubem. */
export function zakazRejestracji(s: StanGry, klubId: string, z?: Zawodnik): string | null {
  const st = stanNF(s).kluby[klubId]; if (!st) return null;
  if (z && (z.klubId === klubId || z.macierzysty === klubId || s.kluby[z.klubId ?? ""]?.rezerwaDla === klubId)) return null;
  if (st.zakaz?.trwa) return "Zakaz rejestracji nowych zawodników (decyzja izby — nieuregulowane zaległości wobec zawodników). Zdejmowany po spłacie całej kwoty.";
  if (st.zakazLic != null && st.zakazLic === rokLic(s)) return "Zakaz transferów — środek kontroli Komisji ds. Licencji Klubowych PZPN (nadzór finansowy), do końca sezonu licencyjnego lub spłaty zaległości.";
  return null;
}
/** Skrót dla ścieżek pozyskania AI i gracza: czy klub może dziś zarejestrować tego zawodnika. */
export const wolnoRejestrowac = (s: StanGry, klubId: string, z?: Zawodnik) => !zakazRejestracji(s, klubId, z);
/** Sezon licencyjny trwa od 1 lipca do 30 czerwca — rok jesieni. */
function rokLic(s: StanGry, d = dataGry(s)): number { return d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1; }

function msgKlub(s: StanGry, k: Klub, tekst: string) { if (k.id === s.mojKlub) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst }); }

/** Jeden krok kontroli dla jednego klubu — ta sama funkcja dla klubu gracza i AI. */
export function krokKlubu(s: StanGry, k: Klub, dzis: number): void {
  const st = sk(s, k.id); const zal = zaleglosc(s, k); const d = new Date(dzis);
  // ——— P24: zaległość → wezwanie → decyzja → 45 dni → zakaz rejestracji ———
  if (zal > 0) {
    st.od ??= dzis;
    if (st.wezwanie == null && dzis - st.od > RSTP.zwlokaDni * DZIEN) {
      st.wezwanie = dzis + RSTP.wezwanieDni * DZIEN;
      msgKlub(s, k, `📨 Zawodnicy wezwali klub na piśmie do zapłaty zaległości (${plk(zal)}) — termin ${RSTP.wezwanieDni} dni. Bez zapłaty sprawa trafi do izby.`);
    } else if (st.wezwanie != null && st.decyzja == null && dzis >= st.wezwanie) {
      st.decyzja = dzis;
      msgKlub(s, k, `⚖️ Izba nakazała zapłatę zaległości wobec zawodników (${plk(zal)}) w ciągu ${RSTP.zaplataDni} dni. Brak zapłaty = zakaz rejestracji nowych zawodników do czasu spłaty.`);
    } else if (st.decyzja != null && !st.zakaz && (!st.upad || st.upad.etap === "niewyplacalny") && dzis - st.decyzja >= RSTP.zaplataDni * DZIEN) {
      const okno = oknoWDniu(d, Math.max(1, k.poziom)) != null;
      st.zakaz = { od: dzis, pelne: 0, trwa: true, okno };
      msgKlub(s, k, `⛔ Minęło ${RSTP.zaplataDni} dni od decyzji izby — klub ma ZAKAZ REJESTRACJI nowych zawodników do czasu spłaty (najdłużej ${RSTP.maxOkresow} pełne okresy rejestracyjne).`);
    }
  } else if (splacone(k) && (st.od != null || st.zakaz || st.zakazLic != null)) {
    if (st.zakaz?.trwa) msgKlub(s, k, "✅ Zaległości spłacone w całości — zakaz rejestracji zdjęty od razu.");
    if (st.zakazLic != null) msgKlub(s, k, "✅ Komisja ds. Licencji Klubowych PZPN uchyliła zakaz transferów — cel środka kontroli osiągnięty (zaległości spłacone).");
    delete st.od; delete st.wezwanie; delete st.decyzja; delete st.zakaz; delete st.zakazLic;
  }
  // limit długości zakazu: pełne okresy rejestracyjne rozpoczęte i zakończone w czasie zakazu
  if (st.zakaz?.trwa) {
    const okno = oknoWDniu(d, Math.max(1, k.poziom)) != null;
    if (!st.zakaz.okno && okno) st.zakaz.start = true; // okres rozpoczęty w czasie zakazu
    if (st.zakaz.okno && !okno && st.zakaz.start) { st.zakaz.pelne++; st.zakaz.start = false; } // … i zakończony = pełny
    st.zakaz.okno = okno;
    if (st.zakaz.pelne >= RSTP.maxOkresow) { st.zakaz.trwa = false; st.zakaz.wygasl = true; msgKlub(s, k, `⏱️ Zakaz rejestracji wygasł po ${RSTP.maxOkresow} pełnych okresach rejestracyjnych (górna granica) — dług pozostaje do zapłaty.`); }
  }
  // ——— P83: licencja (szczeble 1–4) ———
  if (zLicencja(k.poziom)) {
    const rl = rokLic(s, d); const m = d.getMonth(), dz = d.getDate();
    // 30 września: stan przeterminowanych zobowiązań (F.09) → punkty ujemne w bieżącym sezonie + nadzór finansowy
    if (st.f09 !== rl && (m > 8 || (m === 8 && dz >= 30)) && m <= 11) {
      st.f09 = rl;
      if (zal > 0 && st.od != null) {
        const pkt = punktyF09(k.poziom, zal); k.karaPunktowa = (k.karaPunktowa ?? 0) + pkt; st.nadzor = rl;
        msgKlub(s, k, `⚖️ Komisja ds. Licencji Klubowych PZPN: kontrola zobowiązań na 30 września — przeterminowane zaległości wobec zawodników. ${pkt === 1 ? "1 punkt ujemny" : `${pkt} punkty ujemne`} w tabeli tego sezonu i nadzór finansowy.`);
      }
    }
    // decyzja licencyjna (koniec kwietnia): ujemne saldo / zaległości → licencja z nadzorem finansowym na kolejny sezon licencyjny
    if (st.lic !== rl && m >= 3 && m <= 5 && (m > 3 || dz >= 30)) { st.lic = rl; if (k.kasa < 0 || zal > 0) st.nadzor = rl + 1; }
    // nadzór: kwartalne informacje (koniec marca, czerwca, września, grudnia); dwumiesięczne zaległości → środek kontroli
    const kw = d.getFullYear() * 10 + Math.floor(m / 3);
    if (st.nadzor === rl && st.kw !== kw && [0, 3, 6, 9].includes(m)) {
      st.kw = kw;
      if (st.od != null && zal > 0 && dzis - st.od >= NADZOR.zaleglosciDni * DZIEN && st.zakazLic !== rl && !st.upad) {
        st.zakazLic = rl;
        msgKlub(s, k, `⛔ Nadzór finansowy: informacja kwartalna wykazała co najmniej dwumiesięczne zaległości. Komisja ds. Licencji Klubowych PZPN — zakaz transferów do końca sezonu licencyjnego (uchylany po spłacie).`);
      }
    }
  }
  // ——— P82: niewypłacalność → restrukturyzacja → układ → (wykonanie | upadłość) ———
  const u = st.upad;
  if (!u) {
    if (st.od != null && zal > 0 && dzis - st.od > UPADLOSC.domniemanieDni * DZIEN) {
      st.upad = { etap: "niewyplacalny", od: dzis, termin: dzis + UPADLOSC.wniosekDni * DZIEN };
      msgKlub(s, k, `⚠️ Opóźnienie w płatnościach przekracza 3 miesiące — klub jest niewypłacalny w rozumieniu prawa upadłościowego. Zarząd ma ${UPADLOSC.wniosekDni} dni na wniosek do sądu.`);
    }
  } else if (u.etap === "niewyplacalny") { // zarząd czeka na spłatę do ostatniego dnia terminu z art. 21 ust. 1
    if (splacone(k)) { delete st.upad; msgKlub(s, k, "✅ Zaległości spłacone przed złożeniem wniosku — klub odzyskał płynność."); }
    else if (dzis >= (u.termin ?? dzis)) { u.etap = "restrukturyzacja"; u.od = dzis; if (st.zakaz) st.zakaz.trwa = false;
      msgKlub(s, k, "🏛️ Zarząd złożył wniosek restrukturyzacyjny — sąd otworzył postępowanie. Zakaz rejestracji za długi nie jest egzekwowany w czasie postępowania; licencja zostaje, jeśli układ nie uszczupli należności piłkarzy."); }
  } else if (u.etap === "restrukturyzacja") {
    u.etap = "uklad"; u.od = dzis; u.termin = new Date(d.getFullYear(), d.getMonth() + UPADLOSC.ukladMiesiecy, d.getDate()).getTime();
    msgKlub(s, k, `📜 Sąd zatwierdził układ z wierzycielami: pełna kwota zaległości wobec zawodników i trenerów do spłaty w ${UPADLOSC.ukladMiesiecy} miesięcy.`);
  } else if (u.etap === "uklad") {
    if (splacone(k)) { delete st.upad; delete st.od; delete st.wezwanie; delete st.decyzja; delete st.zakaz; msgKlub(s, k, "✅ Układ wykonany — zobowiązania wobec piłkarzy spłacone, postępowanie zakończone."); }
    else if (dzis >= (u.termin ?? dzis)) {
      u.etap = "upadlosc"; u.od = dzis;
      const opis = k.wycofanaZRozgrywek == null ? wycofajDruzyne(s, k.id, "upadłość likwidacyjna — licencja wygasła") : "";
      msgKlub(s, k, `💥 Układ nie został wykonany w ${UPADLOSC.ukladMiesiecy} miesięcy — sąd ogłosił upadłość likwidacyjną, licencja wygasła. ${opis}`.trim());
      if (k.id === s.mojKlub) { const t = koniecPracyTreneraPoUpadlosci(s, k.nazwa); if (t) msgKlub(s, k, t); } // 2.1.19: kariera menedżera — KP art. 41[1], 36
    }
  } else if (u.etap === "upadlosc" && splacone(k)) { delete st.upad; delete st.od; delete st.wezwanie; delete st.decyzja; delete st.zakaz; }
}

/** Kontrola tygodniowa wszystkich klubów piramidy (gracz i AI — te same reguły). */
export function tydzienNadzoru(s: StanGry): void {
  let dzis: number; try { dzis = dataGry(s).getTime(); } catch { return; }
  for (const k of Object.values(s.kluby)) if (aktywny(k)) krokKlubu(s, k, dzis);
}

/** Do UI / testów: etap postępowania klubu. */
export const etapUpadlosci = (s: StanGry, klubId: string): EtapUpadlosci | null => stanNF(s).kluby[klubId]?.upad?.etap ?? null;
