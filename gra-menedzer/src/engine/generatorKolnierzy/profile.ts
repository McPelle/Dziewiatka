// Profile krojów producentów (katalogi teamwear i linie meczowe) — w grze producenci są fikcyjni (sezon.PRODUCENCI),
// tu tylko „szkoły kroju” wzorowane na typowych katalogach (kolejność = częstość krojów w katalogach teamwear 2024–2026:
// strony producentów i katalogi PDF dla klubów; Wikipedia „Football kit” — szablony kroju). Nazwy realne tylko w komentarzach.
import type { TypKroju } from "./typy";

export interface ProfilKroju {
  /** wagi krojów (pozostałe = 0) */ kroje: Partial<Record<TypKroju, number>>;
  /** szansa pasów w ściągaczu (teamwear: kontrastowe paski na ściągaczu) */ pasy: number;
  /** szansa gładkiej dzianiny ściągacza */ gladki: number;
  /** szansa lamówki */ lam: number;
}

export const PROFILE: Record<string, ProfilKroju> = {
  // niemiecka szkoła z trzema paskami (adidas: Tiro/Entrada/Squadra — okrągły z kontrastem, serek, kołnierz z zakładką w liniach meczowych)
  A: { kroje: { okragly: 30, V: 22, zakladka: 12, polo: 8, podwojny: 10, henley: 6, mandaryn: 6, wyciecie: 6 }, pasy: 0.35, gladki: 0.3, lam: 0.2 },
  // amerykańska (Nike: crew z gładką taśmą, serek z zakładką, linie Academy/Park — okrągły z kontrastowym ściągaczem)
  N: { kroje: { okragly: 34, V: 26, zakladka: 18, podwojny: 8, henley: 6, wyciecie: 8 }, pasy: 0.2, gladki: 0.55, lam: 0.15 },
  // Puma (teamGOAL/teamFINAL: okrągły, guzik na okrągłym kołnierzyku, serek)
  P: { kroje: { okragly: 30, henley: 16, V: 24, polo: 10, wyciecie: 12, kopertowy: 8 }, pasy: 0.3, gladki: 0.35, lam: 0.25 },
  // włoska szkoła (Macron: polo półotwarte, serek z wstawką, stójka, retro sznurowanie w edycjach)
  M: { kroje: { polo: 22, V: 18, okragly: 18, zakladka: 8, stojka: 10, henley: 10, szpicWstawka: 8, sznurowany: 3, mandaryn: 3 }, pasy: 0.45, gladki: 0.25, lam: 0.3 },
  // hiszpańska (Joma: serek z trójkątną wstawką, okrągły z podwójnym ściągaczem, polo)
  J: { kroje: { okragly: 26, V: 26, polo: 16, szpicWstawka: 14, podwojny: 12, wyciecie: 6 }, pasy: 0.5, gladki: 0.2, lam: 0.25 },
  // Erreà (serek, mandaryn, kopertowy)
  E: { kroje: { V: 28, okragly: 22, polo: 14, mandaryn: 12, szpicWstawka: 10, kopertowy: 14 }, pasy: 0.4, gladki: 0.3, lam: 0.3 },
  // Kappa (okrągły, wycięcie, kopertowy, serek)
  K: { kroje: { okragly: 30, V: 26, wyciecie: 16, polo: 10, kopertowy: 18 }, pasy: 0.35, gladki: 0.4, lam: 0.2 },
  // duńska (Hummel: serek, zakładka, polo, szewrony — paski na ściągaczu)
  H: { kroje: { V: 32, okragly: 22, zakladka: 16, henley: 10, polo: 14, podwojny: 6 }, pasy: 0.5, gladki: 0.2, lam: 0.2 },
  // Givova (tanie teamwear: okrągły, serek, polo, serek ze wstawką)
  G: { kroje: { okragly: 34, V: 34, polo: 16, szpicWstawka: 16 }, pasy: 0.55, gladki: 0.15, lam: 0.3 },
  // Zina / 4F (polskie teamwear: okrągły, serek, polo, stójka, podwójny ściągacz)
  Z: { kroje: { okragly: 32, V: 30, polo: 16, stojka: 10, podwojny: 12 }, pasy: 0.5, gladki: 0.2, lam: 0.25 },
  F: { kroje: { okragly: 30, V: 26, polo: 14, stojka: 10, podwojny: 12, zakladka: 8 }, pasy: 0.4, gladki: 0.3, lam: 0.2 },
  // Capelli / Reebok i mniejsi (okrągły, serek, polo)
  C: { kroje: { okragly: 36, V: 30, polo: 24, henley: 10 }, pasy: 0.35, gladki: 0.3, lam: 0.2 },
};

/** Udział producentów wg szczebla (polski rynek teamwear — szacunek z list dostawców klubów E/1L/2L i katalogów hurtowni). */
const ROZKLAD: Record<"pro" | "pl" | "euro" | "kadra", [string, number][]> = {
  pro: [["M", 30], ["A", 24], ["F", 12], ["P", 10], ["N", 6], ["K", 6], ["C", 6], ["J", 6]],
  pl: [["G", 14], ["Z", 14], ["M", 12], ["J", 12], ["F", 10], ["A", 10], ["N", 7], ["P", 7], ["H", 5], ["E", 4], ["K", 3], ["C", 2]],
  euro: [["A", 22], ["N", 18], ["P", 16], ["M", 12], ["J", 8], ["K", 6], ["H", 5], ["E", 5], ["C", 4], ["G", 4]],
  kadra: [["N", 24], ["A", 22], ["P", 20], ["M", 8], ["J", 6], ["K", 5], ["H", 5], ["E", 5], ["C", 5]],
};
/** Producent (profil) drużyny: z danych realnych albo z ziarna, wg szczebla. */
export function profilDruzyny(h: number, poziom: number, rodzaj: "klub" | "euro" | "kadra"): string {
  const r = rodzaj === "kadra" ? ROZKLAD.kadra : rodzaj === "euro" ? ROZKLAD.euro : poziom <= 3 ? ROZKLAD.pro : ROZKLAD.pl;
  const suma = r.reduce((s, [, w]) => s + w, 0);
  let x = h % suma;
  for (const [k, w] of r) { if (x < w) return k; x -= w; }
  return r[0][0];
}

/** Dostawcy strojów Ekstraklasy 2026/27 (przegląd koszulek: flashscore.pl „Wszystkie koszulki klubów Ekstraklasy 2026/27”,
 *  footyheadlines.com/league/Ekstraklasa — 2 źródła; dostęp 9.12.2026). Klucze = nazwy klubów w grze. */
export const PRODUCENT_REALNY: Record<string, string> = {
  "Cracovia": "P", "GKS Katowice": "M", "Górnik Zabrze": "C", "Jagiellonia Białystok": "M", "Korona Kielce": "F", "Lech Poznań": "M",
  "Legia Warszawa": "A", "Motor Lublin": "M", "Piast Gliwice": "F", "Pogoń Szczecin": "C", "Radomiak Radom": "A", "Raków Częstochowa": "A",
  "Śląsk Wrocław": "M", "Widzew Łódź": "M", "Wieczysta Kraków": "A", "Wisła Kraków": "K", "Wisła Płock": "A", "Zagłębie Lubin": "N",
  // reprezentacje (dostawcy 2026: Wikipedia — artykuły kadr, sekcja „Kit suppliers”)
  "repr:Polska": "N", "repr:Niemcy": "A", "repr:Hiszpania": "A", "repr:Włochy": "A", "repr:Francja": "N", "repr:Anglia": "N", "repr:Holandia": "N",
  "repr:Portugalia": "P", "repr:Belgia": "A", "repr:Chorwacja": "N", "repr:Szwajcaria": "P", "repr:Austria": "P", "repr:Czechy": "P",
  "repr:Dania": "H", "repr:Szwecja": "A", "repr:Norwegia": "N", "repr:Serbia": "P", "repr:Ukraina": "J", "repr:Turcja": "N", "repr:Szkocja": "A",
  "repr:Walia": "A", "repr:Brazylia": "N", "repr:Argentyna": "A", "repr:Stany Zjednoczone": "N", "repr:Meksyk": "A", "repr:Japonia": "A",
};

/** Barwy flag (od góry / od lewej) — taśma „flaga” na karku. Flagi dwubarwne dają taśmę 2-pasową. */
export const FLAGI_BARWY: Record<string, string[]> = {
  "Polska": ["#ffffff", "#dc143c"], "Niemcy": ["#000000", "#dd0000", "#ffce00"], "Francja": ["#0055a4", "#ffffff", "#ef4135"], "Włochy": ["#009246", "#ffffff", "#ce2b37"],
  "Hiszpania": ["#aa151b", "#f1bf00", "#aa151b"], "Holandia": ["#ae1c28", "#ffffff", "#21468b"], "Belgia": ["#000000", "#fdda24", "#ef3340"], "Portugalia": ["#046a38", "#da291c"],
  "Anglia": ["#ffffff", "#ce1124"], "Szkocja": ["#005eb8", "#ffffff"], "Walia": ["#ffffff", "#00b140", "#c8102e"], "Irlandia": ["#169b62", "#ffffff", "#ff883e"],
  "Irlandia Północna": ["#ffffff", "#cf142b"], "Austria": ["#ed2939", "#ffffff", "#ed2939"], "Szwajcaria": ["#da291c", "#ffffff"], "Czechy": ["#ffffff", "#d7141a", "#11457e"],
  "Słowacja": ["#ffffff", "#0b4ea2", "#ee1c25"], "Węgry": ["#ce2939", "#ffffff", "#477050"], "Rumunia": ["#002b7f", "#fcd116", "#ce1126"], "Bułgaria": ["#ffffff", "#00966e", "#d62612"],
  "Chorwacja": ["#ff0000", "#ffffff", "#171796"], "Serbia": ["#c6363c", "#0c4076", "#ffffff"], "Słowenia": ["#ffffff", "#005da4", "#ed1c24"], "Bośnia i Hercegowina": ["#002395", "#fecb00"],
  "Czarnogóra": ["#c40308", "#d3ae3b"], "Macedonia Północna": ["#d20000", "#ffe600"], "Albania": ["#e41e20", "#000000"], "Kosowo": ["#244aa5", "#d0a650"], "Grecja": ["#0d5eaf", "#ffffff"],
  "Turcja": ["#e30a17", "#ffffff"], "Cypr": ["#ffffff", "#d57800"], "Malta": ["#ffffff", "#cf142b"], "Dania": ["#c8102e", "#ffffff"], "Szwecja": ["#006aa7", "#fecc00"],
  "Norwegia": ["#ba0c2f", "#ffffff", "#00205b"], "Finlandia": ["#ffffff", "#002f6c"], "Islandia": ["#02529c", "#ffffff", "#dc1e35"], "Wyspy Owcze": ["#ffffff", "#0065bd", "#ef303e"],
  "Estonia": ["#0072ce", "#000000", "#ffffff"], "Łotwa": ["#9e3039", "#ffffff", "#9e3039"], "Litwa": ["#fdb913", "#006a44", "#c1272d"], "Białoruś": ["#c8313e", "#4aa657"],
  "Ukraina": ["#0057b7", "#ffd700"], "Mołdawia": ["#0046ae", "#ffd200", "#cc092f"], "Gruzja": ["#ffffff", "#ff0000"], "Armenia": ["#d90012", "#0033a0", "#f2a800"],
  "Azerbejdżan": ["#00b5e2", "#ef3340", "#509e2f"], "Kazachstan": ["#00afca", "#fec50c"], "Izrael": ["#ffffff", "#0038b8"], "Luksemburg": ["#ed2939", "#ffffff", "#00a1de"],
  "Liechtenstein": ["#002b7f", "#ce1126"], "Andora": ["#10069f", "#fedd00", "#d50032"], "San Marino": ["#ffffff", "#5eb6e4"], "Gibraltar": ["#ffffff", "#da000c"], "Rosja": ["#ffffff", "#0039a6", "#d52b1e"],
  "Brazylia": ["#009c3b", "#ffdf00", "#002776"], "Argentyna": ["#74acdf", "#ffffff", "#74acdf"], "Urugwaj": ["#ffffff", "#0038a8"], "Kolumbia": ["#fcd116", "#003893", "#ce1126"],
  "Chile": ["#ffffff", "#d52b1e"], "Peru": ["#d91023", "#ffffff", "#d91023"], "Ekwador": ["#ffdd00", "#034ea2", "#ed1c24"], "Paragwaj": ["#d52b1e", "#ffffff", "#0038a8"],
  "Meksyk": ["#006847", "#ffffff", "#ce1126"], "Stany Zjednoczone": ["#b22234", "#ffffff", "#3c3b6e"], "Kanada": ["#ff0000", "#ffffff", "#ff0000"], "Japonia": ["#ffffff", "#bc002d"],
  "Korea Południowa": ["#ffffff", "#cd2e3a", "#0047a0"], "Australia": ["#012169", "#ffffff", "#e4002b"], "Maroko": ["#c1272d", "#006233"], "Senegal": ["#00853f", "#fdef42", "#e31b23"],
  "Nigeria": ["#008751", "#ffffff", "#008751"], "Ghana": ["#ce1126", "#fcd116", "#006b3f"], "Kamerun": ["#007a5e", "#ce1126", "#fcd116"], "Egipt": ["#ce1126", "#ffffff", "#000000"],
  "Wybrzeże Kości Słoniowej": ["#f77f00", "#ffffff", "#009e60"], "Algieria": ["#006233", "#ffffff"], "Tunezja": ["#e70013", "#ffffff"], "RPA": ["#007a4d", "#ffb612", "#de3831"],
  "Iran": ["#239f40", "#ffffff", "#da0000"], "Arabia Saudyjska": ["#006c35", "#ffffff"], "Katar": ["#8a1538", "#ffffff"],
};
