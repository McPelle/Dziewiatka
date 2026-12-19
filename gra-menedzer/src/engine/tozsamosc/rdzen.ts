// Tożsamość zawodnika — rdzeń: odczyt z zapisu albo z DNA (deterministycznie, tani hasz — wołane także w silniku meczu)
// i mnożniki wpływu na inne systemy. Bez ciężkich importów (moduły meczu, szatni, rozmów i kontraktów importują ten plik).
import { haszDna, losDna } from "../dna";
import type { Pozycja, Zawodnik } from "../types";
import { RYTUALY, STYLE } from "./katalog";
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
const ID_RYT: IdRytualu[] = ["prawaNoga", "sluchawki", "murawa", "posilek", "skarpety", "ostatni", "niebo", "skok", "kibice"];
/** Domyślny styl z DNA — wagi wg pozycji (model; „klasyczny” najczęstszy, żeby świat nie był samymi specjalistami). */
const STYL_DNA: Record<Pozycja, [IdStylu, number][]> = {
  BR: [["klasyczny", 0.8], ["rozgrywajacy", 0.2]],
  OBR: [["klasyczny", 0.45], ["odbiorca", 0.25], ["rozgrywajacy", 0.1], ["boxToBox", 0.08], ["staleFragmenty", 0.06], ["drybler", 0.06]],
  POM: [["klasyczny", 0.3], ["rozgrywajacy", 0.18], ["boxToBox", 0.18], ["drybler", 0.14], ["odbiorca", 0.1], ["staleFragmenty", 0.06], ["lis", 0.04]],
  NAP: [["klasyczny", 0.3], ["lis", 0.34], ["drybler", 0.24], ["staleFragmenty", 0.06], ["rozgrywajacy", 0.06]],
};
// Pamięć domyślnych wartości z DNA (silniki meczu pytają o styl/rytuał w każdej akcji): zawodnik → { dna, poz, wartość }.
// Zapisane pola (`tozsamosc.rytual/styl`) czytane zawsze wprost — pamięć dotyczy tylko wartości z DNA (stałych dla osoby).
const pamStyl = new WeakMap<object, { d: number | undefined; p: string | undefined; v: IdStylu }>();
const pamRyt = new WeakMap<object, { d: number | undefined; v: IdRytualu }>();
export function rytualTozs(z: ZTozs): IdRytualu {
  const t = z.tozsamosc?.rytual; if (t) return t;
  const c = pamRyt.get(z); if (c && c.d === z.dna) return c.v;
  const v = ID_RYT[Math.floor(strumien(z, "ry")() * ID_RYT.length)]; pamRyt.set(z, { d: z.dna, v }); return v;
}
/** Styl zapisany albo z DNA (wg pozycji). Zapisany styl niepasujący do obecnej pozycji (np. po przekwalifikowaniu na
 *  bramkarza) działa w meczu jak „klasyczny” — to samo w każdym silniku (wplywStylu). */
export function stylTozs(z: ZTozs): IdStylu {
  const t = z.tozsamosc?.styl; if (t) return t;
  const c = pamStyl.get(z); if (c && c.d === z.dna && c.p === z.poz) return c.v;
  const v = z.poz ? wybor(strumien(z, "st"), STYL_DNA[z.poz]) : "klasyczny"; pamStyl.set(z, { d: z.dna, p: z.poz, v }); return v;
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

// ——— łatka 2.1.11: styl gry i rytuał w silnikach meczu (mecz w tle / z raportem: mecz.ts, na żywo: meczNaZywo.ts) ———

/** Wpływ stylu gry — model gry (małe przesunięcia, opis: README.md). Wagi wyboru zawodnika do zdarzeń w obrębie drużyny
 *  (`pole` — strzał z pola karnego / sam na sam, `glowa`, `dystans`, `asysta`, `odbior`), `drybling` — szansa na pójście
 *  jeden na jeden (mecz na żywo), `faulowany` — jak często rywal musi faulować (waga ofiary faulu i kartki rywala),
 *  `kartki` — mnożnik własnych kartek, `zmeczenie` — mnożnik spadku kondycji w meczu, `sfg` — punkty do oceny wykonawcy
 *  stałych fragmentów. Średnio w populacji z DNA ≈ 1 (świat gry nie zmienia liczby goli ani kartek). */
export const WPLYW_STYLU: Record<IdStylu, { pole: number; glowa: number; dystans: number; asysta: number; odbior: number; drybling: number; faulowany: number; kartki: number; zmeczenie: number; sfg: number }> = {
  klasyczny: { pole: 1, glowa: 1, dystans: 1, asysta: 1, odbior: 1, drybling: 1, faulowany: 1, kartki: 1, zmeczenie: 1, sfg: 0 },
  drybler: { pole: 1.1, glowa: 0.9, dystans: 1, asysta: 1.05, odbior: 0.9, drybling: 1.6, faulowany: 1.5, kartki: 1, zmeczenie: 1.03, sfg: 0 },
  rozgrywajacy: { pole: 0.88, glowa: 0.9, dystans: 1.1, asysta: 1.3, odbior: 1, drybling: 0.9, faulowany: 1, kartki: 0.95, zmeczenie: 1, sfg: 2 },
  boxToBox: { pole: 1, glowa: 1, dystans: 1.15, asysta: 1.05, odbior: 1.25, drybling: 1, faulowany: 1, kartki: 1.05, zmeczenie: 1.12, sfg: 0 },
  lis: { pole: 1.3, glowa: 1.15, dystans: 0.75, asysta: 0.75, odbior: 0.7, drybling: 0.85, faulowany: 1.1, kartki: 0.95, zmeczenie: 0.9, sfg: 0 },
  odbiorca: { pole: 0.9, glowa: 1.05, dystans: 0.95, asysta: 0.95, odbior: 1.35, drybling: 0.85, faulowany: 1, kartki: 1.1, zmeczenie: 1.03, sfg: 0 },
  staleFragmenty: { pole: 1, glowa: 1, dystans: 1.1, asysta: 1, odbior: 1, drybling: 1, faulowany: 1, kartki: 1, zmeczenie: 1, sfg: 8 },
};
/** Wpływ stylu zawodnika w meczu — JEDNA funkcja dla meczu w tle, z raportem i na żywo (styl niepasujący do pozycji = klasyczny). */
const POZ_STYLU = new Map<IdStylu, Set<string>>(STYLE.map((x) => [x.id, new Set<string>(x.poz)]));
export function wplywStylu(z: ZTozs) {
  const st = stylTozs(z); const dozw = POZ_STYLU.get(st);
  return (!z.poz || !dozw || dozw.has(z.poz) ? WPLYW_STYLU[st] : undefined) ?? WPLYW_STYLU.klasyczny;
}
/** Średnia „faulowany” w typowej XI z DNA (normalizacja: przeciętny rywal = ×1, drużyna dryblerów > 1). Model. */
export const SR_FAULOWANY = 1.07;
/** Mnożnik kartek (i fauli) drużyny od fauli wymuszanych przez rywali: średnia „faulowany” zawodników z pola rywala. */
export function mnoznikFauliRywala(rywale: ZTozs[]): number {
  let n = 0, suma = 0; for (const z of rywale) if (z && z.poz !== "BR") { n++; suma += wplywStylu(z).faulowany; }
  return n ? suma / n / SR_FAULOWANY : 1;
}
/** Bonus opanowania z rytuału przedmeczowego (punkty umiejętności „opanowanie”, 0–100) — w każdym silniku meczu. */
export function bonusOpanowaniaRytualu(z: ZTozs): number {
  const r = rytualTozs(z); return RYTUALY.find((x) => x.id === r)?.opan ?? 0;
}
