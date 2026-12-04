// Audyt 2026 — kwoty transferów wg szczebla klubu kupującego (mediana / p90 / max) po N dniach gry. Do porównań przed/po.
//   npx tsx scripts/audyt-2026/transfery.ts <ziarno> <sciezkaId> <poziom> [dni=420]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, nowySezon } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";

const [zi = "1", sid = "krakow-i", poz = "5", dniS = "420"] = process.argv.slice(2);
ustawZiarno(Number(zi) >>> 0);
const log = console.log; console.log = () => {}; console.warn = () => {};
const sc = SCIEZKI.find((x) => x.id === sid) ?? SCIEZKI[0];
const s = nowaGra("Jan Audytor", sc);
const lg = s.ligi[Math.min(Number(poz), s.ligi.length) - 1];
rozpocznijKariere(s, lg.kluby[Number(zi) % lg.kluby.length]);
for (let i = 0; i < Number(dniS); i++) { if (s.koniecSezonu) nowySezon(s); dalejDzien(s); }
console.log = log;
const poziomWg = new Map<string, number>(); for (const k of Object.values(s.kluby)) poziomWg.set(k.nazwa, k.poziom);
const r = s.rejTr!; const TYPY = ["kupno", "wolny", "wypozyczenie", "powrot", "klauzula", "bosman", "koniec", "rozwiazanie", "akademia", "testy", "wyroznienie", "skauting", "umowaWstepna", "ekwiwalent", "nowy", "transfer", "zgoda"];
const wg: Record<string, number[]> = {};
for (const w of r.w) { const kw = w[11]; if (!kw || kw <= 0) continue; const doN = r.kluby[w[9]]; const p = poziomWg.get(doN) ?? 0; const kl = `${p}|${TYPY[w[10]] ?? w[10]}`; (wg[kl] ??= []).push(kw); }
const med = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
const kw = (a: number[], q: number) => { const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(b.length * q))]; };
for (const k of Object.keys(wg).sort((a, b) => Number(a.split("|")[0]) - Number(b.split("|")[0]))) console.log(k.padEnd(18), "n", String(wg[k].length).padStart(4), "med", String(med(wg[k])).padStart(9), "p90", String(kw(wg[k], 0.9)).padStart(9), "max", Math.max(...wg[k]));
