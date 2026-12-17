// Indeks PRAWDZIWYCH osób znanych grze (imię + nazwisko). Służy jako bariera: od III ligi w dół nikt nie może nosić
// imienia i nazwiska prawdziwej osoby z danych gry (zawodnicy Ekstraklasy, 1. i 2. Ligi, kadrowicze, trenerzy z danych).
// Prawdziwe dane osobowe zostają wyłącznie w Ekstraklasie, 1. i 2. Lidze, w reprezentacjach i w klubach zagranicznych.
// Źródła indeksu (tylko pliki z danymi gry — nic nie jest pobierane): assets/rostery*.json, assets/kariery-realne.json,
// assets/kadry-realne.json, assets/budowa-realna/*.json, data/trenerzy.ts.
// Bez importów z silnika (swiat, sezon) — bez cykli.
import ROSTERY from "../../../assets/rostery.json";
import ROSTERY_POZ from "../../../assets/rostery-poz.json";
import ROSTERY_PELNE from "../../../assets/rostery-pelne.json";
import { KARIERY_STARE_DANE } from "../daneLeniwe"; // assets/kariery-realne.json — punkt 35: poza paczką startową
import KADRY from "../../../assets/kadry-realne.json";
import B_E from "../../../assets/budowa-realna/ekstraklasa.json";
import B_1 from "../../../assets/budowa-realna/i-liga.json";
import B_2 from "../../../assets/budowa-realna/ii-liga.json";
import B_T from "../../../assets/budowa-realna/trenerzy.json";
import { TRENERZY } from "../../data/trenerzy";
import { KADROWICZE_REALNI } from "../generatorReprezentacji/kadrowiczeRealne"; // #52: kadry Polski (A, U-21…U-17) — mały moduł danych, bez cykli
import { ustawBariereRealnych } from "./bariera";
export { bezImiennika, imiennikRealnej } from "./bariera";

/** Klucz porównania osoby: małe litery, NFC, pojedyncze spacje. */
export const kluczOsoby = (imie: string | undefined, nazwisko: string | undefined) =>
  `${imie ?? ""} ${nazwisko ?? ""}`.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();

let _zbior: Set<string> | null = null;
/** Zbiór kluczy wszystkich prawdziwych osób z danych gry (leniwie, raz na proces). */
export function realneOsoby(): Set<string> {
  if (_zbior) return _zbior;
  const z = new Set<string>();
  const dodajPary = (rek: unknown) => {
    for (const lista of Object.values(rek as Record<string, unknown[]>)) {
      if (!Array.isArray(lista)) continue;
      for (const w of lista) if (Array.isArray(w) && typeof w[0] === "string" && typeof w[1] === "string") z.add(kluczOsoby(w[0], w[1]));
    }
  };
  dodajPary(ROSTERY); dodajPary(ROSTERY_POZ); dodajPary(ROSTERY_PELNE);
  // klucze „Imię Nazwisko|DD.MM.RRRR”
  for (const rek of [KARIERY_STARE_DANE.dane(), KADRY, B_E, B_1, B_2, B_T] as unknown[]) for (const k of Object.keys(rek as object)) z.add(kluczOsoby(k.split("|")[0], ""));
  for (const t of Object.values(TRENERZY)) z.add(kluczOsoby(t.imie, t.nazwisko));
  for (const k of KADROWICZE_REALNI) z.add(kluczOsoby(k[0], "")); // kadrowicze (np. „Piotr Zieliński”) — wcześniej poza indeksem: generowany III-ligowiec nosił imię i nazwisko gwiazdy kadry (i jej cechy twarzy)
  z.delete("");
  _zbior = z;
  return z;
}

let _wyzsze: Set<string> | null = null;
/** Osoby z danych Ekstraklasy, 1. i 2. Ligi (pełne rostery, rostery z pozycjami, kariery i kadry realne, budowa-realna,
 *  trenerzy z data/trenerzy.ts). Reszta indeksu to dawne rostery klubów niższych lig (assets/rostery.json). */
export function realneWyzsze(): Set<string> {
  if (_wyzsze) return _wyzsze;
  const z = new Set<string>();
  for (const rek of [ROSTERY_POZ, ROSTERY_PELNE] as unknown[]) for (const lista of Object.values(rek as Record<string, unknown[]>))
    for (const w of Array.isArray(lista) ? lista : []) if (Array.isArray(w) && typeof w[0] === "string" && typeof w[1] === "string") z.add(kluczOsoby(w[0], w[1]));
  for (const rek of [KARIERY_STARE_DANE.dane(), KADRY, B_E, B_1, B_2, B_T] as unknown[]) for (const k of Object.keys(rek as object)) z.add(kluczOsoby(k.split("|")[0], ""));
  for (const t of Object.values(TRENERZY)) z.add(kluczOsoby(t.imie, t.nazwisko));
  for (const k of KADROWICZE_REALNI) z.add(kluczOsoby(k[0], "")); // jak w realneOsoby — kadrowicze to NIE „dane niższych lig” (migracja ich nie rusza)
  z.delete("");
  _wyzsze = z;
  return z;
}
/** Osoba z danych klubów III ligi i niżej (tylko dawne rostery niższych lig; nie z Ekstraklasy–2. Ligi). */
export const czyOsobaDanychNizszych = (imie: string | undefined, nazwisko: string | undefined) => {
  const k = kluczOsoby(imie, nazwisko);
  return realneOsoby().has(k) && !realneWyzsze().has(k);
};

/** Czy imię i nazwisko należą do prawdziwej osoby z danych gry. */
export const czyRealnaOsoba = (imie: string | undefined, nazwisko: string | undefined) => realneOsoby().has(kluczOsoby(imie, nazwisko));

// generatory, które nie mogą importować tego indeksu (data/trenerzy.ts), korzystają z bariery (bariera.ts)
ustawBariereRealnych(czyRealnaOsoba);
