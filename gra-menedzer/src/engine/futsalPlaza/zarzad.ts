// 2.1.20 (sesja 3, poziom podstawowy) — zarząd sekcji hali i plaży: cel sezonu drużyny i jego ocena, tą samą zasadą co zarząd klubu 11 × 11
// (swiat.celSezonu: ranga drużyny w lidze → czołówka / górna połowa / utrzymanie; w lidze bez spadku — miejsce w pierwszych ~60% tabeli,
// wspólne celMiejsca i progMiejscaNajnizszej). Cel czołówki i próg utrzymania z regulaminowych stref tabeli (piramida.strefa: Regulamin
// Futsal Ekstraklasy art. 4.2.1 i 7.1, I/II liga — uchwała PZPN II/25, plaża — II/29). Ranga = punkty siły drużyny w lidze (bez renomy:
// drużyny hali nie mają historii klubu). MODEL: czołówka = 3 najsilniejsze; w ligach z play-off / turniejem MP cel czołówki — czołowa czwórka.
// Czyste funkcje, bez losowań i bez zapisu w stanie (wyliczane z ligi przy każdym odczycie).
import { celMiejsca, progMiejscaNajnizszej } from "../swiat";
import { tabelaFP } from "./liga";
import { strefa } from "./piramida";
import type { LigaFP } from "./typy";

export type StanCeluFP = "na kursie" | "zagrożony" | "spełniony" | "niespełniony";
export interface CelZarzaduFP { cel: string; prog: number; ranga: number; n: number; miejsce?: number; stan: StanCeluFP }

/** Najgorsze miejsce, które daje strefę `r` (np. ostatnie miejsce awansu). */
const ostatnieZ = (kod: string, n: number, r: string) => { let x = 0; for (let p = 1; p <= n; p++) if (strefa(kod, p, n) === r) x = p; return x; };

export function celZarzaduFP(L: LigaFP, druzyna: string): CelZarzaduFP | undefined {
  const n = L.druzyny.length; const i = L.druzyny.findIndex((d) => d.nazwa === druzyna); if (i < 0 || n < 2) return undefined;
  const ranga = L.druzyny.map((d, j) => ({ j, s: d.sila })).sort((a, b) => b.s - a.s || a.j - b.j).findIndex((x) => x.j === i) + 1;
  const awans = ostatnieZ(L.kod, n, "awans"), baraz = ostatnieZ(L.kod, n, "baraz"), mistrz = ostatnieZ(L.kod, n, "playoff") || ostatnieZ(L.kod, n, "mp");
  const spadekOd = (() => { for (let p = 1; p <= n; p++) if (strefa(L.kod, p, n) === "spadek") return p; return 0; })();
  let cel: string, prog: number;
  if (ranga <= 3 && (awans || baraz)) { prog = Math.max(awans, baraz); cel = awans ? "Awans" : "Baraż o awans"; }
  else if (ranga <= 3 && mistrz) { prog = Math.min(4, mistrz); cel = `Miejsce w pierwszej czwórce`; }
  else if (ranga <= n / 2) { prog = Math.floor(n / 2); cel = "Górna połowa tabeli"; }
  else if (spadekOd) { prog = spadekOd - 1; cel = "Utrzymanie"; }
  else { prog = progMiejscaNajnizszej(n); cel = celMiejsca(prog); }
  const grane = L.wyniki.some((k) => k?.length); const koniec = L.terminarz.length > 0 && L.terminarz.every((_, k) => L.wyniki[k]?.length);
  const miejsce = grane ? tabelaFP(L).findIndex((w) => w.i === i) + 1 || undefined : undefined;
  const stan: StanCeluFP = miejsce === undefined ? "na kursie" : koniec ? (miejsce <= prog ? "spełniony" : "niespełniony") : miejsce <= prog ? "na kursie" : "zagrożony";
  return { cel, prog, ranga, n, ...(miejsce ? { miejsce } : {}), stan };
}
