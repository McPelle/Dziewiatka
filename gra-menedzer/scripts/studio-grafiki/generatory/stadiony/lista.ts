// Losowa (z ziarna) próbka klubów do macierzy ujęć stadionu: równo ze wszystkich szczebli (Ekstraklasa … klasa C), wszystkie
// województwa. npx tsx scripts/studio-grafiki/generatory/stadiony/lista.ts <plik.json> [ile=50] [ziarno=1]
import { writeFileSync } from "fs";
import { SCIEZKI } from "../../../../src/data/sciezki";
import { wojKlubu } from "../../../../src/engine/regiony";
import { pojemnoscKlubu } from "../../../../src/data/pojemnosci";
const [plik, ileS = "50", ziarnoS = "1"] = process.argv.slice(2);
const ILE = +ileS; let z = (+ziarnoS * 2654435761) >>> 0;
const los = () => { z = (z + 0x6d2b79f5) >>> 0; let t = z; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const POJ: [number, number][] = [[12000, 42000], [4000, 16000], [2500, 9000], [1200, 5000], [700, 3000], [400, 1800], [250, 1200], [150, 800], [100, 600]];
type K = { klub: string; miasto: string; woj: string; poziom: number };
const kl = new Map<string, K>();
for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => { for (const k of l.kluby) { const o = kl.get(k.nazwa); if (!o || o.poziom > i + 1) kl.set(k.nazwa, { klub: k.nazwa, miasto: k.miasto, woj: wojKlubu({ nazwa: k.nazwa, miasto: k.miasto }) ?? "", poziom: i + 1 }); } });
const wg = new Map<number, K[]>(); for (const k of kl.values()) { const p = Math.min(k.poziom, 9); (wg.get(p) ?? wg.set(p, []).get(p)!).push(k); }
const poziomy = [...wg.keys()].sort((a, b) => a - b);
const out: (K & { poj: number; kolejka: number; moj: number })[] = [];
for (let i = 0; out.length < ILE && i < ILE * 20; i++) {
  const p = poziomy[i % poziomy.length], pula = wg.get(p)!; const k = pula[Math.floor(los() * pula.length)];
  if (out.some((o) => o.klub === k.klub)) continue;
  const [a, b] = POJ[p - 1]; const poj = pojemnoscKlubu(k.klub) ?? Math.round((a + (b - a) * los()) / 50) * 50;
  out.push({ ...k, poj, kolejka: Math.floor(los() * 30), moj: los() < 0.5 ? 1 : 0 });
}
writeFileSync(plik, JSON.stringify(out, null, 1));
console.log(`${out.length} klubów (${poziomy.map((p) => `poz.${p}: ${out.filter((o) => Math.min(o.poziom, 9) === p).length}`).join(", ")})`);
