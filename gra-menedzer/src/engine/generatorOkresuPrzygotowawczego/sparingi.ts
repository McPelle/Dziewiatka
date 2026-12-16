// Sparingi: dobór rywali (polskie kluby z gry — wyższe/niższe ligi, rezerwy, juniorzy; zagraniczne na obozach i przy granicy),
// format (2×45, 3×30, 4×30, zimą wcześnie 2×40), zmiany wg porozumienia drużyn (IFAB reg. 3 — zrodla.ts), widownia,
// transmisja w klubowych mediach, odwołania przez pogodę (generatorPogody — śnieg, mróz, zamarznięte boisko), upał latem.
import type { Klub, StanGry } from "../types";
import { lokalizacja, type Lokalizacja } from "../generatorPogody/klimat";
import { pogodaDnia, nrDaty } from "../generatorPogody/przebieg";
import { ziarnoPogody } from "../generatorPogody";
import { profil, type Rodzaj } from "./szczeble";
import { KLUBY_ZAGR, SASIEDZI_WOJ, zagraniczniDla, type KlubZagr } from "./rywaleZagraniczni";
import { MIEJSCA, zagraniczne } from "./osrodki";
import type { PropozycjaSparingu, TypSparingu } from "./typy";
import { calk, poisson, rng, tasuj, wez, type Rng } from "./los";
import { wMiejscowosci } from "../audyt2026/miejsce";
import { przyNowejGrze } from "../resetModulow";

const lokCache = new Map<string, Lokalizacja>();
przyNowejGrze(() => lokCache.clear()); // paczka 1.14: id klubu z poprzedniej gry może wskazywać inną miejscowość
export function lokKlubu(k: Pick<Klub, "id" | "miasto" | "woj">): Lokalizacja {
  let l = lokCache.get(k.id); if (!l) { l = lokalizacja(k.miasto, k.woj); lokCache.set(k.id, l); } return l;
}
export function km(a: Lokalizacja, b: Lokalizacja): number {
  const r = Math.PI / 180; const dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(x));
}

/** Format sparingu: zawodowcy na obozie często 3×30 / 4×30 (dwa zestawy zawodników), niżej 2×45; zimą na początku 2×40. */
export function formatSparingu(poziom: number, r: Rng, o: { naObozie?: boolean; wczesny?: boolean; dwaSklady?: boolean }): string {
  if (o.dwaSklady) return r() < 0.5 ? "2×45 min (dwa zespoły w dwóch meczach)" : "3×30 min (trzecia tercja — drugi skład)";
  const x = r();
  if (poziom <= 2 && o.naObozie) return x < 0.55 ? "2×45 min" : x < 0.85 ? "3×30 min" : "4×30 min";
  if (o.wczesny && poziom >= 4) return x < 0.45 ? "2×40 min" : "2×45 min";
  if (poziom <= 3) return x < 0.75 ? "2×45 min" : "3×30 min";
  return x < 0.88 ? "2×45 min" : "3×30 min";
}
export const opisZmian = (poziom: number) => poziom <= 3 ? "zmiany bez limitu, uzgodnione przed meczem (także powrotne)" : "zmiany hokejowe — wchodzi każdy, kto przyjechał";

/** Poziom „odpowiednik” klubu do doboru i siły (rezerwy/juniorzy — słabsi). */
export interface Kandydat { nazwa: string; id?: string; typ: TypSparingu; poziom: number; kraj?: string; km?: number }

/** Pula rywali dla klubu: polskie kluby (±2 szczeble, blisko), rezerwy, juniorzy, zagraniczni (obóz / pogranicze). */
export function pulaRywali(s: StanGry, k: Klub, rodzaj: Rodzaj, r: Rng, o: { miejsceObozu?: string; ile?: number } = {}): Kandydat[] {
  const lk = lokKlubu(k); const out: Kandydat[] = [];
  const zakres = k.poziom <= 2 ? 2 : k.poziom <= 4 ? 2 : 3;
  const krajowe = Object.values(s.kluby).filter((x) => x.id !== k.id && !x.pozaLiga && !x.pozaPiramida && Math.abs(x.poziom - k.poziom) <= zakres && x.rezerwaDla !== k.id && k.rezerwaDla !== x.id);
  const maxKm = k.poziom <= 2 ? 400 : k.poziom <= 4 ? 120 : 45;
  const blisko = krajowe.map((x) => ({ x, d: km(lk, lokKlubu(x)) })).filter((e) => e.d <= maxKm || (k.poziom <= 3 && e.x.poziom <= 3)).sort((a, b) => a.d - b.d + (r() - 0.5) * 60);
  for (const e of blisko.slice(0, 14)) out.push({ nazwa: e.x.nazwa, id: e.x.id, typ: e.x.rezerwaDla ? "rezerwy" : "klub", poziom: e.x.poziom + (e.x.rezerwaDla ? 0.5 : 0), km: Math.round(e.d) });
  // juniorzy (CLJ U-19 klubów wyższych szczebli — klasyczny sparing ligowca z niższej ligi)
  if (k.poziom >= 3) for (const x of tasuj(Object.values(s.kluby).filter((y) => y.poziom <= 2 && !y.rezerwaDla), r).slice(0, 2)) out.push({ nazwa: `${x.nazwa} U-19`, typ: "juniorzy", poziom: Math.max(3, k.poziom - 0.5) });
  // zagraniczni: na obozie zagranicznym — kluby z krajów trenujących w tym rejonie; w kraju — sąsiedzi zza granicy
  const m = o.miejsceObozu ? MIEJSCA.find((x) => x.id === o.miejsceObozu) : undefined;
  let zagr: KlubZagr[] = [];
  if (m && zagraniczne(m)) zagr = zagraniczniDla(m.rywaleKraje, k.poziom, 1.3);
  else if (k.poziom <= 4 && SASIEDZI_WOJ[k.woj ?? ""]) zagr = zagraniczniDla(SASIEDZI_WOJ[k.woj ?? ""], k.poziom, 1.2);
  else if (k.poziom >= 4 && SASIEDZI_WOJ[k.woj ?? ""] && lk && r() < 0.4) zagr = zagraniczniDla(SASIEDZI_WOJ[k.woj ?? ""], Math.min(4.2, k.poziom), 1.5);
  for (const z of tasuj(zagr, r).slice(0, m && zagraniczne(m) ? 8 : 2)) out.push({ nazwa: z.n, typ: "zagraniczny", poziom: z.p, kraj: z.kraj });
  return out;
}

export function opisRywala(c: Kandydat, s: StanGry): string {
  if (c.typ === "zagraniczny") return `${c.kraj} — ${c.poziom <= 1.1 ? "czołówka ligi" : c.poziom <= 1.7 ? "ekstraklasa" : c.poziom <= 2.6 ? "zaplecze" : "niższa liga"}`;
  if (c.typ === "juniorzy") return "drużyna juniorów (Centralna Liga Juniorów) — dobra na pierwsze minuty";
  if (c.typ === "rezerwy") return `rezerwy · ${s.ligi[Math.floor(c.poziom) - 1]?.nazwa ?? ""}${c.km != null ? ` · ${c.km} km` : ""}`;
  return `${s.ligi[Math.floor(c.poziom) - 1]?.nazwa ?? ""}${c.km != null ? ` · ${c.km} km` : ""}`;
}

/** Wynik sparingu z siły (poziomy) — Poisson; w sparingach mniej goli przy rotacji składu, więcej przy różnicy klas. */
export function wynikSparingu(r: Rng, poziomA: number, poziomB: number, atutA = 0): [number, number] {
  const roz = (poziomB - poziomA) * 0.45 + atutA;
  return [poisson(Math.max(0.25, 1.45 * Math.exp(roz)), r), poisson(Math.max(0.2, 1.35 * Math.exp(-roz)), r)];
}

/** Powód odwołania sparingu przez pogodę w Polsce (null — gramy). Zimą: śnieg, mróz, zamarznięte boisko; latem burza. */
export function odwolaniePogoda(s: StanGry, miasto: string, woj: string | undefined, data: Date, sztuczna: boolean): string | null {
  try {
    const d = pogodaDnia(lokalizacja(miasto, woj), ziarnoPogody(s), nrDaty(data));
    if (d.rodzaj === "sniezyca" || (d.swiezySnieg >= 12 && !sztuczna)) return `śnieżyca ${wMiejscowosci(miasto)} — boisko nie do odśnieżenia`;
    if (d.pokrywa >= 18 && !sztuczna) return `${Math.round(d.pokrywa)} cm śniegu na boisku`;
    if (d.tMax <= -9) return `siarczysty mróz (${Math.round(d.tMax)}°C w dzień) — lekarze odradzają grę`;
    if (d.rodzaj === "marznacy") return "marznący deszcz — oblodzone boisko";
    if (d.rodzaj === "burza" && d.opad >= 18) return "burza z ulewą — boisko pod wodą";
    if (!sztuczna && d.mrozGleby <= -25) return "zamarznięta, twarda murawa — ryzyko urazów";
    return null;
  } catch { return null; }
}
/** Upał w dniu (°C maks.) — przerwy na schłodzenie, przeniesienie na wieczór. */
export function upal(s: StanGry, miasto: string, woj: string | undefined, data: Date): number | null {
  try { const d = pogodaDnia(lokalizacja(miasto, woj), ziarnoPogody(s), nrDaty(data)); return d.tMax >= 29 ? Math.round(d.tMax) : null; } catch { return null; }
}
export function temperatura(s: StanGry, miasto: string, woj: string | undefined, data: Date): { tMax: number; tMin: number; pokrywa: number; opad: number; rodzaj: string } | null {
  try { const d = pogodaDnia(lokalizacja(miasto, woj), ziarnoPogody(s), nrDaty(data)); return { tMax: d.tMax, tMin: d.tMin, pokrywa: d.pokrywa, opad: d.opad, rodzaj: d.rodzaj }; } catch { return null; }
}

/** Widownia sparingu (u siebie) i transmisja w klubowych mediach. */
export function widowniaSparingu(poziom: number, r: Rng, naObozie: boolean, zima: boolean): { widzowie: number; transmisja: boolean; opis: string } {
  const p = profil(poziom);
  if (naObozie) { const w = r() < 0.6 ? 0 : calk(r, 10, 120); return { widzowie: w, transmisja: r() < p.transmisja, opis: w ? `${w} widzów (głównie turyści i kibice na wyjeździe)` : "mecz bez publiczności, przy bocznym boisku" }; }
  const zakryte = poziom <= 2 && r() < 0.35;
  if (zakryte) return { widzowie: 0, transmisja: r() < p.transmisja * 0.7, opis: "przy zamkniętych drzwiach — trener testuje warianty taktyczne" };
  const w = Math.round((p.widzowie[0] + r() * (p.widzowie[1] - p.widzowie[0])) * (zima ? 0.5 : 1));
  return { widzowie: w, transmisja: r() < p.transmisja, opis: w ? `ok. ${w} widzów` : "kilkunastu kibiców przy płocie" };
}

/** Propozycje sparingów dla klubu gracza (część z inicjatywy rywali — do akceptacji). */
export function propozycjeSparingow(s: StanGry, k: Klub, rodzaj: Rodzaj, dzienOd: number, dniRazem: number, wolne: (dzien: number) => boolean, ziarno: string, miejsceObozu?: string, obozDni?: [number, number]): PropozycjaSparingu[] {
  const r = rng(ziarno, "propozycje", s.sezon, rodzaj, k.id, dzienOd);
  const pula = pulaRywali(s, k, rodzaj, r, { miejsceObozu });
  const out: PropozycjaSparingu[] = [];
  const dni = [] as number[]; for (let d = dzienOd; d < dniRazem - 1; d++) if (wolne(d)) dni.push(d);
  if (!dni.length) return out;
  const ile = Math.min(pula.length, k.poziom <= 3 ? 7 : 5);
  for (const c of tasuj(pula, r).slice(0, ile)) {
    const naObozie = c.typ === "zagraniczny" && !!obozDni;
    const kand = naObozie ? dni.filter((d) => d >= obozDni![0] && d < obozDni![1]) : dni.filter((d) => !obozDni || d < obozDni[0] || d >= obozDni[1]);
    if (naObozie && !kand.length) continue;
    const dzien = kand.length ? wez(kand, r) : wez(dni, r);
    const uSiebie = !naObozie && (c.typ === "juniorzy" || c.poziom > k.poziom ? r() < 0.7 : r() < 0.4);
    const miejsce = naObozie ? `boisko przy hotelu (${MIEJSCA.find((m) => m.id === miejsceObozu)?.miasto ?? "obóz"})` : uSiebie ? (rodzaj === "zima" && k.poziom >= 3 ? "u siebie, boisko ze sztuczną murawą" : "u siebie") : rodzaj === "zima" && c.poziom >= 3 ? "na wyjeździe, sztuczna murawa" : "na wyjeździe";
    const dwa = k.poziom <= 2 && naObozie && r() < 0.25;
    out.push({ id: `p:${s.sezon}:${rodzaj}:${c.nazwa}:${dzien}`, rywal: c.nazwa, rywalId: c.id, typ: c.typ, kraj: c.kraj, poziom: c.poziom, dzien,
      format: formatSparingu(k.poziom, r, { naObozie, wczesny: rodzaj === "zima" && dzien - dzienOd < 7, dwaSklady: dwa }), uSiebie, miejsce, od: r() < 0.45 ? "rywal" : "klub",
      opis: opisRywala(c, s), dwaSklady: dwa || undefined });
  }
  return out.sort((a, b) => a.dzien - b.dzien);
}
void KLUBY_ZAGR;
