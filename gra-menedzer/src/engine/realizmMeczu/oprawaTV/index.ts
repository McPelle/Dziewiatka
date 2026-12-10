// Oprawa TV meczu — pełny zestaw grafik transmisji KAŻDYCH rozgrywek (README: ../README.md, sekcja „Oprawa TV”).
// Wejście: oprawa rozgrywek meczu (../oprawaRozgrywek: tożsamość, realizacja, zasady). Wyjście: profil (co i jak pokazać),
// plansze składu obu drużyn, sędziowie, zdarzenia (gol, kartka, zmiana, VAR, doliczony), statystyki.
import type { MeczLive } from "../../meczNaZywo";
import type { StanGry } from "../../types";
import type { OprawaRozgrywek } from "../oprawaRozgrywek/typy";
import { profilOprawyTV } from "./profil";
import { planszaSedziowTV, planszaSkladuTV } from "./sklad";
import { statystykiTV, zdarzeniaTV } from "./zdarzenia";
import type { ZestawGrafikTV } from "./typy";

export * from "./typy";
export { profilOprawyTV } from "./profil";
export { planszaSkladuTV, planszaSedziowTV, SLOT_XY } from "./sklad";
export { zdarzeniaTV, statystykiTV, opisVar } from "./zdarzenia";

/** Zegar MM:SS z minuty meczu i sekund upływających w UI. Po 45:00 / 90:00 zegar biegnie dalej (45:37), a ogłoszony doliczony
 *  czas jest osobnym polem „+N” przy zegarze (spec. 3.3 — wariant UEFA/Ekstraklasy). */
export function zegarMMSS(min: number, sek: number): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(min)}:${pad(Math.max(0, Math.min(59, Math.floor(sek))))}`;
}

/** Sędzia główny na planszach TV (zapowiedź, otwarcie) — w pucharach UEFA i meczach kadr ten sam, co na planszy sędziów
 *  (neutralny zespół z list UEFA / konfederacji), żeby zapowiedź i plansza sędziów nie różniły się. Krajowe — `undefined`
 *  (zostaje obsada krajowa z generatorSedziow). */
export function sedziaGlownyTV(s: StanGry, m: MeczLive, o: OprawaRozgrywek): string | undefined {
  if (o.rodzaj !== "uefa" && o.rodzaj !== "reprezentacja") return undefined;
  try { const g = planszaSedziowTV(s, m, o)?.osoby.find((x) => x.rola === "SĘDZIA"); return g ? [g.imie, g.nazwisko].filter(Boolean).join(" ") : undefined; } catch { return undefined; }
}

/** Pełny zestaw grafik meczu (generator arkuszy w scripts/oprawa-tv, tester). */
export function zestawGrafikTV(s: StanGry, m: MeczLive, o: OprawaRozgrywek, etap: "przerwa" | "koniec" = "koniec"): ZestawGrafikTV {
  const profil = profilOprawyTV(o, s.sezon);
  const sklady = profil.planszaSkladu === "brak" ? null : [planszaSkladuTV(s, m, "dom", o, profil), planszaSkladuTV(s, m, "gosc", o, profil)] as ZestawGrafikTV["sklady"];
  return { profil, sklady, sedziowie: profil.planszaSedziow ? planszaSedziowTV(s, m, o) : null, statystyki: statystykiTV(s, m, profil, etap), zdarzenia: zdarzeniaTV(s, m, o, profil) };
}
