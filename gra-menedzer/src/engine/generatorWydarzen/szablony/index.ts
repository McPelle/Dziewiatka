// Rejestr szablonów reżysera. Nowy typ wydarzenia = nowy szablon tutaj (waga z żywego stanu, obsada, etapy).
import type { Szablon } from "../typy";
import { imprezaPrzedMeczem, klikaJezykowa, konfliktLiderow, urazNaTreningu } from "./szatnia";
import { protegowanyPrezesa, ultimatumZarzadu } from "./zarzad";
import { komornik, zaleglePensje } from "./finanse";
import { nowySponsor, sponsorSieWycofuje } from "./sponsor";
import { pracaNaZmiany, slubWDzienMeczu, sprawaRodzinna } from "./prywatne";
import { plotkaTransferowa } from "./plotki";
import { gestKibicow, protestKibicow } from "./kibice";
import { odsniezanie } from "./pogoda";
import { klubWKlopotach, rozmowyFuzyjne } from "./swiat";
import { SZABLONY_UCZCIWOSCI } from "../../uczciwoscRozgrywek/szablony";
import { sekcjaKobieca } from "../../pilkaKobieca/szablon"; // piłka kobieca w tle (audyt r9 pkt 28) // uczciwość rozgrywek: podejścia, zakłady, szkolenia (audyt r9 pkt 23)

export const SZABLONY: Szablon[] = [
  konfliktLiderow, klikaJezykowa, imprezaPrzedMeczem, urazNaTreningu,
  ultimatumZarzadu, protegowanyPrezesa,
  zaleglePensje, komornik,
  sponsorSieWycofuje, nowySponsor,
  sprawaRodzinna, pracaNaZmiany, slubWDzienMeczu,
  plotkaTransferowa,
  protestKibicow, gestKibicow,
  odsniezanie,
  klubWKlopotach, rozmowyFuzyjne,
  ...SZABLONY_UCZCIWOSCI, sekcjaKobieca,
];

/** Szablony modułów, które same zależą od silnika sezonu (np. zaufanieKibicow → swiat → sezon): rejestrują się z własnego
 *  index.ts, żeby rejestr nie wciągał ich przy ładowaniu (strażnik: cykl importów / TDZ). Ponowna rejestracja — bez zmian. */
export function zarejestrujSzablon(t: Szablon): void { if (!SZABLONY.some((x) => x.id === t.id)) SZABLONY.push(t); }
