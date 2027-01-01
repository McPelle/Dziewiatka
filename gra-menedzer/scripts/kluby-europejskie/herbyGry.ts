// Audyt herbów KLUBÓW OBCYCH w całej grze: czy każda droga UI (ui/herbZNazwy.ts → HerbKlubuNazwa / HerbEuro / Herb) daje
// PRAWDZIWY herb (plik z data/herbyObce.ts, klucz obcy-*), czy GENEROWANY emblemat (barwy / nazwa). Przechodzi przez:
//   • Polaków za granicą (kadry PZPN: KADROWICZE_REALNI → plKlub, kraj klubu) — ekran reprezentacji, powołania,
//   • kadry wszystkich reprezentacji zagranicznych (klub + kraj klubu),
//   • kluby pucharowe LM/LE/LK (nazwa polska i UEFA, HerbEuro) oraz kluby-gości w świecie gry (Herb klub — tabela, mecz, profil, strój),
//   • zawodników klubów europejskich (każdy zawodnik kadry → herb jego klubu), ich kariery i wypożyczenia,
//   • rynek zagraniczny (kierunki wyjazdów „Nazwa (Kraj)”), rejestr transferów, kariery realne i świata, trenerów, sparingi.
// Oraz poprawność: ta sama nazwa → różne herby w dwóch mapach, dwa różne kluby pucharowe z jednym herbem.
// Wywołanie: z tester.ts (zawsze) albo samodzielnie:  npx tsx scripts/kluby-europejskie/herbyGry.ts [--lista]
import "../herby-brakujace/png";
import "../../src/data/sciezki";
import { herbDlaNazwy, kluczHerbuKlubuObcego, zlozNazwe } from "../../src/ui/herbZNazwy";
import { HERBY } from "../../src/data/herby";
import { HERBY_OBCE, HERB_OBCE_NAZWY } from "../../src/data/herbyObce";
import { HERB_PO_NAZWIE } from "../../src/data/herbyNazwy";
import { HERBY_EURO_NAZWY } from "../../src/data/kluby-europejskie/herby";
import { klubyEuropejskie } from "../../src/data/kluby-europejskie";
import { KADRY } from "../../src/data/kluby-europejskie/kadry";
import { HISTORIA } from "../../src/data/kluby-europejskie/historia";
import { SZCZEGOLY } from "../../src/data/kluby-europejskie/szczegoly";
import { KADRY_Z } from "../../src/data/reprezentacje-zagraniczne/kadry";
import { KADROWICZE_REALNI } from "../../src/engine/generatorReprezentacji/kadrowiczeRealne";
import { plKlub } from "../../src/engine/generatorReprezentacji/pula";
import { EURO_NIZSZE, EURO_SREDNIE, EURO_TOP } from "../../src/data/europa-kluby";
import { etykietaZagr } from "../../src/engine/generatorRynku/zagranica";
import { KARIERY_REALNE } from "../../src/data/karieryRealne";
import { TRENERZY } from "../../src/data/trenerzy";
import { KLUBY_ZAGR } from "../../src/engine/generatorOkresuPrzygotowawczego/rywaleZagraniczni";
import { nowaGra } from "../../src/engine/swiat";
import { wpisyTransferow, zasiejRejestr } from "../../src/engine/rejestrTransferow";
import type { Klub, StanGry } from "../../src/engine/types";

type Ocena = "prawdziwy" | "generowany" | null; // null — klub polski / brak klubu (poza audytem)
/** Klucz herbu, który narysuje <Herb klub> (jak ui/Herb.tsx: kluczHerbu — bez react-native). */
function kluczKlubu(k: Klub): string | undefined {
  if (k.herb && (HERBY[k.herb] || HERBY_OBCE[k.herb])) return k.herb;
  const p = HERB_PO_NAZWIE[k.nazwa]; if (p && HERBY[p]) return p;
  return kluczHerbuKlubuObcego(k);
}
const obcyKlub = (k: Klub) => { const x = k as Klub & { uefaKlucz?: string; goscUefa?: number; krajUefa?: string }; return !!(x.uefaKlucz || x.goscUefa != null || x.krajUefa); };

export interface WynikAudytu { grupy: Map<string, { kluby: Map<string, Ocena>; wiersze: number; prawdziwe: number }>; bledy: string[]; uwagi: string[] }

export function audytHerbow(): WynikAudytu {
  const cl = console.log, cw = console.warn, ci = console.info; console.log = console.warn = console.info = () => {};
  const s = nowaGra("Audyt herbów obcych"); zasiejRejestr(s);
  console.log = cl; console.warn = cw; console.info = ci;
  // kluby-goście pucharów w świecie gry — tak jak generatorPucharowEuropejskich/gra.ts: klubGoscia (herb z danych klubu)
  const goscie: Klub[] = [];
  for (const kl of klubyEuropejskie()) {
    const id = `audyt-${kl.id}`;
    const k = { id, nazwa: kl.nazwa, poziom: 1, zawodnicy: [], pozaPiramida: true, ...(kl.herb ? { herb: kl.herb } : {}), uefaKlucz: kl.id, krajUefa: kl.kraj, goscUefa: 2026 } as unknown as Klub;
    s.kluby[id] = k; goscie.push(k);
  }
  const ss: Pick<StanGry, "kluby"> = s;
  const grupy: WynikAudytu["grupy"] = new Map();
  const bledy: string[] = [], uwagi: string[] = [];
  function ocen(nazwa: string, kraj?: string): Ocena {
    const h = herbDlaNazwy(ss, nazwa, undefined, kraj);
    if (h.typ === "bez") return null;
    if (h.typ === "klub") return obcyKlub(h.klub) ? (kluczKlubu(h.klub)?.startsWith("obcy-") ? "prawdziwy" : "generowany") : null;
    if (h.typ === "plik") return h.klucz.startsWith("obcy-") ? "prawdziwy" : null;
    if (h.typ === "barwy") return h.zagraniczny && !h.fikcyjny ? "generowany" : null;
    return "generowany"; // emblemat z nazwy
  }
  function licz(grupa: string, nazwa: string | undefined | null, kraj?: string, wymus = false) {
    if (!nazwa) return;
    let o = ocen(nazwa, kraj); if (o === null && wymus) o = "generowany"; // klub na pewno obcy (z danych zagranicznych), a resolver nie dał herbu obcego
    if (o === null) return;
    let g = grupy.get(grupa); if (!g) grupy.set(grupa, (g = { kluby: new Map(), wiersze: 0, prawdziwe: 0 }));
    g.wiersze++; if (o === "prawdziwy") g.prawdziwe++;
    g.kluby.set(kraj ? `${nazwa} [${kraj}]` : nazwa, o);
  }
  // 1. Polacy za granicą (kadry PZPN) — nazwa jak w grze (plKlub) i kraj klubu (EkranReprezentacji)
  for (const [, , , klub, kraj] of KADROWICZE_REALNI) if (klub && kraj && kraj !== "Polska") licz("1. Polacy za granicą (kadra Polski)", plKlub(klub), kraj, true);
  // 2. kadry reprezentacji zagranicznych
  for (const kat of Object.values(KADRY_Z)) for (const w of Object.values(kat)) for (const z of w ?? []) {
    const klub = z[5] as string, kk = (z[6] as string) || undefined; if (!klub || /^(unattached|free agent)$/i.test(klub)) continue;
    licz("2. kadry reprezentacji zagranicznych", klub, kk);
  }
  // 3. kluby pucharowe: HerbEuro (nazwa + kraj), nazwa UEFA; kluby-goście (Herb klub)
  for (const kl of klubyEuropejskie()) {
    licz("3a. kluby LM/LE/LK — nazwa w grze (HerbEuro)", kl.nazwa, kl.kraj, true);
    licz("3b. kluby LM/LE/LK — nazwa UEFA", kl.nazwaUefa, kl.kraj, true);
  }
  for (const k of goscie) { const kl = kluczKlubu(k); const g = grupy.get("3c. kluby-goście w świecie gry (Herb klub, strój)") ?? { kluby: new Map(), wiersze: 0, prawdziwe: 0 };
    grupy.set("3c. kluby-goście w świecie gry (Herb klub, strój)", g); g.wiersze++; const o: Ocena = kl?.startsWith("obcy-") ? "prawdziwy" : "generowany"; if (o === "prawdziwy") g.prawdziwe++; g.kluby.set(k.nazwa, o); }
  // 4. zawodnicy klubów europejskich (herb klubu przy każdym zawodniku), kariery, wypożyczenia
  const poId = new Map(klubyEuropejskie().map((k) => [k.id, k]));
  for (const [id, kd] of Object.entries(KADRY)) { const kl = poId.get(id); if (!kl) continue; for (let i = 0; i < kd.length; i++) licz("4a. zawodnicy klubów europejskich (klub)", kl.nazwa, kl.kraj, true); }
  for (const h of Object.values(HISTORIA)) for (const w of h.h) licz("4b. kariery zawodników klubów europejskich", w[0] as string);
  for (const d of Object.values(SZCZEGOLY)) for (const u of Object.values(d.uwagiKadry ?? {})) licz("4c. wypożyczeni z (kluby europejskie)", u.wypozyczonyZ);
  // 5. rynek zagraniczny (wyjazdy do prawdziwych klubów) i rejestr transferów
  for (const k of [...EURO_TOP, ...EURO_SREDNIE, ...EURO_NIZSZE]) licz("5a. rynek zagraniczny (kierunki wyjazdów)", etykietaZagr({ nazwa: k.nazwa, kraj: k.kraj, realny: true }), undefined, true);
  for (const w of wpisyTransferow(s)) { licz("5b. rejestr transferów", w.od); licz("5b. rejestr transferów", w.do); }
  // 6. kariery, trenerzy, sparingi
  for (const d of Object.values(KARIERY_REALNE)) { for (const e of d.e ?? []) { licz("6a. kariery (baza prawdziwa)", e.k); licz("6a. kariery (baza prawdziwa)", e.z); } for (const j of d.j ?? []) licz("6a. kariery (baza prawdziwa)", j[0]); }
  for (const z of Object.values(s.zawodnicy)) for (const k of z.kariera ?? []) licz("6b. kariery zawodników świata", k.klub);
  for (const t of Object.values(TRENERZY)) for (const h of t.historia ?? []) licz("6c. historia trenerów", h.klub);
  for (const z of KLUBY_ZAGR) licz("6d. sparingi z rywalami zagranicznymi", z.n);
  // poprawność: ta sama nazwa → różne herby; dwa kluby pucharowe z jednym herbem
  const ROWNE = new Set(["obcy-uefa-59340|obcy-logo-hapoel-positive", "obcy-uefa-2607480|obcy-zira-fk-logo", "obcy-uefa-64374|obcy-fc-dynamo-brest-logo", "obcy-uefa-2602858|obcy-fk-iskra-danilovgrad-logo"]); // ten sam klub, dwie prawdziwe wersje herbu (sprawdzone)
  for (const [n, k] of Object.entries(HERBY_EURO_NAZWY)) { const o = HERB_OBCE_NAZWY[n]; if (o && o !== k && !ROWNE.has(`${k}|${o}`) && !ROWNE.has(`${o}|${k}`)) bledy.push(`„${n}”: kluby europejskie → ${k}, herby obce → ${o}`); }
  const wg = new Map<string, string[]>();
  for (const kl of klubyEuropejskie()) if (kl.herb) wg.set(kl.herb, [...(wg.get(kl.herb) ?? []), `${kl.id}`]);
  for (const [h, ids] of wg) if (ids.length > 1) bledy.push(`jeden herb ${h} dla różnych klubów: ${ids.join(", ")}`);
  for (const kl of klubyEuropejskie()) { const h = herbDlaNazwy(undefined, kl.nazwa, undefined, kl.kraj); if (kl.herb && h.typ === "plik" && h.klucz !== kl.herb) uwagi.push(`${kl.id} „${kl.nazwa}”: dane klubu ${kl.herb}, po nazwie ${h.klucz}`); }
  void zlozNazwe;
  return { grupy, bledy, uwagi };
}

const proc = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : "—");
export function wypiszAudyt(w: WynikAudytu, lista = false): number {
  console.log(`\nHERBY KLUBÓW OBCYCH W GRZE — prawdziwy (oryginał) vs generowany (emblemat)`);
  console.log(`${"zbiór".padEnd(52)} ${"kluby prawdziwe".padStart(20)} ${"wiersze prawdziwe".padStart(22)}`);
  let gen = 0;
  for (const [g, z] of [...w.grupy].sort(([a], [b]) => a.localeCompare(b))) {
    const kl = [...z.kluby.values()]; const p = kl.filter((x) => x === "prawdziwy").length; gen += kl.length - p;
    console.log(`${g.padEnd(52)} ${`${p}/${kl.length} ${proc(p, kl.length)}`.padStart(20)} ${`${z.prawdziwe}/${z.wiersze} ${proc(z.prawdziwe, z.wiersze)}`.padStart(22)}`);
  }
  for (const [g, z] of w.grupy) {
    const bez = [...z.kluby].filter(([, o]) => o !== "prawdziwy").map(([n]) => n);
    if (bez.length && (lista || g.startsWith("1.") || g.startsWith("3") || g.startsWith("4a") || g.startsWith("5a"))) console.log(`  — ${g}: generowany (${bez.length}): ${bez.slice(0, lista ? 2000 : 60).join(" · ")}`);
  }
  for (const b of w.bledy) console.log(`  ✗ zły herb: ${b}`);
  for (const u of w.uwagi.slice(0, lista ? 500 : 20)) console.log(`  ⚠ ${u}`);
  return w.bledy.length;
}

if (require.main === module) { const n = wypiszAudyt(audytHerbow(), process.argv.includes("--lista")); process.exitCode = n ? 1 : 0; }
