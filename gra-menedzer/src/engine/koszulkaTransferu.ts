// Numer na koszulce po transferze (kupno, sprzedaż, wolny transfer, wypożyczenie, powrót z wypożyczenia) i ciekawostki z nim
// związane. Wywoływane przez swiat.ts → nadajNumerNowemu (jedno miejsce dla wszystkich dróg transferowych) i przejscieDoKlubu.
//
// Realia (z regulaminów i praktyki polskiej piłki):
// • szczebel centralny (Ekstraklasa, I i II liga — rozgrywki prowadzone przez Ekstraklasę SA / PZPN): numery stałe na cały
//   sezon, z zakresu 1–99, zgłaszane wraz z zawodnikiem; nazwisko na plecach (Regulamin rozgrywek Ekstraklasy / PZPN — „numery
//   od 1 do 99”); numer nie może się powtarzać w kadrze;
// • III liga i niżej (rozgrywki ZPN): numer wpisuje się do protokołu (sprawozdania) przed meczem — stałe numery nie są wymagane;
//   kluby amatorskie (klasa okręgowa, A, B) grają zwykle jednym kompletem z numerami 1–22 — dlatego „77” z Ekstraklasy w A-klasie
//   zostaje w szafie (praktyka, nie przepis);
// • numery zastrzeżone po legendach (Klub.numeryZastrzezone, engine/muzeum.ts) nie są nadawane nikomu;
// • zawodnik, który wraca do klubu (z wypożyczenia lub po latach), najchętniej bierze numer, z którym tu grał;
// • gdy „jego” numer jest zajęty — polski zwyczaj szatni: dokłada dziesiątkę (9 → 19), dubluje cyfrę (7 → 77), odwraca (17 → 71).
import type { Klub, StanGry, Zawodnik } from "./types";
import { dopKlubu, zKlubu, imieINazwisko } from "./odmiana";
import { przytnijSkrzynke } from "./skrzynka";

const odm = (n: number, a: string, b: string, c: string) => `${n} ${n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c}`;

/** Trwała pamięć koszulek zawodnika (opcjonalne pole Zawodnik.koszulka — stare zapisy jej nie mają). */
export interface KoszulkaZawodnika {
  /** numer noszony w danym klubie (klubId → numer); ostatnie 8 klubów */
  numery?: Record<string, number>;
  /** ostatni wybór numeru po zmianie klubu */
  wybor?: { klubId: string; sezon: number; numer: number; preferowany?: number; powod: PowodNumeru; zajetyPrzez?: string; tekst?: string };
}
export type PowodNumeru = "zachowal" | "powrot" | "wariant" | "pozycja" | "kolejny" | "komplet" | "brak";

/** Szczebel amatorski: jeden komplet z numerami 1–22 (praktyka klas okręgowej, A i B). */
export const POZIOM_KOMPLETU = 7;
export const MAKS_W_KOMPLECIE = 22;

/** Warianty „zajętego” numeru wg zwyczaju szatni (bez powtórzeń, 1–99). */
export function wariantyNumeru(n: number): number[] {
  const out: number[] = [];
  const dodaj = (x: number) => { if (Number.isInteger(x) && x >= 2 && x <= 99 && x !== n && !out.includes(x)) out.push(x); };
  if (n < 10) { dodaj(n * 11); dodaj(n + 10); dodaj(n + 20); dodaj(n * 10); }
  else { dodaj(n % 10 === Math.floor(n / 10) ? n : Number(String(n).split("").reverse().join(""))); dodaj(n + 10); dodaj(n - 10); dodaj(n % 10 ? (n % 10) * 11 : n + 1); }
  return out;
}

const ok = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 99;

export interface WyborNumeru { numer: number; powod: PowodNumeru; preferowany?: number; zajetyPrzez?: string; zastrzezony?: boolean }

/** Wybór numeru dla zawodnika dołączającego do klubu. `prefPoz` — numery typowe dla pozycji (swiat.ts NUMERY_POZ). */
export function wybierzNumer(s: StanGry, klub: Klub, z: Zawodnik, prefPoz: number[]): WyborNumeru {
  const zastrz = new Set<number>(klub.numeryZastrzezone ?? []);
  const kto = new Map<number, Zawodnik>();
  for (const id of klub.zawodnicy) { const x = s.zawodnicy[id]; if (x && id !== z.id && ok(x.numer)) kto.set(x.numer, x); }
  const wolny = (n: number) => ok(n) && !zastrz.has(n) && !kto.has(n);
  const komplet = klub.poziom >= POZIOM_KOMPLETU;
  const wKomplecie = (n: number) => !komplet || n <= MAKS_W_KOMPLECIE;
  const dawny = z.koszulka?.numery?.[klub.id];
  // 1) powrót: numer, z którym grał w tym klubie
  if (ok(dawny) && wolny(dawny) && wKomplecie(dawny)) return { numer: dawny, powod: dawny === z.numer ? "zachowal" : "powrot", preferowany: dawny };
  // 2) dotychczasowy numer, jeśli wolny (i mieści się w komplecie)
  const pref = ok(dawny) ? dawny : ok(z.numer) ? z.numer : undefined;
  if (ok(z.numer) && wolny(z.numer) && wKomplecie(z.numer)) return { numer: z.numer, powod: "zachowal", preferowany: z.numer };
  const zajetyPrzez = pref != null && kto.has(pref) ? `${kto.get(pref)!.imie} ${kto.get(pref)!.nazwisko}` : undefined;
  const zastrzezony = pref != null && zastrz.has(pref);
  // 3) wariant ulubionego numeru (9 → 99/19, 17 → 71…)
  if (pref != null && (zajetyPrzez || zastrzezony)) {
    const w = wariantyNumeru(pref).find((x) => wolny(x) && wKomplecie(x));
    if (w != null) return { numer: w, powod: "wariant", preferowany: pref, zajetyPrzez, zastrzezony };
  }
  // 4) numer typowy dla pozycji, potem pierwszy wolny (SIL-068: ostatecznie „1” także dla zawodnika z pola; brak → 0)
  const poz = prefPoz.find((x) => wolny(x) && wKomplecie(x));
  const powodPoz: PowodNumeru = pref != null && komplet && pref > MAKS_W_KOMPLECIE ? "komplet" : "pozycja";
  if (poz != null) return { numer: poz, powod: powodPoz, preferowany: pref, zajetyPrzez, zastrzezony };
  const kol = Array.from({ length: 98 }, (_, i) => i + 2).find((x) => wolny(x) && wKomplecie(x)) ?? Array.from({ length: 98 }, (_, i) => i + 2).find(wolny);
  if (kol != null) return { numer: kol, powod: pref != null && komplet && pref > MAKS_W_KOMPLECIE ? "komplet" : "kolejny", preferowany: pref, zajetyPrzez, zastrzezony };
  return { numer: wolny(1) ? 1 : 0, powod: wolny(1) ? "kolejny" : "brak", preferowany: pref, zajetyPrzez, zastrzezony };
}

/** Tekst ciekawostki o numerze (null — nic ciekawego: zachował numer albo pierwszy numer w karierze). */
export function tekstNumeru(z: Pick<Zawodnik, "imie" | "nazwisko">, klub: Pick<Klub, "nazwa" | "poziom">, w: WyborNumeru): string | null {
  const kto = `${imieINazwisko(z)}`;
  if (w.powod === "powrot") return `👕 ${kto} odzyskuje swój dawny numer ${w.numer} — czekał na niego w szatni.`;
  if (w.preferowany == null || w.powod === "zachowal") return null;
  if (w.powod === "komplet") return `👕 ${kto} grał dotąd z „${w.preferowany}”, ale w ${klub.poziom >= 8 ? "A/B-klasie" : "okręgówce"} klub ma jeden komplet z numerami 1–${MAKS_W_KOMPLECIE}. Kierownik drużyny wręcza mu koszulkę z numerem ${w.numer}.`;
  if (w.zastrzezony) return `👕 Numer ${w.preferowany} jest w klubie zastrzeżony po legendzie — ${kto} ${w.powod === "wariant" ? `bierze ${w.numer}, „żeby było blisko”` : `dostaje ${w.numer}`}.`;
  if (w.zajetyPrzez) {
    if (w.powod === "wariant") {
      const p = w.preferowany, n = w.numer;
      const jak = n === p * 11 ? "ulubiona cyfra, tylko podwójnie" : p < 10 && n === p + 10 ? "ulubiona cyfra z jedynką z przodu" : p < 10 && n % 10 === p ? "ulubiona cyfra została na końcu"
        : String(n) === String(p).split("").reverse().join("") ? "te same cyfry, tylko przestawione" : n % 10 === p % 10 ? "końcówka się zgadza" : "najbliżej starego, jak się dało";
      return `👕 ${kto} chciał dalej grać z „${p}”, ale ten numer nosi ${w.zajetyPrzez}. Wybrał ${n} — ${jak}.`;
    }
    return `👕 Numer ${w.preferowany} nosi w klubie ${w.zajetyPrzez} — ${kto} dostaje ${w.numer}.`;
  }
  return null;
}

/** Zapamiętuje numer zawodnika w klubie (ostatnie 8 klubów) i ostatni wybór. */
export function zapamietajNumer(s: StanGry, z: Zawodnik, klub: Klub, w?: WyborNumeru) {
  if (!ok(z.numer)) return;
  const k = (z.koszulka ??= {});
  const numery = { ...(k.numery ?? {}) }; delete numery[klub.id]; numery[klub.id] = z.numer;
  const klucze = Object.keys(numery); for (const x of klucze.slice(0, Math.max(0, klucze.length - 8))) delete numery[x];
  k.numery = numery;
  if (w) k.wybor = { klubId: klub.id, sezon: s.sezon, numer: z.numer, preferowany: w.preferowany, powod: w.powod, ...(w.zajetyPrzez ? { zajetyPrzez: w.zajetyPrzez } : {}), ...(tekstNumeru(z, klub, w) ? { tekst: tekstNumeru(z, klub, w)! } : {}) };
}

/** Wiadomość do skrzynki (bez importu sezon.ts — unikamy cyklu swiat ↔ sezon). */
export function wiadomoscKoszulki(s: StanGry, tekst: string) {
  if (!Array.isArray(s.wiadomosci)) return;
  if (s.wiadomosci.slice(0, 6).some((w) => w.tekst === tekst)) return;
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst });
  przytnijSkrzynke(s);
}

/** Ciekawostka „powrót”: zawodnik wraca do klubu, w którym już grał (nie liczy się zwykły powrót z wypożyczenia — osobny tekst).
 *  Wołane z przejscieDoKlubu PRZED dopisaniem nowego etapu kariery. */
export function ciekawostkaPowrotu(s: StanGry, z: Zawodnik, klubNazwa: string): string | null {
  const kar = z.kariera ?? [];
  const otw = kar[kar.length - 1];
  const wczesniej = kar.filter((w) => w.klub === klubNazwa && w.do != null);
  if (!wczesniej.length) return null;
  const ost = wczesniej[wczesniej.length - 1];
  const kto = `${imieINazwisko(z)}`;
  if (otw && otw.do === null && otw.wypozyczenie) return `🔁 ${kto} wraca z wypożyczenia ${zKlubu(otw.klub)} — od jutra znów w barwach ${dopKlubu(klubNazwa)}.`;
  const lat = Math.max(0, s.sezon - (ost.do ?? s.sezon));
  const wychowanek = z.wychowanek === klubNazwa;
  const ile = lat >= 2 ? ` po ${lat} latach` : lat === 1 ? " po roku" : "";
  if (wychowanek) return `🏡 Powrót do domu: wychowanek ${kto} wraca${ile} do ${dopKlubu(klubNazwa)}. Na trybunach jeszcze pamiętają go z juniorów.`;
  return `🔙 Powrót: ${kto} wraca${ile} do ${dopKlubu(klubNazwa)}, gdzie grał ${ost.od === ost.do ? `w sezonie ${ost.od}` : `w latach ${ost.od}–${ost.do}`}${ost.mecze > 0 ? ` (${odm(ost.mecze, "mecz", "mecze", "meczów")}${ost.gole > 0 ? `, ${odm(ost.gole, "gol", "gole", "goli")}` : ""})` : ""}.`;
}
