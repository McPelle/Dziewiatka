// Liczby prawdziwych i brakujących strojów klubów europejskich (z danych gry) → część „Kluby europejskie” w docs/LUKI_STROJOW_KADR_I_EUROPY.md.
//   npx tsx scripts/kluby-europejskie/luki.ts [--zapisz]
import { readFileSync, writeFileSync } from "fs";
import path from "path";
import { klubyEuropejskie } from "../../src/data/kluby-europejskie";

const K = klubyEuropejskie(), nazwy = (L: typeof K) => L.map((k) => `${k.kraj} ${k.nazwa}`).join(", ") || "—";
const ma = (k: (typeof K)[number], r: "domowy" | "wyjazdowy" | "trzeci") => !!k.stroje?.[r], br = (k: (typeof K)[number]) => Math.min(3, k.stroje?.bramkarz?.length ?? 0);
const bez3 = K.filter((k) => !ma(k, "trzeci")), wgKraju = new Map<string, string[]>();
for (const k of bez3) wgKraju.set(k.kraj, [...(wgKraju.get(k.kraj) ?? []), k.nazwa]);
const sez = (w: (s: string) => boolean) => K.filter((k) => k.stroje && w(k.stroje.sezon ?? "")).length;
// Sezon z opisu KAŻDEGO stroju („Domowy 2026/27”): pole `sezon` klubu jest wspólne, a po uzupełnieniu jednego stroju reszta bywa starsza.
const R3 = ["domowy", "wyjazdowy", "trzeci"] as const, biezacy = (k: (typeof K)[number], r: (typeof R3)[number]) => /2026/.test(k.stroje?.[r]?.opis ?? "") && !/2025\/2026/.test(k.stroje?.[r]?.opis ?? "");
const strojeBiezace = K.reduce((a, k) => a + R3.filter((r) => biezacy(k, r)).length, 0), pelne = K.filter((k) => R3.every((r) => biezacy(k, r))), niepelne = K.filter((k) => !pelne.includes(k) && R3.some((r) => biezacy(k, r)));
const suma = K.reduce((a, k) => a + br(k), 0), pole = K.reduce((a, k) => a + +ma(k, "domowy") + +ma(k, "wyjazdowy") + +ma(k, "trzeci"), 0);
const czesc = `## Kluby europejskie (${K.length})
- Komplety z pola ze źródła: ${pole} z ${K.length * 3}; brakuje ${K.length * 3 - pole}.
- Komplety bramkarskie ze źródła: ${suma} z ${K.length * 3}; brakuje ${K.length * 3 - suma} (3 komplety ma ${K.filter((k) => br(k) === 3).length} klubów, 2 — ${K.filter((k) => br(k) === 2).length}, 1 — ${K.filter((k) => br(k) === 1).length}).
- Pełne 3 + 3 ze źródła: ${nazwy(K.filter((k) => ma(k, "domowy") && ma(k, "wyjazdowy") && ma(k, "trzeci") && br(k) === 3))}.
- Sezon kompletu: 2026/27 albo 2026 — ${sez((s) => s.startsWith("2026"))} klubów; starszy — ${sez((s) => !!s && !s.startsWith("2026"))}; nieopisany w źródle — ${sez((s) => !s)} (do potwierdzenia).
- Liczone po strojach: z bieżącego sezonu ${strojeBiezace} z ${pole} strojów z pola; wszystkie trzy bieżące ma ${pelne.length} klubów, tylko część — ${niepelne.length} (do odświeżenia: ${nazwy(niepelne)}).
- Bez żadnego kompletu: ${nazwy(K.filter((k) => !ma(k, "domowy") && !ma(k, "wyjazdowy") && !ma(k, "trzeci")))}.
- Bez domowego: ${nazwy(K.filter((k) => k.stroje && !ma(k, "domowy")))}.
- Bez wyjazdowego: ${nazwy(K.filter((k) => k.stroje && !ma(k, "wyjazdowy")))}.
- Bez trzeciego (${bez3.length}):
${[...wgKraju].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, L]) => `  - ${k}: ${L.join(", ")}`).join("\n")}
`;
const P = path.resolve(__dirname, "../../docs/LUKI_STROJOW_KADR_I_EUROPY.md"), START = "## Kluby europejskie", KON = "## Sprawdzone ręcznie";
if (process.argv.includes("--zapisz")) {
  const t = readFileSync(P, "utf8"), i = t.indexOf(START), j = t.indexOf(KON);
  writeFileSync(P, t.slice(0, i) + czesc + (j > i ? "\n" + t.slice(j) : ""));
}
console.log(czesc);
