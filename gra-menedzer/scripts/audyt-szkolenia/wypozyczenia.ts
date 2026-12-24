// Audyt szkolenia (b): wypożyczenia młodzieżowców dla rozwoju — minuty → przyrost.
//   npx tsx scripts/audyt-szkolenia/wypozyczenia.ts [--ziarna 2026] [--sezony 1]
// Kontrolowany eksperyment na jednym świecie (te same ziarna): młodzi (≤21) z zapasem potencjału, siedzący na ławce
// w klubach Ekstraklasy / I ligi (miejsce w hierarchii pozycji poza składem), dzieleni naprzemiennie (po zapasie):
//   A — zostają w klubie macierzystym (ławka),
//   B — wymuszone wypożyczenie do klubu 1–2 szczeble niżej, w którym byliby w składzie (najlepsi na pozycji w ogonie kadry).
// Plus statystyka całego świata (AI): wypożyczeni ≤21 vs niewypożyczeni z podobnym zapasem, przekrój minut.
// Miara: Δumiej (OVR) za sezon od startu do po nowySezon (rozwój tygodniowy + rozwój zależny od minut + powrót z wypożyczenia).
// Kontrole: minuty → przyrost monotonicznie (<15% / 15–50% / ≥50% udziału), wypożyczenie z grą ≥ ławka, brak przyrostu ponad
// potencjał, powrót z wypożyczenia działa, bonus powrotu tylko dla ogranych.
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra, przejscieDoKlubu, nadajNumerNowemu } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere, przejmijKlub, wolneKlubyDlaZwolnionego } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { miejsceWKadrze } from "../../src/engine/rynekRealia";
import type { Klub, StanGry, Zawodnik } from "../../src/engine/types";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const ziarna = arg("--ziarna", "2026").split(",").map(Number);
const sezony = Number(arg("--sezony", "1"));
console.warn = () => {}; const log = console.log; console.log = () => {};
const f2 = (x: number) => (Number.isFinite(x) ? (x >= 0 ? "+" : "") + x.toFixed(2) : "—");
const SKLAD: Record<string, number> = { BR: 1, OBR: 4, POM: 4, NAP: 2 };
const aktywny = (k?: Klub) => !!k && !k.rezerwaDla && !k.pozaLiga && !k.pozaPiramida && !k.wycofany;

type Rek = { id: string; grupa: "A" | "B" | "S"; u0: number; zapas0: number; poz0: number; klub0: string;
  udzial?: number; wyp?: boolean; poziomGry?: number; uKoniec?: number; u1?: number; wrocil?: boolean; nadPot?: boolean };
type Kubel = { n: number; d: number; zap: number; dSez: number };
const kub = (): Kubel => ({ n: 0, d: 0, zap: 0, dSez: 0 });
const dodaj = (k: Kubel, r: Rek) => { k.n++; k.d += r.u1! - r.u0; k.zap += r.zapas0; k.dSez += r.u1! - r.uKoniec!; };
const opisz = (k: Kubel) => k.n ? `n=${String(k.n).padStart(4)}  Δ/rok ${f2(k.d / k.n)}  (w tym koniec sezonu ${f2(k.dSez / k.n)})  zapas ${(k.zap / k.n).toFixed(1)}  Δ/zapas ${(k.d / Math.max(0.01, k.zap)).toFixed(3)}` : "n=   0";

/** Wymuszone wypożyczenie (jak wypozyczenieAI w sezon.ts — ten sam stan zawodnika i ścieżka kariery). */
function wypozycz(s: StanGry, z: Zawodnik, seller: Klub, buyer: Klub) {
  seller.zawodnicy = seller.zawodnicy.filter((x) => x !== z.id);
  z.klubId = buyer.id; buyer.zawodnicy.push(z.id);
  z.macierzysty = seller.id; z.wypozyczenieDo = s.sezon;
  przejscieDoKlubu(s, z, buyer.nazwa); nadajNumerNowemu(s, buyer, z);
}
/** Klub 1–2 szczeble niżej, w którym zawodnik byłby w składzie (miejsce na pozycji ≤ sloty), z wolnym miejscem. */
function celWypozyczenia(s: StanGry, z: Zawodnik, seller: Klub, zajete: Set<string>): Klub | undefined {
  const cele = Object.values(s.kluby).filter((k) => aktywny(k) && k.id !== s.mojKlub && !zajete.has(k.id) && k.poziom > seller.poziom && k.poziom <= seller.poziom + 2 && k.zawodnicy.length < 26
    && !(z.realny && k.poziom >= 4))
    .map((k) => ({ k, m: k.zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && x.poz === z.poz && x.umiej > z.umiej).length + 1 }))
    .filter((x) => x.m <= SKLAD[z.poz]).sort((a, b) => a.k.poziom - b.k.poziom || a.m - b.m || (a.k.id < b.k.id ? -1 : 1));
  return cele[0]?.k;
}

const sw = { A: kub(), B: kub(), Bgra: kub(), A0: kub() };
const binyU = { "<15%": kub(), "15–50%": kub(), "≥50%": kub() };
const swiat = { wypGra: kub(), wypMalo: kub(), nieGra: kub(), nieMalo: kub() };
const poziomWyp: Record<string, Kubel> = {};
const pasma = (x: number) => x < 6 ? "3–6" : x < 10 ? "6–10" : "≥10";
const pasA: Record<string, Kubel> = {}, pasB: Record<string, Kubel> = {}; const bezPowrotu: string[] = []; const powroty: Record<string, number> = {};
let nadPot = 0, wszyscy = 0, powrotOk = 0, powrotN = 0, wypAIn = 0, wypAIBonusBezGry = 0;
for (const zr of ziarna) {
  ustawZiarno(zr);
  const s = nowaGra("Pomiar", SCIEZKI.find((x) => x.id === "krakow-i")!);
  const l4 = s.ligi[3]; rozpocznijKariere(s, [...l4.kluby].sort()[0]); // klub gracza w III lidze — poza eksperymentem
  for (let sez = 0; sez < sezony; sez++) {
    if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (w.length) przejmijKlub(s, w[0]); }
    const rek = new Map<string, Rek>();
    // eksperyment: młodzi z zapasem na ławce w E / I lidze
    const kand = Object.values(s.zawodnicy).filter((z) => { const k = z.klubId ? s.kluby[z.klubId] : undefined;
      return k && aktywny(k) && k.id !== s.mojKlub && k.poziom <= 2 && z.wiek <= 21 && !z.macierzysty && z.potencjal - z.umiej >= 3 && miejsceWKadrze(s, z) > SKLAD[z.poz] + 1 && !(k.juniorzy ?? []).includes(z.id); })
      .sort((a, b) => (b.potencjal - b.umiej) - (a.potencjal - a.umiej) || (a.id < b.id ? -1 : 1));
    const zajete = new Set<string>(); let i = 0;
    for (const z of kand) {
      const seller = s.kluby[z.klubId!]; let g: "A" | "B" = i % 2 === 0 ? "A" : "B";
      if (g === "B") { const c = celWypozyczenia(s, z, seller, zajete); if (!c) g = "A"; else { zajete.add(c.id); wypozycz(s, z, seller, c); } }
      i++; rek.set(z.id, { id: z.id, grupa: g, u0: z.umiej, zapas0: z.potencjal - z.umiej, poz0: seller.poziom, klub0: seller.id });
    }
    // świat: wszyscy pozostali ≤21 z zapasem ≥ 2 w aktywnych klubach (bez klubu gracza)
    for (const z of Object.values(s.zawodnicy)) { const k = z.klubId ? s.kluby[z.klubId] : undefined;
      if (!rek.has(z.id) && k && aktywny(k) && k.id !== s.mojKlub && z.wiek <= 21 && z.potencjal - z.umiej >= 2 && !(k.juniorzy ?? []).includes(z.id))
        rek.set(z.id, { id: z.id, grupa: "S", u0: z.umiej, zapas0: z.potencjal - z.umiej, poz0: k.poziom, klub0: k.id }); }
    const t0 = performance.now(); let d = 0;
    while (!s.koniecSezonu && d < 520) { dalejDzien(s); d++; if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (!w.length) break; przejmijKlub(s, w[0]); } }
    for (const r of rek.values()) { const z = s.zawodnicy[r.id]; const k = z?.klubId ? s.kluby[z.klubId] : undefined; if (!z || !k) continue;
      const kol = Math.max(1, s.ligi[k.poziom - 1]?.terminarz.length ?? 30);
      r.udzial = ((z.mecze ?? 0) + (z.meczeRezerwy ?? 0)) / kol; r.wyp = !!z.macierzysty && z.wypozyczenieDo === s.sezon; r.poziomGry = k.poziom; r.uKoniec = z.umiej; }
    const sezGry = s.sezon;
    nowySezon(s);
    for (const r of rek.values()) { const z = s.zawodnicy[r.id]; if (!z || r.udzial == null) continue; r.u1 = z.umiej; wszyscy++;
      if (z.umiej > z.potencjal + 0.05) nadPot++;
      if (r.wyp) { powrotN++; if (!(z.macierzysty && z.wypozyczenieDo === sezGry)) { powrotOk++; const g = z.klubId === r.klub0 ? "do macierzystego" : z.klubId ? "inny klub (wykup / transfer)" : "wolny (koniec umowy)"; powroty[g] = (powroty[g] ?? 0) + 1; }
        else bezPowrotu.push(`${r.id}: klub ${z.klubId ?? "brak (wolny/koniec kariery)"}, macierzysty ${z.macierzysty ?? "—"}, wypożyczenieDo ${z.wypozyczenieDo ?? "—"}, wiek ${z.wiek}`); } }
    // agregaty
    for (const r of rek.values()) { if (r.u1 == null) continue; const gra = r.udzial! >= 0.5;
      if (r.grupa === "A" && !r.wyp) dodaj(pasA[pasma(r.zapas0)] ??= kub(), r);
      if (r.grupa === "B" && r.wyp) dodaj(pasB[pasma(r.zapas0)] ??= kub(), r);
      if (r.grupa === "A") { if (!r.wyp) { dodaj(sw.A, r); if (r.udzial! < 0.15) dodaj(sw.A0, r); } }
      if (r.grupa === "B" && r.wyp) { dodaj(sw.B, r); if (gra) dodaj(sw.Bgra, r); }
      if (r.zapas0 >= 3) dodaj(binyU[r.udzial! < 0.15 ? "<15%" : r.udzial! < 0.5 ? "15–50%" : "≥50%"], r);
      if (r.grupa === "S") { dodaj(r.wyp ? (gra ? swiat.wypGra : swiat.wypMalo) : (gra ? swiat.nieGra : swiat.nieMalo), r);
        if (r.wyp) { wypAIn++; if (r.udzial! < 0.15 && r.u1 - r.uKoniec! > 0.4) wypAIBonusBezGry++;
          const kl = `${r.poz0}→${r.poziomGry}`; (poziomWyp[kl] ??= kub()); dodaj(poziomWyp[kl], r); } }
    }
    log(`ziarno ${zr} sezon ${sezGry}: ${d} dni, ${((performance.now() - t0) / 1000).toFixed(0)} s, kandydaci ${kand.length}`);
  }
}
log(`\nEKSPERYMENT (młodzi ≤21, zapas ≥3, ławka w E/I lidze):`);
log(`  A ławka (zostali)          ${opisz(sw.A)}`);
log(`    A bez minut (<15%)       ${opisz(sw.A0)}`);
log(`  B wypożyczeni niżej        ${opisz(sw.B)}`);
log(`    B z regularną grą (≥50%) ${opisz(sw.Bgra)}`);
for (const p of ["3–6", "6–10", "≥10"]) log(`  zapas ${p.padEnd(5)} A: ${opisz(pasA[p] ?? kub())}\n              B: ${opisz(pasB[p] ?? kub())}`);
log(`\nMINUTY → PRZYROST (wszyscy śledzeni, zapas ≥3):`);
for (const [k, v] of Object.entries(binyU)) log(`  udział ${k.padEnd(7)} ${opisz(v)}`);
log(`\nŚWIAT (AI, ≤21, zapas ≥2):`);
log(`  wypożyczeni, gra ≥50%      ${opisz(swiat.wypGra)}`);
log(`  wypożyczeni, gra <50%      ${opisz(swiat.wypMalo)}`);
log(`  niewypożyczeni, gra ≥50%   ${opisz(swiat.nieGra)}`);
log(`  niewypożyczeni, gra <50%   ${opisz(swiat.nieMalo)}`);
for (const [k, v] of Object.entries(poziomWyp).sort()) log(`  wypożyczenia AI ${k.padEnd(5)} ${opisz(v)}`);
log(`\nKONTROLE:`);
const m = (k: Kubel) => k.n ? k.d / k.n : NaN;
const ok = (w: boolean, t: string) => log(`  ${w ? "✓" : "✗"} ${t}`);
ok(m(binyU["<15%"]) <= m(binyU["15–50%"]) && m(binyU["15–50%"]) <= m(binyU["≥50%"]), `minuty → przyrost monotonicznie: ${f2(m(binyU["<15%"]))} ≤ ${f2(m(binyU["15–50%"]))} ≤ ${f2(m(binyU["≥50%"]))}`);
ok(m(sw.Bgra) >= m(sw.A), `wypożyczenie z grą ≥ ławka: B(gra) ${f2(m(sw.Bgra))} vs A ${f2(m(sw.A))}`);
ok(nadPot === 0, `brak przyrostu ponad potencjał: ${nadPot}/${wszyscy}`);
ok(powrotN > 0 && powrotOk === powrotN, `powrót z wypożyczenia działa (wypożyczenie zamknięte po sezonie): ${powrotOk}/${powrotN} — ${Object.entries(powroty).map(([k, v]) => `${k} ${v}`).join(", ")}`);
for (const b of bezPowrotu) log(`    bez powrotu: ${b}`);
ok(wypAIBonusBezGry === 0, `bez gry na wypożyczeniu — bez premii „ogranie” przy powrocie: ${wypAIBonusBezGry}/${wypAIn} wypożyczonych AI z <15% udziału zyskało >0,4 na koniec sezonu`);
