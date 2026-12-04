// Ławka rezerwowych w meczu 3D: siedziska pod siedzącymi rezerwowymi i sztabem medycznym.
// Wiata z Blendera (stadion3d → obiekt("lawka")) miała krzesełka obrócone oparciami do boiska i w innym rozstawie niż siedzący —
// oparcia zasłaniały rezerwowych w kadrze TV. Tu: krzesełka wiaty są chowane, a w ich miejsce stają fotele z generatora ubioru
// (generatorUbioru.wyposazenieLawki → ubiorSztabu3d.lawka3d: kubełkowe/podgrzewane w Ekstraklasie i UEFA, koce w mrozie,
// skrzynka bidonów) — „tylko wyposażenie”: bez drugiej wiaty, w rozstawie siedzących, oparciami za plecami.
// Wydajność: wszystkie elementy scalone w jedną siatkę na materiał (kilka wywołań rysowania zamiast ~40).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Klub, StanGry } from "../../../engine/types";
import { regulaminLawki, rozgrywkiLawki, wyposazenieLawki, type WyposazenieLawki } from "../../../engine/generatorUbioru";
import { szczebelPoziomu } from "../../../engine/obsadaSedziowska";
import { warunkiUbioru } from "../../ubior3d";
import { lawka3d } from "../../ubiorSztabu3d";
import { barwyKlubu } from "../../barwy";

/** Ukrywa krzesełka wiaty z Blendera (materiał „krzeslo”). Zwraca true, gdy na stadionie jest taka wiata. */
export function schowajKrzeslaWiaty(grupa: THREE.Object3D): boolean {
  let jest = false;
  grupa.traverse((o) => { const m = o as THREE.Mesh; const mat = m.material as THREE.Material | undefined; if (m.isMesh && mat && !Array.isArray(mat) && mat.name === "krzeslo") { m.visible = false; jest = true; } });
  return jest;
}

/** Wyposażenie ławki drużyny na ten mecz (regulamin rozgrywek + pogoda). */
export function wyposazenieLawkiMeczu(s: StanGry, klub: Klub, o: { temp?: number; uefa?: boolean; reprezentacja?: boolean }): WyposazenieLawki {
  const reg = regulaminLawki(rozgrywkiLawki(String(szczebelPoziomu(s, klub.poziom)), { uefa: o.uefa, reprezentacja: o.reprezentacja }));
  const w = warunkiUbioru(o.temp != null ? { temp: o.temp } : undefined, o.uefa ? "UEFA" : klub.poziom >= 5 ? "ZPN" : "PZPN", `lawka|${klub.id}`, { temp: o.temp ?? 12 });
  return wyposazenieLawki(reg, w, `lawka|${klub.id}`);
}

/** Rząd siedzisk: środek pierwszego miejsca w x0, kolejne co `rozstaw` w +x, siedziska na wysokości z, przodem do boiska (−z). */
export function siedziskaLawki(wyp: WyposazenieLawki, klub: Klub, miejsc: number, rozstaw: number, x0: number, z: number): THREE.Group {
  const kolor = barwyKlubu(klub.nazwa)[0] ?? "#2a3340";
  const g = lawka3d({ ...wyp, zadaszona: false }, kolor, miejsc, rozstaw);
  g.rotation.y = Math.PI; // oparcia za plecami siedzących (postacie patrzą w −z)
  g.position.set(x0 + (miejsc * rozstaw) / 2 - rozstaw / 2, 0, z);
  g.updateMatrixWorld(true);
  // scalenie wg materiału
  const wgMat = new Map<THREE.Material, THREE.BufferGeometry[]>();
  g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const geo = m.geometry.clone().applyMatrix4(m.matrixWorld); const mat = m.material as THREE.Material; (wgMat.get(mat) ?? wgMat.set(mat, []).get(mat)!).push(geo); });
  const out = new THREE.Group(); out.name = "lawka-meczu";
  for (const [mat, geos] of wgMat) {
    const scal = mergeGeometries(geos.map((x) => (x.index ? x.toNonIndexed() : x)), false); geos.forEach((x) => x.dispose());
    if (!scal) continue; const m = new THREE.Mesh(scal, mat); m.castShadow = false; m.receiveShadow = true; out.add(m);
  }
  return out;
}
