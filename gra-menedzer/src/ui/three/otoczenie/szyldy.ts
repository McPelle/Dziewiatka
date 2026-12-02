// Szyldy sklepów i punktów usługowych — WYMYŚLONE (żadnych prawdziwych sieci handlowych), kompozycyjnie z ziarna:
// rodzaj sklepu × forma nazwy (imię właścicielki, „Pod Lipą”, zbitka imion w stylu „HAL-MAR”…) × kolory tablicy.
import { hp, wybierz, wazony } from "./los";

export type RodzajSklepu = "spozywczy" | "delikatesy" | "piekarnia" | "miesny" | "apteka" | "kwiaciarnia" | "fryzjer" | "bar" | "budowlany" | "rolniczy" | "warzywa" | "monopolowy" | "przemyslowy" | "hurtownia";
export interface Szyld { tekst: string; pod?: string; tlo: string; kolor: string; rodzaj: RodzajSklepu }

const U_KOGO = ["Basi", "Krysi", "Hani", "Gosi", "Ani", "Eli", "Zosi", "Jadzi", "Danki", "Tereski", "Bożenki", "Marysi", "Ewy", "Iwonki", "Zbyszka", "Mietka", "Rysia", "Heńka", "Staszka", "Józka", "Wieśka", "Bogdana", "Jurka", "Tadka"];
const POD = ["Pod Lipą", "Pod Kasztanem", "Na Rogu", "Przy Kościele", "Pod Topolami", "Przy Szkole", "Na Górce", "Za Mostem", "Przy Rynku", "Pod Dębem", "Na Zakręcie", "Przy Stadionie"];
const NAZWY = ["Jagódka", "Kasztanek", "Wrzos", "Bratek", "Malwa", "Słonecznik", "Kłosek", "Bocian", "Jaskółka", "Wiewiórka", "Sasanka", "Rumianek", "Jarzębina", "Koniczynka", "Stokłosa", "Pszczółka", "Złoty Kłos", "Kolorowy", "Tęcza", "Gosposia", "Swojski", "Smakosz", "Przysmak", "Wygoda", "Pod Ręką"];
const IMIONA_Z = ["HAL", "KRYS", "EL", "BOŻ", "MAR", "EW", "AN", "JAD", "DOR", "BAR", "GRAŻ", "TER"];
const IMIONA_M = ["MAR", "TOM", "JAN", "ROM", "STAN", "WIT", "BOG", "LECH", "POL", "PAW", "KAZ", "ZEN"];

function nazwaWlasna(h: number, h2: number): string {
  const f = Math.floor(h * 5);
  if (f === 0) return `„u ${wybierz(U_KOGO, h2)}”`;
  if (f === 1) return `„${wybierz(POD, h2)}”`;
  if (f === 2) { const a = wybierz(IMIONA_Z, h2), b = wybierz(IMIONA_M, (h2 * 7.31) % 1); return `„${a}-${b === a ? "POL" : b}”`; }
  if (f === 3) return `„${wybierz(NAZWY, h2)}”`;
  return h2 < 0.5 ? `„${wybierz(NAZWY, (h2 * 3.7) % 1)}”` : `„u ${wybierz(U_KOGO, (h2 * 5.3) % 1)}”`;
}
const ZDROWIE = ["Pod Lipą", "Rodzinna", "Centralna", "Na Rogu", "Przy Rynku", "Zdrowie", "Pod Kasztanem", "Przy Szkole"];
function nazwaFirmy(h: number, h2: number): string { // budowlany, rolniczy, hurtownia: zbitka imion albo „u X”
  if (h < 0.7) { const a = wybierz(IMIONA_Z, h2), b = wybierz(IMIONA_M, (h2 * 7.31) % 1); return `„${a}-${b}”`; }
  return `„u ${wybierz(U_KOGO.slice(14), h2)}”`;
}
const TABLICE: [string, string][] = [["#1f6b35", "#ffffff"], ["#c8202a", "#ffffff"], ["#f2c230", "#1a1a1a"], ["#ffffff", "#c8202a"], ["#1d4f94", "#ffffff"], ["#ffffff", "#1f6b35"], ["#2a2a2a", "#f2c230"], ["#e8641e", "#ffffff"]];

/** Szyld z ziarna; `rodzaj` wymusza typ (domyślnie: najczęściej spożywczy). `wies` — więcej sklepów „ogólnych” i rolniczych. */
export function szyld(ziarno: number, opcje: { rodzaj?: RodzajSklepu; wies?: boolean; rok?: number } = {}): Szyld {
  const h = (k: number) => hp(ziarno, k, 9137);
  const rodzaj: RodzajSklepu = opcje.rodzaj ?? wazony<RodzajSklepu>(opcje.wies
    ? [["spozywczy", 6], ["delikatesy", 2], ["przemyslowy", 1.2], ["rolniczy", 1], ["budowlany", 0.6], ["bar", 0.6], ["monopolowy", 0.5], ["fryzjer", 0.4]]
    : [["spozywczy", 4], ["delikatesy", 3], ["piekarnia", 1.2], ["miesny", 1], ["apteka", 1], ["kwiaciarnia", 0.7], ["fryzjer", 0.9], ["bar", 1], ["warzywa", 0.8], ["monopolowy", 0.8], ["budowlany", 0.4]], h(1));
  const [tlo, kolor] = rodzaj === "apteka" ? ["#ffffff", "#1f7a3a"] as [string, string] : wybierz(TABLICE, h(2));
  const wl = rodzaj === "budowlany" || rodzaj === "rolniczy" || rodzaj === "hurtownia" ? nazwaFirmy(h(3), h(4)) : rodzaj === "apteka" ? `„${wybierz(ZDROWIE, h(4))}”` : nazwaWlasna(h(3), h(4));
  let tekst: string, pod: string | undefined;
  switch (rodzaj) {
    case "spozywczy": tekst = wazony([["SKLEP SPOŻYWCZY", 3], ["SPOŻYWCZY", 2], ["ARTYKUŁY SPOŻYWCZE", 1], ["MINI MARKET", 1.5], ["SKLEP", 1]] as const, h(5)); pod = wl; break;
    case "delikatesy": tekst = "DELIKATESY"; pod = wl; break;
    case "przemyslowy": tekst = h(5) < 0.5 ? "SKLEP SPOŻYWCZO-PRZEMYSŁOWY" : "SKLEP WIELOBRANŻOWY"; pod = wl; break;
    case "piekarnia": tekst = h(5) < 0.5 ? "PIEKARNIA" : "PIEKARNIA – CUKIERNIA"; pod = h(6) < 0.5 ? "pieczywo codziennie świeże" : wl; break;
    case "miesny": tekst = "MIĘSO – WĘDLINY"; pod = h(6) < 0.5 ? "wyroby własne" : wl; break;
    case "apteka": tekst = "APTEKA"; pod = wl; break;
    case "kwiaciarnia": tekst = "KWIACIARNIA"; pod = wl; break;
    case "fryzjer": tekst = h(5) < 0.5 ? "FRYZJER DAMSKO-MĘSKI" : "ZAKŁAD FRYZJERSKI"; pod = wl; break;
    case "bar": tekst = wazony([["BAR", 2], ["PIZZERIA", 1], ["KEBAB", 1], ["OBIADY DOMOWE", 1]] as const, h(5)); pod = wl; break;
    case "warzywa": tekst = "WARZYWA – OWOCE"; pod = wl; break;
    case "monopolowy": tekst = h(5) < 0.5 ? "SKLEP MONOPOLOWY" : "ALKOHOLE"; pod = "czynne całą dobę"; break;
    case "budowlany": tekst = "MATERIAŁY BUDOWLANE"; pod = wl; break;
    case "rolniczy": tekst = h(5) < 0.5 ? "PASZE – NAWOZY" : "ARTYKUŁY ROLNICZE"; pod = wl; break;
    case "hurtownia": tekst = h(5) < 0.5 ? "HURTOWNIA" : "MARKET BUDOWLANY"; pod = wl; break;
  }
  return { tekst, pod, tlo, kolor, rodzaj };
}

/** Tablica remizy: „OCHOTNICZA STRAŻ POŻARNA” + rok założenia. */
export function szyldRemizy(ziarno: number): Szyld {
  const rok = 1880 + Math.floor(hp(ziarno, 3, 41) * 75);
  return { tekst: "OCHOTNICZA STRAŻ POŻARNA", pod: `założona w ${rok} r.`, tlo: "#ffffff", kolor: "#b0202a", rodzaj: "przemyslowy" };
}
