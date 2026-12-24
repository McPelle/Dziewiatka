// Studio strojów 3D — stan gry do harnessu ekranu „Stroje” (harnessStroje.tsx): nowa gra na ścieżce z danymi województwa
// (domyślnie Świętokrzyskie — Kielce I: Ekstraklasa … klasa B, KSZO Ostrowiec w Betclic 3. Lidze gr. IV), zapis do JSON.
//   npx tsx scripts/stroje3d/stanKlubow.ts [--sciezka "Świętokrzyskie — Kielce I"] [--wyjscie <plik.json>]
import fs from "node:fs";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { kity } from "../../src/ui/strojeDane";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const nazwa = arg("--sciezka", "Świętokrzyskie — Kielce I");
const sc = SCIEZKI.find((x) => x.nazwa === nazwa); if (!sc) throw new Error(`brak ścieżki ${nazwa}`);
const s = nowaGra("Test", sc);
const kl = Object.values(s.kluby);
// po jednym klubie z każdego szczebla (KSZO dla III ligi)
const wybrane: Record<string, string> = {};
for (const k of kl) { const key = `p${k.poziom}`; if (/KSZO/.test(k.nazwa)) wybrane[key] = k.id; else if (!wybrane[key] && (k.zawodnicy?.length ?? 0) > 11) wybrane[key] = k.id; }
for (const [p, id] of Object.entries(wybrane)) { const k = s.kluby[id]; const kk = kity(k); console.log(p, id, k.nazwa, kk.pole.map((x) => `${x.nazwa}:${x.baza}/${x.dodatek}/${x.wzorSvg ?? x.wzor}`).join(" "), "|", kk.bramkarz.map((x) => `${x.nazwa}:${x.baza}/${x.dodatek}`).join(" ")); }
const out = arg("--wyjscie", require("node:path").join(process.env.ZRZUTY_DIR || require("node:path").resolve(__dirname, "../regresja/robocze"), "stroj141/stan.json"));
fs.mkdirSync(require("node:path").dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ stan: s, kluby: wybrane }));
console.log("zapisano", out, Math.round(fs.statSync(out).size / 1024), "kB");
