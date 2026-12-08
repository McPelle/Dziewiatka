// Odtworzenie kariery z testów gry po kodzie scenariusza i wypis awansów spoza strefy (rejestr generatorAwansowSpadkow).
//   npx tsx scripts/awanse-spoza-strefy/odtworz.ts "<kod scenariusza>" [sezony]
import "../testy-gry/srodowisko";
import { grajKariere } from "../testy-gry/kariera";
import { zKodu } from "../testy-gry/scenariusze";
import { AWANSE_SPOZA_STREFY } from "../../src/engine/generatorAwansowSpadkow/awanseSpozaStrefy";
const [kod, sez = "1"] = process.argv.slice(2);
const out = process.stdout.write.bind(process.stdout);
const w = grajKariere(zKodu(kod, 0), { sezony: Number(sez), szybko: true, progDniaMs: 1e9 });
out(`${w.opisStartu}: błędy ${w.problemy.filter((p) => p.waga === "blad").length}\n`);
for (const p of w.problemy.filter((p) => p.rodzaj === "awanse-spadki")) out(`  ${p.waga}: ${p.opis}\n`);
for (const a of AWANSE_SPOZA_STREFY.wpisy) out(`  awans spoza strefy (${a.powod}): ${a.nazwa} z ${a.miejsce}. miejsca / ${a.druzyn} (${a.liga}, strefa do ${a.strefa}, pominięte rezerwy ${a.pominieteRezerwy.length})${a.wyjasnienie ? " — wyjaśnienie dla gracza" : ""}\n`);
