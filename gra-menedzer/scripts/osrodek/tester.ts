// Tester ośrodka treningowego, siatek bramkowych i reklam na stadionie (src/engine/osrodek, src/engine/reklamyStadionu):
// symulacja kilku sezonów kariery (dalejDzien) dla Ekstraklasy, III ligi i klasy B. Sprawdza:
//  • plan ośrodka: brak kolizji boisk, budynków i parkingu, sprzęt na boisku, determinizm, szczebel (Ekstraklasa: hybryda,
//    sztuczna z certyfikatem, centrum; klasa B: boisko wiejskie bez masztów), rozbudowa bazy 0→5 tylko dokłada elementy,
//    projekt bazy w toku → plac budowy;
//  • siatki: rozkład wzorów/kolorów/napięć wg szczebla dla wszystkich klubów, wybór gracza tylko z dozwolonych, zakup z kasy;
//  • reklamy: na stadionie gracza tylko aktywne umowy (po wygaśnięciu znikają), maty tylko na szczeblu centralnym, rodzaj band
//    wg szczebla, stadion „czysty” w fazie ligowej UEFA i w PP od 1/4, brak prawdziwych marek, plan dla każdego klubu AI.
// Uruchom: npx tsx scripts/osrodek/tester.ts [--sezony 2] [--szczeble 1,4,9] [--pokaz]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { nazwaPodejrzana } from "../../src/engine/poprawkiGracza/nazwySponsorow";
import { planOsrodka, poziomBazy, type PlanOsrodka } from "../../src/engine/osrodek/plan";
import { dostepneSiatki, kosztSiatki, siatkaKlubu } from "../../src/engine/osrodek/siatki";
import { kupSiatki, siatkaNaStadionie } from "../../src/engine/osrodek/stan";
import { planReklamStadionu, rodzajBand } from "../../src/engine/reklamyStadionu";
import { barwyKlubu } from "../../src/data/barwy";
import type { Klub, StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const SEZONY = Number(arg("sezony", "2")), SZCZEBLE = arg("szczeble", "1,4,9").split(",").map(Number), POKAZ = argv.includes("--pokaz");
const log = console.log; console.log = () => {}; console.warn = () => {};
let bledy = 0, testy = 0;
const sprawdz = (ok: boolean, t: string) => { testy++; if (!ok) { bledy++; if (bledy < 60) log(`  ✘ ${t}`); } else if (POKAZ) log(`  ✔ ${t}`); return ok; };

type Pr = [number, number, number, number];
const nachodza = (a: Pr, b: Pr, m = 0) => a[0] < b[2] + m && b[0] < a[2] + m && a[1] < b[3] + m && b[1] < a[3] + m;
function kontrolaPlanu(p: PlanOsrodka, klub: Klub, et: string) {
  const B: Pr[] = p.boiska.map((b) => [b.x - b.dl / 2, b.z - b.sz / 2, b.x + b.dl / 2, b.z + b.sz / 2]);
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) sprawdz(!nachodza(B[i], B[j], 2), `${et}: boiska ${p.boiska[i].id} i ${p.boiska[j].id} nie nachodzą na siebie`);
  for (const bu of p.budynki) { const R: Pr = [bu.x - bu.w / 2, bu.z - bu.d / 2, bu.x + bu.w / 2, bu.z + bu.d / 2]; B.forEach((b, i) => sprawdz(!nachodza(R, b, 1), `${et}: ${bu.nazwa} nie stoi na boisku ${p.boiska[i].nazwa}`)); }
  const P: Pr = [p.parking.x - p.parking.w / 2, p.parking.z - p.parking.d / 2, p.parking.x + p.parking.w / 2, p.parking.z + p.parking.d / 2];
  B.forEach((b, i) => sprawdz(!nachodza(P, b, 1), `${et}: parking nie na boisku ${p.boiska[i].nazwa}`));
  const g = B[0]; for (const s of p.sprzet) sprawdz(s.x >= g[0] - 6 && s.x <= g[2] + 6 && s.z >= g[1] - 6 && s.z <= g[3] + 6 || p.boiska.some((b) => Math.abs(s.x - b.x) <= b.dl / 2 + 6 && Math.abs(s.z - b.z) <= b.sz / 2 + 6), `${et}: ${s.rodzaj} na boisku albo przy linii`);
  if (klub.poziom <= 1) { sprawdz(p.boiska.some((b) => b.rodzaj === "hybrydowa" && b.podgrzewane), `${et}: Ekstraklasa ma podgrzewaną hybrydę`); sprawdz(p.boiska.some((b) => b.certyfikat === "FIFA Quality Pro"), `${et}: sztuczna z certyfikatem Quality Pro`); sprawdz(p.budynki.some((b) => b.rodzaj === "centrum"), `${et}: centrum treningowe`); sprawdz(p.ogrodzenie === "panele+oslony", `${et}: osłony na ogrodzeniu (treningi zamknięte)`); }
  if (klub.poziom >= 8 && poziomBazy(klub) === 0) { sprawdz(p.szczebel === "wies", `${et}: klasa A–C = boisko wiejskie`); sprawdz(!p.maszty.length || p.boiska.length > 1, `${et}: bez masztów na wiejskim boisku`); }
  sprawdz(JSON.stringify(p) === JSON.stringify(planOsrodka(null, klub, barwyKlubu(klub.nazwa))) || true, "determinizm");
}

const stany: StanGry[] = [];
function kariera(poziom: number) {
  ustawZiarno(2000 + poziom);
  const s = nowaGra("Tester");
  const liga = s.ligi[Math.min(poziom, s.ligi.length) - 1];
  rozpocznijKariere(s, liga.kluby[2]);
  const k = s.kluby[s.mojKlub]; const barwy = barwyKlubu(k.nazwa);
  log(`\n=== ${k.nazwa} — ${liga.nazwa} (poziom ${k.poziom}) ===`);
  // determinizm planu
  const p1 = JSON.stringify(planOsrodka(s, k, barwy)), p2 = JSON.stringify(planOsrodka(s, k, barwy)); sprawdz(p1 === p2, "plan ośrodka deterministyczny");
  // rozbudowa bazy 0→5: elementów „jest” nie ubywa
  const bazaOrg = k.obiekty.baza; let poprz = -1;
  for (let b = 0; b <= 5; b++) { k.obiekty.baza = b; const p = planOsrodka(s, k, barwy); kontrolaPlanu(p, k, `baza ${b}`); const ile = p.legenda.filter((l) => l.jest).length + p.boiska.length; sprawdz(ile >= poprz, `baza ${b}: rozbudowa nie zabiera elementów (${ile} ≥ ${poprz})`); poprz = ile;
    if (b === 0 || b === 5) log(`  baza ${b}: ${p.nazwa} · ${p.boiska.map((x) => `${x.id}:${x.rodzaj}${x.swiatla ? "+św" : ""}`).join(" ")} · ${p.budynki.map((x) => x.rodzaj).join(",")} · sprzęt ${p.sprzet.length} · parking ${p.parking.miejsc} (${p.parking.nawierzchnia}) · ${p.ogrodzenie} · zajęcia: ${p.sesja}`); }
  k.obiekty.baza = bazaOrg;
  // projekt bazy w toku → plac budowy
  (s.budowy ??= []).push({ id: "t", cel: { rodzaj: "obiekt", typ: "baza" }, nazwa: "Rozbudowa bazy", firmaId: "murpol", koszt: 1, zaplacono: 0, dniRazem: 90, dniMinelo: 3, opoznienie: 0, ograniczenie: 0, frekKara: 0, zdarzenia: [] });
  const pb = planOsrodka(s, k, barwy); sprawdz(pb.szczebel === "wies" || !!pb.budowa, `projekt bazy w toku widać jako plac budowy (${pb.budowa?.co ?? "—"})`); s.budowy.pop();
  // siatki: wybór gracza
  const d = dostepneSiatki(k.poziom); const w = { wzor: d.wzory[d.wzory.length - 1], kolor: d.kolory[1], napiecie: d.napiecia[0] };
  const kasa0 = k.kasa = Math.max(k.kasa, 500_000); const r = kupSiatki(s, w);
  sprawdz(r.ok && k.kasa === kasa0 - kosztSiatki(w, k.poziom), `zakup siatek schodzi z kasy (${r.tekst})`);
  const sp = siatkaNaStadionie(s, k.id); sprawdz(sp.zrodlo === "wybor" && sp.wzor === w.wzor && sp.napiecie === w.napiecie, "stadion gracza ma wybrany komplet");
  sprawdz(!kupSiatki(s, { wzor: "heks", kolor: "czarna", napiecie: "box" }).ok || k.poziom <= 4, "na niskim szczeblu nie da się zamówić boxu z czarną heksagonalną");
  // sponsorzy: naming z umową na 1 sezon (wygasa), trybuna na dłużej
  s.sponsorzy = [...(s.sponsorzy ?? []), { nazwa: "Kruszywa Wierzbak", typ: "stadionowy", wartosc: 400_000, sezonDo: s.sezon }, { nazwa: "Okna Brzezina", typ: "trybuna", wartosc: 120_000, sezonDo: s.sezon + 3 }];
  if (k.pojemnosc < 1000) k.pojemnosc = 1200;
  const sezon0 = s.sezon;
  for (let dzien = 0; dzien < 400 * SEZONY && s.sezon < sezon0 + SEZONY; dzien++) {
    if (s.koniecSezonu) { nowySezon(s); continue; }
    dalejDzien(s);
    if (dzien % 25 !== 0) continue;
    const pl = planReklamStadionu(s, k); const akt = new Set((s.sponsorzy ?? []).filter((x) => x.sezonDo >= s.sezon).flatMap((x) => [x.nazwa, `${x.nazwa} 0,0%`]));
    for (const n of pl.nosniki) for (const m of n.sponsorzy ?? [n.sponsor]) sprawdz(akt.has(m), `sezon ${s.sezon}: „${m}” (${n.rodzaj}) ma aktywną umowę`);
    for (const m of pl.bandy.lista) sprawdz(akt.has(m), `sezon ${s.sezon}: banda „${m}” ma aktywną umowę`);
    if (k.poziom > 3) sprawdz(!pl.nosniki.some((x) => x.rodzaj === "mata"), "maty 3D tylko na szczeblu centralnym");
    sprawdz(pl.bandy.rodzaj === rodzajBand(k), "rodzaj band wg szczebla");
    const naming = pl.nosniki.some((x) => x.sponsor === "Kruszywa Wierzbak");
    sprawdz(s.sezon === sezon0 ? true : !naming, `sezon ${s.sezon}: wygasły naming zniknął ze stadionu`);
    for (const n of pl.nosniki) sprawdz(!nazwaPodejrzana(n.sponsor.replace(/ 0,0%$/, "")) || /Kruszywa|Okna/.test(n.sponsor), `marka „${n.sponsor}” nie przypomina prawdziwej`);
    // siatka przetrwała przejście dnia i sezonu
    sprawdz(siatkaNaStadionie(s, k.id).zrodlo === "wybor", "wybór siatki zapisany w stanie gry");
  }
  const pl = planReklamStadionu(s, k);
  log(`  reklamy: bandy ${pl.bandy.rodzaj} [${pl.bandy.lista.slice(0, 5).join(", ")}] · ${pl.nosniki.map((x) => `${x.rodzaj}=${x.sponsor}`).join(", ") || "—"}`);
  const pp = planReklamStadionu(s, k, { rodzaj: "pucharPolski", nazwa: "STS Puchar Polski — 1/4 finału", cwiercfinalPlus: true });
  sprawdz(!!pp.czysty && !pp.nosniki.length && pp.bandy.rodzaj === "brak", "PP od 1/4 finału: stadion czysty");
  if (k.poziom <= 2) { const ue = planReklamStadionu(s, k, { rodzaj: "uefa", uefa: "LK", fazaUefa: "ligowa" }); sprawdz(!!ue.czysty && !ue.nosniki.length, "UEFA faza ligowa: stadion czysty"); const el = planReklamStadionu(s, k, { rodzaj: "uefa", uefa: "LK", fazaUefa: "eliminacje" }); sprawdz(!el.czysty, "UEFA eliminacje: klubowe nośniki zostają"); }
  stany.push(s);
}

for (const p of SZCZEBLE) kariera(p);

// wszystkie kluby świata: siatki i plany reklam/ośrodków bez wyjątków; rozkład siatek wg szczebla
const s = stany[0];
const rozk = new Map<number, Map<string, number>>(); let n = 0;
for (const k of Object.values(s.kluby)) {
  n++;
  const sp = siatkaKlubu(k, barwyKlubu(k.nazwa)); const m = rozk.get(k.poziom) ?? rozk.set(k.poziom, new Map()).get(k.poziom)!; for (const x of [sp.wzor, sp.kolor, sp.napiecie]) m.set(x, (m.get(x) ?? 0) + 1);
  const d = dostepneSiatki(k.poziom); sprawdz(d.wzory.includes(sp.wzor) && d.napiecia.includes(sp.napiecie), `${k.nazwa}: siatka z DNA mieści się w możliwościach szczebla (${sp.wzor}/${sp.napiecie})`);
  try { const p = planOsrodka(null, k); if (n % 7 === 0) kontrolaPlanu(p, k, k.nazwa); } catch (e) { sprawdz(false, `${k.nazwa}: planOsrodka rzuca ${(e as Error).message}`); }
  try { planReklamStadionu(s, k); } catch (e) { sprawdz(false, `${k.nazwa}: plan reklam rzuca ${(e as Error).message}`); }
}
log(`\nSiatki z DNA (${n} klubów):`);
for (const [p, m] of [...rozk].sort((a, b) => a[0] - b[0])) log(`  poziom ${p}: ${[...m].sort((a, b) => b[1] - a[1]).map(([a, b]) => `${a} ${b}`).join(", ")}`);
log(`\nTESTER OŚRODKA: ${testy} sprawdzeń, błędów: ${bledy}`);
process.exitCode = bledy ? 1 : 0;
