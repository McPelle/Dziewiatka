// Tester asystenta AUTO (src/engine/generatorTaktyki — tryby, przydział ról, kontekst meczu, odprawa):
//   npx tsx scripts/asystent-auto/tester.ts [--ziarna 2026,7] [--sezony 1] [--porownaj] [--pokaz 1]
// Dla Ekstraklasy, III ligi i klasy B (pełne sezony samym „Dalej”, asystent AUTO w trybie „auto”) przed KAŻDYM meczem:
//  1) każdy z 6 trybów daje PEŁNY plan: XI, ławka, formacja, rola i zadanie każdego, wszystkie instrukcje zespołowe,
//     SFG (karne ×3, wolne, rożne z obu stron, krycie, słupki), kapitan/opaska, plany na wynik, plan zmian, odprawa;
//  2) przepisy meczu: bledySkladu (młodzieżowiec wg szczebla, limit spoza UE, jeden bramkarz, ławka wg regulaminu,
//     niedostępni — uraz, pauza, brak zgłoszenia), plan zmian ≤ limitu i w dozwolonych okienkach, młodzieżowiec za
//     młodzieżowca; mecz UEFA (rodzaj „uefa”): bez krajowych przepisów, 12 rezerwowych;
//  3) role: suma przydatności = optimum pełnego przeszukania (co 3. mecz, wszystkie tryby);
//  4) tryby różnią się CAŁYM planem (nie tylko nazwiskami), rotacja daje świeższą XI niż „auto”;
//  5) kartki przed hitem: zawodnik zagrożony pauzą traci w ocenie, gdy następny mecz jest hitem;
//  6) (--porownaj) wynik sezonu AUTO vs stary automat na tych ziarnach — orientacyjnie; statystycznie (≥ 10 ziaren,
//     różnica w parach ± błąd standardowy, diagnoza modelem silnika) sprawdza scripts/asystent-auto/porownanie.ts.
import { ustawZiarno } from "../testy-gry/srodowisko";
import { performance } from "node:perf_hooks";
import { dostepny } from "../../src/engine/mecz";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra, tabelaLigi } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { bledySkladu, planAsystenta, regulyZmianMeczu, najlepszeRolePelne, wartoscRol, TRYBY_LISTA, type PlanAsystenta, type TrybAsystenta } from "../../src/engine/generatorTaktyki";
import { atakujacyBok } from "../../src/engine/generatorTaktyki/role";
import { ocenaWTrybie, kluczowiKadry } from "../../src/engine/generatorTaktyki/tryby";
import { dostepny, FORMACJE_SLOTY } from "../../src/engine/mecz";
import { ROLE_POZYCJI } from "../../src/data/role";
import { liczySieJakoMlodziezowiec, wymogMlodziezowca } from "../../src/engine/swiat";
import { dostepnaOpcja } from "../../src/engine/taktyka";
import type { PozycjaSzczegolowa, StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2); const opt = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]; };
const ZIARNA = opt("ziarna", "2026,7").split(",").map(Number), SEZONY = Number(opt("sezony", "1")), POKAZ = Number(opt("pokaz", "1"));
const POROWNAJ = argv.includes("--porownaj");
const bledy: string[] = []; const ok = (w: boolean, t: string) => { if (!w) bledy.push(t); };
console.warn = () => {};

const malo = SCIEZKI.find((x) => x.id.includes("krak") || x.ligi.length >= 9) ?? SCIEZKI[0];
const PRZYPADKI: [string, string | undefined, (s: StanGry) => number][] = [
  ["Ekstraklasa", undefined, () => 1],
  ["III liga", malo.id, () => 4],
  ["klasa B", malo.id, (s) => s.ligi.findIndex((l) => /klasa b/i.test(l.nazwa)) + 1 || s.ligi.length],
];

const staty = { plany: 0, mecze: 0, roleSpr: 0, roleOpt: 0, rozne: 0, swiezsza: 0, porRot: 0, uefa: 0, kartki: 0, kartkiOk: 0 };
const podpis = (p: PlanAsystenta) => JSON.stringify([p.formacja, p.xi.map((m) => `${m.id}:${m.rola}:${m.zadanie}`), p.lawka, p.nastawienie, p.instrukcje, p.sfg.karne, p.planZmian.map((z) => z.schodzi + z.minuta)]);
const sr = (x: number[]) => (x.length ? x.reduce((a, b) => a + b, 0) / x.length : 0);

/** Kontrola kompletności i przepisów jednego planu. */
function sprawdzPlan(s: StanGry, p: PlanAsystenta, et: string, rodzaj?: string) {
  staty.plany++;
  const k = s.kluby[s.mojKlub]; const xi = p.xi.map((m) => m.id);
  const dost = k.zawodnicy.filter((id) => { const z = s.zawodnicy[id]; return z && !z.kontuzja && !z.zawieszenie && !s.niedostepni[id] && z.wiek >= 16; }).length;
  ok(p.poprawny, `${et}: plan niepoprawny: ${p.bledy.join("; ")}`);
  ok(xi.length === Math.min(11, dost), `${et}: XI ${xi.length}/${Math.min(11, dost)}`);
  ok(bledySkladu(s, s.mojKlub, xi, p.lawka, rodzaj).length === 0, `${et}: przepisy: ${bledySkladu(s, s.mojKlub, xi, p.lawka, rodzaj).join("; ")}`);
  ok(!!FORMACJE_SLOTY[p.formacja], `${et}: nieznana formacja ${p.formacja}`);
  ok(p.lawka.length > 0 || dost <= 11, `${et}: pusta ławka`);
  // P7 (pkt 37): bramkarz awaryjnie w polu dostaje role LINII slotu, zawodnik z pola w bramce — role bramkarza (jak kandydaciRol)
  const LINIA: Record<string, "OBR" | "POM" | "NAP"> = { LO: "OBR", SO: "OBR", PO: "OBR", LWA: "OBR", PWA: "OBR", DP: "POM", SP: "POM", LP: "POM", PP: "POM", OP: "POM", LS: "NAP", PS: "NAP", NAP: "NAP", DN: "NAP" };
  const rolePola = (poz: keyof typeof ROLE_POZYCJI, slot: string) => ROLE_POZYCJI[slot === "BR" ? "BR" : poz === "BR" ? LINIA[slot] ?? poz : poz] ?? [];
  p.xi.forEach((m) => { const z = s.zawodnicy[m.id]; ok(!!m.rola && !!rolePola(z.poz, m.slot).find((r) => r.kod === m.rola), `${et}: brak/zła rola ${m.rola} (${z.poz} na ${m.slot})`); ok(["obrona", "wsparcie", "atak"].includes(m.zadanie), `${et}: brak zadania`); });
  for (const [kl, w] of Object.entries(p.instrukcje)) ok(w !== undefined && w !== null, `${et}: instrukcja ${kl} pusta`);
  if (xi.length >= 11) {
    ok(p.sfg.karne.length >= Math.min(3, xi.length - 1), `${et}: za mało wykonawców karnych`);
    ok(!!p.sfg.rozneLewa && !!p.sfg.rozneP && !!p.sfg.wolneStrzal && !!p.sfg.wolneDosr, `${et}: brak wykonawcy SFG`);
    ok(!!p.opaska && p.kapitanowie.length >= 1, `${et}: brak kapitana/opaski`);
  }
  if (dostepnaOpcja(s, "plany")) ok(!!p.plany.prowadzimy && !!p.plany.przegrywamy, `${et}: brak planów na wynik`);
  ok((p.odprawa?.sekcje.length ?? 0) >= 4 && (p.odprawa?.zmiany.length ?? 0) >= 1, `${et}: odprawa niepełna`);
  ok(p.przepisy.length >= 1, `${et}: brak przepisów`);
  // zmiany: limit i okienka wg regulaminu meczu, młodzieżowiec za młodzieżowca
  const reg = regulyZmianMeczu(s, rodzaj ?? p.rodzaj ?? "liga");
  ok(p.planZmian.length <= Math.min(reg.limit, 5), `${et}: plan zmian ${p.planZmian.length} > limit ${reg.limit}`);
  if (reg.okienka) ok(new Set(p.planZmian.map((z) => z.minuta)).size <= reg.okienka, `${et}: plan zmian w ${new Set(p.planZmian.map((z) => z.minuta)).size} okienkach > ${reg.okienka}`);
  for (const z of p.planZmian) ok(xi.includes(z.schodzi) && p.lawka.includes(z.wchodzi), `${et}: zmiana spoza XI/ławki`);
  const pz = k.poziom; const wym = rodzaj === "uefa" ? 0 : wymogMlodziezowca(pz, s.sciezka, s.ligi[pz - 1]?.nazwa);
  if (wym > 0) {
    const ml = (id: string) => liczySieJakoMlodziezowiec(s.zawodnicy[id], pz, s.sciezka);
    let ile = xi.filter(ml).length;
    for (const z of p.planZmian) { ile += (ml(z.wchodzi) ? 1 : 0) - (ml(z.schodzi) ? 1 : 0); }
    ok(ile >= Math.min(wym, xi.filter(ml).length), `${et}: po planowanych zmianach za mało młodzieżowców (${ile}/${wym})`);
  }
  const tekst = [...p.raport, ...p.przepisy, ...p.uwagi, ...(p.odprawa?.sekcje.flatMap((x) => x.zdania) ?? [])].join("\n");
  ok(!/undefined|NaN|null|\[object/.test(tekst), `${et}: śmieci w tekście: ${tekst.match(/.*(undefined|NaN|null|\[object).*/)?.[0]}`);
  ok(!/źródł|http|uchwał[ay] nr|§/i.test(tekst), `${et}: źródło w tekście UI`);
}

/** Role: optimum = pełne przeszukanie. */
function sprawdzRole(s: StanGry, p: PlanAsystenta, et: string) {
  const sloty = FORMACJE_SLOTY[p.formacja] as PozycjaSzczegolowa[];
  const xi = p.xi.map((m) => s.zawodnicy[m.id]);
  if (xi.length !== 11) return;
  const k = { formacja: p.formacja, sloty, nastawienie: p.nastawienie, wysokaLinia: p.instrukcje.liniaObrony === "wysoka", slabaStronaRywala: p.rywal?.slabaStrona };
  const kk = { ...k, atakujaceBoki: atakujacyBok(xi, k) };
  const pel = najlepszeRolePelne(xi, kk); if (!pel) return;
  staty.roleSpr++;
  const w = wartoscRol(xi, kk, p.xi.map((m) => m.rola));
  if (w >= pel.wartosc - 1e-6) staty.roleOpt++;
  else bledy.push(`${et}: role nieoptymalne (${w.toFixed(3)} < ${pel.wartosc.toFixed(3)})`);
}

function sezon(nazwa: string, sciezkaId: string | undefined, poziom: (s: StanGry) => number, ziarno: number, tryb: "nowy" | "stary") {
  ustawZiarno(ziarno);
  const sc = sciezkaId ? SCIEZKI.find((x) => x.id === sciezkaId)! : SCIEZKI[SCIEZKI.length - 1];
  const s = nowaGra("Tester asystenta", sc);
  const lp = poziom(s); const liga = s.ligi[lp - 1];
  const klubId = [...liga.kluby].sort()[Math.floor(liga.kluby.length / 2)];
  rozpocznijKariere(s, klubId);
  if (tryb === "nowy") { s.taktyka.auto = true; s.taktyka.asystent = { zakres: "wszystko", tryb: "auto" }; }
  else { s.taktyka.auto = false; s.taktyka.plan = undefined; s.taktyka.sklad = []; }
  const t0 = performance.now(); let ostatni = ""; let mecze = 0; let pokazano = 0; let kolOst = s.kolejka;
  const pkt: number[] = [];
  for (let sz = 0; sz < SEZONY; sz++) {
    let dni = 0;
    while (!s.koniecSezonu && dni++ < 520) {
      // zawodnicy dostępni PRZED dniem: kto stał się niedostępny w trakcie dnia (np. kontrola antydopingowa po meczu — smaczki/badania,
      // czerwona w rozegranym meczu), nie obciąża składu ustalonego wcześniej; przed następnym meczem asystent układa skład od nowa
      const dostPrzed = new Set(s.kluby[s.mojKlub].zawodnicy.filter((id) => s.zawodnicy[id] && dostepny(s, s.zawodnicy[id])));
      try { dalejDzien(s); } catch (e) { bledy.push(`${nazwa} (${tryb}): wyjątek ${(e as Error).message}\n${(e as Error).stack?.split("\n").slice(1, 4).join("\n")}`); break; }
      if (tryb === "stary") { if (s.kolejka !== kolOst) { kolOst = s.kolejka; s.taktyka.sklad = []; s.taktyka.plan = undefined; s.taktyka.auto = false; } continue; }
      const kl = s.taktyka.asystent?.klucz;
      if (!kl || kl === ostatni) continue;
      ostatni = kl; mecze++; staty.mecze++;
      // stan po zastosowaniu planu „auto” przed meczem: kontrola przepisów zastosowanej taktyki
      { const NIED = "w protokole zawodnik niedostępny (uraz, pauza, brak zgłoszenia)";
        const nied = [...s.taktyka.sklad, ...(s.taktyka.lawka ?? [])].filter((id) => s.zawodnicy[id] && !dostepny(s, s.zawodnicy[id]));
        const bs = bledySkladu(s, s.mojKlub, s.taktyka.sklad, s.taktyka.lawka ?? []).filter((b) => b !== NIED || !nied.every((id) => dostPrzed.has(id)));
        ok(bs.length === 0, `${nazwa} kol. ${s.kolejka}: zastosowany skład łamie przepisy: ${bs.join("; ")} [klucz ${kl}]`); }
      const plany = new Map<TrybAsystenta, PlanAsystenta>();
      for (const tr of TRYBY_LISTA) {
        let p: PlanAsystenta; try { p = planAsystenta(s, { tryb: tr }); } catch (e) { bledy.push(`${nazwa} ${tr}: wyjątek ${(e as Error).message}`); continue; }
        plany.set(tr, p); sprawdzPlan(s, p, `${nazwa} kol. ${s.kolejka + 1} [${tr}]`);
        if (mecze % 3 === 1) sprawdzRole(s, p, `${nazwa} kol. ${s.kolejka + 1} [${tr}]`);
      }
      const podp = new Set([...plany.values()].map(podpis)); if (podp.size >= 3) staty.rozne++;
      // przy ≤ 12 zdolnych do gry (klasa B, amatorzy w pracy) wybór praktycznie nie istnieje — tryby mogą dać ten sam plan
      const zdolni = s.kluby[s.mojKlub].zawodnicy.filter((id) => s.zawodnicy[id] && dostepny(s, s.zawodnicy[id])).length;
      ok(podp.size >= 2 || zdolni <= 12, `${nazwa} kol. ${s.kolejka + 1}: wszystkie tryby dały identyczny plan (zdolnych ${zdolni})`);
      const kondXI = (p?: PlanAsystenta) => sr((p?.xi ?? []).map((m) => s.zawodnicy[m.id].kondycja));
      const ra = plany.get("rotacja"), au = plany.get("auto");
      if (ra && au) { staty.porRot++; if (kondXI(ra) >= kondXI(au) - 1e-9) staty.swiezsza++; else ok(kondXI(ra) >= kondXI(au) - 2, `${nazwa} kol. ${s.kolejka + 1}: rotacja wyraźnie mniej świeża (${kondXI(ra).toFixed(1)} < ${kondXI(au).toFixed(1)})`); }
      // mecz UEFA (rodzaj „uefa”) z tym samym rywalem — przepisy międzynarodowe
      if (mecze % 5 === 2 && au?.rywal) { staty.uefa++; const pu = planAsystenta(s, { rodzaj: "uefa", rywalId: au.rywal.klubId, uSiebie: true, puchar: true }); sprawdzPlan(s, pu, `${nazwa} kol. ${s.kolejka + 1} [UEFA]`, "uefa"); ok(pu.lawka.length <= 12, `${nazwa}: UEFA ławka > 12`); ok(!pu.przepisy.join(" ").includes("Młodzieżowiec:"), `${nazwa}: UEFA z krajowym przepisem o młodzieżowcu`); }
      // kartki przed hitem (sztucznie): następny mecz = hit tych samych rozgrywek
      if (au) {
        const z = s.zawodnicy[au.xi.find((m) => m.slot !== "BR")?.id ?? ""];
        if (z) {
          staty.kartki++;
          const ktx = { ...(au.kontekst!), waga: 0.4, nastepny: { rywalId: "x", uSiebie: true, rodzaj: au.kontekst!.rodzaj, opis: "hit", waga: 0.95, dni: 7 } };
          const baza = 100; const kt = { tryb: "auto" as const, ktx, poprzedniaXI: [], kluczowi: kluczowiKadry(s, []), zagrozeni: new Set([z.id]) };
          const a = ocenaWTrybie(s, z, baza, kt).ocena, b = ocenaWTrybie(s, z, baza, { ...kt, zagrozeni: new Set<string>() }).ocena;
          if (a < b * 0.9) staty.kartkiOk++; else bledy.push(`${nazwa}: zagrożony pauzą przed hitem nie traci w ocenie (${a} vs ${b})`);
        }
      }
      if (pokazano < POKAZ && mecze === 4 && au?.odprawa) {
        pokazano++;
        console.log(`\n── ${nazwa}: ${s.kluby[s.mojKlub].nazwa}, kol. ${s.kolejka + 1} — ${au.odprawa.tytul} ──`);
        for (const sk of au.odprawa.sekcje) console.log(`  [${sk.naglowek}] ${sk.zdania.join(" ")}`);
        for (const tr of TRYBY_LISTA) { const p = plany.get(tr)!; console.log(`  ${tr.padEnd(13)} ${p.formacja.padEnd(24)} ${p.nastawienie.padEnd(13)} press ${p.instrukcje.pressing.padEnd(6)} XI kond. ${kondXI(p).toFixed(1)} · zmiany ${p.planZmian.map((z) => z.minuta + "'").join(",")}`); }
      }
    }
    const lg = s.ligi[s.kluby[s.mojKlub].poziom - 1]; const tab = tabelaLigi(s, lg); const w = tab.find((x) => x.klubId === s.mojKlub);
    pkt.push(w ? w.pkt / Math.max(1, w.m) : 0);
    break; // 1 pełny sezon na przypadek (kolejne sezony: testy-gry / sezon-bez-bota)
  }
  return { klub: s.kluby[s.mojKlub].nazwa, mecze, ppm: sr(pkt), sek: (performance.now() - t0) / 1000 };
}

const porown: { n: string; nowy: number; stary: number }[] = [];
for (const z of ZIARNA) for (const [n, sc, p] of PRZYPADKI) {
  const r = sezon(n, sc, p, z, "nowy");
  console.log(`${n} (ziarno ${z}): ${r.klub} — ${r.mecze} meczów z planem, ${r.ppm.toFixed(2)} pkt/mecz, ${r.sek.toFixed(0)} s`);
  ok(r.mecze >= 8, `${n}: asystent zadziałał tylko w ${r.mecze} meczach`);
  if (POROWNAJ) { const b = sezon(n, sc, p, z, "stary"); porown.push({ n: `${n}/${z}`, nowy: r.ppm, stary: b.ppm }); console.log(`   stary asystent (autoSklad, stała formacja): ${b.ppm.toFixed(2)} pkt/mecz`); }
}
console.log(`\nPlany: ${staty.plany} (mecze ${staty.mecze} × 6 trybów + UEFA ${staty.uefa}) · role optymalne ${staty.roleOpt}/${staty.roleSpr} · tryby z ≥3 różnymi planami ${staty.rozne}/${staty.mecze} · rotacja świeższa lub równa ${staty.swiezsza}/${staty.porRot} · kartki przed hitem ${staty.kartkiOk}/${staty.kartki}`);
ok(staty.roleSpr > 0 && staty.roleOpt === staty.roleSpr, "role: nie zawsze optimum");
ok(staty.porRot === 0 || staty.swiezsza / staty.porRot >= 0.9, `rotacja świeższa tylko w ${staty.swiezsza}/${staty.porRot}`);
if (porown.length) {
  const n = sr(porown.map((x) => x.nowy)), st = sr(porown.map((x) => x.stary));
  console.log(`Wynik: AUTO ${n.toFixed(3)} pkt/mecz vs stary asystent ${st.toFixed(3)} (${porown.map((x) => `${x.n}: ${x.nowy.toFixed(2)}/${x.stary.toFixed(2)}`).join(", ")})`);
  if (n < st - 0.05) console.log(`(uwaga: na ${porown.length} sezonach AUTO niżej — przy tej próbie to szum; rozstrzyga porownanie.ts)`);
}
if (bledy.length) { console.log(`\n✗ ${bledy.length} błędów:\n${[...new Set(bledy)].slice(0, 40).join("\n")}`); process.exit(1); }
console.log("\n✓ asystent AUTO: 0 błędów");
