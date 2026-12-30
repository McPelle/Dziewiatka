// Kolorystyki butów: kolekcje sezonowe marek („pakiety” wydawane ~4 razy w roku, jak u prawdziwych producentów:
// wiosenny, letni na wielki turniej, jesienny, zimowy), wersja „blackout” (cała czarna — często na przełomie kontraktów),
// białe/klasyczne, edycje sygnowane dla gwiazd i barwy klubu na derby. Kolor jest KOMPOZYCYJNY: odcień bazowy pakietu z ziarna
// (marka, sezon, pakiet) + styl pakietu + osobisty wariant zawodnika (akcent, wzór cholewki, podeszwa, kołnierz) — przestrzeń
// rzędu milionów kombinacji, a rejestr drużyny (index.ts) usuwa ewentualne powtórki w obrębie zespołu.
import { MARKA, type Marka } from "./marki";

export const h32 = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
export const u01 = (t: string) => (h32(t) % 100000) / 100000;
export const wybierz = <T>(t: readonly T[], klucz: string): T => t[h32(klucz) % t.length];

const hex = (r: number, g: number, b: number) => "#" + [r, g, b].map((x) => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, "0")).join("");
/** HSL (h 0..360, s,l 0..1) → #rrggbb. */
export function hsl(h: number, s: number, l: number): string {
  h = ((h % 360) + 360) % 360; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return hex(r + m, g + m, b + m);
}
export function doHsl(k: string): [number, number, number] {
  const n = parseInt(k.slice(1), 16), r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? 60 * (((g - b) / d) % 6) : mx === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
  return [(h + 360) % 360, s, l];
}
export const jasnosc = (k: string) => { const n = parseInt(k.slice(1), 16); return (((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255; };
/** Kwantyzacja koloru do „rozróżnialnej na boisku” komórki (12 odcieni × 3 jasności; szarości osobno) — do odcisku wizualnego. */
export function komorkaKoloru(k: string): string {
  const [h, s, l] = doHsl(k);
  if (s < 0.18 || l < 0.1 || l > 0.93) return `g${Math.min(3, Math.floor(l * 4))}`;
  return `${Math.floor(((h + 15) % 360) / 30)}.${l < 0.38 ? 0 : l < 0.62 ? 1 : 2}`;
}

/** Wzór na cholewce (shader korki3d: indeks). Bez równoległych pasków i łuków od pięty (ZAKAZANE_MOTYWY). */
export type WzorCholewki = "gladki" | "gradient" | "kropki" | "plaster" | "topografia" | "marmur" | "dzianinaPrazki" | "szachownica";
export const WZORY: WzorCholewki[] = ["gladki", "gradient", "kropki", "plaster", "topografia", "marmur", "dzianinaPrazki", "szachownica"];
export const NAZWA_WZORU: Record<WzorCholewki, string> = { gladki: "gładka cholewka", gradient: "przejście kolorów od pięty do noska", kropki: "rastrowe kropki", plaster: "faktura plastra miodu", topografia: "linie jak na mapie poziomic", marmur: "marmurkowe smugi", dzianinaPrazki: "prążki dzianiny", szachownica: "drobna szachownica" };

export type StylPakietu = "neon" | "blackout" | "biel" | "metal" | "pastel" | "dwukolor" | "ogien" | "lod" | "noc" | "ziemia";
const STYLE: StylPakietu[] = ["neon", "neon", "biel", "metal", "pastel", "dwukolor", "dwukolor", "ogien", "lod", "noc", "ziemia", "blackout"];
const NAZWY_STYLU: Record<StylPakietu, string[]> = {
  neon: ["Iskra", "Prąd", "Puls", "Neon", "Impuls", "Kometa", "Błysk", "Zenit", "Halo", "Fosfor", "Laser", "Woltaż"],
  blackout: ["Blackout"], biel: ["Biała Seria"],
  metal: ["Rtęć", "Kwarc", "Stop", "Chrom", "Złota Era", "Platyna", "Miedź", "Brąz Medalu", "Srebrny Gol", "Stal"],
  pastel: ["Mgła", "Świt", "Opal", "Pianka", "Miraż", "Wiosna", "Pąk", "Obłok", "Sorbet", "Pastela"],
  dwukolor: ["Delta", "Orbita", "Echo", "Duet", "Kontra", "Rywal", "Zderzenie", "Kontrast", "Remis", "Para"],
  ogien: ["Żar", "Lawa", "Wulkan", "Fala Upału", "Płomień", "Pożoga", "Magma", "Ognisko", "Rozżarzone", "Sierpień"],
  lod: ["Szron", "Lodowiec", "Grad", "Mróz", "Kra", "Zamieć", "Sopel", "Lód", "Arktyka", "Biegun"],
  noc: ["Północ", "Zmierzch", "Nów", "Pełnia", "Cień", "Obsydian", "Gwiazdozbiór", "Sztorm", "Głębia", "Nocny Lot"],
  ziemia: ["Granit", "Bursztyn", "Glina", "Torf", "Dąb", "Piaskowiec", "Kora", "Mech", "Ochra", "Klepisko"],
};
const DOPISKI = ["", "", "", " Mistrzów", " Derby", " Stadionu", " Finału", " Miasta", " II", " Pro"];
/** Pora wydania pakietu w sezonie (od lipca): 0 lato/start ligi, 1 jesień, 2 zima (halówki, ciemne), 3 wiosna/wielki turniej. */
export const PORA_PAKIETU = ["letni (start sezonu)", "jesienny", "zimowy", "wiosenny (przed wielkim turniejem)"];

export interface Pakiet { marka: string; sezon: number; nr: number; nazwa: string; styl: StylPakietu; baza: string; akcenty: string[]; podeszwy: string[] }
/** Pakiet kolorystyczny marki w sezonie (nr 0–3). Deterministyczny: każdy zawodnik tej marki „w tym pakiecie” ma tę samą bazę. */
export function pakiet(markaId: string, sezon: number, nr: number): Pakiet {
  const k = `pakiet|${markaId}|${sezon}|${nr}`, m: Marka | undefined = MARKA[markaId];
  const styl = nr === 2 && u01(k + "|zima") < 0.4 ? "noc" : wybierz(STYLE, k + "|styl");
  const h = (h32(k + "|h") % 360), h2 = (h + 140 + (h32(k + "|h2") % 80)) % 360;
  let baza: string, akcenty: string[];
  switch (styl) {
    case "neon": baza = hsl([60, 75, 90, 15, 320, 180][h32(k + "|n") % 6] + (h % 12) - 6, 1, 0.55); akcenty = ["#111111", hsl(h2, 0.9, 0.45), "#f4f4f4"]; break;
    case "blackout": baza = "#121212"; akcenty = ["#1c1c1c", "#2a2a2a", hsl(h, 0.2, 0.3)]; break;
    case "biel": baza = "#f2f2f2"; akcenty = [hsl(h, 0.85, 0.45), "#111111", "#c9a227", hsl(h2, 0.8, 0.5)]; break;
    case "metal": baza = [hsl(45, 0.65, 0.5), hsl(210, 0.08, 0.72), hsl(20, 0.5, 0.45)][h32(k + "|m") % 3]; akcenty = ["#111111", "#f4f4f4", hsl(h2, 0.7, 0.4)]; break;
    case "pastel": baza = hsl(h, 0.55, 0.78); akcenty = [hsl(h2, 0.6, 0.55), "#f4f4f4", "#2b2b2b"]; break;
    case "dwukolor": baza = hsl(h, 0.8, 0.45); akcenty = [hsl(h2, 0.85, 0.55), "#f4f4f4", "#111111"]; break;
    case "ogien": baza = hsl(5 + (h % 40), 0.95, 0.5); akcenty = [hsl(50, 1, 0.55), "#111111", "#f4f4f4"]; break;
    case "lod": baza = hsl(185 + (h % 40), 0.6, 0.72); akcenty = ["#f4f4f4", hsl(220, 0.8, 0.35), "#111111"]; break;
    case "noc": baza = hsl(215 + (h % 50), 0.55, 0.16); akcenty = [hsl(h2, 0.9, 0.55), "#f4f4f4", hsl(h, 0.6, 0.4)]; break;
    case "ziemia": baza = hsl(20 + (h % 40), 0.35, 0.32); akcenty = [hsl(40, 0.5, 0.7), "#111111", hsl(90, 0.25, 0.35)]; break;
  }
  if (m && u01(k + "|firm") < 0.3) akcenty.push(m.kolor);
  const podeszwy = styl === "blackout" ? ["#111111", "#1a1a1a"] : [akcenty[0], "#f0f0f0", "#161616", baza];
  const nazwa = styl === "blackout" ? wybierz(["Blackout", "Nocna Zmiana", "Czarna Seria", "Zaćmienie"], k + "|nb") : styl === "biel" ? wybierz(["Biała Seria", "Śnieżnobiałe", "Perła", "Biel Klasyki"], k + "|nw") : `${wybierz(NAZWY_STYLU[styl], k + "|na")}${wybierz(DOPISKI, k + "|nbb")}`;
  return { marka: markaId, sezon, nr, nazwa, styl, baza, akcenty, podeszwy };
}

/** Klasyczna kolorystyka skórzanych modeli (czarne z białym akcentem — „jak dawniej”). */
export function klasyczne(klucz: string): { baza: string; akcent: string; podeszwa: string } {
  const x = u01(klucz);
  return x < 0.62 ? { baza: "#101010", akcent: "#f4f4f4", podeszwa: x < 0.4 ? "#1a1a1a" : "#c62828" } : x < 0.8 ? { baza: "#101010", akcent: "#c9a227", podeszwa: "#1a1a1a" } : x < 0.92 ? { baza: "#f2f2f2", akcent: "#101010", podeszwa: "#101010" } : { baza: "#3e2a1e", akcent: "#e8d9b5", podeszwa: "#1a1a1a" };
}

/** Nazwa barwy: „czarne” (buty, kołki); `f`: „czarnym” (z …), „czarny” (spód), „czarnego” (z … w …). */
export function nazwaBarwy(k: string, f?: "nim" | "m" | "d"): string {
  const [h, s, l] = doHsl(k); let n: string;
  if (s < 0.2 || l < 0.1 || l > 0.93) n = l < 0.16 ? "czarne" : l < 0.4 ? "grafitowe" : l < 0.8 ? "srebrne" : "białe";
  else if (h < 14 || h >= 346 || (h > 330 && l < 0.3)) n = l < 0.3 ? "bordowe" : "czerwone"; else if (h < 39) n = l < 0.33 ? "brązowe" : s < 0.6 && l > 0.6 ? "kremowe" : "pomarańczowe";
  else if (h < 53) n = l < 0.52 && s < 0.85 ? "złote" : s < 0.6 && l > 0.7 ? "kremowe" : "żółte"; else if (h < 68) n = l < 0.35 ? "oliwkowe" : "żółte"; else if (h < 100) n = l < 0.33 ? "oliwkowe" : "limonkowe";
  else if (h < 166) n = l < 0.27 ? "ciemnozielone" : "zielone"; else if (h < 192) n = "turkusowe"; else if (h < 212) n = "błękitne"; else if (h < 252) n = l < 0.3 ? "granatowe" : l > 0.66 ? "błękitne" : "niebieskie";
  else if (h < 290) n = "fioletowe"; else n = l < 0.3 ? "śliwkowe" : "różowe";
  const kon = f === "nim" ? ["kim", "ym"] : f === "m" ? ["ki", "y"] : ["kiego", "ego"]; return !f ? n : /kie$/.test(n) ? n.replace(/kie$/, kon[0]) : n.replace(/e$/, kon[1]);
}
/** Edycja własna z konfiguratora marki (kolory spoza pakietów sezonu): dla pary, której seryjną kolorystykę ma już kto inny. `prosta` — niskie ligi: podstawowe barwy. */
export function wlasnaEdycja(klucz: string, prosta: boolean): { baza: string; akcent: string; podeszwa: string; nazwa: string } {
  const r = (n: string) => u01(`${klucz}|we|${n}`), k = <T,>(t: readonly T[], n: string) => wybierz(t, `${klucz}|we|${n}`), x = r("b");
  const baza = x < 0.24 ? k(["#101113", "#16181d", "#1d1f24", "#262a31"], "cz") : x < 0.42 ? k(["#f4f4f4", "#ece9e1", "#e3e7eb"], "bi") : x < 0.48 ? k(["#8d939b", "#b9bec5", "#5d636c"], "sz")
    : prosta ? hsl(k([2, 24, 47, 76, 135, 206, 224, 322], "h"), 0.82, k([0.28, 0.44, 0.52], "l")) : hsl((h32(`${klucz}|we|h`) % 24) * 15 + r("j") * 8, 0.62 + r("s") * 0.36, k([0.2, 0.3, 0.44, 0.52, 0.68, 0.78], "l"));
  const [h] = doHsl(baza), ciemna = jasnosc(baza) < 0.42, L = [ciemna ? "#f4f4f4" : "#121212", ciemna ? "#d4ff1e" : "#1c2f6b", ciemna ? "#ff3d3d" : "#c1121f", ciemna ? "#ffc21a" : "#1565c0", ciemna ? "#35c4ff" : "#1f7a3a", ciemna ? "#ff7a1a" : "#ea5b0c", ciemna ? "#ff5fa8" : "#6a2cd8", ciemna ? "#4be08a" : "#b8860b", ciemna ? "#b98cff" : "#c2185b", ciemna ? "#c9a227" : "#00838f", hsl(h + 180, 0.8, ciemna ? 0.6 : 0.36), hsl(h + 35, 0.8, ciemna ? 0.62 : 0.34)];
  const dob = L.filter((c) => komorkaKoloru(c) !== komorkaKoloru(baza)), akcent = k(prosta ? dob.slice(0, 8) : dob, "a");
  return { baza, akcent, podeszwa: k([akcent, "#f0f0f0", "#161616", akcent], "p"), nazwa: `${nazwaBarwy(baza)} z ${nazwaBarwy(akcent, "nim")}` };
}

/** Kolorystyka budżetowa (market / klub): mało wariantów w sklepie — rozróżnia je akcent i podeszwa. */
export function budzetowe(markaId: string, sezon: number, klucz: string): { baza: string; akcent: string; podeszwa: string; nazwa: string } {
  const opcje: [string, string, string][] = [["#111111", "#f4f4f4", "czarno-białe"], ["#111111", "#d4ff1e", "czarno-limonkowe"], ["#1565c0", "#f4f4f4", "niebiesko-białe"], ["#f4f4f4", "#d81e2a", "biało-czerwone"], ["#d81e2a", "#111111", "czerwono-czarne"], ["#ff6d00", "#111111", "pomarańczowe"], ["#111111", "#ff3d8b", "czarno-różowe"], ["#ffe600", "#111111", "żółte"], ["#9e9e9e", "#1565c0", "szaro-niebieskie"], ["#1b5e20", "#f4f4f4", "zielone"]];
  const o = opcje[h32(`${markaId}|${sezon}|${klucz}`) % opcje.length];
  return { baza: o[0], akcent: o[1], podeszwa: u01(klucz + "|pod") < 0.5 ? "#161616" : "#f0f0f0", nazwa: o[2] };
}
