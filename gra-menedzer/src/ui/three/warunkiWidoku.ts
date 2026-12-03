// Warunki widoku stadionu 3D poza meczem (zakładka klubu „Stadion z lotu ptaka”, tło menu): pora roku i aura
// z DATY GRY i z generatora pogody (engine/generatorPogody) — ten sam dzień w tym samym mieście wygląda tak samo
// jak w prognozie, raporcie dnia i meczu. Wcześniej śnieg brał się z „dzień miesiąca % 3” w grudniu–lutym, a dla
// cudzych klubów (bez stanu gry) z zegara telefonu → w grudniu co trzeci dzień każdy stadion tonął w białej pustce.
// Pora dnia (noc/wieczór) — nadal z zegara telefonu (świadomie: tło gry zgodne z porą, w której gramy).
import type { Klub, StanGry } from "../../engine/types";
import { dataGry } from "../../engine/extranet";
import { lokalizacjaKlubu, nrDaty, pogodaDnia, ziarnoPogody } from "../../engine/generatorPogody";

export interface WarunkiWidoku {
  noc: boolean; wieczor: boolean;
  /** śnieg leży na ziemi (pokrywa z generatora pogody) */ snieg: boolean;
  /** pada / mokro po opadach */ deszcz: boolean;
  /** miesiąc 1..12 i dzień z daty gry (pora roku drzew, pól) */ miesiac: number; dzien: number;
  /** skąd data: z kalendarza gry albo brak gry (wtedy łagodny wrzesień, bez śniegu) */ zrodlo: "gra" | "brak";
  pokrywaCm: number;
}

const DESZCZOWE = new Set(["deszcz", "ulewa", "burza", "przelotny", "deszczSnieg", "marznacy"]);

/** Warunki widoku: `s` — stan gry (także przy oglądaniu cudzego klubu: data i pogoda są wspólne dla świata). */
export function warunkiWidokuStadionu(s: StanGry | null | undefined, klub: Pick<Klub, "miasto"> & { woj?: string }, o: { noc?: boolean; teraz?: Date } = {}): WarunkiWidoku {
  const teraz = o.teraz ?? new Date(), godz = teraz.getHours();
  const noc = o.noc ?? (godz >= 19 || godz < 6), wieczor = o.noc === undefined && godz >= 17 && godz < 19;
  let data: Date | null = null;
  try { if (s && s.ligi?.length) data = dataGry(s); } catch { data = null; }
  if (!data || Number.isNaN(data.getTime())) return { noc, wieczor, snieg: false, deszcz: false, miesiac: 9, dzien: 15, zrodlo: "brak", pokrywaCm: 0 };
  let snieg = false, deszcz = false, pokrywa = 0;
  try {
    // ziarno liczone na kopii — widok nie zapisuje niczego w stanie gry
    const d = pogodaDnia(lokalizacjaKlubu(klub), ziarnoPogody({ ...s } as StanGry), nrDaty(data));
    pokrywa = d.pokrywa;
    snieg = d.pokrywa >= 2 || (d.swiezySnieg >= 1 && (d.rodzaj === "snieg" || d.rodzaj === "sniezyca"));
    deszcz = !snieg && d.opad >= 3 && DESZCZOWE.has(d.rodzaj);
  } catch { /* brak danych pogody — bez opadów */ }
  return { noc, wieczor, snieg, deszcz, miesiac: data.getMonth() + 1, dzien: data.getDate(), zrodlo: "gra", pokrywaCm: Math.round(pokrywa) };
}
