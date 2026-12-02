// WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źródłowe, potem ponowne uruchomienie).
// Rejestr województw dodanych generatorem (bez importów modułów gry — bezpieczny dla cykli). Wpięty w: engine/zpn.ts,
// engine/regiony.ts, engine/kalendarz.ts, engine/regulyZpn.ts, engine/region.ts, engine/ppZpn.ts, engine/zmiany.ts,
// data/nazwyLigOficjalne.ts, ui/NowaGra.tsx, ui/PrzegladLig.tsx (haki opisane w scripts/wojewodztwa/README.md).
export type KodZpnGen = "SWK";
export type RegionZpnGen = "swietokrzyskie";
export interface WojGen { woj: string; prefiks: string; etykieta: string; kod: KodZpnGen; region: RegionZpnGen; najnizsza: string; barwy: [string, string]; sasiad?: string }
export const WOJ_GEN: WojGen[] = [
  { woj: "świętokrzyskie", prefiks: "Świętokrzyskie", etykieta: "Świętokrzyskie", kod: "SWK", region: "swietokrzyskie", najnizsza: "klasa B", barwy: ["#1f5aa6", "#f2c200"] },
];

/** Dane ZPN w formacie engine/zpn.ts (DaneZpn). Źródła regulaminów w komentarzach; braki — w raporcie generatora. */
export const ZPN_GEN = {
  // ŚZPN: puchar — regulamin PP ŚZPN 2025/26 §5 (obowiązkowo III/IV liga i okręgowa, 1 zawodnik spoza UE na boisku, bez obowiązku młodzieżowca), §10 (do półfinałów od razu karne, finał — dogrywka); baraże o okręgówkę — kom. 24/2024-25 (dogrywka i karne, 5 zmian, 1 młodzieżowiec). Młodzieżowcy/zmiany/spoza UE w lidze 2026/27 — PRZYJĘTO wg baraży 2024/25 (regulamin 2026/27 niedostępny).
  SWK: { kod: "SWK" as const, region: "swietokrzyskie" as const, woj: "świętokrzyskie", prefiksy: ["Świętokrzyskie"], wzorLigi: /(liga|—) świętokrzyska/i, mian: "Świętokrzyski ZPN", dop: "Świętokrzyskiego ZPN", skrot: "ŚZPN", przymiotnik: "Świętokrzyska", pucharKrotki: "Puchar Polski na szczeblu ŚZPN", okregi: ["Kielce", "Sandomierz"], mlodziezowcy: {"IV": 1, "OKR": 1, "A": 0, "B": 0}, spozaUE: {"IV": 1, "OKR": 1, "A": 1, "B": 1}, zmiany: {"IV": 5, "OKR": 5, "A": 5, "B": 5}, dogrywkaPuchar: "final", dogrywkaBaraz: true },
};

/** Kalendarz szczebli: start jesieni/wiosny z terminarzy regiowyniki.pl 2026/27; urlopy/przygotowania — typowy rytm szczebla. */
export const KAL_GEN: { re: RegExp; k: { startJesien: [number, number]; startWiosna: [number, number]; urlopLato: number; urlopZima: number; przygLato: number; przygZima: number } }[] = [
  { re: /iv liga świętokrzyska/i, k: { startJesien: [8, 8], startWiosna: [3, 7], urlopLato: 28, urlopZima: 64, przygLato: 30, przygZima: 52 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /okręgowa — świętokrzyska/i, k: { startJesien: [8, 15], startWiosna: [3, 7], urlopLato: 30, urlopZima: 66, przygLato: 30, przygZima: 50 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /klasa a — świętokrzyska/i, k: { startJesien: [8, 23], startWiosna: [3, 21], urlopLato: 35, urlopZima: 74, przygLato: 28, przygZima: 47 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /klasa b — świętokrzyska/i, k: { startJesien: [8, 23], startWiosna: [3, 21], urlopLato: 42, urlopZima: 98, przygLato: 28, przygZima: 42 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
];

type Baraz = { od: number; do: number; format: "mecz" | "dwumecz" | "turniej"; dogrywka: boolean; uczestnikow: number; awansuje: number; vsWyzsza?: "przedostatni" | "pierwszySpadkowy" | "ostatniUtrzymany" | [number, number] };
type Regula = { awans: number; spadekMin: number; opis: string; baraz?: Baraz };
/** Regulaminy awansów/spadków (klucz `KOD:górna>dolna`, jak w engine/regulyZpn.ts). */
export const REGULY_GEN: Record<string, { domyslna: Regula; podokregi?: [RegExp, Regula][] }> = {
  "SWK:IV>OKR": { domyslna: {"awans": 1, "spadekMin": 3, "opis": "Mistrz Świętokrzyskiej Klasy Okręgowej awansuje do KEEZA 4 Ligi (jedna grupa okręgowa); liczba spadkowiczów zależna od spadków z III ligi gr. IV (regulamin 2026/27 niedostępny)."} },
  "SWK:OKR>A": { domyslna: {"awans": 1, "spadekMin": 3, "opis": "Mistrzowie 3 grup klasy A awansują; drużyny z kolejnych miejsc grają baraż (półfinały i finał, remis → dogrywka i karne) o 1 miejsce w okręgówce (kom. WG ŚZPN 24/2024-25).", "baraz": {"od": 2, "do": 2, "format": "turniej", "dogrywka": true, "uczestnikow": 4, "awansuje": 1}} },
  "SWK:A>B": { domyslna: {"awans": 1, "spadekMin": 2, "opis": "Mistrz grupy klasy B awansuje do klasy A swojego podokręgu (Kielce / Sandomierz); spadek z klasy A zmienny."} },
};

/** Oficjalne nazwy rozgrywek (sponsor tytularny, numeracja grup) — wg komunikatów ZPN wskazanych w konfiguracji. */
export const NAZWY_GEN: Record<string, string> = {
  "IV liga świętokrzyska": "KEEZA 4 Liga Świętokrzyska",
  "Klasa okręgowa — świętokrzyska": "Świętokrzyska KEEZA Klasa Okręgowa",
  "Klasa A — świętokrzyska (Kielce I)": "Świętokrzyska KEEZA Klasa A, Grupa 1 (Kielce I)",
  "Klasa A — świętokrzyska (Kielce II)": "Świętokrzyska KEEZA Klasa A, Grupa 2 (Kielce II)",
  "Klasa A — świętokrzyska (Sandomierz)": "Świętokrzyska KEEZA Klasa A, Grupa 3 (Sandomierz)",
  "Klasa B — świętokrzyska (Kielce I)": "Świętokrzyska KEEZA Klasa B (Kielce I)",
  "Klasa B — świętokrzyska (Kielce II)": "Świętokrzyska KEEZA Klasa B (Kielce II)",
  "Klasa B — świętokrzyska (Sandomierz)": "Świętokrzyska KEEZA Klasa B (Sandomierz)",
};

export const MEDIA_GEN: Record<string, { gazeta: string; tv: string; radio: string; portal: string }> = {
  SWK: {"gazeta": "Echo Dnia", "tv": "TVP3 Kielce", "radio": "Radio Kielce", "portal": "echodnia.eu"},
};
export const BRANZE_GEN: Record<string, string[]> = {
  SWK: ["kamieniołom", "cementownia", "zakład wapienniczy", "sad owocowy", "uzdrowisko", "odlewnia"],
};
export const PP_GEN: Record<string, any> = {
  SWK: {"obow": ["III", "IV", "OKR"], "dobr": ["A", "B"], "nz": true, "etapI": "woj", "rozmiarII": 16, "warstwy": [["NZ", "B"], ["A"], ["OKR"], ["IV", "III"]], "rundyII": ["1/8 finału", "Ćwierćfinał", "Półfinał", "Finał"], "dogI": false, "dogIIod": 3, "nazwaEtapuI": "rundy I–IV (drabinka wojewódzka)", "zmiany": 5, "zrodlo": "Regulamin PP ŚZPN 2025/26 (projekt z 28.07.2025) §5–§10; rundy I–IV wg terminarza regiowyniki.pl 2026/27"},
};
export const ZMIANY_GEN: Record<string, any> = {
  SWK: {"IV": 5, "OKR": 5, "A": 5, "B": 5, "zrodlo": "ŚZPN — przyjęto 5 (jak w barażach 2024/25, kom. 24/2024-25); regulamin 2026/27 niedostępny"},
};
export const ZMIANY_PUCHAR_GEN: Record<string, any> = {
  SWK: {"limit": 5, "dogr": 0, "zrodlo": "Regulamin PP ŚZPN 2025/26 — przyjęto 5 zmian"},
};
export const GWARA_GEN: Record<string, string[]> = {
};
