// Strażnik „Mojego zawodnika”: moduły świata (akademia, rynek, wyjazdy za granicę, porządki kadr, unikalne imiona w kadrze)
// działają na wszystkich zawodnikach — w karierze zawodnika gracz nie może zniknąć ani zmienić klubu bez decyzji gracza
// (transfery: 2.0.2). Po każdym dniu: kopia stanu zawodnika; przed i po dniu: przywrócenie tożsamości, klubu, statusu amatora.
import type { StanGry, Zawodnik } from "../types";
import { rozpocznijKariere } from "../sezon";
import { nadajNumerNowemu, przejscieDoKlubu } from "../swiat";
import type { Druzyna } from "./typy";
import { dataWpisu, dzisData, kzStan, wpisDziennika } from "./wspolne";
import { opisUmowy } from "./przepisy";

const kopia = <T>(x: T): T => JSON.parse(JSON.stringify(x));

export function zapamietajZawodnika(s: StanGry) {
  const kz = kzStan(s); const z = s.zawodnicy[kz.zawodnikId];
  if (z) kz.kopia = kopia(z);
}

function odnotuj(s: StanGry, powod: string) {
  const kz = kzStan(s);
  (kz.odtworzenia ??= []).push({ data: dataWpisu(dzisData(s)), powod });
  if (kz.odtworzenia.length > 50) kz.odtworzenia.splice(0, kz.odtworzenia.length - 50);
}

/** Przywraca zawodnika i jego miejsce w klubie gracza. Zwraca liczbę poprawek. */
export function pilnujZawodnika(s: StanGry): number {
  const kz = kzStan(s); let n = 0;
  if (kz.koniec) return 0; // 2.0.5: po zakończeniu kariery zawodnik nie wraca do kadry (kopia w s.poKarierze)
  let z = s.zawodnicy[kz.zawodnikId];
  if (!z) {
    if (!kz.kopia) throw new Error("Zawodnik kariery zniknął ze świata gry, brak kopii.");
    z = s.zawodnicy[kz.zawodnikId] = kopia(kz.kopia); n++; odnotuj(s, "usunięty ze świata — odtworzony z kopii");
  }
  const k = s.kluby[s.mojKlub];
  if (z.klubId !== s.mojKlub) {
    const inny = z.klubId ? s.kluby[z.klubId] : undefined;
    if (inny) { inny.zawodnicy = inny.zawodnicy.filter((x) => x !== z!.id); inny.juniorzy = (inny.juniorzy ?? []).filter((x) => x !== z!.id); }
    odnotuj(s, `zmiana klubu bez decyzji gracza (${inny?.nazwa ?? "bez klubu"}) — cofnięta`);
    z.klubId = s.mojKlub; n++;
  }
  s.wolni = s.wolni.filter((x) => x !== z!.id);
  const wKadrze = k.zawodnicy.includes(z.id), wAkademii = (k.juniorzy ?? []).includes(z.id);
  if (kz.druzyna !== "seniorzy" && wKadrze) {
    // silnik sam promował (koniec akademii) — przyjmujemy awans do seniorów
    kz.druzyna = "seniorzy"; k.juniorzy = (k.juniorzy ?? []).filter((x) => x !== z!.id);
    wpisDziennika(s, "⬆", `Kończysz akademię i zostajesz w kadrze pierwszego zespołu klubu ${k.nazwa}.`);
  } else if (kz.druzyna === "seniorzy" && !wKadrze) {
    k.zawodnicy.push(z.id); k.juniorzy = (k.juniorzy ?? []).filter((x) => x !== z!.id); n++; odnotuj(s, "wypadł z kadry seniorów — przywrócony");
    if (!z.numer) nadajNumerNowemu(s, k, z);
  } else if (kz.druzyna !== "seniorzy" && !wAkademii) {
    (k.juniorzy ??= []).push(z.id); n++; odnotuj(s, "wypadł z akademii — przywrócony");
  }
  // tożsamość (unikalneNazwiska, odrealnianie imienników) — zawodnik gracza zachowuje imię, nazwisko i datę urodzenia
  if (kz.kopia) for (const p of ["imie", "nazwisko", "dataUr"] as const) if (kz.kopia[p] && z[p] !== kz.kopia[p]) { (z as unknown as Record<string, unknown>)[p] = kz.kopia[p]; n++; }
  // status amatora (2.0.0 — bez kontraktów zawodowych, bez wystawiania na rynek)
  z.kontraktTyp = "amator"; z.pensja = 0;
  if (z.kontraktDo < s.sezon + 1) z.kontraktDo = s.sezon + 1;
  z.prosiOTransfer = false; delete z.wystawiony; delete z.wystawionyWyp; delete z.przyszlyKlub; delete z.macierzysty; delete z.wypozyczenieDo; delete z.test;
  return n;
}

/** Przeniesienie zawodnika do klubu (punkt zaczepienia transferów 2.0.2; w 2.0.0 tylko awaryjnie: klub poza rozgrywkami,
 *  koniec akademii bez miejsca w kadrze). Świat „menedżera” przechodzi za zawodnikiem (kalendarz nowej drużyny). */
/** Zmiana drużyny zawodnika W TYM SAMYM klubie (akademia → seniorzy). Zmiana klubu to transfer — łatka 2.0.2
 *  (transfery.ts / swiat.ts: przejscieDoKlubu); do tego czasu zapisujemy punkt zaczepienia `hakTransferu`
 *  i NIE używamy rozpocznijKariere (kasowałoby akademię starego klubu i otwierało „karierę trenera”). Zwraca false, gdy
 *  potrzebny byłby transfer. */
export function przeniesDoKlubu(s: StanGry, klubId: string, druzyna: Druzyna, powod = "zmiana klubu"): boolean {
  const kz = kzStan(s); const z = s.zawodnicy[kz.zawodnikId] as Zawodnik;
  if (klubId !== s.mojKlub) { kz.hakTransferu = { sezon: s.sezon, klubId, powod }; return false; }
  for (const k of Object.values(s.kluby)) { if (k.zawodnicy.includes(z.id)) k.zawodnicy = k.zawodnicy.filter((x) => x !== z.id); if (k.juniorzy?.includes(z.id)) k.juniorzy = k.juniorzy.filter((x) => x !== z.id); }
  const k = s.kluby[s.mojKlub];
  z.klubId = k.id;
  if (druzyna === "seniorzy") { k.zawodnicy.push(z.id); z.numer = 0; } else (k.juniorzy ??= []).push(z.id);
  przejscieDoKlubu(s, z, k.nazwa);
  if (druzyna === "seniorzy" && !z.numer) nadajNumerNowemu(s, k, z);
  kz.druzyna = druzyna;
  kz.umowa = { typ: "deklaracjaAmatora", klubId: k.id, od: s.sezon, do: s.sezon, opis: opisUmowy("deklaracjaAmatora", k.nazwa, s.sezon) };
  s.taktyka.auto = true;
  zapamietajZawodnika(s);
  return true;
}
