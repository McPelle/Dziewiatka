// P50 — powtórka meczu z zapisu zdarzeń: tor piłki każdej minuty (m.sekwencja — punkty x/y z nośnikiem i zdarzeniem),
// zapisywany w trakcie meczu (hak: statystykiMeczu/zbieranie → zbierzMinute) i odkładany po meczu klubu gracza.
// Powtórka nie liczy niczego od nowa — pokazuje dokładnie to, co policzył silnik. Ten sam mecz da się odtworzyć z ziarna
// (P43: ten sam stan gry → ten sam mecz), więc zapis i ponowne rozegranie dają ten sam tor (sprawdza parytet 88).
import type { MeczLive, PunktAkcji } from "../meczNaZywo";
import type { StanGry } from "../types";

export const ZDARZENIA_POWTORKI = ["", "strzal", "gol", "obrona", "slupek", "rozny", "wolny", "karny", "faul", "aut", "spalony"] as const;
/** Minuta powtórki: [minuta, połowa, wynik gosp., wynik gości, …punkty: x, y, indeks nośnika (−1 brak), kod zdarzenia] */
export type MinutaPowtorki = number[];
/** 2.1.23: dane do sceny 3D (to, co scena meczu na żywo czyta z sekwencji minuty) — tylko punkty, które je mają:
 *  [indeks punktu, wysokość piłki h (m), wysokość na końcu hk (m), rodzaj zagrania, v (m/s), podkręcenie, rotacja,
 *   spalony: linia, napastnik, cm, gwizdek (1/0)]; brak wartości = null. */
export type Punkt3D = (number | string | null)[];
/** Kto był na boisku od danej minuty (indeks w minuty) i w jakim ustawieniu — zapis przy zmianie. */
export interface SkladPowtorki { od: number; dom: string[]; gosc: string[]; fd: string; fg: string }
export interface Powtorka { sezon: number; kolejka: number; dom: string; gosc: string; wynik: string; ziarno?: number; ids: string[]; minuty: MinutaPowtorki[]; d3?: Punkt3D[][]; sklady?: SkladPowtorki[] }

declare module "../meczNaZywo" {
  interface MeczLive {
    /** P50: zapis toru piłki minuta po minucie (powtórka) */
    powt?: { ids: string[]; minuty: MinutaPowtorki[]; d3?: Punkt3D[][]; sklady?: SkladPowtorki[] };
  }
}

/** Hak końca minuty: dopisuje tor tej minuty (zaokrąglony do 0,1 pola). */
export function zapiszMinutePowtorki(m: MeczLive, sek: readonly PunktAkcji[]) {
  const P = (m.powt ??= { ids: [], minuty: [] });
  const ix = new Map(P.ids.map((id, i) => [id, i]));
  const w: number[] = [m.min, m.polowa, m.gd, m.gg];
  for (const p of sek) {
    let i = -1; if (p.nosnik) { i = ix.get(p.nosnik) ?? -1; if (i < 0) { i = P.ids.length; P.ids.push(p.nosnik); ix.set(p.nosnik, i); } }
    w.push(Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, i, Math.max(0, ZDARZENIA_POWTORKI.indexOf((p.zdarzenie ?? "") as (typeof ZDARZENIA_POWTORKI)[number])));
  }
  P.minuty.push(w);
  // 2.1.23: dane sceny 3D (wysokość i fizyka piłki, linia spalonego) oraz kto jest na boisku — do odtworzenia minuty w 3D
  const d3: Punkt3D[] = [];
  sek.forEach((p, k) => {
    if (p.h == null && p.hk == null && !p.fiz && !p.spal) return;
    const r1 = (v: number | undefined) => (v == null ? null : Math.round(v * 10) / 10);
    d3.push([k, r1(p.h), r1(p.hk), p.fiz?.r ?? null, r1(p.fiz?.v), p.fiz ? Math.round(p.fiz.k * 100) / 100 : null, p.fiz ? Math.round(p.fiz.t * 100) / 100 : null,
      r1(p.spal?.linia), r1(p.spal?.nap), p.spal ? Math.round(p.spal.cm) : null, p.spal ? (p.spal.gwizdek ? 1 : 0) : null]);
  });
  (P.d3 ??= []).push(d3);
  const ost = P.sklady?.[P.sklady.length - 1];
  const sk: SkladPowtorki = { od: P.minuty.length - 1, dom: [...m.dom.naBoisku], gosc: [...m.gosc.naBoisku], fd: m.dom.formacja, fg: m.gosc.formacja };
  if (!ost || ost.fd !== sk.fd || ost.fg !== sk.fg || ost.dom.join() !== sk.dom.join() || ost.gosc.join() !== sk.gosc.join()) (P.sklady ??= []).push(sk);
}

export const MAKS_POWTOREK = 10;
type ZPowt = StanGry & { powtorki?: Powtorka[] };
export const powtorki = (s: StanGry): Powtorka[] => (s as ZPowt).powtorki ?? [];
/** Po meczu klubu gracza: zapis powtórki (ostatnie MAKS_POWTOREK meczów). */
export function zapiszPowtorke(s: StanGry, m: MeczLive) {
  if ((m.dom.klubId !== s.mojKlub && m.gosc.klubId !== s.mojKlub) || !m.powt?.minuty.length) return;
  const p: Powtorka = { sezon: s.sezon, kolejka: s.kolejka, dom: m.dom.klubId, gosc: m.gosc.klubId, wynik: `${m.gd}:${m.gg}`, ziarno: m.losM0, ids: [...m.powt.ids], minuty: m.powt.minuty.map((x) => [...x]), d3: m.powt.d3?.map((x) => x.map((y) => [...y])), sklady: m.powt.sklady?.map((x) => ({ ...x, dom: [...x.dom], gosc: [...x.gosc] })) };
  const x = s as ZPowt;
  x.powtorki = [p, ...(x.powtorki ?? []).filter((a) => !(a.sezon === p.sezon && a.kolejka === p.kolejka && a.dom === p.dom && a.gosc === p.gosc))].slice(0, MAKS_POWTOREK);
}
export function powtorkaDlaWyniku(s: StanGry, w: { dom: string; gosc: string; gd: number; gg: number }): Powtorka | undefined {
  return powtorki(s).find((p) => p.sezon === s.sezon && p.dom === w.dom && p.gosc === w.gosc && p.wynik === `${w.gd}:${w.gg}`);
}

export interface PunktPowtorki { x: number; y: number; kto?: string; zd: string }
export interface SytuacjaPowtorki { min: number; polowa: number; wynik: string; punkty: PunktPowtorki[]; zdarzenia: string[] }
/** Sytuacja na boisku w danej minucie (indeks w osi czasu). */
export function sytuacja(p: Powtorka, i: number): SytuacjaPowtorki | null {
  const w = p.minuty[i]; if (!w) return null;
  const punkty: PunktPowtorki[] = [];
  for (let j = 4; j + 3 < w.length; j += 4) punkty.push({ x: w[j], y: w[j + 1], kto: w[j + 2] >= 0 ? p.ids[w[j + 2]] : undefined, zd: ZDARZENIA_POWTORKI[w[j + 3]] ?? "" });
  return { min: w[0], polowa: w[1], wynik: `${w[2]}:${w[3]}`, punkty, zdarzenia: [...new Set(punkty.map((x) => x.zd).filter(Boolean))] };
}
/** Oś czasu: indeksy minut z ważnym zdarzeniem (gol, strzał, karny) — do podświetlenia. */
export function wazneMinuty(p: Powtorka): number[] {
  const out: number[] = [];
  p.minuty.forEach((w, i) => { for (let j = 7; j < w.length; j += 4) if ([2, 7].includes(w[j]) || w[j] === 1) { out.push(i); break; } });
  return out;
}

// ——— 2.1.23: stabilne API powtórki dla sceny 3D (sesja 4: ta sama scena i kamery, co mecz na żywo) ———
/** Identyfikator meczu w powtórkach: „sezon|kolejka|gospodarz|gość”. */
export const idPowtorki = (p: Pick<Powtorka, "sezon" | "kolejka" | "dom" | "gosc">) => `${p.sezon}|${p.kolejka}|${p.dom}|${p.gosc}`;
/** Tor piłki minuty jako punkty akcji silnika (PunktAkcji) — wejście sceny 3D (Mecz3D: powtorkaAkcji.sek). */
export function punktyAkcji(p: Powtorka, i: number): PunktAkcji[] {
  const w = p.minuty[i]; if (!w) return [];
  const out: PunktAkcji[] = [];
  for (let j = 4; j + 3 < w.length; j += 4) {
    const pt: PunktAkcji = { x: w[j], y: w[j + 1] };
    if (w[j + 2] >= 0) pt.nosnik = p.ids[w[j + 2]];
    const zd = ZDARZENIA_POWTORKI[w[j + 3]]; if (zd) pt.zdarzenie = zd as PunktAkcji["zdarzenie"];
    out.push(pt);
  }
  for (const e of p.d3?.[i] ?? []) {
    const pt = out[e[0] as number]; if (!pt) continue;
    if (e[1] != null) pt.h = e[1] as number;
    if (e[2] != null) pt.hk = e[2] as number;
    if (e[3] != null) pt.fiz = { r: e[3] as NonNullable<PunktAkcji["fiz"]>["r"], v: e[4] as number, k: e[5] as number, t: e[6] as number };
    if (e[7] != null) pt.spal = { linia: e[7] as number, nap: e[8] as number, cm: e[9] as number, gwizdek: e[10] === 1 };
  }
  return out;
}
/** Kto był na boisku w minucie i (oraz ustawienia drużyn). */
export function skladWMinucie(p: Powtorka, i: number): SkladPowtorki | null {
  let wyn: SkladPowtorki | null = null;
  for (const x of p.sklady ?? []) { if (x.od <= i) wyn = x; else break; }
  return wyn;
}
export interface ZdarzeniePowtorki { i: number; min: number; polowa: number; typ: string; kto?: string }
export interface ToryMinuty { i: number; min: number; polowa: number; wynik: [number, number]; pilka: PunktAkcji[]; naBoisku: { dom: string[]; gosc: string[] } | null; formacja: { dom: string; gosc: string } | null }
export interface PowtorkaMeczuApi { id: string; ziarno?: number; dom: string; gosc: string; wynik: string; zdarzenia: ZdarzeniePowtorki[]; tory: ToryMinuty[] }
/** Powtórka meczu: ziarno (P43), zdarzenia (z toru piłki) i tory minuta po minucie — wystarczy, by scena 3D odtworzyła
 *  dowolną minutę (piłka z wysokością i fizyką zagrania, nośniki, linia spalonego, kto na boisku, ustawienia). */
export function powtorkaMeczu(s: StanGry, idMeczu: string): PowtorkaMeczuApi | null {
  const p = powtorki(s).find((x) => idPowtorki(x) === idMeczu); if (!p) return null;
  const zdarzenia: ZdarzeniePowtorki[] = []; const tory: ToryMinuty[] = [];
  p.minuty.forEach((w, i) => {
    const pilka = punktyAkcji(p, i); const sk = skladWMinucie(p, i);
    for (const q of pilka) if (q.zdarzenie) zdarzenia.push({ i, min: w[0], polowa: w[1], typ: q.zdarzenie, kto: q.nosnik });
    tory.push({ i, min: w[0], polowa: w[1], wynik: [w[2], w[3]], pilka, naBoisku: sk ? { dom: sk.dom, gosc: sk.gosc } : null, formacja: sk ? { dom: sk.fd, gosc: sk.fg } : null });
  });
  return { id: idMeczu, ziarno: p.ziarno, dom: p.dom, gosc: p.gosc, wynik: p.wynik, zdarzenia, tory };
}
/** Lista zapisanych powtórek (id, mecz, wynik) — wejście dla widoku 3D. */
export const listaPowtorek = (s: StanGry) => powtorki(s).map((p) => ({ id: idPowtorki(p), dom: p.dom, gosc: p.gosc, wynik: p.wynik, sezon: p.sezon, kolejka: p.kolejka }));
