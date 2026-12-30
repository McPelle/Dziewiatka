// Test żywych oczu (plan 3.3 i 3.6): wzrok wyprzedza głowę, mruganie w ludzkim tempie, powieka zamyka się szybko i na krótko.
// Użycie: npx tsx scripts/grafika4k/oczy.ts
import { krokMrugania, krokWzroku, nowyMruganie, nowyWzrok } from "../../src/ui/three/twarzMeczu/emocjeMeczu";

let zle = 0; const spr = (ok: boolean, t: string) => { console.log(`${ok ? "✓" : "✗"} ${t}`); if (!ok) zle++; };
const DT = 1 / 60;
// piłka przeskakuje o 26° w bok: czas dojścia do 90% drogi — oko (sakkada) i głowa (wygładzanie jak pilkarzModel.patrzNaPilke, 9/s, albo zbliżenie, 4/s)
{ const w = nowyWzrok(7); let oko = -1, g9 = 0, g4 = 0, t9 = -1, t4 = -1; const cel = 0.45;
  for (let i = 0; i < 240; i++) { krokWzroku(w, DT, { yaw: cel, pitch: 0 }, { wpatrzenie: 1 }); g9 += (cel - g9) * (1 - Math.exp(-DT * 9)); g4 += (cel - g4) * (1 - Math.exp(-DT * 4)); const t = (i + 1) * DT; if (oko < 0 && w.yaw > cel * 0.9) oko = t; if (t9 < 0 && g9 > cel * 0.9) t9 = t; if (t4 < 0 && g4 > cel * 0.9) t4 = t; }
  spr(oko > 0 && oko < 0.13, `oko dochodzi do piłki w ${Math.round(oko * 1000)} ms`); spr(t9 - oko > 0.12, `głowa po oku: ${Math.round((t9 - oko) * 1000)} ms w planie średnim, ${Math.round((t4 - oko) * 1000)} ms w zbliżeniu`); }
// mruganie: 40 osób po 3 minuty, spokój i zmęczenie
for (const [nz, e, od, d2] of [["spokój", {}, 2.2, 6.5], ["zmęczenie", { zmeczenie: 1 }, 1.4, 5.5]] as const) { let ile = 0, zamk = 0, dl = 0, n = 0;
  for (let o = 0; o < 40; o++) { const m = nowyMruganie(o * 13 + 1); let pop = false; for (let i = 0; i < 180 / DT; i++) { const z = krokMrugania(m, DT, 10 + (o * 5) % 13, e); const t = z > 0.5; if (t && !pop) ile++; if (t) { zamk++; dl += DT; } pop = t; n++; } }
  const co = (n * DT) / ile, jedno = dl / ile; spr(co > od && co < d2, `${nz}: mrugnięcie co ${co.toFixed(1)} s`); spr(jedno > 0.04 && jedno < 0.25, `${nz}: oko zamknięte ${Math.round(jedno * 1000)} ms, ${(100 * zamk / n).toFixed(1)}% czasu`); }
process.exit(zle ? 1 : 0);
