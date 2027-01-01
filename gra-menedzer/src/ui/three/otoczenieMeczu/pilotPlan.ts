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
  const str = hs(o.ziarno, 7) < 0.5 ? 1 : -1, H = 62, po = 0.68, sz = Math.sign(o.cel.z) || 1, wej = new THREE.Vector3(o.cel.x - str * 34, 13, o.cel.z - sz * 1.5), R = 24; // krąg kończy się w punkcie wejścia na prostą, stycznie do niej
  if (u < po) { const q = u / po, a = (1 - q) * (o.rodzaj === "pokaz" ? 7.2 : 3.4) * str; w.set(wej.x + Math.sin(-a * 1) * R * str * str, H + (wej.y - H) * (q * (o.rodzaj === "pokaz" ? 1 : 0.8) + (o.rodzaj === "pokaz" ? 0 : 0.2) * q * q), wej.z - sz * (1 - Math.cos(a)) * R); return w; }
  const q = (u - po) / (1 - po), h = (1 - q) * (1 - q); w.set(wej.x + (o.cel.x - wej.x) * (1 - Math.pow(1 - q, 1.35)), wej.y * (q < 0.86 ? 1 - q / 0.86 * 0.93 : 0.07 * (1 - (q - 0.86) / 0.14)), wej.z + (o.cel.z - wej.z) * (1 - h)); return w; }

