// Dekoder prawdziwego otoczenia stadionu z OpenStreetMap (dane otwarte ODbL, © autorzy OpenStreetMap).
// Dane: src/data/otoczenieOsm.ts — base64 zwięzłego formatu binarnego (varint/zigzag, delty, kwantyzacja; opis w skrypcie
// koduj.py). Dekodujemy LENIWIE tylko klub, którego stadion budujemy (pamięć: ostatnie 2 kluby).
// Układ współrzędnych = układ gry: środek boiska w (0,0), x wzdłuż boiska, z poprzecznie (z>0 = strona trybuny głównej S).
import { OTOCZENIE_OBIEKTOW } from "../../data/obiektyDomowe";
import { OTOCZENIE_OSM_DANE } from "../../engine/daneLeniwe"; // 12,3 MB poza paczką startową — wczytywane z danymi gry (wczytajDaneGry)
import { NOWE_KLUBY } from "../../engine/daneLeniwe"; // punkt 35: dane nowych klubów poza paczką startową
import { otoczenieZagraniczne } from "./otoczenieZagraniczne";

export type P2 = [number, number];
/** typ budynku: 0 dom, 1 blok, 2 kościół, 3 hala/przemysł/handel, 4 garaż/gospodarczy, 5 publiczny, 6 rolniczy, 7 kamienica/usługi, 8 remiza, 9 trybuna */
export interface BudynekOsm { typ: number; h: number; p: P2[] }
export interface DrzewoOsm { x: number; z: number; rodzaj: 0 | 1 | 2 }
export interface WielokatOsm { k: number; p: P2[] }
export interface LiniaOsm { k: number; p: P2[] }
/** boisko obok: k 0 trawiaste piłkarskie, 1 sztuczna trawa (orlik), 2 koszykówka, 3 tenis, 4 siatkówka, 5 inne, 6 bieżnia */
export interface BoiskoOsm { k: number; x: number; z: number; dl: number; sz: number; kat: number }
/** POI: 0 wieża ciśnień, 1 komin, 2 maszt/wieża, 3 wiatrak, 4 kapliczka/krzyż, 5 ławka, 6 kosz, 7 stojak rowerowy, 8 latarnia, 9 przystanek, 10 plac zabaw */
export interface PoiOsm { k: number; x: number; z: number }
export interface OtoczenieOsm {
  /** kierunek północy (jednostkowy wektor x,z) w układzie boiska */
  polnoc: P2;
  budynki: BudynekOsm[]; drzewa: DrzewoOsm[]; lasy: WielokatOsm[]; uzytki: WielokatOsm[]; drogi: LiniaOsm[]; tory: LiniaOsm[];
  parkingi: WielokatOsm[]; boiska: BoiskoOsm[]; ogrodzenia: LiniaOsm[]; wody: WielokatOsm[]; cieki: LiniaOsm[]; poi: PoiOsm[];
}

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
let _odw: Int16Array | null = null;
function zBase64(s: string): Uint8Array {
  if (!_odw) { _odw = new Int16Array(128).fill(-1); for (let i = 0; i < 64; i++) _odw[B64.charCodeAt(i)] = i; }
  const n = s.length, pad = s.endsWith("==") ? 2 : s.endsWith("=") ? 1 : 0, out = new Uint8Array((n * 3) / 4 - pad);
  let o = 0;
  for (let i = 0; i < n; i += 4) {
    const v = (_odw[s.charCodeAt(i)] << 18) | (_odw[s.charCodeAt(i + 1)] << 12) | ((_odw[s.charCodeAt(i + 2)] & 63) << 6) | (_odw[s.charCodeAt(i + 3)] & 63);
    if (o < out.length) out[o++] = (v >> 16) & 255; if (o < out.length) out[o++] = (v >> 8) & 255; if (o < out.length) out[o++] = v & 255;
  }
  return out;
}

/** Dekoduje dane jednego klubu (albo null, gdy brak / uszkodzone). */
export function dekodujOtoczenie(s: string): OtoczenieOsm | null {
  const b = zBase64(s); let i = 0;
  const u = (): number => { let v = 0, sh = 0, c: number; do { c = b[i++]; v += (c & 0x7f) * 2 ** sh; sh += 7; } while (c & 0x80 && i < b.length); return v; };
  const zz = (v: number) => (v % 2 ? -(v + 1) / 2 : v / 2);
  const sv = () => zz(u());
  const by = () => b[i++];
  const wersja = by(); if (wersja < 1 || wersja > 3) return null;
  const kat = wersja >= 2 ? (by() / 256) * Math.PI * 2 : 0;
  // wersja 3: przesunięcie do dokładnego środka boiska (scripts/stadiony/srodki_boisk.py)
  const dx = wersja >= 3 ? (by() - 128) / 2 : 0, dz = wersja >= 3 ? (by() - 128) / 2 : 0;
  const pkt = (q: number, last: number[]): P2[] => {
    const n = u(), p: P2[] = [];
    for (let k = 0; k < n; k++) { last[0] += sv(); last[1] += sv(); p.push([last[0] * q + dx, last[1] * q + dz]); }
    return p;
  };
  const budynki: BudynekOsm[] = [];
  { const n = u(), last = [0, 0]; for (let k = 0; k < n; k++) { const typ = by(), h = by() / 2; budynki.push({ typ, h, p: pkt(0.5, last) }); } }
  const drzewa: DrzewoOsm[] = [];
  { const n = u(); let x = 0, z = 0; for (let k = 0; k < n; k++) { const a = u(), rodzaj = (a % 4) as 0 | 1 | 2; x += zz(Math.floor(a / 4)); z += sv(); drzewa.push({ x: x + dx, z: z + dz, rodzaj }); } }
  const wiel = (q: number, zKlasa: boolean): WielokatOsm[] => { const n = u(), last = [0, 0], w: WielokatOsm[] = []; for (let k = 0; k < n; k++) { const kk = zKlasa ? by() : 0; w.push({ k: kk, p: pkt(q, last) }); } return w; };
  const lasy = wiel(2, true), uzytki = wiel(2, true);
  const drogi = wiel(1, true), tory = wiel(1, false), parkingi = wiel(1, false);
  const boiska: BoiskoOsm[] = [];
  { const n = u(); for (let k = 0; k < n; k++) { const kk = by(), x = sv() / 2 + dx, z = sv() / 2 + dz, dl = u() / 2, sz = u() / 2, kat = (by() / 256) * Math.PI; boiska.push({ k: kk, x, z, dl, sz, kat }); } }
  const ogrodzenia = wiel(1, true), wody = wiel(2, false), cieki = wiel(2, true);
  const poi: PoiOsm[] = [];
  { const n = u(); for (let k = 0; k < n; k++) { const kk = by(), x = sv() + dx, z = sv() + dz; poi.push({ k: kk, x, z }); } }
  if (i > b.length) return null;
  // północ w układzie gry: x = sin(kąt), z = −cos(kąt) (x wzdłuż osi boiska, z = −v)
  return { polnoc: [Math.sin(kat), -Math.cos(kat)], budynki, drzewa, lasy, uzytki, drogi, tory, parkingi, boiska, ogrodzenia, wody, cieki, poi };
}

const _cache = new Map<string, OtoczenieOsm | null>();
/** Prawdziwe otoczenie klubu z OSM (leniwie, z małą pamięcią podręczną) albo null. */
export function otoczenieKlubu(nazwa: string): OtoczenieOsm | null {
  if (_cache.has(nazwa)) return _cache.get(nazwa)!;
  // rezerwy („Hutnik II Kraków”, „Cracovia II”) bez własnych danych grają zwykle na obiekcie klubu macierzystego
  // rywale z pucharów / reprezentacje zagraniczne: otoczenieZagraniczne.ts (wczytane przed sceną; brak → nie zapamiętujemy)
  let OTOCZENIE_OSM: Record<string, string> = {}; // przed wczytaniem w przeglądarce: brak (bez zapamiętania); w node — synchronicznie
  try { OTOCZENIE_OSM = OTOCZENIE_OSM_DANE.dane().OTOCZENIE_OSM; } catch { /* jeszcze niewczytane (wczytajDaneGry) */ }
  const s = OTOCZENIE_OBIEKTOW[nazwa] ?? OTOCZENIE_OSM[nazwa] ?? OTOCZENIE_OSM[nazwa.replace(/\s+(II|III)(?=\s|$)/, "")] ?? (NOWE_KLUBY.wczytane() ? NOWE_KLUBY.dane().OTOCZENIE_NOWYCH[nazwa] : undefined) ?? otoczenieZagraniczne(nazwa);
  let d: OtoczenieOsm | null = null;
  if (s) { try { d = dekodujOtoczenie(s); } catch { d = null; } }
  if (!s) return null;
  if (_cache.size >= 2) _cache.delete(_cache.keys().next().value as string);
  _cache.set(nazwa, d);
  return d;
}
