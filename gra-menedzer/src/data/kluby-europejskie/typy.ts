// FORMAT DANYCH KLUBU ZAGRANICZNEGO (europejskie puchary) — opis w src/engine/generatorPucharowEuropejskich/README.md
// („Dane klubów zagranicznych”). Agent danych europejskich (prawdziwe składy, trenerzy, stadiony, stroje) wypełnia
// `uzupelnienia.ts` rekordami `UzupelnienieKlubu` po `id` z baza.ts — generator sam scala je z bazą przy wczytaniu.
// Zasady: tylko fakty publiczne ze źródłem (pole `zrodla`), BEZ herbów i logo marek (emblemat gra rysuje sama z barw).

/** Zawodnik zgłoszony przez klub (Lista A / B UEFA). */
export interface ZawodnikKlubuEuro {
  imie: string;
  nazwisko: string;
  dataUr?: string;           // „RRRR-MM-DD”
  kraj?: string;             // narodowość (polska nazwa kraju, jak w data/narodowosci.ts, np. „Hiszpania”)
  pozycja: "BR" | "OBR" | "POM" | "NAP";
  pozycjaSzczegolowa?: string; // np. „ŚO”, „LO”, „ŚPD”, „PS”… (jak engine/types PozycjaSzczegolowa)
  numer?: number;
  wzrost?: number;           // cm
  waga?: number;             // kg
  wartosc?: number;          // wartość rynkowa w euro (dane publiczne)
  wychowanek?: boolean;      // „club-trained” (art. 31.06 regulaminu LM) — do kwot zawodników szkolonych lokalnie
  szkolonyWKraju?: boolean;  // „association-trained” (art. 31.07)
  lista?: "A" | "B";
  ovr?: number;              // opcjonalnie: siła w skali gry (gdy brak — z wartości i roli)
  historia?: { klub: string; od: number; do?: number; mecze?: number; gole?: number; wyp?: boolean }[];
}

export interface OsobaKlubuEuro { imie: string; nazwisko: string; kraj?: string; dataUr?: string; od?: number }

/** Komplet stroju (rysowany generatorem 3D strojów — bez logotypów marek i sponsorów). */
export interface KompletEuro {
  koszulka: string;          // kolor główny #rrggbb
  wzor?: "gladki" | "pasy" | "pasyPoziome" | "polowki" | "szarfa" | "kratka" | "rekawy" | "prazki" | "pasPiers" | "pasSrodek" | "pasSzeroki" | "gradient"; // pasPiers — pas przez pierś, pasSrodek — pas pionowy środkiem, pasSzeroki — szeroki pas środkiem (ok. 42% przodu)
  kolor2?: string;           // kolor wzoru / detali
  kolnierz?: "okragly" | "v" | "polo" | "stojka";
  spodenki: string;
  getry: string;
  opis?: string;
  model?: ("spodenki" | "getry")[]; // części niepokazane w źródle, dobrane do koszulki
  zdj?: 1;                   // strój potwierdzony zdjęciem (sklep klubu, oficjalna prezentacja); brak = dane bez zdjęcia (Wikipedia)
}
/** Brak kompletu w źródle = brak pola (podgląd i mecz układają go z barw klubu). */
export interface StrojeEuro { sezon: string; domowy?: KompletEuro; wyjazdowy?: KompletEuro; trzeci?: KompletEuro; bramkarz?: KompletEuro[] }

/** Pełny rekord klubu w grze (baza + uzupełnienia). */
export interface KlubEuropejski {
  id: string;                // „ESP-real-madrid” (kod kraju UEFA + slug nazwy UEFA) — STAŁY klucz (zapisy gry!)
  nazwa: string;             // nazwa wyświetlana (polska forma, jeśli przyjęta w prasie: „Real Madryt”)
  nazwaUefa: string;         // nazwa jak w rankingu UEFA
  kraj: string;              // kod UEFA federacji (ESP)
  punkty: [number, number, number, number, number]; // punkty UEFA sezonów 2021/22…2025/26 (-1 = nie grał)
  sila: number;              // 40–92, skala gry (jak data/europa-kluby.ts); model — patrz buduj_kluby.py
  miasto?: string;
  stadion?: string;
  pojemnosc?: number;        // pojemność UEFA (miejsca siedzące)
  kategoriaUefa?: 1 | 2 | 3 | 4; // kategoria stadionu wg UEFA Stadium Infrastructure Regulations
  stadionZastepczy?: { nazwa: string; miasto: string; pojemnosc: number }; // gdy własny nie spełnia kategorii
  zalozony?: number;
  barwy?: [string, string];  // [główna, dodatkowa] #rrggbb
  przydomek?: string;
  herb?: string;             // klucz ORYGINALNEGO herbu (data/herbyObce.ts, np. „obcy-uefa-50051”) — brak = herb niepewny / niedostępny
  trener?: OsobaKlubuEuro;
  prezes?: OsobaKlubuEuro;
  kadra?: ZawodnikKlubuEuro[];
  stroje?: StrojeEuro;
  zrodla?: string[];         // URL-e źródeł faktów
}

/** Rekord uzupełnienia — wszystko poza `id` opcjonalne (nadpisuje bazę). */
export type UzupelnienieKlubu = Partial<Omit<KlubEuropejski, "id" | "punkty">> & { id: string };
