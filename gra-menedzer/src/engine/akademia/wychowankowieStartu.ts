// 2.1.20 [akademia] (sesja 5): WYCHOWANKOWIE NA STARCIE ŚWIATA. Zawodnicy nowej gry mają wygenerowaną prehistorię kariery
// (swiat.ts: generujKariere / karieraRealna). Reguła wychowanka R015 (sezon.ts, nowySezon: 3 pełne sezony w klubie między
// 15. a 21. rokiem życia, UEFA „club-trained”) działała dotąd dopiero na przełomie sezonu i tylko na bieżący etap, więc świat
// startował z 0% wychowanków. Odsetek dochodził do stanu ustalonego (12–15% kadr Ekstraklasy) dopiero po ok. 5 sezonach
// (scripts/audyt-szkolenia/wychowankowie.ts). Tu ta sama reguła na prehistorii, jak lista A (kadryLimity/zgloszenie.ts:
// lataSzkolenia): suma sezonów w klubie w wieku 15–21, bez wypożyczeń. Wychowanek klubu z największą liczbą takich sezonów
// (≥ 3); remis — klub wcześniejszy w karierze. Bez losowania (parytet trybów: ten sam świat w obu karierach).
import type { StanGry } from "../types";

/** Nadaje `wychowanek` zawodnikom, których prehistoria spełnia regułę 3 sezonów w wieku 15–21. Zwraca liczbę nadanych. */
export function wychowankowieStartu(s: StanGry): number {
  let n = 0;
  for (const z of Object.values(s.zawodnicy)) {
    if (!z || z.wychowanek || !z.kariera?.length) continue;
    const ur = s.sezon - z.wiek, od15 = ur + 15, do21 = ur + 21;
    const lata = new Map<string, number>();
    for (const e of z.kariera) {
      if (!e?.klub || e.wypozyczenie) continue;
      const a = Math.max(e.od, od15), b = Math.min(e.do ?? s.sezon, do21);
      if (b > a) lata.set(e.klub, (lata.get(e.klub) ?? 0) + b - a);
    }
    let klub = "", max = 0;
    for (const [k, l] of lata) if (l > max) { klub = k; max = l; }
    if (max >= 3) { z.wychowanek = klub; n++; }
  }
  return n;
}
