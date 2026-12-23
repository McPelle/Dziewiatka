// Prognoza spadków zależnych — ilu spadkowiczów i ilu awansujących da KAŻDA granica ścieżki gracza przy OBECNYM układzie tabel.
// Regulaminy ZPN 2026/27 liczą spadki „zależnie”: z ligi spada tyle drużyn, ile potrzeba, by w nowym sezonie liczyła regulaminowe N —
// czyli bazowo + każdy spadkowicz z ligi wyżej z tego okręgu − każdy dodatkowy awans wyżej (np. DZPN: z IV ligi spadają „bazowo
// 14.–18.”, ŚZPN/ŁZPN/LZPN: „tyle, by liga liczyła 16”; PZPN VI/78 art. 11: z grupy 3. Ligi 15.–18. + spadkowicze z 2. Ligi z jej
// województw). Silnik rozlicza to po sezonie w `sezon.ts → nowySezonWlasciwy`; tu ta sama arytmetyka, od Ekstraklasy w dół,
// deterministycznie i bez zmiany stanu — dla stref tabeli (strefyTabeli), opisu „Zasady ligi” i testera (scripts/regulaminy-zpn).
// Założenia prognozy (wynik baraży nie jest znany przed ich rozegraniem): w barażach z ligą wyższą i w barażach PZPN (o 1./2./3. Ligę)
// utrzymuje się drużyna z ligi wyższej, baraż międzygrupowy wygrywa rywal z innej grupy, baraż wewnątrz grupy — najwyżej
// rozstawiony; bez losowych wycofań i fuzji. Rozbieżność prognozy z wynikiem = skutek baraży/wycofań (tester to raportuje).
import type { StanGry } from "../types";
import { regulaGranicy, spadekMinEfekt } from "../regulyZpn";
import { klubyLigiZDanych, rodzenstwo, trafiaDo, wojLigi } from "../regiony";
import { inneGrupyJednostki } from "../generatorPrzynaleznosci";
import { maksGrupyZpn } from "../liczebnoscGrupZpn";
import { LICZEBNOSC_STALA } from "./liczebnosc";

const NR_ZESPOLU: Record<string, number> = { II: 2, III: 3, IV: 4, V: 5 };
const nrZespolu = (nazwa: string): number => NR_ZESPOLU[/\s(II|III|IV|V)(\s|$)/.exec(nazwa)?.[1] ?? "II"] ?? 2;
/** PZPN IX/140 § 2: zespoły klubu wyższego stopnia niż rezerwy `id` — I zespół i rezerwy w piramidzie o niższym numerze („II” wobec
 *  „III”). Rezerwy awansują do szczebla tylko wtedy, gdy każdy z nich gra wyżej (ten sam warunek w silniku i prognozie). */
export function wyzszeZespoly(s: StanGry, id: string): string[] {
  const k = s.kluby[id]; if (!k?.rezerwaDla) return [];
  const n = nrZespolu(k.nazwa);
  return [k.rezerwaDla, ...Object.values(s.kluby).filter((x) => x.id !== id && x.rezerwaDla === k.rezerwaDla && !x.pozaPiramida && nrZespolu(x.nazwa) < n).map((x) => x.id)];
}

export interface PrognozaGranicy {
  /** Ilu spada z ligi `i` (wyższej) — z prognozą spadków zależnych. */
  spadek: number;
  /** Ilu awansuje z ligi `i+1` do `i` z tej grupy: bezpośrednio + baraż wewnątrz grupy + dodatkowe miejsca (spadki zależne). */
  awans: number;
  /** W tym: dodatkowe awanse z ligi niżej (z ligi wyżej spadło mniej drużyn z okręgu, niż przewiduje minimum spadków). */
  dodatkowe: number;
  /** Ilu spadkowiczów z ligi wyżej (poziom i−1) trafia do ligi `i` (ich okręg/podokręg). */
  zGory: number;
  /** Przybysze z grup równoległych (mistrzowie innych grup, zwycięzcy baraży spoza symulacji) i awansujący z ligi `i` wyżej. */
  wirtualni: number;
  wGore: number;
  /** Regulaminowe minimum spadków po korekcie `zmniejszaAwansWyzej` (PomZPN: mniej, gdy z ligi awansuje kolejna drużyna). */
  spadekMin: number;
}

const rezerwyNazwa = /\s(II|III|IV)(\s|$)/;
const klasaZmienna = (nazwa: string) => /klasa (a|b|c)\b/i.test(nazwa) && !/okręgow/i.test(nazwa);

/** Prognoza dla każdej granicy ścieżki: indeks `i` = granica s.ligi[i] (wyżej) ↔ s.ligi[i+1] (niżej). `tabele[i]` — id klubów
 *  ligi `i` w kolejności tabeli (najlepszy pierwszy). null — granica bez prognozy (ostatnia liga). */
export function prognozaGranic(s: StanGry, tabele: string[][], opcje: { bazowo?: boolean } = {}): (PrognozaGranicy | null)[] {
  const L = s.ligi.length;
  const out: (PrognozaGranicy | null)[] = s.ligi.map(() => null);
  const poz = new Map<string, number>(); // poziom klubów w trakcie rozliczenia (jak k.poziom w silniku)
  for (const t of tabele) for (const id of t) poz.set(id, s.kluby[id]?.poziom ?? 99);
  const pozK = (id: string | undefined) => (id ? poz.get(id) ?? s.kluby[id]?.poziom ?? 99 : 99);
  const wGrze = new Set(s.ligi.flatMap((l) => l.kluby).map((id) => s.kluby[id]?.nazwa));
  const wycofane = new Set(Object.values(s.kluby).filter((k) => k.pozaPiramida && k.wycofany).map((k) => k.nazwa));
  let zGory: string[] = [];   // spadkowicze z ligi wyżej, którzy trafiają do ligi i
  let wGore: string[] = [];   // awansujący z ligi i do ligi wyżej
  for (let i = 0; i < L - 1; i++) {
    const gorna = tabele[i] ?? [], dolna = tabele[i + 1] ?? [];
    const nazwaG = s.ligi[i].nazwa, nazwaD = s.ligi[i + 1].nazwa;
    const n = s.wymiana[i] ?? 0;
    const dolnaE = dolna.filter((id) => { const k = s.kluby[id]; return !(k?.rezerwaDla && (wyzszeZespoly(s, id).some((w) => (i + 1) <= pozK(w)) || i + 1 <= 2)); });
    const reg = regulaGranicy(s, i);
    let awansuja: string[] = [], wirtualni = 0, spadaja: string[] = [], dodatkowe = 0, minSpadek = reg?.spadekMin ?? 0;
    const kandydaci = gorna.filter((id) => !wGore.includes(id));
    if (i === 2 && /2\.? ?Liga|II liga/i.test(nazwaG) && rodzenstwo(nazwaG, nazwaD).length) {
      // II ↔ III liga (VI/78 art. 11): mistrz grupy awansuje (+ mistrzowie 3 pozostałych grup); 15.–18. spadają, 13.–14. utrzymują się w barażu
      awansuja = dolnaE.slice(0, 1); wirtualni = rodzenstwo(nazwaG, nazwaD).length;
      spadaja = gorna.slice(Math.max(0, gorna.length - 4));
    } else if (i === 3 && /3\.? ?Liga|III liga/i.test(nazwaG)) {
      // III liga ↔ IV liga (VI/85): mistrz IV ligi + mistrzowie IV lig 3 pozostałych województw grupy + zwycięzca baraży wicemistrzów
      awansuja = dolnaE.slice(0, 1);
      wirtualni = Math.max(0, (wojLigi(nazwaG)?.length ?? 4) - 1) + (dolnaE[1] ? 1 : 0);
      const bilans = awansuja.length + wirtualni + zGory.length - wGore.length;
      spadaja = kandydaci.slice(kandydaci.length - Math.max(0, Math.min(gorna.length - 2, bilans)));
    } else {
      const b = reg ? 0 : (i + 1 === 1 || i + 1 === 2 || i + 1 === 5 || i + 1 === 6) && dolnaE.length >= n + 1 && n >= 2 ? 1 : 0; // regulyBarazy (bez reguły ZPN)
      const directUp = reg ? Math.min(reg.awans, dolnaE.length) : n - b;
      awansuja = dolnaE.slice(0, directUp);
      let wirtZBarazu = 0;
      if (reg?.baraz) {
        const bz = reg.baraz;
        const moi = dolnaE.slice(bz.od - 1, bz.do).filter((id) => !dolnaE.slice(0, reg.awans).includes(id));
        if (moi.length && !bz.vsWyzsza) {
          if (bz.uczestnikow <= moi.length) awansuja = [...awansuja, ...moi.slice(0, bz.awansuje)]; // baraż wewnątrz grupy
          else wirtZBarazu = bz.awansuje;                                                          // międzygrupowy — wygrywa rywal
        }
      } else if (b > 0) awansuja = [...awansuja, dolnaE[directUp]].filter(Boolean);
      // awanse z grup równoległych (jak awanseZRodzenstwa)
      const ile0 = Math.max(1, Math.min(reg ? reg.awans : n, 3));
      let extra = wirtZBarazu;
      for (const g of rodzenstwo(nazwaG, nazwaD)) {
        const dane = klubyLigiZDanych(g).filter((d) => !wGrze.has(d.nazwa) && !rezerwyNazwa.test(d.nazwa) && !wycofane.has(d.nazwa)).length;
        wirtualni += Math.min(dane, ile0 + (extra > 0 ? 1 : 0)); if (extra > 0) extra--;
      }
      let bilans = awansuja.length + wirtualni + zGory.length - wGore.length;
      // kaskada: nadmiar spadkowiczów ponad minimum + 2 przechodzi do grup równoległych podokręgu (jak w silniku)
      if (LICZEBNOSC_STALA && reg && i >= 4) {
        const limit = Math.min(gorna.length - 2, Math.max(reg.spadekMin, 1) + 2);
        if (bilans > limit) {
          const dodane = new Map<string, number>();
          for (const id of [...zGory].reverse()) {
            if (bilans <= limit) break;
            if (id === s.mojKlub || !s.kluby[id]) continue;
            const g = inneGrupyJednostki(s.kluby[id], nazwaG).find((x) => x.kluby + (dodane.get(x.nazwa) ?? 0) < (maksGrupyZpn(x.nazwa) ?? 18));
            if (!g) continue;
            dodane.set(g.nazwa, (dodane.get(g.nazwa) ?? 0) + 1);
            zGory = zGory.filter((x) => x !== id);
            bilans--;
          }
        }
      }
      const ileSpada = Math.max(0, Math.min(gorna.length - 2, bilans));
      spadaja = kandydaci.slice(kandydaci.length - ileSpada);
      minSpadek = reg ? (opcje.bazowo ? reg.spadekMin : spadekMinEfekt(s, i, reg, wGore.length)) : 0; // przed 1. kolejką: bez korekty za baraże (wynik nieznany)
      if (reg && reg.uzupelnienie !== "utrzymanie" && spadaja.length < minSpadek) spadaja = kandydaci.slice(kandydaci.length - Math.min(minSpadek, kandydaci.length - 2));
      const bilansSpadkow = Math.min(ileSpada, bilans);
      if (reg && reg.uzupelnienie !== "utrzymanie" && (!klasaZmienna(nazwaG) || LICZEBNOSC_STALA) && spadaja.length > bilansSpadkow) {
        const dod = dolnaE.filter((x) => !awansuja.includes(x)).slice(0, spadaja.length - bilansSpadkow);
        dodatkowe = dod.length; awansuja = [...awansuja, ...dod];
      }
    }
    // spadkowicze do ligi niżej (tylko z jej okręgu/podokręgu)
    const doDolnej = spadaja.filter((id) => { const k = s.kluby[id]; return !!k && (trafiaDo(k, nazwaG, nazwaD) || (id === s.mojKlub && !wojLigi(nazwaD))); });
    out[i] = { spadek: spadaja.length, awans: awansuja.length, dodatkowe, zGory: zGory.length, wirtualni, wGore: wGore.length, spadekMin: minSpadek };
    for (const id of awansuja) poz.set(id, i + 1);
    for (const id of spadaja) poz.set(id, i + 2);
    wGore = awansuja; zGory = opcje.bazowo ? [] : doDolnej; // bazowo (przed 1. kolejką): bez spadków zależnych z lig wyżej — tabele są jeszcze puste
  }
  return out;
}

/** Liczba spadkowiczów z każdej ligi ścieżki (indeks = s.ligi), prognoza przy obecnym układzie tabel. */
export function prognozaSpadkowZTabel(s: StanGry, tabele: string[][]): number[] {
  return prognozaGranic(s, tabele).map((g) => g?.spadek ?? 0);
}

/** Ślad rozliczenia granic w silniku (nowySezon) — włączany tylko przez tester (scripts/regulaminy-zpn), żeby porównać prognozę
 *  z faktycznym bilansem: awanse, przybysze z grup równoległych, spadkowicze z góry, awanse wyżej, spadki, baraże, wycofania. */
export interface SladGranicy { i: number; awans: number; wirtualni: number; zGory: number; wGore: number; spadek: number; uratowani: number; wycofani: number; barazAwans: number }
export const SLAD_GRANIC: { wlaczony: boolean; wpisy: SladGranicy[] } = { wlaczony: false, wpisy: [] };
