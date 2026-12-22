// Łatka 2.1.18 — ludzie meczu: typy stanu (StanGry.ludzieMeczu). Bez importów silnika.
/** Grupy osób przy meczu z rejestru stadionu (klub gospodarza) albo miasta (policja, straż, media). */
export type GrupaMeczu = "steward" | "ratownik" | "podajacy" | "maskotka" | "vip" | "ultras" | "policjant" | "konny" | "strazak" | "fotoreporter" | "eskorta";

/** Osoba z rejestru stadionu/miasta (zapis kompaktowy: klucz tożsamości = slot + pokolenie — kluczOsobyMeczu; imię i nazwisko
 *  liczone z klucza — osobaZKlucza). */
export interface ZapisOsobyMeczu {
  /** DNA wyglądu (unikalne w świecie; przy kolizji przesunięte i ZAPISANE — nie zmienia się z dnia na dzień) */ d: number;
  /** rok urodzenia (sezon − wiek): osoba starzeje się z sezonem bez zapisu wieku */ r: number;
  /** płeć */ p: "M" | "K";
  /** pokolenie slotu (kolejna osoba na tym samym miejscu, np. podający, który skończył 18 lat) */ g: number;
}

export interface StanLudziMeczu {
  wersja: 1;
  /** slot „zakres|grupa|nr” → osoba */
  osoby: Record<string, ZapisOsobyMeczu>;
  /** blok miejsc kibiców stadionu (klubId → nr bloku 0..4095) — unikalny w rejestrze */
  bloki: Record<string, number>;
  /** zakresy obsadzone (sezon obsadzenia) */
  zakresy: Record<string, number>;
  /** 2.1.19 (L4): ostatni sezon rotacji zakresu (starzenie, odejścia, nowi) — rotacja nadrabiana rok po roku, deterministycznie */
  rotacja?: Record<string, number>;
  /** 2.1.19 (L4): kronika zmian (sezon → [odeszli, przyszli]) — do testów i podglądu; tylko liczby */
  kronika?: Record<string, [number, number]>;
}

/** Charakter: cechy 1–20 (nazwy wg grupy — CECHY_GRUP). */
export interface CharakterOsoby { [cecha: string]: number }
/** Zachowanie: sposób chodzenia, gest i reakcja na gola (indeksy stylów + tempo z DNA). */
export interface ZachowanieOsoby { chod: "spokojny" | "sprezysty" | "ciezki" | "kolyszacy" | "drobny" | "zamaszysty"; tempo: number; gest: number; reakcjaGol: number }

/** Pełna osoba meczu (do sceny 3D, testów, kart). */
export interface OsobaMeczu {
  id: string; klucz: string; grupa: GrupaMeczu; zakres: string; nr: number;
  imie: string; nazwisko: string; plec: "M" | "K"; wiek: number; dna: number;
  charakter: CharakterOsoby; zachowanie: ZachowanieOsoby;
  /** junior < 18 lat — nigdy prawdziwa twarz (zawsze twarz z DNA) */ junior: boolean;
  /** osoba z rejestru ludzi świata (ludzieSwiata: kierownik ochrony, stewardzi etatowi, policjanci, ultrasi, fotoreporter) */ zeSwiata: boolean;
}
