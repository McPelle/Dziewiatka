// Tożsamość zawodnika — rdzeń: odczyt z zapisu albo z DNA (deterministycznie, tani hasz — wołane także w silniku meczu)
// i mnożniki wpływu na inne systemy. Bez ciężkich importów (moduły meczu, szatni, rozmów i kontraktów importują ten plik).
import { haszDna, losDna } from "../dna";
import type { Zawodnik } from "../types";
import type { CharakterZawodnika, IdCelu, IdCieszynki, IdRytualu, IdStylu, SciezkaKariery, TozsamoscZawodnika, TypAgenta, TypRodziny } from "./typy";

type ZTozs = Pick<Zawodnik, "id"> & Partial<Pick<Zawodnik, "dna" | "cechy" | "kraj" | "wychowanek" | "poz" | "tozsamosc">>;
/** Strumień losowań tożsamości z DNA osoby (ten sam zawodnik = zawsze ta sama tożsamość). */
const strumien = (z: ZTozs, sol: string) => losDna(haszDna(`tozs|${sol}|${(z.dna ?? haszDna(z.id)) >>> 0}`));
function wybor<T>(r: () => number, wagi: [T, number][]): T {
  const suma = wagi.reduce((a, [, w]) => a + w, 0); let x = r() * suma;
  for (const [v, w] of wagi) { x -= w; if (x < 0) return v; }
  return wagi[wagi.length - 1][0];
}

/** Charakter: zapisany albo z DNA, spójnie z cechami (lider → lider, nerwowy → porywczy, profesjonalista → cichy). */
export function charakterZawodnika(z: ZTozs): CharakterZawodnika {
  const t = z.tozsamosc?.charakter; if (t) return t;
  const c = z.cechy ?? [];
  if (c.includes("lider")) return "lider";
  if (c.includes("nerwowy")) return "porywczy";
  if (c.includes("profesjonalista")) return "cichy";
  return wybor(strumien(z, "ch"), [["lider", 0.14], ["cichy", 0.38], ["porywczy", 0.2], ["showman", 0.28]]);
}
export function typAgenta(z: ZTozs): TypAgenta {
  return z.tozsamosc?.agent ?? wybor(strumien(z, "ag"), [["chciwy", 0.35], ["lojalny", 0.4], ["zagraniczny", z.kraj && z.kraj !== "Polska" ? 0.6 : 0.25]]);
}
export function typRodziny(z: ZTozs): TypRodziny {
  return z.tozsamosc?.rodzina ?? wybor(strumien(z, "rd"), [["wsparcie", 0.5], ["presja", 0.3], ["przeprowadzka", 0.2]]);
}
export function sciezkaKariery(z: ZTozs): SciezkaKariery {
  return z.tozsamosc?.sciezka ?? (z.wychowanek ? "akademia" : wybor(strumien(z, "sc"), [["akademia", 0.7], ["poznyTalent", 0.2], ["powrotZZagranicy", 0.1]]));
}
export function celKariery(z: ZTozs): IdCelu {
  return z.tozsamosc?.cel ?? wybor(strumien(z, "cel"), [["ekstraklasa", 0.3], ["kadra", 0.2], ["gole100", z.poz === "NAP" ? 0.3 : z.poz === "POM" ? 0.1 : 0], ["zagranica", 0.15], ["wierny", 0.15]]);
}
const ID_CIESZ: IdCieszynki[] = ["samolot", "wslizg", "salut", "serce", "zKolega", "herb", "uciszenie", "dlaRodziny", "doLawki", "przewrot"];
/** Cieszynki zawodnika (1–4) i ulubiona: zapisane albo z DNA. */
export function cieszynkiTozs(z: ZTozs): { lista: IdCieszynki[]; ulubiona: IdCieszynki } {
  const t = z.tozsamosc;
  if (t?.cieszynki?.length) return { lista: t.cieszynki, ulubiona: t.ulubiona && t.cieszynki.includes(t.ulubiona) ? t.ulubiona : t.cieszynki[0] };
  const r = strumien(z, "cz"); const ile = 1 + Math.floor(r() * 3); const lista: IdCieszynki[] = [];
  for (let i = 0; lista.length < ile && i < 20; i++) { const c = ID_CIESZ[Math.floor(r() * ID_CIESZ.length)]; if (!lista.includes(c)) lista.push(c); }
  return { lista, ulubiona: lista[0] };
}
const ID_RYT: IdRytualu[] = ["prawaNoga", "sluchawki", "murawa", "posilek", "skarpety", "ostatni"];
const ID_STYL: IdStylu[] = ["drybler", "rozgrywajacy", "boxToBox", "lis", "odbiorca", "staleFragmenty"];
export function rytualTozs(z: ZTozs): IdRytualu { return z.tozsamosc?.rytual ?? ID_RYT[Math.floor(strumien(z, "ry")() * ID_RYT.length)]; }
export function stylTozs(z: ZTozs): IdStylu {
  if (z.tozsamosc?.styl) return z.tozsamosc.styl;
  const pula: IdStylu[] = z.poz === "NAP" ? ["lis", "drybler", "staleFragmenty"] : z.poz === "OBR" ? ["odbiorca", "rozgrywajacy", "staleFragmenty"] : z.poz === "BR" ? ["rozgrywajacy", "odbiorca"] : ID_STYL;
  return pula[Math.floor(strumien(z, "st")() * pula.length)];
}

/** Pełna tożsamość (zapis + domyślne z DNA) — do UI i tekstów. Pochodzenie: pochodzenie.ts (potrzebuje świata). */
export function tozsamoscPelna(z: ZTozs): Required<Pick<TozsamoscZawodnika, "charakter" | "agent" | "rodzina" | "sciezka" | "cel" | "rytual" | "styl" | "ulubiona">> & { cieszynki: IdCieszynki[] } {
  const c = cieszynkiTozs(z);
  return { charakter: charakterZawodnika(z), agent: typAgenta(z), rodzina: typRodziny(z), sciezka: sciezkaKariery(z), cel: celKariery(z), rytual: rytualTozs(z), styl: stylTozs(z), cieszynki: c.lista, ulubiona: c.ulubiona };
}

// ——— wpływ na systemy gry (model; opis i widełki: README.md) ———

/** Mnożnik szansy na kartkę w silniku meczu (średnio ≈ 1 w populacji z DNA). */
export const KARTKI_CHARAKTERU: Record<CharakterZawodnika, number> = { lider: 1, cichy: 0.88, porywczy: 1.25, showman: 1 };
/** Mnożnik kartek charakteru dla zawodnika — JEDNA funkcja dla meczu w tle, z raportem i na żywo (cechy nerwowy/profesjonalista
 *  mają własne mnożniki w silnikach, więc wtedy charakter ich nie dubluje). */
export function mnoznikKartekCharakteru(z: ZTozs): number {
  return z.cechy?.includes("nerwowy") || z.cechy?.includes("profesjonalista") ? 1 : KARTKI_CHARAKTERU[charakterZawodnika(z)];
}
/** Przesunięcia osobowości rozmówcy (generatorRozmow/osobowosc): temperament, ego, gadatliwość, profesjonalizm, humor. */
export const OSOBOWOSC_CHARAKTERU: Record<CharakterZawodnika, { temperament: number; ego: number; gadatliwosc: number; profesjonalizm: number; humor: number }> = {
  lider: { temperament: 0, ego: 0.08, gadatliwosc: 0.12, profesjonalizm: 0.1, humor: 0.03 },
  cichy: { temperament: -0.15, ego: -0.12, gadatliwosc: -0.2, profesjonalizm: 0.15, humor: -0.05 },
  porywczy: { temperament: 0.25, ego: 0.05, gadatliwosc: 0.05, profesjonalizm: -0.08, humor: 0 },
  showman: { temperament: 0.05, ego: 0.18, gadatliwosc: 0.2, profesjonalizm: -0.03, humor: 0.12 },
};
/** Ocena kapitańska (engine/kapitanowie) — punkty. */
export const KAPITAN_CHARAKTERU: Record<CharakterZawodnika, number> = { lider: 10, cichy: 2, porywczy: -6, showman: -1 };
/** Popularność bazowa (rozgłos) — punkty. */
export const POP_CHARAKTERU: Record<CharakterZawodnika, number> = { lider: 1, cichy: -2, porywczy: 0, showman: 5 };
/** Premia do kwot ofert sponsorskich (mnożnik). */
export const SPONSOR_CHARAKTERU: Record<CharakterZawodnika, number> = { lider: 1, cichy: 0.95, porywczy: 0.97, showman: 1.12 };

/** Agent: prowizja (pkt proc.), mnożnik żądań płacowych, mnożnik ofert w kraju i z zagranicy. */
export const WPLYW_AGENTA: Record<TypAgenta, { proc: number; pensja: number; oferty: number; zagranica: number }> = {
  chciwy: { proc: 1, pensja: 1.06, oferty: 1, zagranica: 1 },
  lojalny: { proc: -1, pensja: 0.97, oferty: 0.9, zagranica: 0.7 },
  zagraniczny: { proc: 0, pensja: 1, oferty: 1.05, zagranica: 1.8 },
};
/** Rodzina: start relacji z rodzicami i presji (smaczki/bliscy), dodatkowa szansa na trudną rozmowę. */
export const WPLYW_RODZINY: Record<TypRodziny, { rodzice: number; presja: number; rozmowa: number }> = {
  wsparcie: { rodzice: 15, presja: -10, rozmowa: -0.04 },
  presja: { rodzice: -5, presja: 25, rozmowa: 0.08 },
  przeprowadzka: { rodzice: 5, presja: 0, rozmowa: 0 },
};
/** Ścieżka startowa: przesunięcie poziomu startowego (OVR), potencjału i wieku minimalnego (model). */
export const WPLYW_SCIEZKI: Record<SciezkaKariery, { ovr: number; potencjal: number; wiekMin: number }> = {
  akademia: { ovr: 0, potencjal: 0, wiekMin: 0 },
  poznyTalent: { ovr: -2.5, potencjal: 6, wiekMin: 19 },
  powrotZZagranicy: { ovr: 2, potencjal: -3, wiekMin: 17 },
};
