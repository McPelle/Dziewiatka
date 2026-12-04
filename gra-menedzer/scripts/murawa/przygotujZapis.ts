// Zapis gry do zrzutów ekranu „Murawa”: kariera rozegrana headless do zadanej kolejki (domyślnie listopad — łyse pola
// bramkowe, podgrzewanie), z kupioną kosiarką bębnową (wszystkie wzory dostępne) i wybranym wzorem koszenia.
//   npx tsx scripts/murawa/przygotujZapis.ts --poziom 1 --kolejka 15 --wzor szachownica --logo 1 --wyjscie zapis.json
import "../testy-gry/srodowisko";
import fs from "node:fs";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { nowaGra } from "../../src/engine/swiat";
import { dalejDzien } from "../../src/engine/dzien";
import { kupSprzet, raportMurawy, ustawKoszenie, zapewnijMurawe, type WzorKoszeniaGry } from "../../src/engine/murawa";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
ustawZiarno(Number(arg("ziarno", "77")));
const s = cisza(() => nowaGra("Trener"));
const liga = s.ligi.find((l) => l.poziom === Number(arg("poziom", "1"))) ?? s.ligi[0];
const klub = liga.kluby.find((id) => s.kluby[id].nazwa === arg("klub", "")) ?? liga.kluby[Number(arg("indeks", "2"))];
cisza(() => rozpocznijKariere(s, klub));
const cel = Number(arg("kolejka", "15"));
let zrobione = false;
for (let g = 0; g < 600 && !(s.kolejka >= cel && !s.okres && (s.dzien ?? 0) >= 2); g++) {
  cisza(() => dalejDzien(s));
  if (!zrobione && s.murawa) {
    zrobione = true;
    const st = zapewnijMurawe(s);
    s.kluby[s.mojKlub].kasa += 60_000;
    if (st.nawierzchnia !== "sztuczna" && st.sprzet.bebnowaReczna == null && st.sprzet.bebnowaTrojka == null) kupSprzet(s, "bebnowaReczna");
    const b = ustawKoszenie(s, { wzor: arg("wzor", "szachownica") as WzorKoszeniaGry, logo: arg("logo", "1") === "1" });
    if (b) console.error("koszenie:", b);
  }
}
fs.writeFileSync(arg("wyjscie", "zapis.json"), JSON.stringify(s));
const r = raportMurawy(s);
console.log(`zapis: ${s.kluby[s.mojKlub].nazwa} (${liga.nazwa}), sezon ${s.sezon}, kolejka ${s.kolejka}, murawa ${r.jakosc}/100, wzór ${s.murawa?.koszenie.wzor}, ${(fs.statSync(arg("wyjscie", "zapis.json")).size / 1e6).toFixed(1)} MB`);
