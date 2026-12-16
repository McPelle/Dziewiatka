// Pamięć rozmów (w zapisie gry, zwięźle): co trener komu obiecał, kogo chwalił, na kogo krzyczał, kto prosił o transfer.
// Wpływa na ton i treść kolejnych rozmów („Trenerze, mówił pan miesiąc temu, że zagram…”), na nastrój szatni
// (koledzy wiedzą, co się dzieje) i na prasę (przecieki z szatni). Do tego „kształty” ostatnich rozmów —
// strażnik unikalności odrzuca rozmowy zbyt podobne do niedawnych.
import { przyNowejGrze } from "../resetModulow";
import type { StanGry } from "../types";
import { hasz } from "./los";
import { pamiecGlobalna } from "./gramatyka";

export type TypWpisu =
  | "pochwala" | "krytyka" | "obietnica" | "dotrzymana" | "zlamana" | "zart" | "grozba" | "awantura" | "wsparcie"
  | "prosba_transfer" | "podwyzka" | "odmowa" | "kapitan" | "rozmowa" | "przeprosiny";
export interface WpisPamieci { t: TypWpisu; k: number; d?: string; w?: number }
export interface PamiecOsoby {
  w: WpisPamieci[];
  /** sympatia do trenera 0–100 (osobisty stosunek; zaufanie zawodnika to osobno z.relacja) */
  s?: number;
  /** liczba rozmów */
  n?: number;
  /** kształty ostatnich rozmów (hasze) */
  o?: string[];
  /** sezon*100+kolejka ostatniej rozmowy */
  ost?: number;
  /** v2: ile razy rozmawiano o danym temacie (etap wątku: pasje, sprawy prywatne, marzenia, lęki, relacje) */
  t?: Record<string, number>;
  /** v2: fakty z rozmów [temat, kolejka, co] — zaproszenia, obietnice prywatne, zwierzenia (max 12) */
  f?: [string, number, string][];
}
export type TypEcha = "obietnica" | "awantura" | "pochwala" | "grozba" | "transfer" | "podwyzka" | "kapitan" | "zart" | "zlamana" | "kara" | "przeprosiny";
export interface Echo {
  t: TypEcha;
  /** klucz osoby */ z: string;
  /** imię i nazwisko (mianownik) */ im: string;
  k: number;
  /** 0 = nie dla prasy, 1 = czeka na przeciek, 2 = opisane */ pr?: 0 | 1 | 2;
  /** ile razy ktoś w szatni już o tym wspomniał */ u?: number;
  d?: string;
}
export interface StanRozmow {
  p: Record<string, PamiecOsoby>;
  e: Echo[];
  /** globalne kształty ostatnich rozmów */ ks: string[];
  /** licznik wszystkich rozmów (ziarno kolejnych) */ licz: number;
  /** nastrój szatni 0–100 (60 = normalny) */ szatnia: number;
  /** wersja schematu */ v: 1;
  /** v2: relacje w szatni zmienione rozmowami: „idA|idB” → przesunięcie (−100..100; +40 = pogodzeni) */
  rel?: Record<string, number>;
  /** v2: pamięć dziennikarzy: klucz dziennikarza → [kolejka, kategoria, cytat, kontekst][] (max 6) */
  dz?: Record<string, [number, string, string, string][]>;
  /** v2: deklaracje trenera na konferencjach do rozliczenia: [kolejka, typ, cytat, rozliczona 0/1][] (max 10) */
  obK?: [number, string, string, number][];
  /** 2.0.1: hasze 32-bit pełnych tekstów rozmów — strażnik unikalności (generatorRozmow/unikat.ts): trójki haszy jako base64 (16 znaków), FIFO z limitem */
  uhB?: string;
  /** 2.0.1: 0–2 hasze czekające na pełną trójkę */
  uhR?: number[];
  /** stary format strażnika (przed zwartym zapisem) — migrowany przy pierwszym użyciu */
  uh?: number[];
  /** 2.0.1: ile tekstów przeszło przez strażnika (licznik całego zapisu) */
  uhN?: number;
}

const MAX_WPISOW = 14, MAX_OSOB = 400, MAX_ECH = 24, MAX_KSZT_OS = 10, MAX_KSZT_GL = 80;
export const kolNr = (s: StanGry) => s.sezon * 100 + s.kolejka;

/** Migracja/strażnik: tworzy pamięć w starych zapisach, przenosi stare obietnice, przycina rozmiary. Wołać przy wczytaniu. */
export function zapewnijPamiecRozmow(s: StanGry): StanRozmow {
  const x = s as StanGry & { pamiecRozmow?: StanRozmow };
  let p = x.pamiecRozmow;
  if (!p || typeof p !== "object") p = x.pamiecRozmow = { p: {}, e: [], ks: [], licz: 0, szatnia: 60, v: 1 };
  p.p ??= {}; p.e ??= []; p.ks ??= []; p.licz ??= 0; p.szatnia ??= 60; p.v = 1;
  // stare obietnice z zawodników → pamięć
  for (const id of s.kluby?.[s.mojKlub]?.zawodnicy ?? []) {
    const z = s.zawodnicy[id];
    if (z?.obietnica) {
      const po = (p.p["z:" + id] ??= { w: [] });
      if (!po.w.some((w) => w.t === "obietnica" && w.d === z.obietnica!.typ)) po.w.push({ t: "obietnica", k: z.obietnica.doKolejki - (z.obietnica.typ === "minuty" ? 4 : 10), d: z.obietnica.typ });
    }
  }
  // przycinanie
  for (const [k, po] of Object.entries(p.p)) {
    if (!po || !Array.isArray(po.w)) { delete p.p[k]; continue; }
    if (po.w.length > MAX_WPISOW) po.w = po.w.slice(-MAX_WPISOW);
    if (po.o && po.o.length > MAX_KSZT_OS) po.o = po.o.slice(-MAX_KSZT_OS);
  }
  const klucze = Object.keys(p.p);
  if (klucze.length > MAX_OSOB) klucze.sort((a, b) => (p!.p[a].ost ?? 0) - (p!.p[b].ost ?? 0)).slice(0, klucze.length - MAX_OSOB).forEach((k) => delete p!.p[k]);
  if (p.e.length > MAX_ECH) p.e = p.e.slice(-MAX_ECH);
  if (p.ks.length > MAX_KSZT_GL) p.ks = p.ks.slice(-MAX_KSZT_GL);
  // v2 (studio rozmów): pola opcjonalne — stare zapisy dostają je puste, nowe są przycinane
  p.rel ??= {}; p.dz ??= {}; p.obK ??= [];
  for (const [k, l] of Object.entries(p.dz)) { if (!Array.isArray(l)) delete p.dz[k]; else if (l.length > 6) p.dz[k] = l.slice(-6); }
  if (Object.keys(p.dz).length > 40) for (const k of Object.keys(p.dz).slice(0, Object.keys(p.dz).length - 40)) delete p.dz[k];
  if (p.obK.length > 10) p.obK = p.obK.slice(-10);
  const rk = Object.keys(p.rel); if (rk.length > 120) for (const k of rk.slice(0, rk.length - 120)) delete p.rel[k];
  for (const po of Object.values(p.p)) { if (po.f && po.f.length > 12) po.f = po.f.slice(-12); }
  return p;
}

export function pamiecOsoby(s: StanGry, klucz: string): PamiecOsoby {
  const p = zapewnijPamiecRozmow(s);
  return (p.p[klucz] ??= { w: [] });
}
export function zapamietaj(s: StanGry, klucz: string, t: TypWpisu, d?: string, w?: number) {
  const po = pamiecOsoby(s, klucz);
  po.w.push({ t, k: kolNr(s), d, w });
  if (po.w.length > MAX_WPISOW) po.w.shift();
}
export const sympatia = (s: StanGry, klucz: string) => pamiecOsoby(s, klucz).s ?? 55;
export function zmienSympatie(s: StanGry, klucz: string, d: number) { const po = pamiecOsoby(s, klucz); po.s = Math.max(0, Math.min(100, (po.s ?? 55) + d)); }
export const szatnia = (s: StanGry) => zapewnijPamiecRozmow(s).szatnia;
export function zmienSzatnie(s: StanGry, d: number) { const p = zapewnijPamiecRozmow(s); p.szatnia = Math.max(0, Math.min(100, p.szatnia + d)); }

/** v2: etap wątku (ile razy już rozmawiano o temacie) i fakty z rozmów. */
export const etapTematu = (po: PamiecOsoby, t: string) => po.t?.[t] ?? 0;
export function zaliczTemat(po: PamiecOsoby, t: string) { (po.t ??= {})[t] = (po.t[t] ?? 0) + 1; const kl = Object.keys(po.t); if (kl.length > 24) delete po.t[kl[0]]; }
export function dodajFakt(po: PamiecOsoby, temat: string, k: number, co: string) { (po.f ??= []).push([temat, k, co]); if (po.f.length > 12) po.f.shift(); }
export function fakt(po: PamiecOsoby, temat: string, co?: string): [string, number, string] | undefined {
  for (let i = (po.f ?? []).length - 1; i >= 0; i--) { const f = po.f![i]; if (f[0] === temat && (co == null || f[2] === co)) return f; }
  return undefined;
}
export function usunFakt(po: PamiecOsoby, temat: string, co: string) { if (po.f) po.f = po.f.filter((f) => !(f[0] === temat && f[2] === co)); }
/** Relacja dwóch osób zmieniona rozmowami (klucz symetryczny). */
export const kluczRel = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
export function relacjaZmiana(s: StanGry, a: string, b: string): number { return zapewnijPamiecRozmow(s).rel?.[kluczRel(a, b)] ?? 0; }
export function zmienRelacje(s: StanGry, a: string, b: string, d: number) { const p = zapewnijPamiecRozmow(s); const k = kluczRel(a, b); (p.rel ??= {})[k] = Math.max(-100, Math.min(100, (p.rel[k] ?? 0) + d)); }

/** Ostatni wpis danego typu (opcjonalnie z detalem). */
export function ostatni(po: PamiecOsoby, t: TypWpisu | TypWpisu[], d?: string): WpisPamieci | undefined {
  const tt = Array.isArray(t) ? t : [t];
  for (let i = po.w.length - 1; i >= 0; i--) if (tt.includes(po.w[i].t) && (d == null || po.w[i].d === d)) return po.w[i];
  return undefined;
}
export const ile = (po: PamiecOsoby, t: TypWpisu) => po.w.filter((w) => w.t === t).length;

/** Echo w świecie: szatnia i prasa mogą wrócić do sprawy później. */
export function dodajEcho(s: StanGry, e: Omit<Echo, "k">, kolejka?: number) {
  const p = zapewnijPamiecRozmow(s);
  p.e.push({ ...e, k: kolejka ?? kolNr(s) });
  if (p.e.length > MAX_ECH) p.e.shift();
}
/** Świeże echa (ostatnie ~5 kolejek), z pominięciem dotyczących danej osoby. */
export function swiezeEcha(s: StanGry, bezKlucza?: string, okno = 5): Echo[] {
  const teraz = kolNr(s);
  return zapewnijPamiecRozmow(s).e.filter((e) => e.z !== bezKlucza && teraz - e.k <= okno && (e.u ?? 0) < 3);
}

/** Opis czasu po polsku (alternatywy gramatyki): „w zeszłym tygodniu”, „miesiąc temu”… */
export function kiedy(teraz: number, wtedy: number): string {
  const ds = Math.floor(teraz / 100) - Math.floor(wtedy / 100);
  if (ds >= 1) return ds === 1 ? "[w zeszłym sezonie|rok temu|jeszcze w poprzednim sezonie]" : "[parę sezonów temu|dawno temu]";
  const d = teraz - wtedy;
  if (d <= 0) return "[parę dni temu|w tym tygodniu|dopiero co]";
  if (d === 1) return "[w zeszłym tygodniu|tydzień temu|przed ostatnim meczem]";
  if (d === 2) return "[dwa tygodnie temu|z dwa tygodnie temu]";
  if (d === 3) return "[trzy tygodnie temu|jakieś trzy tygodnie temu]";
  if (d <= 5) return "[miesiąc temu|jakiś miesiąc temu|dobry miesiąc temu]";
  if (d <= 9) return "[ze dwa miesiące temu|półtora miesiąca temu|dawno już]";
  return "[na początku rundy|na starcie sezonu|kawał czasu temu]";
}

// ——— strażnik unikalności ———
/** Kształt rozmowy: typ otwarcia + miejsce + kolejność tematów + zamknięcie. */
export function ksztalt(cz: string[]): string { return hasz(cz.join("|")); }
export function czyKsztaltSwiezy(s: StanGry, klucz: string, k: string): boolean {
  const p = zapewnijPamiecRozmow(s);
  return !(p.p[klucz]?.o ?? []).includes(k) && !p.ks.slice(-25).includes(k);
}
export function zapiszKsztalt(s: StanGry, klucz: string, k: string) {
  const p = zapewnijPamiecRozmow(s); const po = pamiecOsoby(s, klucz);
  (po.o ??= []).push(k); if (po.o.length > MAX_KSZT_OS) po.o.shift();
  p.ks.push(k); if (p.ks.length > MAX_KSZT_GL) p.ks.shift();
  po.n = (po.n ?? 0) + 1; po.ost = kolNr(s); p.licz++;
}

// podobieństwo otwarć (sesja): trigramy słów
const ostatnieOtwarcia: { klucz: string; tri: Set<string> }[] = [];
const trigramy = (t: string) => { const w = t.toLowerCase().replace(/[^\p{L}\s]/gu, " ").split(/\s+/).filter(Boolean); const s = new Set<string>(); for (let i = 0; i + 2 < w.length; i++) s.add(w[i] + " " + w[i + 1] + " " + w[i + 2]); if (w.length < 3) s.add(w.join(" ")); return s; };
export function podobienstwo(a: Set<string>, b: Set<string>): number { if (!a.size || !b.size) return 0; let n = 0; for (const x of a) if (b.has(x)) n++; return n / (a.size + b.size - n); }
/** Czy otwarcie jest zbyt podobne do niedawnych (globalnie i u tej osoby)? */
export function otwarcieZbytPodobne(klucz: string, tekst: string, prog = 0.34): boolean {
  const t = trigramy(tekst);
  for (const o of ostatnieOtwarcia.slice(-60)) { const p = podobienstwo(t, o.tri); if (p >= 0.92 || (o.klucz === klucz && p >= prog)) return true; }
  return false;
}
/** Nowy świat (nowaGra): pamięć sesji rozmów zaczyna od zera — teksty nowej gry nie zależą od gry rozegranej wcześniej w tym samym procesie. */
export function wyczyscPamiecSesjiRozmow() { ostatnieOtwarcia.length = 0; pamiecGlobalna.wyczysc(); }
export function zapiszOtwarcie(klucz: string, tekst: string) { ostatnieOtwarcia.push({ klucz, tri: trigramy(tekst) }); if (ostatnieOtwarcia.length > 300) ostatnieOtwarcia.shift(); }
export const _trigramy = trigramy;
przyNowejGrze(() => { ostatnieOtwarcia.length = 0; }); // łatka 1.14: otwarcia poprzedniej gry nie zmieniają tekstów nowej
