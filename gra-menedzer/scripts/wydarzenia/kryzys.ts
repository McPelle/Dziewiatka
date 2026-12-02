// Scenariusz kryzysowy: klub pod kreską, zarząd traci cierpliwość, seria porażek, kibice wściekli.
// Sprawdza, czy reżyser reaguje przyczynowo (ultimatum, zaległe wypłaty, komornik, protest, sponsor się wycofuje).
// Uruchom: npx tsx scripts/wydarzenia/kryzys.ts [poziom=5] [dni=90]
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
// SCIEZKA=<indeks> — region z prawdziwymi klubami (domyślnie świat z generowanymi klubami niższych lig)
const sciezka = process.env.SCIEZKA != null ? SCIEZKI[Number(process.env.SCIEZKA)] : undefined;
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { ustawAutoBadania } from "../../src/engine/extranet";
import { decyzjeRezysera, podejmijDecyzje, stanRezysera, sluchaczeWiadomosci } from "../../src/engine/generatorWydarzen";
import { rng } from "../../src/engine/generatorWydarzen/los";

const [, , poz = "5", ileDni = "90"] = process.argv;
const s = (sciezka ? nowaGra("Tester", sciezka) : nowaGra("Tester")); rozpocznijKariere(s, s.ligi[Number(poz) - 1].kluby[2]);
sluchaczeWiadomosci.push((t) => console.log(`[k${s.kolejka + 1} d${s.licznikDni}] ${t}`));
let gotowe = false;
for (let d = 0; d < Number(ileDni) && !s.zwolniony && !s.koniecSezonu; d++) {
  ustawAutoBadania(s, true);
  if (!s.okres && !gotowe) gotowe = true;
  if (gotowe) { const k = s.kluby[s.mojKlub]; k.kasa = Math.min(k.kasa, -60000); k.seria = Math.min(k.seria ?? 0, -3); s.zarzad = Math.min(s.zarzad, 24); s.zaufanieKibicow = Math.min(s.zaufanieKibicow ?? 60, 30); }
  dalejDzien(s);
  for (const x of decyzjeRezysera(s)) { const op = rng(`k|${x.id}`).wybierz(x.decyzja.opcje); console.log(`   ➜ odpowiedź: ${op.etykieta}`); podejmijDecyzje(s, x.id, op.id); }
}
console.log("\nhistoria:", stanRezysera(s).historia.map((h) => h.szablon).join(", "));
