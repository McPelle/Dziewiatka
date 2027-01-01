// Stałe fragmenty grane palcem: znacznik celu w bramce (karny, wolny), strona rzutu bramkarza przy karnym rywala i sekundy, które zostały na wznowienie, gdy sędzia odlicza mojej drużynie.
import * as THREE from "three";
import type { OdgrywaczGra } from "../odgrywaczGra";

export class Podpowiedzi {
  private cel: THREE.Mesh | null = null; private el: HTMLElement | null = null; private tekst = "";
  constructor(private scena: THREE.Scene, private rodzic: HTMLElement | null) {}
  klatka(od: OdgrywaczGra, f: number, teraz: number, widac: boolean) {
    const c = widac ? od.celStrzalu() : null; if (c && !this.cel) { const m = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.3, 40), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.renderOrder = 20; m.rotation.y = Math.PI / 2; this.scena.add(m); this.cel = m; }
    if (this.cel) { this.cel.visible = !!c; if (c) { this.cel.position.set(c[0] * f, c[1], c[2] * f); const k = 1 + 0.1 * Math.sin(teraz / 150); this.cel.scale.set(k, k, k); } }
    const s = widac ? od.wyborBramkarza() : null, nap = od.przerwy.napis, t = s === null ? (widac && nap && od.t >= nap.od && od.t < nap.do ? nap.tekst : (widac && od.zostaloSekund()) || "") : s === 0 ? "◀  WYBIERZ STRONĘ RZUTU  ▶" : s * (od.kierKarnego() * f) > 0 ? "RZUT W PRAWO  ▶" : "◀  RZUT W LEWO"; if (t === this.tekst) return; this.tekst = t; if (!this.rodzic || typeof document === "undefined") return;
    if (!this.el) { const e = (this.el = document.createElement("div")); e.setAttribute("data-testid", "podpowiedz-sfg"); e.style.cssText = "position:absolute;left:50%;top:22%;transform:translateX(-50%);padding:5px 14px;background:rgba(10,20,34,0.82);border-bottom:2px solid #f4c430;border-radius:4px;color:#fff;font:800 12px system-ui,sans-serif;letter-spacing:1.2px;white-space:nowrap;pointer-events:none;z-index:5"; this.rodzic.appendChild(e); } this.el.textContent = t; this.el.style.top = s === null && nap && t === nap.tekst ? "max(46px,10%)" /* napis przerwy tuż pod wynikiem: w zbliżeniach zasłaniał głowę */ : "22%"; this.el.style.display = t ? "block" : "none";
  }
}
