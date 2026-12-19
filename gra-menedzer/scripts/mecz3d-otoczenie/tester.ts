// TESTER OTOCZENIA MECZU 3D (src/ui/three/otoczenieMeczu): plan służb, mediów, podających, rozgrzewki i ławki wg szczebla oraz
// reżyser reakcji trybun na prawdziwych meczach na żywo (silnik meczNaZywo) — Ekstraklasa, III liga, klasa B, kilka sezonów
// (różne pary z terminarza, daty z kalendarza szczebla → temperatura ławki). Sprawdza realia i spójność:
//  • klasa B: porządkowi z klubu (2–3), bez policji, bez fali i latarek, piłki podaje działacz, zmiany bez tablicy, odzież klubowa na ławce jak w Ekstraklasie (2.11.1);
//  • Ekstraklasa: stewardzi przodem do trybun (≥ 14 przy boisku), policja przy sektorze gości, fotoreporterzy za bramkami,
//    system wielu piłek ze stojakami, rozgrzewka w strefie za bramką, tablica elektroniczna, fala na dużych stadionach;
//  • reakcje: każda kartka gospodarzy → gwizdy, karny dla gości → gwizdy, wychodzenie tylko przy wysokiej porażce gospodarzy;
//  • koszt: limity postaci z modelem (telefon / tryb lekki) — szkielet ~10 siatek na osobę.
//   npx tsx scripts/mecz3d-otoczenie/tester.ts [--sezony 3] [--mecze 4]
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijMeczNaZywo, krokMinuty } from "../../src/engine/meczNaZywo";
import { oprawaSzczebla } from "../../src/engine/realizmMeczu/szczebel";
import { planZabezpieczenia } from "../../src/engine/bezpieczenstwo";
import { szczebelPoziomu } from "../../src/engine/obsadaSedziowska";
import { jestDerby } from "../../src/engine/derby";
import { dateKolejki, kalendarzSzczebla } from "../../src/engine/kalendarz";
import { haszDna } from "../../src/engine/dna";
import { planOtoczeniaMeczu, nowyRezyserTrybun, wierzchLawki, type PlanOtoczenia } from "../../src/ui/three/otoczenieMeczu";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string, d: number) => { const i = process.argv.indexOf(n); return i > 0 ? +process.argv[i + 1] : d; };
const SEZONY = arg("--sezony", 3), MECZE = arg("--mecze", 4);
let bledy = 0; const blad = (t: string) => { bledy++; console.log("  BŁĄD: " + t); };
const s = nowaGra("Tester otoczenia") as StanGry;
const ligaNa = (pred: (n: string, p: number) => boolean) => s.ligi.find((l) => pred(l.nazwa, l.poziom));
const LIGI: [string, ReturnType<typeof ligaNa>][] = [
  ["Ekstraklasa", ligaNa((_, p) => p === 1)],
  ["III liga", ligaNa((n, p) => /III liga/i.test(n) || p === 4)],
  ["klasa B", ligaNa((n) => /klasa b/i.test(n))],
];
// przybliżona temperatura dnia meczu z miesiąca (Polska, środek dnia) — do testu ławki
const TEMP = [0, 2, 7, 13, 18, 22, 24, 24, 19, 13, 7, 2];
const opisPlanu = (p: PlanOtoczenia) => `służby ${p.sluzby.ile}× ${p.sluzby.napis}, policja ${p.policja.ile}${p.policja.tarcze ? " (tarcze)" : ""}, foto ${p.foto.naBramke}/bramkę${p.foto.amator ? " (amator)" : ""}, podający ${p.podajacy.ile}× ${p.podajacy.kto}${p.podajacy.stojaki ? ` + ${p.podajacy.stojaki} stojaków` : ""}, rozgrzewka ${p.rozgrzewka.ile} od ${p.rozgrzewka.odMin}' (${p.rozgrzewka.miejsce}), tablica ${p.tablicaZmian}, fala ${p.trybuny.fala.mozliwa ? "tak" : "nie"}, latarki ${p.trybuny.latarki.mozliwe ? "tak" : "nie"}, barierka ${p.trybuny.barierka}`;

for (const [nazwa, liga] of LIGI) {
  if (!liga) { blad(`brak ligi: ${nazwa}`); continue; }
  const sz = szczebelPoziomu(s, liga.poziom);
  console.log(`\n═══ ${nazwa} (${liga.nazwa}, szczebel ${sz}) ═══`);
  const kal = kalendarzSzczebla(liga.nazwa, liga.poziom), nK = Math.max(1, liga.terminarz.length);
  const st = { mecze: 0, fale: 0, latarkiS: 0, maxWych: 0, wychBezStraty: 0, kartkiDom: 0, gwizdyKartka: 0, karnyG: 0, gwizdyKarny: 0, koniec: 0, kurtki: 0, lawka: 0 };
  for (let sezon = 0; sezon < SEZONY; sezon++) for (let mi = 0; mi < MECZE; mi++) {
    const k = (sezon * 7 + mi * 3) % nK, para = liga.terminarz[k]?.[mi % Math.max(1, liga.terminarz[k]?.length ?? 1)];
    const [domId, goscId] = para ? [para[0], para[1]] as [string, string] : [liga.kluby[mi % liga.kluby.length], liga.kluby[(mi + 1) % liga.kluby.length]];
    const kd = s.kluby[domId], kg = s.kluby[goscId]; if (!kd || !kg) continue;
    const data = dateKolejki((s.sezon ?? 2026) + sezon, nK, k, kal), temp = TEMP[data.getMonth()];
    const widzowie = Math.round(kd.pojemnosc * Math.min(0.95, 0.3 + kd.renoma * 0.55)), derby = !!jestDerby(s, domId, goscId);
    const op = oprawaSzczebla(s, { domId, goscId, widzowie });
    const zab = planZabezpieczenia(s, kd, widzowie, derby);
    const wieczor = data.getMonth() >= 8 || data.getMonth() <= 2;
    const plan = planOtoczeniaMeczu({ szczebel: sz, op, widzowie, pojemnosc: kd.pojemnosc, plan: zab, derby, sektorGosci: Math.round(kd.pojemnosc * 0.05), wieczor, klucz: `${domId}-${goscId}` });
    if (sezon === 0 && mi < 2) console.log(`  ${kd.nazwa} – ${kg.nazwa} (${widzowie} widzów, ${data.toISOString().slice(0, 10)}): ${opisPlanu(plan)}`);
    // ——— realia wg szczebla ———
    if (sz === "B" || sz === "C" || sz === "A") {
      if (plan.sluzby.rodzaj !== "porzadkowy" && kd.pojemnosc < 1000) blad(`${nazwa}: służby ${plan.sluzby.rodzaj} na boisku bez imprezy masowej`);
      if (plan.sluzby.ile > 3) blad(`${nazwa}: ${plan.sluzby.ile} porządkowych przy boisku`);
      if (plan.policja.ile && !derby) blad(`${nazwa}: policja bez derbów`);
      if (plan.trybuny.fala.mozliwa || plan.trybuny.latarki.mozliwe) blad(`${nazwa}: fala/latarki na boisku amatorskim`);
      if (plan.podajacy.kto !== "dzialacz") blad(`${nazwa}: piłki podaje ${plan.podajacy.kto}`);
      if (plan.tablicaZmian === "elektroniczna") blad(`${nazwa}: elektroniczna tablica zmian`);
    }
    if (sz === "ekstraklasa") {
      if (plan.sluzby.rodzaj !== "steward" || plan.sluzby.ile < 14) blad(`${nazwa}: służby ${plan.sluzby.ile}× ${plan.sluzby.rodzaj}`);
      if (plan.foto.naBramke < 2 || plan.foto.amator) blad(`${nazwa}: fotoreporterzy ${plan.foto.naBramke}`);
      if (plan.podajacy.kto !== "chlopcy" || !plan.podajacy.stojaki) blad(`${nazwa}: brak systemu wielu piłek`);
      if (plan.rozgrzewka.ile < 3 || plan.rozgrzewka.miejsce !== "zaBramka") blad(`${nazwa}: rozgrzewka ${plan.rozgrzewka.ile} ${plan.rozgrzewka.miejsce}`);
      if (plan.tablicaZmian !== "elektroniczna") blad(`${nazwa}: tablica zmian ${plan.tablicaZmian}`);
      if (widzowie >= 15000 && !plan.trybuny.fala.mozliwa) blad(`${nazwa}: brak fali przy ${widzowie} widzach`);
    }
    if (sz === "3liga" && (plan.policja.tarcze && !derby)) blad(`${nazwa}: tarcze policji bez derbów`);
    // koszt na telefonie: postacie z modelem dodane przez otoczenie (służby, policja, foto, podający) — limit
    const lekki = planOtoczeniaMeczu({ szczebel: sz, op, widzowie, pojemnosc: kd.pojemnosc, plan: zab, derby, lekka: true, sektorGosci: 0, klucz: `${domId}-${goscId}` });
    const osobLekko = lekki.sluzby.ile + lekki.policja.ile + lekki.foto.naBramke * 2 + lekki.podajacy.ile;
    if (osobLekko > 30) blad(`${nazwa}: tryb lekki — ${osobLekko} postaci otoczenia (limit 30)`);
    // ——— ławka ———
    for (const id of kd.zawodnicy.slice(11, 18)) { st.lawka++; const w = wierzchLawki(null, plan, id, temp, ["#c8102e", "#ffffff"]); if (w) st.kurtki++; }
    // ——— mecz na żywo + reżyser trybun ———
    s.mojKlub = domId; const m = rozpocznijMeczNaZywo(s, domId, goscId);
    m.bezp = { ryzyko: 0, plan: zab, derby, widzowie, poziom: kd.poziom };
    const rez = nowyRezyserTrybun(plan, haszDna(`${domId}-${goscId}:${sezon}`));
    let falaPop = 0, nKart = 0, nKom = 0, wychPop = 0;
    for (let i = 0; i < 160 && !m.koniec; i++) {
      krokMinuty(s, m);
      for (let t = 0; t < 10; t++) {
        const r = rez.krok(1, m, { gra: true, wieczor });
        if (r.fala > 0 && falaPop === 0) st.fale++; falaPop = r.fala;
        if (r.latarki) st.latarkiS++;
        st.maxWych = Math.max(st.maxWych, r.wychodza);
        if (r.wychodza > wychPop + 1e-6 && m.gg - m.gd < plan.trybuny.wychodzenie.odStraty && !m.koniec) st.wychBezStraty++; wychPop = r.wychodza;
      }
      for (; nKart < m.kartki.length; nKart++) if (m.kartki[nKart].klubId === domId) st.kartkiDom++;
      for (; nKom < m.komentarz.length; nKom++) { /* licznik */ }
    }
    for (let t = 0; t < 30; t++) rez.krok(1, m, { gra: false, wieczor });
    st.mecze++;
    st.gwizdyKartka += rez.log.filter((l) => /dla gospodarzy — gwizdy/.test(l)).length;
    st.karnyG += rez.log.filter((l) => /karny dla gości/.test(l)).length; st.gwizdyKarny += rez.log.filter((l) => /karny dla gości — gwizdy/.test(l)).length;
    if (rez.log.some((l) => /koniec —/.test(l))) st.koniec++;
    if ((plan.grupa === "amatorska") && rez.log.some((l) => /fala/.test(l))) blad(`${nazwa}: fala w meczu amatorskim`);
    if (sezon === 0 && mi === 0) console.log("  reakcje (pierwszy mecz):", rez.log.slice(0, 8).join(" · ") || "—", `· wynik ${m.gd}:${m.gg}`);
  }
  console.log(`  mecze ${st.mecze}: fale ${st.fale}, latarki ${st.latarkiS} s, maks. wyszło ${(st.maxWych * 100).toFixed(0)}%, kartki gosp. ${st.kartkiDom} → gwizdy ${st.gwizdyKartka}, karne gości ${st.karnyG} → gwizdy ${st.gwizdyKarny}, koniec ${st.koniec}/${st.mecze}, kurtki na ławce ${st.kurtki}/${st.lawka}`);
  if (st.gwizdyKartka !== st.kartkiDom) blad(`${nazwa}: kartki gospodarzy ${st.kartkiDom}, a gwizdów ${st.gwizdyKartka}`);
  if (st.gwizdyKarny !== st.karnyG) blad(`${nazwa}: karne dla gości bez gwizdów`);
  if (st.koniec !== st.mecze) blad(`${nazwa}: brak reakcji na koniec meczu`);
  if (st.wychBezStraty) blad(`${nazwa}: kibice wychodzą bez wysokiej porażki (${st.wychBezStraty} s)`);
}
// ——— fala i latarki na syntetycznym meczu: Ekstraklasa, wieczór, gospodarze prowadzą 3:0 od 60. minuty ———
{ const p = planOtoczeniaMeczu({ szczebel: "ekstraklasa", widzowie: 30000, pojemnosc: 42000, wieczor: true, klucz: "test" });
  const r = nowyRezyserTrybun(p, 7); const m = { min: 60, polowa: 2, gd: 3, gg: 0, koniec: false, kartki: [], komentarz: [], dom: { klubId: "a" }, gosc: { klubId: "b" } } as never as Parameters<typeof r.krok>[1];
  let fale = 0, lat = 0, pop = 0; for (let t = 0; t < 1800; t++) { (m as { min: number }).min = 60 + Math.floor(t / 60); const x = r.krok(1, m, { gra: true, wieczor: true }); if (x.fala > 0 && !pop) fale++; pop = x.fala; if (x.latarki) lat++; }
  console.log(`\nsyntetyczny mecz 3:0 (Ekstraklasa, wieczór, 30 min): fale ${fale}, latarki ${lat} s`);
  if (!fale) blad("brak fali przy prowadzeniu 3:0 na pełnym stadionie"); if (!lat) blad("brak latarek w końcówce wieczornego meczu");
  const pb = planOtoczeniaMeczu({ szczebel: "B", widzowie: 120, pojemnosc: 300, wieczor: true, klucz: "test" }); const rb = nowyRezyserTrybun(pb, 7);
  let fb = 0; for (let t = 0; t < 1800; t++) { const x = rb.krok(1, m, { gra: true, wieczor: true }); if (x.fala > 0 || x.latarki) fb++; }
  if (fb) blad("klasa B: fala/latarki"); }
console.log(bledy ? `\n✗ błędów: ${bledy}` : "\n✓ otoczenie meczu 3D — bez błędów");
process.exit(bledy ? 1 : 0);
