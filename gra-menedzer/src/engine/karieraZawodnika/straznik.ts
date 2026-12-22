// Strażnik „Mojego zawodnika”: moduły świata (akademia, rynek, wyjazdy za granicę, porządki kadr, unikalne imiona w kadrze)
// działają na wszystkich zawodnikach — w karierze zawodnika gracz nie może zniknąć ani zmienić klubu bez decyzji gracza
// (2.0.2: legalne zmiany klubu — karieraZawodnika/rynek.ts). Po każdym dniu: kopia stanu zawodnika; przed i po dniu: przywrócenie tożsamości, klubu, statusu amatora.
import type { StanGry, Zawodnik } from "../types";
import { rozpocznijKariere } from "../sezon";
import { nadajNumerNowemu, przejscieDoKlubu } from "../swiat";
import type { Druzyna } from "./typy";
import { dataWpisu, dzisData, kzStan, wpisDziennika } from "./wspolne";
import { opisUmowy } from "./przepisy";
import { typKontraktu } from "../kontrakty/przepisy";

const kopia = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const POLA_UMOWY = ["kontraktTyp", "kontraktDo", "kontraktOd", "pensja", "klauzula", "bonusy", "udzialTransferu", "macierzysty", "wypozyczenieDo", "pensjaPelna", "doplataMacierzystego", "odsprzedaz"] as const;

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
    // umowa sprzed nielegalnej zmiany (np. podkupienie z akademii podpisuje kontrakt w nowym klubie) — wraca razem z klubem
    if (kz.kopia) for (const p of POLA_UMOWY) (z as unknown as Record<string, unknown>)[p] = (kz.kopia as unknown as Record<string, unknown>)[p];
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
  // status i umowa (2.0.2: kontrakty z engine/kontrakty — amator ma deklarację odnawianą co sezon, bez pensji)
  if (typKontraktu(z) === "amator") { z.pensja = 0; if (z.kontraktDo < s.sezon + 1) z.kontraktDo = s.sezon + 1; }
  if (z.przyszlyKlub && z.przyszlyKlub.klubId === z.klubId) delete z.przyszlyKlub; // 2.1.18 (P72): umowa wstępna z INNYM klubem (decyzja zawodnika) zostaje
  delete z.wystawionyWyp; // wystawianie na wypożyczenie — decyzja menedżera, nie zawodnika
  synchronizujUmowe(s, z);
  return n;
}

/** Umowa w profilu kariery (kz.umowa) zgodna z kontraktem zawodnika w świecie gry. */
export function synchronizujUmowe(s: StanGry, z: Zawodnik) {
  const kz = kzStan(s); const t = typKontraktu(z); const k = s.kluby[s.mojKlub];
  if (t === "amator") {
    if (kz.umowa.typ === "kontraktowy" || kz.umowa.typ === "zawodowy") kz.umowa = { typ: "deklaracjaAmatora", klubId: k.id, od: s.sezon, do: s.sezon, opis: opisUmowy("deklaracjaAmatora", k.nazwa, s.sezon) };
    return;
  }
  const klubId = z.macierzysty ?? z.klubId ?? k.id; const nazwa = s.kluby[klubId]?.nazwa ?? k.nazwa;
  if (kz.umowa.typ !== t || kz.umowa.klubId !== klubId || kz.umowa.do !== z.kontraktDo) {
    const od = kz.umowa.typ === t && kz.umowa.klubId === klubId ? kz.umowa.od : (z.kontraktOd ?? s.sezon);
    kz.umowa = { typ: t, klubId, od, do: z.kontraktDo, opis: opisUmowy(t, nazwa, z.kontraktDo) + (z.macierzysty ? ` (wypożyczenie do klubu ${k.nazwa})` : "") };
  }
}

/** Zmiana drużyny zawodnika W TYM SAMYM klubie (akademia → seniorzy). Zmiana klubu to transfer (2.0.2: `przejdzDoKlubu`
 *  po decyzji gracza w engine/kontrakty); tu inny klub zapisuje tylko `hakTransferu` (rynek.ts zamienia go w ofertę).
 *  Zwraca false, gdy potrzebny byłby transfer. */
export function przeniesDoKlubu(s: StanGry, klubId: string, druzyna: Druzyna, powod = "zmiana klubu", opcje: { zachowajUmowe?: boolean } = {}): boolean {
  const kz = kzStan(s); const z = s.zawodnicy[kz.zawodnikId] as Zawodnik;
  if (klubId !== s.mojKlub) { kz.hakTransferu = { sezon: s.sezon, klubId, powod }; return false; }
  for (const k of Object.values(s.kluby)) { if (k.zawodnicy.includes(z.id)) k.zawodnicy = k.zawodnicy.filter((x) => x !== z.id); if (k.juniorzy?.includes(z.id)) k.juniorzy = k.juniorzy.filter((x) => x !== z.id); }
  const k = s.kluby[s.mojKlub];
  z.klubId = k.id;
  if (druzyna === "seniorzy") { k.zawodnicy.push(z.id); z.numer = 0; } else (k.juniorzy ??= []).push(z.id);
  przejscieDoKlubu(s, z, k.nazwa);
  if (druzyna === "seniorzy" && !z.numer) nadajNumerNowemu(s, k, z);
  kz.druzyna = druzyna;
  if (!opcje.zachowajUmowe) {
    z.kontraktTyp = "amator"; z.pensja = 0; if (z.kontraktDo < s.sezon + 1) z.kontraktDo = s.sezon + 1;
    kz.umowa = { typ: "deklaracjaAmatora", klubId: k.id, od: s.sezon, do: s.sezon, opis: opisUmowy("deklaracjaAmatora", k.nazwa, s.sezon) };
  } else synchronizujUmowe(s, z);
  s.taktyka.auto = true;
  zapamietajZawodnika(s);
  return true;
}

/** Transfer / wypożyczenie zawodnika kariery (2.0.2, po decyzji gracza w engine/kontrakty): świat „menedżera” przechodzi
 *  do nowego klubu (`rozpocznijKariere` — kalendarz, taktyka, trener AI nowego klubu). Akademia starego klubu zostaje
 *  w świecie gry (rozpocznijKariere kasuje juniorów klubu, który opuszcza trener — zawodnik to nie trener). */
export function przejdzDoKlubu(s: StanGry, klubId: string, druzyna: Druzyna, opcje: { zachowajUmowe?: boolean } = {}): boolean {
  const kz = kzStan(s); const z = s.zawodnicy[kz.zawodnikId] as Zawodnik;
  if (klubId !== s.mojKlub) {
    for (const k of Object.values(s.kluby)) { if (k.zawodnicy.includes(z.id)) k.zawodnicy = k.zawodnicy.filter((x) => x !== z.id); if (k.juniorzy?.includes(z.id)) k.juniorzy = k.juniorzy.filter((x) => x !== z.id); }
    const stary = s.kluby[s.mojKlub];
    const juniorzy = [...(stary?.juniorzy ?? [])]; const zapis = juniorzy.map((id) => [id, s.zawodnicy[id]] as const);
    const nk = s.kluby[klubId];
    s.trener = `${nk.trenerImie ?? "Jan"} ${nk.trenerNazwisko ?? "Nowak"}`.trim();
    rozpocznijKariere(s, klubId);
    if (stary) { stary.juniorzy = juniorzy; for (const [id, x] of zapis) if (x && !s.zawodnicy[id]) s.zawodnicy[id] = x; }
    delete kz.hakTransferu;
  }
  return przeniesDoKlubu(s, klubId, druzyna, "transfer", opcje);
}
