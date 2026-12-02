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
];
