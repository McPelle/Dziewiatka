// Zaczątek — nadpisywany przez python3 -I scripts/przynaleznosc/mzpn_grupy.py (klasy A i B podokręgów MZPN 2026/27).
import type { KlubDane } from "./kluby";

export interface GrupaPpn { nazwa: string; zrodlo?: string; kluby: KlubDane[] }
export interface SciezkaPpn { id: string; nazwa: string; rodzic: string; ppn: string; ligi: GrupaPpn[] }

export const SCIEZKI_PPN: SciezkaPpn[] = [];

export const MIASTA_PPN: Record<string, [number, number]> = {};
