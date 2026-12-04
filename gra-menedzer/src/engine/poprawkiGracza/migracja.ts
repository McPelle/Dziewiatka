// Migracja starych zapisów dla poprawek gracza (wołane z ui/zapis.ts → przygotuj): pusty stan poprawek i podmiana
// nazw sponsorów klubu gracza z dawnych pul, które przypominały prawdziwe firmy/marki/kluby, na wymyślone z generatora.
import { PRODUCENCI, SPONSORZY_NAZWY, ZMIANY_NAZW_SPONSOROW } from "../sezon";
import type { StanGry } from "../types";
import { nazwaPodejrzana } from "./nazwySponsorow";
import { odswiezNazwySponsorow } from "./sponsorzy";
import { migrujPoprawki } from "./stan";

// kopia dawnej puli partnerów branżowych (sezon.ts → PULA_BRANZ, nieeksportowana)
const DAWNE_BRANZOWE = ["Górski Potok", "Zdrojowa", "Beskidzka Woda", "Energix", "Malinowy Sad", "Ice-Pol", "Kryształowa", "Sokpol",
  "MediCentrum", "Klinika Sport-Med", "FizjoPlus", "OrtoMed", "Centrum Rehabilitacji Ruch", "Przychodnia Zdrowie", "DiagnoLab",
  "AutoStar", "Pol-Car Salon", "MotoPol", "AutoCentrum", "KarPol Dealer", "Opony Max", "AutoGaz Serwis",
  "WiślanBank", "FortBank", "ProBank", "BankSpółdz", "Kasa Regio", "UbezpieczBank", "Leasing Plus",
  "GrandBet", "SolidBet", "MaxBet", "BetPol", "TypStar", "GolBet", "Fortuna Typu",
  "PortalSport", "Radio Fala", "TV Region", "Sport24 Portal", "Gazeta Lokalna", "Radio Plus Region",
  "EduSport", "Fundacja Młody Sport", "Kids Arena", "Szkoła Językowa Atlas", "ZdrowyStart", "Junior Bank"];

/** Nazwy z dawnych pul do podmiany: przypominające prawdziwe marki (filtr) + dawne nazwy z listy zmian. */
export function dawneNazwyDoPodmiany(): Set<string> {
  const pule = [...SPONSORZY_NAZWY, ...PRODUCENCI, ...DAWNE_BRANZOWE];
  return new Set([...pule.filter(nazwaPodejrzana), ...Object.keys(ZMIANY_NAZW_SPONSOROW)]);
}

export function migrujPoprawkiGracza(s: StanGry): void {
  migrujPoprawki(s);
  if (!s.poprawki!.nazwyOdswiezone) { odswiezNazwySponsorow(s, dawneNazwyDoPodmiany()); s.poprawki!.nazwyOdswiezone = true; }
}
