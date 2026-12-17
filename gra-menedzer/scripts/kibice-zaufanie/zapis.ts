// Zapis kariery do zrzutów „Głosu trybun”: kilka kolejek + sondaże (rozstrzygnięty i czekający na decyzję).
//   npx tsx scripts/kibice-zaufanie/zapis.ts <plik.json> [--poziom 1|4|B] [--dni 110] [--ziarno 2026]
import "../testy-gry/srodowisko";
import fs from "node:fs";
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };

async function main() {
  const plik = process.argv[2];
  if (!plik || plik.startsWith("--")) { console.error("użycie: zapis.ts <plik.json> [--poziom 1|4|B] [--dni 110]"); process.exit(2); }
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, przejmijKlub, wolneKlubyDlaZwolnionego } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { sciezkaDlaKlubu } = await import("../../src/engine/regiony");
  const Z = await import("../../src/engine/zaufanieKibicow");
  const { podejmijDecyzje, decyzjeRezysera } = await import("../../src/engine/generatorWydarzen");
  const poz = arg("--poziom", "1"); const dni = Number(arg("--dni", "110")); const ziarno = Number(arg("--ziarno", "2026"));
  ustawZiarno(ziarno);
  let s = nowaGra("Tester Kibiców", SCIEZKI.find((x) => x.id === "krakow-i"));
  const poziom = poz === "B" ? s.ligi.findIndex((l) => /klasa b/i.test(l.nazwa ?? "")) + 1 : Number(poz);
  let klub = Object.values(s.kluby).find((k) => k.poziom === poziom && !k.rezerwaDla && !k.pozaPiramida)!;
  if (poziom >= 4) { const sc2 = sciezkaDlaKlubu(klub, klub.poziom - 1); if (sc2) { ustawZiarno(ziarno); const n = nowaGra("Tester Kibiców", sc2); const k2 = Object.values(n.kluby).find((x) => x.nazwa === klub.nazwa); if (k2) { s = n; klub = k2; } } }
  rozpocznijKariere(s, klub.id);
  let zlecone = false;
  for (let i = 0; i < dni; i++) {
    if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (!w.length) break; przejmijKlub(s, w[0]); }
    dalejDzien(s);
    if (!zlecone && s.kolejka >= 4) { zlecone = true; console.log("bilety:", Z.zlecSondaz(s, "bilety"), "herb:", Z.zlecSondaz(s, "herb")); }
    // decyzje sondażu: herb — zgodnie z wynikiem; bilety — zostawiamy otwarte na zrzut (ostatnie dni)
    for (const d of decyzjeRezysera(s)) if (/herb/i.test(d.decyzja.tytul) && i < dni - 2) podejmijDecyzje(s, d.id, d.decyzja.domyslna);
  }
  if (!Z.sondazeKlubu(s).some((p) => !p.decyzja)) console.log("stadion:", Z.zlecSondaz(s, "stadion"));
  przywrocLosowosc();
  fs.writeFileSync(plik, JSON.stringify(s));
  const w = Z.wyjasnienieZaufania(s);
  console.log(`${plik}: ${s.kluby[s.mojKlub].nazwa}, kolejka ${s.kolejka}, zaufanie ${w.wartosc.toFixed(1)} (${w.nastroj}), równowaga ${w.rownowaga}`);
}
main();
