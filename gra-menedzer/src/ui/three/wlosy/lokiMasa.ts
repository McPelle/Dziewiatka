// Zwarta masa loków (afro, kręcone) na głowie postaci 4K: tekstura wysokości włosów, kafelkowana bez szwu, liczona w przeglądarce (0 bajtów w paczce).
// Fryzurę tworzy nieprzezroczysty rdzeń i kilka powłok tej samej bryły coraz wyżej nad głową (karty.ts → masaLokow). Powłoka na wysokości s pokazuje tylko te miejsca,
// w których włos sięga wyżej niż s — loki mają głębię i cień między sobą, a między nimi nie widać skóry ani tła. Pojedyncze sprężynki rosną dopiero na brzegu masy.
// Kanały: R — wysokość włosa 0..1, G — jasność (każdy włos inna), B — kierunek włosa na powierzchni (kąt 0..π), do połysku wzdłuż włosa.
import { pora, oddechKroku, poraP, miejsce } from "../../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce(), kL3_ = miejsce(), kL4_ = miejsce(), kL5_ = miejsce(), kL6_ = miejsce();
import * as THREE from "three";

/** „drobne” — afro: ciasne sprężynki 2–4 mm; „duze” — kręcone: pasma 2–3 mm z kilku włosów, zwoje 8–16 mm. `bok` — bok kafelka [m]. */
export const LOKI_MASY = { drobne: { bok: 0.036, n: 1500, r: [0.0010, 0.0022], wlosow: 1, wlos: 0.00034, luk: [3.2, 6.6] }, duze: { bok: 0.072, n: 520, r: [0.0036, 0.0078], wlosow: 8, wlos: 0.00036, luk: [2.2, 4.4] } } as const;
export type LokiMasy = keyof typeof LOKI_MASY;
const pamiec = new Map<LokiMasy, THREE.DataTexture>();

export function teksturaLokow(rodzaj: LokiMasy): THREE.DataTexture {
  const z = pamiec.get(rodzaj); if (z) return z;
  const O = LOKI_MASY[rodzaj], N = 512, px = N / O.bok, H = new Float32Array(N * N), D = new Uint8Array(N * N * 4); let a = 0x51f0a3c7;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = 0; i < N * N; i++) { D[i * 4 + 1] = 110; D[i * 4 + 2] = 128; D[i * 4 + 3] = 255; }
  for (let k = 0; k < O.n; k++) { // jeden lok: łuk spirali z równoległych włosów, w środku najwyżej, końce giną w masie
    const cx = r() * N, cy = r() * N, R0 = (O.r[0] + (O.r[1] - O.r[0]) * r()) * px, a0 = r() * 6.2832, luk = (O.luk[0] + (O.luk[1] - O.luk[0]) * r()) * (r() < 0.5 ? -1 : 1), h0 = 0.35 + 0.65 * Math.pow(k / O.n, 0.8), spl = 0.55 + 0.45 * r(), osX = r() * 3.1416, jasL = r();
    for (let w = 0; w < O.wlosow; w++) { const dr = (w - (O.wlosow - 1) / 2) * O.wlos * px * 0.92 + (r() - 0.5) * 0.6, hw = 1 - 0.30 * Math.pow(Math.abs((w - (O.wlosow - 1) / 2) / Math.max(1, O.wlosow / 2)), 2) - 0.10 * r(), jas = Math.round(255 * Math.min(1, Math.max(0, 0.15 + 0.45 * jasL + 0.45 * r()))), pol = O.wlos * px * 0.5, kr = Math.max(8, Math.ceil(Math.abs(luk) * R0 * 1.3)), ca = Math.cos(osX), sa = Math.sin(osX); let ox = 0, oy = 0;
      for (let i = 0; i <= kr; i++) { const t = i / kr, f = a0 + luk * t, rr = R0 * (1 - 0.28 * t) + dr, ex = Math.cos(f) * rr, ey = Math.sin(f) * rr * spl, x = cx + ex * ca - ey * sa, y = cy + ex * sa + ey * ca, h = h0 * hw * (0.45 + 0.55 * Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.94))))), kat = Math.round(((Math.atan2(y - oy, x - ox) / Math.PI + 2) % 1) * 255); ox = x; oy = y; if (!i) continue;
        for (let dy = -Math.ceil(pol); dy <= Math.ceil(pol); dy++) for (let dx = -Math.ceil(pol); dx <= Math.ceil(pol); dx++) { const px0 = Math.round(x) + dx, py0 = Math.round(y) + dy, d = Math.hypot(px0 - x, py0 - y) / (pol + 0.5); if (d > 1) continue; const hp = h * (1 - 0.22 * d * d), j = (((py0 % N) + N) % N) * N + (((px0 % N) + N) % N); if (hp > H[j]) { H[j] = hp; D[j * 4 + 1] = jas; D[j * 4 + 2] = kat; } } } } }
  for (let i = 0; i < N * N; i++) D[i * 4] = Math.round(255 * Math.min(1, H[i]));
  const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; t.userData.wspolna = true; t.needsUpdate = true;
  pamiec.set(rodzaj, t); return t;
}
/** teksturaLokow w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function teksturaLokowKroki(rodzaj: LokiMasy): Promise<THREE.DataTexture> {
  const z = pamiec.get(rodzaj); if (pora()) await oddechKroku(); if (z) return z;
  if (pora()) await oddechKroku(); const O = LOKI_MASY[rodzaj], N = 512, px = N / O.bok, H = new Float32Array(N * N), D = new Uint8Array(N * N * 4); if (pora()) await oddechKroku(); let a = 0x51f0a3c7;
  if (pora()) await oddechKroku(); const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  if (pora()) await oddechKroku(); for (let i = 0; i < N * N; i++) { if (poraP(kL0_)) await oddechKroku();  D[i * 4 + 1] = 110; D[i * 4 + 2] = 128; D[i * 4 + 3] = 255; }
  if (pora()) await oddechKroku(); for (let k = 0; k < O.n; k++) { if (poraP(kL5_)) await oddechKroku();  // jeden lok: łuk spirali z równoległych włosów, w środku najwyżej, końce giną w masie
    const cx = r() * N, cy = r() * N, R0 = (O.r[0] + (O.r[1] - O.r[0]) * r()) * px, a0 = r() * 6.2832, luk = (O.luk[0] + (O.luk[1] - O.luk[0]) * r()) * (r() < 0.5 ? -1 : 1), h0 = 0.35 + 0.65 * Math.pow(k / O.n, 0.8), spl = 0.55 + 0.45 * r(), osX = r() * 3.1416, jasL = r();
    if (poraP(kL4_)) await oddechKroku(); for (let w = 0; w < O.wlosow; w++) { if (poraP(kL3_)) await oddechKroku();  const dr = (w - (O.wlosow - 1) / 2) * O.wlos * px * 0.92 + (r() - 0.5) * 0.6, hw = 1 - 0.30 * Math.pow(Math.abs((w - (O.wlosow - 1) / 2) / Math.max(1, O.wlosow / 2)), 2) - 0.10 * r(), jas = Math.round(255 * Math.min(1, Math.max(0, 0.15 + 0.45 * jasL + 0.45 * r()))), pol = O.wlos * px * 0.5, kr = Math.max(8, Math.ceil(Math.abs(luk) * R0 * 1.3)), ca = Math.cos(osX), sa = Math.sin(osX); let ox = 0, oy = 0;
      if (poraP(kL2_)) await oddechKroku(); for (let i = 0; i <= kr; i++) { if (poraP(kL1_)) await oddechKroku();  const t = i / kr, f = a0 + luk * t, rr = R0 * (1 - 0.28 * t) + dr, ex = Math.cos(f) * rr, ey = Math.sin(f) * rr * spl, x = cx + ex * ca - ey * sa, y = cy + ex * sa + ey * ca, h = h0 * hw * (0.45 + 0.55 * Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.94))))), kat = Math.round(((Math.atan2(y - oy, x - ox) / Math.PI + 2) % 1) * 255); ox = x; oy = y; if (!i) continue;
        for (let dy = -Math.ceil(pol); dy <= Math.ceil(pol); dy++) for (let dx = -Math.ceil(pol); dx <= Math.ceil(pol); dx++) { const px0 = Math.round(x) + dx, py0 = Math.round(y) + dy, d = Math.hypot(px0 - x, py0 - y) / (pol + 0.5); if (d > 1) continue; const hp = h * (1 - 0.22 * d * d), j = (((py0 % N) + N) % N) * N + (((px0 % N) + N) % N); if (hp > H[j]) { H[j] = hp; D[j * 4 + 1] = jas; D[j * 4 + 2] = kat; } } } } }
  if (pora()) await oddechKroku(); for (let i = 0; i < N * N; i++) { if (poraP(kL6_)) await oddechKroku(); D[i * 4] = Math.round(255 * Math.min(1, H[i])); }
  if (pora()) await oddechKroku(); const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); if (pora()) await oddechKroku(); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (pora()) await oddechKroku(); t.magFilter = THREE.LinearFilter; if (pora()) await oddechKroku(); t.minFilter = THREE.LinearMipmapLinearFilter; if (pora()) await oddechKroku(); t.generateMipmaps = true; if (pora()) await oddechKroku(); t.anisotropy = 4; if (pora()) await oddechKroku(); t.colorSpace = THREE.NoColorSpace; if (pora()) await oddechKroku(); t.userData.wspolna = true; if (pora()) await oddechKroku(); t.needsUpdate = true;
  if (pora()) await oddechKroku(); pamiec.set(rodzaj, t); if (pora()) await oddechKroku(); return t;
}
/** Fryzura z masą loków (powłoki): rodzaj wzoru albo null. */
export const masaLokowStylu = (styl: string | null | undefined): LokiMasy | null => (styl === "afro" || styl === "afroK" ? "drobne" : styl === "kreconeM" ? "duze" : null);
