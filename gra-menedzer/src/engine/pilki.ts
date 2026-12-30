// Piłka meczowa wg rozgrywek — łatka 1.11.2: dane i reguły w engine/pilkaRozgrywek (katalog piłek 2026/27, przypisanie
// producent → nasza marka, piłki ZPN). Ten moduł to wejście „z meczu”: tożsamość rozgrywek (ta sama co oprawa transmisji i
// stadionu) + gospodarz (producent jego strojów) → piłka. Jedno wywołanie dla sceny 3D, relacji, podglądu i obu karier.
import type { MeczLive } from "./meczNaZywo";
import type { StanGry } from "./types";
import { tozsamoscMeczu } from "./realizmMeczu/oprawaRozgrywek";
import { producentKlubu } from "./generatorReklamStroju/sponsorzyKlubu";
import { pilkaRozgrywek, type PilkaMeczu, type TozsamoscPilki } from "./pilkaRozgrywek";
import { pilkaEdycji } from "./pilkaRozgrywek/edycje";
export { pilkaEdycji, pilkaWpisu } from "./pilkaRozgrywek/edycje";
export { pilkaHaliPlazy, type EdycjaKadr } from "./pilkaRozgrywek/maleGry";
export { pilkaRozgrywek, barwyNaMecz, idPilkiRozgrywek, PILKI, PILKI_ZPN, decyzjaPilkiZimowej, czyPilkaZimowa, type PilkaMeczu, type DecyzjaPilkiZimowej } from "./pilkaRozgrywek";

type MeczP = Pick<MeczLive, "dom" | "gosc" | "poziom" | "puchar">;

/** Piłka meczu (deterministyczna; bez zależności od trybu gry — menedżer i zawodnik dostają tę samą). */
export function pilkaDlaMeczu(s: StanGry, m: MeczP): PilkaMeczu {
  return pilkaDlaTozsamosci(s, tozsamoscMeczu(s, m), m.dom.klubId);
}

/** Piłka dla gotowej tożsamości rozgrywek (scena 3D liczy ją raz — także mecze świata reprezentacji) i gospodarza. */
export function pilkaDlaTozsamosci(s: StanGry, t: TozsamoscPilki, klubDomId?: string): PilkaMeczu {
  try { const e = pilkaEdycji(s, t); if (e) return e; } catch { /* bez danych edycji — piłka z katalogu */ }
  const kd = klubDomId ? s.kluby[klubDomId] : undefined;
  let producent: string | undefined; try { producent = kd ? producentKlubu(s, kd) : undefined; } catch { producent = undefined; }
  return pilkaRozgrywek(t, { nazwa: kd?.nazwa, producent });
}

/** Piłka ligi klubu (zdjęcie drużyny, sesje): mecz ligowy na własnym stadionie — ta sama reguła co mecz. */
export function pilkaLigiKlubu(s: StanGry, klubId: string): PilkaMeczu {
  const k = s.kluby[klubId];
  return pilkaDlaMeczu(s, { dom: { klubId }, gosc: { klubId }, poziom: k?.poziom ?? 9, puchar: undefined } as unknown as MeczP);
}
