// Budowa rejestru rozwiązań kolizji kołnierzy całego świata → src/engine/generatorKolnierzy/rozwiazania.ts.
// Kolejność kanoniczna: najpierw zajmowane są kołnierze z danych realnych (realne.ts), potem drużyny po kolei (swiat.ts):
// gdy komplet drużyny dostaje kołnierz już zajęty przez INNĄ drużynę, jego grupa (pole / wyj / trzeci / bramkarz) dostaje
// kolejny numer rozwiązania (nowe ziarno → inny szablon albo, u drużyn pochodnych, inny detal) — aż do braku kolizji.
// Uruchom: npx tsx scripts/kolnierze/buduj.ts   (potem tester: npx tsx scripts/kolnierze/tester.ts)
import { writeFileSync } from "node:fs";
import { wszystkieDruzyny } from "./swiat";
import { kolnierzeDruzyny, grupaKompletu, KOLNIERZE_REALNE } from "../../src/engine/generatorKolnierzy";
import { bezSpakowanych, kluczRozwiazania } from "../../src/engine/generatorKolnierzy/generator";
import { ROZWIAZANIA } from "../../src/engine/generatorKolnierzy/rozwiazania";

async function main() {
  const t0 = Date.now();
  for (const k of Object.keys(ROZWIAZANIA)) delete ROZWIAZANIA[k];
  bezSpakowanych();
  const swiat = await wszystkieDruzyny();
  console.log(`drużyn: ${swiat.length}, kompletów: ${swiat.reduce((s, x) => s + x.we.length, 0)} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  const wlasc = new Map<string, string>(); // kod → id drużyny
  // 1) kołnierze realne — stałe
  for (const ds of swiat) {
    const r = KOLNIERZE_REALNE[ds.d.id]; if (!r) continue;
    const kody = kolnierzeDruzyny(ds.d, ds.we);
    ds.we.forEach((k, i) => { if (r[k.rola]) { const w = wlasc.get(kody[i]); if (w && w !== ds.d.id) console.log(`! realne kolidują: ${ds.d.id} / ${w}`); wlasc.set(kody[i], ds.d.id); } });
  }
  // 2) wszystkie drużyny po kolei
  let podbic = 0, maks = 0;
  for (const ds of swiat) {
    const dom = ds.we.find((k) => k.rola === "dom");
    let kody: string[] = [];
    for (let iter = 0; iter < 400; iter++) {
      kody = kolnierzeDruzyny(ds.d, ds.we);
      const grupy = new Set<string>();
      ds.we.forEach((k, i) => {
        const w = wlasc.get(kody[i]);
        if (w && w !== ds.d.id && !KOLNIERZE_REALNE[ds.d.id]?.[k.rola]) grupy.add(`${ds.d.id}#${grupaKompletu(ds.d, k, dom)}`);
      });
      if (!grupy.size) break;
      for (const g of grupy) { ROZWIAZANIA[g] = (ROZWIAZANIA[g] ?? 0) + 1; podbic++; maks = Math.max(maks, ROZWIAZANIA[g]); }
    }
    kody.forEach((k) => { if (!wlasc.has(k)) wlasc.set(k, ds.d.id); });
  }
  const wpisy = Object.entries(ROZWIAZANIA).filter(([, v]) => v > 0).sort((a, b) => a[0].localeCompare(b[0], "pl"));
  const tresc = `// WYGENEROWANE przez scripts/kolnierze/buduj.ts — nie edytuj ręcznie.
// Rejestr rozwiązań kolizji kołnierzy całego świata: klucz \`<id drużyny>#<grupa>\` → numer rozwiązania (ziarno), gdy pierwszy
// wylosowany kołnierz był już zajęty przez drużynę wcześniejszą w kolejności kanonicznej (dane realne → Ekstraklasa … klasa C →
// juniorzy → kluby UEFA → reprezentacje). Brak wpisu = 0. Drużyn: ${swiat.length}, kompletów: ${swiat.reduce((s, x) => s + x.we.length, 0)}.
// Spakowane: "<klucz 48 bitów base36>=<numer base36>" (kluczRozwiazania w generator.ts). ROZWIAZANIA — wpisy budowy (puste w grze).
export const ROZWIAZANIA: Record<string, number> = {};
export const SPAKOWANE = ${JSON.stringify(wpisy.map(([k, v]) => `${kluczRozwiazania(k)}=${v.toString(36)}`).join(","))};
`;
  writeFileSync(new URL("../../src/engine/generatorKolnierzy/rozwiazania.ts", import.meta.url), tresc);
  console.log(`rozwiązań: ${wpisy.length} (podbić ${podbic}, maks. numer ${maks}), unikalnych kodów: ${wlasc.size}, czas ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}
void main();
