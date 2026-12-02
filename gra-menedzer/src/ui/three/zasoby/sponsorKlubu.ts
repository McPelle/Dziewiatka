// Sponsor na piersi koszulki: klub gracza — prawdziwy sponsor główny z umowy; pozostałe kluby — stała (z nazwy klubu)
// fikcyjna marka z puli band (szczeble centralne i regionalne) albo lokalna firma (klasy A–C; część klubów bez sponsora).
import type { Klub, StanGry } from "../../../engine/types";
import { lokalneFirmy } from "../detaleStadionu";
import { REKLAMY_INDEKS } from "./reklamyDane";

const MARKI = Object.keys(REKLAMY_INDEKS);
const hasz = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };

export function sponsorKoszulki(s: StanGry | null | undefined, klub: Klub | undefined): string | undefined {
  if (!klub) return undefined;
  if (s && s.kluby?.[s.mojKlub] === klub) return s.sponsorzy?.find((x) => x.typ === "glowny")?.nazwa;
  const h = hasz("koszulka:" + klub.nazwa);
  if (klub.poziom <= 6) return MARKI.length ? MARKI[h % MARKI.length] : undefined;
  if (h % 10 < 4) return undefined; // amatorzy: część drużyn gra w koszulkach bez sponsora
  return lokalneFirmy(klub.nazwa, klub.miasto ?? "", 1)[0]?.replace(/ „.*”$/, "");
}
