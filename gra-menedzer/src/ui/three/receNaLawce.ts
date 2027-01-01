// 2.2.0 UBIÓR: ręce siedzącego rezerwowego. Klip „siedzi” trzymał dłonie w powietrzu wnętrzem do góry, a w „siedziRekeSkrzyz” grube rękawy kurtek przechodziły przez siebie i przez dłonie.
// Nadgarstek i palce trafiają w miejsca liczone z ud TEJ osoby. WZÓR: oficjalna galeria klubu (lechpoznan.pl, mecze z Cracovią, Wisłą Płock i Ferencvárosem, XII 2026: rezerwowi i trenerzy
// na ławce — dłonie na udach i kolanach, splecione między udami). MODEL: odległości i kąty.
import * as THREE from "three";
import type { Rig } from "./pilkarzModel";
import { obrocSwiat, type CelBioder } from "./receNaBiodrach";
import { gruboscUda } from "./receOdStroju";

export type ReceLawki = "uda" | "kolana" | "mieszane" | "splecione";
export const UKLADY_RAK: readonly ReceLawki[] = ["uda", "splecione", "kolana", "mieszane"];
/** Układ rąk na miejscu `i` ławki: sąsiedzi siedzą inaczej. Słaby telefon: dwa układy, bo każdy to osobne ułożenie kurtki. (Dłonie w kieszeniach wymagają modelowanej kieszeni — bez niej przedramię wyglądało na ucięte.) */
export function receRezerwowego(i: number, hasz: number, lekka = false): ReceLawki { const L = lekka ? UKLADY_RAK.slice(0, 2) : UKLADY_RAK; return L[(i + (hasz % L.length)) % L.length]; }
export interface CelLawki extends CelBioder { /** kierunek od małego do wskazującego palca */ palce: THREE.Vector3 }
/** Siedzący ma kolana szerzej niż w klipie (tam uda nachodziły na siebie, a brzegi nogawek się krzyżowały): każda noga odchylona w bok wokół pionu biodra. MODEL: 4–5° (szerzej stopy sąsiadów na ławce się stykały). */
export function rozstawKolan(r: Rig, uklad: ReceLawki, w: number): void {
  if (!r.g) return; const os = new THREE.Vector3(0, 1, 0).transformDirection(r.g.matrixWorld), kat = (uklad === "splecione" || uklad === "kolana" ? 0.085 : 0.065) * w; for (const [st, zn] of [["l", 1], ["r", -1]] as const) { const u = r.kosci["thigh_" + st]; if (u) obrocSwiat(u, os, zn * kat); }
}
/** Ile wyżej leżą dłonie, gdy na udach są ocieplane spodnie rezerwowego (odziez3d — osobna bryła nad strojem). */
export const wyzejNaUdach = (korzen: THREE.Object3D): number => (korzen.getObjectByName("odziez-spodnie") ? 0.03 : 0);
const wPlaszczu = (r: Rig) => !!r.korzen.getObjectByName("odziez-garnitur")?.userData.plaszcz;
const _i = new THREE.Matrix4();
/** Kierunki kości ręki `st` w układzie postaci; null — brak kości. */
export function celLawki(r: Rig, st: "l" | "r", uklad: ReceLawki): CelLawki | null {
  const k = r.kosci, A = k["upperarm_" + st], B = k["lowerarm_" + st], C = k["hand_" + st], T = k["thigh_" + st], K = k["calf_" + st], M = k.pelvis; if (!A || !B || !C || !T || !K || !M || !r.g) return null;
  _i.copy(r.g.matrixWorld).invert(); const p = (b: THREE.Object3D) => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(_i), a = p(A), b = p(B), c = p(C), t = p(T), kol = p(K), zn = st === "l" ? 1 : -1;
  const sk = new THREE.Vector3().setFromMatrixScale(r.korzen.matrixWorld).x / Math.max(1e-6, new THREE.Vector3().setFromMatrixScale(r.g.matrixWorld).x), os = kol.clone().sub(t), dl = os.length() || 1; os.divideScalar(dl); const n = new THREE.Vector3(0, 1, 0).addScaledVector(os, -os.y).normalize();
  const u = uklad === "mieszane" ? (st === "l" ? "uda" : "kolana") : uklad, /** 2.4.0: nadgarstek `nad` metrów nad materiałem na udzie TEJ osoby (tęgim palce wpadały w udo, szczupłym dłonie wisiały); bez siatek stroju stała wysokość `h` */ naUdzie = (f: number, h: number, bok: number, nad = 0.026) => t.clone().addScaledVector(os, dl * f).addScaledVector(n, (gruboscUda(r, st, f) ?? (h - nad) * sk) + (nad + (r.receLawkiWyzej ?? 0)) * sk).add(new THREE.Vector3(zn * bok * sk, 0, 0));
  let cel: THREE.Vector3, palce: THREE.Vector3, dlon: THREE.Vector3, lok = new THREE.Vector3(zn * 0.75, -0.25, -0.6);
  if (u === "uda") { lok = new THREE.Vector3(zn * 0.75, -0.45, -0.35); cel = naUdzie(0.6, 0.14, 0.012); dlon = os.clone().addScaledVector(n, -0.2).add(new THREE.Vector3(-zn * 0.42, 0, 0)).normalize(); palce = new THREE.Vector3(-zn, 0, -0.42); }
  else if (u === "kolana") { cel = naUdzie(wPlaszczu(r) ? 0.62 : 0.74 /* w płaszczu dłoń nie sięga brzegu poły */, 0.128, 0.01); dlon = os.clone().addScaledVector(n, -0.42).add(new THREE.Vector3(-zn * 0.16, 0, 0)).normalize(); palce = new THREE.Vector3(-zn, 0, -0.16); lok = new THREE.Vector3(zn * 0.8, -0.35, -0.3); }
  else { lok = new THREE.Vector3(zn, -0.45, -0.1); cel = naUdzie(0.7, 0.15, 0, 0.036); cel.x = p(M).x + zn * 0.085 * sk; /* tak daleko w przód, żeby całe przedramię szło przed kurtką, a nie przez brzuch */ /* od miednicy: środek postaci bywa z poprzedniej klatki */ cel.y += (st === "r" ? 0.034 : 0) * sk; cel.z += (st === "r" ? -0.012 : 0.012) * sk; dlon = new THREE.Vector3(-zn * 0.8, -0.04, 0.5).normalize(); palce = new THREE.Vector3(-zn * 0.5, 0.12, -0.8); /* dłoń na dłoni, obie wnętrzem w dół: jedna 3,4 cm nad drugą, palce się nie przenikają */ }
  const l1 = a.distanceTo(b), l2 = b.distanceTo(c), d = cel.sub(a), L = Math.min(d.length(), (l1 + l2) * 0.995); d.normalize(); const cos = Math.min(1, Math.max(-1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L))); lok.addScaledVector(d, -lok.dot(d)).normalize();
  const ramie = d.clone().multiplyScalar(cos).addScaledVector(lok, Math.sqrt(1 - cos * cos)), przed = d.multiplyScalar(L).addScaledVector(ramie, -l1).normalize(); return { ramie, przed, dlon, palce };
}
