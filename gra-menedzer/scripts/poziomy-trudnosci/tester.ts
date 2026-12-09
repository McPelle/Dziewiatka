// Tester poziomów trudności (#1159): kariery botem (scripts/testy-gry: startKariery + Bot) na każdym poziomie, kilka ziaren,
// szczeble: Ekstraklasa, III liga, najniższa klasa. Mierzy: punkty na mecz, miejsce, kasę, zaufanie zarządu i kibiców,
// zwolnienia, awanse; sprawdza NaN, monotoniczność (trudniej ⇒ średnio gorzej) i to, że Łatwy jest grywalny, a Legendarny
// wykonalny. Długie — uruchamiać z nice:
//   nice -n 15 env NODE_OPTIONS=--max-old-space-size=3500 npx tsx scripts/poziomy-trudnosci/tester.ts [--sezony 1] [--ziarna 11,22] [--szczeble 1,4,9] [--poziomy latwy,legendarny]
//   --probka  — 1 ziarno, 1 szczebel (III liga), 2 skrajne poziomy, 40 dni (sprawdzenie, że działa)
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { performance } from "node:perf_hooks";
import { SCIEZKI } from "../../src/data/sciezki";
import { dalejDzien } from "../../src/engine/dzien";
import { nowySezon } from "../../src/engine/sezon";
import { startKariery } from "../testy-gry/kariera";
import { Bot } from "../testy-gry/bot";
import type { Scenariusz } from "../testy-gry/scenariusze";
import { POZIOMY, nazwaPoziomu, type PoziomTrudnosci } from "../../src/engine/trudnosc/poziomy";
import { stanTrudnosci, ustawPoziomStart, obnizPoziom } from "../../src/engine/trudnosc/stan";
import { zapisZTekstu } from "../../src/ui/zapis";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const probka = process.argv.includes("--probka");
const sezony = Number(arg("sezony", "1"));
const ziarna = arg("ziarna", probka ? "11" : "11,22,33").split(",").map(Number);
const sciezka = SCIEZKI.find((x) => x.ligi.length >= 9) ?? SCIEZKI[0];
const najn = sciezka.ligi.length;
const szczeble = arg("szczeble", probka ? "4" : `1,4,${najn}`).split(",").map(Number);
const poziomy = (arg("poziomy", probka ? "latwy,legendarny" : POZIOMY.join(",")).split(",")) as PoziomTrudnosci[];
const maxDni = probka ? 40 : 1e9;

interface Wynik { poziom: PoziomTrudnosci; ziarno: number; szczebel: number; mecze: number; pkt: number; kasaStart: number; kasa: number; zarzad: number[]; kibice: number[]; zwolniony: number; awans: number; miejsca: number[]; nan: string[]; wiad: Record<string, number> }

function sprawdzNaN(s: StanGry): string[] {
  const out: string[] = []; const k = s.kluby[s.mojKlub];
  for (const [n, v] of [["zarzad", s.zarzad], ["zaufanieKibicow", s.zaufanieKibicow ?? 0], ["kasa", k?.kasa ?? 0]] as [string, number][]) if (!Number.isFinite(v)) out.push(n);
  for (const id of k?.zawodnicy ?? []) { const z = s.zawodnicy[id]; if (z && (!Number.isFinite(z.kondycja) || !Number.isFinite(z.morale))) { out.push(`zawodnik ${id}`); break; } }
  return out;
}

function kariera(p: PoziomTrudnosci, ziarno: number, szczebel: number): Wynik {
  const sc: Scenariusz = { nr: 0, ziarno, woj: sciezka.nazwa.split(" — ")[0], sciezkaId: sciezka.id, poziom: szczebel, typ: "istniejacy", tryb: "kariera", klubIdx: ziarno % 7 };
  let s = startKariery(sc);
  ustawPoziomStart(s, p, { jedenZapis: p === "legendarny" });
  ustawZiarno(ziarno * 7 + 1); // ten sam przebieg losowości po starcie na każdym poziomie
  const bot = new Bot(ziarno);
  const w: Wynik = { poziom: p, ziarno, szczebel, mecze: 0, pkt: 0, kasaStart: s.kluby[s.mojKlub].kasa, kasa: 0, zarzad: [], kibice: [], zwolniony: 0, awans: 0, miejsca: [], nan: [], wiad: {} };
  const konsola = console.warn; console.warn = () => {};
  let dni = 0;
  try {
    for (let se = 0; se < sezony; se++) {
      let d = 0;
      while (!s.koniecSezonu && d < 520 && dni < maxDni) {
        bot.dzien(s);
        try { dalejDzien(s); } catch (e) { w.nan.push(`wyjątek: ${(e as Error).message}`.slice(0, 120)); s.dzien = Math.min(6, (s.dzien ?? 0) + 1); }
        d++; dni++;
        if (d % 7 === 0) { w.zarzad.push(s.zarzad); w.kibice.push(s.zaufanieKibicow ?? 60); for (const x of sprawdzNaN(s)) if (!w.nan.includes(x)) w.nan.push(x); }
        if (s.zwolniony) { w.zwolniony = 1; break; }
      }
      if (s.zwolniony || dni >= maxDni) break;
      bot.koniecSezonu(s);
      nowySezon(s);
      const h = s.historia?.[s.historia.length - 1];
      if (h) { w.miejsca.push(h.miejsce); if (/awans|mistrz/i.test(String(h.wynik)) && !w.awans) w.awans = se + 1; }
      if (s.zwolniony) { w.zwolniony = 1; break; }
      s = zapisZTekstu(JSON.stringify(s)); // zapis i wczytanie (migracja)
    }
  } finally { console.warn = konsola; }
  for (const m of s.archiwumMeczow ?? []) { w.mecze++; w.pkt += m.my > m.oni ? 3 : m.my === m.oni ? 1 : 0; }
  w.kasa = s.kluby[s.mojKlub]?.kasa ?? 0;
  for (const x of s.wiadomosci ?? []) { const m = /^(📰|📻|💬|🧣|📞|🤵|💼|🏛|🚜|🧑‍💼|🎚)/u.exec(x.tekst); if (m) w.wiad[m[1]] = (w.wiad[m[1]] ?? 0) + 1; }
  // obniżenie poziomu i migracja „normalny”
  const st = stanTrudnosci(s);
  if (p !== "latwy") { const b = obnizPoziom(s, "latwy"); if (b) w.nan.push(`obniżenie: ${b}`); if (obnizPoziom(s, "legendarny") == null) w.nan.push("podwyższenie przeszło"); }
  if (st.start !== p) w.nan.push("start poziomu nie zapisany");
  const stary = JSON.parse(JSON.stringify(s)); stary.trudnosc = "normalny"; delete stary.trudnoscKariery;
  const m = zapisZTekstu(JSON.stringify(stary)); if (m.trudnosc !== "sredni") w.nan.push(`migracja „normalny” → ${m.trudnosc}`);
  return w;
}

const sr = (t: number[]) => (t.length ? t.reduce((a, b) => a + b, 0) / t.length : 0);
const wyniki: Wynik[] = [];
const t0 = performance.now();
for (const sz of szczeble) for (const z of ziarna) for (const p of poziomy) {
  const t = performance.now();
  const w = kariera(p, z, sz); wyniki.push(w);
  console.log(`${String(sz).padStart(2)}. szczebel · ziarno ${z} · ${nazwaPoziomu(p).padEnd(13)} pkt/m ${(w.pkt / Math.max(1, w.mecze)).toFixed(2)} · mecze ${w.mecze} · kasa ${Math.round(w.kasaStart / 1000)}→${Math.round(w.kasa / 1000)} tys. · zarząd śr ${sr(w.zarzad).toFixed(0)} · kibice ${sr(w.kibice).toFixed(0)} · ${w.zwolniony ? "ZWOLNIONY" : "pracuje"}${w.awans ? ` · awans w ${w.awans}. sez.` : ""} · miejsca ${w.miejsca.join(",") || "-"} · wiad ${JSON.stringify(w.wiad)}${w.nan.length ? ` · BŁĘDY: ${w.nan.join("; ")}` : ""} (${Math.round((performance.now() - t) / 1000)} s)`);
}
console.log("\n=== Średnie wg poziomu ===");
const wg = (p: PoziomTrudnosci) => wyniki.filter((w) => w.poziom === p);
const tab = poziomy.map((p) => { const g = wg(p); return { p, pkt: sr(g.map((w) => w.pkt / Math.max(1, w.mecze))), kasaProc: sr(g.map((w) => w.kasa / Math.max(1, Math.abs(w.kasaStart) || 1))), kasaStart: sr(g.map((w) => w.kasaStart)), zarzad: sr(g.flatMap((w) => w.zarzad)), kibice: sr(g.flatMap((w) => w.kibice)), zwol: sr(g.map((w) => w.zwolniony)), awans: g.filter((w) => w.awans).length / Math.max(1, g.length) }; });
for (const r of tab) console.log(`${nazwaPoziomu(r.p).padEnd(13)} pkt/mecz ${r.pkt.toFixed(2)} · kasa start ${Math.round(r.kasaStart / 1000)} tys. · zarząd ${r.zarzad.toFixed(1)} · kibice ${r.kibice.toFixed(1)} · zwolnienia ${(r.zwol * 100).toFixed(0)}% · awanse ${(r.awans * 100).toFixed(0)}%`);
const bledy: string[] = [];
for (const w of wyniki) if (w.nan.length) bledy.push(`${w.poziom}/${w.ziarno}/${w.szczebel}: ${w.nan.join("; ")}`);
for (let i = 1; i < tab.length; i++) {
  const a = tab[i - 1], b = tab[i];
  if (b.kasaStart > a.kasaStart + 1) bledy.push(`budżet startowy nie maleje: ${a.p} → ${b.p}`);
  if (b.zarzad > a.zarzad + 2) bledy.push(`[ostrzeżenie] zaufanie zarządu wyższe na trudniejszym: ${a.p} ${a.zarzad.toFixed(1)} → ${b.p} ${b.zarzad.toFixed(1)}`);
  if (b.pkt > a.pkt + 0.15) bledy.push(`[ostrzeżenie] pkt/mecz wyraźnie wyższe na trudniejszym: ${a.p} → ${b.p}`);
}
const lat = tab.find((x) => x.p === "latwy"); if (lat && lat.zwol > 0.34 && !probka) bledy.push("Łatwy: zbyt częste zwolnienia (niegrywalny)");
const leg = tab.find((x) => x.p === "legendarny"); if (leg && leg.zwol >= 1 && !probka && ziarna.length > 1) bledy.push("[ostrzeżenie] Legendarny: zwolnienie w każdej karierze (sprawdź wykonalność)");
console.log(`\nCzas: ${Math.round((performance.now() - t0) / 1000)} s · kariery ${wyniki.length}`);
console.log(bledy.length ? `Uwagi:\n- ${bledy.join("\n- ")}` : "OK: brak błędów, monotoniczność zachowana.");
process.exit(bledy.some((b) => !b.startsWith("[ostrzeżenie]")) ? 1 : 0);
