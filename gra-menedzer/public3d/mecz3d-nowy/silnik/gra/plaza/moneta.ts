// DRUGI RZUT MONETĄ: w piłce plażowej sędzia losuje także przed trzecią tercją. Kto wygra, wybiera bramkę albo piłkę, a druga drużyna dostaje to, co zostało; w dogrywce zaczyna ta, która wybierała bramkę (Beach Soccer Laws 2024/25, art. 8).
import { Los } from "../../ruch/skladacz";
import type { Strona } from "../model";

export interface RzutMoneta { wygral: Strona; bierze: "strona" | "pilka"; /** kto rozpoczyna trzecią tercję */ zaczyna: Strona }
/** Wynik zależy tylko od meczu, więc powtórka i zapis pokazują to samo. Częściej biorą bramkę: wiatr i słońce. MODEL. */
export function rzutMoneta(ziarno: string | number): RzutMoneta { const los = new Los(`moneta|${ziarno}`), wygral: Strona = los.szansa(0.5) ? 0 : 1, bierze = los.szansa(0.62) ? "strona" as const : "pilka" as const; return { wygral, bierze, zaczyna: (bierze === "pilka" ? wygral : 1 - wygral) as Strona }; }
