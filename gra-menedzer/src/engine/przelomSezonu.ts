// Łatka 1.14: JEDEN przełom sezonu dla obu trybów. Kariera menedżera („Dalej”, „Do meczu”, przewijanie kalendarza)
// i kariera zawodnika (dzień kariery zawodnika) przechodzą z sezonu do sezonu tą samą funkcją: nowySezon świata
// (awanse, spadki, baraże, emerytury, terminarze), kronika lata żywego świata i krótkie podsumowanie dla gracza.
// Kalendarz nie stoi na „Koniec sezonu” — przycisk na pulpicie menedżera jest tylko skrótem do tego samego kroku.
import type { StanGry } from "./types";
import { nowySezon } from "./sezon";
import { PREFIKS_KRONIKI } from "./kronikaSwiata";
import { odm } from "./losuj";

export type TrybPrzelomu = "menedzer" | "zawodnik";
export interface WynikPrzelomu {
  /** sezon, który się skończył */ stary: number;
  /** kronika lata żywego świata (ten sam tekst w skrzynce menedżera i w dzienniku zawodnika) */ kronika?: string;
  /** krótkie wpisy dla gracza: podsumowanie, cel zarządu, kontrakty (menedżer) */ wpisy: string[];
}

const sezonTxt = (r: number) => `${r}/${String((r + 1) % 100).padStart(2, "0")}`;
const WYNIK: Record<string, string> = { awans: "awans", spadek: "spadek", utrzymanie: "utrzymanie", mistrz: "mistrzostwo" };

/** Czy przełom sezonu jest dziś możliwy (sezon ligowy gracza zakończony, gracz ma klub). */
export function czasNaPrzelom(s: StanGry): boolean { return !!s.koniecSezonu && !s.zwolniony; }

/** Wspólny przełom sezonu (oba tryby). Wołany raz — w dniu po ostatniej kolejce ligi gracza. */
export function przelomSezonuWspolny(s: StanGry, tryb: TrybPrzelomu): WynikPrzelomu {
  const stary = s.sezon;
  nowySezon(s);
  s.ostatniPrzelom = { sezon: stary, tryb, dzien: s.licznikDni ?? 0 };
  const kronika = s.wiadomosci.find((w) => w.sezon === s.sezon && w.tekst.startsWith(`${PREFIKS_KRONIKI} — lato`))?.tekst;
  const wpisy: string[] = [];
  if (tryb === "menedzer") {
    const h = s.historia?.[s.historia.length - 1];
    if (h && h.sezon === stary) wpisy.push(`📊 Sezon ${sezonTxt(stary)}: ${h.liga} — ${h.miejsce}. miejsce (${WYNIK[h.wynik] ?? h.wynik})${h.puchar ? ", puchar w gablocie" : ""}. Pełne podsumowanie: Magazyn sezonu.`);
    const k = s.kluby[s.mojKlub];
    if (k) wpisy.push(`🎯 Zarząd na sezon ${sezonTxt(s.sezon)}: ${s.cel}${s.celDlugo ? ` · plan wieloletni: ${s.celDlugo.opis}` : ""}.`);
    const konczy = (k?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter((z) => z && !z.macierzysty && z.kontraktDo <= s.sezon);
    if (konczy.length) wpisy.push(`✍️ Umowy do końca sezonu ${sezonTxt(s.sezon)}: ${odm(konczy.length, "zawodnik", "zawodników", "zawodników")} (${konczy.slice(0, 3).map((z) => `${z.imie[0]}. ${z.nazwisko}`).join(", ")}${konczy.length > 3 ? "…" : ""}) — rozmowy w zakładce Kadra.`);
    for (const t of [...wpisy].reverse()) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t });
    s.fetaPoPrzelomie = stary; // pulpit pokaże fetę (awans, mistrzostwo, puchar) — także gdy przełom przyszedł z kalendarza
  }
  return { stary, kronika, wpisy };
}
