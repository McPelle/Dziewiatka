// Tester „Generatora budowy ciała” (engine/budowa.ts + engine/budowaGra.ts).
//   npx tsx scripts/budowa/tester.ts            — pełny raport (rozkłady, determinizm, pokrycie, wpływ na grę, świat gry)
//   npx tsx scripts/budowa/tester.ts --bez-swiata — tylko generator (szybko, bez nowaGra)
import { budowaOsoby, czynnikiFizyczne, opisBudowy, posturaZCiala, typSylwetki, type RolaBudowy } from "../../src/engine/budowa";
import { liczbaBudowRealnych } from "../../src/data/budowaRealna";

const argv = process.argv.slice(2);
const N = 4000;
let bledy = 0;
const blad = (t: string) => { bledy++; console.log(`  ✗ ${t}`); };
const st = (a: number[]) => { const m = a.reduce((x, y) => x + y, 0) / a.length; const sd = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length); return { m, sd, min: Math.min(...a), max: Math.max(...a) }; };
const f = (x: { m: number; sd: number; min: number; max: number }, d = 1) => `${x.m.toFixed(d)} ±${x.sd.toFixed(d)} [${x.min}–${x.max}]`;
const sprawdz = (nazwa: string, x: number, a: number, b: number) => { if (x < a || x > b) blad(`${nazwa}: ${x.toFixed(2)} poza [${a}; ${b}]`); };

function probka(rola: RolaBudowy, ctx: Parameters<typeof budowaOsoby>[2], n = N) {
  const W: number[] = [], K: number[] = [], B: number[] = []; const typy: Record<string, number> = {}; const soma: Record<string, number> = {};
  for (let i = 0; i < n; i++) {
    const b = budowaOsoby({ id: `t${i}` }, rola, ctx);
    W.push(b.wzrost); K.push(b.waga); B.push(b.bmi);
    const t = typSylwetki(b, rola === "zawodnik" || rola === "bramkarz", { wiek: ctx?.wiek, plec: ctx?.plec }); typy[t] = (typy[t] ?? 0) + 1; soma[b.somatotyp] = (soma[b.somatotyp] ?? 0) + 1;
  }
  return { w: st(W), k: st(K), b: st(B), typy, soma };
}
const top = (o: Record<string, number>, n = N) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} ${Math.round((100 * v) / n)}%`).join(", ");

console.log("═══ 1. Zawodnicy wg pozycji (Ekstraklasa, 26 lat, Polacy) ═══");
const CELE: Record<string, [number, number]> = { BR: [189, 192], SO: [185.5, 188.5], LO: [178, 181], DP: [181, 184], SP: [179, 181.5], OP: [175.5, 178.5], LS: [175, 178], NAP: [183, 186.5] };
let suma = 0, ile = 0;
for (const poz of ["BR", "SO", "LO", "DP", "SP", "OP", "LS", "NAP"]) {
  const p = probka(poz === "BR" ? "bramkarz" : "zawodnik", { pozycja: poz, poziom: 1, wiek: 26 });
  console.log(`  ${poz.padEnd(4)} wzrost ${f(p.w)} · waga ${f(p.k)} · BMI ${f(p.b)} · ${top(p.typy)}`);
  sprawdz(`średni wzrost ${poz}`, p.w.m, ...CELE[poz]); sprawdz(`BMI ${poz}`, p.b.m, 22.4, 23.8);
  const wagaPoz = { BR: 1, SO: 2, LO: 2, DP: 1, SP: 2, OP: 1, LS: 2, NAP: 1 }[poz]!; suma += p.w.m * wagaPoz; ile += wagaPoz;
}
console.log(`  → średnia ważona składem 1-4-4-2/4-3-3: ${(suma / ile).toFixed(1)} cm (cel: polscy piłkarze ~181–182)`); sprawdz("średnia drużyny", suma / ile, 180.5, 182.8);

console.log("\n═══ 2. Liga (środkowy pomocnik, 27 l.) — niższe ligi: szerszy rozrzut, wyższe BMI, „brzuszek” w B/C ═══");
let poprzBmi = 0;
for (const poziom of [1, 3, 5, 7, 8, 9]) {
  const p = probka("zawodnik", { pozycja: "SP", poziom, wiek: 29 });
  console.log(`  poziom ${poziom}: wzrost ${f(p.w)} · BMI ${f(p.b)} · ${top(p.typy)}`);
  if (p.b.m < poprzBmi - 0.05) blad(`BMI nie rośnie w dół piramidy (poziom ${poziom})`); poprzBmi = p.b.m;
  if (poziom === 9) { sprawdz("BMI klasa C", p.b.m, 24.5, 26.5); sprawdz("„z brzuszkiem” klasa C %", (100 * (p.typy["z brzuszkiem"] ?? 0)) / N, 8, 35); }
  if (poziom === 1) sprawdz("„z brzuszkiem” Ekstraklasa %", (100 * (p.typy["z brzuszkiem"] ?? 0)) / N, 0, 1);
}

console.log("\n═══ 3. Wiek: juniorzy rosną (skok 13–15 l.), weterani lekko tyją ═══");
let pw = 0;
for (const wiek of [13, 14, 15, 16, 17, 18, 19, 21, 25, 30, 34, 37]) {
  const p = probka("zawodnik", { pozycja: "SP", poziom: 3, wiek }, 2500);
  console.log(`  ${String(wiek).padStart(2)} l.: wzrost ${f(p.w)} · waga ${f(p.k)} · BMI ${p.b.m.toFixed(1)}`);
  if (p.w.m < pw - 0.1) blad(`wzrost maleje z wiekiem (${wiek} l.)`); pw = p.w.m;
}
{ // ten sam junior w kolejnych latach
  const t = [13, 14, 15, 16, 17, 18, 19, 20].map((w) => budowaOsoby({ id: "junior-x", dna: 123456 }, "zawodnik", { wiek: w, pozycja: "SO", poziom: 4 }));
  console.log(`  ten sam junior (SO): ${t.map((b, i) => `${13 + i} l. ${b.wzrost} cm/${Math.round(b.waga)} kg`).join(" → ")}`);
  for (let i = 1; i < t.length; i++) if (t[i].wzrost < t[i - 1].wzrost) blad("junior maleje");
}

console.log("\n═══ 4. Obcokrajowcy (napastnik, Ekstraklasa) ═══");
for (const kraj of ["Polska", "Holandia", "Serbia", "Hiszpania", "Brazylia", "Japonia", "Nigeria"]) {
  const p = probka("zawodnik", { pozycja: "NAP", poziom: 1, wiek: 26, kraj }, 2000);
  console.log(`  ${kraj.padEnd(10)} ${f(p.w)}`);
}

console.log("\n═══ 5. Pozostałe role ═══");
const ROLE: [string, RolaBudowy, Parameters<typeof budowaOsoby>[2], [number, number], [number, number]][] = [
  ["trener (50 l.)", "trener", { wiek: 50 }, [177.5, 181], [24.5, 27]],
  ["sztab (40 l.)", "sztab", { wiek: 40 }, [177.5, 180.5], [24.5, 27.5]],
  ["sędzia (34 l.)", "sedzia", { wiek: 34 }, [179.5, 182.5], [22.8, 24.2]],
  ["sędzina (30 l.)", "sedzia", { wiek: 30, plec: "k" }, [166, 170], [21, 23]],
  ["kibic m (40 l.)", "kibic", { wiek: 40 }, [177.5, 180.5], [25.5, 27.5]],
  ["kibic k (40 l.)", "kibic", { wiek: 40, plec: "k" }, [163.5, 166.5], [23.8, 25.8]],
  ["kibic dziecko (10 l.)", "kibic", { wiek: 10 }, [136, 146], [16.5, 19.5]],
  ["kibic nastolatek (15 l.)", "kibic", { wiek: 15 }, [165, 175], [19, 22]],
  ["ochrona/steward", "porzadkowy", { wiek: 35 }, [181.5, 185], [27.5, 30]],
  ["policjant", "policja", { wiek: 35 }, [180, 183], [25.5, 27.5]],
];
for (const [n, rola, ctx, cw, cb] of ROLE) {
  const p = probka(rola, ctx);
  console.log(`  ${n.padEnd(24)} wzrost ${f(p.w)} · waga ${f(p.k)} · BMI ${f(p.b)} · ${top(p.typy)}`);
  sprawdz(`${n} wzrost`, p.w.m, ...cw); sprawdz(`${n} BMI`, p.b.m, ...cb);
}

console.log("\n═══ 6. Determinizm i pierwszeństwo prawdziwych danych ═══");
{
  const a = budowaOsoby({ id: "z1", dna: 777 }, "zawodnik", { pozycja: "SO", poziom: 2, wiek: 27 });
  const b = budowaOsoby({ id: "z1", dna: 777 }, "zawodnik", { pozycja: "SO", poziom: 2, wiek: 27 });
  if (JSON.stringify(a) !== JSON.stringify(b)) blad("ta sama osoba — różne liczby");
  const c = budowaOsoby({ id: "z2", dna: 778 }, "zawodnik", { pozycja: "SO", poziom: 2, wiek: 27 });
  console.log(`  dna 777 → ${opisBudowy(a)} | dna 778 → ${opisBudowy(c)}`);
  const r = budowaOsoby({ id: "z1", dna: 777, wzrost: 194, waga: 88 }, "zawodnik", { pozycja: "SO" });
  if (r.wzrost !== 194 || r.waga !== 88) blad("prawdziwe dane nie mają pierwszeństwa");
  const r2 = budowaOsoby({ id: "z1", dna: 777, wzrost: 168 }, "zawodnik", { pozycja: "LS" });
  console.log(`  prawdziwe 194/88 → ${opisBudowy(r)} · tylko wzrost 168 → ${opisBudowy(r2)}`);
  const p = posturaZCiala(r); console.log(`  3D: postura.wzrost ${p.wzrost}, postura.budowa ${p.budowa} (profilWygladu(dna, rola, plec, posturaZCiala(b)))`);
  let unik = new Set<string>(); for (let i = 0; i < 2000; i++) { const x = budowaOsoby({ id: `u${i}` }, "zawodnik", { pozycja: "SP" }); unik.add(`${x.wzrost}/${x.waga}`); }
  console.log(`  różnorodność: ${unik.size}/2000 unikalnych par wzrost/waga`);
  if (unik.size < 1200) blad("za mało różnorodności");
}
console.log(`  prawdziwe dane (assets/budowa-realna): ${liczbaBudowRealnych()} wpisów`);

console.log("\n═══ 7. Wpływ na grę (czynniki fizyczne) ═══");
for (const [n, w, k] of [["wieża 196/92", 196, 92], ["stoper 188/83", 188, 83], ["przeciętny 181/76", 181, 76], ["mały technik 168/63", 168, 63], ["krępy 172/78", 172, 78], ["„brzuszek” 180/95", 180, 95], ["szczypiorek 190/72", 190, 72]] as [string, number, number][]) {
  const fz = czynnikiFizyczne({ wzrost: w, waga: k, bmi: k / (w / 100) ** 2 });
  console.log(`  ${n.padEnd(22)} powietrze ${fz.powietrze.toFixed(2).padStart(5)} · starcia ${fz.starcia.toFixed(2).padStart(5)} · zwrotność ${fz.zwrotnosc.toFixed(2).padStart(5)} · szybkość ${fz.szybkosc.toFixed(2).padStart(5)} · wytrzymałość ${fz.wytrzymalosc.toFixed(2).padStart(5)} · uraz ×${fz.ryzykoUrazu.toFixed(2)}`);
}

async function swiat() {
  console.log("\n═══ 8. Świat gry (nowaGra): pokrycie, rozkłady, korelacje z umiejętnościami ═══");
  const { nowaGra } = await import("../../src/engine/swiat");
  const { um, KOMP } = await import("../../src/engine/umiejetnosci");
  const { rocznyRozwojCiala, budowaTreneraKlubu, osobaTla, budowaSedziego } = await import("../../src/engine/budowaGra");
  // stałe ziarno: świat losuje umiejętności z Math.random, a korelacja z ok. 300 graczy Ekstraklasy waha się między światami o ±0,05
  // — próg raz na kilkadziesiąt uruchomień padał bez zmiany w kodzie; BUDOWA_ZIARNO=n sprawdza inny świat
  { let z = (+(process.env.BUDOWA_ZIARNO ?? 220)) >>> 0; Math.random = () => { z = (z + 0x6d2b79f5) >>> 0; let t = Math.imul(z ^ (z >>> 15), 1 | z); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const s = nowaGra("Tester budowy");
  const zs = Object.values(s.zawodnicy);
  const bez = zs.filter((z) => z.wzrost == null || z.waga == null).length;
  console.log(`  zawodników: ${zs.length}, bez wzrostu/wagi: ${bez}`); if (bez) blad("zawodnicy bez budowy");
  const realni = zs.filter((z) => z.realny);
  console.log(`  realni (Ekstraklasa→II liga): ${realni.length}`);
  const trenerzy = Object.values(s.kluby).filter((k) => k.trenerNazwisko);
  console.log(`  trenerzy klubów z budową: ${trenerzy.filter((k) => k.trenerWzrost).length}/${trenerzy.length} · trener gracza ${s.trenerWzrost} cm/${s.trenerWaga} kg`);
  const sedz = Object.values((s.sedziowie ?? {}) as Record<string, { wzrost?: number }[]>).flat();
  console.log(`  sędziowie puli z budową: ${sedz.filter((o) => o.wzrost).length}/${sedz.length}`);
  for (const poziom of [1, 2, 3, 5, 7, 9]) {
    const ids = new Set(Object.values(s.kluby).filter((k) => k.poziom === poziom).flatMap((k) => k.zawodnicy));
    const l = zs.filter((z) => ids.has(z.id) && z.wiek >= 19);
    if (!l.length) continue;
    const br = l.filter((z) => z.poz === "BR"), pole = l.filter((z) => z.poz !== "BR");
    const bmi = l.map((z) => z.waga! / (z.wzrost! / 100) ** 2);
    console.log(`  poziom ${poziom}: n=${l.length} · pole ${f(st(pole.map((z) => z.wzrost!)))} · BR ${st(br.map((z) => z.wzrost!)).m.toFixed(1)} · BMI ${st(bmi).m.toFixed(2)} ±${st(bmi).sd.toFixed(2)}`);
  }
  const ex = zs.filter((z) => z.klubId && s.kluby[z.klubId].poziom === 1 && z.poz !== "BR");
  const kor = (xs: number[], ys: number[]) => { const a = st(xs), b = st(ys); return xs.reduce((acc, x, i) => acc + (x - a.m) * (ys[i] - b.m), 0) / xs.length / (a.sd * b.sd); };
  // korelacja cząstkowa: w obrębie pozycji szczegółowej, umiejętność względem atrybutu jej grupy (bez efektu „lepszy gracz = wszystko wyżej”)
  const korPoz = (k: Parameters<typeof um>[1], wg: (z: (typeof ex)[number]) => number = (z) => z.wzrost!) => {
    const xs: number[] = [], ys: number[] = [];
    const grupy = new Map<string, typeof ex>(); for (const z of ex) { const p = z.pozS ?? z.poz; grupy.set(p, [...(grupy.get(p) ?? []), z]); }
    // odniesienie: podsumowanie grupy umiejętności (atrybut) — silnik zeruje średnią w grupie, więc budowa przesuwa umiejętności
    // WEWNĄTRZ grupy (wysoki: główki ↑ kosztem strzałów z dystansu; krępy: siła ↑ kosztem wytrzymałości) — bez dryfu OVR
    const gr = (Object.keys(KOMP) as (keyof typeof KOMP)[]).find((g) => k in KOMP[g])!;
    const res = (z: (typeof ex)[number]) => um(z, k) - (z.atrybuty?.[gr] ?? z.umiej);
    for (const g of grupy.values()) { if (g.length < 8) continue; const a = st(g.map(wg)), b = st(g.map(res)); for (const z of g) { xs.push((wg(z) - a.m) / (a.sd || 1)); ys.push((res(z) - b.m) / (b.sd || 1)); } }
    return kor(xs, ys);
  };
  const h = ex.map((z) => z.wzrost!);
  console.log(`  korelacja wzrostu (Ekstraklasa, pole, surowa) z główkami ${kor(h, ex.map((z) => um(z, "glow"))).toFixed(2)} — miesza pozycje i klasę zawodnika`);
  console.log(`  korelacja cząstkowa (w obrębie pozycji) wzrostu z: główki ${korPoz("glow").toFixed(2)}, skoczność ${korPoz("skocz").toFixed(2)}, siła ${korPoz("sila").toFixed(2)}, zwinność ${korPoz("zwin").toFixed(2)}, przyspieszenie ${korPoz("przysp").toFixed(2)}, drybling ${korPoz("dryb").toFixed(2)}`);
  console.log(`  korelacja cząstkowa wagi z: siła ${korPoz("sila", (z) => z.waga!).toFixed(2)}, równowaga ${korPoz("rown", (z) => z.waga!).toFixed(2)}, wytrzymałość ${korPoz("wytrz", (z) => z.waga!).toFixed(2)}`);
  if (korPoz("glow") < 0.25) blad("wzrost za słabo wpływa na główki");
  if (korPoz("zwin") > -0.1) blad("wysocy nie tracą zwinności");
  if (korPoz("sila", (z) => z.waga!) < 0.2) blad("masa za słabo wpływa na siłę");
  const zp = (k: string) => ex.filter((z) => (z.pozS ?? z.poz) === k);
  console.log(`  średni wzrost Ekstraklasy wg pozycji: ${["SO", "LO", "PO", "DP", "SP", "OP", "LS", "PS", "NAP"].map((k) => `${k} ${st(zp(k).map((z) => z.wzrost!)).m.toFixed(1)}`).join(" · ")}`);
  // rozwój: juniorzy rosną po roku
  const jun = zs.filter((z) => z.wiek <= 16).slice(0, 300); const przed = jun.map((z) => z.wzrost!);
  for (const z of jun) z.wiek++; rocznyRozwojCiala(s);
  const dz = jun.map((z, i) => z.wzrost! - przed[i]);
  console.log(`  rok rozwoju juniorów ≤16 l.: średnio +${st(dz).m.toFixed(1)} cm (max +${Math.max(...dz)})`);
  const k1 = trenerzy[0]; console.log(`  trener ${k1.trenerImie} ${k1.trenerNazwisko}: ${opisBudowy(budowaTreneraKlubu(k1), false)}`);
  const sg = sedz[0] as unknown as { imie: string; nazwisko: string }; if (sg) console.log(`  sędzia ${sg.imie} ${sg.nazwisko}: ${opisBudowy(budowaSedziego(sg), false)}`);
  for (let i = 0; i < 4; i++) { const o = osobaTla(i === 3 ? "porzadkowy" : "kibic", "Legia:Mecz1", i); console.log(`  tło #${i} (${i === 3 ? "steward" : "kibic"}): ${o.plec}, ${o.wiek} l. → ${opisBudowy(o.budowa, false, { wiek: o.wiek, plec: o.plec })}`); }
  const najw = [...ex].sort((a, b) => b.wzrost! - a.wzrost!).slice(0, 3).map((z) => `${z.imie} ${z.nazwisko} ${z.wzrost} cm${z.realny ? "" : " (DNA)"}`);
  const najn = [...ex].sort((a, b) => a.wzrost! - b.wzrost!).slice(0, 3).map((z) => `${z.imie} ${z.nazwisko} ${z.wzrost} cm${z.realny ? "" : " (DNA)"}`);
  console.log(`  najwyżsi w Ekstraklasie: ${najw.join(", ")} · najniżsi: ${najn.join(", ")}`);
}

(async () => {
  if (!argv.includes("--bez-swiata")) await swiat();
  console.log(bledy ? `\n✗ błędów: ${bledy}` : "\n✓ wszystkie kontrole OK");
  process.exit(bledy ? 1 : 0);
})();
