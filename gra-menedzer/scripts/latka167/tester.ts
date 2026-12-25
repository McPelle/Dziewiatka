// Łatka 1.6.7 — ludzie świata starzeją się jak piłkarze (prośba gracza). Symulacja wielu sezonów w OBU trybach (kariera menedżera
// i kariera zawodnika — jeden silnik). Sprawdza:
//  1. trwałą tożsamość: te same id, DNA, imię i nazwisko między sezonami (kibice, ultrasi, gniazdowi, stewardzi, kierownik ochrony,
//     policjanci, rzecznik, dziennikarze, fotoreporter, prezes, działacze, spiker), a także sędziowie, zawodnicy i sztab;
//  2. wiek +1 na sezon (ludzie świata, sędziowie kolegium, zawodnicy, sztab — ta sama zasada);
//  3. zmienione parametry starzenia (wspólny generator: starzenieTwarzy / parametryTwarzy — siwizna, zmarszczki, Norwood);
//  4. realistyczną rotację (odejścia, emerytury, następcy z ławki: ultras → gniazdowy, steward → kierownik ochrony…);
//  5. 0 kolizji twarzy (DNA w całym świecie + odcisk parametrów twarzy);
//  6. determinizm (ta sama gra dwa razy = ten sam rejestr);
//  7. zapis i wczytanie (rejestr bez zmian) + migracja starych zapisów (bez rejestru, uszkodzony rejestr);
//  8. spójność: prezes w rozmowach i życiu klubu, dziennikarze konferencji = osoby z rejestru (z wiekiem z rejestru);
//  9. jeden silnik: moduł nie zna trybu gry i nie liczy starzenia sam.
//   npx tsx scripts/latka167/tester.ts [--sezony 6] [--pelne] [--zrzut]   (--zrzut: dane do zrzutu przed/po → scratchpad/zrzuty_167)
import { symuluj, haszPrzebiegu, haszWProcesie, type Przebieg } from "./symulacja"; // (ładuje środowisko testów jako pierwsze)
import fs from "node:fs"; import path from "node:path";
import { starzenieTwarzy } from "../../src/engine/generatorStarzenia";
import { parametryTwarzy } from "../../src/ui/three/twarzParametry";
import { spisOsobDna, zapewnijDna } from "../../src/engine/dna";
import { rolaOsobySwiata, nazwaFunkcji, wszyscyLudzieSwiata, osobaSwiata, FUNKCJE_SWIATA, ludzieNowySezon, type FunkcjaSwiata } from "../../src/engine/ludzieSwiata";
import { rozmowcaPrezes } from "../../src/engine/generatorRozmow/osobowosc";
import { dziennikarzeKlubu } from "../../src/engine/generatorRozmow/konferencja";
import { osobyKlubu } from "../../src/engine/generatorZyciaKlubu";
import { zapisZTekstu } from "../../src/ui/zapis";

const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const SEZONY = Math.max(5, +arg("sezony", "6"));
const PELNE = argv.includes("--pelne");
let bledy = 0, testy = 0;
const ok = (w: boolean, t: string) => { testy++; console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };
const r6 = (x: unknown) => JSON.stringify(x, (_k, v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v));

function sprawdzPrzebieg(p: Przebieg) {
  const T = p.tryb === "menedzer" ? "kariera menedżera" : `kariera zawodnika${p.emulacja ? " (wspólny silnik, stan kariery zawodnika)" : ""}`;
  console.log(`\n— ${T}: ${p.migawki.length - 1} sezonów (${p.migawki[0].sezon}/${p.migawki[0].sezon + 1} → ${p.migawki[p.migawki.length - 1].sezon}/${p.migawki[p.migawki.length - 1].sezon + 1}), klub ${p.s.kluby[p.klub]?.nazwa}`);
  const M = p.migawki;
  // 1–2. tożsamość i wiek
  let par = 0, zleDna = 0, zleImie = 0, zlyWiek = 0, odeszlo = 0, nowi = 0, awanse = 0, sedP = 0, sedZle = 0, zawP = 0, zawZle = 0, sztP = 0, sztZle = 0;
  const funkcjeOdejsc: Record<string, number> = {};
  for (let i = 1; i < M.length; i++) {
    const a = M[i - 1], b = M[i];
    for (const [id, x] of Object.entries(a.ludzie)) {
      const y = b.ludzie[id];
      if (!y) { odeszlo++; funkcjeOdejsc[x.funkcja] = (funkcjeOdejsc[x.funkcja] ?? 0) + 1; continue; }
      par++; if (x.dna !== y.dna) zleDna++; if (x.imie !== y.imie || x.nazwisko !== y.nazwisko || x.plec !== y.plec) zleImie++;
      if (y.wiek !== x.wiek + (b.sezon - a.sezon)) zlyWiek++;
      if (x.funkcja !== y.funkcja) awanse++;
    }
    for (const id of Object.keys(b.ludzie)) if (!a.ludzie[id]) nowi++;
    for (const [id, x] of Object.entries(a.sedziowie)) { const y = b.sedziowie[id]; if (!y) continue; sedP++; if (y.dna !== x.dna || y.wiek !== x.wiek + 1) sedZle++; }
    for (const [id, x] of Object.entries(a.sztab)) { const y = b.sztab[id]; if (!y || x.wiek == null) continue; sztP++; if (y.dna !== x.dna || y.wiek !== x.wiek + 1) sztZle++; }
  }
  // zawodnicy: wiek rośnie w dniu urodzin (engine/urodziny) — przez cały przebieg dokładnie o liczbę sezonów (±1 wg daty urodzin)
  if (p.pelne) { const a = M[0], b = M[M.length - 1]; for (const [id, x] of Object.entries(a.zawodnicy)) { const y = b.zawodnicy[id]; if (!y) continue; zawP++; if (y.dna !== x.dna || Math.abs(y.wiek - x.wiek - (b.sezon - a.sezon)) > 1) zawZle++; } }
  const N0 = Object.keys(M[0].ludzie).length;
  ok(N0 >= 100, `${T}: ludzie świata obsadzeni na starcie (${N0} osób w ${new Set(Object.values(M[0].ludzie).map((x) => x.zakres)).size} klubach i miastach)`);
  ok(Object.keys(FUNKCJE_SWIATA).every((f) => Object.values(M[0].ludzie).some((x) => x.funkcja === f)), `${T}: każda funkcja obsadzona (${Object.keys(FUNKCJE_SWIATA).join(", ")})`);
  ok(par > 0 && zleDna === 0 && zleImie === 0, `${T}: te same id, DNA, imię/nazwisko/płeć między sezonami (${par} par osoba-sezon, złe DNA ${zleDna}, złe dane ${zleImie})`);
  ok(zlyWiek === 0, `${T}: wiek +1 na sezon u ludzi świata (${par} par, błędów ${zlyWiek})`);
  ok(sedP > 0 && sedZle === 0, `${T}: sędziowie kolegium — to samo DNA, wiek +1 (${sedP} par, błędów ${sedZle})`);
  if (p.pelne) ok(zawP > 0 && zawZle === 0, `${T}: zawodnicy świata — to samo DNA, wiek +1 na sezon (urodziny; ${zawP} zawodników przez cały przebieg, błędów ${zawZle})`);
  ok(sztP > 0 && sztZle === 0, `${T}: sztaby klubów — to samo DNA, wiek +1 (${sztP} par, błędów ${sztZle})`);
  { // 2.1.27: nowy zawodnik z DNA zajętym przez pracownika sztabu — twarz zachowuje pracownik (zawodnik dostaje nową); prawdziwy zawodnik ustępstwa nie robi
    const kopia = structuredClone(p.s); const prac = Object.values(kopia.kluby).flatMap((k) => Object.values(k.sztab ?? {})).find((x) => x?.dna != null)!; const przed = prac.dna!;
    const zaw = Object.values(kopia.zawodnicy).filter((z) => z && z.dna !== przed && !(z as { realny?: unknown }).realny && !(z as { real?: unknown }).real && z.id !== kopia.karieraZawodnika?.zawodnikId).pop()!; zaw.dna = przed;
    zapewnijDna(kopia as never); const po = zaw.dna; zapewnijDna(kopia as never);
    ok(prac.dna === przed && po !== przed && zaw.dna === po, `${T}: kolizja DNA nowego zawodnika z pracownikiem — pracownik zachowuje twarz, zawodnik dostaje nową, drugi dzień bez zmian`);
  }
  // 4. rotacja realistyczna: 3–25% na sezon, następcy z ławki
  const ileSezonow = M.length - 1, sr = odeszlo / Math.max(1, par + odeszlo);
  ok(sr >= 0.03 && sr <= 0.25, `${T}: rotacja ${(sr * 100).toFixed(1)}% na sezon (odeszło ${odeszlo}, nowych ${nowi}; ${Object.entries(funkcjeOdejsc).map(([f, n]) => `${f} ${n}`).join(", ")})`);
  ok(awanse > 0, `${T}: następcy z ławki — ta sama osoba w nowej funkcji (${awanse}× w ${ileSezonow} sezonach)`);
  // emerytury: nikt nie przekracza granicy funkcji
  const zaStarzy = wszyscyLudzieSwiata(p.s).filter((o) => o.wiek > FUNKCJE_SWIATA[o.funkcja].emerytura + 5);
  ok(!zaStarzy.length, `${T}: granice wieku (emerytura) przestrzegane${zaStarzy.length ? `: ${zaStarzy.slice(0, 3).map((o) => `${o.funkcja} ${o.wiek}`).join(", ")}` : ""}`);
  // spójność slotów
  const L = p.s.ludzieSwiata!;
  const wSlotach = Object.values(L.sloty);
  ok(new Set(wSlotach).size === wSlotach.length && wSlotach.length === Object.keys(L.osoby).length && wSlotach.every((id) => L.osoby[id]), `${T}: każda osoba na dokładnie jednym stanowisku (${wSlotach.length})`);
  // 3. parametry starzenia — wspólny generator (ta sama osoba w sezonie 1 i ostatnim)
  const pierw = M[0], ost = M[M.length - 1];
  let wsp = 0, inne = 0, nieMalejace = 0, dorosli = 0, siw0 = 0, siw1 = 0, zm0 = 0, zm1 = 0;
  for (const [id, x] of Object.entries(pierw.ludzie)) {
    const y = ost.ludzie[id]; if (!y) continue; wsp++;
    const rola = rolaOsobySwiata(x);
    const a = starzenieTwarzy(x.dna, x.wiek, { plec: x.plec, rola }), b = starzenieTwarzy(y.dna, y.wiek, { plec: y.plec, rola });
    const pa = parametryTwarzy({ seed: `${x.imie} ${x.nazwisko}`, dna: x.dna, wiek: x.wiek, plec: x.plec, rola }), pb = parametryTwarzy({ seed: `${y.imie} ${y.nazwisko}`, dna: y.dna, wiek: y.wiek, plec: y.plec, rola });
    if (r6(a) !== r6(b) && r6(pa) !== r6(pb)) inne++;
    if (x.wiek >= 25) { dorosli++; siw0 += a.siwizna; siw1 += b.siwizna; zm0 += a.zmarszczkiOgolne; zm1 += b.zmarszczkiOgolne; if (b.siwizna >= a.siwizna - 1e-9 && b.zmarszczkiOgolne >= a.zmarszczkiOgolne - 1e-9 && b.norwood >= a.norwood - 1e-9) nieMalejace++; }
  }
  ok(wsp > 0 && inne === wsp, `${T}: parametry starzenia zmienione u każdej osoby obecnej w sezonie 1 i ${ileSezonow + 1} (${inne}/${wsp}; starzenieTwarzy + parametryTwarzy)`);
  ok(dorosli > 0 && nieMalejace === dorosli && siw1 > siw0 && zm1 > zm0, `${T}: dorośli siwieją, mają więcej zmarszczek, nie odrasta łysina (${nieMalejace}/${dorosli}; śr. siwizna ${(siw0 / dorosli).toFixed(3)} → ${(siw1 / dorosli).toFixed(3)}, zmarszczki ${(zm0 / dorosli).toFixed(3)} → ${(zm1 / dorosli).toFixed(3)})`);
  // 5. kolizje twarzy: DNA w całym świecie i odcisk parametrów (wiek 30, Polska) ludzi świata vs wszyscy
  const spis = spisOsobDna(p.s);
  const dnaT = new Map<number, string>(); let kolDna = 0;
  for (const o of spis) { const t = dnaT.get(o.dna); if (t != null && t !== o.tozsamosc) kolDna++; else dnaT.set(o.dna, o.tozsamosc); }
  const q = (x: unknown): string => JSON.stringify(x, (_k, v) => (typeof v === "number" ? Math.round(v * 10) / 10 : v));
  const odc = new Map<string, number>(); let kolOdc = 0;
  const ludzie = wszyscyLudzieSwiata(p.s);
  const unik = new Map<number, string>(); for (const o of spis) unik.set(o.dna, o.tozsamosc);
  for (const [d] of unik) { const k = q(parametryTwarzy({ seed: "x", dna: d, wiek: 30, kraj: "Polska", rola: "zawodnik" })); const t = odc.get(k); if (t != null && t !== d) kolOdc++; else odc.set(k, d); }
  ok(ludzie.every((o) => spis.some((x) => x.dna === o.dna)), `${T}: strażnik unikalności DNA pilnuje ludzi świata (${ludzie.length} w spisie ${spis.length} osób świata)`);
  ok(kolDna === 0 && kolOdc === 0, `${T}: 0 kolizji twarzy (DNA: ${kolDna}, odcisk parametrów: ${kolOdc}; ${unik.size} różnych osób)`);
  // twarze w aktualnym wieku: brak identycznych wektorów wśród ludzi świata
  const pelne = new Set(ludzie.map((o) => r6(parametryTwarzy({ seed: `${o.imie} ${o.nazwisko}`, dna: o.dna, wiek: o.wiek, plec: o.plec, rola: rolaOsobySwiata(o) }))));
  ok(pelne.size === ludzie.length, `${T}: twarze ludzi świata w obecnym wieku — wszystkie różne (${pelne.size}/${ludzie.length})`);
  // 7. zapis i wczytanie
  ok(p.zapisOk, `${T}: zapis i wczytanie w połowie symulacji — rejestr bez zmian${p.zapisRozne.length ? ` (${p.zapisRozne.join("; ")})` : ""}`);
  // 8. spójność z rozmowami, życiem klubu i konferencją
  const pr = osobaSwiata(p.s, p.s.mojKlub, "prezes")!;
  const rp = rozmowcaPrezes(p.s);
  const zk = osobyKlubu(p.s, p.s.mojKlub).find((o) => o.rola === "prezes");
  ok(!!pr && rp.dna === pr.dna && rp.wiek === pr.wiek && zk?.dna === pr.dna && zk?.wiek === pr.wiek, `${T}: prezes w rozmowach i w życiu klubu = osoba z rejestru (${pr?.imie} ${pr?.nazwisko}, ${pr?.wiek} l.)`);
  const dz = dziennikarzeKlubu(p.s); const d0 = osobaSwiata(p.s, p.s.mojKlub, "dziennikarz", 0);
  ok(!!d0 && dz[0]?.dna === d0.dna && dz[0]?.imie === d0.imie, `${T}: dziennikarz lokalnej gazety na konferencji = osoba z rejestru (${d0?.imie} ${d0?.nazwisko}, ${d0?.wiek} l.)`);
  const dzialacze = osobyKlubu(p.s, p.s.mojKlub).filter((o) => o.rola === "dzialacz");
  ok(dzialacze.every((o, i) => { const r = osobaSwiata(p.s, p.s.mojKlub, "dzialacz", i); return !r || (r.dna === o.dna && r.wiek === o.wiek); }), `${T}: działacze w życiu klubu = osoby z rejestru (${dzialacze.length})`);
}

async function main() {
  console.log(`Łatka 1.6.7 — ludzie świata starzeją się jak piłkarze (${SEZONY} sezonów${PELNE ? ", pełne sezony" : ""})`);
  const t0 = performance.now();
  const m = await symuluj("menedzer", { sezony: SEZONY, ziarno: 1671, pelne: PELNE });
  sprawdzPrzebieg(m);
  const z = await symuluj("zawodnik", { sezony: SEZONY, ziarno: 1671, pelne: PELNE });
  sprawdzPrzebieg(z);
  if (!PELNE) { // zawodnicy starzeją się w dniu urodzin — potrzebny pełny sezon dzień po dniu (jak w grze)
    const pel = await symuluj("menedzer", { sezony: 1, ziarno: 1672, pelne: true });
    console.log(`\n— pełny sezon dzień po dniu (kariera menedżera, ${pel.migawki[0].sezon}/${pel.migawki[0].sezon + 1})`);
    const [a, b] = pel.migawki; let n = 0, plus1 = 0, poza = 0, suma = 0;
    for (const [id, x] of Object.entries(a.zawodnicy)) { const y = b.zawodnicy[id]; if (!y || y.dna !== x.dna) continue; n++; const d = y.wiek - x.wiek; suma += d; if (d === 1) plus1++; else if (d < 1 || d > 2) poza++; }
    // urodziny w dniu urodzin: migawki dzieli nieco ponad rok (start kariery → pierwsze dni nowego sezonu), więc kilka % osób ma +2; nikt +0
    ok(n > 1000 && plus1 / n >= 0.95 && poza === 0, `zawodnicy świata: to samo DNA, wiek +1 po pełnym sezonie (urodziny) — ${plus1}/${n} dokładnie +1, średnio +${(suma / n).toFixed(3)}, bez urodzin (+0) lub >+2: ${poza}`);
    const lA = a.ludzie, lB = b.ludzie; const w = Object.keys(lA).filter((id) => lB[id]);
    ok(w.length > 0 && w.every((id) => lB[id].wiek === lA[id].wiek + 1 && lB[id].dna === lA[id].dna), `ludzie świata po pełnym sezonie: to samo DNA, wiek +1 (${w.length} osób) — tak samo jak zawodnicy`);
  }
  console.log("\n— determinizm i parytet trybów (osobne procesy — świeże moduły, jak po uruchomieniu gry)");
  const hM = haszPrzebiegu(m);
  const m2 = haszWProcesie("menedzer", SEZONY, 1671);
  ok(m2.hasz === hM, `determinizm: ta sama gra dwa razy — identyczny rejestr w każdym sezonie (${m2.osob} osób; ${hM.slice(0, 10)} = ${m2.hasz.slice(0, 10)})`);
  const z2 = haszWProcesie("zawodnik", SEZONY, 1671);
  // kariera zawodnika z kreatora (2.0): determinizm — ta sama gra w dwóch świeżych procesach (w jednym procesie kolejne przebiegi
  // dzielą pamięci podręczne modułów silnika — dotyczy obu trybów); parytet 1:1 z karierą menedżera (ten sam klub, krok w krok)
  // sprawdza scripts/parytet-trybow/tester.ts, sekcja 17
  const z3 = z2.emulacja ? z2 : haszWProcesie("zawodnik", SEZONY, 1671);
  ok(z2.emulacja ? z2.hasz === hM : z2.osob > 100 && z3.hasz === z2.hasz, z2.emulacja ? `parytet: ta sama ścieżka i klub w obu trybach — identyczni ludzie świata w każdym sezonie (${z2.hasz.slice(0, 10)})` : `kariera zawodnika z kreatora: ludzie świata obsadzeni (${z2.osob}), ta sama gra dwa razy — identyczny rejestr w każdym sezonie (${z2.hasz.slice(0, 10)} = ${z3.hasz.slice(0, 10)}); parytet 1:1 — scripts/parytet-trybow sekcja 17`);
  // ten sam stan wejściowy → ten sam przełom (czysta funkcja stanu, bez Math.random)
  { const j = JSON.stringify(m.s); const a = JSON.parse(j), b = JSON.parse(j); a.sezon++; b.sezon++; ludzieNowySezon(a); ludzieNowySezon(b); ok(JSON.stringify(a.ludzieSwiata) === JSON.stringify(b.ludzieSwiata), "przełom sezonu ludzi świata: ten sam stan → ten sam wynik (bez Math.random)"); }
  // ludzieNowySezon jest idempotentny (drugie wołanie w tym samym sezonie nie postarza drugi raz)
  { const s = zapisZTekstu(JSON.stringify(m.s)); const w0 = wszyscyLudzieSwiata(s).map((o) => o.wiek).join(); ludzieNowySezon(s); ok(wszyscyLudzieSwiata(s).map((o) => o.wiek).join() === w0, "drugie wołanie przełomu w tym samym sezonie nie dodaje roku"); }
  // 7b. migracja starych zapisów
  console.log("\n— migracja starych zapisów");
  { const s0 = JSON.parse(JSON.stringify(m.s)); delete s0.ludzieSwiata; let s: ReturnType<typeof zapisZTekstu> | null = null, blad = "";
    try { s = zapisZTekstu(JSON.stringify(s0)); } catch (e) { blad = (e as Error).message; }
    const pr = s ? osobaSwiata(s, s.mojKlub, "prezes") : undefined;
    ok(!!s && !blad && wszyscyLudzieSwiata(s).length > 100 && !!pr && pr.klucz === `prezes:${s.mojKlub}`, `zapis sprzed 1.6.7 (bez rejestru): wczytany bez błędu, ludzie obsadzeni (${s ? wszyscyLudzieSwiata(s).length : 0}), prezes ten sam co w rozmowach (${pr?.imie} ${pr?.nazwisko})${blad ? ` — ${blad}` : ""}`); }
  for (const zly of ["x", { wersja: 1, osoby: null }, { wersja: 9 }]) {
    const s0 = JSON.parse(JSON.stringify(m.s)); s0.ludzieSwiata = zly; let blad = ""; let n = 0;
    try { const s = zapisZTekstu(JSON.stringify(s0)); n = wszyscyLudzieSwiata(s).length; } catch (e) { blad = (e as Error).message; }
    ok(!blad && n > 100, `uszkodzony rejestr (${JSON.stringify(zly)}) — wczytanie bez błędu, rejestr odbudowany (${n})${blad ? ` — ${blad}` : ""}`);
  }
  // 9. jeden silnik: moduł nie zna trybu i nie starzeje sam
  console.log("\n— jeden silnik");
  const dir = path.resolve(__dirname, "../../src/engine/ludzieSwiata");
  const kod = fs.readdirSync(dir).filter((f) => f.endsWith(".ts")).map((f) => fs.readFileSync(path.join(dir, f), "utf8").replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "")).join("\n");
  ok(!/karieraZawodnika|trybGry|czyKarieraZawodnika/.test(kod), "moduł ludzi świata nie rozróżnia trybów gry (kariera menedżera = kariera zawodnika)");
  ok(!/siwizn|zmarszcz|norwood|lysien|function\s+starzen/i.test(kod), "moduł ludzi świata nie liczy starzenia sam — wygląd tylko przez engine/generatorStarzenia");
  const wolania = ["src/engine/sezon.ts:ludzieNowySezon", "src/engine/dzien.ts:zapewnijLudziSwiata", "src/ui/zapis.ts:zapewnijLudziSwiata", "src/ui/three/Mecz3D.tsx:postacSwiata"];
  for (const w of wolania) { const [f, fn] = w.split(":"); ok(fs.readFileSync(path.resolve(__dirname, "../..", f), "utf8").includes(fn), `podpięcie: ${f} woła ${fn}`); }
  // dane do zrzutu przed/po
  if (argv.includes("--zrzut")) {
    const out = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad") + "/zrzuty_167"; fs.mkdirSync(out, { recursive: true });
    const wybor: FunkcjaSwiata[] = ["gniazdowy", "kibic", "steward", "kierownikOchrony", "rzecznikPolicji", "policjant", "dziennikarz", "prezes", "dzialacz", "spiker"];
    const M0 = m.migawki[0], M5 = m.migawki[Math.min(4, m.migawki.length - 1)]; // sezon 1 (start) i sezon 5 (po 4 przełomach)
    const osoby: object[] = [];
    for (const f of wybor) {
      const kand = Object.entries(M0.ludzie).filter(([id, x]) => x.funkcja === f && M5.ludzie[id] && x.wiek >= 28).sort((a, b) => b[1].wiek - a[1].wiek);
      const [id, x] = kand[0] ?? []; if (!id || !x) continue; const y = M5.ludzie[id];
      osoby.push({ id, imie: x.imie, nazwisko: x.nazwisko, plec: x.plec, rola: rolaOsobySwiata(x), funkcja: nazwaFunkcji(y), funkcja0: nazwaFunkcji(x), dna: x.dna, wiek1: x.wiek, wiek5: y.wiek, sezon1: M0.sezon, sezon5: M5.sezon });
    }
    fs.writeFileSync(path.join(out, "osoby.json"), JSON.stringify(osoby, null, 1));
    console.log(`dane zrzutu: ${path.join(out, "osoby.json")} (${osoby.length} osób)`);
  }
  console.log(`\n${bledy ? `BŁĘDY: ${bledy}/${testy}` : `OK — ${testy}/${testy} testów`} (${Math.round((performance.now() - t0) / 1000)} s gry testowej)`);
  process.exit(bledy ? 1 : 0);
}
void main();
