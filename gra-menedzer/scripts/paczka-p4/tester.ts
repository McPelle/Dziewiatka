// Tester paczki P4 „Dane i realizm” (pkt 27, 28, 29, 30/31/54, 48, 51, 57b) — spójność danych, zero zmyślonych pól,
// herby bez tła, liczby PRZED → PO.   npx tsx scripts/paczka-p4/tester.ts      kod 0 = zielono
import fs from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import { execFileSync } from "node:child_process";

const GRA = path.resolve(__dirname, "../..");
const czytaj = (p: string) => fs.readFileSync(path.join(GRA, p), "utf8");
const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };

/** Stan przed paczką (wydanie 2.1.3, commit 10c7ce8) — do porównań PRZED → PO. */
const PRZED = { herbyObce: 2805, niedopasowaneObce: 4463, nieNiePobrane: 2582, federacje: 135, sedziowieUrodzony: 0, sedziowieFifaOd: 0, regionalne: 0 };

/** Przezroczystość: PNG z kanałem alfa, ≥ 5% pikseli przezroczystych i co najmniej 2 przezroczyste narożniki (herb bez tła). */
function bezTla(plik: string): string | null {
  let png: PNG;
  try { png = PNG.sync.read(fs.readFileSync(plik)); } catch (e) { return `nieczytelny PNG (${(e as Error).message})`; }
  const { width: w, height: h, data } = png;
  let przezr = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 16) przezr++;
  const a = (x: number, y: number) => data[(y * w + x) * 4 + 3];
  const rogi = [a(0, 0), a(w - 1, 0), a(0, h - 1), a(w - 1, h - 1)].filter((v) => v < 16).length;
  if (przezr / (w * h) < 0.05) return `brak przezroczystego tła (${((przezr / (w * h)) * 100).toFixed(1)}%)`;
  if (rogi < 2) return `nieprzezroczyste narożniki (${4 - rogi}/4)`;
  return null;
}

// ——— pkt 48: herby obcych klubów (wznowione pobieranie) ———
console.log("\n48a. Herby obcych klubów");
const ho = czytaj("src/data/herbyObce.ts");
const req = [...ho.matchAll(/^  "(obcy-[^"]+)": require\("\.\.\/\.\.\/assets\/herby\/obce\/([^"]+)"\)/gm)];
ok(req.every(([, , f]) => fs.existsSync(path.join(GRA, "assets/herby/obce", f))), `każdy herb obcy ma plik (${req.length})`);
const zr = JSON.parse(czytaj("scripts/herby-obce/dane/zrodla.json")) as Record<string, { opis?: string; licencja?: string; wiki?: string }>;
ok(req.every(([, k]) => !!zr[k]?.opis && zr[k]?.licencja !== undefined), "każdy herb obcy ma źródło i licencję w dane/zrodla.json (nie w UI)");
// pliki dodane przez P4 = nieobecne w wydaniu 2.1.3 (commit 10c7ce8); bez gita — wszystkie
const wBazie = (() => { try { return new Set(execFileSync("git", ["ls-tree", "--name-only", "10c7ce8", "assets/herby/obce/"], { cwd: GRA, encoding: "utf8", maxBuffer: 64 << 20 }).split("\n").map((x) => path.basename(x))); } catch { return new Set<string>(); } })();
const nowe = req.filter(([, , f]) => !wBazie.has(f));
const zleT = nowe.map(([, , f]) => [f, bezTla(path.join(GRA, "assets/herby/obce", f))] as const).filter(([, b]) => b);
ok(zleT.length === 0, `nowe herby obce bez tła (${nowe.length} plików)${zleT.length ? ": " + zleT.slice(0, 5).map(([f, b]) => `${f} — ${b}`).join("; ") : ""}`);
const nie = JSON.parse(czytaj("scripts/herby-obce/dane/niedopasowane.json")) as Record<string, { powod: string }>;
const niePob = Object.values(nie).filter((v) => v.powod === "plik odrzucony: nie pobrany").length;
ok(req.length >= PRZED.herbyObce && Object.keys(nie).length <= PRZED.niedopasowaneObce, `herby obce: ${PRZED.herbyObce} → ${req.length}; kluby bez herbu: ${PRZED.niedopasowaneObce} → ${Object.keys(nie).length} (w tym nie pobrane: ${PRZED.nieNiePobrane} → ${niePob})`);

// ——— pkt 48: herby federacji ———
console.log("\n48b. Herby federacji");
const hf = czytaj("src/data/reprezentacje-zagraniczne/herby.ts");
const fed = [...hf.matchAll(/^  "(\w+)": require\("\.\.\/\.\.\/\.\.\/assets\/herby\/reprezentacje\/(\w+)\.png"\)/gm)];
ok(fed.every(([, k, f]) => k === f && fs.existsSync(path.join(GRA, `assets/herby/reprezentacje/${f}.png`))), `każda federacja z herbem ma plik (${fed.length})`);
const p4f = JSON.parse(czytaj("scripts/paczka-p4/dane/federacje_herby.json")) as Record<string, { plik: string | null; zrodlo?: string; strona?: string; licencja?: string; url?: string; powod?: string }>;
const p4z = Object.entries(p4f).filter(([, v]) => v.plik);
ok(p4z.every(([, v]) => !!v.zrodlo && !!v.strona && !!v.licencja), `herby federacji z P4: źródło, strona opisu i licencja (${p4z.length})`);
ok(p4z.every(([, v]) => !/(Flag|Coat_of_arms|Emblem_of|Seal_of)/i.test(`${v.url} ${v.strona}`)), "herby federacji z P4: żadnej flagi ani herbu państwa");
const zleF = p4z.map(([k]) => [k, bezTla(path.join(GRA, `assets/herby/reprezentacje/${k}.png`))] as const).filter(([, b]) => b);
ok(zleF.length === 0, `herby federacji z P4 bez tła${zleF.length ? ": " + zleF.map(([k, b]) => `${k} ${b}`).join("; ") : ""}`);
ok(p4z.every(([k]) => fed.some(([, f]) => f === k)), "herby federacji z P4 wpięte w HERBY_Z");
ok(Object.values(p4f).every((v) => v.plik || !!v.powod), "federacja bez herbu ma zapisany powód (LUKI_P4)");
ok(fed.length >= PRZED.federacje, `federacje z oryginalnym herbem: ${PRZED.federacje} → ${fed.length} z 211 (bez: ${211 - PRZED.federacje} → ${211 - fed.length})`);

// ——— pkt 57b: sędziowie — data urodzenia i rok listy FIFA z Wikidanych ———
console.log("\n57b. Sędziowie UEFA/FIFA: urodzony, fifaOd");
const wd = JSON.parse(czytaj("scripts/paczka-p4/dane/sedziowie_wd.json")) as Record<string, { q: string | null; urodzony: string | null; fifaOd: number | null; funkcja: string }>;
const u = czytaj("src/data/sedziowieUefa.ts"), f = czytaj("src/data/sedziowieFifa.ts");
const wierszeU = [...u.matchAll(/^  \{ imie: ("[^"]*"), nazwisko: ("[^"]*"), kraj: "(\w+)".*?urodzony: (null|"[^"]*"), fifaOd: (null|\d+) \},$/gm)];
const wszystkieU = [...u.matchAll(/^  \{ imie: /gm)].length;
ok(wierszeU.length === wszystkieU && wszystkieU > 250, `lista UEFA: pola urodzony i fifaOd w każdym wpisie (${wierszeU.length}/${wszystkieU})`);
const zgodneU = wierszeU.every((m) => { const w = wd[`${m[3]}|${JSON.parse(m[1])} ${JSON.parse(m[2])}`]; return (w?.urodzony ?? null) === JSON.parse(m[4]) && (w?.fifaOd ?? null) === JSON.parse(m[5]); });
ok(zgodneU, "lista UEFA = plik z Wikidanych (nic dopisanego ręcznie)");
const fRows = [...f.matchAll(/^  "([^"]+)": \{ urodzony: (null|"[^"]*"), fifaOd: (null|\d+) \},$/gm)];
ok(fRows.length > 100 && fRows.every((m) => (wd[m[1]]?.urodzony ?? null) === JSON.parse(m[2]) && (wd[m[1]]?.fifaOd ?? null) === JSON.parse(m[3])), `lista FIFA (MŚ 2026): ${fRows.length} osób = plik z Wikidanych`);
const wart = Object.values(wd);
ok(wart.every((v) => (v.urodzony == null && v.fifaOd == null) || /^Q\d+$/.test(v.q ?? "")), "wartość tylko przy dopasowanym elemencie Wikidanych (Q)");
ok(wart.every((v) => v.urodzony == null || /^(19[4-9]\d|200\d)(-\d\d-\d\d)?$/.test(v.urodzony)), "data urodzenia: RRRR-MM-DD albo RRRR, rocznik 1940–2009");
ok(wart.every((v) => v.fifaOd == null || (v.fifaOd >= 1985 && v.fifaOd <= 2026 && (v.urodzony == null || v.fifaOd - +v.urodzony.slice(0, 4) >= 20))), "rok wpisu na listę FIFA: 1985–2026 i co najmniej 20 lat po urodzeniu");
const nU = wart.filter((v) => v.urodzony).length, nF = wart.filter((v) => v.fifaOd).length;
console.log(`  sędziowie z datą urodzenia: ${PRZED.sedziowieUrodzony} → ${nU} z ${wart.length}; z rokiem listy FIFA: ${PRZED.sedziowieFifaOd} → ${nF}`);
ok(/metrykaSedziego/.test(czytaj("src/engine/generatorSedziow/uefa.ts")) && !/wikidata|Wikidane|Q\d{3,}/i.test(czytaj("src/engine/generatorSedziow/uefa.ts").match(/export function metrykaSedziego[\s\S]*?\n\}/)?.[0] ?? ""), "UI: data urodzenia i rok FIFA bez źródła w tekście");

// ——— pkt 28: dane klubów ———
console.log("\n28. Dane klubów (rok, pojemność, stadion, adres)");
const ra = czytaj("src/data/regionalne-adresy.ts");
const wdWpisy = [...ra.matchAll(/^  "([^"]+)": \{[^}]*\}, \/\/ https:\/\/www\.wikidata\.org\/wiki\/Q\d+(?!\d)/gm)];
ok(wdWpisy.length >= 1, `uzupełnienia z Wikidanych w regionalne-adresy.ts: ${PRZED.regionalne} → ${wdWpisy.length} (źródło tylko w komentarzu)`);

// ——— dokumentacja ———
console.log("\nDokumentacja");
const luki = czytaj("docs/LUKI_P4.txt"), co = czytaj("docs/CO_NOWEGO_P4.txt");
ok(["Pkt 27", "Pkt 28", "Pkt 29", "Pkt 30", "Pkt 31", "Pkt 48", "Pkt 51", "Pkt 54", "Pkt 57b"].every((x) => luki.includes(x)), "LUKI_P4.txt: każdy punkt paczki");
ok((luki.match(/https?:\/\//g) ?? []).length >= 10, "LUKI_P4.txt: luki z dokładnymi adresami");
ok(co.split("\n").filter((l) => l.trim()).every((l) => l.startsWith("• ")) && /→/.test(co), "CO_NOWEGO_P4.txt: punkty „• ” z liczbami przed → po");

if (bledy.length) { console.log(`\nBŁĘDY (${bledy.length}):\n  ${bledy.join("\n  ")}`); process.exit(1); }
console.log("\nOK — paczka P4: dane spójne");
