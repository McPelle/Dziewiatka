// Lista próbki do renderu: po 2 kluby na województwo (najwyższy szczebel i najniższa klasa) + ligi centralne (poz. 1–4).
// npx tsx scripts/stadiony/audyt_widoku/lista.ts <plik.json>
import { writeFileSync } from "fs";
import { SCIEZKI } from "../../../src/data/sciezki";
import { wojKlubu } from "../../../src/engine/regiony";
import { pojemnoscKlubu } from "../../../src/data/pojemnosci";
import { otoczenieKlubu } from "../../../src/ui/three/otoczenieDane";
const POJ: [number, number][] = [[12000, 42000], [4000, 16000], [2500, 9000], [1200, 5000], [700, 3000], [400, 1800], [250, 1200], [150, 800], [100, 600]];
const kl = new Map<string, { klub: string; miasto: string; woj: string; poziom: number }>();
for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => { for (const k of l.kluby) { const o = kl.get(k.nazwa); if (!o || o.poziom > i + 1) kl.set(k.nazwa, { klub: k.nazwa, miasto: k.miasto, woj: wojKlubu({ nazwa: k.nazwa, miasto: k.miasto }) ?? "", poziom: i + 1 }); } });
const wszystkie = [...kl.values()];
const poj = (k: { klub: string; poziom: number }) => pojemnoscKlubu(k.klub) ?? Math.round(POJ[Math.min(k.poziom, 9) - 1].reduce((a, b) => a + b) / 2 / 50) * 50;
const out: Record<string, unknown>[] = [];
const dodaj = (k: { klub: string; miasto: string; woj: string; poziom: number }, moj: number) => { if (!out.some((o) => o.klub === k.klub)) out.push({ ...k, poj: poj(k), kolejka: 0, moj }); };
for (let p = 1; p <= 4; p++) { const k = wszystkie.find((x) => x.poziom === p && otoczenieKlubu(x.klub)); if (k) dodaj(k, p % 2); }
const st = kl.get("Stoczniowiec Gdańsk"); if (st) dodaj(st, 0);
for (const woj of [...new Set(wszystkie.map((k) => k.woj))].filter(Boolean).sort()) {
  const w = wszystkie.filter((k) => k.woj === woj).sort((a, b) => a.poziom - b.poziom);
  const gora = w.find((k) => k.poziom >= 4) ?? w[0], dol = w[w.length - 1];
  dodaj(gora, 1); dodaj(dol, 0);
}
writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
console.log(out.length, "klubów:", out.map((o) => `${o.klub} (${o.woj}, ${o.poziom}, ${o.poj})`).join("; "));
