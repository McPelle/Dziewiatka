// SONDA SZTABU KLUBÓW AI (sesja 5, [sztab]): czy sztaby rywali nie dryfują przez N sezonów świata.
//   npx tsx scripts/audyt-szkolenia/sondaSztabuAI.ts [--sezony 10] [--ziarno 2026] [--poziom 8] [--json plik]
// Gracz prowadzi klub niższej ligi (domyślnie szczebel 8 — bez sztabu etatowego), więc nie wpływa na szczeble 1–7;
// jego klub i tak jest wyłączony ze standardu (rownowaga/standardSztabu). Pomiar po każdym przełomie sezonu (stan, z którym
// kluby wchodzą w nowy sezon) oraz na starcie świata (s0).
// Per szczebel 1–9 i sezon: średni poziom każdej roli (= standardSztabu — od niego liczone są efekty WSZYSTKICH klubów),
// odsetek wakatów ról z roleDlaPoziomu (wszystkie / wymagane licencją), odsetek klubów spełniających wymogiLicencyjne,
// średnia pensja etatu i sztabu klubu, rotacja (odsetek etatów z nową osobą), średni wiek, etaty ponad sufit szczebla.
// Kontrole (✓/✗):
//  K1 dryf standardu: szczeble 1–3 — jakość szczebla (średnia standardów ról z roleDlaPoziomu) |Δ| ≤ 0,3★ od startu w każdym
//     pomiarze (MODEL GRY P1: 5★ na sufitie wychodzi z piramidy 12%/sezon); szczebel 4 — każda rola |Δ| ≤ 0,5 (role 1–3 informacyjnie).
//  K2 wymogi licencyjne spełnione przez ≥ 98% klubów AI w każdym sezonie (bez pozaPiramida/pozaLiga/wycofany/rezerw).
//  K3 wakaty ról WYMAGANYCH licencją: 0 w każdym sezonie.
//  K4 pensje bez inflacji: (a) średnia pensja etatu na szczeblach 1–5 w s_N ≤ +15% względem s0 — gra nie ma inflacji płac
//     (PENSJA_BAZA stała), więc wzrost to wyłącznie dryf jakości i pensje „zabrane” z wyższej ligi; 15% ≈ +0,2–0,3 poziomu
//     na średniej (stawki ×2,2–2,4 na poziom), więcej = systematyczny dryf. Szczeble 6–7 mają po ~10–15 etatów (jeden 3★
//     przesuwa średnią o 30%) — tam tylko (b): średni stosunek pensja / pensjaSztabu(poziom, szczebel) ≤ 1,10 w każdym
//     sezonie i szczeblu (płaci się po stawce swojej ligi, nie poprzedniej).
//  K5 brak specjalistów ponad sufit szczebla NA STAŁE (sufitKlubu: 1–2 → 5★, 3–4 → 4★, 5–6 → 3★, 7+ → 2★): rozwój AI może
//     wynieść specjalistę ponad sufit, a wtedy co sezon 35% szans na podkupienie. Kontrola: przeżywalność „ponad sufit”
//     (ta sama osoba, ten sam klub, wciąż ponad sufit w następnym pomiarze) ≤ 70% (oczekiwane ≈ 65% minus rotacja umów
//     i emerytury) i ≤ 15% etatów ponad sufit w ostatnim sezonie (szczeble 1–7) — bez tego „na stałe” = mechanizm nie działa.
//  K7 pensje sztabu klubu (s_N wobec s0) rosną najwyżej tyle, co średnia kasa klubów AI szczebla + 10 p.p. (szczeble 1–5).
//  K6 (informacyjnie) wakaty ról niewymaganych z roleDlaPoziomu (szczeble 1–5): ≤ 10% — kluby AI nie pustoszeją.
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, przejmijKlub, rozpocznijKariere, wolneKlubyDlaZwolnionego } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { pensjaSztabu, roleDlaPoziomu, wymogiLicencyjne } from "../../src/engine/sztab";
import { sufitKlubu } from "../../src/engine/generatorSztabu/rozwojSztabu";
import { standardSztabu } from "../../src/engine/rownowaga";
import type { Klub, RolaSztabu, StanGry } from "../../src/engine/types";
import fs from "node:fs";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const SEZONY = Number(arg("--sezony", "10")), ZIARNO = Number(arg("--ziarno", "2026")), POZIOM = Number(arg("--poziom", "8"));
const JSON_PLIK = arg("--json", "");
console.warn = () => {}; const log = console.log; console.log = () => {};
const wyn: boolean[] = [];
const ok = (k: string, w: boolean, opis: string) => { wyn.push(w); log(`${w ? "✓" : "✗"} ${k}: ${opis}`); };

ustawZiarno(ZIARNO);
const s: StanGry = nowaGra("Sonda sztabu AI", SCIEZKI.find((x) => x.id === "krakow-i")!);
{ const liga = s.ligi[Math.min(s.ligi.length, POZIOM) - 1]; rozpocznijKariere(s, [...liga.kluby].sort()[ZIARNO % liga.kluby.length]); }

const ROLE: RolaSztabu[] = ["asystent", "bramkarzy", "fizjo", "kondycja", "analityk", "skaut"];
const SZCZEBLE = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const aktywnyAI = (k: Klub) => k.id !== s.mojKlub && !k.rezerwaDla && !k.pozaLiga && !k.pozaPiramida && !k.wycofany;

type Wiersz = {
  sezon: number; szczebel: number; kluby: number;
  standard: Record<string, number>;   // standardSztabu wg roli
  wakatyRol: number;                  // % ról z roleDlaPoziomu nieobsadzonych
  wakatyWym: number;                  // % ról wymaganych licencją nieobsadzonych
  wakatyNiewym: number;               // % ról z roleDlaPoziomu spoza wymogów nieobsadzonych
  licencja: number;                   // % klubów spełniających wymogi
  pensjaEtatu: number; pensjaSztabu: number; pensjaRoli: Record<string, number>;
  rotacja: number;                    // % etatów z inną osobą niż przed przełomem
  wiek: number; ponadSufit: number;   // % etatów powyżej sufitu szczebla
  pozaRolami: number;                 // etaty w rolach spoza roleDlaPoziomu (średnio na klub)
  wskPensji: number;                  // średnia pensja / stawka pensjaSztabu(poziom, szczebel) — 1 = płaci się po stawce ligi
  etaty: number;
  nadplata: number;                   // % etatów z pensją > 105% stawki (poziom, szczebel) — np. pensja zabrana z wyższej ligi
  kasa: number;                       // średnia kasa klubu AI (budżet — tylko odczyt, K7)
};
const wiersze: Wiersz[] = [];
let poprzednie = new Map<string, string>(); // klub|rola → id osoby
const ponadSeria = new Map<string, number>(); // klub|rola|id → ile kolejnych pomiarów ponad sufit
let maxSeria = 0, przezN = 0, przezT = 0; let ponadPoprz = new Set<string>(); const przykladySeria: string[] = [];
const bladLic: string[] = [];

function pomiar(sezonNr: number): void {
  const teraz = new Map<string, string>();
  for (const p of SZCZEBLE) {
    const kluby = Object.values(s.kluby).filter((k) => k.poziom === p && aktywnyAI(k));
    const role = roleDlaPoziomu(p), wym = wymogiLicencyjne(p), wymR = new Set(wym.map((w) => w.rola));
    let wRol = 0, nRol = 0, wW = 0, nW = 0, wN = 0, nN = 0, lic = 0, pens = 0, nEt = 0, rot = 0, nRot = 0, wiek = 0, nWiek = 0, ponad = 0, poza = 0, nadpl = 0, wsk = 0;
    const pensR: Record<string, [number, number]> = {};
    for (const k of kluby) {
      const sz = k.sztab ?? {};
      for (const r of role) { nRol++; if (!sz[r]) wRol++; if (wymR.has(r)) { nW++; if (!sz[r]) wW++; } else { nN++; if (!sz[r]) wN++; } }
      const spelnia = wym.every((w) => (sz[w.rola]?.poziom ?? 0) >= w.minPoziom);
      if (spelnia) lic++; else if (bladLic.length < 12) bladLic.push(`s${s.sezon} ${k.nazwa} (szcz. ${p}): ${wym.filter((w) => (sz[w.rola]?.poziom ?? 0) < w.minPoziom).map((w) => `${w.rola} ${sz[w.rola]?.poziom ?? 0}<${w.minPoziom}`).join(", ")}`);
      let sumaKlub = 0;
      for (const r of Object.keys(sz) as RolaSztabu[]) {
        const o = sz[r]; if (!o) continue;
        nEt++; pens += o.pensja; sumaKlub += o.pensja; (pensR[r] ??= [0, 0]); pensR[r][0] += o.pensja; pensR[r][1]++;
        if (o.wiek != null) { wiek += o.wiek; nWiek++; }
        if (!role.includes(r)) poza++;
        if (o.pensja > pensjaSztabu(o.poziom, p) * 1.05) nadpl++;
        wsk += o.pensja / pensjaSztabu(o.poziom, p);
        const klucz = `${k.id}|${r}`, id = o.id ?? `${o.imie}${o.nazwisko}`; teraz.set(klucz, id);
        if (poprzednie.size) { nRot++; if (poprzednie.get(klucz) !== id) rot++; }
        if (o.poziom > sufitKlubu(p)) {
          ponad++;
          const kl = `${klucz}|${id}`, n = (ponadSeria.get(kl) ?? 0) + 1; ponadSeria.set(kl, n);
          if (n > maxSeria) { maxSeria = n; }
          if (n >= 5 && przykladySeria.length < 8) przykladySeria.push(`s${s.sezon} ${k.nazwa} (szcz. ${p}) ${r} ${o.poziom}★ > sufit ${sufitKlubu(p)} od ${n} pomiarów`);
        }
      }
      void sumaKlub;
    }
    const pct = (a: number, b: number) => (b ? (100 * a) / b : 0);
    wiersze.push({
      sezon: sezonNr, szczebel: p, kluby: kluby.length,
      standard: Object.fromEntries(ROLE.map((r) => [r, standardSztabu(s, p, r)])),
      wakatyRol: pct(wRol, nRol), wakatyWym: pct(wW, nW), wakatyNiewym: pct(wN, nN), licencja: pct(lic, kluby.length),
      pensjaEtatu: nEt ? pens / nEt : 0, pensjaSztabu: kluby.length ? pens / kluby.length : 0,
      pensjaRoli: Object.fromEntries(Object.entries(pensR).map(([r, [a, n]]) => [r, a / n])),
      kasa: kluby.length ? kluby.reduce((a, k) => a + k.kasa, 0) / kluby.length : 0, rotacja: pct(rot, nRot), wiek: nWiek ? wiek / nWiek : 0, ponadSufit: pct(ponad, nEt), pozaRolami: kluby.length ? poza / kluby.length : 0, nadplata: pct(nadpl, nEt), wskPensji: nEt ? wsk / nEt : 0, etaty: nEt,
    });
  }
  // seria ponad sufit: kto zszedł poniżej (albo odszedł), traci serię; przeżywalność = ilu z poprzedniego pomiaru wciąż ponad sufit
  for (const kl of [...ponadSeria.keys()]) {
    const [kid, r, id] = kl.split("|"); const zostal = teraz.get(`${kid}|${r}`) === id && (s.kluby[kid]?.sztab?.[r as RolaSztabu]?.poziom ?? 0) > sufitKlubu(s.kluby[kid]?.poziom ?? 9);
    if (ponadPoprz.has(kl)) { przezN++; if (zostal) przezT++; }
    if (!zostal) ponadSeria.delete(kl);
  }
  ponadPoprz = new Set(ponadSeria.keys());
  poprzednie = teraz;
}

const t0 = performance.now(); // Date.now bywa zamrożone przez ustawZiarno
pomiar(0);
for (let sez = 1; sez <= SEZONY; sez++) {
  if (s.zwolniony || !s.ligi[s.kluby[s.mojKlub].poziom - 1]?.kluby.includes(s.mojKlub)) { const w = wolneKlubyDlaZwolnionego(s); if (w.length) przejmijKlub(s, w[0]); }
  let d = 0;
  while (!s.koniecSezonu && d < 520) { dalejDzien(s); d++; if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (!w.length) break; przejmijKlub(s, w[0]); } }
  nowySezon(s);
  pomiar(sez);
  log(`  … sezon ${sez}/${SEZONY} (${s.sezon}, dni ${d}, kolejka ${s.kolejka}) — ${Math.round((performance.now() - t0) / 1000)} s`);
}

// ——— tabele ———
const f1 = (x: number) => x.toFixed(2), f0 = (x: number) => Math.round(x).toString();
const SKR: Record<RolaSztabu, string> = { asystent: "as", bramkarzy: "br", fizjo: "fz", kondycja: "kd", analityk: "an", skaut: "sk" };
log("\nStandard sztabu (średni poziom roli z roleDlaPoziomu) — sezon × szczebel:");
log("szcz | " + Array.from({ length: SEZONY + 1 }, (_, i) => `s${i}`.padStart(20)).join(" "));
for (const p of SZCZEBLE) {
  const role = roleDlaPoziomu(p); if (!role.length) continue;
  for (const r of role) log(`${p} ${SKR[r]} | ` + wiersze.filter((w) => w.szczebel === p).map((w) => f1(w.standard[r]).padStart(20)).join(" "));
}
log("\nszcz | sezon | kluby | wakaty ról % | wakaty wym. % | licencja % | pensja etatu | pensja sztabu | rotacja % | wiek | ponad sufit % | poza rolami/klub | nadpłata % | pensja/stawka");
for (const w of wiersze) log(`${w.szczebel} | s${w.sezon} | ${w.kluby} | ${f1(w.wakatyRol)} | ${f1(w.wakatyWym)} | ${f1(w.licencja)} | ${f0(w.pensjaEtatu)} | ${f0(w.pensjaSztabu)} | ${f1(w.rotacja)} | ${f1(w.wiek)} | ${f1(w.ponadSufit)} | ${f1(w.pozaRolami)} | ${f1(w.nadplata)} | ${f1(w.wskPensji)}`);

// ——— kontrole ———
const W = (sez: number, p: number) => wiersze.find((w) => w.sezon === sez && w.szczebel === p)!;
{
  // Szczeble 1–3 (MODEL GRY P1, decyzja koordynatora): jakość szczebla = średnia standardów ról z roleDlaPoziomu, |Δ| ≤ 0,3★
  // względem startu w KAŻDYM pomiarze. Pojedyncza rola (16–18 etatów, ~70% osób wymienia się w 10 lat) ma szum ±0,3–0,4,
  // więc dla ról zostaje luźniejsze ±0,5 (informacyjnie). Szczebel 4: jak wcześniej — każda rola ±0,5.
  const zle: string[] = []; const opis: string[] = [], opisR: string[] = [];
  const srednia = (w: Wiersz) => { const r = roleDlaPoziomu(w.szczebel); return r.reduce((a, x) => a + w.standard[x], 0) / r.length; };
  for (const p of [1, 2, 3]) {
    const s0 = srednia(W(0, p)), d = srednia(W(SEZONY, p)) - s0;
    const maxD = Math.max(...wiersze.filter((w) => w.szczebel === p).map((w) => Math.abs(srednia(w) - s0)));
    opis.push(`${p}: ${s0.toFixed(2)}→${srednia(W(SEZONY, p)).toFixed(2)} (${d >= 0 ? "+" : ""}${d.toFixed(2)}, maks. |Δ| ${maxD.toFixed(2)})`);
    if (maxD > 0.3) zle.push(`szczebel ${p} średnio ${d >= 0 ? "+" : ""}${d.toFixed(2)} (maks. |Δ| ${maxD.toFixed(2)})`);
  }
  for (const p of [1, 2, 3, 4]) for (const r of roleDlaPoziomu(p)) {
    const d = W(SEZONY, p).standard[r] - W(0, p).standard[r];
    const maxD = Math.max(...wiersze.filter((w) => w.szczebel === p).map((w) => Math.abs(w.standard[r] - W(0, p).standard[r])));
    opisR.push(`${p}${SKR[r]} ${d >= 0 ? "+" : ""}${d.toFixed(2)}`);
    if (p === 4 && (Math.abs(d) > 0.5 || maxD > 0.5)) zle.push(`${p}/${r} ${W(0, p).standard[r].toFixed(2)}→${W(SEZONY, p).standard[r].toFixed(2)} (maks. |Δ| ${maxD.toFixed(2)})`);
  }
  ok("K1 dryf: jakość szczebli 1–3 ≤ ±0,3★, role szczebla 4 ≤ ±0,5", !zle.length, (zle.length ? zle.join("; ") + " | " : "") + opis.join(", ") + `; role: ${opisR.join(", ")}`);
}
{
  const min = Math.min(...wiersze.filter((w) => w.kluby && wymogiLicencyjne(w.szczebel).length).map((w) => w.licencja));
  ok("K2 wymogi licencyjne ≥ 98% klubów AI", min >= 98, `minimum ${min.toFixed(1)}%${bladLic.length ? `; przykłady: ${bladLic.slice(0, 5).join("; ")}` : ""}`);
}
{
  const zle = wiersze.filter((w) => w.wakatyWym > 0);
  ok("K3 wakaty ról wymaganych = 0", !zle.length, zle.length ? zle.slice(0, 6).map((w) => `s${w.sezon}/szcz.${w.szczebel} ${w.wakatyWym.toFixed(1)}%`).join(", ") : "0 w każdym sezonie");
}
{
  const zle: string[] = []; const opis: string[] = [];
  for (const p of [1, 2, 3, 4, 5]) {
    const a = W(0, p).pensjaEtatu, b = W(SEZONY, p).pensjaEtatu; if (!a) continue;
    const z = (100 * (b - a)) / a; opis.push(`${p}: ${z >= 0 ? "+" : ""}${z.toFixed(1)}%`);
    if (z > 15) zle.push(`szcz. ${p} ${Math.round(a)}→${Math.round(b)} zł (+${z.toFixed(1)}%)`);
  }
  const maxWsk = Math.max(...wiersze.filter((w) => w.etaty).map((w) => w.wskPensji));
  if (maxWsk > 1.1) zle.push(`pensja/stawka szczebla maks. ${maxWsk.toFixed(2)}`);
  ok("K4 pensje bez inflacji (etat szczebli 1–5 ≤ +15%, pensja/stawka ≤ 1,10 wszędzie)", !zle.length, (zle.length ? zle.join("; ") : opis.join(", ")) + `; pensja/stawka maks. ${maxWsk.toFixed(2)}`);
}
{
  const ost = Math.max(...wiersze.filter((w) => w.sezon === SEZONY && w.szczebel <= 7).map((w) => w.ponadSufit));
  const przez = przezN ? przezT / przezN : 0;
  ok("K5 brak specjalistów ponad sufit na stałe", ost <= 15 && przez <= 0.7, `przeżywalność ponad sufit z sezonu na sezon ${(100 * przez).toFixed(0)}% (${przezT}/${przezN}; podkupienie 35% → oczekiwane ≤ 65%), ostatni sezon maks. ${ost.toFixed(1)}% etatów, najdłuższa seria ${maxSeria} pomiarów${przykladySeria.length ? `; ${przykladySeria.slice(0, 4).join("; ")}` : ""}`);
}
{
  const zle = wiersze.filter((w) => w.szczebel <= 5 && w.wakatyNiewym > 10);
  ok("K6 wakaty ról niewymaganych (szczeble 1–5) ≤ 10%", !zle.length, zle.length ? zle.slice(0, 8).map((w) => `s${w.sezon}/szcz.${w.szczebel} ${w.wakatyNiewym.toFixed(1)}%`).join(", ") : "w normie");
}
{
  // K7 (P1): pensje sztabu klubu rosną najwyżej tyle, co pieniądze klubów (średnia kasa AI szczebla) + 10 p.p. (szum), szczeble 1–5
  const zle: string[] = [], opis: string[] = [];
  for (const p of [1, 2, 3, 4, 5]) {
    const a = W(0, p), b = W(SEZONY, p); if (!a.pensjaSztabu || !a.kasa) continue;
    const dp = (100 * (b.pensjaSztabu - a.pensjaSztabu)) / a.pensjaSztabu, dk = (100 * (b.kasa - a.kasa)) / Math.abs(a.kasa);
    opis.push(`${p}: sztab ${dp >= 0 ? "+" : ""}${dp.toFixed(1)}% / kasa ${dk >= 0 ? "+" : ""}${dk.toFixed(1)}%`);
    if (dp > Math.max(0, dk) + 10) zle.push(`szcz. ${p} sztab +${dp.toFixed(1)}% > kasa ${dk.toFixed(1)}% + 10`);
  }
  ok("K7 pensje sztabu rosną najwyżej jak kasa klubów (+10 p.p.)", !zle.length, (zle.length ? zle.join("; ") + " | " : "") + opis.join(", "));
}
log(wyn.every(Boolean) ? "OK — sonda sztabu AI" : `BŁĘDY: ${wyn.filter((x) => !x).length}`);
log(`czas: ${Math.round((performance.now() - t0) / 1000)} s`);
if (JSON_PLIK) fs.writeFileSync(JSON_PLIK, JSON.stringify({ ziarno: ZIARNO, sezony: SEZONY, wiersze }, null, 1));
