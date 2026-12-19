// Rozgłos (2.0.4) — stan, osoby śledzone w trybie, los z ziarna, dziennik wydarzeń. Bez zależności od karieraZawodnika/
// (moduł wspólny: kariera zawodnika czyta go przez index.ts, kariera menedżera — przez ekrany profilu zawodnika).
import type { StanGry, Zawodnik } from "../types";
import { rng, type Rng } from "../generatorWydarzen/los";
import { stanSwiata } from "../generatorSwiata/stan";
import { dataGry } from "../extranet";
import { obserwujacyZawodnika } from "../generatorSpolecznosci/kanal";
import type { OsobaR, StanRozglosu, WpisLogR } from "./typy";
import { charakterZawodnika, POP_CHARAKTERU } from "../tozsamosc/rdzen"; // 2.1.10: charakter (showman — rozgłos)
import { sympatiaRegionu } from "../tozsamosc/pochodzenie"; // 2.1.10: sympatia kibiców regionu (zawodnik „stąd”)

export function stanRozglosu(s: StanGry): StanRozglosu {
  const x = s as StanGry & { rozglos?: StanRozglosu };
  return (x.rozglos ??= { v: 1, osoby: {}, n: 0 });
}
/** Licznik dnia gry. */
export const dzienR = (s: StanGry) => s.licznikDni ?? 0;
const pad = (n: number) => String(n).padStart(2, "0");
export const isoD = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dzisIso = (s: StanGry) => isoD(dataGry(s));
export const dataTxt = (s: StanGry) => { const d = dataGry(s); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`; };
export const isoNaTxt = (t: string) => `${t.slice(8, 10)}.${t.slice(5, 7)}.${t.slice(0, 4)}`;
export const krotko = (t: string) => `${t.slice(8, 10)}.${t.slice(5, 7)}`;
/** Los stały dla (ziarno świata, kontekst) — ten sam zapis daje te same wydarzenia w każdym trybie. */
export const losR = (s: StanGry, ...cz: (string | number)[]): Rng => { let z = 0; try { z = stanSwiata(s).ziarno; } catch { /* świat bez kroniki */ } return rng(`rozglos|${z}|${cz.join("|")}`); };
export const nowyIdR = (s: StanGry, pref: string) => { const st = stanRozglosu(s); st.n = (st.n + 1) >>> 0; return `${pref}${dzienR(s).toString(36)}${st.n.toString(36)}`; };
export const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Zawodnicy, których rozgłos liczy ten tryb: kariera zawodnika — gracz-piłkarz; kariera menedżera — kadra i akademia klubu gracza.
 *  Reguły dla każdej osoby są te same (ten sam kod); różni się tylko, kto podejmuje decyzje (`decydujeGracz`). */
export function osobyRozglosu(s: StanGry): string[] {
  const kz = (s as StanGry & { karieraZawodnika?: { zawodnikId: string } }).karieraZawodnika;
  if (kz) return s.zawodnicy[kz.zawodnikId] ? [kz.zawodnikId] : [];
  const k = s.kluby[s.mojKlub]; if (!k) return [];
  return [...new Set([...k.zawodnicy, ...(k.juniorzy ?? [])])].filter((id) => s.zawodnicy[id]);
}
/** Czy decyzje (wywiad, oferta sponsora, wpisy) podejmuje gracz. Kariera zawodnika: tak (dla swojego zawodnika);
 *  kariera menedżera: nie — to sprawy osobiste zawodnika (odpowiada jego AI i agent), menedżer je widzi. */
export const decydujeGracz = (s: StanGry, zid: string) => (s as StanGry & { karieraZawodnika?: { zawodnikId: string } }).karieraZawodnika?.zawodnikId === zid;

/** Szczebel do mediów: klub (seniorzy) albo o dwa niżej dla akademii. */
export function poziomMediow(s: StanGry, z: Zawodnik): number {
  const k = z.klubId ? s.kluby[z.klubId] : undefined; if (!k) return 9;
  return k.zawodnicy.includes(z.id) ? k.poziom : Math.min(9, k.poziom + 2);
}
/** Popularność bazowa (do niej wraca bez wydarzeń): szczebel, umiejętności, wiek, reprezentacja. */
export function popBazowa(s: StanGry, z: Zawodnik): number {
  const p = poziomMediow(s, z);
  const swoj = sympatiaRegionu(s, z, z.klubId ? s.kluby[z.klubId] : undefined).pkt;
  return cl(Math.round(8 + (10 - Math.min(10, p)) * 3 + (z.umiej - 50) * 0.45 + (z.reprezentant ? 8 : 0) - (z.wiek < 17 ? 4 : 0) + POP_CHARAKTERU[charakterZawodnika(z)] + swoj), 2, 75);
}
/** Obserwujący w serwisie Kibicownik: baza profilu (generatorSpolecznosci) × popularność. */
export const obserwujacy = (s: StanGry, z: Zawodnik, pop: number) => Math.max(3, Math.round(obserwujacyZawodnika(z, poziomMediow(s, z)) * (0.55 + pop / 55)));

export function osobaR(s: StanGry, z: Zawodnik): OsobaR {
  const st = stanRozglosu(s);
  let o = st.osoby[z.id];
  if (!o) {
    const pop = popBazowa(s, z);
    o = st.osoby[z.id] = {
      zid: z.id, pop, obs: obserwujacy(s, z, pop), klub: z.klubId ?? "", mk: z.meczeKariera ?? 0, gk: z.goleKariera ?? 0, jm: z.jun?.m ?? 0, jg: z.jun?.g ?? 0, jsez: z.jun?.sezon ?? 0,
      kadra: { znane: [], mecze: [], snap: Object.fromEntries((z.kadry ?? []).map((k) => [k.druzyna, [k.mecze, k.gole] as [number, number]])), odmowy: 0, powolania: 0 },
      wpisy: [], wywiady: [], przysp: [], oferty: [], histSponsor: [], wycena: [], plotki: [], log: [], nowe: 0, autoMedia: true,
    };
  }
  return o;
}
/** Wpis do dziennika rozgłosu osoby (UI obu trybów; kariera zawodnika — także raport dnia). */
export function logR(s: StanGry, o: OsobaR, ikona: string, tekst: string, waga: 1 | 2 | 3 = 1) {
  const w: WpisLogR = { d: dzienR(s), data: dataTxt(s), ikona, tekst, waga };
  o.log.unshift(w); if (o.log.length > 40) o.log.length = 40;
  o.nowe = Math.min(40, o.nowe + 1);
}
/** Kariera zawodnika: nowe wpisy rozgłosu do raportu dnia (najstarszy pierwszy). */
export function odbierzNoweRozglosu(s: StanGry, zid: string): WpisLogR[] {
  const o = (s as StanGry & { rozglos?: StanRozglosu }).rozglos?.osoby[zid]; if (!o?.nowe) return [];
  const l = o.log.slice(0, o.nowe).reverse(); o.nowe = 0; return l;
}
