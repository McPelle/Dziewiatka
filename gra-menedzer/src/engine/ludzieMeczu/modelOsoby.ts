// Łatka 2.1.20 — HAK: rejestr ludzi meczu (DNA, kto gdzie) → model 3D osoby. Rejestr mówi KTO (DNA, rola, płeć, wiek, junior,
// zachowanie), dostawca modelu (sesja 5: nowa postać 4K — ciało, twarz, szkielet, stroje, LOD tłumu) mówi JAK wygląda.
// Zasada: brak dostawcy albo brak modelu dla danego LOD = osoba NIEWIDOCZNA (nigdy bryła zastępcza, D5).
// Silnik nie zależy od three.js: dostawca jest rejestrowany z warstwy UI (typ wyniku dowolny, np. THREE.Object3D).
import type { GrupaMeczu, OsobaMeczu, ZachowanieOsoby } from "./typy";
import { zachowanieZDna } from "./index";

/** Poziom szczegółów: 0 — zbliżenie / powtórka 4K, 1 — scena bliska, 2 — trybuna średnio, 3 — tłum daleko (instancje). */
export type LodOsoby = 0 | 1 | 2 | 3;
/** Rola stroju osoby w scenie (wybór stroju i rekwizytów u dostawcy modelu). */
export type RolaModelu = GrupaMeczu | "kibic" | "wyjazdowicz" | "sedzia_zapasowy";
/** Wszystko, czego dostawca potrzebuje, by zbudować TĘ osobę (100% z DNA — ta sama osoba na każdym meczu, D9). */
export interface SpecOsoby {
  klucz: string; dna: number; rola: RolaModelu; lod: LodOsoby;
  plec?: "M" | "K"; wiek?: number; /** < 18 — zawsze twarz z DNA, nigdy prawdziwa */ junior: boolean;
  zachowanie: ZachowanieOsoby; /** klub (barwy szalika / stroju klubowego), trybuna (kibice) */ klubId?: string; trybuna?: string;
}
export type DostawcaModeluOsoby<T> = (o: SpecOsoby) => T | null;
let dostawca: DostawcaModeluOsoby<unknown> | null = null;
/** Rejestruje dostawcę modelu (sesja 5). Zwraca funkcję wyrejestrowania. */
export function zarejestrujDostawceModeluOsoby<T>(f: DostawcaModeluOsoby<T>): () => void { dostawca = f; return () => { if (dostawca === f) dostawca = null; }; }
export const jestDostawcaModeluOsoby = () => dostawca !== null;
/** „Daj osobę o tym DNA, LOD n”: model od dostawcy albo null (wtedy osoby nie rysujemy). */
export function modelOsoby<T>(o: SpecOsoby): T | null { return dostawca ? (dostawca(o) as T | null) : null; }

/** Spec osoby z rejestru meczu (stewardzi, ratownicy, podający, VIP, policja, konni, strażacy, fotoreporterzy, eskorta). */
export const specOsobyMeczu = (o: OsobaMeczu, lod: LodOsoby, klubId?: string): SpecOsoby =>
  ({ klucz: o.klucz, dna: o.dna, rola: o.grupa, lod, plec: o.plec, wiek: o.wiek, junior: o.junior, zachowanie: o.zachowanie, klubId });
/** Spec kibica z bloku DNA stadionu (dnaKibicaMiejsca / dnaKibicaBez / dnaWyjazdowiczaBez): płeć, wiek i wygląd dostawca
 *  wyprowadza z DNA (profil wyglądu) — rejestr nie zgaduje. */
export const specKibica = (dna: number, lod: LodOsoby, klubId: string, trybuna: string, wyjazd = false): SpecOsoby =>
  ({ klucz: `kibic:${klubId}:${dna}`, dna, rola: wyjazd ? "wyjazdowicz" : "kibic", lod, junior: false, zachowanie: zachowanieZDna(dna, "kibic"), klubId, trybuna });

/** Miejsca w scenie, które dziś rysują ludzi z brył i czekają na model dostawcy (do usunięcia po podłączeniu, D5). */
export const MIEJSCA_DO_PODMIANY = [
  "src/ui/zasoby/kibic3d.ts — tłum: LOD bliski/średni/daleki (instancje)",
  "src/ui/three/Mecz3D.tsx — klatka sektora gości (wyjazdowicze)",
  "src/ui/three/Mecz3D.tsx — blok zgody kibiców",
  "src/ui/three/detaleStadionu.ts — ludzie przy stadionie (kolejki, bary, barierki)",
] as const;
