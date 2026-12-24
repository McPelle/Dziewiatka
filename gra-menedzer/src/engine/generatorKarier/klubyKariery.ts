// Wcześniejsze kluby seniorskie z REGIONU zawodnika: prawdziwe kluby ze świata gry (s.kluby) z odpowiedniego szczebla,
// w pierwszej kolejności blisko miejscowości rodzinnej (z.bio.m), inaczej blisko obecnego klubu.
// Celowo bez importu regiony/sciezki (swiat.ts importuje ten moduł — unikamy cyklu swiat → sciezki → swiat).
// Działa dla każdego województwa automatycznie: źródłem są kluby w stanie gry + współrzędne miejscowości.
import { wspolrzedneMiasta } from "../../data/miasta";
import { MIEJSCOWOSCI } from "../../data/nazwy";
import { haszDna, losDna } from "../dna";
import type { Klub, StanGry, Zawodnik } from "../types";
import { podpisKlubow } from "../podpisKlubow";

interface KK { nazwa: string; poziom: number; lat: number; lon: number }
const PAMIEC = new WeakMap<object, { n: string; lista: KK[]; nazwy: Set<string>; maxP: number; poziomy: Set<number> }>();

function lista(s: StanGry) {
  const kl = s.kluby ?? {};
  const n = podpisKlubow(kl); // sesja 2: podpis (nazwy, szczeble) zamiast liczby klubów — po awansach i zmianach nazw lista od nowa
  const c = PAMIEC.get(kl);
  if (c && c.n === n) return c;
  const out: KK[] = []; const nazwy = new Set<string>();
  for (const k of Object.values(kl)) {
    if (!k) continue;
    nazwy.add(k.nazwa);
    if (k.rezerwaDla || k.pozaLiga || k.wlasny || /\s(II|III|IV)(\s|$)/.test(k.nazwa)) continue;
    const w = wspolrzedneMiasta(k.miasto, k.woj);
    if (w) out.push({ nazwa: k.nazwa, poziom: k.poziom, lat: w[0], lon: w[1] });
  }
  const v = { n, lista: out, nazwy, maxP: Math.max(...out.map((x) => x.poziom)), poziomy: new Set(out.map((x) => x.poziom)) };
  PAMIEC.set(kl, v);
  return v;
}
const KM_NA_STOPIEN = 6371 * Math.PI / 180;
function km(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371, rad = Math.PI / 180, dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
function klubZawodnika(s: StanGry, z: Zawodnik, aktualny: string): Klub | undefined {
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  if (k && k.nazwa === aktualny) return k;
  return Object.values(s.kluby).find((x) => x?.nazwa === aktualny) ?? k;
}
const punkt = (m: string | undefined, woj?: string) => { if (!m) return undefined; const w = wspolrzedneMiasta(m, woj); return w ? { lat: w[0], lon: w[1] } : undefined; };

/**
 * Klub dla `i`-tego (od najstarszego) z `ile` wcześniejszych etapów kariery. Młodzi szli w górę z niższych lig,
 * weterani częściej schodzą z wyższych. Zwraca undefined, gdy w okolicy nie ma pasującego klubu (wtedy stara logika).
 */
export function klubDoKariery(s: StanGry, z: Zawodnik, aktualny: string, uzyte: Set<string>, i: number, ile: number, r: () => number = Math.random): string | undefined {
  const { lista: kl, maxP, poziomy } = lista(s);
  if (!kl.length) return undefined;
  const k = klubZawodnika(s, z, aktualny);
  const P = k?.poziom ?? 7;
  const f = (i + 1) / Math.max(1, ile);
  let t: number;
  if (z.wiek <= 24) t = P + Math.round((1 - f) * (r() * 2.4));
  else if (z.wiek >= 30) t = P - (r() < 0.35 ? 1 : 0) + (r() < 0.2 ? 1 : 0);
  else t = P + [-1, 0, 0, 1, 1][Math.floor(r() * 5)];
  t = Math.max(1, Math.min(maxP, t));
  if (!poziomy.has(t)) return undefined; // szczebel jeszcze nie istnieje (świat w budowie) — uzupełni zapewnijBiografie
  const dom = punkt(z.bio?.m, z.bio?.wj);
  const pk = k ? punkt(k.miasto, k.woj) : undefined;
  const srodek = (i === 0 ? dom ?? pk : r() < 0.5 ? dom ?? pk : pk ?? dom);
  for (const mn of [1, 2.5, 6]) {
    const R = (t >= 7 ? 30 : t >= 5 ? 60 : t >= 4 ? 120 : 9999) * mn;
    const kand: [string, number][] = [];
    // odległość po kole wielkim ≥ różnica szerokości × promień Ziemi — kluby na pewno dalej niż R pomijamy bez liczenia km
    // (z zapasem na zaokrąglenia; dla pozostałych km liczone jak dotąd — te same kandydatki i wagi)
    const maxDLat = (R * 1.000001 + 1e-6) / KM_NA_STOPIEN;
    for (const x of kl) {
      if (Math.abs(x.poziom - t) > 1 || x.nazwa === aktualny || uzyte.has(x.nazwa)) continue;
      if (srodek && Math.abs(x.lat - srodek.lat) > maxDLat) continue;
      const d = srodek ? km(srodek, x) : 50;
      if (d > R) continue;
      kand.push([x.nazwa, (x.poziom === t ? 1 : x.poziom > t ? 0.5 : 0.15) / (1 + d / Math.min(R / 2, 150))]); // wyżej — rzadziej (skok w dół kariery to wyjątek)
    }
    if (!kand.length) continue;
    let suma = 0; for (const [, w] of kand) suma += w;
    let v = r() * suma;
    for (const [n, w] of kand) { v -= w; if (v <= 0) return n; }
    return kand[kand.length - 1][0];
  }
  return undefined;
}

const RDZEN = new Set(["Orzeł", "Sokół", "Victoria", "Pogoń", "Start", "Unia", "Naprzód", "Polonia", "Piast", "Wisła"]);
const MIEJSC = new Set<string>(MIEJSCOWOSCI as readonly string[]);
/** Nazwa wygenerowana starym sposobem („Piast Pcim”) i nieistniejąca w świecie gry. */
export function fikcyjnyKlub(s: StanGry, nazwa: string): boolean {
  const i = nazwa.indexOf(" ");
  if (i < 0) return false;
  return RDZEN.has(nazwa.slice(0, i)) && MIEJSC.has(nazwa.slice(i + 1)) && !lista(s).nazwy.has(nazwa);
}

/**
 * Migracja starych zapisów: w karierach wygenerowanych zawodników podmienia fikcyjne kluby SPOZA regionu
 * (miejscowość daleko od klubu/domu albo nieznana) na prawdziwe kluby z regionu. Nie rusza prawdziwych zawodników,
 * bieżącego etapu ani wpisów z gry (te mają nazwy prawdziwych klubów). Deterministyczne z DNA. Zwraca liczbę zmian.
 */
export function uregulujKarieryFikcyjne(s: StanGry, tylko?: Set<string>): number {
  let n = 0;
  for (const z of Object.values(s.zawodnicy ?? {})) {
    if (!z || z.realny || !z.kariera?.length || (tylko && !tylko.has(z.id))) continue;
    const ak = z.kariera.find((w) => w.do === null)?.klub ?? (z.klubId ? s.kluby[z.klubId]?.nazwa : undefined);
    const k = ak ? klubZawodnika(s, z, ak) : undefined;
    const pk = k ? punkt(k.miasto, k.woj) : undefined;
    const dom = punkt(z.bio?.m, z.bio?.wj) ?? pk;
    const R = (k?.poziom ?? 7) <= 3 ? Infinity : 90;
    const przeszle = z.kariera.filter((w) => w.do !== null);
    const uzyte = new Set(z.kariera.map((w) => w.klub));
    przeszle.forEach((w, i) => {
      if (!fikcyjnyKlub(s, w.klub)) return;
      const m = punkt(w.klub.slice(w.klub.indexOf(" ") + 1));
      if (!tylko && m && dom && km(m, dom) <= R) return; // stary zapis: fikcyjny, ale z regionu — zostaje
      const nowy = klubDoKariery(s, z, ak ?? "", uzyte, i, przeszle.length + 1, losDna(haszDna(`kariera|${z.dna ?? z.id}|${i}`)));
      if (!nowy) return;
      uzyte.add(nowy); w.klub = nowy; n++;
    });
  }
  return n;
}
