// Stały tester herbów kadr (G60, sesja 7): w grze TYLKO oryginalne herby reprezentacji, z JEDNEGO źródła (ui/reprezentacje/herbFederacji.ts),
// a kraj bez pliku dostaje neutralne pole (skrót w barwach) i trafia na listę luk docs/LUKI_HERBY_KADR.md.
//   npx tsx scripts/herby-kadr/tester.ts            — sprawdzenie (kod 1 = błąd)
//   npx tsx scripts/herby-kadr/tester.ts --zapisz   — przepisuje listę luk (po dodaniu pliku herbu)
// Sprawdza:
//  1. każda kadra z plikiem oryginału (herby.ts) dostaje plik we WSZYSTKICH wejściach: herbFederacji (UI 2D, EmblematFederacji),
//     zrodloHerbu3D({federacja}) i zrodloHerbu3D({nazwa}) (3D), kodKadry (HerbFP — hala/plaża, warianty „U-19”, „(kobiety)”);
//  2. Polska na koszulce: herbKadryUri() = godło RP (plik z Commons, PD), nie rysunek;
//  3. rysunek zastępczy = tylko neutralne pole (bez motywu z opisu), a luki = kraje bez pliku (liczba zgodna z docs/LUKI_HERBY_KADR.md);
//  4. jedno źródło: żaden moduł src/ poza herbFederacji.ts nie wczytuje herby.ts ani plików assets/herby/reprezentacje/;
//  6. hala/plaża (G60 reszta): neutralne pole w barwach z danych strojów kraju (komplet domowy kadry A), te same barwy w belce/planszy
//     (barwyKadryPoNazwie), scena 3D hali/plaży (koszulka, koło środkowe) bierze herb kadry z tego samego źródła, a moduły UI hali/plaży
//     nie rysują kadrze herbu ani barw z nazwy;
//  5. parytet karier: ta sama decyzja herbu w karierze menedżera (klub istniejący), własnego klubu, zawodnika i po wczytaniu zapisu (JSON →
//     przygotujZTekstu) — herb kadry nie zależy od stanu kariery.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import "./png";
import fs from "node:fs"; import path from "node:path";
import { HERBY_Z } from "../../src/data/reprezentacje-zagraniczne/herby";
import { KOD_KRAJU } from "../../src/data/reprezentacje-zagraniczne/kodyKrajow";
import { GODLO_RP_URI } from "../../src/data/godloRpDane";
import { barwyKadry, barwyKadryPoNazwie, herbFederacji, kodKadry, svgFederacji, wczytajHerbyFederacji } from "../../src/ui/reprezentacje/herbFederacji";
import { STROJE_RYWALI } from "../../src/data/reprezentacje-zagraniczne/stroje";
import { zrodloHerbu3D } from "../../src/ui/three/herb3dObraz";
import { herbKadryUri } from "../../src/engine/generatorReprezentacji/stroje";
import { UEFA_FUTSAL, POZA_UEFA_FUTSAL, POZA_UEFA_PLAZA } from "../../src/engine/futsalPlaza/reprezentacje";
import { startKariery } from "../testy-gry/kariera";
import { przygotujZTekstu } from "../../src/ui/zapis";
import type { StanGry } from "../../src/engine/types";

const KORZEN = path.join(__dirname, "../..");
const LUKI = path.join(KORZEN, "docs/LUKI_HERBY_KADR.md");
const bledy: string[] = []; const ok = (w: boolean, t: string) => { if (!w) bledy.push(t); };

(async () => {
  await wczytajHerbyFederacji();
  const nazwy = Object.keys(KOD_KRAJU);
  // 1. wszystkie wejścia
  for (const n of nazwy) {
    const kod = KOD_KRAJU[n]; const plik = HERBY_Z[kod];
    for (const w of [n, `${n} U-19`, `${n} U-21`, `${n} (kobiety)`]) ok(kodKadry(w) === kod, `kodKadry(„${w}”) ≠ ${kod}`);
    ok(herbFederacji(kod) === plik, `herbFederacji(${kod}) — inna decyzja niż herby.ts`);
    const z3 = zrodloHerbu3D({ federacja: kod }), zn = zrodloHerbu3D({ nazwa: n });
    if (plik) {
      ok(z3.typ === "zasob", `${kod} (${n}): 3D federacja dostaje rysunek mimo pliku`);
      ok(zn.typ === "zasob" && zn.klucz === `fed:${kod}`, `${kod} (${n}): 3D po nazwie dostaje „${zn.typ}/${zn.klucz}” mimo pliku`);
    } else {
      ok(z3.typ === "svg" && zn.typ === "svg", `${kod}: bez pliku — oczekiwane neutralne pole (svg)`);
    }
  }
  // drużyny hali i plaży (listy silnika) — każda musi być rozpoznana jako kadra
  for (const n of [...UEFA_FUTSAL, ...POZA_UEFA_FUTSAL, ...POZA_UEFA_PLAZA, "Polska"]) ok(!!kodKadry(n), `hala/plaża: „${n}” nierozpoznana jako kadra (dostałaby herb z nazwy)`);
  // 2. Polska na koszulce
  ok(herbKadryUri() === GODLO_RP_URI && GODLO_RP_URI.startsWith("data:image/png;base64,"), "herbKadryUri() to nie godło RP z pliku");
  ok(fs.existsSync(path.join(KORZEN, "assets/herby/kadry/POL-godlo.png")), "brak assets/herby/kadry/POL-godlo.png");
  ok(fs.readFileSync(path.join(KORZEN, "LICENCJE/MAPA.md"), "utf8").includes("POL-godlo.png"), "brak wpisu godła w LICENCJE/MAPA.md");
  // 3. neutralne pole: bez motywu (ścieżek) z opisu
  const sv = svgFederacji("XYZ", { ksztalt: "tarcza", tlo: ["#123456"], obwodka: "#ffffff", motyw: { typ: "orzel", kolor: "#fff" }, opis: "" });
  ok(!/<path/.test(sv) && sv.includes("XYZ"), "svgFederacji rysuje motyw (wymyślony herb) zamiast neutralnego pola");
  // 6. barwy neutralnego pola ze strojów kraju + moduły hali/plaży
  let zBarwami = 0, bezStrojow = 0;
  for (const n of nazwy) {
    const kod = KOD_KRAJU[n]; if (HERBY_Z[kod]) continue;
    const dom = STROJE_RYWALI[n]?.A?.[0]; const bw = barwyKadry(kod);
    if (!dom) { bezStrojow++; ok(!bw, `${kod}: barwy pola bez danych strojów`); continue; }
    ok(!!bw && bw[0].toLowerCase() === dom.koszulka.toLowerCase(), `${kod} (${n}): tło pola ≠ koszulka domowa (${bw?.[0]} vs ${dom.koszulka})`);
    if (!bw) continue; zBarwami++;
    const sv = svgFederacji(kod), s3 = zrodloHerbu3D({ federacja: kod }), sn = zrodloHerbu3D({ nazwa: `${n} U-19` });
    ok(sv.includes(`fill="${bw[0]}"`) && sv.includes(bw[1]), `${kod}: pole 2D nie w barwach strojów`);
    ok(s3.typ === "svg" && s3.svg === sv && sn.typ === "svg" && sn.svg === sv, `${kod}: pole 3D inne niż 2D`);
    ok(JSON.stringify(barwyKadryPoNazwie(`${n} (kobiety)`)) === JSON.stringify(bw), `${kod}: belka/plansza hali — inne barwy kadry`);
  }
  ok(barwyKadryPoNazwie("Rekord Bielsko-Biała") === undefined, "barwyKadryPoNazwie: klub rozpoznany jako kadra");
  const FP = path.join(KORZEN, "src/ui/futsalPlaza"); const czytaj = (f: string) => fs.readFileSync(path.join(FP, f), "utf8");
  const m3 = czytaj("Mecz3DFP.tsx");
  ok(/herbDruzyny = \(s: StanGry, n: string\)[^\n]*herbKadryFP\(n\)/.test(m3) && !/herb(Uri|Sekcji)\(s?,? ?mecz\.nazwy/.test(m3), "Mecz3DFP: koszulka/koło środkowe bez herbu kadry z herbFederacji");
  ok(/kodKadry\(n\)[^\n]*herbKadry\(k\)/.test(m3), "Mecz3DFP: herb kadry nie z naszywkiObraz.herbKadry (herbFederacji)");
  ok(!/barwyKlubu/.test(czytaj("OprawaZdarzenFP.tsx")), "OprawaZdarzenFP: barwy kadry z nazwy (ma być barwyDruzynyFP)");
  ok(/barwyKadryPoNazwie\(nazwa\) \?\? barwyKlubu\(nazwa\)/.test(czytaj("transmisjaFP.ts")), "transmisjaFP: plansza składu kadry w barwach z nazwy");
  const hfp = czytaj("HerbFP.tsx"); const iK = hfp.indexOf("kodKadry(nazwa)"), iG = hfp.indexOf("<HerbGenerowany"); // G61: HerbFP nie rysuje już emblematu z nazwy — brak rysunku jest dobry, rysunek przed kadrą nie
  ok(iK > 0 && (iG < 0 || iK < iG), "HerbFP: rysunek z nazwy przed sprawdzeniem kadry");
  for (const f of fs.readdirSync(FP)) if (f !== "HerbFP.tsx" && /\.tsx?$/.test(f)) ok(!/HerbGenerowany|herbDlaNazwy/.test(czytaj(f)), `${f}: herb z nazwy poza HerbFP`);
  const luki = nazwy.filter((n) => !HERBY_Z[KOD_KRAJU[n]]).map((n) => [KOD_KRAJU[n], n] as const).sort();
  const tresc = `# Luki: herby kadr bez oryginalnego pliku (G60) — LICZBA: ${luki.length}\n\n` +
    `Plik prowadzi \`scripts/herby-kadr/tester.ts --zapisz\`. Kraj z listy pokazuje w grze NEUTRALNE pole (kod FIFA w barwach domowego kompletu kraju z data/reprezentacje-zagraniczne/stroje.ts), nie rysunek.\n` +
    `Pole: herb federacji (wszystkie kariery, kadry A/młodzieżowe/kobiety, hala, plaża, 3D). Sprawdzone źródła (sesja 7, 25.12.2026): mapa\n` +
    `oryginałów \`src/data/reprezentacje-zagraniczne/herby.ts\` (uefa.com, Wikipedia/Commons, Wikidata P154 — scripts/reprezentacje-zagraniczne/);\n` +
    `uzupełnienie: federacja → konfederacja → Wikipedia/Commons (2 zgodne źródła poza oficjalnym), licencja w LICENCJE/MAPA.md.\n\n` +
    `| kod | kraj | pole | data |\n|---|---|---|---|\n` + luki.map(([k, n]) => `| ${k} | ${n} | herb federacji | 25.12.2026 |`).join("\n") + "\n";
  if (process.argv.includes("--zapisz")) fs.writeFileSync(LUKI, tresc);
  const zapis = fs.existsSync(LUKI) ? Number(/LICZBA: (\d+)/.exec(fs.readFileSync(LUKI, "utf8"))?.[1]) : NaN;
  ok(zapis === luki.length, `lista luk nieaktualna: plik ${zapis}, stan ${luki.length} (uruchom z --zapisz)`);
  // 4. jedno źródło
  const pliki: string[] = []; const chodz = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) chodz(p); else if (/\.tsx?$/.test(e.name)) pliki.push(p); } };
  chodz(path.join(KORZEN, "src"));
  for (const p of pliki) {
    const r = path.relative(KORZEN, p); if (r === "src/ui/reprezentacje/herbFederacji.ts" || r === "src/data/reprezentacje-zagraniczne/herby.ts") continue;
    const t = fs.readFileSync(p, "utf8");
    ok(!/reprezentacje-zagraniczne\/herby["']/.test(t) && !/herby\/reprezentacje\/[A-Z]{3}\.png/.test(t), `${r}: osobna kopia źródła herbów kadr (ma być herbFederacji.ts)`);
  }
  // 5. parytet karier + wczytanie zapisu
  const decyzje = (s: StanGry) => ["Polska", "Hiszpania", "Niemcy", "Brazylia", "Portugalia U-19", "Iran"].map((n) => `${n}:${zrodloHerbu3D({ nazwa: n, s }).klucz}`).join("|");
  const sc = (typ: "istniejacy" | "wlasny") => ({ nr: 0, ziarno: 4242, woj: "", sciezkaId: "", poziom: 1, typ, tryb: "kariera" as const, klubIdx: 0 });
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const kariery: [string, StanGry][] = [];
  ustawZiarno(4242);
  const sA = startKariery({ ...sc("istniejacy"), sciezkaId: SCIEZKI[0].id }); kariery.push(["menedżer", sA]);
  const sB = startKariery({ ...sc("wlasny"), sciezkaId: SCIEZKI[0].id, poziom: 99 }); kariery.push(["własny klub", sB]);
  {
    const { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika } = await import("../../src/engine/karieraZawodnika");
    const { propozycjeTwarzy } = await import("../../src/engine/tworzenieZawodnika");
    ustawZiarno(5151); const sZ = swiatDlaKreatora(SCIEZKI[0].id); const kl = klubyStartowe(sZ, "amator")[0];
    stworzKariereZawodnika(sZ, { imie: "Jan", nazwisko: "Kowalski", dataUr: `01.03.${sZ.sezon - 19}`, pozS: "NAP", noga: "lewa", wzrost: 180, start: "amator", klubId: kl.klubId, dna: propozycjeTwarzy(sZ, 1, "hk")[0] });
    kariery.push(["zawodnik", sZ]);
    kariery.push(["wczytany zapis (zawodnik)", przygotujZTekstu(JSON.stringify(sZ)) as StanGry]);
  }
  kariery.push(["wczytany zapis (menedżer)", przygotujZTekstu(JSON.stringify(sA)) as StanGry]);
  const wzor = decyzje(sA);
  for (const [n, s] of kariery) ok(decyzje(s) === wzor, `parytet: ${n} — inna decyzja herbu kadry`);
  ok(/Polska:fed:POL\|Hiszpania:fed:ESP/.test(wzor), `parytet: zła decyzja wzorcowa ${wzor}`);

  const zPlikiem = nazwy.length - luki.length;
  console.log(`herby kadr: ${nazwy.length} krajów, z plikiem ${zPlikiem}, luki ${luki.length} (pole w barwach strojów ${zBarwami}, bez danych strojów ${bezStrojow}); kariery: ${kariery.map((k) => k[0]).join(", ")}`);
  if (bledy.length) { console.log(`BŁĘDY (${bledy.length}):\n  ` + bledy.slice(0, 40).join("\n  ")); process.exit(1); }
  console.log("OK"); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
