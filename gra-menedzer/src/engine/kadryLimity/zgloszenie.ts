// Lista zgłoszeń klubu (kto jest uprawniony do gry w lidze): Ekstraklasa — lista A (25, w tym miejsca dla szkolonych w Polsce
// i w klubie) + lista B (młodzieżowcy); niższe szczeble — limit kadry gry. Gracz może wycofać zawodnika ze zgłoszenia
// (zwalnia miejsce dla innego); zawodnik poza listą trafia do s.niedostepni z prefiksem „📝 Zgłoszenie:” (skład, asystent
// i UI omijają go bez zmian w silniku — jak Extranet).
import { blokadaOdejsciaPolaka, ilePolakow, MIN_POLAKOW } from "../mecz";
import { maObywatelstwoPolskie } from "../lista2Reszta/obywatelstwo";
import { przepisyKadry, type PrzepisyKadry } from "./przepisy";
import { nrZespolu, zespolyKlubu } from "../rezerwy";
import { nadajNumerNowemu } from "../swiat";
import type { Klub, StanGry, Zawodnik } from "../types";
import { zakazRejestracji } from "../nadzorFinansowy";
import { imieINazwisko } from "../odmiana";
import { przytnijSkrzynke } from "../skrzynka";

export type Kategoria = "klub" | "federacja" | "dowolny";
export interface PozaListą { id: string; powod: string }
export interface WynikZgloszenia {
  przepisy: PrzepisyKadry;
  zgloszeni: string[];
  A: string[]; B: string[];
  poza: PozaListą[];
  /** Ekstraklasa: zajęte miejsca listy A wg kategorii */
  liczby: { dowolni: number; federacja: number; klub: number; bObcy: number };
}

/** Stan gracza (zapis: s.kadryLim — opcjonalne; stare zapisy tworzą go leniwie). */
export interface StanKadryLim { wyc: string[]; ostrz?: string; ostrzDzien?: number }
type SK = StanGry & { kadryLim?: StanKadryLim };
export function stanKadryLim(s: StanGry): StanKadryLim {
  const sx = s as SK;
  if (!sx.kadryLim || !Array.isArray(sx.kadryLim.wyc)) sx.kadryLim = { wyc: [] };
  return sx.kadryLim;
}
export const PREFIKS_ZGLOSZENIA = "📝 Zgłoszenie:";

const rokUrodzenia = (s: StanGry, z: Zawodnik) => s.sezon - z.wiek;
/** Lata (sezony) zawodnika w klubach spełniających warunek, liczone między 15. a 21. rokiem życia. */
function lataSzkolenia(s: StanGry, z: Zawodnik, pasuje: (klub: string) => boolean): number {
  const ur = rokUrodzenia(s, z); const od15 = ur + 15, do21 = ur + 21;
  let lata = 0;
  for (const e of z.kariera ?? []) {
    if (!e?.klub || !pasuje(e.klub)) continue;
    const a = Math.max(e.od, od15), b = Math.min(e.do ?? s.sezon, do21);
    if (b > a) lata += b - a;
  }
  return lata;
}
/** Wychowanek / szkolony w klubie (3 sezony między 15. a 21. r.ż.; rezerwy klubu liczą się do klubu). */
export function szkolonyWKlubie(s: StanGry, z: Zawodnik, k: Klub): boolean {
  const rdzen = k.nazwa.replace(/\s+(II|III|2|3)(\s|$).*/, "").trim();
  if (z.wychowanek && (z.wychowanek === k.nazwa || z.wychowanek.startsWith(rdzen))) return true;
  return lataSzkolenia(s, z, (n) => n === k.nazwa || n.startsWith(rdzen)) >= 3;
}
// 2.1.23 (sesja 2, zapis = gra bez przerwy): zbiór nazw polskich klubów ważny w obrębie JEDNEGO dnia gry. Dawniej klucz = sam obiekt
// s.kluby, który w grze bez przerwy żyje cały czas (nowe kluby, zmiany nazw — zbiór przestarzały), a po wczytaniu zapisu jest nowy
// (zbiór aktualny) — „szkolony w federacji” (lista A Ekstraklasy) i zwolnienia z kadr AI zależały od tego, czy grę wczytano.
let _nazwyPL: { klucz: object; dzien: number; n: number; set: Set<string> } | undefined;
function klubyPolskie(s: StanGry): Set<string> {
  const dzien = s.licznikDni ?? 0, n = Object.keys(s.kluby).length;
  if (_nazwyPL?.klucz === s.kluby && _nazwyPL.dzien === dzien && _nazwyPL.n === n) return _nazwyPL.set;
  const set = new Set(Object.values(s.kluby).map((k) => k.nazwa));
  _nazwyPL = { klucz: s.kluby, dzien, n, set };
  return set;
}
/** Szkolony w federacji (PZPN): Polak (gra przyjmuje polskie szkolenie, chyba że kariera mówi co innego), cudzoziemiec
 *  szkolony w polskich klubach (pole szkolonyPZPN albo 3 sezony w polskich klubach między 15. a 21. r.ż.). */
export function szkolonyWFederacji(s: StanGry, z: Zawodnik): boolean {
  if (z.szkolonyPZPN) return true;
  const pl = klubyPolskie(s);
  const lata = lataSzkolenia(s, z, (n) => pl.has(n));
  if (maObywatelstwoPolskie(z)) {
    const mlodosc = (z.kariera ?? []).filter((e) => e?.klub && e.od <= rokUrodzenia(s, z) + 21);
    // Polak wychowany za granicą (np. w akademii zagranicznego klubu) bez polskich klubów w młodości — nie liczy się
    return lata >= 3 || !mlodosc.length || mlodosc.some((e) => pl.has(e.klub));
  }
  return lata >= 3;
}
export function kategoriaA(s: StanGry, z: Zawodnik, k: Klub): Kategoria {
  return szkolonyWKlubie(s, z, k) ? "klub" : szkolonyWFederacji(s, z) ? "federacja" : "dowolny";
}

/** Kolejność pierwszeństwa do zgłoszenia: najlepsi i najbardziej perspektywiczni najpierw. */
export function przydatnosc(z: Zawodnik): number {
  return z.umiej + (z.wiek <= 21 ? Math.max(0, (z.potencjal ?? z.umiej) - z.umiej) * 0.35 : 0) - (z.wiek >= 33 ? (z.wiek - 32) * 1.5 : 0);
}

/** Lista zgłoszeń klubu. `dodatkowy` — zawodnik, którego klub chce dopisać (sprawdzenie przed transferem).
 *  `wycofani` — zawodnicy świadomie niezgłoszeni (decyzja gracza). */
export function listaZgloszen(s: StanGry, klubId: string, dodatkowy?: Zawodnik, wycofani?: Set<string>): WynikZgloszenia {
  const k = s.kluby[klubId];
  const p = przepisyKadry(s, k?.poziom ?? 9);
  const wyn: WynikZgloszenia = { przepisy: p, zgloszeni: [], A: [], B: [], poza: [], liczby: { dowolni: 0, federacja: 0, klub: 0, bObcy: 0 } };
  if (!k) return wyn;
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  if (dodatkowy && !k.zawodnicy.includes(dodatkowy.id)) kadra.push(dodatkowy);
  const wyc = wycofani ?? (klubId === s.mojKlub ? new Set(stanKadryLim(s).wyc) : new Set<string>());
  // dopisywany zawodnik idzie na koniec kolejki (nie wypycha już zgłoszonych)
  const kol = kadra.filter((z) => z !== dodatkowy).sort((a, b) => przydatnosc(b) - przydatnosc(a));
  if (dodatkowy) kol.push(dodatkowy);
  for (const z of kol) {
    if (wyc.has(z.id)) { wyn.poza.push({ id: z.id, powod: "wycofany ze zgłoszenia decyzją trenera" }); continue; }
    if (p.listaA && p.listaB) {
      const A = p.listaA, B = p.listaB;
      const kat = kategoriaA(s, z, k);
      const polak = maObywatelstwoPolskie(z);
      if (z.wiek <= B.wiekMax && wyn.B.length < B.maxGra) {
        if (polak || kat === "klub") { wyn.B.push(z.id); wyn.zgloszeni.push(z.id); continue; }
        if (wyn.liczby.bObcy < B.obcyMax) { wyn.B.push(z.id); wyn.liczby.bObcy++; wyn.zgloszeni.push(z.id); continue; }
      }
      const L = wyn.liczby; const razem = wyn.A.length;
      let ok = razem < A.max;
      if (ok && kat === "dowolny") ok = L.dowolni < A.dowolne && L.dowolni + L.federacja < A.dowolne + A.federacja;
      if (ok && kat === "federacja") ok = L.dowolni + L.federacja < A.dowolne + A.federacja;
      if (ok) { wyn.A.push(z.id); wyn.zgloszeni.push(z.id); if (kat === "dowolny") L.dowolni++; else if (kat === "federacja") L.federacja++; else L.klub++; continue; }
      wyn.poza.push({ id: z.id, powod: razem >= A.max ? `lista A pełna: ${A.max}`
        : kat === "dowolny" && L.dowolni >= A.dowolne ? `brak miejsca dla zawodnika nieszkolonego w Polsce: najwyżej ${A.dowolne} na liście A` : `miejsca ${A.max - A.klub + 1}–${A.max} listy A tylko dla wychowanków klubu` });
      continue;
    }
    if (wyn.zgloszeni.length < p.limit) { wyn.zgloszeni.push(z.id); continue; }
    wyn.poza.push({ id: z.id, powod: `limit kadry: ${p.limit}` }); // r6: bez nawiasu w nawiasie
  }
  return wyn;
}

/** Czy klub może dopisać zawodnika (null = tak, inaczej powód blokady). Liczy się i twardy limit kadry, i lista A/B. */
export function blokadaZgloszenia(s: StanGry, klubId: string, z: Zawodnik): string | null {
  const k = s.kluby[klubId]; if (!k || !z) return null;
  if (k.zawodnicy.includes(z.id)) return null;
  { const zr = zakazRejestracji(s, klubId, z); if (zr) return zr; } // 2.1.18 (P24/P83): zakaz rejestracji za długi — gracz i AI
  const p = przepisyKadry(s, k.poziom);
  const n = k.zawodnicy.length;
  if (n >= p.limit) return p.listaA
    ? `Kadra pełna: ${n} zawodników (lista A ${p.listaA.max} + lista B do ${p.listaB?.maxGra}). Zrób miejsce — sprzedaż, wypożyczenie, rozwiązanie umowy albo rezerwy.`
    : `Limit kadry: ${n}/${p.limit}. Zrób miejsce — sprzedaż, wypożyczenie, rozwiązanie umowy albo rezerwy.`;
  // łatka 1.17 (VIII/124 § 35 ust. 8): co najmniej 8 uprawnionych Polaków — obcokrajowiec nie może zająć miejsca potrzebnego Polakom
  if (!maObywatelstwoPolskie(z)) { const bp = brakMiejscaDlaPolakow(s, klubId); if (bp) return bp; }
  if (p.listaA) {
    const w = listaZgloszen(s, klubId, z);
    const tu = w.poza.find((x) => x.id === z.id && !/decyzją trenera/.test(x.powod));
    if (tu) return `Nie zgłosisz go do rozgrywek: ${tu.powod}. Najpierw zwolnij miejsce na liście A.`;
  }
  return null;
}
/** Łatka 1.17 (VIII/124 § 35 ust. 8): czy cudzoziemiec zająłby miejsce w kadrze potrzebne do MIN_POLAKOW Polaków (null = nie).
 *  Część blokadaZgloszenia — także dla przyjazdów z zagranicy, zanim powstanie zawodnik (generatorRynku/zagranica, B3). */
export function brakMiejscaDlaPolakow(s: StanGry, klubId: string): string | null {
  const k = s.kluby[klubId]; if (!k) return null;
  const brak = MIN_POLAKOW - ilePolakow(s, klubId);
  return brak > 0 && przepisyKadry(s, k.poziom).limit - k.zawodnicy.length - 1 < brak ? `W zespole musi zostać miejsce dla co najmniej ${MIN_POLAKOW} zawodników z polskim obywatelstwem (brakuje ${brak}).` : null;
}
/** Czy klub ma wolne miejsce (bez konkretnego zawodnika) — do filtrów rynku. */
export function wolneMiejsca(s: StanGry, k: Klub): number {
  return przepisyKadry(s, k.poziom).limit - k.zawodnicy.length;
}

/** Wpisy w s.niedostepni dla zawodników Twojego klubu spoza listy zgłoszeń (tylko nasze — z prefiksem). */
export function synchronizujZgloszenie(s: StanGry): WynikZgloszenia | undefined {
  const k = s.kluby[s.mojKlub]; if (!k || s.zwolniony) return undefined;
  for (const id of Object.keys(s.niedostepni)) if (s.niedostepni[id]?.startsWith(PREFIKS_ZGLOSZENIA)) delete s.niedostepni[id];
  const st = stanKadryLim(s);
  st.wyc = st.wyc.filter((id) => k.zawodnicy.includes(id));
  const w = listaZgloszen(s, s.mojKlub);
  for (const x of w.poza) if (!s.niedostepni[x.id]) s.niedostepni[x.id] = `${PREFIKS_ZGLOSZENIA} poza listą (${x.powod})`;
  // ostrzeżenie dla gracza: raz na zmianę składu „poza listą” (bez wycofanych świadomie)
  const ponad = w.poza.filter((x) => !/decyzją trenera/.test(x.powod));
  const klucz = ponad.map((x) => x.id).sort().join(",");
  if (klucz !== (st.ostrz ?? "")) {
    st.ostrz = klucz;
    if (ponad.length) {
      const nazw = ponad.slice(0, 4).map((x) => s.zawodnicy[x.id]?.nazwisko).filter(Boolean).join(", ");
      const n = ponad.length, d = n % 10, ns = n % 100;
      const ile = n === 1 ? "1 zawodnik nie mieści się" : d >= 2 && d <= 4 && (ns < 12 || ns > 14) ? `${n} zawodnicy nie mieszczą się` : `${n} zawodników nie mieści się`;
      s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `⚠️ Lista zgłoszeń: ${ile} na liście (${ponad[0].powod}) — ${nazw}${ponad.length > 4 ? " i inni" : ""}. Nie zagrają w lidze, dopóki nie zrobisz miejsca: sprzedaż, wypożyczenie, rozwiązanie umowy albo rezerwy (Kadra → Zgłoszenie do rozgrywek).` });
      przytnijSkrzynke(s);
    }
  }
  return w;
}

/** Wycofaj / przywróć zawodnika na liście zgłoszeń (decyzja gracza). Zwraca komunikat. */
export function przelaczZgloszenie(s: StanGry, zId: string): string {
  const k = s.kluby[s.mojKlub]; const z = s.zawodnicy[zId];
  if (!k || !z || !k.zawodnicy.includes(zId)) return "To nie jest zawodnik Twojej kadry.";
  const st = stanKadryLim(s);
  if (st.wyc.includes(zId)) {
    st.wyc = st.wyc.filter((x) => x !== zId);
    const w = synchronizujZgloszenie(s);
    const poza = w?.poza.find((x) => x.id === zId);
    return poza ? `${imieINazwisko(z)} wraca do kolejki, ale nie mieści się na liście: ${poza.powod}.` : `${imieINazwisko(z)} ponownie zgłoszony do rozgrywek.`;
  }
  st.wyc.push(zId);
  synchronizujZgloszenie(s);
  return `${imieINazwisko(z)} wycofany ze zgłoszenia — zwolnił miejsce na liście, w meczach ligowych nie zagra.`;
}

/** Gracz: przesuń zawodnika do niższego zespołu klubu (rezerwy) — zwalnia miejsce w kadrze pierwszego zespołu. */
export function przesunDoRezerw(s: StanGry, zId: string): string | null {
  const k = s.kluby[s.mojKlub]; const z = s.zawodnicy[zId];
  if (!k || !z || !k.zawodnicy.includes(zId)) return "To nie jest zawodnik Twojej kadry.";
  if (z.macierzysty) return "Wypożyczonego zawodnika nie przesuniesz do rezerw — możesz skrócić wypożyczenie.";
  { const bp = blokadaOdejsciaPolaka(s, k.id, z); if (bp) return `⛔ ${bp} Najpierw pozyskaj innego zawodnika z polskim obywatelstwem.`; } // B3: VIII/124 § 35 ust. 8 — jak kluby AI (kadryLimity/ai doRezerw)
  const nr = nrZespolu(k);
  const rez = zespolyKlubu(s, k.id).find((x) => x.id !== k.id && nrZespolu(x) > nr && !x.wycofany && x.zawodnicy.length < przepisyKadry(s, x.poziom).limit);
  if (!rez) return zespolyKlubu(s, k.id).some((x) => x.id !== k.id && nrZespolu(x) > nr) ? "Kadra rezerw też jest pełna." : "Klub nie ma drugiego zespołu.";
  k.zawodnicy = k.zawodnicy.filter((x) => x !== zId);
  rez.zawodnicy.push(zId); z.klubId = rez.id; nadajNumerNowemu(s, rez, z);
  s.taktyka.sklad = s.taktyka.sklad.filter((x) => x !== zId);
  if (s.kapitan === zId) s.kapitan = null;
  delete s.niedostepni[zId];
  const st = stanKadryLim(s); st.wyc = st.wyc.filter((x) => x !== zId);
  synchronizujZgloszenie(s);
  return null;
}
/** Czy klub gracza ma niższy zespół (rezerwy) — przycisk w UI. */
export function maRezerwy(s: StanGry): boolean {
  const k = s.kluby[s.mojKlub]; if (!k) return false;
  return zespolyKlubu(s, k.id).some((x) => x.id !== k.id && nrZespolu(x) > nrZespolu(k));
}

/** Migracja zapisu: stare zapisy nie mają s.kadryLim (tworzony pusty); zawodnicy, którzy odeszli — usuwani z listy wycofanych.
 *  Wpisy „📝 Zgłoszenie:” w niedostępnych odtwarza pierwszy dzień gry (synchronizujZgloszenie). */
export function migrujKadryLim(s: StanGry): void {
  const st = stanKadryLim(s);
  const k = s.kluby[s.mojKlub];
  st.wyc = st.wyc.filter((id) => typeof id === "string" && !!k?.zawodnicy.includes(id));
}
