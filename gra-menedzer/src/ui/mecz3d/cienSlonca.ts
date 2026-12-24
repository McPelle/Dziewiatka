// Pudło mapy cienia słońca dopasowane do kadru (scena wzorcowa 26.12): wcześniej stałe ±38 m wokół celu kamery — w szerszych
// kadrach (szeroki plan, reżyser trybun, rozgrzewka, ujęcia przy linii) cień dachu / trybuny kończył się na krawędzi pudła,
// obróconej względem boiska (kierunek słońca) → duże trójkątne kliny cienia na murawie. Tu: pudło obejmuje to, co kamera widzi
// na ziemi i dolnych trybunach (przycięte do misy stadionu), z zapasem; w ciasnym kadrze TV zostaje ciasne (ostre cienie
// zawodników), rozmiar kwantowany z histerezą, środek przyciągany do teksela mapy (bez migotania krawędzi cieni przy panoramie).
// UWAGA (jedno miejsce na pudło cienia słońca): stara scena i stadiony poza meczem używają stadion3d.objmijCieniemBoisko
// (stałe pudło: boisko + 6 m); ta funkcja jest dla sceny meczu z ruchomą kamerą i pasem przed trybunami. Nie dodawać trzeciej —
// rozszerzać jedną z tych dwóch.
import * as THREE from "three";

export interface CienSlonca { /** wywołać po ustawieniu kamery kadru, przed renderem */ klatka: (kam: THREE.PerspectiveCamera) => void; /** półwymiary pudła [m] */ pol: () => [number, number] }

const _r = new THREE.Vector3(), _p = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
const NDC: [number, number][] = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [0, 0]];

/**
 * `misa` — półwymiary prostokąta misy stadionu [m] (boisko + trybuny), `odleglosc` — odległość słońca od celu (zapas na dach),
 * `min` — najmniejsza połowa pudła, `krok` — kwant rozmiaru [m]. MODEL: wysokość odbiorników 0 i 18 m (murawa, dolne rzędy).
 */
export function cienSlonca(sl: THREE.DirectionalLight, o: { misa: [number, number]; odleglosc?: number; min?: number; krok?: number }): CienSlonca {
  const kam = sl.shadow.camera as THREE.OrthographicCamera;
  const off = sl.position.clone().sub(sl.target.position).normalize();
  const D = o.odleglosc ?? 260, MIN = o.min ?? 30, KROK = o.krok ?? 6;
  kam.near = 1; kam.far = D * 2 + 60;
  // osie układu światła tak jak w lookAt kamery cienia (z = od celu do światła)
  _z.copy(off); _x.crossVectors(_up, _z).normalize(); _y.crossVectors(_z, _x);
  let hx = 0, hy = 0;
  const pkt: THREE.Vector3[] = []; for (let i = 0; i < NDC.length * 2; i++) pkt.push(new THREE.Vector3());
  return {
    pol: () => [hx, hy],
    klatka: (k) => {
      k.updateMatrixWorld(); const [X, Z] = o.misa; let n = 0, minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
      for (const [sx, sy] of NDC) {
        _r.set(sx, sy, 0.5).unproject(k).sub(k.position).normalize();
        if (_r.y < -1e-3) { const t = -k.position.y / _r.y; _p.copy(k.position).addScaledVector(_r, t); }
        else { _r.y = 0; if (_r.lengthSq() < 1e-6) _r.set(0, 0, -1); _p.copy(k.position).addScaledVector(_r.normalize(), 400); }
        _p.x = Math.max(-X, Math.min(X, _p.x)); _p.z = Math.max(-Z, Math.min(Z, _p.z));
        pkt[n++].set(_p.x, 0, _p.z); pkt[n++].set(_p.x, 18, _p.z);
        minX = Math.min(minX, _p.x); maxX = Math.max(maxX, _p.x); minZ = Math.min(minZ, _p.z); maxZ = Math.max(maxZ, _p.z);
      }
      // środek pudła: środek widocznego prostokąta na ziemi
      const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
      let ax = 0, ay = 0; const c = _p.set(cx, 0, cz);
      for (let i = 0; i < n; i++) { const q = pkt[i]; const dx = q.x - c.x, dy = q.y - c.y, dz = q.z - c.z;
        ax = Math.max(ax, Math.abs(dx * _x.x + dy * _x.y + dz * _x.z)); ay = Math.max(ay, Math.abs(dx * _y.x + dy * _y.y + dz * _y.z)); }
      const kw = (v: number, ob: number) => { const w = Math.max(MIN, Math.ceil((v + 4) / KROK) * KROK); return w > ob || w < ob * 0.75 ? w : ob; }; // histereza
      const nx = kw(ax, hx), ny = kw(ay, hy);
      if (nx !== hx || ny !== hy) { hx = nx; hy = ny; kam.left = -hx; kam.right = hx; kam.top = hy; kam.bottom = -hy; kam.updateProjectionMatrix(); }
      // przyciąganie środka do siatki tekseli w układzie światła
      const tx = (2 * hx) / sl.shadow.mapSize.x, ty = (2 * hy) / sl.shadow.mapSize.y;
      const u = c.dot(_x), v = c.dot(_y); c.addScaledVector(_x, Math.round(u / tx) * tx - u).addScaledVector(_y, Math.round(v / ty) * ty - v);
      sl.target.position.copy(c); sl.position.copy(c).addScaledVector(off, D);
    },
  };
}
