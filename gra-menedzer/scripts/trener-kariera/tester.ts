// Tester karuzeli trenerskiej (engine/karuzelaTrenerska): kilka sezonów kariery na Ekstraklasie, III lidze i klasie B
// z rozstaniem za porozumieniem / rezygnacją, przerwą „bez pracy” (odpoczynek, TV, staż, kurs, kadra wojewódzka),
// ofertami i nowym klubem, zwolnieniem przez zarząd, zapowiedzią odejścia z końcem sezonu. Do tego statystyki świata:
// trenerzy tymczasowi AI (licencje, 60 dni, z tymczasowego na stałe), tożsamość taktyczna (formacje, kryzysy) i raport skauta.
//   npx tsx scripts/trener-kariera/tester.ts [--ziarna 2026,7] [--szczeble 1,4,B] [--sezony 2] [--cicho]
// Ciężki (pełne sezony) — uruchamiaj przez kolejkę: flock …/ciezkie.lock -c 'npx tsx scripts/trener-kariera/tester.ts'
import "../testy-gry/srodowisko";
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko";
// 1.19 (punkt 38): tester przeniesiony z kopii lokalnej do repozytorium. Moduł silnika src/engine/karuzelaTrenerska/ nie jest jeszcze
// w gałęzi gry (był tylko lokalnie) — bez niego tester kończy się kodem 3 z opisem luki zamiast błędu importu.
{ const _fs = require("node:fs") as typeof import("node:fs"); const _p = require("node:path") as typeof import("node:path");
  if (!_fs.existsSync(_p.join(__dirname, "../../src/engine/karuzelaTrenerska"))) { console.log("LUKA: brak modułu src/engine/karuzelaTrenerska/ w tej gałęzi — tester czeka na jego dołączenie (lista zaległości, punkt 38)."); process.exit(3); } }

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const cicho = process.argv.includes("--cicho");

async function main() {
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, przejmijKlub, wolneKlubyDlaZwolnionego, nowySezon, barazDoRozegrania, symulujBarazGracza, scoutRywala, formacjaAI } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { sciezkaDlaKlubu } = await import("../../src/engine/regiony");
  const KT = await import("../../src/engine/karuzelaTrenerska");
  const ziarna = arg("--ziarna", "2026").split(",").map(Number);
  const szczeble = arg("--szczeble", "1,4,B").split(",");
  const sezony = Number(arg("--sezony", "2"));
  const sciezki = ["krakow-i", "opolskie-b11", "lodzkie-sieradz-klasa-b-gr-viii"];
  let bledy = 0, przebieg = 0;
  const probki = new Map<string, string>();
  const zbierz = (s: import("../../src/engine/types").StanGry, od: number) => { for (const w of s.wiadomosci.slice(0, Math.max(0, s.wiadomosci.length - od))) { const k = w.tekst.slice(0, 3); const kl = /^(🔴|🆕|✅|📋|⚖️|🤝|🚪|📣|📨|🪑|🔋|🪫|📂)/.exec(w.tekst)?.[1]; if (kl && [...probki.keys()].filter((x) => x.startsWith(kl)).length < 4) probki.set(`${kl}${probki.size}`, w.tekst); void k; } };
  const fail = (t: string) => { bledy++; console.log(`  ✗ ${t}`); };

  for (const ziarno of ziarna) for (const sz of szczeble) {
    ustawZiarno(ziarno + przebieg);
    const sc = SCIEZKI.find((x) => x.id === sciezki[przebieg++ % sciezki.length]);
    let s = nowaGra("Tester Karuzeli", sc);
    const kluby = Object.values(s.kluby).filter((k) => !k.rezerwaDla && !k.pozaPiramida && !(k as { pozaLiga?: boolean }).pozaLiga);
    const poziom = sz === "B" ? s.ligi.findIndex((l) => /klasa b/i.test(l.nazwa ?? "")) + 1 : Number(sz);
    let klub = kluby.find((k) => k.poziom === poziom);
    if (!klub) { fail(`[${ziarno}] brak klubu szczebla ${sz}`); continue; }
    if (sc) { const sc2 = sciezkaDlaKlubu(klub, klub.poziom - 1); if (sc2 && sc2.id !== sc.id) { const nowy = nowaGra("Tester Karuzeli", sc2); const k2 = Object.values(nowy.kluby).find((x) => x.nazwa === klub!.nazwa); if (k2) { s = nowy; klub = k2; } } }
    rozpocznijKariere(s, klub.id);
    console.log(`\n▶ [${ziarno}] ${s.ligi[poziom - 1]?.nazwa} — ${klub.nazwa} (${s.sciezka ?? "—"})`);
    const t0 = Date.now(); let tygodniBez = 0, msTyg = 0, nTyg = 0;
    const formacje = new Map<string, number>();
    const scenariusz = (sez: number) => (przebieg + sez) % 3; // 0: porozumienie, 1: rezygnacja, 2: zwolnienie przez zarząd
    for (let sez = 0; sez < sezony; sez++) {
      const plan = scenariusz(sez);
      let zrobione = false, dni = 0;
      while (!s.koniecSezonu && dni++ < 600) {
        const n = s.ligi[s.kluby[s.mojKlub].poziom - 1]?.terminarz.length || 30;
        if (!zrobione && !s.zwolniony && s.kolejka >= Math.max(4, Math.floor(n * 0.4))) {
          zrobione = true;
          if (plan === 2) { s.zarzad = 0; console.log(`  · sezon ${s.sezon}: zarząd traci cierpliwość (test zwolnienia)`); }
          else {
            const o = KT.opcjeRozstania(s)!;
            const typ = plan === 0 ? "porozumienie" : "rezygnacja";
            const kasaPrzed = s.kluby[s.mojKlub].kasa;
            const b = KT.rozstanieZKlubem(s, typ);
            if (b) fail(`rozstanie: ${b}`);
            console.log(`  · sezon ${s.sezon}, kolejka ${s.kolejka}: ${typ} (umowa ${o.typUmowy}, zarząd ${o.postawaZarzadu}, odprawa ${o.odprawa}, kara ${o.karaRezygnacji}; kasa klubu ${kasaPrzed} → ${s.kluby[s.mojKlub].kasa}; kibice: ${o.reakcjaKibicow})`);
            if (!s.zwolniony) fail("po rozstaniu trener nadal w klubie");
          }
        }
        if (s.zwolniony) {
          const bp = KT.zapewnijBezPracy(s)!;
          const stary = s.kluby[s.mojKlub];
          if (!stary.trenerNazwisko) fail(`stary klub ${stary.nazwa} bez trenera po odejściu gracza`);
          const kolPrzed = s.kolejka, sezPrzed = s.sezon;
          const plany = ["odpoczynek", "tv", "staz", "obserwacje", "kadraWoj", "tv", "obserwacje"] as const;
          let w = 0;
          for (; w < 14 && !(KT.stanKaruzeli(s).bezPracy?.oferty.length); w++) {
            const e = KT.ustawPlan(s, plany[w % plany.length]); if (e && !cicho && w < 7) console.log(`    plan ${plany[w % plany.length]}: ${e}`);
            if (w === 1) { const k = KT.kursBezKlubu(s); console.log(`    kurs: ${k ?? `zapis na UEFA ${s.kursLicencji?.cel} (${s.kursLicencji?.pozostalo} tyg.)`}`); }
            const ta = Date.now(); KT.czekajTydzien(s); msTyg += Date.now() - ta; nTyg++; tygodniBez++;
            if (!s.zwolniony) { fail("czekajTydzien zdjął status bez pracy"); break; }
          }
          const bp2 = KT.stanKaruzeli(s).bezPracy ?? bp;
          console.log(`    ${w} tyg. bez pracy (świat: ${sezPrzed}/${kolPrzed} → ${s.sezon}/${s.kolejka}), renoma ${KT.renomaTrenera(s)} (${KT.opisRenomy(KT.renomaTrenera(s))}), portfel ${bp2.portfel} zł, świeżość ${bp2.swiezosc}, staże ${bp2.staze}, TV ${bp2.wystepyTV}`);
          if (!cicho) for (const x of bp2.wpisy.slice(0, 6).reverse()) console.log(`      ${x.ikona} ${x.tekst}`);
          if (w > 1 && s.sezon === sezPrzed && s.kolejka === kolPrzed && !s.okres) fail("świat nie ruszył podczas przerwy");
          if (bp2.oferty.length) {
            const o = bp2.oferty[0]; const k = s.kluby[o.klubId];
            console.log(`    ✍ oferta: ${k.nazwa} (${s.ligi[k.poziom - 1]?.nazwa}) ${o.pensja} zł${o.tymczasowy ? ", strażak do końca sezonu" : `, ${o.lata} sez.`}, cel: ${o.cel}${o.warunkowo ? ` [${o.warunkowo}]` : ""} — ${o.powod}`);
            const b = KT.przyjmijOferteBezPracy(s, 0); if (b) fail(`przyjęcie oferty: ${b}`);
          } else {
            const wolne = wolneKlubyDlaZwolnionego(s); if (!wolne.length) { fail("brak ofert i klubów"); break; }
            console.log(`    brak ofert — agent: ${s.kluby[wolne[0]].nazwa}`); przejmijKlub(s, wolne[0]);
          }
          if (s.zwolniony) fail("po podpisaniu nadal bez pracy");
          if (KT.stanKaruzeli(s).bezPracy) fail("stan bez pracy nie wyczyszczony");
          if (s.kluby[s.mojKlub].trenerNazwisko) fail("trener AI nowego klubu nie odszedł na rynek");
          continue;
        }
        const od = s.wiadomosci.length; dalejDzien(s); zbierz(s, od);
      }
      if (s.koniecSezonu) {
        for (let i = 0; i < 6 && barazDoRozegrania(s); i++) symulujBarazGracza(s);
        // statystyki tożsamości (przed nowym sezonem)
        for (const l of s.ligi) for (const id of l.kluby) if (id !== s.mojKlub) { const f = formacjaAI(id, s); formacje.set(f, (formacje.get(f) ?? 0) + 1); }
        if (sez === 0 && plan !== 2 && szczeble.length) { /* sezon 2: zapowiedź odejścia */ }
        nowySezon(s);
        if (sez + 1 < sezony && (przebieg + sez) % 2 === 0 && !s.zwolniony) { const e = KT.rozstanieZKlubem(s, "zapowiedz"); console.log(`  · zapowiedź odejścia z końcem sezonu ${s.sezon}: ${e ?? "ogłoszona (umowa do " + s.trenerKontraktDo + ")"}`); }
      }
    }
    // świat: tymczasowi, tożsamość, skaut
    const K = KT.stanKaruzeli(s);
    const ile = (p: string) => K.zmiany.filter((z) => z.powod === p).length;
    console.log(`  świat: zmian na ławkach ${K.zmiany.length} — tymczasowi ${ile("tymczasowy")}, z tymczasowego na stałe ${ile("naStale")}, następcy ${ile("nastepca")}, od razu ${ile("zwolnienie")}; aktywni tymczasowi: ${Object.keys(K.tymczasowi).length}`);
    const zgody = Object.values(K.tymczasowi).map((t) => t.zgoda); if (zgody.length) console.log(`  licencje tymczasowych: ${zgody.join(", ")}`);
    console.log(`  formacje AI (koniec sezonów): ${[...formacje.entries()].sort((a, b) => b[1] - a[1]).map(([f, n]) => `${f} ${n}`).join(", ")}`);
    if (formacje.size < 5) fail("za mała różnorodność formacji AI");
    const liga = s.ligi[s.kluby[s.mojKlub].poziom - 1]; const ryw = liga.kluby.find((id) => id !== s.mojKlub);
    if (ryw) { const sc3 = scoutRywala(s, ryw); console.log(`  skaut → ${sc3.nazwa}: ${sc3.formacja}; ${(sc3.trener ?? []).map((x) => `${x.etyk}: ${x.wart}`).join(" | ")}`); if (!sc3.trener?.length) fail("raport skauta bez trenera"); }
    console.log(`  kariera: ${(s.trenerKariera ?? []).map((w) => `${w.klub} ${w.od}–${w.do ?? "…"} (${w.mecze} m.)`).join(" → ")}`);
    console.log(`  rozstania: ${K.rozstania.map((r) => `${r.typ}@${r.klub}`).join(", ")}`);
    console.log(`  czas: ${((Date.now() - t0) / 1000).toFixed(1)} s, tydzień bez pracy śr. ${nTyg ? Math.round(msTyg / nTyg) : 0} ms (${tygodniBez} tyg.)`);
  }
  przywrocLosowosc();
  console.log(`\nPróbki wiadomości:`); for (const t of probki.values()) console.log(`  ${t}`);
  console.log(bledy ? `\n✗ błędów: ${bledy}` : `\n✓ bez błędów`);
  process.exit(bledy ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
