// Tester paczki P12 „Loga lig i herby” (pkt 29 i 48) — nowe herby tylko z wolnych licencji (Wikimedia Commons: PD, PD-textlogo,
// CC; de.wikipedia „Logo” = brak progu twórczości), bez tła, źródło i licencja w danych (nigdy w UI), liczby PRZED → PO.
//   npx tsx scripts/paczka-p12/tester.ts      kod 0 = zielono
import "../herby-brakujace/png";
import "../../src/data/sciezki";
import fs from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import { KADRY_Z } from "../../src/data/reprezentacje-zagraniczne/kadry";
import { nowaGra } from "../../src/engine/swiat";
import { herbDlaNazwy } from "../../src/ui/herbZNazwy";

const GRA = path.resolve(__dirname, "../..");
const czytaj = (p: string) => fs.readFileSync(path.join(GRA, p), "utf8");
const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };
const log = console.log;

/** Stan przed paczką (wydanie 2.1.5, c9d2063). */
const PRZED = { herbyObce: 4389, nazwyObce: 9318, niedopasowane: 2453, kadryBez: 277, federacje: 142, logaLig: 144 };
const WOLNA = /^(public domain|pd|cc0|cc[ -]by|logo|gemeinfrei)/i;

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

// ——— pkt 48a: herby obcych klubów ———
log("\n48a. Herby obcych klubów (P12)");
const ho = czytaj("src/data/herbyObce.ts");
const req = [...ho.matchAll(/^  "(obcy-[^"]+)": require\("\.\.\/\.\.\/assets\/herby\/obce\/([^"]+)"\)/gm)];
ok(req.every(([, , f]) => fs.existsSync(path.join(GRA, "assets/herby/obce", f))), `każdy herb obcy ma plik (${req.length})`);
const zr = JSON.parse(czytaj("scripts/herby-obce/dane/zrodla.json")) as Record<string, { opis?: string; licencja?: string; nonfree?: boolean; nazwy?: string[]; zrodlo_p12?: string }>;
ok(req.every(([, k]) => !!zr[k]?.opis && zr[k]?.licencja !== undefined), "każdy herb obcy ma źródło i licencję w dane/zrodla.json (nie w UI)");
const p12 = req.filter(([, k]) => k.startsWith("obcy-p12-"));
ok(p12.length > 0, `nowe herby P12: ${p12.length}`);
ok(p12.every(([, k]) => !zr[k].nonfree && WOLNA.test(zr[k].licencja ?? "")), "herby P12 wyłącznie z wolną licencją (PD / PD-textlogo / CC / „Logo” bez progu twórczości)");
ok(p12.every(([, k]) => !!zr[k].zrodlo_p12 && (zr[k].nazwy ?? []).length > 0), "herby P12: zapisana droga dopasowania (artykuł / Wikidane) i nazwy z gry");
const zle = p12.map(([, , f]) => [f, bezTla(path.join(GRA, "assets/herby/obce", f))] as const).filter(([, b]) => b);
ok(zle.length === 0, `herby P12 bez tła${zle.length ? ": " + zle.slice(0, 5).map(([f, b]) => `${f} — ${b}`).join("; ") : ""}`);
ok(!/zrodla\.json|wikimedia|wikipedia|commons/i.test(ho.split("export const HERBY_OBCE")[1]), "mapa herbów (UI) bez adresów źródeł");
const nazwy = (ho.match(/^  "(?:[^"\\]|\\.)*": "obcy-[^"]+",$/gm) ?? []).length;
const nie = JSON.parse(czytaj("scripts/herby-obce/dane/niedopasowane.json")) as Record<string, unknown>;
ok(req.length >= PRZED.herbyObce && Object.keys(nie).length < PRZED.niedopasowane,
  `herby obce: ${PRZED.herbyObce} → ${req.length}; nazwy z herbem: ${PRZED.nazwyObce} → ${nazwy}; kluby bez herbu: ${PRZED.niedopasowane} → ${Object.keys(nie).length}`);

// kluby kadrowiczów (ta sama droga co UI — herbDlaNazwy)
console.warn = () => {}; console.info = () => {}; console.log = () => {};
const s = nowaGra("p1");
const wsz = new Set<string>(), bez = new Set<string>(), p12Kadry = new Set<string>();
for (const [, kat] of Object.entries(KADRY_Z)) for (const [, w] of Object.entries(kat)) for (const z of w ?? []) {
  const klub = z[5] as string, kk = (z[6] as string) || undefined; if (!klub || /^(unattached|free agent)$/i.test(klub)) continue;
  const h = herbDlaNazwy(s, klub, undefined, kk);
  if (h.typ === "bez" || h.typ === "klub") continue;
  if (h.typ === "plik" && !h.klucz.startsWith("obcy-")) continue;
  if (h.typ === "barwy" && (!h.zagraniczny || h.fikcyjny)) continue;
  wsz.add(klub); if (h.typ !== "plik") bez.add(klub); else if (h.klucz.startsWith("obcy-p12-")) p12Kadry.add(klub);
}
console.log = log;
ok(bez.size <= PRZED.kadryBez, `kluby kadrowiczów bez oryginalnego herbu: ${PRZED.kadryBez} → ${bez.size} (z ${wsz.size}; nowe z P12: ${p12Kadry.size})`);
// każda nowa nazwa trafia w swój herb w grze (herbDlaNazwy)
const mapa = new Map([...ho.matchAll(/^  ("(?:[^"\\]|\\.)*"): "(obcy-p12-[^"]+)",$/gm)].map(([, n, k]) => [JSON.parse(n) as string, k]));
const chybione = [...mapa].filter(([n, k]) => { const h = herbDlaNazwy(s, n); return !(h.typ === "plik" && h.klucz === k); });
ok(chybione.length === 0, `nowe nazwy P12 (${mapa.size}) trafiają w swój herb w grze${chybione.length ? ": " + chybione.slice(0, 5).map(([n]) => n).join(", ") : ""}`);

// ——— pkt 48b: herby federacji ———
log("\n48b. Herby federacji (P12)");
const hf = czytaj("src/data/reprezentacje-zagraniczne/herby.ts");
const fed = [...hf.matchAll(/^  "(\w+)": require\("\.\.\/\.\.\/\.\.\/assets\/herby\/reprezentacje\/(\w+)\.png"\)/gm)];
ok(fed.every(([, k, f]) => k === f && fs.existsSync(path.join(GRA, `assets/herby/reprezentacje/${f}.png`))), `każda federacja z herbem ma plik (${fed.length})`);
const ff = JSON.parse(czytaj("scripts/paczka-p4/dane/federacje_herby.json")) as Record<string, { plik: string | null; zrodlo?: string; strona?: string; licencja?: string; url?: string; nonfree?: boolean; powod?: string; p12?: boolean }>;
const fz = Object.entries(ff).filter(([, v]) => v.plik);
ok(fz.every(([, v]) => !/(Flag|Coat_of_arms|Emblem_of|Seal_of)/i.test(`${v.url} ${v.strona}`)), "herby federacji: żadnej flagi ani herbu państwa");
const nowaF = fz.filter(([, v]) => v.p12);
ok(nowaF.every(([, v]) => !v.nonfree && WOLNA.test(v.licencja ?? "")), `nowe herby federacji (P12: ${nowaF.length}) wyłącznie z wolną licencją`);
const zleF = fz.map(([k]) => [k, bezTla(path.join(GRA, `assets/herby/reprezentacje/${k}.png`))] as const).filter(([, b]) => b);
ok(zleF.length === 0, `herby federacji bez tła${zleF.length ? ": " + zleF.map(([k, b]) => `${k} ${b}`).join("; ") : ""}`);
ok(fz.every(([k]) => fed.some(([, f]) => f === k)), "herby federacji z pliku danych wpięte w HERBY_Z");
ok(Object.values(ff).every((v) => v.plik || !!v.powod), "federacja bez herbu ma zapisany powód (LUKI_P12)");
ok(fed.length >= PRZED.federacje, `federacje z oryginalnym herbem: ${PRZED.federacje} → ${fed.length} z 211 (bez: ${211 - PRZED.federacje} → ${211 - fed.length})`);

// ——— pkt 29: loga lig (bez zmian, jeśli brak legalnych plików) ———
log("\n29. Loga lig regionalnych");
const lg = czytaj("src/ui/logaLigGen.ts");
ok(lg.length > 0, "logaLigGen.ts obecny (liczby: npx tsx scripts/loga-lig/lista.ts --krotko)");

if (bledy.length) { log(`\nBŁĘDY (${bledy.length}):\n  ${bledy.join("\n  ")}`); process.exit(1); }
log("\nOK — paczka P12");
process.exit(0);
