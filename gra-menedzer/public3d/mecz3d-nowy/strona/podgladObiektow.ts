// Podgląd samych obiektów hali i plaży (bez meczu i ludzi na boisku): wiele hal i aren z jednej strony w kilkanaście sekund. Do sprawdzania układów: narzedzia/obiekty.mjs.
import * as THREE from "three";
import type { StanGry } from "../../../src/engine/types";
import { ligaFP } from "../../../src/engine/futsalPlaza";
import { obiektDruzyny } from "../../../src/engine/futsalPlaza/obiekty";
import { zbudujObiektFP } from "../../../src/ui/futsalPlaza/obiekt3dBudowa";
import { zbudujNiebo } from "../../../src/ui/three/pogodaSwiatlo/niebo";
import type { PlanPogodySwiatla } from "../../../src/ui/three/pogodaSwiatlo/plan";

export interface PodgladObiektu { nazwa: string; druzyna: string; pojemnosc: number; obraz: string; wywolania: number; trojkaty: number; ms: number; uklad?: string }
export async function podgladObiektow(s: StanGry, dysc: "futsal" | "plaza", ligi: string[], numery: number[], o: { w: number; h: number; kamera: string; zapelnienie: number }): Promise<PodgladObiektu[]> {
  const c = document.createElement("canvas"); c.width = o.w; c.height = o.h; const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }); r.setSize(o.w, o.h, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; const wynik: PodgladObiektu[] = [];
  for (const id of ligi) { const L = ligaFP(s, id, s.sezon, undefined); for (const n of numery) { const d = L.druzyny[n]; if (!d) continue; const ob = { ...obiektDruzyny(s, d.nazwa, d.miasto ?? "", dysc, L.poziom), zapelnienie: o.zapelnienie }, t0 = performance.now(), sc = new THREE.Scene(), hala = dysc === "futsal"; r.toneMappingExposure = 1.15; sc.background = new THREE.Color(hala ? 0x1b263b : 0x87ceeb);
    const zb = zbudujObiektFP(ob as never, false).scena; sc.add(zb); const ms = performance.now() - t0; if (!hala) { sc.add(new THREE.HemisphereLight(0xdfefff, 0x8a7656, 1)); const sl = new THREE.DirectionalLight(0xfff4e0, 2.6), pl = zb.getObjectByName("arenaFP")?.userData.planPogody as PlanPogodySwiatla | undefined; sl.position.set(30, 28, 22); sl.castShadow = true; sl.shadow.mapSize.set(2048, 2048); const k = sl.shadow.camera; k.left = -45; k.right = 45; k.top = 40; k.bottom = -40; k.far = 150; sl.shadow.bias = -0.0005; sl.shadow.normalBias = 0.03; sc.add(sl); if (pl) { zbudujNiebo(sc, pl, r); sc.background = null; r.toneMappingExposure = pl.ekspozycja; sl.position.copy(pl.slonce.kier).multiplyScalar(60); } const mg = zb.userData.mgla as { kolor: number; blisko: number; daleko: number } | undefined; if (mg) sc.fog = new THREE.Fog(mg.kolor, mg.blisko, mg.daleko); }
    const cam = new THREE.PerspectiveCamera(o.kamera === "tv" ? 30 : 52, o.w / o.h, 0.1, 1200); if (o.kamera === "tv") { cam.position.set(0, hala ? 7 : 9, ob.szer / 2 + (hala ? 6.5 : 13)); cam.lookAt(0, 0, 0); } else if (o.kamera === "rog") { cam.position.set(-ob.dl / 2 + 2, 1.9, ob.szer / 2 - 1.5); cam.lookAt(ob.dl * 0.2, 2.4, -ob.szer / 2 - 2); } else { cam.position.set(ob.dl * 0.75, 17, ob.szer * 1.1); cam.lookAt(0, 0, -3); }
    await new Promise((ok) => setTimeout(ok, 700)); r.render(sc, cam); await new Promise((ok) => setTimeout(ok, 60)); r.info.reset(); r.render(sc, cam); wynik.push({ nazwa: ob.nazwa, druzyna: d.nazwa, pojemnosc: ob.pojemnosc, obraz: c.toDataURL("image/jpeg", 0.86), wywolania: r.info.render.calls, trojkaty: r.info.render.triangles, ms: Math.round(ms), uklad: zb.getObjectByName(hala ? "halaFP" : "arenaFP")?.userData.uklad as string | undefined }); sc.traverse((x) => { (x as THREE.Mesh).geometry?.dispose?.(); }); r.renderLists.dispose(); } }
  return wynik;
}
