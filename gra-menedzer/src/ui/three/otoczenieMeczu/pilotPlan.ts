// SW5: kiedy pojawia się pilot i jakim torem leci — czysty rachunek (bez postaci i ubrań), używany w pilot3d.ts i w teście scripts/kibice/pilot.ts.
import * as THREE from "three";
export const hs = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }; export const gl = (a: number, b: number, x: number) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
export type RodzajPilota = "pokaz" | "przypadek";
/** Czy na tym meczu coś spadnie z nieba: z ziarna meczu, rzadko. Pokaz: duży mecz, sucho; przypadek: częściej na otwartych, małych stadionach. Minuta 0 = przed pierwszym gwizdkiem. */
export function planPilota(ziarno: number, o: { poziom: number; widzowie: number; opad: boolean; noc: boolean }): { rodzaj: RodzajPilota; min: number } | null {
  if (o.opad) return null; const n = Math.floor(hs(ziarno % 1000003, 3) * 1e6); if (!o.noc && o.widzowie >= 3000 && o.poziom <= 4 && n % 160 === 11) return { rodzaj: "pokaz", min: 0 };
  if (!o.noc && n % (o.poziom >= 4 ? 700 : 2600) === 5) return { rodzaj: "przypadek", min: 12 + (n % 66) }; return null; }
/** Tor: krąg nad boiskiem coraz niżej, podejście wzdłuż linii bocznej, wyhamowanie tuż nad ziemią. u 0…1; kończy się w `cel`. */
export function torPilota(u: number, o: { cel: THREE.Vector3; rodzaj: RodzajPilota; ziarno: number }, w = new THREE.Vector3()): THREE.Vector3 {
  const str = Math.abs(o.cel.x) > 16 ? Math.sign(o.cel.x) /* podejście od środka boiska, nie znad trybuny */ : hs(o.ziarno, 7) < 0.5 ? 1 : -1, H = 62, po = 0.68, sz = Math.sign(o.cel.z) || 1, wej = new THREE.Vector3(o.cel.x - str * 34, 13, o.cel.z - sz * 1.5), R = 24; // krąg kończy się w punkcie wejścia na prostą, stycznie do niej
  if (u < po) { const q = u / po, a = (1 - q) * (o.rodzaj === "pokaz" ? 7.2 : 3.4) * str; w.set(wej.x + Math.sin(-a * 1) * R * str * str, H + (wej.y - H) * (q * (o.rodzaj === "pokaz" ? 1 : 0.8) + (o.rodzaj === "pokaz" ? 0 : 0.2) * q * q), wej.z - sz * (1 - Math.cos(a)) * R); return w; }
  const q = (u - po) / (1 - po), h = (1 - q) * (1 - q); w.set(wej.x + (o.cel.x - wej.x) * (1 - Math.pow(1 - q, 1.35)), wej.y * (q < 0.86 ? 1 - q / 0.86 * 0.93 : 0.07 * (1 - (q - 0.86) / 0.14)), wej.z + (o.cel.z - wej.z) * (1 - h)); return w; }


export type CzescStadionu = "pas" | "murawa" | "zaBramka" | "pasLawek";
/** Miejsce lądowania: środek, promień i droga zejścia. Murawa i pas od strony ławek — tylko gdy gra może zostać przerwana (sygnał silnika, ten sam co raca na murawie); bez przerwy zawsze pas bez ławek. */
export function miejsceLadowania(ziarno: number, o: { DL: number; SZ: number; przerwa: boolean; czesc?: CzescStadionu }): { czesc: CzescStadionu; cel: THREE.Vector3; promien: number; wyjscie: THREE.Vector3 } {
  const a = hs(ziarno, 21), b = hs(ziarno, 22), q = hs(ziarno, 23), czesc: CzescStadionu = o.czesc ?? (!o.przerwa ? "pas" : q < 0.6 ? "murawa" : q < 0.75 ? "zaBramka" : q < 0.87 ? "pasLawek" : "pas"), L = o.DL / 2, S = o.SZ / 2, sx = a < 0.5 ? -1 : 1;
  const cel = czesc === "murawa" ? new THREE.Vector3((a - 0.5) * (o.DL - 30), 0, (b - 0.5) * (o.SZ - 22)) : czesc === "zaBramka" ? new THREE.Vector3(sx * (L + 2.2), 0, (b < 0.5 ? -1 : 1) * (12 + 14 * Math.abs(b - 0.5))) : new THREE.Vector3((ziarno % 21) - 10, 0, (czesc === "pasLawek" ? 1 : -1) * (S + (czesc === "pasLawek" ? 1.3 : 2.4)));
  return { czesc, cel, promien: 6, wyjscie: new THREE.Vector3((cel.x < 0 ? -1 : 1) * (L + 1.5), 0, -(S + 2.6)) }; }
