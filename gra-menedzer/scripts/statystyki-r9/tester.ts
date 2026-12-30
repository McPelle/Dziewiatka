// Tester punktów 34/35/39/42–45 (engine/statystykiLigowe): czy agregaty minut, kartek i pauz zgadzają się z PRZEBIEGIEM meczów.
//   npx tsx scripts/statystyki-r9/tester.ts [--sezony=2] [--poziomy=1,4,9] [--ziarno=7] [--szczegoly]
// (uruchamiać przez kolejkę: flock $S/ciezkie.lock -c '…')
// Część A — testy jednostkowe minutyDruzyny (zmiana w przerwie, czerwona, uraz bez zmiany, wejście w doliczonym, dogrywka).
// Część B — kariera bota na każdym szczeblu (Ekstraklasa, III liga, klasa B), dzień po dniu przez kilka sezonów.
//   Każdy mecz przechodzi przez sluchaczeStatystyk (to samo wejście, które dostaje rejestr):
//   M1 suma minut drużyny > 11 × długość (+ wejścia w ostatniej minucie), M2 zawodnik z listy „zagrali” bez minut / > długość,
//   M3 drużyna bez czerwonej i bez osłabienia, a suma minut < 11 × długość, M4 pauzujący (przed dniem) zagrał w lidze w swoim zespole,
//   M5 n-ta żółta (n = 4, 8, 12…) w lidze bez pauzy, gdy przepisy szczebla ją przewidują.
//   Na koniec każdego sezonu (przed zerowaniem) dla zawodników klubu gracza (cały sezon w klubie):
//   S1 agregat minut/meczów/goli ≠ suma z przebiegu (słuchacz), S2 z.mecze ≠ mecze bez REZ, S3 z.meczeRezerwy ≠ REZ,
//   S4 z.gole ≠ gole bez REZ, S5 z.kartki ≠ żółte + „druga żółta” (liga + rezerwy, puchary mają osobną ewidencję; od łatki 1.17 — RD PZPN art. 63 § 4 —
//   po czerwonej za dwie żółte OBIE żółte wliczają się do rejestru, a w zdarzeniach meczu druga żółta to „czerwona”, nie „zolta”),
//   S6 minuty zawodnika > mecze × długość; S7 minuty drużyny w lidze > 11 × 90 × mecze.
//   Do tego dymny test odczytów UI: zestawienieKartek (żółte = z.kartki), ligaWLiczbach (król strzelców = max goli L),
//   terminy, raportDyrektora, propozycjeCelow/ustalPlan + rozliczenie na koniec sezonu, migracja starego zapisu.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki)
import { performance } from "node:perf_hooks";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { dalejDzien } from "../../src/engine/dzien";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { ustawAutoBadania } from "../../src/engine/extranet";
import { sciezkaDlaKlubu } from "../../src/engine/regiony";
import type { StanGry, Zdarzenie } from "../../src/engine/types";
import {
  sluchaczeStatystyk, minutyDruzyny, LZ, statySezonu, zestawienieKartek, ligaWLiczbach, terminy, raportDyrektora,
  propozycjeCelow, ustalPlan, planZawodnika, migrujStatystykiLigowe, sumuj, pustyLicznik, type MeczDoStatystyk,
} from "../../src/engine/statystykiLigowe";
import { bezPauzyZaZolte } from "../../src/engine/generatorDyscypliny/przepisy";
import { zwiazekGracza } from "../../src/engine/generatorDyscypliny/organy";
import { typLigi } from "../../src/engine/regulyZpn";

const arg = process.argv.slice(2);
const opc = (n: string, d: string) => arg.find((a) => a.startsWith(`--${n}=`))?.split("=").slice(1).join("=") ?? d;
const SEZONY = Number(opc("sezony", "2"));
const ZIARNO = Number(opc("ziarno", "7"));
const POZIOMY = opc("poziomy", "1,4,0").split(",").map(Number); // 0 = najniższy szczebel (klasa B)
const SZCZEGOLY = arg.includes("--szczegoly");

const bledy: Record<string, string[]> = {};
const zgl = (k: string, t: string) => { (bledy[k] ??= []).push(t); };

// ——— A. testy jednostkowe minut ———
function testyJednostkowe() {
  const start = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k"];
  const ev = (min: number, typ: Zdarzenie["typ"], id: string, opis = ""): Zdarzenie => ({ min, typ, klubId: "X", zawodnikId: id, opis });
  const przypadki: { n: string; koniec: string[] | null; zagrali: string[]; zm: { min: number; wchodzi: string; schodzi: string }[]; zd: Zdarzenie[]; L: number; ocz: Record<string, number> }[] = [
    { n: "bez zmian", koniec: start, zagrali: start, zm: [], zd: [], L: 90, ocz: { a: 90, k: 90 } },
    { n: "zmiana w przerwie (46.)", koniec: [...start.slice(0, 10), "l"], zagrali: [...start, "l"], zm: [{ min: 46, wchodzi: "l", schodzi: "k" }], zd: [], L: 90, ocz: { k: 45, l: 45 } },
    { n: "czerwona 60.", koniec: start.slice(1), zagrali: start, zm: [], zd: [ev(60, "czerwona", "a", "pauza 2")], L: 90, ocz: { a: 60, b: 90 } },
    { n: "uraz bez zmiany 30.", koniec: start.slice(0, 10), zagrali: start, zm: [], zd: [ev(30, "kontuzja", "k")], L: 90, ocz: { k: 30 } },
    { n: "wejście 90. (min. 1)", koniec: [...start.slice(0, 10), "l"], zagrali: [...start, "l"], zm: [{ min: 90, wchodzi: "l", schodzi: "k" }], zd: [], L: 90, ocz: { k: 90, l: 1 } },
    { n: "dogrywka", koniec: [...start.slice(0, 10), "l"], zagrali: [...start, "l"], zm: [{ min: 100, wchodzi: "l", schodzi: "k" }], zd: [], L: 120, ocz: { a: 120, k: 100, l: 20 } },
    { n: "rezerwowy z czerwoną", koniec: [...start.slice(0, 10)], zagrali: [...start, "l"], zm: [{ min: 50, wchodzi: "l", schodzi: "k" }], zd: [ev(80, "czerwona", "l", "druga żółta — pauza 1 kol.")], L: 90, ocz: { k: 50, l: 30 } },
  ];
  let ok = 0;
  for (const p of przypadki) {
    const m = minutyDruzyny({ klubId: "X", start, koniec: p.koniec, zagrali: p.zagrali }, p.zm, p.zd, p.L);
    let dobry = true;
    for (const [id, v] of Object.entries(p.ocz)) if (m.get(id)?.min !== v) { dobry = false; zgl("U", `${p.n}: ${id} = ${m.get(id)?.min}, oczekiwano ${v}`); }
    if (dobry) ok++;
  }
  console.log(`A. minutyDruzyny: ${ok}/${przypadki.length} przypadków zgodnych`);
}

// ——— B. kariera ———
type Suma = { min: number; mecze: number; gole: number; zolte: number; zc: number };
function kariera(poziomZadany: number, ziarno: number) {
  ustawZiarno(ziarno);
  let s: StanGry = nowaGra("Tester", SCIEZKI[ziarno % SCIEZKI.length]);
  const poz = poziomZadany > 0 ? Math.min(poziomZadany, s.ligi.length) : s.ligi.length;
  let liga = s.ligi[poz - 1];
  let klubId = [...liga.kluby].sort()[ziarno % liga.kluby.length];
  const k0 = s.kluby[klubId]; const sc2 = sciezkaDlaKlubu(k0, k0.poziom - 1);
  if (sc2 && sc2.id !== s.sciezka?.id) {
    const nowy = nowaGra("Tester", sc2); const id = Object.values(nowy.kluby).find((x) => x.nazwa === k0.nazwa)?.id;
    if (id) { s = nowy; klubId = id; liga = s.ligi[s.kluby[id].poziom - 1]; }
  }
  rozpocznijKariere(s, klubId);
  console.log(`\nB. ${liga.nazwa} — ${s.kluby[klubId].nazwa} (ziarno ${ziarno})`);

  let sumy = new Map<string, Suma>(); // klucz: zawodnik|klub zawodnika w chwili meczu|kod
  let zawieszeniPrzed = new Map<string, number>(); // pozostałe mecze pauzy; mecz zaległy i kolejka tego samego dnia = dwa mecze klubu
  let licz = { mecze: 0, mojeL: 0, minDruz: 0, M5spr: 0 };
  const sluchacz = (m: MeczDoStatystyk, kod: string, min: Map<string, number>, st?: StanGry) => {
    if (st !== s) return;
    // pauza odbyta w tym meczu (klub grał, zawieszony nie) — liczy się przed następnym meczem tego samego dnia; najpierw M4
    if (kod === "L") for (const d of m.druzyny) for (const id of s.kluby[d.klubId]?.zawodnicy ?? []) {
      const p = zawieszeniPrzed.get(id); if (!p) continue;
      if (d.zagrali.includes(id)) zgl("M4", `${s.zawodnicy[id]?.nazwisko} (${s.kluby[d.klubId]?.nazwa}) zagrał w lidze mimo pauzy`);
      else if (p > 1) zawieszeniPrzed.set(id, p - 1); else zawieszeniPrzed.delete(id);
    }
    if (!min.size) return;
    licz.mecze++;
    for (const d of m.druzyny) {
      let suma = 0, wejsciaKoniec = 0;
      const czerw = m.zdarzenia.some((e) => e.klubId === d.klubId && e.typ === "czerwona");
      for (const id of d.zagrali) {
        const v = min.get(id) ?? 0; suma += v;
        if (v <= 0 || v > m.dlugosc) zgl("M2", `${s.zawodnicy[id]?.nazwisko ?? id}: ${v} min w meczu ${m.dlugosc}'`);
        if (v <= 1) wejsciaKoniec++;
      }
      if (suma > 11 * m.dlugosc + wejsciaKoniec) zgl("M1", `${s.kluby[d.klubId]?.nazwa}: ${suma} min w meczu ${m.dlugosc}'`);
      const oslabiona = d.koniec != null && d.koniec.length < d.start.length;
      if (!czerw && !oslabiona && d.start.length === 11 && suma < 11 * m.dlugosc) zgl("M3", `${s.kluby[d.klubId]?.nazwa}: ${suma} min bez czerwonej i osłabienia (zagrali ${d.zagrali.length})`);
      if (kod === "L" && d.klubId === s.mojKlub) { licz.mojeL++; licz.minDruz += suma; }
      for (const id of d.zagrali) {
        const z = s.zawodnicy[id]; if (!z) continue;
        const kodZ = z.klubId && z.klubId !== d.klubId ? "REZ" : kod;
        const klucz = `${id}|${z.klubId}|${kodZ}`;
        const a = sumy.get(klucz) ?? { min: 0, mecze: 0, gole: 0, zolte: 0, zc: 0 };
        a.min += min.get(id) ?? 0; a.mecze++;
        a.gole += m.zdarzenia.filter((e) => e.typ === "gol" && e.klubId === d.klubId && e.zawodnikId === id).length;
        a.zolte += m.zdarzenia.filter((e) => e.typ === "zolta" && e.klubId === d.klubId && e.zawodnikId === id).length;
        a.zc += m.zdarzenia.filter((e) => e.typ === "czerwona" && e.klubId === d.klubId && e.zawodnikId === id && /druga żółta/i.test(e.opis)).length;
        sumy.set(klucz, a);
      }
      // M5: próg napomnień w lidze → pauza (o ile szczebel ma automatyczne pauzy)
      if (kod === "L") {
        const pz = s.kluby[d.klubId]?.poziom ?? 1;
        const bez = !!bezPauzyZaZolte(zwiazekGracza(s).kod, typLigi(s.ligi[pz - 1]?.nazwa ?? ""));
        for (const e of m.zdarzenia) {
          if (e.typ !== "zolta" || e.klubId !== d.klubId) continue;
          const n = Number(/^(\d+)\./.exec(e.opis)?.[1] ?? 0);
          if (!n || n % 4 !== 0) continue;
          const zc = m.zdarzenia.some((x) => x.typ === "czerwona" && x.zawodnikId === e.zawodnikId && /druga żółta/i.test(x.opis));
          licz.M5spr++;
          if (!bez && !zc && !m.zdarzenia.some((x) => x.typ === "zawieszenie" && x.zawodnikId === e.zawodnikId)) zgl("M5", `${s.zawodnicy[e.zawodnikId]?.nazwisko}: ${n}. żółta bez pauzy (poziom ${pz})`);
        }
      }
    }
  };
  sluchaczeStatystyk.push(sluchacz);
  try {
    for (let sez = 0; sez < SEZONY; sez++) {
      const t0 = performance.now();
      sumy = new Map(); licz = { mecze: 0, mojeL: 0, minDruz: 0, M5spr: 0 };
      const odPoczatku = new Set(s.kluby[s.mojKlub].zawodnicy); // w klubie od początku sezonu
      // plan rozwoju dla dwóch zawodników (punkt 42)
      for (const zid of s.kluby[s.mojKlub].zawodnicy.slice(0, 2)) {
        const z = s.zawodnicy[zid]; const c = propozycjeCelow(s, z);
        if (!c.length) zgl("P1", `${z.nazwisko}: brak propozycji celów`); else ustalPlan(s, z, c.slice(0, 3));
        if (!planZawodnika(s, zid)) zgl("P1", `${z.nazwisko}: plan nie zapisany`);
      }
      let dni = 0, raporty = 0;
      while (!s.koniecSezonu && dni++ < 800) {
        zawieszeniPrzed = new Map();
        for (const l of s.ligi) for (const kid of l.kluby) for (const zid of s.kluby[kid]?.zawodnicy ?? []) { const z = s.zawodnicy[zid]; if (z && z.zawieszenie > 0) zawieszeniPrzed.set(zid, z.zawieszenie); }
        ustawAutoBadania(s, true);
        dalejDzien(s);
        if (dni % 15 === 0) { // dymne odczyty UI
          try {
            const zk = zestawienieKartek(s);
            for (const w of zk.wiersze) if (w.zolte !== w.z.kartki) zgl("K1", `${w.z.nazwisko}: zestawienie ${w.zolte} ≠ ewidencja ${w.z.kartki}`);
            const t = terminy(s); if (t.some((x) => !x.tytul || Number.isNaN(x.dni))) zgl("T1", "termin bez tytułu albo dni");
            if (raportDyrektora(s)) raporty++;
          } catch (e) { zgl("UI", `odczyt: ${(e as Error).message}`); }
        }
      }
      // ——— koniec sezonu: porównanie (przed nowySezon, który zeruje liczniki) ———
      const mk = s.kluby[s.mojKlub];
      let spr = 0;
      for (const zid of mk.zawodnicy) {
        const z = s.zawodnicy[zid]; if (!z || !odPoczatku.has(zid)) continue;
        if (z.stLH?.some((h) => h.s === s.sezon)) continue; // zmiana klubu w sezonie (wypożyczenie tam i z powrotem)
        spr++;
        const wg = statySezonu(s, z, true).wg;
        for (const kod of ["L", "PP", "PW", "UE", "REZ"] as const) {
          const a = sumy.get(`${zid}|${z.klubId}|${kod}`); const l = wg[kod] ?? pustyLicznik();
          const ocz = a ?? { min: 0, mecze: 0, gole: 0, zolte: 0, zc: 0 };
          if (l[LZ.min] !== ocz.min || l[LZ.mecze] !== ocz.mecze || l[LZ.gole] !== ocz.gole)
            zgl("S1", `${z.nazwisko} ${kod}: agregat ${l[LZ.mecze]} m./${l[LZ.min]}'/${l[LZ.gole]} g., przebieg ${ocz.mecze}/${ocz.min}'/${ocz.gole}`);
          if (l[LZ.min] > l[LZ.mecze] * 120) zgl("S6", `${z.nazwisko} ${kod}: ${l[LZ.min]}' w ${l[LZ.mecze]} meczach`);
        }
        const bezRez = sumuj(wg.L, wg.PP, wg.PW, wg.UE);
        if (z.mecze !== bezRez[LZ.mecze]) zgl("S2", `${z.nazwisko}: z.mecze ${z.mecze} ≠ agregat ${bezRez[LZ.mecze]} (L ${wg.L?.[LZ.mecze] ?? 0}, PP ${wg.PP?.[LZ.mecze] ?? 0}, PW ${wg.PW?.[LZ.mecze] ?? 0}, UE ${wg.UE?.[LZ.mecze] ?? 0})`);
        if ((z.meczeRezerwy ?? 0) !== (wg.REZ?.[LZ.mecze] ?? 0)) zgl("S3", `${z.nazwisko}: meczeRezerwy ${z.meczeRezerwy ?? 0} ≠ REZ ${wg.REZ?.[LZ.mecze] ?? 0}`);
        if (z.gole !== bezRez[LZ.gole]) zgl("S4", `${z.nazwisko}: z.gole ${z.gole} ≠ agregat ${bezRez[LZ.gole]}`);
        const ligaK = sumuj(wg.L, wg.REZ);
        // łatka 1.17 (poDrugiejZoltej: przedK + 2): rejestr = żółte z protokołu + po jednej za każdą „drugą żółtą”
        if (z.kartki !== ligaK[LZ.zolte] + ligaK[LZ.zoltoCzerwone]) zgl("S5", `${z.nazwisko}: z.kartki ${z.kartki} ≠ żółte ${ligaK[LZ.zolte]} + druga żółta ${ligaK[LZ.zoltoCzerwone]}`);
      }
      if (licz.minDruz > licz.mojeL * 11 * 90 + licz.mojeL * 3) zgl("S7", `minuty drużyny w lidze ${licz.minDruz} > ${licz.mojeL} × 990`);
      // liga w liczbach — król strzelców zgodny z agregatami ligowymi
      try {
        const lw = ligaWLiczbach(s, s.ligi[mk.poziom - 1]);
        const kr = lw.strzelcy?.[0];
        if (kr) {
          const g = statySezonu(s, kr.z, true).wg.L?.[LZ.gole] ?? 0;
          if (lw.pelne && g !== kr.v) zgl("L1", `król strzelców ${kr.z.nazwisko}: ${kr.v} ≠ agregat ${g}`);
        }
        console.log(`  liga w liczbach: ${lw.strzelcy?.length ?? 0} strzelców, król ${kr ? `${kr.z.nazwisko} ${kr.v}` : "—"}, widzowie śr. ${lw.frekwencjaSrednia}, hat-tricki ${lw.hattricki.length}`);
      } catch (e) { zgl("UI", `ligaWLiczbach: ${(e as Error).message}`); }
      const zk = zestawienieKartek(s);
      console.log(`  sezon ${s.sezon}: ${dni} dni, ${licz.mecze} meczów śledzonych, moje ligowe ${licz.mojeL}, sprawdzonych zawodników ${spr}, progów żółtych ${licz.M5spr}, raportów DS ${raporty}, kartki: ${zk.razem.zolte} ż / ${zk.razem.czerwone} cz (${zk.regula.slice(0, 70)}…), ${((performance.now() - t0) / 1000).toFixed(0)} s`);
      if (sez < SEZONY - 1) {
        nowySezon(s);
        // rozliczenie planów (punkt 42) następuje w pierwszym dniu nowego sezonu
        dalejDzien(s);
        if (!(s.statyLigowe?.rozliczenia?.length)) zgl("P2", "brak rozliczenia planów po sezonie");
      }
    }
    // migracja starego zapisu: bez statyLigowe/stL
    const kopia = JSON.parse(JSON.stringify(s)) as StanGry;
    delete kopia.statyLigowe; for (const z of Object.values(kopia.zawodnicy)) { delete z.stL; delete z.stLH; }
    migrujStatystykiLigowe(kopia);
    const zm = kopia.zawodnicy[kopia.kluby[kopia.mojKlub].zawodnicy[0]];
    const st = statySezonu(kopia, zm, true);
    if (zm.mecze && st.razem[LZ.mecze] !== zm.mecze + (zm.meczeRezerwy ?? 0)) zgl("Z1", `migracja: ${zm.nazwisko} ${st.razem[LZ.mecze]} ≠ ${zm.mecze}+${zm.meczeRezerwy ?? 0}`);
    try { zestawienieKartek(kopia); terminy(kopia); raportDyrektora(kopia); ligaWLiczbach(kopia, kopia.ligi[kopia.kluby[kopia.mojKlub].poziom - 1]); } catch (e) { zgl("Z1", `migracja, odczyt: ${(e as Error).message}`); }
    console.log(`  rozmiar statyLigowe w zapisie: ${(JSON.stringify(s.statyLigowe).length / 1024).toFixed(1)} KB, stL+stLH klubu: ${(JSON.stringify(s.kluby[s.mojKlub].zawodnicy.map((id) => [s.zawodnicy[id]?.stL, s.zawodnicy[id]?.stLH])).length / 1024).toFixed(1)} KB`);
  } finally {
    sluchaczeStatystyk.splice(sluchaczeStatystyk.indexOf(sluchacz), 1);
  }
}

testyJednostkowe();
for (const p of POZIOMY) kariera(p, ZIARNO + p);
const klucze = Object.keys(bledy).sort();
console.log("\n=== WYNIK ===");
if (!klucze.length) console.log("OK — brak rozbieżności");
for (const k of klucze) {
  console.log(`${k}: ${bledy[k].length}`);
  for (const t of bledy[k].slice(0, SZCZEGOLY ? 50 : 5)) console.log(`   ${t}`);
}
process.exit(klucze.length ? 1 : 0);
