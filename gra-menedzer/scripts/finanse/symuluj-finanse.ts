// Tester ekonomii klubów — pełne sezony na prawdziwym silniku (jak laboratorium), ale z pomiarem finansów:
// pensje (mediana miesięczna vs referencja), kasa klubów, zadłużeni, kary punktowe PZPN, wycofania z rozgrywek.
//
//   npx tsx scripts/finanse/symuluj-finanse.ts --sezony 3 --ziarno 7
//   npx tsx scripts/finanse/symuluj-finanse.ts --profile 2          # tylko struktura budżetów (2 kluby na szczebel), bez symulacji
//   npx tsx scripts/finanse/symuluj-finanse.ts --klub "Wisła"        # pełny budżet wybranego klubu (+ symulacja, jeśli --sezony > 0)
import "../../src/data/sciezki"; // kolejność ładowania: przerywa cykl importów swiat ↔ data/sciezki
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, nowySezon } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { ustawAutoBadania } from "../../src/engine/extranet";
import { budzetKlubu, opisBudzetu, PENSJA_REF_MIES } from "../../src/engine/generatorFinansow";
import type { StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const opt = (n: string, d?: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : d; };
const SEZONY = Number(opt("sezony", "2"));
const ZIARNO = opt("ziarno");
const PROFILE = Number(opt("profile", "0"));
const KLUB = opt("klub");
if (ZIARNO) {
  let a = [...ZIARNO].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0, 1779033703);
  Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const logOrg = console.log.bind(console);
console.log = () => {}; console.warn = () => {};
const out = (t = "") => process.stdout.write(t + "\n");
const err = (t: string) => process.stderr.write(t + "\n");

const med = (t: number[]) => { if (!t.length) return NaN; const a = [...t].sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
const tys = (n: number) => Number.isFinite(n) ? (Math.abs(n) >= 1e6 ? `${(n / 1e6).toFixed(2).replace(".", ",")} mln` : Math.abs(n) >= 1e4 ? `${Math.round(n / 1000)} tys.` : `${Math.round(n)}`) : "—";
const pad = (t: string | number, n: number) => String(t).padStart(n);

const s: StanGry = nowaGra("Tester finansów");
const l1 = s.ligi[0]; rozpocznijKariere(s, l1.kluby[l1.kluby.length - 1]);

function pokazProfile(ile: number) {
  for (const l of s.ligi) {
    const kl = l.kluby.map((id) => s.kluby[id]).filter(Boolean);
    const wyb = [kl[0], kl[Math.floor(kl.length / 2)], kl[kl.length - 1]].slice(0, ile);
    for (const k of wyb) { out(opisBudzetu(s, k).join("\n")); out(); }
  }
}
if (PROFILE) { pokazProfile(PROFILE); process.exit(0); }
if (KLUB) {
  const k = Object.values(s.kluby).find((x) => x.nazwa.toLowerCase().includes(KLUB.toLowerCase()));
  if (!k) { err(`Nie ma klubu „${KLUB}”.`); process.exit(1); }
  out(opisBudzetu(s, k).join("\n")); out();
  if (!SEZONY) process.exit(0);
}

interface Pomiar { pensje: number[]; kasa: number[]; zmiana: number[]; minus: number; kary: number; kary6: number; wycofani: number; kluby: number; wplywy: number[]; place: number[]; saldo: number[] }
const wyniki: Record<number, Pomiar[]> = {};
const t0 = Date.now();
for (let sz = 0; sz < SEZONY; sz++) {
  const kasa0 = new Map(Object.values(s.kluby).map((k) => [k.id, k.kasa]));
  const wyc0 = new Set(Object.values(s.kluby).filter((k) => k.wycofany).map((k) => k.id));
  let dni = 0;
  while (!s.koniecSezonu && dni++ < 800) { s.zarzad = Math.max(s.zarzad, 70); s.zwolniony = false; ustawAutoBadania(s, true); dalejDzien(s); }
  const pom: Record<number, Pomiar> = {};
  for (const l of s.ligi) {
    const P: Pomiar = pom[l.poziom] = { pensje: [], kasa: [], zmiana: [], minus: 0, kary: 0, kary6: 0, wycofani: 0, kluby: 0, wplywy: [], place: [], saldo: [] };
    for (const id of l.kluby) {
      const k = s.kluby[id]; if (!k) continue;
      P.kluby++;
      const zs = k.zawodnicy.map((x) => s.zawodnicy[x]).filter(Boolean);
      for (const z of [...zs].sort((a, b) => b.umiej - a.umiej).slice(0, 16)) P.pensje.push(z.pensja * l.terminarz.length / 12);
      P.place.push(zs.reduce((a, z) => a + z.pensja, 0) * l.terminarz.length);
      P.kasa.push(k.kasa); P.zmiana.push(k.kasa - (kasa0.get(id) ?? k.kasa));
      if (k.kasa < 0) P.minus++;
      const wpl = budzetKlubu(s, k).przychodyRazem; P.wplywy.push(wpl);
      if (wpl > 0) P.saldo.push((k.kasa - (kasa0.get(id) ?? k.kasa)) / wpl); // wynik sezonu jako % rocznych przychodów planu
    }
  }
  const poziomPrzed = new Map(Object.values(s.kluby).map((k) => [k.id, k.poziom]));
  nowySezon(s);
  for (const k of Object.values(s.kluby)) {
    const p = poziomPrzed.get(k.id); if (!p || !pom[p]) continue;
    if ((k.karaPunktowa ?? 0) > 0) { pom[p].kary++; if ((k.karaPunktowa ?? 0) >= 6) pom[p].kary6++; }
    if (k.wycofany && !wyc0.has(k.id)) pom[p].wycofani++;
  }
  for (const p in pom) (wyniki[p] ??= []).push(pom[p]);
  err(`  sezon ${sz + 1}/${SEZONY} — ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

out(`TESTER FINANSÓW — sezony: ${SEZONY}${ZIARNO ? `, ziarno ${ZIARNO}` : ""} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
out("szczebel             | kluby | pensja mies. (med.) | ref.   | płace/sez. (med.) | przychody plan | kasa (med.) | Δkasy/sez. | saldo % (med./śr.) | pod kreską | kary pkt (≥6) | wycofani");
for (const l of s.ligi) {
  const t = wyniki[l.poziom]; if (!t) continue;
  const all = <K extends keyof Pomiar>(f: K) => t.flatMap((x) => x[f] as number[]);
  const suma = (f: "minus" | "kary" | "kary6" | "wycofani" | "kluby") => t.reduce((a, x) => a + x[f], 0);
  const n = suma("kluby");
  out(`${l.nazwa.slice(0, 20).padEnd(20)} | ${pad(Math.round(n / t.length), 5)} | ${pad(tys(med(all("pensje"))), 19)} | ${pad(tys(PENSJA_REF_MIES[l.poziom - 1] ?? NaN), 6)} | ${pad(tys(med(all("place"))), 17)} | ${pad(tys(med(all("wplywy"))), 14)} | ${pad(tys(med(all("kasa"))), 11)} | ${pad(tys(med(all("zmiana"))), 10)} | ${pad(`${(100 * med(all("saldo"))).toFixed(1)}% / ${(100 * all("saldo").reduce((a, x) => a + x, 0) / Math.max(1, all("saldo").length)).toFixed(1)}%`, 18)} | ${pad(`${Math.round(100 * suma("minus") / Math.max(1, n))}%`, 10)} | ${pad(`${suma("kary")} (${suma("kary6")})`, 13)} | ${pad(suma("wycofani"), 8)}`);
}
void logOrg;
