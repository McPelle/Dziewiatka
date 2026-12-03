// Tester reguł generatora starzenia (bez WebGL): determinizm, monotoniczność siwienia/łysienia/zmarszczek, brak skoków,
// juniorzy rosną, spójność kariery (zawodnik → trener to ta sama osoba), wygląd ze zdjęcia nietknięty, statystyki populacji
// (porównanie z danymi), KAŻDY typ postaci przechodzi przez generator, wydajność.
//   npx tsx scripts/starzenie/tester.ts
import fs from "node:fs"; import path from "node:path";
import { dnaOsoby, dnaTla, profilWygladu, type RolaOsoby } from "../../src/engine/dna";
import { budowaOsoby } from "../../src/engine/budowa";
import { osobaTla } from "../../src/engine/budowaGra";
import { genyStarzenia, starzenieTwarzy, starzenieCiala, starzenieOsoby, wiekDomyslny, wiekTla, wiekKibicaZUlamka, ulamekTla, wiekWDniu, przedzialWieku, rolaWZyciu, osobaWEpoce, TYPY_POSTACI, starzenieOdWygladu } from "../../src/engine/generatorStarzenia";
import { parametryTwarzy, kluczPortretu } from "../../src/ui/three/twarzParametry";

let bledy = 0, testy = 0;
const ok = (w: boolean, opis: string) => { testy++; if (!w) { bledy++; console.log("  ✗ " + opis); } };
const proc = (x: number) => `${(x * 100).toFixed(0)}%`;
const N = 1500;
const dnaN = (i: number) => dnaOsoby("zawodnik", "tester-starzenia-" + i);

console.log("1. Determinizm");
{
  const a = JSON.stringify(starzenieTwarzy(dnaN(1), 47.5, { plec: "M" })), g = JSON.stringify(genyStarzenia(dnaN(1)));
  for (let i = 2; i < 5000; i++) starzenieTwarzy(dnaN(i), 33, {}); // wypłukanie pamięci podręcznej
  ok(JSON.stringify(starzenieTwarzy(dnaN(1), 47.5, { plec: "M" })) === a, "ten sam wynik po wypłukaniu pamięci");
  ok(JSON.stringify(genyStarzenia(dnaN(1))) === g, "te same geny");
  const p1 = JSON.stringify(parametryTwarzy({ dna: dnaN(7), seed: "Jan Kowalski", wiek: 52, rola: "trener" }));
  ok(JSON.stringify(parametryTwarzy({ dna: dnaN(7), seed: "Jan Kowalski", wiek: 52, rola: "trener" })) === p1, "parametryTwarzy deterministyczne");
}

console.log("2. Monotoniczność i brak skoków (14–88 lat co 0,25 roku, " + N + " osób × 2 płcie)");
{
  const pola: [string, (s: ReturnType<typeof starzenieTwarzy>) => number, 1 | -1, number][] = [
    ["siwizna", (s) => s.siwizna, 1, 0.04], ["siwiznaZarostu", (s) => s.siwiznaZarostu, 1, 0.03], ["siwiznaBrwi", (s) => s.siwiznaBrwi, 1, 0.03],
    ["norwood", (s) => s.norwood, 1, 0.15], ["zakola", (s) => s.zakola, 1, 0.07], ["lysina", (s) => s.lysina, 1, 0.05], ["linia", (s) => s.linia, 1, 0.02],
    ["gestosc", (s) => s.gestosc, -1, 0.02], ["czolo", (s) => s.zmarszczki.czolo, 1, 0.04], ["kurze", (s) => s.zmarszczki.kurze, 1, 0.04], ["bruzdy", (s) => s.zmarszczki.bruzdy, 1, 0.04],
    ["szyja", (s) => s.zmarszczki.szyja, 1, 0.04], ["plamy", (s) => s.plamy, 1, 0.04], ["opadanie", (s) => s.opadanie, 1, 0.04], ["wory", (s) => s.wory, 1, 0.04],
    ["dojrzalosc", (s) => s.dojrzalosc, 1, 0.04], ["zarost", (s) => s.zarost, 1, 0.06], ["stary", (s) => s.morfy.stary, 1, 0.02],
  ];
  const zle: Record<string, number> = {}, skok: Record<string, number> = {};
  for (let i = 0; i < N; i++) for (const plec of ["M", "K"] as const) {
    let pop: ReturnType<typeof starzenieTwarzy> | null = null;
    for (let w = 14; w <= 88; w += 0.25) {
      const s = starzenieTwarzy(dnaN(i), w, { plec, rola: "inna" });
      if (pop) for (const [n, f, kier, maks] of pola) { const d = (f(s) - f(pop)) * kier; if (d < -1e-9) zle[n] = (zle[n] ?? 0) + 1; if (Math.abs(d) > maks) skok[n] = Math.max(skok[n] ?? 0, Math.abs(d)); }
      pop = s;
    }
  }
  for (const [n] of pola) { ok(!zle[n], `${n}: monotoniczne (naruszeń: ${zle[n] ?? 0})`); ok(!skok[n], `${n}: bez skoków (maks. krok ${skok[n]?.toFixed(3) ?? "ok"})`); }
  // ciało: postawa i chód monotoniczne
  let zleC = 0;
  for (let i = 0; i < 300; i++) { let p = starzenieCiala(dnaN(i), 20, { rola: "trener" }); for (let w = 20.5; w <= 90; w += 0.5) { const c = starzenieCiala(dnaN(i), w, { rola: "trener" }); if (c.garb < p.garb - 1e-9 || c.tempo > p.tempo + 1e-9 || c.krok > p.krok + 1e-9) zleC++; p = c; } }
  ok(zleC === 0, `ciało: garb rośnie, tempo i krok maleją (naruszeń: ${zleC})`);
  const mlody = starzenieCiala(dnaN(3), 25, { rola: "zawodnik" }), czynny35 = starzenieCiala(dnaN(3), 36, { rola: "zawodnik" });
  ok(mlody.garb === 0 && Math.abs(czynny35.tempo - 1) < 1e-9, "czynny zawodnik — bez zmian ruchu (mecz bez wpływu)");
}

console.log("3. Juniorzy rosną i dojrzewają (14 → 21)");
{
  let maleje = 0, sumaPrzyrostu = 0, bezZarostu14 = 0, zZarostem21 = 0;
  for (let i = 0; i < 600; i++) {
    let pop = 0;
    for (let w = 14; w <= 21; w++) { const b = budowaOsoby({ id: "junior-" + i, dna: dnaN(i) }, "zawodnik", { wiek: w }); if (w > 14 && b.wzrost < pop - 0.01) maleje++; if (w === 21) sumaPrzyrostu += b.wzrost - budowaOsoby({ id: "junior-" + i, dna: dnaN(i) }, "zawodnik", { wiek: 14 }).wzrost; pop = b.wzrost; }
    if (starzenieTwarzy(dnaN(i), 14, { plec: "M" }).zarost < 0.12) bezZarostu14++;
    if (starzenieTwarzy(dnaN(i), 21, { plec: "M" }).zarost > 0.5) zZarostem21++;
  }
  ok(maleje === 0, `wzrost juniora nie maleje (przypadków: ${maleje})`);
  console.log(`   średni przyrost wzrostu 14→21: ${(sumaPrzyrostu / 600).toFixed(1)} cm; bez zarostu w wieku 14: ${proc(bezZarostu14 / 600)}; z zarostem w wieku 21: ${proc(zZarostem21 / 600)}`);
  ok(bezZarostu14 / 600 > 0.85 && zZarostem21 / 600 > 0.6, "zarost pojawia się z wiekiem");
  const d14 = starzenieTwarzy(dnaN(5), 14, {}).dojrzalosc, d25 = starzenieTwarzy(dnaN(5), 25, {}).dojrzalosc;
  ok(d14 < 0.4 && d25 > 0.95, `rysy dojrzewają (14 l.: ${d14.toFixed(2)}, 25 l.: ${d25.toFixed(2)})`);
}

console.log("4. Statystyki populacji (mężczyźni) — porównanie z danymi");
{
  const st = (w: number, f: (s: ReturnType<typeof starzenieTwarzy>) => boolean) => { let n = 0; for (let i = 0; i < N; i++) if (f(starzenieTwarzy(dnaN(i), w, { plec: "M" }))) n++; return n / N; };
  const n25 = st(25, (s) => s.norwood >= 3), n45 = st(45, (s) => s.norwood >= 3), n70 = st(70, (s) => s.norwood >= 3), nigdy = st(80, (s) => s.norwood < 2);
  console.log(`   Norwood ≥ III: 25 l. ${proc(n25)} (dane: ~16% w 18–29), 45 l. ${proc(n45)} (dane: ~53% w 40–49), 70 l. ${proc(n70)}; prawie bez łysienia w 80 l.: ${proc(nigdy)}`);
  ok(n25 > 0.08 && n25 < 0.28 && n45 > 0.4 && n45 < 0.65, "łysienie w zakresie danych (Rhodes 1998)");
  const s35 = st(35, (s) => s.siwizna > 0.02), s50 = st(50, (s) => s.siwizna > 0.5), s70 = st(70, (s) => s.siwizna > 0.5);
  console.log(`   siwe włosy: pierwsze w 35 l. ${proc(s35)}, ponad połowa siwa w 50 l. ${proc(s50)} (dane: 6–23%), w 70 l. ${proc(s70)}`);
  ok(s50 > 0.05 && s50 < 0.35 && s70 > 0.5, "siwienie w zakresie danych (Panhard 2012)");
  const zb = st(45, (s) => s.siwiznaZarostu > s.siwizna);
  console.log(`   broda bardziej siwa niż włosy w 45 l.: ${proc(zb)}`);
  const kob = (() => { let n = 0; for (let i = 0; i < N; i++) if (starzenieTwarzy(dnaN(i), 55, { plec: "K" }).siwizna < 0.2) n++; return n / N; })();
  console.log(`   kobiety w 55 l. bez widocznej siwizny (farbowanie): ${proc(kob)}`);
  const pal = (() => { let n = 0; for (let i = 0; i < N; i++) if (genyStarzenia(dnaN(i)).palenie > 0) n++; return n / N; })();
  console.log(`   palacze (mężczyźni): ${proc(pal)} (Polska ~28%)`);
}

console.log("5. Spójność kariery i epoki (to samo DNA)");
{
  let zmiany = 0;
  for (let i = 0; i < 500; i++) {
    const a = profilWygladu(dnaN(i), "zawodnik").detale, b = profilWygladu(dnaN(i), "trener").detale, c = profilWygladu(dnaN(i), "prezes").detale;
    if (a.fryzura !== b.fryzura || a.zarost !== b.zarost || a.lysienieGen !== b.lysienieGen || a.fryzura !== c.fryzura) zmiany++;
  }
  ok(zmiany === 0, `piłkarz → trener/prezes: ta sama fryzura, zarost, geny (zmian: ${zmiany})`);
  const z = starzenieTwarzy(dnaN(11), 30, { rola: "zawodnik" }), t = starzenieTwarzy(dnaN(11), 30, { rola: "trener" });
  ok(z.siwizna === t.siwizna && z.norwood === t.norwood, "siwizna i Norwood nie zależą od roli");
  ok(rolaWZyciu(16, "trener") === "junior" && rolaWZyciu(27, "trener") === "zawodnik" && rolaWZyciu(45, "trener") === "trener", "droga życia: junior → zawodnik → trener");
  const leg = osobaWEpoce({ wiek: 68, rola: "trener" as RolaOsoby }, 2026, 1986);
  ok(leg.wiek === 28 && leg.rola === "zawodnik", `legenda w muzeum z epoki 1986: ${leg.wiek} l., ${leg.rola}`);
  ok(wiekWDniu("15.08.1990", "14.08.2026") === 35 && wiekWDniu("15.08.1990", "15.08.2026") === 36, "wiek w dniu gry (urodziny)");
  ok(przedzialWieku(30.2) === przedzialWieku(30.9) && przedzialWieku(30.9) !== przedzialWieku(31.0), "przedział wieku = pełne lata");
  const k1 = kluczPortretu({ dna: 5, seed: "A B", wiek: 30 }), k2 = kluczPortretu({ dna: 5, seed: "A B", wiek: 31 });
  ok(k1 !== k2 && kluczPortretu({ dna: 5, seed: "A B", wiek: 30 }) === k1, "klucz portretu zmienia się po urodzinach, nie co dzień");
}

console.log("6. Wygląd ze zdjęcia gracza (moduł wizerunku) — bez siwienia/łysienia z DNA");
{
  let siwi = 0, lysi = 0;
  for (let i = 0; i < 300; i++) {
    const p = parametryTwarzy({ dna: dnaN(i), seed: "Trener Gracza", wiek: 62, rola: "trener", cechy: { skora: 1, wlosy: 1, stylWlosow: 0, zarost: 1 } });
    if (p.siwizna > 0 || (p.starzenie?.siwZarostu ?? 0) > 0) siwi++; if (p.lysina > 0 || p.zakola > 0) lysi++;
  }
  ok(siwi === 0 && lysi === 0, `osoba ze zdjęciem (62 l.) nie siwieje i nie łysieje z DNA (siwych: ${siwi}, łysych: ${lysi})`);
  const S = starzenieTwarzy(dnaN(3), 60, {}), S0 = starzenieTwarzy(dnaN(3), 40, {}), w = starzenieOdWygladu(S, S0);
  ok(w.siwizna <= S.siwizna && w.siwizna === Math.max(0, S.siwizna - S0.siwizna), "opcja „postarzaj”: przyrost od punktu zerowego");
}

console.log("7. Każdy typ postaci przechodzi przez generator");
{
  const korzen = path.resolve(__dirname, "../..");
  const czyt = (f: string) => { try { return fs.readFileSync(path.join(korzen, f), "utf8"); } catch { return ""; } };
  const haki: [string, RegExp, string][] = [
    ["src/ui/three/twarzParametry.ts", /starzenieTwarzy\(dna, wiek/, "twarz (portrety 2D/3D, twarze modeli w scenach)"],
    ["src/ui/three/twarz3d.ts", /uStarz/, "shader portretu (regiony zmarszczek, siwizna brody/brwi)"],
    ["src/ui/three/twarzModelu.ts", /parametryTwarzy\(/, "twarze modeli 3D (mecz, ławka, szatnia, konferencja…)"],
    ["src/ui/three/pilkarzModel.ts", /starzenieCiala\(/, "ciało (postawa, chód — studio ruchu)"],
    ["src/engine/budowaGra.ts", /wiekTla\(/, "osoby tła (kibic, steward, policja)"],
    ["src/ui/three/zasoby/kibic3d.ts", /GLSL_STARZENIE_KIBICA/, "tłum na trybunach"],
  ];
  for (const [f, re, opis] of haki) ok(re.test(czyt(f)), `hak: ${f} — ${opis}`);
  const wiersze: string[] = [];
  for (const t of TYPY_POSTACI) {
    const tlo = t.rola === "kibic" || t.rola === "steward" || t.rola === "policjant";
    const dna = tlo ? dnaTla(t.rola, "tester", 7) : dnaOsoby(t.rola, "tester-" + t.typ);
    const wiek = wiekDomyslny(dna, t.rola);
    const S = starzenieOsoby({ dna, wiek, rola: t.rola });
    const p = t.drogi.includes("twarz") ? parametryTwarzy({ dna, seed: tlo ? `${t.rola}-tester` : "Jan Testowy", rola: t.rola }) : null;
    const przeszla = !p || (p.wiek === wiek && Math.abs(p.siwizna - starzenieTwarzy(dna, wiek, { plec: p.plec, rola: t.rola, ciemna: 0 }).siwizna) < 0.6 && p.starzenie != null);
    ok(przeszla, `typ „${t.typ}”: twarz z generatora (wiek ${wiek})`);
    const brak = t.gdzie.filter((f) => !fs.existsSync(path.join(korzen, f)));
    ok(brak.length === 0, `typ „${t.typ}”: miejsca tworzenia istnieją (${brak.join(", ")})`);
    wiersze.push(`   ${t.typ.padEnd(62)} ${String(wiek).padStart(2)} l.  siw ${proc(S.twarz.siwizna).padStart(4)}  N${S.twarz.norwood.toFixed(1)}  zm ${S.twarz.zmarszczkiOgolne.toFixed(2)}  garb +${S.cialo.garb.toFixed(3)}  tempo ×${S.cialo.tempo.toFixed(2)}  [${t.drogi.join("+")}]`);
  }
  console.log(wiersze.join("\n"));
  // spójność osób tła: ciało (osobaTla) = twarz (parametryTwarzy) = tłum (GLSL: wiek z ułamka DNA)
  let niespojne = 0;
  for (let i = 0; i < 400; i++) for (const [rb, r] of [["kibic", "kibic"], ["porzadkowy", "steward"], ["policja", "policjant"]] as const) {
    const o = osobaTla(rb, "Lech:mecz", i), p = parametryTwarzy({ dna: o.dna, seed: `${r}-${i}`, rola: r });
    if (o.wiek !== wiekTla(o.dna, r) || (o.wiek >= 14 && p.wiek !== o.wiek) || (p.plec === "K") !== (o.plec === "k")) niespojne++;
    if (r === "kibic" && wiekKibicaZUlamka(ulamekTla(o.dna)) !== o.wiek) niespojne++;
  }
  ok(niespojne === 0, `osoby tła: ten sam wiek i płeć dla ciała, twarzy i tłumu (niespójnych: ${niespojne})`);
}

console.log("8. Wydajność");
{
  let t = performance.now();
  for (let i = 0; i < 20000; i++) starzenieTwarzy(dnaN(i % 3000) ^ i, 20 + (i % 60), { plec: "M" });
  const tS = (performance.now() - t) / 20000 * 1000;
  t = performance.now();
  for (let i = 0; i < 3000; i++) parametryTwarzy({ dna: dnaN(i), seed: "Jan Nowak", wiek: 20 + (i % 50), rola: "zawodnik" });
  const tP = (performance.now() - t) / 3000 * 1000;
  console.log(`   starzenieTwarzy: ${tS.toFixed(1)} µs/osobę (bez pamięci), parametryTwarzy: ${tP.toFixed(1)} µs/osobę — liczone raz przy tworzeniu postaci/portretu, nie co klatkę`);
  ok(tS < 200 && tP < 2000, "koszt pomijalny");
}

console.log(`\n${testy - bledy}/${testy} testów OK${bledy ? ` — BŁĘDÓW: ${bledy}` : ""}`);
process.exit(bledy ? 1 : 0);
