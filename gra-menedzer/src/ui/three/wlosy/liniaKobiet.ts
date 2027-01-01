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
/** Kobieta z upiętymi włosami: brzeg włosów przed uchem to jedna skośna linia — od linii czoła na skroni (45° od przodu) do szczytu ucha (82°) [rad, rad na stopień]. Stąd też liczą go farba skóry i maska pasm. */
export const SKOS_K = 0.264, NACH_K = 0.0067;
export const skosPrzedUchem = (az: number): number => SKOS_K - NACH_K * (Math.min(az, 82) - 45);
