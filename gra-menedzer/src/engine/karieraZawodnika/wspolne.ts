// Wspólne pomocnicze kariery zawodnika (bez zależności od reszty modułu — unika cykli importów).
import type { StanGry, Zawodnik } from "../types";
import { dataBiezaca } from "../dzien";
import { kluczDnia } from "../planDnia";
import { dziennik, momentyDziennika, zapiszMoment, type TypMomentu } from "../dziennik";
import type { AktywnoscDnia, StanKarieryZawodnika, WpisDziennika } from "./typy";

/** Czy stan to kariera zawodnika. */
export const czyKarieraZawodnika = (s: StanGry | null | undefined): boolean => !!s?.karieraZawodnika;
/** Stan kariery zawodnika (rzuca, gdy to kariera menedżera). */
export function kzStan(s: StanGry): StanKarieryZawodnika {
  if (!s.karieraZawodnika) throw new Error("To nie jest kariera zawodnika.");
  return s.karieraZawodnika;
}
/** „Mój zawodnik” (obiekt w świecie gry). */
export function mojZawodnik(s: StanGry): Zawodnik {
  const kz = kzStan(s); const z = s.zawodnicy[kz.zawodnikId];
  if (!z) throw new Error("Brak zawodnika kariery w świecie gry.");
  return z;
}
/** 2.1.12: numer na koszulce (karta kolekcjonerska, profil, strój) — jedno źródło dla obu karier. Zawodnik kariery w akademii
 *  gra z numerem drużyny juniorów (kz.numerAkademii; silnik nie numeruje akademii, z.numer = 0), pozostali — z.numer. */
export function numerNaKoszulce(s: StanGry, z: Zawodnik): number | null {
  const kz = s.karieraZawodnika;
  if (kz && kz.zawodnikId === z.id && kz.druzyna !== "seniorzy") return kz.numerAkademii ?? null;
  return z.numer || null;
}
/** Dzień gry — wspólne źródło daty „dziś” (engine/dzien.ts: dataBiezaca), jak w karierze menedżera. */
export const dzisData = dataBiezaca;
/** Data wpisu w formacie dd.mm.rrrr (raporty i dziennik zawodnika; dzien.ts: dataWpisu to format słowny). */
export const dataWpisu = (d: Date) => `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
/** Klucz dnia rrrr-mm-dd — wspólny z planem dnia menedżera (planDnia.ts: kluczDnia). */
export const isoData = kluczDnia;

/** Wpis w dzienniku kariery — wspólny dziennik (engine/dziennik.ts: zapiszMoment), klucz „kz|n” = moment zawodnika. */
export function wpisDziennika(s: StanGry, ikona: string, tekst: string, data?: Date, typ: TypMomentu = "inne", waga: 1 | 2 | 3 = 1, opis?: string) {
  const kz = kzStan(s);
  const n = (kz.nrWpisu = (kz.nrWpisu ?? 0) + 1);
  zapiszMoment(s, { klucz: `kz|${n}`, typ, ikona, tytul: tekst, data: dataWpisu(data ?? dzisData(s)), waga, ...(opis ? { opis } : {}) });
}
/** Wpisy dziennika zawodnika (najnowszy pierwszy). */
export function wpisyDziennika(s: StanGry, ile = 80): WpisDziennika[] {
  const m = momentyDziennika(s).filter((x) => x.klucz.startsWith("kz|"));
  const w: WpisDziennika[] = [];
  for (let i = m.length - 1; i >= 0 && w.length < ile; i--) w.push({ data: m[i].data ?? "", sezon: m[i].sezon, ikona: m[i].ikona, tekst: m[i].tytul });
  return w;
}
/** Migracja: dawny kz.dziennik → wspólny dziennik; momenty trenera AI (bez klucza „kz|”) nie należą do zawodnika. */
export function migrujDziennikZawodnika(s: StanGry) {
  const kz = kzStan(s); const d = dziennik(s);
  d.momenty = d.momenty.filter((x) => x.klucz.startsWith("kz|"));
  if (!kz.dziennik?.length) { delete kz.dziennik; return; }
  for (const w of [...kz.dziennik].reverse()) {
    const n = (kz.nrWpisu = (kz.nrWpisu ?? 0) + 1);
    zapiszMoment(s, { klucz: `kz|${n}`, typ: "inne", ikona: w.ikona, tytul: w.tekst, data: w.data, sezon: w.sezon });
  }
  delete kz.dziennik;
}

/** Domyślne zajęcia dodatkowe: trening 1:1 najsłabszej z kluczowych grup pozycji, intensywność normalna. */
export function domyslnaAktywnosc(z: Zawodnik): AktywnoscDnia {
  const grupa = z.poz === "BR" ? "br" : z.poz === "OBR" ? "obr" : z.poz === "POM" ? "pod" : "str";
  return { rodzaj: "trening1na1", fokus: { grupa }, intensywnosc: "normalna" };
}
