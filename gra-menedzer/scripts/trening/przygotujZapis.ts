// Zapis gry do zrzutów centrum treningowego: kariera rozegrana headless do połowy rundy jesiennej z rozbudowanym
// treningiem (szablon tygodnia, mezocykl, prewencja „11+”, psycholog, plany indywidualne, mentor).
//   npx tsx scripts/trening/przygotujZapis.ts --liga "PKO BP Ekstraklasa" --klub "Lech Poznań" --kolejka 8 --wyjscie zapis.json
import "../testy-gry/srodowisko";
import fs from "node:fs";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { nowaGra } from "../../src/engine/swiat";
import { dalejDzien } from "../../src/engine/dzien";
import { stanTreningu } from "../../src/engine/generatorTreningu/stan";
import { kandydaciMentora, ustawMentora, ustawPlanIndywidualny } from "../../src/engine/generatorTreningu/indywidualne";
import type { Zawodnik } from "../../src/engine/types";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
ustawZiarno(Number(arg("ziarno", "77")));
const s = cisza(() => nowaGra("Trener"));
const liga = s.ligi.find((l) => l.nazwa === arg("liga", "PKO BP Ekstraklasa")) ?? s.ligi.find((l) => l.poziom === Number(arg("poziom", "1"))) ?? s.ligi[0];
const klub = liga.kluby.find((id) => s.kluby[id].nazwa === arg("klub", "")) ?? liga.kluby[2];
cisza(() => rozpocznijKariere(s, klub));
const st = stanTreningu(s);
st.szablon = (arg("szablon", "klasyczny") as typeof st.szablon); st.mezo = true; st.mezoStart = 0; st.prewencja = true; st.psycholog = s.kluby[klub].poziom <= 4;
let ustawione = false;
const cel = Number(arg("kolejka", "8"));
for (let g = 0; g < 400 && !(s.kolejka >= cel && !s.okres && (s.dzien ?? 0) >= 2); g++) {
  cisza(() => dalejDzien(s));
  if (!ustawione && !s.okres) {
    ustawione = true;
    const kadra = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
    const mlodzi = kadra.filter((z) => z.wiek <= 22).sort((a, b) => (b.potencjal - b.umiej) - (a.potencjal - a.umiej));
    const plany: [Zawodnik | undefined, string][] = [[mlodzi[0], "slabN"], [mlodzi[1], "wyk"], [kadra.find((z) => z.poz === "BR"), "przed"], [kadra.find((z) => z.poz === "OBR" && z.wiek > 24), "glow"], [kadra.find((z) => z.poz === "POM" && z.wiek > 25), "presja"]];
    for (const [z, k] of plany) if (z) ustawPlanIndywidualny(s, z.id, k as never);
    for (const z of mlodzi.slice(0, 2)) { const m = kandydaciMentora(s, z)[0]; if (m) ustawMentora(s, z.id, m.id); }
    if (arg("fokus-um", "")) st.fokusUm = arg("fokus-um", "") as typeof st.fokusUm; // fokus drużyny na jedną umiejętność
  }
}
s.raportyDni = (s.raportyDni ?? []).slice(0, 8);
delete (s as { konferencja?: unknown }).konferencja; // headless nie odpowiada na konferencję — zrzuty startują od pulpitu
fs.writeFileSync(arg("wyjscie", "zapis.json"), JSON.stringify(s));
console.log(`zapis: ${s.kluby[s.mojKlub].nazwa} (${liga.nazwa}), sezon ${s.sezon}, kolejka ${s.kolejka}, dzień ${s.dzien}, ${(fs.statSync(arg("wyjscie", "zapis.json")).size / 1e6).toFixed(1)} MB, raporty treningu: ${st.raporty.length}`);
