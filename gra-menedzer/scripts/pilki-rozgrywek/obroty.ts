// Dobór obrotu wzoru piłki: cztery pola znaków (u = 0, ¼, ½, ¾ przy równiku) mają wypaść w jasnym miejscu wzoru.
// Uruchomienie: npx tsx scripts/pilki-rozgrywek/obroty.ts → zapisuje src/engine/pilkaRozgrywek/obroty.ts (deterministyczne).
import { writeFileSync } from "fs";
import { tloMalarza } from "../../src/engine/pilkaRozgrywek/malowanie";
const WZ = ["trojfala", "skrzydla", "szprychy", "romby", "geometria", "linie", "zellij", "klasyczny", "szlif", "mimas", "jubileusz", "odlamki", "cyklon", "gwiazdy", "fale", "smigla", "pierscienie", "platki", "szewrony", "wiry", "luski", "arlekin", "blyskawice", "splot", "plaster", "wstegi", "fasety", "warstwy", "koronka", "szyb", "parzenica", "korona", "kanciasta", "lukowa", "topografia", "polewa", "kola"] as const;
let h = 12345; const los = () => ((h = (Math.imul(h, 1103515245) + 12345) >>> 0) / 4294967296);
type V = [number, number, number]; const P: V[][] = [];
// punkty tarczy (promień 0,34 rad — znak i naklejka) wokół z+, x+, z−, x−
for (const o of [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]] as V[]) { const p: V[] = []; for (let i = 0; i < 40; i++) { const r = 0.34 * Math.sqrt((i + 0.5) / 40), f = i * 2.39996, a = Math.sin(r) * Math.cos(f), b = Math.sin(r) * Math.sin(f) * 0.8, c = Math.sqrt(1 - a * a - b * b); p.push(o[2] ? [a, b, c * o[2]] : [c * o[0], b, a]); } P.push(p); }
const wynik: Record<string, number[][]> = {};
for (const w of WZ) { let naj = -1, K: V[] = []; for (let n = 0; n < 1500; n++) {
  const q = [los() - 0.5, los() - 0.5, los() - 0.5, los() - 0.5], l = Math.hypot(...q) || 1, [a, b, c, d] = q.map((v) => v / l); if (n === 0) { /* pierwszy — bez obrotu */ }
  const M: V[] = n === 0 ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]] : [[1 - 2 * (c * c + d * d), 2 * (b * c + a * d), 2 * (b * d - a * c)], [2 * (b * c - a * d), 1 - 2 * (b * b + d * d), 2 * (c * d + a * b)], [2 * (b * d + a * c), 2 * (c * d - a * b), 1 - 2 * (b * b + c * c)]];
  const j = P.map((p) => p.reduce((s, v) => s + tloMalarza(w, M, ...v), 0) / p.length), oc = 0.5 * Math.min(j[0], j[1]) + 0.2 * Math.min(j[2], j[3]) + 0.15 * (j[0] + j[1]) ; if (oc > naj + 1e-6) { naj = oc; K = M; } }
  wynik[w] = K.map((v) => v.map((x) => Math.round(x * 1e4) / 1e4)); console.log(w.padEnd(12), naj.toFixed(2)); }
writeFileSync(new URL("../../src/engine/pilkaRozgrywek/obroty.ts", import.meta.url), `// Obrót wzoru pod znaki — plik tworzy scripts/pilki-rozgrywek/obroty.ts; kolumny macierzy obrotu.\nimport type { WzorPilki } from "./katalog";\nexport const OBROTY: Partial<Record<WzorPilki, [number, number, number][]>> = {\n${Object.entries(wynik).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join("\n")}\n};\n`);
