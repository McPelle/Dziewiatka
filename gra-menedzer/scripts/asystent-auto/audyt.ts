// AUDYT TRYBÓW ASYSTENTA AUTO na wielu klubach i szczeblach (łatka 1.5, #76) — szybki (bez grania sezonów):
//   npx tsx scripts/asystent-auto/audyt.ts [--ziarna 2026,7] [--sciezki krakow-i,opolskie-b11,…] [--kluby 3] [--pokaz]
// Dla każdej ścieżki (województwa) i KAŻDEGO szczebla — od Ekstraklasy do najniższej klasy — bierze kilka klubów,
// psuje im tydzień (urazy, pauza za kartki, niedostępny, zmęczeni po poprzednim meczu, rozrzut formy), ustawia skład
// trybem „auto” jako „poprzedni mecz”, a potem każdy z 6 trybów (zastosujTryb — tak jak przycisk w UI) musi ustawić
// drużynę od A do Z:
//  • XI pełna (11 albo wszyscy zdolni), bez kontuzjowanych/zawieszonych/niedostępnych/nieletnich, bez powtórzeń, ławka
//    rozłączna z XI, ≤ limitu protokołu, rezerwowy bramkarz (gdy jest), bledySkladu = 0;
//  • bramkarz tylko w bramce (i w bramce bramkarz, gdy jest zdrowy);
//  • role: z katalogu pozycji zawodnika i — gdy zawodnik ma taką — z listy ról slotu (bez „ofensywnego bocznego” na
//    stoperze czy „rozgrywającego” w ataku); zadanie każdego; brak absurdów pozycyjnych (obca pozycja, gdy na ławce/
//    poza kadrą meczu jest naturalny zawodnik niewiele słabszy); noga: lewonożny na prawym boku (albo prawonożny na
//    lewym), gdy zamiana stronami albo naturalny zawodnik z tej strony jest lepszy;
//  • przepis o młodzieżowcu PZPN/ZPN dla ligi (liczba wg szczebla i województwa, także po planowanych zmianach);
//  • SFG: wykonawcy z XI, bez bramkarza; kapitan/opaska z XI; s.wykonawcy po zastosowaniu = zawodnicy z XI;
//  • zastosowanie: formacja, skład, ławka, role, zadania, instrukcje, tryb i AUTO zapisane w s.taktyka;
//  • sens trybu: Najmocniejszy ≥ siła XI pozostałych trybów, Rotacja świeższa i oszczędza zmęczonych, Młodzież daje
//    więcej minut U-21 (≥ wymogu, ≥ auto), Oszczędzanie mniej kluczowych niż auto, Pod rywala — instrukcje pod rywala.
import "../testy-gry/srodowisko";
import { performance } from "node:perf_hooks";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra, liczySieJakoMlodziezowiec, wymogMlodziezowca } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dostepny, FORMACJE_SLOTY } from "../../src/engine/mecz";
import { bledySkladu, planAsystenta, zastosujTryb, TRYBY_LISTA, regulyZmianMeczu, type PlanAsystenta, type TrybAsystenta } from "../../src/engine/generatorTaktyki";
import { rezerwowiWProtokole } from "../../src/engine/generatorTaktyki/przepisy";
import { ROLE_SLOTU } from "../../src/engine/generatorTaktyki/przydzial";
import { kluczowiKadry } from "../../src/engine/generatorTaktyki/tryby";
import { ROLE_POZYCJI } from "../../src/data/role";
import { dopasowanieDoSlotu } from "../../src/data/pozycje";
import type { PozycjaSzczegolowa, StanGry, Zawodnik } from "../../src/engine/types";

const argv = process.argv.slice(2); const opt = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]; };
const ZIARNA = opt("ziarna", "2026,7").split(",").map(Number);
const SC = opt("sciezki", "krakow-i,opolskie-b11,pomorskie-gdansk6,mazowieckie-warszawa-vi,lodzkie-sieradz-klasa-b-gr-viii").split(",");
const NKLUB = Number(opt("kluby", "3")); const POKAZ = argv.includes("--pokaz"); const KLUB = opt("klub", "");
console.warn = () => {};
const bledy: string[] = []; const ok = (w: boolean, t: string) => { if (!w) bledy.push(t); return w; };
const sr = (x: number[]) => (x.length ? x.reduce((a, b) => a + b, 0) / x.length : 0);
const LEWE = new Set(["LO", "LWA", "LP", "LS"]), PRAWE = new Set(["PO", "PWA", "PP", "PS"]);
const PARY: [string, string][] = [["LO", "PO"], ["LWA", "PWA"]]; // skrzydłowi „odwróceni” (lewonożny na prawym skrzydle) to świadoma taktyka
const BOKI_OBR = new Set(["LO", "PO", "LWA", "PWA"]);
const zlaNoga = (z: Zawodnik, slot: string) => (z.noga === "lewa" && PRAWE.has(slot)) || (z.noga === "prawa" && LEWE.has(slot));
const st = { kluby: 0, plany: 0, szczeble: new Map<string, number>(), mlodziezWiecej: 0, mlodziezMozna: 0, rotOszczedza: 0, rotMozna: 0, najSilniejszy: 0, oszczMniej: 0, oszczMozna: 0, rywalInstr: 0, rywalMozna: 0 };

let seedLos = 1;
const los = () => { seedLos = (seedLos * 1103515245 + 12345) >>> 0; return seedLos / 4294967296; };

/** Tydzień jak w lidze: urazy, pauza, niedostępny, zmęczeni, rozrzut formy (deterministycznie). */
function popsujTydzien(s: StanGry, klubId: string) {
  const ids = [...s.kluby[klubId].zawodnicy].filter((id) => s.zawodnicy[id]);
  for (const id of ids) { const z = s.zawodnicy[id]; z.forma = Math.round((los() * 6 - 3) * 10) / 10; z.kondycja = Math.round(78 + los() * 22); }
  const pole = ids.filter((id) => s.zawodnicy[id].poz !== "BR").sort((a, b) => s.zawodnicy[b].umiej - s.zawodnicy[a].umiej);
  if (pole.length > 16) { s.zawodnicy[pole[0]].kontuzja = 14; s.zawodnicy[pole[3 + Math.floor(los() * 6)]].kontuzja = 5; s.zawodnicy[pole[1 + Math.floor(los() * 4)]].zawieszenie = 1; s.niedostepni[pole[8 + Math.floor(los() * 4)]] = "powołanie"; }
}

const pref = (slot: string) => ROLE_SLOTU[slot as PozycjaSzczegolowa] ?? [];
const SRODEK = new Set(["SO", "DP", "SP", "OP", "NAP", "DN"]);
const BOCZNE = new Set(["skrzydlowy", "odwr_skrzydl", "odwrocony", "boczny_of", "wahadlowy", "odwrocony_obr"]);
const SRODKOWE = new Set(["stoper", "libero", "kotwica", "niszczyciel", "regista", "slup", "falszywa9"]);
function sprzeczna(r: { kod: string; atak: number; obrona: number }, slot: string, lista: string[]): boolean {
  if (slot === "BR" || lista.includes(r.kod)) return false;
  if (SRODEK.has(slot) ? BOCZNE.has(r.kod) : SRODKOWE.has(r.kod) || (r.kod === "kryjacy" && ["LP", "PP", "LS", "PS"].includes(slot))) return true;
  const ch = ["SO", "LO", "PO", "DP"].includes(slot) ? -1 : ["OP", "LS", "PS", "NAP", "DN"].includes(slot) ? 1 : 0;
  return ch < 0 ? r.atak - r.obrona > 0.25 : ch > 0 ? r.obrona - r.atak > 0.25 : false;
}

/** Siła XI = umiejętności na slocie z formą i świeżością (jak „najmocniejszy”: zmęczenie tylko przy ryzyku urazu < 65%). */
const sila = (s: StanGry, p: PlanAsystenta) => sr(p.xi.map((m) => { const z = s.zawodnicy[m.id]; return (z.umiej * (0.9 + 0.1 * Math.min(1, z.kondycja / 100)) + z.forma * 0.6) * dopasowanieDoSlotu(z, m.slot) * (z.kondycja < (z.poz === "BR" ? 45 : 65) ? 0.8 : 1); }));

function sprawdz(s: StanGry, p: PlanAsystenta, tr: TrybAsystenta, et: string) {
  st.plany++;
  const k = s.kluby[s.mojKlub]; const pz = k.poziom;
  const xi = p.xi.map((m) => m.id); const xs = xi.map((id) => s.zawodnicy[id]);
  const pula = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z && dostepny(s, z));
  ok(p.poprawny, `${et}: plan niepoprawny: ${p.bledy.join("; ")}`);
  ok(xi.length === Math.min(11, pula.length), `${et}: XI ${xi.length}/${Math.min(11, pula.length)}`);
  ok(new Set([...xi, ...p.lawka]).size === xi.length + p.lawka.length, `${et}: powtórzony zawodnik w XI/ławce`);
  for (const id of [...xi, ...p.lawka]) { const z = s.zawodnicy[id]; ok(!!z && dostepny(s, z), `${et}: niedostępny w kadrze meczu: ${z?.nazwisko} (uraz ${z?.kontuzja}, pauza ${z?.zawieszenie}, ${s.niedostepni[id] ?? ""})`); }
  ok(p.lawka.length <= rezerwowiWProtokole(s, "liga"), `${et}: ławka ${p.lawka.length} > ${rezerwowiWProtokole(s, "liga")}`);
  const bl = bledySkladu(s, s.mojKlub, xi, p.lawka); ok(!bl.length, `${et}: przepisy: ${bl.join("; ")}`);
  const sloty = FORMACJE_SLOTY[p.formacja] as PozycjaSzczegolowa[];
  ok(!!sloty, `${et}: nieznana formacja ${p.formacja}`);
  const brZdrowi = pula.filter((z) => z.poz === "BR");
  p.xi.forEach((m, i) => {
    const z = s.zawodnicy[m.id];
    ok(m.slot === sloty[i], `${et}: slot ${m.slot} ≠ formacja ${sloty[i]}`);
    // drugi bramkarz w polu — tylko gdy brakuje zdolnych zawodników z pola (przepisy gry na to pozwalają)
    if (z.poz === "BR" && m.slot !== "BR") ok(!pula.some((x) => x.poz !== "BR" && !xi.includes(x.id)), `${et}: bramkarz ${z.nazwisko} w polu (${m.slot}), choć są zawodnicy z pola`);
    if (m.slot === "BR" && brZdrowi.length) ok(z.poz === "BR", `${et}: w bramce ${z.nazwisko} (${z.poz}), choć jest zdrowy bramkarz`);
    ok(!!(ROLE_POZYCJI[z.poz] ?? []).find((r) => r.kod === m.rola), `${et}: rola ${m.rola} spoza katalogu ${z.poz}`);
    // rola sprzeczna z miejscem (spec niezależna od generatora): boczna na środku, ściśle środkowa na boku, ofensywna na
    // stoperze/bocznym obrońcy/„szóstce”, defensywna w ataku — dopuszczalna tylko, gdy zawodnik nie ma innej
    const sprz = (x: { kod: string; atak: number; obrona: number }) => sprzeczna(x, m.slot, pref(m.slot));
    const r = (ROLE_POZYCJI[z.poz] ?? []).find((x) => x.kod === m.rola);
    if (r && sprz(r)) ok(!(ROLE_POZYCJI[z.poz] ?? []).some((x) => !sprz(x)), `${et}: absurdalna rola ${m.rola} na ${m.slot} (${z.poz} ${z.nazwisko})`);
    ok(["obrona", "wsparcie", "atak"].includes(m.zadanie), `${et}: brak zadania`);
    // absurd pozycyjny: obca pozycja, gdy poza XI jest naturalny zawodnik niewiele słabszy (Młodzież: młody może wejść)
    const d = dopasowanieDoSlotu(z, m.slot);
    if (d < 0.76 && m.slot !== "BR") {
      const alt = pula.filter((x) => !xi.includes(x.id) && x.poz !== "BR" && dopasowanieDoSlotu(x, m.slot) >= 0.95 && x.umiej >= z.umiej - 4 && x.kondycja >= (tr === "rotacja" || tr === "oszczedzanie" ? 85 : 70) && (tr !== "mlodziez" || x.wiek <= z.wiek));
      ok(!alt.length, `${et}: ${z.nazwisko} (${z.pozS ?? z.poz}, ${Math.round(d * 100)}%) na ${m.slot}, a poza składem naturalny ${alt[0]?.nazwisko} (${alt[0]?.umiej} vs ${z.umiej})`);
    }
  });
  // noga: zamiana stronami dałaby obu naturalną stronę i co najmniej to samo dopasowanie
  for (const [l, pr] of PARY) {
    const iL = p.xi.findIndex((m) => m.slot === l), iP = p.xi.findIndex((m) => m.slot === pr); if (iL < 0 || iP < 0) continue;
    const a = s.zawodnicy[p.xi[iL].id], b = s.zawodnicy[p.xi[iP].id];
    if (zlaNoga(a, l) && zlaNoga(b, pr)) ok(dopasowanieDoSlotu(a, pr as PozycjaSzczegolowa) + dopasowanieDoSlotu(b, l as PozycjaSzczegolowa) < dopasowanieDoSlotu(a, l as PozycjaSzczegolowa) + dopasowanieDoSlotu(b, pr as PozycjaSzczegolowa) - 1e-9, `${et}: ${a.nazwisko} (${a.noga}) na ${l} i ${b.nazwisko} (${b.noga}) na ${pr} — zamiana stronami lepsza`);
  }
  for (const m of p.xi) {
    const z = s.zawodnicy[m.id];
    if (!BOKI_OBR.has(m.slot) || !zlaNoga(z, m.slot) || dopasowanieDoSlotu(z, m.slot) >= 0.999) continue;
    const alt = pula.filter((x) => !xi.includes(x.id) && x.poz !== "BR" && !zlaNoga(x, m.slot) && dopasowanieDoSlotu(x, m.slot) >= 0.999 && x.umiej >= z.umiej && x.kondycja >= z.kondycja - 5 && (tr !== "mlodziez" || x.wiek <= z.wiek));
    ok(!alt.length, `${et}: ${z.nazwisko} (${z.noga}, ${z.pozS}) na ${m.slot}, a poza składem naturalny ${alt[0]?.nazwisko} (${alt[0]?.noga}, ${alt[0]?.umiej} ≥ ${z.umiej})`);
  }
  // młodzieżowiec PZPN/ZPN
  const wym = wymogMlodziezowca(pz, s.sciezka, s.ligi[pz - 1]?.nazwa);
  const ml = (id: string) => liczySieJakoMlodziezowiec(s.zawodnicy[id], pz, s.sciezka);
  const mlPula = pula.filter((z) => ml(z.id)).length;
  if (wym > 0) {
    ok(xi.filter(ml).length >= Math.min(wym, mlPula), `${et}: młodzieżowców ${xi.filter(ml).length} < wymóg ${wym} (dostępnych ${mlPula})`);
    let ile = xi.filter(ml).length; for (const z of p.planZmian) ile += (ml(z.wchodzi) ? 1 : 0) - (ml(z.schodzi) ? 1 : 0);
    ok(ile >= Math.min(wym, mlPula), `${et}: po planowanych zmianach młodzieżowców ${ile} < ${wym}`);
  }
  const reg = regulyZmianMeczu(s, "liga");
  ok(p.planZmian.length <= reg.limit, `${et}: zmian ${p.planZmian.length} > ${reg.limit}`);
  for (const z of p.planZmian) { ok(xi.includes(z.schodzi) && p.lawka.includes(z.wchodzi), `${et}: zmiana spoza XI/ławki`); ok(s.zawodnicy[z.wchodzi]?.poz !== "BR", `${et}: bramkarz wchodzi za zawodnika z pola`); }
  // SFG i kapitan
  if (xi.length >= 11) {
    const f = p.sfg; const wyk = [...f.karne, f.wolneStrzal, f.wolneDosr, f.rozneLewa, f.rozneP].filter(Boolean) as string[];
    ok(f.karne.length >= 3 && !!f.wolneStrzal && !!f.rozneLewa && !!f.rozneP, `${et}: brak wykonawców SFG`);
    for (const id of wyk) { ok(xi.includes(id), `${et}: wykonawca SFG spoza XI`); ok(s.zawodnicy[id]?.poz !== "BR", `${et}: bramkarz wykonawcą SFG`); }
    ok(!!p.opaska && xi.includes(p.opaska), `${et}: opaska poza XI / brak`);
    ok(p.kapitanowie.length >= 1, `${et}: brak hierarchii kapitanów`);
  }
  return { sila: sila(s, p), kond: sr(xs.map((z) => z.kondycja)), u21: xs.filter((z) => z.wiek <= 21).length, ml: xi.filter(ml).length };
}

function sprawdzZastosowanie(s: StanGry, p: PlanAsystenta, tr: TrybAsystenta, et: string) {
  const t = s.taktyka; const xi = p.xi.map((m) => m.id);
  ok(t.auto === true && t.asystent?.tryb === tr, `${et}: AUTO/tryb nie zapisany`);
  ok(t.formacja === p.formacja, `${et}: formacja nie zapisana`);
  ok(JSON.stringify(t.sklad) === JSON.stringify(xi), `${et}: skład nie zapisany`);
  ok(JSON.stringify(t.lawka) === JSON.stringify(p.lawka), `${et}: ławka nie zapisana`);
  for (const m of p.xi) { ok(t.role?.[m.id] === m.rola, `${et}: rola ${s.zawodnicy[m.id].nazwisko} nie zapisana`); ok(t.asystent?.zadania?.[m.id] === m.zadanie, `${et}: zadanie nie zapisane`); }
  if (xi.length >= 11) {
    const w = s.wykonawcy ?? {}; for (const id of [w.karne, w.wolne, w.rozne]) ok(!!id && xi.includes(id), `${et}: s.wykonawcy spoza XI`);
    ok(!!s.kapitan && s.kluby[s.mojKlub].zawodnicy.includes(s.kapitan), `${et}: kapitan klubu nie ustawiony`);
  }
}

const t0 = performance.now();
for (const ziarno of ZIARNA) for (const scId of SC) {
  const sc = SCIEZKI.find((x) => x.id === scId); if (!sc) { bledy.push(`nieznana ścieżka ${scId}`); continue; }
  ustawZiarno(ziarno); seedLos = ziarno;
  const s = nowaGra("Audyt asystenta", sc);
  const start = s.ligi[s.ligi.length - 1].kluby[0];
  rozpocznijKariere(s, start);
  const t0Takt = JSON.parse(JSON.stringify(s.taktyka));
  for (const liga of s.ligi) {
    const kluby = [...liga.kluby].filter((id) => s.kluby[id] && !s.kluby[id].rezerwaDla).sort();
    const wybrane = Array.from({ length: Math.min(NKLUB, kluby.length) }, (_, i) => kluby[Math.floor((i + 0.5) * kluby.length / NKLUB)]);
    for (const klubId of wybrane) {
      st.kluby++; st.szczeble.set(liga.nazwa, (st.szczeble.get(liga.nazwa) ?? 0) + 1);
      s.mojKlub = klubId; s.kapitan = null; s.wykonawcy = {}; s.taktyka = JSON.parse(JSON.stringify(t0Takt)); s.taktyka.sklad = []; s.taktyka.role = {};
      popsujTydzien(s, klubId);
      const nazwa = `[${ziarno}/${scId}] ${liga.nazwa} — ${s.kluby[klubId].nazwa}`;
      // „poprzedni mecz”: auto ustawia skład, jedenastka gra 90 minut (zmęczenie)
      let poprzedni: PlanAsystenta | null = null;
      try { poprzedni = zastosujTryb(s, "auto"); } catch (e) { bledy.push(`${nazwa}: wyjątek ${(e as Error).message}`); continue; }
      if (!poprzedni) { bledy.push(`${nazwa}: brak planu`); continue; }
      for (const m of poprzedni.xi) s.zawodnicy[m.id].kondycja = Math.max(55, s.zawodnicy[m.id].kondycja - 18 - Math.floor(los() * 8));
      const stanT = JSON.stringify(s.taktyka), stanW = JSON.stringify(s.wykonawcy), kap = s.kapitan;
      const wyn = new Map<TrybAsystenta, ReturnType<typeof sprawdz>>(); const plany = new Map<TrybAsystenta, PlanAsystenta>();
      for (const tr of TRYBY_LISTA) {
        s.taktyka = JSON.parse(stanT); s.wykonawcy = JSON.parse(stanW); s.kapitan = kap;
        let p: PlanAsystenta | null = null;
        try { p = zastosujTryb(s, tr, true); } catch (e) { bledy.push(`${nazwa} [${tr}]: wyjątek ${(e as Error).message}`); continue; }
        if (!ok(!!p && p.poprawny, `${nazwa} [${tr}]: tryb nie ustawił drużyny (${p?.bledy.join("; ")})`) || !p) continue;
        plany.set(tr, p); wyn.set(tr, sprawdz(s, p, tr, `${nazwa} [${tr}]`)); sprawdzZastosowanie(s, p, tr, `${nazwa} [${tr}]`);
        if (KLUB && s.kluby[klubId].nazwa.includes(KLUB)) console.log(`${tr} ${p.formacja}: ${p.xi.map((m) => { const z = s.zawodnicy[m.id]; return `${m.slot}:${z.nazwisko}(${z.pozS ?? z.poz}${(z.pozycjeDodatkowe ?? []).length ? "+" + z.pozycjeDodatkowe!.join("/") : ""},${z.noga[0]},${z.umiej},k${Math.round(z.kondycja)},${m.ocena},${m.rola})`; }).join(" ")}`);
      }
      s.taktyka = JSON.parse(stanT);
      const a = wyn.get("auto"), n = wyn.get("najmocniejszy"), r = wyn.get("rotacja"), m = wyn.get("mlodziez"), o = wyn.get("oszczedzanie");
      if (a && n && r && m && o) {
        // Najmocniejszy: w TEJ SAMEJ formacji co każdy inny tryb jego XI jest co najmniej tak silna (formację każdy tryb
        // wybiera modelem silnika — inna formacja może dać więcej punktów słabszą nominalnie jedenastką)
        s.taktyka = JSON.parse(stanT);
        let najslabiej = Infinity, ktory = "";
        for (const [tr, x] of wyn) {
          if (tr === "najmocniejszy") continue;
          const pn = planAsystenta(s, { tryb: "najmocniejszy", formacja: plany.get(tr)!.formacja });
          const sn = sila(s, pn); const roznica = sn / Math.max(1e-9, x.sila);
          if (roznica < najslabiej) { najslabiej = roznica; ktory = `${tr} ${plany.get(tr)!.formacja}: ${sn.toFixed(1)} < ${x.sila.toFixed(1)}`; }
        }
        if (najslabiej >= 0.995) st.najSilniejszy++; else ok(false, `${nazwa}: Najmocniejszy słabszy od innego trybu w tej samej formacji (${ktory})`);
        // Rotacja: zmęczeni po poprzednim meczu odpoczywają (gdy jest kim ich zastąpić)
        const zmeczeni = poprzedni.xi.map((x) => x.id).filter((id) => s.zawodnicy[id].kondycja < 75 && s.zawodnicy[id].poz !== "BR");
        if (zmeczeni.length) {
          st.rotMozna++;
          const ileR = plany.get("rotacja")!.xi.filter((x) => zmeczeni.includes(x.id)).length, ileA = plany.get("auto")!.xi.filter((x) => zmeczeni.includes(x.id)).length;
          if (ileR < ileA || (ileR === 0 && ileA === 0)) st.rotOszczedza++;
          ok(ileR <= ileA, `${nazwa}: Rotacja gra większą liczbą zmęczonych (${ileR}) niż auto (${ileA})`);
          ok(r.kond >= a.kond - 0.5, `${nazwa}: Rotacja mniej świeża (${r.kond.toFixed(1)} < ${a.kond.toFixed(1)})`);
        }
        // Młodzież: więcej U-21 niż auto, gdy młodzi są w kadrze meczu
        const mlodzi = s.kluby[klubId].zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && dostepny(s, z) && z.wiek <= 21 && z.poz !== "BR");
        if (mlodzi.length > a.u21) { st.mlodziezMozna++; if (m.u21 > a.u21) st.mlodziezWiecej++; }
        ok(m.u21 >= a.u21, `${nazwa}: Młodzież ma mniej U-21 (${m.u21}) niż auto (${a.u21})`);
        // Oszczędzanie: mniej kluczowych niż auto
        const kl = kluczowiKadry(s, s.kluby[klubId].zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && dostepny(s, z)));
        const kA = plany.get("auto")!.xi.filter((x) => kl.has(x.id) && s.zawodnicy[x.id].poz !== "BR").length, kO = plany.get("oszczedzanie")!.xi.filter((x) => kl.has(x.id) && s.zawodnicy[x.id].poz !== "BR").length;
        if (kA > 0) { st.oszczMozna++; if (kO < kA) st.oszczMniej++; }
        ok(kO <= kA, `${nazwa}: Oszczędzanie gra większą liczbą kluczowych (${kO}) niż auto (${kA})`);
        const pr = plany.get("podRywala")!; if (pr.rywal) { st.rywalMozna++; if (pr.instrukcjeRywal.length) st.rywalInstr++; }
        if (POKAZ) console.log(`${nazwa}: ${[...plany.entries()].map(([tr, p]) => `${tr} ${p.formacja} XI ${wyn.get(tr)!.sila.toFixed(1)}/${wyn.get(tr)!.kond.toFixed(0)}% U21 ${wyn.get(tr)!.u21} ml ${wyn.get(tr)!.ml}`).join(" | ")}`);
      }
      // sprzątanie (kolejne kluby tej ligi to rywale — bez sztucznych urazów)
      for (const id of s.kluby[klubId].zawodnicy) { const z = s.zawodnicy[id]; if (z) { z.kontuzja = 0; z.zawieszenie = 0; z.kondycja = 95; delete s.niedostepni[id]; } }
    }
  }
}
console.log(`Kluby: ${st.kluby} (${[...st.szczeble.keys()].length} lig: ${[...st.szczeble.keys()].slice(0, 12).join(", ")}…), plany: ${st.plany}, ${((performance.now() - t0) / 1000).toFixed(0)} s`);
console.log(`Najmocniejszy = najsilniejsza XI: ${st.najSilniejszy}/${st.kluby} · Rotacja oszczędza zmęczonych: ${st.rotOszczedza}/${st.rotMozna} · Młodzież więcej U-21 niż auto: ${st.mlodziezWiecej}/${st.mlodziezMozna} · Oszczędzanie mniej kluczowych: ${st.oszczMniej}/${st.oszczMozna} · Pod rywala z instrukcjami: ${st.rywalInstr}/${st.rywalMozna}`);
if (st.mlodziezMozna) ok(st.mlodziezWiecej / st.mlodziezMozna >= 0.8, `Młodzież daje więcej U-21 tylko w ${st.mlodziezWiecej}/${st.mlodziezMozna}`);
if (st.rotMozna) ok(st.rotOszczedza / st.rotMozna >= 0.8, `Rotacja oszczędza zmęczonych tylko w ${st.rotOszczedza}/${st.rotMozna}`);
if (st.oszczMozna) ok(st.oszczMniej / st.oszczMozna >= 0.8, `Oszczędzanie odciąża kluczowych tylko w ${st.oszczMniej}/${st.oszczMozna}`);
if (st.rywalMozna) ok(st.rywalInstr / st.rywalMozna >= 0.9, `Pod rywala bez instrukcji w ${st.rywalMozna - st.rywalInstr}/${st.rywalMozna}`);
if (bledy.length) {
  const u = [...new Set(bledy)]; const typy = new Map<string, number>();
  for (const b of u) { const k = b.replace(/^\[[^\]]*\][^:]*?: /, "").replace(/\[[a-zA-Z]+\]: /, "").replace(/[A-ZŁŚŻŹĆ][a-ząęółśżźćń-]+/g, "X").replace(/\d+[,.]?\d*/g, "N").slice(0, 70); typy.set(k, (typy.get(k) ?? 0) + 1); }
  console.log(`\n✗ ${u.length} błędów. Rodzaje:\n${[...typy.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, n]) => `  ${n}× ${k}`).join("\n")}\nPrzykłady:\n${u.slice(0, 30).join("\n")}`);
  process.exit(1);
}
console.log("✓ audyt trybów asystenta AUTO: 0 błędów");
