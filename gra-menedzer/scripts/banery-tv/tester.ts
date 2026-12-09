// Tester „Banery TV” (engine/reklamyStadionu/bandyTV): bandy widoczne w transmisji meczu na KAŻDYM szczeblu wszystkich
// województw — rodzaj nośnika wg realiów (LED / drukowane / plandeki na barierce / prawie nic w klasie C), treść wyłącznie
// z aktywnych umów klubu (wygasła umowa znika), brak sponsora → plansze klubu/ligi, stadion „czysty” w pucharach UEFA,
// PP od 1/4, Superpucharze i meczach kadr (zero reklam klubu), brak prawdziwych nadawców i sponsorów tytularnych na bandach,
// limit pasa LED (≤ 8 plansz — tekstura ≤ 4096 px na telefonie), tablica wyników wg szczebla (oprawaSzczebla).
//   npx tsx scripts/banery-tv/tester.ts [--pokaz]
import "../testy-gry/srodowisko";
import { nowaGra } from "../../src/engine/swiat";
import { planBandTV, odkodujPlansze } from "../../src/engine/reklamyStadionu/bandyTV";
import { planReklamStadionu } from "../../src/engine/reklamyStadionu";
import { oprawaSzczebla } from "../../src/engine/realizmMeczu/szczebel";
import { umowyKlubu } from "../../src/engine/generatorReklamStroju/sponsorzyKlubu";
import { szczebelLigi } from "../../src/engine/obsadaSedziowska";
import type { Klub, StanGry } from "../../src/engine/types";
import type { MeczOpis } from "../../src/engine/generatorNaszywek/typy";

const POKAZ = process.argv.includes("--pokaz");
let bledy = 0, ok = 0;
const spr = (w: boolean, t: string) => { if (w) ok++; else { bledy++; if (bledy < 60) console.log(`✘ ${t}`); } };
// prawdziwi nadawcy / sponsorzy tytularni rozgrywek / źródła — nie mogą trafić na bandy
const ZAKAZANE = /(canal\s*\+|polsat|\btvp\b|eleven|viaplay|\btvn\b|\bpko\b|betclic|\bsts\b|keeza|decathlon|https?:|www\.|źródło|łączy nas piłka)/i;

const s = nowaGra("Banery") as StanGry;
const kluby = Object.values(s.kluby) as Klub[];
const szczebel = (k: Klub) => szczebelLigi(s.ligi.find((l) => l.kluby.includes(k.id))?.nazwa ?? s.ligi[k.poziom - 1]?.nazwa ?? "", k.poziom);
const statystyka: Record<string, { n: number; led: number; stat: number; ban: number; sumaBan: number; sumaMarek: number; wlasne: number }> = {};
const marki = (lista: string[]) => lista.filter((x) => !odkodujPlansze(x));

for (const k of kluby) {
  const sz = szczebel(k), p = planBandTV(s, k, null);
  const st = (statystyka[sz] ??= { n: 0, led: 0, stat: 0, ban: 0, sumaBan: 0, sumaMarek: 0, wlasne: 0 }); st.n++;
  if (p.led) st.led++; else if (p.rodzaj === "statyczne") st.stat++; else st.ban++;
  const umowy = new Set([...planReklamStadionu(s, k, null).bandy.lista, ...umowyKlubu(s, k).map((u) => u.nazwa)]);
  for (const m of marki(p.lista)) spr(umowy.has(m), `${k.nazwa} (${sz}): marka „${m}” bez umowy z nośnikiem band`);
  for (const t of p.lista) spr(!ZAKAZANE.test(t), `${k.nazwa}: zakazany napis „${t}”`);
  spr(p.lista.length <= (p.led ? 8 : 16), `${k.nazwa}: za długa lista band (${p.lista.length})`);
  if (["ekstraklasa", "1liga", "2liga"].includes(sz)) spr(p.led, `${k.nazwa} (${sz}): szczebel centralny bez LED`);
  if (["A", "B", "C"].includes(sz)) spr(p.rodzaj === "banery" && !p.led, `${k.nazwa} (${sz}): klasa A/B/C powinna mieć banery na barierce`);
  if (sz === "C") spr(p.lista.length <= 1 && marki(p.lista).length === p.lista.length, `${k.nazwa}: klasa C — najwyżej jeden baner sponsora (${p.lista.length})`);
  if (sz === "B") spr(p.lista.length <= 3, `${k.nazwa}: klasa B — najwyżej 3 banery`);
  // łatka 1.5: okręgówka (wg szczebla, nie numeru poziomu) — kilka banerów na barierce/płocie, nie pełny pierścień band
  if (sz === "okregowa" && !p.led) spr(p.rodzaj === "banery" && p.lista.length >= 2 && p.lista.length <= 8, `${k.nazwa}: okręgówka — 2–8 banerów na barierce (${p.rodzaj}, ${p.lista.length})`);
  if (sz === "4liga" || sz === "5liga") spr(p.rodzaj !== "banery", `${k.nazwa} (${sz}): IV/V liga ma bandy, nie banery`);
  if (p.led) spr(p.lista.length >= 4 && p.lista.some((x) => odkodujPlansze(x)?.rodzaj === "liga"), `${k.nazwa}: rotacja LED bez slotu ligi (${p.lista.length})`);
  if (p.rodzaj === "banery") st.sumaBan += p.lista.length;
  st.sumaMarek += p.sponsorow; if (!p.sponsorow && p.lista.length) st.wlasne++;
}

// klub gracza: tylko aktywne umowy; wygasła znika, nowa pojawia się
for (const sz0 of ["ekstraklasa", "3liga", "4liga", "okregowa", "A", "C"]) {
  const k = kluby.find((x) => szczebel(x) === sz0); if (!k) { spr(false, `brak klubu szczebla ${sz0}`); continue; }
  const s2 = { ...s, mojKlub: k.id, sponsorzy: [
    { nazwa: "Mleczarnia Gródek", typ: "bandy", wartosc: 50000, sezonDo: s.sezon + 1 },
    { nazwa: "Okna Sokolik", typ: "glowny", wartosc: 90000, sezonDo: s.sezon + 2 },
    { nazwa: "Stara Hurtownia Wygasła", typ: "bandy", wartosc: 30000, sezonDo: s.sezon - 1 },
  ] } as unknown as StanGry;
  const p = planBandTV(s2, k, null);
  spr(!p.lista.includes("Stara Hurtownia Wygasła"), `${k.nazwa}: wygasła umowa nadal na bandach`);
  const akt = new Set(umowyKlubu(s2, k).map((u) => u.nazwa));
  for (const m of marki(p.lista)) spr(akt.has(m), `${k.nazwa}: „${m}” nie jest aktywną umową gracza`);
  if (sz0 !== "C") spr(marki(p.lista).length >= 1, `${k.nazwa} (${sz0}): aktywny sponsor gracza niewidoczny na bandach`);
  const pusty = planBandTV({ ...s2, sponsorzy: [] } as unknown as StanGry, k, null);
  spr(marki(pusty.lista).length === 0, `${k.nazwa}: bez umów — na bandach nie może być marek`);
  if (sz0 !== "C") spr(pusty.lista.length > 0 && pusty.lista.every((x) => !!odkodujPlansze(x)), `${k.nazwa}: bez umów — powinny być plansze klubu/ligi`);
  if (POKAZ) console.log(`  gracz ${sz0.padEnd(11)} ${p.rodzaj.padEnd(10)} ${p.lista.map((x) => odkodujPlansze(x)?.tekst ?? x).join(" | ")}`);
}

// stadion „czysty”: UEFA (faza ligowa), PP 1/4, Superpuchar, kadra — zero marek, plansze rozgrywek
const eks = kluby.find((x) => szczebel(x) === "ekstraklasa")!;
const czyste: [string, MeczOpis][] = [
  ["LM faza ligowa", { rodzaj: "uefa", uefa: "LM", fazaUefa: "ligowa", nazwa: "Liga Mistrzów — Faza ligowa" }],
  ["LE pucharowa", { rodzaj: "uefa", uefa: "LE", fazaUefa: "pucharowa", nazwa: "Liga Europy — 1/8 finału" }],
  ["LK finał", { rodzaj: "uefa", uefa: "LK", fazaUefa: "final", nazwa: "Liga Konferencji — Finał" }],
  ["PP 1/4", { rodzaj: "pucharPolski", cwiercfinalPlus: true, nazwa: "STS Puchar Polski — ćwierćfinał" }],
  ["Superpuchar", { rodzaj: "superpuchar", nazwa: "STS Superpuchar Polski" }],
  ["kadra el. MŚ", { rodzaj: "reprezentacja", nazwa: "Eliminacje MŚ 2030 — Grupa G — 5. kolejka", kat: "A" }],
  ["kadra towarzyski", { rodzaj: "reprezentacja", nazwa: "Mecz towarzyski", kat: "A" }],
];
for (const [opis, m] of czyste) {
  const p = planBandTV(s, eks, m);
  spr(p.czysty, `${opis}: stadion powinien być „czysty”`);
  spr(marki(p.lista).length === 0, `${opis}: reklamy klubu na czystym stadionie (${marki(p.lista).join(", ")})`);
  spr(p.lista.some((x) => odkodujPlansze(x)?.rodzaj === "rozgrywki"), `${opis}: brak planszy rozgrywek`);
  spr(p.led, `${opis}: na stadionie Ekstraklasy plansze rozgrywek na LED`);
  for (const t of p.lista) spr(!ZAKAZANE.test(t), `${opis}: zakazany napis „${t}”`);
  if (POKAZ) console.log(`  ${opis.padEnd(17)} ${p.lista.map((x) => { const q = odkodujPlansze(x); return q ? `${q.tekst}${q.pod ? ` / ${q.pod}` : ""}` : x; }).join(" | ")}`);
}
// eliminacje UEFA i PP 1/16 — stadion klubu (reklamy zostają)
{ const p = planBandTV(s, eks, { rodzaj: "uefa", uefa: "LK", fazaUefa: "eliminacje", nazwa: "Liga Konferencji — 2. runda eliminacji" }); spr(!p.czysty, "eliminacje UEFA: stadion klubu, nie „czysty”"); }
{ const p = planBandTV(s, eks, { rodzaj: "pucharPolski", nazwa: "STS Puchar Polski — 1/16 finału" }); spr(!p.czysty, "PP 1/16: stadion klubu, nie „czysty”"); }

// tablica wyników wg szczebla (oprawaSzczebla): telebim tylko wysoko, w klasie A/B/C ręczna albo brak
const tablice: Record<string, Record<string, number>> = {};
for (const k of kluby) {
  const sz = szczebel(k); const rywal = kluby.find((x) => x.id !== k.id && x.poziom === k.poziom); if (!rywal) continue;
  let t: string; try { t = oprawaSzczebla(s, { domId: k.id, goscId: rywal.id }).tablica; } catch { continue; }
  (tablice[sz] ??= {})[t] = (tablice[sz][t] ?? 0) + 1;
  if (["A", "B", "C"].includes(sz)) spr(t !== "telebim", `${k.nazwa}: telebim w klasie ${sz}`);
}

console.log("\n══ BANDY W TRANSMISJI WG SZCZEBLA (kluby AI, mecz ligowy) ══");
for (const sz of ["ekstraklasa", "1liga", "2liga", "3liga", "4liga", "5liga", "okregowa", "A", "B", "C"]) {
  const st = statystyka[sz]; if (!st) continue;
  console.log(`  ${sz.padEnd(11)} klubów ${String(st.n).padStart(4)} | LED ${String(st.led).padStart(4)} | drukowane ${String(st.stat).padStart(4)} | barierka ${String(st.ban).padStart(4)} (śr. ${st.ban ? (st.sumaBan / st.ban).toFixed(1) : "-"} banerów) | śr. marek z umów ${(st.sumaMarek / st.n).toFixed(1)} | bez sponsora ${st.wlasne} | tablica ${Object.entries(tablice[sz] ?? {}).map(([a, b]) => `${a} ${b}`).join(", ")}`);
}
console.log(`\n${bledy ? "✘" : "✔"} ${ok} sprawdzeń OK, ${bledy} błędów`);
process.exit(bledy ? 1 : 0);
