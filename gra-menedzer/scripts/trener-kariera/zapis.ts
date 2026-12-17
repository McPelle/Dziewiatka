// Zapisy kariery do zrzutów karuzeli trenerskiej:
//   <wyjście>/zatrudniony.json — kilka kolejek (zmiany na ławkach rywali, karta „Rozstanie z klubem”, skaut z trenerem rywala),
//   <wyjście>/bez_pracy.json  — po rozstaniu i kilku tygodniach przerwy (staż, TV, kurs, oferta).
//   npx tsx scripts/trener-kariera/zapis.ts <katalog> [--poziom 4|1|B] [--dni 70] [--tygodnie 5] [--ziarno 2026]
import "../testy-gry/srodowisko";
import fs from "node:fs";
import path from "node:path";
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko";
// 1.19 (punkt 38): tester przeniesiony z kopii lokalnej do repozytorium. Moduł silnika src/engine/karuzelaTrenerska/ nie jest jeszcze
// w gałęzi gry (był tylko lokalnie) — bez niego tester kończy się kodem 3 z opisem luki zamiast błędu importu.
{ const _fs = require("node:fs") as typeof import("node:fs"); const _p = require("node:path") as typeof import("node:path");
  if (!_fs.existsSync(_p.join(__dirname, "../../src/engine/karuzelaTrenerska"))) { console.log("LUKA: brak modułu src/engine/karuzelaTrenerska/ w tej gałęzi — tester czeka na jego dołączenie (lista zaległości, punkt 38)."); process.exit(3); } }
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };

async function main() {
  const kat = process.argv[2]; if (!kat || kat.startsWith("--")) { console.error("użycie: zapis.ts <katalog>"); process.exit(2); }
  fs.mkdirSync(kat, { recursive: true });
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, przejmijKlub, wolneKlubyDlaZwolnionego } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { sciezkaDlaKlubu } = await import("../../src/engine/regiony");
  const KT = await import("../../src/engine/karuzelaTrenerska");
  const poz = arg("--poziom", "4"); const ziarno = Number(arg("--ziarno", "2026"));
  ustawZiarno(ziarno);
  let s = nowaGra("Tester Karuzeli", SCIEZKI.find((x) => x.id === "krakow-i"));
  const poziom = poz === "B" ? s.ligi.findIndex((l) => /klasa b/i.test(l.nazwa ?? "")) + 1 : Number(poz);
  let klub = Object.values(s.kluby).find((k) => k.poziom === poziom && !k.rezerwaDla && !k.pozaPiramida)!;
  if (poziom >= 4) { const sc2 = sciezkaDlaKlubu(klub, klub.poziom - 1); if (sc2) { ustawZiarno(ziarno); const n = nowaGra("Tester Karuzeli", sc2); const k2 = Object.values(n.kluby).find((x) => x.nazwa === klub.nazwa); if (k2) { s = n; klub = k2; } } }
  rozpocznijKariere(s, klub.id);
  s.samouczekZrobiony = true;
  for (let i = 0; i < Number(arg("--dni", "70")); i++) { if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (!w.length) break; przejmijKlub(s, w[0]); } dalejDzien(s); }
  fs.writeFileSync(path.join(kat, "zatrudniony.json"), JSON.stringify(s));
  console.log(`zatrudniony: ${s.kluby[s.mojKlub].nazwa}, kolejka ${s.kolejka}, zmian na ławkach ${KT.stanKaruzeli(s).zmiany.length}`);
  console.log("rozstanie:", KT.rozstanieZKlubem(s, "porozumienie") ?? "ok");
  const plany = ["staz", "tv", "obserwacje", "tv", "kadraWoj", "obserwacje", "tv", "obserwacje"] as const;
  const tyg = Number(arg("--tygodnie", "5"));
  for (let w = 0; w < tyg || (w < 12 && !KT.stanKaruzeli(s).bezPracy?.oferty.length); w++) {
    KT.ustawPlan(s, plany[w % plany.length]); if (w === 1) console.log("kurs:", KT.kursBezKlubu(s) ?? "zapisany");
    KT.czekajTydzien(s);
  }
  przywrocLosowosc();
  fs.writeFileSync(path.join(kat, "bez_pracy.json"), JSON.stringify(s));
  const bp = KT.stanKaruzeli(s).bezPracy!;
  console.log(`bez pracy: ${bp.tygodnie} tyg., oferty ${bp.oferty.length}, wpisy ${bp.wpisy.length}, renoma ${KT.renomaTrenera(s)}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
