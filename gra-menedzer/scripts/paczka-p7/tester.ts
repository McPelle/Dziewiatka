// Paczka P7 — tester zmian (punkty 35, 37, 53). Uruchom: npx tsx scripts/paczka-p7/tester.ts [--audyt]
//   --audyt — dodatkowo krótki audyt 37 (kariera zawodnika, 1 sezon, ok. 1 min); pełny: scripts/paczka-p7/audyt37.ts
// Wynik ✓/✗, kod wyjścia 0 = wszystko zielone.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native)
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const GRA = path.resolve(__dirname, "../..");
const czytaj = (f: string) => fs.readFileSync(path.join(GRA, f), "utf8");
const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };
function pliki(kat: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(kat, { withFileTypes: true })) { const p = path.join(kat, e.name); if (e.isDirectory()) pliki(p, out); else if (/\.(ts|tsx)$/.test(e.name)) out.push(p); }
  return out;
}

async function main() {
  // ——— punkt 35: start na iPhonie ———
  console.log("35. Start aplikacji — dane leniwe, obrazy w tablicy, 3D menu po spokoju");
  const DL = await import("../../src/engine/daneLeniwe");
  ok(DL.DANE_LENIWE.map((d) => d.nazwa).join(",") === "noweKluby,karieryRealne,karieryStare,otoczenieOsm", "cztery zestawy danych poza paczką startową (noweKluby, karieryRealne, karieryStare, otoczenieOsm — sesja 2: 12,3 MB z paczki startowej)");
  const nk = DL.NOWE_KLUBY.dane();
  ok(Object.keys(nk.PULA_MIEJSCOWOSCI ?? {}).length > 10 && !!nk.OSM_BOISK_NOWYCH && !!nk.OTOCZENIE_NOWYCH, "node: dane wczytują się synchronicznie przy pierwszym użyciu (generator nowych klubów działa w testach)");
  await DL.wczytajDaneLeniwe();
  ok(DL.daneLeniweWczytane() && DL.NOWE_KLUBY.dane() === nk, "wczytajDaneLeniwe: idempotentne, ta sama instancja danych");
  const { wersjaKarierRealnych } = await import("../../src/engine/generatorKarier/realne");
  const { karieryWersja } = await import("../../src/engine/swiat");
  const n = Object.keys(DL.KARIERY_REALNE_DANE.dane().KARIERY_REALNE).length;
  ok(wersjaKarierRealnych() === 3_000_000 + n && karieryWersja() === wersjaKarierRealnych(), `wersja karier realnych liczona leniwie = jak dawniej (3 000 000 + ${n})`);
  // żaden moduł src/ nie importuje statycznie danych leniwych (wróciłyby do paczki startowej)
  const statyczne = pliki(path.join(GRA, "src")).filter((f) => !f.endsWith("daneLeniwe.ts")).filter((f) => /^import (?!type)[^;]*from "[./]*(data\/noweKluby|data\/karieryRealne|assets\/kariery-realne\.json)"/m.test(fs.readFileSync(f, "utf8")));
  ok(!statyczne.length, `dane leniwe nie są importowane statycznie w src/${statyczne.length ? ` (${statyczne.map((f) => path.relative(GRA, f)).join(", ")})` : ""}`);
  ok(/wczytajDaneLeniwe\(\)/.test(czytaj("src/ui/zapis.ts")), "ui/zapis.ts → wczytajDaneGry czeka też na dane leniwe");
  const app = czytaj("App.tsx");
  ok(/!daneGotowe && ekran !== "menu" && ekran !== "gra" && ekran !== "nowa"/.test(app) && /<NowaGra daneGotowe=\{daneGotowe\}/.test(app), "App: ekran Nowa kariera otwiera się od razu, dane dochodzą w tle (NowaGra daneGotowe)");
  const ng = czytaj("src/ui/NowaGra.tsx");
  ok(/function CzekaNaDane/.test(ng) && /daneGotowe = true/.test(ng), "NowaGra: kreator i lista klubów czekają na dane (CzekaNaDane), bez wyjątku przed wczytaniem");
  ok(/czekaj\?: \(\) => Promise<unknown>/.test(czytaj("src/ui/leniwe/leniwy.tsx")) && (czytaj("src/ui/leniwe/trojwymiar.tsx").match(/czekaj: \(\) => poSpokoju\(wczytajDaneGry\)/g) ?? []).length >= 2, "tło 3D menu i biuro startują po danych i bezczynności wątku (poSpokoju)");
  const { poBezczynnosci } = await import("../../src/ui/leniwe/spokoj");
  const t0 = Date.now(); await poBezczynnosci(30); ok(Date.now() - t0 >= 25, "poBezczynnosci: działa bez DOM (natywne / node — zwykły zegar)");
  // kompaktowanie modułów obrazów
  const { kompaktujAssety } = await import("../paczka/kompaktujAssety.mjs" as string) as { kompaktujAssety: (js: string) => { js: string; ile: number } };
  const mod = (id: number) => `__d(function(g,r,i,a,m,e,d){"use strict";m.exports={uri:"./assets/h${id}.png",width:${10 + id},height:${20 + id},toString(){return this.uri}}},${id},[]);`;
  const wej = `var x=1;__d(function(g,r,i,a,m,e,d){"use strict";m.exports=42},1,[]);${Array.from({ length: 60 }, (_, k) => mod(100 + k)).join("")}__d(function(g,r,i,a,m,e,d){m.exports=r(100)},2,[100]);`;
  const wyn = kompaktujAssety(wej);
  const rejestr = (js: string) => { const f: Record<number, (...a: unknown[]) => void> = {}; const __d = (fn: (...a: unknown[]) => void, id: number) => { f[id] = fn; }; new Function("__d", js)(__d); const req = (id: number): unknown => { const m = { exports: {} as unknown }; f[id](globalThis, req, null, null, m, m.exports); return m.exports; }; return { f, req }; };
  const A = rejestr(wej), B = rejestr(wyn.js);
  const e1 = A.req(137) as { uri: string; width: number; toString(): string }, e2 = B.req(137) as typeof e1;
  ok(wyn.ile === 60 && Object.keys(B.f).length === Object.keys(A.f).length && JSON.stringify(e1) === JSON.stringify(e2) && String(e2) === "./assets/h137.png" && (B.req(2) as { uri: string }).uri === "./assets/h100.png" && B.req(1) === 42, "kompaktujAssety: 60 modułów obrazów → jedna tablica; te same numery, eksporty, toString i zależności");
  ok(kompaktujAssety(Array.from({ length: 10 }, (_, k) => mod(k)).join("")).ile === 0, "kompaktujAssety: mało obrazów — paczka bez zmian");
  ok(/kompaktujAssety\(/.test(czytaj("scripts/build-strona.mjs")), "build-strona.mjs kompaktuje moduły obrazów w paczkach strony");

  // ——— punkt 53: ekrany telefonu ———
  console.log("\n53. Ekrany telefonu — listy, ucięte teksty");
  const { etykietaLiczby } = await import("../../src/ui/ds/etykietaLiczby");
  ok(etykietaLiczby("Kluby", false, 4).fontSize === 9.5 && etykietaLiczby("Województwa", false, 4).fontSize < 9.5 && etykietaLiczby("Zwycięstwa", false, 4).letterSpacing < 1, "pasek liczb: „Województwa”/„Zwycięstwa” w 4 kolumnach telefonu mniejszym krojem zamiast wielokropka");
  ok(/useStopniowo\(stn\.osoby\.length/.test(czytaj("src/ui/sztab/PersonelKlubu.tsx")) && /wierszWirtualny\(76\)/.test(czytaj("src/ui/sztab/PersonelKlubu.tsx")) && /widoczne >= ROLE_SZTABU\.length \? <PersonelKlubu/.test(czytaj("src/ui/Sztab.tsx")), "Sztab: personel partiami (useStopniowo — także na natywnych) i bez układu poza ekranem; arkusz otwiera się od ról");
  ok(/etykietaKompakt = \(e: string\) => e\.replace/.test(czytaj("src/ui/obraz3d/StrojObraz3D.tsx")), "miniatura stroju w profilu: etykieta kompletu bez sezonu („Bramkarski 1”)");
  ok(/dodatekPodTekstem/.test(czytaj("src/ui/ds/ekranyGry.tsx")) && /dodatekPodTekstem/.test(czytaj("src/ui/trudnosc/WyborTrudnosci.tsx")), "karty poziomu trudności: gwiazdki pod opisem na telefonie (opis nie ucina się)");
  ok(/grupy\.set\(p, \[\.\.\.\(grupy\.get\(p\) \?\? \[\]\), z\.nazwisko\]\)/.test(czytaj("src/engine/generatorZywegoSwiata/dzisiaj.ts")), "„Co dziś ważne”: niedostępni z tym samym powodem w jednym zdaniu (bez 5 powtórzeń)");

  // ——— punkt 37: audyt — poprawki silnika ———
  console.log("\n37. Audyt całości — poprawki");
  const { kandydaciRol } = await import("../../src/engine/generatorTaktyki/przydzial");
  const { ROLE_POZYCJI } = await import("../../src/data/role");
  const { swiatDlaKreatora } = await import("../../src/engine/karieraZawodnika");
  ustawZiarno(37);
  const sw = swiatDlaKreatora("krakow-i");
  const br = Object.values(sw.zawodnicy).find((z) => z.poz === "BR")!, pol = Object.values(sw.zawodnicy).find((z) => z.poz === "POM")!;
  const k = { formacja: "4-4-2", sloty: ["BR", "LO", "SO", "SO", "PO", "LP", "SP", "SP", "PP", "NAP", "NAP"], nastawienie: "zrownowazone", wysokaLinia: false } as unknown as Parameters<typeof kandydaciRol>[2];
  const brWPolu = kandydaciRol(br, "LP", k, 5).map((r) => r.kod), polWBramce = kandydaciRol(pol, "BR", k, 0).map((r) => r.kod);
  const kody = (p: string) => new Set((ROLE_POZYCJI[p] ?? []).map((r) => r.kod));
  ok(brWPolu.length > 0 && brWPolu.every((r) => kody("POM").has(r)) && brWPolu.every((r) => !kody("BR").has(r) || kody("POM").has(r)), `bramkarz awaryjnie w polu (LP) dostaje rolę pomocnika (${brWPolu.slice(0, 2).join(", ")}) — audyt: „klasyczny” na LP`);
  ok(polWBramce.length > 0 && polWBramce.every((r) => kody("BR").has(r)), "zawodnik z pola w bramce dostaje rolę bramkarza");
  ok(kandydaciRol(br, "BR", k, 0).every((r) => kody("BR").has(r.kod)) && kandydaciRol(pol, "SP", k, 6).every((r) => kody("POM").has(r.kod)), "zwykłe przypadki bez zmian (bramkarz w bramce, pomocnik w pomocy)");
  const T = await import("../../src/engine/generatorKibicow/tekst");
  for (const [t, ma] of [["Błękitni II Modlnica", null], ["Zarząd do dymisji!", null], ["Kibice ogłaszają bojkot dopingu na najbliższym meczu", null], ["Nasz obrońca najlepszy", null], ["Najbardziej kochamy Cię!", null], ["najebany kibic", "wulgaryzm"], ["Rząd do dymisji", "tresc"], ["Módlmy się o gola", "religia"], ["Wódka i gorzała", "alkohol"]] as [string, string | null][])
    ok(T.powodOdrzucenia(t) === ma, `filtr treści: „${t}” → ${ma ?? "dozwolone"}${T.powodOdrzucenia(t) !== ma ? ` (jest: ${T.powodOdrzucenia(t)})` : ""}`);
  const { filtrPrzyspiewek } = await import("../../src/engine/generatorKibicow/doping");
  const fp = filtrPrzyspiewek(); ok(fp.dopuszczone >= 653 && fp.odrzucone.every((x) => !T.dozwolony(x)), `przyśpiewki z danych: ${fp.dopuszczone}/${fp.wszystkie} dopuszczone (poprawki filtra nie wpuściły nic nowego)`);
  ok(fs.existsSync(path.join(GRA, "scripts/paczka-p7/audyt37.ts")) && fs.existsSync(path.join(GRA, "scripts/paczka-p7/fuzzer.mjs")) && fs.existsSync(path.join(GRA, "scripts/paczka-p7/przeglad.mjs")) && fs.existsSync(path.join(GRA, "scripts/paczka-p7/start.cjs")), "narzędzia P7: audyt37.ts, fuzzer.mjs, przeglad.mjs, start.cjs");

  // 2.1.5 — diagnostyka silnika 3D po ludzku (zrzut z iPhone'a: „WebGPU w tym urządzeniu: dostępne — apple apple.”)
  const D = await import("../../src/ui/three/renderer/opisDiagnostyki");
  const sd = D.opisSondyGpu({ stan: "dostepne" });
  ok(sd === "WebGPU: dostępne na tym urządzeniu" && !/apple|—/i.test(sd), `Grafika: sonda WebGPU bez nazw producenta i powtórzeń („${sd}”)`);
  const os1 = D.opisOstatniejSceny("webgl", "scena tylko WebGL"), os2 = D.opisOstatniejSceny("webgpu", "WebGPU (apple apple)"), os3 = D.opisOstatniejSceny("webgl", "scena z shaderami GLSL bez portu WebGPU");
  ok(os1 === "Ostatnia scena 3D działała na WebGL (ta scena nie ma jeszcze wersji WebGPU)." && os3 === os1 && os2 === "Ostatnia scena 3D działała na WebGPU." , `Grafika: ostatnia scena po ludzku („${os1}” / „${os2}”)`);
  const zr = fs.readFileSync(path.join(GRA, "src/ui/three/renderer/UstawieniaRenderera.tsx"), "utf8");
  ok(!/info\?\.vendor|architecture|WebGPU w tym urządzeniu|Ostatnia scena: \{/.test(zr) && /opisSondyGpu\(/.test(zr) && /opisOstatniejSceny\(/.test(zr), "Grafika: ekran ustawień używa opisów (bez vendor/architecture w tekście)");

  if (process.argv.includes("--audyt")) {
    const r = spawnSync(process.execPath, [...process.execArgv, path.join(__dirname, "audyt37.ts"), "--tryby", "zawodnik", "--sezony", "1"], { encoding: "utf8", maxBuffer: 64 << 20 });
    const zle = (r.stdout ?? "").split("\n").filter((l) => l.includes("✗"));
    ok(r.status === 0 && !zle.length, `audyt 37 (kariera zawodnika, 1 sezon): ${zle.length ? zle.join(" | ").slice(0, 400) : "bez niespójności"}`);
  }

  if (bledy.length) { console.log(`\nBŁĘDY (${bledy.length}):\n  ${bledy.join("\n  ")}`); process.exit(1); }
  console.log("\nOK — paczka P7");
  process.exit(0);
}
void main();
