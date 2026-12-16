// Siatka bramki reagująca na gol (łatka 1.11): zamiast drgania CAŁEJ siatki obu bramek (skala x) — lokalny worek w miejscu,
// w które wpadła piłka, gasnące wahnięcie (sprężyna z tłumieniem) i fala rozchodząca się po oczkach od miejsca trafienia.
// Brzegi siatki trzymają słupki, poprzeczka i ziemia (obwiednia sin·sin). Luźniejsza siatka („chmurka”) — głębszy worek,
// wolniejsze wahnięcie. Liczone na CPU na tylnej ścianie siatki (PlaneGeometry 16 × 6–8 oczek: ~120 wierzchołków, ~2,5 s
// po golu); shader wiatru (pogodaSwiatlo/wiatr.ts) dokłada się do tych pozycji. Matematyka — czysta funkcja (tester).
import * as THREE from "three";

export interface ImpulsSiatki {
  /** miejsce trafienia na ścianie siatki: u wzdłuż szerokości 0..1, v od ziemi do poprzeczki 0..1 */ u: number; v: number;
  /** siła 0..1.5 (prędkość piłki) */ sila: number;
  /** chwila trafienia [s] */ t0: number;
}
export const CZAS_REAKCJI = 2.6;

/** Ugięcie [m] punktu (u, v) siatki o wymiarach W × H [m] w chwili `czas` (na zewnątrz bramki > 0). */
export function ugiecieSiatki(u: number, v: number, imp: ImpulsSiatki, czas: number, W: number, H: number, wybrzuszenie = 1): number {
  const dt = czas - imp.t0;
  if (dt < 0 || dt > CZAS_REAKCJI) return 0;
  const luz = Math.max(0.6, Math.min(2.2, wybrzuszenie));
  const dx = (u - imp.u) * W, dy = (v - imp.v) * H, r = Math.hypot(dx, dy);
  const sigma = 0.55 * Math.sqrt(luz);
  const rama = Math.sin(Math.PI * Math.max(0, Math.min(1, u))) * Math.sin(Math.PI * Math.max(0, Math.min(1, v)));
  // worek: szybkie wypchnięcie (0,08 s), potem gasnące wahnięcie wokół zera
  const om = (2 * Math.PI * 1.7) / Math.sqrt(luz), wej = Math.min(1, dt / 0.08);
  const worek = imp.sila * 0.42 * luz * wej * Math.exp(-dt * 2.1) * Math.cos(om * Math.max(0, dt - 0.08)) * Math.exp(-(r * r) / (2 * sigma * sigma));
  // fala po oczkach: pierścień rozchodzący się z prędkością ~5 m/s, słabnący
  const c = 5.2, rf = c * dt, fala = imp.sila * 0.09 * Math.exp(-dt * 2.8) * Math.exp(-((r - rf) * (r - rf)) / 0.18);
  return (worek + fala) * Math.pow(rama, 0.6);
}

interface StanSiatki { baza: Float32Array; W: number; H: number; imp: ImpulsSiatki | null; wybrz: number }
const stany = new WeakMap<THREE.Mesh, StanSiatki>();

function stan(m: THREE.Mesh): StanSiatki | null {
  let s = stany.get(m); if (s) return s;
  const g = m.geometry as THREE.BufferGeometry, P = g.getAttribute("position") as THREE.BufferAttribute | undefined;
  if (!P) return null;
  g.computeBoundingBox(); const bb = g.boundingBox!;
  s = { baza: new Float32Array(P.array as ArrayLike<number>), W: Math.max(0.1, bb.max.x - bb.min.x), H: Math.max(0.1, bb.max.y - bb.min.y), imp: null, wybrz: (m.userData.wybrzuszenie as number | undefined) ?? 1 };
  P.setUsage(THREE.DynamicDrawUsage);
  stany.set(m, s); return s;
}

/** Gol: piłka (położenie w świecie) wpadła w siatkę — impuls na siatce bliższej piłce. Zwraca trafioną siatkę. */
export function trafienieSiatki(siatki: THREE.Mesh[], pilkaSwiat: THREE.Vector3, czas: number, sila = 1): THREE.Mesh | null {
  let naj: THREE.Mesh | null = null, d = Infinity; const w = new THREE.Vector3();
  for (const m of siatki) { m.getWorldPosition(w); const dd = w.distanceToSquared(pilkaSwiat); if (dd < d) { d = dd; naj = m; } }
  if (!naj) return null;
  const s = stan(naj); if (!s) return null;
  const lok = naj.worldToLocal(pilkaSwiat.clone());
  s.imp = { u: Math.max(0.08, Math.min(0.92, lok.x / s.W + 0.5)), v: Math.max(0.1, Math.min(0.9, lok.y / s.H + 0.5)), sila: Math.max(0.4, Math.min(1.5, sila)), t0: czas };
  return naj;
}

/** Klatka: przesunięcie wierzchołków trafionej siatki (tylko w oknie reakcji; po nim — powrót do kształtu bazowego). */
export function krokSiatek(siatki: THREE.Mesh[], czas: number): void {
  for (const m of siatki) {
    const s = stany.get(m); if (!s || !s.imp) continue;
    const g = m.geometry as THREE.BufferGeometry, P = g.getAttribute("position") as THREE.BufferAttribute, uv = g.getAttribute("uv") as THREE.BufferAttribute;
    const koniec = czas - s.imp.t0 > CZAS_REAKCJI;
    for (let i = 0; i < P.count; i++) {
      const z0 = s.baza[i * 3 + 2];
      P.setZ(i, koniec ? z0 : z0 + ugiecieSiatki(uv.getX(i), uv.getY(i), s.imp, czas, s.W, s.H, s.wybrz));
    }
    P.needsUpdate = true;
    if (koniec) s.imp = null;
  }
}
