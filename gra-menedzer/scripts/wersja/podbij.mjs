// Podbicie numeru wersji gry przy wydaniu (woła $S/bin/wydaj_czysty.sh w katalogu wydania, przed budową).
//   node scripts/wersja/podbij.mjs [plik wersja.json] [--glowna] [--proba]
//   WERSJA_GLOWNA=1 (albo --glowna) → skok na następne X.0 (np. nowy sezon 2027/28 → 2.0); inaczej +0.1 (1.0 → 1.1 → … → 1.9 → 1.10),
//   a przy numerze trzyczęściowym ostatnia część +1 (2.1.8 → 2.1.9).
// Zasady:
//   • "wydana": false → numer już ustawiony ręcznie (pierwsze wydanie „1.0” albo ręczny skok) — zostaje, nie podbijamy;
//   • "wydana": true → numer + 0.1 (albo X.0); jeśli koordynator nie dopisał nowych punktów (coNowego takie jak w ostatnim
//     wydaniu), zostaje jeden ogólny punkt, żeby toast nie powtarzał starej listy;
//   • data = dzisiejsza (Europe/Warsaw), "wydana": true, wpis {numer, data, coNowego} na początek "historia" (bez duplikatów).
// Wypisuje nowy numer na stdout. --proba: tylko pokazuje wynik, nie zapisuje.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const argi = process.argv.slice(2);
const plik = argi.find((a) => !a.startsWith("--")) ?? join(dirname(fileURLToPath(import.meta.url)), "../../src/data/wersja.json");
const glowna = argi.includes("--glowna") || process.env.WERSJA_GLOWNA === "1";
const proba = argi.includes("--proba");

export function nastepnyNumer(numer, glowna) {
  const m = /^(\d+)\.(\d+)(?:\.(\d+))?$/.exec(String(numer).trim()); if (!m) throw new Error(`zły numer wersji: ${numer}`);
  if (glowna) return `${Number(m[1]) + 1}.0`;
  return m[3] != null ? `${m[1]}.${m[2]}.${Number(m[3]) + 1}` : `${m[1]}.${Number(m[2]) + 1}`; // trzyczęściowy numer (2.1.8 → 2.1.9): podbijamy ostatnią część
}
const dzis = () => new Date().toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Warsaw" });

const w = JSON.parse(readFileSync(plik, "utf8"));
w.historia = Array.isArray(w.historia) ? w.historia : [];
if (w.wydana) {
  const poprz = w.historia[0];
  w.numer = nastepnyNumer(w.numer, glowna);
  if (!w.coNowego?.length || (poprz && JSON.stringify(poprz.coNowego) === JSON.stringify(w.coNowego))) w.coNowego = ["Poprawki błędów i drobne usprawnienia"];
} else if (glowna) {
  // ręczny skok przed pierwszym wydaniem numeru: X.y → (X+1).0 tylko gdy numer nie jest już X.0
  if (!/\.0$/.test(w.numer)) w.numer = nastepnyNumer(w.numer, true);
}
w.data = dzis(); w.wydana = true;
w.historia = [{ numer: w.numer, data: w.data, coNowego: w.coNowego }, ...w.historia.filter((h) => h.numer !== w.numer)];
if (!proba) writeFileSync(plik, JSON.stringify(w, null, 2) + "\n");
console.log(w.numer);
