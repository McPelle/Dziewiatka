// Zrzut klubów gry do dopasowania archiwum: nazwa, miejscowość, województwo, liga i szczebel (z SCIEZKI — te same
// reguły co weryfikator spójności scripts/spojnosc: IV liga i niżej → województwo ścieżki, wyżej → wojKlubu).
//   npx tsx scripts/archiwum/zrzut-klubow.ts  → scripts/archiwum/dane/_kluby_gry.json
import { writeFileSync } from "fs";
import { join } from "path";
import { SCIEZKI } from "../../src/data/sciezki";
import { wojKlubu, wojSciezki } from "../../src/engine/regiony";

const CENTRALNY = "centralne";
const out = new Map<string, { nazwa: string; miasto: string; woj: string; ligi: string[]; poziomy: number[] }>();
for (const sc of SCIEZKI) {
  const wojS = wojSciezki(sc.nazwa);
  if (!wojS) continue;
  sc.ligi.forEach((l, i) => {
    for (const k of l.kluby) {
      const woj = i >= 4 ? wojS : (wojKlubu(k) ?? CENTRALNY);
      const kl = `${woj}|${k.nazwa}`;
      const e = out.get(kl) ?? { nazwa: k.nazwa, miasto: k.miasto, woj, ligi: [], poziomy: [] };
      if (!e.ligi.includes(l.nazwa)) e.ligi.push(l.nazwa);
      if (!e.poziomy.includes(i + 1)) e.poziomy.push(i + 1);
      out.set(kl, e);
    }
  });
}
const lista = [...out.values()];
writeFileSync(join(__dirname, "dane/_kluby_gry.json"), JSON.stringify(lista, null, 0));
console.log(`kluby gry: ${lista.length} (${[...new Set(lista.map((x) => x.woj))].length} województw)`);
