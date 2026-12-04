// Zwiedzanie stadionu: gotowe ujęcia kamery liczone z prawdziwej geometrii zbudowanego stadionu (obrysy trybun,
// tablica wyników, ławki, budynek klubowy / kontenery szatni) — każdy stadion ma swoje, a nie stałe współrzędne.
// Trybuna główna to S (z > 0, tam stoją ławki i strefa techniczna), młyn gospodarzy — trybuna za bramką W (x < 0).
import * as THREE from "three";
import { DL, SZ } from "../trybuny3d";
import type { Stadion3D } from "../stadion3d";
import type { Ujecie } from "./kamera";

export interface UjecieNazwane extends Ujecie { klucz: string; nazwa: string; opis: string }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Ramka obiektu w świecie (lub null). */
function ramka(o: THREE.Object3D | undefined | null): THREE.Box3 | null {
  if (!o) return null; o.updateWorldMatrix(true, true);
  const b = new THREE.Box3().setFromObject(o); return b.isEmpty() ? null : b;
}

export function ujeciaStadionu(stad: Stadion3D, rozmiar: number): UjecieNazwane[] {
  const g = stad.grupa; g.updateMatrixWorld(true);
  const obr = (k: string) => stad.obrysy?.find((o) => o.klucz === k);
  const u: UjecieNazwane[] = [];
  // 1. z lotu ptaka — prawie pionowo, trybuna główna na dole obrazu
  u.push({ klucz: "ptak", nazwa: "Z lotu ptaka", opis: "Cały obiekt z góry", cel: V(0, 0, 0), poz: V(0, rozmiar * 1.25, rozmiar * 0.3) });
  // 2. trybuna główna — środek trybuny S, ok. połowy wysokości (oczy siedzącego kibica)
  const S = obr("S");
  if (S) u.push({ klucz: "glowna", nazwa: "Trybuna główna", opis: "Miejsce na środku trybuny głównej", poz: V(0, THREE.MathUtils.lerp(S.min.y, S.max.y, 0.45) + 1.25, THREE.MathUtils.lerp(S.min.z, S.max.z, 0.45)), cel: V(0, 0, -3) });
  else u.push({ klucz: "glowna", nazwa: "Trybuna główna", opis: "Widok z boku boiska", poz: V(0, 7, SZ / 2 + 16), cel: V(0, 0, -3) });
  // 3. zza bramki — za siatką bramki zachodniej, na wysokości poprzeczki
  u.push({ klucz: "bramka", nazwa: "Zza bramki", opis: "Za siatką, na wysokości poprzeczki", poz: V(-(DL / 2 + 4.6), 2.3, 1.6), cel: V(DL / 2 - 30, 0.6, 0) });
  // 4. z ławki rezerwowych (gospodarze: ławka po lewej od linii środkowej, strona trybuny głównej)
  u.push({ klucz: "lawka", nazwa: "Ławka rezerwowych", opis: "Oczami trenera ze strefy technicznej", poz: V(-9, 1.22, SZ / 2 + 1.7), cel: V(2, 0.5, 4) });
  // 5. z poziomu murawy — kilkadziesiąt cm nad trawą przy kole środkowym: źdźbła, linie, pasy koszenia
  u.push({ klucz: "murawa", nazwa: "Poziom murawy", opis: "Trawa, linie i wzór koszenia z bliska", poz: V(-13, 0.32, 7.5), cel: V(4, 0.02, 1.5) });
  // 6. sektor kibiców — młyn za bramką gospodarzy (trybuna W), w przeciwnym razie narożnik / trybuna naprzeciw
  const W = obr("W") ?? obr("N") ?? stad.obrysy?.[0];
  if (W) {
    const zaBramka = W.klucz === "W", y = THREE.MathUtils.lerp(W.min.y, W.max.y, 0.5) + 1.3;
    u.push({ klucz: "kibice", nazwa: "Sektor kibiców", opis: zaBramka ? "Młyn za bramką gospodarzy" : "Z trybuny naprzeciw głównej",
      poz: zaBramka ? V(THREE.MathUtils.lerp(W.max.x, W.min.x, 0.5), y, 0) : V(W.srX * 0.5, y, THREE.MathUtils.lerp(W.max.z, W.min.z, 0.5)), cel: zaBramka ? V(8, 0, 0) : V(0, 0, 8) });
  } else u.push({ klucz: "kibice", nazwa: "Miejsca dla kibiców", opis: "Ławeczki przy linii", poz: V(-6, 1.2, SZ / 2 + 6.4), cel: V(6, 0.3, 0) });
  // 7. tablica wyników (model LED / ręczna / zawieszona pod dachem)
  let tab = ramka(g.getObjectByName("tablica_led") ?? g.getObjectByName("tablica_reczna") ?? g.getObjectByName("tablica"));
  if (!tab) { // ekran zawieszony pod dachem (detale stadionu: płaszczyzna 11×5 m)
    const det = g.getObjectByName("detale-stadionu");
    det?.children.forEach((c) => { const p = (c as THREE.Mesh).geometry as THREE.PlaneGeometry | undefined; if (!tab && p?.parameters?.width === 11 && p.parameters.height === 5) tab = ramka(c); });
  }
  if (tab) {
    const c = tab.getCenter(new THREE.Vector3()), s = tab.getSize(new THREE.Vector3()), w = Math.max(s.y, s.z, 2);
    const kier = V(-c.x, 0, -c.z).normalize(); if (!Number.isFinite(kier.x)) kier.set(1, 0, 0); // tablica patrzy na boisko
    u.push({ klucz: "tablica", nazwa: "Tablica wyników", opis: "Z bliska", cel: c.clone(), poz: c.clone().addScaledVector(kier, w < 6 ? 5.5 : Math.max(8, w * 1.55)).setY(Math.max(1.7, c.y - w * 0.15)) });
  }
  // 8. budynek klubowy / kontenery szatni / tunel pod trybuną główną
  const bk = g.userData.budynekKlubowy as { x: number; z: number; w: number; d: number; h: number } | undefined;
  const kont = ramka(g.getObjectByName("kontener"));
  if (bk) u.push({ klucz: "szatnie", nazwa: "Budynek klubowy", opis: "Szatnie i zaplecze", cel: V(bk.x, bk.h * 0.45, bk.z), poz: V(bk.x + bk.w * 0.35, 1.9, bk.z - bk.d / 2 - Math.max(9, bk.w * 0.9)) });
  else if (kont) { const c = kont.getCenter(new THREE.Vector3()); const k = V(-c.x, 0, -c.z).normalize(); u.push({ klucz: "szatnie", nazwa: "Szatnie", opis: "Kontenery szatni", cel: c, poz: c.clone().addScaledVector(k, 10).setY(2.2) }); }
  else { const zT = S ? S.min.z - 0.9 : SZ / 2 + 6; // wyjście z tunelu pod trybuną główną — oczami zawodnika wychodzącego na boisko
    u.push({ klucz: "szatnie", nazwa: "Wyjście z szatni", opis: "Oczami zawodnika wychodzącego z tunelu", cel: V(0, 1.4, 0), poz: V(0, 1.75, zT) }); }
  return u;
}

/** Start spaceru: przy linii bocznej, między ławkami, przodem do boiska. */
export const startSpaceru = () => ({ stopy: V(0, 0, SZ / 2 + 1.2), patrz: V(0, 0, 0) });
