// generatorAwansowSpadkow — wydarzenia sezonu: walkowery i wykluczenia w trakcie rozgrywek (wszystkie grupy ścieżki), dziennik
// baraży (dogrywka i karne, także baraże drużyn AI), terminy baraży w kalendarzu, medale i trofea za miejsca na podium.
// Stan trzymany w polu `s.wydarzeniaLigowe` (opcjonalne — stare zapisy działają bez migracji).
//
// Przepisy:
//  • walkower (nieprzybycie / brak składu) — weryfikacja 3:0 dla rywala przez Wydział Gier ZPN (PZPN IX/140; regulaminy ZPN),
//  • drużyna, która z własnej winy nie rozegra trzech wyznaczonych spotkań, zostaje automatycznie wyeliminowana z rozgrywek
//    (Regulamin 1., 2. i 3. Ligi 2026/27, uchwała PZPN VI/78, art. 12 ust. 3 — kara 8000 zł w 1. Lidze, 5000 zł w 2./3. Lidze,
//    degradacja o dwie klasy; kara za każde niestawienie się: 100 000 / 30 000 / 10 000 zł — art. 12 ust. 1); regulaminy ZPN
//    przenoszą tę zasadę na IV ligę i klasy niższe. Weryfikacja (art. 12 ust. 4): rozegrała mniej niż 50% spotkań — wyniki
//    anuluje się; 50% lub więcej — wyniki z boiska zostają, w pozostałych meczach walkowery dla przeciwników.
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
  if (liga.poziom < 2) return out; // Ekstraklasa — osobny regulamin (III/45)
  const ac = RODZAJ_AC.test(liga.nazwa) || liga.poziom >= 7;
  const w = wydarzenia(s);
  const wyniki = liga.wyniki[r] ?? [];
  const moja = liga.kluby.includes(s.mojKlub);
  const pol = Math.ceil(liga.terminarz.length / 2); // 50% spotkań (VI/78 art. 12 ust. 4)
  // 1) mecze drużyn skreślonych wcześniej
  for (const sk of w.skresleni) if (sk.liga === liga.nazwa) for (const m of wyniki) if (m.dom === sk.id || m.gosc === sk.id) {
    if (sk.jesien) { m.gd = 0; m.gg = 0; m.anulowany = true; } else { m.gd = m.dom === sk.id ? 0 : 3; m.gg = m.dom === sk.id ? 3 : 0; }
    m.walkower = true;
  }
  // 2) losowy walkower w innej grupie niż gracza (w jego grupie — realia.ts)
  if (ac && !moja && szansa(0.04)) {
    const kand = wyniki.filter((m) => !m.walkower && !m.anulowany && m.dom !== s.mojKlub && m.gosc !== s.mojKlub);
    const m = kand.length ? kand[Math.floor(Math.random() * kand.length)] : undefined;
    if (m) { m.gd = 3; m.gg = 0; m.walkower = true; }
  }
  // 3) licznik walkowerów przegranych z własnej winy — liczony od nowa po każdej kolejce (walkowery z realia.ts dopisywane są
  //    po symulacji kolejki), skreślenie po trzecim
  const wycofRealia = (s as unknown as { _lista2i?: { wycof?: { id: string; sezon: number } } })._lista2i?.wycof; // realia5 (#23) — wycofanie, nie nieprzybycie
  const licz: Record<string, number> = {};
  for (let k = 0; k <= r && k < liga.wyniki.length; k++) for (const m of liga.wyniki[k] ?? []) {
    if (!m?.walkower || m.anulowany) continue;
    const winny = m.gd === 3 && m.gg === 0 ? m.gosc : m.gd === 0 && m.gg === 3 ? m.dom : null;
    if (!winny || winny === s.mojKlub || w.skresleni.some((x) => x.id === winny) || (wycofRealia?.sezon === s.sezon && wycofRealia.id === winny)) continue;
    licz[winny] = (licz[winny] ?? 0) + 1;
  }
  for (const [winny, ile] of Object.entries(licz)) {
    w.walkowery[winny] = ile;
    if (ile < 3) continue;
    const jesien = r < pol;
    w.skresleni.push({ id: winny, liga: liga.nazwa, od: r + 1, jesien });
    if (jesien) for (const kol of liga.wyniki) for (const x of kol ?? []) if (x.dom === winny || x.gosc === winny) { x.gd = 0; x.gg = 0; x.walkower = true; x.anulowany = true; }
    const kara = liga.poziom === 2 ? 8000 : liga.poziom <= 4 ? 5000 : 0;
    if (kara && s.kluby[winny]) s.kluby[winny].kasa -= kara;
    if (moja) out.push(`⛔ ${liga.poziom <= 4 ? "DRK PZPN" : "Wydział Gier"}: ${s.kluby[winny]?.nazwa ?? winny} nie rozegrał z własnej winy trzeciego meczu — drużyna wyeliminowana z rozgrywek (${liga.nazwa})${kara ? `, kara ${kara.toLocaleString("pl")} zł i degradacja o dwie klasy` : ""}. ${jesien ? "Rozegrała mniej niż połowę spotkań — wszystkie wyniki z jej udziałem anulowane." : "Rozegrała co najmniej połowę spotkań — wyniki z boiska zostają, pozostałe mecze to walkowery dla rywali."}`);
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

/** Terminy baraży w kalendarzu: pierwszy etap 4 dni po ostatniej kolejce, każdy kolejny mecz 3 dni później.
 *  [rozgrywki] Wg terminarzy PZPN: 1. Liga 2025/26 — ostatnia kolejka 24.05, półfinały 28.05 (czw.), finał 31.05 (niedz.);
 *  2026/27 — półfinały 3.06, finał 6.06.2027; 2. Liga 2026/27 — półfinały 1–2.06, finał 5–6.06.2027. MODEL: stałe +4/+3 dni
 *  (2. Liga realnie dzień wcześniej); ten sam rytm co mecze barażowe gracza w kalendarzu (kalendarzZdarzenia: +4 + 3·i) —
 *  wcześniej etapy szły co 4 dni i finał w kalendarzu wypadał dzień po meczu gracza. */
export function terminyBarazy(ostatniaKolejka: Date, etapy: { etap: string; format: string }[]): { data: Date; tekst: string }[] {
  const out: { data: Date; tekst: string }[] = [];
  const d = new Date(ostatniaKolejka);
  for (const e of etapy) {
    d.setDate(d.getDate() + (out.length ? 3 : 4));
    out.push({ data: new Date(d), tekst: `${e.etap} (${e.format === "dwumecz" ? "1. mecz" : e.format})` });
    if (e.format === "dwumecz") { d.setDate(d.getDate() + 3); out.push({ data: new Date(d), tekst: `${e.etap} — rewanż (dogrywka i karne, gdy remis w dwumeczu)` }); }
  }
  return out;
}
