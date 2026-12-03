// Tester generatora pucharów (src/engine/generatorPucharow): pełny sezon pucharowy kraju dla kilku ścieżek.
//   npx tsx scripts/puchary/tester.ts            — szybkie sprawdzenie (3 ścieżki × 2 sezony)
//   npx tsx scripts/puchary/tester.ts --kariera  — dodatkowo 1 sezon kariery (silnik gry: puchar.ts + dzien.ts)
//   npx tsx scripts/puchary/tester.ts --pokaz    — wypisz drabinkę STS PP i finały PP ZPN
// Sprawdza: każdy PP ZPN ma zdobywcę w terminie (maj–czerwiec), 16 zdobywców → I runda STS PP kolejnego sezonu, finał STS PP
// 2 maja (PGE Narodowy), liczby meczów rund 11/27/16/8/4/2/1 (70 drużyn), brak kolizji z oknami FIFA i z meczami ligowymi
// szczebla centralnego (weekendy), środy w PP ZPN, rosnące terminy, Superpuchar, determinizm (ten sam wynik z tego samego ziarna).
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki)
import { performance } from "node:perf_hooks";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { dateKolejki, kalendarzSzczebla, oknaFifa, rokJesieni } from "../../src/engine/kalendarz";
import { sezonPucharow, zdobywcaPP, finalistaPP } from "../../src/engine/generatorPucharow/kraj";
import { iso, tekstWyniku, KODY_ZPN } from "../../src/engine/generatorPucharow/model";
import { oknaSts } from "../../src/engine/generatorPucharow/terminy";
import { wszystkieZrodla, SUPERPUCHARY_SPRAWDZONE } from "../../src/engine/generatorPucharow/zrodla";
import { kadraDruzyny, strzelcyMeczu, krolowieStrzelcow, dostawcaKadr } from "../../src/engine/generatorPucharow/kadry";
import { zagraj } from "../../src/engine/generatorPucharow/model";
import { stadionNeutralny } from "../../src/engine/generatorPucharow/stadionFinalu";
import { ksztaltStadionu } from "../../src/data/ksztaltyStadionow";
import { superpucharGracza, zalegtySuperpuchar, zaplanujSuperpuchar } from "../../src/engine/superpucharNaZywo";
import { godzinaPucharu, oprawaMeczuGracza } from "../../src/engine/generatorPucharow/oprawa";
import { kopciuszek, pucharowyKopciuszek, pogromcy, premieRund, paryLosowania, ranga } from "../../src/engine/generatorPucharow/smaczki";
import { meczPucharuGracza, losowanieNaZywo } from "../../src/engine/puchar";
import { losujPary, losowanieRundy } from "../../src/engine/generatorPucharow/losowanie";
import { zawodnikZKadry } from "../../src/engine/generatorPucharow/silnik";
import type { StanGry } from "../../src/engine/types";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";

const arg = (n: string) => process.argv.includes(n);
const log = console.log; console.warn = () => {}; console.log = () => {};
let bledy = 0, ostrz = 0;
const blad = (t: string) => { bledy++; log(`  ❌ ${t}`); };
const uwaga = (t: string) => { ostrz++; if (ostrz <= 25) log(`  ⚠️  ${t}`); };
const ok = (t: string) => log(`  ✅ ${t}`);

const OCZEKIWANE = [11, 27, 16, 8, 4, 2, 1];
function fifa(d: string): boolean {
  const x = new Date(d + "T12:00:00"); const r = x.getMonth() >= 6 ? x.getFullYear() : x.getFullYear() - 1;
  return oknaFifa(r).some(([a, b]) => x >= a && x <= b);
}

function sprawdzSezon(s: StanGry, sezon: number, opis: string) {
  const t0 = Date.now(); const sp = sezonPucharow(s, sezon); const ms = Date.now() - t0;
  const r = rokJesieni(sezon);
  log(`\n▶ ${opis} — sezon ${r}/${String((r + 1) % 100).padStart(2, "0")} (symulacja ${ms} ms)`);
  // 16 × PP ZPN
  if (sp.wojewodzkie.length !== 16) blad(`PP ZPN: ${sp.wojewodzkie.length} zamiast 16`);
  let zw = 0;
  for (const w of sp.wojewodzkie) {
    if (!w.zwyciezca) { blad(`${w.kod}: brak zdobywcy`); continue; } zw++;
    const fin = w.rundy[w.rundy.length - 1];
    if (!fin?.data || fin.data < `${r + 1}-05-01` || fin.data > `${r + 1}-06-30`) blad(`${w.kod}: finał ${fin?.data} poza majem–czerwcem ${r + 1}`);
    if (fin && fin.mecze.length !== 1) blad(`${w.kod}: finał ma ${fin.mecze.length} meczów`);
    let poprz = "";
    for (const rd of w.rundy.filter((x) => x.etap === "woj")) { if (rd.data < poprz) blad(`${w.kod}: ${rd.nazwa} (${rd.data}) przed poprzednią rundą (${poprz})`); poprz = rd.data; }
    for (const rd of w.rundy) {
      if (rd.data && fifa(rd.data)) blad(`${w.kod}: ${rd.nazwa} ${rd.data} w oknie FIFA`);
      if (rd.data && new Date(rd.data + "T12:00:00").getDay() !== 3 && !/Finał/.test(rd.nazwa)) uwaga(`${w.kod}: ${rd.nazwa} ${rd.data} nie w środę`);
      for (const m of rd.mecze) if (m.dom.klucz === m.gosc.klucz) blad(`${w.kod}: mecz drużyny z samą sobą (${m.dom.nazwa})`);
    }
    // każda drużyna gra najwyżej raz w rundzie
    for (const rd of w.rundy) { const ile = new Map<string, number>(); for (const m of rd.mecze) for (const k of [m.dom.klucz, m.gosc.klucz]) ile.set(k, (ile.get(k) ?? 0) + 1); for (const [k, n] of ile) if (n > 1) blad(`${w.kod}: ${k} gra ${n}× w rundzie ${rd.nazwa}${rd.okreg ? ` (${rd.okreg})` : ""}`); }
    if (w.zrodla.length === 0) blad(`${w.kod}: brak źródeł regulaminu`);
  }
  if (zw === 16) ok(`16/16 PP ZPN ma zdobywcę, finały ${[...new Set(sp.wojewodzkie.map((w) => w.rundy[w.rundy.length - 1]?.data))].sort().join(", ")}`);
  // STS PP
  const sts = sp.sts; const liczby = sts.rundy.map((x) => x.mecze.length);
  const graczWSts = s.puchar?.fazaGry === "glowny" && sezon === s.sezon;
  if (!graczWSts && liczby.join() !== OCZEKIWANE.join()) blad(`STS PP: liczby meczów ${liczby.join("/")} ≠ ${OCZEKIWANE.join("/")}`); else ok(`STS PP: rundy ${sts.rundy.map((x, i) => `${x.nazwa} ${liczby[i]}`).join(", ")}`);
  if (!graczWSts && sts.uczestnikow !== 70) blad(`STS PP: ${sts.uczestnikow} uczestników zamiast 70`);
  const fin = sts.rundy.find((x) => x.nazwa === "Finał");
  if (!fin || fin.data !== `${r + 1}-05-02`) blad(`STS PP: finał ${fin?.data} ≠ ${r + 1}-05-02`); else ok(`Finał STS PP ${fin.data}: ${fin.mecze[0] ? (fin.mecze[0].wynikTekst ?? `${fin.mecze[0].dom.nazwa} ${tekstWyniku(fin.mecze[0])} ${fin.mecze[0].gosc.nazwa}`) : "?"} · ${fin.mecze[0]?.obiekt ?? ""}`);
  if (!graczWSts && !/PGE Narodowy/.test(fin?.mecze[0]?.obiekt ?? "")) blad("STS PP: finał nie na PGE Narodowym");
  const okna = oknaSts(sezon).map(([a, b]) => [iso(a), iso(b)]);
  sts.rundy.forEach((rd, i) => {
    for (const d of rd.daty ?? [rd.data]) if (d < okna[i][0] || d > okna[i][1]) blad(`STS PP ${rd.nazwa}: ${d} poza oknem ${okna[i].join("–")}`);
    for (const d of rd.daty ?? [rd.data]) if (fifa(d)) blad(`STS PP ${rd.nazwa}: ${d} w oknie FIFA`);
    if (i < 6) for (const d of rd.daty ?? [rd.data]) { const dz = new Date(d + "T12:00:00").getDay(); if (dz === 0 || dz === 6 || dz === 5 || dz === 1) blad(`STS PP ${rd.nazwa}: ${d} poza wt–czw`); }
  });
  for (const rd of sts.rundy) { const ile = new Map<string, number>(); for (const m of rd.mecze) for (const n of [m.dom.nazwa, m.gosc.nazwa]) ile.set(n, (ile.get(n) ?? 0) + 1); for (const [n, k] of ile) if (k > 1) blad(`STS PP ${rd.nazwa}: ${n} gra ${k}×`); }
  // kolizje z meczami ligowymi szczebla centralnego (kolejki w weekendy; środy-kolejki — ostrzeżenie)
  const kolizje: string[] = [];
  for (const l of s.ligi.filter((x) => x.poziom <= 3)) {
    const n = l.terminarz.length; const kal = kalendarzSzczebla(l.nazwa, l.poziom);
    const dni = new Set(Array.from({ length: n }, (_, k) => iso(dateKolejki(sezon, n, k, kal))));
    for (const rd of sts.rundy) for (const d of rd.daty ?? [rd.data]) if (dni.has(d)) kolizje.push(`${l.nazwa}: ${rd.nazwa} ${d}`);
  }
  if (kolizje.length) for (const k of kolizje.slice(0, 5)) uwaga(`STS PP w dniu kolejki ligowej — ${k}`); else ok("STS PP: żadna runda nie wypada w dniu kolejki Ekstraklasy/1./2. ligi");
  // Superpuchar
  if (!sp.superpuchar.rundy.length && r === 2026) blad("Superpuchar 2026: brak meczu"); else if (sp.superpuchar.rundy.length) ok(`Superpuchar: ${sp.superpuchar.rundy.map((x) => `${x.nazwa} ${x.data}: ${x.mecze[0]?.wynikTekst ?? (x.mecze[0] ? `${x.mecze[0].dom.nazwa} ${tekstWyniku(x.mecze[0])} ${x.mecze[0].gosc.nazwa}` : "?")}`).join(" | ")}`);
  if (sp.superpucharyRegionalne.some((x) => x.kod !== "SP-DOL")) blad("Superpuchar regionalny poza Dolnym Śląskiem (nie istnieje w źródłach)");
  // kadry i strzelcy: liczba strzelców = liczba goli, kadry z DNA, deterministyczne
  { let zle = 0, gole = 0, bezKadry = 0; const wsz = [...sts.rundy, ...sp.wojewodzkie.flatMap((w) => w.rundy)].flatMap((x) => x.mecze);
    for (const m of wsz) { if (m.zKariery || m.walkower) continue; const g = strzelcyMeczu(s, m, sezon); gole += g.length;
      if (g.filter((x) => x.strona === "dom").length !== m.gd || g.filter((x) => x.strona === "gosc").length !== m.gg) zle++;
      if (g.some((x) => x.min < 1 || x.min > (m.dogrywka ? 120 : 90))) zle++; }
    let realniNisko = 0, bezGoli = 0;
    for (const m of wsz) if (!m.zKariery && !m.walkower && m.gd + m.gg > 0 && !m.gole) bezGoli++;
    for (const m of sts.rundy[1]?.mecze ?? []) for (const d of [m.dom, m.gosc]) { const k = kadraDruzyny(s, d, sezon); if (k.length < 11 || k.some((z) => !z.dna)) bezKadry++; if (d.poziom >= 4 && k.some((z) => z.realny)) realniNisko++; }
    for (const w of sp.wojewodzkie) for (const rd of w.rundy.slice(-1)) for (const m of rd.mecze) for (const d of [m.dom, m.gosc]) if (d.poziom >= 4 && kadraDruzyny(s, d, sezon).some((z) => z.realny)) realniNisko++;
    if (realniNisko) blad(`kadry: ${realniNisko} drużyn III ligi i niżej z prawdziwymi osobami (mają być generowane)`); else ok("kadry: III liga i niżej — wyłącznie osoby generowane z DNA");
    if (bezGoli) blad(`strzelcy: ${bezGoli} meczów z golami bez zapisu strzelców z symulacji`);
    if (zle) blad(`strzelcy: ${zle} meczów z liczbą strzelców ≠ goli / minuta poza meczem`); else ok(`strzelcy: ${gole} goli w ${wsz.length} meczach — każdy z autorem (kadry z DNA)`);
    if (bezKadry) blad(`kadry: ${bezKadry} drużyn I rundy STS PP bez pełnej kadry z DNA`);
    const krol = krolowieStrzelcow(s, sts.rundy.flatMap((x) => x.mecze), 3, sezon); if (krol[0]) ok(`król strzelców STS PP: ${krol.map((k) => `${k.kto} (${k.klub}) ${k.gole}`).join(", ")}`); }
  // oprawa: godziny, światła, przeniesienia (bez dubli obiektu w jednym dniu), premie, smaczki
  { let bezGodz = 0, ciemno = 0; const dzien = new Map<string, number>(); let prz = 0;
    for (const rd of sts.rundy) for (const m of rd.mecze) { if (m.zKariery) continue; if (!m.godz) bezGodz++;
      const k = m.dom.id ? s.kluby[m.dom.id] : undefined; if (k && !(k.oswietlenie ?? k.poziom <= 3) && m.swiatla) ciemno++;
      if (m.przeniesiony) { prz++; const kl = `${m.data}|${m.obiekt}`; dzien.set(kl, (dzien.get(kl) ?? 0) + 1); } }
    const dubel = [...dzien.values()].some((n) => n > 1);
    if (bezGodz) blad(`oprawa: ${bezGodz} meczów STS PP bez godziny`); if (ciemno) blad(`oprawa: ${ciemno} meczów „przy świetle” u gospodarza bez oświetlenia`);
    if (dubel) blad("oprawa: dwa przeniesione mecze na tym samym stadionie tego samego dnia"); else ok(`oprawa: godziny wszystkich meczów, światła zgodne z obiektami, przeniesione mecze: ${prz}`);
    const pr = premieRund(sts); if (pr.length !== sts.rundy.length || pr[1]?.premia !== 15000) blad(`premie rund: ${JSON.stringify(pr.slice(0, 2))}`);
    const kop = sts.rundy.map((_, i) => kopciuszek(sts, i)).filter(Boolean); const pg = pogromcy(sts);
    ok(`smaczki: Kopciuszkowie ${kop.map((k) => `${k!.d.nazwa}(${k!.d.klasa})`).slice(0, 4).join(", ")}${pg[0] ? ` · pogromca ${pg[0].d.nazwa}: ${pg[0].ofiary.map((o) => o.nazwa).join(", ")}` : ""}`);
    for (const [i, x] of kop.entries()) if (x && ranga(x.d) < 4) blad(`Kopciuszek ${i} z klasy ${x.d.klasa}`);
    const pl = paryLosowania(s, sts, 2); if (pl.length !== sts.rundy[2].mecze.length) blad(`losowanie: ${pl.length} par ≠ ${sts.rundy[2].mecze.length}`); }
  if (arg("--pokaz")) {
    for (const rd of sts.rundy) log(`    ${rd.nazwa} ${rd.daty?.join("/") ?? rd.data}: ${rd.mecze.slice(0, 6).map((m) => `${m.dom.nazwa}(${m.dom.klasa}) ${tekstWyniku(m)} ${m.gosc.nazwa}(${m.gosc.klasa})`).join(" · ")}${rd.mecze.length > 6 ? " …" : ""}`);
    for (const w of sp.wojewodzkie) log(`    ${w.kod} ${w.uczestnikow} druż., ${w.rundy.length} rund: ${w.zwyciezca?.nazwa} (${w.zwyciezca?.klasa}) — ${w.finalista?.nazwa ?? "?"} · ${w.rundy[w.rundy.length - 1]?.data}`);
  }
  return sp;
}

function sciezka(pred: (id: string) => boolean, opis: string) { const sc = SCIEZKI.find((x) => pred(x.id)) ?? SCIEZKI[0]; return { sc, opis: `${opis} (${sc.id})` }; }
const SCEN = [sciezka((id) => /^krakow-i$/.test(id), "Małopolska"), sciezka((id) => /warminsko/.test(id), "Warmińsko-mazurskie"), sciezka((id) => /lubelskie-lublin/.test(id), "Lubelskie")];

for (const { sc, opis } of SCEN) {
  ustawZiarno(20260801);
  const s = nowaGra("Tester", sc); (s as StanGry & { ziarnoPucharow?: number }).ziarnoPucharow = 4242;
  const a = sprawdzSezon(s, s.sezon, opis);
  const b = sprawdzSezon(s, s.sezon + 1, opis + " +1");
  // 16 zdobywców sezonu S → I runda STS PP S+1
  const zpnS = a.wojewodzkie.map((w) => w.zwyciezca?.nazwa).filter(Boolean) as string[];
  const iR = b.sts.rundy[1]; const wI = new Set(iR?.mecze.flatMap((m) => [m.dom.nazwa, m.gosc.nazwa]) ?? []);
  const brak = zpnS.filter((n) => !wI.has(n));
  if (brak.length) blad(`zdobywcy PP ZPN ${a.sezon} nieobecni w I rundzie STS PP ${b.sezon}: ${brak.join(", ")}`); else ok(`16 zdobywców PP ZPN ${rokJesieni(a.sezon)}/${(rokJesieni(a.sezon) + 1) % 100} gra w I rundzie STS PP kolejnego sezonu (zawsze u siebie: ${iR.mecze.filter((m) => zpnS.includes(m.dom.nazwa)).length}/16)`);
  // determinizm
  ustawZiarno(20260801);
  const s2 = nowaGra("Tester", sc); (s2 as StanGry & { ziarnoPucharow?: number }).ziarnoPucharow = 4242;
  const j1 = JSON.stringify(a), j2 = JSON.stringify(sezonPucharow(s2, s2.sezon));
  if (j1 !== j2) blad("determinizm: dwa przebiegi z tego samego ziarna dają różne drabinki"); else ok("determinizm: identyczne drabinki z tego samego ziarna");
  const s3 = nowaGra("Tester", sc); (s3 as StanGry & { ziarnoPucharow?: number }).ziarnoPucharow = 777;
  if (JSON.stringify(sezonPucharow(s3, s3.sezon).sts.rundy.map((r) => r.mecze.map((m) => m.zwyciezca))) === JSON.stringify(a.sts.rundy.map((r) => r.mecze.map((m) => m.zwyciezca)))) uwaga("inne ziarno — identyczne wyniki STS PP (podejrzane)");
  // API dla generatora pucharów europejskich
  const zw25 = zdobywcaPP(s, 2025), fin25 = finalistaPP(s, 2025);
  if (zw25?.nazwa !== "Górnik Zabrze" || fin25?.nazwa !== "Raków Częstochowa") blad(`API zdobywcaPP/finalistaPP 2025/26: ${zw25?.nazwa}/${fin25?.nazwa}`);
  if (!zdobywcaPP(s, s.sezon)) blad("API zdobywcaPP(s, sezon) bez wyniku");
}
// losowanie wg regulaminu (losowanie.ts): koszyk I zawsze gospodarzem i z rywalem z koszyka II; jeden koszyk — gospodarz niższa klasa
{ const r = (() => { let x = 7; return () => ((x = (x * 16807) % 2147483647) / 2147483647); })();
  const pole = Array.from({ length: 20 }, (_, i) => ({ n: i, k: i < 6 ? 6 : 1 + (i % 4), zpn: i < 6 }));
  const w = losujPary(pole, r, { klasa: (x) => x.k, koszykI: (x) => x.zpn });
  const zle = w.pary.filter(([a, b]) => (a.zpn && b.zpn) || (b.zpn && !a.zpn)).length + w.pary.filter(([a, b]) => !a.zpn && !b.zpn && b.k > a.k).length;
  const w2 = losujPary(pole.slice(0, 7), r, { klasa: (x) => x.k });
  if (zle || w.pary.length !== 10 || w2.pary.length !== 3 || w2.wolny === undefined) blad(`losowanie: koszyki/gospodarze/wolny los (${zle} błędnych par)`); else ok("losowanie: koszyk I → gospodarz z rywalem z koszyka II, jeden koszyk → gospodarz niższa klasa, wolny los przy nieparzystej liczbie"); }
// regulamin pkt 3 — kilka drużyn jednego klubu: rozłączne kadry, po odpadnięciu ≤ 3 zawodników przechodzi do drużyny, która gra dalej
{ const s = nowaGra("Tester", SCIEZKI[0]); const sp = sezonPucharow(s, s.sezon); const wzor = sp.wojewodzkie[0].rundy[0].mecze[0].dom;
  const I = { ...wzor, id: undefined, klucz: "n:Testowy KS", nazwa: "Testowy KS", poziom: 8, klasa: "A" as const, sila: 40 };
  const II = { ...I, klucz: "n:Testowy KS II", nazwa: "Testowy KS II", poziom: 9, klasa: "B" as const, sila: 30 };
  const R = { ...I, klucz: "n:Rywal", nazwa: "Rywal", sila: 90 };
  const kad = dostawcaKadr(s, s.sezon);
  const a1 = zagraj("t3|1", I, { ...R, klucz: "n:Rywal2", nazwa: "Rywal Drugi", sila: 5 }, "", { dogrywka: false, ziarno: 1, kadra: kad });
  const zI = new Set(kad(I).slice(0, 14).map((z) => z.dna));
  const kII = kad(II); const kolizja = kII.filter((z) => zI.has(z.dna)).length;
  let przeg = 0; for (let n = 0; n < 40 && !przeg; n++) { const m = zagraj(`t3|2|${n}`, II, R, "", { dogrywka: false, ziarno: n, kadra: kad }); if (m.zwyciezca === R.klucz) przeg++; }
  const pr = kad.przesuniecia(); const zII = new Set(kII.slice(0, 14).map((z) => z.dna)); const wI = kad(I).filter((z) => zII.has(z.dna)).length;
  if (kolizja || !a1 || (przeg && (pr.length !== 1 || pr[0].ile > 3 || wI > 3 || wI < 1))) blad(`pkt 3: kolizje ${kolizja}, przesunięcia ${JSON.stringify(pr)}, w I drużynie z rezerw ${wI}`);
  else ok(`pkt 3 (drużyny jednego klubu): kadry rozłączne, po odpadnięciu rezerw ${wI} zawodników (≤ 3) w I drużynie`);
  const kop = pucharowyKopciuszek(sp.sts); ok(`pucharowy Kopciuszek STS PP: ${kop ? `${kop.d.nazwa} (${kop.d.klasa}) — ${kop.runda}, wyeliminował ${kop.ofiary.length}` : "brak (żadna drużyna III ligi i niżej nie wyeliminowała wyżej notowanego)"}`);
  const neu = stadionNeutralny({ puchar: { obiekt: "PGE Narodowy, Warszawa" } }, s.kluby[s.ligi[0].kluby[0]]);
  if (!neu || neu.nazwa !== "PGE Narodowy" || neu.pojemnosc < 50000 || !ksztaltStadionu("PGE Narodowy")) blad("finał: brak stadionu PGE Narodowy dla 3D"); else ok("finał STS PP w 3D: PGE Narodowy (kształt misy, 58 tys.)");
  // Superpuchar z udziałem gracza: odłożony do lipca, rozstrzygany na żywo albo — po terminie — przez silnik
  const [ms, pp] = s.ligi[0].kluby; s.mojKlub = ms; zaplanujSuperpuchar(s, ms, pp);
  const dz = new Date(s.superpucharMecz!.data + "T12:00:00");
  const przed = new Date(dz); przed.setDate(przed.getDate() - 1);
  (s as { okres?: unknown }).okres = { rodzaj: "lato" };
  const a0 = superpucharGracza(s, przed), a2 = superpucharGracza(s, dz);
  const po = new Date(dz); po.setDate(po.getDate() + 5); const tr0 = (s.trofeaKlubow?.[ms] ?? []).length + (s.trofeaKlubow?.[pp] ?? []).length;
  zalegtySuperpuchar(s, po); (s as { okres?: unknown }).okres = undefined;
  const tr1 = (s.trofeaKlubow?.[ms] ?? []).length + (s.trofeaKlubow?.[pp] ?? []).length;
  if (a0 || !a2 || s.superpucharMecz || !s.superpuchar || tr1 <= tr0) blad(`Superpuchar na żywo: przed ${!!a0}, w dniu ${!!a2}, po terminie ${JSON.stringify(s.superpuchar)}`);
  else ok(`Superpuchar z udziałem gracza: mecz na żywo ${s.superpuchar.zwyciezca === s.kluby[ms].nazwa ? "(mistrz)" : "(zdobywca PP)"} w dniu ${dz.toISOString().slice(0, 10)}, po terminie rozstrzyga silnik: ${s.superpuchar.zwyciezca} ${s.superpuchar.wynik}`); }
// regionalne superpuchary: przegląd źródeł dla wszystkich 16 ZPN, rozgrywany tylko potwierdzony
{ const brak = KODY_ZPN.filter((k) => !SUPERPUCHARY_SPRAWDZONE[k]); const sa = Object.entries(SUPERPUCHARY_SPRAWDZONE).filter(([, v]) => v.jest).map(([k]) => k);
  if (brak.length) blad(`superpuchary regionalne: brak wpisu przeglądu dla ${brak.join(", ")}`); else ok(`superpuchary regionalne: 16/16 ZPN sprawdzonych, potwierdzone: ${sa.join(", ")}`); }
// godziny: bez świateł w listopadzie mecz przed zmrokiem, TV pod światłami wieczorem, finał 16:00
{ const a = godzinaPucharu("2026-11-25", false, false), b = godzinaPucharu("2026-11-25", true, true, false, 1), c = godzinaPucharu("2027-05-02", true, true, true);
  if (a.noc || a.godz > "13:30" || !b.noc || b.godz < "18:00" || c.godz !== "16:00") blad(`godziny: ${JSON.stringify([a, b, c])}`); else ok(`godziny: listopad bez świateł ${a.godz}, TV pod światłami ${b.godz}, finał ${c.godz}`); }
// źródła
const zr = wszystkieZrodla(); const bezUrl = zr.filter((z) => !/^https?:\/\//.test(z.url));
if (bezUrl.length) blad(`${bezUrl.length} źródeł bez adresu URL`); else ok(`${zr.length} źródeł z adresami URL; PP ZPN z regulaminem: ${KODY_ZPN.length}`);

if (arg("--kariera")) for (const poziom of [2, 6]) {
  ustawZiarno(99 + poziom);
  const s = nowaGra("Tester", SCIEZKI[0]); const l = s.ligi[poziom - 1]; rozpocznijKariere(s, l.kluby[2]);
  log(`\n▶ Kariera: ${s.kluby[s.mojKlub].nazwa} (${l.nazwa}) — start w pucharze: ${s.puchar?.nazwaRundy}, harmonogram ${JSON.stringify(s.puchar?.harmonogram)}`);
  const RE = /STS Puchar Polski —|STS PP —|Finały Pucharu Polski na szczeblu ZPN|Finał STS Pucharu|Superpuchar/; const zebrane = new Set<string>();
  const opr = { n: 0, zle: 0, przyklad: "" }; const widziane = new Set<string>(); let losOk = 0, losZle = 0, losBrak = 0;
  { const l = losowanieNaZywo(s); if (l && !l.los.pary.some((x) => x.includes(s.mojKlub)) && l.los.wolny !== s.mojKlub) blad("losowanie na żywo: klub gracza poza parami"); }
  let d = 0; const t0 = performance.now(); while (!s.koniecSezonu && d++ < 520) {
    const mp = (s.dzien ?? 0) >= 0 && s.puchar && !["odpadl", "zakonczony"].includes(s.puchar.faza) ? (() => { try { return meczPucharuGracza(s); } catch { return null; } })() : null;
    if (mp) { const p = s.puchar!; const los = losowanieRundy(s, p.faza, p.runda); const para = los?.pary.find((x) => x.includes(s.mojKlub));
      if (!los) losBrak++; else if (!para || para[0] !== mp.para[0] || para[1] !== mp.para[1]) { if (!(p.faza === "glowny" && p.runda === 6)) losZle++; } else losOk++; }
    if (mp && !widziane.has(mp.nazwa)) { widziane.add(mp.nazwa); opr.n++; const o = mp.oprawa; if (!o?.godz || (/STS/.test(mp.nazwa) && !o.transmisja)) opr.zle++; else if (!opr.przyklad || /STS/.test(mp.nazwa)) opr.przyklad = `${mp.nazwa}: ${o.godz}${o.noc ? " 💡" : ""}, ${o.transmisja ?? "bez transmisji"}${o.obiekt ? `, ${o.obiekt}` : ""}`; }
    dalejDzien(s); for (const w of s.wiadomosci.slice(0, 10)) if (RE.test(w.tekst)) zebrane.add(w.tekst); }
  const zap = (s as StanGry & { pucharyKraju?: Record<number, { zpn: Record<string, unknown>; sts?: { zw: string } }> }).pucharyKraju?.[rokJesieni(s.sezon)];
  const nZpn = Object.keys(zap?.zpn ?? {}).length;
  if (nZpn !== 16) blad(`kariera: zapis zdobywców PP ZPN ${nZpn}/16`); else ok("kariera: 16 zdobywców PP ZPN zapisanych w s.pucharyKraju");
  if (!zap?.sts) blad("kariera: brak zdobywcy STS PP w zapisie"); else ok(`kariera: zdobywca STS PP ${zap.sts.zw} (silnik gry: ${s.kluby[s.puchar?.zdobywcaGlowny ?? ""]?.nazwa ?? "-"})`);
  const news = [...zebrane].map((tekst) => ({ tekst }));
  if (news.length < 1) uwaga(`kariera: brak wiadomości o pucharach kraju`); else ok(`kariera: ${news.length} wiadomości o pucharach kraju, ${d} dni w ${Math.round((performance.now() - t0) / 1000)} s`);
  if (arg("--pokaz")) for (const w of news) log(`     · ${w.tekst.slice(0, 260)}`);
  if (losZle) blad(`kariera: ${losZle} meczów gracza niezgodnych z losowaniem rundy`); else ok(`kariera: mecze gracza z losowania całej rundy przez silnik (${losOk} dni meczowych${losBrak ? `, bez losowania: ${losBrak}` : ""})`);
  { const sp = sezonPucharow(s); const w = sp.wojewodzkie.find((x) => x.rundy.some((r) => r.mecze.some((m) => (m.gole?.length ?? 0) > 0 && !m.dom.id)));
    const m = w?.rundy.flatMap((r) => r.mecze).find((x) => (x.gole ?? []).some((g) => g.strona === "dom" && !g.samoboj) && !x.dom.id);
    const g = m?.gole?.find((x) => x.strona === "dom" && !x.samoboj);
    if (m && g) { const ile0 = Object.keys(s.zawodnicy).length; const id = zawodnikZKadry(s, m.dom, { dna: g.dna ?? -1, id: g.id, nazwisko: g.kto.replace(/^\S+\s/, "") }); const z = id ? s.zawodnicy[id] : undefined;
      if (!z || z.dna !== g.dna || !s.kluby[z.klubId ?? ""]) blad(`utrwalenie zawodnika z kadry pucharowej: ${g.kto} (${m.dom.nazwa}) — brak w świecie gry`);
      else ok(`utrwalenie: ${z.imie} ${z.nazwisko} (${s.kluby[z.klubId!].nazwa}, DNA ${z.dna}) w świecie gry (+${Object.keys(s.zawodnicy).length - ile0} osób) — profil, skauting, transfer`); } }
  if (!opr.n) uwaga("kariera: brak meczu pucharowego z oprawą"); else if (opr.zle) blad(`kariera: oprawa meczu gracza bez godziny/transmisji (${opr.zle}/${opr.n})`); else ok(`kariera: oprawa ${opr.n} meczów pucharowych gracza — ${opr.przyklad}`);
  const nazwy = (s.puchar?.historia ?? []).map((h) => h.nazwa);
  if (nazwy.some((n) => /1\/32/.test(n))) blad("kariera: nazwa rundy „1/32” (od 2026/27: I runda)");
}

log(`\n■ Błędy: ${bledy}, ostrzeżenia: ${ostrz}`);
process.exit(bledy ? 1 : 0);
