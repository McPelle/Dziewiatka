// Parser BVH i kinematyka prosta (czysty TS) — potok ruchu nowego meczu 3D (etap 4).
// Źródła ruchu (KROK 0, docs/ARCHITEKTURA_MECZ3D.md sekcja 5): CMU Graphics Lab (konwersja BVH B. Hahne — bez dodatkowych
// ograniczeń; CMU: wolno w produktach, nie wolno odsprzedawać surowych danych), ACCAD (CC BY 3.0), 100STYLE (CC BY 4.0).
// Kąty Eulera BVH w kolejności kanałów (CMU: Z, Y, X); pozycje w jednostkach pliku — skala liczona z wysokości postaci.
export type Kw = [number, number, number, number]; // kwaternion [x, y, z, w]
export type W3 = [number, number, number];
export interface StawBvh { nazwa: string; rodzic: number; offset: W3; kanaly: string[]; /** indeks pierwszego kanału w klatce */ k0: number }
export interface Bvh { stawy: StawBvh[]; klatki: Float32Array[]; dt: number }

export function parsujBvh(tekst: string): Bvh {
  const tok = tekst.split(/\s+/).filter(Boolean); let i = 0;
  const stawy: StawBvh[] = []; const stos: number[] = []; let kan = 0;
  if (tok[i++] !== "HIERARCHY") throw new Error("BVH: brak HIERARCHY");
  while (i < tok.length && tok[i] !== "MOTION") {
    const t = tok[i++];
    if (t === "ROOT" || t === "JOINT") {
      const nazwa = tok[i++]; stawy.push({ nazwa, rodzic: stos.length ? stos[stos.length - 1] : -1, offset: [0, 0, 0], kanaly: [], k0: 0 });
    } else if (t === "End") { i++; stawy.push({ nazwa: "_koniec", rodzic: stos[stos.length - 1], offset: [0, 0, 0], kanaly: [], k0: 0 }); }
    else if (t === "{") stos.push(stawy.length - 1);
    else if (t === "}") stos.pop();
    else if (t === "OFFSET") { stawy[stawy.length - 1].offset = [+tok[i++], +tok[i++], +tok[i++]]; }
    else if (t === "CHANNELS") { const n = +tok[i++]; const s = stawy[stawy.length - 1]; s.k0 = kan; for (let k = 0; k < n; k++) s.kanaly.push(tok[i++]); kan += n; }
  }
  i++; // MOTION
  i++; const nKl = +tok[i++]; // Frames: N
  i += 2; const dt = +tok[i++]; // Frame Time: x
  const klatki: Float32Array[] = [];
  for (let f = 0; f < nKl; f++) { const k = new Float32Array(kan); for (let c = 0; c < kan; c++) k[c] = +tok[i++]; klatki.push(k); }
  return { stawy, klatki, dt };
}

// ——— kwaterniony ———
export const kwMnoz = (a: Kw, b: Kw): Kw => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export const kwOs = (os: W3, kat: number): Kw => { const s = Math.sin(kat / 2); return [os[0] * s, os[1] * s, os[2] * s, Math.cos(kat / 2)]; };
export const kwObroc = (q: Kw, v: W3): W3 => {
  const [x, y, z, w] = q, ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2];
  return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x];
};
const OS: Record<string, W3> = { X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1] };

/** Rotacje lokalne stawów w klatce (kolejność kanałów jak w pliku) i pozycja korzenia. */
export function pozaKlatki(b: Bvh, f: number): { rot: Kw[]; korzen: W3 } {
  const k = b.klatki[f]; const rot: Kw[] = []; let korzen: W3 = [0, 0, 0];
  for (const s of b.stawy) {
    let q: Kw = [0, 0, 0, 1]; const pos: W3 = [0, 0, 0];
    s.kanaly.forEach((c, j) => {
      const v = k[s.k0 + j];
      if (c.endsWith("position")) pos["XYZ".indexOf(c[0])] = v;
      else q = kwMnoz(q, kwOs(OS[c[0]], (v * Math.PI) / 180));
    });
    if (s.rodzic < 0) korzen = pos;
    rot.push(q);
  }
  return { rot, korzen };
}

/** Kinematyka prosta: pozycje globalne stawów [jednostki pliku] w klatce. */
export function pozycjeKlatki(b: Bvh, f: number): W3[] {
  const { rot, korzen } = pozaKlatki(b, f);
  const glob: Kw[] = [], poz: W3[] = [];
  b.stawy.forEach((s, j) => {
    if (s.rodzic < 0) { glob.push(rot[j]); poz.push([korzen[0] + s.offset[0], korzen[1] + s.offset[1], korzen[2] + s.offset[2]]); return; }
    const pq = glob[s.rodzic], pp = poz[s.rodzic], o = kwObroc(pq, s.offset);
    poz.push([pp[0] + o[0], pp[1] + o[1], pp[2] + o[2]]); glob.push(kwMnoz(pq, rot[j]));
  });
  return poz;
}

/** Indeks stawu po nazwie (CMU: Hips, LeftUpLeg, LeftLeg, LeftFoot, LeftToeBase, RightUpLeg …, Spine, Neck, Head). */
export const staw = (b: Bvh, n: string) => b.stawy.findIndex((s) => s.nazwa === n);
