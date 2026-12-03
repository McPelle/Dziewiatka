// WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źródłowe, potem ponowne uruchomienie).
// Rejestr województw dodanych generatorem (bez importów modułów gry — bezpieczny dla cykli). Wpięty w: engine/zpn.ts,
// engine/regiony.ts, engine/kalendarz.ts, engine/regulyZpn.ts, engine/region.ts, engine/ppZpn.ts, engine/zmiany.ts,
// data/nazwyLigOficjalne.ts, ui/NowaGra.tsx, ui/PrzegladLig.tsx (haki opisane w scripts/wojewodztwa/README.md).
export type KodZpnGen = "PKR" | "SWK";
export type RegionZpnGen = "podkarpackie" | "swietokrzyskie";
export interface WojGen { woj: string; prefiks: string; etykieta: string; kod: KodZpnGen; region: RegionZpnGen; najnizsza: string; barwy: [string, string]; sasiad?: string; sasiadNazwa?: [string, string]; zawody?: string[]; praca?: string[] }
export const WOJ_GEN: WojGen[] = [
  { woj: "podkarpackie", prefiks: "Podkarpackie", etykieta: "Podkarpackie", kod: "PKR", region: "podkarpackie", najnizsza: "klasa B", barwy: ["#1d5b3a", "#f2c200"], sasiad: "Ukraina", sasiadNazwa: ["Ukrainy", "ukraińskim"], zawody: ["mechanik lotniczy", "pracownik rafinerii", "hutnik szkła", "rolnik"], praca: ["w zakładach lotniczych", "w rafinerii", "w hucie szkła", "w przetwórni mleka", "w fabryce mebli"] },
  { woj: "świętokrzyskie", prefiks: "Świętokrzyskie", etykieta: "Świętokrzyskie", kod: "SWK", region: "swietokrzyskie", najnizsza: "klasa B", barwy: ["#1f5aa6", "#f2c200"], zawody: ["pracownik kamieniołomu", "pracownik cementowni", "sadownik", "rolnik"], praca: ["w kamieniołomie", "w cementowni", "w zakładzie wapienniczym", "w sadzie owocowym", "w odlewni"] },
];

/** Dane ZPN w formacie engine/zpn.ts (DaneZpn). Źródła regulaminów w komentarzach; braki — w raporcie generatora. */
export const ZPN_GEN = {
  // Regulamin Rozgrywek Podkarpackiego ZPN 2026/27: § 17 (młodzieżowiec — obywatel polski lub szkolony w PZPN, rocznik 2006+: IV liga i okręgowa po 1), § 16 (spoza UE: IV liga 3, niższe 2), wymiany seniorów — 8 zawodników; baraże o IV ligę — mecze, dogrywka i karne. Dogrywka w pucharze — regulamin PP nie analizowany (przyjęto: finał). Puchar: etap podokręgów — remis → od razu karne; półfinały i finał wojewódzki — dogrywka i karne (Regulamin WPP 2026/27, pkt 4.2–4.3).
  PKR: { kod: "PKR" as const, region: "podkarpackie" as const, woj: "podkarpackie", prefiksy: ["Podkarpackie"], wzorLigi: /(liga|—) podkarpacka/i, mian: "Podkarpacki ZPN", dop: "Podkarpackiego ZPN", skrot: "PZPN Rzeszów", przymiotnik: "Podkarpacka", pucharKrotki: "Puchar Polski na szczeblu Podkarpackiego ZPN", okregi: ["Rzeszów", "Dębica", "Jarosław", "Krosno", "Stalowa Wola"], mlodziezowcy: {"IV": 1, "OKR": 1, "A": 0, "B": 0}, spozaUE: {"IV": 3, "OKR": 2, "A": 2, "B": 2}, zmiany: {"IV": 8, "OKR": 8, "A": 8, "B": 8}, dogrywkaPuchar: "od18", dogrywkaBaraz: true, rundyWojewodzkie: ["Półfinał", "Finał"] },
  // ŚZPN: puchar — regulamin PP ŚZPN 2025/26 §5 (obowiązkowo III/IV liga i okręgowa, 1 zawodnik spoza UE na boisku, bez obowiązku młodzieżowca), §10 (do półfinałów od razu karne, finał — dogrywka); baraże o okręgówkę — kom. 24/2024-25 (dogrywka i karne, 5 zmian, 1 młodzieżowiec). Młodzieżowcy/zmiany/spoza UE w lidze 2026/27 — PRZYJĘTO wg baraży 2024/25 (regulamin 2026/27 niedostępny).
  SWK: { kod: "SWK" as const, region: "swietokrzyskie" as const, woj: "świętokrzyskie", prefiksy: ["Świętokrzyskie"], wzorLigi: /(liga|—) świętokrzyska/i, mian: "Świętokrzyski ZPN", dop: "Świętokrzyskiego ZPN", skrot: "ŚZPN", przymiotnik: "Świętokrzyska", pucharKrotki: "Puchar Polski na szczeblu ŚZPN", okregi: ["Kielce", "Sandomierz"], mlodziezowcy: {"IV": 1, "OKR": 1, "A": 0, "B": 0}, spozaUE: {"IV": 1, "OKR": 1, "A": 1, "B": 1}, zmiany: {"IV": 5, "OKR": 5, "A": 5, "B": 5}, dogrywkaPuchar: "final", dogrywkaBaraz: true },
};

/** Kalendarz szczebli: start jesieni/wiosny z terminarzy regiowyniki.pl 2026/27; urlopy/przygotowania — typowy rytm szczebla. */
export const KAL_GEN: { re: RegExp; k: { startJesien: [number, number]; startWiosna: [number, number]; urlopLato: number; urlopZima: number; przygLato: number; przygZima: number } }[] = [
  { re: /iv liga podkarpacka/i, k: { startJesien: [8, 7], startWiosna: [3, 7], urlopLato: 28, urlopZima: 64, przygLato: 30, przygZima: 52 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /okręgowa — podkarpacka/i, k: { startJesien: [8, 14], startWiosna: [3, 7], urlopLato: 30, urlopZima: 66, przygLato: 30, przygZima: 50 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /klasa a — podkarpacka/i, k: { startJesien: [8, 22], startWiosna: [3, 21], urlopLato: 35, urlopZima: 74, przygLato: 28, przygZima: 47 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /klasa b — podkarpacka/i, k: { startJesien: [8, 29], startWiosna: [3, 21], urlopLato: 42, urlopZima: 98, przygLato: 28, przygZima: 42 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /iv liga świętokrzyska/i, k: { startJesien: [8, 8], startWiosna: [3, 7], urlopLato: 28, urlopZima: 64, przygLato: 30, przygZima: 52 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /okręgowa — świętokrzyska/i, k: { startJesien: [8, 15], startWiosna: [3, 7], urlopLato: 30, urlopZima: 66, przygLato: 30, przygZima: 50 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /klasa a — świętokrzyska/i, k: { startJesien: [8, 23], startWiosna: [3, 21], urlopLato: 35, urlopZima: 74, przygLato: 28, przygZima: 47 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
  { re: /klasa b — świętokrzyska/i, k: { startJesien: [8, 23], startWiosna: [3, 21], urlopLato: 42, urlopZima: 98, przygLato: 28, przygZima: 42 } }, // wiosna 2027 jeszcze bez terminarza — typowy start
];

type Baraz = { od: number; do: number; format: "mecz" | "dwumecz" | "turniej"; dogrywka: boolean; uczestnikow: number; awansuje: number; vsWyzsza?: "przedostatni" | "pierwszySpadkowy" | "ostatniUtrzymany" | [number, number] };
type Regula = { awans: number; spadekMin: number; opis: string; baraz?: Baraz };
/** Regulaminy awansów/spadków (klucz `KOD:górna>dolna`, jak w engine/regulyZpn.ts). */
export const REGULY_GEN: Record<string, { domyslna: Regula; podokregi?: [RegExp, Regula][] }> = {
  "PKR:IV>OKR": { domyslna: {"awans": 1, "spadekMin": 4, "opis": "Mistrzowie 5 okręgówek (podokręgów) awansują + zwycięzca baraży 4 najlepszych wicemistrzów (półfinały 1–4, 2–3 i finał, jeden mecz, dogrywka i karne); z IV ligi spadają bazowo 14.–18., a liczba spadkowiczów rośnie o spadki z III ligi i maleje przy awansie wicemistrza przez baraże PZPN — co najmniej 15.–18. (Regulamin Podkarpackiego ZPN 2026/27, IV liga ust. 6 pkt 2–3).", "baraz": {"od": 2, "do": 2, "format": "turniej", "dogrywka": true, "uczestnikow": 4, "awansuje": 1}} },
  "PKR:OKR>A": { domyslna: {"awans": 1, "spadekMin": 3, "opis": "Mistrzowie grup klasy A awansują do okręgówki swojego podokręgu (Krosno: 1 z grupy; Rzeszów: 1.–2.); z okręgówki spadają 14.–16. (Rzeszów: uchwała podokręgu pkt 6; liczba może wzrosnąć przy spadkach z IV ligi)."}, podokregi: [[/Rzeszów/, {"awans": 2, "spadekMin": 3, "opis": "Podokręg Rzeszów: z klas A I–III awansują 1.–2. (A III → okręgowa Stalowa Wola); z okręgówki spadają 14.–16. (uchwała Podokręgu Rzeszów 2026/27, pkt 6, 12–14)."}]] },
  "PKR:A>B": { domyslna: {"awans": 1, "spadekMin": 2, "opis": "Mistrzowie grup klasy B awansują (Krosno: po 1 z grupy + baraż przy nierównych grupach; Dębica: mistrzowie B1, B2 + baraż)."}, podokregi: [[/Rzeszów/, {"awans": 2, "spadekMin": 2, "opis": "Podokręg Rzeszów: z B I–IV awansują 1.–2., z B V–VII — 1.–5. (nowa grupa A IV); z A I–II spadają 13.–14. (uchwała Podokręgu Rzeszów, pkt 12–19)."}]] },
  "SWK:IV>OKR": { domyslna: {"awans": 1, "spadekMin": 0, "opis": "Mistrz Świętokrzyskiej Klasy Okręgowej awansuje do KEEZA 4 Ligi (jedna grupa okręgowa); liczba spadkowiczów z IV ligi zależy od spadków z III ligi gr. IV i awansu wicemistrza przez baraże PZPN (tak, by liga liczyła 18 drużyn; regulamin ŚZPN 2026/27 niedostępny)."} },
  "SWK:OKR>A": { domyslna: {"awans": 1, "spadekMin": 3, "opis": "Mistrzowie 3 grup klasy A awansują; drużyny z kolejnych miejsc grają baraż (półfinały i finał, remis → dogrywka i karne) o 1 miejsce w okręgówce (kom. WG ŚZPN 24/2024-25).", "baraz": {"od": 2, "do": 2, "format": "turniej", "dogrywka": true, "uczestnikow": 4, "awansuje": 1}} },
  "SWK:A>B": { domyslna: {"awans": 1, "spadekMin": 2, "opis": "Mistrz grupy klasy B awansuje do klasy A swojego podokręgu (Kielce / Sandomierz); spadek z klasy A zmienny."} },
};

/** Oficjalne nazwy rozgrywek (sponsor tytularny, numeracja grup) — wg komunikatów ZPN wskazanych w konfiguracji. */
export const NAZWY_GEN: Record<string, string> = {
  "IV liga podkarpacka": "IV liga podkarpacka",
  "Klasa okręgowa — podkarpacka (Dębica)": "Klasa Okręgowa — Podokręg Dębica",
  "Klasa okręgowa — podkarpacka (Jarosław)": "Klasa Okręgowa — Podokręg Jarosław",
  "Klasa okręgowa — podkarpacka (Krosno)": "Klasa Okręgowa — Podokręg Krosno",
  "Klasa okręgowa — podkarpacka (Rzeszów)": "Klasa Okręgowa — Podokręg Rzeszów",
  "Klasa okręgowa — podkarpacka (Stalowa Wola)": "Klasa Okręgowa — Podokręg Stalowa Wola",
  "Klasa A — podkarpacka (Dębica)": "Klasa A — Podokręg Dębica",
  "Klasa A — podkarpacka (Jarosław I)": "Klasa A Grupa 1 — Podokręg Jarosław",
  "Klasa A — podkarpacka (Jarosław II (Przemyśl))": "Klasa A Grupa 2 — Podokręg Jarosław",
  "Klasa A — podkarpacka (Jarosław III (Przeworsk))": "Klasa A Grupa 3 — Podokręg Jarosław",
  "Klasa A — podkarpacka (Jarosław IV (Lubaczów))": "Klasa A Grupa 4 — Podokręg Jarosław",
  "Klasa A — podkarpacka (Krosno I)": "Klasa A Grupa 1 — Podokręg Krosno",
  "Klasa A — podkarpacka (Krosno II)": "Klasa A Grupa 2 — Podokręg Krosno",
  "Klasa A — podkarpacka (Krosno III)": "Klasa A Grupa 3 — Podokręg Krosno",
  "Klasa A — podkarpacka (Rzeszów I)": "Klasa A Grupa 1 — Podokręg Rzeszów",
  "Klasa A — podkarpacka (Rzeszów II (Łańcut))": "Klasa A Grupa 2 — Podokręg Rzeszów",
  "Klasa A — podkarpacka (Rzeszów III (Mielec))": "Klasa A Grupa 3 — Podokręg Rzeszów",
  "Klasa A — podkarpacka (Stalowa Wola I)": "Klasa A Grupa 1 — Podokręg Stalowa Wola",
  "Klasa A — podkarpacka (Stalowa Wola II)": "Klasa A Grupa 2 — Podokręg Stalowa Wola",
  "Klasa B — podkarpacka (Dębica I)": "Klasa B Grupa 1 — Podokręg Dębica",
  "Klasa B — podkarpacka (Dębica II)": "Klasa B Grupa 2 — Podokręg Dębica",
  "Klasa B — podkarpacka (Jarosław I)": "Klasa B Grupa 1 — Podokręg Jarosław",
  "Klasa B — podkarpacka (Krosno I)": "Klasa B Grupa 1 — Podokręg Krosno",
  "Klasa B — podkarpacka (Krosno II)": "Klasa B Grupa 2 — Podokręg Krosno",
  "Klasa B — podkarpacka (Krosno III)": "Klasa B Grupa 3 — Podokręg Krosno",
  "Klasa B — podkarpacka (Krosno IV)": "Klasa B Grupa 4 — Podokręg Krosno",
  "Klasa B — podkarpacka (Krosno V)": "Klasa B Grupa 5 — Podokręg Krosno",
  "Klasa B — podkarpacka (Jarosław II (Przemyśl))": "Klasa B Grupa 2 — Podokręg Jarosław",
  "Klasa B — podkarpacka (Jarosław III (Przeworsk))": "Klasa B Grupa 3 — Podokręg Jarosław",
  "Klasa B — podkarpacka (Jarosław IV (Lubaczów))": "Klasa B Grupa 4 — Podokręg Jarosław",
  "Klasa B — podkarpacka (Rzeszów I)": "Klasa B Grupa 1 — Podokręg Rzeszów",
  "Klasa B — podkarpacka (Rzeszów II (Strzyżów))": "Klasa B Grupa 2 — Podokręg Rzeszów",
  "Klasa B — podkarpacka (Rzeszów III (Łańcut))": "Klasa B Grupa 3 — Podokręg Rzeszów",
  "Klasa B — podkarpacka (Rzeszów IV (Łańcut))": "Klasa B Grupa 4 — Podokręg Rzeszów",
  "Klasa B — podkarpacka (Rzeszów V (Mielec))": "Klasa B Grupa 5 — Podokręg Rzeszów",
  "Klasa B — podkarpacka (Rzeszów VI (Mielec))": "Klasa B Grupa 6 — Podokręg Rzeszów",
  "Klasa B — podkarpacka (Rzeszów VII (Kolbuszowa))": "Klasa B Grupa 7 — Podokręg Rzeszów",
  "Klasa B — podkarpacka (Stalowa Wola I)": "Klasa B Grupa 1 — Podokręg Stalowa Wola",
  "Klasa B — podkarpacka (Stalowa Wola II)": "Klasa B Grupa 2 — Podokręg Stalowa Wola",
  "Klasa B — podkarpacka (Stalowa Wola III)": "Klasa B Grupa 3 — Podokręg Stalowa Wola",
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
  PKR: {"gazeta": "Nowiny", "tv": "TVP3 Rzeszów", "radio": "Polskie Radio Rzeszów", "portal": "nowiny24.pl"},
  SWK: {"gazeta": "Echo Dnia", "tv": "TVP3 Kielce", "radio": "Radio Kielce", "portal": "echodnia.eu"},
};
export const BRANZE_GEN: Record<string, string[]> = {
  PKR: ["zakład lotniczy", "huta szkła", "rafineria", "przetwórnia mleka", "producent mebli", "firma transportowa"],
  SWK: ["kamieniołom", "cementownia", "zakład wapienniczy", "sad owocowy", "uzdrowisko", "odlewnia"],
};
export const PP_GEN: Record<string, any> = {
  PKR: {"obow": ["III", "IV"], "dobr": ["OKR", "A", "B"], "nz": true, "etapI": "podokreg", "kwotaInne": 1, "warstwy": [["NZ", "B"], ["A"], ["OKR"], ["IV", "III"]], "rundyII": ["Półfinał", "Finał"], "dogI": false, "dogIIod": 0, "nazwaEtapuI": "etap podokręgów (Jarosław, Krosno, Rzeszów-Dębica, Stalowa Wola)", "zmiany": 8, "zrodlo": "Regulamin rozgrywek o Wojewódzki Puchar Polski 2026/27 (Regulamin Rozgrywek Podkarpackiego ZPN, s. 79–81): obowiązkowo III i IV liga (pkt 3.1), etap I w podokręgach — remis → karne (4.2), etap wojewódzki — dogrywka i karne (4.3), 8 zmian (5.3), gospodarz niższa klasa (5.2)"},
  SWK: {"obow": ["III", "IV", "OKR"], "dobr": ["A", "B"], "nz": true, "etapI": "woj", "rozmiarII": 16, "warstwy": [["NZ", "B"], ["A"], ["OKR"], ["IV", "III"]], "rundyII": ["1/8 finału", "Ćwierćfinał", "Półfinał", "Finał"], "dogI": false, "dogIIod": 3, "nazwaEtapuI": "rundy I–IV (drabinka wojewódzka)", "zmiany": 5, "zrodlo": "Regulamin PP ŚZPN 2025/26 (projekt z 28.07.2025) §5–§10; rundy I–IV wg terminarza regiowyniki.pl 2026/27"},
};
export const ZMIANY_GEN: Record<string, any> = {
  PKR: {"IV": 8, "OKR": 8, "A": 8, "B": 8, "zrodlo": "Regulamin Rozgrywek Podkarpackiego ZPN 2026/27 — 8 wymian w rozgrywkach seniorów"},
  SWK: {"IV": 5, "OKR": 5, "A": 5, "B": 5, "zrodlo": "ŚZPN — przyjęto 5 (jak w barażach 2024/25, kom. 24/2024-25); regulamin 2026/27 niedostępny"},
};
export const ZMIANY_PUCHAR_GEN: Record<string, any> = {
  PKR: {"limit": 8, "dogr": 0, "zrodlo": "Regulamin WPP Podkarpackiego ZPN 2026/27, pkt 5.3"},
  SWK: {"limit": 5, "dogr": 0, "zrodlo": "Regulamin PP ŚZPN 2025/26 — przyjęto 5 zmian"},
};
export const GWARA_GEN: Record<string, string[]> = {
};
