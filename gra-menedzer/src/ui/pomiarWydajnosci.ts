// Hak pomiaru wydajności dla scripts/wydajnosc/mierz.mjs (Playwright). Działa WYŁĄCZNIE, gdy narzędzie ustawi
// window.__dzPomiar przed startem aplikacji (addInitScript) — w zwykłej grze i na telefonach natywnie nic nie robi.
// Wystawia window.__dz: bieżący stan, dalejDzien, odświeżenie widoku (jak przycisk „Dalej”) i zapis (jak autozapis).
import { dalejDzien } from "../engine/dzien";
import type { StanGry } from "../engine/types";
import { zapisz } from "./zapis";

export function podlaczPomiar(stan: StanGry | null, odswiez: () => void) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { __dzPomiar?: boolean; __dz?: unknown };
  if (!w.__dzPomiar) return;
  w.__dz = { stan: () => stan, dalejDzien, odswiez, zapisz };
}
