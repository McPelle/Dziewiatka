// TKANINY CYWILNE (P9 r2, pkt 61) — faktura ubrań osób spoza boiska: garnitur prezesa / rzecznika / dziennikarza (wełna w splocie
// skośnym), sweter i bluza kibica (dzianina w prążek z oczkami), dres i kurtka sztabu (gładka dzianina poliestrowa w drobny prążek).
// Proceduralnie w przeglądarce: kafel 128 × 128 px (mapa normalnych + szorstkość), raz na rodzaj, wspólny dla wszystkich postaci —
// kilka kB pamięci GPU, bez plików i bez zdjęć. Tylko standardowe mapy materiału (normalMap, roughnessMap) — BEZ wstrzykiwania
// shaderów, więc działa tak samo w WebGL i w WebGPU; w trybie lekkim (Lambert) nic nie robi (60 kl./s na telefonie).
import * as THREE from "three";
import type { RolaOsoby } from "../../../engine/dna";

export type TkaninaCywilna = "welna" | "dzianina" | "dres";
/** faktury wnętrz (sala konferencyjna, szatnia): drewno ławek i stołów, tynk ścian */
export type Faktura = TkaninaCywilna | "drewno" | "tynk";

const N = 128;
/** powtórzenia kafla na UV modelu cywila (cała postać w kwadracie UV 0..1) */
const POWT: Record<Faktura, number> = { welna: 30, dzianina: 18, dres: 34, drewno: 2, tynk: 3 };
/** siła mapy normalnych: dzianina swetra najwyraźniejsza, dres prawie gładki */
const SILA: Record<Faktura, number> = { welna: 0.35, dzianina: 0.8, dres: 0.22, drewno: 0.3, tynk: 0.25 };
/** szorstkość: wełna i dzianina matowe, poliester dresu lekko lśni */
const SZORSTKOSC: Record<Faktura, [number, number]> = { welna: [0.72, 0.9], dzianina: [0.85, 0.98], dres: [0.5, 0.64], drewno: [0.42, 0.68], tynk: [0.88, 0.98] };

/** Szum wartości kafelkowalny (zawija się na brzegach kafla) — ziarnistość włókien. */
function szum(x: number, y: number, ziarno: number): number {
  let h = (((x & (N - 1)) * 73856093) ^ ((y & (N - 1)) * 19349663) ^ ziarno) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Wysokość splotu w punkcie kafla (0..1) — okresy dzielą 128, więc kafel jest ciągły. */
export function wysokoscSplotu(r: Faktura, x: number, y: number): number {
  const n = szum(x, y, r === "welna" ? 11 : r === "dzianina" ? 23 : r === "drewno" ? 41 : r === "tynk" ? 53 : 37);
  if (r === "drewno") {
    // słoje wzdłuż deski (oś X kafla), lekko falujące; pory jako drobny szum
    const s = Math.sin((y / 16 + 0.12 * Math.sin((x / 64) * Math.PI * 2)) * Math.PI * 2) * 0.5 + 0.5;
    return s * 0.75 + n * 0.25;
  }
  if (r === "tynk") {
    // tynk: szum wygładzony (średnia z sąsiadów) — nierówna, matowa ściana
    let a = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) a += szum(x + i, y + j, 53);
    return a / 25 * 0.8 + n * 0.2;
  }
  if (r === "welna") {
    // splot skośny (diagonal): pasma pod 45°, co 8 px; delikatny włos
    const d = Math.sin(((x + y) / 8) * Math.PI * 2) * 0.5 + 0.5;
    return d * 0.65 + n * 0.35;
  }
  if (r === "dzianina") {
    // prążek 2×2 (kolumny oczek co 16 px) i oczka w kształcie „V” co 8 px w pionie
    const kol = Math.abs(Math.sin((x / 16) * Math.PI * 2));
    const ox = (x % 8) / 8 - 0.5, oy = ((y + (Math.floor(x / 8) % 2) * 4) % 8) / 8;
    const oczko = 1 - Math.min(1, Math.abs(Math.abs(ox) * 2 - oy) * 2.2);
    return kol * 0.55 + oczko * 0.3 + n * 0.15;
  }
  // dres: drobny poziomy prążek co 4 px, gładki
  return (Math.sin((y / 4) * Math.PI * 2) * 0.5 + 0.5) * 0.7 + n * 0.3;
}

/** Piksele mapy normalnych (RGBA) i szorstkości (G — kanał czytany przez roughnessMap). Czysta funkcja (tester bez przeglądarki). */
export function pikseleTkaniny(r: Faktura): { normalne: Uint8ClampedArray; szorstkosc: Uint8ClampedArray } {
  const h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = wysokoscSplotu(r, x, y);
  const at = (x: number, y: number) => h[((y + N) % N) * N + ((x + N) % N)];
  const normalne = new Uint8ClampedArray(N * N * 4), szorstkosc = new Uint8ClampedArray(N * N * 4);
  const [r0, r1] = SZORSTKOSC[r];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * 2.2, dy = (at(x, y + 1) - at(x, y - 1)) * 2.2;
    const l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
    normalne[i] = (-dx / l * 0.5 + 0.5) * 255; normalne[i + 1] = (dy / l * 0.5 + 0.5) * 255; normalne[i + 2] = (1 / l * 0.5 + 0.5) * 255; normalne[i + 3] = 255;
    // w zagłębieniach splotu bardziej matowo (więcej rozproszenia), na grzbietach nitek gładziej
    const s = r0 + (r1 - r0) * (1 - at(x, y));
    szorstkosc[i] = 255; szorstkosc[i + 1] = s * 255; szorstkosc[i + 2] = 255; szorstkosc[i + 3] = 255;
  }
  return { normalne, szorstkosc };
}

const _tex = new Map<string, { n: THREE.Texture; r: THREE.Texture }>();
function tekstury(r: Faktura, powt = POWT[r]) {
  const kl = `${r}:${powt}`; let t = _tex.get(kl);
  if (t || typeof document === "undefined") return t ?? null;
  const { normalne, szorstkosc } = pikseleTkaniny(r);
  const zrob = (px: Uint8ClampedArray) => {
    const c = document.createElement("canvas"); c.width = c.height = N;
    c.getContext("2d")!.putImageData(new ImageData(px as unknown as Uint8ClampedArray<ArrayBuffer>, N, N), 0, 0);
    const x = new THREE.CanvasTexture(c); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(powt, powt);
    x.colorSpace = THREE.NoColorSpace; x.anisotropy = 4; return x;
  };
  t = { n: zrob(normalne), r: zrob(szorstkosc) }; _tex.set(kl, t);
  return t;
}

/** Rodzaj tkaniny z roli osoby i odzieży: sztab w odzieży klubowej — dres; kibic — sweter/bluza; prezes, dziennikarz… — garnitur. */
export function tkaninaDlaRoli(rola: RolaOsoby | undefined, odziezKlubowa: boolean): TkaninaCywilna {
  if (odziezKlubowa || rola === "sztab" || rola === "steward") return "dres";
  if (rola === "kibic") return "dzianina";
  return "welna";
}

/** Nakłada fakturę ubrania cywilnego (bez zmian shadera — WebGPU bez przejścia na WebGL). Poziom lekki zostaje gładki jak koszulki zawodników: z kilku metrów oczko splotu jest drobniejsze niż piksel i na koszulkach
 *  operatorów i fotoreporterów robiły się z niego falki jak poziomice na mapie (JL1). */
export function nalozTkanineCywilna(m: THREE.Material | undefined | null, r: TkaninaCywilna): void { if (!(m instanceof THREE.MeshLambertMaterial)) nalozFakture(m, r); }

/** Faktura powierzchni (tkanina, drewno, tynk) — `powt` powtórzeń kafla na ściance bryły (UV 0..1). Tylko MeshStandardMaterial. */
export function nalozFakture(m: THREE.Material | undefined | null, r: Faktura, powt?: number): void {
  if (m instanceof THREE.MeshLambertMaterial && !(m.userData as { tkaninaC?: string }).tkaninaC) { // P16: tryb lekki — tylko mapa normalnych (połowa siły)
    const t = tekstury(r, powt); if (!t) return;
    m.normalMap = t.n; m.normalScale = new THREE.Vector2(SILA[r] * 0.5, SILA[r] * 0.5); (m.userData as { tkaninaC?: string }).tkaninaC = r; m.needsUpdate = true; return;
  }
  if (!(m instanceof THREE.MeshStandardMaterial) || (m.userData as { tkaninaC?: string }).tkaninaC) return;
  const t = tekstury(r, powt); if (!t) return;
  m.normalMap = t.n; m.normalScale = new THREE.Vector2(SILA[r], SILA[r]);
  m.roughnessMap = t.r; m.roughness = 1; m.metalness = 0;
  (m.userData as { tkaninaC?: string }).tkaninaC = r; m.needsUpdate = true;
}
