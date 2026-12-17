// Paczka P5 (punkt 55) — KADRY U-15 CAŁEGO ŚWIATA (decyzja gracza): każda federacja ma kadrę U-15 jak pozostałe kadry
// młodzieżowe (Polska — generator PZPN, U-15 … A). Świat gra U-15:
//  • UEFA — turnieje rozwojowe U-15 (program UEFA dla kadr do lat 15/16: cztery drużyny, każdy z każdym, u jednego
//    z uczestników); konkretne edycje (uczestnicy, gospodarz) nie są publikowane z wyprzedzeniem — w grze losowane, bez nazw
//    sponsorów i bez pucharów/tytułów (to turniej szkoleniowy, nie mistrzostwa);
//  • pozostałe konfederacje — mecze towarzyskie (dwumecz z rywalem z tej samej konfederacji), bo oficjalnych rozgrywek U-15
//    o punkty nie ma (mistrzostwa kontynentalne zaczynają się od U-16/U-17 — te są w katalogu świata);
//  • terminy — trzy okna sezonu (wrzesień/październik, marzec, czerwiec), te same co dla polskiej U-15 w generatorze PZPN.
// Bez zapisu meczów w stanie: terminarz i wyniki są CZYSTĄ funkcją (ziarno kariery, sezon, okno, wykluczeni). W stanie świata
// zostaje tylko lista wykluczonych w oknie (rywale Polski U-15 z generatora PZPN — nie grają drugiego meczu tego dnia) i krótkie
// archiwum. Statystyki (bilans, występy, strzelcy) liczone na żądanie: zawodnik = miejsce w kadrze U-15 sezonu (pozycja + numer
// w linii), którą UI rozwiązuje na osoby z reprezentacjeZagraniczne (prawdziwe kadry + generowani właściwego rocznika).
// Pamięć modułu (cache terminarzy) czyszczona w resetModulow (dopiszNaGre).
import type { StanGry } from "../types";
import { przyNowejGrze } from "../resetModulow";
import { rng, type Rng } from "../generatorWydarzen/los";
import { ziarno, kolejkiKolowe } from "../generatorReprezentacji/rozgrywki";
import { okna, plus, zIso, type OknoFifa } from "./kalendarz";
import { KONFEDERACJE, PO_KODZIE, kodKraju, nazwaKraju, silaKat, type Konf } from "./kraje";
import { obsadaMeczuKadry } from "../generatorSedziow/reprezentacje";
import { hakiDnia } from "./stan";
import { symuluj } from "./silnik";
import type { StanSwiata } from "./typy";

export type PozU15 = "BR" | "OBR" | "POM" | "NAP";
/** Miejsce zawodnika w kadrze U-15 sezonu: pozycja i numer w linii (0…). */
export type MiejsceU15 = [PozU15, number];
export interface MeczU15 { id: string; d: string; a: string; b: string; ga: number; gb: number; n: boolean; t: string; faza: string }
export interface TurniejU15 { id: string; nazwa: string; rodzaj: "rozwojowy" | "towarzyski"; konf: Konf; okno: number; gosp?: string; druzyny: string[]; mecze: MeczU15[]; zasady: string[] }
export interface StanU15 { /** wykluczeni w oknie (klucz `${rJ}:${idx}`) — utrwaleni pierwszego dnia okna */ wyk: Record<string, string[]>; arch: { rJ: number; mecze: number; najwiecejGoli?: [string, number] }[] }

/** Okna sezonu z meczami U-15 (indeksy w kolejnych oknach FIFA sezonu: 0 — wrzesień/październik, 2 — marzec, 3 — czerwiec). */
export const OKNA_U15 = [0, 2, 3];
/** Kadra U-15 w linii: tyle miejsc w kadrze sezonu (20 — jak MIN_KADRA reprezentacjeZagraniczne). */
export const KADRA_U15: Record<PozU15, number> = { BR: 3, OBR: 7, POM: 6, NAP: 4 };
const XI: MiejsceU15[] = [["BR", 0], ["OBR", 0], ["OBR", 1], ["OBR", 2], ["OBR", 3], ["POM", 0], ["POM", 1], ["POM", 2], ["POM", 3], ["NAP", 0], ["NAP", 1]];
const LAWKA: MiejsceU15[] = [["BR", 1], ["BR", 2], ["OBR", 4], ["OBR", 5], ["OBR", 6], ["POM", 4], ["POM", 5], ["NAP", 2], ["NAP", 3]];
/** Zmiany w meczach towarzyskich i turniejach rozwojowych U-15 — w grze 5 (najczęstsza zasada meczów młodzieżowych). */
export const ZMIANY_U15 = 5;

const rJDaty = (t: string) => (Number(t.slice(5, 7)) >= 7 ? Number(t.slice(0, 4)) : Number(t.slice(0, 4)) - 1);
/** Okna FIFA sezonu rJ/rJ+1 (lipiec–czerwiec), w kolejności. */
export function oknaSezonuU15(rJ: number): OknoFifa[] {
  return [...okna(rJ), ...okna(rJ + 1)].filter((o) => o.od >= `${rJ}-07-01` && o.od < `${rJ + 1}-07-01`);
}
const uczestnicy = (konf: Konf) => Object.values(PO_KODZIE).filter((k) => k.konf === konf && k.fifa && !k.zawieszony && k.kod !== "POL").map((k) => k.kod).sort();
/** Siła kadry U-15 (skala Elo jak silaElo): klasa federacji z rankingu wyjściowego + „rocznik” — co sezon inny (deterministycznie). */
export function silaU15(z: string | number, kod: string, rJ: number): number {
  const p0 = PO_KODZIE[kod]?.pkt0 ?? 900;
  const rocznik = (rng(`u15|rocznik|${z}|${kod}|${rJ}`).f() - 0.5) * 120;
  return 1506.49 + (silaKat(p0, "U15") - 79) * 40 + rocznik;
}

const PAMIEC = new Map<string, TurniejU15[]>();
przyNowejGrze(() => PAMIEC.clear());

/** Terminarz i wyniki U-15 świata w jednym oknie (czysta funkcja; `wyk` — drużyny bez meczu w tym oknie). */
export function oknoU15(z: string | number, rJ: number, idx: number, wyk: readonly string[] = []): TurniejU15[] {
  const o = oknaSezonuU15(rJ)[idx]; if (!o) return [];
  const klucz = `${z}|${rJ}|${idx}|${[...wyk].sort().join(",")}`;
  const c = PAMIEC.get(klucz); if (c) return c;
  const r = rng(`u15|${z}|${rJ}|${idx}`);
  const bez = new Set(wyk);
  const out: TurniejU15[] = [];
  const zagraj = (t: TurniejU15, d: string, a: string, b: string, faza: string, neutralny: boolean) => {
    const id = `${t.id}|${d}|${a}|${b}`;
    const w = symuluj(rng(`u15|m|${z}|${id}`), silaU15(z, a, rJ), silaU15(z, b, rJ), { neutralny });
    t.mecze.push({ id, d, a, b, ga: w.ga, gb: w.gb, n: neutralny, t: t.id, faza });
  };
  for (const konf of KONFEDERACJE) {
    const lista = r.tasuj(uczestnicy(konf).filter((k) => !bez.has(k)));
    if (konf === "UEFA") {
      // turnieje rozwojowe: grupy po 4, gospodarz — jeden z uczestników; reszta (1–3 drużyny) — dwumecz towarzyski
      const n4 = Math.floor(lista.length / 4);
      for (let g = 0; g < n4; g++) {
        const druzyny = lista.slice(g * 4, g * 4 + 4); const gosp = r.wybierz(druzyny);
        const t: TurniejU15 = { id: `u15-${rJ}-${idx}-uefa-${g}`, nazwa: `Turniej rozwojowy UEFA U-15 (${o.nazwa})`, rodzaj: "rozwojowy", konf, okno: idx, gosp, druzyny, mecze: [],
          zasady: ["Turniej szkoleniowy UEFA dla kadr do lat 15: cztery drużyny, każdy z każdym, u gospodarza.", "Bez tabeli o tytuł — liczą się minuty dla całej kadry; zmian więcej niż w meczu seniorów."] };
        kolejkiKolowe(druzyny, false, r).forEach((rd, i) => rd.forEach(([a, b]) => { const [x, y] = b === gosp ? [b, a] : [a, b]; zagraj(t, plus(o.od, 2 + i * 2), x, y, `${i + 1}. kolejka`, x !== gosp); }));
        out.push(t);
      }
      const reszta = lista.slice(n4 * 4);
      for (let i = 0; i + 1 < reszta.length; i += 2) out.push(dwumecz(o, rJ, idx, konf, reszta[i], reszta[i + 1], `uefa-tow-${i}`, zagraj));
    } else {
      for (let i = 0; i + 1 < lista.length; i += 2) out.push(dwumecz(o, rJ, idx, konf, lista[i], lista[i + 1], `${konf.toLowerCase()}-${i / 2}`, zagraj));
    }
  }
  PAMIEC.set(klucz, out);
  return out;
}
function dwumecz(o: OknoFifa, rJ: number, idx: number, konf: Konf, a: string, b: string, suf: string, zagraj: (t: TurniejU15, d: string, a: string, b: string, faza: string, n: boolean) => void): TurniejU15 {
  const t: TurniejU15 = { id: `u15-${rJ}-${idx}-${suf}`, nazwa: `Mecze towarzyskie U-15 (${o.nazwa})`, rodzaj: "towarzyski", konf, okno: idx, gosp: a, druzyny: [a, b], mecze: [],
    zasady: ["Dwumecz kontrolny kadr U-15 u jednego z rywali (oficjalnych rozgrywek U-15 o punkty w tej konfederacji nie ma)."] };
  zagraj(t, plus(o.od, 3), a, b, "1. mecz", false); zagraj(t, plus(o.od, 6), a, b, "2. mecz", false);
  return t;
}

/** Stan U-15 w świecie reprezentacji (leniwie; stare zapisy bez pola). */
export const stanU15 = (sw: StanSwiata): StanU15 => ((sw as StanSwiata & { u15?: StanU15 }).u15 ??= { wyk: {}, arch: [] });

/** Wszystkie turnieje U-15 sezonu rozpoczęte do dnia `dzis` (okna, których pierwszy dzień już minął). */
export function turniejeU15(s: StanGry, sw: StanSwiata, dzis: string, rJ = rJDaty(dzis)): TurniejU15[] {
  const st = stanU15(sw); const z = ziarno(s);
  const ok = oknaSezonuU15(rJ);
  return OKNA_U15.filter((i) => ok[i] && ok[i].od <= dzis).flatMap((i) => oknoU15(z, rJ, i, st.wyk[`${rJ}:${i}`] ?? []));
}
/** Mecze kraju (kod FIFA) U-15 w sezonie do dnia `dzis` (rozegrane: data ≤ dziś). */
export function meczeU15Kraju(s: StanGry, sw: StanSwiata, kod: string, dzis: string): MeczU15[] {
  return turniejeU15(s, sw, dzis).flatMap((t) => t.mecze).filter((m) => (m.a === kod || m.b === kod) && m.d <= dzis).sort((a, b) => a.d.localeCompare(b.d));
}

/** Skład meczu (deterministycznie): XI z rotacją bramkarza i ŻADNYCH stałych „pewniaków” poza trzonem; zmiany z ławki. */
export function skladU15(m: MeczU15, kod: string): MiejsceU15[] {
  const r = rng(`u15|sklad|${m.id}|${kod}`);
  const xi = XI.map(([p, n]) => [p, n] as MiejsceU15);
  if (r.szansa(0.4)) xi[0] = ["BR", 1]; // rotacja bramkarzy w turnieju szkoleniowym
  const wchodza = r.tasuj(LAWKA.filter(([p]) => p !== "BR")).slice(0, ZMIANY_U15);
  return [...xi, ...wchodza];
}
/** Strzelcy meczu kraju (deterministycznie, gole wg pozycji: napastnicy najczęściej). */
export function strzelcyU15(m: MeczU15, kod: string): MiejsceU15[] {
  const gole = m.a === kod ? m.ga : m.gb; if (!gole) return [];
  const sklad = skladU15(m, kod).filter(([p]) => p !== "BR");
  const r = rng(`u15|gole|${m.id}|${kod}`);
  const W: Record<PozU15, number> = { BR: 0, OBR: 0.15, POM: 0.35, NAP: 0.75 };
  return Array.from({ length: gole }, () => r.wazone(sklad, ([p]) => W[p]) ?? sklad[0]);
}
export interface StatU15 { mecze: number; w: number; r: number; p: number; bz: number; bs: number; wyst: Map<string, number>; gole: Map<string, number> }
/** Bilans i statystyki zawodników kraju w sezonie (klucz zawodnika: „POZ:nr”). */
export function statystykiU15(mecze: MeczU15[], kod: string): StatU15 {
  const s: StatU15 = { mecze: 0, w: 0, r: 0, p: 0, bz: 0, bs: 0, wyst: new Map(), gole: new Map() };
  for (const m of mecze) {
    const my = m.a === kod ? m.ga : m.gb, oni = m.a === kod ? m.gb : m.ga;
    s.mecze++; s.bz += my; s.bs += oni; if (my > oni) s.w++; else if (my < oni) s.p++; else s.r++;
    for (const [p, n] of skladU15(m, kod)) s.wyst.set(`${p}:${n}`, (s.wyst.get(`${p}:${n}`) ?? 0) + 1);
    for (const [p, n] of strzelcyU15(m, kod)) s.gole.set(`${p}:${n}`, (s.gole.get(`${p}:${n}`) ?? 0) + 1);
  }
  return s;
}

/** Hak dnia świata: pierwszego dnia okna U-15 utrwala wykluczonych (rywale Polski U-15 w tym oknie z generatora PZPN — oni grają
 *  z Polską); 1 lipca — krótkie archiwum minionego sezonu. */
export function dzienU15(s: StanGry, sw: StanSwiata, t: string, pzpnMecze: { kat: string; data: string; dom: string; gosc: string }[]): void {
  const st = stanU15(sw); const rJ = rJDaty(t);
  const ok = oknaSezonuU15(rJ);
  for (const i of OKNA_U15) {
    const o = ok[i]; if (!o || o.od !== t || st.wyk[`${rJ}:${i}`]) continue;
    const ryw = pzpnMecze.filter((m) => m.kat === "U15" && zIso(m.data) >= zIso(o.od) - 3 && zIso(m.data) <= zIso(o.do) + 3)
      .map((m) => kodKraju(m.dom === "Polska" ? m.gosc : m.dom)).filter((x): x is string => !!x);
    st.wyk[`${rJ}:${i}`] = [...new Set(ryw)].sort();
  }
  if (t.endsWith("-07-01")) {
    const pop = rJ - 1;
    const mecze = OKNA_U15.flatMap((i) => oknoU15(ziarno(s), pop, i, st.wyk[`${pop}:${i}`] ?? [])).flatMap((x) => x.mecze);
    if (mecze.length && !st.arch.some((a) => a.rJ === pop)) {
      const gole = new Map<string, number>(); for (const m of mecze) { gole.set(m.a, (gole.get(m.a) ?? 0) + m.ga); gole.set(m.b, (gole.get(m.b) ?? 0) + m.gb); }
      const naj = [...gole].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
      st.arch.unshift({ rJ: pop, mecze: mecze.length, ...(naj ? { najwiecejGoli: naj } : {}) }); st.arch = st.arch.slice(0, 10);
    }
    for (const k of Object.keys(st.wyk)) if (Number(k.split(":")[0]) < rJ - 1) delete st.wyk[k]; // stan nie puchnie
  }
}
hakiDnia.push((s, sw, t) => {
  const pz = (s as StanGry & { reprezentacjePZPN?: { mecze: Record<string, { kat: string; data: string; dom: string; gosc: string }> } }).reprezentacjePZPN;
  dzienU15(s, sw, t, Object.values(pz?.mecze ?? {}));
});
export type { Rng };

/** P5/pkt 57: sędzia meczu turnieju rozwojowego UEFA U-15 — z listy UEFA (kategoria Second, neutralny, bez VAR); undefined —
 *  mecz towarzyski poza UEFA (obsadę wyznacza federacja gospodarza, brak oficjalnej listy imiennej w grze) albo listy niewczytane. */
export function sedziaU15(t: TurniejU15, m: MeczU15): string | undefined {
  if (t.rodzaj !== "rozwojowy") return undefined;
  const o = obsadaMeczuKadry({ kat: "U15", rodzaj: "U15", faza: m.faza, nazwa: t.nazwa, dom: nazwaKraju(m.a), gosc: nazwaKraju(m.b), neutralny: m.n, klucz: `u15:${m.id}` });
  return o?.wynik.glowny;
}
