// Tester awatarów (npx tsx scripts/awatary/tester.ts [liczba_osób]): styl w czasie (fryzura i zarost etapami życia), tusza z wiekiem,
// determinizm, ciągłość (styl stały w obrębie etapu), realne rozkłady wg wieku i przykładowe życiorysy wyglądu.
import { dnaOsoby } from "../../src/engine/dna";
import { historiaStylu, starzenieTwarzy, stylWCzasie, FRYZURY_M, FRYZURY_K, ZAROSTY } from "../../src/engine/generatorStarzenia";
import { parametryTwarzy, kluczPortretu } from "../../src/ui/three/twarzParametry";
import { kartyOsoby, kluczKart } from "../../src/ui/three/twarz3d";
import { STYLE_KART, jestStylemKart, type StylKart } from "../../src/ui/three/wlosy/karty";

const N = Number(process.argv[2] ?? 2000);
let ok = 0, zle = 0;
const test = (nazwa: string, warunek: boolean, info = "") => { if (warunek) ok++; else { zle++; console.log(`✗ ${nazwa} ${info}`); } };
const pr = (x: number) => `${Math.round(x * 100)}%`;

// 1. determinizm i pamięć
for (let i = 0; i < 50; i++) { const d = dnaOsoby("zawodnik", "t" + i); test("determinizm stylu", JSON.stringify(stylWCzasie(d, 40)) === JSON.stringify(stylWCzasie(d, 40, {}))); }
// 2. ciągłość: w obrębie etapu nic się nie zmienia, liczba zmian w życiu rozsądna
let zmian = 0;
for (let i = 0; i < N; i++) {
  const d = dnaOsoby("zawodnik", "c" + i); const h = historiaStylu(d, 80);
  zmian += h.length - 1;
  for (let w = 14; w < 80; w++) { const a = stylWCzasie(d, w), b = stylWCzasie(d, w + 1); if (a.etap === b.etap) test("styl stały w etapie", a.fryzura === b.fryzura && (a.zarost === b.zarost || w === 16), `${d} ${w}`); }
}
console.log(`Etapy stylu: średnio ${(zmian / N).toFixed(1)} zmian fryzury/zarostu w życiu (14–80 l.)`);
test("liczba zmian stylu 3–12", zmian / N > 3 && zmian / N < 12, String(zmian / N));
// 3. rozkłady wg wieku (mężczyźni, Polska)
const udzial = (wiek: number, f: (s: ReturnType<typeof stylWCzasie>, d: number) => boolean, K = false) => { let n = 0; for (let i = 0; i < N; i++) { const d = dnaOsoby("zawodnik", "r" + i); if (f(stylWCzasie(d, wiek, { plec: K ? "K" : "M" }), d)) n++; } return n / N; };
const wasy25 = udzial(25, (s) => s.zarost === 6 || s.zarost === 5), wasy65 = udzial(65, (s) => s.zarost === 6 || s.zarost === 5);
const broda30 = udzial(30, (s) => s.zarost >= 2 && s.zarost <= 4), gladko70 = udzial(70, (s) => s.zarost === 0);
const golonaLysi = (() => { let n = 0, m = 0; for (let i = 0; i < N; i++) { const d = dnaOsoby("zawodnik", "r" + i); const S = starzenieTwarzy(d, 50); if (S.norwood < 4.5) continue; m++; const s = stylWCzasie(d, 50); if ([0, 1, 3].includes(s.fryzura)) n++; } return n / Math.max(1, m); })();
const dlugieK70 = udzial(70, (s) => s.fryzura === 10 || s.fryzura === 11, true), dlugieK22 = udzial(22, (s) => s.fryzura === 10 || s.fryzura === 11, true);
console.log(`Wąsy: 25 l. ${pr(wasy25)}, 65 l. ${pr(wasy65)} · broda w wieku 30 l. ${pr(broda30)} · gładko ogoleni 70 l. ${pr(gladko70)}`);
console.log(`Łysiejący (Norwood ≥ 4,5) w wieku 50 l.: krótko/maszynka/ogolona ${pr(golonaLysi)} · kobiety z długimi włosami: 22 l. ${pr(dlugieK22)}, 70 l. ${pr(dlugieK70)}`);
test("wąsy częstsze u starszych", wasy65 > wasy25 * 2);
test("łysiejący — krótkie włosy", golonaLysi > 0.9, pr(golonaLysi));
test("kobiety 70+ rzadko długie rozpuszczone", dlugieK70 < 0.25 && dlugieK22 > 0.5, `${pr(dlugieK22)} / ${pr(dlugieK70)}`);
// 4. tusza z wiekiem: czynni zawodnicy prawie bez zmian, działacze przybierają; ciągłość
let tz = 0, tp = 0;
for (let i = 0; i < N; i++) {
  const d = dnaOsoby("prezes", "p" + i); tz += starzenieTwarzy(d, 30, { rola: "zawodnik" }).tusza; tp += starzenieTwarzy(d, 60, { rola: "prezes" }).tusza;
  let pop = 0; for (let w = 20; w <= 85; w++) { const t = starzenieTwarzy(d, w, { rola: "prezes" }).tusza; test("tusza bez skoków", Math.abs(t - pop) < 0.06 || w === 20, `${w}`); pop = t; }
}
console.log(`Tusza twarzy (0..1): zawodnik 30 l. ${(tz / N).toFixed(2)}, prezes 60 l. ${(tp / N).toFixed(2)}`);
test("działacze tyją bardziej niż zawodnicy", tp / N > 3 * tz / N);
// 5. parametry twarzy: wersja w kluczu, kody poprawne
const o = { dna: dnaOsoby("trener", "x"), seed: "Jan Testowy", wiek: 50, kraj: "Polska", rola: "trener" as const };
test("klucz portretu ma wersję (co najmniej v14)", Number(/^v(\d+)/.exec(kluczPortretu(o))?.[1] ?? 0) >= 14); // wersja rośnie po każdej zmianie twarzy: stare obrazki w pamięci tracą ważność
for (let i = 0; i < 300; i++) { const p = parametryTwarzy({ dna: dnaOsoby("kibic", "k" + i), seed: `Osoba ${i}`, wiek: 14 + (i % 70), kraj: "Polska", rola: "kibic" }); test("kody fryzury/zarostu", (p.fryzura >= 0 && p.fryzura <= 7) || (p.fryzura >= 10 && p.fryzura <= 16)); test("zarost 0–6", p.zarost >= 0 && p.zarost <= 6); }
// 6. przykładowe życiorysy wyglądu
for (const [id, plec] of [["a1", "M"], ["a2", "M"], ["a3", "M"], ["a4", "K"], ["a5", "K"]] as const) {
  const d = dnaOsoby("zawodnik", id);
  const h = historiaStylu(d, 75, { plec });
  console.log(`${plec === "K" ? "Kobieta" : "Mężczyzna"} ${id}: ` + h.map((s) => `${s.odWieku.toFixed(0)} l. ${s.fryzura >= 10 ? FRYZURY_K[s.fryzura] : FRYZURY_M[s.fryzura]}${plec === "M" ? ", " + ZAROSTY[s.zarost] : ""}`).join(" → "));
}
// 6b. karty włosów (wlosy/karty.ts): każdy styl powstaje, jest deterministyczny, mieści się w limitach i nie wpada pod barki
{ const pokryte = new Set<string>(); let maxV = 0, maxVs = 0, maxMs = 0, n = 0;
  for (let i = 0; i < 6000 && pokryte.size < Object.keys(STYLE_KART).length; i++) {
    const K = i % 2 === 1; const kraj = i % 7 === 0 ? "Nigeria" : i % 11 === 0 ? "Brazylia" : "Polska";
    const p = parametryTwarzy({ dna: dnaOsoby(i % 3 ? "kibic" : "zawodnik", "kw" + i), seed: K ? `Anna K${i}` : `Jan K${i}`, wiek: 16 + (i % 55), kraj, rola: i % 3 ? "kibic" : "zawodnik", plec: K ? "K" : "M" });
    if (!jestStylemKart(p.fryzura3d) || pokryte.has(p.fryzura3d)) continue; pokryte.add(p.fryzura3d); n++;
    const t0 = performance.now(); const w = kartyOsoby(p)!; const ms = performance.now() - t0; const ws = kartyOsoby(p, 0.35)!;
    maxMs = Math.max(maxMs, ms); maxV = Math.max(maxV, w.nV); maxVs = Math.max(maxVs, ws.nV);
    test(`karty ${p.fryzura3d}: są wierzchołki`, w.nV > 0 && ws.nV > 0 && ws.nV < w.nV, `${w.nV}/${ws.nV}`);
    test(`karty ${p.fryzura3d}: indeksy w zakresie`, w.idx.every((x) => x < w.nV));
    let minY = 9; for (let j = 1; j < w.base.length; j += 3) minY = Math.min(minY, w.base[j]);
    test(`karty ${p.fryzura3d}: nie niżej niż barki`, minY > -0.42, minY.toFixed(3));
    const pamiec = kartyOsoby(p); test(`karty ${p.fryzura3d}: pamięć podręczna`, pamiec === w);
    test(`karty ${p.fryzura3d}: klucz zależy od LOD`, kluczKart(p) !== kluczKart(p, 0.35));
  }
  const brak = (Object.keys(STYLE_KART) as StylKart[]).filter((s) => !pokryte.has(s));
  test("wszystkie style kart występują u ludzi", brak.length === 0, brak.join(","));
  test("limit wierzchołków portretu (≤ 30 tys.)", maxV <= 30000, String(maxV)); test("limit wierzchołków w scenie (≤ 8 tys.)", maxVs <= 8000, String(maxVs));
  test("generowanie kart < 400 ms", maxMs < 400, maxMs.toFixed(0));
  console.log(`Karty włosów: ${n} stylów, maks. ${maxV} wierzch. (portret), ${maxVs} (scena), najdłużej ${maxMs.toFixed(0)} ms`); }
// 7. wydajność
const t0 = performance.now(); for (let i = 0; i < 3000; i++) stylWCzasie(dnaOsoby("kibic", "w" + i), 20 + (i % 60)); const us = (performance.now() - t0) / 3000 * 1000;
console.log(`stylWCzasie: ${us.toFixed(1)} µs/osobę (bez pamięci)`);
test("wydajność < 200 µs", us < 200);
console.log(`\n${ok}/${ok + zle} testów OK`);
if (zle) process.exitCode = 1;
