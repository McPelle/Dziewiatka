// Buduje src/data/herbyZagraniczne.ts: kluby spoza świata gry (zagraniczne, historyczne, z karier) → barwy + rok założenia,
// oraz aliasy nazw (inne pisownie, nazwy sponsorskie, skróty) → nazwa kanoniczna. Gra rysuje z nich WŁASNY emblemat w
// prawdziwych barwach (jak HerbEuro w pucharach europejskich) — zasada projektu dla klubów zagranicznych (data/europa-kluby.ts).
//   npx tsx scripts/herby-transferow/buduj.ts
// Źródła (kolejność pierwszeństwa):
//   1) dane/reczne.json   — ręczne uzupełnienia [nazwa, barwa, barwa2, rok, źródło] (źródło tylko tutaj, nie w grze),
//   2) data/europa-kluby.ts (barwy klubów rynku zagranicznego), potem data/kluby-europejskie (ranking UEFA + uzupełnienia
//      agenta danych europejskich: barwy, stroje, rok założenia),
//   4) dane/wikidane.json — Wikidane (CC0): barwy oficjalne P6364/P465, rok założenia P571 (pobierz.py),
//      dane/plwiki.json — infoboks pl.wikipedii (pobierz_plwiki.py), komplety en.wikipedii/DBpedii (pobierz_kity.py, pobierz_dbpedia.py).
// Aliasy: dane/aliasy.json (ręczne) + nazwy UEFA/oryginalne z bazy pucharów.
import "../herby-brakujace/png";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { join } from "path";
import { klubyEuropejskie } from "../../src/data/kluby-europejskie";
import { UZUPELNIENIA } from "../../src/data/kluby-europejskie/uzupelnienia";
import { EURO_WSZYSTKIE } from "../../src/data/europa-kluby";
import { HERB_PO_NAZWIE } from "../../src/data/herbyNazwy";
import { HERBY } from "../../src/data/herby";

const KAT = __dirname, GRA = join(KAT, "../..");
const czytaj = <T,>(p: string, d: T): T => (existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) as T : d);
const hex = (c?: string) => (c && /^#?[0-9a-f]{6}$/i.test(c) ? (c.startsWith("#") ? c : "#" + c).toLowerCase() : undefined);
const jasnosc = (c: string) => { const n = parseInt(c.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
const drugi = (a: string, b?: string) => b && b !== a ? b : jasnosc(a) > 0.6 ? "#14213d" : "#ffffff";

const wyn = new Map<string, [string, string, string, number]>();
const dodaj = (n: string | undefined, a?: string, b?: string, rok?: number) => {
  const k1 = hex(a); if (!n || !k1 || wyn.has(n)) return;
  wyn.set(n, [n, k1, drugi(k1, hex(b)), rok && rok > 1800 && rok < 2030 ? rok : 0]);
};
const aliasy: Record<string, string> = {};

// 1) ręczne
for (const [n, a, b, rok] of czytaj<[string, string, string, number, string?][]>(join(KAT, "dane/reczne.json"), [])) dodaj(n, a, b, rok);
// 2a) rynek zagraniczny (data/europa-kluby.ts — barwy dobrane ręcznie do strojów; przed Wikidanymi z uzupełnień, gdzie barwy
//     oficjalne bywają kolorem z herbu: Real Madryt P6364 = fiolet)
for (const e of EURO_WSZYSTKIE) dodaj(e.nazwa, e.kolor, e.kolor2, e.zalozony);
// 2b) kluby europejskie (pełny rekord: baza + uzupełnienia)
for (const k of klubyEuropejskie()) {
  const b = k.barwy ?? (k.stroje?.domowy ? [k.stroje.domowy.koszulka, k.stroje.domowy.kolor2 ?? k.stroje.domowy.spodenki] as [string, string] : undefined);
  if (k.nazwaUefa && k.nazwaUefa !== k.nazwa) aliasy[k.nazwaUefa] = k.nazwa; // „FC Zürich” → „FC Zurych” (barwy mogą przyjść z innego źródła)
  if (!b) continue;
  dodaj(k.nazwa, b[0], b[1], k.zalozony);
}
for (const u of UZUPELNIENIA as unknown as { nazwa?: string; barwy?: [string, string]; zalozony?: number; stroje?: { domowy?: { koszulka: string; kolor2?: string; spodenki: string } } }[]) {
  if (!u.nazwa || /^https?:/.test(u.nazwa)) continue;
  const b = u.barwy ?? (u.stroje?.domowy ? [u.stroje.domowy.koszulka, u.stroje.domowy.kolor2 ?? u.stroje.domowy.spodenki] : undefined);
  if (b) dodaj(u.nazwa, b[0], b[1], u.zalozony);
}
// 4) Wikidane
const wd = czytaj<Record<string, { q?: string; barwy?: string[]; rok?: number; wariant?: string }>>(join(KAT, "dane/wikidane.json"), {});
let zWd = 0;
// ten sam klub w Wikidanych (to samo Q) pod różnymi nazwami („Brøndbyernes IF” = „Brøndby IF”) — barwy i rok wspólne
const poQ = new Map<string, { barwy?: string[]; rok?: number }>();
for (const v of Object.values(wd)) if (v.q && v.barwy?.length && !poQ.has(v.q)) poQ.set(v.q, v);
for (const v of Object.values(wd)) if (v.q && !v.barwy?.length && poQ.has(v.q)) { v.barwy = poQ.get(v.q)!.barwy; v.rok ||= poQ.get(v.q)!.rok; }
// 4a) barwy oficjalne z Wikidanych (P6364), 4b) infoboks pl.wikipedii (pobierz_plwiki.py: colorbox / słowa / komplet),
// 4c) komplety z infoboksu en.wikipedii i DBpedii (pobierz_kity.py, pobierz_dbpedia.py — niższe zaufanie)
const zWdOf = (v: { zrodloBarw?: string }) => !v.zrodloBarw;
for (const [n, v] of Object.entries(wd)) if (v.barwy?.length && zWdOf(v as { zrodloBarw?: string })) { const przed = wyn.size; dodaj(n, v.barwy[0], v.barwy[1], v.rok); if (wyn.size > przed) zWd++; }
const pl = czytaj<Record<string, { barwy?: string[]; rok?: number }>>(join(KAT, "dane/plwiki.json"), {});
let zPl = 0;
for (const [n, v] of Object.entries(pl)) if (v.barwy?.length) { const przed = wyn.size; dodaj(n, v.barwy[0], v.barwy[1], v.rok || wd[n]?.rok); if (wyn.size > przed) zPl++; }
// 4b') katalog futbolowe.abceo.pl (pobierz_abceo.py) — polskie kluby spoza danych gry, barwy z opisu karty
for (const [n, v] of Object.entries(czytaj<Record<string, { barwy?: string[]; rok?: number }>>(join(KAT, "dane/abceo.json"), {}))) if (v.barwy?.length) { const przed = wyn.size; dodaj(n, v.barwy[0], v.barwy[1], v.rok); if (wyn.size > przed) zPl++; }
for (const [n, v] of Object.entries(wd)) if (v.barwy?.length) { const przed = wyn.size; dodaj(n, v.barwy[0], v.barwy[1], v.rok); if (wyn.size > przed) zWd++; }
// Kluby z danych regionu (Małopolska: ligi okręgowe i klasy PPN ładowane leniwie) z kluczem herbu — nazwa → plik herbu,
// gdy nie ma ich w data/herbyNazwy.ts (np. „Soła Oświęcim” z klasy A, „Bolesław Bukowno”).
const herbyDod: Record<string, string> = {};
for (const plik of ["malopolska.ts", "malopolskaPpn.ts"]) {
  const src = readFileSync(join(GRA, "src/data", plik), "utf8");
  for (const m of src.matchAll(/nazwa: "([^"]+)",[^}\n]*?herb: "([^"]+)"/g)) if (!HERB_PO_NAZWIE[m[1]] && HERBY[m[2]] && !herbyDod[m[1]]) herbyDod[m[1]] = m[2];
}
for (const [a, b] of Object.entries(czytaj<Record<string, string>>(join(KAT, "dane/aliasy.json"), {}))) if (!a.startsWith("_")) aliasy[a] = b;

const lista = [...wyn.values()].sort((a, b) => a[0].localeCompare(b[0], "pl"));
const js = (x: unknown) => JSON.stringify(x);
const tekst = `// WYGENEROWANE przez scripts/herby-transferow/buduj.ts — nie edytuj ręcznie (opis: scripts/herby-transferow/README.md).
// Kluby spoza świata gry (zagraniczne, historyczne, z karier) → barwy i rok założenia do emblematu gry (własny wzór, nie logo).
/** [nazwa, barwa główna, barwa dodatkowa, rok założenia (0 = nieznany)] */
export const KLUBY_SPOZA_SWIATA: [string, string, string, number][] = [
${lista.map((x) => "  " + js(x) + ",").join("\n")}
];
/** Kluby z danych regionów ładowanych leniwie (ligi okręgowe, klasy A/B) → klucz herbu w HERBY (uzupełnia data/herbyNazwy.ts). */
export const HERBY_DODATKOWE: Record<string, string> = {
${Object.entries(herbyDod).sort((a, b) => a[0].localeCompare(b[0], "pl")).map(([a, b]) => `  ${js(a)}: ${js(b)},`).join("\n")}
};
/** Alias nazwy (inna pisownia / nazwa sponsorska / skrót) → nazwa kanoniczna (w KLUBY_SPOZA_SWIATA albo w danych herbów gry). */
export const ALIASY_KLUBOW: Record<string, string> = {
${Object.entries(aliasy).sort((a, b) => a[0].localeCompare(b[0], "pl")).map(([a, b]) => `  ${js(a)}: ${js(b)},`).join("\n")}
};
`;
writeFileSync(join(GRA, "src/data/herbyZagraniczne.ts"), tekst);
console.log(`src/data/herbyZagraniczne.ts: klubów ${lista.length} (z Wikidanych ${zWd}, z pl.wikipedii/abceo ${zPl}), herbów dodatkowych ${Object.keys(herbyDod).length}, aliasów ${Object.keys(aliasy).length}, ${(tekst.length / 1024).toFixed(0)} KB`);
