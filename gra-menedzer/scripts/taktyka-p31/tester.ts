// Tester P31/P33 (audyt listy 150, taktyka): plan trenera AI na wynik w meczu zmienia nie tylko nastawienie, ale też
// pressing, instrukcje i ustawienie — jednym mechanizmem (taktykaZespolu/planWynikuAI) w meczu symulowanym (mecz.ts:
// przebiegGoli + planyAISym) i na żywo / w tle (meczNaZywo.ts: planyAILive + tempoGoli).
//   npx tsx scripts/taktyka-p31/tester.ts
// P31 („więcej instrukcji indywidualnych”): dwie brakujące instrukcje — „nie wdawaj się w pojedynki” i wyjście bramkarza
// (wysoko / normalnie / zostań na linii) — sekcja 6: efekt ≠ 0, ten sam w symulacji i na żywo, AI i AUTO, determinizm, zapis.
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { autoSklad, zagrajMecz } from "../../src/engine/mecz";
import { formacjaAI } from "../../src/engine/sezon";
import { krokMinuty, rozpocznijMeczNaZywo, tempoGoli, type MeczLive } from "../../src/engine/meczNaZywo";
import { mnoznikPlanuAI, planyAISym, planyNaWynikAI, zastosujPlanyAI } from "../../src/engine/taktykaZespolu/planWynikuAI";
import { INSTRUKCJE_ZAW, NAST_MN } from "../../src/engine/taktyka";
import { dobierzInstrukcje, efektInstrukcji, rel, WYJSCIA_BR, wyjsciaWzgledemTypowego } from "../../src/engine/taktykaZespolu/instrukcje";
import { narzedziaKlubu, planZespolu } from "../../src/engine/taktykaZespolu/plan";
import { zastosujAutoZespolu } from "../../src/engine/taktykaZespolu/auto";
import { intencjaTaktyczna3D } from "../../src/engine/taktykaZespolu/mecz3d";
import * as Z from "../../src/ui/zapis";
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

// ——— 6. Nowe instrukcje P31: „nie wdawaj się w pojedynki”, wyjście bramkarza ———
console.log("\n6. „Nie wdawaj się w pojedynki” i wyjście bramkarza (wysoko / normalnie / na linii)");
{
  const s = klon(); const NOWE = ["bezPojedynkow", "brWysoko", "brNaLinii"];
  const [a, b] = pary(s, 1)[0]; const A = druzyna(s, a, b), B = druzyna(s, b, a);
  const xi = A.sklad.map((id) => s.zawodnicy[id]), xr = B.sklad.map((id) => s.zawodnicy[id]);
  const br = xi.find((z) => z.poz === "BR")!, pol = xi.find((z) => z.poz === "POM")!;
  const e0 = efektInstrukcji(xi, xr, {}, {}, 1, false);
  const eP = efektInstrukcji(xi, xr, { [pol.id]: ["bezPojedynkow"] }, {}, 1, false);
  const eW = efektInstrukcji(xi, xr, { [br.id]: ["brWysoko"] }, {}, 1, false), eL = efektInstrukcji(xi, xr, { [br.id]: ["brNaLinii"] }, {}, 1, false);
  ok(eP.kartki < e0.kartki && (Math.abs(eP.atak - 1) > 1e-6 || Math.abs(eP.przeciek - 1) > 1e-6), `pojedynki: mniej kartek (${eP.kartki.toFixed(3)}), atak ${eP.atak.toFixed(4)}, przeciek ${eP.przeciek.toFixed(4)}`);
  ok(Math.abs(eW.przeciek - 1) > 1e-6 && Math.abs(eL.przeciek - 1) > 1e-6 && eW.przeciek !== eL.przeciek, `bramkarz: wysoko ${eW.przeciek.toFixed(4)}, na linii ${eL.przeciek.toFixed(4)} (≠ 1)`);
  // sens: bramkarz dobry w wyjściach zyskuje na „wysoko” względem „na linii”, słaby — odwrotnie
  const bramkarze = Object.values(s.zawodnicy).filter((z) => z.poz === "BR" && z.klubId);
  const dobry = bramkarze.sort((x, y) => rel(y, WYJSCIA_BR) - rel(x, WYJSCIA_BR) || (x.id < y.id ? -1 : 1))[0], slaby = bramkarze[bramkarze.length - 1];
  const prz = (g: typeof br, k: string) => efektInstrukcji([g, ...xi.filter((z) => z.poz !== "BR")], xr, { [g.id]: [k] }, {}, 1, false).przeciek;
  ok(prz(dobry, "brWysoko") < prz(dobry, "brNaLinii") && prz(slaby, "brNaLinii") < prz(slaby, "brWysoko"), `dobry w wyjściach (${rel(dobry, WYJSCIA_BR).toFixed(2)}) → wysoko lepiej; słaby (${rel(slaby, WYJSCIA_BR).toFixed(2)}) → na linii lepiej`);
  // AI (trener klubu) i AUTO dobierają je wg cech — liczba klubów z każdą instrukcją
  const uzycie: Record<string, number> = Object.fromEntries(NOWE.map((k) => [k, 0])); let kluby = 0, sens = 0, nBR = 0;
  for (const l of s.ligi) for (const [x, y] of pary(s, l.poziom)) {
    const X = druzyna(s, x, y), Y = druzyna(s, y, x); const xX = X.sklad.map((id) => s.zawodnicy[id]), xY = Y.sklad.map((id) => s.zawodnicy[id]);
    const p = planZespolu(s, x, xX, xY); kluby++;
    for (const k of NOWE) if (Object.values(p.instr).some((l2) => l2.includes(k))) uzycie[k]++;
    const g = xX.find((z) => z.poz === "BR"); if (g && p.instr[g.id]?.some((k) => k.startsWith("br"))) { nBR++; if ((p.instr[g.id].includes("brWysoko") ? 1 : -1) * wyjsciaWzgledemTypowego(g) > 0.18) sens++; }
    for (const [id, l2] of Object.entries(p.instr)) if (l2.includes("bezPojedynkow") && rel(s.zawodnicy[id], ["dryb", "odb", "sila"]) >= -0.25) sens = -999;
    if (narzedziaKlubu(s, x) < 2 && Object.keys(p.instr).length) sens = -999;
  }
  ok(NOWE.every((k) => uzycie[k] > 0), `trener AI używa nowych instrukcji (${NOWE.map((k) => `${k} ${uzycie[k]}`).join(", ")} / ${kluby} klubów)`);
  ok(nBR > 0 && sens === nBR, `dobór wg cech: wyjście bramkarza zgodne z jego wyjściami (${sens}/${nBR}), pojedynki tylko u słabych w pojedynkach`);
  // AUTO klubu gracza: te same reguły
  const sA = klon(); sA.trenerLicencja = "A"; const mk = sA.mojKlub; const ryw = sA.ligi.find((l) => l.kluby.includes(mk))!.kluby.find((k) => k !== mk)!;
  let autoN = 0, autoZgodne = 0;
  for (const k of sA.ligi.flatMap((l) => l.kluby).slice(0, 60)) {
    sA.mojKlub = k; const f = formacjaAI(k, sA, ryw); const xiIds = autoSklad(sA, k, f); sA.taktyka.instrukcjeZaw = { [xiIds[3]]: ["drybluj"] };
    zastosujAutoZespolu(sA, xiIds, { klubId: ryw === k ? mk : ryw, formacja: "4-4-2" });
    const oczek = dobierzInstrukcje(xiIds.map((id) => sA.zawodnicy[id]), autoSklad(sA, ryw === k ? mk : ryw, "4-4-2").map((id) => sA.zawodnicy[id]), 3).instr;
    const ma = (src: Record<string, string[]>) => NOWE.flatMap((kk) => Object.entries(src).filter(([, l2]) => l2.includes(kk)).map(([id]) => `${kk}:${id}`)).sort().join();
    if (ma(sA.taktyka.instrukcjeZaw ?? {})) autoN++;
    if (ma(sA.taktyka.instrukcjeZaw ?? {}) === ma(oczek)) autoZgodne++;
    const l3 = sA.taktyka.instrukcjeZaw?.[xiIds[3]] ?? []; if (l3.includes("drybluj") && l3.includes("bezPojedynkow")) autoZgodne = -999;
  }
  sA.mojKlub = mk;
  ok(autoN > 0 && autoZgodne === 60, `asystent AUTO ustawia nowe instrukcje tymi samymi regułami (${autoN} klubów z nimi, zgodnych ${autoZgodne}/60, bez „drybluj” + „pojedynki”)`);
  // ten sam efekt w symulacji i na żywo (klub z nowymi instrukcjami)
  let para: [string, string] | undefined;
  for (const l of s.ligi) for (const [x, y] of pary(s, l.poziom)) if (!para) { const X = druzyna(s, x, y), Y = druzyna(s, y, x); const p = planZespolu(s, x, X.sklad.map((id) => s.zawodnicy[id]), Y.sklad.map((id) => s.zawodnicy[id])); if (Object.values(p.instr).some((l2) => l2.some((k) => NOWE.includes(k)))) para = [x, y]; }
  if (para) {
    const [x, y] = para, X = druzyna(s, x, y), Y = druzyna(s, y, x);
    const tS = taktykaMeczu(s, x, y, X.sklad, Y.sklad);
    const m = rozpocznijMeczNaZywo(s, x, y, { tlo: true, dom: { sklad: X.sklad, formacja: X.formacja, nastawienie: X.nastawienie }, gosc: { sklad: Y.sklad, formacja: Y.formacja, nastawienie: Y.nastawienie } });
    const tL = taktykaMeczu(s, x, y, m.dom.naBoisku, m.gosc.naBoisku);
    const bez = JSON.parse(JSON.stringify(tS.pD)); for (const id of Object.keys(bez.instr)) bez.instr[id] = bez.instr[id].filter((k: string) => !NOWE.includes(k));
    ok(JSON.stringify(tS) === JSON.stringify(tL) && Object.values(tS.pD.instr).some((l2) => l2.some((k) => NOWE.includes(k))), `${x}: nowe instrukcje w planie — ten sam plan i efekt w symulacji i na żywo (atak ${tS.eD.atak.toFixed(4)}, przeciek ${tS.eD.przeciek.toFixed(4)}, kartki ${tS.eD.kartki.toFixed(4)})`);
    // 3D: pozycja wyjścia bramkarza z planu (ten sam plan zespołu)
    const g = X.sklad.map((id) => s.zawodnicy[id]).find((z) => z.poz === "BR")!;
    const celBR = (ins: string[]) => { const s3 = klon(); const k3 = s3.mojKlub; s3.mojKlub = "__brak"; const p = planZespolu(s3, x, X.sklad.map((id) => s3.zawodnicy[id]), Y.sklad.map((id) => s3.zawodnicy[id])); p.instr[g.id] = ins; s3.mojKlub = k3;
      const it = intencjaTaktyczna3D(s3, { klubId: x, rywalId: y, naBoisku: X.sklad, naBoiskuRywala: Y.sklad, formacja: X.formacja, nastawienie: "zrownowazone", pilka: { x: 50, y: 34 }, faza: "obrona" }, p);
      return it.zawodnicy.find((z: { id: string }) => z.id === g.id)!.cel.x; };
    let c3: number[] = []; try { c3 = [celBR(["brWysoko"]), celBR([]), celBR(["brNaLinii"])]; } catch (e) { console.log(`   3D: ${(e as Error).message}`); }
    ok(c3.length === 3 && c3[0] > c3[1] && c3[1] > c3[2], `3D: bramkarz wysoko / normalnie / na linii — x celu ${c3.map((v) => v.toFixed(1)).join(" / ")}`);
  } else ok(false, "brak klubu AI z nowymi instrukcjami");
  // determinizm i zapis/odczyt instrukcji w stanie (gra ciągła = po wczytaniu)
  const d1 = JSON.stringify(dobierzInstrukcje(xi, xr, 3)), d2 = JSON.stringify(dobierzInstrukcje(xi, xr, 3));
  ok(d1 === d2, "determinizm doboru instrukcji (te same cechy → te same instrukcje)");
  const sZ = klon(); sZ.trenerLicencja = "A"; const xiZ = autoSklad(sZ, sZ.mojKlub, sZ.taktyka.formacja);
  const gZ = xiZ.map((id) => sZ.zawodnicy[id]).find((z) => z.poz === "BR"), pZ = xiZ.map((id) => sZ.zawodnicy[id]).find((z) => z.poz === "POM");
  sZ.taktyka.instrukcjeZaw = { ...(gZ ? { [gZ.id]: ["brNaLinii"] } : {}), ...(pZ ? { [pZ.id]: ["bezPojedynkow"] } : {}) };
  const sW = Z.zapisZTekstu(JSON.stringify(Z.doZapisu(JSON.parse(JSON.stringify(sZ)))));
  const ryZ = sZ.ligi.find((l) => l.kluby.includes(sZ.mojKlub))!.kluby.find((k) => k !== sZ.mojKlub)!; const xrZ = autoSklad(sZ, ryZ, "4-4-2");
  const t1 = taktykaMeczu(sZ, sZ.mojKlub, ryZ, xiZ, xrZ), t2 = taktykaMeczu(sW, sW.mojKlub, ryZ, xiZ, xrZ);
  ok(JSON.stringify(sW.taktyka.instrukcjeZaw) === JSON.stringify(sZ.taktyka.instrukcjeZaw) && JSON.stringify(t1) === JSON.stringify(t2) && Object.values(t1.pD.instr).flat().includes("bezPojedynkow"), "zapis → odczyt: instrukcje gracza zachowane, ten sam plan i efekt");
  const wy = (): string => { const s5 = klon(); const out: string[] = []; for (const [x, y] of pary(s5, 2).slice(0, 3)) { ustawZiarno(55); const w = zagrajMecz(s5, druzyna(s5, x, y), druzyna(s5, y, x), true); out.push(`${w.gd}:${w.gg}`); } return out.join(","); };
  ok(wy() === wy(), "determinizm meczów z nowymi instrukcjami (to samo ziarno → te same wyniki)");
}

console.log(bledy ? `\n✗ błędów: ${bledy}` : "\nOK — P33: plan trenera AI na wynik jednym mechanizmem w symulacji i na żywo");
process.exit(bledy ? 1 : 0);
