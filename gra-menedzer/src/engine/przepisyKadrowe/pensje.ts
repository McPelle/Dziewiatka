// Pensje MIESIĘCZNE (#19 audytu propozycji 9.12).
//
// Realia: w Polsce kontrakty zawodowe, umowy cywilnoprawne i stypendia sportowe zawiera się i wypłaca MIESIĘCZNIE
// (zwykle do 10. dnia następnego miesiąca). Minimalne wynagrodzenie (Uchwała PZPN o minimalnych wymaganiach dla
// standardowych kontraktów) i płaca minimalna też są miesięczne. Kwota „za kolejkę” nic graczowi nie mówi.
//
// Model gry: rozliczenie w silniku zostaje na kolejkę (sezon.ts → tydzien(); generatorFinansow rozlicza AI tak samo),
// ale umowa jest MIESIĘCZNA: roczna suma = pensja_kol × liczba kolejek ligi = pensja_mies × 12. Stawki szczebli
// (generatorFinansow/stawki.ts: PENSJA_BAZA ≈ PENSJA_REF_MIES × 12 / liczba kolejek) były od początku liczone z miesięcznych.
//  • wszystko, co widzi gracz (negocjacje, profil, skład, sztab, wiadomości) — w zł/mies.;
//  • wejście gracza (negocjacje, rozmowy) — w zł/mies., przeliczane na kolejkę w JEDNYM miejscu (zMiesiecznej);
//  • zmiana ligi o innej liczbie kolejek (np. 18 → 16 drużyn) NIE zmienia umowy: `utrzymajPensjeMiesieczne` przelicza
//    stawkę na kolejkę tak, by miesięczna kwota została ta sama (hak: początek sezonu, przepisyKadroweDnia);
//  • stare zapisy: migracja tekstów skrzynki i dziennika negocjacji („X zł/kol.” → „Y zł/mies.”) — `migrujPensjeMiesieczne`.
import type { StanGry, Zawodnik } from "../types";

/** Liczba kolejek ligi na danym poziomie (rozliczenie płac w silniku). Poza piramidą / brak ligi — 30. */
export function kolejekLigi(s: StanGry, poziom: number | undefined): number {
  const n = poziom ? s.ligi?.[poziom - 1]?.terminarz?.length : undefined;
  return n && n > 0 ? n : 30;
}
/** Poziom, wg którego liczymy płacę zawodnika (klub zawodnika, inaczej klub gracza). */
export function poziomPlacy(s: StanGry, z?: Pick<Zawodnik, "klubId"> | null): number {
  const k = z?.klubId ? s.kluby[z.klubId] : undefined;
  return k?.poziom ?? s.kluby[s.mojKlub]?.poziom ?? 6;
}
const zaokr = (m: number) => (m >= 20000 ? Math.round(m / 100) * 100 : m >= 2000 ? Math.round(m / 50) * 50 : Math.round(m / 10) * 10);

/** Kwota na kolejkę → miesięcznie (zaokrąglona jak w umowach). */
export function naMiesiac(s: StanGry, kwotaKol: number, poziom?: number): number {
  return zaokr((kwotaKol * kolejekLigi(s, poziom ?? s.kluby[s.mojKlub]?.poziom)) / 12);
}
/** Kwota miesięczna (umowa) → stawka rozliczenia na kolejkę. */
export function zMiesiecznej(s: StanGry, kwotaMies: number, poziom?: number): number {
  return Math.max(0, Math.round((kwotaMies * 12) / kolejekLigi(s, poziom ?? s.kluby[s.mojKlub]?.poziom)));
}
/** Miesięczna pensja zawodnika (umowa). */
export const pensjaMies = (s: StanGry, z: Zawodnik) => naMiesiac(s, z.pensja, poziomPlacy(s, z));

const grupuj = (n: number) => String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
/** „12 500 zł/mies.” z kwoty na kolejkę (poziom = szczebel klubu płacącego; brak = klub gracza). */
export function zlMies(s: StanGry, kwotaKol: number, poziom?: number): string {
  const m = naMiesiac(s, kwotaKol, poziom);
  return `${m < 0 ? "−" : ""}${grupuj(m)} zł/mies.`;
}
/** Krok przycisków +/− w negocjacjach (zł/mies.). */
export function krokMies(kwotaMies: number): number {
  return kwotaMies >= 50000 ? 1000 : kwotaMies >= 10000 ? 500 : kwotaMies >= 3000 ? 100 : kwotaMies >= 600 ? 50 : 10;
}

// ——— stała umowa miesięczna przy zmianie liczby kolejek ———
type Pam = { kol?: Record<string, number> };
const pam = (s: StanGry): Pam => ((s as unknown as { _pensjeMies?: Pam })._pensjeMies ??= {});

/** Raz na sezon (i przy zmianie składu lig): gdy liga klubu gracza ma inną liczbę kolejek niż przy podpisaniu umów,
 *  stawka na kolejkę jest przeliczana tak, by MIESIĘCZNA płaca się nie zmieniła (umowa jest miesięczna). */
export function utrzymajPensjeMiesieczne(s: StanGry): void {
  const k = s.kluby[s.mojKlub]; if (!k) return;
  const p = pam(s); p.kol ??= {};
  const n = kolejekLigi(s, k.poziom);
  const stare = p.kol[k.id];
  p.kol[k.id] = n;
  if (!stare || stare === n) return;
  const f = stare / n;
  for (const id of k.zawodnicy) {
    const z = s.zawodnicy[id]; if (!z) continue;
    if (z.macierzysty && z.macierzysty !== k.id) continue; // wypożyczony do nas — płaci wg umowy klubu macierzystego
    z.pensja = Math.round(z.pensja * f);
    if (z.pensjaPelna) z.pensjaPelna = Math.round(z.pensjaPelna * f);
    if (z.doplataMacierzystego) z.doplataMacierzystego = Math.round(z.doplataMacierzystego * f);
  }
  for (const c of Object.values(k.sztab ?? {})) { const x = c as { pensja?: number } | undefined; if (x?.pensja) x.pensja = Math.round(x.pensja * f); }
}

// ——— migracja starych zapisów (teksty z kwotą na kolejkę) ———
const WZOR = /(\d[\d\s .]*)\s?zł\s?\/\s?(?:kolejkę|kol\.)/g;
/** Przepisuje „1 200 zł/kol.” na kwotę miesięczną wg obecnej ligi gracza (teksty historyczne — przybliżenie). */
export function tekstNaMiesiac(s: StanGry, t: string): string {
  if (!t || !/zł\s?\/\s?(kolejkę|kol\.)/.test(t)) return t;
  return t.replace(WZOR, (_, liczba: string) => {
    const v = Number(String(liczba).replace(/[\s .]/g, ""));
    return Number.isFinite(v) ? zlMies(s, v) : _;
  });
}
/** Migracja zapisu: teksty skrzynki, ważnych wiadomości i dzienników negocjacji przechodzą na zł/mies.; zapamiętuje
 *  liczbę kolejek ligi, przy której zawarto obecne umowy. Idempotentna. */
export function migrujPensjeMiesieczne(s: StanGry): void {
  const p = pam(s);
  if ((p as { m?: number }).m === 1) return;
  for (const w of s.wiadomosci ?? []) if (w?.tekst) w.tekst = tekstNaMiesiac(s, w.tekst);
  for (const w of ((s as unknown as { wiadomosciWazne?: { tekst: string }[] }).wiadomosciWazne ?? [])) if (w?.tekst) w.tekst = tekstNaMiesiac(s, w.tekst);
  for (const n of s.negocjacje ?? []) if (Array.isArray(n.dziennik)) n.dziennik = n.dziennik.map((t) => tekstNaMiesiac(s, t));
  const k = s.kluby[s.mojKlub]; if (k) { p.kol ??= {}; p.kol[k.id] ??= kolejekLigi(s, k.poziom); }
  (p as { m?: number }).m = 1;
}
