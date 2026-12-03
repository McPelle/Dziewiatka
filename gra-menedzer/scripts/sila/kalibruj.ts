// KALIBRATOR SIŁY KLUBÓW — z prawdziwych tabel (scripts/sila/pobierz.py → dane/tabele.json) liczy siłę każdej drużyny
// (ranking: punkty na mecz + bilans bramek, wygasanie starszych sezonów, szczeble powiązane awansami/spadkami),
// dopasowuje drużyny do klubów gry (wszystkie ścieżki), mierzy krzywą silnika meczu (ΔOVR → pkt/mecz), zapisuje
// src/data/silaKlubow.ts i porównuje końcowe tabele symulacji z prawdziwymi (przed / po).
//
//   npx tsx scripts/sila/kalibruj.ts                    # model + dopasowanie + zapis + szybka ocena (krzywa z poprzedniego zapisu)
//   npx tsx scripts/sila/kalibruj.ts --mapa             # dodatkowo zmierz na nowo krzywą silnika (ΔOVR → pkt/mecz)
//   npx tsx scripts/sila/kalibruj.ts --ocena-pelna      # ocena na WSZYSTKICH ścieżkach (kilka minut)
//   npx tsx scripts/sila/kalibruj.ts --tylko-ocena      # bez zapisu danych gry
//   opcje: --ziarno N, --sezony-oceny N (powtórzenia symulacji), --bez-oceny, --pokaz "Lech" (siła wybranych drużyn)
import * as fs from "fs";
import * as path from "path";
import { execFileSync } from "child_process";

// ——— deterministyczny Math.random (jak laboratorium) ———
function mulberry32(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const ARGS = process.argv.slice(2);
const opt = (n: string) => ARGS.includes(n);
const val = (n: string, d: string) => { const i = ARGS.indexOf(n); return i >= 0 && ARGS[i + 1] ? ARGS[i + 1] : d; };
const ZIARNO = Number(val("--ziarno", "2026"));
Math.random = mulberry32(ZIARNO);

import { SCIEZKI } from "../../src/data/sciezki";
import { KLUBY_PRAWDZIWE } from "../../src/data/kluby";
import { SILA_MAPA as MAPA_ZAPISANA, SILA_KLUBOW as SILA_W_GRZE } from "../../src/data/silaKlubow";
import { nowaGra, PAUZA, silaKlubu } from "../../src/engine/swiat";
import { autoSklad, zagrajMecz } from "../../src/engine/mecz";
import { formacjaAI } from "../../src/engine/sezon";
import { USTAWIENIA_SILY, przesunKadre } from "../../src/engine/silaKlubow";
import type { Nastawienie, StanGry, Liga } from "../../src/engine/types";
import type { Sciezka } from "../../src/data/kluby";

const TU = __dirname;
const GRA = path.resolve(TU, "../..");
const PLIK_TABEL = path.join(TU, "dane", "tabele.json");
const PLIK_DANYCH = path.join(GRA, "src", "data", "silaKlubow.ts");
const PLIK_RAPORTU = path.join(TU, "dane", "raport.txt");
const raport: string[] = [];
const log = (...a: unknown[]) => { const t = a.map(String).join(" "); console.log(t); raport.push(t); };
const r2 = (x: number) => Math.round(x * 100) / 100;
const sr = (t: number[]) => (t.length ? t.reduce((a, b) => a + b, 0) / t.length : NaN);
const pad = (s: string | number, n: number) => String(s).padEnd(n).slice(0, n);
const lpad = (s: string | number, n: number) => String(s).padStart(n);

// ═══════════════════════════════ 1. DANE ═══════════════════════════════
interface Druzyna { id: string; nazwa: string; poz: number | null; pkt: number; m: number; w: number; r: number; p: number; bz: number | null; bs: number | null }
interface TabelaReal { sezon: string; woj: string; tier: string; grupa: string; url: string; tytul: string; druzyny: Druzyna[] }

function wczytajTabele(): TabelaReal[] {
  if (!fs.existsSync(PLIK_TABEL) || opt("--pobierz")) {
    console.error("Brak dane/tabele.json — pobieram (python3 scripts/sila/pobierz.py; ~1 h przy pierwszym uruchomieniu, potem pamięć podręczna)…");
    execFileSync("python3", [path.join(TU, "pobierz.py"), ...(opt("--odswiez") ? ["--odswiez-biezacy"] : [])], { stdio: "inherit" });
  }
  const d = JSON.parse(fs.readFileSync(PLIK_TABEL, "utf8")) as { ligi: TabelaReal[] };
  const arch = wczytajArchiwum(d.ligi);
  if (arch.length) console.error(`+ archiwum sezonów (scripts/archiwum, 90minut.pl): ${arch.length} tabel`);
  d.ligi.push(...arch);
  return d.ligi.filter((l) => l.druzyny.length >= 6);
}

/** Archiwum sezonów (scripts/archiwum/dane/<woj>/<rok>.json — tabele końcowe z 90minut.pl, osobny moduł). Tabele grup, które
 *  mamy już z regiowyniki, służą tylko do połączenia tożsamości drużyn (para nazw w tej samej grupie i sezonie →
 *  identyfikator regiowyniki); pozostałe (starsze sezony, grupy przekierowane przez regiowyniki) dołączamy. */
function wczytajArchiwum(rw: TabelaReal[]): TabelaReal[] {
  const kat = path.resolve(TU, "../archiwum/dane");
  if (!fs.existsSync(kat)) return [];
  const SLUG: Record<string, string> = Object.fromEntries(Object.keys(WOJ_NAZWA).map((w) => [bezOgonkow(WOJ_NAZWA[w]).toLowerCase(), w]));
  const TIER: Record<string, string> = { E: "E", "1": "1L", "2": "2L", "3": "3L", IV: "IV", V: "V", OKR: "OKR", A: "A", B: "B", C: "C" };
  const out: TabelaReal[] = [];
  for (const dir of fs.readdirSync(kat)) {
    const woj = dir === "centralne" ? "Polska" : SLUG[dir];
    if (!woj || !fs.statSync(path.join(kat, dir)).isDirectory()) continue;
    for (const f of fs.readdirSync(path.join(kat, dir)).filter((x) => /^\d{4}\.json$/.test(x))) {
      try {
        const a = JSON.parse(fs.readFileSync(path.join(kat, dir, f), "utf8")) as { rok: number; grupy: { kod: string; liga: string; grupa: string; wiersze: { poz: number; nazwa: string; id: number; m: number; pkt: number; z: number; r: number; p: number; bz: number; bs: number }[] }[] };
        const rok = a.rok ?? Number(f.slice(0, 4));
        for (const g of a.grupy ?? []) {
          const tier = TIER[g.kod]; if (!tier || !g.wiersze?.length) continue;
          const rz = tier === "3L" ? /\b(IV|III|II|I)\b/.exec(g.grupa ?? "")?.[1] : undefined;
          out.push({ sezon: `${rok}/${rok + 1}`, woj, tier, grupa: rz ? `grupa_${rz}` : `90:${g.grupa}`, url: "90minut.pl", tytul: `${g.liga} ${g.grupa}`,
            druzyny: g.wiersze.map((w) => ({ id: `a${w.id}`, nazwa: w.nazwa, poz: w.poz, pkt: w.pkt, m: w.m, w: w.z, r: w.r, p: w.p, bz: w.bz, bs: w.bs })) });
        }
      } catch { /* plik w trakcie zapisu / inny format */ }
    }
  }
  // łączenie tożsamości i usuwanie dubli
  const mapaId = new Map<string, string>();
  const dubel = new Set<TabelaReal>();
  for (const a of out) {
    let best: { r: TabelaReal; pary: [string, string][] } | undefined;
    for (const r of rw) {
      if (r.sezon !== a.sezon || r.tier !== a.tier || (r.woj !== a.woj && a.woj !== "Polska")) continue;
      const pary: [string, string][] = []; const uz = new Set<string>();
      for (const da of a.druzyny) {
        let b: [number, Druzyna] | undefined;
        for (const dr of r.druzyny) { if (uz.has(dr.id)) continue; const p = podob(da.nazwa, dr.nazwa); if (p >= 0.5 && (!b || p > b[0])) b = [p, dr]; }
        if (b) { pary.push([da.id, b[1].id]); uz.add(b[1].id); }
      }
      if (pary.length >= Math.max(3, a.druzyny.length * 0.5) && (!best || pary.length > best.pary.length)) best = { r, pary };
    }
    if (best) { dubel.add(a); for (const [x, y] of best.pary) if (!mapaId.has(x)) mapaId.set(x, y); }
  }
  const zostaja = out.filter((a) => !dubel.has(a));
  for (const a of zostaja) for (const d of a.druzyny) d.id = mapaId.get(d.id) ?? d.id;
  return zostaja;
}

// ═══════════════════════════════ 2. MODEL SIŁY ═══════════════════════════════
// Obserwacja = drużyna w tabeli (liga, sezon). Wynik względny x = ½·(ppm − średnia ligi) + ½·β·(bilans/mecz), gdzie β to
// nachylenie ppm względem bilansu w tej lidze (bilans bramek niesie mniej „szczęścia” niż same punkty). x skurczone do
// średniej (regresja do średniej: τ²/(τ² + σ²/n)). Siła drużyny θ = Σ w·(x + μ_ligi) / Σ w, wagi = mecze × 0,5^wiek sezonu;
// poziom ligi μ (Ekstraklasa = 0) z drużyn, które zmieniały szczebel (awanse, spadki), z łagodnym przyciąganiem do
// średniej szczebla w kraju. Rozwiązanie iteracyjne (naprzemienne najmniejsze kwadraty).
const KOLEJNOSC_TIER = ["E", "1L", "2L", "3L", "IV", "V", "OKR", "A", "B", "C"];
const SIGMA2 = 1.0; // wariancja „szczęścia” wyniku względnego na mecz (pkt/mecz, mieszanka punktów i bramek)
const WYGASANIE = 0.5;
interface Obs { team: string; klucz: string; tier: string; sezon: string; n: number; x: number; xs: number; w: number; ppm: number; tabela: TabelaReal; d: Druzyna }

function kluczLigi(t: TabelaReal) {
  if (t.tier === "E" || t.tier === "1L" || t.tier === "2L") return `PL:${t.tier}`;
  if (t.tier === "3L") return `3L:${t.grupa}`;
  return `${t.woj}:${t.tier}`;
}

function model(tabele: TabelaReal[]) {
  const sezony = [...new Set(tabele.map((t) => t.sezon))].sort();
  const biezacy = sezony[sezony.length - 1];
  const wiek = (s: string) => sezony.length - 1 - sezony.indexOf(s);
  const obs: Obs[] = [];
  for (const t of tabele) {
    const dr = t.druzyny.filter((d) => d.m >= 3);
    if (dr.length < 6) continue;
    const ppm = dr.map((d) => d.pkt / d.m), gd = dr.map((d) => ((d.bz ?? 0) - (d.bs ?? 0)) / d.m);
    const lm = sr(ppm), gm = sr(gd);
    let cov = 0, vg = 0; dr.forEach((_, i) => { cov += (ppm[i] - lm) * (gd[i] - gm); vg += (gd[i] - gm) ** 2; });
    const beta = vg > 0 ? cov / vg : 0.4;
    dr.forEach((d, i) => obs.push({ team: d.id, klucz: kluczLigi(t), tier: t.tier, sezon: t.sezon, n: d.m, x: 0.5 * (ppm[i] - lm) + 0.5 * beta * (gd[i] - gm), xs: 0, w: d.m * WYGASANIE ** wiek(t.sezon), ppm: ppm[i], tabela: t, d }));
  }
  // τ² szczebla: wariancja wyników w (prawie) pełnych sezonach minus szum
  const tau2: Record<string, number> = {};
  for (const tier of KOLEJNOSC_TIER) {
    const o = obs.filter((x) => x.tier === tier && x.sezon !== biezacy);
    if (o.length < 10) { tau2[tier] = 0.15; continue; }
    const v = sr(o.map((x) => x.x * x.x)), szum = sr(o.map((x) => SIGMA2 / x.n));
    tau2[tier] = Math.max(0.03, v - szum);
  }
  for (const o of obs) { const t2 = tau2[o.tier]; o.xs = o.x * t2 / (t2 + SIGMA2 / o.n); }
  // naprzemienne najmniejsze kwadraty
  const klucze = [...new Set(obs.map((o) => o.klucz))];
  const tierKlucza: Record<string, string> = {}; for (const o of obs) tierKlucza[o.klucz] = o.tier;
  const mu: Record<string, number> = {}; for (const k of klucze) mu[k] = -0.6 * KOLEJNOSC_TIER.indexOf(tierKlucza[k]);
  const poTeam = new Map<string, Obs[]>(); for (const o of obs) { if (!poTeam.has(o.team)) poTeam.set(o.team, []); poTeam.get(o.team)!.push(o); }
  const poKlucz = new Map<string, Obs[]>(); for (const o of obs) { if (!poKlucz.has(o.klucz)) poKlucz.set(o.klucz, []); poKlucz.get(o.klucz)!.push(o); }
  const theta: Record<string, number> = {};
  const W0 = 25; // przyciąganie poziomu ligi do średniej szczebla w kraju (ekwiwalent meczów)
  for (let it = 0; it < 400; it++) {
    for (const [t, os] of poTeam) { let a = 0, b = 0; for (const o of os) { a += o.w * (o.xs + mu[o.klucz]); b += o.w; } theta[t] = a / b; }
    const srTier: Record<string, number> = {};
    for (const tier of KOLEJNOSC_TIER) { const ks = klucze.filter((k) => tierKlucza[k] === tier); if (ks.length) srTier[tier] = sr(ks.map((k) => mu[k])); }
    for (const k of klucze) {
      if (k === "PL:E") continue;
      let a = W0 * srTier[tierKlucza[k]], b = W0;
      for (const o of poKlucz.get(k)!) { a += o.w * (theta[o.team] - o.xs); b += o.w; }
      mu[k] = a / b;
    }
    mu["PL:E"] = 0;
  }
  // liczba meczów w danych (pewność)
  const nMecz: Record<string, number> = {}; for (const [t, os] of poTeam) nMecz[t] = os.reduce((a, o) => a + o.n, 0);
  return { obs, theta, mu, tau2, sezony, biezacy, nMecz, tierKlucza };
}

// ═══════════════════════════════ 3. DOPASOWANIE DO KLUBÓW GRY ═══════════════════════════════
const PREF = new Set(["ks", "lks", "gks", "mks", "uks", "luks", "gls", "lzs", "kp", "fc", "sks", "ts", "rks", "mlks", "glks", "ap", "zks", "oks", "pks", "wks",
  "cks", "kks", "ulks", "mgks", "klub", "sportowy", "ogks", "mgls", "gminny", "ludowy", "aks", "kts", "gkp", "sp", "ksp", "umks", "gluks", "mluks", "mkp", "kkp", "ssa", "sa", "lkp"]);
const bezOgonkow = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L");
function tokeny(n: string): Set<string> {
  const s = bezOgonkow(n.toLowerCase()).replace(/\([^)]*\)/g, " ").replace(/\b(18|19|20)\d\d\b/g, " ").replace(/[^a-z0-9 ]+/g, " ");
  return new Set(s.split(/\s+/).filter((t) => t && !PREF.has(t)).map((t) => (t === "2" ? "ii" : t === "3" ? "iii" : t)));
}
function podob(a: string, b: string): number {
  const ta = tokeny(a), tb = tokeny(b);
  if (!ta.size || !tb.size) return 0;
  const rez = (s: Set<string>) => [...s].filter((x) => x === "ii" || x === "iii" || x === "iv").sort().join();
  if (rez(ta) !== rez(tb)) return 0;
  const wsp = [...ta].filter((x) => tb.has(x)).length;
  let j = wsp / (ta.size + tb.size - wsp);
  const zawiera = [...ta].every((x) => tb.has(x)) || [...tb].every((x) => ta.has(x));
  if (zawiera) j = Math.max(j, 0.7);
  return j;
}

interface LigaGry { nazwa: string; poziom: number; kluby: string[]; sciezki: string[] }
interface Dopasowanie { liga: LigaGry; tabela?: TabelaReal; pary: Map<string, Druzyna>; }

function ligiGry(): LigaGry[] {
  const m = new Map<string, LigaGry>();
  const dodaj = (sc: string, nazwa: string, poziom: number, kluby: string[]) => {
    if (kluby.length < 4) return;
    const k = nazwa + "|" + [...kluby].sort().join(",");
    if (!m.has(k)) m.set(k, { nazwa, poziom, kluby, sciezki: [] });
    m.get(k)!.sciezki.push(sc);
  };
  for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => dodaj(sc.nazwa, l.nazwa, i + 1, l.kluby.map((k) => k.nazwa)));
  for (const [p, kl] of Object.entries(KLUBY_PRAWDZIWE)) dodaj("domyślna", `poziom ${p}`, Number(p), kl.map((k) => k.nazwa));
  return [...m.values()];
}

function dopasuj(ligi: LigaGry[], tabele: TabelaReal[], biezacy: string): Dopasowanie[] {
  const akt = tabele.filter((t) => t.sezon === biezacy);
  const out: Dopasowanie[] = [];
  for (const lg of ligi) {
    let best: { t: TabelaReal; pary: Map<string, Druzyna>; wynik: number } | undefined;
    for (const t of akt) {
      // szybki filtr: co najmniej 2 nazwy z dobrym dopasowaniem
      const sims: [number, string, Druzyna][] = [];
      for (const k of lg.kluby) for (const d of t.druzyny) { const p = podob(k, d.nazwa); if (p >= 0.5) sims.push([p, k, d]); }
      if (sims.length < 2) continue;
      sims.sort((a, b) => b[0] - a[0]);
      const uk = new Set<string>(), ud = new Set<string>(), pary = new Map<string, Druzyna>(); let wynik = 0;
      for (const [p, k, d] of sims) { if (uk.has(k) || ud.has(d.id)) continue; uk.add(k); ud.add(d.id); pary.set(k, d); wynik += p; }
      if (!best || wynik > best.wynik) best = { t, pary, wynik };
    }
    out.push({ liga: lg, tabela: best?.t, pary: best?.pary ?? new Map() });
  }
  // drugi przebieg: kluby bez pary — najlepsza drużyna o tej samej nazwie w województwie (dowolny szczebel, bieżący sezon)
  for (const dp of out) {
    if (!dp.tabela) continue;
    const woj = dp.tabela.woj;
    for (const k of dp.liga.kluby) {
      if (dp.pary.has(k)) continue;
      let b: [number, Druzyna] | undefined, drugi = 0;
      for (const t of akt) if (t.woj === woj || woj === "Polska" || t.woj === "Polska") for (const d of t.druzyny) {
        const p = podob(k, d.nazwa); if (!b || p > b[0]) { drugi = b?.[0] ?? 0; b = [p, d]; } else if (p > drugi) drugi = p;
      }
      if (b && b[0] >= 0.75 && b[0] > drugi + 0.05) dp.pary.set(k, b[1]);
    }
  }
  return out;
}

// ═══════════════════════════════ 4. SYMULACJA (silnik gry) ═══════════════════════════════
const nastAI = (s: StanGry, a: string, b: string): Nastawienie => { const d = s.kluby[a].renoma - s.kluby[b].renoma; return d > 0.25 ? "ofensywne" : d < -0.25 ? "obronne" : "zrownowazone"; };
const druz = (s: StanGry, id: string, rywal: string) => ({ klubId: id, sklad: autoSklad(s, id, formacjaAI(id)), formacja: formacjaAI(id), nastawienie: nastAI(s, id, rywal) });
function odnowa(s: StanGry, kluby: string[]) {
  for (const k of kluby) for (const id of s.kluby[k]?.zawodnicy ?? []) { const z = s.zawodnicy[id]; if (!z) continue; z.kondycja = 100; z.kontuzja = 0; z.uraz = undefined; z.zawieszenie = Math.max(0, z.zawieszenie - 1); }
}
interface Wiersz { id: string; pkt: number; m: number; bz: number; bs: number }
/** Pełny sezon ligi meczami tła (zagrajMecz), bez kalendarza dziennego — tabela końcowa posortowana. */
function sezonLigi(s: StanGry, liga: Liga): Wiersz[] {
  const t: Record<string, Wiersz> = {}; for (const id of liga.kluby) t[id] = { id, pkt: 0, m: 0, bz: 0, bs: 0 };
  for (const kol of liga.terminarz) {
    for (const [d, g] of kol) {
      if (d === PAUZA || g === PAUZA || !t[d] || !t[g]) continue;
      const w = zagrajMecz(s, druz(s, d, g), druz(s, g, d), false, { domAtut: 1.05 + 0.6 * 0.12 });
      const a = t[d], b = t[g]; a.m++; b.m++; a.bz += w.gd; a.bs += w.gg; b.bz += w.gg; b.bs += w.gd;
      if (w.gd > w.gg) a.pkt += 3; else if (w.gd < w.gg) b.pkt += 3; else { a.pkt++; b.pkt++; }
    }
    odnowa(s, liga.kluby);
  }
  return Object.values(t).sort((a, b) => b.pkt - a.pkt || (b.bz - b.bs) - (a.bz - a.bs) || b.bz - a.bz);
}

function swiat(sc: Sciezka, wlaczona: boolean, ziarno: number): StanGry {
  Math.random = mulberry32(ziarno);
  USTAWIENIA_SILY.wlaczona = wlaczona;
  const s = nowaGra("Kalibrator", sc);
  USTAWIENIA_SILY.wlaczona = true;
  return s;
}

/** Krzywa silnika: ΔOVR jedenastki → Δ pkt/mecz, ppm = A·tanh(k·Δ), osobno dla każdego szczebla. */
function zmierzMape(): [number, number][] {
  const punkty: [number, number][][] = Array.from({ length: 12 }, () => []);
  const probki = SCIEZKI.filter((_, i) => i % Math.max(1, Math.floor(SCIEZKI.length / 8)) === 0).slice(0, 8);
  probki.forEach((sc, i) => {
    const s = swiat(sc, false, ZIARNO + 100 + i);
    for (const liga of s.ligi) {
      for (const id of liga.kluby) przesunKadre(s, id, (Math.random() * 2 - 1) * 9); // szeroki rozrzut — cała krzywa
      const sily = Object.fromEntries(liga.kluby.map((id) => [id, silaKlubu(s, id)]));
      const srS = sr(Object.values(sily));
      const tab = sezonLigi(s, liga); const lm = sr(tab.map((w) => w.pkt / w.m));
      for (const w of tab) punkty[liga.poziom - 1].push([sily[w.id] - srS, w.pkt / w.m - lm]);
    }
    console.error(`  krzywa silnika: ${i + 1}/${probki.length} (${sc.nazwa})`);
  });
  const mapa: [number, number][] = [];
  for (let p = 0; p < 12; p++) {
    const pk = punkty[p];
    if (pk.length < 30) { mapa.push(mapa[mapa.length - 1] ?? [1.3, 0.09]); continue; }
    let best: [number, number, number] = [1.3, 0.09, Infinity];
    for (let A = 0.8; A <= 1.8; A += 0.05) for (let k = 0.02; k <= 0.3; k += 0.0025) {
      let e = 0; for (const [d, y] of pk) e += (y - A * Math.tanh(k * d)) ** 2;
      if (e < best[2]) best = [A, k, e];
    }
    mapa.push([r2(best[0]), Math.round(best[1] * 10000) / 10000]);
    log(`  szczebel ${p + 1}: ppm = ${r2(best[0])}·tanh(${best[1].toFixed(4)}·ΔOVR)   (punktów ${pk.length}; nachylenie przy 0: ${(best[0] * best[1]).toFixed(3)} pkt/mecz na 1 OVR)`);
  }
  return mapa;
}

// ═══════════════════════════════ 5. OCENA ═══════════════════════════════
function spearman(a: number[], b: number[]): number {
  const rank = (v: number[]) => { const idx = v.map((x, i) => [x, i] as [number, number]).sort((p, q) => p[0] - q[0]); const r = new Array(v.length); for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; for (let k = i; k <= j; k++) r[idx[k][1]] = (i + j) / 2; i = j + 1; } return r as number[]; };
  const ra = rank(a), rb = rank(b), ma = sr(ra), mb = sr(rb);
  let c = 0, va = 0, vb = 0; for (let i = 0; i < a.length; i++) { c += (ra[i] - ma) * (rb[i] - mb); va += (ra[i] - ma) ** 2; vb += (rb[i] - mb) ** 2; }
  return va && vb ? c / Math.sqrt(va * vb) : NaN;
}

const WOJ_NAZWA: Record<string, string> = { Dolnoslaskie: "dolnośląskie", "Kujawsko-Pomorskie": "kujawsko-pomorskie", Lodzkie: "łódzkie", Lubelskie: "lubelskie", Lubuskie: "lubuskie", Malopolskie: "małopolskie", Mazowieckie: "mazowieckie", Opolskie: "opolskie", Podkarpackie: "podkarpackie", Podlaskie: "podlaskie", Pomorskie: "pomorskie", Slaskie: "śląskie", Swietokrzyskie: "świętokrzyskie", "Warminsko-Mazurskie": "warmińsko-mazurskie", Wielkopolskie: "wielkopolskie", Zachodniopomorskie: "zachodniopomorskie", Polska: "centralne" };

interface WynikLigi { klucz: string; woj: string; tier: string; poziom: number; rhoPrzed: number[]; rhoPo: number[]; rhoTheta: number; n: number; ppmPrzed: number[][]; ppmPo: number[][] }

function ocena(dop: Dopasowanie[], theta: Record<string, number>, pelna: boolean, powtorzenia: number) {
  // wybór ścieżek: pełna — wszystkie; szybka — po jednej na województwo (+ domyślna) i tak, by objąć różne ligi
  const wg = new Map<string, Sciezka[]>();
  for (const sc of SCIEZKI) { const w = sc.nazwa.split(" — ")[0]; if (!wg.has(w)) wg.set(w, []); wg.get(w)!.push(sc); }
  const wybrane: Sciezka[] = pelna ? SCIEZKI : [...wg.values()].flatMap((t) => t.filter((_, i) => i % Math.max(1, Math.ceil(t.length / 2)) === 0));
  const poNazwieLigi = new Map<string, Dopasowanie>();
  for (const d of dop) poNazwieLigi.set(d.liga.nazwa + "|" + [...d.liga.kluby].sort().join(","), d);
  const wyniki = new Map<string, WynikLigi>();
  let nr = 0;
  for (const sc of wybrane) {
    nr++;
    for (let pw = 0; pw < powtorzenia; pw++) {
      for (const wl of [false, true]) {
        const s = swiat(sc, wl, ZIARNO + 7 * nr + pw);
        for (const liga of s.ligi) {
          const nazwy = liga.kluby.map((id) => s.kluby[id].nazwa);
          const d = poNazwieLigi.get(liga.nazwa + "|" + [...nazwy].sort().join(","));
          if (!d?.tabela) continue;
          const klucz = `${d.tabela.woj}|${d.tabela.tier}|${d.tabela.grupa}`;
          // ligi krajowe (wspólne dla wszystkich ścieżek) wystarczy policzyć na kilku ścieżkach
          if (liga.poziom <= 3 && (wyniki.get(klucz)?.rhoPo.length ?? 0) >= 6 && !pelna) continue;
          const tab = sezonLigi(s, liga);
          const realMiejsce: number[] = [], simMiejsce: number[] = [];
          tab.forEach((w, i) => { const dr = d.pary.get(s.kluby[w.id].nazwa); if (dr) { realMiejsce.push(dr.poz ?? 99); simMiejsce.push(i + 1); } });
          if (realMiejsce.length < 5) continue;
          if (!wyniki.has(klucz)) {
            const th: number[] = [], rm: number[] = [];
            for (const [k, dr] of d.pary) if (theta[dr.id] !== undefined && nazwy.includes(k)) { th.push(-theta[dr.id]); rm.push(dr.poz ?? 99); }
            wyniki.set(klucz, { klucz, woj: d.tabela.woj, tier: d.tabela.tier, poziom: liga.poziom, rhoPrzed: [], rhoPo: [], rhoTheta: spearman(th, rm), n: realMiejsce.length, ppmPrzed: [], ppmPo: [] });
          }
          const W = wyniki.get(klucz)!;
          (wl ? W.rhoPo : W.rhoPrzed).push(spearman(simMiejsce, realMiejsce));
          (wl ? W.ppmPo : W.ppmPrzed).push(tab.map((w) => w.pkt / w.m));
        }
      }
    }
    console.error(`  ocena: ${nr}/${wybrane.length} ${sc.nazwa}`);
  }
  return [...wyniki.values()];
}

// ═══════════════════════════════ PRZEBIEG ═══════════════════════════════
const t0 = Date.now();
const tabele = wczytajTabele();
const M = model(tabele);
log(`KALIBRATOR SIŁY KLUBÓW — ${new Date().toISOString().slice(0, 10)}, ziarno ${ZIARNO}`);
log(`Dane: ${tabele.length} tabel (${M.sezony.join(", ")}; bieżący ${M.biezacy} — tabela w trakcie sezonu), ${M.obs.length} obserwacji drużyna×sezon, ${Object.keys(M.theta).length} drużyn. Źródło: regiowyniki.pl.`);
log("");
log("── Szczeble: średni poziom ligi μ (pkt/mecz względem Ekstraklasy; z awansów/spadków) i rozrzut prawdziwej siły τ ──");
{
  const tiers = KOLEJNOSC_TIER.filter((t) => Object.values(M.tierKlucza).includes(t));
  log(pad("szczebel", 9) + lpad("μ śr.", 7) + lpad("min", 7) + lpad("max", 7) + lpad("τ", 6) + "   ligi (najsłabsza … najmocniejsza)");
  for (const t of tiers) {
    const ks = Object.keys(M.mu).filter((k) => M.tierKlucza[k] === t).sort((a, b) => M.mu[a] - M.mu[b]);
    const v = ks.map((k) => M.mu[k]);
    log(pad(t, 9) + lpad(r2(sr(v)).toFixed(2), 7) + lpad(r2(Math.min(...v)).toFixed(2), 7) + lpad(r2(Math.max(...v)).toFixed(2), 7) + lpad(Math.sqrt(M.tau2[t]).toFixed(2), 6) + "   " + (ks.length > 1 ? `${ks[0]} ${r2(M.mu[ks[0]])} … ${ks[ks.length - 1]} ${r2(M.mu[ks[ks.length - 1]])}` : ks[0]));
  }
}
log("");
log("── Poziom IV ligi i klasy okręgowej wg województw (μ, pkt/mecz względem Ekstraklasy) ──");
for (const w of Object.keys(WOJ_NAZWA)) {
  if (w === "Polska") continue;
  const cz = ["IV", "V", "OKR", "A", "B", "C"].map((t) => (M.mu[`${w}:${t}`] !== undefined ? `${t} ${r2(M.mu[`${w}:${t}`]).toFixed(2)}` : "")).filter(Boolean).join("  ");
  log(`  ${pad(WOJ_NAZWA[w], 20)} ${cz}`);
}

const ligi = ligiGry();
const dop = dopasuj(ligi, tabele, M.biezacy);
{
  const wszystkie = new Set(ligi.flatMap((l) => l.kluby));
  const znane = new Set(dop.flatMap((d) => [...d.pary.keys()]));
  const bezTab = dop.filter((d) => !d.tabela);
  log("");
  log(`── Dopasowanie: ${znane.size}/${wszystkie.size} klubów gry ma prawdziwe wyniki; lig gry: ${ligi.length}, bez odpowiednika w tabelach: ${bezTab.length} ──`);
  for (const d of bezTab.slice(0, 10)) log(`  brak tabeli: ${d.liga.nazwa} (${d.liga.sciezki[0]})`);
  const slabe = dop.filter((d) => d.tabela && d.pary.size < d.liga.kluby.length * 0.7);
  for (const d of slabe.slice(0, 15)) log(`  słabe dopasowanie ${d.pary.size}/${d.liga.kluby.length}: ${d.liga.nazwa} ↔ ${d.tabela!.tytul}`);
}

// siła klubów gry: [θ, mecze]
const SILA: Record<string, [number, number]> = {};
for (const d of dop) for (const [k, dr] of d.pary) if (M.theta[dr.id] !== undefined && !SILA[k]) SILA[k] = [r2(M.theta[dr.id]), M.nMecz[dr.id]];

for (const fraza of ARGS.filter((_, i) => ARGS[i - 1] === "--pokaz")) {
  for (const [k, v] of Object.entries(SILA)) if (k.toLowerCase().includes(fraza.toLowerCase())) log(`  ${k}: θ = ${v[0]} pkt/mecz wzgl. Ekstraklasy, ${v[1]} meczów`);
}

let mapa: [number, number][] = MAPA_ZAPISANA.map((x) => [x[0], x[1]]);
if (opt("--mapa") || mapa.length < 9) {
  log("");
  log("── Krzywa silnika meczu (symulacja, szeroki rozrzut kadr) ──");
  mapa = zmierzMape();
}

if (!opt("--tylko-ocena")) {
  const posort = Object.keys(SILA).sort((a, b) => a.localeCompare(b, "pl"));
  const linie = [
    "// WYGENEROWANE przez scripts/sila/kalibruj.ts — nie edytuj ręcznie (zmiana: python3 scripts/sila/pobierz.py, potem kalibruj.ts).",
    `// Siła klubów z prawdziwych tabel regiowyniki.pl (${M.sezony.join(", ")}; wygasanie ×${WYGASANIE}/sezon, szczeble łączone awansami i spadkami).`,
    "// Wartość: [siła w pkt/mecz względem średniej PKO BP Ekstraklasy, liczba meczów w danych]. Używa: engine/silaKlubow.ts.",
    "export const SILA_KLUBOW: Record<string, readonly [number, number]> = {",
    ...posort.map((k) => `  ${JSON.stringify(k)}: [${SILA[k][0]}, ${SILA[k][1]}],`),
    "};",
    "/** Krzywa silnika meczu na szczebel (indeks 0 = Ekstraklasa): Δ pkt/mecz = A · tanh(k · ΔOVR jedenastki). */",
    `export const SILA_MAPA: readonly (readonly [number, number])[] = ${JSON.stringify(mapa)};`,
    "",
  ];
  fs.writeFileSync(PLIK_DANYCH, linie.join("\n"));
  log(`\nZapisano ${posort.length} klubów → src/data/silaKlubow.ts`);
}

if (!opt("--bez-oceny")) {
  // dane gry zapisane wyżej nie są jeszcze w załadowanym module — wstrzykujemy je do żywego obiektu
  for (const k of Object.keys(SILA_W_GRZE)) delete SILA_W_GRZE[k];
  Object.assign(SILA_W_GRZE, SILA);
  (MAPA_ZAPISANA as [number, number][]).splice(0, MAPA_ZAPISANA.length, ...mapa);
  const pow = Number(val("--sezony-oceny", "2"));
  const W = ocena(dop, M.theta, opt("--ocena-pelna"), pow);
  // prawdziwe rozkłady pkt/mecz (pełny poprzedni sezon) wg szczebla
  const poprz = M.sezony[M.sezony.length - 2];
  const realRoz: Record<string, { mistrz: number[]; ostatni: number[]; sd: number[] }> = {};
  for (const t of tabele.filter((x) => x.sezon === poprz)) {
    const p = t.druzyny.filter((d) => d.m >= 10).map((d) => d.pkt / d.m).sort((a, b) => b - a);
    if (p.length < 6) continue;
    const r = (realRoz[t.tier] ??= { mistrz: [], ostatni: [], sd: [] });
    const m = sr(p); r.mistrz.push(p[0]); r.ostatni.push(p[p.length - 1]); r.sd.push(Math.sqrt(sr(p.map((x) => (x - m) ** 2))));
  }
  const rozklad = (ts: number[][]) => ({ mistrz: sr(ts.map((p) => Math.max(...p))), ostatni: sr(ts.map((p) => Math.min(...p))), sd: sr(ts.map((p) => { const m = sr(p); return Math.sqrt(sr(p.map((x) => (x - m) ** 2))); })) });
  log("");
  log(`── OCENA: końcowe tabele symulacji (silnik gry, ${pow}× sezon na ligę) vs prawdziwe tabele ${M.biezacy} ──`);
  log("ρ = korelacja Spearmana miejsc (symulacja vs tabela prawdziwa); „ρ siła” = sama siła z modelu vs tabela (pułap; dane bieżącego sezonu są w modelu).");
  log("pkt/mecz: mistrz / ostatni / odchylenie std. w tabeli — prawdziwe z pełnego sezonu " + poprz + ".");
  log("");
  log(pad("szczebel", 9) + lpad("lig", 5) + lpad("ρ przed", 9) + lpad("ρ po", 7) + lpad("ρ siła", 8) + "   " + pad("mistrz real/przed/po", 22) + pad("ostatni real/przed/po", 23) + "odch. real/przed/po");
  const f = (x: number) => (isNaN(x) ? "  — " : x.toFixed(2));
  const wiersz = (et: string, ws: WynikLigi[], tier: string) => {
    const rp = sr(ws.flatMap((w) => w.rhoPrzed)), ro = sr(ws.flatMap((w) => w.rhoPo)), rt = sr(ws.map((w) => w.rhoTheta).filter((x) => !isNaN(x)));
    const a = rozklad(ws.flatMap((w) => w.ppmPrzed)), b = rozklad(ws.flatMap((w) => w.ppmPo)), re = realRoz[tier];
    const rr = re ? { mistrz: sr(re.mistrz), ostatni: sr(re.ostatni), sd: sr(re.sd) } : { mistrz: NaN, ostatni: NaN, sd: NaN };
    log(pad(et, 9) + lpad(ws.length, 5) + lpad(f(rp), 9) + lpad(f(ro), 7) + lpad(f(rt), 8) + "   " + pad(`${f(rr.mistrz)}/${f(a.mistrz)}/${f(b.mistrz)}`, 22) + pad(`${f(rr.ostatni)}/${f(a.ostatni)}/${f(b.ostatni)}`, 23) + `${f(rr.sd)}/${f(a.sd)}/${f(b.sd)}`);
    return { rp, ro };
  };
  for (const t of KOLEJNOSC_TIER) { const ws = W.filter((w) => w.tier === t); if (ws.length) wiersz(t, ws, t); }
  const ogol = wiersz("RAZEM", W, "");
  log("");
  log("── wg województw (ligi regionalne: IV liga i niżej; III liga — grupa makroregionu) ──");
  log(pad("województwo", 22) + lpad("lig", 5) + lpad("ρ przed", 9) + lpad("ρ po", 7) + lpad("ρ siła", 8));
  for (const w of Object.keys(WOJ_NAZWA)) {
    const ws = W.filter((x) => x.woj === w); if (!ws.length) continue;
    log(pad(WOJ_NAZWA[w], 22) + lpad(ws.length, 5) + lpad(f(sr(ws.flatMap((x) => x.rhoPrzed))), 9) + lpad(f(sr(ws.flatMap((x) => x.rhoPo))), 7) + lpad(f(sr(ws.map((x) => x.rhoTheta).filter((x) => !isNaN(x)))), 8));
  }
  const brak = Object.keys(WOJ_NAZWA).filter((w) => w !== "Polska" && !W.some((x) => x.woj === w));
  if (brak.length) log(`  (bez ścieżek w grze — siła policzona i zapisana, ocena po wpięciu województwa: ${brak.map((w) => WOJ_NAZWA[w]).join(", ")})`);
  log("");
  log("── Ekstraklasa: siła z modelu vs miejsce w prawdziwej tabeli ──");
  const ek = dop.find((d) => d.tabela?.tier === "E");
  if (ek) {
    const lista = [...ek.pary.entries()].map(([k, d]) => ({ k, d, th: M.theta[d.id] })).sort((a, b) => b.th - a.th);
    for (const x of lista) log(`  ${pad(x.k, 28)} θ ${lpad(x.th.toFixed(2), 6)}   miejsce ${lpad(x.d.poz ?? "?", 2)}  (${x.d.pkt} pkt w ${x.d.m} m.)`);
  }
  log(`\nOgółem: ρ przed ${f(ogol.rp)} → po ${f(ogol.ro)}. Czas ${Math.round((Date.now() - t0) / 1000)} s.`);
}
fs.mkdirSync(path.dirname(PLIK_RAPORTU), { recursive: true });
fs.writeFileSync(PLIK_RAPORTU, raport.join("\n") + "\n");
