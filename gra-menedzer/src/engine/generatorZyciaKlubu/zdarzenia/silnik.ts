// Silnik zdarzeń klubowych: codziennie (z zycieKlubuDnia) odpala kroki łańcuchów, zdarzenia o stałej dacie (święta,
// terminy ustawowe) i — z prawdopodobieństwem zależnym od szczebla — jedno zdarzenie losowe z katalogu, którego warunki
// (szczebel, ustrój, miesiąc, stan klubu) są spełnione i które nie wystąpiło w ostatnich tygodniach/miesiącach.
// Decyzje zdarzeń idą przez wspólny mechanizm studia (pamięć, UI, wariant domyślny bez dryfu symulacji).
// Determinizm: (klub, sezon, dzień, kod) → Los. Wpisy trafiają do kroniki sezonu (st.kronika).
import { Los } from "../../generatorSwiata/los";
import { nrDnia } from "../../extranet";
import type { StanGry } from "../../types";
import { DODATKOWE_DECYZJE, type Efekty, type X } from "../decyzje";
import { kontekstZycia } from "../kontekst";
import { osobyKlubu } from "../ludzie";
import type { DecyzjaZycia, StanZyciaKlubu, WpisKroniki } from "../typy";
import { ustrojKlubu } from "../ustroj";
import type { Dalej, Dane, DefZd, XZ } from "./typy";

let KATALOG: DefZd[] = [];
const MAPA = new Map<string, DefZd>();
/** Rejestracja katalogu (zdarzenia/index.ts). */
export function zarejestrujZdarzenia(lista: DefZd[]) {
  for (const d of lista) { if (MAPA.has(d.kod)) throw new Error(`Zdarzenie zdublowane: ${d.kod}`); MAPA.set(d.kod, d); }
  KATALOG = [...KATALOG, ...lista];
}
export const katalogZdarzen = () => KATALOG;
export const defZdarzenia = (kod: string) => MAPA.get(kod);

export interface ApiStudia { wiad: (t: string, wymus?: boolean) => boolean; budzet: () => number; zastosuj: (ef: Efekty, domyslna: boolean) => void }

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const SZANSA: Record<string, number> = { elita: 0.55, centralny: 0.5, trzecia: 0.46, regionalny: 0.46, gminny: 0.42 };
/** Domyślny odstęp (dni), zanim to samo zdarzenie może wrócić. */
export const CD_DOMYSLNY = 150;
const MAX_DEC = 2;

export function budujXZ(x: X, dane: Dane = {}): XZ | null {
  const u = ustrojKlubu(x.s, x.k.id); if (!u) return null;
  const kadra = x.k.zawodnicy.map((id) => x.s.zawodnicy[id]).filter((z): z is NonNullable<typeof z> => !!z);
  return { ...x, u, kadra, dzien: x.s.licznikDni ?? 0, dane };
}

/** Czy zdarzenie pasuje do klubu (szczebel, ustrój, miesiąc, warunek). Bez cooldownu. */
export function pasuje(def: DefZd, x: XZ, krok = false): boolean {
  if (def.sz && !def.sz.includes(x.c.szczebel)) return false;
  if (def.forma && !def.forma.includes(x.u.forma)) return false;
  if (!krok && def.mies && !def.mies.includes(x.c.miesiac)) return false;
  try { if (def.kiedy && !def.kiedy(x)) return false; } catch { return false; }
  return true;
}
const waga = (def: DefZd, x: XZ) => { try { return typeof def.waga === "function" ? def.waga(x) : def.waga ?? 1; } catch { return 0; } };
const wolne = (def: DefZd, st: StanZyciaKlubu, dzien: number) => (st.cdz?.[def.kod] ?? -9999) + (def.cd ?? CD_DOMYSLNY) <= dzien;

export function doKroniki(st: StanZyciaKlubu, s: StanGry, w: Omit<WpisKroniki, "d" | "sezon" | "data"> & { data?: string }) {
  st.kronika ??= [];
  const dzien = s.licznikDni ?? 0;
  st.kronika.unshift({ d: dzien, sezon: s.sezon, data: w.data ?? iso(kontekstZycia(s, s.mojKlub)?.data ?? new Date()), kod: w.kod, kat: w.kat, ikona: w.ikona, tekst: w.tekst.slice(0, 420), waga: w.waga, ...(w.decyzja ? { decyzja: true } : {}) });
  przytnijKronike(st, s.sezon);
}
/** Kronika: cały bieżący sezon (do 320 wpisów) + najważniejsze 50 z poprzedniego. */
export function przytnijKronike(st: StanZyciaKlubu, sezon: number) {
  const k = st.kronika ?? [];
  const biez = k.filter((w) => w.sezon >= sezon).slice(0, 320);
  const pop = k.filter((w) => w.sezon === sezon - 1);
  const popW = pop.length > 50 ? pop.filter((w) => w.waga >= 2).slice(0, 50) : pop;
  st.kronika = [...biez, ...popW];
}

function tekstZ(def: DefZd, x: XZ, los: Los): { t: string; dane: Dane; osoby: string[] } | null {
  let r: ReturnType<DefZd["tekst"]> = null;
  try { r = def.tekst(x, los); } catch (e) { console.warn("Zdarzenia klubowe: błąd tekstu", def.kod, e); return null; }
  if (!r) return null;
  const o = typeof r === "string" ? { t: r } : r;
  const t = o.t.replace(/\s+/g, " ").trim();
  if (!t) return null;
  return { t, dane: { ...x.dane, ...(o.dane ?? {}) }, osoby: o.osoby ?? [] };
}

function zaplanuj(st: StanZyciaKlubu, dalej: Dalej | null | undefined, dzien: number, dane: Dane, los: Los) {
  if (!dalej || !MAPA.has(dalej.kod)) return;
  if (dalej.szansa != null && !los.szansa(dalej.szansa)) return;
  st.lancuchy ??= [];
  if (st.lancuchy.length >= 14) return;
  st.lancuchy.push({ kod: dalej.kod, d: dzien + los.int(dalej.za[0], dalej.za[1]), start: dzien, dane });
}

/** Odpala zdarzenie: tekst → (decyzja) → skutki wewnętrzne → kronika → (skrzynka) → kolejny krok. Zwraca true, gdy się odbyło. */
function odpal(def: DefZd, x0: XZ, api: ApiStudia, los: Los, data?: string): boolean {
  const x: XZ = { ...x0, kod: def.kod };
  const { s, st, dzien } = x;
  const r = tekstZ(def, x, los); if (!r) return false;
  // zero powtórek: ten sam tekst w ostatnich 200 dniach — pomiń
  if ((st.kronika ?? []).some((w) => w.tekst === r.t && dzien - w.d < 200)) return false;
  const xd: XZ = { ...x, dane: r.dane };
  let dz = null as ReturnType<NonNullable<DefZd["dec"]>>;
  if (def.dec) {
    const wolnySlot = st.decyzje.length < MAX_DEC && !st.decyzje.some((d) => d.kod.startsWith("zd:")) && (st.cdz?._dec ?? -999) + 9 <= dzien
      && (st.wiadTydz ?? 0) < 4; // ogłoszenie decyzji przechodzi poza limitem tygodnia (LIMIT_TYG = 3) — nie dokładamy go do pełnego tygodnia
    if (!wolnySlot) return false; // decyzyjne zdarzenie poczeka na wolne miejsce
    try { dz = def.dec(xd, r.dane); } catch (e) { console.warn("Zdarzenia klubowe: błąd decyzji", def.kod, e); dz = null; }
    if (!dz) return false;
  }
  st.cdz ??= {};
  st.cdz[def.kod] = dzien;
  for (const [k, v] of Object.entries(r.dane)) if ((k === "z" || k === "z2") && v) st.cdz[`p:${def.kod}:${v}`] = dzien;
  if (def.ef) api.zastosuj(def.ef, true);
  doKroniki(st, s, { kod: def.kod, kat: def.kat, ikona: def.ikona, tekst: r.t, waga: dz ? 3 : def.wazne ?? 1, ...(data ? { data } : {}) });
  if (dz) {
    st.cdz._dec = dzien; st.licznik++;
    const d: DecyzjaZycia = { id: `ZD${s.sezon}-${st.licznik}`, kod: `zd:${def.kod}`, tytul: dz.tytul, tekst: r.t, ikona: def.ikona, opcje: dz.opcje.map((o) => ({ id: o.id, etykieta: o.et, ...(o.opis ? { opis: o.opis } : {}) })), domyslna: dz.dom, termin: dzien + Math.max(2, dz.termin ?? 4), osoby: r.osoby, dane: r.dane, start: dzien };
    st.decyzje.push(d);
    api.wiad(`📌 ${d.tytul} — czeka na Twoją decyzję (Więcej → Życie klubu).`, true);
  } else if ((def.wazne ?? 1) >= 3 && api.budzet() >= 1) api.wiad(`${EMO[def.kat] ?? "•"} ${r.t}`);
  const dl = typeof def.dalej === "function" ? def.dalej(xd, los, r.dane) : def.dalej;
  if (!dz) zaplanuj(st, dl, dzien, r.dane, los);
  return true;
}

const EMO: Record<string, string> = { wladze: "🏛", urzedy: "📑", gmina: "🏛", kibice: "📣", stadion: "🏟", spolecznosc: "🤝", swieta: "🎄", sponsorzy: "🤝", media: "📰", szatnia: "👕", rodzina: "💍", nizsze: "🚐", oboz: "⛺", historia: "📜" };

/** Dzienny krok zdarzeń klubowych (wołany z zycieKlubuDnia po kalendarzu klubu). */
export function zdarzeniaDnia(x0: X, api: ApiStudia): void {
  const x = budujXZ(x0); if (!x) return;
  const { s, st, c, dzien } = x;
  st.cdz ??= {}; st.lancuchy ??= []; st.kronika ??= []; st.mier ??= { wiz: 50, gmina: 50, trybuny: 50 };
  przytnijKronike(st, s.sezon);
  // mierniki wolno wracają do środka (wizerunek, relacje z samorządem i kibicami „zapominają”)
  for (const k of ["wiz", "gmina", "trybuny"] as const) st.mier[k] = Math.round((st.mier[k] + (50 - st.mier[k]) * 0.008) * 10) / 10;
  // 1) kroki łańcuchów
  for (const l of [...st.lancuchy].sort((a, b) => a.d - b.d)) {
    if (l.d > dzien) continue;
    st.lancuchy = st.lancuchy.filter((q) => q !== l);
    const def = MAPA.get(l.kod); if (!def) continue;
    const xl: XZ = { ...x, dane: l.dane };
    if (!pasuje(def, xl, true)) continue;
    // krok z decyzją, gdy nie ma miejsca — przesuń o 2 dni (najwyżej 3 tygodnie od startu)
    if (!odpal(def, xl, api, new Los("zd-krok", s.mojKlub, l.kod, l.start, dzien), undefined) && def.dec && dzien - l.start < 40) st.lancuchy.push({ ...l, d: dzien + 2 });
  }
  // 2) stałe daty (święta, terminy ustawowe)
  const rok = c.data.getFullYear();
  for (const def of KATALOG) {
    if (!def.daty || def.krok) continue;
    let daty: Date[] = [];
    try { daty = [...def.daty(rok - 1), ...def.daty(rok)]; } catch { daty = []; }
    for (const d of daty) {
      const nr = nrDnia(d); if (nr > c.nr || c.nr - nr > 3) continue;
      const klucz = `${def.kod}@${iso(d)}`;
      if (st.cdz[klucz] != null) continue;
      st.cdz[klucz] = dzien;
      if (!pasuje(def, x, true)) continue;
      odpal(def, x, api, new Los("zd-data", s.mojKlub, def.kod, iso(d)), iso(d));
    }
  }
  // 3) jedno zdarzenie losowe dnia
  const los = new Los("zd-dzien", s.mojKlub, s.sezon, dzien);
  const p = (SZANSA[c.szczebel] ?? 0.45) * (c.dniDoMeczu === 0 ? 0.45 : 1) * (c.okres ? 1.15 : 1);
  if (los.szansa(p)) {
    const wczoraj = new Set((st.kronika ?? []).filter((w) => dzien - w.d <= 1).map((w) => w.kat));
    const pula = KATALOG.filter((d) => !d.krok && !d.daty && !wczoraj.has(d.kat) && wolne(d, st, dzien) && pasuje(d, x));
    for (let i = 0; i < 4 && pula.length; i++) {
      const def = los.wazone(pula, (d) => waga(d, x));
      if (!def || waga(def, x) <= 0) break;
      if (odpal(def, x, api, new Los("zd", s.mojKlub, s.sezon, dzien, def.kod))) break;
      pula.splice(pula.indexOf(def), 1);
    }
  }
  // porządki: stare klucze dat (ponad rok)
  for (const [k, v] of Object.entries(st.cdz)) if ((k.includes("@") || k.startsWith("p:")) && dzien - v > 420) delete st.cdz[k];
}

/** Skutek decyzji zdarzenia (adapter do wspólnego mechanizmu decyzji studia). */
DODATKOWE_DECYZJE.push({
  kod: "zd", ikona: "pinezka", waga: () => 0, zbuduj: () => null,
  skutek: (x0, d, opcja, los) => {
    const def = MAPA.get(d.kod.slice(3)); const x = budujXZ(x0, d.dane);
    if (!def?.dec || !x) return { tekst: "Sprawa wygasła.", ef: {} };
    const dz = def.dec(x, d.dane); const op = dz?.opcje.find((o) => o.id === opcja) ?? dz?.opcje.find((o) => o.id === dz.dom);
    if (!dz || !op) return { tekst: "Sprawa wygasła.", ef: {} };
    let ef: Efekty = {}; let tekst = "";
    try { ef = typeof op.ef === "function" ? op.ef(x, los) : op.ef ?? {}; tekst = typeof op.wynik === "function" ? op.wynik(x, los) : op.wynik; } catch (e) { console.warn("Zdarzenia klubowe: błąd skutku", d.kod, e); }
    zaplanuj(x.st, op.dalej, x.dzien, d.dane, los);
    return { tekst: tekst.replace(/\s+/g, " ").trim(), ef };
  },
});

// ——— UI / kalendarz ———
export interface WpisKalendarzaZycia { data: Date; ikona: string; tekst: string; waga: number }
/** Terminy życia klubu na najbliższe miesiące: stałe daty zdarzeń pasujących do klubu + zaplanowane kroki łańcuchów. */
export function terminyZdarzen(s: StanGry, odRok: number, doRok: number): WpisKalendarzaZycia[] {
  const k = s.kluby[s.mojKlub]; if (!k) return [];
  const c = kontekstZycia(s, s.mojKlub); if (!c) return [];
  const st = (s as StanGry & { zycieKlubu?: StanZyciaKlubu }).zycieKlubu;
  const x0: X = { s, c, k, osoby: osobyKlubu(s, s.mojKlub, st ?? null), st: st ?? { wersja: 1, klubId: s.mojKlub, ostatniDzien: -1, licznik: 0, tydzien: -1, wiadTydz: 0, decyzje: [], pamiec: [], relacje: {}, sympatia: {}, zaliczone: {}, nastroj: 60, dziennik: [] } };
  const x = budujXZ(x0); if (!x) return [];
  const out: WpisKalendarzaZycia[] = [];
  for (const def of KATALOG) {
    if (!def.daty || !def.nazwa) continue;
    if (!pasuje(def, x, true)) continue;
    for (let r = odRok; r <= doRok; r++) { try { for (const d of def.daty(r)) out.push({ data: d, ikona: EMO[def.kat] ?? "•", tekst: def.nazwa, waga: def.wazne ?? 1 }); } catch { /* pomiń */ } }
  }
  const dzis = s.licznikDni ?? 0;
  for (const l of st?.lancuchy ?? []) {
    const def = MAPA.get(l.kod); if (!def?.nazwa) continue;
    const d = new Date(c.data); d.setDate(d.getDate() + (l.d - dzis));
    out.push({ data: d, ikona: EMO[def.kat] ?? "•", tekst: `${def.nazwa} (planowo)`, waga: def.wazne ?? 1 });
  }
  return out;
}
