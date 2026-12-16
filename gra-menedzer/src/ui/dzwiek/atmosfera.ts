// Atmosfera stadionu wg szczebla i frekwencji (łatka 1.8) — jeden wzór dla dźwięku (profil stadionu: zapał młyna, bęben)
// i komentarza (zdania w ciszy). Klasa C z garstką ludzi przy barierce brzmi kameralnie (słychać zawodników i trenera),
// pełna Ekstraklasa — młyn i ściana dźwięku, pucharowy wieczór UEFA — głośniej i dłużej niż liga, pusta duża arena — echo.
// Czysty moduł (tester: scripts/komentarz3d/tester.ts).

export type KategoriaAtmosfery = "kameralna" | "lokalna" | "liga" | "pelna" | "pustawa" | "europejska";
export interface WejscieAtmosfery { poziom: number; pojemnosc: number; widzow: number; uefa?: boolean; derby?: boolean }
export interface Atmosfera { kategoria: KategoriaAtmosfery; /** zaangażowanie trybun 0–1 (profil.zapal) */ zapal: number; mlyn: boolean; /** emocja trybun na starcie 0–1 */ emocja: number }

const ZAPAL_SZCZEBLA = [0.7, 0.7, 0.6, 0.45, 0.4, 0.3, 0.2, 0.12, 0.08, 0.05]; // indeks = poziom (1 = Ekstraklasa … 9 = klasa C)

export function atmosferaMeczu(w: WejscieAtmosfery): Atmosfera {
  const poz = Math.max(1, Math.min(9, Math.round(w.poziom || 9)));
  const widzow = Math.max(0, w.widzow), zap = widzow / Math.max(1, w.pojemnosc);
  let zapal = ZAPAL_SZCZEBLA[poz] * (0.5 + 0.5 * Math.min(1, zap / 0.7)) * (widzow < 100 ? 0.6 : 1);
  if (w.uefa) zapal += 0.2;
  if (w.derby) zapal += 0.15;
  zapal = Math.max(0, Math.min(1, zapal));
  const mlyn = !!w.uefa || (widzow >= 1500 && poz <= 5 && zapal >= 0.25);
  const kategoria: KategoriaAtmosfery = w.uefa ? "europejska" : widzow < 150 || poz >= 8 ? "kameralna" : poz >= 6 ? "lokalna"
    : zap < 0.25 && w.pojemnosc > 3000 ? "pustawa" : zap > 0.8 && widzow > 8000 ? "pelna" : "liga";
  const emocja = Math.min(0.6, 0.12 + zapal * 0.4 + (w.derby ? 0.1 : 0));
  return { kategoria, zapal, mlyn, emocja };
}
