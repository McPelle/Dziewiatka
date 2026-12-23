// Hak AI zawodnika (sesja 6: src/engine/aiZawodnika3d) — JEDEN interfejs: typy z modułu sesji 6 (bez własnej kopii).
// Rdzeń sesji 4 jest właścicielem fizyki, ciał, odgrywacza i wykonania; moduł AI zwraca intencje (cel ruchu, prędkość, zadanie).
// Jeden organizm: zagrania z sekwencji silnika wykonuje odgrywacz — AI dostaje je jako `wymog` i dobiera tylko sposób.
export type { MigawkaSwiata, IntencjaZawodnika, WymogSilnika, DruzynaMigawki, ZawodnikMigawki } from "../../../engine/aiZawodnika3d";
import type { IntencjaZawodnika, MigawkaSwiata } from "../../../engine/aiZawodnika3d";
/** Funkcja AI z zewnątrz: migawka (pola drużyn i minuty uzupełnia most silnik ↔ 3D) → intencje niesterowanych zawodników. */
export type AiZewnetrzne = (m: MigawkaSwiata) => IntencjaZawodnika[];
