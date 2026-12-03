// Tester: każda liga w grze (Ekstraklasa → klasa C, 16 województw) + puchary ma plakietkę z generatora kontrastu.
//   npx tsx scripts/loga-lig/test-kontrast.ts
import { SCIEZKI } from "../../src/data/sciezki";
import { kluczLogoLigi } from "../../src/ui/logoKlucz";
import { KONTRAST_LOGO_LIG, PLIK_LOGO_KLUCZA, PLIK_LOGO_NAZWY, PLIK_LOGO_WZORU } from "../../src/data/kontrastLogoLig";

const WZORY = Object.entries(PLIK_LOGO_WZORU).map(([z, p]) => [new RegExp(z), p] as const);
function plik(nazwa: string, poziom?: number): string | null {
  if (PLIK_LOGO_NAZWY[nazwa]) return PLIK_LOGO_NAZWY[nazwa];
  const w = WZORY.find(([r]) => r.test(nazwa)); if (w) return w[1];
  const k = kluczLogoLigi(nazwa, poziom); return k ? PLIK_LOGO_KLUCZA[k] ?? `?klucz:${k}` : null;
}
const nazwy = new Map<string, number>();
for (const s of SCIEZKI) s.ligi.forEach((l, i) => nazwy.set(l.nazwa, l.poziom ?? i + 1));
for (const n of ["Puchar Polski", "Superpuchar Polski", "Liga Mistrzów", "Liga Europy", "Liga Konferencji"]) nazwy.set(n, 0);
let bez = 0, brak = 0; const tla = new Map<string, number>(); const halo: string[] = [];
for (const [n, p] of nazwy) {
  const f = plik(n, p || undefined);
  if (!f) { bez++; continue; } // plakietka generowana (granat + biały obrys) — kontrast z definicji
  const k = KONTRAST_LOGO_LIG[f];
  if (!k) { brak++; console.log("BRAK WPISU:", n, "→", f); continue; }
  tla.set(k.tlo, (tla.get(k.tlo) ?? 0) + 1); if (k.halo) halo.push(f);
}
console.log(`ligi/rozgrywki: ${nazwy.size}, z emblematem: ${nazwy.size - bez}, plakietka generowana: ${bez}, bez wpisu kontrastu: ${brak}`);
console.log("tła plakietek:", [...tla].map(([t, c]) => `${t}×${c}`).join(", "), `· z poświatą: ${new Set(halo).size} emblematów`);
for (const [n, oczek] of [["IV liga śląska", "4liga_slaska"], ["PKO BP Ekstraklasa", "ekstraklasa"]] as const) console.log(`${n} → ${plik(n)} ${KONTRAST_LOGO_LIG[plik(n) ?? ""]?.tlo} ${plik(n) === oczek ? "OK" : "!!"}`);
if (brak) process.exit(1);
