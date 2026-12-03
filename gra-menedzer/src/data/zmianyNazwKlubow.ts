// Zmiany nazw drużyn w danych gry (nazwa w grze = nazwa w tabeli rozgrywek ZPN sezonu 2026/27: regiowyniki.pl, 90minut.pl).
// Słowniki (barwy, herby, stadiony, pojemności, derby, kibice…) są kluczowane nazwą — stare zapisy dostają nową nazwę
// przy wczytaniu (ui/zapis.ts → krok „nazwy klubów”), żeby trafiały w te same wpisy co nowa gra.
// Kluby w zapisie mają stałe id („k…”), więc zmiana `nazwa` nie rusza tabel, terminarzy ani historii.

/** Stara nazwa → nowa (województwo, w którym obowiązuje zmiana). */
export const ZMIANY_NAZW_KLUBOW: Record<string, { nazwa: string; woj: string }> = {
  "AP Kowale": { nazwa: "AP GKS Kowale", woj: "pomorskie" },
  "AP II Kowale": { nazwa: "AP GKS II Kowale", woj: "pomorskie" },
  "TLG Gdańsk": { nazwa: "Tylko Lechia Gdańsk", woj: "pomorskie" },
  "TLG II Gdańsk": { nazwa: "Tylko Lechia II Gdańsk", woj: "pomorskie" },
  "GKS Kolbudy": { nazwa: "AS Kolbudy", woj: "pomorskie" },
  "Cassubian AP": { nazwa: "AP Cassubian Bolszewo", woj: "pomorskie" },
  "KP Gdynia AP": { nazwa: "AP KP Gdynia", woj: "pomorskie" },
  "Sopocka Akademia Piłkarska": { nazwa: "SAP Sopot", woj: "pomorskie" },
  "Dragon Bojano": { nazwa: "LZS Dragon Bojano", woj: "pomorskie" },
  "Dragon II Bojano": { nazwa: "LZS Dragon II Bojano", woj: "pomorskie" },
  "Orkan Rumia MKS": { nazwa: "Orkan Rumia", woj: "pomorskie" },
  "Norda Karwia": { nazwa: "Nörda Karwia", woj: "pomorskie" },
  "Zatoka Puck": { nazwa: "Zatoka 95 Puck", woj: "pomorskie" },
  "Jastrząb Domatowo": { nazwa: "LZS Domatowo", woj: "pomorskie" },
  "Gryf Słupsk KS": { nazwa: "KS Gryf Słupsk", woj: "pomorskie" },
  "DSPN Supra Kwidzyn": { nazwa: "Supra Kwidzyn", woj: "pomorskie" },
  "Gryf Tczew KP": { nazwa: "Gryf Tczew", woj: "pomorskie" },
  "LZS Kębłowo": { nazwa: "KS Kębłowo", woj: "pomorskie" },
  "AP Koleczkowo": { nazwa: "KKS Koleczkowo", woj: "pomorskie" },
  "Eko-Prod Szemud": { nazwa: "Iskra Szemud", woj: "pomorskie" },
  "AP Przywidz": { nazwa: "AP FilSport Przywidz", woj: "pomorskie" },
  "Powiśle Pawlice-Rakowiec": { nazwa: "Powiśle Pawlice Rakowiec", woj: "pomorskie" },
  "Jurand Lasowice": { nazwa: "Jurand Lasowice Wielkie", woj: "pomorskie" },
  "AP Merchel Kolbudy": { nazwa: "Merchel Kolbudy", woj: "pomorskie" },
  "SPZZ Przejazdowo": { nazwa: "SPZŻ GTS Przejazdowo", woj: "pomorskie" },
  "LZS Więckowy": { nazwa: "KS Więckowy", woj: "pomorskie" },
  "KS Dziemiany": { nazwa: "Kaliszanka Dziemiany", woj: "pomorskie" },
  "Brda Wielkie Chełmy": { nazwa: "Temis-Brda Wielkie Chełmy", woj: "pomorskie" },
  "Orkan Huta": { nazwa: "Orkan Huta Brusy", woj: "pomorskie" },
  "LKS Waplewo": { nazwa: "LKS Waplewo Wielkie", woj: "pomorskie" },
  "GKS Straszewo": { nazwa: "Czarni Straszewo", woj: "pomorskie" },
};

/** Drużyny z nowym znakiem (inny herb/skrót niż poprzednik) — w zapisie zdejmowany jest stary klucz herbu. */
const NOWY_ZNAK: Record<string, { skrot: string; staryHerb: string }> = {
  "AS Kolbudy": { skrot: "ASK", staryHerb: "pom-gks-kolbudy" },
  "Iskra Szemud": { skrot: "ISZ", staryHerb: "pom-eko-prod-szemud" },
};

type KlubZapisu = { nazwa: string; woj?: string; herb?: string; skrot?: string; wlasny?: boolean };

/** Stary zapis: nazwy drużyn jak w tabelach 2026/27 (klub gracza też — to prawdziwa zmiana nazwy). */
export function migrujNazwyKlubow(s: { kluby?: Record<string, KlubZapisu> }): void {
  for (const k of Object.values(s.kluby ?? {})) {
    const z = k && !k.wlasny ? ZMIANY_NAZW_KLUBOW[k.nazwa] : undefined;
    if (!z || (k.woj && k.woj !== z.woj)) continue;
    k.nazwa = z.nazwa;
    const znak = NOWY_ZNAK[z.nazwa];
    if (znak) {
      k.skrot = znak.skrot;
      if (k.herb === znak.staryHerb) delete k.herb;
    }
  }
}
