// P7 (Przepisy 5.3 i 12 — sankcje wobec osób funkcyjnych, od 2019/20 kartki): żółta / czerwona dla trenera lub asystenta
// w strefie technicznej. Jedno źródło zdarzeń (generatorUbioru/lawka: zdarzenieStrefy — hasz meczu i minuty, emocje meczu)
// i powodów dla meczu na żywo (realizmMeczu/lawkaLive) i symulowanego (mecz.ts). Wykluczony opuszcza strefę techniczną
// i nie może kontaktować się z ławką (w meczu na żywo: okrzyki niedostępne — realizmMeczu.trenerPozaLawka).
// Dyscyplina po meczu (pauza, kara finansowa) — generatorDyscypliny (jak dotąd).
import { zdarzenieStrefy } from "../generatorUbioru";
import { h32 } from "../generatorUbioru/wspolne";

export const POWODY_SZTABU = {
  czerwona: ["wbiegnięcie na boisko w trakcie gry", "dalsze protesty po żółtej kartce", "niesportowe zachowanie wobec sędziego asystenta"],
  zolta: ["wyjście ze strefy technicznej", "protesty po decyzji sędziego", "ironiczne oklaski", "kopnięcie butelki z wodą"],
  upomnienie: ["instruowanie przez dwie osoby naraz", "zbyt głośne komentowanie decyzji"],
} as const;
export const krotkiKartkiSztabu = (typ: "zolta" | "czerwona", kto: "trener" | "asystent", klubD: string, powod: string) =>
  `${typ === "zolta" ? "żółta" : "czerwona"} kartka dla ${kto === "trener" ? "trenera" : "asystenta trenera"} ${klubD} — ${powod}${typ === "czerwona" ? " (odesłany na trybuny, bez kontaktu z ławką)" : ""}`;

export interface KartkaSztabu { min: number; j: 0 | 1; typ: "zolta" | "czerwona"; kto: "trener" | "asystent"; powod: string }
/** Mecz symulowany: kartki sztabu z tego samego generatora strefy co mecz na żywo. `emocje(j, min)` — stan meczu (wynik, czerwone, końcówka). */
export function kartkiSztabuSym(klucz: string, kluby: [string, string], emocje: (j: 0 | 1, min: number) => number): KartkaSztabu[] {
  const out: KartkaSztabu[] = [];
  for (let min = 1; min <= 90 && out.length < 4; min++) for (const j of [0, 1] as const) {
    const pol = min <= 45 ? 1 : 2, zd = zdarzenieStrefy(klucz, kluby[j], pol * 1000 + min, emocje(j, min));
    if (!zd || zd.typ === "upomnienie") continue;
    if (out.some((k) => k.j === j && k.kto === zd.kto && k.typ === "czerwona")) continue;
    const druga = zd.typ === "zolta" && out.some((k) => k.j === j && k.kto === zd.kto && k.typ === "zolta");
    const typ = druga ? "czerwona" : zd.typ, lista = POWODY_SZTABU[typ];
    out.push({ min, j, typ, kto: zd.kto === "trener" ? "trener" : "asystent", powod: lista[h32(`${klucz}|pow|${j}|${min}`) % lista.length] });
  }
  return out;
}
