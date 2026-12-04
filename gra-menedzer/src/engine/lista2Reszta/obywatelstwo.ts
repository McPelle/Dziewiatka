// Lista urealnień 2, punkt 8 — podwójne obywatelstwo i wybór federacji (moduł-liść: importuje tylko DNA i typy,
// więc mogą go używać swiat.ts, mecz.ts i generator reprezentacji bez cykli importów).
//
// Zasady (źródła — tylko w komentarzach, nie w UI):
//  • FIFA Regulations Governing the Application of the Statutes (RGAS), art. 5–9 (wersja od 18.09.2020, Kongres FIFA):
//    – art. 5: do reprezentacji kraju uprawnia obywatelstwo tego kraju (stałe, niezależne od miejsca zamieszkania);
//    – art. 9 ust. 1: zawodnik, który zagrał w oficjalnym meczu (w całości lub części) dowolnej kategorii wiekowej jednej
//      federacji, nie może grać dla innej — chyba że spełni wyjątki z art. 9 ust. 2;
//    – art. 9 ust. 2 lit. a: zmiana JEDEN raz, jeśli w chwili pierwszego oficjalnego meczu miał już obywatelstwo nowej federacji
//      i nie zagrał oficjalnego meczu reprezentacji A (występy w kadrach młodzieżowych nie zamykają drogi);
//    – art. 9 ust. 2 lit. b: także po występach w kadrze A, jeśli: (i) zagrał w niej maks. 3 oficjalne mecze, (ii) wszystkie
//      przed ukończeniem 21 lat, (iii) żadnego w turnieju finałowym MŚ ani mistrzostw kontynentalnych, (iv) od ostatniego
//      oficjalnego meczu w kadrze A minęły co najmniej 3 lata;
//    – wniosek składa federacja, decyduje Izba Statusu Zawodników FIFA (Football Tribunal, Players' Status Chamber).
//  • Uchwała nr V/65 Zarządu PZPN z 19.05.2025 (Młodzieżowiec 2.0, art. 2 pkt 16–17): w reprezentacji A i U-21 mogą
//    występować wyłącznie zawodnicy z obywatelstwem polskim.
//  • Regulamin 1., 2. i 3. Ligi 2026/27 (uchwała PZPN VI/78 z 14.05.2026, art. 5 ust. 4 lit. a): młodzieżowiec = zawodnik
//    z obywatelstwem polskim — zawodnik z podwójnym obywatelstwem (w tym polskim) się liczy.
// Realia: najczęściej to dzieci emigrantów urodzone w Niemczech, Anglii, Holandii, Norwegii, Irlandii czy USA
// (dekady emigracji zarobkowej) oraz zagraniczni zawodnicy z polskimi korzeniami.
import { haszDna } from "../dna";
import type { Zawodnik } from "../types";

export interface KrajDiaspory { kraj: string; przym: string; dop: string; mian: string; waga: number; sila: number }
/** Kraje, w których żyje duża polska diaspora (waga ≈ liczebność emigracji), z siłą piłkarską federacji (0–1). */
export const KRAJE_DIASPORY: KrajDiaspory[] = [
  { kraj: "Niemcy", przym: "niemieckie", dop: "Niemiec", mian: "niemiecka", waga: 30, sila: 0.95 },
  { kraj: "Anglia", przym: "brytyjskie", dop: "Anglii", mian: "angielska", waga: 24, sila: 0.95 },
  { kraj: "Holandia", przym: "holenderskie", dop: "Holandii", mian: "holenderska", waga: 7, sila: 0.88 },
  { kraj: "Norwegia", przym: "norweskie", dop: "Norwegii", mian: "norweska", waga: 6, sila: 0.7 },
  { kraj: "Stany Zjednoczone", przym: "amerykańskie", dop: "USA", mian: "amerykańska", waga: 6, sila: 0.72 },
  { kraj: "Francja", przym: "francuskie", dop: "Francji", mian: "francuska", waga: 5, sila: 0.97 },
  { kraj: "Belgia", przym: "belgijskie", dop: "Belgii", mian: "belgijska", waga: 4, sila: 0.85 },
  { kraj: "Szwecja", przym: "szwedzkie", dop: "Szwecji", mian: "szwedzka", waga: 4, sila: 0.72 },
  { kraj: "Austria", przym: "austriackie", dop: "Austrii", mian: "austriacka", waga: 4, sila: 0.76 },
  { kraj: "Irlandia Północna", przym: "brytyjskie", dop: "Irlandii Północnej", mian: "północnoirlandzka", waga: 3, sila: 0.55 },
  { kraj: "Kanada", przym: "kanadyjskie", dop: "Kanady", mian: "kanadyjska", waga: 3, sila: 0.62 },
  { kraj: "Dania", przym: "duńskie", dop: "Danii", mian: "duńska", waga: 2, sila: 0.8 },
  { kraj: "Islandia", przym: "islandzkie", dop: "Islandii", mian: "islandzka", waga: 2, sila: 0.52 },
  { kraj: "Walia", przym: "brytyjskie", dop: "Walii", mian: "walijska", waga: 2, sila: 0.64 },
  { kraj: "Szwajcaria", przym: "szwajcarskie", dop: "Szwajcarii", mian: "szwajcarska", waga: 1, sila: 0.82 },
];
export const krajDiaspory = (kraj?: string) => KRAJE_DIASPORY.find((k) => k.kraj === kraj);
const SUMA_WAG = KRAJE_DIASPORY.reduce((a, k) => a + k.waga, 0);

/** Odsetek wygenerowanych młodych Polaków z drugim obywatelstwem (urodzeni na emigracji) i zagranicznych zawodników
 *  z krajów diaspory, którzy mają też polskie obywatelstwo (polscy rodzice/dziadkowie). */
export const ODSETEK_POLACY_Z_DRUGIM = 0.03;
export const ODSETEK_OBCY_Z_POLSKIM = 0.15;

/** Drugie obywatelstwo zawodnika — deterministyczne z trwałego id (bez zapisu w stanie, więc działa w starych zapisach).
 *  Prawdziwym zawodnikom (realny) niczego nie dopisujemy. Ręczny wpis `obywatelstwo2` ma pierwszeństwo. */
export function drugieObywatelstwo(z: Pick<Zawodnik, "id" | "kraj" | "realny" | "wiek"> & { obywatelstwo2?: string }): string | undefined {
  if (z.obywatelstwo2 !== undefined) return z.obywatelstwo2 || undefined;
  if (z.realny) return undefined;
  const h = haszDna(`obyw2:${z.id}`);
  const p = (h % 10000) / 10000;
  if (!z.kraj || z.kraj === "Polska") {
    if (z.wiek > 26 || p >= ODSETEK_POLACY_Z_DRUGIM) return undefined;
    let r = ((h >>> 14) % 10007) / 10007 * SUMA_WAG;
    for (const k of KRAJE_DIASPORY) { r -= k.waga; if (r <= 0) return k.kraj; }
    return KRAJE_DIASPORY[0].kraj;
  }
  return krajDiaspory(z.kraj) && p < ODSETEK_OBCY_Z_POLSKIM ? "Polska" : undefined;
}

/** Czy zawodnik ma obywatelstwo polskie (jedyne albo jedno z dwóch). */
export function maObywatelstwoPolskie(z: Pick<Zawodnik, "id" | "kraj" | "realny" | "wiek"> & { obywatelstwo2?: string }): boolean {
  return !z.kraj || z.kraj === "Polska" || drugieObywatelstwo(z) === "Polska";
}

/** Drugi kraj (inny niż Polska), którego obywatelstwo ma zawodnik z polskim obywatelstwem — albo undefined. */
export function drugiKrajPolaka(z: Pick<Zawodnik, "id" | "kraj" | "realny" | "wiek"> & { obywatelstwo2?: string }): string | undefined {
  if (!z.kraj || z.kraj === "Polska") return drugieObywatelstwo(z);
  return drugieObywatelstwo(z) === "Polska" ? z.kraj : undefined;
}

/** Czy zawodnik może grać dla Polski: obywatel polski, który nie związał się na stałe z inną federacją
 *  (`federacja` — federacja wybrana/obowiązująca po oficjalnym meczu; brak = jeszcze nie wybrał). */
export function kwalifikujeDoPolski(z: Pick<Zawodnik, "id" | "kraj" | "realny" | "wiek"> & { obywatelstwo2?: string; federacja?: string }): boolean {
  if (!maObywatelstwoPolskie(z)) return false;
  return !z.federacja || z.federacja === "Polska";
}

/** Występy w kadrach obcej federacji (prowadzone przez ten moduł dla zawodników z podwójnym obywatelstwem). */
export interface KadraObca { kraj: string; mlodziezowe: number; meczeA: number; meczeAPo21: number; turniejFinalowy: boolean; ostatniASezon?: number }

/** Warunki jednorazowej zmiany federacji (RGAS FIFA art. 9 ust. 2). Zwraca null, gdy zmiana jest możliwa,
 *  albo powód odmowy (tekst do wiadomości, bez numerów przepisów). */
export function przeszkodaZmianyFederacji(z: Pick<Zawodnik, "id" | "kraj" | "realny" | "wiek"> & { obywatelstwo2?: string; federacja?: string; zmianaFederacji?: { z: string; na: string; sezon: number }; kadraObca?: KadraObca }, na: string, sezon: number): string | null {
  const obyw = [z.kraj || "Polska", drugieObywatelstwo(z)].filter(Boolean);
  if (!obyw.includes(na)) return `nie ma obywatelstwa kraju (${na})`;
  if (z.zmianaFederacji) return "już raz zmieniał federację — przepisy FIFA pozwalają na to tylko jeden raz";
  const k = z.kadraObca;
  if (!k || k.meczeA === 0) return null; // tylko kadry młodzieżowe (albo żadnych oficjalnych meczów) — zmiana dozwolona
  if (k.meczeA > 3) return `zagrał już ${k.meczeA} oficjalne mecze w pierwszej reprezentacji (limit to 3)`;
  if (k.meczeAPo21 > 0) return "grał w pierwszej reprezentacji już po ukończeniu 21 lat";
  if (k.turniejFinalowy) return "wystąpił w turnieju finałowym mistrzostw świata lub kontynentu";
  if (k.ostatniASezon != null && sezon - k.ostatniASezon < 3) return `od ostatniego meczu w pierwszej reprezentacji nie minęły 3 lata (może złożyć wniosek od ${k.ostatniASezon + 3})`;
  return null;
}
