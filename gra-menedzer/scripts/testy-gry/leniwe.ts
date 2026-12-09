// Moduły gry ładowane leniwie (import()) — puchary UEFA (generatorPucharowEuropejskich/most), flagi kibiców, reprezentacje
// zagraniczne, kadry klubów europejskich. W synchronicznej pętli bota nigdy by się nie załadowały, a wtedy s.uefa nie powstaje
// (łowca błędów N16: testy-gry nie grały pucharów UEFA). Wołaj RAZ przed startem kariery (kariera.ts, łowca kariery.ts).
import { zaladujUefa, uefaZaladowany } from "../../src/engine/generatorPucharowEuropejskich/most";
import { wczytajFlagiKibicow } from "../../src/engine/flagiRealne";
import { krajeZ } from "../../src/engine/reprezentacjeZagraniczne";

export async function zaladujLeniwe(): Promise<boolean> {
  await zaladujUefa().catch(() => {});
  await wczytajFlagiKibicow().catch(() => {});
  await krajeZ().catch(() => []);
  const g = await import("../../src/engine/generatorPucharowEuropejskich/gra"); await g.wczytajKadryEuro().catch(() => {});
  return uefaZaladowany();
}
