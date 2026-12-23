// Tester łatki 1.13 „Żywy świat + asystent AUTO” (JEDEN SILNIK A–Z: kariera menedżera, kariera zawodnika i kadry
// korzystają z tych samych modułów — nic tu nie jest kopią).
//  A. ŻYWY ŚWIAT (kariera menedżera, cały sezon 2026/27 + przełom na 2027/28): kluby AI same kupują i wypożyczają w oknach
//     PZPN (lato i zima) oraz w trakcie sezonu (wolni zawodnicy), zwalniają i zatrudniają trenerów, zawodnicy łapią urazy
//     i kończą kariery; kronika („🌍 Żywy świat”) trafia do skrzynki (menedżer) i do dziennika (zawodnik); nowySezon daje
//     sezon 2027/28 z nowymi terminarzami, awansami i spadkami. Twarze: ta sama osoba (imię i nazwisko trenera) = jedno DNA,
//     trener z rynku zabiera swoją twarz do nowego klubu, nowy trener nie jest imiennikiem trenera innego klubu.
//  B. ASYSTENT AUTO A–Z: losowe kluby z KAŻDEGO szczebla (Ekstraklasa … klasa B) w karierze menedżera i zawodnika oraz
//     kadra narodowa — ustawDruzyneAZ / ustawKadreAZ + kontrolaDruzynyAZ: brak złej pozycji (bramkarz tylko w bramce),
//     role (kapitan, karne, wolne, rożne) z jedenastki, ławka i zmiany wg przepisów ligi (zasadyZmian — ta sama tabela
//     co mecz na żywo), kontuzjowani i pauzujący poza kadrą meczową.
//  C. Z KALENDARZA ZAWODNIKA: puchar juniorów na żywo (ta sama droga co liga juniorów: meczNaZywoDnia →
//     przygotujMeczZawodnika → MeczNaZywo → zakonczMeczZawodnika), mecz kadry po powołaniu (na żywo, wynik w meczu kadry,
//     występ w z.kadry i w meczach kariery, drużyny meczowe znikają), mecze UEFA w statystykach zawodnika.
//  D. Determinizm: dwa przebiegi z tym samym ziarnem = ten sam świat, ta sama kronika, te same drużyny AUTO.
//  E. Regresja (paczka 1.13): kariera zawodnika po innej karierze w TYM SAMYM procesie (jak §16 testera parytetu: mecz na
//     żywo, sparingi trenera AI, kadry) = ten sam przebieg co w świeżym procesie (cały stan gry dzień po dniu). Wcześniej
//     o przebiegu decydował stan procesu: silnik UEFA (generatorPucharowEuropejskich/most, import()) załadowany przez
//     poprzednią grę albo nie oraz pamięć modułów poprzedniej gry (engine/resetModulow; scripts/latka113/przebiegKZ.ts).
//   npx tsx scripts/latka113/tester.ts [--szybko]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { createHash } from "node:crypto";
import { performance } from "node:perf_hooks";
import type { StanGry } from "../../src/engine/types";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijKariere, nowySezon } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { dostepny } from "../../src/engine/mecz";
import { opaskaNaBoisku } from "../../src/engine/kapitanowie";
import { zasadyZmian, rozpocznijMeczNaZywo, krokMinuty, decyzjaAuto, type MeczLive } from "../../src/engine/meczNaZywo";
import { przegladSwiata, PREFIKS_KRONIKI, stanKroniki } from "../../src/engine/kronikaSwiata";
import { zwolnijTreneraAI, obsadzWakat, uwolnijTrenera, idOsobyTrenera } from "../../src/data/trenerzy";
import { ustawDruzyneAZ, ustawKadreAZ, kontrolaDruzynyAZ } from "../../src/engine/generatorTaktyki";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, dalejDzienZawodnika, mojZawodnik, kzStan, meczNaZywoDnia, zakonczMeczZawodnika, przygotujMeczZawodnika, oczyZawodnika, przejdzDoKlubu } from "../../src/engine/karieraZawodnika";
import { wpisyDziennika } from "../../src/engine/karieraZawodnika/wspolne";
import { meczPucharuJun } from "../../src/engine/ligaJuniorow";
import { stanReprezentacji } from "../../src/engine/generatorReprezentacji/studio";
import { meczKadryDnia, KLUB_KADRY_PL, KLUB_KADRY_RYWAL } from "../../src/engine/generatorReprezentacji/naZywo";
import { zaladujUefa } from "../../src/engine/generatorPucharowEuropejskich/most";
import { statySezonu } from "../../src/engine/statystykiLigowe/odczyt";
import { dataGry } from "../../src/engine/extranet";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { propozycjeTwarzy } from "../../src/engine/tworzenieZawodnika";
import { startMeczuZawodnika } from "../../src/engine/karieraZawodnika/mecz";
import { dograjDoKonca, przerwa, mowaTreneraAI, mowaWPrzerwie } from "../../src/engine/meczNaZywo";
import { planujSparingiTreneraAI } from "../../src/engine/okres";
import { przebiegKZ } from "./przebiegKZ";

const SZYBKO = process.argv.includes("--szybko");
const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } return w; };
const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const hasz = (x: unknown) => createHash("sha1").update(JSON.stringify(x)).digest("hex").slice(0, 12);
const rozegraj = (s: StanGry, m: MeczLive) => { let n = 0; while (!m.koniec && n++ < 400) { krokMinuty(s, m); if (m.oczy?.moment) decyzjaAuto(m); } };
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const t0 = performance.now(); const czas = () => `${Math.round((performance.now() - t0) / 1000)} s`;
const sc = (id: string) => SCIEZKI.find((x) => x.id === id)!;

/** Odcisk żywego świata: rejestr ruchów, karuzela trenerska, kronika, trenerzy klubów (imię, DNA). */
function odcisk(s: StanGry) {
  const k = stanKroniki(s);
  const cz = { p: hasz(przegladSwiata(s)), t: hasz(k.trenerzy), e: hasz(k.emerytury.length), w: hasz(s.wiadomosci.filter((w) => w.tekst.startsWith(PREFIKS_KRONIKI)).map((w) => w.tekst)),
    tr: hasz(Object.values(s.kluby).map((x) => [x.id, x.trenerImie, x.trenerNazwisko, x.trenerDna])) };
  return Object.entries(cz).map(([a, b]) => `${a}:${b}`).join(" ");
}

// ═══ A. ŻYWY ŚWIAT ═══
console.log("A. Żywy świat: kluby AI, trenerzy, zawodnicy i media przez cały sezon (kariera menedżera)");
function swiatMenedzera(ziarno: number) {
  ustawZiarno(ziarno);
  const s = cisza(() => nowaGra("Tester Świata", sc("krakow-i")));
  const liga = s.ligi.find((l) => l.poziom === 3) ?? s.ligi[0];
  cisza(() => rozpocznijKariere(s, liga.kluby[2] ?? liga.kluby[0]));
  s.taktyka.auto = true;
  return s;
}
const DNI_DET = 120;
let odciskDet = "";
// D (część 1): przebieg wzorcowy — 120 dni tego samego świata PRZED wszystkim innym; sekcja A gra ten sam świat od zera
// i w 120. dniu porównuje odcisk (dwa przebiegi z jednym ziarnem w jednym procesie = to samo)
const odciskWzor = (() => { const s2 = swiatMenedzera(1130); for (let d = 0; d < DNI_DET; d++) cisza(() => dalejDzien(s2)); return odcisk(s2); })();
const sA = swiatMenedzera(1130);
{
  const trenerzy0 = Object.fromEntries(Object.values(sA.kluby).map((k) => [k.id, `${k.trenerImie} ${k.trenerNazwisko}`]));
  let dni = 0, wyjatki = 0; const kronika: string[] = [];
  for (; dni < 420 && !sA.koniecSezonu; dni++) {
    const w0 = sA.wiadomosci[0];
    try { cisza(() => dalejDzien(sA)); } catch (e) { if (wyjatki++ < 3) console.log(`   wyjątek dnia ${dni}: ${String(e).slice(0, 160)}`); }
    for (const w of sA.wiadomosci) { if (w === w0) break; if (w.tekst.startsWith(PREFIKS_KRONIKI)) kronika.push(w.tekst); }
    if (dni + 1 === DNI_DET) odciskDet = odcisk(sA);
  }
  ok(wyjatki === 0 && sA.koniecSezonu, `sezon ${sA.sezon}/${(sA.sezon + 1) % 100} rozegrany dzień po dniu (${dni} dni, wyjątków ${wyjatki}, ${czas()})`);
  const p = przegladSwiata(sA);
  console.log(`   ruchy klubów AI: lato ${p.transferyLato} transferów + ${p.wypozyczeniaLato} wypożyczeń, zima ${p.transferyZima} + ${p.wypozyczeniaZima}, w trakcie rund ${p.wTrakcieSezonu}`);
  ok(p.transferyLato + p.wypozyczeniaLato >= 20, `okno letnie: kluby AI kupują i wypożyczają między sobą (${p.transferyLato + p.wypozyczeniaLato})`);
  ok(p.transferyZima + p.wypozyczeniaZima >= 5, `okno zimowe (po rundzie jesiennej): ruchy klubów AI (${p.transferyZima + p.wypozyczeniaZima})`);
  ok(p.wypozyczeniaLato + p.wypozyczeniaZima >= 3, `wypożyczenia między klubami AI (${p.wypozyczeniaLato + p.wypozyczeniaZima})`);
  ok(p.wTrakcieSezonu >= 1, `ruchy w trakcie rund (wolni zawodnicy / okna niższych lig): ${p.wTrakcieSezonu}`);
  const zm = p.zmianyTrenerow; const zmienione = Object.values(sA.kluby).filter((k) => k.id !== sA.mojKlub && trenerzy0[k.id] !== `${k.trenerImie} ${k.trenerNazwisko}`).length;
  ok(zm.length >= 3 && zmienione >= 3, `karuzela trenerska w trakcie sezonu: ${zm.length} zmian w kronice (${zm.filter((t) => t.powod === "wyniki").length} za wyniki), ${zmienione} klubów z nowym trenerem`);
  ok(zm.every((t) => t.stary !== t.nowy && !!t.nowy), "każda zmiana trenera: inny człowiek na ławce");
  ok(kronika.length >= 10, `kronika „${PREFIKS_KRONIKI} — przegląd tygodnia” w skrzynce (${kronika.length} wydań), np. „${(kronika.find((t) => /Ławki|Urazy/.test(t)) ?? kronika[0] ?? "").slice(0, 150)}…”`);
  ok(kronika.some((t) => /między klubami/.test(t)) && kronika.some((t) => /Ławki trenerskie/.test(t)) && kronika.some((t) => /Urazy/.test(t)), "kronika mówi o transferach, ławkach trenerskich i urazach");
  { const moj = sA.kluby[sA.mojKlub].nazwa; ok(!kronika.some((t) => t.includes(` z ${moj} do `) || t.includes(` do ${moj};`) || t.includes(` do ${moj}.`)), "kronika nie opisuje ruchów klubu gracza (o nich mówią jego własne wiadomości)"); }
  ok(!kronika.some((t) => /źródł|https?:/i.test(t)), "kronika bez słowa „źródło” i adresów");

  // tożsamość trenerów: ta sama osoba = to samo DNA; żaden trener nie prowadzi dwóch klubów
  const poId = new Map<string, Set<number>>(); const poNazwisku = new Map<string, string[]>();
  for (const k of Object.values(sA.kluby)) {
    if (k.id === sA.mojKlub || !k.trenerNazwisko) continue;
    const id = idOsobyTrenera(k)!; if (k.trenerId && k.trenerDna != null) { if (!poId.has(k.trenerId)) poId.set(k.trenerId, new Set()); poId.get(k.trenerId)!.add(k.trenerDna); }
    poNazwisku.set(id, [...(poNazwisku.get(id) ?? []), k.nazwa]);
  }
  const dwaKluby = [...poNazwisku.entries()].filter(([, v]) => v.length > 1);
  ok([...poId.values()].every((x) => x.size === 1), `ta sama osoba = jedna twarz (${poId.size} trenerów z DNA)`);
  ok(dwaKluby.length === 0, `żaden trener nie prowadzi dwóch klubów naraz${dwaKluby.length ? `: ${dwaKluby.slice(0, 2).map(([n, v]) => `${n} (${v.join(", ")})`).join("; ")}` : ""}`);
  const bezDna = Object.values(sA.kluby).filter((k) => k.id !== sA.mojKlub && k.trenerNazwisko && (k.trenerDna == null || k.trenerId !== idOsobyTrenera(k)));
  ok(bezDna.length === 0, `każdy trener AI ma tożsamość i DNA zgodne z imieniem (${bezDna.length} bez: ${bezDna.slice(0, 2).map((k) => k.nazwa).join(", ")})`);
  // trener zwolniony idzie na rynek ze swoją twarzą i zabiera ją do nowego klubu
  const [k1, k2] = Object.values(sA.kluby).filter((k) => k.id !== sA.mojKlub && k.poziom === 4 && k.trenerDna != null && !k.trenerKraj).sort((a, b) => a.id.localeCompare(b.id));
  const kto = `${k1.trenerImie} ${k1.trenerNazwisko}`, dna1 = k1.trenerDna;
  cisza(() => zwolnijTreneraAI(sA, k1));
  const naRynku = (sA.trenerzyWolni ?? []).find((t) => `${t.imie} ${t.nazwisko}` === kto);
  ok(!!naRynku && naRynku.dna === dna1 && `${k1.trenerImie} ${k1.trenerNazwisko}` !== kto && k1.trenerDna !== dna1, `zwolniony trener (${kto}) na rynku z tą samą twarzą; następca — inna osoba, inne DNA`);
  sA.trenerzyWolni = [naRynku!, ...(sA.trenerzyWolni ?? []).filter((t) => t !== naRynku)];
  const r0 = Math.random; Math.random = () => 0.99; // test: następca z rynku (bez losowania cudzoziemca)
  try { uwolnijTrenera(sA, k2); obsadzWakat(sA, k2); } finally { Math.random = r0; }
  ok(`${k2.trenerImie} ${k2.trenerNazwisko}` === kto && k2.trenerDna === dna1, `ten sam trener w nowym klubie (${k2.nazwa}) = ta sama twarz (DNA ${dna1})`);

  // przełom sezonu: 2027/28 automatycznie z istniejących modułów (nowySezon)
  const sez0 = sA.sezon, poziomy0 = Object.fromEntries(Object.values(sA.kluby).map((k) => [k.id, k.poziom]));
  const wyd0 = stanKroniki(sA).wydania;
  cisza(() => nowySezon(sA));
  const zmianaPoz = Object.values(sA.kluby).filter((k) => poziomy0[k.id] != null && poziomy0[k.id] !== k.poziom).length;
  ok(sA.sezon === sez0 + 1 && !sA.koniecSezonu && sA.ligi.every((l) => l.terminarz.length > 0) && sA.kolejka === 0, `nowy sezon ${sA.sezon}/${(sA.sezon + 1) % 100}: nowe terminarze we wszystkich ligach (${sA.ligi.length})`);
  ok(zmianaPoz >= 4, `awanse i spadki po sezonie: ${zmianaPoz} klubów zmieniło szczebel`);
  const lato = sA.wiadomosci.find((w) => w.tekst.startsWith(`${PREFIKS_KRONIKI} — lato ${sA.sezon}`));
  ok(!!lato && stanKroniki(sA).wydania > wyd0, `kronika przełomu sezonu: „${(lato?.tekst ?? "—").slice(0, 160)}…”`);
  const em = przegladSwiata(sA, sez0).emerytury;
  ok(em.length >= 10 && /Karierę kończy/.test(lato?.tekst ?? ""), `końce karier w świecie (emeryturaSwiata): ${em.length}`);
  let wyj2 = 0; for (let d = 0; d < 20; d++) { try { cisza(() => dalejDzien(sA)); } catch { wyj2++; } }
  ok(wyj2 === 0, "nowy sezon gra się dalej (20 dni bez wyjątku)");
}

// ═══ B. ASYSTENT AUTO A–Z ═══
console.log(`B. Asystent AUTO A–Z: drużyna meczowa w każdym trybie i na każdym szczeblu (${czas()})`);
{
  let druzyn = 0; const szczeble = new Set<number>(); const zle: string[] = [];
  let los = 11; const L = () => { los = (los * 1103515245 + 12345) >>> 0; return los / 4294967296; };
  for (const [sciezka, ziarno] of [["krakow-i", 3], ["opolskie-b11", 5], ["lodzkie-sieradz-klasa-b-gr-viii", 7]] as const) {
    if (!sc(sciezka)) { zle.push(`brak ścieżki ${sciezka}`); continue; }
    ustawZiarno(ziarno);
    const s = cisza(() => nowaGra("Tester AZ", sc(sciezka)));
    cisza(() => rozpocznijKariere(s, s.ligi[0].kluby[0]));
    const takt0 = JSON.stringify(s.taktyka);
    for (const liga of s.ligi) {
      const kluby = [...liga.kluby].sort(() => L() - 0.5).slice(0, SZYBKO ? 1 : 2);
      for (const kid of kluby) {
        s.mojKlub = kid; s.kapitan = null; s.wykonawcy = {}; s.taktyka = JSON.parse(takt0); s.taktyka.sklad = []; s.taktyka.role = {}; s.taktyka.auto = true;
        // tydzień ligowy: uraz, pauza za kartki
        const pole = s.kluby[kid].zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.poz !== "BR").sort((a, b) => b.umiej - a.umiej);
        if (pole.length > 15) { pole[0].kontuzja = 10; pole[1].zawieszenie = 1; }
        const rywal = liga.kluby.find((x) => x !== kid)!;
        const { druzyna: d } = cisza(() => ustawDruzyneAZ(s, { rywalId: rywal, uSiebie: L() < 0.5, zastosuj: true }));
        const b = kontrolaDruzynyAZ(s, d);
        const zz = zasadyZmian(s);
        if (d.rezerwowi !== zz.lawka) b.push(`ławka wg asystenta ${d.rezerwowi} ≠ przepisy meczu ${zz.lawka}`);
        if (d.zmiany.limit !== zz.limit && !(zz.powrotne && d.zmiany.powrotne)) b.push(`zmiany ${d.zmiany.limit} ≠ przepisy meczu ${zz.limit}`);
        if (liga.poziom <= 4 && (d.zmiany.limit !== 5 || d.rezerwowi !== (liga.poziom <= 1 ? 12 : 9))) b.push(`szczebel centralny: ${d.zmiany.limit} zmian / ${d.rezerwowi} rezerwowych (PZPN 2026/27: 5 / ${liga.poziom <= 1 ? 12 : 9})`);
        if (d.xi.some((m) => !dostepny(s, s.zawodnicy[m.id])) || [...d.lawka].some((id) => !dostepny(s, s.zawodnicy[id]))) b.push("kontuzjowany lub pauzujący w kadrze meczowej");
        if (s.taktyka.sklad.join() !== d.xi.map((m) => m.id).join() || s.taktyka.formacja !== d.formacja) b.push("drużyna nie zastosowana w taktyce (skład / formacja)");
        if (d.role.kapitan !== opaskaNaBoisku(s, kid, s.taktyka.sklad)) b.push("opaska drużyny ≠ opaska na boisku (hierarchia kapitanów)");
        if (b.length) zle.push(`${sciezka} ${liga.nazwa} ${s.kluby[kid].nazwa}: ${b.join("; ")}`);
        druzyn++; szczeble.add(liga.poziom);
        if (pole.length > 15) { pole[0].kontuzja = 0; pole[1].zawieszenie = 0; }
      }
    }
  }
  ok(zle.length === 0 && szczeble.size >= 9, `kariera menedżera (AUTO): ${druzyn} drużyn na ${szczeble.size} szczeblach — XI, ławka, role i zmiany wg przepisów${zle.length ? ` — BŁĘDY: ${zle.slice(0, 4).join(" | ")}` : ""}`);

  // kariera zawodnika: skład ustala trener AI klubu zawodnika — ta sama funkcja
  {
    ustawZiarno(21); let s = cisza(() => swiatDlaKreatora("krakow-i"));
    const kl = klubyStartowe(s, "amator")[0];
    s = cisza(() => stworzKariereZawodnika(s, { imie: "Adam", nazwisko: "Asystentowy", dataUr: `01.03.${s.sezon - 21}`, pozS: "SP", noga: "prawa", wzrost: 180, start: "amator", klubId: kl.klubId }));
    const zleZ: string[] = []; let n = 0;
    for (const poz of [1, 3, 5, 7]) {
      const cel = Object.values(s.kluby).filter((k) => k.poziom === poz && k.id !== s.mojKlub).sort((a, b) => a.id.localeCompare(b.id))[0];
      if (!cel || !cisza(() => przejdzDoKlubu(s, cel.id, "seniorzy"))) continue;
      const { druzyna: d } = cisza(() => ustawDruzyneAZ(s, { zastosuj: true }));
      const b = kontrolaDruzynyAZ(s, d); if (d.tryb !== "zawodnik") b.push(`tryb ${d.tryb}`);
      if (d.rezerwowi !== zasadyZmian(s).lawka) b.push(`ławka ${d.rezerwowi} ≠ ${zasadyZmian(s).lawka}`);
      if (b.length) zleZ.push(`${cel.nazwa}: ${b.join("; ")}`); n++;
    }
    ok(n >= 4 && zleZ.length === 0, `kariera zawodnika (trener AI): ${n} klubów różnych szczebli — ta sama drużyna A–Z${zleZ.length ? ` — ${zleZ.join(" | ")}` : ""}`);
  }

  // kadra narodowa: selekcjoner AI i gracz-selekcjoner z AUTO — ustawKadreAZ
  {
    const s = sA; const zleK: string[] = []; let n = 0;
    const polacy = Object.values(s.zawodnicy).filter((z) => (!z.kraj || z.kraj === "Polska") && z.klubId && (s.kluby[z.klubId]?.poziom ?? 9) <= 3).sort((a, b) => b.umiej - a.umiej || a.id.localeCompare(b.id));
    for (let i = 0; i < 6; i++) {
      const okno = polacy.slice(i * 30, i * 30 + 60); const pula = okno.filter((_, j) => (j + i) % 2 === 0);
      // 3 BR zawsze: co drugi z okna może nie trafić żadnego bramkarza (świat 2.1.17: 6 BR w oknie zestawu 0, wszyscy na
      // nieparzystych miejscach) — dopełnienie bramkarzami z całego okna
      const br = [...pula, ...okno.filter((z) => !pula.includes(z))].filter((z) => z.poz === "BR").slice(0, 3); const pole = pula.filter((z) => z.poz !== "BR").slice(0, 20 + i);
      const ludzie = [...br, ...pole].map((z) => ({ id: z.id, poz: z.poz, umiej: z.umiej, forma: z.forma, kondycja: z.kondycja, nazwisko: z.nazwisko }));
      const d = ustawKadreAZ(s, ludzie, i % 2 === 0);
      if (!d) { zleK.push(`zestaw ${i}: brak składu`); continue; }
      const b = kontrolaDruzynyAZ(s, d, ludzie.map((o) => ({ id: o.id, poz: o.poz })));
      const ileRez = i % 2 === 0 ? 15 : 12; // 1.17: towarzyski kadry A — 15 rezerwowych, o punkty — 12
      if (d.rezerwowi !== ileRez || d.lawka.length > ileRez) b.push(`ławka kadry ${d.lawka.length}/${d.rezerwowi} (przepisy: ${ileRez})`);
      if (b.length) zleK.push(`zestaw ${i}: ${b.join("; ")}`); n++;
    }
    ok(n === 6 && zleK.length === 0, `kadra: ${n} składów z powołanych (3 BR + 20–25 z pola) — bramkarz w bramce, role z XI, 12 rezerwowych${zleK.length ? ` — ${zleK.join(" | ")}` : ""}`);
  }
}

// ═══ C. Z KALENDARZA ZAWODNIKA ═══
async function sekcjaC() {
  console.log(`C. Kalendarz zawodnika: puchar juniorów i mecz kadry na żywo, UEFA w statystykach (${czas()})`);
  // C1. puchar juniorów na żywo — ta sama droga co liga juniorów
  {
    ustawZiarno(7373); let s = cisza(() => swiatDlaKreatora("pomorskie-gdansk"));
    const kl = klubyStartowe(s, "akademiaU17")[0];
    s = cisza(() => stworzKariereZawodnika(s, { imie: "Jan", nazwisko: "Pucharowy", dataUr: `01.03.${s.sezon - 15}`, pozS: "NAP", noga: "prawa", wzrost: 176, start: "akademiaU17", klubId: kl.klubId }));
    let zagrane = 0, wynikiOk = 0, zapisane = 0; const opis: string[] = []; let dziennikSwiata = 0;
    for (let i = 0; i < 330 && zagrane < 2; i++) {
      const md = meczNaZywoDnia(s);
      const puch = md?.rodzaj === "junior" && md.jun?.puchar;
      if (!puch) { const r = cisza(() => dalejDzienZawodnika(s)); if (r.wpisy.some((w) => w.startsWith(PREFIKS_KRONIKI))) dziennikSwiata++; continue; }
      const mp = cisza(() => przygotujMeczZawodnika(s, md!))!;
      const m = cisza(() => rozpocznijMeczNaZywo(s, mp.para[0], mp.para[1], mp.opcje));
      if (mp.puchar) m.puchar = { nazwa: mp.puchar.nazwa, dogrywka: mp.puchar.dogrywka };
      if (mp.rola !== "poza") oczyZawodnika(s, m);
      cisza(() => rozegraj(s, m));
      const r = cisza(() => zakonczMeczZawodnika(s, m, mp));
      const moje = m.dom.klubId === s.mojKlub ? `${m.gd}:${m.gg}` : `${m.gg}:${m.gd}`;
      const mz = (r.mecze ?? (r.mecz ? [r.mecz] : [])).find((x) => x.rozgrywki === md!.jun!.puchar);
      const wKz = kzStan(s).mecze.some((x) => x.rozgrywki === md!.jun!.puchar);
      const wJun = (s.meczeJun ?? []).some((x) => x.puchar === md!.jun!.puchar);
      if (mz?.wynik === moje) wynikiOk++;
      if (wKz && wJun) zapisane++;
      opis.push(`${md!.jun!.puchar}: ${s.kluby[m.dom.klubId]?.nazwa ?? "?"} — ${s.kluby[m.gosc.klubId]?.nazwa ?? "?"} ${m.gd}:${m.gg}${m.karne?.zwyciezca ? " (k.)" : ""}`);
      if (s.goscieJun) bledy.push("puchar juniorów: kadra gości została w świecie");
      zagrane++;
    }
    ok(zagrane >= 1, `puchar juniorów zagrany na żywo z kalendarza: ${zagrane} (${opis.join("; ")})`);
    ok(zagrane > 0 && wynikiOk === zagrane && zapisane === zagrane, `wynik meczu pucharowego w raporcie dnia (${wynikiOk}/${zagrane}), w meczach kariery i meczach juniorów (${zapisane}/${zagrane})`);
    ok(meczPucharuJun(s, "U17", 5) !== undefined, "meczPucharuJun: wspólna para pucharu juniorów (liga juniorów i kalendarz)");
    ok(dziennikSwiata >= 3 && wpisyDziennika(s, 400).some((w) => JSON.stringify(w).includes("Żywy świat")), `kronika świata w dzienniku zawodnika (${dziennikSwiata} dni z wpisem)`);
  }
  // C2. mecz kadry na żywo po powołaniu
  {
    ustawZiarno(5); let s = cisza(() => swiatDlaKreatora("krakow-i"));
    const kl = klubyStartowe(s, "akademiaU19")[0];
    s = cisza(() => stworzKariereZawodnika(s, { imie: "Karol", nazwisko: "Kadrowy", dataUr: `01.03.${s.sezon - 18}`, pozS: "NAP", noga: "prawa", wzrost: 183, start: "akademiaU19", klubId: kl.klubId }));
    const z = mojZawodnik(s); z.umiej = Math.max(z.umiej, 78); z.potencjal = Math.max(z.potencjal, 80);
    const st = stanReprezentacji(s);
    const zg = st.zgrupowania.filter((x) => x.kat === "U19" && x.mecze.length && x.od >= iso(dataGry(s))).sort((a, b) => a.od.localeCompare(b.od))[0];
    const mecz = zg && st.mecze[zg.mecze[0]];
    if (!ok(!!zg && !!mecz, `zgrupowanie U-19 w kalendarzu (${zg?.id ?? "—"})`)) return;
    delete (mecz as typeof mecz & { _real?: unknown })._real; // jak w sezonie bez znanego wyniku (2027/28 i dalej)
    let i = 0; for (; i < 200 && iso(dataGry(s)) < zg.ogloszenie; i++) cisza(() => dalejDzienZawodnika(s));
    cisza(() => dalejDzienZawodnika(s));
    const st2 = stanReprezentacji(s); const zg2 = st2.zgrupowania.find((x) => x.id === zg.id)!;
    if (!ok(!!zg2.powolani?.length, `powołania ogłoszone ${zg2.ogloszenie} (${zg2.powolani?.length ?? 0})`)) return;
    if (!zg2.powolani!.some((p) => p.id === z.id && !p.rez)) { const j = zg2.powolani!.findIndex((p) => p.poz === "NAP" && !p.rez); zg2.powolani![j >= 0 ? j : 0] = { id: z.id, poz: "NAP", klub: s.kluby[s.mojKlub].nazwa }; }
    zg2.zwolnieni = (zg2.zwolnieni ?? []).filter((x) => x.id !== z.id);
    const mecze0 = (z.kadry ?? []).find((k) => /U-?19/.test(k.druzyna))?.mecze ?? 0;
    let md = null as ReturnType<typeof meczNaZywoDnia>;
    for (let d = 0; d < 40; d++) { z.kontuzja = 0; md = meczNaZywoDnia(s); if (md?.rodzaj === "kadra") break; cisza(() => dalejDzienZawodnika(s)); }
    if (!ok(md?.rodzaj === "kadra", `dzień meczu kadry: wejście „na żywo” z kalendarza (${md?.puchar?.nazwa ?? "—"}, ${iso(dataGry(s))})`)) return;
    ok(!!meczKadryDnia(s, z.id), "meczKadryDnia: Polska gra dziś, zawodnik powołany");
    const mp = cisza(() => przygotujMeczZawodnika(s, md!))!;
    ok(!!mp && !!s.kluby[KLUB_KADRY_PL] && !!s.kluby[KLUB_KADRY_RYWAL] && mp.opcje?.dom?.sklad.length === 11 && mp.opcje?.gosc?.sklad.length === 11, `drużyny meczowe kadr: dwie jedenastki (zawodnik: ${mp?.rola})`);
    const lawki = [mp.opcje!.dom!.lawka?.length ?? 0, mp.opcje!.gosc!.lawka?.length ?? 0];
    ok(lawki.every((x) => x <= 12) && mp.opcje!.zasady?.lawka === 12, `przepisy meczu reprezentacji: ławki ${lawki.join("/")} ≤ 12`);
    const xiPL = (md!.kadra!.plDom ? mp.opcje!.dom! : mp.opcje!.gosc!).sklad;
    ok(xiPL.filter((id) => s.zawodnicy[id]?.poz === "BR").length === 1, "kadra Polski: jeden bramkarz w jedenastce");
    const m = cisza(() => rozpocznijMeczNaZywo(s, mp.para[0], mp.para[1], mp.opcje));
    if (mp.puchar) m.puchar = { nazwa: mp.puchar.nazwa, dogrywka: mp.puchar.dogrywka, ...(mp.puchar.remis ? { remis: true } : {}) };
    if (mp.rola !== "poza") oczyZawodnika(s, m);
    cisza(() => rozegraj(s, m));
    const pl = md!.kadra!.plDom ? [m.gd, m.gg] : [m.gg, m.gd];
    const r = cisza(() => zakonczMeczZawodnika(s, m, mp));
    const mr = stanReprezentacji(s).mecze[md!.kadra!.meczId];
    ok(mr.gd === m.gd && mr.gg === m.gg && !!mr.naZywo?.rozliczony, `wynik na żywo w meczu kadry: ${mr.dom} — ${mr.gosc} ${mr.gd}:${mr.gg} (rozliczony)`);
    ok(!s.kluby[KLUB_KADRY_PL] && !s.kluby[KLUB_KADRY_RYWAL] && !Object.keys(s.zawodnicy).some((id) => s.zawodnicy[id].klubId === KLUB_KADRY_RYWAL), "drużyny meczowe kadr zniknęły po meczu");
    const zagral = m.dom.zagrali.includes(z.id) || m.gosc.zagrali.includes(z.id);
    const mecze1 = (s.zawodnicy[z.id].kadry ?? []).find((k) => /U-?19/.test(k.druzyna))?.mecze ?? 0;
    ok(!zagral || mecze1 === mecze0 + 1, `występ w kadrze policzony (z.kadry U-19: ${mecze0} → ${mecze1}, zagrał: ${zagral})`);
    const wpis = kzStan(s).mecze.find((x) => x.rozgrywki.startsWith(md!.kadra!.kadra));
    ok(!zagral || (!!wpis && wpis.wynik === `${pl[0]}:${pl[1]}`), `mecz kadry w meczach kariery zawodnika: ${wpis ? `${wpis.rozgrywki} ${wpis.wynik} (${wpis.rola}, ${wpis.minuty}')` : "—"}`);
    ok(!zagral || (r.mecze ?? (r.mecz ? [r.mecz] : [])).some((x) => x.rozgrywki.startsWith(md!.kadra!.kadra)), `raport dnia z meczem kadry (${(r.mecze ?? (r.mecz ? [r.mecz] : [])).map((x) => x.rozgrywki).join(", ") || "—"})`);
  }
  // C3. UEFA w statystykach zawodnika
  if (!SZYBKO) {
    await zaladujUefa();
    ustawZiarno(5); let s = cisza(() => swiatDlaKreatora("krakow-i")); const kl = klubyStartowe(s, "amator")[0];
    s = cisza(() => stworzKariereZawodnika(s, { imie: "Ula", nazwisko: "Uefowa", dataUr: `01.03.${s.sezon - 22}`, pozS: "NAP", noga: "prawa", wzrost: 182, start: "amator", klubId: kl.klubId }));
    const cel = Object.values(s.kluby).find((k) => /Lech Pozna/.test(k.nazwa))!;
    cisza(() => przejdzDoKlubu(s, cel.id, "seniorzy"));
    const z = mojZawodnik(s); z.umiej = 80;
    for (let i = 0; i < 160; i++) cisza(() => dalejDzienZawodnika(s));
    const ue = kzStan(s).mecze.filter((m) => /Liga (Mistrzów|Europy|Konferencji)|UEFA/.test(m.rozgrywki));
    const sb = statySezonu(s, s.zawodnicy[z.id]) as unknown as { kubly?: unknown; rozgrywki?: Record<string, { mecze: number }> };
    const json = JSON.stringify(sb);
    ok(ue.length >= 2 && /"UE"/.test(json), `mecze UEFA w meczach kariery (${ue.length}: ${ue.slice(0, 2).map((m) => m.rozgrywki).join(", ")}) i w statystykach sezonu (koszyk UE)`);
  }
}

// ═══ D. determinizm ═══
async function sekcjaD() {
  console.log(`D. Determinizm (${czas()})`);
  const o2 = odciskWzor;
  ok(o2 === odciskDet, `ten sam seed → ten sam żywy świat po ${DNI_DET} dniach (rejestr ruchów, karuzela trenerska, kronika, twarze trenerów)${o2 === odciskDet ? "" : ` ${odciskDet} ≠ ${o2}`}`);
  const az = () => { ustawZiarno(3); const s = cisza(() => nowaGra("Tester AZ", sc("krakow-i"))); cisza(() => rozpocznijKariere(s, s.ligi[4].kluby[3])); return hasz(cisza(() => ustawDruzyneAZ(s, { rywalId: s.ligi[4].kluby[4] })).druzyna); };
  const a1 = az(), a2 = az();
  ok(a1 === a2, `ten sam seed → ta sama drużyna AUTO A–Z (${a1})`);
}

// ═══ E. regresja: stan procesu nie przecieka do nowej gry ═══
async function sekcjaE() {
  console.log(`E. Nowa kariera po poprzedniej w tym samym procesie = świeży proces (${czas()})`);
  const ZIARNO = 4242, DNI = SZYBKO ? 20 : 40;
  // poprzednia gra w tym procesie — sekwencja jak §16 testera parytetu (kariera zawodnika z reprezentacjami)
  cisza(() => {
    ustawZiarno(77); const s = swiatDlaKreatora("krakow-i"); const kl = klubyStartowe(s, "amator")[0];
    stworzKariereZawodnika(s, { imie: "Jan", nazwisko: "Parytetowy", dataUr: `01.03.${s.sezon - 22}`, pozS: "SO", noga: "prawa", wzrost: 182, start: "amator", klubId: kl.klubId, dna: propozycjeTwarzy(s, 1, "pz")[0] });
    let n = 0, ml = null as ReturnType<typeof startMeczuZawodnika>;
    while (n++ < 200 && !(ml = startMeczuZawodnika(s))) dalejDzienZawodnika(s);
    if (ml) { dograjDoKonca(s, ml, true); if (przerwa(ml) && !ml.mowa) mowaWPrzerwie(s, ml, mowaTreneraAI(s, ml)); dograjDoKonca(s, ml); zakonczMeczZawodnika(s, ml); }
    let d = 0; while (d++ < 400 && !s.okres) dalejDzienZawodnika(s);
    if (s.okres) { planujSparingiTreneraAI(s); for (let i = 0; i < 200 && s.okres; i++) dalejDzienZawodnika(s); }
  });
  const tu = await przebiegKZ(ZIARNO, DNI);
  const out = execFileSync(path.join(__dirname, "../../node_modules/.bin/tsx"), [path.join(__dirname, "przebiegKZ.ts"), "--ziarno", String(ZIARNO), "--dni", String(DNI)], { cwd: path.join(__dirname, "../.."), encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 256 << 20 });
  const l = out.split("\n").find((x) => x.startsWith("HASZ "));
  if (!ok(!!l, "przebieg kariery zawodnika w świeżym procesie")) return;
  const swiezy = JSON.parse(l!.slice(5)) as Awaited<ReturnType<typeof przebiegKZ>>;
  const dzien = tu.dni.findIndex((x, i) => x !== swiezy.dni[i]);
  const pola = dzien >= 0 ? Object.keys(tu.pola[dzien]).filter((k) => tu.pola[dzien][k] !== swiezy.pola[dzien]?.[k]) : [];
  ok(tu.hasz === swiezy.hasz, `kariera zawodnika (ziarno ${ZIARNO}, ${DNI} dni) po poprzedniej karierze w tym samym procesie = świeży proces — cały stan gry dzień po dniu (${tu.hasz})${dzien >= 0 ? `; różnica od dnia ${dzien}: ${pola.slice(0, 8).join(", ")}` : ""}`);
}

(async () => {
  await sekcjaD();
  await sekcjaC();
  await sekcjaE();
  if (bledy.length) { console.log(`\nBŁĘDY: ${bledy.length} (${czas()})`); for (const b of bledy.slice(0, 20)) console.log(` - ${b}`); process.exit(1); }
  console.log(`\nOK — łatka 1.13: żywy świat, asystent AUTO A–Z, mecze z kalendarza zawodnika (${czas()})`);
})();
