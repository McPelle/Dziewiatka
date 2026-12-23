// Hak AI zawodnika (sesja 6: src/engine/aiZawodnika3d) — interfejs ticku uzgodniony z sesją 6 (22.12). Rdzeń sesji 4 jest właścicielem
// fizyki, ciał, odgrywacza i wykonania; moduł AI zwraca INTENCJE (cel ruchu, prędkość, zadanie), rdzeń je wykonuje.
// Jeden organizm: zagrania z sekwencji silnika (WYMÓG) wykonuje odgrywacz — AI dobiera tylko sposób (ruch bez piłki, ustawienie).
// Układ: metry rdzenia (środek boiska 0,0; x wzdłuż, gospodarze atakują ku +x w układzie rdzenia w obu połowach; z w poprzek).
import type { Strona } from "./ciala";

export interface ZawodnikMigawki { id: string; p: [number, number]; v: [number, number]; h: [number, number]; kondycja: number; bramkarz: boolean; sterowany?: true }
export interface DruzynaMigawki { sd: Strona; kier: 1 | -1; zawodnicy: ZawodnikMigawki[] }
/** Wymóg z sekwencji silnika: następne zagranie, które odgrywacz MUSI wykonać (AI go nie zmienia). */
export interface WymogSilnika { typ: "podanie" | "strzal" | "prowadzenie" | "przerwa"; kto?: string; doKogo?: string; cel: [number, number]; za: number }
export interface MigawkaSwiata {
  t: number; ziarno: string;
  pilka: { p: [number, number, number]; v: [number, number, number]; wlasciciel?: string; wLocie?: { odbiorca?: string; czas?: number } };
  posiada: Strona | null;
  druzyny: [DruzynaMigawki, DruzynaMigawki];
  /** stały fragment / przerwa w grze */ przepis?: { rodzaj: string; sd?: Strona; miejsce: [number, number] };
  /** do 3 następnych zagrań z sekwencji silnika */ wymogi: WymogSilnika[];
}
export interface IntencjaZawodnika {
  id: string;
  ruch: { cel: [number, number]; v: number; patrz?: [number, number] };
  zadanie?: string;
}
/** Funkcja AI zewnętrznego: migawka → intencje dla niesterowanych zawodników (bez nosiciela piłki i odbiorcy podania w locie). */
export type AiZewnetrzne = (m: MigawkaSwiata) => IntencjaZawodnika[];
