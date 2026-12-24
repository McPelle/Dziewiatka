// UNIKALNOŚĆ OSÓB (wymóg gracza: każda postać jedyna): wśród osób GENEROWANYCH nie ma dwóch różnych osób o tym samym imieniu
// i nazwisku. Prawdziwe osoby (dane z oficjalnych źródeł) zostają przy swoich nazwiskach; osoba generowana nie może powtórzyć
// ani prawdziwej, ani innej generowanej. DNA pilnuje już strażnik engine/dna (zapewnijDna) — tu imię i nazwisko.
//
// Jak: jedno przejście po stanie gry (po strażniku DNA: nowa gra, każdy dzień). Najpierw osoby STAŁE (prawdziwi zawodnicy,
// trenerzy klubów, ludzie świata, personel, życie klubu, akademia, juniorzy, sędziowie, komentatorzy, źródła zarejestrowane —
// np. spikerzy), potem osoby, które wolno przemianować: generowani zawodnicy i pracownicy sztabów, od najstarszych (licznik id).
// Kolizja → nowe imię z puli tej samej narodowości (nazwisko zostaje regionalne; dopiero po wielu próbach nowe nazwisko),
// deterministycznie z id osoby (4 kariery 1:1). Ta sama osoba w kilku strukturach (to samo DNA albo trener w sztabie swojego
// klubu) nie jest duplikatem.
//
// ZAPISY: przemianować wolno tylko osoby, których gracz jeszcze nie widział. W nowej grze (przejście „start”) — wszystkie
// generowane. Potem — tylko NOWE (id z licznika większe niż przy poprzednim przejściu; znacznik s.unikalneOsoby). Stary zapis
// bez znacznika: istniejące osoby zostają bez zmian (mogą mieć imienników sprzed łatki), unikalni są wszyscy nowi.
import { Los } from "../generatorSwiata/los";
import { IMIONA, NAZWISKA, NAZWISKA_GORALSKIE, NAZWISKA_KASZUBSKIE, NAZWISKA_MAZURSKIE, NAZWISKA_PODLASKIE, NAZWISKA_SLASKIE } from "../../data/nazwy";
import { NARODOWOSCI } from "../../data/narodowosci";
import { imiennikRealnej } from "./bariera";
import { IMIONA_K_MLODE, IMIONA_K_STARE, IMIONA_M_MLODE, IMIONA_M_SREDNIE, IMIONA_M_STARE } from "../generatorSwiata/slowniki";
import { nazwiskoZenskie } from "../generatorSwiata/osoby";

import { klucz, zbierz, ustawIndeks, indeksImion, widoczniZawodnicy, type Wpis } from "./indeks";
export { zarejestrujZrodloOsob, zajetaWSwiecie, zajmijWSwiecie, type OsobaDoKontroli } from "./indeks";

// pule gry (imiona wg pokolenia: zawodnicy — młodsze; dorośli — wszystkie), nazwiska ogólne i regionalne
const uniq = (...a: readonly string[][]) => [...new Set(a.flat())];
const IM_ZAW = uniq(IMIONA, IMIONA_M_MLODE), IM_DOR = uniq(IMIONA, IMIONA_M_MLODE, IMIONA_M_SREDNIE, IMIONA_M_STARE), IM_K = uniq(IMIONA_K_MLODE, IMIONA_K_STARE);
const NAZW = uniq(NAZWISKA, NAZWISKA_GORALSKIE, NAZWISKA_KASZUBSKIE, NAZWISKA_MAZURSKIE, NAZWISKA_PODLASKIE, NAZWISKA_SLASKIE);
/** Kategoria unikalności imienia i nazwiska. DECYZJA (23.12 wieczór, zasada gracza „każda osoba unikalna”, zastępuje decyzję
 *  „w kategorii” z rana): JEDNA kategoria — wśród osób generowanych nie ma dwóch o tym samym imieniu i nazwisku w CAŁYM świecie
 *  (zawodnik, junior, sztab, trener, sędzia, komentator, człowiek świata…). Wyjątek: prawdziwe osoby z oficjalnych źródeł zostają,
 *  jak są (np. dwóch piłkarzy Michał Nalepa). Unikalność nadawana przy NARODZINACH osoby (granica licznika / start) — osoby
 *  istniejącej nigdy się nie przemianowuje. DNA unikalne globalnie (engine/dna). Parametr zostaje dla zgodności wywołań. */
export const kategoriaOsoby = (_gdzie: string) => "G";
const kk = (w: Wpis, imieNazwisko: string) => `${kategoriaOsoby(w.gdzie)}|${imieNazwisko}`;
/** Nowe imię (i w razie potrzeby nazwisko) z puli narodowości osoby, które nie jest zajęte (w kategorii osoby) ani prawdziwe. */
function wolneImie(w: Wpis, zajete: Map<string, string>, wszystkie?: Set<string>, bezKategorii = false): { imie: string; nazwisko: string } | null {
  const nar = w.kraj && w.kraj !== "Polska" ? NARODOWOSCI.find((n) => n.kraj === w.kraj) : undefined;
  const k = w.plec === "K";
  const im = k ? IM_K : nar?.imiona.length ? nar.imiona : w.gdzie === "zawodnik" ? IM_ZAW : IM_DOR, nz = nar?.nazwiska.length ? nar.nazwiska : NAZW;
  const nazw = (n: string) => (k ? nazwiskoZenskie(n) : n);
  const L = new Los("unikalnosc", w.id, w.o.imie ?? "");
  for (let p = 0; p < 240; p++) {
    const imie = L.z(im), nazwisko = p < 40 ? w.o.nazwisko! : p < 160 ? nazw(L.z(nz)) : nazw(L.z(NAZW)); // nazwisko zostaje, potem pula narodowości, na końcu ogólna
    const kl = bezKategorii ? `${imie} ${nazwisko}` : kk(w, `${imie} ${nazwisko}`);
    if (!zajete.has(kl) && !wszystkie?.has(kl) && !imiennikRealnej(imie, nazwisko)) return { imie, nazwisko };
  }
  return null;
}

/** Dla generatorów (np. ludzie świata), gdy ich własne losowanie wyczerpało próby: wolne imię i nazwisko w świecie gry. */
export function wolneImieWSwiecie(s: object, id: string, o: { imie: string; nazwisko: string; plec?: "M" | "K"; kraj?: string }, mlody = false, zajete?: ReadonlySet<string>): { imie: string; nazwisko: string } | null {
  // `zajete` — własny zbiór imion generatora (ludzie świata: rejestr, ten sam w obu trybach); bez — indeks całego świata
  const m = zajete ? new Map([...zajete].map((x) => [x, ""] as [string, string])) : indeksImion(s);
  return wolneImie({ o: { ...o }, id, zmien: true, nr: -1, kraj: o.kraj, gdzie: mlody ? "zawodnik" : "osoba", plec: o.plec }, m, undefined, true);
}

/**
 * Skrót listy znanych DNA w zapisie (sesja 7, przegląd kodu): lista i tak zawiera tylko osoby obecne w świecie przy ostatnim
 * przejściu (ok. 5 tys. — nie rośnie z sezonami), ale jako tablica liczb ważyła ok. 54 KB. Zapis: DNA bez znaku, posortowane,
 * różnice kolejnych w base36 rozdzielone przecinkami (ok. połowa). Ten sam zbiór — wyniki bez zmian; stary zapis (tablica) czytany jak dotąd.
 */
export function spakujZnane(dna: Iterable<number>): string {
  const t = [...new Set([...dna].map((d) => d >>> 0))].sort((a, b) => a - b);
  let p = 0; return t.map((d) => { const r = (d - p).toString(36); p = d; return r; }).join(",");
}
export function rozpakujZnane(z: number[] | string): Set<number> {
  if (Array.isArray(z)) return new Set(z);
  const w = new Set<number>(); if (!z) return w; let p = 0;
  for (const r of z.split(",")) { p += parseInt(r, 36); w.add(p); }
  return w;
}

export interface WynikUnikalnosci { osob: number; zmienionych: number; duplikaty: number; przyklady: string[] }

/**
 * Przejście unikalności. `tryb` „start” (nowa gra: wolno zmienić każdą osobę generowaną) albo „dzien” (tylko nowe od ostatniego
 * przejścia). Zwraca liczbę zmian i pozostałych duplikatów (np. dwie osoby stałe — prawdziwi imiennicy albo stary zapis).
 */
/** Poprawka S6 w obszarze S7: lista widzianych — bez zmian, gdy kadry się nie zmieniły (ta sama tablica); usunięci ze świata
 *  wypadają przy dopisaniu; limit MAKS_WIDZIANYCH najnowszych (MODEL — ok. 70 sezonów pełnej kadry). */
const MAKS_WIDZIANYCH = 3000;
function dopiszWidzianych(byli: string[], dzis: string[], zawodnicy: Record<string, unknown> | undefined): string[] {
  const zn = new Set(byli); const nowi = dzis.filter((id) => !zn.has(id));
  if (!nowi.length) return byli;
  const out = [...byli.filter((id) => zawodnicy?.[id]), ...new Set(nowi)];
  return out.length > MAKS_WIDZIANYCH ? out.slice(out.length - MAKS_WIDZIANYCH) : out;
}

export function ujednolicOsoby(s: object, tryb: "start" | "dzien" = "dzien", o: { bezIndeksu?: boolean } = {}): WynikUnikalnosci {
  const st = s as Record<string, unknown> & { licznikId?: number; unikalneOsoby?: { licznik: number; znane?: number[] | string; widziani?: string[] } };
  const licznik = typeof st.licznikId === "number" ? st.licznikId : 0;
  let granica: number | null;
  if (tryb === "start") granica = null;
  else if (!st.unikalneOsoby || typeof st.unikalneOsoby.licznik !== "number") { st.unikalneOsoby = { licznik }; granica = licznik; } // stary zapis: istniejący bez zmian
  else granica = st.unikalneOsoby.licznik;
  const wpisy = zbierz(st, granica);
  // sesja 7 (decyzja 23.12 wieczór — unikalność przy NARODZINACH): osoby bez licznika id (personel, wolni trenerzy, sędziowie,
  // akademia, juniorzy, komentatorzy) są nowe, gdy ich DNA nie było przy poprzednim przejściu (s.unikalneOsoby.znane) — przy
  // kolizji z kimś starszym to one ustępują; już widziane — nigdy. Stary zapis bez listy: wszyscy obecni uznani za znanych.
  // Życie klubu (generowane co sezon z klucza) pilnuje swój generator; ludzie świata — rejestr.
  const poprzZnane = tryb === "start" ? null : st.unikalneOsoby?.znane ? rozpakujZnane(st.unikalneOsoby.znane) : undefined;
  if (poprzZnane) for (const w of wpisy) {
    const gosc = w.gdzie === "zycie" && /:gosc:/.test(String((w.o as { id?: unknown }).id ?? "")); // goście zdarzeń życia klubu (zapisani w st.goscie)
    // trener klubu AI zatrudniony w przełomie (przed zmianą numeru sezonu) — nowy, gdy jego DNA nie było przy poprzednim przejściu
    if (w.gdzie === "trener" && !w.zmien && w.ustaw && !(w.o as { staly?: boolean }).staly && typeof w.o.dna === "number" && !poprzZnane.has(w.o.dna >>> 0)) { w.zmien = true; continue; }
    if (!(gosc || w.gdzie === "personel" || w.gdzie === "trenerWolny" || w.gdzie === "sedzia" || w.gdzie === "akademia" || w.gdzie === "junior" || w.gdzie === "komentator")) continue;
    const d = w.o.dna; if (typeof d !== "number" || poprzZnane.has(d >>> 0) || (w.o as { realny?: boolean }).realny) continue;
    w.zmien = true; w.kopia = false;
  }
  // tożsamości (ta sama osoba w kilku strukturach = jedna grupa): zmienialna, gdy ktoś z grupy wolno zmienić, a nikt nie jest stały
  const grupy = new Map<string, Wpis[]>();
  for (const w of wpisy) { const g = grupy.get(w.id); if (g) g.push(w); else grupy.set(w.id, [w]); }
  const lista = [...grupy.values()].map((g) => ({ g, w: g.find((x) => x.zmien) ?? g[0], zmien: g.some((x) => x.zmien) && g.every((x) => x.zmien || x.kopia) }));
  // stałe najpierw (kolejność zbierania), potem zmienialne od najstarszych (stały porządek — determinizm 4 karier)
  lista.sort((a, b) => Number(a.zmien) - Number(b.zmien) || (a.zmien ? a.w.nr - b.w.nr || a.w.id.localeCompare(b.w.id) : 0));
  const zajete = new Map<string, string>(); // kategoria|imię i nazwisko → tożsamość
  const wszystkie = new Set(wpisy.map((x) => kk(x, klucz(x.o)))); // nowe imię nie może wejść na imię kogoś, kto jeszcze czeka w kolejce
  const realny = (x: Wpis) => (x.o as { realny?: boolean }).realny === true;
  const realnyId = new Set(wpisy.filter(realny).map((x) => x.id));
  let zmienionych = 0, duplikaty = 0; const przyklady: string[] = [];
  for (const { g, w, zmien } of lista) {
    const k = klucz(w.o), jest = zajete.get(kk(w, k));
    if (jest === undefined || jest === w.id) { for (const x of g) zajete.set(kk(x, klucz(x.o)), w.id); continue; }
    if (zmien) {
      const n = wolneImie(w, zajete, wszystkie);
      if (n) { wszystkie.add(kk(w, `${n.imie} ${n.nazwisko}`)); for (const x of g) if (klucz(x.o) === k) { x.o.imie = n.imie; x.o.nazwisko = n.nazwisko; x.ustaw?.(n.imie, n.nazwisko); } zajete.set(kk(w, `${n.imie} ${n.nazwisko}`), w.id); zmienionych++; continue; }
    }
    if (realnyId.has(w.id) && realnyId.has(jest)) continue; // dwaj prawdziwi imiennicy (dane) — zostają
    duplikaty++;
    if (przyklady.length < 6) przyklady.push(`${k} (${w.gdzie}${zmien ? ", brak wolnego imienia" : ""})`);
  }
  // Poprawka S6 w obszarze S7: raz widziani przez gracza zawodnicy (lista z limitem; dopisywani tylko nowi z kadr widocznych klubów)
  const widziani = tryb === "start" ? [] : dopiszWidzianych(st.unikalneOsoby?.widziani ?? [], widoczniZawodnicy(st), st.zawodnicy as Record<string, unknown> | undefined);
  st.unikalneOsoby = { licznik, znane: spakujZnane(wpisy.map((w) => w.o.dna).filter((d): d is number => typeof d === "number")), ...(widziani.length ? { widziani } : {}) };
  if (!o.bezIndeksu) { const idx = new Map<string, string>(); for (const [kl, id] of zajete) { const n = kl.slice(2); if (!idx.has(n)) idx.set(n, id); } ustawIndeks(st, idx); } // przejście na koniec dnia (dzien.ts, 2.1.19) indeksu generatorów nie przestawia
  return { osob: wpisy.length, zmienionych, duplikaty, przyklady };
}

/** Kontrola bez zmian (testy, parytet): duplikaty imienia i nazwiska wśród osób generowanych (i względem prawdziwych). */
export function duplikatyOsob(s: object): { osob: number; duplikaty: number; przyklady: string[]; dnaDuplikaty: number } {
  const wpisy = zbierz(s as Record<string, unknown>, Infinity);
  const zajete = new Map<string, { id: string; real: boolean }>(); let duplikaty = 0; const przyklady: string[] = [];
  const dna = new Map<number, string>(); let dnaDuplikaty = 0;
  const realny = (w: Wpis) => (w.o as { realny?: boolean }).realny === true;
  for (const w of wpisy) {
    const k = klucz(w.o), jest = zajete.get(kk(w, k)); // duplikat — globalnie wśród osób generowanych (decyzja 23.12 wieczór)
    if (!jest) zajete.set(kk(w, k), { id: w.id, real: realny(w) });
    else if (jest.id !== w.id && !(jest.real && realny(w))) { duplikaty++; if (przyklady.length < 6) przyklady.push(`${k} (${w.gdzie})`); } // dwaj prawdziwi imiennicy — zostają
    if (typeof w.o.dna === "number") { const d = dna.get(w.o.dna); if (d === undefined) dna.set(w.o.dna, k); else if (d !== k) dnaDuplikaty++; }
  }
  return { osob: wpisy.length, duplikaty, przyklady, dnaDuplikaty };
}
