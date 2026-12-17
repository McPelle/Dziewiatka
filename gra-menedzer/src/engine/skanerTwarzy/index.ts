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
import { cechyKsztaltu } from "./cechy";
import { modelPunktow } from "./model";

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
  "czolo_poch", "skronie", "usta_szer", "usta_gorna", "usta_dolna", "usta_kaciki",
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
  /** P8: dodatkowe morfy dopasowywane ze zdjęcia (np. tusza, chudy, waga, zapadnięte policzki — proporcje całej twarzy);
   *  bez nich zostają stałe z DNA. Rozkład a priori: `srednia` / `sigma` (domyślnie 0 / 0,4). Kreatory gry ich nie używają. */
  morfyDodatkowe?: string[]; srednia?: Record<string, number>; sigma?: Record<string, number>;
}
export interface WynikSkanu {
  /** false — zdjęcie nie nadaje się (uwagi „blad”); wtedy zostaje zwykły kreator */ ok: boolean;
  uwagi: Uwaga[];
  dopasowanie: WynikDopasowania | null; kolory: KoloryTwarzy | null;
  wyglad: WygladZeSkanu;
  /** wskaźnik dopasowania 0..100 */ zgodnosc: number;
  /** (diagnostyka, testery/uczenie) surowe odczyty morfów i cechy — same liczby, nie trafiają do zapisu */
  cechy?: { morfySurowe: Record<string, number>; ksztalt: number[]; wlosy: number[]; zarost: number[] };
}

/** Kąty widzenia [rad] sprawdzane, gdy zdjęcie go nie podaje: teleobiektyw/portret, zwykły aparat, przedni aparat telefonu. */
export const POLA_APARATU = [0.3, 0.65, 1.1];

/** Kalibracja kształtu (z testera): detektor „ściąga” twarze do swojej przeciętnej, więc odczyt mnożymy przez zmierzone
 *  wzmocnienie; morfy, których punkty twarzy nie mierzą (wzmocnienie 0), zostają na średniej populacji. */
function skalibrujKsztalt(ks: WynikDopasowania, kk: NonNullable<Kalibracja["ksztalt"]>, bok: boolean, zakresy?: Record<string, [number, number]>, cechy?: number[], reg?: Kalibracja["regresja"]) {
  const surowe = { ...ks.morfy }; const tab = reg ? (bok ? reg.dwa : reg.przod) : null;
  for (const m of Object.keys(ks.morfy)) {
    const r = tab?.[m];
    if (r && cechy && kk[m]) {
      // regresja: surowe odczyty wszystkich morfów (względem średniej populacji) + cechy reszt dopasowania
      let y = r.w[0]; MORFY_SKANU.forEach((q, i) => { y += r.w[1 + i] * ((surowe[q] ?? 0) - (kk[q]?.[0] ?? 0)); });
      cechy.forEach((c, i) => { y += r.w[1 + MORFY_SKANU.length + i] * (Number.isFinite(c) ? (c - reg!.mu[i]) / (reg!.sd[i] || 1) : 0); });
      const z = zakresy?.[m] ?? [-1, 1.2];
      ks.morfy[m] = Math.round(Math.max(z[0], Math.min(z[1], kk[m][0] + y)) * 1000) / 1000; ks.pewnosc[m] = Math.max(0, Math.min(1, r.zysk));
      continue;
    }
    const k = kk[m]; if (!k) continue;
    const [mu, , gP, cP, gB, cB, zysk] = k; const g = bok ? gB : gP, c = bok ? cB : cP;
    const z = zakresy?.[m] ?? [-1, 1.2];
    ks.morfy[m] = Math.round(Math.max(z[0], Math.min(z[1], mu + c + g * (ks.morfy[m] - mu))) * 1000) / 1000;
    ks.pewnosc[m] = Math.max(0, Math.min(1, zysk));
  }
}

/** Skan twarzy: zdjęcie z przodu (wymagane) + opcjonalnie z boku. */
export function skanujTwarz(przod: ZdjecieSkanu, bok: ZdjecieSkanu | null, o: OpcjeSkanu = {}): WynikSkanu {
  const uwagi = ocenZdjecie(przod.obraz ?? null, przod.punkty, "przod", przod.mimika, przod.ileTwarzy);
  const uwagiBoku = bok ? ocenZdjecie(bok.obraz ?? null, bok.punkty, "bok", bok.mimika, bok.ileTwarzy) : [];
  const bokOk = bok && !uwagiBoku.some((u) => u.poziom === "blad");
  uwagi.push(...uwagiBoku.map((u) => ({ poziom: "uwaga" as const, tekst: u.poziom === "blad" ? `${u.tekst} Pomijam drugie zdjęcie.` : u.tekst })));
  if (uwagi.some((u) => u.poziom === "blad")) return { ok: false, uwagi, dopasowanie: null, kolory: null, wyglad: { v: {}, opisy: [] }, zgodnosc: 0 };
  const widoki: WidokTwarzy[] = [przod, ...(bokOk ? [bok!] : [])].map((z) => ({ punkty: z.punkty, szer: z.szer, wys: z.wys, pole: z.pole, mimika: z.mimika }));
  const kol = o.bezKolorow || !przod.obraz ? null : koloryTwarzy(przod.obraz, przod.punkty);
  if (kol && !kol.balans.pewny) uwagi.push({ poziom: "uwaga", tekst: "Słabo widać białka oczu — korekta światła jest przybliżona, sprawdź kolor skóry." });
  const kal = o.kalibracja ?? KALIBRACJA;
  const st = o.przedKsztaltem ? o.przedKsztaltem(wygladZeSkanu(null, kol, kal).v) : { stale: o.stale, przesuniecia: o.przesuniecia };
  // rozkład a priori: populacja twarzy gry (gdy jest kalibracja kształtu), inaczej suwak 0
  const kk = kal.ksztalt; const sigma: Record<string, number> = {}, srednia: Record<string, number> = {};
  if (kk) for (const m of MORFY_SKANU) { if (kk[m]) { srednia[m] = kk[m][0]; sigma[m] = kk[m][1]; } }
  else if (!bokOk) for (const m of MORFY_PROFILU) sigma[m] = 0.25; // bez profilu: głębia tylko z sieci — ostrożniej
  const MS = [...MORFY_SKANU, ...(o.morfyDodatkowe ?? []).filter((m) => !MORFY_SKANU.includes(m))];
  for (const m of o.morfyDodatkowe ?? []) { srednia[m] = o.srednia?.[m] ?? 0; sigma[m] = o.sigma?.[m] ?? 0.4; }
  const dopasuj = (pole?: number) => dopasujKsztalt(pole ? widoki.map((w) => ({ ...w, pole: w.pole ?? pole })) : widoki, { morfy: MS, stale: st.stale, przesuniecia: st.przesuniecia, zakresy: o.zakresy, sigma, srednia, szum: kk ? kal.szumKsztaltu : undefined, reszty: true });
  // kąt widzenia aparatu nieznany (selfie, zwykłe zdjęcie, teleobiektyw) — perspektywa zmienia proporcje nosa i twarzy,
  // więc próbujemy kilku i bierzemy najlepiej pasujący
  const ks = o.bezKsztaltu ? null : przod.pole != null ? dopasuj() : POLA_APARATU.map(dopasuj).reduce((a, b) => (b.rmsMm < a.rmsMm ? b : a));
  const morfySurowe = ks ? { ...ks.morfy } : {};
  const cechyK = ks ? cechyKsztaltu(ks, modelPunktow()) : [];
  if (ks) delete ks.reszty; // reszty tylko do cech — wynik bez dużych tablic
  if (ks && kk) skalibrujKsztalt(ks, kk, !!bokOk, o.zakresy, cechyK, kal.regresja);
  const wyglad = wygladZeSkanu(ks, kol, kal);
  return { ok: true, uwagi, dopasowanie: ks, kolory: kol, wyglad, zgodnosc: ks?.zgodnosc ?? 0, cechy: { morfySurowe, ksztalt: cechyK, wlosy: kol?.cechyWlosow ?? [], zarost: kol?.cechyZarostu ?? [] } };
}
