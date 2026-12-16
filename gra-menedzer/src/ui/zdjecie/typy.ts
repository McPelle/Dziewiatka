import type { PilkaMeczu } from "../../engine/pilki";
// Zdjęcie drużyny 3D — dane wejściowe sceny (bez three.js: składa je UI, renderuje leniwie ładowany scena3d.ts).
import type { BudowaCiala } from "../../engine/budowa";
import type { Pracownik, Zawodnik } from "../../engine/types";
import type { OsobaNaZdjeciu } from "../../engine/zdjeciaDruzyny";
import type { Kit } from "../strojeDane";
import type { SponsorzyStroju } from "../sponsorzyStroju";
import type { EdycjaProjektu, NaszywkiProjektu, OpaskiProjektu } from "../three/wzorStroju";

/** Funkcja osoby ze sztabu na zdjęciu — decyduje o stroju (rozróżnialne komplety sztabu w barwach klubu). */
export type FunkcjaSztabu = "trener" | "asystent" | "bramkarzy" | "kondycja" | "fizjo" | "analityk" | "skaut" | "inna";

export interface SztabNaZdjeciu3D {
  klucz: string; imie: string; nazwisko: string; funkcja: FunkcjaSztabu;
  /** DNA (engine/dna.ts) — twarz, postura; budowa ciała z engine/budowaGra */
  dna: number; budowa?: BudowaCiala; wiek?: number; kraj?: string; plec?: "M" | "K";
  /** pracownik z klubu (gdy jest w stanie gry) */ pracownik?: Pracownik;
}

export type MiejsceNaZdjeciu =
  | { typ: "zawodnik"; o: OsobaNaZdjeciu; z?: Zawodnik }
  | { typ: "sztab"; p: SztabNaZdjeciu3D };

/** Stadion klubu w tle zdjęcia (trybuna główna: kształt z danych stadionów w leniwym kawałku sceny). */
export interface StadionNaZdjeciu { klubNazwa: string; nazwa: string; pojemnosc: number; zadaszenie: number; poziom: number }

export interface WejscieZdjecia3D {
  /** wymiary obrazu w pikselach (już z gęstością ekranu) */
  szer: number; wys: number;
  klubNazwa: string; podpisSezonu: string; podpisLigi: string;
  herb: string | null;
  /** barwy klubu (trybuna, ławka, stroje sztabu) */ kolory: [string, string];
  pole: Kit; bramkarz: Kit;
  sponsorzy?: SponsorzyStroju; naszywki?: NaszywkiProjektu; edycja?: EdycjaProjektu; opaskaKapitana?: OpaskiProjektu;
  poziom?: number;
  /** łatka 1.11.2: piłka ligi klubu w dłoniach kapitana (engine/pilkaRozgrywek — ta sama co na meczu) */ pilka?: PilkaMeczu;
  /** stadion klubu w tle (brak — trybuna w barwach klubu) */ stadion?: StadionNaZdjeciu;
  /** rzędy od lewej (sztab już na skrajach) */
  tyl: MiejsceNaZdjeciu[]; srodek: MiejsceNaZdjeciu[]; przod: MiejsceNaZdjeciu[];
}

export interface WynikZdjecia3D { uri: string; czasy: Record<string, number>; blob?: Blob }
