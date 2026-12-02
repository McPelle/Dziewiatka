// Debug silnika 3D (tylko audyt / testy): liczniki renderu na klatkę, rejestr mikserów animacji i wykrywanie skoków wag,
// uchwyt window.__silnik dla scripts/silnik/audyt.mjs. W zwykłej grze NIC nie robi — aktywuje się tylko, gdy przed startem
// aplikacji ustawiono window.__silnikAudyt = true (robi to audyt przez addInitScript) albo localStorage.dz_silnik = "1".
// Podpięcie (jedna linia, np. w Mecz3D.tsx obok uchwytu __mecz3d): podlaczSilnik({ renderer, scena, kamera: cam, composer });
import * as THREE from "three";
import { ulepszObraz, type OpcjeObrazu } from "./jakoscObrazu";

type Uchwyt = { renderer: THREE.WebGLRenderer; scena: THREE.Scene; kamera: THREE.Camera; composer?: unknown };
interface StatKlatki { wywolania: number; trojkaty: number; renderow: number }
interface SkokWagi { klip: string; dw: number; dt: number; t: number }

const aktywny = (() => {
  if (typeof window === "undefined") return false;
  const w = window as unknown as { __silnikAudyt?: boolean };
  if (w.__silnikAudyt) return true;
  try { return window.localStorage?.getItem("dz_silnik") === "1"; } catch { return false; }
})();

const miksery = new Set<THREE.AnimationMixer>();
const wagi = new WeakMap<THREE.AnimationAction, number>();
const skoki: SkokWagi[] = [];
let aktualizacji = 0, maksDw = 0;
const biez: StatKlatki = { wywolania: 0, trojkaty: 0, renderow: 0 };
const klatki: StatKlatki[] = [];
let uchwyt: Uchwyt | null = null;

if (aktywny) {
  // —— mikser: rejestr + zmiana efektywnej wagi każdej akcji między aktualizacjami (skok > 0,35 w jednej klatce = „przeskok” pozy)
  const proto = THREE.AnimationMixer.prototype as unknown as { update: (dt: number) => THREE.AnimationMixer };
  const stary = proto.update;
  proto.update = function (this: THREE.AnimationMixer, dt: number) {
    const wynik = stary.call(this, dt);
    miksery.add(this); aktualizacji++;
    const akcje = (this as unknown as { _actions: THREE.AnimationAction[] })._actions ?? [];
    for (const a of akcje) {
      const w = a.isRunning() || a.enabled ? a.getEffectiveWeight() : 0;
      const p = wagi.get(a);
      if (p !== undefined) {
        const dw = Math.abs(w - p); if (dw > maksDw) maksDw = dw;
        if (dw > 0.35 && dt < 0.06 && skoki.length < 500) skoki.push({ klip: a.getClip().name, dw: +dw.toFixed(2), dt: +dt.toFixed(3), t: +(performance.now() / 1000).toFixed(2) });
      }
      wagi.set(a, w);
    }
    return wynik;
  };
  // —— renderer: suma wywołań i trójkątów ze WSZYSTKICH render() w klatce (łańcuch efektów robi kilka renderów)
  const rp = THREE.WebGLRenderer.prototype as unknown as { render: (s: THREE.Object3D, c: THREE.Camera) => void };
  const r0 = rp.render;
  rp.render = function (this: THREE.WebGLRenderer, s: THREE.Object3D, c: THREE.Camera) {
    r0.call(this, s, c);
    biez.wywolania += this.info.render.calls; biez.trojkaty += this.info.render.triangles; biez.renderow++;
  };
  const petla = () => { klatki.push({ ...biez }); if (klatki.length > 600) klatki.shift(); biez.wywolania = 0; biez.trojkaty = 0; biez.renderow = 0; requestAnimationFrame(petla); };
  requestAnimationFrame(petla);
  (window as unknown as { __silnik: unknown }).__silnik = {
    uchwyt: () => uchwyt,
    klatki: () => klatki.slice(),
    miksery: () => ({ liczba: miksery.size, aktualizacji, maksDw: +maksDw.toFixed(3), skoki: skoki.slice(-100), skokow: skoki.length }),
    reset: () => { skoki.length = 0; maksDw = 0; aktualizacji = 0; klatki.length = 0; },
    jakosc: undefined as unknown,
  };
}

/** Rejestruje scenę meczu dla audytu (no-op poza trybem audytu). */
export function podlaczSilnik(u: Uchwyt) {
  if (!aktywny) return;
  uchwyt = u;
  // prototypy jakości obrazu (przełączane z audytu: przed/po w tej samej sesji)
  const s = (window as unknown as { __silnik?: { jakosc: unknown } }).__silnik;
  if (s) s.jakosc = (o: OpcjeObrazu) => ulepszObraz(u, o);
}

export const silnikAktywny = () => aktywny;
