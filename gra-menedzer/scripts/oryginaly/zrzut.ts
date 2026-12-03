// Zrzut danych gry dla kontroli oryginalności (npx tsx scripts/oryginaly/zrzut.ts <plik.json>) — tylko odczyt.
// Każda drużyna od IV ligi w dół (16 województw, także rezerwy): liga (wewnętrzna i oficjalna), herb tak jak go
// rozwiązuje ui/Herb.tsx (kluczHerbu: rezerwy → herb 1. drużyny, pole `herb`, mapa po nazwie), przydomek, skrót,
// a także klucze słowników nazw klubów (do wykrywania rozbieżnych pisowni tego samego klubu w różnych plikach).
import { existsSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { SCIEZKI } from "../../src/data/sciezki";
import { wojSciezki } from "../../src/engine/regiony";
import { HERB_PO_NAZWIE } from "../../src/data/herbyNazwy";
import { NAZWY_OFICJALNE } from "../../src/data/nazwyLigOficjalne";
import { PRZYDOMKI } from "../../src/data/przydomki";
import { BARWY_KLUBOW } from "../../src/data/barwy";
import { ZALOZENIE_KLUBOW } from "../../src/data/zalozenie";
import { POJEMNOSC_KLUBOW } from "../../src/data/pojemnosci";
import { STROJE_KLUBOW } from "../../src/data/stroje";

const KORZEN = join(__dirname, "../..");
const czytaj = (p: string) => readFileSync(join(KORZEN, p), "utf8");
const PLIK_HERBU: Record<string, string> = {};
for (const f of ["src/data/herby.ts", "src/data/herbyGen.ts", "src/data/herbyOryginaly.ts"])
  for (const m of czytaj(f).matchAll(/"([^"]+)":\s*require\("([^"]+)"\)/g)) PLIK_HERBU[m[1]] = join(KORZEN, "src/data", m[2]);
const jest = (k?: string) => !!k && !!PLIK_HERBU[k] && existsSync(PLIK_HERBU[k]);
const REZERWA = /\s+(II|III|IV|2|3)(?=\s|\/|$)/;
const pierwsza = (n: string) => REZERWA.test(n) ? n.replace("II/KS", "KS").replace(REZERWA, "").replace(/\s+/g, " ").trim() : null;
function klucz(nazwa: string, herb?: string): { klucz?: string; jak: string } {
  const p = pierwsza(nazwa);
  if (p && jest(HERB_PO_NAZWIE[p])) return { klucz: HERB_PO_NAZWIE[p], jak: "rezerwa→" + p };
  if (jest(herb)) return { klucz: herb, jak: "pole herb" };
  if (jest(HERB_PO_NAZWIE[nazwa])) return { klucz: HERB_PO_NAZWIE[nazwa], jak: "mapa po nazwie" };
  return { jak: "generowany (HerbGen)" };
}
// Źródła herbów zapisane w komentarzach (konwencja gry: `"Nazwa": "klucz", // URL` w herbyNazwy.ts).
const ZRODLO_HERBU: Record<string, string> = {};
for (const f of ["src/data/herbyNazwy.ts", "src/data/herbyOryginalyNazwy.ts"]) for (const m of czytaj(f).matchAll(/"([^"]+)":\s*"([^"]+)",\s*\/\/\s*(\S.*)$/gm)) ZRODLO_HERBU[m[2]] = m[3].trim();

const kluby: object[] = [];
const ligi: object[] = [];
const widziane = new Set<string>();
for (const sc of SCIEZKI) {
  const woj = wojSciezki(sc.nazwa);
  if (!woj) continue;
  sc.ligi.forEach((l, i) => {
    if (i < 4 || widziane.has(l.nazwa)) return;
    widziane.add(l.nazwa);
    ligi.push({ woj, poziom: i + 1, nazwa: l.nazwa, oficjalna: NAZWY_OFICJALNE[l.nazwa] ?? null, sciezka: sc.nazwa, liczba: (l.kluby ?? []).length });
    for (const k of l.kluby ?? []) {
      const h = klucz(k.nazwa, k.herb);
      kluby.push({ woj, poziom: i + 1, liga: l.nazwa, nazwa: k.nazwa, skrot: k.skrot, miasto: k.miasto, herbPole: k.herb ?? null,
        herb: h.klucz ?? null, herbJak: h.jak, plik: h.klucz ? PLIK_HERBU[h.klucz] : null, zrodloHerbu: h.klucz ? ZRODLO_HERBU[h.klucz] ?? null : null,
        przydomek: PRZYDOMKI[k.nazwa] ?? PRZYDOMKI[pierwsza(k.nazwa) ?? ""] ?? null, pierwsza: pierwsza(k.nazwa) });
    }
  });
}
writeFileSync(process.argv[2], JSON.stringify({
  kluby, ligi, plikHerbu: PLIK_HERBU, herbPoNazwie: HERB_PO_NAZWIE,
  slowniki: { herbyNazwy: Object.keys(HERB_PO_NAZWIE), przydomki: Object.keys(PRZYDOMKI), barwy: Object.keys(BARWY_KLUBOW), zalozenie: Object.keys(ZALOZENIE_KLUBOW), pojemnosci: Object.keys(POJEMNOSC_KLUBOW), stroje: Object.keys(STROJE_KLUBOW) },
}, null, 0));
console.log(`zrzut: ${kluby.length} drużyn, ${ligi.length} lig`);
