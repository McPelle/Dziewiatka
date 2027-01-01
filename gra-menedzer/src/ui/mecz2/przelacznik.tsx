// Przełącznik „Nowy mecz 3D”: do czasu włączenia nic z nowego meczu nie jest pobierane. Bez three.js i bez silnika w tym pliku.
import type { ComponentProps, ComponentType } from "react";
import type { MeczNaZywo } from "../MeczNaZywo";
import type { Mecz3DFP } from "../futsalPlaza/Mecz3DFP";
import type { TreningSfg3D } from "./silnik/obraz/TreningSfg3D";
import type { StanGry } from "../../engine/types";
import type { ScenaTreningu } from "./EkranTreningu";
import { leniwy } from "../leniwe/leniwy";

const KLUCZ = "dziewiatka:nowyMecz3D";
/** Co ma gracz, który jeszcze nic nie wybrał w ustawieniach: false — dotychczasowy mecz, true — nowy. To jedyne miejsce tej decyzji. */ const DOMYSLNIE = false;
export function nowyMeczWlaczony(): boolean { try { const v = typeof window !== "undefined" ? window.localStorage?.getItem(KLUCZ) : null; return typeof document !== "undefined" && (v == null ? DOMYSLNIE : v === "1"); } catch { return false; } }
export function wlaczNowyMecz(tak: boolean): void { try { window.localStorage?.setItem(KLUCZ, tak ? "1" : "0"); } catch { /* prywatna karta */ } }
/** Ten sam ekran i te same właściwości co MeczNaZywo; kawałek kodu pobiera się przy pierwszym meczu. */
export const MeczNaZywoNowy = leniwy<ComponentProps<typeof MeczNaZywo>>(() => import("./wejscie").then((m) => m.MeczNaZywo));
/** Mecz hali i plaży na nowym silniku. */
export const Mecz3DFPNowy = leniwy<ComponentProps<typeof Mecz3DFP>>(() => import("./wejscie").then((m) => m.Mecz3DFP));
/** Trening rzutów wolnych, rożnych i karnych (właściwości: s, klub, rywal, co, onKoniec). */
export const TreningSfgNowy = leniwy<ComponentProps<typeof TreningSfg3D>>(() => import("./wejscie").then((m) => m.TreningSfg3D));
/** Pobranie w tle zaraz po włączeniu przełącznika — pierwszy mecz startuje bez czekania. */
export const pobierzNowyMecz = (): Promise<unknown> => import("./wejscie");
const EkranTreningu = leniwy<{ Scena: ComponentType<ScenaTreningu>; pobierz: () => Promise<unknown>; kariera?: StanGry | null; onWstecz: () => void }>(() => import("./EkranTreningu").then((m) => m.EkranTreningu), { zastepczy: () => null });
/** Ekran „Trening” z menu głównego (App.tsx, tylko przy włączonym nowym meczu). Ćwiczy kopia kariery w pamięci, sama kariera i zapis zostają bez zmian. */
export function TreningNowy(p: { kariera?: StanGry | null; onWstecz: () => void }) { return <EkranTreningu {...p} Scena={TreningSfgNowy} pobierz={pobierzNowyMecz} />; }
