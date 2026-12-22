// Tester modułu „Przepisy PZPN” (src/engine/przepisyPzpn) — symuluje sezony silnikiem gry i sprawdza przepisy.
//
//   npx tsx scripts/przepisy-pzpn/tester.ts [--sezony 3] [--sciezek N] [--ziarno 4242]
//
// Sprawdza:
//   1. Reforma lig na Podkarpaciu (od 2027/28): na KAŻDEJ ścieżce podkarpackiej po przełomie 2026/27 → 2027/28 jest
//      V liga (gr. I albo II wg okręgówki), liczba lig +1, V liga i nowa okręgówka po 16 drużyn, poziom klubu = szczebel
//      ligi, brak duplikatów, s.wymiana i s.rozmiaryStart zgodne z liczbą lig, reguły granic IV>V (2 awanse, ≥3 spadki),
//      V>okręgówka (2 awanse), reforma nakładana raz (kolejne sezony — liczebności stałe), ścieżka Dębica → gr. I lub II
//      wg powiatu klubu gracza.
//   2. Kolejność w tabeli (Regulamin 1./2./3. Ligi): mecze bezpośrednie liczą się w 1.–3. Lidze dopiero po rozegraniu
//      wszystkich meczów między zainteresowanymi; w Ekstraklasie i ligach ZPN — od razu.
//   3. Procedura licencyjna (szczebel centralny): przez sezon etapy wniosek → złożony → decyzja → ostateczna; bez długów —
//      licencja bez nadzoru; z długiem i zaległościami — odmowa, po odwołaniu licencja warunkowa i −5 pkt w nowym sezonie.
//   4. Ostrzeżenia kartkowe: zawodnik z 3 ŻK (próg 4.) dostaje jedno ostrzeżenie, nie powtarzane co kolejkę.
//   5. Mecz przerwany: częstość ok. 0,5% (deterministycznie), wynik w chwili przerwania ≤ końcowy, koszt tylko gospodarza.
//   6. Cennik: piwo zakazane w derbach, dozwolone w zwykłym meczu; rozliczenie ulg zmniejsza kasę.
//   7. Rejestr przepisów: każdy plik wskazany w REJESTR istnieje; teksty dla gracza (przepisyKlubu) bez źródeł, URL-i
//      i numerów uchwał (wzorce scripts/bez-zrodel) — dla każdego szczebla.
// Kod wyjścia 1 przy błędach.
import * as fs from "fs";
import * as path from "path";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra, tabelaLigi } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { regulaGranicy, typLigi } from "../../src/engine/regulyZpn";
import type { Liga, StanGry, Wynik } from "../../src/engine/types";
import { jestVLigaPkr, LICZEBNOSC_REFORMY, stanReformyPkr, grupaVKlubu } from "../../src/engine/przepisyPzpn/reformaPkr";
import { cyklLicencyjny } from "../../src/engine/przepisyPzpn/licencjaCykl";
import { ostrzezeniaKartkowe } from "../../src/engine/przepisyPzpn/kartki";
import { meczPrzerwanyPoKolejce } from "../../src/engine/przepisyPzpn/przerwany";
import { piwoDozwolone, rozliczCennik, ustawCennik } from "../../src/engine/przepisyPzpn/ekonomia";
import { przepisyKlubu, REJESTR } from "../../src/engine/przepisyPzpn/rejestr";
import { przepisyStan } from "../../src/engine/przepisyPzpn/typy";
import { wydzial } from "../../src/engine/wydzialGier";
import { jestDerby } from "../../src/engine/derby";
import { zakazany } from "../bez-zrodel/wzorce";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const SEZONY = Number(arg("sezony", "3")), ZIARNO = Number(arg("ziarno", "4242")), ILE = Number(arg("sciezek", "999"));
function mulberry32(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rnd = mulberry32(ZIARNO); Math.random = rnd;
const log = console.log; const warn = console.warn; console.log = () => {}; console.warn = () => {};
const bledy: string[] = []; let testow = 0;
const ok = (war: unknown, opis: string) => { testow++; if (!war) bledy.push(opis); };

/** Sztuczne wyniki całego sezonu: kolejność wg losowego rankingu (bez remisów). */
function zagrajSezon(s: StanGry) {
  for (const l of s.ligi) {
    const r = [...l.kluby].sort(() => rnd() - 0.5); const rank = new Map(r.map((id, k) => [id, k]));
    l.wyniki = l.terminarz.map((k) => k.map(([dom, gosc]) => (rank.get(dom)! < rank.get(gosc)! ? { dom, gosc, gd: 2, gg: 0 } : { dom, gosc, gd: 0, gg: 2 })));
  }
  s.kolejka = Math.max(...s.ligi.map((l) => l.terminarz.length)); s.koniecSezonu = true;
}

function struktura(s: StanGry, sc: string): void {
  const widziane = new Set<string>();
  s.ligi.forEach((l, i) => {
    ok(l.poziom === i + 1, `${sc} ${s.sezon}: liga ${l.nazwa} ma poziom ${l.poziom}, oczekiwano ${i + 1}`);
    for (const id of l.kluby) {
      ok(!widziane.has(id), `${sc} ${s.sezon}: klub ${s.kluby[id]?.nazwa} w dwóch ligach`); widziane.add(id);
      ok(s.kluby[id]?.poziom === i + 1, `${sc} ${s.sezon}: ${s.kluby[id]?.nazwa} poziom ${s.kluby[id]?.poziom} w lidze ${i + 1} (${l.nazwa})`);
    }
  });
  ok(s.wymiana.length === s.ligi.length - 1, `${sc} ${s.sezon}: wymiana ${s.wymiana.length} przy ${s.ligi.length} ligach`);
  if (s.rozmiaryStart) ok(s.rozmiaryStart.length === s.ligi.length, `${sc} ${s.sezon}: rozmiaryStart ${s.rozmiaryStart.length} przy ${s.ligi.length} ligach`);
}

// ── 1. Reforma PKR ─────────────────────────────────────────────────────────────────────────────────────────────
const pkr = SCIEZKI.filter((x) => /^Podkarpackie/.test(x.nazwa)).slice(0, ILE);
const podsumowanie: string[] = [];
for (const sc of pkr) {
  const s = nowaGra("Tester", sc);
  rozpocznijKariere(s, s.ligi[s.ligi.length - 1].kluby[0]);
  const lig0 = s.ligi.length;
  ok(!s.ligi.some((l) => jestVLigaPkr(l.nazwa)), `${sc.nazwa}: V liga już przed reformą`);
  let rozmiary: number[] | null = null;
  for (let se = 0; se < SEZONY; se++) {
    zagrajSezon(s);
    try { nowySezon(s); } catch (e) { bledy.push(`${sc.nazwa}: nowySezon rzucił ${(e as Error).message}`); break; }
    struktura(s, sc.nazwa);
    if (s.sezon >= 2027) {
      const vi = s.ligi.findIndex((l) => jestVLigaPkr(l.nazwa));
      ok(vi === 5, `${sc.nazwa} ${s.sezon}: V liga na poziomie ${vi + 1}, oczekiwano 6`);
      ok(s.ligi.length === lig0 + 1, `${sc.nazwa} ${s.sezon}: lig ${s.ligi.length}, oczekiwano ${lig0 + 1}`);
      const st = stanReformyPkr(s);
      ok(!!st, `${sc.nazwa}: brak stanu reformy`);
      if (vi >= 0) {
        const v = s.ligi[vi], okr = s.ligi[vi + 1];
        ok(typLigi(v.nazwa) === "V", `${sc.nazwa}: typLigi(${v.nazwa}) = ${typLigi(v.nazwa)}`);
        ok(/^Klasa okręgowa — podkarpacka/.test(okr?.nazwa ?? ""), `${sc.nazwa}: pod V ligą ${okr?.nazwa}`);
        ok(!/Dębica\)$/.test(okr?.nazwa ?? ""), `${sc.nazwa}: okręgówka Dębica po reformie`);
        if (!rozmiary) {
          ok(v.kluby.length === LICZEBNOSC_REFORMY.v, `${sc.nazwa}: V liga ${v.kluby.length} drużyn (16)`);
          ok(Math.abs(okr.kluby.length - LICZEBNOSC_REFORMY.okr) <= 2, `${sc.nazwa}: okręgówka ${okr.kluby.length} drużyn (~16)`);
          const g = st?.grupa; const moj = s.kluby[s.mojKlub];
          if (g && moj && /Dębica/.test(sc.nazwa)) { const gk = grupaVKlubu(moj); if (gk) ok(gk === g, `${sc.nazwa}: klub gracza w gr. ${gk}, ścieżka w gr. ${g}`); }
          const r45 = regulaGranicy(s, 4), r56 = regulaGranicy(s, 5);
          ok(r45?.awans === 2 && (r45?.spadekMin ?? 0) >= 3, `${sc.nazwa}: granica IV>V ${JSON.stringify(r45)}`);
          ok(r56?.awans === 2, `${sc.nazwa}: granica V>okręgówka ${JSON.stringify(r56)}`);
          podsumowanie.push(`${sc.nazwa.padEnd(42)} → ${v.nazwa} (${v.kluby.length}) / ${okr.nazwa} (${okr.kluby.length}), lig ${s.ligi.length}`);
          rozmiary = s.ligi.map((l) => l.kluby.length);
        } else {
          // kolejne sezony: liczebności V ligi i okręgówki stałe (reforma raz)
          ok(v.kluby.length === rozmiary[vi], `${sc.nazwa} ${s.sezon}: V liga ${v.kluby.length} ≠ ${rozmiary[vi]}`);
          ok(s.ligi.filter((l) => jestVLigaPkr(l.nazwa)).length === 1, `${sc.nazwa} ${s.sezon}: więcej niż jedna V liga`);
        }
      }
    }
  }
}

// ── 2. Tabela: mecze bezpośrednie ──────────────────────────────────────────────────────────────────────────────────
{
  const s = nowaGra("Tester", SCIEZKI[0]); rozpocznijKariere(s, s.ligi[s.ligi.length - 1].kluby[0]);
  const [A, B, C, D] = s.ligi[2].kluby;
  const w = (dom: string, gosc: string, gd: number, gg: number): Wynik => ({ dom, gosc, gd, gg } as Wynik);
  const liga = (poziom: number, wyniki: Wynik[][]): Liga => ({ poziom, nazwa: "test", kluby: [A, B, C, D], terminarz: [[[A, B], [C, D]], [[B, A], [D, C]], [[A, C], [B, D]]], wyniki });
  // A: 0:1 z B, 5:0 z C → 3 pkt, +4; B: 1:0 z A, 0:1 z D → 3 pkt, 0. Rozegrany 1 z 2 meczów A–B.
  const niepelne = [[w(A, B, 0, 1), w(C, D, 0, 0)], [], [w(A, C, 5, 0), w(B, D, 0, 1)]];
  const kol = (p: number, wy: Wynik[][]) => tabelaLigi(s, liga(p, wy)).map((x) => x.klubId);
  const t3 = kol(3, niepelne), t1 = kol(1, niepelne), t6 = kol(6, niepelne);
  ok(t3.indexOf(A) < t3.indexOf(B), "tabela 2. Ligi: przed rewanżem decyduje bilans bramek (A przed B)");
  ok(t1.indexOf(B) < t1.indexOf(A), "tabela Ekstraklasy: mecz bezpośredni od razu (B przed A)");
  // IX/140 § 16 ust. 3 pkt 3 (brzmienie z 25.06.2020, komunikat Zarządu PZPN V/2020): w ligach ZPN, jak w 1.–3. Lidze, mecze
  // bezpośrednie liczą się dopiero po rozegraniu WSZYSTKICH meczów między drużynami — dawne oczekiwanie „od razu” było nieaktualne
  ok(t6.indexOf(A) < t6.indexOf(B), "tabela ligi ZPN: przed rewanżem decyduje bilans bramek (A przed B) — IX/140 § 16 ust. 3 pkt 3");
  // po rewanżu 0:0 — komplet meczów A–B: B ma 4 pkt w meczach bezpośrednich → B przed A także w 2. Lidze
  const pelne = [[w(A, B, 0, 1), w(C, D, 0, 0)], [w(B, A, 0, 0), w(D, C, 0, 0)], [w(A, C, 5, 0), w(B, D, 0, 1)]];
  const p3 = kol(3, pelne);
  const tt = tabelaLigi(s, liga(3, pelne)); const pa = tt.find((x) => x.klubId === A)!.pkt, pb = tt.find((x) => x.klubId === B)!.pkt;
  ok(pa === pb, `tabela: test zakłada równe punkty A i B (${pa}/${pb})`);
  ok(p3.indexOf(B) < p3.indexOf(A), "tabela 2. Ligi: po wszystkich meczach bezpośrednich decydują one (B przed A)");
  { const p6 = kol(6, pelne); ok(p6.indexOf(B) < p6.indexOf(A), "tabela ligi ZPN: po wszystkich meczach bezpośrednich decydują one (B przed A)"); }
}

// ── 3. Licencja ─────────────────────────────────────────────────────────────────────────────────────────────────
function cyklSezonu(s: StanGry): string[] {
  const lg = s.ligi[s.kluby[s.mojKlub].poziom - 1]; const out: string[] = [];
  s.okres = undefined; s.koniecSezonu = false;
  for (let r = 0; r <= lg.terminarz.length; r++) { s.kolejka = r; out.push(...cyklLicencyjny(s)); }
  return out;
}
{
  const s = nowaGra("Tester", SCIEZKI[0]); const id = s.ligi[2].kluby[0]; rozpocznijKariere(s, id);
  s.kluby[id].kasa = Math.abs(s.kluby[id].kasa) + 1e6; s.trenerLicencja = "PRO"; wydzial(s).zaleglosci = 0;
  const m = cyklSezonu(s); const L = przepisyStan(s).licencja;
  ok(L?.etap === "ostateczna", `licencja: etap końcowy ${L?.etap} (oczekiwano „ostateczna”)`);
  ok(!!L?.wynik && L.wynik !== "odmowa", `licencja: klub bez długów dostał ${L?.wynik}`);
  ok(m.length >= 3, `licencja: ${m.length} komunikatów w sezonie (oczekiwano ≥3)`);
  const s2 = nowaGra("Tester", SCIEZKI[0]); const id2 = s2.ligi[2].kluby[0]; rozpocznijKariere(s2, id2);
  s2.kluby[id2].kasa = -5e7; wydzial(s2).zaleglosci = 3;
  cyklSezonu(s2); const L2 = przepisyStan(s2).licencja;
  ok(L2?.wynik === "odmowa" && L2.odwolanie === "oddalone", `licencja: zadłużony klub — ${L2?.wynik}/${L2?.odwolanie}`);
  s2.sezon += 1; const kp0 = s2.kluby[id2].karaPunktowa ?? 0; cyklLicencyjny(s2); cyklLicencyjny(s2);
  ok((s2.kluby[id2].karaPunktowa ?? 0) - kp0 === 5, `licencja: kara po odwołaniu ${(s2.kluby[id2].karaPunktowa ?? 0) - kp0} pkt (oczekiwano 5, raz)`);
  // klub z ligi ZPN — bez procedury centralnej
  const s3 = nowaGra("Tester", SCIEZKI[0]); rozpocznijKariere(s3, s3.ligi[6].kluby[0]);
  ok(cyklSezonu(s3).length === 0 && !przepisyStan(s3).licencja, "licencja: klub ZPN nie przechodzi procedury PZPN");
}

// ── 4. Kartki ───────────────────────────────────────────────────────────────────────────────────────────────────
{
  const s = nowaGra("Tester", SCIEZKI[0]); const id = s.ligi[2].kluby[0]; rozpocznijKariere(s, id);
  const z = s.zawodnicy[s.kluby[id].zawodnicy[0]]; z.kartki = 3; z.zawieszenie = 0;
  const a = ostrzezeniaKartkowe(s), b = ostrzezeniaKartkowe(s);
  ok(a.length === 1 && a[0].includes(z.nazwisko), "kartki: ostrzeżenie przy 3 ŻK");
  ok(b.length === 0, "kartki: ostrzeżenie nie powtarza się");
  z.kartki = 7; ok(ostrzezeniaKartkowe(s).length === 1, "kartki: nowe ostrzeżenie przy 7 ŻK");
}

// ── 5. Mecz przerwany ───────────────────────────────────────────────────────────────────────────────────────────
{
  const s = nowaGra("Tester", SCIEZKI[0]); const id = s.ligi[3].kluby[0]; rozpocznijKariere(s, id);
  const rywal = s.ligi[3].kluby[1]; let ile = 0, prob = 0;
  for (let se = 2026; se < 2026 + 40; se++) for (let r = 0; r < 34; r++) {
    s.sezon = se; s.kolejka = r; prob++;
    const w = { dom: r % 2 ? id : rywal, gosc: r % 2 ? rywal : id, gd: 2, gg: 1, zdarzenia: [{ typ: "gol", min: 10, klubId: id }, { typ: "gol", min: 50, klubId: rywal }, { typ: "gol", min: 80, klubId: id }] } as unknown as Wynik;
    const kasa = s.kluby[id].kasa;
    const m = meczPrzerwanyPoKolejce(s, w, r);
    if (m.length) {
      ile++; const p = przepisyStan(s).przerwane![0];
      const [a1, a2] = p.wynikPrzerwania.split(":").map(Number);
      ok(a1 <= 2 && a2 <= 1, `przerwany: wynik w chwili przerwania ${p.wynikPrzerwania} > końcowy`);
      ok(p.dom ? s.kluby[id].kasa < kasa : s.kluby[id].kasa === kasa, "przerwany: koszt ponosi tylko gospodarz");
      ok(meczPrzerwanyPoKolejce(s, w, r).length === 0, "przerwany: drugi raz ta sama kolejka");
    }
  }
  ok(ile > 0 && ile / prob < 0.02, `przerwany: ${ile}/${prob} meczów (oczekiwano rzadko, ale >0)`);
}

// ── 6. Cennik ───────────────────────────────────────────────────────────────────────────────────────────────────
{
  const s = nowaGra("Tester", SCIEZKI[0]); const id = s.ligi[4].kluby[0]; rozpocznijKariere(s, id);
  const zwykly = s.ligi[4].kluby.find((x) => x !== id)!;
  if (!jestDerby(s, id, zwykly)) ok(piwoDozwolone(s, zwykly).ok, "cennik: piwo w zwykłym meczu");
  ustawCennik(s, { ulgowe: true, rodzinne: true, piwo: false });
  const kasa = s.kluby[id].kasa; s.kolejka = 5;
  rozliczCennik(s, { dom: id, gosc: zwykly, gd: 1, gg: 0 } as Wynik);
  ok(s.kluby[id].kasa < kasa, "cennik: ulgi zmniejszają wpływy");
  // derby: szukaj pary derbowej w lidze
  const derb = s.ligi[4].kluby.find((x) => x !== id && jestDerby(s, id, x));
  if (derb) ok(!piwoDozwolone(s, derb).ok, "cennik: piwo zakazane w derbach (mecz podwyższonego ryzyka)");
}

// ── 7. Rejestr i teksty bez źródeł ───────────────────────────────────────────────────────────────────────────────
{
  const kat = path.resolve(__dirname, "../..");
  for (const w of REJESTR) for (const g of w.gdzie) {
    const p = g.split(/[ #:(]/)[0];
    ok(fs.existsSync(path.join(kat, p)), `rejestr ${w.id}: brak pliku ${p}`);
  }
  for (const sc of [SCIEZKI[0], ...pkr.slice(0, 1)]) {
    const s = nowaGra("Tester", sc);
    for (let i = 0; i < s.ligi.length; i++) {
      rozpocznijKariere(s, s.ligi[i].kluby[0]);
      for (const sek of przepisyKlubu(s)) for (const t of [sek.tytul, ...sek.wiersze]) {
        const z = zakazany(t); ok(!z, `UI przepisów (${s.ligi[i].nazwa}): ${z} — „${t.slice(0, 90)}”`);
        ok(!/undefined|NaN|null/.test(t), `UI przepisów (${s.ligi[i].nazwa}): pusta wartość — „${t.slice(0, 90)}”`);
      }
    }
  }
}

console.log = log; console.warn = warn;
for (const p of podsumowanie) log(p);
log(`\nTestów: ${testow}, błędów: ${bledy.length}`);
for (const b of [...new Set(bledy)].slice(0, 60)) log(`  ✗ ${b}`);
process.exit(bledy.length ? 1 : 0);
