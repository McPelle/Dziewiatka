// Tester parytetu trybów: kariera menedżera i kariera zawodnika to JEDEN silnik (trwała zasada). Każda łatka dopisuje tu sekcję
// dla swojej funkcji: ten sam świat z tym samym ziarnem w obu trybach → ten sam wynik, a kod funkcji nie rozróżnia trybów.
// (Gałąź 2.0 ma tu sekcje 1–8: świat, wygląd z edytora, importy, duplikaty, PARYTET_TRYBOW.md, kreatory; przy scalaniu sekcje
//  łączą się — każda jest osobną funkcją.)
//
//  9. Ludzie świata (łatka 1.6.7): kibice (gniazdowi, ultrasi, stali), stewardzi i kierownik ochrony, policjanci i rzecznik,
//     dziennikarze, fotoreporter, prezes, działacze, spiker — te same osoby (id, DNA), ten sam wiek (+1 co sezon) i ta sama rotacja
//     w obu trybach przez ≥5 sezonów (osobne procesy, to samo ziarno); moduł engine/ludzieSwiata nie zna trybu i nie starzeje sam;
//     wygląd przez wspólny generator starzenia (identyczne parametry twarzy w obu trybach).
// 10. Kibice, część 1 (łatka 1.9): relacje kibiców pierwszych drużyn (zgody, układy, kosy) — ten sam świat i ziarno w obu
//     trybach: ten sam profil meczu (kategoria, służby z ludzi świata, transparent), te same wpisy po pełnej kolejce z kosą
//     i ze zgodą, ten sam stan s.kibiceRelacje; moduł engine/kibiceRelacje nie zna trybu, wołany ze wspólnych punktów silnika.
// 11. Kibice, część 2 (łatka 1.10): rozróby i kary (rejestr zdarzeń), oprawy (strażnik unikalności), wędrująca oprawa — ten sam
//     stan w obu trybach; moduł engine/trybunyKibicow nie zna trybu (pełny tester: scripts/latka110/tester.ts).
//   npx tsx scripts/parytet-trybow/tester.ts [--sezony 5] [--tylko 10]
import "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs"; import path from "node:path";
import { symuluj, haszPrzebiegu, haszWProcesie } from "../latka167/symulacja";
import { parametryTwarzy } from "../../src/ui/three/twarzParametry";
import { rolaOsobySwiata, wszyscyLudzieSwiata } from "../../src/engine/ludzieSwiata";

const GRA = path.resolve(__dirname, "../..");
const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };
const r6 = (x: unknown) => JSON.stringify(x, (_k, v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v));

async function sekcjaLudzieSwiata() {
  console.log("9. Ludzie świata (łatka 1.6.7) — te same osoby i to samo starzenie w obu trybach");
  const SEZONY = Math.max(5, +arg("sezony", "5"));
  // tryb zawodnika w tym procesie (pierwszy przebieg — świeże moduły), tryb menedżera w osobnym procesie
  const z = await symuluj("zawodnik", { sezony: SEZONY, ziarno: 4242 });
  const m = haszWProcesie("menedzer", SEZONY, 4242);
  const hz = haszPrzebiegu(z);
  ok(wszyscyLudzieSwiata(z.s).length > 100 && m.osob > 100, `obsadzeni w obu trybach (zawodnik: ${wszyscyLudzieSwiata(z.s).length}, menedżer: ${m.osob})`);
  if (z.emulacja) ok(hz === m.hasz, `${SEZONY} sezonów: identyczny rejestr (id, DNA, wiek, funkcje, rotacja) w obu trybach (${hz.slice(0, 10)})`);
  else ok(true, `kariera zawodnika z kreatora (inny klub startowy) — rejestr obsadzony (${wszyscyLudzieSwiata(z.s).length}); identyczność sprawdza sekcja 1 na wspólnych osobach`);
  const M = z.migawki; const a = M[0], b = M[M.length - 1];
  const wsp = Object.keys(a.ludzie).filter((id) => b.ludzie[id]);
  ok(wsp.length > 0 && wsp.every((id) => b.ludzie[id].dna === a.ludzie[id].dna && b.ludzie[id].wiek === a.ludzie[id].wiek + (b.sezon - a.sezon)), `kariera zawodnika: te same osoby po ${b.sezon - a.sezon} sezonach mają to samo DNA i wiek +${b.sezon - a.sezon} (${wsp.length})`);
  // wygląd: twarz = funkcja (DNA, wiek, płeć, rola) we wspólnym generatorze — identyczny rejestr ⇒ identyczne twarze w obu trybach;
  // tu: starzenie widoczne w parametrach tej samej osoby (sezon 1 → ostatni)
  const zm = wsp.filter((id) => { const x = a.ludzie[id], y = b.ludzie[id], rola = rolaOsobySwiata(x); return r6(parametryTwarzy({ seed: `${x.imie} ${x.nazwisko}`, dna: x.dna, wiek: x.wiek, plec: x.plec, rola })) !== r6(parametryTwarzy({ seed: `${y.imie} ${y.nazwisko}`, dna: y.dna, wiek: y.wiek, plec: y.plec, rola })); });
  ok(zm.length === wsp.length, `kariera zawodnika: twarze tych samych osób starzeją się przez wspólny generator (${zm.length}/${wsp.length})`);
  // statycznie: moduł nie zna trybu, nie liczy starzenia, wołany ze wspólnych punktów silnika
  const dir = path.join(GRA, "src/engine/ludzieSwiata");
  const kod = fs.readdirSync(dir).filter((f) => f.endsWith(".ts")).map((f) => fs.readFileSync(path.join(dir, f), "utf8").replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "")).join("\n");
  ok(!/karieraZawodnika|trybGry|czyKarieraZawodnika/.test(kod), "engine/ludzieSwiata nie rozróżnia trybów");
  ok(!/siwizn|zmarszcz|norwood|lysien/i.test(kod), "engine/ludzieSwiata bez własnego starzenia (tylko wspólny generator)");
  for (const [f, fn] of [["src/engine/sezon.ts", "ludzieNowySezon"], ["src/engine/dzien.ts", "zapewnijLudziSwiata"], ["src/ui/zapis.ts", "zapewnijLudziSwiata"]])
    ok(fs.readFileSync(path.join(GRA, f), "utf8").includes(fn), `wspólny punkt silnika ${f} woła ${fn} (oba tryby)`);
  // kariera zawodnika (gałąź 2.0): jej moduły nie mają własnej kopii ludzi świata
  const kzDir = path.join(GRA, "src/engine/karieraZawodnika");
  if (fs.existsSync(kzDir)) {
    const kzKod = fs.readdirSync(kzDir).filter((f) => f.endsWith(".ts")).map((f) => fs.readFileSync(path.join(kzDir, f), "utf8")).join("\n");
    ok(!/function\s+(ludzieNowySezon|zapewnijLudziSwiata|osobaSwiata)\b/.test(kzKod), "karieraZawodnika bez kopii funkcji ludzi świata");
  }
}

async function sekcjaKibiceRelacje() {
  console.log("\n10. Kibice, część 1 (łatka 1.9) — relacje kibiców pierwszych drużyn w obu trybach");
  const { swiat, paraWSwiecie, kolejkaZRelacja } = await import("../latka19/scenariusz");
  const { profilKibicowMeczu } = await import("../../src/engine/kibiceRelacje");
  const sm = swiat(1910, false), sz = swiat(1910, true);
  const pm = paraWSwiecie(sm, "kosa"), pz = paraWSwiecie(sz, "kosa");
  ok(!!pm && JSON.stringify(pm) === JSON.stringify(pz), `ta sama para z kosą w świecie obu trybów (${pm ? sm.kluby[pm[0]].nazwa + " – " + sm.kluby[pm[1]].nazwa : "—"})`);
  if (pm && pz) ok(JSON.stringify(profilKibicowMeczu(sm, pm[0], pm[1])) === JSON.stringify(profilKibicowMeczu(sz, pz[0], pz[1])), "ten sam profil meczu kosy (kategoria, służby, ludzie świata) w obu trybach");
  for (const typ of ["kosa", "zgoda"] as const) {
    const m = kolejkaZRelacja("menedzer", typ), z = kolejkaZRelacja("zawodnik", typ);
    ok(m.zagrany && z.zagrany && m.teksty.length > 0 && JSON.stringify(m.teksty) === JSON.stringify(z.teksty), `${typ}: pełna kolejka — te same wpisy o meczu w obu trybach (${m.teksty.length})`);
    ok(m.stan === z.stan && m.kat === z.kat, `${typ}: ten sam stan relacji i kategoria meczu (${m.kat})`);
  }
  const dir = path.join(GRA, "src/engine/kibiceRelacje");
  const kod = fs.readdirSync(dir).filter((f) => f.endsWith(".ts")).map((f) => fs.readFileSync(path.join(dir, f), "utf8").replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "")).join("\n");
  ok(!/karieraZawodnika|trybGry|czyKarieraZawodnika/.test(kod), "engine/kibiceRelacje nie rozróżnia trybów");
  for (const [f, fn] of [["src/engine/sezon.ts", "profilKibicowMeczu"], ["src/engine/bezpieczenstwo.ts", "sluzbyMeczu"], ["src/engine/rejestrTransferow.ts", "reakcjaNaTransfer"], ["src/ui/zapis.ts", "zapewnijKibiceRelacji"]])
    ok(fs.readFileSync(path.join(GRA, f), "utf8").includes(fn), `wspólny punkt silnika ${f} woła ${fn} (oba tryby)`);
  const kzDir = path.join(GRA, "src/engine/karieraZawodnika");
  if (fs.existsSync(kzDir)) {
    const kzKod = fs.readdirSync(kzDir).filter((f) => f.endsWith(".ts")).map((f) => fs.readFileSync(path.join(kzDir, f), "utf8")).join("\n");
    ok(!/function\s+(profilKibicowMeczu|relacjaKlubow|reakcjaNaTransfer|planZabezpieczenia)\b/.test(kzKod), "karieraZawodnika bez kopii funkcji relacji kibiców");
  }
}

async function sekcjaTrybuny() {
  console.log("\n11. Kibice, część 2 (łatka 1.10) — oprawy, rozróby i kary, służby, wędrująca oprawa w obu trybach");
  const { swiat } = await import("../latka19/scenariusz");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const stan = (zawodnik: boolean) => { const s = swiat(1110, zawodnik); for (let d = 0; d < 35; d++) dalejDzien(s); return { t: JSON.stringify(s.trybunyKibicow), w: JSON.stringify(s.wedrujacaOprawa), n: s.trybunyKibicow?.zdarzenia.length ?? 0, k: s.trybunyKibicow?.kary.length ?? 0, h: s.trybunyKibicow?.hasze.length ?? 0 }; };
  const m = stan(false), z = stan(true);
  ok(m.n > 0 && m.h > 0, `po 35 dniach — zdarzenia: ${m.n}, kary: ${m.k}, projekty opraw: ${m.h}`);
  ok(m.t === z.t, "ten sam rejestr zdarzeń i kar, te same projekty opraw (strażnik) w obu trybach");
  ok(m.w === z.w, "ta sama trasa wędrującej oprawy w obu trybach");
  const dir = path.join(GRA, "src/engine/trybunyKibicow");
  const kod = fs.readdirSync(dir).filter((f) => f.endsWith(".ts")).map((f) => fs.readFileSync(path.join(dir, f), "utf8").replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "")).join("\n");
  ok(!/karieraZawodnika|trybGry|czyKarieraZawodnika/.test(kod), "engine/trybunyKibicow nie rozróżnia trybów");
  for (const [f, fn] of [["src/engine/sezon.ts", "rozrobySwiata"], ["src/engine/sezon.ts", "wedrujacaTydzien"], ["src/engine/oprawy.ts", "pokazWedrujaca"], ["src/engine/europa.ts", "kibiceUefa"], ["src/ui/zapis.ts", "zapewnijTrybuny"]])
    ok(fs.readFileSync(path.join(GRA, f), "utf8").includes(fn), `wspólny punkt silnika ${f} woła ${fn} (oba tryby)`);
}

async function main() {
  const tylko = arg("tylko", "");
  if (!tylko || tylko === "9") await sekcjaLudzieSwiata();
  if (!tylko || tylko === "10") await sekcjaKibiceRelacje();
  if (!tylko || tylko === "11") await sekcjaTrybuny();
  console.log(bledy.length ? `\nBŁĘDY (${bledy.length}):\n  ${bledy.join("\n  ")}` : "\nOK — parytet trybów zachowany");
  process.exit(bledy.length ? 1 : 0);
}
void main();
