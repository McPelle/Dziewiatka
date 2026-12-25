// Tester P31/P33 (audyt listy 150, taktyka): plan trenera AI na wynik w meczu zmienia nie tylko nastawienie, ale też
// pressing, instrukcje i ustawienie — jednym mechanizmem (taktykaZespolu/planWynikuAI) w meczu symulowanym (mecz.ts:
// przebiegGoli + planyAISym) i na żywo / w tle (meczNaZywo.ts: planyAILive + tempoGoli).
//   npx tsx scripts/taktyka-p31/tester.ts
// P31 („brakują dwie instrukcje”): w repozytorium nie ma opisu, których dwóch instrukcji brakuje (RAPORT_SESJA6 i
// taktykaZespolu/README wymieniają 7 zrobionych) — tester sprawdza tylko istniejące 16 instrukcji (efekt ≠ 0, oba silniki).
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { autoSklad, zagrajMecz } from "../../src/engine/mecz";
import { formacjaAI } from "../../src/engine/sezon";
import { krokMinuty, rozpocznijMeczNaZywo, tempoGoli, type MeczLive } from "../../src/engine/meczNaZywo";
import { mnoznikPlanuAI, planyAISym, planyNaWynikAI, zastosujPlanyAI } from "../../src/engine/taktykaZespolu/planWynikuAI";
import { INSTRUKCJE_ZAW, NAST_MN } from "../../src/engine/taktyka";
import { efektInstrukcji } from "../../src/engine/taktykaZespolu/instrukcje";
import { taktykaMeczu } from "../../src/engine/taktykaZespolu/hakiMeczu";
import type { StanGry } from "../../src/engine/types";

let bledy = 0;
function ok(w: boolean, opis: string) { console.log(`${w ? "✓" : "✗"} ${opis}`); if (!w) bledy++; }

ustawZiarno(3131);
const s0 = nowaGra("Tester P33", SCIEZKI.find((x) => x.id === "krakow-i") ?? SCIEZKI[0]);
{ const l = s0.ligi[0]; if (!s0.mojKlub || !s0.kluby[s0.mojKlub]) s0.mojKlub = l.kluby[l.kluby.length - 1]; }
const klon = () => JSON.parse(JSON.stringify(s0)) as StanGry;
const pary = (s: StanGry, poziom: number) => { const l = s.ligi.find((x) => x.poziom === poziom) ?? s.ligi[0]; const k = l.kluby.filter((id) => id !== s.mojKlub); const out: [string, string][] = []; for (let i = 0; i + 1 < k.length; i += 2) out.push([k[i], k[i + 1]]); return out; };
const druzyna = (s: StanGry, a: string, b: string) => { const f = formacjaAI(a, s, b); return { klubId: a, sklad: autoSklad(s, a, f), formacja: f, nastawienie: "zrownowazone" as const }; };

// ——— 1. Plany trenerów AI: więcej niż nastawienie ———
console.log("\n1. Plan trenera AI na wynik — nastawienie, pressing, instrukcje, ustawienie");
{
  const s = klon(); let n = 0, zFormacja = 0, mnPrz = 0, mnProw = 0;
  for (const poz of [1, 3, 6]) for (const [a, b] of pary(s, poz)) {
    const A = druzyna(s, a, b), B = druzyna(s, b, a);
    const P = planyNaWynikAI(s, a, b, A.sklad, B.sklad, A.formacja, B.formacja); n++;
    if (P.prowadzimy.formacja || P.przegrywamy.formacja) zFormacja++;
    if (Math.abs(P.przegrywamy.mn.atak - 1) > 1e-6 || Math.abs(P.przegrywamy.mn.przeciek - 1) > 1e-6) mnPrz++;
    if (Math.abs(P.prowadzimy.mn.atak - 1) > 1e-6 || Math.abs(P.prowadzimy.mn.przeciek - 1) > 1e-6) mnProw++;
  }
  ok(n > 10 && mnPrz === n, `pressing wysoki planu „gonimy” ma efekt ≠ 0 u każdego trenera (${mnPrz}/${n})`);
  ok(mnProw === n, `pressing niski + instrukcje oszczędzające planu „bronimy” mają efekt ≠ 0 (${mnProw}/${n})`);
  ok(zFormacja > 0 && zFormacja < n, `elastyczni trenerzy zmieniają ustawienie w planie, uparci nie (${zFormacja}/${n})`);
}

// ——— 2. Ten sam plan i ten sam efekt w symulacji i na żywo ———
console.log("\n2. Symulacja = mecz na żywo: ten sam plan, ten sam mnożnik goli");
{
  const s = klon(); let zgodnePlany = 0, n = 0, zgodneMn = 0, nMn = 0, ponadNast = 0;
  for (const [a, b] of pary(s, 2).slice(0, 6)) {
    const A = druzyna(s, a, b), B = druzyna(s, b, a);
    const m = rozpocznijMeczNaZywo(s, a, b, { tlo: true, dom: { sklad: A.sklad, formacja: A.formacja, nastawienie: A.nastawienie }, gosc: { sklad: B.sklad, formacja: B.formacja, nastawienie: B.nastawienie } });
    krokMinuty(s, m); // 1. minuta: plany liczone z wyjściowych składów
    const pS = planyNaWynikAI(s, a, b, A.sklad, B.sklad, A.formacja, B.formacja), pSg = planyNaWynikAI(s, b, a, B.sklad, A.sklad, B.formacja, A.formacja);
    n++; if (JSON.stringify(m.dom.planyAI) === JSON.stringify(pS) && JSON.stringify(m.gosc.planyAI) === JSON.stringify(pSg)) zgodnePlany++;
    // scenariusz: 70', gospodarz przegrywa 0:1 — mnożnik goli z tempoGoli (na żywo) vs planyAISym (symulacja)
    for (const [gd, gg, t] of [[0, 1, 70], [1, 0, 85]] as const) {
      const ml = JSON.parse(JSON.stringify(m)) as MeczLive; ml.min = t; ml.polowa = 2; ml.gd = gd; ml.gg = gg;
      ml.dom.planyAI = JSON.parse(JSON.stringify(pS)); ml.gosc.planyAI = JSON.parse(JSON.stringify(pSg));
      const [d0, g0] = tempoGoli(s, ml);
      zastosujPlanyAI(ml.dom, gd - gg, t); zastosujPlanyAI(ml.gosc, gg - gd, t);
      const zmFormacji = ml.dom.formacja !== m.dom.formacja || ml.gosc.formacja !== m.gosc.formacja;
      const [d1, g1] = tempoGoli(s, ml);
      const cb = planyAISym(s, A, B)!; let r: [number, number] = [1, 1];
      for (let k = 1; k <= t; k++) r = cb(k, k < t ? 0 : gd, k < t ? 0 : gg);
      const nast = (ml.dom.nastawienie !== m.dom.nastawienie || ml.gosc.nastawienie !== m.gosc.nastawienie);
      const tylkoNast = NAST_MN[ml.dom.nastawienie].swoje * NAST_MN[ml.gosc.nastawienie].rywala / (NAST_MN[m.dom.nastawienie].swoje * NAST_MN[m.gosc.nastawienie].rywala);
      if (nast && Math.abs(r[0] - tylkoNast) > 1e-4) ponadNast++;
      if (!zmFormacji) { nMn++; if (Math.abs(d1 / d0 - r[0]) < 1e-9 && Math.abs(g1 / g0 - r[1]) < 1e-9) zgodneMn++; else console.log(`   ${a}-${b} ${gd}:${gg} ${t}': na żywo ${(d1 / d0).toFixed(5)}/${(g1 / g0).toFixed(5)}, symulacja ${r[0].toFixed(5)}/${r[1].toFixed(5)}`); }
    }
  }
  ok(zgodnePlany === n, `ten sam plan trenera AI w meczu na żywo i w symulacji (${zgodnePlany}/${n})`);
  ok(nMn > 0 && zgodneMn === nMn, `ten sam mnożnik goli planu (nastawienie, pressing, instrukcje) na żywo i w symulacji (${zgodneMn}/${nMn})`);
  ok(ponadNast > 0, `efekt planu w meczu ≠ samo nastawienie (${ponadNast} scenariuszy)`);
}

// ——— 3. AI w prawdziwych meczach zmienia więcej niż nastawienie ———
console.log("\n3. Mecze na żywo / w tle: trener AI w trakcie meczu zmienia pressing, instrukcje, ustawienie");
{
  const s = klon(); let mecze = 0, plany = 0, formacje = 0, pressing = 0;
  for (const [a, b] of pary(s, 4)) {
    ustawZiarno(900 + mecze);
    const m = rozpocznijMeczNaZywo(s, a, b, {});
    const f0 = { dom: m.dom.formacja, gosc: m.gosc.formacja };
    let n = 0; let bylPlan = false, bylaFormacja = false;
    while (!m.koniec && n++ < 400) {
      krokMinuty(s, m);
      for (const z of [m.dom, m.gosc]) if (z.planyAI?.akt) { bylPlan = true; const p = z.planyAI.akt === "prow" ? z.planyAI.prowadzimy : z.planyAI.przegrywamy; if (p.formacja && z.formacja === p.formacja) bylaFormacja = true; }
      if (m.komentarz.some((k) => /plan „(gonimy|bronimy)/.test(k.tekst) && /pressing/.test(k.tekst))) pressing++;
    }
    mecze++; if (bylPlan) plany++; if (bylaFormacja || m.dom.formacja !== f0.dom || m.gosc.formacja !== f0.gosc) formacje++;
  }
  ok(plany > mecze / 3, `plan na wynik wchodzi w życie w większości meczów (${plany}/${mecze})`);
  ok(formacje > 0, `trener AI przestawia ustawienie wg planu (${formacje}/${mecze} meczów)`);
  ok(pressing > 0, "relacja pokazuje plan z pressingiem i instrukcjami (nie tylko nastawienie)");
}

// ——— 4. Instrukcje indywidualne (P31): efekt ≠ 0, oba silniki tym samym planem ———
console.log("\n4. Instrukcje indywidualne (P31) — efekt i jeden plan dla obu silników");
{
  const s = klon(); const [a, b] = pary(s, 1)[0]; const A = druzyna(s, a, b), B = druzyna(s, b, a);
  const xi = A.sklad.map((id) => s.zawodnicy[id]), xr = B.sklad.map((id) => s.zawodnicy[id]);
  const kody = ["zaPlecy", "doNogi", "pressWyzwalacz", "trzymajSzerokosc", "wracaj"];
  let zEfektem = 0;
  for (const k of kody) { const z = xi.find((p) => INSTRUKCJE_ZAW.find((d) => d.kod === k)?.dla.includes(p.poz)); if (!z) continue; const e = efektInstrukcji(xi, xr, { [z.id]: [k] }, {}, 1, false); if (Math.abs(e.atak - 1) + Math.abs(e.przeciek - 1) + Math.abs(e.zmeczenie - 1) + Math.abs(e.rozny - 1) > 1e-6) zEfektem++; }
  ok(zEfektem === kody.length, `instrukcje sesji 6 mają efekt ≠ 0 (${zEfektem}/${kody.length})`);
  const tS = taktykaMeczu(s, a, b, A.sklad, B.sklad);
  const m = rozpocznijMeczNaZywo(s, a, b, { tlo: true, dom: { sklad: A.sklad, formacja: A.formacja, nastawienie: A.nastawienie }, gosc: { sklad: B.sklad, formacja: B.formacja, nastawienie: B.nastawienie } });
  const tL = taktykaMeczu(s, a, b, m.dom.naBoisku, m.gosc.naBoisku);
  ok(JSON.stringify(tS) === JSON.stringify(tL), "te same instrukcje i ten sam efekt w symulacji i na żywo");
}

// ——— 5. Determinizm ———
console.log("\n5. Determinizm z ziarna");
{
  const wyniki = (): string => { const s = klon(); const out: string[] = [];
    for (const [a, b] of pary(s, 3).slice(0, 4)) { ustawZiarno(77); const w = zagrajMecz(s, druzyna(s, a, b), druzyna(s, b, a), true); out.push(`${w.gd}:${w.gg}`);
      ustawZiarno(78); const m = rozpocznijMeczNaZywo(s, a, b, { tlo: true }); let n = 0; while (!m.koniec && n++ < 400) krokMinuty(s, m); out.push(`${m.gd}:${m.gg}|${m.dom.formacja}|${m.gosc.formacja}|${m.dom.planyAI?.akt}|${m.gosc.planyAI?.akt}`); }
    return out.join(","); };
  const w1 = wyniki(), w2 = wyniki();
  ok(w1 === w2, `to samo ziarno → te same wyniki i plany (symulacja i na żywo): ${w1.slice(0, 80)}…`);
}

console.log(bledy ? `\n✗ błędów: ${bledy}` : "\nOK — P33: plan trenera AI na wynik jednym mechanizmem w symulacji i na żywo");
process.exit(bledy ? 1 : 0);
