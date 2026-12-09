// Przepisy przy ruchach kadrowych: okna transferowe PZPN (konfig/sezony/RRRR-RR.json — plik na każdy sezon), zawodnicy bez
// kontraktu poza oknem (FIFA RSTP art. 6.1), limity wypożyczeń FIFA (RSTP art. 10), limity kadr i zgłoszeń do rozgrywek
// (jedno źródło prawdy z grą: src/engine/kadryLimity/przepisy.ts). Wynik = ostrzeżenia przy zmianach w raporcie;
// blokują zastosowanie tylko naruszenia twarde (przekroczony limit wypożyczeń, kadra ponad listę zgłoszeń).
import { przepisyKadrySzczebla } from "../../../src/engine/kadryLimity/przepisy";
import { KONFIG_FIFA, konfigSezonu, potwierdzone, sezonDaty } from "./konfigSezonu";
import type { Rostery } from "./dane";
import type { Zmiana } from "./typy";

export { sezonDaty };

/** Okno transferowe dla daty wg konfiguracji sezonu tej daty (konfig/sezony/RRRR-RR.json; brak → szablon z poprzedniego). */
export function oknoDlaDaty(d: string, zawodowa = true): { okno: "lato" | "zima" | null; sezon: string; pewne: boolean; brakKonfigu?: boolean } {
  const sezon = sezonDaty(d);
  let k;
  try { k = konfigSezonu(sezon); } catch { return { okno: null, sezon, pewne: false, brakKonfigu: true }; }
  const o = zawodowa ? k.okna.zawodowe : k.okna.amatorskie;
  const pewne = potwierdzone(k, "okna");
  for (const n of ["lato", "zima"] as const) if (d >= o[n][0] && d <= o[n][1]) return { okno: n, sezon, pewne };
  return { okno: null, sezon, pewne };
}

/** Ostrzeżenia przepisów dla jednej zmiany kadrowej (data = pierwsze pojawienie się w migawkach). */
export function sprawdzRuch(z: Zmiana): string[] {
  const out: string[] = [];
  if (!z.data || !["dodaj-zawodnika", "przenies-zawodnika"].includes(z.rodzaj)) return out;
  const o = oknoDlaDaty(z.data);
  const oknoZr = z.dane?.okno as "lato" | "zima" | undefined;
  const sezF = String(z.dane?.sezonFaktu ?? o.sezon);
  let kf: { lato: [string, string]; zima: [string, string] } | undefined;
  try { kf = konfigSezonu(sezF).okna.zawodowe; } catch { kf = undefined; }
  if (o.brakKonfigu) out.push(`brak terminów okien dla sezonu ${o.sezon} w konfig/sezony/ — uzupełnij`);
  else if (oknoZr && kf && !o.okno) {
    // źródło przypisało ruch do konkretnego okna (Transfermarkt: lato/zima, 90minut: runda)
    const [od, doo] = kf[oknoZr];
    if (z.data < od) out.push(`ogłoszony przed oknem ${oknoZr === "lato" ? "letnim" : "zimowym"} — rejestracja od ${od} (uchwała PZPN o statusie zawodników)`);
    else if (z.data > doo && !z.dane?.zPierwszejMigawki) out.push(`ogłoszony po zamknięciu okna ${oknoZr === "lato" ? "letniego" : "zimowego"} (${doo}) — sprawdź, czy klub zdążył z rejestracją (wyjątek: wolny zawodnik, FIFA RSTP art. 6.1)`);
    // z pierwszej migawki i po oknie: ruch sprzed rozpoczęcia migawek, zarejestrowany w swoim oknie — bez ostrzeżenia
  } else if (!o.okno) {
    const rodzaj = String(z.dane?.rodzaj ?? "");
    if (rodzaj === "wolny" || rodzaj === "rozwiazanie") out.push(`poza oknem (${z.data}) — dozwolone: zawodnik bez kontraktu (FIFA RSTP art. 6.1)`);
    else out.push(`ogłoszone poza oknem (${z.data}) — rejestracja możliwa dopiero w najbliższym oknie (uchwała PZPN o statusie zawodników)`);
  }
  if (!o.pewne && !o.brakKonfigu) out.push(`terminy okien sezonu ${o.sezon} są przybliżone — sprawdź komunikat PZPN i potwierdź pole „okna” w konfig/sezony/`);
  return out;
}

/** Limity wypożyczeń FIFA (RSTP art. 10): po zastosowaniu zmian liczymy wypożyczonych DO klubu z zagranicy (> 21 lat). */
export function sprawdzWypozyczenia(zmiany: Zmiana[]): { klub: string; liczba: number; limit: number; osoby: string[] }[] {
  const lim = KONFIG_FIFA().wypozyczenia;
  const po = new Map<string, string[]>();
  for (const z of zmiany) {
    if (!z.stosowana || z.dane?.rodzaj !== "wypozyczenie" || !z.klub) continue;
    if (z.rodzaj !== "dodaj-zawodnika") continue;
    const wiek = Number(z.dane?.wiek ?? 99);
    const zKraju = String(z.dane?.krajKlubu ?? "");
    if (wiek <= lim.wiekBezLimitu || !zKraju || zKraju === "Polska") continue; // limit FIFA: wypożyczenia międzynarodowe
    po.set(z.klub, [...(po.get(z.klub) ?? []), z.osoba ?? "?"]);
  }
  return [...po].filter(([, o]) => o.length > lim.maxWypozyczonychDo).map(([klub, osoby]) => ({ klub, liczba: osoby.length, limit: lim.maxWypozyczonychDo, osoby }));
}

const SZCZEBEL = { 1: "ekstraklasa", 2: "1liga", 3: "2liga" } as const;
/** Limity kadr / list zgłoszeń po zmianach (silnik gry: kadryLimity/przepisy.ts). */
export function sprawdzKadry(r: Rostery, poziomKlubu: (k: string) => 1 | 2 | 3 | undefined, sezon?: string): string[] {
  const limK = sezon ? (() => { try { return konfigSezonu(sezon).przepisy.limityKadr; } catch { return undefined; } })() : undefined;
  const out: string[] = [];
  for (const [klub, kadra] of Object.entries(r)) {
    const p = poziomKlubu(klub);
    if (!p) continue;
    const prz = { ...przepisyKadrySzczebla(SZCZEBEL[p]) };
    if (limK?.[SZCZEBEL[p]]) prz.limit = limK[SZCZEBEL[p]]; // limit z konfiguracji sezonu (gdy regulamin się zmienił)
    if (kadra.length > prz.limit) out.push(`${klub}: kadra ${kadra.length} > limit ${prz.limit}${prz.zRegulaminu ? " (lista A 25 + lista B — regulamin Ekstraklasy art. 9)" : " (granica gry)"}`);
    if (kadra.length < prz.minimum) out.push(`${klub}: kadra ${kadra.length} < minimum ${prz.minimum}`);
    const br = kadra.filter((w) => w[2] === "BR").length;
    if (br < 2) out.push(`${klub}: tylko ${br} bramkarz(y) — w protokole musi być 2 bramkarzy`);
    const numery = new Map<number, string[]>();
    for (const w of kadra) if (w[4] > 0) numery.set(w[4], [...(numery.get(w[4]) ?? []), `${w[0]} ${w[1]}`]);
    for (const [n, o] of numery) if (o.length > 1) out.push(`${klub}: numer ${n} u ${o.join(" i ")} (stały numer na sezon — regulamin rozgrywek)`);
  }
  return out;
}
