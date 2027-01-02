// Licznik strojów w KAŻDEJ grupie drużyn (SK1): potwierdzone zdjęciem / dane bez zdjęcia / brak (gra układa z barw). Trzy komplety z pola i trzy bramkarskie na drużynę.
//   npx tsx scripts/stroje-komplet/licznik.ts [--zapisz]   → docs/LICZBY_STROJOW.md
// Skąd wiadomo: kluby Europy i kadry — znacznik `zdj` w danych (dopelnienia.json, potwierdzone.json, poprawki_strojow.json); bramkarskie kadr — źródło przy stroju (karty FIFA [F] to grafika, nie zdjęcie);
// hala i plaża — wszystkie ze zdjęć (strojeHali.ts); Ekstraklasa, I i II liga — rejestr strojeWeryfikacja.ts („2026/27” = sklep klubu albo prezentacja); niżej — dane bez zdjęcia.
import { writeFileSync } from "fs"; import path from "path";
import { klubyEuropejskie } from "../../src/data/kluby-europejskie";
import { BRAMKARSKIE_KADR } from "../../src/data/reprezentacje-zagraniczne/bramkarskie";
import { REPREZENTACJE } from "../../src/data/reprezentacje-zagraniczne/kraje";
import { STROJE_KLUBOW } from "../../src/data/stroje";
import { STROJE_BRAMKARZY } from "../../src/data/strojeBramkarzy";
import { STROJE_HALI, STROJE_PLAZY } from "../../src/data/strojeHali";
import { WERYFIKACJA_STROJOW_2627, ZDJECIA_NIZSZYCH } from "../../src/data/strojeWeryfikacja";
import { KLUBY_FE_2026, KLUBY_FI_2026, KLUBY_FII_2026, KLUBY_PE_2026 } from "../../src/engine/futsalPlaza/kluby2026";

export interface Liczby { grupa: string; druzyn: number; pole: [number, number]; br: [number, number]; pelne: number; /** bez mianownika: nie wszystkie drużyny grupy mają wpis w danych */ otwarta?: true }
type Komplet = { zdj?: 1; generowany?: unknown };
const min3 = (n: number) => Math.min(3, n), suma = <T,>(L: T[], f: (x: T) => number) => L.reduce((a, x) => a + f(x), 0);
export function licz(): Liczby[] {
  const E = klubyEuropejskie().map((k) => ({ p: (["domowy", "wyjazdowy", "trzeci"] as const).map((r) => k.stroje?.[r]).filter(Boolean) as Komplet[], b: (k.stroje?.bramkarz ?? []).slice(0, 3) as Komplet[] }));
  const zdj = (L: Komplet[]) => L.filter((x) => x.zdj).length;
  const K = Object.entries(REPREZENTACJE).map(([n, o]) => ({ p: ((o.kategorie.A?.pole ?? []) as unknown as Komplet[]).slice(0, 3).filter((x) => !x.generowany), b: (BRAMKARSKIE_KADR[n] ?? []).slice(0, 3) }));
  const W = Object.values(WERYFIKACJA_STROJOW_2627), ligaW = (poziom: number, grupa: string): Liczby => { const L = W.filter((x) => x.poziom === poziom), ile = (r: "pole" | "br", s: string[]) => suma(L, (x) => x[r].filter((y) => s.includes(y)).length);
    return { grupa, druzyn: L.length, pole: [ile("pole", ["2026/27"]), ile("pole", ["2025/26", "real"])], br: [ile("br", ["2026/27"]), ile("br", ["2025/26", "real"])], pelne: L.filter((x) => [...x.pole, ...x.br].every((y) => y === "2026/27")).length }; };
  const hala = (L: { nazwa: string }[], S: typeof STROJE_HALI, grupa: string): Liczby => ({ grupa, druzyn: L.length, pole: [suma(L, (k) => min3(S[k.nazwa]?.pole.length ?? 0)), 0], br: [suma(L, (k) => min3(S[k.nazwa]?.bramkarz.length ?? 0)), 0], pelne: L.filter((k) => (S[k.nazwa]?.pole.length ?? 0) >= 3 && (S[k.nazwa]?.bramkarz.length ?? 0) >= 3).length });
  const nizej = Object.keys(STROJE_KLUBOW).filter((n) => !WERYFIKACJA_STROJOW_2627[n]), brN = Object.keys(STROJE_BRAMKARZY).filter((n) => !WERYFIKACJA_STROJOW_2627[n]);
  const zN = (r: "pole" | "br") => suma(Object.values(ZDJECIA_NIZSZYCH), (x) => x[r].length);
  return [ligaW(1, "Ekstraklasa"), ligaW(2, "I liga"), ligaW(3, "II liga"),
    { grupa: "III liga i niżej (kluby z wpisem w danych)", druzyn: nizej.length, pole: [zN("pole"), suma(nizej, (n) => min3(STROJE_KLUBOW[n].length)) - zN("pole")], br: [zN("br"), suma(brN, (n) => min3(STROJE_BRAMKARZY[n].length)) - zN("br")], pelne: 0, otwarta: true },
    { grupa: "Kluby Europy", druzyn: E.length, pole: [suma(E, (x) => zdj(x.p)), suma(E, (x) => x.p.length - zdj(x.p))], br: [suma(E, (x) => zdj(x.b)), suma(E, (x) => x.b.length - zdj(x.b))], pelne: E.filter((x) => zdj(x.p) === 3 && zdj(x.b) === 3).length },
    { grupa: "Kadry A (rywale)", druzyn: K.length, pole: [suma(K, (x) => zdj(x.p)), suma(K, (x) => x.p.length - zdj(x.p))], br: [suma(K, (x) => x.b.filter((y) => y[4] !== "F").length), suma(K, (x) => x.b.filter((y) => y[4] === "F").length)], pelne: K.filter((x) => zdj(x.p) === 3 && x.b.filter((y) => y[4] !== "F").length === 3).length },
    hala(KLUBY_FE_2026, STROJE_HALI, "Futsal Ekstraklasa"), hala([...Object.values(KLUBY_FI_2026), ...Object.values(KLUBY_FII_2026)].flat(), STROJE_HALI, "I i II liga futsalu"), hala(KLUBY_PE_2026, STROJE_PLAZY, "Ekstraklasa plażowa")];
}
export function tabela(L = licz()): string {
  const br = (x: Liczby, [a, b]: [number, number]) => (x.otwarta ? "—" : String(x.druzyn * 3 - a - b));
  return ["| Grupa | Drużyn | Z pola: zdjęcie | dane bez zdjęcia | brak | Bramkarskie: zdjęcie | dane bez zdjęcia | brak | Pełne 3 + 3 ze zdjęć |", "|---|---|---|---|---|---|---|---|---|",
    ...L.map((x) => `| ${x.grupa} | ${x.druzyn} | ${x.pole[0]} | ${x.pole[1]} | ${br(x, x.pole)} | ${x.br[0]} | ${x.br[1]} | ${br(x, x.br)} | ${x.pelne} |`)].join("\n");
}
if (process.argv[1]?.endsWith("licznik.ts")) {
  const t = tabela(); console.log(t);
  const zK = Object.entries(STROJE_BRAMKARZY).flatMap(([n, L]) => L.filter((x) => x.zKoszulki).map(() => n)); console.log(`bramkarskie polskich klubów ze zdjęcia samej koszulki (spodenki i getry przyjęte): ${zK.length} — ${[...new Set(zK)].join(", ")}`);
  if (process.argv.includes("--zapisz")) writeFileSync(path.resolve(__dirname, "../../docs/LICZBY_STROJOW.md"), `# Stroje w grze — ile prawdziwych (3 z pola i 3 bramkarskie na drużynę)\n\nLiczone z danych: \`npx tsx scripts/stroje-komplet/licznik.ts --zapisz\`. „Zdjęcie” — barwy i wzór porównane ze zdjęciem prawdziwego stroju (spodenki i getry bywają dobrane, gdy zdjęcie ich nie pokazuje). „Dane bez zdjęcia” — opis, Wikipedia albo dawne dane bez źródła przy stroju. „Brak” — gra układa strój z barw klubu albo kraju. III liga i niżej: liczone tylko kluby z wpisem, pozostałe mają stroje z barw.\n\n${t}\n`);
}
