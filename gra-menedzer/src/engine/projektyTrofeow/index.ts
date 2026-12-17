// Paczka P3 (pkt 49) — projekty trofeów rozgrywek regionalnych: każda liga ZPN (IV liga → klasa C, 16 związków), każdy
// wojewódzki Puchar Polski i puchar etapu podokręgów dostaje WŁASNY, deterministyczny projekt pucharu zamiast wspólnego
// modelu „zpn”. Silnik czysty (bez three.js): opisuje formę, metal, uchwyty, podstawę, zdobienie, wysokość, profil czaszy
// i barwy emalii — UI (ui/three/trofeumProceduralne.ts) buduje z tego bryłę 3D.
//
// Zasady:
// • Wygląd prawdziwych trofeów ZPN dla lig regionalnych w większości nie jest opublikowany (komunikaty ZPN podają zwykle
//   tylko „puchar i medale”) — projekty są ORYGINALNE (luka: docs/LUKI_P3.txt). Barwy emalii i wstęg — z barw znaku
//   danego związku (data/paletyLogoLig — te same, z których korzysta oprawa TV), czyli spójne z identyfikacją rozgrywek.
// • Tam, gdzie istnieje model z Blendera wg opisów/zdjęć prawdziwego trofeum (pp_<województwo>, wegiel, liga_lubuska,
//   superpuchar_dol), zostaje model z Blendera — projekt dotyczy tylko miejsc, gdzie dotąd był wspólny „zpn” albo brakujący model.
// • Unikalność z konstrukcji: wszystkie klucze (16 ZPN × 8 rozgrywek) są numerowane, a numer jest
//   odwzorowany bijekcją (mnożenie przez liczbę względnie pierwszą modulo liczba kombinacji) na krotkę cech
//   (forma × metal × uchwyty × podstawa × zdobienie) — dwa różne trofea nigdy nie mają tej samej krotki.
import { PALETY_LOGO_LIG } from "../../data/paletyLogoLig";
import { ZPN, type DaneZpn, type KodZpn } from "../zpn";

export type FormaTrofeum = "puchar" | "kielich" | "waza" | "amfora" | "patera" | "obelisk";
export type MetalTrofeum = "zloto" | "srebro" | "braz" | "platyna";
export type PodstawaTrofeum = "okragla" | "kwadratowa" | "osmiokatna";
export type ZdobienieTrofeum = "gwiazdy" | "wieniec" | "pas" | "pilka" | "fasety";
export type RozgrywkiProjektu = "IV" | "V" | "OKR" | "A" | "B" | "C" | "ppwoj" | "ppokreg";

export const PREFIKS_PROJEKTU = "proj:";
export const FORMY: FormaTrofeum[] = ["puchar", "kielich", "waza", "amfora", "patera", "obelisk"];
export const METALE: MetalTrofeum[] = ["zloto", "srebro", "braz", "platyna"];
export const UCHWYTY = [0, 2, 3] as const;
export const PODSTAWY: PodstawaTrofeum[] = ["okragla", "kwadratowa", "osmiokatna"];
export const ZDOBIENIA: ZdobienieTrofeum[] = ["gwiazdy", "wieniec", "pas", "pilka", "fasety"];
const KOMBINACJE = FORMY.length * METALE.length * UCHWYTY.length * PODSTAWY.length * ZDOBIENIA.length; // 1080
const KROK = 437; // 19·23 — względnie pierwsze z 1080 = 2³·3³·5 → bijekcja

export const ROZGRYWKI_PROJEKTU: RozgrywkiProjektu[] = ["IV", "V", "OKR", "A", "B", "C", "ppwoj", "ppokreg"];
const NAZWA_ROZG: Record<RozgrywkiProjektu, string> = { IV: "IV liga", V: "V liga", OKR: "klasa okręgowa", A: "klasa A", B: "klasa B", C: "klasa C", ppwoj: "Puchar Polski — etap wojewódzki", ppokreg: "Puchar Polski — etap podokręgów" };
/** Wysokość (m) wg rangi rozgrywek — wyższa liga, większy puchar; finały pucharów jak IV liga. */
const WYS: Record<RozgrywkiProjektu, number> = { IV: 0.62, V: 0.56, OKR: 0.52, A: 0.46, B: 0.42, C: 0.38, ppwoj: 0.66, ppokreg: 0.5 };

/** Modele z Blendera (ui/three/zasoby/trofea.ts — węzły sceny GLB); tester P3 pilnuje zgodności z plikiem. */
export const MODELE_BLENDERA = ["ekstraklasa", "liga1", "pp", "superpuchar", "zpn", "wegiel", "liga23", "liga2", "liga1_awans", "liga3",
  "pp_dolnoslaskie", "pp_kujawsko-pomorskie", "pp_podlaskie", "pp_lubuskie", "pp_zachodniopomorskie", "pp_warminsko-mazurskie", "pp_slaskie",
  "pp_pomorskie", "pp_malopolskie", "pp_opolskie", "statuetka", "liga_lubuska", "superpuchar_dol"] as const;

export interface ProjektTrofeum {
  klucz: string; nazwa: string; forma: FormaTrofeum; metal: MetalTrofeum; uchwyty: 0 | 2 | 3; podstawa: PodstawaTrofeum; zdobienie: ZdobienieTrofeum;
  /** wysokość całości (m) */ wysokosc: number;
  /** profil bryły obrotowej (promień, wysokość) w jednostkach wysokości korpusu 0..1 — czasza + trzon + stopa */ profil: [number, number][];
  /** pięter cokołu */ pietra: 1 | 2 | 3;
  emalia: string; emalia2: string; cokol: string;
  /** tekst tabliczki na cokole (bez źródeł) */ tabliczka: string;
  finalista?: boolean;
}

const KODY = (Object.keys(ZPN) as KodZpn[]).slice().sort();
/** Wszystkie klucze projektów (stała kolejność — podstawa bijekcji). */
export function kluczeProjektow(): string[] {
  const out: string[] = [];
  for (const k of KODY) for (const r of ROZGRYWKI_PROJEKTU) out.push(r === "ppwoj" || r === "ppokreg" ? `${r}:${k}` : `liga:${k}:${r}`);
  return out; // „spuefa” ma krotkę ustaloną ręcznie (srebrzysta platyna, gwiazdy) — tester P3 sprawdza, że nie koliduje
}
const INDEKS = new Map(kluczeProjektow().map((k, i) => [k, i]));

function hasz(t: string): number { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const PLIK_ZNAKU: Record<string, string> = {
  "małopolskie": "zpn_malopolski", "pomorskie": "zpn_pomorski", "zachodniopomorskie": "zpn_zachodnio", "kujawsko-pomorskie": "zpn_kujawsko",
  "warmińsko-mazurskie": "zpn_warminsko", "podlaskie": "zpn_podlaski", "lubuskie": "zpn_lubuski", "opolskie": "zpn_opolski",
  "dolnośląskie": "zpn_dolnoslaski", "śląskie": "zpn_slaski", "mazowieckie": "zpn_mazowiecki", "podkarpackie": "zpn_podkarpacki",
  "lubelskie": "zpn_lubelski", "świętokrzyskie": "zpn_swietokrzyski", "wielkopolskie": "zpn_wielkopolski", "łódzkie": "zpn_lodzki",
};
/** Barwy znaku związku (nasycone, z udziałem ≥ 1,2%) — jak w oprawie TV rozgrywek regionalnych. */
export function barwyZnakuZpn(z: DaneZpn): string[] {
  const p = PALETY_LOGO_LIG[PLIK_ZNAKU[z.woj] ?? ""];
  return p ? p.barwne.filter((_, i) => (p.udzialy[i] ?? 0) >= 0.012) : [];
}

/** Profil czaszy wg formy (0..1); parametr `w` (0..1) zmienia proporcje, żeby te same formy różnych związków się różniły. */
function profilFormy(f: FormaTrofeum, w: number): [number, number][] {
  return profilSurowy(f, w).map(([r, y]) => [Math.round(r * 1000) / 1000, y] as [number, number]);
}
function profilSurowy(f: FormaTrofeum, w: number): [number, number][] {
  const a = 0.85 + w * 0.3; // szerokość czaszy
  switch (f) {
    case "puchar": return [[0.2, 0], [0.2, 0.04], [0.06, 0.08], [0.045, 0.3], [0.07, 0.36], [0.16 * a, 0.48], [0.25 * a, 0.68], [0.3 * a, 0.88], [0.31 * a, 0.97], [0.29 * a, 1]];
    case "kielich": return [[0.19, 0], [0.19, 0.03], [0.05, 0.07], [0.035, 0.42], [0.06, 0.48], [0.2 * a, 0.6], [0.27 * a, 0.78], [0.26 * a, 0.95], [0.28 * a, 1]];
    case "waza": return [[0.21, 0], [0.21, 0.05], [0.08, 0.09], [0.07, 0.2], [0.24 * a, 0.42], [0.31 * a, 0.6], [0.24 * a, 0.82], [0.17 * a, 0.92], [0.22 * a, 1]];
    case "amfora": return [[0.17, 0], [0.17, 0.04], [0.06, 0.08], [0.12 * a, 0.22], [0.26 * a, 0.48], [0.22 * a, 0.7], [0.1 * a, 0.86], [0.13 * a, 0.95], [0.18 * a, 1]];
    case "patera": return [[0.18, 0], [0.18, 0.05], [0.05, 0.1], [0.04, 0.55], [0.1, 0.62], [0.36 * a, 0.72], [0.42 * a, 0.78], [0.43 * a, 0.81]];
    case "obelisk": return [[0.2, 0], [0.2, 0.06], [0.11, 0.1], [0.09 * a, 0.55], [0.07 * a, 0.8], [0.12 * a, 0.86], [0.13 * a, 0.92], [0.0, 1]];
  }
}

function zKrotki(i: number): { forma: FormaTrofeum; metal: MetalTrofeum; uchwyty: 0 | 2 | 3; podstawa: PodstawaTrofeum; zdobienie: ZdobienieTrofeum } {
  let n = (i * KROK) % KOMBINACJE;
  const zd = n % ZDOBIENIA.length; n = Math.floor(n / ZDOBIENIA.length);
  const po = n % PODSTAWY.length; n = Math.floor(n / PODSTAWY.length);
  const uc = n % UCHWYTY.length; n = Math.floor(n / UCHWYTY.length);
  const me = n % METALE.length; n = Math.floor(n / METALE.length);
  const fo = n % FORMY.length;
  return { forma: FORMY[fo], metal: METALE[me], uchwyty: UCHWYTY[uc], podstawa: PODSTAWY[po], zdobienie: ZDOBIENIA[zd] };
}

/** Projekt dla klucza (`liga:<ZPN>:<szczebel>`, `ppwoj:<ZPN>`, `ppokreg:<ZPN>`, `spuefa`; opcjonalny sufiks `:fin` — finalista). */
export function projektTrofeum(kluczPelny: string): ProjektTrofeum | null {
  const fin = kluczPelny.endsWith(":fin");
  const klucz = (kluczPelny.startsWith(PREFIKS_PROJEKTU) ? kluczPelny.slice(PREFIKS_PROJEKTU.length) : kluczPelny).replace(/:fin$/, "");
  if (klucz === "spuefa") return projektSuperpucharuUefa();
  const i = INDEKS.get(klucz); if (i === undefined) return null;
  const cz = klucz.split(":");
  const kod = (cz[0] === "liga" ? cz[1] : cz[1]) as KodZpn; const r = (cz[0] === "liga" ? cz[2] : cz[0]) as RozgrywkiProjektu;
  const z = ZPN[kod]; if (!z) return null;
  const c = zKrotki(i); const h = hasz(klucz);
  const b = barwyZnakuZpn(z);
  const emalia = b[0] ?? "#1f3a7a", emalia2 = b[1] ?? b[0] ?? "#c8102e";
  const projekt: ProjektTrofeum = {
    klucz, nazwa: r === "ppwoj" || r === "ppokreg" ? `${NAZWA_ROZG[r]} (${z.skrot})` : `Puchar mistrza — ${NAZWA_ROZG[r]} (${z.skrot})`,
    ...c, wysokosc: WYS[r], profil: profilFormy(c.forma, (h % 1000) / 1000), pietra: (r === "ppwoj" || r === "IV" ? 3 : r === "C" || r === "B" ? 1 : 2) as 1 | 2 | 3,
    emalia, emalia2, cokol: ["#1d1410", "#0f1626", "#2a2a2e", "#3a2414"][h % 4],
    tabliczka: `${(r === "ppwoj" || r === "ppokreg" ? "PUCHAR POLSKI" : NAZWA_ROZG[r]).toUpperCase()} · ${z.skrot.toUpperCase()}`,
  };
  if (fin) return { ...projekt, klucz: `${klucz}:fin`, nazwa: `${projekt.nazwa} — finalista`, metal: projekt.metal === "srebro" ? "braz" : "srebro", wysokosc: +(projekt.wysokosc * 0.8).toFixed(3), finalista: true };
  return projekt;
}

/** Superpuchar UEFA — trofeum gry (oryginalna sylwetka, nie kopia prawdziwego): srebrny, smukły puchar na cokole
 *  w granacie; wymiary rzeczywistego trofeum (58 cm — uefa.com) zachowane. Replika dla zwycięzcy (regulamin, art. 9). */
export function projektSuperpucharuUefa(): ProjektTrofeum {
  return { klucz: "spuefa", nazwa: "Superpuchar UEFA (replika)", forma: "puchar", metal: "platyna", uchwyty: 2, podstawa: "osmiokatna", zdobienie: "gwiazdy", wysokosc: 0.58, profil: profilFormy("puchar", 0.35),
    pietra: 2, emalia: "#14204f", emalia2: "#f14d04", cokol: "#050a2b", tabliczka: "SUPERPUCHAR UEFA" };
}

/** Szczebel rozgrywek ligowych z nazwy (dla wpisu trofeum, który nie zna poziomu). */
export function szczebelZNazwy(nazwa: string): RozgrywkiProjektu {
  if (/\bIV liga/i.test(nazwa)) return "IV";
  if (/(^|\s)V liga/i.test(nazwa)) return "V";
  if (/okręgow|okregow/i.test(nazwa)) return "OKR";
  if (/klasa A|A klasa/i.test(nazwa)) return "A";
  if (/klasa B|B klasa/i.test(nazwa)) return "B";
  if (/klasa C|C klasa/i.test(nazwa)) return "C";
  return "OKR";
}

/** Model 3D wpisu trofeum: zostawia modele z Blendera, a wspólny „zpn” i brakujące „pp_<woj>” zamienia na projekt
 *  właściwy dla związku i rozgrywek. `kod` — kod wpisu (zpn-liga, zpn-awans, pp-woj, pp-woj-finalista, pp-podokreg…). */
export function modelTrofeumP3(model3d: string | null | undefined, kod: string, rozgrywki: string, z: DaneZpn | undefined): string | null {
  if (!model3d) return model3d ?? null;
  if (model3d.startsWith(PREFIKS_PROJEKTU)) return model3d;
  const brak = model3d === "zpn" || (model3d.startsWith("pp_") && !(MODELE_BLENDERA as readonly string[]).includes(model3d));
  if (!brak || !z) return model3d;
  const fin = /finalista/.test(kod) ? ":fin" : "";
  if (/^pp-woj/.test(kod)) return `${PREFIKS_PROJEKTU}ppwoj:${z.kod}${fin}`;
  if (/^pp-podokreg/.test(kod)) return `${PREFIKS_PROJEKTU}ppokreg:${z.kod}${fin}`;
  if (/^pp-/.test(kod) || model3d.startsWith("pp_")) return `${PREFIKS_PROJEKTU}ppwoj:${z.kod}${fin}`;
  return `${PREFIKS_PROJEKTU}liga:${z.kod}:${szczebelZNazwy(rozgrywki)}`;
}

/** Krotka cech — do testów unikalności. */
export const podpisProjektu = (p: ProjektTrofeum) => `${p.forma}|${p.metal}|${p.uchwyty}|${p.podstawa}|${p.zdobienie}`;
