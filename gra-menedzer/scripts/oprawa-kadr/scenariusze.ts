// Scenariusze meczów kadr dla testera i generatora plansz oprawy TV turniejów reprezentacji (scripts/oprawa-kadr). Mecze budowane tą
// samą drogą co „Obejrzyj” w świecie reprezentacji (ui/reprezentacje/swiat3d — prawdziwe kadry, selekcjonerzy, stroje, flagi) przez
// wspólny przygotowywacz scenariuszy oprawy TV (scripts/oprawa-tv/scenariusze.ts). Jeden scenariusz na każdą rodzinę skórki.
import { przygotujScen, dograj, type EdycjaScen, type MeczScen, type Scen } from "../oprawa-tv/scenariusze";

const E = (id: string, def: string, skrot: string, konf: string, rok: number, nazwa: string, gosp?: string[], kat = "A"): EdycjaScen => ({ id, def, skrot, konf, kat, rok, nazwa, gosp });
const K = (id: string, tytul: string, e: EdycjaScen, f: string, a: string, b: string): Scen => ({ id, tytul, kadra: { e, f, a, b } });

/** Scenariusze kadr (id → rodzina skórki sprawdzana przez tester). */
export const SCEN_KADR: (Scen & { rodzina: string })[] = [
  { ...K("ms26", "MŚ 2026 — mecz otwarcia", E("ms2026", "turniej", "MŚ 2026", "FIFA", 2026, "Mistrzostwa Świata 2026", ["USA", "MEX", "CAN"]), "Grupa A — 1. kolejka", "MEX", "RSA"), rodzina: "ms26" },
  { ...K("ms26_ko", "MŚ 2026 — 1/8 finału", E("ms2026", "turniej", "MŚ 2026", "FIFA", 2026, "Mistrzostwa Świata 2026", ["USA", "MEX", "CAN"]), "1/8 finału", "FRA", "SEN"), rodzina: "ms26" },
  { ...K("ms2030", "MŚ 2030 — faza grupowa", E("ms2030", "turniej", "MŚ 2030", "FIFA", 2030, "Mistrzostwa Świata 2030", ["ESP", "POR", "MAR"]), "Grupa C — 2. kolejka", "POL", "URU"), rodzina: "ms" },
  { ...K("baraz", "Baraż interkontynentalny MŚ", E("ic2030", "ic", "baraż interkont.", "FIFA", 2030, "Baraże interkontynentalne MŚ 2030"), "Finał baraży", "IRQ", "JAM"), rodzina: "baraz" },
  { ...K("elms_uefa", "el. MŚ 2030 — Europa", E("elms2030-uefa", "elim", "el. MŚ 2030", "UEFA", 2030, "Eliminacje MŚ 2030"), "Grupa D — 3. kolejka", "POL", "SWE"), rodzina: "elmsUefa" },
  { ...K("elms_conmebol", "el. MŚ 2030 — CONMEBOL", E("elms2030-conmebol", "elim", "el. MŚ 2030", "CONMEBOL", 2030, "Eliminacje MŚ 2030 (CONMEBOL)"), "6. kolejka", "BRA", "URU"), rodzina: "elmsKonf" },
  { ...K("euro28", "EURO 2028 — faza grupowa", E("euro2028", "turniej", "EURO 2028", "UEFA", 2028, "EURO 2028", ["ENG", "SCO", "WAL", "IRL", "NIR"]), "Grupa B — 2. kolejka", "POL", "ESP"), rodzina: "euro" },
  { ...K("eleuro", "el. EURO 2028", E("eleuro2028", "eleuro", "el. EURO 2028", "UEFA", 2028, "Eliminacje EURO 2028"), "Grupa E — 4. kolejka", "POL", "NED"), rodzina: "eleuro" },
  { ...K("ln", "Liga Narodów UEFA — liga A", E("ln2027", "ln", "Liga Narodów", "UEFA", 2027, "Liga Narodów UEFA 2026/27"), "Liga A, grupa 1 — 5. kolejka", "POL", "POR"), rodzina: "ln" },
  { ...K("lnf", "Liga Narodów UEFA — półfinał", E("ln2027", "ln", "Liga Narodów", "UEFA", 2027, "Liga Narodów UEFA 2026/27"), "Półfinał", "ESP", "FRA"), rodzina: "lnf" },
  { ...K("pna25", "PNA 2025 (Maroko) — mecz otwarcia", E("pna2025", "turniej", "PNA", "CAF", 2025, "Puchar Narodów Afryki 2025", ["MAR"]), "Grupa A — 1. kolejka", "MAR", "COM"), rodzina: "pna" },
  { ...K("pna27", "PNA 2027 — ćwierćfinał", E("pna2027", "turniej", "PNA", "CAF", 2027, "Puchar Narodów Afryki 2027", ["KEN", "UGA", "TAN"]), "Ćwierćfinał", "SEN", "CIV"), rodzina: "pna" },
  { ...K("elpna", "el. PNA 2027", E("elpna2027", "elim", "el. PNA 2027", "CAF", 2027, "Eliminacje PNA 2027"), "Grupa C — 5. kolejka", "NGA", "RWA"), rodzina: "elpna" },
  { ...K("elpa", "el. Pucharu Azji 2027", E("elpa2027", "elim", "el. Pucharu Azji", "AFC", 2027, "Eliminacje Pucharu Azji 2027"), "Grupa C — 4. kolejka", "IND", "SGP"), rodzina: "elpa" },
  { ...K("elgold", "el. Złotego Pucharu 2027", E("elgc2027", "elim-zp", "el. Złotego Pucharu", "CONCACAF", 2027, "Eliminacje Złotego Pucharu 2027"), "1. runda — rewanż", "TRI", "GUA"), rodzina: "elgold" },
  { ...K("copa", "Copa América 2028", E("copa2028", "turniej", "Copa América", "CONMEBOL", 2028, "Copa América 2028", ["USA"]), "Grupa A — 3. kolejka", "ARG", "BRA"), rodzina: "copa" },
  { ...K("pa", "Puchar Azji 2027", E("pa2027", "turniej", "Puchar Azji", "AFC", 2027, "Puchar Azji 2027", ["KSA"]), "Grupa B — 2. kolejka", "JPN", "KOR"), rodzina: "pa" },
  { ...K("gold", "Złoty Puchar 2027 — finał", E("gc2027", "goldcup", "Złoty Puchar", "CONCACAF", 2027, "Złoty Puchar CONCACAF 2027", ["USA"]), "Finał", "USA", "MEX"), rodzina: "gold" },
  { ...K("cnl", "Liga Narodów CONCACAF — liga A", E("cnl2027", "cnl", "LN CONCACAF", "CONCACAF", 2027, "Liga Narodów CONCACAF 2026/27"), "Liga A — ćwierćfinał", "CAN", "JAM"), rodzina: "cnl" },
  { ...K("ofc", "Puchar Narodów OFC 2028", E("ofc2028", "ofc", "Puchar OFC", "OFC", 2028, "Puchar Narodów OFC 2028"), "Grupa A — 1. kolejka", "NZL", "FIJ"), rodzina: "ofc" },
  { ...K("tow_pl", "Towarzyski w Polsce", E("tow2026", "tow", "", "UEFA", 2026, "Mecze towarzyskie"), "towarzyski", "POL", "JPN"), rodzina: "towPolska" },
  { ...K("tow_uefa", "Towarzyski w Europie", E("tow2026", "tow", "", "UEFA", 2026, "Mecze towarzyskie"), "towarzyski", "GER", "ITA"), rodzina: "towUefa" },
  { ...K("tow_swiat", "Towarzyski poza Europą", E("tow2026", "tow", "", "CONMEBOL", 2026, "Mecze towarzyskie"), "towarzyski", "BRA", "NGA"), rodzina: "tow" },
  { ...K("u21", "ME U-21", E("meu21-2027", "turniej", "ME U-21", "UEFA", 2027, "Mistrzostwa Europy U-21 2027", undefined, "U21"), "Grupa A — 1. kolejka", "POL", "ITA"), rodzina: "u21" },
  { ...K("u19", "ME U-19", E("meu19-2027", "turniej", "ME U-19", "UEFA", 2027, "Mistrzostwa Europy U-19 2027", undefined, "U19"), "Grupa B — 2. kolejka", "ESP", "POL"), rodzina: "mlodziezUefa" },
  { ...K("msu20", "MŚ U-20", E("msu20-2027", "turniej", "MŚ U-20", "FIFA", 2027, "Mistrzostwa Świata U-20 2027", undefined, "U20"), "Ćwierćfinał", "ARG", "MAR"), rodzina: "mlodziezFifa" },
  { ...K("io", "Turniej olimpijski 2028", E("io2028", "turniej", "IO 2028", "FIFA", 2028, "Igrzyska Olimpijskie 2028 — turniej piłkarski", ["USA"], "U21"), "Grupa C — 1. kolejka", "ESP", "FRA"), rodzina: "olimp" },
  { ...K("cosafa", "COSAFA Cup", E("cosafa2027", "turniej", "COSAFA", "CAF", 2027, "COSAFA Cup 2027"), "Półfinał", "RSA", "ZAM"), rodzina: "regionalny" },
  { ...K("finalissima", "Finalissima 2029", E("finalissima2029", "finalissima", "Finalissima", "CONMEBOL", 2029, "Finalissima 2029"), "Finał", "ARG", "ESP"), rodzina: "finalissima" },
];

export async function przygotujKadry(id: string): Promise<MeczScen> {
  const sc = SCEN_KADR.find((x) => x.id === id); if (!sc) throw new Error(`brak scenariusza ${id}`);
  return przygotujScen(sc);
}
export { dograj };
