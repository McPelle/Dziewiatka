// Wspólne API powołań reprezentacyjnych — JEDEN mechanizm dla wszystkich federacji (bez dublowania):
//  • Polska (U-15 … A) — ten moduł (generatorReprezentacji): kandydaci z KAŻDEJ ligi gry (także niższych) i z zagranicy, lista szeroka
//    (przed turniejami) i wąska + rezerwowa, terminy zgrupowań i ogłoszeń wg PZPN (studio.ts → powolaj).
//  • Inne federacje — generator świata reprezentacji (src/engine/generatorSwiataReprezentacji/) rejestruje się przez
//    `rejestrujPowolania("<nazwa>", fn)`; fn zwraca powołania zawodników NIE-kwalifikujących się do Polski (`kwalifikujeSieDoPolski`).
//  • Kluby/terminarz pytają tylko tutaj: `naKadrze(s, id, data)` / `powolaniNaDzien(s, data)` — skutki (niedostępność, Club Benefits,
//    obowiązek zwolnienia z zał. 1 RSTP FIFA) liczone raz, w jednym miejscu.
import type { StanGry, Zawodnik } from "../types";
import { KADRY } from "./dane";
import { polak } from "./pula";
import { stanReprezentacji } from "./studio";
import type { Kat } from "./typy";
import { powolaniaZagraniczne, ZRODLA_POWOLAN, type PowolanieInfo, type ZrodloPowolan } from "./rejestrPowolan";

export type { PowolanieInfo };

/** Rejestracja powołań innej federacji (moduł rywali). Nazwa — klucz (ponowna rejestracja podmienia funkcję). */
export function rejestrujPowolania(nazwa: string, fn: ZrodloPowolan) { if (nazwa !== "PZPN") ZRODLA_POWOLAN.set(nazwa, fn); }

/** Granica odpowiedzialności: zawodnik kwalifikujący się do Polski jest powoływany wyłącznie przez PZPN (ten moduł).
 *  W grze: obywatelstwo „Polska” (lub brak wpisu — zawodnicy polskich lig bez kraju). Zmiana federacji (art. 9 Regulaminu stosowania
 *  Statutu FIFA) — poza zakresem; moduł rywali nie powołuje takich zawodników. */
export const kwalifikujeSieDoPolski = (z: Pick<Zawodnik, "kraj">) => polak(z as Zawodnik);

/** Powołania PZPN aktywne w danym dniu (zgrupowania od–do, po ogłoszeniu). */
export function powolaniaPolskie(s: StanGry, dataIso: string): PowolanieInfo[] {
  if (!s.reprezentacjePZPN) return [];
  const st = stanReprezentacji(s); const out: PowolanieInfo[] = [];
  for (const zg of st.zgrupowania) {
    if (!zg.powolani || dataIso < zg.od || dataIso > zg.do) continue;
    const zw = new Set((zg.zwolnieni ?? []).map((x) => x.id));
    for (const p of zg.powolani) out.push({ zawodnikId: p.id, kraj: "Polska", kat: zg.kat, zgrupowanieId: zg.id, od: zg.od, do: zg.do, obowiazkowe: zg.obowiazkowe, rezerwowy: !!p.rez, zwolniony: zw.has(p.id) || undefined, zrodlo: "PZPN" });
  }
  return out;
}

/** Wszystkie powołania (PZPN + zarejestrowane federacje) w danym dniu. Błąd modułu zewnętrznego nie psuje dnia gry. */
export function powolaniNaDzien(s: StanGry, dataIso: string): PowolanieInfo[] {
  return [...powolaniaPolskie(s, dataIso), ...powolaniaZagraniczne(s, dataIso)];
}

/** Czy zawodnik jest w danym dniu na zgrupowaniu (rezerwowi i niezwolnieni — nie). */
export function naKadrze(s: StanGry, zawodnikId: string, dataIso: string): PowolanieInfo | null {
  return powolaniNaDzien(s, dataIso).find((p) => p.zawodnikId === zawodnikId && !p.rezerwowy && !p.zwolniony) ?? null;
}

/** Opis powołania do UI („Polska U-19, zgrupowanie 10–18.11”). */
export const opisPowolania = (p: PowolanieInfo) => `${p.kraj === "Polska" ? KADRY[p.kat as Kat]?.nazwa ?? p.kat : `${p.kraj} ${p.kat}`} (${p.od.slice(8)}.${p.od.slice(5, 7)}–${p.do.slice(8)}.${p.do.slice(5, 7)})`;
