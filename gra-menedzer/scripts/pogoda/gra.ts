// Test w żywej grze: jedna runda (domyślnie 17 kolejek) dzień po dniu na kilku szczeblach — prognozy, warunki meczów,
// przełożenia, termin zastępczy, zgodność prognozy z rzeczywistością.
// Uruchom: npx tsx scripts/pogoda/gra.ts [szczeble=1,4,8] [kolejki=17]
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { ustawAutoBadania } from "../../src/engine/extranet";
import { prognozaTygodnia, opisPrognozy, pogodaDzisiaj, fmtNr } from "../../src/engine/generatorPogody";
import type { StanGry } from "../../src/engine/types";

const [, , szcz = "1,4,8", kol = "17"] = process.argv;
for (const poz of szcz.split(",").map(Number)) {
  const s: StanGry = nowaGra("Tester");
  const klub = s.ligi[poz - 1].kluby[3]; rozpocznijKariere(s, klub);
  const k = s.kluby[s.mojKlub];
  console.log(`\n=== ${k.nazwa} (${k.miasto}, ${k.woj ?? "?"}, poziom ${poz}, murawa: ${k.murawa ?? "domyślna"}) ===`);
  let dni = 0, wiad = 0; const kol0 = s.kolejka;
  while (s.kolejka - kol0 < Number(kol) && !s.koniecSezonu && dni++ < 400) {
    const n0 = s.wiadomosci.length, pierwsza = s.wiadomosci[0];
    if (s.okres == null && (s.dzien ?? 0) === 3 && s.prognoza && s.prognoza.kolejka === s.kolejka && !s.prognoza.final) console.log(`  [k${s.kolejka + 1} czwartek] prognoza ${s.prognoza.miasto}: ${s.prognoza.p.ikona} ${s.prognoza.p.nazwa}, ${s.prognoza.temp}°C, pewność ${s.prognoza.pewnosc}% — ${s.prognoza.szczegoly ?? ""}`);
    ustawAutoBadania(s, true);
    dalejDzien(s);
    const nowe = s.wiadomosci.slice(0, Math.max(0, s.wiadomosci.indexOf(pierwsza)));
    for (const w of nowe) if (/Warunki w|nie odbył się|Prognoza się nie sprawdziła|Podgrzewana murawa|Sztuczna murawa w|Mimo aury|Zaległy mecz/.test(w.tekst)) { wiad++; console.log(`  [k${w.kolejka + 1}] ${w.tekst}`); }
    void n0;
  }
  const dz = pogodaDzisiaj(s);
  console.log(`  Dziś: ${dz?.tekst}`);
  console.log(`  Prognoza tygodnia: ${prognozaTygodnia(s).slice(0, 4).map((p) => `${fmtNr(p.nr)}: ${p.nazwa} (${opisPrognozy(p)})`).join(" | ")}`);
  console.log(`  Wiadomości pogodowych: ${wiad}, ziarno pogody: ${s.ziarnoPogody}`);
}
