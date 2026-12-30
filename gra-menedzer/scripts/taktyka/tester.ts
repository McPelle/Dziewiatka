// Tester generatora taktyki (src/engine/generatorTaktyki):
//   npx tsx scripts/taktyka/tester.ts [--kluby 60] [--ziarno 7] [--sezony 1] [--bez-sezonow] [--pokaz 2] [--porownaj]
// A) losowe kluby WSZYSTKICH szczebli i województw (Ekstraklasa … klasa C), z losowymi kontuzjami, pauzami, zmęczeniem
//    i formą: asystent AUTO zawsze daje poprawny skład (11, jeden bramkarz w bramce, młodzieżowcy wg PZPN/ZPN, limit spoza
//    UE, ławka wg szczebla), role z katalogu, wykonawcy SFG z jedenastki, opaska na boisku, plan zmian z ławki, raport po
//    polsku bez źródeł i „undefined”, determinizm, czas planu.
// B) symulacja sezonów z asystentem „wszystko” dla Ekstraklasy, III ligi i klasy B (dalejDzien): co kolejkę skład zgodny
//    z przepisami, statystyka formacji, ról i nastawienia; --porownaj: to samo ziarno z „Auto skład” (punkty).
import { ustawZiarno } from "../testy-gry/srodowisko";
import { performance } from "node:perf_hooks";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { tabelaLigi } from "../../src/engine/swiat";
import { bledySkladu, planAsystenta, zastosujPlan, nazwaRoli } from "../../src/engine/generatorTaktyki";
import { ROLE_POZYCJI } from "../../src/data/role";
import { FORMACJE_SLOTY } from "../../src/engine/mecz";
import { imieINazwisko } from "../../src/engine/odmiana";
import type { StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2); const opt = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]; };
const ILE = Number(opt("kluby", "60")), ZIARNO = Number(opt("ziarno", "7")), SEZONY = Number(opt("sezony", "1")), POKAZ = Number(opt("pokaz", "2"));
const BEZ_SEZONOW = argv.includes("--bez-sezonow"), POROWNAJ = argv.includes("--porownaj");
const bledy: string[] = []; const ok = (w: boolean, t: string) => { if (!w) bledy.push(t); };
const stareWarn = console.warn; console.warn = () => {};
let a = ZIARNO >>> 0; const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const wez = <T>(x: T[]) => x[Math.floor(rnd() * x.length)];

// ——— A) losowe kluby ———
const czasy: number[] = []; const formacje: Record<string, number> = {}; const role: Record<string, number> = {}; const nast: Record<string, number> = {};
const poziomy: Record<number, number> = {}; let mlodziezowcyBR = 0, bezBR = 0;
const gry = new Map<string, StanGry>();
const t0 = performance.now();
for (let n = 0; n < ILE; n++) {
  ustawZiarno(ZIARNO * 1000 + n);
  const sc = wez(SCIEZKI);
  let s = gry.get(sc.id);
  if (!s) { s = nowaGra("Tester taktyki", sc); gry.set(sc.id, s); }
  const lp = Math.floor(rnd() * s.ligi.length); const liga = s.ligi[lp];
  const klubId = wez(liga.kluby); if (!klubId || !s.kluby[klubId]) continue;
  if (!s.mojKlub) rozpocznijKariere(s, klubId); else s.mojKlub = klubId;
  s.taktyka = { formacja: wez(["4-4-2", "4-3-3", "3-5-2", "4-2-3-1"]), nastawienie: "zrownowazone", sklad: [], auto: true, asystent: { zakres: "wszystko" } };
  s.niedostepni = {}; s.kapitan = null;
  const k = s.kluby[klubId]; poziomy[k.poziom] = (poziomy[k.poziom] ?? 0) + 1;
  // zaburzenia: kontuzje, pauzy, zmęczenie, forma, nieobecności (praca, ślub…)
  const kopia = new Map<string, [number, number, number, number]>();
  for (const id of k.zawodnicy) {
    const z = s.zawodnicy[id]; if (!z) continue; kopia.set(id, [z.kontuzja, z.zawieszenie, z.kondycja, z.forma]);
    const r = rnd();
    if (r < 0.08) z.kontuzja = 1 + Math.floor(rnd() * 4); else if (r < 0.12) z.zawieszenie = 1; else if (r < 0.16) s.niedostepni[id] = "praca";
    z.kondycja = Math.max(40, Math.min(100, z.kondycja - rnd() * 35)); z.forma = Math.round((rnd() * 8 - 4) * 10) / 10;
  }
  const nazwa = `${k.nazwa} (${liga.nazwa}, ${sc.nazwa?.split(" — ")[0] ?? sc.id})`;
  const tp = performance.now();
  let plan; try { plan = planAsystenta(s, {}); } catch (e) { bledy.push(`${nazwa}: wyjątek ${(e as Error).message}\n${(e as Error).stack?.split("\n").slice(1, 5).join("\n")}`); continue; }
  czasy.push(performance.now() - tp);
  const plan2 = planAsystenta(s, {});
  ok(JSON.stringify(plan) === JSON.stringify(plan2), `${nazwa}: plan niedeterministyczny`);
  const xi = plan.xi.map((m) => m.id);
  const dost = k.zawodnicy.filter((id) => s!.zawodnicy[id] && !s!.zawodnicy[id].kontuzja && !s!.zawodnicy[id].zawieszenie && !s!.niedostepni[id] && s!.zawodnicy[id].wiek >= 16).length;
  ok(plan.poprawny, `${nazwa}: plan niepoprawny: ${plan.bledy.join("; ")}`);
  ok(xi.length === Math.min(11, dost), `${nazwa}: XI ${xi.length}, dostępnych ${dost}`);
  ok(bledySkladu(s, klubId, xi, plan.lawka).length === 0, `${nazwa}: ${bledySkladu(s, klubId, xi, plan.lawka).join("; ")}`);
  const sloty = FORMACJE_SLOTY[plan.formacja];
  plan.xi.forEach((m, i) => {
    const z = s!.zawodnicy[m.id];
    ok(m.slot === sloty[i], `${nazwa}: slot ${i} ≠ formacja`);
    // zawodnik z pola w bramce — tylko gdy żaden bramkarz nie jest zdolny do gry (i asystent ma to zgłosić w uwagach)
    const brakBR = !k.zawodnicy.some((id) => { const b = s!.zawodnicy[id]; return b?.poz === "BR" && !b.kontuzja && !b.zawieszenie && !s!.niedostepni[id] && b.wiek >= 16; });
    if (m.slot === "BR" && z.poz !== "BR" && brakBR) { ok(plan.uwagi.some((u) => u.includes("w bramce stanie")), `${nazwa}: brak uwagi o polowym w bramce`); bezBR++; }
    else if (z.poz === "BR" || m.slot === "BR") ok(z.poz === "BR" && m.slot === "BR", `${nazwa}: ${imieINazwisko(z)} (${z.poz}) na ${m.slot}`);
    const liniaRoli = m.slot === "BR" ? "BR" : z.poz; // zawodnik z pola awaryjnie w bramce dostaje rolę bramkarską (przydzial.ts, lista ról slotu BR)
    ok(!!ROLE_POZYCJI[liniaRoli].find((r) => r.kod === m.rola), `${nazwa}: rola ${m.rola} spoza katalogu (${z.poz} na ${m.slot})`);
    role[m.rola] = (role[m.rola] ?? 0) + 1;
    if (m.slot === "BR" && plan.przepisy[0]?.includes("musi być") && plan.przepisy[0].includes(z.nazwisko)) mlodziezowcyBR++;
  });
  const f = plan.sfg; const wXI = (id?: string) => !id || xi.includes(id);
  ok(f.karne.length > 0 && f.karne.every(wXI) && wXI(f.wolneStrzal) && wXI(f.rozneLewa) && wXI(f.rozneP), `${nazwa}: wykonawca SFG spoza XI`);
  ok(![...f.karne, f.wolneStrzal, f.rozneLewa, f.rozneP].some((id) => id && s!.zawodnicy[id]?.poz === "BR"), `${nazwa}: bramkarz wykonawcą SFG`);
  ok(!plan.opaska || xi.includes(plan.opaska), `${nazwa}: opaska poza boiskiem`);
  for (const z of plan.planZmian) ok(xi.includes(z.schodzi) && plan.lawka.includes(z.wchodzi), `${nazwa}: plan zmian spoza XI/ławki`);
  ok(new Set(plan.planZmian.map((z) => z.wchodzi)).size === plan.planZmian.length, `${nazwa}: ten sam zmiennik dwa razy`);
  const tekst = [...plan.raport, ...plan.przepisy, ...plan.uwagi, ...plan.instrukcjeRywal.map((x) => x.tekst)].join("\n");
  ok(plan.raport.length >= 5, `${nazwa}: raport za krótki (${plan.raport.length})`);
  ok(!/undefined|NaN|null|\[object/.test(tekst), `${nazwa}: śmieci w tekście: ${tekst.match(/.*(undefined|NaN|null|\[object).*/)?.[0]}`);
  ok(!/źródł|http|uchwał[ay] nr|§/i.test(tekst), `${nazwa}: źródło w tekście UI`);
  formacje[plan.formacja] = (formacje[plan.formacja] ?? 0) + 1; nast[plan.nastawienie] = (nast[plan.nastawienie] ?? 0) + 1;
  // zastosowanie w stanie
  zastosujPlan(s, plan, "wszystko");
  ok(s.taktyka.sklad.length === xi.length && s.taktyka.formacja === plan.formacja, `${nazwa}: zastosowanie planu`);
  if (n < POKAZ) {
    console.log(`\n══ ${nazwa} — ${plan.formacja}, ${plan.nastawienie} ══`);
    console.log(plan.xi.map((m) => `  ${m.slot.padEnd(3)} ${imieINazwisko(s!.zawodnicy[m.id]).padEnd(26)} ${nazwaRoli(s!.zawodnicy[m.id], m.rola)} (${m.zadanie})`).join("\n"));
    console.log(`  ławka: ${plan.lawka.map((id) => s!.zawodnicy[id].nazwisko).join(", ")}`);
    console.log(`  ranking: ${plan.rankingFormacji.map((r) => `${r.nazwa} ${r.wynik}`).join(" · ")}`);
    for (const r of plan.raport) console.log(`  • ${r}`);
    for (const r of plan.przepisy) console.log(`  § ${r}`);
    for (const r of plan.uwagi) console.log(`  ! ${r}`);
  }
  for (const [id, [ko, za, kd, fo]] of kopia) { const z = s.zawodnicy[id]; z.kontuzja = ko; z.zawieszenie = za; z.kondycja = kd; z.forma = fo; }
}
czasy.sort((x, y) => x - y);
console.log(`\nA) ${czasy.length} klubów w ${((performance.now() - t0) / 1000).toFixed(1)} s · plan: mediana ${czasy[czasy.length >> 1]?.toFixed(0)} ms, p95 ${czasy[Math.floor(czasy.length * 0.95)]?.toFixed(0)} ms`);
console.log(`   szczeble: ${Object.entries(poziomy).sort((x, y) => +x[0] - +y[0]).map(([p, c]) => `${p}:${c}`).join(" ")} · województwa/ścieżki: ${gry.size}`);
console.log(`   formacje: ${Object.entries(formacje).sort((x, y) => y[1] - x[1]).map(([f, c]) => `${f} ${c}`).join(", ")}`);
console.log(`   nastawienie: ${Object.entries(nast).map(([f, c]) => `${f} ${c}`).join(", ")} · młody bramkarz jako młodzieżowiec: ${mlodziezowcyBR} · bez zdolnego bramkarza (polowy w bramce): ${bezBR}`);
console.log(`   role: ${Object.entries(role).sort((x, y) => y[1] - x[1]).map(([f, c]) => `${f} ${c}`).join(", ")}`);

// ——— B) sezony z asystentem ———
function sezon(sciezkaId: string | undefined, poziom: (s: StanGry) => number, zakres: "wszystko" | "sklad", ziarno: number) {
  ustawZiarno(ziarno);
  const sc = sciezkaId ? SCIEZKI.find((x) => x.id === sciezkaId)! : SCIEZKI[SCIEZKI.length - 1];
  const s = nowaGra("Tester taktyki", sc);
  const lp = poziom(s); const liga = s.ligi[lp - 1];
  const klubId = [...liga.kluby].sort()[Math.floor(liga.kluby.length / 2)];
  rozpocznijKariere(s, klubId);
  s.taktyka.auto = true; s.taktyka.asystent = { zakres };
  const forms: Record<string, number> = {}; let kolejki = 0; let zle = 0; let wiad = 0; const t = performance.now();
  for (let sz = 0; sz < SEZONY; sz++) {
    let dni = 0; let ostatni = "";
    while (!s.koniecSezonu && dni++ < 520) {
      try { dalejDzien(s); } catch (e) { bledy.push(`sezon ${liga.nazwa}: wyjątek ${(e as Error).message}`); break; }
      const kl = s.taktyka.asystent?.klucz;
      if (kl && kl !== ostatni) {
        ostatni = kl; kolejki++; forms[s.taktyka.formacja] = (forms[s.taktyka.formacja] ?? 0) + 1;
        const b = bledySkladu(s, s.mojKlub, s.taktyka.sklad, s.taktyka.lawka ?? []);
        if (b.length) { zle++; if (zle < 4) bledy.push(`sezon ${liga.nazwa} kol. ${s.kolejka}: ${b.join("; ")}`); }
      }
    }
    if (sz < SEZONY - 1) break; // kolejne sezony: osobny tester kariery (testy-gry); tu wystarczy pełna runda+runda
  }
  wiad = s.wiadomosci.filter((w) => w.tekst.includes("Asystent ustalił")).length;
  const tab = tabelaLigi(s, s.ligi[s.kluby[s.mojKlub].poziom - 1]); const w = tab.find((x) => x.klubId === s.mojKlub);
  return { liga: liga.nazwa, klub: s.kluby[s.mojKlub].nazwa, kolejki, zle, wiad, forms, pkt: w?.pkt ?? 0, miejsce: tab.findIndex((x) => x.klubId === s.mojKlub) + 1, sek: (performance.now() - t) / 1000, przyklad: s.wiadomosci.filter((x) => x.tekst.includes("Asystent ustalił")).slice(-1)[0]?.tekst };
}
if (!BEZ_SEZONOW) {
  const malo = SCIEZKI.find((x) => x.id.includes("krak") || x.ligi.length >= 9) ?? SCIEZKI[0];
  const przypadki: [string, string | undefined, (s: StanGry) => number][] = [
    ["Ekstraklasa", undefined, () => 1],
    ["III liga", malo.id, () => 4],
    ["klasa B", malo.id, (s) => s.ligi.findIndex((l) => /klasa b/i.test(l.nazwa)) + 1 || s.ligi.length],
  ];
  for (const [n, sc, p] of przypadki) {
    const r = sezon(sc, p, "wszystko", ZIARNO + 11);
    console.log(`\nB) ${n}: ${r.klub} (${r.liga}) — ${r.kolejki} kolejek z planem asystenta, ${r.zle} niezgodnych, ${r.pkt} pkt (${r.miejsce}. miejsce), ${r.sek.toFixed(0)} s`);
    console.log(`   formacje: ${Object.entries(r.forms).map(([f, c]) => `${f} ${c}`).join(", ")}`);
    ok(r.kolejki >= 8, `${n}: asystent zadziałał tylko w ${r.kolejki} kolejkach`);
    if (r.przyklad) console.log(`   ostatni raport:\n     ${r.przyklad.split("\n").slice(0, 9).join("\n     ")}`);
    if (POROWNAJ) { const b = sezon(sc, p, "sklad", ZIARNO + 11); console.log(`   porównanie — tylko skład: ${b.pkt} pkt (${b.miejsce}.), wszystko: ${r.pkt} pkt (${r.miejsce}.)`); }
  }
}
console.warn = stareWarn;
if (bledy.length) { console.log(`\n✗ ${bledy.length} błędów:\n${[...new Set(bledy)].slice(0, 40).join("\n")}`); process.exit(1); }
console.log("\n✓ generator taktyki: 0 błędów");
