// Indeks PRAWDZIWYCH osób znanych grze (imię + nazwisko). Służy jako bariera: od III ligi w dół nikt nie może nosić
// imienia i nazwiska prawdziwej osoby z danych gry (zawodnicy Ekstraklasy, 1. i 2. Ligi, kadrowicze, trenerzy z danych).
// Prawdziwe dane osobowe zostają wyłącznie w Ekstraklasie, 1. i 2. Lidze, w reprezentacjach i w klubach zagranicznych.
// Źródła indeksu (tylko pliki z danymi gry — nic nie jest pobierane): assets/rostery*.json, assets/kariery-realne.json,
// assets/kadry-realne.json, assets/budowa-realna/*.json, data/trenerzy.ts.
// Bez importów z silnika (swiat, sezon) — bez cykli.
import ROSTERY from "../../../assets/rostery.json";
import ROSTERY_POZ from "../../../assets/rostery-poz.json";
import ROSTERY_PELNE from "../../../assets/rostery-pelne.json";
import KARIERY from "../../../assets/kariery-realne.json";
import KADRY from "../../../assets/kadry-realne.json";
import B_E from "../../../assets/budowa-realna/ekstraklasa.json";
import B_1 from "../../../assets/budowa-realna/i-liga.json";
import B_2 from "../../../assets/budowa-realna/ii-liga.json";
import B_T from "../../../assets/budowa-realna/trenerzy.json";
import { TRENERZY } from "../../data/trenerzy";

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
  for (const rek of [KARIERY, KADRY, B_E, B_1, B_2, B_T] as unknown[]) for (const k of Object.keys(rek as object)) z.add(kluczOsoby(k.split("|")[0], ""));
  for (const t of Object.values(TRENERZY)) z.add(kluczOsoby(t.imie, t.nazwisko));
  z.delete("");
  _zbior = z;
  return z;
}

/** Czy imię i nazwisko należą do prawdziwej osoby z danych gry. */
export const czyRealnaOsoba = (imie: string | undefined, nazwisko: string | undefined) => realneOsoby().has(kluczOsoby(imie, nazwisko));
