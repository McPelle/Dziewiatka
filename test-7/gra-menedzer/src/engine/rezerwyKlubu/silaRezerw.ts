// Siła własnej kadry drużyn rezerw (punkt 2 audytu: „Cracovia II — 33 zwycięstwa z rzędu”).
// Przyczyna: generator świata nadawał rezerwom zawodników z poziomu klubu-matki — w kadrze IV ligi 30–35-letni weterani
// z OVR powyżej najlepszych klubów ligi. W rzeczywistości rezerwy klubów zawodowych to głównie młodzież (U-19–U-23) plus
// kilku zawodników po kontuzjach / spoza kadry, a rezerwy klubów amatorskich — zawodnicy na poziomie ligi, w której grają.
// Korekta (dotyczy wyłącznie zawodników generowanych, nigdy `realny`): zawodnik spoza wieku talentów z OVR wyraźnie powyżej mediany
// samodzielnych klubów tej ligi zostaje sprowadzony do jej poziomu (rozwinDetale — równomiernie po umiejętnościach,
// potencjał przycięty; do 20 lat potencjał zostaje — talent jest dziś surowy, ale może dorosnąć). Cel: mediana ligi
// (realnie rezerwy klubów zawodowych kończą zwykle w środku tabeli III/IV ligi). Na starcie świata — wszystkie rezerwy;
// na przełomie sezonu — tylko rezerwy AI (drużyn gracza nie ruszamy w trakcie kariery).
import type { Klub, StanGry, Zawodnik } from "../types";
import { rozwinDetale } from "../umiejetnosci";
import { stanRezerw } from "./minuty";
import { POLITYKA_KLUBU } from "./przepisy";
import { przepisyKadry } from "../kadryLimity/przepisy";
import { nadajNumerNowemu } from "../swiat";

/** O ile średnia najlepszej jedenastki rezerw może przewyższać medianę samodzielnych klubów ligi. */
//   ujemny zapas: w trakcie sezonu młodzież rezerw rośnie (trening), a zejścia z pierwszej drużyny dokładają ~1 OVR —
//   start nieco poniżej mediany daje w praniu środek tabeli (pomiar: scripts/rezerwy/tester.ts, rozkład miejsc).
export const ZAPAS_SILY = { centralny: -2, amatorski: -1 } as const;
/** Od tylu lat (wiek na starcie sezonu) korygujemy: klub zawodowy chroni młode talenty (do 20 lat), w klubie amatorskim
 *  rezerwy to po prostu zawodnicy „na ławce” klubu — od 19 lat. Próg OVR = cel + TOLERANCJA. */
const WIEK_OD = { centralny: 17, amatorski: 19 } as const, TOLERANCJA = 2;
/** Do tylu lat korekta nie rusza potencjału: młody talent jest dziś „surowy”, ale dalej może dorosnąć do pierwszego zespołu. */
const WIEK_TALENTU = 20;

const top11 = (s: StanGry, k: Klub): number => {
  const u = k.zawodnicy.map((id) => s.zawodnicy[id]?.umiej ?? 0).sort((a, b) => b - a).slice(0, 11);
  return u.length ? u.reduce((a, b) => a + b, 0) / u.length : 0;
};

/** Mediana siły (najlepsza jedenastka) samodzielnych klubów ligi; null — brak porównania. */
export function medianaLigi(s: StanGry, poziom: number): number | null {
  const l = s.ligi[poziom - 1]; if (!l) return null;
  const v = l.kluby.map((id) => s.kluby[id]).filter((k): k is Klub => !!k && !k.rezerwaDla && k.zawodnicy.length >= 11).map((k) => top11(s, k)).sort((a, b) => a - b);
  return v.length >= 4 ? v[Math.floor(v.length / 2)] : null;
}

/** 2.1.17: „klasa ponad ligę” we WŁASNEJ kadrze rezerw (Cracovia II — 32 zwycięstwa w 34 meczach IV ligi).
 *  Zasada klubu (POLITYKA_KLUBU.maksPonadLige) ogranicza zejścia takich zawodników z pierwszego zespołu, ale zawodnik
 *  zapisany w kadrze rezerw grał w niej każdy mecz — także realny młodzieżowiec, którego korekta nie rusza, a który przez
 *  sezon wyrósł o kilka punktów ponad ligę. Realnie klub wciąga takiego zawodnika do kadry pierwszego zespołu (trening,
 *  ławka, lista B młodzieżowców), a w rezerwach gra on tylko wtedy, gdy zejdzie z góry — wg przepisów (48 h, 450 min, 2/3)
 *  i zasady klubu (najwyżej maksPonadLige w meczu). Przesunięcie w górę: tylko gdy klub-matka ma miejsce w kadrze (limit
 *  i cel kadry szczebla — bez tego porządki kadrowe AI odesłałyby go z powrotem; w Ekstraklasie tylko młodzieżowiec z listy B,
 *  bo lista A jest zamknięta), najpierw najsilniejsi. */
export function awansujPonadLige(s: StanGry, k: Klub): number {
  const matka = k.rezerwaDla ? s.kluby[k.rezerwaDla] : undefined; if (!matka || matka.wycofany) return 0;
  const med = medianaLigi(s, k.poziom); if (med == null) return 0;
  const prog = med + POLITYKA_KLUBU.progPonadLige;
  const p = przepisyKadry(s, matka.poziom); const miejsc = Math.min(p.limit, p.celAI) - matka.zawodnicy.length;
  if (miejsc <= 0) return 0;
  const kand = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z && !z.macierzysty && z.wiek >= 16 && z.umiej > prog && (!p.listaB || z.wiek <= p.listaB.wiekMax))
    .sort((a, b) => b.umiej - a.umiej).slice(0, miejsc);
  for (const z of kand) {
    k.zawodnicy = k.zawodnicy.filter((x) => x !== z.id);
    matka.zawodnicy.push(z.id); z.klubId = matka.id; nadajNumerNowemu(s, matka, z);
    delete s.niedostepni[z.id];
  }
  return kand.length;
}

/** Korekta jednej drużyny rezerw; zwraca liczbę skorygowanych zawodników. */
export function korygujRezerwe(s: StanGry, k: Klub): number {
  const matka = k.rezerwaDla ? s.kluby[k.rezerwaDla] : undefined; if (!matka) return 0;
  const med = medianaLigi(s, k.poziom); if (med == null) return 0;
  const cel = med + (matka.poziom <= 3 ? ZAPAS_SILY.centralny : ZAPAS_SILY.amatorski);
  if (top11(s, k) <= cel) return 0;
  let n = 0;
  const doKorekty = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z && !z.realny && z.wiek >= (matka.poziom <= 3 ? WIEK_OD.centralny : WIEK_OD.amatorski) && z.umiej > cel + TOLERANCJA)
    .sort((a, b) => b.umiej - a.umiej);
  for (const z of doKorekty) {
    if (top11(s, k) <= cel) break;
    const nowy = cel - 1 + Math.random() * 3; // rozrzut: część weteranów nadal ponad średnią ligi
    rozwinDetale(z, nowy - z.umiej);
    if (z.wiek > WIEK_TALENTU) z.potencjal = Math.min(z.potencjal, Math.max(z.umiej, nowy) + 1);
    n++;
  }
  return n;
}

/** Wszystkie drużyny rezerw świata (start nowej gry / przełom sezonu). `bezGracza` — pomija zespoły klubu gracza. */
export function korygujSileRezerw(s: StanGry, o: { bezGracza?: boolean } = {}): number {
  const moj = s.kluby[s.mojKlub];
  const rodzina = new Set<string>();
  if (o.bezGracza && moj) { const glowny = moj.rezerwaDla ? s.kluby[moj.rezerwaDla] ?? moj : moj; rodzina.add(glowny.id); for (const k of Object.values(s.kluby)) if (k.rezerwaDla === glowny.id) rodzina.add(k.id); }
  let n = 0;
  for (const k of Object.values(s.kluby)) if (k.rezerwaDla && !rodzina.has(k.id) && !k.pozaLiga && !k.wycofany) { awansujPonadLige(s, k); n += korygujRezerwe(s, k); }
  stanRezerw(s).silaSezon = s.sezon;
  return n;
}

/** Poprawka S6 w obszarze rezerw (zgoda koordynatora 23.12; Cracovia II 30-2-2 w IV lidze, seria 22): awans „klasy ponad ligę”
 *  także W TRAKCIE sezonu. Młodzież rezerw klubu zawodowego rośnie przez sezon o kilka punktów (pomiar: najlepsza jedenastka
 *  Cracovii II 45,6 → 50,3 przy medianie ligi 45; 7 zawodników ponad progiem, w tym 6 z listy B, przy 4 wolnych miejscach
 *  w kadrze matki), a awansujPonadLige działał tylko na przełomie sezonu. Realnie klub wciąga takiego zawodnika do pierwszego
 *  zespołu w trakcie sezonu. Co 4 kolejki (ok. raz w miesiącu — MODEL), tylko rezerwy AI (rodzina klubu gracza bez zmian),
 *  bez obniżania umiejętności w trakcie sezonu. */
export function awansujPonadLigeWSezonie(s: StanGry): number {
  if ((s.kolejka ?? 0) % 4 !== 0 || (s.kolejka ?? 0) === 0) return 0;
  const moj = s.kluby[s.mojKlub]; const glowny = moj?.rezerwaDla ? s.kluby[moj.rezerwaDla] ?? moj : moj;
  let n = 0;
  for (const k of Object.values(s.kluby)) if (k.rezerwaDla && k.rezerwaDla !== glowny?.id && k.id !== moj?.id && !k.pozaLiga && !k.wycofany) n += awansujPonadLige(s, k);
  return n;
}
