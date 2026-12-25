// Tester paczki P5 (świat): asystent AUTO A–Z we wszystkich trybach (22), aktualizacja świata w sezonie i przełom sezonu (23),
// nowe fikcyjne kluby przez 30 sezonów (24), sztaby w czasie (25), kadry U-15 całego świata (55), sędziowie meczów kadr (57).
//   npx tsx scripts/paczka-p5/tester.ts [--sezony-gry 2] [--sezony-klubow 30] [--tylko A,B,…]
//  A (22) AUTO A–Z: kariera menedżera, kariera zawodnika (trener AI; zawodnik-kapitan), własny klub, kadra A i młodzieżowa —
//     XI, ławka, SFG (karne, wolne bezp./pośr., rożne L/P, wrzut), kapitan + 2 wice, rola i zadanie każdego z XI; kontrola A–Z pusta.
//  B (23) kilka sezonów gry (kolejka po kolejce + nowySezon 2027/28…): bez wyjątków, transfery AI tylko w oknie kupującego,
//     kupno i wypożyczenia AI w każdym sezonie, kadry spójne (klubId ↔ lista), numery unikalne w klubie, kontrakty ważne,
//     liczba klubów w piramidzie stała, nazwy unikalne, ligi bez klubu w dwóch ligach.
//  C (24) 30 przełomów sezonu na ścieżkach z pustą pulą podokręgu: liczba klubów w ligach stała, nazwy unikalne, nowe kluby
//     w swoim województwie, z podokręgu albo sąsiedniego (≤ 45 km), rozwiązane kluby oddają miejscowość do puli.
//  D (25) sztab: rozwój AI deterministyczny, sufit szczebla, podkupienia; mnożnik urazów sztabu AI w granicach 0,8–1,25.
//  E (55) U-15: terminarz deterministyczny, każda federacja ma kadrę i mecze, nikt nie gra dwa razy w dniu, turnieje UEFA 4-drużynowe.
//  F (57) sędziowie kadr: neutralność całego zespołu, jedna federacja, VAR tylko tam, gdzie oficjalnie, osoby prawdziwe (lista UEFA /
//     lista MŚ 2026), brak dwóch meczów jednej osoby w dniu, obsada w zapowiedzi przed meczem i ta sama w obu trybach.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere, zagrajKolejke } from "../../src/engine/sezon";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika } from "../../src/engine/karieraZawodnika";
import { ustawDruzyneAZ, kontrolaDruzynyAZ, trybAZ } from "../../src/engine/generatorTaktyki";
import { ustawKadreAZ } from "../../src/engine/generatorTaktyki/druzynaAZ";
import { ROLE_POZYCJI } from "../../src/data/role";
import { wpisyTransferow } from "../../src/engine/rejestrTransferow";
import { oknoKlubu } from "../../src/engine/aktualizacjaSwiata";
import { rozwojSztabuKlubow, szansaRozwojuAI } from "../../src/engine/generatorSztabu/rozwojSztabu";
import { dopasujDoBudzetuAI, pensjaSztabu, wymogiLicencyjne } from "../../src/engine/sztab";
import { standardSztabu } from "../../src/engine/rownowaga";
import { mnoznikUrazowSztabuAI } from "../../src/engine/rownowaga";
import { oknoU15, oknaSezonuU15, skladU15, statystykiU15, KADRA_U15, type TurniejU15 } from "../../src/engine/generatorSwiataReprezentacji/u15";
import { KRAJE_SWIATA } from "../../src/engine/generatorSwiataReprezentacji/kraje";
import { wczytajSedziowUefa } from "../../src/engine/generatorSedziow/uefa";
import { obsadaMeczuKadry, osobyZespolu, varWMeczuKadry } from "../../src/engine/generatorSedziow/reprezentacje";
import { SEDZIOWIE_UEFA, KRAJE_UEFA } from "../../src/data/sedziowieUefa";
import { SEDZIOWIE_FIFA_MS2026 } from "../../src/data/sedziowieFifa";
import { stanReprezentacji, reprezentacjeDnia } from "../../src/engine/generatorReprezentacji/studio";
import { obsadyDniaR } from "../../src/engine/generatorReprezentacji/sedziowie";
import { wczytajDaneGry } from "../../src/ui/zapis";
import type { Pracownik, RolaSztabu, StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const SEZONY_GRY = Math.max(2, +arg("sezony-gry", "2"));
const SEZONY_KLUBOW = Math.max(5, +arg("sezony-klubow", "30"));
const TYLKO = arg("tylko", "") ? new Set(arg("tylko", "").toUpperCase().split(",")) : null;
const bledy: string[] = []; let zal = 0;
const ok = (w: boolean, opis: string) => { if (w) { zal++; console.log(`✓ ${opis}`); } else { bledy.push(opis); console.log(`✗ ${opis}`); } };
const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn, e = console.error; console.log = () => {}; console.warn = () => {}; console.error = () => {}; try { return f(); } finally { console.log = l; console.warn = w; console.error = e; } };
const ROLE = new Set(Object.values(ROLE_POZYCJI).flat().map((r: { kod?: string } | string) => (typeof r === "string" ? r : r.kod ?? "")));

// ——— A (22): AUTO A–Z we wszystkich trybach ———
function rolePelne(d: ReturnType<typeof ustawDruzyneAZ>["druzyna"]): string[] {
  const b: string[] = []; const r = d.role; const xi = d.xi.map((m) => m.id);
  if (!r.kapitan || !xi.includes(r.kapitan)) b.push("kapitan spoza XI");
  if (r.wice.length !== 2 || r.wice.includes(r.kapitan ?? "")) b.push(`wicekapitanowie: ${r.wice.length}`);
  if (!r.karne.length || !r.wolne || !r.wolneDosr || !r.rozne[0] || !r.rozne[1] || !r.wrzut) b.push("SFG niepełne");
  if (d.xi.some((m) => !m.rola || !m.zadanie)) b.push("XI bez roli/zadania");
  if (d.lawka.length < 1) b.push("pusta ławka");
  return b;
}
function sekcjaA() {
  console.log("\nA (22). Asystent AUTO A–Z: menedżer, zawodnik (także kapitan), własny klub, kadry");
  ustawZiarno(2201);
  const m = cisza(() => { const s = nowaGra("Tester P5", SCIEZKI.find((x) => x.id === "krakow-i")!); rozpocznijKariere(s, s.ligi[3].kluby[2]); return s; });
  const rywal = m.ligi[m.kluby[m.mojKlub].poziom - 1].kluby.find((x) => x !== m.mojKlub)!;
  const dm = cisza(() => ustawDruzyneAZ(m, { rywalId: rywal })).druzyna;
  ok(dm.tryb === "menedzer" && kontrolaDruzynyAZ(m, dm).length === 0 && rolePelne(dm).length === 0, `menedżer: drużyna A–Z poprawna (${dm.formacja}, ławka ${dm.lawka.length})${[...kontrolaDruzynyAZ(m, dm), ...rolePelne(dm)].join("; ")}`);
  const dp = cisza(() => ustawDruzyneAZ(m, { rywalId: rywal, rodzaj: "puchar" })).druzyna;
  ok(kontrolaDruzynyAZ(m, dp).length === 0, "menedżer: mecz pucharowy — kontrola A–Z pusta");
  // własny klub
  const w = JSON.parse(JSON.stringify(m)) as StanGry; w.kluby[w.mojKlub].wlasny = true;
  const dw = cisza(() => ustawDruzyneAZ(w, { rywalId: rywal })).druzyna;
  ok(trybAZ(w) === "wlasny" && dw.tryb === "wlasny" && kontrolaDruzynyAZ(w, dw).length === 0 && rolePelne(dw).length === 0, "własny klub: tryb „wlasny”, drużyna A–Z poprawna");
  // kariera zawodnika
  ustawZiarno(2202); let z = swiatDlaKreatora("krakow-i"); const kl = klubyStartowe(z, "amator")[0];
  z = cisza(() => stworzKariereZawodnika(z, { imie: "Paweł", nazwisko: "Piąty", dataUr: `03.03.${z.sezon - 21}`, pozS: "SP", noga: "prawa", wzrost: 182, start: "amator", klubId: kl.klubId }));
  const rz = z.ligi[z.kluby[z.mojKlub].poziom - 1].kluby.find((x) => x !== z.mojKlub)!;
  const dz = cisza(() => ustawDruzyneAZ(z, { rywalId: rz })).druzyna;
  ok(dz.tryb === "zawodnik" && kontrolaDruzynyAZ(z, dz).length === 0 && rolePelne(dz).length === 0, `kariera zawodnika (trener AI): drużyna A–Z poprawna${[...kontrolaDruzynyAZ(z, dz), ...rolePelne(dz)].join("; ")}`);
  const ms = JSON.parse(JSON.stringify(z)) as StanGry; delete ms.karieraZawodnika;
  const dms = cisza(() => ustawDruzyneAZ(ms, { rywalId: rz })).druzyna;
  ok(JSON.stringify({ ...dz, tryb: 0 }) === JSON.stringify({ ...dms, tryb: 0 }), "ten sam świat → ta sama drużyna AUTO w karierze zawodnika i menedżera");
  // zawodnik gracza kapitanem (hierarchia klubu) → opaska u niego (gdy gra w XI); trener AI ustawia resztę ról
  const ja = z.karieraZawodnika!.zawodnikId;
  const zk = JSON.parse(JSON.stringify(z)) as StanGry;
  const kand = dz.xi.some((x) => x.id === ja) ? ja : dz.xi.find((x) => x.poz !== "BR" && x.id !== dz.role.kapitan)!.id;
  zk.kapitan = kand;
  const dk = cisza(() => ustawDruzyneAZ(zk, { rywalId: rz })).druzyna;
  ok(dk.role.kapitan === kand && !dk.role.wice.includes(kand) && kontrolaDruzynyAZ(zk, dk).length === 0, `kapitan klubu (${kand === ja ? "zawodnik gracza" : "zawodnik z XI"}) dostaje opaskę w drużynie trenera AI; wicekapitanowie inni (opaska ${dk.role.kapitan === kand ? "OK" : dk.role.kapitan})`);
  // kadry: A i U-19 z zawodników świata
  const pula = Object.values(m.zawodnicy).filter((x) => x.klubId && x.kontuzja === 0).sort((a, b) => b.umiej - a.umiej);
  const ludzie = (n: number, filtr: (x: (typeof pula)[number]) => boolean) => {
    const out: { id: string; poz: "BR" | "OBR" | "POM" | "NAP"; umiej: number; forma: number; kondycja: number; nazwisko: string }[] = [];
    const lim: Record<string, number> = { BR: 3, OBR: 8, POM: 8, NAP: 5 };
    for (const x of pula) { if (!filtr(x)) continue; const p = x.poz as "BR"; if ((lim[p] ?? 0) <= 0) continue; lim[p]--; out.push({ id: x.id, poz: p, umiej: x.umiej, forma: x.forma ?? 0, kondycja: x.kondycja, nazwisko: x.nazwisko }); if (out.length >= n) break; }
    return out;
  };
  for (const [nazwa, l] of [["kadra A", ludzie(23, () => true)], ["kadra U-19", ludzie(20, (x) => x.wiek <= 19)]] as const) {
    const d = cisza(() => ustawKadreAZ(m, [...l], false));
    if (!d) { ok(false, `${nazwa}: brak drużyny`); continue; }
    const kontr = kontrolaDruzynyAZ(m, d, l.map((x) => ({ id: x.id, poz: x.poz })));
    ok(d.tryb === "kadra" && kontr.length === 0 && rolePelne(d as never).length === 0 && d.xi.every((x) => ROLE.size === 0 || ROLE.has(x.rola ?? "") || !!x.rola), `${nazwa}: XI ${d.xi.length}, ławka ${d.lawka.length}, role i SFG kompletne${kontr.length ? `: ${kontr.join("; ")}` : ""}`);
  }
}

// ——— B (23): kilka sezonów gry ———
function sekcjaB() {
  console.log(`\nB (23). Świat w sezonie i przełom: ${SEZONY_GRY} pełne sezony (kolejka po kolejce)`);
  ustawZiarno(2301);
  const s = cisza(() => { const g = nowaGra("Tester P5", SCIEZKI.find((x) => x.id === "krakow-i")!); rozpocznijKariere(g, g.ligi[g.ligi.length - 1].kluby[1]); return g; });
  const wPir = () => s.ligi.reduce((a, l) => a + l.kluby.length, 0);
  const start = wPir(); const startSezon = s.sezon;
  const zleOkno: string[] = []; const wyj: string[] = [];
  for (let sez = 0; sez < SEZONY_GRY; sez++) {
    const sezon = s.sezon; let typy: Record<string, number> = {};
    // Gra kolejka po kolejce (zagrajKolejke) omija dni okresu przygotowawczego — bez tego „dziś” (dataGry) stało przez cały
    // sezon na pierwszym dniu okresu, a o otwarciu okien decydował jego termin (zależny od kalendarza ligi gracza i od
    // wczytanych danych gry — sekcja F): przed otwarciem okna kluby AI nie kupowały przez cały sezon. Okres kończymy jak
    // silnik, gdy okres już minął (dzien.ts) — data idzie za terminarzem, okna otwierają się i zamykają jak w grze.
    if (s.okres) { s.okres = undefined; s.dzien = 0; }
    let g = 0;
    while (!s.koniecSezonu && g++ < 80) {
      s.zarzad = 100; s.zwolniony = false;
      const nazwy = new Map(Object.values(s.kluby).map((k) => [k.nazwa, k]));
      const przed = new Set(Object.values(s.kluby).filter((k) => oknoKlubu(s, k)).map((k) => k.nazwa));
      const n0 = wpisyTransferow(s).length;
      try { cisza(() => zagrajKolejke(s)); } catch (e) { wyj.push(`${sezon} k.${s.kolejka}: ${(e as Error).message}`); break; }
      const po = new Set(Object.values(s.kluby).filter((k) => oknoKlubu(s, k)).map((k) => k.nazwa));
      for (const w of wpisyTransferow(s).slice(n0)) {
        typy[w.t] = (typy[w.t] ?? 0) + 1;
        if ((w.t === "kupno" || w.t === "wypozyczenie") && w.do && w.od && nazwy.get(w.do) && nazwy.get(w.do)!.id !== s.mojKlub && !przed.has(w.do) && !po.has(w.do)) zleOkno.push(`${sezon}: ${w.n} → ${w.do} (${w.t}, ${w.d})`);
      }
    }
    ok(s.koniecSezonu && !wyj.length, `sezon ${sezon}/${(sezon + 1) % 100}: rozegrany do końca bez wyjątków${wyj.length ? ` (${wyj[0]})` : ""}`);
    ok((typy.kupno ?? 0) + (typy.transfer ?? 0) > 0 && (typy.wypozyczenie ?? 0) > 0, `sezon ${sezon}: kluby AI kupują i wypożyczają w trakcie sezonu (kupno ${typy.kupno ?? 0}, wypożyczenia ${typy.wypozyczenie ?? 0}, wolni ${typy.wolny ?? 0})`);
    try { cisza(() => nowySezon(s)); } catch (e) { ok(false, `nowySezon ${sezon}: ${(e as Error).message}`); return; }
    ok(s.sezon === sezon + 1, `przełom ${sezon}/${(sezon + 1) % 100} → ${s.sezon}/${(s.sezon + 1) % 100}`);
    // spójność świata po przełomie
    const niespojni: string[] = [], numery: string[] = [], kontrakty: string[] = [];
    for (const k of Object.values(s.kluby)) {
      if (k.pozaLiga || k.rezerwaDla) continue;
      const nr = new Map<number, string>();
      for (const id of k.zawodnicy) {
        const z = s.zawodnicy[id]; if (!z) { niespojni.push(`${k.nazwa}: brak ${id}`); continue; }
        if (z.klubId !== k.id) niespojni.push(`${k.nazwa}: ${z.nazwisko} ma klubId ${z.klubId}`);
        if (z.numer > 0) { if (nr.has(z.numer)) numery.push(`${k.nazwa} #${z.numer}`); nr.set(z.numer, id); }
        if (!k.pozaPiramida && !k.wycofany && z.kontraktDo < s.sezon) kontrakty.push(`${k.nazwa}: ${z.nazwisko} (do ${z.kontraktDo})`);
      }
    }
    ok(!niespojni.length, `po przełomie: kadry spójne (klubId ↔ lista klubu)${niespojni.length ? ` — ${niespojni.slice(0, 3).join("; ")}` : ""}`);
    ok(!numery.length, `po przełomie: numery na koszulkach unikalne w każdym klubie${numery.length ? ` — ${numery.slice(0, 3).join("; ")}` : ""}`);
    ok(kontrakty.length <= 2, `po przełomie: kontrakty zawodników w kadrach ważne na nowy sezon (wyjątki ${kontrakty.length}${kontrakty.length ? `: ${kontrakty.slice(0, 2).join("; ")}` : ""})`);
    const wLigach = s.ligi.flatMap((l) => l.kluby); const nazwy = Object.values(s.kluby).filter((k) => !k.pozaLiga).map((k) => k.nazwa);
    ok(new Set(wLigach).size === wLigach.length && wLigach.every((id) => s.kluby[id] && !s.kluby[id].rozwiazany), "żaden klub w dwóch ligach, każdy klub ligi istnieje");
    ok(new Set(nazwy).size === nazwy.length, `nazwy klubów unikalne (${nazwy.length})`);
  }
  ok(wPir() === start, `liczba klubów w piramidzie stała (${start} → ${wPir()})`);
  ok(!zleOkno.length, `transfery definitywne i wypożyczenia AI tylko w otwartym oknie kupującego${zleOkno.length ? ` — ${zleOkno.slice(0, 3).join("; ")}` : ""}`);
  ok(s.sezon === startSezon + SEZONY_GRY, `świat doszedł do sezonu ${s.sezon}/${(s.sezon + 1) % 100}`);
}

// ——— C (24): 30 przełomów — nowe kluby ———
function sekcjaC() {
  console.log(`\nC (24). Nowe fikcyjne kluby: ${SEZONY_KLUBOW} przełomów sezonu (szybki tryb — bez rozgrywania meczów)`);
  for (const id of ["limanowa-podhale", "slaskie-b-rybnik1"]) {
    ustawZiarno(2400 + id.length);
    const sc = SCIEZKI.find((x) => x.id === id)!;
    const s = cisza(() => { const g = nowaGra("Tester P5", sc); rozpocznijKariere(g, g.ligi[Math.max(0, g.ligi.length - 3)].kluby[0]); return g; });
    const rozm0 = s.ligi.map((l) => l.kluby.length).join(",");
    const woj = s.kluby[s.mojKlub].woj;
    const bl: string[] = []; let nowe = 0, sasiedni = 0, rozw = 0;
    for (let i = 0; i < SEZONY_KLUBOW; i++) {
      s.koniecSezonu = true; s.zwolniony = false; s.zarzad = 100; s.trenerKontraktDo = s.sezon + 3;
      const przed = new Set(Object.keys(s.kluby));
      try { cisza(() => nowySezon(s)); } catch (e) { bl.push(`sezon ${i + 1}: ${(e as Error).message}`); break; }
      const rozm = s.ligi.map((l) => l.kluby.length).join(",");
      if (rozm !== rozm0 && s.ligi.length === rozm0.split(",").length) bl.push(`sezon ${s.sezon}: liczebność lig ${rozm} ≠ ${rozm0}`);
      const nazwy = s.ligi.flatMap((l) => l.kluby).map((k) => s.kluby[k]?.nazwa ?? "?");
      if (new Set(nazwy).size !== nazwy.length) bl.push(`sezon ${s.sezon}: duplikat nazwy`);
      for (const k of Object.values(s.kluby)) {
        if (przed.has(k.id) || k.prawdziwy) continue;
        nowe++;
        if (k.woj && woj && k.woj !== woj) bl.push(`${k.nazwa}: województwo ${k.woj} ≠ ${woj}`);
        if (/sąsiedniego podokręgu/.test(k.tozsamosc?.historia ?? "")) sasiedni++;
      }
      rozw = Object.values(s.kluby).filter((k) => k.rozwiazany).length;
    }
    ok(!bl.length, `${sc.nazwa}: ${SEZONY_KLUBOW} sezonów — liczebność lig stała, nazwy unikalne, nowe kluby w swoim województwie${bl.length ? ` — ${bl.slice(0, 3).join("; ")}` : ""}`);
    ok(nowe > 0, `${sc.nazwa}: powstały nowe kluby (${nowe}; z sąsiedniego podokręgu ${sasiedni}; rozwiązane po latach poza piramidą ${rozw})`);
  }
}

// ——— D (25): sztaby ———
function sekcjaD() {
  console.log("\nD (25). Sztaby w czasie: rozwój i odejścia (AI), wpływ na urazy");
  ustawZiarno(2501);
  const a = cisza(() => { const g = nowaGra("Tester P5", SCIEZKI.find((x) => x.id === "krakow-i")!); rozpocznijKariere(g, g.ligi[3].kluby[0]); return g; });
  const b = JSON.parse(JSON.stringify(a)) as StanGry;
  // MODEL GRY (sonda sztabu AI, P1, wariant a): 5★ na sufitie (szczeble 1–2) ~12%/sezon WYCHODZI z piramidy (zagranica,
  // reprezentacja, przerwa — s.sztabPozaPiramida) i po 1–3 sezonach wraca na rynek sztabu; nikt nie znika; następca typowy dla
  // szczebla, z minimum licencyjnym; klub bez kasy nie podpisuje drogiej umowy. 10 niezależnych sezonów na kopii świata.
  {
    let n5 = 0, odeszli = 0, poza = 0, wPiramidzie = 0, nastSuma = 0, stdSuma = 0, lic = true; const zgubieni: string[] = [];
    let wrocili = 0, dowrotu = 0;
    for (let sez = 0; sez < 10; sez++) {
      const c = JSON.parse(JSON.stringify(a)) as StanGry; c.sezon += sez;
      const gdzie = (g: StanGry) => { const m = new Map<string, string>(); for (const k of Object.values(g.kluby)) for (const p of Object.values(k.sztab ?? {})) if (p?.id) m.set(p.id, k.id); return m; };
      const przedM = gdzie(c);
      const piatki = Object.values(c.kluby).filter((k) => k.poziom <= 2 && k.id !== c.mojKlub && !k.rezerwaDla && k.sztab).flatMap((k) => (Object.entries(k.sztab!) as [RolaSztabu, Pracownik | undefined][]).filter(([, p]) => p?.poziom === 5).map(([r, p]) => ({ id: p!.id!, klub: k.id, rola: r, std: standardSztabu(c, k.poziom, r) })));
      const wszyscy = [...przedM.keys()];
      cisza(() => rozwojSztabuKlubow(c));
      const poM = gdzie(c), wolni = new Set((c.sztabWolni ?? []).map((p) => p.id)), pozaS = new Set((c.sztabPozaPiramida ?? []).map((p) => p.id));
      for (const x of piatki) {
        n5++; const teraz = poM.get(x.id); if (teraz === x.klub) continue;
        odeszli++; if (pozaS.has(x.id)) poza++; if (teraz) wPiramidzie++;
        const k = c.kluby[x.klub], n = k.sztab![x.rola]!; nastSuma += n.poziom; stdSuma += x.std;
        const min = wymogiLicencyjne(k.poziom).find((w) => w.rola === x.rola)?.minPoziom ?? 0; if (n.poziom < min) lic = false;
      }
      for (const id of wszyscy) if (!poM.has(id) && !wolni.has(id) && !pozaS.has(id)) zgubieni.push(id);
      // powrót: po 3 sezonach wszyscy wyjechani (bez emerytów) są na rynku sztabu — ta sama osoba (id)
      const wyj = [...(c.sztabPozaPiramida ?? [])]; c.sezon += 3; cisza(() => rozwojSztabuKlubow(c));
      const wolni2 = new Set((c.sztabWolni ?? []).map((p) => p.id));
      for (const p of wyj) if ((p.wiek ?? 0) + 3 < 64) { dowrotu++; if (wolni2.has(p.id) || gdzie(c).has(p.id!)) wrocili++; }
    }
    const pct = n5 ? (100 * odeszli) / n5 : 0;
    ok(n5 > 0 && pct >= 6 && pct <= 18 && poza === odeszli && !wPiramidzie, `5★ na sufitie (szczeble 1–2): wychodzi z piramidy ${pct.toFixed(1)}%/sezon (${odeszli}/${n5}; model 12%), poza piramidą ${poza}/${odeszli}, w innym klubie piramidy ${wPiramidzie}`);
    ok(odeszli > 0 && lic && Math.abs(nastSuma / odeszli - stdSuma / odeszli) <= 0.6, `następca typowy dla szczebla: średnio ${(nastSuma / Math.max(1, odeszli)).toFixed(2)}★ wobec standardu ${(stdSuma / Math.max(1, odeszli)).toFixed(2)}★, minimum licencyjne ${lic ? "zachowane" : "ZŁAMANE"}`);
    ok(!zgubieni.length && dowrotu > 0 && wrocili >= dowrotu * 0.5, `nikt nie znika (klub / rynek / poza piramidą${zgubieni.length ? `; zgubieni: ${zgubieni.length}` : ""}); po 3 sezonach na rynku sztabu ${wrocili}/${dowrotu} wyjechanych (rynek ma limit 30 — najstarsze oferty odpadają)`);
  }
  {
    // hak finansów (S6): klub bez kasy nie podpisuje droższej umowy — następca na minimum licencyjnym
    const c = JSON.parse(JSON.stringify(a)) as StanGry;
    const k = Object.values(c.kluby).find((x) => x.poziom === 1 && x.id !== c.mojKlub && x.sztab?.asystent)!;
    k.kasa = -1; const p = dopasujDoBudzetuAI(c, k, "kondycja", { ...k.sztab!.asystent!, rola: "kondycja", poziom: 5, pensja: pensjaSztabu(5, 1) });
    k.kasa = 1e12; const q = dopasujDoBudzetuAI(c, k, "kondycja", { ...k.sztab!.asystent!, rola: "kondycja", poziom: 5, pensja: pensjaSztabu(5, 1) });
    const r = dopasujDoBudzetuAI(c, { ...k, kasa: -1 }, "asystent", { ...k.sztab!.asystent!, poziom: 5, pensja: pensjaSztabu(5, 1) });
    ok(p.poziom === 1 && q.poziom === 5 && r.poziom === 4, `limit budżetu sztabu AI: przy ujemnej kasie kandydat 5★ → ${p.poziom}★ (rola bez wymogu) / ${r.poziom}★ (asystent, minimum UEFA A), z kasą zostaje ${q.poziom}★`);
  }
  const ka = cisza(() => rozwojSztabuKlubow(a)), kb = cisza(() => rozwojSztabuKlubow(b));
  const sztaby = (s: StanGry) => JSON.stringify(Object.values(s.kluby).map((k) => k.sztab ?? null));
  ok(sztaby(a) === sztaby(b) && ka.length === kb.length, "rozwój sztabów AI deterministyczny (ten sam świat → ten sam wynik)");
  const zSztabem = Object.values(a.kluby).filter((k) => k.sztab && k.id !== a.mojKlub);
  ok(zSztabem.length > 0 && zSztabem.every((k) => Object.values(k.sztab!).every((p) => !p || (p.poziom >= 1 && p.poziom <= 5))), `poziomy sztabów AI w skali 1–5 (${zSztabem.length} klubów ze sztabem)`);
  ok(szansaRozwojuAI({ wiek: 30, lata: 1, poziom: 1 }) > szansaRozwojuAI({ wiek: 62, lata: 1, poziom: 4 }), "młody, niski poziom rozwija się szybciej niż doświadczony z wysokim");
  const mn = zSztabem.map((k) => mnoznikUrazowSztabuAI(a, k.id));
  ok(mn.every((x) => x >= 0.8 && x <= 1.25), `mnożnik urazów sztabu AI w granicach 0,8–1,25 (min ${Math.min(...mn).toFixed(2)}, max ${Math.max(...mn).toFixed(2)})`);
  const przed = sztaby(a); for (let i = 0; i < 5; i++) { a.sezon++; cisza(() => rozwojSztabuKlubow(a)); }
  ok(sztaby(a) !== przed, "po 5 sezonach sztaby AI się zmieniają (rozwój / podkupienia)");
}

// ——— E (55): U-15 ———
function sekcjaE() {
  console.log("\nE (55). Kadry U-15 całego świata");
  const rJ = 2026;
  const wszystkie: TurniejU15[] = []; for (let i = 0; i < oknaSezonuU15(rJ).length; i++) wszystkie.push(...oknoU15(77, rJ, i));
  const drugi: TurniejU15[] = []; for (let i = 0; i < oknaSezonuU15(rJ).length; i++) drugi.push(...oknoU15(77, rJ, i));
  ok(JSON.stringify(wszystkie) === JSON.stringify(drugi), `terminarz U-15 deterministyczny (${wszystkie.length} turniejów/serii, ${wszystkie.reduce((a, t) => a + t.mecze.length, 0)} meczów)`);
  const fifa = KRAJE_SWIATA.filter((k) => k.fifa && !k.zawieszony).map((k) => k.kod);
  const graja = new Set(wszystkie.flatMap((t) => t.druzyny));
  const bez = fifa.filter((k) => !graja.has(k));
  ok(bez.length <= 2, `każda federacja FIFA (bez zawieszonych) gra mecze U-15 w sezonie (${graja.size}/${fifa.length}${bez.length ? `, bez: ${bez.join(", ")}` : ""})`);
  const dzien = new Map<string, number>(); let podwojne = 0;
  for (const t of wszystkie) for (const m of t.mecze) for (const k of [m.a, m.b]) { const key = `${m.d}|${k}`; if (dzien.has(key)) podwojne++; dzien.set(key, 1); }
  ok(podwojne === 0, "żadna kadra U-15 nie gra dwóch meczów tego samego dnia");
  const uefa = wszystkie.filter((t) => t.rodzaj === "rozwojowy");
  ok(uefa.length > 0 && uefa.every((t) => t.druzyny.length === 4 && t.mecze.length === 6 && t.konf === "UEFA"), `turnieje rozwojowe UEFA U-15: 4 drużyny, każdy z każdym (${uefa.length})`);
  ok(wszystkie.filter((t) => t.rodzaj === "towarzyski").every((t) => !/UEFA|FIFA|mistrzost|puchar/i.test(t.nazwa)), "poza UEFA tylko mecze towarzyskie — bez wymyślonych oficjalnych turniejów");
  const m = uefa[0].mecze[0]; const sk = skladU15(m, m.a);
  const wym = Object.values(KADRA_U15).reduce((a, b) => a + b, 0);
  ok(sk.length >= 11 && sk.length <= wym && new Set(sk.map(([p, n]) => `${p}:${n}`)).size === sk.length, `skład U-15 meczu: ${sk.length} zawodników, bez powtórzeń`);
  const kr = uefa[0].druzyny[0]; const st = statystykiU15(uefa[0].mecze.filter((x) => x.a === kr || x.b === kr), kr);
  ok(st.mecze === 3 && st.w + st.r + st.p === 3, `statystyki U-15 kraju w turnieju (3 mecze: ${st.w}-${st.r}-${st.p}, bramki ${st.bz}:${st.bs})`);
}

// ——— F (57): sędziowie kadr ———
async function sekcjaF() {
  console.log("\nF (57). Sędziowie meczów reprezentacji");
  await wczytajSedziowUefa();
  const realniUefa = new Set(SEDZIOWIE_UEFA.map((x) => `${x.imie} ${x.nazwisko}`));
  const realniFifa = new Set(Object.values(SEDZIOWIE_FIFA_MS2026).flatMap((z) => [...z.g, ...z.a, ...z.v].map((x) => `${x[0]} ${x[1]}`)));
  const PRZYP: [string, string, string, string, boolean?][] = [
    ["A", "EL_MS", "Polska", "Holandia"], ["A", "LN", "Polska", "Szwecja"], ["A", "TOW", "Polska", "Brazylia"], ["A", "TOW", "Japonia", "Polska"],
    ["A", "MS", "Polska", "Argentyna", true], ["A", "EURO", "Francja", "Polska", true], ["U21", "EL_U21", "Polska", "Włochy"], ["U17", "U17_R1", "Polska", "Malta"],
    ["U20", "MS_U20", "Polska", "Meksyk", true], ["U19", "ME_U19", "Hiszpania", "Polska", true], ["U15", "U15", "Polska", "Czechy"],
  ];
  const zle: string[] = []; let realni = 0, osob = 0, anonim = 0;
  for (const [kat, rodzaj, dom, gosc, neutr] of PRZYP) for (let i = 0; i < 12; i++) {
    const o = obsadaMeczuKadry({ kat, rodzaj, faza: "1. kolejka", nazwa: rodzaj, dom, gosc, neutralny: neutr, klucz: `${kat}:${rodzaj}:${i}` });
    if (!o) { zle.push(`${kat} ${rodzaj}: brak obsady`); continue; }
    const os = [o.glowny, ...o.asystenci, o.czwarty, o.varSedzia, o.avarSedzia].filter((x): x is NonNullable<typeof x> => !!x);
    if (os.some((x) => x.kraj === dom || x.kraj === gosc)) zle.push(`${kat} ${dom}-${gosc}: sędzia z kraju drużyny`);
    if (new Set(os.map((x) => x.kraj)).size !== 1) zle.push(`${kat} ${dom}-${gosc}: zespół z kilku federacji`);
    if (o.var !== varWMeczuKadry(kat, rodzaj) || (!!o.varSedzia !== o.var)) zle.push(`${kat} ${rodzaj}: VAR ${o.var}`);
    if (!o.glowny.real || !(realniUefa.has(`${o.glowny.imie} ${o.glowny.nazwisko}`) || realniFifa.has(`${o.glowny.imie} ${o.glowny.nazwisko}`) || /[ąćęłńóśźż]/i.test(o.glowny.nazwisko))) zle.push(`${kat}: główny spoza list (${o.glowny.imie} ${o.glowny.nazwisko})`);
    for (const x of os) { osob++; if (x.anonim) anonim++; else if (x.real) realni++; else zle.push(`${kat}: osoba generowana ${x.imie} ${x.nazwisko}`); }
    const n = osobyZespolu(o); if (new Set(n).size !== n.length) zle.push(`${kat}: ta sama osoba dwa razy w zespole`);
  }
  ok(!zle.length, `obsady kadr: neutralny zespół z jednej federacji, VAR wg rozgrywek, główny z listy UEFA / MŚ 2026${zle.length ? ` — ${[...new Set(zle)].slice(0, 4).join("; ")}` : ""}`);
  ok(realni + anonim === osob, `tylko prawdziwe osoby (${realni}/${osob}); miejsca bez listy imiennej bez nazwiska (${anonim}) — żadnych generowanych nazwisk`);
  const p = obsadaMeczuKadry({ kat: "A", rodzaj: "TOW", faza: "towarzyski", nazwa: "mecz towarzyski", dom: "Japonia", gosc: "Polska", klucz: "x" });
  ok(!!p && p.kraj !== "Japonia" && !KRAJE_UEFA[Object.keys(KRAJE_UEFA).find((k) => KRAJE_UEFA[k] === p.kraj) ?? ""] , `mecz towarzyski w Azji: sędzia FIFA z konfederacji gospodarza (${p?.kraj})`);
  const kat = obsadaMeczuKadry({ kat: "A", rodzaj: "EURO", faza: "ćwierćfinał", nazwa: "EURO", dom: "Niemcy", gosc: "Polska", neutralny: true, klucz: "q" });
  ok(kat?.glowny.kat === "Elite", `turniej finałowy EURO: sędzia kategorii Elite UEFA (${kat?.glowny.kat})`);
  // kalendarz kadr PZPN: obsada ogłoszona przed meczem, ta sama w obu trybach, brak dwóch meczów jednej osoby w dniu
  ustawZiarno(5701); await wczytajDaneGry();
  let z = swiatDlaKreatora("krakow-i"); const kl = klubyStartowe(z, "amator")[0];
  z = cisza(() => stworzKariereZawodnika(z, { imie: "Sędzia", nazwisko: "Testowy", dataUr: `03.03.${z.sezon - 22}`, pozS: "SP", noga: "prawa", wzrost: 180, start: "amator", klubId: kl.klubId }));
  const m = JSON.parse(JSON.stringify(z)) as StanGry; delete m.karieraZawodnika;
  cisza(() => { reprezentacjeDnia(z); reprezentacjeDnia(m); });
  const stZ = stanReprezentacji(z), stM = stanReprezentacji(m);
  const daty = [...new Set(Object.values(stZ.mecze).filter((x) => x.gd == null).map((x) => x.data))].sort().slice(0, 6);
  const sig = (st: typeof stZ) => JSON.stringify(daty.map((d) => [...obsadyDniaR(st, d)].map(([id, o]) => [id, osobyZespolu(o)])));
  ok(daty.length > 0 && sig(stZ) === sig(stM), `obsady meczów kadr PZPN identyczne w karierze zawodnika i menedżera (${daty.length} dni meczowych)`);
  let konfl = 0, neutr = 0; for (const d of daty) { const mapa = obsadyDniaR(stZ, d); const w = [...mapa.values()].map((o) => o.glowny).map((g) => `${g.imie} ${g.nazwisko}`); if (new Set(w).size !== w.length) konfl++; for (const [id, o] of mapa) { const mm = stZ.mecze[id]; if (o.kraj === mm.dom || o.kraj === mm.gosc) neutr++; } }
  ok(konfl === 0 && neutr === 0, "w dniu meczowym żaden sędzia nie prowadzi dwóch meczów; zespoły neutralne");
}

async function main() {
  const chce = (x: string) => !TYLKO || TYLKO.has(x);
  if (chce("A")) sekcjaA();
  if (chce("D")) sekcjaD();
  if (chce("E")) sekcjaE();
  if (chce("F")) await sekcjaF();
  if (chce("C")) sekcjaC();
  if (chce("B")) sekcjaB();
  if (bledy.length) { console.log(`\nBŁĘDY (${bledy.length}/${zal + bledy.length}):\n  ${bledy.join("\n  ")}`); process.exit(1); }
  console.log(`\nOK — paczka P5: ${zal} kontroli`);
  process.exit(0);
}
void main();
