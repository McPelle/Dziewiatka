import { readFileSync } from "fs"; import { join } from "path";
// OD58a: kiedy zgoda, kosa albo flaga jest potwierdzona — wspólna reguła dla licz.ts i pewne.ts.
// Potwierdzone = dwa zgodne, niezależne serwisy albo wpis oznaczony `oficjalna: true` (strona klubu lub grupy). Dwie karty jednego serwisu to jedno źródło; pojedynczy artykuł też.
export interface Dowod { url?: string; zrodlo?: string; oficjalna?: boolean }
export const serwis = (x = ""): string => { try { const h = new URL(x).hostname.replace(/^www\./, ""); return /wikipedia\.(org|com)$/.test(h) ? "wikipedia" : h; /* wszystkie języki Wikipedii to jeden serwis */ } catch { return ""; } };
export const potwierdzone = (l: readonly Dowod[]): boolean => l.some((x) => x.oficjalna && serwis(x.url ?? x.zrodlo)) || new Set(l.map((x) => serwis(x.url ?? x.zrodlo)).filter(Boolean)).size >= 2;
/** Drugie źródła zebrane ręcznie (drugie_zrodla.json; zrodla.json jest generowany). Para „A | B” w dowolnej kolejności; liczy się tylko zgodność typu: przyjaźń (zgoda albo układ) lub kosa. */
export interface DrugieZrodlo { para: string; typ: "przyjazn" | "kosa"; url: string; odczyt: string; oficjalna?: boolean }
export const DRUGIE: DrugieZrodlo[] = JSON.parse(readFileSync(join(__dirname, "drugie_zrodla.json"), "utf8")).pary;
export const drugieZrodla = (a: string, b: string, kosa: boolean): DrugieZrodlo[] => DRUGIE.filter((d) => (d.para === `${a} | ${b}` || d.para === `${b} | ${a}`) && (d.typ === "kosa") === kosa);
