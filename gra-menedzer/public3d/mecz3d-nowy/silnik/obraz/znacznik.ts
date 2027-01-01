// Kim gram: pierścień pod stopami i znacznik nad głową prowadzonego zawodnika. Wzór: EA SPORTS FC 26 (wskaźnik nad głową w trzech rozmiarach, słabnie z kondycją)
// i eFootball (nazwisko z paskiem kondycji, który czerwienieje, gdy zawodnik jest wyczerpany). Barwa drużyny ma jasną i ciemną obwódkę, więc widać ją na trawie, piasku, parkiecie i śniegu.
import * as THREE from "three";

const pas = (r0: number, r1: number, kolor: THREE.ColorRepresentation, moc: number, y: number) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 72), new THREE.MeshBasicMaterial({ color: kolor, transparent: true, opacity: moc, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };
const grot = (s: number, kolor: THREE.ColorRepresentation, moc: number, y: number) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.2 * s, 1.02 - 0.03 * (s - 1)), new THREE.Vector2(0.2 * s, 1.02 - 0.03 * (s - 1)), new THREE.Vector2(0, 1.02 + 0.4 * s)])), new THREE.MeshBasicMaterial({ color: kolor, transparent: true, opacity: moc, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };
/** Pierścień pod stopami: barwa drużyny między białą i ciemną obwódką, grot pokazuje kierunek ciała. */
export function pierscienSterowanego(kolor: string): THREE.Group {
  const g = new THREE.Group(); g.name = "znacznik-sterowanego"; g.add(pas(0.66, 1.0, "#071019", 0.42, 0), pas(0.7, 0.96, "#ffffff", 0.95, 0.002), pas(0.74, 0.92, kolor, 1, 0.004), grot(1.35, "#071019", 0.42, 0), grot(1.15, "#ffffff", 0.95, 0.002), grot(0.85, kolor, 1, 0.004)); g.traverse((x) => { x.renderOrder = 2; }); return g;
}

const V = new THREE.Vector3();
/** Kondycja 0..1 na pasku nad głową: biały, przy zmęczeniu żółty, na końcu sił czerwony. */
export function kondycjaZnacznika(el: HTMLElement, k: number): void { const s = el.style, v = Math.round(Math.min(1, Math.max(0, k)) * 50) / 50; if (el.dataset.kond === String(v)) return; el.dataset.kond = String(v); s.setProperty("--kond", `${v * 100}%`); s.setProperty("--kond-kolor", v > 0.45 ? "#ffffff" : v > 0.25 ? "#ffc53d" : "#ff4b4b"); }

/** Wysokość głowy prowadzonego [m]: znacznik wisi tuż nad nią, w stałym odstępie na ekranie, więc z bliska nie trafia na zawodnika z tyłu. */
export const nadGlowa = (od: unknown, id: string, y: number): number => ((od as { g?: { po?: Map<string, { wzrost?: number }> } }).g?.po?.get(id)?.wzrost ?? 182) / 100 + Math.max(0, y) + 0.03;

/** Tło mini-mapy robi się przezroczyste, gdy ktoś (albo piłka) jest pod nią: zawodnik przy bliższej linii nie znika za mapą, a kropki, linie i ramka zostają czytelne. Miejsce mapy bierze z układu ekranu, więc działa też w obróconym widoku telefonu. */
export function przygasMape(host: HTMLElement | null, kam: THREE.PerspectiveCamera, ciala: Iterable<{ p: readonly number[] }>, pilka: readonly number[], f: number, W: number, H: number): void {
  const el = host?.parentElement?.querySelector<HTMLElement>('[data-testid="minimapa"]'); if (!el) return; const x0 = el.offsetLeft - 8, x1 = x0 + el.offsetWidth + 16, y0 = el.offsetTop - 6, y1 = y0 + el.offsetHeight + 12; let jest = false;
  const pod = (x: number, y: number, z: number, wys: number) => { V.set(x, y, z).project(kam); if (V.z > 1) return false; const ax = ((V.x + 1) / 2) * W, ay = ((1 - V.y) / 2) * H; V.set(x, y + wys, z).project(kam); const by = ((1 - V.y) / 2) * H, sz = Math.abs(ay - by) * 0.2; return ax + sz > x0 && ax - sz < x1 && Math.max(ay, by) > y0 && Math.min(ay, by) < y1; };
  for (const c of ciala) if (pod(c.p[0] * f, 0, c.p[1] * f, 1.85)) { jest = true; break; } if (!jest) jest = pod(pilka[0] * f, pilka[1], pilka[2] * f, 0.2);
  const o = jest ? "0.15" : "0.5"; if (el.dataset.tlo !== o) { el.dataset.tlo = o; el.style.setProperty("--mapaTlo", o); }
}
