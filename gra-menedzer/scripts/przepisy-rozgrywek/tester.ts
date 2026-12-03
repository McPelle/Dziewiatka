// Tester generatora awansów i spadków (src/engine/generatorAwansowSpadkow): przepisy każdej ligi 16 województw + symulacja
// sezonów całego kraju (wszystkie ścieżki gry) — stała liczebność grup, kluby w swoim województwie, awanse bezpośrednie
// i minimum spadków wg regulaminów ZPN, 3. Liga 4×18 z przypisaniem województw (VI/78).
//
//   npx tsx scripts/przepisy-rozgrywek/tester.ts [katalog] [--sezony 3] [--woj lodzkie,lubelskie] [--sciezek N] [--sciezka wzorzec] [--szybko] [--bez-symulacji]
//
// Wynik: konsola + <katalog>/przepisy.md (tabela 16 województw × szczeble z zasadami i źródłami) + <katalog>/wynik.json.
// Kod wyjścia 1, gdy są błędy (brak reguły/źródła, zmiana liczebności grupy, klub poza województwem, duplikat, złamany regulamin).
import * as fs from "fs";
import * as path from "path";
import { SCIEZKI } from "../../src/data/sciezki";
import type { Sciezka } from "../../src/data/kluby";
import { przepisyNaSciezce, grupaIIILigi, ZRODLA_ZPN, type PrzepisyLigi } from "../../src/engine/generatorAwansowSpadkow";
import { regulaGranicy } from "../../src/engine/regulyZpn";
import { zpnSciezki } from "../../src/engine/zpn";
import { wojKlubu, wojLigi, wojSciezki } from "../../src/engine/regiony";
import { nowaGra, tabelaLigi } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere, strefyTabeli } from "../../src/engine/sezon";
import type { StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const opcja = (n: string) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
const Z_WART = new Set(["--sezony", "--woj", "--sciezek", "--sciezka"]);
const WZOR = opcja("--sciezka"); // tylko ścieżki o nazwie zawierającej wzorzec (symulacja; ziarna jak w pełnym przebiegu)
const WYJ = path.resolve(argv.find((a, i) => !a.startsWith("--") && !Z_WART.has(argv[i - 1])) ?? "przepisy-wynik");
const SZYBKO = argv.includes("--szybko");
const SEZONY = Number(opcja("--sezony") ?? (SZYBKO ? 2 : 3));
const SCIEZEK = opcja("--sciezek") ? Number(opcja("--sciezek")) : SZYBKO ? 1 : Infinity;
const TYLKO = opcja("--woj")?.split(",");
const BEZ_SYM = argv.includes("--bez-symulacji");
fs.mkdirSync(WYJ, { recursive: true });

const WOJ16: [string, string][] = [["dolnoslaskie", "dolnośląskie"], ["kujawsko-pomorskie", "kujawsko-pomorskie"], ["lubelskie", "lubelskie"], ["lubuskie", "lubuskie"],
  ["lodzkie", "łódzkie"], ["malopolskie", "małopolskie"], ["mazowieckie", "mazowieckie"], ["opolskie", "opolskie"], ["podkarpackie", "podkarpackie"], ["podlaskie", "podlaskie"],
  ["pomorskie", "pomorskie"], ["slaskie", "śląskie"], ["swietokrzyskie", "świętokrzyskie"], ["warminsko-mazurskie", "warmińsko-mazurskie"], ["wielkopolskie", "wielkopolskie"], ["zachodniopomorskie", "zachodniopomorskie"]];

const bledy: string[] = [];
const blad = (t: string) => { bledy.push(t); };

// ——— 1) przepisy każdej ligi ———
interface Wiersz { woj: string; szczebel: string; warianty: Map<string, { opis: string; sciezki: number; zrodlo: string }> }
const macierz = new Map<string, Map<string, Wiersz>>();
const SZ_KOL = ["E", "1L", "2L", "3L", "IV", "V", "OKR", "A", "B", "C"];
let ligOpisanych = 0;
const kompakt = new Map<string, Map<string, Set<string>>>();
for (const [klucz, woj] of WOJ16) {
  if (TYLKO && !TYLKO.includes(klucz)) continue;
  const sc = SCIEZKI.filter((x) => wojSciezki(x.nazwa) === woj);
  if (!sc.length) { blad(`${woj}: brak ścieżek w grze`); continue; }
  const wiersze = new Map<string, Wiersz>(); macierz.set(woj, wiersze);
  const kod = zpnSciezki(sc[0].nazwa).kod;
  if (!ZRODLA_ZPN[kod]) blad(`${woj}: brak źródła regulaminu ZPN (${kod}) w generatorAwansowSpadkow/zrodla.ts`);
  for (const x of sc) {
    const nazwy = x.ligi.map((l) => l.nazwa);
    if (wojLigi(nazwy[3] ?? "")?.includes(woj as never) !== true) blad(`${x.nazwa}: 3. Liga „${nazwy[3]}” nie obejmuje woj. ${woj}`);
    const g = grupaIIILigi(woj); const gNazwa = /gr\.?\s*(IV|III|II|I)\b/.exec(nazwy[3] ?? "")?.[1];
    if (g && gNazwa && ({ I: 1, II: 2, III: 3, IV: 4 } as Record<string, number>)[gNazwa] !== g) blad(`${x.nazwa}: 3. Liga gr. ${gNazwa}, a VI/78 przypisuje ${woj} do gr. ${g}`);
    const st = { ligi: nazwy.map((nazwa, i) => ({ nazwa, poziom: i + 1 })), sciezka: x.nazwa } as unknown as StanGry;
    for (let p = 1; p <= nazwy.length; p++) {
      const n = x.ligi[p - 1].rozmiar ?? x.ligi[p - 1].kluby.length;
      let pr: PrzepisyLigi;
      try { pr = przepisyNaSciezce(nazwy, x.nazwa, p, n); } catch (e) { blad(`${x.nazwa} poz. ${p}: wyjątek ${(e as Error).message}`); continue; }
      ligOpisanych++;
      if (!pr.zrodla.length) blad(`${x.nazwa} — ${pr.nazwa}: brak źródła`);
      if (!pr.awans.length && p > 1) blad(`${x.nazwa} — ${pr.nazwa}: brak zasad awansu`);
      if (!pr.spadek.length && p < nazwy.length) blad(`${x.nazwa} — ${pr.nazwa}: brak zasad spadku`);
      // granica z ligą niżej (od IV ligi): reguła ZPN musi istnieć i mieścić się w grupie
      if (p >= 5 && p < nazwy.length) {
        const r = regulaGranicy(st, p - 1);
        if (!r) blad(`${x.nazwa}: brak reguły ZPN dla granicy ${nazwy[p - 1]} → ${nazwy[p]}`);
        else {
          const nD = x.ligi[p].rozmiar ?? x.ligi[p].kluby.length;
          if (r.spadekMin > n - 2) blad(`${x.nazwa}: ${nazwy[p - 1]} — minimum spadków ${r.spadekMin} przy ${n} drużynach`);
          if (r.awans > nD) blad(`${x.nazwa}: ${nazwy[p]} — awans ${r.awans} > liczebność ${nD}`);
          if (r.baraz && (r.baraz.do > nD || r.baraz.od < 1)) blad(`${x.nazwa}: ${nazwy[p]} — baraż z miejsc ${r.baraz.od}–${r.baraz.do} poza grupą (${nD})`);
        }
      }
      { // skrót do macierzy: awans bezpośredni (+ baraż) / minimum spadków
        const rG = p >= 6 ? regulaGranicy(st, p - 2) : null, rD = p >= 5 && p < nazwy.length ? regulaGranicy(st, p - 1) : null;
        const bz = (r: typeof rG) => r?.baraz ? `+B(${r.baraz.format === "dwumecz" ? "2m" : r.baraz.format === "turniej" ? "T" : "1m"}${r.baraz.vsWyzsza ? "↔wyż" : ""})` : "";
        const sk = p <= 4 ? ({ 1: "↓16–18", 2: "1–2↑ +B(3–6) / ↓16–18", 3: "1–2↑ +B(3–6) / B(13–14)↓ / ↓15–18", 4: "1↑ +B(2.) / ↓15–18+zal." } as Record<number, string>)[p]
          : `${p === 5 ? "1↑ +B(VI/85)" : rG ? `${rG.awans}↑${bz(rG)}` : "?"} / ${rD ? `↓≥${rD.spadekMin}${rD.baraz?.vsWyzsza ? "+B" : ""}` : p === nazwy.length ? "—" : "?"}`;
        const km = kompakt.get(woj) ?? new Map<string, Set<string>>(); kompakt.set(woj, km);
        (km.get(pr.szczebel) ?? km.set(pr.szczebel, new Set()).get(pr.szczebel)!).add(sk);
      }
      const kol = pr.szczebel; let w = wiersze.get(kol); if (!w) { w = { woj, szczebel: kol, warianty: new Map() }; wiersze.set(kol, w); }
      const opis = `${pr.awans.join(" ")} ${pr.spadek[0] ?? ""}`.replace(/\s+/g, " ").trim();
      const v = w.warianty.get(opis); if (v) v.sciezki++; else w.warianty.set(opis, { opis, sciezki: 1, zrodlo: pr.zrodla[0] ? `${pr.zrodla[0].dokument}${pr.zrodla[0].paragraf ? `, ${pr.zrodla[0].paragraf}` : ""}${pr.zrodla[0].url ? ` — ${pr.zrodla[0].url}` : ""}` : "—" });
    }
  }
}

// ——— 2) symulacja sezonów (wszystkie ścieżki) ———
function mulberry32(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const kolejnosc = (s: StanGry, ids: string[], se: number, rnd: () => number): string[] => {
  const r = [...ids];
  if (se % 3 === 0) return r.sort((a, b) => (s.kluby[b]?.renoma ?? 0) - (s.kluby[a]?.renoma ?? 0));
  if (se % 3 === 1) return r.sort((a, b) => (s.kluby[a]?.renoma ?? 0) - (s.kluby[b]?.renoma ?? 0));
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r;
};
interface Sym { sciezka: string; rozmiary: string[]; bledy: string[]; spadkiZalezne: number; baraze: number }
function symuluj(sc: Sciezka, ziarno: number): Sym {
  const wyn: Sym = { sciezka: sc.nazwa, rozmiary: [], bledy: [], spadkiZalezne: 0, baraze: 0 };
  const orygR = Math.random; const rnd = mulberry32(ziarno); Math.random = rnd;
  const log = console.log, warn = console.warn; console.log = () => {}; console.warn = () => {};
  try {
    const s = nowaGra("Tester przepisów", sc);
    rozpocznijKariere(s, s.ligi[s.ligi.length - 1].kluby[0]);
    const wojS = wojSciezki(sc.nazwa);
    const start = s.ligi.map((l) => l.kluby.length);
    wyn.rozmiary.push(start.join("/"));
    for (let se = 0; se < SEZONY; se++) {
      const porz = s.ligi.map((l) => kolejnosc(s, l.kluby, se, rnd));
      s.ligi.forEach((l, li) => { const rank = new Map(porz[li].map((id, k) => [id, k])); l.wyniki = l.terminarz.map((k) => k.map(([dom, gosc]) => (rank.get(dom)! < rank.get(gosc)! ? { dom, gosc, gd: 2, gg: 0 } : { dom, gosc, gd: 0, gg: 2 }))); });
      s.kolejka = Math.max(...s.ligi.map((l) => l.terminarz.length)); s.koniecSezonu = true; s.zwolniony = false;
      const przed = s.ligi.map((l) => tabelaLigi(s, l).map((x) => x.klubId));
      const reg = s.ligi.map((_, i) => (i >= 4 && i + 1 < s.ligi.length ? regulaGranicy(s, i) : null));
      const poziomPrzed = new Map(Object.values(s.kluby).map((k) => [k.id, k.poziom]));
      nowySezon(s);
      const tag = `sezon ${se + 1}`;
      if (process.env.DBGT) process.stderr.write(`FLOW ${tag} ` + s.ligi.map((l, i) => { const pz = przed[i]; const up = pz.filter((id) => (s.kluby[id]?.poziom ?? 99) < i + 1).length; const dn = pz.filter((id) => (s.kluby[id]?.poziom ?? 0) > i + 1 && !s.kluby[id]?.pozaPiramida).length; const out = pz.filter((id) => s.kluby[id]?.pozaPiramida).length; return `${i + 1}:${l.nazwa.slice(0, 22)} ↑${up} ↓${dn} x${out} (${pz.length}→${l.kluby.length})`; }).join('\n  ') + '\n');
      const po = s.ligi.map((l) => new Set(l.kluby));
      wyn.rozmiary.push(s.ligi.map((l) => l.kluby.length).join("/"));
      // liczebność stała (każda liga, każdy szczebel)
      s.ligi.forEach((l, i) => { if (l.kluby.length !== start[i]) wyn.bledy.push(`${tag}: ${l.nazwa} ${start[i]} → ${l.kluby.length} drużyn`); if (!l.kluby.length) wyn.bledy.push(`${tag}: pusta liga ${l.nazwa}`); });
      // duplikaty, poziom klubu, województwo
      const wsz = s.ligi.flatMap((l) => l.kluby); const dup = wsz.filter((x, i) => wsz.indexOf(x) !== i);
      if (dup.length) wyn.bledy.push(`${tag}: klub w dwóch ligach (${dup.slice(0, 3).map((x) => s.kluby[x]?.nazwa).join(", ")})`);
      s.ligi.forEach((l, i) => l.kluby.forEach((id) => { const k = s.kluby[id]; if (!k) wyn.bledy.push(`${tag}: brak klubu ${id}`); else if (k.poziom !== i + 1) wyn.bledy.push(`${tag}: ${k.nazwa} poziom ${k.poziom} w lidze ${i + 1}. poziomu`); }));
      for (const l of s.ligi) if (l.poziom >= 5) for (const id of l.kluby) { const wk = wojKlubu(s.kluby[id]); if (wojS && wk && wk !== wojS) wyn.bledy.push(`${tag}: ${s.kluby[id].nazwa} (woj. ${wk}) w ${l.nazwa}`); }
      // rezerwy: nigdy w lidze pierwszego zespołu ani wyżej
      for (const l of s.ligi) for (const id of l.kluby) { const k = s.kluby[id]; const p1 = k?.rezerwaDla ? s.kluby[k.rezerwaDla] : undefined; if (p1 && !p1.pozaPiramida && p1.poziom >= l.poziom && s.ligi.some((x) => x.kluby.includes(p1.id))) wyn.bledy.push(`${tag}: rezerwy ${k.nazwa} (${l.poziom}.) nie niżej niż pierwszy zespół (${p1.poziom}.)`); }
      // regulamin ZPN: bezpośrednie awanse i minimum spadków
      for (let i = 4; i + 1 < s.ligi.length; i++) {
        const r = reg[i]; if (!r) continue;
        const dolnaT = przed[i + 1].filter((id) => { const k = s.kluby[id]; return !(k?.rezerwaDla && ((i + 1) <= Math.min(poziomPrzed.get(k.rezerwaDla) ?? 99, s.kluby[k.rezerwaDla]?.poziom ?? 99))); });
        const bezp = dolnaT.slice(0, r.awans);
        const wszedzie = new Set(wsz);
        const nieAw = bezp.filter((id) => !po[i].has(id) && wszedzie.has(id) && !s.kluby[id]?.wycofany && !(s.kluby[id]?.rezerwaDla && po[i].has(s.kluby[id].rezerwaDla!)));
        if (nieAw.length) wyn.bledy.push(`${tag}: ${s.ligi[i + 1].nazwa} — miejsce premiowane awansem bez awansu: ${nieAw.map((id) => s.kluby[id]?.nazwa).join(", ")}`);
        const spadli = przed[i].filter((id) => !po[i].has(id) && !po[i - 1]?.has(id) && (wszedzie.has(id) || !s.kluby[id]?.wycofany)).length; // wycofany = nie spadkowicz, chyba że gra niżej
        if (spadli < r.spadekMin && r.baraz?.vsWyzsza !== "pierwszySpadkowy") wyn.bledy.push(`${tag}: ${s.ligi[i].nazwa} — spadło ${spadli} < minimum ${r.spadekMin} (odeszli: ${przed[i].filter((id) => !po[i].has(id)).map((id) => `${s.kluby[id]?.nazwa} → ${s.ligi.findIndex((l) => l.kluby.includes(id)) + 1}${s.kluby[id]?.wycofany ? " wycofany" : ""}${s.kluby[id]?.pozaPiramida ? " poza" : ""}`).join(", ")})`);
        const aw = przed[i + 1].filter((id) => po[i].has(id)).length;
        if (aw > r.awans + (r.baraz?.awansuje ?? 0)) wyn.spadkiZalezne++;
        if (r.baraz) wyn.baraze++;
      }
      // nikt (poza rezerwami i wycofanymi) nie spada z górnej połowy tabeli
      s.ligi.forEach((l, i) => {
        if (i + 1 >= s.ligi.length) return;
        przed[i].forEach((id, p0) => {
          const k = s.kluby[id];
          if (!k || k.rezerwaDla || k.wycofany || k.polaczonyZ || p0 + 1 > Math.floor(przed[i].length / 2)) return;
          if ((k.poziom ?? 0) > i + 1 && !k.pozaPiramida) wyn.bledy.push(`${tag}: ${l.nazwa} — spadek z górnej połowy: ${k.nazwa} z ${p0 + 1}. miejsca → poziom ${k.poziom}`);
          if ((k.poziom ?? 0) > i + 1 && process.env.DBGT) process.stderr.write(`DBG ${l.nazwa} lower=${s.ligi[i+1].nazwa}: ${przed[i].map((x, q) => `${q + 1}.${s.kluby[x]?.nazwa}→${s.kluby[x]?.poziom}${s.kluby[x]?.wycofany ? 'W' : ''}${s.kluby[x]?.pozaPiramida ? 'P' : ''}`).join(' | ')}\nLOWER ${przed[i+1].map((x, q) => `${q + 1}.${s.kluby[x]?.nazwa}→${s.kluby[x]?.poziom}`).join(' | ')}\nUPPER ${przed[i-1].map((x, q) => `${q + 1}.${s.kluby[x]?.nazwa}→${s.kluby[x]?.poziom}`).join(' | ')}\n`);
        });
      });
      // strefy tabeli muszą mieścić się w lidze
      s.ligi.forEach((l, i) => { const z = strefyTabeli(s, i + 1, l.kluby.length); if (z.awans + z.spadek > l.kluby.length) wyn.bledy.push(`${tag}: strefy ${l.nazwa} (awans ${z.awans} + spadek ${z.spadek}) > ${l.kluby.length}`); });
    }
  } catch (e) { wyn.bledy.push(`wyjątek silnika: ${(e as Error).stack?.slice(0, 300)}`); }
  finally { Math.random = orygR; console.log = log; console.warn = warn; }
  return wyn;
}
const symulacje: Sym[] = [];
if (!BEZ_SYM) {
  for (const [klucz, woj] of WOJ16) {
    if (TYLKO && !TYLKO.includes(klucz)) continue;
    const sc = SCIEZKI.filter((x) => wojSciezki(x.nazwa) === woj);
    const wyb = SCIEZEK >= sc.length ? sc : [...new Set(Array.from({ length: SCIEZEK }, (_, k) => Math.floor((k * sc.length) / SCIEZEK)))].map((k) => sc[k]);
    const t0 = Date.now();
    wyb.forEach((x, k) => { if (WZOR && !x.nazwa.includes(WZOR)) return; const w = symuluj(x, 2000 + k * 31 + klucz.length); symulacje.push(w); for (const b of w.bledy) blad(`${x.nazwa}: ${b}`); });
    process.stderr.write(`  ${woj}: ${wyb.length} ścieżek × ${SEZONY} sezonów — ${((Date.now() - t0) / 1000).toFixed(1)} s, błędów ${wyb.reduce((a, x) => a + (symulacje.find((y) => y.sciezka === x.nazwa)?.bledy.length ?? 0), 0)}\n`);
  }
}

// ——— raport ———
const md: string[] = ["# Przepisy rozgrywek 2026/27 — 16 województw × szczeble", "", `Wygenerowano: ${new Date().toISOString()} · lig opisanych: ${ligOpisanych} · ścieżek w symulacji: ${symulacje.length} × ${SEZONY} sezonów · błędów: ${bledy.length}`, ""];
md.push("## Macierz skrócona (awans bezpośredni ↑, +B baraż: 1m mecz, 2m dwumecz, T turniej, ↔wyż z drużyną ligi wyższej; ↓≥N minimum spadków + spadki zależne)", "",
  `| województwo | ${SZ_KOL.join(" | ")} |`, `|---|${SZ_KOL.map(() => "---").join("|")}|`);
for (const [woj, km] of kompakt) md.push(`| ${woj} | ${SZ_KOL.map((sz) => [...(km.get(sz) ?? [])].join("<br>") || "—").join(" | ")} |`);
md.push("");
for (const [woj, wiersze] of macierz) {
  md.push(`## ${woj}`, "", "| szczebel | zasady (awans · spadek) | ścieżek | źródło |", "|---|---|---|---|");
  for (const sz of SZ_KOL) { const w = wiersze.get(sz); if (!w) continue; for (const v of w.warianty.values()) md.push(`| ${sz} | ${v.opis.replace(/\|/g, "/")} | ${v.sciezki} | ${v.zrodlo.replace(/\|/g, "/")} |`); }
  md.push("");
}
if (bledy.length) md.push("## Błędy", "", ...bledy.map((b) => `- ${b}`));
fs.writeFileSync(path.join(WYJ, "przepisy.md"), md.join("\n"));
fs.writeFileSync(path.join(WYJ, "wynik.json"), JSON.stringify({ ligOpisanych, bledy, symulacje }, null, 1));

console.log(`Przepisy: ${ligOpisanych} lig (16 województw, wszystkie ścieżki).`);
console.log("województwo           " + SZ_KOL.map((x) => x.padEnd(4)).join(" "));
for (const [woj, wiersze] of macierz) console.log(woj.padEnd(22) + SZ_KOL.map((x) => String(wiersze.get(x)?.warianty.size ?? "-").padEnd(4)).join(" "));
console.log("(liczba wariantów zasad na szczeblu — różne podokręgi/grupy)");
if (!BEZ_SYM) {
  const zal = symulacje.reduce((a, x) => a + x.spadkiZalezne, 0), bar = symulacje.reduce((a, x) => a + x.baraze, 0);
  console.log(`Symulacja: ${symulacje.length} ścieżek × ${SEZONY} sezonów; granic z barażami ZPN: ${bar}; sezonów ze spadkami zależnymi (dodatkowe awanse): ${zal}`);
}
console.log(bledy.length ? `\n✗ BŁĘDY (${bledy.length}):\n${bledy.slice(0, 40).map((b) => "  - " + b).join("\n")}` : "\n✓ 0 niezgodności");
console.log(`Raport: ${path.join(WYJ, "przepisy.md")}`);
process.exitCode = bledy.length ? 1 : 0;
