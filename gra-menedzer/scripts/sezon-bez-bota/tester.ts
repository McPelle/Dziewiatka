// Test regresji: jeden sezon BEZ żadnej decyzji gracza (tylko „Dalej” — dalejDzien) na kilku szczeblach.
// Sezon musi dojść do końca (s.koniecSezonu) w rozsądnej liczbie dni, a kalendarz nie może stanąć.
// Jedyną legalną blokadą jest zwolnienie trenera (Pulpit pokazuje wtedy ekran „Zostałeś zwolniony” z listą klubów) —
// tester robi wtedy to samo co gracz: podpisuje pierwszy klub z listy i gra dalej (zgłasza to w raporcie).
//   npx tsx scripts/sezon-bez-bota/tester.ts [--ziarna 2026,7] [--szczeble 1,2,4,5,B,max]  (B = klasa B, max = najniższa klasa ścieżki) [--dni 520] [--bez-zwolnien]
//   --bez-zwolnien: zwolnienie traktowane jako błąd (do strojenia balansu „asystent prowadzi drużynę”).
//   [--sciezki krakow-i,opolskie-b11,…] — prawdziwe ścieżki (województwo → klasa B), po kolei dla kolejnych przebiegów;
//   „losowy” = dawny sztuczny „Losowy region” (tylko jako zapas — tam „III liga” to kluby klasy A spod Krakowa).
//   Klub szczebla ≥ 4 dostaje ścieżkę zgodną z województwem (sciezkaDlaKlubu), jak w ekranie Nowa gra.
import "../testy-gry/srodowisko"; // zaślepki natywne — przed silnikiem
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };

async function main() {
  const { nowaGra, tabelaLigi } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, przejmijKlub, wolneKlubyDlaZwolnionego, mojaLiga } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { dataGry } = await import("../../src/engine/extranet");
  const { dataOkresu } = await import("../../src/engine/okres");
  const ziarna = arg("--ziarna", "2026").split(",").map(Number);
  const szczeble = arg("--szczeble", "1,2,4,5,B,max").split(",");
  const maxDni = Number(arg("--dni", "520"));
  const bezZwolnien = process.argv.includes("--bez-zwolnien");
  const { silaKlubu } = await import("../../src/engine/swiat");
  const { formacjaAI } = await import("../../src/engine/sezon");
  const { autoSklad, silaSkladu } = await import("../../src/engine/mecz");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { sciezkaDlaKlubu } = await import("../../src/engine/regiony");
  const sciezki = arg("--sciezki", "krakow-i,opolskie-b11,pomorskie-gdansk6,mazowieckie-warszawa-vi,lodzkie-sieradz-klasa-b-gr-viii").split(",");
  const rownowaga: number[] = [], rownowagaXI: number[] = [];
  let bledy = 0, przebieg = 0;
  for (const ziarno of ziarna) for (const sz of szczeble) {
    ustawZiarno(ziarno);
    const idSc = sciezki[przebieg++ % sciezki.length];
    const sc = idSc === "losowy" ? undefined : SCIEZKI.find((x) => x.id === idSc);
    if (idSc !== "losowy" && !sc) { console.log(`✗ nieznana ścieżka ${idSc}`); bledy++; continue; }
    let s = nowaGra("Tester Bez Bota", sc);
    const kluby = Object.values(s.kluby).filter((k) => !k.rezerwaDla && !k.pozaPiramida && !(k as { pozaLiga?: boolean }).pozaLiga);
    const poziom = sz === "max" ? Math.max(...kluby.map((k) => k.poziom)) : sz === "B" ? s.ligi.findIndex((l) => /klasa b/i.test(l.nazwa ?? "")) + 1 : Number(sz);
    let klub = poziom === 1 ? (kluby.find((k) => k.nazwa === "Górnik Zabrze") ?? kluby.find((k) => k.poziom === 1)) : kluby.find((k) => k.poziom === poziom);
    if (!klub) { console.log(`✗ [${ziarno}] szczebel ${sz}: brak klubu`); bledy++; continue; }
    if (sc) { // ścieżka zgodna z województwem klubu (jak NowaGra.wybierz / testy-gry/kariera.ts)
      const sc2 = sciezkaDlaKlubu(klub, klub.poziom - 1);
      if (sc2 && sc2.id !== sc.id) { ustawZiarno(ziarno); const nowy = nowaGra("Tester Bez Bota", sc2); const k2 = Object.values(nowy.kluby).find((x) => x.nazwa === klub!.nazwa); if (k2) { s = nowy; klub = k2; } }
    }
    rozpocznijKariere(s, klub.id);
    const liga = s.ligi[poziom - 1]?.nazwa ?? `poziom ${poziom}`;
    const zwolnienia: string[] = [];
    let stoi = 0, dni = 0, ostatnia = "", blad = "";
    // Równowaga (gracz bez decyzji vs AI): ranking siły kadry na starcie, średnie morale/kondycja/forma 14 najlepszych
    // zawodników klubu gracza i klubów AI tej ligi, próbkowane przy każdej nowej kolejce.
    const ligaStart = mojaLiga(s);
    const rankSily = ligaStart.kluby.slice().sort((a, b) => silaKlubu(s, b) - silaKlubu(s, a)).indexOf(s.mojKlub) + 1;
    const silaStart = silaKlubu(s, s.mojKlub);
    // druga miara: siła jedenastki tak, jak ustawiłby ją sztab AI (autoSklad w formacji AI, pozycje, kondycja, morale, forma
    // na starcie) — średnia 11 najlepszych nie widzi dziur na pozycjach ani nadmiaru zawodników jednej formacji
    const silaXI = (id: string) => { const f = formacjaAI(id); const x = silaSkladu(s, autoSklad(s, id, f), f); return x.atak + x.obrona; };
    const rankXI = ligaStart.kluby.slice().sort((a, b) => silaXI(b) - silaXI(a)).indexOf(s.mojKlub) + 1;
    const pr = { moj: { m: 0, k: 0, f: 0, n: 0 }, ai: { m: 0, k: 0, f: 0, n: 0 } };
    let kolPr = -1;
    const probka = () => {
      if (s.kolejka === kolPr || s.zwolniony) return; kolPr = s.kolejka;
      for (const kid of mojaLiga(s).kluby) {
        const zs = (s.kluby[kid]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter((z) => z && z.kontuzja === 0).sort((a, b) => b.umiej - a.umiej).slice(0, 14);
        const c = kid === s.mojKlub ? pr.moj : pr.ai;
        for (const z of zs) { c.m += z.morale; c.k += z.kondycja; c.f += z.forma; c.n++; }
      }
    };
    const sr = (c: { m: number; k: number; f: number; n: number }) => c.n ? `m ${(c.m / c.n).toFixed(0)} k ${(c.k / c.n).toFixed(0)} f ${(c.f / c.n).toFixed(1)}` : "-";
    const data = () => (s.okres ? dataOkresu(s) : dataGry(s)).toISOString().slice(0, 10) + `|${s.kolejka}|${s.dzien ?? 0}|${s.okres?.dzien ?? ""}`;
    for (; dni < maxDni && !s.koniecSezonu; dni++) {
      if (s.zwolniony) {
        const t = tabelaLigi(s, mojaLiga(s)); const m = t.findIndex((w) => w.klubId === s.mojKlub) + 1;
        zwolnienia.push(`${s.kluby[s.mojKlub]?.nazwa} po ${s.kolejka}. kolejce (${m}/${t.length}, ${t[m - 1]?.pkt ?? 0} pkt)`);
        const nowe = wolneKlubyDlaZwolnionego(s);
        if (bezZwolnien || !nowe.length) { blad = nowe.length ? "zwolnienie (--bez-zwolnien)" : "zwolniony i brak klubów do objęcia — gracz utknąłby"; break; }
        przejmijKlub(s, nowe[0]);
        continue;
      }
      dalejDzien(s);
      probka();
      const d = data();
      stoi = d === ostatnia ? stoi + 1 : 0; ostatnia = d;
      if (stoi >= 10) { blad = `kalendarz stoi od 10 dni (${d}${s.okres ? `, okres ${s.okres.rodzaj}` : ""})`; break; }
    }
    if (!blad && !s.koniecSezonu) blad = `sezon nie skończył się po ${maxDni} dniach (kolejka ${s.kolejka}, dzień ${s.dzien ?? 0}${s.okres ? `, okres ${s.okres.rodzaj}` : ""})`;
    let miejsce = "";
    if (!s.zwolniony) { const t = tabelaLigi(s, mojaLiga(s)); const m = t.findIndex((w) => w.klubId === s.mojKlub) + 1; miejsce = `${m}/${t.length}, ${t[m - 1]?.pkt ?? 0} pkt`; }
    if (!zwolnienia.length && !s.zwolniony) { const t = tabelaLigi(s, ligaStart); const m = t.findIndex((w) => w.klubId === s.mojKlub) + 1; if (m > 0) { rownowaga.push(m - rankSily); rownowagaXI.push(m - rankXI); miejsce += ` (siła kadry #${rankSily}, różnica ${m - rankSily >= 0 ? "+" : ""}${m - rankSily}; siła XI #${rankXI}, różnica ${m - rankXI >= 0 ? "+" : ""}${m - rankXI}; siła ${silaStart.toFixed(1)}→${silaKlubu(s, s.mojKlub).toFixed(1)}, na koniec #${ligaStart.kluby.slice().sort((a, b) => silaKlubu(s, b) - silaKlubu(s, a)).indexOf(s.mojKlub) + 1}; gracz ${sr(pr.moj)} | AI ${sr(pr.ai)})`; } }
    const ok = !blad;
    if (!ok) bledy++;
    console.log(`${ok ? "✓" : "✗"} [${ziarno}] ${s.sciezka ? `${s.sciezka} · ` : ""}${liga}: ${klub.nazwa} — ${dni} dni${miejsce ? `, ${s.kluby[s.mojKlub]?.nazwa}: ${miejsce}` : ""}${zwolnienia.length ? ` · zwolnienia: ${zwolnienia.join("; ")}` : ""}${blad ? ` · BŁĄD: ${blad}` : ""}`);
  }
  przywrocLosowosc();
  const sr = (x: number[]) => (x.reduce((a, b) => a + b, 0) / x.length).toFixed(1), srAbs = (x: number[]) => sr(x.map(Math.abs));
  if (rownowaga.length) console.log(`\nRównowaga (n=${rownowaga.length}; dodatnie = gracz bez decyzji gorszy niż jego kadra):\n  miejsce − ranking siły kadry (top 11): średnio ${sr(rownowaga)}, |średnio| ${srAbs(rownowaga)}\n  miejsce − ranking siły XI (jak AI):    średnio ${sr(rownowagaXI)}, |średnio| ${srAbs(rownowagaXI)}`);
  console.log(bledy ? `\n${bledy} błędów` : "\nOK — każdy sezon bez decyzji gracza dobiegł końca");
  process.exit(bledy ? 1 : 0);
}
main();
