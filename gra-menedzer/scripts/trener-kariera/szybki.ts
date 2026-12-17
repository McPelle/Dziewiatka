// Szybka próbka (kilkadziesiąt dni gry — mała próbka, wolno bez kolejki): jedna kariera, rozstanie, kilka tygodni bez pracy, nowy klub.
//   npx tsx scripts/trener-kariera/szybki.ts [--szczebel B|4|1] [--typ porozumienie|rezygnacja] [--tygodnie 4] [--dni 45] [--ziarno 7]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
// 1.19 (punkt 38): tester przeniesiony z kopii lokalnej do repozytorium. Moduł silnika src/engine/karuzelaTrenerska/ nie jest jeszcze
// w gałęzi gry (był tylko lokalnie) — bez niego tester kończy się kodem 3 z opisem luki zamiast błędu importu.
{ const _fs = require("node:fs") as typeof import("node:fs"); const _p = require("node:path") as typeof import("node:path");
  if (!_fs.existsSync(_p.join(__dirname, "../../src/engine/karuzelaTrenerska"))) { console.log("LUKA: brak modułu src/engine/karuzelaTrenerska/ w tej gałęzi — tester czeka na jego dołączenie (lista zaległości, punkt 38)."); process.exit(3); } }
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
async function main() {
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, przejmijKlub, wolneKlubyDlaZwolnionego, scoutRywala } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const KT = await import("../../src/engine/karuzelaTrenerska");
  ustawZiarno(Number(arg("--ziarno", "7")));
  const s = nowaGra("Tester Szybki");
  const sz = arg("--szczebel", "B");
  const poziom = sz === "B" ? (s.ligi.findIndex((l) => /klasa b/i.test(l.nazwa ?? "")) + 1 || s.ligi.length) : Number(sz);
  const klub = Object.values(s.kluby).find((k) => k.poziom === poziom && !k.rezerwaDla && !k.pozaPiramida)!;
  rozpocznijKariere(s, klub.id);
  console.log(`${s.ligi[poziom - 1].nazwa}: ${klub.nazwa}`);
  let t = Date.now();
  for (let d = 0; d < Number(arg("--dni", "45")) && !s.zwolniony && !s.koniecSezonu; d++) dalejDzien(s);
  console.log(`dni gry: ${((Date.now() - t) / 1000).toFixed(1)} s, kolejka ${s.kolejka}`);
  const o = KT.opcjeRozstania(s); console.log("opcje:", JSON.stringify(o));
  console.log("rozstanie:", KT.rozstanieZKlubem(s, arg("--typ", "porozumienie") as "porozumienie"));
  const bp = KT.zapewnijBezPracy(s)!; console.log("stary klub trener:", s.kluby[s.mojKlub].trenerImie, s.kluby[s.mojKlub].trenerNazwisko);
  const plany = ["tv", "staz", "obserwacje", "kadraWoj", "odpoczynek"] as const;
  for (let w = 0; w < Number(arg("--tygodnie", "4")); w++) {
    console.log(" plan", plany[w % 5], KT.ustawPlan(s, plany[w % 5]) ?? "ok");
    if (w === 0) console.log(" kurs:", KT.kursBezKlubu(s) ?? `UEFA ${s.kursLicencji?.cel}`);
    t = Date.now(); const r = KT.czekajTydzien(s); console.log(` tydz ${w + 1}: ${Date.now() - t} ms, kolejka ${s.kolejka}, oferty ${bp.oferty.length}`, r.join(" | "));
  }
  for (const w of bp.wpisy.slice().reverse()) console.log("  ", w.ikona, w.tekst);
  console.log("renoma", KT.renomaTrenera(s), "portfel", bp.portfel, "wiadomości (5):"); for (const w of s.wiadomosci.slice(0, 5)) console.log("   ", w.tekst);
  if (bp.oferty.length) console.log("przyjmij:", KT.przyjmijOferteBezPracy(s, 0)); else { const w = wolneKlubyDlaZwolnionego(s); przejmijKlub(s, w[0]); }
  console.log("nowy klub:", s.kluby[s.mojKlub].nazwa, "zwolniony", s.zwolniony, "bezPracy", !!KT.stanKaruzeli(s).bezPracy);
  for (let d = 0; d < 10; d++) dalejDzien(s);
  const liga = s.ligi[s.kluby[s.mojKlub].poziom - 1]; const ryw = liga.kluby.find((id) => id !== s.mojKlub)!;
  const sc = scoutRywala(s, ryw); console.log("skaut:", sc.nazwa, sc.formacja, sc.styl); for (const x of sc.trener ?? []) console.log("   ", x.etyk, "—", x.wart);
  const K = KT.stanKaruzeli(s); console.log("zmiany:", K.zmiany.length, "tymczasowi:", Object.values(K.tymczasowi).map((x) => `${x.imie} ${x.nazwisko} ${x.zgoda}`).join(", "));
  console.log("kariera:", (s.trenerKariera ?? []).map((w) => `${w.klub} ${w.od}-${w.do}`).join(" → "));
  for (const w of s.wiadomosci.slice(0, 8)) console.log("   ", w.tekst);
}
main().catch((e) => { console.error(e); process.exit(1); });
