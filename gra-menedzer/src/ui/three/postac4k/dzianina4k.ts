// Dzianina czapki zimowej 4K (sesja 5, agent F): splot generowany w grze (bez plików, offline, identyczny na każdym urządzeniu) —
// mapa normalnych i okluzji w układzie UV kopuły czapki (karty.czapkaZimowaGlowy): u — obwód (1 = cała głowa), v — od brzegu
// (0–0,25 otok, 0,25–1 korpus do czubka). Otok: ściągacz 1×1 w prążek (kolumny oczek prawych wypukłe, lewych wklęsłe).
// Korpus: dżersej — oczka „V” (dwie skośne nóżki pętli), rzędy zachodzą na siebie, kolumny zbiegają się ku czubkowi jak gubione
// oczka w prawdziwej czapce. 128 kolumn na obwód (~4,5 mm na oczko na głowie 58 cm), 48 rzędów korpusu.
// Rozdzielczość ze źródła 4K (zrodlo4k: 4096 × 1024 na profilu 4K; wysoki 2048 × 512, słaby 1024 × 256 — bez map, Lambert).
import * as THREE from "three";
import { naTelefonie } from "../../jakosc4k/pamiecKarty";

export const KOLUMNY_DZIANINY = 128, RZEDY_KORPUSU = 48, RZEDY_OTOKU = 6;
/** Udział otoku w osi v mapy (reszta — korpus). */
export const V_OTOKU = 0.25;

const pamiec = new Map<number, { normalne: THREE.DataTexture; okluzja: THREE.DataTexture }>();
function los(z: number) { return () => { z |= 0; z = (z + 0x6d2b79f5) | 0; let t = Math.imul(z ^ (z >>> 15), 1 | z); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Pole wysokości dzianiny W × H (0..1), okresowe w u. Czyste — do testu. */
export function poleDzianiny(W: number, H: number): Float32Array {
  const h = new Float32Array(W * H), r = los(41017);
  // drobna nierówność przędzy: wysokość i przesunięcie każdego oczka (kolumna × rząd), stałe ziarno
  const NK = KOLUMNY_DZIANINY, NR = RZEDY_KORPUSU + RZEDY_OTOKU + 2, wysO = new Float32Array(NK * NR).map(() => 0.85 + 0.3 * r()), przes = new Float32Array(NK * NR).map(() => (r() - 0.5) * 0.08);
  const hOtok = Math.round(H * V_OTOKU);
  for (let y = 0; y < H; y++) {
    const otok = y < hOtok;
    // rząd (ciągły) i pozycja w rzędzie
    const fr = otok ? (y + 0.5) / hOtok * RZEDY_OTOKU : ((y - hOtok) + 0.5) / (H - hOtok) * RZEDY_KORPUSU;
    for (let x = 0; x < W; x++) {
      const fk = (x + 0.5) / W * NK, k = Math.floor(fk), tx = fk - k; let v = 0;
      if (otok) {
        // ściągacz 1×1: oczka prawe (wypukłe kolumny, pętle w rzędach) na zmianę z lewymi (rowek); kolumna = pół okresu
        const kk = Math.floor(fk * 2), t2 = fk * 2 - kk, prawe = (kk & 1) === 0, rz = Math.floor(fr), ty = fr - rz;
        const id = ((kk >> 1) % NK) * NR + Math.min(NR - 1, rz);
        if (prawe) { const pr = Math.sin(Math.PI * t2); v = Math.pow(pr, 0.7) * (0.82 + 0.18 * Math.sin(Math.PI * ty)) * wysO[id]; } // wypukła kolumna z pętlami rzędów
        else v = 0.12 * Math.sin(Math.PI * t2) * (0.5 + 0.5 * Math.cos(2 * Math.PI * ty)); // rowek: poprzeczne łuki oczek lewych
      } else {
        // dżersej: oczko = „V” z dwóch nóżek; nóżki zbiegają się ku dołowi (ku brzegowi), sąsiednie rzędy zachodzą na siebie
        const rz0 = Math.floor(fr);
        for (let dr = -1; dr <= 1; dr++) {
          const rz = rz0 + dr; if (rz < 0 || rz >= RZEDY_KORPUSU) continue; const ty = fr - rz, id = (k % NK) * NR + RZEDY_OTOKU + 1 + rz, px = tx - 0.5 + przes[id];
          for (const s of [-1, 1]) { // nóżka pętli: elipsa pochylona o ~24° (góra na zewnątrz), środek ćwierć kolumny od osi
            const u = px - s * 0.23, w = ty - 0.5, wz = u * s * 0.407 + w * 0.914, wp = u * 0.914 - w * s * 0.407;
            const d = (wp / 0.17) ** 2 + (wz / 0.58) ** 2; if (d < 1) v = Math.max(v, Math.sqrt(1 - d) * wysO[id]);
          }
        }
      }
      h[y * W + x] = Math.min(1, v);
    }
  }
  return h;
}

/** Mapy dzianiny (współdzielone przez wszystkie czapki): normalne (tangent space) i okluzja (kanał R). `W` — szerokość (obwód). */
export function mapyDzianiny(W: number): { normalne: THREE.DataTexture; okluzja: THREE.DataTexture } {
  W = Math.max(256, Math.min(naTelefonie(4096, 2048), Math.round(W))); const z = pamiec.get(W); if (z) return z;
  const H = Math.max(64, Math.round(W / 4)), h = poleDzianiny(W, H), nor = new Uint8Array(new ArrayBuffer(W * H * 4)), ao = new Uint8Array(new ArrayBuffer(W * H * 4));
  // nachylenie w jednostkach kolumny (niezależne od rozdzielczości): ten sam relief na 4K i 2K
  const sx = W / KOLUMNY_DZIANINY, sy = (H * (1 - V_OTOKU)) / RZEDY_KORPUSU, sila = 0.55;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const xm = (x - 1 + W) % W, xp = (x + 1) % W, ym = Math.max(0, y - 1), yp = Math.min(H - 1, y + 1);
    const dx = (h[y * W + xp] - h[y * W + xm]) * sx * 0.5 * sila, dy = (h[yp * W + x] - h[ym * W + x]) * sy * 0.5 * sila;
    let nx = -dx, ny = -dy, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * W + x) * 4; nor[i] = Math.round((nx * 0.5 + 0.5) * 255); nor[i + 1] = Math.round((ny * 0.5 + 0.5) * 255); nor[i + 2] = Math.round((nz * 0.5 + 0.5) * 255); nor[i + 3] = 255;
    const a = Math.round((0.42 + 0.58 * Math.pow(h[y * W + x], 0.6)) * 255); ao[i] = ao[i + 1] = ao[i + 2] = a; ao[i + 3] = 255; // przestrzenie między oczkami w cieniu
  }
  const tex = (d: Uint8Array<ArrayBuffer>) => { const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };
  const w = { normalne: tex(nor), okluzja: tex(ao) }; pamiec.set(W, w); return w;
}
