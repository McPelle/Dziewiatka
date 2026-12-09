// Ekonomia dnia meczowego i obciążenia publicznoprawne klubu: bilety ulgowe i rodzinne, piwo w bufecie (tam, gdzie
// prawo pozwala), rozbicie kosztów płac (ZUS, podatek) — dopełnienie generatora finansów, bez zmiany jego budżetu.
// Źródła (tylko w kodzie):
// • Ustawa o bezpieczeństwie imprez masowych (t.j. Dz.U. 2023 poz. 616) art. 8a: na imprezie masowej — z wyłączeniem
//   imprezy podwyższonego ryzyka — dozwolona sprzedaż i spożywanie napojów do 3,5% alkoholu, wyłącznie w wyznaczonych
//   miejscach i przez podmiot z zezwoleniem; art. 3 pkt 2 — impreza masowa sportowa na stadionie od 1000 udostępnionych miejsc.
// • Ustawa o wychowaniu w trzeźwości (art. 18¹) — mniejsze imprezy plenerowe: jednorazowe zezwolenie gminy.
// • Składki ZUS pracodawcy 2026 (emerytalna 9,76%, rentowa 6,5%, wypadkowa ok. 1,67%, FP 2,45%, FGŚP 0,1%) ≈ 20,5%;
//   pracownik: społeczne 13,71%, zdrowotna 9%, PIT 12%/32%. Kontrakty piłkarzy: umowa o pracę albo cywilnoprawna
//   (Uchwała VIII/124 PZPN — kontrakt profesjonalny); amatorzy: zwrot kosztów / stypendium sportowe gminy (ustawa o sporcie).
// • Ulgi biletowe — praktyka klubów (dzieci i młodzież, seniorzy, bilety rodzinne 2+1/2+2); stopień ulgi przyjęty w grze.
import { ksieguj } from "../ksiegaFinansow/ksiega";
import { BILET } from "../swiat";
import { jestDerby } from "../derby";
import { pojemnoscMeczowa } from "../licencjaKlubu";
import type { StanGry, Wynik } from "../types";
import { przepisyStan, type Cennik } from "./typy";

export const PROG_IMPREZY_MASOWEJ = 1000;
export const UDZIAL = { ulgowe: 0.25, rodzinne: 0.1 };      // udział widzów w danej taryfie
export const RABAT = { ulgowe: 0.5, rodzinne: 0.4 };
export const cennik = (s: StanGry): Cennik => (przepisyStan(s).cennik ??= { ulgowe: true, rodzinne: false, piwo: false });
export function ustawCennik(s: StanGry, zmiana: Partial<Cennik>): Cennik { const c = cennik(s); Object.assign(c, zmiana); return c; }

/** Czy w bufecie wolno sprzedawać piwo na meczu u siebie (rywal: id). */
export function piwoDozwolone(s: StanGry, rywalId?: string): { ok: boolean; powod: string } {
  const k = s.kluby[s.mojKlub]; if (!k) return { ok: false, powod: "" };
  const masowa = pojemnoscMeczowa(s, k) >= PROG_IMPREZY_MASOWEJ;
  if (rywalId && jestDerby(s, s.mojKlub, rywalId)) return { ok: false, powod: "mecz podwyższonego ryzyka — sprzedaż alkoholu zakazana" };
  return masowa
    ? { ok: true, powod: "impreza masowa: tylko piwo do 3,5% alkoholu, w wyznaczonych punktach i przez firmę z zezwoleniem" }
    : { ok: true, powod: "mecz poniżej progu imprezy masowej: sprzedaż na podstawie jednorazowego zezwolenia gminy" };
}

/** Po meczu u siebie: koszt ulg (rabaty) i zysk kibiców, przychód z piwa. Zwraca komunikat (albo nic). */
export function rozliczCennik(s: StanGry, w: Wynik | undefined): string[] {
  const k = s.kluby[s.mojKlub]; if (!k || !w || w.dom !== s.mojKlub || w.walkower) return [];
  const c = cennik(s); const st = przepisyStan(s);
  const wo = s.widzowieOstatniDom;
  const widzowie = wo && wo.sezon === s.sezon && wo.kolejka === s.kolejka - 1 ? wo.widzowie : Math.round(pojemnoscMeczowa(s, k) * 0.45);
  const cena = BILET[Math.min(BILET.length - 1, k.poziom - 1)] * (s.cenaBiletu ?? 1);
  let ulgi = 0, kibice = 0, piwo = 0;
  if (c.ulgowe) { ulgi += widzowie * UDZIAL.ulgowe * RABAT.ulgowe * cena; kibice += 0.4; }
  if (c.rodzinne) { ulgi += widzowie * UDZIAL.rodzinne * RABAT.rodzinne * cena; kibice += 0.3; }
  const out: string[] = [];
  if (c.piwo) {
    const p = piwoDozwolone(s, w.gosc);
    if (p.ok) piwo = Math.round(widzowie * 0.35 * 4); // ok. co trzeci widz, marża ~4 zł
    else out.push(`🚫 Bufet bez piwa: ${p.powod}.`);
  }
  ulgi = Math.round(ulgi);
  k.kasa += piwo - ulgi; ksieguj(s, k.id, piwo, "dzienMeczowy"); ksieguj(s, k.id, -ulgi, "bilety"); // księga (1.4.2): bufet z piwem / ulgi w cenie biletów — wcześniej „Pozostałe”
  if (kibice) s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + kibice);
  const b = st.cennikBilans && st.cennikBilans.sezon === s.sezon ? st.cennikBilans : (st.cennikBilans = { sezon: s.sezon, ulgi: 0, piwo: 0, kibice: 0 });
  b.ulgi += ulgi; b.piwo += piwo; b.kibice += kibice;
  return out;
}

/** Rozbicie kosztu płac klubu gracza (tygodniowo, orientacyjnie): ile z pensji to składki i podatki. */
export function obciazeniaPlac(s: StanGry): { brutto: number; zusPracodawcy: number; zusPracownika: number; zdrowotna: number; pit: number; netto: number; umowyOPrace: number; cywilne: number; amatorzy: number } {
  const k = s.kluby[s.mojKlub];
  const kadra = (k?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean);
  let brutto = 0, op = 0, cyw = 0, am = 0;
  for (const z of kadra) { brutto += z.pensja; if (z.kontraktTyp === "zawodowy") op += z.pensja; else if (z.kontraktTyp === "polprofesjonalny") cyw += z.pensja; else am += z.pensja; }
  const zusPracodawcy = Math.round(op * 0.2048);
  const zusPracownika = Math.round(op * 0.1371);
  const podstawaZdr = op - zusPracownika + cyw * 0.8;
  const zdrowotna = Math.round(podstawaZdr * 0.09);
  const pit = Math.round(Math.max(0, (op - zusPracownika) * 0.12 + cyw * 0.8 * 0.12 - 300 / 4)); // kwota zmniejszająca ~300 zł/mies.
  return { brutto, zusPracodawcy, zusPracownika, zdrowotna, pit, netto: Math.round(brutto - zusPracownika - zdrowotna - pit), umowyOPrace: op, cywilne: cyw, amatorzy: am };
}
