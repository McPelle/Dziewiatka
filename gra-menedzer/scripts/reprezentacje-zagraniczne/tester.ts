// Tester reprezentacji rywali (npx tsx scripts/reprezentacje-zagraniczne/tester.ts [--pelny]).
// Sprawdza: pokrycie krajów i kategorii, źródła (URL przy każdym zbiorze), 3 komplety z pola + 3 bramkarskie, flagę, emblemat,
// selekcjonera, stadiony, DNA osób i determinizm (dwa wczytania = te same id/DNA), bezpieczeństwo nazw stadionów (bez marek).
import { KATEGORIE_Z, flagaSvg, kompletyZ, krajeZ, reprezentacjaZ, stadionRywala, wczytajReprezentacjeZ, type KatZ } from "../../src/engine/reprezentacjeZagraniczne";
import { bramkarzeZ, strojeMeczuZ } from "../../src/ui/reprezentacje/strojeReprezentacji";
import { emblematSvg } from "../../src/ui/reprezentacje/emblematSvg";
import { KRAJE } from "../../src/engine/generatorReprezentacji/kraje";
import { kompletNaMecz, strojeRywala } from "../../src/engine/generatorReprezentacji/stroje";
import { wczytajStrojeRywali } from "../../src/engine/reprezentacjeZagraniczne/stroje";
import { roznicaKolorow } from "../../src/ui/strojeDane";

const pelny = process.argv.includes("--pelny");
const bledy: string[] = [], uwagi: string[] = [];
const ok = (w: boolean, t: string) => { if (!w) bledy.push(t); };
/** angielskie wtrącenia w tekstach widocznych w grze (powołanie, stan kadry) — gra jest po polsku */
const ANG = /\b(the|players|called up|against|matches|qualification|Championship|respectively|friendly|squad|between|November|October|September|as of)\b|\{\{/i;
const MARKI = /\b(Allianz|Emirates|Etihad|Signal Iduna|Red Bull|Strawberry|Friends Arena|Aviva|Groupama|MetLife|SoFi|AT&T|Hard Rock|Air Albania|Bolt Arena|Itaka|Opus Arena|Josko|Ziraat|Vodafone|First National Bank)\b/;

(async () => {
  const kraje = await krajeZ();
  const DZIS = "2026-12-03";
  let rezerwowe = 0;
  let kadr = 0, zaw = 0, pole = 0, zWlasnymiStrojami = 0, flag = 0, emb = 0, tren = 0, stad = 0;
  const bezKat: Record<string, number> = {};
  for (const kraj of kraje) {
    const r = (await reprezentacjaZ(kraj))!;
    ok(!!r.federacja?.zrodlo?.startsWith("https://"), `${kraj}: federacja bez źródła`);
    if (r.emblemat) { emb++; const svg = emblematSvg(r.emblemat, kraj); ok(svg.startsWith("<svg") && svg.endsWith("</svg>"), `${kraj}: zły SVG emblematu`); }
    else bledy.push(`${kraj}: brak emblematu`);
    if (await flagaSvg(kraj)) flag++; else uwagi.push(`${kraj}: brak flagi (Commons)`);
    ok(!!r.kategorie.A, `${kraj}: brak kadry A`);
    for (const kat of KATEGORIE_Z) {
      const k = r.kategorie[kat];
      if (!k) { bezKat[kat] = (bezKat[kat] ?? 0) + 1; continue; }
      kadr++; zaw += k.zawodnikow;
      ok(k.zrodla.length > 0 && k.zrodla.every((z) => /^https:\/\//.test(z)), `${kraj} ${kat}: źródła bez URL`);
      for (const s of k.stadiony) { ok(!!s.zrodlo, `${kraj} ${kat}: stadion bez źródła`); ok(!MARKI.test(s.nazwa), `${kraj} ${kat}: marka w nazwie stadionu „${s.nazwa}”`); }
      if (k.stadiony.length) stad++;
      for (const t of [k.powolanie, k.stan]) if (t) ok(!ANG.test(t), `${kraj} ${kat}: angielski tekst w grze „${t.slice(0, 80)}”`);
      if (k.trener) tren += kat === "A" ? 1 : 0;
      const pk = kompletyZ(r, kat);
      if (kat === "A") { pole += k.pole.length; if (k.pole.length) zWlasnymiStrojami++; rezerwowe += k.pole.filter((c) => c.generowany).length; }
      // paczka 3: KAŻDA kadra ma 3 komplety z pola (domowy, wyjazdowy, trzeci/rezerwowy), rozróżnialne między sobą (prawidło 4)
      ok(pk.length >= 3, `${kraj} ${kat}: ${pk.length} komplet(y) z pola zamiast 3`);
      if (pk.length >= 3) {
        const zlewa = roznicaKolorow(pk[2].baza, pk[0].baza) < 120 || roznicaKolorow(pk[2].baza, pk[1].baza) < 120, tekst = `${kraj} ${kat}: trzeci komplet zlewa się z domowym/wyjazdowym (${pk.map((x) => x.baza).join(", ")})`;
        // dobrany przez grę (rezerwowy / z kadry A) — musi kontrastować; prawdziwy z infoboksu — tylko uwaga (kolor tła spod nakładki
        // wzoru Commons, której nie pobrano: .dane/kitimg/*.err — do odświeżenia kity.py, gdy Commons nie limituje)
        if (pk[2].zrodlo === "generowany" || pk[2].zKadryA !== pk[0].zKadryA) ok(!zlewa, tekst); else if (zlewa && kat === "A") uwagi.push(tekst + " — dane źródła");
      }
      ok(new Set(pk.map((x) => x.nazwa)).size === pk.length, `${kraj} ${kat}: powtórzone nazwy kompletów`);
      const br = bramkarzeZ(kraj, pk);
      ok(br.length === 3 || !pk.length, `${kraj} ${kat}: ${br.length} komplety bramkarskie`);
    }
    if (!r.kategorie.A?.trener) uwagi.push(`${kraj}: kadra A bez selekcjonera w źródle`);
    if (pelny || ["Szwecja", "Bośnia i Hercegowina", "Rumunia", "Serbia", "Anglia"].includes(kraj)) {
      const a = await wczytajReprezentacjeZ(kraj, DZIS), b = await wczytajReprezentacjeZ(kraj, DZIS);
      for (const kat of Object.keys(a!.kategorie) as KatZ[]) {
        const ka = a!.kategorie[kat]!, kb = b!.kategorie[kat]!;
        ok(ka.zawodnicy.every((z) => Number.isFinite(z.dna)) && ka.ludzie.every((o) => Number.isFinite(o.dna)), `${kraj} ${kat}: osoba bez DNA`);
        ok(JSON.stringify(ka.zawodnicy.map((z) => [z.id, z.dna])) === JSON.stringify(kb.zawodnicy.map((z) => [z.id, z.dna])), `${kraj} ${kat}: niedeterministyczne id/DNA`);
        ok(new Set(ka.zawodnicy.map((z) => z.id)).size === ka.zawodnicy.length, `${kraj} ${kat}: powtórzone id zawodników`);
      }
    }
  }
  // kraje generatora reprezentacji (rywale Polski) muszą mieć dane
  const gen = (KRAJE as { n: string }[]).map((k) => k.n);
  for (const n of gen) ok(kraje.includes(n), `kraj generatora bez danych: ${n}`);
  const bezStadionu = gen.filter((n) => n !== "Polska" && !stadionRywala(n, "A"));
  if (bezStadionu.length) uwagi.push(`kadra A bez stadionu domowego: ${bezStadionu.join(", ")}`);
  // stroje rywali w generatorze reprezentacji (rejestrujStrojeRywali): po wczytaniu — prawdziwe komplety, nie barwy flagi
  await wczytajStrojeRywali();
  for (const n of ["Szwecja", "Rumunia", "Bośnia i Hercegowina", "Serbia"]) ok(strojeRywala(n, "A").zrodlo === "modul", `${n}: generator reprezentacji nie dostaje prawdziwych strojów`);
  ok(kompletNaMecz("A", "Szwecja", false).rywalKomplet === "domowy", "kompletNaMecz: Szwecja gospodarzem nie w domowym");
  // generator reprezentacji (mecze Polski): każdy rywal — także młodzieżówki — ma trzeci komplet
  for (const n of gen) if (n !== "Polska") for (const kat of ["A", "U21", "U19", "U17"] as const) ok(!!strojeRywala(n, kat).trzeci, `${n} ${kat}: generator reprezentacji bez trzeciego kompletu rywala`);
  // kontrast strojów w meczu
  const sw = await reprezentacjaZ("Szwecja"), pl = await reprezentacjaZ("Polska"), ro = await reprezentacjaZ("Rumunia");
  for (const [d, g] of [[sw, pl], [pl, ro], [ro, sw]] as const) {
    const m = strojeMeczuZ({ r: d, kraj: d!.kraj }, { r: g, kraj: g!.kraj }, "A");
    ok(!!m, `stroje meczu ${d?.kraj}–${g?.kraj}: brak`);
  }
  console.log(`Kraje: ${kraje.length} (w tym wszyscy rywale z generatora: ${gen.length})`);
  console.log(`Kadry: ${kadr} · zawodnicy: ${zaw} · kadry ze stadionem: ${stad}`);
  console.log(`Kadry A: komplety z pola ${pole} (kraje z własnymi strojami: ${zWlasnymiStrojami}; trzecie rezerwowe gry z barw flagi: ${rezerwowe}) + 3 bramkarskie (generowane) · flagi ${flag} · emblematy ${emb} · selekcjonerzy ${tren}`);
  console.log(`Brak kategorii: ${Object.entries(bezKat).map(([k, n]) => `${k} ${n}`).join(", ")}`);
  if (uwagi.length) console.log(`Uwagi (${uwagi.length}):\n  ` + uwagi.slice(0, pelny ? 999 : 15).join("\n  ") + (uwagi.length > 15 && !pelny ? `\n  … (+${uwagi.length - 15}, --pelny)` : ""));
  if (bledy.length) { console.log(`BŁĘDY (${bledy.length}):\n  ` + bledy.slice(0, 40).join("\n  ")); process.exit(1); }
  console.log("OK");
})();
