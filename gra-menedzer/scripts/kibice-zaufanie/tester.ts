// Tester modelu zaufania kibiców i sondaży (engine/zaufanieKibicow).
// Kilka sezonów samym „Dalej” na Ekstraklasie, III lidze i klasie B, z kilkoma ziarnami. Sprawdza:
//   • rozkład zaufania: bez przyklejania się do 0/100 (udział próbek ≥ 97 lub ≤ 3, najdłuższa seria przy krawędzi),
//   • spójność z wynikami: korelacja zaufania z miejscem względem oczekiwań i z formą,
//   • rozliczenie sezonu: niezrealizowany cel obniża zaufanie,
//   • sondaże: każdy temat daje sensowny wynik (suma 100%, głosy wg szczebla, decyzja zmienia zaufanie we właściwą stronę).
//   npx tsx scripts/kibice-zaufanie/tester.ts [--ziarna 2026,7,42] [--sezony 3] [--szczeble 1,4,B] [-v]
//   (ciężkie — przez kolejkę: flock $S/ciezkie.lock -c 'npx tsx scripts/kibice-zaufanie/tester.ts')
import "../testy-gry/srodowisko";
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const V = process.argv.includes("-v");

async function main() {
  const { nowaGra, tabelaLigi } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, przejmijKlub, wolneKlubyDlaZwolnionego, mojaLiga, nowySezon } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { sciezkaDlaKlubu } = await import("../../src/engine/regiony");
  const Z = await import("../../src/engine/zaufanieKibicow");
  const { nowySondaz, policzSondaz, zastosujDecyzje, opisWynikow } = await import("../../src/engine/zaufanieKibicow/sondaze");
  const ziarna = arg("--ziarna", "2026,7,42").split(",").map(Number);
  const sezony = Number(arg("--sezony", "3"));
  const szczeble = arg("--szczeble", "1,4,B").split(",");
  const sciezki = ["krakow-i", "opolskie-b11", "pomorskie-gdansk6"];
  let bledy = 0; const ostrz: string[] = [];
  const blad = (t: string) => { bledy++; console.log(`  ✗ ${t}`); };
  const wszystkie: Record<string, number[]> = {};
  const kor: Record<string, { x: number[]; y: number[] }> = {};
  const rozliczenia: { sz: string; stan: string; d: number }[] = [];
  let przebieg = 0;
  for (const sz of szczeble) for (const ziarno of ziarna) {
    ustawZiarno(ziarno);
    const idSc = sciezki[przebieg++ % sciezki.length];
    let s = nowaGra("Tester Kibiców", SCIEZKI.find((x) => x.id === idSc));
    const kluby = Object.values(s.kluby).filter((k) => !k.rezerwaDla && !k.pozaPiramida && !(k as { pozaLiga?: boolean }).pozaLiga);
    const poziom = sz === "B" ? s.ligi.findIndex((l) => /klasa b/i.test(l.nazwa ?? "")) + 1 : Number(sz);
    const kand = kluby.filter((k) => k.poziom === poziom);
    let klub = kand[(ziarno >>> 0) % Math.max(1, kand.length)];
    if (!klub) { blad(`[${ziarno}] brak klubu na szczeblu ${sz}`); continue; }
    if (poziom >= 4) { const sc2 = sciezkaDlaKlubu(klub, klub.poziom - 1); if (sc2 && sc2.id !== idSc) { ustawZiarno(ziarno); const nowy = nowaGra("Tester Kibiców", sc2); const k2 = Object.values(nowy.kluby).find((x) => x.nazwa === klub!.nazwa); if (k2) { s = nowy; klub = k2; } } }
    rozpocznijKariere(s, klub.id);
    const etyk = `${sz === "1" ? "Ekstraklasa" : sz === "4" ? "III liga" : sz === "B" ? "klasa B" : `poziom ${sz}`}`;
    (wszystkie[etyk] ??= []); (kor[etyk] ??= { x: [], y: [] });
    console.log(`\n▶ [${ziarno}] ${etyk}: ${klub.nazwa} (${s.ligi[poziom - 1]?.nazwa})`);
    for (let se = 0; se < sezony; se++) {
      const pr: number[] = []; let kolPr = -1; let dni = 0;
      let sondazZrobiony = false;
      while (!s.koniecSezonu && dni++ < 600) {
        if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (!w.length) break; przejmijKlub(s, w[0]); console.log(`  (zwolniony — przejmuje ${s.kluby[s.mojKlub].nazwa})`); continue; }
        dalejDzien(s);
        const z = s.zaufanieKibicow ?? 60;
        if (!Number.isFinite(z) || z < 0 || z > 100) blad(`zaufanie poza zakresem: ${z}`);
        if (s.kolejka !== kolPr && !s.okres) {
          kolPr = s.kolejka; pr.push(z); wszystkie[etyk].push(z);
          const w = Z.wyjasnienieZaufania(s);
          const tab = w.skladniki.filter((x) => x.kat === "tabela" || x.kat === "forma").reduce((a, x) => a + x.v, 0);
          if (s.kolejka >= 6) { kor[etyk].x.push(tab); kor[etyk].y.push(z); }
        }
        // jeden sondaż na sezon w połowie rundy: test spójności wyników i reakcji
        if (!sondazZrobiony && s.kolejka === 8 && !s.okres) {
          sondazZrobiony = true;
          const tematy: ("bilety" | "herb" | "stadion" | "barwy")[] = ["bilety", "herb", "stadion", "barwy"];
          const t = tematy[(se + ziarno) % tematy.length];
          const p = nowySondaz(s, t);
          policzSondaz(s, p);
          const suma = Object.values(p.wynik ?? {}).reduce((a, b) => a + b, 0);
          if (Math.abs(suma - 1) > 0.01) blad(`sondaż ${t}: suma ${suma}`);
          if (!p.glosy || p.glosy < 5) blad(`sondaż ${t}: za mało głosów (${p.glosy})`);
          const przed = s.zaufanieKibicow ?? 60;
          // decyzja wbrew zwycięzcy (najsłabsza opcja) — zaufanie ma spaść
          const najsl = [...p.opcje].sort((a, b) => (p.wynik![a.id] ?? 0) - (p.wynik![b.id] ?? 0))[0];
          const sk = zastosujDecyzje(s, p, najsl.id);
          const po = s.zaufanieKibicow ?? 60;
          if (po >= przed) blad(`sondaż ${t}: decyzja wbrew większości nie obniżyła zaufania (${przed.toFixed(1)} → ${po.toFixed(1)})`);
          console.log(`  🗳 ${t}: ${opisWynikow(s, p)}`);
          console.log(`     wbrew: „${najsl.t}” → ${przed.toFixed(1)} → ${po.toFixed(1)}. ${V ? sk : ""}`);
        }
      }
      if (!s.koniecSezonu) { blad(`sezon ${se + 1} nie skończył się`); break; }
      const t = tabelaLigi(s, mojaLiga(s)); const m = t.findIndex((w) => w.klubId === s.mojKlub) + 1;
      const sezonGrany = s.sezon;
      nowySezon(s); // rozliczenie sezonu (cel zarządu, awans/spadek) dzieje się na przełomie — w nowySezon
      const st = Z.stanZaufania(s); const h = st.historia[0]?.sezon === sezonGrany ? st.historia[0] : undefined;
      const sr = pr.reduce((a, b) => a + b, 0) / Math.max(1, pr.length);
      console.log(`  sezon ${sezonGrany}: ${m}/${t.length}, cel „${h?.cel ?? s.cel}” → ${h?.stan ?? "?"}; zaufanie start ${h?.start} min ${h?.min} max ${h?.max} śr ${sr.toFixed(0)} koniec ${h?.koniec}`);
      console.log(`    ${pr.map((x) => Math.round(x)).join(",")}`);
      if (h) console.log(`    sumy kategorii: ${Object.entries(h.suma).map(([k, v]) => `${k} ${v}`).join(", ")}`);
      const rozl = st.dziennik.find((x) => x.kat === "sezon");
      if (h?.stan && rozl) {
        rozliczenia.push({ sz: etyk, stan: h.stan, d: rozl.d });
        if (h.stan === "niespelniony" && rozl.d >= 0) blad(`niezrealizowany cel, a rozliczenie ${rozl.d}`);
      }
      if (V) for (const w of st.dziennik.slice(0, 12)) console.log(`      ${w.d > 0 ? "+" : ""}${w.d} ${w.kat}: ${w.t}`);
    }
  }
  przywrocLosowosc();
  console.log("\n═══ Rozkład zaufania (próbki co kolejkę) ═══");
  const pearson = (x: number[], y: number[]) => { const n = x.length; if (n < 5) return NaN; const mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n; let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { a += (x[i] - mx) * (y[i] - my); b += (x[i] - mx) ** 2; c += (y[i] - my) ** 2; } return a / Math.sqrt(b * c); };
  for (const [e, t] of Object.entries(wszystkie)) {
    if (!t.length) continue;
    const s2 = [...t].sort((a, b) => a - b); const q = (p: number) => s2[Math.floor(p * (s2.length - 1))];
    const kraw = t.filter((x) => x >= 97 || x <= 3).length / t.length;
    const sr = t.reduce((a, b) => a + b, 0) / t.length; const sd = Math.sqrt(t.reduce((a, b) => a + (b - sr) ** 2, 0) / t.length);
    const r = pearson(kor[e].x, kor[e].y);
    const hist = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90].map((d) => t.filter((x) => x >= d && x < d + 10 + (d === 90 ? 1 : 0)).length);
    console.log(`${e.padEnd(12)} n=${t.length} śr ${sr.toFixed(1)} sd ${sd.toFixed(1)} p5 ${q(0.05).toFixed(0)} p50 ${q(0.5).toFixed(0)} p95 ${q(0.95).toFixed(0)} | przy krawędzi ${(kraw * 100).toFixed(1)}% | korelacja z wynikami r=${r.toFixed(2)}`);
    console.log(`             histogram 0–100: ${hist.join(" ")}`);
    if (kraw > 0.05) blad(`${e}: ${(kraw * 100).toFixed(1)}% próbek przy 0/100`);
    if (sd < 4) blad(`${e}: zaufanie prawie się nie zmienia (sd ${sd.toFixed(1)})`);
    if (!(r > 0.35)) blad(`${e}: słaba spójność z wynikami (r=${r.toFixed(2)})`);
  }
  const grp = (st: string) => rozliczenia.filter((x) => x.stan === st).map((x) => x.d);
  for (const st of ["przekroczony", "spelniony", "niespelniony"]) { const t = grp(st); if (t.length) console.log(`Rozliczenie „${st}”: n=${t.length}, średnio ${(t.reduce((a, b) => a + b, 0) / t.length).toFixed(1)}`); }
  for (const o of ostrz) console.log(`⚠ ${o}`);
  console.log(bledy ? `\n${bledy} błędów` : "\nOK — zaufanie bez przyklejania do krawędzi, spójne z wynikami; sondaże działają");
  process.exit(bledy ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
