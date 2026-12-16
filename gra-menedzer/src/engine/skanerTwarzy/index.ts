// Skaner twarzy (łatka 1.17.1) — JEDEN moduł dla całej gry: kreatory (zawodnik w karierze zawodnika, menedżer, zawodnik
// w karierze menedżera) i przyszła baza prawdziwych osób (ta sama funkcja punkty → parametry).
//   punkty twarzy (478, detektor) + piksele zdjęcia → kształt (morfy naszej głowy 3D) + kolory → pola edytora wyglądu.
// Czysty TS, bez DOM: detekcja punktów jest po stronie platformy (web: ui/skaner/detektor.ts; aplikacja natywna — osobny
// detektor, ten sam silnik). PRYWATNOŚĆ: wejście to liczby i piksele w pamięci; wynik to wyłącznie parametry (bez zdjęcia).
import { dopasujKsztalt, type WidokTwarzy, type WynikDopasowania } from "./dopasowanie";
import { koloryTwarzy, type KoloryTwarzy, type ObrazRGBA } from "./kolory";
import { ocenZdjecie, type Uwaga } from "./jakosc";
import { wygladZeSkanu, type WygladZeSkanu } from "./wyglad";
import { KALIBRACJA, type Kalibracja } from "./kalibracja";

export type { WidokTwarzy, WynikDopasowania } from "./dopasowanie";
export type { ObrazRGBA, KoloryTwarzy, RGB } from "./kolory";
export type { Uwaga } from "./jakosc";
export type { WygladZeSkanu } from "./wyglad";
export { dopasujKsztalt, zgodnoscZBledu, MIMIKA } from "./dopasowanie";
export { koloryTwarzy, balansBieli } from "./kolory";
export { ocenZdjecie, odchylenieZPunktow } from "./jakosc";
export { wygladZeSkanu } from "./wyglad";
export { modelPunktow, punktyModelu } from "./model";
export { KALIBRACJA } from "./kalibracja";

/** Morfy tożsamości dopasowywane ze zdjęć (widoczne w punktach twarzy). Uszy, szyja, dołek w brodzie, cienie pod oczami
 *  i zapadnięcie policzków zostają z DNA/suwaków — detektor ich nie widzi. */
export const MORFY_SKANU = [
  "nos_dl", "nos_szer", "nos_garb", "nos_czubek", "nos_wysun", "nos_skrzydla", "nos_luk", "nos_dol",
  "szczeka", "broda_wysun", "broda_dl", "broda_szer", "kosci_pol", "policzki",
  "oczy_rozstaw", "oczy_wiel", "oczy_kat", "oczy_powieka", "oczy_glab", "brwi_kat", "brwi_wys", "brwi_luk",
  "czolo_wys", "czolo_poch", "skronie", "usta_szer", "usta_gorna", "usta_dolna", "usta_kaciki",
  "glowa_szer", "glowa_dl", "glowa_kwadr", "glowa_okr",
];
/** Morfy, o których mówi dopiero zdjęcie z boku (głębia) — bez niego zostają bliżej przeciętnej. */
export const MORFY_PROFILU = ["nos_garb", "nos_wysun", "nos_luk", "broda_wysun", "czolo_poch", "oczy_glab"];

export interface ZdjecieSkanu {
  /** 478×3 punkty w pikselach zdjęcia */ punkty: ArrayLike<number>;
  szer: number; wys: number;
  /** piksele RGBA (do kolorów i oceny ostrości) — tylko w pamięci, nigdy zapisywane */ obraz?: ObrazRGBA;
  mimika?: Record<string, number>; /** poziomy kąt widzenia [rad] */ pole?: number; ileTwarzy?: number;
}
export interface OpcjeSkanu {
  /** wagi morfów stałych (wiek, pochodzenie, tusza) i przyrosty starzenia — z parametrów twarzy osoby w grze */
  stale?: Record<string, number>; przesuniecia?: Record<string, number>;
  /** zakresy suwaków morfów */ zakresy?: Record<string, [number, number]>;
  kalibracja?: Kalibracja;
  /** tylko kształt albo tylko kolory (np. baza osób z gotową karnacją) */ bezKolorow?: boolean; bezKsztaltu?: boolean;
  /** wagi stałe zależne od kolorów (w grze karnacja zmienia morf pochodzenia) — wołane po odczycie kolorów, przed kształtem */
  przedKsztaltem?: (koloryEdytora: Record<string, number>) => { stale?: Record<string, number>; przesuniecia?: Record<string, number> };
}
export interface WynikSkanu {
  /** false — zdjęcie nie nadaje się (uwagi „blad”); wtedy zostaje zwykły kreator */ ok: boolean;
  uwagi: Uwaga[];
  dopasowanie: WynikDopasowania | null; kolory: KoloryTwarzy | null;
  wyglad: WygladZeSkanu;
  /** wskaźnik dopasowania 0..100 */ zgodnosc: number;
}

/** Skan twarzy: zdjęcie z przodu (wymagane) + opcjonalnie z boku. */
export function skanujTwarz(przod: ZdjecieSkanu, bok: ZdjecieSkanu | null, o: OpcjeSkanu = {}): WynikSkanu {
  const uwagi = ocenZdjecie(przod.obraz ?? null, przod.punkty, "przod", przod.mimika, przod.ileTwarzy);
  const uwagiBoku = bok ? ocenZdjecie(bok.obraz ?? null, bok.punkty, "bok", bok.mimika, bok.ileTwarzy) : [];
  const bokOk = bok && !uwagiBoku.some((u) => u.poziom === "blad");
  uwagi.push(...uwagiBoku.map((u) => ({ poziom: "uwaga" as const, tekst: u.poziom === "blad" ? `${u.tekst} Pomijam drugie zdjęcie.` : u.tekst })));
  if (uwagi.some((u) => u.poziom === "blad")) return { ok: false, uwagi, dopasowanie: null, kolory: null, wyglad: { v: {}, opisy: [] }, zgodnosc: 0 };
  const widoki: WidokTwarzy[] = [przod, ...(bokOk ? [bok!] : [])].map((z) => ({ punkty: z.punkty, szer: z.szer, wys: z.wys, pole: z.pole, mimika: z.mimika }));
  const sigma: Record<string, number> = {};
  if (!bokOk) for (const m of MORFY_PROFILU) sigma[m] = 0.25; // bez profilu: głębia tylko z sieci — ostrożniej
  const kol = o.bezKolorow || !przod.obraz ? null : koloryTwarzy(przod.obraz, przod.punkty);
  if (kol && !kol.balans.pewny) uwagi.push({ poziom: "uwaga", tekst: "Słabo widać białka oczu — korekta światła jest przybliżona, sprawdź kolor skóry." });
  const kal = o.kalibracja ?? KALIBRACJA;
  const st = o.przedKsztaltem ? o.przedKsztaltem(wygladZeSkanu(null, kol, kal).v) : { stale: o.stale, przesuniecia: o.przesuniecia };
  const ks = o.bezKsztaltu ? null : dopasujKsztalt(widoki, { morfy: MORFY_SKANU, stale: st.stale, przesuniecia: st.przesuniecia, zakresy: o.zakresy, sigma });
  const wyglad = wygladZeSkanu(ks, kol, kal);
  return { ok: true, uwagi, dopasowanie: ks, kolory: kol, wyglad, zgodnosc: ks?.zgodnosc ?? 0 };
}
