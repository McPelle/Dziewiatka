// B4 (tymczasowy): zastępca za klub AI bez licencji → powód „licencja”, nigdy „rezerwy” z pustą listą pominiętych rezerw.
//   npx tsx scripts/rozgrywki/licencjeZastepcy.ts [kod scenariusza | "-" = tylko test jednostkowy]
import "../testy-gry/srodowisko";
import { AWANSE_SPOZA_STREFY, rozliczAwanseSpozaStrefy, wyczyscAwanseSpozaStrefy } from "../../src/engine/generatorAwansowSpadkow/awanseSpozaStrefy";
import { grajKariere } from "../testy-gry/kariera";
import { zKodu } from "../testy-gry/scenariusze";
import type { StanGry } from "../../src/engine/types";

let bledy = 0;
const ok = (w: boolean, t: string) => { console.log(`${w ? "OK " : "BŁĄD"} ${t}`); if (!w) bledy++; };

// ——— test jednostkowy ———
{
  const ids = Array.from({ length: 10 }, (_, k) => `k${k + 1}`);
  const kluby: Record<string, unknown> = Object.fromEntries(ids.map((id) => [id, { id, nazwa: `Klub ${id}` }]));
  (kluby.k3 as { rezerwaDla?: string }).rezerwaDla = "x";
  const s = { sezon: 2028, mojKlub: "k10", kluby, ligi: [{ nazwa: "A", kluby: [] }, { nazwa: "B", kluby: [] }, { nazwa: "C", kluby: ids }] } as unknown as StanGry;
  wyczyscAwanseSpozaStrefy(2028);
  // k1, k2 bez licencji (AI) → zastępcy k6, k7; k5 — za rezerwy k3
  const msg = rozliczAwanseSpozaStrefy(s, 1, { dolna: ids, dolnaE: [], awansuja: ["k6", "k7", "k5"], strefa: 2, dodatkowi: [], zastepcy: [], zLicencji: ["k6", "k7"] });
  delete (kluby.k3 as { rezerwaDla?: string }).rezerwaDla; // k8 — bez żadnej przyczyny
  msg.push(...rozliczAwanseSpozaStrefy(s, 1, { dolna: ids, dolnaE: [], awansuja: ["k8"], strefa: 2, dodatkowi: [], zastepcy: [] }));
  const p = (id: string) => AWANSE_SPOZA_STREFY.wpisy.find((w) => w.id === id);
  ok(p("k6")?.powod === "licencja" && p("k7")?.powod === "licencja", "zastępcy za kluby AI bez licencji → „licencja”");
  ok(p("k5")?.powod === "rezerwy" && p("k5")?.pominieteRezerwy.join() === "k3", "pominięte rezerwy → „rezerwy” z listą");
  ok(p("k8")?.powod === "uzupelnienie", "bez przyczyny → „uzupelnienie” (nie „rezerwy”)");
  ok(!msg.some((m) => m.includes("rezerw ()")), "brak tekstu „drużyna rezerw ()”");
  ok(AWANSE_SPOZA_STREFY.wpisy.every((w) => !!w.wyjasnienie), "każdy wpis ma wyjaśnienie (gracz w lidze granicy)");
}

// ——— przypadek z gry ———
const kod = process.argv[2] ?? "2120:lubuskie-gw-1:8:wlasny:kariera:0";
if (kod !== "-") {
  const w = grajKariere(zKodu(kod), { sezony: 2, szybko: true });
  console.log(`${w.opisStartu}; sezony: ${w.sezonyRozegrane}${w.przerwana ? `, przerwana: ${w.przerwana}` : ""}; rejestr sezonu ${AWANSE_SPOZA_STREFY.sezon}`);
  for (const x of AWANSE_SPOZA_STREFY.wpisy) console.log(`  ${x.liga} → ${x.ligaWyzej}: ${x.nazwa} (${x.miejsce}.) ${x.powod} [${x.pominieteRezerwy.length}]`);
  ok(!AWANSE_SPOZA_STREFY.wpisy.some((x) => x.powod === "rezerwy" && !x.pominieteRezerwy.length), "brak wpisu „rezerwy” z pustą listą");
  const aw = w.problemy.filter((p) => p.rodzaj === "awanse-spadki");
  for (const p of aw) console.log(`  inwariant: ${p.opis}`);
}
process.exit(bledy ? 1 : 0);
