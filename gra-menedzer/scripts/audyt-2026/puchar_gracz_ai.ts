// Diagnostyka (audyt r7): npx tsx scripts/audyt-2026/puchar_gracz_ai.ts [sezony=6] [poziom=1] — STS PP: klub gracza bez decyzji vs kluby AI ligi.
// Pomiar: jak daleko w STS PP dochodzi klub gracza (bez decyzji) vs kluby AI tej samej siły (Ekstraklasa).
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra, silaKlubu } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
const N = Number(process.argv[2] ?? 6), poziom = Number(process.argv[3] ?? 1);
console.warn = () => {}; const log = console.log; console.log = () => {};
let gracz = 0, ai = 0, aiN = 0, wygrGracz = 0, wygrAI = 0, mecze = 0, wygraneM = 0;
const out: string[] = [];
for (let i = 0; i < N; i++) {
  ustawZiarno(9100 + i * 7);
  const s = nowaGra("Pomiar", SCIEZKI.find((x) => x.id === "krakow-i")!);
  const liga = s.ligi[poziom - 1]; const kl = [...liga.kluby].sort();
  const id = kl[(i * 5) % kl.length]; rozpocznijKariere(s, id);
  let d = 0; while (!s.koniecSezonu && d < 400) { if (s.zwolniony) break; dalejDzien(s); d++; }
  const p = s.puchar!; const hist = p.historia ?? [];
  // ostatnia runda, w której klub grał
  const runda = (k: string) => { let r = -1; hist.forEach((h, j) => { if (h.faza === "glowny" && h.pary.some((x) => x.dom === k || x.gosc === k)) r = j; }); return r; };
  const zdob = p.zdobywcaGlowny ?? p.zdobywcaAI;
  const rg = runda(id); gracz += rg; if (zdob === id) wygrGracz++;
  for (const k of liga.kluby) if (k !== id) { ai += runda(k); aiN++; if (zdob === k) wygrAI++; }
  for (const x of p.sciezka ?? []) { mecze++; if (x.awans) wygraneM++; }
  out.push(`${s.kluby[id].nazwa}: runda ${rg}, ścieżka ${(p.sciezka ?? []).map((x) => `${x.nazwa}:${x.wynik}${x.awans ? "✓" : "✗"}`).join(" ")} | zdobywca ${zdob ? s.kluby[zdob]?.nazwa : "-"} (poz ${zdob ? s.kluby[zdob]?.poziom : "-"})`);
}
log(out.join("\n"));
log(`gracz: śr. ostatnia runda ${(gracz / N).toFixed(2)}, zdobył ${wygrGracz}/${N}; awanse w meczach ${wygraneM}/${mecze}`);
log(`AI tej ligi: śr. ostatnia runda ${(ai / aiN).toFixed(2)}, zdobyli ${wygrAI} na ${N} sezonów (${aiN} klubo-sezonów)`);
