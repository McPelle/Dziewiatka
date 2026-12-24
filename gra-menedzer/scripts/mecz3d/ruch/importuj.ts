// Import klipów ruchu (KROK 0: tylko biblioteki z licencją pozwalającą na użycie w grze — docs/ARCHITEKTURA_MECZ3D.md §5)
// → baza motion matchingu public3d/ruch/baza-cmu.json (cechy klatek + pozycje stóp i bioder do kontroli poślizgu).
//   npx tsx scripts/mecz3d/ruch/importuj.ts [--cache katalog]
// Źródło: CMU Graphics Lab Motion Capture Database, konwersja BVH B. Hahne (lustro: github.com/una-dinosauria/cmu-mocap).
// „The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.”
// Surowe pliki BVH NIE trafiają do repozytorium (CMU: nie wolno odsprzedawać danych, także w konwersji) — tylko cechy ruchu gry.
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os";
import { parsujBvh, pozycjeKlatki, staw, type W3 } from "../../../src/ui/mecz3d/ruch/bvh";
import { N_CECH, normalizuj } from "../../../src/ui/mecz3d/ruch/dopasowanie";

/** Wybrane klipy CMU (indeks konwersji Hahne'a): bieg, trucht ze zwrotami, start/stop, chód, kopnięcia piłki. */
export const KLIPY: [string, string][] = [
  ["09_01", "bieg"], ["09_02", "bieg"], ["09_03", "bieg"], ["143_01", "bieg"], ["143_03", "start do biegu"], ["143_02", "bieg do zatrzymania"],
  ["16_35", "trucht, skręt"], ["16_36", "trucht, skręt"], ["16_37", "trucht, skręt"], ["16_38", "trucht, skręt"], ["16_08", "bieg, nagłe zatrzymanie"],
  ["104_06", "start truchtu"], ["104_09", "zatrzymanie truchtu"], ["02_01", "chód"],
  ["10_01", "kopnięcie piłki"], ["10_02", "kopnięcie piłki"], ["11_01", "kopnięcie piłki"],
];
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const CACHE = arg("--cache", path.join(os.tmpdir(), "cmu-bvh"));
const GRA = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");

function pobierz(id: string): string {
  fs.mkdirSync(CACHE, { recursive: true });
  const f = path.join(CACHE, id + ".bvh");
  if (!fs.existsSync(f)) {
    const [sub] = id.split("_"); const url = `https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/${sub.padStart(3, "0")}/${id}.bvh`;
    execFileSync("curl", ["-sSf", "-o", f, url]); // przez proxy środowiska; 1 plik na raz
  }
  return fs.readFileSync(f, "utf8");
}

const KROK = 4; // 120 → 30 kl./s
interface Klatka { cechy: number[]; korzen: [number, number, number, number]; stopy: [W3, W3] }

export function klatkiKlipu(tekst: string): { klatki: Klatka[]; dt: number } {
  const b = parsujBvh(tekst);
  const iH = staw(b, "Hips"), iLU = staw(b, "LeftUpLeg"), iRU = staw(b, "RightUpLeg"), iLF = staw(b, "LeftFoot"), iRF = staw(b, "RightFoot"), iHead = staw(b, "Head");
  const P0 = pozycjeKlatki(b, 0); const ys = P0.map((p) => p[1]);
  const skala = 1.75 / ((P0[iHead][1] - Math.min(...ys)) * 1.08); // wysokość postaci (głowa ~ 92% wzrostu) → metry
  const yZiemi = Math.min(...ys);
  const N = Math.floor(b.klatki.length / KROK), dt = b.dt * KROK;
  const pos: W3[][] = []; for (let f = 0; f < N; f++) pos.push(pozycjeKlatki(b, f * KROK).map((p) => [p[0] * skala, (p[1] - yZiemi) * skala, p[2] * skala] as W3));
  const kier = (f: number): [number, number] => { const r = [pos[f][iRU][0] - pos[f][iLU][0], pos[f][iRU][2] - pos[f][iLU][2]]; const l = Math.hypot(r[0], r[1]) || 1; return [-r[1] / l, r[0] / l]; };
  const out: Klatka[] = [];
  for (let f = 0; f < N; f++) {
    const fz = kier(f), prawo: [number, number] = [fz[1], -fz[0]], H = pos[f][iH];
    const lok = (p: W3): W3 => { const dx = p[0] - H[0], dz = p[2] - H[2]; return [dx * prawo[0] + dz * prawo[1], p[1], dx * fz[0] + dz * fz[1]]; };
    const lokV = (a: W3, b2: W3, s: number): W3 => { const dx = (b2[0] - a[0]) / s, dz = (b2[2] - a[2]) / s; return [dx * prawo[0] + dz * prawo[1], (b2[1] - a[1]) / s, dx * fz[0] + dz * fz[1]]; };
    const fa = Math.max(0, f - 1), fb = Math.min(N - 1, f + 1), sdt = (fb - fa) * dt || dt;
    const c: number[] = [...lok(pos[f][iLF]), ...lok(pos[f][iRF]), ...lokV(pos[fa][iLF], pos[fb][iLF], sdt), ...lokV(pos[fa][iRF], pos[fb][iRF], sdt)];
    const vH = lokV(pos[fa][iH], pos[fb][iH], sdt); c.push(vH[0], vH[2]);
    // trajektoria za 1/3, 2/3, 1 s; za końcem klipu — przedłużenie ruchem jednostajnym (prędkość z końca klipu)
    const vk: [number, number] = N > 2 ? [(pos[N - 1][iH][0] - pos[N - 3][iH][0]) / (2 * dt), (pos[N - 1][iH][2] - pos[N - 3][iH][2]) / (2 * dt)] : [0, 0];
    for (const d of [10, 20, 30]) { const g = Math.min(N - 1, f + d), ex = (f + d - g) * dt, pg = pos[g][iH]; const p = lok([pg[0] + vk[0] * ex, pg[1], pg[2] + vk[1] * ex]); c.push(p[0], p[2]); }
    for (const d of [10, 20, 30]) { const g = Math.min(N - 1, f + d), k = kier(g); c.push(k[0] * prawo[0] + k[1] * prawo[1], k[0] * fz[0] + k[1] * fz[1]); }
    out.push({ cechy: c, korzen: [H[0], H[2], fz[0], fz[1]], stopy: [pos[f][iLF], pos[f][iRF]] });
  }
  return { klatki: out, dt };
}

async function main() {
  const klipy: { nazwa: string; zrodlo: string; n: number; dt: number }[] = [];
  const cechy: number[] = [], klip: number[] = [], klatka: number[] = [], koniec: number[] = [], korzen: number[] = [], stopy: number[] = [];
  for (const [id, opis] of KLIPY) {
    try {
      const { klatki, dt } = klatkiKlipu(pobierz(id));
      const ki = klipy.length; klipy.push({ nazwa: `${id} ${opis}`, zrodlo: `CMU ${id} (BVH: B. Hahne)`, n: klatki.length, dt });
      klatki.forEach((k, f) => { cechy.push(...k.cechy); klip.push(ki); klatka.push(f); koniec.push(f >= klatki.length - 1 ? 1 : 0); korzen.push(...k.korzen); stopy.push(...k.stopy[0], ...k.stopy[1]); });
      const vs = klatki.map((k) => Math.hypot(k.cechy[12], k.cechy[13])); console.log(`  ${id} ${opis}: ${klatki.length} klatek, prędkość bioder śr. ${(vs.reduce((a, b) => a + b, 0) / vs.length).toFixed(2)} m/s, maks. ${Math.max(...vs).toFixed(2)}`);
    } catch (e) { console.log(`  ${id}: pominięty (${String(e).slice(0, 80)})`); }
  }
  const n = klip.length, F = new Float32Array(cechy); const { srednia, odch } = normalizuj(F, n);
  const b64 = (a: ArrayBufferView) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString("base64");
  const wynik = { wersja: 1, licencja: "CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), konwersja BVH B. Hahne; NSF EIA-0196217. Zawiera tylko cechy ruchu gry, nie surowe dane.",
    n, nCech: N_CECH, klipy, cechy: b64(F), srednia: Array.from(srednia), odch: Array.from(odch), klip: b64(new Uint16Array(klip)), klatka: b64(new Uint16Array(klatka)), koniec: b64(new Uint8Array(koniec)),
    korzen: b64(new Float32Array(korzen)), stopy: b64(new Float32Array(stopy)) };
  const wyj = path.join(GRA, "public3d/ruch/baza-cmu.json"); fs.mkdirSync(path.dirname(wyj), { recursive: true });
  fs.writeFileSync(wyj, JSON.stringify(wynik));
  console.log(`baza: ${n} klatek, ${klipy.length} klipów → ${path.relative(GRA, wyj)} (${(fs.statSync(wyj).size / 1024).toFixed(0)} kB)`);
}
if (process.argv[1]?.includes("importuj")) void main();
