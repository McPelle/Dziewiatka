import { lawkaMeczu } from "./meczNaZywo"; // sesja 6 (E): ławka AUTO ta sama w symulacji i na żywo
import { sedziaOdsuniety } from "./wydzialGier";
import { planZmian } from "./silnikSymulacja/planZmian";
import { minutyZZdarzen, ustalDoliczony } from "./przepisyIfab/doliczony"; // Przepis 7.3 — jedna tabela z meczem na żywo
import { CZAS_VAR } from "./przepisyIfab/var";
import { ANULOWANE_NA_GOL, CZESTOSC_VAR, decyzjaVar, losVar, powodCzerwonejVar, powodKarnego, powodNieuznania, varWMeczu, type DecyzjaVar } from "./przepisyIfab/var"; // P19 + P20
import { bazaKlubuPrzyWystepie } from "./statyKlubowe";
import { maObywatelstwoPolskie } from "./lista2Reszta/obywatelstwo";
import { KALIBRACJA, tempoWMinucie, zSzczebla } from "./kalibracja";
import { atutSzczebla, kontekstMeczu, przebiegGoli, xgSil } from "./modelWyniku"; // jeden model wyniku: szybka symulacja = mecz na żywo / 3D
import { bonusTrudnosci } from "./osiagniecia";
import { los, losInt, szansa, wybierz, wybierzWazone, odm } from "./losuj";
import { statystykiMeczuNaZywo, statystykiSzybkiegoMeczu } from "./statystykiLigowe/rejestr";
import { jestMlodziezowcem, wymogMlodziezowca, liczySieJakoMlodziezowiec, silaKlubu } from "./swiat";
import { narodowoscKraju } from "../data/narodowosci";
import { IMIONA, NAZWISKA } from "../data/nazwy";
import { dopasowanieDoKategorii, dopasowanieDoSlotu, KAT_POZ } from "../data/pozycje";
import { bonusRaportuRywala } from "./skauting";
import { sedziaDoSymulacji, sedziaNaZywo, varMeczu } from "./generatorSedziow/obsada";
import { bonusRol, wagaRoli } from "../data/role";
import { losowanieKapitanow, warunkiLosowania, wpisLosowania } from "./kapitanowie";
import { zbierzMinute } from "./statystykiMeczu/zbieranie";
import { delegatDoProtokolu } from "./przepisyPzpn/delegat";
import { dodajFormacjeZespolu } from "./taktykaZespolu/formacje"; // sesja 6: P30
import { planyAISym } from "./taktykaZespolu/planWynikuAI"; // P33: plan trenera AI na wynik w meczu
import { kartkiOdKapitana, kontraSym, korektaUdzialow, mnoznikiGoli, poMeczuTaktyka, reakcjaPoStracieSym, sfgSilnika, taktykaMeczu, wagaKrycia } from "./taktykaZespolu/hakiMeczu"; // sesja 6: P31/P32/P37/P38/P42
import { bonusInstrukcji, efektTaktyki, kluczZnajomosci, kryjNajEfekt, NAST_MN, planNaWynik, starcieKsztaltow, udzialyGoli, wagaStrzelcaInstr, type EfektTaktyki } from "./taktyka";
import { detale, IDX, type KluczUm } from "./umiejetnosci";
import { ryzykoUrazuBudowy, wagaGlowkiBudowy } from "./budowaGra";
import { ryzykoUrazuSprzetu } from "./generatorKorkow/wplyw"; // podeszwa niedopasowana do nawierzchni (#1156)
/** Umiejętność szczegółowa zawodnika (1–99). */
const U = (z: Zawodnik, k: KluczUm) => detale(z)[IDX[k]] + (k === "opan" ? bonusOpanowaniaRytualu(z) : 0); // 2.1.11: rytuał przedmeczowy — opanowanie (tozsamosc/rdzen, jak w meczu na żywo)

/** Najlepsze dopasowanie zawodnika do linii, uwzględniając pozycję podstawową i wyuczone (0..1; 1 = naturalna). */
function dopasZaw(z: Zawodnik, poz: Pozycja): number {
  let best = dopasowanieDoKategorii(z.pozS, poz);
  for (const p of z.pozycjeDodatkowe ?? []) best = Math.max(best, dopasowanieDoKategorii(p, poz));
  return best;
}
/** Czy zawodnik gra w tej linii naturalnie (podstawowa lub wyuczona pozycja). */
function naturalnyW(z: Zawodnik, poz: Pozycja): boolean {
  return z.poz === poz || (z.pozycjeDodatkowe ?? []).some((p) => KAT_POZ[p] === poz) || dopasZaw(z, poz) >= 1;
}
import { modKontuzja, skrocenieKontuzji } from "./sztab";
import { mnoznikAnalityka, mnoznikObronySztabu, mnoznikUrazowSztabuAI, mnoznikZmeczeniaSztabu } from "./rownowaga"; // sztab każdego klubu względem standardu szczebla
import { losujUraz, nadajUraz, ryzykoNawrotu } from "./urazy";
import { karaZaNapomnieniePzpn, karaZespolowaZaKartki, PAUZA_ZA_NAPOMNIENIA, poDrugiejZoltej } from "./generatorDyscypliny/przepisy";
import { regulaZmian } from "./zmiany";
import { rocznikZawodnika } from "./generatorTalentow/kategorie";
import { charakterTrenera, formy, kodAkcjiGola, opisSposobuZKodu, opisVarTla } from "./generatorAkcji";
import { kompaktZdarzen } from "./zdarzeniaKompakt";
import { kartkaRezerwowego } from "./realia5";
import type { Nastawienie, Pozycja, PozycjaSzczegolowa, StanGry, Wynik, Zawodnik, Zdarzenie } from "./types";
import { szczebelRegionalny, zpnSciezki } from "./zpn";
import { dopKlubu, imieINazwisko } from "./odmiana";
import { kartkiSztabuSym, krotkiKartkiSztabu } from "./przepisyIfab/sztab"; // 2.1.20: P7
import { h32 as h32mecz } from "./generatorUbioru/wspolne";
import { kontrolaBoiska, ocenaGlowySym, tekstOcenyGlowy } from "./przepisyIfab/przebieg";
import { chlodzenieMeczu, organizatorMeczu, tekstChlodzenia, tekstDoliczonego } from "./przepisyIfab/przebieg"; // 2.1.20: P11, P12 (wspólne z meczem na żywo)
import { bramkarz8s, czyFaulKartki, kartkaPoKorzysci, tekstKartkiPoKorzysci, minutaSytuacji, POWOD_KOSZULKA, zdjecieKoszulki, odliczanie5s, opiekaPoFaulu, powodCzerwonej, powodZoltej, tekst8s, tekstOdliczania, tekstOpieki, wrzutWMinucie } from "./przepisyIfab/sytuacje"; // P13–P14, P8
import { h32 as h32Syt } from "./generatorKorkow/kolory";
import { karnyNiewykorzystany, karnyZPrzepisem, kluczMinuty, przebiegKarnegoZWynikiem, rozneZdarzenia, rzutSedziowskiPoUrazie, tekstRzutuPoUrazie, tekstyKarnego, tekstZdarzenia, zdarzeniaMinuty } from "./przepisyIfab"; // P1–P4: ten sam model co mecz na żywo
import { przygotowanieMeczu } from "./generatorTreningu/przygotowanie"; // trening → mecz (moduł czysty, bez cykli)
import { mnoznikZmeczenia } from "./zmeczenieMeczu"; // 2.1.22: jedno zmęczenie (symulacja = na żywo)
import { mnoznikUrazowMeczu, szansaUrazuDruzyny, wagaPoszkodowanego, urazMeczowy } from "./urazyMeczu"; // 2.1.22: jedna ścieżka urazów (symulacja = na żywo)
import { hakMurawyMeczu } from "./murawa/hak"; // murawa gospodarza → tempo, urazy, atut (moduł lekki, bez cykli)
import { organyLigi } from "./generatorDyscypliny/organy";
import { bezOdpoczywajacych, planMinut60, type RodzajMeczuAI } from "./aiKlubu/rotacja"; // 2.1.22 P34 (hak: lekki moduł, bez cyklu)

/** Czy zawodnik jest Polakiem lub obywatelem UE/EOG (brak limitu). */
export function czyUE(z: Zawodnik): boolean {
  return !z.kraj || (narodowoscKraju(z.kraj)?.ue ?? true) || maObywatelstwoPolskie(z); // lista 2 #8: z polskim obywatelstwem = obywatel UE
}
/** Limit zawodników SPOZA UE/EOG jednocześnie na boisku (2026/27): Ekstraklasa — bez limitu (uchwała VI/77 art. 9.3);
 *  Betclic 1.–3. Liga — 2 (VI/78 art. 6); IV liga i niżej — wg regulaminu ZPN (obywatele Ukrainy nie są liczeni do limitu na żadnym szczeblu — XI/200). */
export function limitSpozaUE(poziom: number, sciezka?: string, nazwaLigi = ""): number {
  if (poziom <= 1) return 99;
  if (poziom <= 4) return 2;
  return zpnSciezki(sciezka).spozaUE[szczebelRegionalny(nazwaLigi, poziom)];
}
/** Łatka 1.17 (uchwała PZPN XI/200 art. 3–4): obywatele Ukrainy nie są wliczani do limitu spoza UE na ŻADNYM szczeblu. */
export function liczySieDoLimituUE(z: Zawodnik, _poziom = 1): boolean { return !czyUE(z) && z.kraj !== "Ukraina"; }
/** Liczba zawodników spoza UE wśród podanych id (obywatele Ukrainy nie są wliczani — wszystkie szczeble). */
export function ileSpozaUE(s: StanGry, ids: string[], poziom = 1): number {
  return ids.filter((id) => s.zawodnicy[id] && liczySieDoLimituUE(s.zawodnicy[id], poziom)).length;
}
/** Łatka 1.17 (uchwała PZPN VIII/124 § 35 ust. 8): w każdym zespole co najmniej 8 uprawnionych zawodników z obywatelstwem polskim. */
export const MIN_POLAKOW = 8;
export function ilePolakow(s: StanGry, klubId: string): number {
  return (s.kluby[klubId]?.zawodnicy ?? []).filter((id) => { const z = s.zawodnicy[id]; return !!z && maObywatelstwoPolskie(z); }).length;
}
export function brakPolakow(s: StanGry, klubId: string, bez?: string): string | null {
  const n = ilePolakow(s, klubId) - (bez && s.zawodnicy[bez] && maObywatelstwoPolskie(s.zawodnicy[bez]) && s.kluby[klubId]?.zawodnicy.includes(bez) ? 1 : 0);
  return n < MIN_POLAKOW ? `W zespole musi być co najmniej ${MIN_POLAKOW} uprawnionych zawodników z polskim obywatelstwem (jest ${n}).` : null;
}
/** Klub z polskich rozgrywek (wymóg PZPN) — klub zagraniczny w świecie gry ma `kraj` inny niż Polska (jak swiat.ts dopelnijPolakow). */
const klubPolski = (s: StanGry, klubId: string) => { const k = s.kluby[klubId] as { kraj?: string } | undefined; return !!k && (!k.kraj || k.kraj === "Polska"); };
/** Łowca błędów B3 (VIII/124 § 35 ust. 8, jak MIN_POLAKOW): odejście zawodnika z kadry zespołu — sprzedaż, wypożyczenie OD klubu,
 *  rozwiązanie umowy, wyjazd za granicę, przesunięcie do rezerw. null = wolno; powód (brakPolakow), gdy odchodzi zawodnik z polskim
 *  obywatelstwem, a w zespole zostałoby mniej niż MIN_POLAKOW. Cudzoziemiec odchodzi zawsze (liczby Polaków nie zmienia). Ten sam
 *  warunek dla klubów AI i klubu gracza (jeden silnik); szczeble — wszystkie, jak MIN_POLAKOW („w każdym zespole”). */
export function blokadaOdejsciaPolaka(s: StanGry, klubId: string, z: Zawodnik | undefined): string | null {
  if (!z || !maObywatelstwoPolskie(z) || !s.kluby[klubId]?.zawodnicy.includes(z.id) || !klubPolski(s, klubId)) return null;
  if (!brakPolakow(s, klubId, z.id)) return null;
  return `Po tym odejściu w zespole zostałoby ${ilePolakow(s, klubId) - 1} zawodników z polskim obywatelstwem — musi być co najmniej ${MIN_POLAKOW}.`; // uchwała PZPN VIII/124 § 35 ust. 8 (bez przypisu w tekście dla gracza)
}
/** B3: polski klub ma mniej niż MIN_POLAKOW Polaków — nabór generowanego zawodnika (rekrut, wychowanek) daje Polaka. */
export const brakujePolakow = (s: StanGry, klubId: string) => klubPolski(s, klubId) && ilePolakow(s, klubId) < MIN_POLAKOW;
/** B3 (MODEL): zapas ponad MIN_POLAKOW, do którego klub AI przy doborze woli Polaka — jak POLAKOW_START w swiat.ts (8 + 2). */
export const ZAPAS_POLAKOW_AI = 2;
/** B3 (MODEL): premia oceny kandydata (punkty OVR) dla Polaka przy doborze AI — duża, gdy klubowi brakuje do MIN_POLAKOW, mała
 *  do zapasu ZAPAS_POLAKOW_AI. Liczba Polaków liczona raz (zwraca funkcję oceny dla wielu kandydatów). */
export const PREMIA_POLAKA_AI = { brak: 15, zapas: 4 };
export function premiaPolakaAI(s: StanGry, klubId: string): (z: Zawodnik) => number {
  if (!klubPolski(s, klubId)) return () => 0;
  const n = ilePolakow(s, klubId);
  const p = n < MIN_POLAKOW ? PREMIA_POLAKA_AI.brak : n < MIN_POLAKOW + ZAPAS_POLAKOW_AI ? PREMIA_POLAKA_AI.zapas : 0;
  return p ? (z) => (maObywatelstwoPolskie(z) ? p : 0) : () => 0;
}

export const FORMACJE: Record<string, Record<Pozycja, number>> = {
  "4-4-2": { BR: 1, OBR: 4, POM: 4, NAP: 2 },
  "4-4-2 diament": { BR: 1, OBR: 4, POM: 4, NAP: 2 },
  "4-4-1-1": { BR: 1, OBR: 4, POM: 4, NAP: 2 },
  "4-3-3": { BR: 1, OBR: 4, POM: 3, NAP: 3 },
  "4-2-3-1": { BR: 1, OBR: 4, POM: 3, NAP: 3 },
  "4-5-1": { BR: 1, OBR: 4, POM: 5, NAP: 1 },
  "4-1-4-1": { BR: 1, OBR: 4, POM: 5, NAP: 1 },
  "4-3-2-1": { BR: 1, OBR: 4, POM: 5, NAP: 1 },
  "3-5-2": { BR: 1, OBR: 3, POM: 5, NAP: 2 },
  "3-4-1-2": { BR: 1, OBR: 3, POM: 5, NAP: 2 },
  "5-3-2": { BR: 1, OBR: 5, POM: 3, NAP: 2 },
  "5-4-1": { BR: 1, OBR: 5, POM: 4, NAP: 1 },
  "5-2-3": { BR: 1, OBR: 5, POM: 2, NAP: 3 },
  "3-4-3": { BR: 1, OBR: 3, POM: 4, NAP: 3 },
};

/** Realne sloty (pozycje szczegółowe) każdej formacji — 11 ról, zgodne z liczbami w FORMACJE. */
export const FORMACJE_SLOTY: Record<string, PozycjaSzczegolowa[]> = {
  "4-4-2": ["BR", "LO", "SO", "SO", "PO", "LP", "SP", "SP", "PP", "NAP", "NAP"],
  "4-4-2 diament": ["BR", "LO", "SO", "SO", "PO", "DP", "SP", "SP", "OP", "NAP", "NAP"],
  "4-4-1-1": ["BR", "LO", "SO", "SO", "PO", "LP", "SP", "SP", "PP", "DN", "NAP"],
  "4-3-3": ["BR", "LO", "SO", "SO", "PO", "DP", "SP", "SP", "LS", "NAP", "PS"],
  "4-2-3-1": ["BR", "LO", "SO", "SO", "PO", "DP", "DP", "OP", "LS", "NAP", "PS"],
  "4-5-1": ["BR", "LO", "SO", "SO", "PO", "LP", "DP", "SP", "PP", "OP", "NAP"],
  "4-1-4-1": ["BR", "LO", "SO", "SO", "PO", "DP", "LP", "SP", "SP", "PP", "NAP"],
  "4-3-2-1": ["BR", "LO", "SO", "SO", "PO", "DP", "SP", "SP", "OP", "OP", "NAP"],
  "3-5-2": ["BR", "SO", "SO", "SO", "LP", "DP", "SP", "OP", "PP", "NAP", "NAP"],
  "3-4-1-2": ["BR", "SO", "SO", "SO", "LP", "SP", "SP", "PP", "OP", "NAP", "NAP"],
  "5-3-2": ["BR", "LO", "SO", "SO", "SO", "PO", "DP", "SP", "OP", "NAP", "NAP"],
  "5-4-1": ["BR", "LWA", "SO", "SO", "SO", "PWA", "LP", "SP", "SP", "PP", "NAP"],
  "5-2-3": ["BR", "LWA", "SO", "SO", "SO", "PWA", "DP", "SP", "LS", "NAP", "PS"],
  "3-4-3": ["BR", "SO", "SO", "SO", "LP", "SP", "SP", "PP", "LS", "NAP", "PS"],
};
// ── sesja 6 (taktykaZespolu, P30): 4-3-1-2, 4-2-2-2, 3-4-2-1, 3-2-4-1 — wpisy niewyliczalne (hasz formacji bazowej AI bez zmian) ──
dodajFormacjeZespolu(FORMACJE, FORMACJE_SLOTY);

/** Przydziela zawodników jedenastki do slotów formacji.
 *  `reczne` = kolejność `sklad` odpowiada dokładnie slotom (ustawienie z edytora boiska) — bez przetasowań.
 *  W innym razie: najlepsze dopasowania najpierw (zawodnik ↔ slot), remisy rozstrzyga siła. */
export function przydzielSloty(s: StanGry, sklad: string[], formacja: string, reczne = false): { slot: PozycjaSzczegolowa; id: string | null; dopas: number }[] {
  const sloty = FORMACJE_SLOTY[formacja] ?? FORMACJE_SLOTY["4-4-2"];
  if (reczne && sklad.length === sloty.length) {
    return sloty.map((slot, i) => { const z = s.zawodnicy[sklad[i]]; return { slot, id: z ? z.id : null, dopas: z ? dopasowanieDoSlotu(z, slot) : 0 }; });
  }
  const dost = sklad.map((id) => s.zawodnicy[id]).filter(Boolean);
  // pary (slot i, zawodnik j) jako indeksy k = i·n + j (kolejność jak lista par slot po slocie); dopasowanie liczone raz
  // na rodzaj slotu, siła raz na zawodnika — to samo sortowanie stabilne co na obiektach par, bez tysięcy alokacji na mecz
  const n = dost.length;
  const e = dost.map(efektywna);
  const D = dopasowaniaSlotow(dost, sloty);
  const wynik: { slot: PozycjaSzczegolowa; id: string | null; dopas: number }[] = sloty.map((slot) => ({ slot, id: null, dopas: 0 }));
  const zachl = new Zachlanny(dost, sloty.length, D, Float64Array.from(e));
  zachl.przebieg(false, (i, j) => { wynik[i] = { slot: sloty[i], id: dost[j].id, dopas: D[i * n + j] }; });
  return wynik;
}
/** Przydział zachłanny par (slot i, zawodnik j) w kolejności: wartość W[i·n + j] malejąco, potem (opcjonalnie) e[j] malejąco,
 *  remis — wcześniejsza para (slot po slocie). Wynik jak stabilne sortowanie listy par i przejście po kolei z pominięciem
 *  zajętych slotów/zawodników — kolejny przydział to zawsze pierwsza wolna para tej kolejności, więc wystarczy ją znaleźć
 *  (11 przeszukań zamiast sortowania setek par przy każdym meczu). Wartość nieskończona/NaN → dawne sortowanie (te same porównania). */
class Zachlanny {
  readonly n: number; readonly grp: Int32Array; readonly zajety: Uint8Array; readonly slotZajety: Uint8Array;
  private kolejnosc: number[] | null = null;
  constructor(readonly zaw: Zawodnik[], readonly nS: number, readonly W: Float64Array, readonly e?: Float64Array) {
    const n = (this.n = zaw.length);
    const pierwszy = new Map<string, number>(); // ten sam zawodnik na liście dwa razy = jedno „użycie” (jak zbiór id)
    this.grp = new Int32Array(n); for (let j = 0; j < n; j++) { const id = zaw[j].id; let g = pierwszy.get(id); if (g == null) pierwszy.set(id, (g = j)); this.grp[j] = g; }
    this.zajety = new Uint8Array(n); this.slotZajety = new Uint8Array(nS);
    let skonczone = true; for (let k = 0; k < W.length && skonczone; k++) skonczone = Number.isFinite(W[k]);
    if (e) for (let j = 0; j < n && skonczone; j++) skonczone = Number.isFinite(e[j]);
    if (!skonczone) { const k0 = Array.from({ length: W.length }, (_, k) => k); this.kolejnosc = e ? k0.sort((a, b) => W[b] - W[a] || e[b % n] - e[a % n]) : k0.sort((a, b) => W[b] - W[a]); }
  }
  zajmij(i: number, j: number) { this.slotZajety[i] = 1; this.zajety[this.grp[j]] = 1; }
  zwolnij(j: number) { this.zajety[this.grp[j]] = 0; }
  wolny(j: number) { return !this.zajety[this.grp[j]]; }
  /** Przydziela pary po kolei (tylkoNieujemne — pomija pary o wartości < 0), aż nie będzie wolnej pary. */
  przebieg(tylkoNieujemne: boolean, wstaw: (i: number, j: number) => void) {
    const { n, nS, W, e, grp, zajety, slotZajety } = this;
    if (this.kolejnosc) {
      for (const k of this.kolejnosc) { const i = (k / n) | 0, j = k - i * n; if (slotZajety[i] || zajety[grp[j]] || (tylkoNieujemne && W[k] < 0)) continue; this.zajmij(i, j); wstaw(i, j); }
      return;
    }
    for (;;) {
      let best = -1, bv = 0, be = 0;
      for (let i = 0; i < nS; i++) {
        if (slotZajety[i]) continue;
        const o = i * n;
        for (let j = 0; j < n; j++) {
          if (zajety[grp[j]]) continue;
          const v = W[o + j];
          if (tylkoNieujemne && v < 0) continue;
          if (best < 0 || v > bv || (e && v === bv && e[j] > be)) { best = o + j; bv = v; if (e) be = e[j]; }
        }
      }
      if (best < 0) return;
      const i = (best / n) | 0, j = best - i * n;
      this.zajmij(i, j); wstaw(i, j);
    }
  }
}
/** Macierz dopasowań D[i·n + j] = dopasowanieDoSlotu(zawodnicy[j], sloty[i]); powtórzony rodzaj slotu (np. dwóch ŚO) liczony raz. */
function dopasowaniaSlotow(zawodnicy: Zawodnik[], sloty: PozycjaSzczegolowa[]): Float64Array {
  const n = zawodnicy.length, D = new Float64Array(sloty.length * n);
  const pierwszy = new Map<PozycjaSzczegolowa, number>();
  sloty.forEach((slot, i) => {
    const p = pierwszy.get(slot);
    if (p != null) { D.copyWithin(i * n, p * n, p * n + n); return; }
    pierwszy.set(slot, i);
    for (let j = 0; j < n; j++) D[i * n + j] = dopasowanieDoSlotu(zawodnicy[j], slot);
  });
  return D;
}
/** Efektywny OVR zawodnika na danej pozycji (do UI): OVR × dopasowanie. */
export function ovrNaPozycji(z: Zawodnik, slot: PozycjaSzczegolowa): number {
  return z.umiej * dopasowanieDoSlotu(z, slot);
}

export const POZYCJE: Pozycja[] = ["BR", "OBR", "POM", "NAP"];

/** Wiek gry w seniorach (PZPN: od 16. roku życia) — wspólny dla obu trybów. */
export const WIEK_GRY_SENIORA = 16;
/** Łatka 1.17 — uchwała PZPN IX/140 § 3 ust. 2: w seniorach od ukończenia 16 lat; od 15 lat za pisemną zgodą rodziców
 *  i z pozytywną opinią lekarza medycyny sportowej; od 14 lat dodatkowo po występie w reprezentacji Polski i z pozytywną
 *  opinią Komisji Technicznej PZPN. Jeden przepis dla menedżera, kariery zawodnika i kadr. */
export function mozeGracWSeniorach(z: Zawodnik): boolean {
  if (z.wiek >= WIEK_GRY_SENIORA) return true;
  const zg = z.zgodaSeniorzy; if (!zg?.rodzice || !zg.lekarz) return false;
  if (z.wiek === 15) return true;
  const kadraPL = (!!z.kadraStat?.kraj?.startsWith("Polska") && z.kadraStat.mecze > 0) || !!z.reprezentant?.startsWith("Polska");
  return z.wiek === 14 && !!zg.komisjaTechniczna && kadraPL;
}
export function dostepny(s: StanGry, z: Zawodnik): boolean {
  if (!mozeGracWSeniorach(z)) return false; // PZPN: udział w rozgrywkach seniorów od 16. roku życia (wyjątki 15 / 14 lat)
  const kar = (z as { karencja?: { sezon: number; do: number } }).karencja;
  if (kar && kar.sezon === s.sezon && s.kolejka < kar.do) return false; // okres karencji po zmianie przynależności amatora w trakcie rundy
  if ((s as unknown as { _pauzaPP?: Record<string, number> })._pauzaPP?.[z.id]) return false; // pauza za kartki w Pucharze Polski (dzień meczu pucharowego)
  return z.kontuzja === 0 && z.zawieszenie === 0 && !s.niedostepni[z.id];
}

export function efektywna(z: Zawodnik): number {
  // umiejętności × kondycja, korekta formy i morale (±~8%).
  const morale = 0.92 + (z.morale ?? 68) / 625;
  return (z.umiej * (0.8 + 0.2 * (z.kondycja / 100)) + z.forma * 0.6) * morale;
}

/** Ocena przydatności zawodnika na mecz (asystent): OVR, forma, morale, a przede wszystkim KONDYCJA —
 *  zmęczony (< 75%) traci, wyczerpany (< 60%) prawie nie wchodzi w grę (ryzyko urazu, spadek w 2. połowie). */
export function ocenaNaMecz(z: Zawodnik): number {
  let e = efektywna(z);
  if (z.kondycja < 75) e *= 1 - (75 - z.kondycja) * 0.012;
  if (z.kondycja < 60) e *= 0.75;
  return e;
}

/** Najlepsza jedenastka dla formacji (asystent). Dobiera zawodników do KONKRETNYCH slotów formacji
 *  (dopasowanie pozycji × forma × kondycja × morale), potem pilnuje przepisów: młodzieżowiec (PZPN) i limit spoza UE.
 *  Zwraca skład w kolejności slotów formacji.
 *  `dodatkowi` = zawodnicy spoza kadry klubu brani pod uwagę (np. powołani do rezerw z pierwszego zespołu). */
export function autoSklad(s: StanGry, klubId: string, formacja: string, dodatkowi?: string[], rodzaj?: RodzajMeczuAI): string[] {
  const sloty = FORMACJE_SLOTY[formacja] ?? FORMACJE_SLOTY["4-4-2"];
  const pula = dodatkowi?.length ? [...new Set([...s.kluby[klubId].zawodnicy, ...dodatkowi])] : s.kluby[klubId].zawodnicy;
  const kadra = bezOdpoczywajacych(s, klubId, pula.map((id) => s.zawodnicy[id]).filter((z) => z && dostepny(s, z)), sloty, rodzaj); // P34: rotacja / ochrona przed pauzą (aiKlubu/rotacja)
  // Wartości liczone raz (stan zawodników nie zmienia się w trakcie doboru): ocena na mecz per zawodnik, dopasowanie per rodzaj
  // slotu, wartość pary W[i·n + j]; młodzieżowiec / spoza UE per zawodnik. Wynik identyczny jak przy liczeniu w pętlach.
  const n = kadra.length;
  const ocena = kadra.map(ocenaNaMecz);
  const D = dopasowaniaSlotow(kadra, sloty);
  // Twarda zasada: bramkarz tylko w bramce, zawodnik z pola nigdy w bramce (wyjątek: brak dostępnych zawodników danego typu).
  const W = new Float64Array(sloty.length * n);
  sloty.forEach((slot, i) => { for (let j = 0; j < n; j++) W[i * n + j] = ((kadra[j].poz === "BR") !== (slot === "BR") ? -1000 : 0) + ocena[j] * D[i * n + j]; });
  // Przydział: najpierw najcenniejsze pary (zawodnik, slot); bramkarza na bramkę i nikogo z pola na bramkę.
  const sklad: (string | null)[] = sloty.map(() => null);
  const skladJ = new Int32Array(sloty.length).fill(-1); // indeks zawodnika w kadrze na slocie
  const zachl = new Zachlanny(kadra, sloty.length, W);
  const wstaw = (i: number, j: number) => { sklad[i] = kadra[j].id; skladJ[i] = j; zachl.zajmij(i, j); };
  zachl.przebieg(true, wstaw);
  zachl.przebieg(false, wstaw); // awaryjnie (brak bramkarza / zawodników z pola)
  // Przepis PZPN: wymagana LICZBA młodzieżowców (U-21) na boisku wg szczebla — wymiana z najmniejszą stratą.
  const pz = s.kluby[klubId].poziom; const wymog = wymogMlodziezowca(pz, s.sciezka, s.ligi[pz - 1]?.nazwa);
  const mlody = kadra.map((z) => liczySieJakoMlodziezowiec(z, pz, s.sciezka));
  const ile = () => { let c = 0; for (let i = 0; i < sloty.length; i++) if (sklad[i] && mlody[skladJ[i]]) c++; return c; };
  const zamien = (i: number, j: number) => { zachl.zwolnij(skladJ[i]); wstaw(i, j); };
  while (ile() < wymog) {
    let best: { i: number; j: number; strata: number } | null = null;
    for (let j = 0; j < n; j++) {
      const z = kadra[j];
      if (!zachl.wolny(j) || !mlody[j]) continue;
      for (let i = 0; i < sloty.length; i++) {
        if (!sklad[i] || (z.poz === "BR") !== (sloty[i] === "BR")) continue; // bramkarz tylko za bramkarza, z pola tylko w polu
        if (mlody[skladJ[i]]) continue;
        const strata = W[i * n + skladJ[i]] - W[i * n + j];
        if (!best || strata < best.strata) best = { i, j, strata };
      }
    }
    if (!best) break;
    zamien(best.i, best.j);
  }
  // Przepis PZPN o cudzoziemcach: nie więcej niż limit zawodników spoza UE na boisku.
  const limit = limitSpozaUE(pz, s.sciezka, s.ligi[pz - 1]?.nazwa);
  const ue = kadra.map(czyUE);
  const liczony = kadra.map((z, j) => !ue[j] && z.kraj !== "Ukraina"); // XI/200: Ukraińcy poza limitem na każdym szczeblu
  const spoza = () => { let c = 0; for (let i = 0; i < sloty.length; i++) if (sklad[i] && liczony[skladJ[i]]) c++; return c; };
  while (spoza() > limit) {
    let best: { i: number; j: number; strata: number } | null = null;
    const bezZapasuMlodych = ile() <= wymog; // skład nie zmienia się w trakcie szukania
    for (let j = 0; j < n; j++) {
      const z = kadra[j];
      if (!zachl.wolny(j) || !ue[j]) continue;
      for (let i = 0; i < sloty.length; i++) {
        if (!sklad[i] || ue[skladJ[i]] || (z.poz === "BR") !== (sloty[i] === "BR")) continue;
        // nie łam przepisu o młodzieżowcu: młodzieżowca spoza UE zastąp tylko młodzieżowcem (gdy bez niego zabraknie wymaganej liczby)
        if (mlody[skladJ[i]] && !mlody[j] && bezZapasuMlodych) continue;
        const strata = W[i * n + skladJ[i]] - W[i * n + j];
        if (!best || strata < best.strata) best = { i, j, strata };
      }
    }
    if (!best) break;
    zamien(best.i, best.j);
  }
  return sklad.filter(Boolean) as string[];
}

/** Skład z planu gracza na mecz: ręcznie ustawiona jedenastka zostaje; niedostępnych (kontuzja, kartki, nieobecność)
 *  zastępuje najlepszy dostępny rezerwowy NA TEJ SAMEJ POZYCJI — bramkarza tylko bramkarz. Plan się nie zmienia. */
export function skladZPlanu(s: StanGry, plan: { formacja: string; sklad: string[]; reczneSloty?: boolean }): { sklad: string[]; zmiany: string[] } {
  const k = s.kluby[s.mojKlub];
  const sloty = FORMACJE_SLOTY[plan.formacja] ?? FORMACJE_SLOTY["4-4-2"];
  const ok = (id: string) => k.zawodnicy.includes(id) && s.zawodnicy[id] && dostepny(s, s.zawodnicy[id]);
  const sklad = plan.sklad.map((id) => (ok(id) ? id : null));
  const uzyci = new Set(sklad.filter(Boolean) as string[]);
  const zmiany: string[] = [];
  sklad.forEach((id, i) => {
    if (id) return;
    const byl = s.zawodnicy[plan.sklad[i]];
    const slot: PozycjaSzczegolowa = plan.reczneSloty ? sloty[i] : (byl?.pozS ?? (byl?.poz === "BR" ? "BR" : "SP"));
    const kandydaci = k.zawodnicy.map((x) => s.zawodnicy[x]).filter((z) => z && !uzyci.has(z.id) && dostepny(s, z));
    const zgodni = kandydaci.filter((z) => (z.poz === "BR") === (slot === "BR"));
    const pula = zgodni.length ? zgodni : kandydaci;
    const best = pula.sort((a, b) => ocenaNaMecz(b) * dopasowanieDoSlotu(b, slot) - ocenaNaMecz(a) * dopasowanieDoSlotu(a, slot))[0];
    if (best) { sklad[i] = best.id; uzyci.add(best.id); if (byl) zmiany.push(`${imieINazwisko(byl)} → ${imieINazwisko(best)}`); }
  });
  return { sklad: sklad.filter(Boolean) as string[], zmiany };
}

/** Raport asystenta: kto wypadł / wszedł względem poprzedniego składu i dlaczego. */
export function raportAsystenta(s: StanGry, przed: string[], po: string[], formacja: string): string[] {
  const out: string[] = [];
  const pS = new Set(przed), nS = new Set(po);
  for (const id of przed) {
    if (nS.has(id)) continue;
    const z = s.zawodnicy[id]; if (!z) continue;
    const pow = !dostepny(s, z) ? (z.kontuzja ? "kontuzja" : z.zawieszenie ? "pauza za kartki" : "niedostępny")
      : z.kondycja < 70 ? `odpoczynek (kondycja ${Math.round(z.kondycja)}%)` : z.forma <= -2 ? `słaba forma (${z.forma.toFixed(1).replace(".", ",")})` : "decyzja taktyczna";
    out.push(`⬇ ${imieINazwisko(z)} — ${pow}`);
  }
  const przydz = przydzielSloty(s, po, formacja, true);
  for (const r of przydz) {
    if (!r.id || pS.has(r.id)) continue;
    const z = s.zawodnicy[r.id];
    const pow = z.forma >= 2 ? `w formie (+${z.forma.toFixed(1).replace(".", ",")})` : jestMlodziezowcem(z) ? "młodzieżowiec (przepis PZPN)" : z.kondycja >= 95 ? "świeży" : "najlepszy wybór na pozycję";
    out.push(`⬆ ${imieINazwisko(z)} (${SKROT_SLOT(r.slot)}) — ${pow}`);
  }
  return out;
}
const SKROT_SLOT = (p: PozycjaSzczegolowa) => ({ SO: "ŚO", SP: "ŚP" } as Record<string, string>)[p] ?? p;

/** Siła ataku i obrony jedenastki. Każdy gra na konkretnym slocie formacji — poza swoją pozycją traci
 *  wg macierzy dopasowania (np. ŚP na LP −18%, ŚP na LO −34%, bramkarz w polu −65%). */
export function silaSkladu(s: StanGry, sklad: string[], formacja: string, reczne = false, /** gotowy przydział slotów (cache meczu na żywo) */ gotowy?: ReturnType<typeof przydzielSloty>) {
  const f = FORMACJE[formacja] ?? FORMACJE["4-4-2"];
  const przydz = gotowy ?? przydzielSloty(s, sklad, formacja, reczne);
  const sloty: Record<Pozycja, number[]> = { BR: [], OBR: [], POM: [], NAP: [] };
  for (const r of przydz) {
    const z = r.id ? s.zawodnicy[r.id] : undefined;
    sloty[KAT_POZ[r.slot]].push(z ? efektywna(z) * r.dopas : 5);
  }
  for (const poz of POZYCJE) while (sloty[poz].length < f[poz]) sloty[poz].push(5);
  const sr = (t: number[]) => t.reduce((a, b) => a + b, 0) / t.length;
  const br = sr(sloty.BR), obr = sr(sloty.OBR), pom = sr(sloty.POM), nap = sr(sloty.NAP);
  // liczba graczy w liniach też ma znaczenie
  const atak = nap * 0.5 + pom * 0.35 + obr * 0.15 + (f.NAP - 2) * 1.2 + (f.POM - 4) * 0.5;
  const obrona = obr * 0.45 + br * 0.3 + pom * 0.25 + (f.OBR - 4) * 1.2 + (f.POM - 4) * 0.4;
  // poziom trudności: dodatek do siły Twojej drużyny
  const moj = sklad.some((id) => s.zawodnicy[id]?.klubId === s.mojKlub);
  const bt = moj ? bonusTrudnosci(s) : 0;
  return { atak: atak + bt, obrona: obrona + bt };
}

const NAST: Record<Nastawienie, { swoje: number; rywala: number }> = {
  autobus: { swoje: 0.62, rywala: 0.6 },   // „zaparkowany autobus" — minimum ataku, mocno domknięta obrona
  obronne: { swoje: 0.82, rywala: 0.8 },
  zrownowazone: { swoje: 1, rywala: 1 },
  ofensywne: { swoje: 1.18, rywala: 1.15 },
};

/** Kalibracja liczby goli per szczebel (realia: Ekstraklasa ~2,8 gola/mecz, I–II liga ~2,8–3,0, III–IV ~3,1–3,3,
 *  okręgówka i klasy A/B/C coraz więcej — słabsze obrony, większe różnice poziomu). Mnożnik oczekiwanych goli obu drużyn
 *  (wyżej w piramidzie większy rozrzut sił w składach → silniejsza wypukłość modelu, stąd mniejszy mnożnik). */
// Wartości per szczebel — engine/kalibracja.ts (KALIBRACJA.goleSzczebla), dostrojone laboratorium silnika.
export function kalibracjaGoli(poziom: number): number { return zSzczebla(KALIBRACJA.goleSzczebla, Math.max(1, Math.min(9, poziom))) * (1 + (Math.min(9, poziom) - 1) * 0.025); }


interface Druzyna {
  klubId: string;
  sklad: string[];
  formacja: string;
  nastawienie: Nastawienie;
}

/** Dostępni rezerwowi klubu (poza wyjściową XI), posortowani od najlepszych. */
function lawka(s: StanGry, klubId: string, sklad: string[]): Zawodnik[] {
  return s.kluby[klubId].zawodnicy
    .filter((id) => !sklad.includes(id))
    .map((id) => s.zawodnicy[id])
    .filter((z) => z && dostepny(s, z))
    .sort((a, b) => efektywna(b) - efektywna(a));
}

/** Dodatki do siły z cech zawodników na boisku (snajper → atak, mur → obrona, szybki → oba). */
function bonusCech(s: StanGry, linia: string[]): { atak: number; obrona: number } {
  let atak = 0, obrona = 0;
  for (const id of linia) {
    const z = s.zawodnicy[id];
    if (!z?.cechy) continue;
    if (z.cechy.includes("snajper") && (z.poz === "NAP" || z.poz === "POM")) atak += 0.6;
    if (z.cechy.includes("mur") && (z.poz === "OBR" || z.poz === "BR")) obrona += 0.6;
    if (z.cechy.includes("szybki")) { atak += 0.15; obrona += 0.1; }
  }
  return { atak, obrona };
}

const liderNaBoisku = (s: StanGry, linia: string[]) => linia.some((id) => s.zawodnicy[id]?.cechy?.includes("lider"));

/** Stały hash tekstu (FNV-1a) — stała tendencja arbitra z jego nazwiska. */
/** Obserwatorzy rozegranych meczów (szybka symulacja i mecz na żywo) — testy spójności statystyk (scripts/statystyki/tester.ts)
 *  oraz minuty zawodników klubów wielozespołowych (engine/rezerwyKlubu/minuty.ts: 450 min w półroczu, zasada 48 h). */
import { sluchaczeMeczu, type ObserwatorMeczu } from "./rezerwyKlubu/sluchacze"; // liść: bez cyklu importów
import { PREMIA_ZA_GOLA } from "./generatorFinansow/stawki"; // łatka 1.6: premia za gola wg szczebla (III liga 500 zł)
import { notujPremie } from "./kontrakty/premieMeczu"; // punkt 41: premie meczu w raporcie (ekran po meczu)
import { bonusOpanowaniaRytualu, mnoznikFauliRywala, mnoznikKartekCharakteru, wplywStylu } from "./tozsamosc/rdzen"; // łatka 2.1.10: charakter (porywczy — dyskusje z sędzią i kartki); 2.1.11: styl gry i rytuał (te same funkcje co mecz na żywo)
export { sluchaczeMeczu, type ObserwatorMeczu };
export const obserwatorzyMeczu: ObserwatorMeczu[] = [];
/** Występ zawodnika w meczu zespołu `klubId`: we własnym zespole → z.mecze; w innym zespole klubu (powołanie I↔II↔III,
 *  PZPN IX/140) → z.meczeRezerwy. Dzięki temu mecze sezonu nie przekraczają meczów własnej drużyny (scripts/statystyki). */
export function zaliczWystep(z: Zawodnik, klubId: string) {
  if (z.klubId && z.klubId !== klubId) z.meczeRezerwy = (z.meczeRezerwy ?? 0) + 1; else { bazaKlubuPrzyWystepie(z, klubId); z.mecze++; } // statystyki klubowe (engine/statyKlubowe.ts)
  z.meczeKariera = (z.meczeKariera ?? 0) + 1;
}
/** Składniki siły drużyny poza siłą składu (silaSkladu): cechy, role i instrukcje (klub gracza), lider, zgranie, „wielkie mecze”,
 *  motywacja z konferencji — jeden zestaw dla meczu symulowanego i na żywo (2.1.19: wcześniej na żywo ich nie było). Bez losowania. */
export function skladnikiSily(s: StanGry, linia: string[], formacja: string, klubId: string, wielkiMecz: boolean) {
  const bc = bonusCech(s, linia);
  const rb0 = klubId === s.mojKlub ? bonusRol(s, linia) : { atak: 0, obrona: 0 }; // role taktyczne (tylko klub gracza)
  const bi = klubId === s.mojKlub ? bonusInstrukcji(s, linia) : { atak: 0, obrona: 0 }; // instrukcje indywidualne
  const rb = { atak: rb0.atak + bi.atak, obrona: rb0.obrona + bi.obrona };
  const lid = liderNaBoisku(s, linia) ? 1.015 : 1; // kapitan/lider — spójność drużyny
  const chem = klubId === s.mojKlub ? chemiaSkladu(s, klubId, linia, formacja) : 1; // zgranie (tylko klub gracza — AI neutralnie)
  // „Zawodnik na wielkie mecze": w derbach/pucharze gracze z cechą bigmecz podkręcają drużynę (~0,4% każdy).
  const big = wielkiMecz ? 1 + linia.reduce((n, id) => { const z = s.zawodnicy[id]; return n + (z?.cechy?.includes("bigmecz") ? 1 : 0) + (z ? (U(z, "wazne") - 50) / 100 : 0); }, 0) * 0.004 : 1; // + ukryte „ważne mecze”
  const mot = klubId === s.mojKlub ? 1 + (s.motywacjaMeczu ?? 0) : 1; // konferencja przedmeczowa: nakręcona / zlekceważona drużyna
  return { bc, rb, lid, chem, big, mot };
}

// Wykonawcy stałych fragmentów: klub gracza — wyznaczeni (jeśli na boisku), inaczej najlepszy wg umiejętności.
const ocSFG = (z: Zawodnik, r: "karne" | "wolne" | "rozne") => wplywStylu(z).sfg + (r === "karne" ? U(z, "karne") * 0.7 + U(z, "opan") * 0.3 + (z.cechy?.includes("egzekutor") ? 6 : 0) : r === "wolne" ? U(z, "wolne") * 0.8 + U(z, "dyst") * 0.2 : U(z, "rozne") * 0.8 + U(z, "dosr") * 0.2); // 2.1.11: specjalista od SFG
function wykSFG(s: StanGry, klubId: string, xi: Zawodnik[], r: "karne" | "wolne" | "rozne"): Zawodnik | undefined {
  const w = klubId === s.mojKlub ? s.wykonawcy?.[r] : undefined;
  const wz = w ? xi.find((z) => z.id === w) : undefined;
  return wz ?? [...xi].filter((z) => z.poz !== "BR").sort((a, b) => ocSFG(b, r) - ocSFG(a, r))[0] ?? xi[0];
}
/** Wykonawcy karnych, wolnych i rożnych drużyny (klub gracza — wyznaczeni, jeśli grają). */
export const wykonawcySFG = (s: StanGry, klubId: string, xi: Zawodnik[]) => ({ karne: wykSFG(s, klubId, xi, "karne"), wolne: wykSFG(s, klubId, xi, "wolne"), rozne: wykSFG(s, klubId, xi, "rozne") });
/** Tydzień treningowy i przygotowanie pod rywala drużyny gracza (generatorTreningu/przygotowanie.ts; typowy tydzień ≈ 1). */
export function treningMeczu(s: StanGry, t: import("./types").Trening | undefined, mojaStrona: "dom" | "gosc" | undefined): { atak: number; obrona: number } {
  const przyg = mojaStrona ? przygotowanieMeczu(s) : undefined;
  return { atak: (t === "atak" ? 1.07 : t === "stale" ? 1.05 : t === "zgranie" ? 1.03 : 1) * (przyg?.atak ?? 1), obrona: (t === "obrona" ? 0.93 : t === "zgranie" ? 0.97 : 1) * (przyg?.obrona ?? 1) };
}
/** Analityk i raport skauta o rywalu (każdy klub, względem standardu szczebla). */
export const anBoostKlubu = (s: StanGry, k: string, r: string) => mnoznikAnalityka(s, k) * bonusRaportuRywala(s, k, r);
/** Passa: zwycięska seria dodaje pewności, seria porażek odbiera (±5% maks.). */
export const seriaKlubu = (s: StanGry, k: string) => 1 + Math.max(-0.05, Math.min(0.05, (s.kluby[k]?.seria ?? 0) * 0.012));
/** Czynniki modelu meczu symulowanego poza siłą składów, taktyką i kontekstem (murawa, trening i przygotowanie gracza, analityk,
 *  sztab, passa, stałe fragmenty, krycie) — te same wzory w meczu na żywo (2.1.19: wcześniej na żywo ich nie było). Bez losowania. */
export function czynnikiModelu(s: StanGry, domId: string, goscId: string, xiD: Zawodnik[], xiG: Zawodnik[], o: { mojaStrona?: "dom" | "gosc"; mojTrening?: import("./types").Trening; glowkiD: number; glowkiG: number }): [number, number] {
  const murH = hakMurawyMeczu(s, domId, goscId);
  const { atak: mojAtak, obrona: mojaObrona } = treningMeczu(s, o.mojTrening, o.mojaStrona);
  const domMoj = o.mojaStrona === "dom", goscMoj = o.mojaStrona === "gosc";
  const uD = udzialyGoli(s, { klubId: domId, xi: xiD }, { klubId: goscId, xi: xiG }, wykonawcySFG(s, domId, xiD), o.glowkiD);
  const uG = udzialyGoli(s, { klubId: goscId, xi: xiG }, { klubId: domId, xi: xiD }, wykonawcySFG(s, goscId, xiG), o.glowkiG);
  const kryj = domMoj ? kryjNajEfekt(s, xiD, xiG) : goscMoj ? kryjNajEfekt(s, xiG, xiD) : { rywalAtak: 1, mojAtak: 1 };
  const kryjD = domMoj ? kryj.mojAtak : goscMoj ? kryj.rywalAtak : 1, kryjG = goscMoj ? kryj.mojAtak : domMoj ? kryj.rywalAtak : 1;
  return [murH.gole * murH.atut * (domMoj ? mojAtak : 1) * (goscMoj ? mojaObrona : 1) * anBoostKlubu(s, domId, goscId) * mnoznikObronySztabu(s, goscId) * seriaKlubu(s, domId) * uD.razem * kryjD,
    murH.gole * (goscMoj ? mojAtak : 1) * (domMoj ? mojaObrona : 1) * anBoostKlubu(s, goscId, domId) * mnoznikObronySztabu(s, domId) * seriaKlubu(s, goscId) * uG.razem * kryjG];
}

/** Gol (i asysta/czyste konto) tylko do tabeli zespołu, w którym zawodnik naprawdę zagrał. */
const wInnymZespole = (z: Zawodnik, klubId: string) => !!z.klubId && z.klubId !== klubId;
function hashTekst(t: string): number { let h = 2166136261; for (const c of t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

export function zagrajMecz(s: StanGry, dom: Druzyna, gosc: Druzyna, zZdarzeniami: boolean, opcje?: { domAtut?: number; derby?: boolean; mojTrening?: import("./types").Trening; mojaStrona?: "dom" | "gosc"; pogoda?: number; puchar?: "woj" | "polski"; /** P20: nazwa rozgrywek/rundy (np. „STS Puchar Polski — 1/16 finału”, „Liga Konferencji UEFA — …”) — gdzie jest VAR */ rozgrywki?: string; /** stan boiska z generatora pogody: mnożnik ryzyka kontuzji */ boisko?: number; /** mecz tła (każda liga): zapisz krótki przebieg (Wynik.zt) */ kompakt?: boolean }): Wynik {
  // Mecz obejrzany na żywo — rozliczamy dokładnie to, co widziałeś (gole, kartki, zmiany, urazy).
  if (zZdarzeniami && !opcje?.puchar && s.meczLive?.koniec && s.meczLive.dom.klubId === dom.klubId && s.meczLive.gosc.klubId === gosc.klubId) {
    const m = s.meczLive; s.meczLive = undefined;
    return meczZeScenariusza(s, m);
  }
  const nd = NAST[dom.nastawienie];
  const ng = NAST[gosc.nastawienie];
  const domAtut = opcje?.domAtut ?? 1.12;
  const emo = opcje?.derby ? 1.7 : 1;
  // Kalibracja (engine/kalibracja.ts): szczebel meczu, „temperatura meczu” (rozrzut kartek między meczami).
  const pozMeczu = s.kluby[dom.klubId].poziom;
  const KK = KALIBRACJA.kartki;
  const temperatura = los(KK.temperaturaMeczu[0], KK.temperaturaMeczu[1]);
  const zolteMn = zSzczebla(KK.zolteSzczebla, pozMeczu) * temperatura, czerwMn = zSzczebla(KK.czerwoneSzczebla, pozMeczu) * temperatura;
  const wielkiMecz = !!opcje?.derby || !!opcje?.puchar; // derby lub puchar — cecha „bigmecz" działa
  // Sędzia + jego TENDENCJA (C2): w meczach gracza obsada jest znana, a surowość pochodzi od KONKRETNEGO arbitra
  // (ten sam sędzia jest konsekwentnie „surowy/kartkowy" albo „pozwala grać"); w meczach tła — losowa. VAR: I–II poziom.
  // P20: VAR wg rozgrywek meczu (jedna tabela z meczem na żywo — przepisyIfab/var.ts; obsada.varMeczu sesji 6 deleguje tutaj)
  const varMecz = varMeczu(s, dom.klubId, gosc.klubId, opcje?.rozgrywki ?? (opcje?.puchar === "polski" ? "STS Puchar Polski" : opcje?.puchar === "woj" ? "Puchar Polski (ZPN)" : undefined));
  const kv = `var|${dom.klubId}|${gosc.klubId}|${s.sezon}|${s.kolejka}`, varAnul: { min: number; klubId: string; zid: string; d: DecyzjaVar }[] = [];
  const pObsady = Math.min(s.kluby[dom.klubId].poziom, s.kluby[gosc.klubId].poziom);
  let sedzia: Wynik["sedzia"] | undefined;
  let sedziaSur: number;
  let sedziaStr: Record<string, number> = {}, sedziaKarne = 1, sedziaFaule = 1, sedziaKorzysc = 1, sedziaTech = false; // profil sędziego: presja (gospodarze/goście), rzuty karne
  // Klasa arbitra per szczebel (C-point): im niżej, tym mniej doświadczony sędzia → większy mecz-do-meczu rozrzut (niekonsekwencja).
  const jitter = pObsady <= 3 ? 0.04 : pObsady <= 5 ? 0.09 : pObsady <= 6 ? 0.13 : 0.18; // B klasa = największa losowość decyzji
  if (zZdarzeniami) {
    // obsada i profil sędziego z generatora (engine/generatorSedziow): deterministyczna obsada (rotacja, odsunięci przez Kolegium),
    // tendencja z DNA arbitra (surowość, konsekwencja, presja, forma) — mnożniki o średniej 1 (kalibracja bez zmian)
    const sd = sedziaDoSymulacji(s, dom.klubId, gosc.klubId, { puchar: opcje?.puchar, derby: opcje?.derby }, jitter, los);
    sedzia = sd.sedzia; sedziaSur = sd.sur; sedziaStr = { [dom.klubId]: sd.dom, [gosc.klubId]: sd.gosc }; sedziaKarne = sd.karne; sedziaFaule = sd.faule; sedziaKorzysc = sd.korzysc; sedziaTech = sd.techniczny;
  } else {
    sedziaSur = los(0.6 - jitter, 1.4 + jitter);
  }
  const sedziaMn = sedziaSur * (varMecz ? 0.92 : 1); // VAR = mniej pomyłkowych czerwonych
  const { atak: mojAtak, obrona: mojaObrona } = treningMeczu(s, opcje?.mojTrening, opcje?.mojaStrona); // engine/mecz.treningMeczu — ten sam wzór na żywo
  const domMoj = opcje?.mojaStrona === "dom", goscMoj = opcje?.mojaStrona === "gosc";
  // Taktyka (instrukcje zespołowe drużyny gracza; AI — neutralnie). Liczona dla wyjściowej XI.
  const xiZ = (sk: string[]) => sk.map((id) => s.zawodnicy[id]).filter(Boolean);
  const efBaza: Record<string, EfektTaktyki> = { [dom.klubId]: efektTaktyki(s, dom.klubId, xiZ(dom.sklad)), [gosc.klubId]: efektTaktyki(s, gosc.klubId, xiZ(gosc.sklad)) };
  const efekt = (k: string): EfektTaktyki => efBaza[k] ?? efBaza[dom.klubId];
  // sesja 6 (taktykaZespolu): plan drużyny — instrukcje, krycie, SFG, zgranie — ten sam dla klubu gracza i AI
  const tzM = taktykaMeczu(s, dom.klubId, gosc.klubId, dom.sklad, gosc.sklad);
  const efZ = (k: string) => (k === dom.klubId ? tzM.eD : tzM.eG);
  const pog = opcje?.pogoda ?? 1;
  // Jakość boiska per szczebel: podgrzewana murawa (ekstraklasa) bezpieczna, „kartoflisko" niższych lig = więcej urazów.
  const domMurawa = s.kluby[dom.klubId].murawa;
  const murH = hakMurawyMeczu(s, dom.klubId, gosc.klubId); // murawa: równość i stan płyty (gole/tempo, urazy), sztuczna u siebie (atut)
  const kontuzjaMn = mnoznikUrazowMeczu(s, dom.klubId, gosc.klubId, pog, opcje?.boisko ?? 1); // 2.1.22: aura × murawa × szczebel × stan boiska — jedna ścieżka urazów z meczem na żywo (urazyMeczu.ts)

  const zdarzenia: Zdarzenie[] = [];
  const goleM = new Map<string, number>();
  const asyM = new Map<string, number>();
  const kartaM = new Map<string, "zolta" | "czerwona">();
  const KARA_CZERWONA = [4000, 2500, 1500, 800, 400, 250, 150, 100, 80];
  const KARA_ZOLTA = [500, 350, 200, 120, 70, 45, 30, 20, 15];
  /** Łatka 1.17: kara za napomnienie — PZPN (szczebel 1–4): taryfa R123 za 3./6./9. żółtą (Ekstraklasa — brak); ZPN — dotychczasowa skala gry. */
  const karaZolta = (pz: number, n: number) => (pz <= 4 ? karaZaNapomnieniePzpn(pz, n) : KARA_ZOLTA[Math.min(8, pz - 1)]);
  let karaMoja = 0;

  // ——— Zdarzenia pozameczowe + ZMIANY per drużyna; zwraca końcowy skład na boisku (po zmianach). ———
  const przygotuj = (d: Druzyna): { linia: string[]; naBoisku: Set<string> } => {
    const poziomD = s.kluby[d.klubId].poziom;
    const linia = [...d.sklad];
    const naBoisku = new Set<string>(linia); // wszyscy, którzy zagrali (XI + wchodzący)
    const fauleRywala = mnoznikFauliRywala(xiZ((d.klubId === dom.klubId ? gosc : dom).sklad)); // 2.1.11: dryblerzy rywala wymuszają faule (i kartki)
    const kontuzjowani: string[] = [];
    const czerwoni: string[] = [];
    // kondycja/mecze + kartki + kontuzje dla wyjściowej XI
    for (const id of d.sklad) {
      const z = s.zawodnicy[id];
      if (!z) continue;
      zaliczWystep(z, d.klubId);
      z.zgranie = Math.min(100, (z.zgranie ?? 80) + 2.5); // chemia rośnie z każdym meczem w drużynie (C3)
      // Cechy behawioralne: nerwowy łapie więcej kartek, profesjonalista mniej.
      const kartkaMn = (z.cechy?.includes("nerwowy") ? 1.55 : 1) * (z.cechy?.includes("profesjonalista") ? 0.8 : 1)
        * mnoznikKartekCharakteru(z) // 2.1.10: charakter (wspólna funkcja z meczem na żywo)
        * wplywStylu(z).kartki * fauleRywala // 2.1.11: styl gry (twardy w odbiorze, box-to-box) i faule wymuszane przez dryblerów rywala
        * (0.75 + U(z, "agr") / 200) * (1.29 - U(z, "temper") / 200) * (1.168 - U(z, "sport") / 333) * efekt(d.klubId).kartki // agresja, temperament, sportowa postawa, taktyka (pressing, krycie)
        * kartkiOdKapitana(s, d.klubId, d.sklad, z.id) * efZ(d.klubId).kartki * (sedziaStr[d.klubId] ?? 1); // presja na sędziego (generatorSedziow); kapitan (rozmówca z sędzią) — sesja 6 P42: każdy klub wg opanowania kapitana; instrukcje (krycie indywidualne)
      if (d.klubId === s.mojKlub && (z.meczeKariera ?? 0) % 100 === 0) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🎖 Jubileusz: ${imieINazwisko(z)} rozegrał ${z.meczeKariera}. mecz w karierze!` });
      { const intens = (d.klubId === s.mojKlub ? efekt(d.klubId).zmeczenie : 1) * efZ(d.klubId).zmeczenie; // pressing/tempo (taktyka), instrukcje sesji 6 — i wytrzymałość zawodnika
        z.kondycja = Math.max(30, z.kondycja - los(12, 22) * mnoznikZmeczenia(s, z, d.klubId, domMurawa, intens)); } // R161: sztuczna murawa bardziej obciąża stawy i mięśnie (2.1.22: zmeczenieMeczu.ts — wspólne z meczem na żywo)
      if (szansa(KK.czerwonaBezposrednia * czerwMn * emo * sedziaMn * kartkaMn)) {
        const razacy = szansa(0.3); // rażący faul / brutalność — sprawą zajmie się komisja
        z.zawieszenie = Math.max(z.zawieszenie, razacy ? losInt(3, 5) : szansa(0.35) ? 1 : 2); // PZPN: bezpośrednia czerwona — 2 mecze (1 za pozbawienie szansy na gola), brutalność min. 3
        kartaM.set(z.id, "czerwona");
        s.kluby[d.klubId].kasa -= KARA_CZERWONA[Math.min(8, poziomD - 1)] * (razacy ? 2 : 1);
        if (d.klubId === s.mojKlub) karaMoja += KARA_CZERWONA[Math.min(8, poziomD - 1)] * (razacy ? 2 : 1);
        zdarzenia.push({ min: losInt(20, 90), klubId: d.klubId, typ: "czerwona", zawodnikId: z.id, opis: `pauza ${z.zawieszenie}` });
        if (d.klubId === s.mojKlub && razacy) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `⚖️ ${organyLigi(s, poziomD).nazwa}: ${imieINazwisko(z)} za rażący faul — ${odm(z.zawieszenie, "mecz", "mecze", "meczów")} dyskwalifikacji i podwyższona kara finansowa.` });
        czerwoni.push(z.id);
      } else if (szansa(KK.zolteBaza * zolteMn * emo * sedziaMn * kartkaMn)) {
        const przedK = z.kartki, przedZ = z.zawieszenie;
        z.kartki++;
        if (kartaM.get(z.id) !== "czerwona") kartaM.set(z.id, "zolta");
        { const kz = karaZolta(poziomD, z.kartki); s.kluby[d.klubId].kasa -= kz; if (d.klubId === s.mojKlub) karaMoja += kz; }
        zdarzenia.push({ min: losInt(1, 90), klubId: d.klubId, typ: "zolta", zawodnikId: z.id, opis: `${z.kartki}. żółta` });
        if (z.kartki % 4 === 0) {
          // Przepisy PZPN: 4. i 8. żółta = 1 mecz; od 12. (każda kolejna wielokrotność 4) = 2 mecze.
          const pauza = z.kartki >= 12 ? 2 : 1;
          z.zawieszenie = Math.max(z.zawieszenie, pauza);
          zdarzenia.push({ min: 90, klubId: d.klubId, typ: "zawieszenie", zawodnikId: z.id, opis: `${z.kartki} żółtych — pauza ${pauza} kol.` });
        }
        // Druga żółta w tym samym meczu = czerwień (pauza 1 mecz) — częściej u surowego arbitra.
        if (szansa(KK.drugaZolta * zSzczebla(KK.czerwoneSzczebla, pozMeczu) * emo * sedziaSur)
          && !(varMecz && losVar(`${kv}|2z|${z.id}`, CZESTOSC_VAR.drugaZoltaAnulowana) && varAnul.push({ min: 40 + (h32Syt(`${kv}|2zm|${z.id}`) % 51), klubId: d.klubId, zid: z.id, d: decyzjaVar({ kategoria: "czerwona", powod: "drugaZolta", zmiana: true, skutek: "druga żółta i czerwona anulowane" }) }))) { // P19: OFR
          // RD PZPN art. 63 § 4: po czerwonej za dwie żółte OBIE żółte wliczają się do rejestru; pauza 1 mecz + ewentualne progi.
          { const pd = poDrugiejZoltej(przedK, przedZ); z.kartki = pd.kartki; z.zawieszenie = pd.zawieszenie; }
          kartaM.set(z.id, "czerwona");
          s.kluby[d.klubId].kasa -= KARA_CZERWONA[Math.min(8, poziomD - 1)];
          if (d.klubId === s.mojKlub) karaMoja += KARA_CZERWONA[Math.min(8, poziomD - 1)];
          zdarzenia.push({ min: losInt(40, 90), klubId: d.klubId, typ: "czerwona", zawodnikId: z.id, opis: "druga żółta — pauza 1 kol." });
          czerwoni.push(z.id);
        }
      }
    }
    if (szansa(szansaUrazuDruzyny(s, d.klubId, kontuzjaMn))) { // P5: sztab medyczny rywali AI (2.1.22: urazyMeczu.ts — wspólne z meczem na żywo)
      // Wybór poszkodowanego ważony PODATNOŚCIĄ na urazy — „szklani" zawodnicy łapią kontuzje częściej.
      const kandydaci = d.sklad.map((id) => s.zawodnicy[id]).filter(Boolean);
      const z = kandydaci.length ? wybierzWazone(kandydaci, (p) => wagaPoszkodowanego(s, p, dom.klubId)) : undefined; // 2.1.22: urazyMeczu.ts (budowa, korki, nawrót, cechy)
      if (z) {
        // uraz w DNIACH (engine/urazy.ts): realny typ i czas przerwy; fizjo i baza skracają, naturalna sprawność pomaga
        // 2.1.20: drobne urazy 1–3 dni i ciężkość wg szczebla (urazyMeczu.ts: urazMeczowy — wspólne z meczem na żywo)
        const ur = urazMeczowy(s, z, d.klubId, domMurawa), ciezka = ur.ciezki;
        nadajUraz(s, z, ur.typ, ur.dni, ciezka);
        z.urazy = (z.urazy ?? 0) + 1; // historia urazów
        const opis = ur.typ;
        zdarzenia.push({ min: losInt(1, 90), klubId: d.klubId, typ: "kontuzja", zawodnikId: z.id, opis: `${opis} — ok. ${ur.dni} dni` });
        if (ur.dni > 3) kontuzjowani.push(z.id); // 2.1.20: drobny uraz (1–3 dni) — dogrywa mecz po opatrzeniu, pauza po meczu
        if (d.klubId === s.mojKlub && ciezka) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🚑 Poważny uraz: ${imieINazwisko(z)} — ${opis}, przerwa ok. ${ur.dni} dni (${ur.dni >= 60 ? `${Math.round(ur.dni / 30)} mies.` : `${Math.round(ur.dni / 7)} tyg.`}): leczenie, potem trening indywidualny i powrót do zajęć z drużyną. Rehabilitacja ${skrocenieKontuzji(s) ? "skrócona dzięki fizjoterapeucie" : "— rozważ zatrudnienie fizjoterapeuty"}.` });
      }
    }
    // ZMIANY wg regulaminu (engine/zmiany.ts): limit i okienka PZPN/ZPN, zmiany powrotne w najniższych klasach,
    // ławka = rezerwowi z protokołu. Typy: za kontuzjowanego (także bramkarza), w przerwie, ze zmęczenia,
    // ochrona przed drugą żółtą, ofensywne gdy drużyna jest słabsza, „na czas” w końcówce; młodzieżowiec za młodzieżowca,
    // limit spoza UE. Brak wolnej zmiany przy urazie = gra w osłabieniu.
    const rz = regulaZmian(s, poziomD, !!opcje?.puchar);
    // sesja 6 (obszar E): klub gracza z AUTO — ta sama ławka i ten sam plan zmian asystenta co w meczu na żywo (4 kariery 1:1)
    // ławka: jedna funkcja z meczem na żywo (lawkaMeczu: rezerwowy bramkarz, ławka asystenta AUTO, młodzieżowcy na miejscach 10–12)
    const planAuto = d.klubId === s.mojKlub && s.taktyka?.auto ? s.taktyka.asystent?.planZmian : undefined; // G6-77: także w karierze zawodnika (klub prowadzi asystent AUTO na s.taktyka — jak widok menedżera)
    const bench = lawkaMeczu(s, d.klubId, d.sklad, d.klubId === s.mojKlub, rz.rezerwowi).map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
    let sloty = rz.limit;
    for (const id of czerwoni) { const i = linia.indexOf(id); if (i >= 0) linia.splice(i, 1); } // gra w osłabieniu
    const okna: number[] = []; // minuty wykorzystanych przerw (bez przerwy między połowami)
    let wIIpol = 0; // zmiany w II połowie (bez przerwy między połowami) — niektóre ZPN je ograniczają
    const termin = (m: number): number | null => {
      if (m === 46 || rz.powrotne) return m;
      if (rz.maxIIpol != null && m > 46 && wIIpol >= rz.maxIIpol) return null;
      const bliskie = okna.find((x) => x >= m && x <= m + 4); if (bliskie != null) return bliskie;
      if (okna.length < rz.okienka) { okna.push(m); return m; }
      const pozn = okna.filter((x) => x >= m).sort((a, b) => a - b)[0]; return pozn ?? (okna.length ? Math.max(...okna) : null); // wszystkie przerwy zajęte — zmiana w ostatniej z nich
    };
    const rywalId = d.klubId === dom.klubId ? gosc.klubId : dom.klubId;
    const slabsi = silaKlubu(s, d.klubId) < silaKlubu(s, rywalId) - 2;
    const nazwaL = s.ligi[poziomD - 1]?.nazwa ?? "";
    const wymM = wymogMlodziezowca(poziomD, s.sciezka, nazwaL);
    const limUE = limitSpozaUE(poziomD, s.sciezka, nazwaL);
    const mlD = (z: Zawodnik) => liczySieJakoMlodziezowiec(z, poziomD, s.sciezka); // lista 2 #15: obywatelstwo / szkolony w PZPN wg szczebla
    const ileMl = () => linia.filter((id) => s.zawodnicy[id] && mlD(s.zawodnicy[id])).length;
    const ileSpoza = () => linia.filter((id) => s.zawodnicy[id] && liczySieDoLimituUE(s.zawodnicy[id], poziomD)).length;
    const wejdzie = (zaId: string, minChc: number, powod: "kontuzja" | "przerwa" | "zmeczenie" | "kartka" | "ofensywa" | "czas" | "plan", kogo?: string): boolean => {
      if (sloty <= 0) return false;
      const out = s.zawodnicy[zaId]; const i = linia.indexOf(zaId); if (!out || i < 0) return false;
      const musiMl = wymM > 0 && mlD(out) && ileMl() <= wymM && !(out.poz === "BR" && powod === "kontuzja"); // VI/78 art. 5 ust. 4 lit. d: kontuzjowanego bramkarza-młodzieżowca może zastąpić bramkarz-niemłodzieżowiec
      const ok = (b: Zawodnik) => (!musiMl || mlD(b)) && (!liczySieDoLimituUE(b, poziomD) || !czyUE(out) || ileSpoza() < limUE);
      let idx = -1;
      if (kogo) { idx = bench.findIndex((b) => b.id === kogo && ok(b)); if (idx < 0) return false; } // zmiana z planu asystenta: wskazany rezerwowy
      else if (out.poz === "BR") idx = bench.findIndex((b) => b.poz === "BR" && ok(b));
      else {
        const chcePoz = powod === "ofensywa" ? ["NAP", "POM"] : powod === "czas" ? ["OBR", "POM"] : [out.poz];
        idx = bench.findIndex((b) => b.poz !== "BR" && chcePoz.includes(b.poz) && ok(b));
        if (idx < 0) idx = bench.findIndex((b) => b.poz !== "BR" && ok(b));
      }
      const min = termin(minChc);
      if (min == null) return false;
      if (idx < 0) {
        if (out.poz === "BR" && powod === "kontuzja") { // brak rezerwowego bramkarza — do bramki staje zawodnik z pola
          zdarzenia.push({ min: minChc, klubId: d.klubId, typ: "zmiana", zawodnikId: zaId, za: zaId, opis: "brak bramkarza na ławce — w bramce stanął zawodnik z pola" });
        }
        return false;
      }
      const zm = bench.splice(idx, 1)[0];
      const debiut = (zm.meczeKariera ?? 0) === 0 && zm.wiek <= 20 && !(zm.kariera ?? []).some((w) => (w.mecze ?? 0) > 0);
      linia[i] = zm.id; naBoisku.add(zm.id); sloty--; if (min > 46) wIIpol++;
      zaliczWystep(zm, d.klubId); zm.zgranie = Math.min(100, (zm.zgranie ?? 70) + 1); zm.kondycja = Math.max(35, zm.kondycja - los(3, 10) * (90 - min) / 45);
      const opisy: Record<string, string> = { plan: "zmiana z planu asystenta", kontuzja: out.poz === "BR" ? "za kontuzjowanego bramkarza" : "za kontuzjowanego", przerwa: "zmiana w przerwie", zmeczenie: "zmiana — zmęczenie", kartka: "zmiana — ochrona przed drugą żółtą", ofensywa: "zmiana ofensywna", czas: "zmiana w końcówce (gra na czas)" };
      zdarzenia.push({ min, klubId: d.klubId, typ: "zmiana", zawodnikId: zm.id, za: zaId, opis: (opisy[powod] ?? "zmiana") + (rz.powrotne ? " (zmiany powrotne)" : "") + (debiut ? " — DEBIUT" : "") });
      if (debiut && d.klubId === s.mojKlub && zZdarzeniami) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🌟 Debiut! ${imieINazwisko(zm)} (${zm.wiek} l.) zagrał pierwszy mecz w seniorskiej piłce — wszedł w ${min}. minucie.` });
      return true;
    };
    // 1) za kontuzjowanych — w minucie urazu (o ile jest wolne okienko); inaczej drużyna kończy w osłabieniu
    for (const id of kontuzjowani) {
      if (!linia.includes(id)) continue;
      const mU = zdarzenia.find((e) => e.typ === "kontuzja" && e.zawodnikId === id)?.min ?? losInt(20, 80);
      if (!wejdzie(id, Math.max(2, mU), "kontuzja")) {
        const i = linia.indexOf(id); if (i >= 0 && sloty <= 0) { linia.splice(i, 1); if (d.klubId === s.mojKlub && zZdarzeniami) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `⚠️ Limit zmian wyczerpany — po urazie drużyna kończyła mecz w dziesiątkę.` }); }
      }
    }
    // 2a) AUTO klubu gracza: najpierw zmiany z planu asystenta (minuta, kto za kogo) — jak zmianyAsystentaLive w meczu na żywo;
    //     potem ten sam ogólny mechanizm co trener AI
    if (planAuto) for (const z of planAuto) if (linia.includes(z.schodzi)) wejdzie(z.schodzi, z.minuta, "plan", z.wchodzi);
    // 2) plan zmian: ile wykorzysta trener (centralne ligi ~3–5, niższe częściej komplet, zmiany powrotne — rotacja)
    {
    const plan = planZmian(rz.limit, rz.powrotne); // P114/P52: ta sama reguła co trener AI na żywo
    const polowi = () => linia.map((id) => s.zawodnicy[id]).filter((z) => z && z.poz !== "BR" && !kontuzjowani.includes(z.id) && (rz.powrotne || d.sklad.includes(z.id))); // wprowadzonego rezerwowego się nie zdejmuje (poza zmianami powrotnymi)
    // w przerwie: niższe ligi częściej (rotacja amatorów), wyżej — za zawodnika z żółtą kartką lub słabego
    const wPrzerwie = poziomD >= 6 ? (szansa(0.55) ? losInt(1, rz.powrotne ? 3 : 2) : 0) : szansa(0.3) ? 1 : 0;
    for (let k = 0; k < wPrzerwie && sloty > 0 && rz.limit - sloty < plan; k++) {
      const kand = polowi().sort((a, b) => (kartaM.get(b.id) === "zolta" ? 5 : 0) - (kartaM.get(a.id) === "zolta" ? 5 : 0) || efektywna(a) - efektywna(b))[0];
      if (kand) wejdzie(kand.id, 46, kartaM.get(kand.id) === "zolta" ? "kartka" : "przerwa");
    }
    // ochrona przed drugą żółtą (obrońcy/pomocnicy z kartką)
    for (const z of polowi().filter((x) => kartaM.get(x.id) === "zolta" && x.poz !== "NAP")) if (sloty > 0 && rz.limit - sloty < plan && szansa(0.45)) wejdzie(z.id, losInt(55, 70), "kartka");
    // ofensywne, gdy drużyna słabsza (goni wynik) — napastnik/pomocnik za obrońcę lub pomocnika
    if (slabsi && sloty > 0 && szansa(0.6)) { const z = polowi().filter((x) => x.poz === "OBR" || x.poz === "POM").sort((a, b) => efektywna(a) - efektywna(b))[0]; if (z) { const pz = charakterTrenera(s, d.klubId).zmianyPrzesun; wejdzie(z.id, losInt(58 + pz, 75 + pz), "ofensywa"); } } // trener z charakterem: jedni reagują wcześnie, inni czekają
    // zmęczenie: najsłabsza kondycja / forma, 60.–85. minuta
    let proby = 0; const p60 = planMinut60(s, d.klubId, d.sklad, opcje?.puchar ? "puchar" : "liga"); // P34: plan minut w tygodniu z dwoma meczami
    while (sloty > 0 && rz.limit - sloty < plan && proby++ < 12) {
      const z = polowi().filter((x) => !naBoisku.has(x.id) || d.sklad.includes(x.id)).sort((a, b) => (a.kondycja + a.forma * 3 - (p60.has(a.id) ? 25 : 0)) - (b.kondycja + b.forma * 3 - (p60.has(b.id) ? 25 : 0)))[0];
      if (!z) break; if (!wejdzie(z.id, p60.has(z.id) ? losInt(58, 68) : losInt(60, 85), "zmeczenie")) continue; // P34: plan ok. 60 minut
    }
    // „zmiana na czas” w doliczonym czasie — silniejsza drużyna broni wyniku
    if (!slabsi && sloty > 0 && szansa(0.35)) { const z = polowi().filter((x) => x.poz === "NAP" || x.poz === "POM")[0]; if (z) wejdzie(z.id, losInt(88, 90), "czas"); }
    }
    // Znajomość ustawienia (C3): klub gracza „oswaja" formację z każdym meczem w niej rozegranym.
    // 2.1.19: zaliczane PO policzeniu siły (znajomoscPo niżej) — bieżący mecz nie może obniżać własnego zgrania (jak na żywo: meczZeScenariusza)
    if (d.klubId === s.mojKlub) znajomoscPo.push(d.formacja);
    return { linia, naBoisku };
  };

  const znajomoscPo: string[] = [];
  const pD = przygotuj(dom);
  const pG = przygotuj(gosc);
  poMeczuTaktyka(s, dom.klubId, gosc.klubId); // sesja 6 P38: zgranie instrukcji obu drużyn
  // #38 Rezerwowy napomniany w trakcie rozgrzewki / na ławce (Przepisy Gry IFAB, Przepis 12.3) — rzadko; kartka liczy się jak każda inna.
  if (zZdarzeniami) for (const [d, p] of [[dom, pD], [gosc, pG]] as const) {
    const kr = kartkaRezerwowego(lawka(s, d.klubId, d.sklad).filter((z) => !p.naBoisku.has(z.id)).slice(0, 9), sedziaSur, emo);
    if (!kr) continue;
    const z = kr.z, poziomD = s.kluby[d.klubId].poziom;
    z.kartki++;
    { const kz = karaZolta(poziomD, z.kartki); s.kluby[d.klubId].kasa -= kz; if (d.klubId === s.mojKlub) karaMoja += kz; }
    zdarzenia.push({ min: kr.min, klubId: d.klubId, typ: "zolta", zawodnikId: z.id, opis: `${z.kartki}. żółta — ${kr.opis}` });
    if (z.kartki % 4 === 0) { const pauza = z.kartki >= 12 ? 2 : 1; z.zawieszenie = Math.max(z.zawieszenie, pauza); zdarzenia.push({ min: 90, klubId: d.klubId, typ: "zawieszenie", zawodnikId: z.id, opis: `${z.kartki} żółtych — pauza ${pauza} kol.` }); }
  }
  karaMoja += karaZaKartkiDruzyny(s, zdarzenia, dom.klubId) + karaZaKartkiDruzyny(s, zdarzenia, gosc.klubId);

  // Zgranie składu (C3, tylko klub gracza): świeży transfer i nieznana formacja osłabiają — engine/mecz.chemiaSkladu (ten sam wzór na żywo).
  // Siła: mieszanka 70% wyjściowej XI + 30% składu po zmianach (świeże nogi i lepsza ławka realnie ważą).
  const sila = (sklad: string[], linia: string[], formacja: string, klubId: string) => {
    const reczne = klubId === s.mojKlub && !!s.taktyka.reczneSloty;
    const xi = silaSkladu(s, sklad, formacja, reczne);
    const fin = silaSkladu(s, linia, formacja, reczne);
    const { bc, rb, lid, chem, big, mot } = skladnikiSily(s, linia, formacja, klubId, wielkiMecz); // engine/mecz.skladnikiSily — te same składniki na żywo
    return { atak: (xi.atak * 0.7 + fin.atak * 0.3 + bc.atak + rb.atak) * lid * chem * big * mot, obrona: (xi.obrona * 0.7 + fin.obrona * 0.3 + bc.obrona + rb.obrona) * lid * chem * big * mot };
  };
  const sd = sila(dom.sklad, pD.linia, dom.formacja, dom.klubId);
  const sg = sila(gosc.sklad, pG.linia, gosc.formacja, gosc.klubId);
  for (const f of znajomoscPo) { const kl = s.kluby[s.mojKlub]; if (kl) { const kz = kluczZnajomosci(s, f); kl.znajomoscFormacji = kl.znajomoscFormacji ?? {}; kl.znajomoscFormacji[kz] = (kl.znajomoscFormacji[kz] ?? 0) + 1; } }

  // Sztab: analityk podnosi skuteczność, trener bramkarzy/analityk zmniejszają straty — każdy klub, względem standardu szczebla.
  // engine/rownowaga: sztab KAŻDEGO klubu względem standardu szczebla (wcześniej tylko gracz — darmowa przewaga bez decyzji).
  const anBoost = (k: string, r: string) => anBoostKlubu(s, k, r);
  const obrSzt = (k: string) => mnoznikObronySztabu(s, k);
  // Passa: zwycięska seria dodaje pewności, seria porażek odbiera (±5% maks.).
  const seriaMod = (k: string) => seriaKlubu(s, k);
  // ——— Oczekiwane gole: siła składów × nastawienie × taktyka (instrukcje, kształt formacji) × stałe fragmenty ———
  const efD = efekt(dom.klubId), efG = efekt(gosc.klubId);
  const kD = starcieKsztaltow(dom.formacja, gosc.formacja), kG = starcieKsztaltow(gosc.formacja, dom.formacja);
  const xiDz = xiZ(pD.linia), xiGz = xiZ(pG.linia);
  const wykD = wykonawcySFG(s, dom.klubId, xiDz), wykG = wykonawcySFG(s, gosc.klubId, xiGz); // engine/mecz.wykonawcySFG — ten sam wybór na żywo
  const sfgD = sfgSilnika(tzM.pD), sfgG = sfgSilnika(tzM.pG); // sesja 6 P32: plan SFG każdej drużyny (gracz: edytor/AUTO, AI: te same reguły)
  const uD = korektaUdzialow(udzialyGoli(s, { klubId: dom.klubId, xi: xiDz }, { klubId: gosc.klubId, xi: xiGz }, wykD, efD.glowki * kD.glowki, { A: sfgD, B: sfgG }), tzM.eD);
  const uG = korektaUdzialow(udzialyGoli(s, { klubId: gosc.klubId, xi: xiGz }, { klubId: dom.klubId, xi: xiDz }, wykG, efG.glowki * kG.glowki, { A: sfgG, B: sfgD }), tzM.eG);
  // Krycie indywidualne najgroźniejszego rywala (drużyna gracza, pełne opcje taktyczne).
  const kryj = domMoj ? kryjNajEfekt(s, xiDz, xiGz) : goscMoj ? kryjNajEfekt(s, xiGz, xiDz) : { rywalAtak: 1, celWaga: 1, mojAtak: 1, cel: undefined };
  const kryjD = domMoj ? kryj.mojAtak : goscMoj ? kryj.rywalAtak : 1, kryjG = goscMoj ? kryj.mojAtak : domMoj ? kryj.rywalAtak : 1;
  // Model wyniku (engine/modelWyniku): xG z malejącymi przychodami z przewagi, atut szczebla, kontekst meczu (dzień konia,
  // motywacja z tabeli, derby, autobus słabszego). W pucharze z różnicą klas — parametry średniego szczebla obu drużyn.
  const pozModelu = opcje?.puchar ? (s.kluby[dom.klubId].poziom + s.kluby[gosc.klubId].poziom) / 2 : pozMeczu;
  const atutSz = atutSzczebla(pozModelu, opcje?.domAtut === 1); // finał na neutralnym — bez atutu
  const ktx = kontekstMeczu(s, dom.klubId, gosc.klubId, { poziom: pozModelu, silaD: sd, silaG: sg, derby: opcje?.derby, puchar: !!opcje?.puchar });
  const lamD = xgSil(sd.atak, sg.obrona, pozModelu) * ktx.mn[0] * domAtut * atutSz * nd.swoje * ng.rywala * pog * murH.gole * murH.atut * (domMoj ? mojAtak : 1) * (goscMoj ? mojaObrona : 1) * anBoost(dom.klubId, gosc.klubId) * obrSzt(gosc.klubId) * seriaMod(dom.klubId)
    * efD.atak * efG.przeciek * kD.atak * kG.przeciek * uD.razem * kryjD * mnoznikiGoli(tzM)[0];
  const lamG = xgSil(sg.atak, sd.obrona, pozModelu) * ktx.mn[1] * 0.92 * ng.swoje * nd.rywala * pog * murH.gole * (goscMoj ? mojAtak : 1) * (domMoj ? mojaObrona : 1) * anBoost(gosc.klubId, dom.klubId) * obrSzt(dom.klubId) * seriaMod(gosc.klubId)
    * efG.atak * efD.przeciek * kG.atak * kD.przeciek * uG.razem * kryjG * mnoznikiGoli(tzM)[1];
  const tempoAll = efD.tempo * efG.tempo;
  // Mecz w dwóch odcinkach: 1–60' i 61–90'. Po godzinie gry: plan na wynik (prowadzimy / przegrywamy) drużyny gracza,
  // a w końcówce liczą się wytrzymałość (zmęczenie) i koncentracja obrońców (błędy w ostatnich minutach).
  // Tempo goli narasta w trakcie meczu (kalibracja: ~13% goli w 1–15', ~22% w 76–90+') — udział odcinka 1–60'.
  // Gole minuta po minucie (modelWyniku.przebiegGoli): Poisson z narastającym tempem i STANEM GRY (prowadzący zwalnia,
  // przegrywający ryzykuje, przegrywający wysoko się poddaje) — ten sam stan gry działa w meczu na żywo (tempoGoli).
  const aiD = !domMoj, aiG = !goscMoj;
  const plany = planyAISym(s, dom, gosc); // P33: plany trenerów AI na wynik (nastawienie, ustawienie, pressing, instrukcje) — jak w meczu na żywo
  const p1 = przebiegGoli(lamD * tempoAll, lamG * tempoAll, 1, 60, 0, 0, { aiD, aiG, gestosc: (t) => tempoWMinucie(t), plany });
  const gd1 = p1.gd, gg1 = p1.gg;
  let mD2 = 1, mG2 = 1, tempo2 = tempoAll;
  // Efekt wyniku (drużyny AI): prowadzący po godzinie gry cofa się, przegrywający idzie do przodu. Drużyna gracza — wg jej planu.
  // (efekt wyniku drużyn AI — w przebiegGoli/stanGry, minuta po minucie)
  if (domMoj || goscMoj) {
    const roz = domMoj ? gd1 - gg1 : gg1 - gd1;
    const plan = planNaWynik(s, roz, 61);
    const stare = domMoj ? dom.nastawienie : gosc.nastawienie;
    let mojMn = 1, ichMn = 1;
    if (plan?.nastawienie && plan.nastawienie !== stare) { mojMn *= NAST_MN[plan.nastawienie].swoje / NAST_MN[stare].swoje; ichMn *= NAST_MN[plan.nastawienie].rywala / NAST_MN[stare].rywala; }
    if (plan?.formacja && FORMACJE[plan.formacja]) { const mf = domMoj ? dom.formacja : gosc.formacja, rf = domMoj ? gosc.formacja : dom.formacja;
      const a0 = starcieKsztaltow(mf, rf), a1 = starcieKsztaltow(plan.formacja, rf); mojMn *= a1.atak / a0.atak; ichMn *= a1.przeciek / a0.przeciek;
      // sesja 6 P37: trener AI rywala odpowiada na nowe ustawienie po kilku minutach (bystrość, kształt — nie tylko wynik)
      const rywalId = domMoj ? gosc.klubId : dom.klubId;
      const kt = kontraSym(s, rywalId, plan.formacja, rf, -roz, true, `${dom.klubId}|${gosc.klubId}|${s.sezon}|${s.kolejka}|sym`);
      mojMn *= kt.mn[0]; ichMn *= kt.mn[1]; }
    if (plan?.tempo) tempo2 *= ({ wolne: 0.93, normalne: 1, szybkie: 1.08 }[plan.tempo]) / ((domMoj ? efD : efG).tempo || 1);
    if (roz > 0 && (plan?.graNaCzas || s.taktyka.graNaCzas)) { tempo2 *= 0.88; mojMn *= 0.92; ichMn *= 0.94; }
    if (domMoj) { mD2 *= mojMn; mG2 *= ichMn; } else { mG2 *= mojMn; mD2 *= ichMn; }
  }
  const sredniaU = (xi: Zawodnik[], k: KluczUm) => xi.length ? xi.reduce((a, z) => a + U(z, k) - z.umiej, 0) / xi.length : 0; // względem poziomu drużyny
  const obrK = (xi: Zawodnik[]) => sredniaU(xi.filter((z) => z.poz === "OBR" || z.poz === "BR" || z.poz === "POM"), "konc");
  const late = (a: Zawodnik[], b: Zawodnik[]) => Math.max(0.88, Math.min(1.15, 1 + (sredniaU(a, "wytrz") - sredniaU(b, "wytrz")) / 300 - obrK(b) / 220));
  mD2 *= reakcjaPoStracieSym(s, dom.klubId, pD.linia, gg1); mG2 *= reakcjaPoStracieSym(s, gosc.klubId, pG.linia, gd1); // sesja 6 P42: kapitan/lider po straconym golu
  const p2 = przebiegGoli(lamD * tempo2 * mD2 * late(xiDz, xiGz), lamG * tempo2 * mG2 * late(xiGz, xiDz), 61, 90, gd1, gg1, { aiD, aiG, gestosc: (t) => tempoWMinucie(t), plany });
  let gd = p2.gd, gg = p2.gg;
  const minutyD = [...p1.minD, ...p2.minD], minutyG = [...p1.minG, ...p2.minG];
  // B2 (2.1.21, Przepis 3 IFAB): mniej niż 7 zawodników na boisku (czerwone kartki, urazy bez wolnej zmiany) — sędzia kończy mecz,
  // walkower 0:3 (wynik korzystniejszy dla rywala zostaje); ta sama reguła co mecz na żywo (meczNaZywo.ts: walkowerSiedmiu)
  const walkower7 = pD.linia.length < 7 ? "dom" : pG.linia.length < 7 ? "gosc" : null;
  if (walkower7 === "dom") { gd = 0; gg = Math.max(3, gg); minutyD.length = 0; } else if (walkower7 === "gosc") { gg = 0; gd = Math.max(3, gd); minutyG.length = 0; }
  // Minuty i rodzaje goli (rzut karny / wolny / rożny / z gry) wg udziałów stałych fragmentów obu drużyn.
  const listaGoli = (minuty: number[], u: typeof uD) => minuty.map((min) => {
    const r = Math.random() * u.razem;
    const typ: "karny" | "wolny" | "rozny" | "zGry" = r < u.karny * sedziaKarne ? "karny" : r < u.karny + u.wolny ? "wolny" : r < u.karny + u.wolny + u.rozny ? "rozny" : "zGry";
    return { min, typ };
  });

  // Strzelcy z zawodników, którzy byli na boisku (XI + wchodzący) — wg umiejętności: wykończenie / gra bez piłki / opanowanie
  // (z gry), strzały z dystansu, gra głową + skoczność (dośrodkowania i rożne); wykonawcy karnych i wolnych; role i instrukcje.
  type GolPlan = { min: number; typ: "karny" | "wolny" | "rozny" | "zGry" };
  const gole = (d: Druzyna, naBoisku: Set<string>, rywalBoisku: Set<string>, lista: GolPlan[]) => {
    const wszyscy = [...naBoisku].map((id) => s.zawodnicy[id]).filter(Boolean);
    let zs = wszyscy;
    // Kto był na boisku w danej minucie: wchodzący od minuty zmiany, zmieniony i wyrzucony (czerwona) — do minuty zejścia.
    const wejscie = (id: string) => zdarzenia.find((e) => e.klubId === d.klubId && e.typ === "zmiana" && e.zawodnikId === id)?.min ?? 0;
    const zejscie = (id: string) => Math.min(...zdarzenia.filter((e) => e.klubId === d.klubId && ((e.typ === "zmiana" && e.za === id) || (e.typ === "czerwona" && e.zawodnikId === id))).map((e) => e.min), 91);
    const naBoiskuW = (min: number) => { const l = wszyscy.filter((z) => wejscie(z.id) <= min && zejscie(z.id) > min); return l.length ? l : wszyscy; };
    if (!zs.length) return; // brak uprawnionych zawodników na boisku (skrajny przypadek) — bez strzelców
    const ef = efekt(d.klubId);
    const kryty = kryj.cel && kryj.cel.klubId === d.klubId ? kryj.cel.id : undefined; // najgroźniejszy kryty indywidualnie
    // Kolejny gol tego samego zawodnika w meczu jest coraz mniej prawdopodobny (rywal podwaja krycie, faulowany, zmęczony):
    // ×0,6 za każdego strzelonego już gola — dublety i hat-tricki zostają, ale „5 goli co mecz” dominatora szczebla już nie
    // (realne rekordy sezonu: Ekstraklasa ~1 gol/mecz, IV–V liga ~1,5, klasa B ~2,5 — scripts/statystyki/tester.ts, S4).
    const mn = (z: Zawodnik, r: "strzaly" | "glowki" | "asysty") => (z.klubId === s.mojKlub ? wagaRoli(s, z, r) : 1) * (r === "strzaly" ? wagaStrzelcaInstr(s, z) : 1) * (z.id === kryty ? kryj.celWaga : 1) * (r !== "asysty" ? wagaKrycia(tzM, d.klubId, z.id, dom.klubId) : 1)
      * (r !== "asysty" ? 0.6 ** (goleM.get(z.id) ?? 0) : 1);
    for (const g of lista) {
      // Gol samobójczy (C1): ~2% bramek — zdobywa je obrońca/bramkarz RYWALA; zaliczone drużynie (gd/gg), bez strzelca z ekipy.
      if (g.typ === "zGry" && szansa(0.028)) {
        const obr = [...rywalBoisku].map((id) => s.zawodnicy[id]).filter((z) => z && (z.poz === "OBR" || z.poz === "BR"));
        const so = obr.length ? wybierzWazone(obr, (z) => (z.poz === "OBR" ? 3 : 1) * (1.4 - U(z, "konc") / 140)) : undefined;
        zdarzenia.push({ min: g.min, klubId: d.klubId, typ: "samoboj", zawodnikId: so?.id ?? "", opis: so ? `gol samobójczy (${imieINazwisko(so)})` : "gol samobójczy" });
        continue;
      }
      const min = g.min;
      zs = naBoiskuW(min); // strzelec, asystent i wykonawca SFG — tylko spośród grających w tej minucie
      const wyk = (r: "karne" | "wolne" | "rozne") => { const w = (d.klubId === dom.klubId ? wykD : wykG)[r]; return (w && zs.includes(w) ? w : wykSFG(s, d.klubId, zs, r)) ?? zs[0]; };
      const karny = g.typ === "karny", wolny = g.typ === "wolny", rozny = g.typ === "rozny";
      // z gry: dośrodkowanie/główka, strzał z dystansu albo akcja w polu karnym
      const rodz = rozny ? "glowa" : karny || wolny ? "sfg" : (() => { const r = Math.random(); const pg = 0.12 * ef.glowki, pd = 0.16 * ef.dystans; return r < pg ? "glowa" : r < pg + pd ? "dystans" : "pole"; })();
      let strzelec: Zawodnik;
      if (karny) strzelec = wyk("karne");
      else if (wolny) strzelec = wyk("wolne");
      else if (rodz === "glowa") strzelec = wybierzWazone(zs, (z) => ({ OBR: rozny ? 3 : 1.2, NAP: rozny ? 3.2 : 4, POM: rozny ? 1 : 1.4, BR: 0 })[z.poz] * Math.max(5, U(z, "glow") * 0.6 + U(z, "skocz") * 0.4) * wagaGlowkiBudowy(z, rozny) * mn(z, "glowki") * wplywStylu(z).glowa); // wzrost: „wieże” i wysocy stoperzy w polu karnym
      else if (rodz === "dystans") strzelec = wybierzWazone(zs, (z) => ({ NAP: 2.2, POM: 3, OBR: 0.7, BR: 0.01 })[z.poz] * Math.max(5, U(z, "dyst")) * mn(z, "strzaly") * wplywStylu(z).dystans);
      else strzelec = wybierzWazone(zs, (z) => ({ NAP: 5, POM: 2.2, OBR: 0.6, BR: 0.02 })[z.poz] * (z.cechy?.includes("snajper") ? 1.6 : 1) * Math.max(5, U(z, "wyk") * 0.55 + U(z, "bezP") * 0.25 + U(z, "opan") * 0.2) * mn(z, "strzaly") * wplywStylu(z).pole); // 2.1.11: styl gry (lis pola karnego, drybler…) — te same wagi co mecz na żywo
      // Asysta z rożnego dla wykonawcy dośrodkowań.
      let asystaZRoznego = false;
      if (rozny) { const as = wyk("rozne"); if (as && as.id !== strzelec.id) { if (!wInnymZespole(as, d.klubId)) as.asysty++; asyM.set(as.id, (asyM.get(as.id) ?? 0) + 1); asystaZRoznego = true; } }
      if (wInnymZespole(strzelec, d.klubId)) strzelec.goleRezerwy = (strzelec.goleRezerwy ?? 0) + 1; else strzelec.gole++;
      strzelec.goleKariera = (strzelec.goleKariera ?? 0) + 1;
      if (d.klubId === s.mojKlub && [25, 50, 100, 150, 200].includes(strzelec.goleKariera)) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `⚽ Rekord: ${imieINazwisko(strzelec)} strzelił ${strzelec.goleKariera}. gola w karierze!` });
      strzelec.forma = Math.min(5, strzelec.forma + 0.6); // gol napędza gorącą passę
      // Premia kontraktowa za gola (zawodowcy, poziom 1–4) — wypłacana z kasy klubu, podnosi morale.
      { const pr = PREMIA_ZA_GOLA[s.kluby[d.klubId].poziom - 1] ?? 0;
        if (pr) { s.kluby[d.klubId].kasa -= pr; notujPremie(s, d.klubId, "golSzczebla", pr, strzelec.id); strzelec.morale = Math.min(100, strzelec.morale + 1); } }
      goleM.set(strzelec.id, (goleM.get(strzelec.id) ?? 0) + 1);
      const ev: Zdarzenie = { min, klubId: d.klubId, typ: "gol", zawodnikId: strzelec.id, opis: karny ? "rzut karny" : wolny ? "rzut wolny" : rozny ? "główką po rzucie rożnym" : rodz === "glowa" ? "główką" : rodz === "dystans" ? "strzał z dystansu" : "" };
      zdarzenia.push(ev);
      let asystaGola: Zawodnik | undefined = rozny ? wyk("rozne") : undefined;
      if (karny) zdarzenia.push({ min, klubId: d.klubId, typ: "karny", zawodnikId: strzelec.id, opis: "wykorzystany" });
      if (!karny && !wolny && !asystaZRoznego && szansa(rodz === "glowa" ? 0.85 : 0.65)) {
        const kandydaci = zs.filter((z) => z.id !== strzelec.id);
        if (kandydaci.length) {
          const a = wybierzWazone(kandydaci, (z) => ({ NAP: 3, POM: 4, OBR: rodz === "glowa" ? 2.2 : 1.2, BR: 0.05 })[z.poz] * mn(z, "asysty") * wplywStylu(z).asysta
            * Math.max(5, rodz === "glowa" ? U(z, "dosr") * 0.8 + U(z, "podK") * 0.2 : U(z, "podK") * 0.25 + U(z, "wizja") * 0.35 + U(z, "kreat") * 0.15 + U(z, "dosr") * 0.25));
          if (!wInnymZespole(a, d.klubId)) a.asysty++; asyM.set(a.id, (asyM.get(a.id) ?? 0) + 1); asystaGola = a;
        }
      }
      // Generator akcji: krótki kod budowy akcji (pełny opis leniwie w relacji) — bez Math.random, przebieg meczu bez zmian.
      if (zZdarzeniami) ev.akcja = kodAkcjiGola(s, { domId: dom.klubId, goscId: gosc.klubId, klubId: d.klubId, min, strzelec, asystent: asystaGola && asystaGola.id !== strzelec.id ? asystaGola : undefined, typ: g.typ, rodz: rodz as "glowa" | "dystans" | "pole" | "sfg", nastawienie: d.nastawienie });
    }
  };
  gole(dom, pD.naBoisku, pG.naBoisku, listaGoli(minutyD, uD));
  gole(gosc, pG.naBoisku, pD.naBoisku, listaGoli(minutyG, uG));

  const czysteKonto = (linia: string[], stracone: number, klubId: string, naBoisku: Set<string>) => {
    if (stracone > 0) return;
    const br = linia.map((id) => s.zawodnicy[id]).find((z) => z && z.poz === "BR" && naBoisku.has(z.id)); // tylko bramkarz, który grał
    if (br && !wInnymZespole(br, klubId)) br.czysteKonta++;
  };
  // bramkarz z wyjściowego składu (gdy dostał czerwoną kartkę, czyste konto i tak należy do bramkarza, który grał)
  czysteKonto([...pD.linia, ...dom.sklad], gg, dom.klubId, pD.naBoisku);
  czysteKonto([...pG.linia, ...gosc.sklad], gd, gosc.klubId, pG.naBoisku);
  // Kluby wielozespołowe: zapamiętaj WSZYSTKICH, którzy zagrali (XI + wchodzący) — rezerwowy wprowadzony w wyższym zespole
  // nie zagra w tej samej kolejce w niższym (zasada 48 h, engine/rezerwy.ts), więc nie dostanie dwóch występów w kolejce.
  for (const [d, p] of [[dom, pD], [gosc, pG]] as const) { const k = s.kluby[d.klubId]; if (k && (k.rezerwaDla || k.rezerwaId)) (s.ostatnieSklady ??= {})[d.klubId] = [...p.naBoisku]; }

  // Ocena meczu 1–10 dla wszystkich, którzy zagrali (XI + wchodzący).
  const ocenDruzyne = (naBoisku: Set<string>, strzelone: number, stracone: number) => {
    const wynik = strzelone > stracone ? 1 : strzelone < stracone ? -1 : 0;
    for (const id of naBoisku) {
      const z = s.zawodnicy[id];
      if (!z) continue;
      let o = 6.0 + (z.umiej - 50) / 100 * 0.8;
      const g = goleM.get(id) ?? 0, a = asyM.get(id) ?? 0;
      o += g * (z.poz === "OBR" || z.poz === "BR" ? 1.8 : z.poz === "POM" ? 1.4 : 1.1);
      o += a * 0.8;
      if (z.poz === "BR" || z.poz === "OBR") {
        if (stracone === 0) o += z.poz === "BR" ? 1.6 : 0.8;
        else o -= Math.min(1.8, stracone * (z.poz === "BR" ? 0.5 : 0.35));
      }
      o += wynik === 1 ? 0.5 : wynik === -1 ? -0.4 : 0;
      o += z.forma * 0.06;
      const k = kartaM.get(id);
      if (k === "czerwona") o -= 2.6; else if (k === "zolta") o -= 0.3;
      o += los(-0.4, 0.4) * (1.3 - U(z, "stal") / 170); // stałość formy: równi gracze mniej „skaczą” z oceną
      z.ocenaMeczu = Math.max(1, Math.min(10, Math.round(o * 10) / 10));
    }
  };
  ocenDruzyne(pD.naBoisku, gd, gg);
  ocenDruzyne(pG.naBoisku, gg, gd);

  // ——— Doliczony czas (Przepis 7.3): z tych samych zdarzeń i tą samą tabelą co mecz na żywo (przepisyIfab/doliczony);
  // wstępny — do minut przepisów i goli „90+N”, ostateczny po dopisaniu zdarzeń przepisów i VAR (niżej). ———
  let doliczony: Wynik["doliczony"];
  const rDol: [number, number] = [0, 0];
  if (zZdarzeniami) {
    rDol[0] = los(0.3, 1.2); rDol[1] = los(0.3, 1.2);
    const sm = minutyZZdarzen(zdarzenia);
    const d1 = ustalDoliczony(sm[0], rDol[0]), d2 = ustalDoliczony(sm[1], rDol[1]);
    doliczony = [d1, d2];
    for (const z of zdarzenia) if (z.typ === "gol" && z.min >= 86 && szansa(0.5)) z.min = 90 + losInt(1, d2); // „90+N"
  }
  // ——— P1–P4 (engine/przepisyIfab): rzut sędziowski, procedura rzutu karnego, rzuty wolne pośrednie, bramka z wrzutu —
  // ten sam model, te same klucze minut i teksty co mecz na żywo (hasz: strumień losowania i wynik meczu bez zmian). ———
  const rozneIfab: [number, number] = [0, 0];
  if (zZdarzeniami && doliczony) {
    const nzS = (id: string) => { const z = s.zawodnicy[id]; return z ? (z.imie ? `${z.imie[0]}. ${z.nazwisko}` : z.nazwisko) : "?"; };
    const nzD = (id: string) => { const z = s.zawodnicy[id]; return z ? formy(z).D : "bramkarza"; };
    const strony = [{ d: dom, p: pD }, { d: gosc, p: pG }];
    const gkDr = (j: number) => [...strony[j].p.naBoisku].find((id) => s.zawodnicy[id]?.poz === "BR");
    const nazwa = (j: number) => dopKlubu(s.kluby[strony[j].d.klubId].nazwa);
    const nowe: Zdarzenie[] = []; const bezZgody: [string, number, number][] = []; // P17: napomnienie za wejście bez zgody (po definicji kartkaProcedury)
    for (const [pol, od, doMin] of [[1, 1, 45 + doliczony[0]], [2, 46, 90 + doliczony[1]]] as const) for (let min = od; min <= doMin; min++) {
      const z = zdarzeniaMinuty(kluczMinuty(dom.klubId, gosc.klubId, s.sezon, s.kolejka, pol, min)); if (!z) continue;
      const jd = z.dla, jr = 1 - z.dla, sprawca = z.kod === "rzutSedziowski" ? jd : jr;
      const pola = strony[sprawca].d.sklad.filter((id) => s.zawodnicy[id] && s.zawodnicy[id].poz !== "BR"); if (!pola.length) continue;
      const zaw = pola[z.wariant % pola.length], gkS = gkDr(sprawca), gkD = gkDr(jd), gkKod = z.kod === "pZwrotna" || z.kod === "pZWrzutu" || z.kod === "pPonowneDotkniecie";
      if (gkKod && !gkS) continue;
      const t = tekstZdarzenia(z, { dla: nazwa(jd), ryw: nazwa(jr), zaw: nzS(zaw), gk: gkS ? nzS(gkS) : "bramkarz", gkDla: gkD ? nzD(gkD) : "bramkarza" });
      nowe.push({ min: pol === 1 ? Math.min(45, min) : min, klubId: strony[jd].d.klubId, typ: "przepis", zawodnikId: z.kod === "rzutSedziowski" || z.kod === "osobaZZewnatrz" ? "" : gkKod ? gkS! : zaw, opis: t.krotki });
      if (rozneZdarzenia(z)) rozneIfab[jd]++;
      if (z.kod === "wejscieBezZgody") bezZgody.push([zaw, sprawca, pol === 1 ? Math.min(45, min) : min]);
    }
    for (const e of zdarzenia) if (e.typ === "kontuzja") { // uraz bez przewinienia → rzut sędziowski (Przepis 8.2)
      const r = rzutSedziowskiPoUrazie(`ifab|uraz|${dom.klubId}|${gosc.klubId}|${s.sezon}|${s.kolejka}|${e.zawodnikId}|${e.min}`); if (!r) continue;
      const ju = e.klubId === dom.klubId ? 0 : 1, jd = r.dlaDruzynyUrazu ? ju : 1 - ju, gk = gkDr(jd);
      const t = tekstRzutuPoUrazie(r, { druzyna: nazwa(jd), gkDla: gk ? nzD(gk) : "bramkarza" });
      nowe.push({ min: e.min, klubId: strony[jd].d.klubId, typ: "przepis", zawodnikId: "", opis: t.krotki });
    }
    // rzut karny (Przepis 14): wykorzystany z planu goli + (warunkowo) niewykorzystany — przebieg z tego samego modelu
    const kartkaProcedury = (id: string, j: number, min: number, powod: string) => {
      const z = s.zawodnicy[id]; if (!z) return; const d = strony[j].d, pz = s.kluby[d.klubId].poziom;
      // 2.1.22 (Przepis 12.3, jak dajKartke na żywo): zawodnik wcześniej wykluczony nie dostaje kartki; druga żółta w meczu = czerwona
      const wczesniej = [...zdarzenia, ...nowe].filter((e) => e.zawodnikId === id && e.min <= min);
      if (wczesniej.some((e) => e.typ === "czerwona")) return;
      const druga = wczesniej.some((e) => e.typ === "zolta");
      z.kartki++; if (kartaM.get(z.id) !== "czerwona") kartaM.set(z.id, druga ? "czerwona" : "zolta");
      { const kz = karaZolta(pz, z.kartki); s.kluby[d.klubId].kasa -= kz; if (d.klubId === s.mojKlub) karaMoja += kz; }
      nowe.push({ min, klubId: d.klubId, typ: "zolta", zawodnikId: z.id, opis: `${z.kartki}. żółta — ${powod}` });
      if (druga) { z.zawieszenie += 1; const kc = KARA_CZERWONA[Math.min(8, pz - 1)]; s.kluby[d.klubId].kasa -= kc; if (d.klubId === s.mojKlub) karaMoja += kc;
        nowe.push({ min, klubId: d.klubId, typ: "czerwona", zawodnikId: z.id, opis: "druga żółta — pauza 1 kol." }); }
      if (z.kartki % 4 === 0) { const pauza = z.kartki >= 12 ? 2 : 1; z.zawieszenie = Math.max(z.zawieszenie, pauza); nowe.push({ min: 90, klubId: d.klubId, typ: "zawieszenie", zawodnikId: z.id, opis: `${z.kartki} żółtych — pauza ${pauza} kol.` }); }
    };
    for (const [id, j, min] of bezZgody) kartkaProcedury(id, j, min, "wejście na boisko bez zgody sędziego"); // P17 (Przepis 3.9 / 12)
    for (const e of zdarzenia.filter((x) => x.typ === "gol" && x.opis === "rzut karny")) {
      const ja = e.klubId === dom.klubId ? 0 : 1, gk = gkDr(1 - ja), pol = e.min <= 45 ? 1 : 2;
      const kl = `ifab|karny|${dom.klubId}|${gosc.klubId}|${s.sezon}|${s.kolejka}|${pol}|${e.min}`;
      const wpis = (gol: boolean, min: number, k: string) => {
        const p = przebiegKarnegoZWynikiem(k, gol, varMecz); if (!karnyZPrzepisem(p)) return;
        const t = tekstyKarnego(p, { strzelec: nzS(e.zawodnikId), bramkarz: gk ? nzS(gk) : "bramkarz", obroncy: nazwa(1 - ja) });
        nowe.push({ min, klubId: e.klubId, typ: "przepis", zawodnikId: e.zawodnikId, opis: t.krotki });
        for (const c of p.kartki) { const kto = c.kto === "strzelec" ? e.zawodnikId : gk; if (kto) kartkaProcedury(kto, c.kto === "strzelec" ? ja : 1 - ja, min, c.powod); }
      };
      wpis(true, e.min, kl);
      const mn = karnyNiewykorzystany(kl); if (mn) wpis(false, mn, `${kl}|n`);
    }
    zdarzenia.push(...nowe);
  }
  // ——— P19 (engine/przepisyIfab/var): protokół VAR — tylko „oczywisty i ewidentny błąd”, 4 kategorie, sprawdzenie / przegląd
  // przy monitorze (OFR) / tylko z wozu; te same częstości co mecz na żywo; czas przeglądów doliczony (Przepis 7.3). Hasz z klucza
  // meczu (wynik i strumień losowania bez zmian; gole anulowane dopisywane obok uznanych w tym samym udziale co na żywo). ———
  if (zZdarzeniami && varMecz && doliczony) {
    const nowe: Zdarzenie[] = [], czas = [0, 0];
    const dodaj = (min: number, klubId: string, zid: string, d: DecyzjaVar) => { nowe.push({ min, klubId, typ: "var", zawodnikId: zid, opis: d.opis }); czas[min <= 45 ? 0 : 1] += d.doliczone; };
    for (const a of varAnul) dodaj(a.min, a.klubId, a.zid, a.d);
    const strzelecAnul = (klubId: string, k: string) => { const xi = [...(klubId === dom.klubId ? pD : pG).naBoisku].filter((id) => s.zawodnicy[id] && s.zawodnicy[id].poz !== "BR"); return xi.length ? xi[h32Syt(k) % xi.length] : ""; };
    // sytuacje sporne bez gwizdka (apel o karnego, ręka) — te same częstości co na żywo (sprawdzenie albo karny odwołany po OFR)
    for (let i = 0; i < 3; i++) for (const [rodz, p] of [["s", CZESTOSC_VAR.sporneSprawdzenie], ["o", CZESTOSC_VAR.sporneOdwolany]] as const) {
      const k = `${kv}|sp|${rodz}|${i}`; if (!losVar(k, p / 3)) continue;
      const j = h32Syt(`${k}|d`) & 1, kl = j ? gosc.klubId : dom.klubId;
      dodaj(3 + (h32Syt(`${k}|m`) % 86), kl, strzelecAnul(kl, `${k}|z`), decyzjaVar({ kategoria: "karny", powod: rodz === "o" ? "karnyOdwolany" : "faulWPolu", zmiana: rodz === "o", skutek: rodz === "o" ? "karny odwołany" : undefined }));
    }
    for (const e of zdarzenia) {
      const k = `${kv}|${e.typ}|${e.min}|${e.zawodnikId}`;
      if (e.typ === "gol") {
        const zAkcji = !/^rzut karny|^rzut wolny|rzucie rożnym/.test(e.opis); // jak na żywo: sprawdzenie i anulowanie przy golach z akcji
        if (zAkcji && losVar(`${k}|s`, CZESTOSC_VAR.golSprawdzony)) dodaj(e.min, e.klubId, e.zawodnikId, decyzjaVar({ kategoria: "gol", powod: powodNieuznania(`${k}|s`), zmiana: false }));
        if (zAkcji && losVar(`${k}|a`, ANULOWANE_NA_GOL)) dodaj(3 + (h32Syt(`${k}|am`) % 86), e.klubId, strzelecAnul(e.klubId, `${k}|az`), decyzjaVar({ kategoria: "gol", powod: powodNieuznania(`${k}|a`), zmiana: true }));
        if (e.opis === "rzut karny") { // karne: wykorzystany + niewykorzystany z modelu P1–P4 (te same klucze)
          const kl = `ifab|karny|${dom.klubId}|${gosc.klubId}|${s.sezon}|${s.kolejka}|${e.min <= 45 ? 1 : 2}|${e.min}`, mn = karnyNiewykorzystany(kl);
          for (const [mk, kk] of [[e.min, k], ...(mn ? [[mn, `${k}|n`]] as const : [])] as const)
            if (losVar(`${kk}|k`, CZESTOSC_VAR.karnyZVar)) dodaj(mk, e.klubId, "", decyzjaVar({ kategoria: "karny", powod: powodKarnego(h32Syt(`${kk}|kr`) % 1000 < 190 ? "reka" : "faul"), zmiana: true, skutek: "rzut karny podyktowany" }));
        }
      } else if (e.typ === "zolta" && losVar(`${k}|t`, CZESTOSC_VAR.tozsamosc)) dodaj(e.min, e.klubId, e.zawodnikId, decyzjaVar({ kategoria: "tozsamosc", powod: "tozsamosc", zmiana: true }));
      else if (e.typ === "czerwona" && !/^druga żółta/.test(e.opis) && losVar(`${k}|c`, CZESTOSC_VAR.czerwonaPoOfr)) dodaj(e.min, e.klubId, e.zawodnikId, decyzjaVar({ kategoria: "czerwona", powod: powodCzerwonejVar(k), zmiana: true, skutek: "czerwona kartka po przeglądzie" }));
    }
    zdarzenia.push(...nowe);
  }

  zdarzenia.sort((a, b) => a.min - b.min);
  // Statystyki meczu (posiadanie/strzały/celne/rożne) — pokazywane w relacji meczów gracza.
  let staty: Wynik["staty"];
  if (zZdarzeniami) {
    const sumD = sd.atak + sd.obrona, sumG = sg.atak + sg.obrona;
    const posD = Math.max(28, Math.min(72, Math.round(50 + (sumD - sumG) * 1.1 + efD.posiadanie - efG.posiadanie + kD.posiadanie))); // + taktyka (krótkie podania, pressing) i przewaga w środku pola
    const strz = (lam: number, g: number) => Math.max(g, Math.round(lam * 4 + los(-1, 2)));
    const celne = (lam: number, g: number) => Math.max(g, Math.round(g + lam * 1.4));
    const roz = (lam: number) => Math.max(0, Math.round(lam * 2.3 + los(-1, 2)));
    const strzD = strz(lamD, gd), strzG = strz(lamG, gg);
    const celD = celne(lamD, gd), celG = celne(lamG, gg);
    // xG ~ oczekiwane gole (z modelu lambda, skala zbliżona do realnych wartości); faule/spalone/słupki/obrony wyliczane spójnie.
    const xgv = (lam: number) => Math.round(lam * 10) / 10;
    const faulM = () => Math.max(4, Math.round((10 + los(-4, 6)) * sedziaFaule)); // P21: próg fauli sędziego (ten sam profil co na żywo)
    const spalM = (lam: number) => Math.max(0, Math.round(lam * 0.9 + los(-1, 2)));
    const slupkiM = (strzaly: number) => szansa(Math.min(0.6, strzaly * 0.04)) ? 1 : 0;
    staty = {
      pos: [posD, 100 - posD], strz: [strzD, strzG], celne: [celD, celG], rozne: [roz(lamD), roz(lamG)],
      xg: [xgv(lamD), xgv(lamG)], faule: [faulM(), faulM()], spalone: [spalM(lamD) + Math.round(efG.spaloneRywala), spalM(lamG) + Math.round(efD.spaloneRywala)],
      slupki: [slupkiM(strzD), slupkiM(strzG)],
      obronione: [Math.max(0, celG - gg), Math.max(0, celD - gd)], // obrony bramkarza = celne rywala minus gole rywala
    };
  }
  if (staty) { staty.rozne[0] += rozneIfab[0]; staty.rozne[1] += rozneIfab[1]; } // P4: rzut rożny po wrzucie / rzucie od bramki do własnej siatki
  // ——— P8 + P13–P14 (engine/przepisyIfab/sytuacje): powody kartek (Przepis 12) i przepisy 2026/27 po prawdziwych sytuacjach meczu
  // (faule, wrzuty, strzały niecelne → rzut od bramki, obrony bramkarza) — ten sam model i te same częstości co mecz na żywo. ———
  if (zZdarzeniami && doliczony && staty) {
    const ids = [dom.klubId, gosc.klubId], kl0 = `${dom.klubId}|${gosc.klubId}|${s.sezon}|${s.kolejka}`;
    const golePrzed = (j: number, min: number) => zdarzenia.filter((e) => (e.typ === "gol" || e.typ === "samoboj") && e.klubId === ids[j] && e.min < min).length;
    const prowadzi = (j: number, min: number) => golePrzed(j, min) > golePrzed(1 - j, min);
    const nazwaD = (j: number) => dopKlubu(s.kluby[ids[j]].nazwa);
    const fauleZKartka: [number, number] = [0, 0]; const nowe: Zdarzenie[] = [];
    for (const e of zdarzenia) {
      const j = e.klubId === dom.klubId ? 0 : 1;
      if (e.typ === "zolta" && /^\d+\. żółta$/.test(e.opis)) {
        const pk = powodZoltej(`ifab|kartka|${kl0}|${e.min <= 45 ? 1 : 2}|${e.min}|${e.zawodnikId}`, { prowadziKoncowka: prowadzi(j, e.min) && e.min >= 70 });
        e.opis += ` — ${pk.tekst}`; if (pk.faul) fauleZKartka[j]++;
        if (pk.faul && kartkaPoKorzysci(`ifab|kor|${kl0}|${e.min}|${e.zawodnikId}`, sedziaKorzysc)) nowe.push({ min: e.min, klubId: ids[1 - j], typ: "przepis", zawodnikId: e.zawodnikId, opis: tekstKartkiPoKorzysci(nazwaD(1 - j)) }); // P6
      } else if (e.typ === "czerwona") {
        const mt = e.opis.match(/^pauza (\d+)$/); if (!mt) continue;
        const pc = powodCzerwonej(`ifab|kartka|${kl0}|${e.min <= 45 ? 1 : 2}|${e.min}|${e.zawodnikId}`, (+mt[1] >= 3 ? 3 : +mt[1] === 1 ? 1 : 2) as 1 | 2 | 3);
        e.opis += ` — ${pc.tekst}`; if (pc.faul) fauleZKartka[j]++;
      }
    }
    // P8: zdjęcie koszulki przy celebracji gola — napomnienie strzelca (ten sam klucz i model co mecz na żywo)
    for (const e of zdarzenia.filter((x) => x.typ === "gol")) {
      if (!zdjecieKoszulki(`ifab|kosz|${dom.klubId}|${gosc.klubId}|${s.sezon}|${s.kolejka}|${e.zawodnikId}|${e.min}`)) continue;
      const z = s.zawodnicy[e.zawodnikId]; if (!z) continue; const pz = s.kluby[e.klubId].poziom;
      z.kartki++; if (kartaM.get(z.id) !== "czerwona") kartaM.set(z.id, "zolta");
      { const kz = karaZolta(pz, z.kartki); s.kluby[e.klubId].kasa -= kz; if (e.klubId === s.mojKlub) karaMoja += kz; }
      nowe.push({ min: e.min, klubId: e.klubId, typ: "zolta", zawodnikId: z.id, opis: `${z.kartki}. żółta — ${POWOD_KOSZULKA}` });
      if (z.kartki % 4 === 0) { const pauza = z.kartki >= 12 ? 2 : 1; z.zawieszenie = Math.max(z.zawieszenie, pauza); nowe.push({ min: 90, klubId: e.klubId, typ: "zawieszenie", zawodnikId: z.id, opis: `${z.kartki} żółtych — pauza ${pauza} kol.` }); }
    }
    // Law 5.3: opieka po faulu (faule z kartką — wyjątek; pozostałe faule ze statystyk meczu)
    for (const j of [0, 1]) {
      const rywXI = (j ? dom : gosc).sklad, kartkowe = zdarzenia.filter((e) => e.klubId === ids[j] && (e.typ === "zolta" || e.typ === "czerwona") && czyFaulKartki(e.opis));
      const sytu: { min: number; kartka: boolean }[] = [...kartkowe.map((e) => ({ min: e.min, kartka: true })), ...Array.from({ length: Math.max(0, staty.faule![j] - fauleZKartka[j]) }, (_, i) => ({ min: minutaSytuacji(`ifab|f|${kl0}|${j}|${i}`, doliczony!), kartka: false }))];
      sytu.forEach((f, i) => {
        const k = `ifab|l53s|${kl0}|${j}|${i}`, id = rywXI[h32Syt(`${k}|z`) % rywXI.length]; if (!id) return;
        const o = opiekaPoFaulu(k, "sym", { kartka: f.kartka, bramkarz: s.zawodnicy[id]?.poz === "BR" }); if (!o) return;
        nowe.push({ min: f.min, klubId: ids[1 - j], typ: "przepis", zawodnikId: id, opis: tekstOpieki(o.schodzi) });
      });
    }
    // Law 15.2 / 16.2: wrzuty (z hasza minuty) i rzuty od bramki (strzały niecelne rywala); Law 12: bramkarz z piłką po obronie
    for (const [pol, od, doMin] of [[1, 1, 45 + doliczony[0]], [2, 46, 90 + doliczony[1]]] as const) for (let min = od; min <= doMin; min++) {
      const k = `ifab|wrz|${kl0}|${pol}|${min}`; if (!wrzutWMinucie(k)) continue;
      const j = h32Syt(`${k}|s`) & 1, mz = pol === 1 ? Math.min(45, min) : min;
      if (odliczanie5s(`${k}|5`, "sym", "wrzut", { prowadzi: prowadzi(j, mz), min: mz })) nowe.push({ min: mz, klubId: ids[1 - j], typ: "przepis", zawodnikId: "", opis: tekstOdliczania("wrzut", nazwaD(1 - j)) });
    }
    for (const j of [0, 1]) {
      const niecelne = Math.max(0, staty.strz[1 - j] - staty.celne[1 - j]); // rzut od bramki dla j po strzale obok rywala
      for (let i = 0; i < niecelne; i++) { const k = `ifab|rob|${kl0}|${j}|${i}`, mz = minutaSytuacji(k, doliczony!);
        if (odliczanie5s(k, "sym", "odBramki", { prowadzi: prowadzi(j, mz), min: mz })) { staty.rozne[1 - j]++; nowe.push({ min: mz, klubId: ids[1 - j], typ: "przepis", zawodnikId: "", opis: tekstOdliczania("rzutOdBramki", nazwaD(1 - j)) }); } }
      const gk = [...(j ? pG : pD).naBoisku].find((id) => s.zawodnicy[id]?.poz === "BR"); if (!gk) continue;
      for (let i = 0; i < (staty.obronione?.[j] ?? 0); i++) { const k = `ifab|8s|${kl0}|${j}|${i}`, mz = minutaSytuacji(k, doliczony!);
        if (bramkarz8s(k, "sym", { prowadzi: prowadzi(j, mz), decyzje: U(s.zawodnicy[gk], "dec") })) { staty.rozne[1 - j]++; nowe.push({ min: mz, klubId: ids[1 - j], typ: "przepis", zawodnikId: gk, opis: tekst8s(nazwaD(1 - j)) }); } }
    }
    zdarzenia.push(...nowe); zdarzenia.sort((a, b) => a.min - b.min);
  }
  // Przepis 8.1: losowanie stron przez kapitanów — to samo losowanie (hasz meczu, strumień RNG bez zmian) i ten sam wpis co na żywo
  if (zZdarzeniami) try {
    const lw = losowanieKapitanow(s, dom.klubId, gosc.klubId, dom.sklad.filter((id) => s.zawodnicy[id]), gosc.sklad.filter((id) => s.zawodnicy[id]),
      { poziom: Math.min(s.kluby[dom.klubId].poziom, s.kluby[gosc.klubId].poziom), ...warunkiLosowania(s, dom.klubId) });
    zdarzenia.unshift({ min: 0, typ: "przepis", ...wpisLosowania(s, dom.klubId, gosc.klubId, lw) });
  } catch { /* kapitanowie — dodatek do raportu */ }
  // Obsada sędziowska (sedzia) policzona na początku meczu — patrz C2 wyżej.
  if (obserwatorzyMeczu.length || sluchaczeMeczu.length) for (const f of [...obserwatorzyMeczu, ...sluchaczeMeczu]) f({ dom: dom.klubId, gosc: gosc.klubId, gd, gg, zdarzenia, naBoisku: { [dom.klubId]: pD.naBoisku, [gosc.klubId]: pG.naBoisku }, s, puchar: !!opcje?.puchar });
  statystykiSzybkiegoMeczu(s, { dom, gosc, gd, gg, zdarzenia, liniaD: pD.linia, liniaG: pG.linia, naBoiskuD: pD.naBoisku, naBoiskuG: pG.naBoisku, asysty: asyM, puchar: opcje?.puchar, xg: [lamD, lamG] }); // statystyki ligowe: minuty, oceny, kartki wg rozgrywek (engine/statystykiLigowe)
  const org2120 = organizatorMeczu(opcje?.rozgrywki, pozMeczu);
  if (zZdarzeniami && doliczony) { zdarzenia.push({ min: 0, klubId: dom.klubId, typ: "przepis", zawodnikId: "", opis: kontrolaBoiska(s, dom.klubId, gosc.klubId) }); zdarzenia.sort((a, b) => a.min - b.min); } // P16 (Przepis 1)
  if (zZdarzeniami && doliczony) { // P7: kartki dla osób funkcyjnych — ten sam generator strefy i klucz co mecz na żywo (realizmMeczu/lawkaLive)
    const ids2: [string, string] = [dom.klubId, gosc.klubId];
    const emo = (j: 0 | 1, mn: number) => { let a = 0, b = 0; for (const e of zdarzenia) { if (e.min >= mn) break; if (e.typ === "gol" || e.typ === "samoboj") { if (e.klubId === ids2[j]) a++; else b++; } }
      const czw = zdarzenia.some((e) => e.typ === "czerwona" && e.klubId === ids2[j] && e.min <= mn && mn - e.min <= 3), sp = zdarzenia.some((e) => e.typ === "var" && e.min <= mn && mn - e.min <= 3);
      const roz = a - b; return Math.min(1, 0.35 + (roz < 0 && roz >= -1 ? 0.25 : 0) + (czw ? 0.3 : 0) + (opcje?.derby ? 0.15 : 0) + (sp ? 0.3 : 0) + (mn >= 75 ? 0.1 : 0)); };
    for (const k of kartkiSztabuSym(`${s.sezon}:${s.kolejka}:${dom.klubId}:${gosc.klubId}`, ids2, emo))
      zdarzenia.push({ min: k.min, klubId: ids2[k.j], typ: "przepis", zawodnikId: "", opis: krotkiKartkiSztabu(k.typ, k.kto, dopKlubu(s.kluby[ids2[k.j]].nazwa), k.powod) });
    zdarzenia.sort((a, b) => a.min - b.min);
  }
  if (zZdarzeniami && doliczony) { const og = ocenaGlowySym(`${s.sezon}:${s.kolejka}:${dom.klubId}:${gosc.klubId}`); // P15: protokół urazów głowy (wpis + czas)
    if (og) { const nb = [...(og.j === 0 ? pD : pG).naBoisku].filter((x) => s.zawodnicy[x]?.poz !== "BR"); const id = nb.length ? nb[h32mecz(`${dom.klubId}|${gosc.klubId}|${og.min}`) % nb.length] : "";
      const kid = og.j === 0 ? dom.klubId : gosc.klubId;
      zdarzenia.push({ min: og.min, klubId: kid, typ: "przepis", zawodnikId: id, opis: tekstOcenyGlowy(og.wraca, pozMeczu) });
      const zg = s.zawodnicy[id]; // 2.1.22 P15: podejrzenie wstrząśnienia → uraz z protokołem powrotu (ten sam typ i zakres dni co na żywo)
      if (zg && !og.wraca && !zdarzenia.some((e) => e.typ === "kontuzja" && e.zawodnikId === id)) { nadajUraz(s, zg, "wstrząśnienie mózgu", og.dni); zg.urazy = (zg.urazy ?? 0) + 1;
        zdarzenia.push({ min: og.min, klubId: kid, typ: "kontuzja", zawodnikId: id, opis: `wstrząśnienie mózgu — ok. ${og.dni} dni` }); }
      zdarzenia.sort((a, b) => a.min - b.min); } }
  if (zZdarzeniami && doliczony) { const ch = chlodzenieMeczu(s, dom.klubId, org2120); // P12: przerwy na schłodzenie — ten sam warunek i czas co na żywo
    if (ch) { for (const mn of ch.minuty) zdarzenia.push({ min: mn, klubId: dom.klubId, typ: "przepis", zawodnikId: "", opis: tekstChlodzenia(ch.czasMin) }); zdarzenia.sort((a, b) => a.min - b.min); } }
  if (zZdarzeniami && doliczony) { // ostateczny doliczony: wszystkie zdarzenia (także przepisy 2026/27 i protokół VAR) — jak dolicz() na żywo
    const varCzas = (e: Zdarzenie) => /: sprawdzenie/.test(e.opis) ? CZAS_VAR.sprawdzenie : /\(OFR\)/.test(e.opis) ? CZAS_VAR.OFR : /^VAR · /.test(e.opis) ? CZAS_VAR.tylkoVAR : 0;
    const sm = minutyZZdarzen(zdarzenia, varCzas); doliczony = [Math.max(doliczony[0], ustalDoliczony(sm[0], rDol[0])), Math.max(doliczony[1], ustalDoliczony(sm[1], rDol[1]))];
    const tech = sedziaTech || org2120 === "UEFA"; // P11: ogłoszenie doliczonego — sędzia techniczny wg obsady
    for (const pol of [1, 2] as const) zdarzenia.push({ min: pol === 1 ? 45 : 90, klubId: dom.klubId, typ: "przepis", zawodnikId: "", opis: tekstDoliczonego(doliczony[pol - 1], pol, tech).krotki });
    zdarzenia.sort((a, b) => a.min - b.min);
  }
  if (zZdarzeniami) for (const e of zdarzenia) if (!e.pol) { e.pol = e.min <= 45 ? 1 : 2; if (e.min > 90) e.dol = e.min - 90; } // 2.1.19: połowa zdarzeń (czasZdarzen)
  if (zZdarzeniami && sedzia) { try { const dl = delegatDoProtokolu(s, dom.klubId, gosc.klubId); if (dl) sedzia = { ...sedzia, delegat: dl }; } catch { /* dodatek */ } } // 2.1.19: delegat meczowy w protokole
  return { dom: dom.klubId, gosc: gosc.klubId, gd, gg, zdarzenia: zZdarzeniami ? zdarzenia : undefined, kara: karaMoja || undefined, staty, sedzia, doliczony, ...(walkower7 && dom.klubId !== s.mojKlub && gosc.klubId !== s.mojKlub ? { walkower: true } : {}), /* 2.3.0: mecz innych klubów skończony przez brak 7 zawodników = walkower także w zapisie (relacja 0:1 przy wyniku 0:3) */ ...(!zZdarzeniami && opcje?.kompakt ? { zt: kompaktZdarzen(zdarzenia, dom.klubId) } : {}) };
}

/** Łatka 1.17: kara zespołowa za 5+ kartek drużyny w meczu (RESA / R123 2026/27 — generatorDyscypliny/przepisy). */
/** Zgranie składu z ustawieniem (C3): średnie zgranie zawodników i znajomość formacji WŁASNEGO klubu (< 8 meczów = minus).
 *  Jeden wzór dla meczu symulowanego i na żywo (2.1.19: wcześniej znajomość brana zawsze z klubu gracza). */
export function chemiaSkladu(s: StanGry, klubId: string, linia: string[], formacja: string): number {
  const zs = linia.map((id) => s.zawodnicy[id]).filter(Boolean);
  if (!zs.length) return 1;
  const mean = zs.reduce((a, z) => a + (z.zgranie ?? 80), 0) / zs.length; // 30 (nowy) … 100 (zgrany); brak = 80
  const fam = s.kluby[klubId]?.znajomoscFormacji?.[kluczZnajomosci(s, formacja)] ?? 12; // ile meczów (i treningów zgrania) w tej formacji
  const famPen = fam >= 8 ? 0 : (8 - fam) * 0.004;                         // nieznane ustawienie: drobny minus
  return Math.max(0.93, Math.min(1.015, 1 + (mean - 80) * 0.0006 - famPen));
}

function karaZaKartkiDruzyny(s: StanGry, zdarzenia: Zdarzenie[], klubId: string): number {
  const k = s.kluby[klubId]; if (!k) return 0;
  const kw = karaZespolowaZaKartki(k.poziom, zdarzenia.filter((e) => e.klubId === klubId && (e.typ === "zolta" || e.typ === "czerwona")).length);
  if (kw) k.kasa -= kw;
  return klubId === s.mojKlub ? kw : 0;
}

/** Rozliczenie meczu rozegranego na żywo (scenariusz z meczNaZywo) — te same skutki, co zwykła symulacja. */
/** Połowa i minuta doliczona z zapisu meczu na żywo do zdarzenia protokołu (engine/czasZdarzen). */
const czasZ = (x: { pol?: 1 | 2 | 3 | 4; dol?: number }) => (x.pol ? { pol: x.pol, ...(x.dol ? { dol: x.dol } : {}) } : {});
export function meczZeScenariusza(s: StanGry, m: import("./meczNaZywo").MeczLive): Wynik {
  const zdarzenia: Zdarzenie[] = [];
  const KARA_CZERWONA = [4000, 2500, 1500, 800, 400, 250, 150, 100, 80];
  const KARA_ZOLTA = [500, 350, 200, 120, 70, 45, 30, 20, 15];
  const karaZolta = (pz: number, n: number) => (pz <= 4 ? karaZaNapomnieniePzpn(pz, n) : KARA_ZOLTA[Math.min(8, pz - 1)]); // łatka 1.17: taryfa R123
  let karaMoja = 0;
  const goleM = new Map<string, number>(), asyM = new Map<string, number>(), kartaM = new Map<string, "zolta" | "czerwona">();
  poMeczuTaktyka(s, m.dom.klubId, m.gosc.klubId); // sesja 6 P38: zgranie instrukcji obu drużyn (mecz na żywo)
  for (const zesp of [m.dom, m.gosc]) {
    const pz = s.kluby[zesp.klubId].poziom;
    for (const id of zesp.zagrali) {
      const z = s.zawodnicy[id]; if (!z) continue;
      zaliczWystep(z, zesp.klubId); z.zgranie = Math.min(100, (z.zgranie ?? 80) + 2.5);
      z.kondycja = Math.max(30, z.kondycja);
    }
    for (const k of m.kartki.filter((x) => x.klubId === zesp.klubId)) {
      const z = s.zawodnicy[k.id]; if (!z) continue;
      if (k.typ === "zolta") {
        z.kartki++; kartaM.set(z.id, "zolta"); { const kz = karaZolta(pz, z.kartki); s.kluby[zesp.klubId].kasa -= kz; if (zesp.klubId === s.mojKlub) karaMoja += kz; }
        zdarzenia.push({ min: k.min, klubId: zesp.klubId, typ: "zolta", zawodnikId: z.id, opis: `${z.kartki}. żółta${k.opis ? ` — ${k.opis}` : ""}`, ...czasZ(k) }); // P8: powód (Przepis 12), jak w meczu symulowanym
        if (z.kartki % 4 === 0) { const pauza = z.kartki >= 12 ? 2 : 1; z.zawieszenie = Math.max(z.zawieszenie, pauza); zdarzenia.push({ min: 90, klubId: zesp.klubId, typ: "zawieszenie", zawodnikId: z.id, opis: `${z.kartki} żółtych — pauza ${pauza} kol.` }); }
      } else {
        const druga = k.opis === "druga żółta";
        if (druga) {
          // RD PZPN art. 63 § 4: druga żółta też trafia do rejestru (pierwsza została już zapisana wyżej) — próg 4./8./12. i 1 mecz za czerwień
          z.kartki++; z.zawieszenie += PAUZA_ZA_NAPOMNIENIA.pauza(z.kartki);
          z.zawieszenie += 1;
        } else { // R061: kara wg przewinienia (Regulamin Dyscyplinarny PZPN): DOGSO — 1 mecz, faul/ostre wejście — 2, brutalność min. 3, uderzenie rywala 3–5 (komisja)
          const o = k.opis ?? "";
          const pauza = /szansy/.test(o) ? 1 : /uderzenie/.test(o) ? losInt(3, 5) : /brutaln/.test(o) ? losInt(3, 4) : 2;
          z.zawieszenie = Math.max(z.zawieszenie, pauza);
        }
        kartaM.set(z.id, "czerwona");
        const kara = KARA_CZERWONA[Math.min(8, pz - 1)] * (z.zawieszenie >= 3 ? 2 : 1);
        s.kluby[zesp.klubId].kasa -= kara; if (zesp.klubId === s.mojKlub) karaMoja += kara;
        zdarzenia.push({ min: k.min, klubId: zesp.klubId, typ: "czerwona", zawodnikId: z.id, opis: druga ? "druga żółta — pauza 1 kol." : `pauza ${z.zawieszenie}${k.opis ? ` — ${k.opis}` : ""}`, ...czasZ(k) });
      }
    }
    for (const u of m.urazy.filter((x) => x.klubId === zesp.klubId)) {
      const z = s.zawodnicy[u.id]; if (!z) continue;
      const dni = u.dni ?? u.tyg * 7;
      nadajUraz(s, z, u.opis, dni); z.urazy = (z.urazy ?? 0) + 1;
      zdarzenia.push({ min: u.min, klubId: zesp.klubId, typ: "kontuzja", zawodnikId: z.id, opis: `${u.opis} — ok. ${dni} dni`, ...czasZ(u) });
    }
    for (const x of m.zmianyLog.filter((x) => x.klubId === zesp.klubId))
      zdarzenia.push({ min: x.min, klubId: zesp.klubId, typ: "zmiana", zawodnikId: x.wchodzi, za: x.schodzi /* sesja 6: protokół (protokolMeczu) liczy zmiennika po „za” */, opis: x.powod === "kontuzja" ? "za kontuzjowanego" : "zmiana", ...czasZ(x) });
    if (zesp.klubId === s.mojKlub) { const kl = s.kluby[zesp.klubId]; kl.znajomoscFormacji = kl.znajomoscFormacji ?? {}; const kz = kluczZnajomosci(s, zesp.formacja); kl.znajomoscFormacji[kz] = (kl.znajomoscFormacji[kz] ?? 0) + 1; } // 2.1.19: ten sam klucz co mecz symulowany (własne formacje)
  }
  karaMoja += karaZaKartkiDruzyny(s, zdarzenia, m.dom.klubId) + karaZaKartkiDruzyny(s, zdarzenia, m.gosc.klubId);
  for (const g of m.gole) {
    if (g.typ === "samoboj") { zdarzenia.push({ min: g.min, klubId: g.klubId, typ: "samoboj", zawodnikId: g.strzelec, opis: "gol samobójczy", ...czasZ(g) }); continue; }
    const z = s.zawodnicy[g.strzelec]; if (!z) continue;
    if (wInnymZespole(z, g.klubId)) z.goleRezerwy = (z.goleRezerwy ?? 0) + 1; else z.gole++; z.goleKariera = (z.goleKariera ?? 0) + 1; z.forma = Math.min(5, z.forma + 0.6);
    const pr = PREMIA_ZA_GOLA[s.kluby[g.klubId].poziom - 1] ?? 0; if (pr) { s.kluby[g.klubId].kasa -= pr; notujPremie(s, g.klubId, "golSzczebla", pr, z.id); z.morale = Math.min(100, z.morale + 1); }
    goleM.set(z.id, (goleM.get(z.id) ?? 0) + 1);
    zdarzenia.push({ min: g.min, klubId: g.klubId, typ: "gol", zawodnikId: z.id, opis: g.typ === "karny" ? "rzut karny" : opisSposobuZKodu(g.akcja), ...(g.akcja ? { akcja: g.akcja } : {}), ...czasZ(g) }); // kod akcji z relacji na żywo (generatorAkcji/tla.ts)
    if (g.typ === "karny") zdarzenia.push({ min: g.min, klubId: g.klubId, typ: "karny", zawodnikId: z.id, opis: "wykorzystany", ...czasZ(g) });
    if (g.asysta && s.zawodnicy[g.asysta]) { if (!wInnymZespole(s.zawodnicy[g.asysta], g.klubId)) s.zawodnicy[g.asysta].asysty++; asyM.set(g.asysta, (asyM.get(g.asysta) ?? 0) + 1); }
  }
  for (const p of m.przepisy ?? []) zdarzenia.push({ min: p.min, klubId: p.klubId, typ: "przepis", zawodnikId: p.zawodnikId, opis: p.opis }); // P1–P4: te same wpisy co mecz symulowany
  for (const p of m.varZd ?? []) zdarzenia.push({ min: p.min, klubId: p.klubId, typ: "var", zawodnikId: p.zawodnikId, opis: p.opis }); // P19: protokół VAR jak w meczu symulowanym
  const czyste = (zesp: typeof m.dom, stracone: number) => { if (stracone) return; const br = zesp.naBoisku.map((id) => s.zawodnicy[id]).find((z) => z?.poz === "BR"); if (br && !wInnymZespole(br, zesp.klubId)) br.czysteKonta++; };
  czyste(m.dom, m.gg); czyste(m.gosc, m.gd);
  const ocen = (zesp: typeof m.dom, str: number, stra: number) => {
    const w = str > stra ? 1 : str < stra ? -1 : 0;
    for (const id of zesp.zagrali) {
      const z = s.zawodnicy[id]; if (!z) continue;
      let o = 6.0 + (z.umiej - 50) / 100 * 0.8 + (goleM.get(id) ?? 0) * (z.poz === "OBR" || z.poz === "BR" ? 1.8 : z.poz === "POM" ? 1.4 : 1.1) + (asyM.get(id) ?? 0) * 0.8;
      if (z.poz === "BR" || z.poz === "OBR") o += stra === 0 ? (z.poz === "BR" ? 1.6 : 0.8) : -Math.min(1.8, stra * (z.poz === "BR" ? 0.5 : 0.35));
      o += w === 1 ? 0.5 : w === -1 ? -0.4 : 0; o += z.forma * 0.06;
      const k = kartaM.get(id); if (k === "czerwona") o -= 2.6; else if (k === "zolta") o -= 0.3;
      z.ocenaMeczu = Math.max(1, Math.min(10, Math.round((o + los(-0.4, 0.4)) * 10) / 10));
    }
  };
  if (m.oceny && Object.keys(m.oceny).length) { for (const zesp of [m.dom, m.gosc]) for (const id of zesp.zagrali) { const z = s.zawodnicy[id]; if (z && m.oceny[id] !== undefined) z.ocenaMeczu = Math.round(m.oceny[id] * 10) / 10; } }
  else { ocen(m.dom, m.gd, m.gg); ocen(m.gosc, m.gg, m.gd); }
  const sedzia: Wynik["sedzia"] = sedziaNaZywo(s, m).obsada.wynik; // ta sama obsada, co w meczu na żywo (generatorSedziow)
  if (m.losowanie) zdarzenia.unshift({ min: 0, typ: "przepis", ...wpisLosowania(s, m.dom.klubId, m.gosc.klubId, m.losowanie) }); // Przepis 8.1 (jak w meczu symulowanym)
  zdarzenia.sort((a, b) => a.min - b.min);
  const st = m.staty, posD = Math.round(st.posD / Math.max(1, st.posN) * 100);
  const staty: Wynik["staty"] = {
    pos: [posD, 100 - posD], strz: st.strz, celne: st.celne, rozne: st.rozne, faule: st.faule, spalone: st.spalone,
    xg: [Math.round((st.xg?.[0] ?? 0) * 10) / 10, Math.round((st.xg?.[1] ?? 0) * 10) / 10], slupki: st.slupki ?? [0, 0],
    obronione: st.obrony ?? [Math.max(0, st.celne[1] - m.gg), Math.max(0, st.celne[0] - m.gd)],
  };
  for (const f of sluchaczeMeczu) f({ dom: m.dom.klubId, gosc: m.gosc.klubId, gd: m.gd, gg: m.gg, zdarzenia, naBoisku: { [m.dom.klubId]: new Set(m.dom.zagrali), [m.gosc.klubId]: new Set(m.gosc.zagrali) }, s }); // minuty (rezerwyKlubu)
  try { zbierzMinute(m, s); } catch { /* domknięcie statystyk zawodników (strzały po ostatniej minucie) */ }
  statystykiMeczuNaZywo(s, m, zdarzenia, asyM); // statystyki ligowe: minuty z dziennika zmian (engine/statystykiLigowe)
  let dlL: ReturnType<typeof delegatDoProtokolu>; try { dlL = sedzia ? delegatDoProtokolu(s, m.dom.klubId, m.gosc.klubId) : undefined; } catch { dlL = undefined; } // 2.1.19: delegat meczowy (jak w meczu symulowanym)
  return { dom: m.dom.klubId, gosc: m.gosc.klubId, gd: m.gd, gg: m.gg, zdarzenia, kara: karaMoja || undefined, staty, sedzia: sedzia && dlL ? { ...sedzia, delegat: dlL } : sedzia, doliczony: [Math.round(m.dolicz[0]), Math.round(m.dolicz[1])], ...(m.walkower7 && m.dom.klubId !== s.mojKlub && m.gosc.klubId !== s.mojKlub ? { walkower: true } : {}) };
}
