// Linia włosów kobiety. Wspólna łamana (twarz3d.WEZLY, wypiek liniaWlosow4k) biegnie przez czoło płasko do 45°, a na skroni spada pionowo: u mężczyzny to naturalne zakola,
// u kobiety z upiętymi włosami robił się z niej prostokąt z wysokim czołem. WZÓR (zdjęcia piłkarek i sędzi z kucykiem i kokiem, z przodu i z boku): miękki łuk od środka czoła do skroni,
// przy końcu brwi włosy zaczynają się ok. 2 cm od niej, a brzeg schodzi przed ucho; wysokość czoła kobiet 58 ± 7 mm, mężczyzn 61 ± 10 mm (doi 10.1007/s00276-016-1771-1).
// Te same liczby w farbie skóry (twarzModelu: GLSL_LUK), w pasmach (twarz3d.liniaWlosow) i na dalszych planach (twarzModelu.liniaWlosowJS).
/** Siła łuku osoby: 0 — mężczyzna i dziecko, 0,8…1,2 — kobieta. */
export const lukLinii = (p: { plec: "M" | "K"; dziecko?: number; ziarno: number }): number => (p.plec === "K" && !p.dziecko ? 0.8 + 0.4 * ((p.ziarno * 61.7 + 0.29) % 1) : 0);
const st = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** O ile niżej [rad] zaczynają się włosy na kierunku `az` (stopnie od przodu). */
export const obnizenieLinii = (az: number, sila: number): number => (sila ? (sila * (1.5 + 7.5 * Math.exp(-(((az - 51) / 15) ** 2))) * (1 - st(68, 82, az)) * Math.PI) / 180 : 0);
/** To samo w stopniach dla shadera: `az` w stopniach, `uLukT` — siła osoby. */
export const GLSL_LUK = (az: string): string => `(uLukT * (1.5 + 7.5 * exp(-pow((${az} - 51.0) / 15.0, 2.0))) * (1.0 - smoothstep(68.0, 82.0, ${az})))`;
/** Skroń kobiety z upiętymi włosami (albo założonymi za ucho). WZÓR: od zewnętrznego kącika oka do włosów jest w poziomie 4,2 cm (2–7 cm, 334 kobiety: PMC8367035), a najbardziej wysunięty punkt skroni leży
 *  3,5 cm nad kącikiem i 2,5 cm za nim (PMC4727698). Zdjęcia piłkarek z kucykiem i kokiem, z boku: włosy schodzą przed ucho w połowie drogi między brwią a uchem, dolny róg jest zaokrąglony i kończy się tuż pod szczytem
 *  małżowiny, niżej są tylko krótkie, cienkie włoski. Jeden skos od czoła do ucha odsłaniał całą skroń i wyglądał jak zakola. Wynik: najniższa wysokość włosów [rad] na kierunku `az` [stopnie od przodu]; `sila` — lukLinii osoby. */
const DOL_K = -9, ROG_K = 12, ROG_A = 54, ROG_B = 68, osK = (sila: number) => (sila ? sila - 1 : 0);
export const skosPrzedUchem = (az: number, sila = 1): number => ((DOL_K - 9 * osK(sila) + ROG_K * (1 - st(ROG_A - 12 * osK(sila), ROG_B - 12 * osK(sila), az))) * Math.PI) / 180;
/** To samo dla shadera (wynik w radianach). */
export const GLSL_SKOS = (az: string): string => `radians(${DOL_K.toFixed(1)} - 9.0 * (uLukT - 1.0) + ${ROG_K.toFixed(1)} * (1.0 - smoothstep(${ROG_A.toFixed(1)} - 12.0 * (uLukT - 1.0), ${ROG_B.toFixed(1)} - 12.0 * (uLukT - 1.0), ${az})))`;
