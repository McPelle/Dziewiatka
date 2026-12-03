// generatorAwansowSpadkow — wydarzenia sezonu: walkowery i wykluczenia w trakcie rozgrywek (wszystkie grupy ścieżki), dziennik
// baraży (dogrywka i karne, także baraże drużyn AI), terminy baraży w kalendarzu, medale i trofea za miejsca na podium.
// Stan trzymany w polu `s.wydarzeniaLigowe` (opcjonalne — stare zapisy działają bez migracji).
//
// Przepisy:
//  • walkower (nieprzybycie / brak składu) — weryfikacja 3:0 dla rywala przez Wydział Gier ZPN (PZPN IX/140; regulaminy ZPN),
//  • drużyna, która z własnej winy nie rozegra trzech meczów, zostaje skreślona z rozgrywek (regulaminy rozgrywek ZPN — zapis
//    o wycofaniu/skreśleniu drużyny, np. K-PZPN, WMZPN, OZPN; PZPN IX/140 § 19); skreślenie w rundzie jesiennej — wyniki
//    z jej udziałem anuluje się, w rundzie wiosennej — pozostałe mecze weryfikuje się jako walkowery 3:0 dla rywali,
//    a drużyna zajmuje ostatnie miejsce i jest pierwszym spadkowiczem (uchwała PZPN XII/183).
import type { Liga, StanGry } from "../types";

export interface WpisBarazu { sezon: number; liga: string; etap: string; dom: string; gosc: string; wynik: string; zwyciezca: string; dogrywka: boolean; karne: boolean; gracza?: boolean }
interface Skreslenie { id: string; liga: string; od: number; jesien: boolean }
export interface WydarzeniaLigowe { sezon: number; walkowery: Record<string, number>; skresleni: Skreslenie[]; baraze: WpisBarazu[]; barazePoprz?: WpisBarazu[] }

type StanW = StanGry & { wydarzeniaLigowe?: WydarzeniaLigowe };

/** Stan wydarzeń bieżącego sezonu (nowy sezon — zeruje liczniki; dziennik baraży poprzedniego sezonu zostaje do wglądu). */
export function wydarzenia(s: StanGry): WydarzeniaLigowe {
  const w = (s as StanW).wydarzeniaLigowe;
  if (w && w.sezon === s.sezon) return w;
  const nowy: WydarzeniaLigowe = { sezon: s.sezon, walkowery: {}, skresleni: [], baraze: [], barazePoprz: w?.baraze?.length ? w.baraze : w?.barazePoprz };
  (s as StanW).wydarzeniaLigowe = nowy;
  return nowy;
}

/** Zapis baraży rozstrzygniętego w silniku (`barazZpn`, baraż 13. drużyn) — do dziennika „Baraże sezonu” i kalendarza. */
export function zapiszBaraz(s: StanGry, wpis: Omit<WpisBarazu, "sezon" | "dogrywka" | "karne">): void {
  const dogrywka = /dogr/.test(wpis.wynik), karne = /k\.\s?\d/.test(wpis.wynik);
  // baraże rozgrywane w nowySezon należą jeszcze do sezonu, który się kończy
  const w = wydarzenia(s);
  w.baraze = [...w.baraze, { ...wpis, sezon: s.sezon, dogrywka, karne }].slice(-60);
}

/** Dziennik baraży do UI: bieżący sezon albo — tuż po przejściu sezonu — poprzedni. */
export function dziennikBarazy(s: StanGry): WpisBarazu[] {
  const w = (s as StanW).wydarzeniaLigowe; if (!w) return [];
  return w.baraze.length ? w.baraze : w.barazePoprz ?? [];
}

const RODZAJ_AC = /Klasa [ABC]\b|klasa [ABC]\b/;
const szansa = (p: number) => Math.random() < p;

/** Po rozegraniu kolejki `r` ligi `liga`: losowe walkowery w klasach A–C (poza meczami gracza — jego ligę obsługuje
 *  realia.ts), licznik walkowerów, skreślenie po trzecim, weryfikacja meczów drużyn skreślonych. Zwraca komunikaty
 *  dla gracza (tylko jego liga). */
export function poKolejceLigi(s: StanGry, liga: Liga, r: number): string[] {
  const out: string[] = [];
  if (!RODZAJ_AC.test(liga.nazwa) && liga.poziom < 7) return out;
  const w = wydarzenia(s);
  const wyniki = liga.wyniki[r] ?? [];
  const moja = liga.kluby.includes(s.mojKlub);
  const pol = Math.ceil(liga.terminarz.length / 2);
  // 1) mecze drużyn skreślonych wcześniej
  for (const sk of w.skresleni) if (sk.liga === liga.nazwa) for (const m of wyniki) if (m.dom === sk.id || m.gosc === sk.id) {
    if (sk.jesien) { m.gd = 0; m.gg = 0; m.anulowany = true; } else { m.gd = m.dom === sk.id ? 0 : 3; m.gg = m.dom === sk.id ? 3 : 0; }
    m.walkower = true;
  }
  // 2) losowy walkower w innej grupie niż gracza (w jego grupie — realia.ts)
  if (!moja && szansa(0.04)) {
    const kand = wyniki.filter((m) => !m.walkower && !m.anulowany && m.dom !== s.mojKlub && m.gosc !== s.mojKlub);
    const m = kand.length ? kand[Math.floor(Math.random() * kand.length)] : undefined;
    if (m) { m.gd = 3; m.gg = 0; m.walkower = true; }
  }
  // 3) licznik walkowerów przegranych z własnej winy (bez skreślonych) i skreślenie po trzecim
  for (const m of wyniki) {
    if (!m.walkower || m.anulowany) continue;
    const winny = m.gd === 3 && m.gg === 0 ? m.gosc : m.gd === 0 && m.gg === 3 ? m.dom : null;
    // drużyna wycofana przez realia5 (lista 2, #23) w lidze gracza — jej walkowery to skutek wycofania, nie nieprzybycia
    const wycofRealia = (s as unknown as { _lista2i?: { wycof?: { id: string; sezon: number } } })._lista2i?.wycof;
    if (!winny || winny === s.mojKlub || w.skresleni.some((x) => x.id === winny) || (wycofRealia?.sezon === s.sezon && wycofRealia.id === winny)) continue;
    const ile = (w.walkowery[winny] = (w.walkowery[winny] ?? 0) + 1);
    const nazwa = s.kluby[winny]?.nazwa ?? winny;
    if (ile >= 3) {
      const jesien = r < pol;
      w.skresleni.push({ id: winny, liga: liga.nazwa, od: r + 1, jesien });
      if (jesien) for (const kol of liga.wyniki) for (const x of kol ?? []) if (x.dom === winny || x.gosc === winny) { x.gd = 0; x.gg = 0; x.walkower = true; x.anulowany = true; }
      if (moja) out.push(`⛔ Wydział Gier: ${nazwa} nie stawił się po raz trzeci — drużyna skreślona z rozgrywek ${liga.nazwa}. ${jesien ? "Runda jesienna: wszystkie wyniki z jej udziałem anulowane." : "Runda wiosenna: pozostałe mecze zweryfikowane jako walkowery 3:0 dla rywali."} Zajmie ostatnie miejsce i będzie pierwszym spadkowiczem (regulamin ZPN, PZPN XII/183).`);
    } else if (moja) out.push(`📋 Walkower nr ${ile} dla ${nazwa} w tym sezonie (${ile === 2 ? "jeszcze jeden — i skreślenie z rozgrywek" : "Wydział Gier: kara finansowa i zwrot kosztów gospodarzowi"}).`);
  }
  return out;
}

/** Czy klub został skreślony z rozgrywek w tym sezonie (do opisu tabeli). */
export function skreslony(s: StanGry, id: string): boolean {
  return !!(s as StanW).wydarzeniaLigowe?.skresleni.some((x) => x.id === id && (s as StanW).wydarzeniaLigowe!.sezon === s.sezon);
}

/** Medale i trofea za miejsca 1–3 (do ceremonii i opisu): kolor, liczba medali, trofeum, źródło. */
export function medaleLigi(poziom: number): { miejsce: 1 | 2 | 3; kolor: "złote" | "srebrne" | "brązowe"; medali: number; trofeum?: string; zrodlo: string }[] {
  if (poziom === 1) return [
    { miejsce: 1, kolor: "złote", medali: 45, trofeum: "Puchar Mistrza Polski", zrodlo: "Regulamin Ekstraklasy (III/45), art. 6" },
    { miejsce: 2, kolor: "srebrne", medali: 45, zrodlo: "Regulamin Ekstraklasy (III/45), art. 6" },
    { miejsce: 3, kolor: "brązowe", medali: 45, zrodlo: "Regulamin Ekstraklasy (III/45), art. 6" },
  ];
  const zr = poziom <= 4 ? "Regulamin 1., 2. i 3. Ligi 2026/27 (PZPN VI/78) — nagrody PZPN dla drużyn z podium" : "regulamin rozgrywek ZPN 2026/27 — puchar i dyplomy/medale dla drużyn z podium";
  const n = poziom <= 4 ? 40 : 30;
  return [
    { miejsce: 1, kolor: "złote", medali: n, trofeum: poziom <= 4 ? "Puchar za zwycięstwo w lidze" : "Puchar mistrza ligi (ZPN)", zrodlo: zr },
    { miejsce: 2, kolor: "srebrne", medali: n, zrodlo: zr },
    { miejsce: 3, kolor: "brązowe", medali: n, zrodlo: zr },
  ];
}

/** Terminy baraży w kalendarzu: etapy wg przepisów ligi, zaczynając tydzień po ostatniej kolejce (środa/sobota/środa). */
export function terminyBarazy(ostatniaKolejka: Date, etapy: { etap: string; format: string }[]): { data: Date; tekst: string }[] {
  const out: { data: Date; tekst: string }[] = [];
  const d = new Date(ostatniaKolejka);
  for (const e of etapy) {
    d.setDate(d.getDate() + 4);
    out.push({ data: new Date(d), tekst: `${e.etap} (${e.format === "dwumecz" ? "1. mecz" : e.format})` });
    if (e.format === "dwumecz") { d.setDate(d.getDate() + 3); out.push({ data: new Date(d), tekst: `${e.etap} — rewanż (dogrywka i karne, gdy remis w dwumeczu)` }); }
  }
  return out;
}
