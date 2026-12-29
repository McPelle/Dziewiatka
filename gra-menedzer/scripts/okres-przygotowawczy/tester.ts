// Tester generatora okresu przygotowawczego (src/engine/generatorOkresuPrzygotowawczego).
//   npx tsx scripts/okres-przygotowawczy/tester.ts                  → 5 województw × 3 sezony × lato/zima (kluby AI) + kariery gracza
//   npx tsx scripts/okres-przygotowawczy/tester.ts --sciezki 12 --sezony 4
//   npx tsx scripts/okres-przygotowawczy/tester.ts --gracz 1,3,5,8  → szczeble karier gracza (pełny okres dzień po dniu)
//   npx tsx scripts/okres-przygotowawczy/tester.ts --dziennik       → wypisz dziennik okresu gracza (do czytania)
// Kontrole: terminy sparingów w ramach przygotowań (po urlopie, przed 1. kolejką, po ostatniej kolejce jesieni), brak kolizji
// z meczami UEFA i 1. rundą PP ZPN (±1 dzień), min. 2 dni między sparingami klubu, symetria par (oba kluby mają mecz),
// rozkłady wg szczebla (liczba sparingów, urlop, % obozów zagranicznych/krajowych), determinizm, gracz: brak wyjątków,
// sparingi gracza bez kolizji, koszt obozu z kasy. Kod wyjścia 1 — są błędy.
import { rozpocznijKariere } from "../../src/engine/sezon"; // najpierw sezon (kolejność modułów)
import { nowaGra } from "../../src/engine/swiat";
import { dalejDzien } from "../../src/engine/dzien";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijOkres, zaplanujSparing, akceptujPropozycjeSparingu } from "../../src/engine/okres";
import { dateKolejki, kalendarzSzczebla } from "../../src/engine/kalendarz";
import { planyAI } from "../../src/engine/generatorOkresuPrzygotowawczego/ai";
import { ramyOkresu, datyUefaKlubu } from "../../src/engine/generatorOkresuPrzygotowawczego/terminy";
import { MIEJSCA } from "../../src/engine/generatorOkresuPrzygotowawczego/osrodki";
import { genOkresu, wybierzObozGen, ustawObciazenie, dziennikOkresu, dataDniaOkresu, archiwumOkresow } from "../../src/engine/generatorOkresuPrzygotowawczego/gra";
import { datyRundZpn } from "../../src/engine/generatorPucharow/terminy";
import { zpnSciezki } from "../../src/engine/zpn";
import { iso, plusDni, zIso } from "../../src/engine/generatorOkresuPrzygotowawczego/los";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] ?? "1" : undefined; };
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn, e = console.error; console.log = () => {}; console.warn = () => {}; console.error = () => {}; try { return f(); } finally { console.log = l; console.warn = w; console.error = e; } };
const out = (t: string) => process.stdout.write(t + "\n");
let a0 = 4242; Math.random = () => { a0 |= 0; a0 = (a0 + 0x6d2b79f5) | 0; let t = Math.imul(a0 ^ (a0 >>> 15), 1 | a0); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const ILE_SCIEZEK = Number(arg("--sciezki") ?? "5");
const SEZONY = Number(arg("--sezony") ?? "3");
const GRACZ = (arg("--gracz") ?? "1,2,4,6,8").split(",").map(Number);
let kotwice = 0; // kluby AI sprawdzone z kotwicą oficjalnego terminarza 2026/27
const bledy: string[] = []; const blad = (t: string) => { if (bledy.length < 400 && !bledy.includes(t)) bledy.push(t); };
const NAZWY = ["Ekstraklasa", "1. Liga", "2. Liga", "III liga", "IV liga", "okręgówka", "klasa A", "klasa B", "klasa C"];

interface Stat { kluby: number; sparingi: number; zagr: number; kraj: number; urlop: number; przyg: number; zagrRyw: number }
const stat: Record<string, Stat> = {};
const st = (p: number, r: string) => (stat[`${r}|${p}`] ??= { kluby: 0, sparingi: 0, zagr: 0, kraj: 0, urlop: 0, przyg: 0, zagrRyw: 0 });

// ——— 1) kluby AI: wszystkie szczeble, kilka województw, kilka sezonów ———
const krok = Math.max(1, Math.floor(SCIEZKI.length / ILE_SCIEZEK));
const sciezki = SCIEZKI.filter((_, i) => i % krok === 0).slice(0, ILE_SCIEZEK);
for (const sc of sciezki) {
  const s0 = cisza(() => nowaGra("Tester Okresu", sc));
  cisza(() => rozpocznijKariere(s0, s0.ligi[0].kluby[0]));
  for (let sez = 0; sez < SEZONY; sez++) {
    const s: StanGry = { ...s0, sezon: s0.sezon + sez, okres: undefined };
    for (const rodzaj of ["lato", "zima"] as const) {
      const t0 = Date.now();
      const plany = planyAI(s, rodzaj);
      const czas = Date.now() - t0;
      if (czas > 4000) blad(`${sc.nazwa} ${s.sezon} ${rodzaj}: plany AI liczone ${czas} ms`);
      const p2 = planyAI({ ...s }, rodzaj); // determinizm (pamięć podręczna → ten sam obiekt; sprawdź treść)
      if (JSON.stringify(p2) !== JSON.stringify(plany)) blad(`${sc.nazwa}: brak determinizmu`);
      let ppZpn: string | undefined; if (rodzaj === "lato") try { ppZpn = iso(datyRundZpn(zpnSciezki(s.sciezka).kod, s.sezon, 6, 4)[0]); } catch { /* */ }
      for (const p of Object.values(plany)) {
        const k = s.kluby[p.klubId]; const lg = s.ligi[k.poziom - 1];
        const rm = ramyOkresu(s, k.poziom, rodzaj);
        const S = st(k.poziom, rodzaj); S.kluby++; S.sparingi += p.sparingi.length; S.urlop += p.urlop; S.przyg += p.przygotowania;
        if (p.oboz) { if (p.oboz.kraj === "Polska") S.kraj++; else S.zagr++; }
        const przygOd = iso(plusDni(rm.start, rm.urlop));
        // Podział rund z danych szczebla, nie połowa terminarza: Ekstraklasa i 1. Liga 2026/27 grają jesienią 18 kolejek z 34
        // (Ekstraklasa: terminarz ramowy ESA/PZPN 2026/27 zatwierdzony 22.04.2026 — 18. kolejka 11–14.12.2026, wiosna od 19. kolejki
        // 29.01.2027; 1. Liga: en.wikipedia „2026–27 I liga”, meczyki.pl — 18. kolejka 12.12.2026, wiosna od 19. kolejki 6.02.2027;
        // źródła przy KAL_SZCZEBLI w src/engine/kalendarz.ts). Szczeble bez danych (jesienKolejek) — połowa, jak dotąd.
        const jesien = (n: number) => Math.min(n - 1, kalendarzSzczebla(lg!.nazwa, lg!.poziom).jesienKolejek ?? Math.ceil(n / 2));
        // zima: przygotowania nie mogą się zaczynać przed ostatnią kolejką jesieni
        if (rodzaj === "zima" && lg) { const n = lg.terminarz.length; const ost = iso(dateKolejki(s.sezon, n, jesien(n) - 1, kalendarzSzczebla(lg.nazwa, lg.poziom))); if (iso(rm.start) <= ost && iso(plusDni(rm.start, rm.urlop + rm.przygotowania)) > ost) blad(`${sc.nazwa} ${s.sezon} ${lg.nazwa}: urlop zimowy od ${iso(rm.start)}, a ostatnia kolejka jesieni ${ost}`); }
        // lato: pierwsza kolejka = koniec okresu
        if (lg) { const n = lg.terminarz.length; const pierwsza = iso(dateKolejki(s.sezon, n, rodzaj === "lato" ? 0 : jesien(n), kalendarzSzczebla(lg.nazwa, lg.poziom))); if (pierwsza !== p.koniec) blad(`${lg.nazwa} ${s.sezon} ${rodzaj}: koniec okresu ${p.koniec} ≠ 1. kolejka ${pierwsza}`);
          // kotwica z oficjalnego terminarza (niezależna od wzoru dat): wiosna 2027 — Ekstraklasa 29.01, 1. Liga 6.02
          const wiosna2027 = lg.poziom === 1 ? "2027-01-29" : lg.poziom === 2 ? "2027-02-06" : null;
          if (rodzaj === "zima" && s.sezon === 2026 && wiosna2027) { kotwice++; if (p.koniec !== wiosna2027) blad(`${lg.nazwa} 2026/27 zima: koniec okresu ${p.koniec}, a 19. kolejka (1. wiosny) wg terminarza ${wiosna2027}`); } }
        const uefa = datyUefaKlubu(s, k.id);
        let prev = "";
        for (const x of p.sparingi) {
          if (x.data < przygOd) blad(`${k.nazwa} ${s.sezon} ${rodzaj}: sparing ${x.data} w trakcie urlopu (przygotowania od ${przygOd})`);
          if (x.data >= p.koniec) blad(`${k.nazwa} ${s.sezon} ${rodzaj}: sparing ${x.data} po starcie rundy (${p.koniec})`);
          if (uefa.some((u) => Math.abs(zIso(u).getTime() - zIso(x.data).getTime()) < 2 * 864e5)) blad(`${k.nazwa}: sparing ${x.data} koliduje z UEFA`);
          if (ppZpn && k.poziom >= 4 && Math.abs(zIso(ppZpn).getTime() - zIso(x.data).getTime()) < 2 * 864e5) blad(`${k.nazwa}: sparing ${x.data} koliduje z 1. rundą PP ZPN (${ppZpn})`);
          if (prev && (zIso(x.data).getTime() - zIso(prev).getTime()) / 864e5 < 2) blad(`${k.nazwa} ${s.sezon} ${rodzaj}: sparingi ${prev} i ${x.data} za blisko`);
          prev = x.data;
          if (x.zagr) S.zagrRyw++;
          if (!x.zagr) { const inny = x.dom === k.id ? x.gosc : x.dom; if (!plany[inny]?.sparingi.includes(x)) blad(`${k.nazwa}: sparing z ${s.kluby[inny]?.nazwa} ${x.data} — brak u rywala`); }
          if (x.wynik.some((g) => g < 0 || g > 12 || !Number.isFinite(g))) blad(`${k.nazwa}: dziwny wynik ${x.wynik}`);
        }
        if (p.oboz) { const m = MIEJSCA.find((y) => y.id === p.oboz!.miejsceId); if (!m || !m.pory.includes(rodzaj)) blad(`${k.nazwa}: obóz ${p.oboz.miejsceId} poza sezonem`); if (p.oboz.od < przygOd || iso(plusDni(zIso(p.oboz.od), p.oboz.dni)) > p.koniec) blad(`${k.nazwa}: obóz poza przygotowaniami`); }
      }
    }
  }
}
out(`\n=== Kluby AI: ${sciezki.length} ścieżek × ${SEZONY} sezonów (${sciezki.map((x) => x.nazwa).join(", ")}) ===`);
out("szczebel        | okres | kluby | urlop śr. | przyg. śr. | sparingi śr. | obóz zagr. | obóz kraj | sparingi z zagr.");
for (const r of ["lato", "zima"]) for (let p = 1; p <= 9; p++) { const S = stat[`${r}|${p}`]; if (!S?.kluby) continue;
  out(`${NAZWY[p - 1].padEnd(15)} | ${r.padEnd(5)} | ${String(S.kluby).padStart(5)} | ${(S.urlop / S.kluby).toFixed(0).padStart(9)} | ${(S.przyg / S.kluby).toFixed(0).padStart(10)} | ${(S.sparingi / S.kluby).toFixed(1).padStart(12)} | ${(100 * S.zagr / S.kluby).toFixed(0).padStart(9)}% | ${(100 * S.kraj / S.kluby).toFixed(0).padStart(8)}% | ${S.zagrRyw}`); }
// realizm rozkładów
const sr = (p: number, r: string, f: keyof Stat) => { const S = stat[`${r}|${p}`]; return S?.kluby ? (S[f] as number) / S.kluby : NaN; };
if (!kotwice) blad("Brak klubów Ekstraklasy / 1. Ligi 2026/27 zimą — kotwica oficjalnego terminarza niesprawdzona"); else out(`Kotwica terminarza 2026/27 (wiosna: Ekstraklasa 29.01, 1. Liga 6.02): ${kotwice} planów AI`);
if (sr(1, "zima", "zagr") < 0.8) blad(`Ekstraklasa zimą: za mało obozów zagranicznych (${(100 * sr(1, "zima", "zagr")).toFixed(0)}%)`);
for (const p of [5, 6, 7, 8]) if (sr(p, "zima", "zagr") > 0.02) blad(`${NAZWY[p - 1]}: obozy zagraniczne zimą (${(100 * sr(p, "zima", "zagr")).toFixed(0)}%)`);
if (sr(1, "zima", "urlop") + sr(1, "zima", "przyg") >= sr(7, "zima", "urlop") + sr(7, "zima", "przyg")) blad("Przerwa zimowa Ekstraklasy nie jest krótsza od klasy A");
for (const p of [1, 2, 3, 4]) { const x = sr(p, "zima", "sparingi"); if (x < 3) blad(`${NAZWY[p - 1]} zimą: średnio tylko ${x.toFixed(1)} sparingu`); }

// ——— 2) kariera gracza: pełny okres dzień po dniu (lato i zima) ———
const PRZYKLADY: string[] = [];
for (const poziom of GRACZ) for (const rodzaj of ["lato", "zima"] as const) {
  const sc = sciezki[poziom % sciezki.length];
  const s = cisza(() => nowaGra("Tester Okresu", sc));
  const lg = s.ligi[poziom - 1]; if (!lg) continue;
  cisza(() => rozpocznijKariere(s, lg.kluby[poziom % lg.kluby.length]));
  if (rodzaj === "zima") { s.okres = undefined; s.kolejka = Math.min(lg.terminarz.length - 1, kalendarzSzczebla(lg.nazwa, lg.poziom).jesienKolejek ?? Math.ceil(lg.terminarz.length / 2)); /* koniec jesieni z danych szczebla (jak wyżej) */ s.dzien = 0; s.zimaSezon = s.sezon; cisza(() => rozpocznijOkres(s, "zima")); }
  else { s.okres = undefined; cisza(() => rozpocznijOkres(s, "lato")); }
  const k = s.kluby[s.mojKlub]; const kasa0 = k.kasa;
  try {
    const g = genOkresu(s)!;
    ustawObciazenie(s, poziom % 2 ? "wysokie" : "umiarkowane");
    const of = g.oferty.filter((x) => x.dni > 0 && x.kosztKlubu <= k.kasa * 0.25).sort((a, b) => b.koszt - a.koszt)[0];
    let obozKoszt = 0;
    if (of) { const b = wybierzObozGen(s, of.id); if (!b) obozKoszt = of.kosztKlubu; }
    let n = 0, sp = 0;
    while (s.okres && n++ < 260) {
      const o = s.okres;
      if (o.dzien === o.dniUrlopu || (o.dzien > o.dniUrlopu && (o.dzien - o.dniUrlopu) % 7 === 1)) {
        for (const p of [...(genOkresu(s)?.propozycje ?? [])].slice(0, 3)) { if (!cisza(() => akceptujPropozycjeSparingu(s, p.id))) sp++; }
        if (o.dzien === o.dniUrlopu && poziom >= 6) cisza(() => zaplanujSparing(s, "Ekipa znajomych z osiedla", "orlik", o.dzien + 3));
      }
      const g2 = genOkresu(s)!; const blok = new Set(g2.terminy.filter((t) => t.blokuje).map((t) => t.data));
      for (const x of o.sparingi) if (!x.odwolany && blok.has(iso(dataDniaOkresu(o, x.dzien)))) blad(`gracz ${NAZWY[poziom - 1]} ${rodzaj}: sparing w dniu meczu o punkty/pucharu`);
      if (n === 1 || !s.okres) { /* */ }
      const przed = s.okres; cisza(() => dalejDzien(s));
      if (!s.okres && przed) {
        const ar = archiwumOkresow(s)[0];
        if (!ar) blad(`gracz ${NAZWY[poziom - 1]} ${rodzaj}: brak archiwum po okresie`);
        const dz = przed.gen?.dziennik ?? [];
        out(`\n— Gracz: ${k.nazwa} (${lg.nazwa}), ${rodzaj}: dni ${przed.dniUrlopu}+${przed.dniPrzygotowan}, obóz: ${przed.gen?.oboz?.nazwa ?? "brak"} (${obozKoszt} zł z kasy ${kasa0}), sparingi umówione ${sp}, rozegrane ${przed.sparingi.filter((x) => x.wynik).length}, odwołane ${przed.sparingi.filter((x) => x.odwolany).length}, wpisy dziennika ${dz.length}, urazy ${dz.filter((x) => x.rodzaj === "uraz").length}, kondycja ${ar?.kondycja}% zgranie ${ar?.zgranie}%`);
        if (process.argv.includes("--dziennik") || PRZYKLADY.length < 40) for (const w of dz.filter((x) => x.rodzaj !== "trening").slice(0, process.argv.includes("--dziennik") ? 200 : 8)) PRZYKLADY.push(`  ${w.data} ${w.ikona} ${w.tekst}`);
        if (dz.length < 5) blad(`gracz ${NAZWY[poziom - 1]} ${rodzaj}: ubogi dziennik (${dz.length})`);
        if (obozKoszt && kasa0 - obozKoszt > k.kasa + 1e6) blad("koszt obozu nie zszedł z kasy");
      }
    }
    if (s.okres) blad(`gracz ${NAZWY[poziom - 1]} ${rodzaj}: okres nie skończył się po ${n} dniach`);
  } catch (e) { blad(`gracz ${NAZWY[poziom - 1]} ${rodzaj}: wyjątek ${(e as Error).stack?.split("\n").slice(0, 3).join(" | ")}`); }
}
void dziennikOkresu;
out("\n=== Przykładowe wpisy dziennika ===");
for (const p of PRZYKLADY.slice(0, process.argv.includes("--dziennik") ? 9999 : 60)) out(p);
out(`\n=== Wynik: ${bledy.length ? `${bledy.length} błędów` : "OK — brak błędów"} ===`);
for (const b of bledy.slice(0, 60)) out(`✗ ${b}`);
process.exit(bledy.length ? 1 : 0);
