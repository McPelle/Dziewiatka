// Zwiedzanie stadionu: sterowanie kamerą podglądu (zakładka klubu i inne podglądy stadionu poza meczem).
// – orbita wokół punktu: obracanie jednym palcem / lewym przyciskiem, przybliżanie szczypaniem, kółkiem myszy i przyciskami,
//   przesuwanie dwoma palcami / prawym przyciskiem (lub Shift), podwójne stuknięcie = przelot i zbliżenie w to miejsce
// – wygładzanie (kamera dąży do celu wykładniczo) i inercja po puszczeniu palca
// – limity: odległość, wysokość nad murawą / stopniem trybuny, granice terenu; ruch kamery nie przechodzi przez trybunę,
//   dach ani budynek (kamera wsuwa się wtedy przed przeszkodę) — siatka kolizji: kolizje.ts
// – przeloty między gotowymi ujęciami (łuk w górę przy dalekich skokach)
// – tryb spaceru: pierwsza osoba, chodzenie po murawie i po trybunach (schodki do ~0,9 m), ściany blokują
// Gesty tylko na płótnie (touch-action: none na <canvas>) — strona poza widokiem przewija się normalnie.
import * as THREE from "three";
import type { SiatkaKolizji } from "./kolizje";

export interface Ujecie { poz: THREE.Vector3; cel: THREE.Vector3 }
export type TrybKamery = "orbita" | "spacer";
export interface OpcjeKamery {
  /** granice celu kamery (|x|, |z|) i maks. wysokość celu */ granice: { x: number; z: number; yMax: number };
  dystMin: number; dystMax: number;
  /** ujęcie startowe (i „reset widoku”) */ start: Ujecie;
  /** wolne krążenie, dopóki użytkownik nie dotknie widoku */ autoObrot?: boolean;
  /** start spaceru: miejsce stóp i kierunek patrzenia */ startSpaceru: { stopy: THREE.Vector3; patrz: THREE.Vector3 };
}

const WYS_OCZU = 1.68, MIN_NAD_PODLOGA = 0.18, KROK_MAX = 0.9;
const katRoznica = (a: number, b: number) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const wygladz = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

interface Sfera { cel: THREE.Vector3; az: number; el: number; d: number }
const zUjecia = (u: Ujecie): Sfera => {
  const v = u.poz.clone().sub(u.cel), d = Math.max(0.3, v.length());
  return { cel: u.cel.clone(), az: Math.atan2(v.z, v.x), el: Math.asin(THREE.MathUtils.clamp(v.y / d, -1, 1)), d };
};

/** Ujęcie, z którego coś widać: kamera nie w ścianie, w tunelu ani tuż za przegrodą. Zasłonięte miejsce zmienia na najbliższe wolne
 *  (w bok, wyżej, bliżej celu); Oczy zawsze co najmniej 1,2 m nad stopniem. Gdy wszystko wolne — bez zmian. */
export function wolneUjecie(K: Pick<SiatkaKolizji, "promien" | "podloga">, u: Ujecie): Ujecie {
  const kier = new THREE.Vector3(), bok = new THREE.Vector3(), kr = new THREE.Vector3();
  const ocena = (poz: THREE.Vector3) => { // wolna droga przed kamerą (pięć promieni w kadrze), największy udział zasłoniętych bliżej niż 9 m
    kier.copy(u.cel).sub(poz); const L = kier.length(); if (L < 1) return 1; kier.divideScalar(L); bok.set(-kier.z, 0, kier.x).normalize();
    const zas = Math.min(9, L * 0.6); let ile = 0;
    for (const [a, b] of [[0, 0], [-0.22, 0], [0.22, 0], [0, 0.14], [0, -0.1]]) { kr.copy(kier).addScaledVector(bok, a); kr.y += b; kr.normalize(); if (K.promien(poz, kr, zas) < zas) ile += a === 0 && b === 0 ? 2 : 1; }
    return ile / 6;
  };
  // miejsce na trybunie: oczy co najmniej 1,2 m nad stopniem pod kamerą (obrys trybuny jest prostopadłościanem, a trybuna — skosem)
  const pod0 = K.podloga(u.poz.x, u.poz.z, u.poz.y + (u.poz.y > 3 ? 2.5 : 0.5)); // punkt pod stopniem trybuny też wychodzi nad stopień (nisko nie — daszek ławki)
  if (pod0 > u.poz.y - 1.2) u = { poz: u.poz.clone().setY(pod0 + 1.2), cel: u.cel };
  const o0 = ocena(u.poz); if (o0 < 0.3) return u;
  const doCelu = new THREE.Vector3(u.cel.x - u.poz.x, 0, u.cel.z - u.poz.z), Lp = doCelu.length(); if (Lp < 1) return u; doCelu.divideScalar(Lp);
  const wBok = new THREE.Vector3(-doCelu.z, 0, doCelu.x); let naj = u.poz, on = o0, kn = Infinity;
  for (const w of [0, 1.5, 3, 5, 8]) for (const b of [0, 3, -3, 6, -6, 10, -10]) for (const t of [0, 2.5, -2.5, 6, 11]) {
    const koszt = Math.abs(b) + Math.abs(t) * 0.8 + w * 1.5; if (on < 0.3 && koszt >= kn) continue;
    const p = u.poz.clone().addScaledVector(wBok, b).addScaledVector(doCelu, t); p.y += w;
    const pod = K.podloga(p.x, p.z, p.y + 0.5); if (pod > u.poz.y + 3.5) continue; if (pod > p.y - 1.2) p.y = pod + 1.2; // nie na dach
    const o = ocena(p); if (o < on - 1e-6 && (on >= 0.3) || (o < 0.3 && koszt < kn)) { naj = p; on = o; kn = koszt; }
  }
  return { poz: naj, cel: u.cel };
}

export class KameraZwiedzania {
  tryb: TrybKamery = "orbita";
  kolizje: SiatkaKolizji | null = null;
  /** zmiana stanu do pokazania w interfejsie (tryb, przelot zakończony) */
  onZmiana?: () => void;
  // stan bieżący (wygładzony) i docelowy
  private cur: Sfera; private cel: Sfera;
  private vAz = 0; private vEl = 0; private vPan = new THREE.Vector3(); private vZoom = 0;
  private przelot: { a: Sfera; b: Sfera; t: number; czas: number; luk: number } | null = null;
  private doSprawdzenia: Ujecie | null = null; // przelot zaczęty, zanim powstała siatka kolizji — miejsce sprawdzane, gdy będzie gotowa
  private ruszal = false; private kolizjaAktywna = true; private pop = new THREE.Vector3(); private mamPop = false; private tmp3 = new THREE.Vector3();
  private wskazniki = new Map<number, { x: number; y: number; typ: string; przycisk: number }>();
  private pan = false; private ostStuk = { t: 0, x: 0, y: 0 }; private przesuniecie = 0; private tDol = 0;
  private ostRuch = 0;
  // spacer
  private stopy = new THREE.Vector3(); private yaw = 0; private pitch = 0; private gYaw = 0; private gPitch = 0; private vy = 0; private krokFaza = 0;
  private wej = { przod: 0, bok: 0 }; private klawisze = new Set<string>();
  private ray = new THREE.Raycaster(); private tmp = new THREE.Vector3(); private tmp2 = new THREE.Vector3();
  private zdjecia: (() => void)[] = [];

  constructor(private cam: THREE.PerspectiveCamera, private el: HTMLElement, private o: OpcjeKamery) {
    this.cur = zUjecia(o.start); this.cel = zUjecia(o.start);
    this.ruszal = !o.autoObrot;
    this.podlacz();
  }

  /** Czy kamera jest w ruchu (wtedy rysujemy z pełną płynnością; w spoczynku — oszczędnie). */
  /** trwa przelot do ujęcia */
  wPrzelocie(): boolean { return !!this.przelot; }
  wRuchu(): boolean { return performance.now() - this.ostRuch < 2500 || !!this.przelot || this.wskazniki.size > 0 || !this.ruszal; }
  /** wysokość kamery nad tym, co pod nią (murawa, trybuna) — do poziomu szczegółów */
  wysokoscNadPodloga(): number { const p = this.cam.position; return p.y - Math.max(0, this.kolizje?.podloga(p.x, p.z, p.y) ?? 0); }
  /** odległość od punktu, na który patrzymy (0..1 w skali przybliżenia: 1 = najbliżej) */
  poziomZblizenia(): number { if (this.tryb === "spacer") return 1; const a = Math.log(this.o.dystMin), b = Math.log(this.o.dystMax); return THREE.MathUtils.clamp(1 - (Math.log(this.cur.d) - a) / (b - a), 0, 1); }

  // ——— API przycisków ———
  /** f < 1 przybliża (np. 0.6), f > 1 oddala */
  przybliz(f: number) {
    this.oznaczRuch();
    if (this.tryb === "spacer") { this.idzO(f < 1 ? 3 : -3); return; }
    this.przelot = null; this.doSprawdzenia = null; this.cel.d = THREE.MathUtils.clamp(this.cel.d * f, this.o.dystMin, this.o.dystMax);
  }
  reset() { this.tryb = "orbita"; this.przelec(this.o.start, 1.4); this.onZmiana?.(); }
  przelec(u: Ujecie, czas = 1.8) {
    this.doSprawdzenia = this.kolizje ? null : u; if (this.kolizje) u = wolneUjecie(this.kolizje, u);
    const b = zUjecia(u);
    if (this.tryb === "spacer") { this.tryb = "orbita"; this.cur = zUjecia({ poz: this.cam.position.clone(), cel: this.cam.position.clone().add(this.kierunekPatrzenia().multiplyScalar(6)) }); this.onZmiana?.(); }
    const skok = this.cur.cel.distanceTo(b.cel) + Math.abs(this.cur.d - b.d);
    this.przelot = { a: { ...this.cur, cel: this.cur.cel.clone() }, b, t: 0, czas: THREE.MathUtils.clamp(czas * (0.6 + skok / 120), 0.9, 2.8), luk: skok > 40 ? Math.min(0.6, skok / 200) : 0 };
    this.ruszal = true; this.kolizjaAktywna = false; this.vAz = this.vEl = this.vZoom = 0; this.vPan.set(0, 0, 0); this.oznaczRuch();
  }
  spacer(wl: boolean) {
    if (wl === (this.tryb === "spacer")) return;
    this.przelot = null; this.doSprawdzenia = null; this.ruszal = true; this.mamPop = false; this.oznaczRuch();
    if (wl) {
      const s = this.o.startSpaceru; this.stopy.copy(s.stopy); this.vy = 0;
      this.yaw = this.gYaw = Math.atan2(s.patrz.z - s.stopy.z, s.patrz.x - s.stopy.x); this.pitch = this.gPitch = -0.08;
      this.tryb = "spacer";
    } else {
      const f = this.kierunekPatrzenia(); const cel = this.cam.position.clone().addScaledVector(f, 14); cel.y = Math.max(0, cel.y);
      this.tryb = "orbita"; this.cur = zUjecia({ poz: this.cam.position.clone(), cel }); this.cel = { ...this.cur, cel: cel.clone() };
      this.cel.el = Math.max(this.cel.el, 0.25); this.cel.d = Math.max(this.cel.d, 18);
    }
    this.onZmiana?.();
  }
  /** ruch w spacerze z przycisków (wartości -1..1, trzymane do puszczenia) */
  ruchSpaceru(przod: number, bok: number) { this.wej.przod = przod; this.wej.bok = bok; if (przod || bok) this.oznaczRuch(); }

  private oznaczRuch() { this.ostRuch = performance.now(); }
  private kierunekPatrzenia(): THREE.Vector3 { return this.cam.getWorldDirection(new THREE.Vector3()); }
  private idzO(m: number) { const f = new THREE.Vector3(Math.cos(this.yaw), 0, Math.sin(this.yaw)); this.przesunStopy(f.multiplyScalar(m)); }

  // ——— gesty ———
  private podlacz() {
    const el = this.el;
    const on = <K extends keyof HTMLElementEventMap>(cel: HTMLElement | Window, typ: K | string, f: (e: any) => void, opc?: AddEventListenerOptions) => { cel.addEventListener(typ, f, opc); this.zdjecia.push(() => cel.removeEventListener(typ, f, opc)); };
    el.style.touchAction = "none"; (el.style as any).webkitUserSelect = "none"; (el.style as any).webkitTouchCallout = "none";
    on(el, "pointerdown", (e: PointerEvent) => this.dol(e));
    on(el, "pointermove", (e: PointerEvent) => this.ruch(e));
    on(el, "pointerup", (e: PointerEvent) => this.gora(e)); on(el, "pointercancel", (e: PointerEvent) => this.gora(e, true)); on(el, "lostpointercapture", (e: PointerEvent) => this.gora(e, true));
    on(el, "wheel", (e: WheelEvent) => this.kolko(e), { passive: false });
    on(el, "dblclick", (e: MouseEvent) => { e.preventDefault(); if (performance.now() - this.ostPodwojne > 600) this.podwojne(e.clientX, e.clientY); }); // na dotyku liczy już własne wykrywanie stuknięć
    on(el, "contextmenu", (e: Event) => e.preventDefault());
    // Safari (iPhone): szczypanie na płótnie nie powiększa całej strony
    for (const g of ["gesturestart", "gesturechange", "gestureend"]) on(el, g, (e: Event) => e.preventDefault(), { passive: false });
    on(el, "touchmove", (e: TouchEvent) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
    on(window, "keydown", (e: KeyboardEvent) => this.klawisz(e, true)); on(window, "keyup", (e: KeyboardEvent) => this.klawisz(e, false));
    on(window, "blur", () => { this.klawisze.clear(); this.wskazniki.clear(); });
  }
  zwolnij() { for (const z of this.zdjecia) z(); this.zdjecia = []; }

  private klawisz(e: KeyboardEvent, wcisniety: boolean) {
    const t = e.target as HTMLElement | null; if (t && /INPUT|TEXTAREA/.test(t.tagName)) return;
    const k = e.key.toLowerCase(); const ruch = ["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"].includes(k);
    if (!ruch) { if (wcisniety && this.tryb === "orbita" && (k === "+" || k === "=" || k === "-") && this.el.matches(":hover")) this.przybliz(k === "-" ? 1.35 : 0.72); return; }
    if (this.tryb !== "spacer") return;
    if (k.startsWith("arrow")) e.preventDefault();
    if (wcisniety) this.klawisze.add(k); else this.klawisze.delete(k);
    this.oznaczRuch();
  }

  private srodek(): { x: number; y: number; dist: number } {
    const w = [...this.wskazniki.values()];
    if (w.length < 2) return { x: w[0]?.x ?? 0, y: w[0]?.y ?? 0, dist: 0 };
    return { x: (w[0].x + w[1].x) / 2, y: (w[0].y + w[1].y) / 2, dist: Math.hypot(w[0].x - w[1].x, w[0].y - w[1].y) };
  }
  private dol(e: PointerEvent) {
    try { this.el.setPointerCapture(e.pointerId); } catch { /* */ }
    this.wskazniki.set(e.pointerId, { x: e.clientX, y: e.clientY, typ: e.pointerType, przycisk: e.button });
    this.pan = e.button === 2 || e.button === 1 || e.shiftKey || this.wskazniki.size >= 2;
    this.przelot = null; this.ruszal = true; this.kolizjaAktywna = true; this.doSprawdzenia = null;
    this.vAz = this.vEl = this.vZoom = 0; this.vPan.set(0, 0, 0);
    if (this.wskazniki.size === 1) { this.przesuniecie = 0; this.tDol = e.timeStamp; } // czas zdarzenia, nie obsługi — stuknięcia działają i przy wolnej klatce
    this.oznaczRuch();
  }
  private ruch(e: PointerEvent) {
    const p = this.wskazniki.get(e.pointerId); if (!p) return;
    const przed = this.srodek();
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    this.przesuniecie += Math.abs(dx) + Math.abs(dy); this.oznaczRuch();
    const H = this.el.clientHeight || 300;
    if (this.wskazniki.size >= 2) {
      const po = this.srodek();
      const f = przed.dist > 0 && po.dist > 0 ? przed.dist / po.dist : 1;
      if (this.tryb === "spacer") { this.idzO((po.dist - przed.dist) * 0.03); this.przesunStopy(this.prawoSpaceru().multiplyScalar(-(po.x - przed.x) * 0.02)); return; }
      this.zoom(f, po.x, po.y);
      this.przesunCel((po.x - przed.x) / 2, (po.y - przed.y) / 2, H, true); // ruch środka dwóch palców / liczba palców (każdy palec przesuwa środek o połowę)
      return;
    }
    if (this.tryb === "spacer") { this.gYaw -= dx * 0.0055; this.gPitch = THREE.MathUtils.clamp(this.gPitch - dy * 0.0045, -1.25, 1.15); return; }
    if (this.pan) { this.przesunCel(dx, dy, H, true); return; }
    const dAz = -dx * 0.0075, dEl = dy * 0.0055;
    this.cel.az += dAz; this.cel.el += dEl;
    const dt = 1 / 60; this.vAz = THREE.MathUtils.lerp(this.vAz, dAz / dt, 0.5); this.vEl = THREE.MathUtils.lerp(this.vEl, dEl / dt, 0.5);
  }
  private gora(e: PointerEvent, anul = false) {
    if (!this.wskazniki.has(e.pointerId)) return;
    const bylo = this.wskazniki.size;
    this.wskazniki.delete(e.pointerId);
    if (bylo >= 2) { this.vAz = this.vEl = 0; } // z dwóch palców na jeden — bez skoku obrotu
    if (this.wskazniki.size === 0) this.pan = false;
    else if (this.wskazniki.size === 1) this.pan = [...this.wskazniki.values()][0].przycisk === 2; // po szczypaniu jeden palec znów obraca
    if (!anul && bylo === 1 && e.pointerType !== "mouse" && this.przesuniecie < 12 && e.timeStamp - this.tDol < 300) {
      const n = e.timeStamp;
      if (n - this.ostStuk.t < 420 && Math.hypot(e.clientX - this.ostStuk.x, e.clientY - this.ostStuk.y) < 30) { this.podwojne(e.clientX, e.clientY); this.ostStuk.t = 0; }
      else this.ostStuk = { t: n, x: e.clientX, y: e.clientY };
    }
    if (performance.now() - this.ostRuch > 80) { this.vAz = this.vEl = 0; this.vPan.set(0, 0, 0); } // palec zatrzymany przed puszczeniem — bez inercji
    this.oznaczRuch();
  }
  private kolko(e: WheelEvent) {
    e.preventDefault(); this.ruszal = true; this.przelot = null; this.doSprawdzenia = null; this.kolizjaAktywna = true; this.oznaczRuch();
    const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 300 : e.deltaY;
    const f = Math.exp(THREE.MathUtils.clamp(d, -200, 200) * (e.ctrlKey ? 0.01 : 0.0016)); // ctrlKey: szczypanie na gładziku
    if (this.tryb === "spacer") { this.idzO(-d * 0.01); return; }
    this.zoom(f, e.clientX, e.clientY);
  }

  /** punkt sceny pod pikselem ekranu (siatka kolizji, a gdy pusto — płaszczyzna murawy) */
  private punktPod(cx: number, cy: number): THREE.Vector3 | null {
    const r = this.el.getBoundingClientRect(); if (!r.width) return null;
    this.ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), this.cam);
    const o = this.ray.ray.origin, d = this.ray.ray.direction;
    let t = this.kolizje ? this.kolizje.promien(o, d, 700) : Infinity;
    if (d.y < -1e-4) t = Math.min(t, -o.y / d.y);
    if (!Number.isFinite(t)) return null;
    const p = o.clone().addScaledVector(d, t);
    if (Math.abs(p.x) > this.o.granice.x || Math.abs(p.z) > this.o.granice.z) return null;
    return p;
  }
  private zoom(f: number, cx: number, cy: number) {
    if (!Number.isFinite(f) || f <= 0) return;
    const d0 = this.cel.d, d1 = THREE.MathUtils.clamp(d0 * f, this.o.dystMin, this.o.dystMax);
    this.cel.d = d1;
    if (d1 < d0) { // przybliżanie „w palce / kursor”: cel przesuwa się w stronę wskazanego punktu
      const p = this.punktPod(cx, cy);
      if (p) this.cel.cel.lerp(p, Math.min(0.5, (1 - d1 / d0) * 1.1));
    }
  }
  private przesunCel(dx: number, dy: number, H: number, inercja: boolean) {
    const s = (2 * Math.max(this.cur.d, 3) * Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2))) / H;
    const az = this.cur.az;
    const prawo = this.tmp.set(Math.sin(az), 0, -Math.cos(az)), przod = this.tmp2.set(-Math.cos(az), 0, -Math.sin(az));
    const ruch = new THREE.Vector3().addScaledVector(prawo, -dx * s).addScaledVector(przod, dy * s * (this.cur.el > 0.9 ? 1 : 1.4));
    this.cel.cel.add(ruch);
    if (inercja) this.vPan.lerp(ruch.multiplyScalar(60), 0.5);
  }
  private ostPodwojne = 0;
  private podwojne(cx: number, cy: number) {
    this.ostPodwojne = performance.now();
    const p = this.punktPod(cx, cy); if (!p) return;
    if (this.tryb === "spacer") { const cel = p.clone(); cel.y = Math.max(0, cel.y); const f = this.tmp.copy(this.stopy).sub(cel).setY(0).normalize(); this.stopy.copy(cel).addScaledVector(f, 1.2); this.stopy.y = Math.max(0, this.kolizje?.podloga(this.stopy.x, this.stopy.z, cel.y + 0.9) ?? 0); this.oznaczRuch(); return; }
    const d = THREE.MathUtils.clamp(this.cur.d * 0.4, this.o.dystMin * 1.5, 30);
    const kier = new THREE.Vector3(Math.cos(this.cur.az) * Math.cos(Math.max(this.cur.el, 0.3)), Math.sin(Math.max(this.cur.el, 0.3)), Math.sin(this.cur.az) * Math.cos(Math.max(this.cur.el, 0.3)));
    this.przelec({ cel: p, poz: p.clone().addScaledVector(kier, d) }, 1.1);
    this.kolizjaAktywna = true;
  }

  // ——— spacer ———
  private prawoSpaceru() { return new THREE.Vector3(-Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  private zablokowane(z: THREE.Vector3, kier: THREE.Vector3, dl: number): boolean {
    if (!this.kolizje) return false;
    for (const h of [0.55, 1.45]) { const o = this.tmp.copy(z); o.y += h; const t = this.kolizje.promien(o, kier, dl + 0.3); if (t < dl + 0.3) return true; }
    return false;
  }
  private przesunStopy(v: THREE.Vector3) {
    for (const os of [new THREE.Vector3(v.x, 0, 0), new THREE.Vector3(0, 0, v.z)]) { // osobno x i z — ślizganie wzdłuż ścian
      const dl = os.length(); if (dl < 1e-5) continue;
      const kier = os.clone().divideScalar(dl);
      const nowy = this.stopy.clone().add(os);
      if (Math.abs(nowy.x) > this.o.granice.x - 2 || Math.abs(nowy.z) > this.o.granice.z - 2) continue;
      const pod = Math.max(0, this.kolizje?.podloga(nowy.x, nowy.z, this.stopy.y + KROK_MAX) ?? 0);
      if (pod - this.stopy.y > KROK_MAX) continue;
      if (this.zablokowane(this.stopy, kier, dl) && pod - this.stopy.y < 0.05) continue; // ściana (a nie stopień trybuny)
      this.stopy.copy(nowy);
    }
  }
  private krokSpaceru(dt: number) {
    let przod = this.wej.przod, bok = this.wej.bok;
    const K = this.klawisze;
    if (K.has("w") || K.has("arrowup")) przod += 1; if (K.has("s") || K.has("arrowdown")) przod -= 1;
    if (K.has("d")) bok += 1; if (K.has("a")) bok -= 1;
    if (K.has("arrowleft")) this.gYaw -= dt * 1.6; if (K.has("arrowright")) this.gYaw += dt * 1.6;
    const k = 1 - Math.exp(-dt * 14);
    this.yaw += (this.gYaw - this.yaw) * k; this.pitch += (this.gPitch - this.pitch) * k;
    const pr = this.prawoSpaceru(), f = new THREE.Vector3(Math.cos(this.yaw), 0, Math.sin(this.yaw));
    const v = f.multiplyScalar(przod).addScaledVector(pr, bok);
    if (v.lengthSq() > 1) v.normalize();
    const predk = K.has("shift") ? 6.5 : 3.4;
    if (v.lengthSq() > 0) { this.przesunStopy(v.multiplyScalar(predk * dt)); this.krokFaza += dt * predk * 2.2; this.oznaczRuch(); }
    // podłoga: wejście na stopień od razu (wygładzone), zejście — spadanie
    const pod = Math.max(0, this.kolizje?.podloga(this.stopy.x, this.stopy.z, this.stopy.y + KROK_MAX) ?? 0);
    if (pod >= this.stopy.y) { this.stopy.y += (pod - this.stopy.y) * Math.min(1, dt * 18); this.vy = 0; }
    else { this.vy -= 9.81 * dt; this.stopy.y = Math.max(pod, this.stopy.y + this.vy * dt); if (this.stopy.y === pod) this.vy = 0; }
    const kiw = v.lengthSq() > 0 ? Math.sin(this.krokFaza) * 0.035 : 0;
    this.cam.position.set(this.stopy.x, this.stopy.y + WYS_OCZU + kiw, this.stopy.z);
    const cp = Math.cos(this.pitch);
    this.cam.lookAt(this.tmp.set(this.stopy.x + Math.cos(this.yaw) * cp, this.cam.position.y + Math.sin(this.pitch), this.stopy.z + Math.sin(this.yaw) * cp));
  }

  // ——— klatka ———
  aktualizuj(dt: number) {
    if (this.tryb === "spacer") { this.krokSpaceru(dt); this.ustawNear(); return; }
    if (this.doSprawdzenia && this.kolizje) { const u = this.doSprawdzenia, w = wolneUjecie(this.kolizje, u); this.doSprawdzenia = null; if (w !== u) this.przelec(w, 0.8); }
    const c = this.cel, g = this.o.granice;
    if (this.przelot) {
      const P = this.przelot; P.t = Math.min(1, P.t + dt / P.czas); const e = wygladz(P.t);
      this.cur.cel.lerpVectors(P.a.cel, P.b.cel, e);
      this.cur.az = P.a.az + katRoznica(P.a.az, P.b.az) * e;
      this.cur.el = THREE.MathUtils.lerp(P.a.el, P.b.el, e) + P.luk * Math.sin(Math.PI * e) * 0.6;
      this.cur.d = Math.exp(THREE.MathUtils.lerp(Math.log(P.a.d), Math.log(P.b.d), e)) * (1 + P.luk * Math.sin(Math.PI * e));
      if (P.t >= 1) { this.przelot = null; this.cel = { ...P.b, cel: P.b.cel.clone() }; this.cur = { ...P.b, cel: P.b.cel.clone() }; this.onZmiana?.(); }
      this.oznaczRuch();
    } else {
      if (this.wskazniki.size === 0) { // inercja po puszczeniu
        c.az += this.vAz * dt; c.el += this.vEl * dt; c.cel.addScaledVector(this.vPan, dt); c.d *= Math.exp(this.vZoom * dt);
        const tl = Math.exp(-dt * 4.5); this.vAz *= tl; this.vEl *= tl; this.vPan.multiplyScalar(tl); this.vZoom *= tl;
        if (Math.abs(this.vAz) + Math.abs(this.vEl) + this.vPan.length() > 0.02) this.oznaczRuch();
      }
      if (!this.ruszal) c.az += dt * 0.08; // oprowadzanie: wolne krążenie, dopóki nikt nie dotknie
      c.el = THREE.MathUtils.clamp(c.el, -0.35, 1.5); c.d = THREE.MathUtils.clamp(c.d, this.o.dystMin, this.o.dystMax);
      c.cel.x = THREE.MathUtils.clamp(c.cel.x, -g.x, g.x); c.cel.z = THREE.MathUtils.clamp(c.cel.z, -g.z, g.z); c.cel.y = THREE.MathUtils.clamp(c.cel.y, 0, g.yMax);
      const k = 1 - Math.exp(-dt * 11);
      this.cur.az += katRoznica(this.cur.az, c.az) * k; this.cur.el += (c.el - this.cur.el) * k;
      this.cur.d = Math.exp(Math.log(this.cur.d) + (Math.log(c.d) - Math.log(this.cur.d)) * k);
      this.cur.cel.lerp(c.cel, k);
    }
    const s = this.cur, ce = Math.cos(s.el);
    const kier = this.tmp.set(Math.cos(s.az) * ce, Math.sin(s.el), Math.sin(s.az) * ce);
    const pos = this.tmp2.copy(s.cel).addScaledVector(kier, s.d);
    if (this.kolizje && this.kolizjaAktywna && this.mamPop) {
      // kolizja „po drodze”: kamera może stać wszędzie poza bryłami (także nad dachem, za trybuną), ale ruch nie przechodzi
      // przez trybunę, dach ani budynek — wtedy kamera wsuwa się przed przeszkodę (bliżej celu), a gdy i to niemożliwe, stoi
      const K = this.kolizje, pop = this.pop;
      const seg = this.tmp3.copy(pos).sub(pop), L = seg.length();
      if (L > 1e-4 && K.promien(pop, seg.divideScalar(L), L + 0.3) < L + 0.3) {
        const t = K.promien(s.cel, kier, s.d);
        const kand = this.tmp3.copy(s.cel).addScaledVector(kier, Number.isFinite(t) ? Math.max(0.5, t - 0.4) : s.d);
        const seg2 = kand.clone().sub(pop), L2 = seg2.length();
        if (L2 < 1e-4 || K.promien(pop, seg2.divideScalar(L2), L2 + 0.2) >= L2 + 0.2) pos.copy(kand); else {
          pos.copy(pop);
          // przybliżanie z zewnątrz zatrzymane na dachu albo ścianie: przelot łukiem nad przeszkodą do środka (dawniej kamera stała przed blachą)
          if (!this.przelot && pop.distanceTo(s.cel) > c.d + Math.max(4, c.d * 0.35)) { const cel = { poz: kand.clone(), cel: c.cel.clone() }; this.cur = zUjecia({ poz: pop.clone(), cel: s.cel.clone() }); this.przelec(cel, 1.1); if (this.przelot) (this.przelot as { luk: number }).luk = 0.6; }
        }
      }
    }
    const pod = Math.max(0, this.kolizje ? this.kolizje.podloga(pos.x, pos.z, pos.y + 0.25) : 0);
    if (pos.y < pod + MIN_NAD_PODLOGA) pos.y = pod + MIN_NAD_PODLOGA; // nigdy pod murawą ani pod stopniem trybuny
    this.pop.copy(pos); this.mamPop = true;
    this.cam.position.copy(pos); this.cam.lookAt(s.cel);
    this.ustawNear();
  }
  private ustawNear() {
    const h = this.cam.position.y, near = h < 1.2 ? 0.05 : h < 6 ? 0.15 : 0.5;
    if (this.cam.near !== near) { this.cam.near = near; this.cam.updateProjectionMatrix(); }
  }
}
