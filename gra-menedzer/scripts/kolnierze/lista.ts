// Lista kompletów do arkusza zrzutów kołnierzy (zrzuty.mjs): dane realne, każdy krój, różne szczeble, juniorzy, kluby UEFA, kadry.
//   npx tsx scripts/kolnierze/lista.ts <plik.json> [--ile 48]
import { writeFileSync } from "node:fs";
import { wszystkieDruzyny } from "./swiat";
import { dekoduj, opisSlowny, KOLNIERZE_REALNE } from "./wspolne";
import { kity } from "../../src/ui/strojeDane";

(async () => {
  const plik = process.argv[2] ?? "lista.json", ile = Number(process.argv[process.argv.indexOf("--ile") + 1]) || 48;
  const sw = await wszystkieDruzyny();
  const out: { opis: string; baza: string; dodatek: string; wzor: string; kod: string; tekst: string }[] = [];
  const dodaj = (ds: (typeof sw)[number], i: number) => {
    const kod = ds.kody[i], o = dekoduj(kod)!; if (out.some((x) => x.kod === kod)) return;
    const k = ds.d.id.startsWith("repr:") ? null : [...kity({ nazwa: ds.d.id.split("|")[0] }).pole, ...kity({ nazwa: ds.d.id.split("|")[0] }).bramkarz][i];
    out.push({ opis: `${ds.opis} · ${ds.nazwy[i]} (${ds.szczebel})`, baza: ds.we[i].baza, dodatek: ds.we[i].dodatek, wzor: k?.wzorSvg ?? k?.wzor ?? "jednolity", kod, tekst: opisSlowny(o) });
  };
  // 1) realne
  for (const ds of sw) if (KOLNIERZE_REALNE[ds.d.id]) ds.we.forEach((k, i) => { if (KOLNIERZE_REALNE[ds.d.id]![k.rola] && ds.d.id.indexOf("|") < 0) dodaj(ds, i); });
  // 2) każdy krój × różne szczeble (deterministycznie: co n-ta drużyna)
  const szczeble = [...new Set(sw.map((x) => x.szczebel))];
  const typy = ["okragly", "V", "polo", "henley", "stojka", "zakladka", "mandaryn", "kopertowy", "sznurowany", "szpicWstawka", "wyciecie", "podwojny"];
  let j = 0;
  while (out.length < ile && j < 400) {
    const t = typy[j % typy.length], sz = szczeble[Math.floor(j / typy.length) % szczeble.length]; j++;
    const ds = sw.filter((x) => x.szczebel === sz).find((x, n) => n % 7 === j % 7 && x.kody.some((k) => dekoduj(k)?.typ === t) && !out.some((o) => o.opis.startsWith(x.opis + " ·")));
    if (ds) dodaj(ds, ds.kody.findIndex((k) => dekoduj(k)?.typ === t));
  }
  writeFileSync(plik, JSON.stringify(out.slice(0, ile), null, 1));
  console.log(`${out.length} kompletów → ${plik}`); for (const o of out.slice(0, ile)) console.log(`  ${o.opis}: ${o.tekst}`);
})();
