// SILNIK RUCHU 1.7 — śledzenie wybranego zawodnika (wspólny moduł meczu oglądanego w karierze menedżera i karierze zawodnika,
// a w 2.0.3 — meczu z oczu zawodnika). Nic tu nie zakłada, że kamera albo sterowanie są menedżerskie: scena (Mecz3D) rejestruje
// stan ruchu każdego zawodnika, a kamera / sterowanie gracza czyta go przez to API.
//  • ustawSledzonego(id) — wybrany zawodnik: kamera „Kamera zawodnika” trzyma się jego, a jego szkielet ma pełną jakość
//    animacji niezależnie od odległości (LOD, IK stóp, głowa na piłkę);
//  • stanZawodnika(id) — pozycja, prędkość, kąt ciała, prędkość kątowa i tryb ciała (do kamery z oczu, celownika, HUD);
//  • sterowanieZewnetrzne(id, cel) — miejsce na sterowanie gracza w trybie zawodnika: cel ruchu podany z zewnątrz zastępuje
//    cel z symulacji (fizyka biegu, obroty i animacje — te same co u pozostałych).
import type { StanRuchu } from "./sterowanie";

export interface StanZawodnika { x: number; z: number; ruch: StanRuchu }
const stany = new Map<string, StanZawodnika>();
const zewn = new Map<string, { x: number; z: number; vmax?: number }>();
let wybrany: string | null = null;

export function ustawSledzonego(id: string | null) { wybrany = id; }
export const sledzony = () => wybrany;
/** Rejestracja przez scenę meczu (co klatkę, bez alokacji poza pierwszym razem). */
export function rejestrujStan(id: string, x: number, z: number, ruch: StanRuchu) {
  const s = stany.get(id); if (s) { s.x = x; s.z = z; s.ruch = ruch; } else stany.set(id, { x, z, ruch });
}
export const stanZawodnika = (id: string): StanZawodnika | undefined => stany.get(id);
/** Cel ruchu z zewnątrz (gracz steruje zawodnikiem); null — z powrotem cel z symulacji. */
export function sterowanieZewnetrzne(id: string, cel: { x: number; z: number; vmax?: number } | null) { if (cel) zewn.set(id, cel); else zewn.delete(id); }
export const celZewnetrzny = (id: string) => zewn.get(id);
/** Czyszczenie po meczu. */
export function wyczyscSledzenie() { stany.clear(); zewn.clear(); wybrany = null; }
