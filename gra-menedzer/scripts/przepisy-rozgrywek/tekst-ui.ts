// Sprawdza, czy teksty zasad widoczne w grze (przepisyLigi → naturalnePrzepisy) nie zawierają źródeł: numerów uchwał,
// artykułów, paragrafów, URL-i, „źródło”. Użycie: npx tsx scripts/przepisy-rozgrywek/tekst-ui.ts [--pokaz N]
import { SCIEZKI } from "../../src/data/sciezki";
import { naturalnePrzepisy, przepisyNaSciezce } from "../../src/engine/generatorAwansowSpadkow";

const ZAKAZ = /(VI\/\d|IX\/\d|XII\/\d|III\/45|V\/65|XI\/\d|\bart\.\s?\d|§|\bust\.|\bpkt\s?\d|uchwał|zał\.|https?:|www\.|źródł|potwierdzon)/i;
const pokaz = Number(process.argv[process.argv.indexOf("--pokaz") + 1]) || 0;
const zle = new Map<string, number>(); const wszystkie = new Set<string>();
for (const sc of SCIEZKI) {
  const nazwy = sc.ligi.map((l) => l.nazwa);
  for (let p = 1; p <= nazwy.length; p++) {
    let pr; try { pr = naturalnePrzepisy(przepisyNaSciezce(nazwy, sc.nazwa, p, sc.ligi[p - 1]?.kluby?.length)); } catch { continue; }
    const teksty = [pr.organizator, pr.liczebnosc, ...pr.awans, ...pr.spadek, ...pr.kryteria, ...Object.values(pr.inne), ...pr.nagrody,
      ...[...pr.baraze.oAwans, ...pr.baraze.oUtrzymanie].flatMap((e) => [e.etap, e.uczestnicy, e.gospodarz, e.remis])];
    for (const t of teksty) { if (!t) continue; wszystkie.add(t); if (ZAKAZ.test(t)) zle.set(t, (zle.get(t) ?? 0) + 1); }
  }
}
console.log(`Tekstów: ${wszystkie.size}; ze źródłami: ${zle.size}`);
for (const [t] of [...zle].slice(0, 40)) console.log("  ✗", t.slice(0, 300));
if (pokaz) for (const t of [...wszystkie].slice(0, pokaz)) console.log("  •", t);
process.exitCode = zle.size ? 1 : 0;
