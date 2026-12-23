// Rejestr wojewódzkich związków piłki nożnej (ZPN) dostępnych w grze — jedno miejsce na regulaminy i nazwy,
// z którego korzystają puchar regionalny, baraże, limity zmian, zgłoszenia, sędziowie, juniorzy, logo i mapa.
// Przepisy meczowe 2026/27 (młodzieżowiec, cudzoziemcy, zmiany): regulaminy rozgrywek seniorów ZPN — POM art. 15/18/28,
// K-PZPN § 16–17/26, ZZPN § 7–8/13/15, MZPN § 7/9–10/14/16, WMZPN § 35–36/45, Podlaski ZPN § 12–13/20.
// Rozpoznanie po nazwie ścieżki (np. „Kujawsko-Pomorskie — Toruń I") albo po nazwach lig świata gry.
import type { StanGry } from "./types";

import { ZPN_GEN, type KodZpnGen, type RegionZpnGen } from "../data/wojewodztwaGen";
export type KodZpn = "MZPN" | "POM" | "ZZPN" | "KP" | "WM" | "POD" | "LUB" | "OPO" | "DOL" | "SLA" | KodZpnGen;
export type RegionZpn = "malopolskie" | "pomorskie" | "zachodniopomorskie" | "kujawsko-pomorskie" | "warminsko-mazurskie" | "podlaskie" | "lubuskie" | "opolskie" | "dolnoslaskie" | "slaskie" | RegionZpnGen;

export interface DaneZpn {
  kod: KodZpn;
  region: RegionZpn;
  woj: string;                 // nazwa województwa (jak w engine/regiony.ts)
  prefiksy: string[];          // początek nazwy ścieżki
  wzorLigi: RegExp;            // rozpoznanie po nazwach lig (IV liga i niżej)
  mian: string; dop: string; skrot: string;
  przymiotnik: string;         // do nazw lig juniorów: „Pomorska Liga Juniorów"
  pucharKrotki: string;        // potoczna nazwa pucharu wojewódzkiego
  okregi: string[];            // podokręgi / kolegia sędziowskie
  /** Wymagana liczba młodzieżowców (rocznik 2006 i młodsi w 2026/27) przez cały mecz — regulaminy ZPN 2026/27. */
  mlodziezowcy: { IV: number; OKR: number; A: number; B: number; /** V liga (gdzie jest osobnym szczeblem: Śl. ZPN, Mazowiecki, Wielkopolski) — brak = jak okręgowa */ V?: number };
  /** Młodzieżowiec musi być obywatelem polskim. */
  mlodziezowiecPolak?: boolean;
  /** Limit zawodników spoza UE/EOG jednocześnie na boisku (99 = bez limitu; Ukraińcy nie są liczeni). */
  spozaUE: { IV: number; OKR: number; A: number; B: number };
  /** Limit zmian wg szczebla (99 = zmiany powrotne bez limitu). */
  zmiany: { IV: number; OKR: number; A: number; B: number };
  /** 2.1.25: rezerwowi wpisani do protokołu wg szczebla — TYLKO z regulaminu ZPN (brak = luka, `rezerwowiZpn` podaje wartość
   *  zastępczą z oznaczeniem). Jedno źródło dla zasad zmian (meczNaZywo.zasadyZmian) i ławki (generatorUbioru/lawka). */
  rezerwowi?: { IV: number; OKR: number; A: number; B: number };
  /** Dogrywka w pucharze wojewódzkim: każdy mecz / od 1/8 finału / tylko finał. */
  dogrywkaPuchar: "zawsze" | "od18" | "final" | "nigdy";
  /** Dogrywka w barażach o IV ligę i niżej (inaczej od razu karne). */
  dogrywkaBaraz: boolean;
  /** Baraże o IV ligę i niżej rozgrywane jako dwumecz (mecz i rewanż; pierwszy mecz u drużyny z niższej ligi). */
  barazDwumecz?: boolean;
  /** Rundy etapu wojewódzkiego Pucharu Polski (po etapie podokręgów) — domyślnie 1/8, ćwierćfinał, półfinał, finał. */
  rundyWojewodzkie?: string[];
}

export const ZPN: Record<KodZpn, DaneZpn> = {
  ...(ZPN_GEN as Record<KodZpnGen, DaneZpn>), // Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen
  ZZPN: {
    kod: "ZZPN", region: "zachodniopomorskie", woj: "zachodniopomorskie", prefiksy: ["Zachodniopomorskie"], wzorLigi: /zachodniopomor/i,
    mian: "Zachodniopomorski ZPN", dop: "Zachodniopomorskiego ZPN", skrot: "ZZPN", przymiotnik: "Zachodniopomorska", pucharKrotki: "Puchar Zachodniopomorski",
    okregi: ["Szczecin", "Koszalin", "Stargard", "Kołobrzeg"], mlodziezowcy: { IV: 2, OKR: 1, A: 0, B: 0 }, mlodziezowiecPolak: true, spozaUE: { IV: 2, OKR: 2, A: 2, B: 2 }, zmiany: { IV: 7, OKR: 7, A: 7, B: 99 }, dogrywkaPuchar: "final", dogrywkaBaraz: false,
  },
  KP: {
    kod: "KP", region: "kujawsko-pomorskie", woj: "kujawsko-pomorskie", prefiksy: ["Kujawsko-Pomorskie"], wzorLigi: /kujawsko/i,
    mian: "Kujawsko-Pomorski ZPN", dop: "Kujawsko-Pomorskiego ZPN", skrot: "K-PZPN", przymiotnik: "Kujawsko-Pomorska", pucharKrotki: "Puchar Kujawsko-Pomorski",
    okregi: ["Bydgoszcz", "Toruń", "Włocławek", "Grudziądz"], mlodziezowcy: { IV: 1, OKR: 1, A: 0, B: 0 }, spozaUE: { IV: 2, OKR: 2, A: 2, B: 2 }, zmiany: { IV: 5, OKR: 7, A: 7, B: 7 }, dogrywkaPuchar: "od18", dogrywkaBaraz: true,
  },
  WM: {
    kod: "WM", region: "warminsko-mazurskie", woj: "warmińsko-mazurskie", prefiksy: ["Warmińsko-Mazurskie"], wzorLigi: /warmi[ńn]sko/i,
    mian: "Warmińsko-Mazurski ZPN", dop: "Warmińsko-Mazurskiego ZPN", skrot: "WMZPN", przymiotnik: "Warmińsko-Mazurska", pucharKrotki: "Wojewódzki Puchar Polski WMZPN",
    // regulamin WMZPN 2026/27: IV liga 7 zmian, okręgowa i A klasa 9, B klasa — zmiany powrotne; WPP: rundy I, II i 1/16 od razu karne,
    // od 1/8 dogrywka; baraże (mecz i rewanż) — dogrywka i karne
    okregi: ["Olsztyn", "Elbląg", "Ełk"], mlodziezowcy: { IV: 2, OKR: 2, A: 1, B: 0 }, spozaUE: { IV: 2, OKR: 2, A: 2, B: 2 }, zmiany: { IV: 7, OKR: 9, A: 9, B: 99 }, dogrywkaPuchar: "od18", dogrywkaBaraz: true, barazDwumecz: true,
  },
  POD: {
    kod: "POD", region: "podlaskie", woj: "podlaskie", prefiksy: ["Podlaskie"], wzorLigi: /podlask/i,
    mian: "Podlaski ZPN", dop: "Podlaskiego ZPN", skrot: "PZPN Białystok", przymiotnik: "Podlaska", pucharKrotki: "Wojewódzki Puchar Polski Podlaskiego ZPN",
    // regulamin Podlaskiego ZPN 2026/27: IV liga 5 zmian, okręgowa i A klasa 6 (bez zmian powrotnych); puchar — dogrywka i karne
    // w każdej rundzie; baraże (dwumecz) — dogrywka i karne. Brak klasy B.
    okregi: ["Białystok", "Łomża", "Suwałki"], mlodziezowcy: { IV: 2, OKR: 2, A: 1, B: 0 }, spozaUE: { IV: 3, OKR: 3, A: 3, B: 3 }, zmiany: { IV: 5, OKR: 6, A: 6, B: 6 }, dogrywkaPuchar: "zawsze", dogrywkaBaraz: true, barazDwumecz: true,
  },
  LUB: {
    kod: "LUB", region: "lubuskie", woj: "lubuskie", prefiksy: ["Lubuskie"], wzorLigi: /lubusk/i,
    mian: "Lubuski ZPN", dop: "Lubuskiego ZPN", skrot: "LZPN", przymiotnik: "Lubuska", pucharKrotki: "Puchar Polski na szczeblu Lubuskiego ZPN",
    // regulamin LZPN 2026/27 (Uchwała 26/2026): młodzieżowiec (rocznik 2006+, obywatel polski) tylko w IV lidze — art. 7 § 9 ust. 1;
    // spoza UE maks. 3 na boisku (Ukraińcy nie liczeni) — art. 7 § 10 ust. 9–10; zmiany: 6, klasa B — powrotne — art. 13 § 16 ust. 18;
    // puchar (Uchwała 3/2026): runda wstępna i I — od razu karne, od 1/8 dogrywka 2×15 i karne; baraże o III ligę — uchwała PZPN VI/85.
    okregi: ["Gorzów Wlkp.", "Zielona Góra", "Krosno Odrzańskie", "Nowa Sól", "Świebodzin", "Żagań", "Żary"], mlodziezowcy: { IV: 1, OKR: 0, A: 0, B: 0 }, mlodziezowiecPolak: true, spozaUE: { IV: 3, OKR: 3, A: 3, B: 3 }, zmiany: { IV: 6, OKR: 6, A: 6, B: 99 }, dogrywkaPuchar: "od18", dogrywkaBaraz: false,
    // ławka: 9 rezerwowych + 7 osób funkcyjnych — Regulamin rozgrywek IV ligi i niższych klas LZPN 2025/26 (2026/27: brak odczytu — luka)
    rezerwowi: { IV: 9, OKR: 9, A: 9, B: 9 },
  },
  OPO: {
    kod: "OPO", region: "opolskie", woj: "opolskie", prefiksy: ["Opolskie"], wzorLigi: /(^|[^łl])opolsk/i,
    mian: "Opolski ZPN", dop: "Opolskiego ZPN", skrot: "OZPN", przymiotnik: "Opolska", pucharKrotki: "Wojewódzki Puchar Polski OZPN",
    // regulamin OZPN 2026/27 (Uchwała 14/2026): brak obowiązku młodzieżowca; spoza UE maks. 3 na boisku, Ukraińcy nie liczeni — § 11 ust. 17;
    // zmiany: IV liga i okręgowa 6, klasa A 7, klasa B powrotne — § 22; WPP (etap wojewódzki): każdy mecz — dogrywka 2×15 i karne
    // (regulamin PP OZPN § 5 ust. 5); baraż 13. drużyn okręgowej — dwumecz, dogrywka i karne (§ 21, § 57–58). OZPN nie ma podokręgów —
    // Kolegium Sędziów działa w regionach: Opole, Kluczbork, Nysa, Kędzierzyn-Koźle.
    okregi: ["Opole", "Kluczbork", "Nysa", "Kędzierzyn-Koźle"], mlodziezowcy: { IV: 0, OKR: 0, A: 0, B: 0 }, spozaUE: { IV: 3, OKR: 3, A: 3, B: 3 }, zmiany: { IV: 6, OKR: 6, A: 7, B: 99 }, dogrywkaPuchar: "zawsze", dogrywkaBaraz: true, barazDwumecz: true,
  },
  DOL: {
    kod: "DOL", region: "dolnoslaskie", woj: "dolnośląskie", prefiksy: ["Dolnośląskie"], wzorLigi: /dolno[śs]l[ąa]sk|DZPN/i,
    mian: "Dolnośląski ZPN", dop: "Dolnośląskiego ZPN", skrot: "DZPN", przymiotnik: "Dolnośląska", pucharKrotki: "Dolnośląski Puchar Polski",
    // Regulamin Rozgrywek DZPN 2026/27 v1.3 (uchwała Zarządu 29.05.2026): młodzieżowiec zniesiony od IV ligi w dół (§ 12 ust. 2);
    // spoza UE maks. 2 na boisku (Ukraińcy nie liczeni); zmiany: 9 na każdym szczeblu (maks. 6 w II połowie, IV liga — 3 okienka);
    // puchar (strefy w 4 podokręgach → półfinały i finał wojewódzki 19.05.2027) — przy remisie od razu karne, także w finale;
    // baraże wiceliderów okręgówek o IV ligę — pojedyncze mecze, od razu karne. Podokręgi: Wrocław, Legnica, Wałbrzych, Jelenia Góra.
    okregi: ["Wrocław", "Legnica", "Wałbrzych", "Jelenia Góra"], mlodziezowcy: { IV: 0, OKR: 0, A: 0, B: 0 }, spozaUE: { IV: 2, OKR: 2, A: 2, B: 2 }, zmiany: { IV: 9, OKR: 9, A: 9, B: 9 }, dogrywkaPuchar: "nigdy", dogrywkaBaraz: false, rundyWojewodzkie: ["Półfinał", "Finał"], // zwycięzcy 4 stref (podokręgów) → półfinały i finał wojewódzki (19.05.2027)
  },
  SLA: {
    kod: "SLA", region: "slaskie", woj: "śląskie", prefiksy: ["Śląskie"], wzorLigi: /(^|[^o])[śs]l[ąa]sk|Śl\. ?ZPN/i,
    mian: "Śląski ZPN", dop: "Śląskiego ZPN", skrot: "Śl. ZPN", przymiotnik: "Śląska", pucharKrotki: "Poltent Puchar Polski Śl. ZPN",
    // Regulaminy Śl. ZPN 2026/27 (IV liga — uchw. 42/26/Z, V liga — 43/26/Z, Przepisy 33/24/Z ze zm. 50/26/Z, puchar 46/26/Z):
    // młodzieżowcy: IV liga 2, V liga 1, okręgowa i niżej 0; spoza UE: IV/V liga i okręgowa 2, klasy A/B 3 (Ukraińcy nie liczeni,
    // uchw. PZPN XI/200); zmiany 7 (maks. 4 w II połowie); puchar: 12 zwycięzców podokręgów → 4 rundy wojewódzkie, finał 8.06.2027 —
    // bez dogrywki (od razu karne); baraż wiceliderów V ligi o IV ligę — dwumecz, bez dogrywki. 12 podokręgów.
    // Regulamin IV ligi 2026/27 (uchw. 42/26/Z, § o młodzieżowcach): młodzieżowiec — wyłącznie obywatel polski (jeden może być z rocznika 2005).
    // V liga: V = 0 TYMCZASOWO, bez potwierdzonego źródła — wyżej zapisano „V liga 1” (uchw. 43/26/Z), ale regulamin V ligi to skan,
    // którego nie udało się odczytać (raport scripts/zgodnosc). Do zmiany na wartość z dokumentu po weryfikacji.
    okregi: ["Bielsko-Biała", "Bytom", "Częstochowa", "Katowice", "Lubliniec", "Racibórz", "Rybnik", "Skoczów", "Sosnowiec", "Tychy", "Zabrze", "Żywiec"], mlodziezowcy: { IV: 2, V: 0, OKR: 0, A: 0, B: 0 }, mlodziezowiecPolak: true, spozaUE: { IV: 2, OKR: 2, A: 3, B: 3 }, zmiany: { IV: 7, OKR: 7, A: 7, B: 7 }, dogrywkaPuchar: "nigdy", dogrywkaBaraz: false, barazDwumecz: true, rundyWojewodzkie: ["I runda etapu wojewódzkiego", "Ćwierćfinał", "Półfinał", "Finał"], // 12 zwycięzców podokręgów → 4 rundy, finał 8.06.2027
  },
  POM: {
    kod: "POM", region: "pomorskie", woj: "pomorskie", prefiksy: ["Pomorskie"], wzorLigi: /pomor/i,
    mian: "Pomorski ZPN", dop: "Pomorskiego ZPN", skrot: "Pomorski ZPN", przymiotnik: "Pomorska", pucharKrotki: "Puchar Pomorski",
    okregi: ["Gdańsk", "Słupsk", "Malbork", "Gdynia"], mlodziezowcy: { IV: 2, OKR: 1, A: 0, B: 0 }, spozaUE: { IV: 1, OKR: 1, A: 1, B: 1 }, zmiany: { IV: 5, OKR: 5, A: 5, B: 7 }, dogrywkaPuchar: "zawsze", dogrywkaBaraz: false,
  },
  MZPN: {
    kod: "MZPN", region: "malopolskie", woj: "małopolskie", prefiksy: ["Małopolska"], wzorLigi: /ma[łl]opol/i,
    mian: "Małopolski ZPN", dop: "Małopolskiego ZPN", skrot: "MZPN", przymiotnik: "Małopolska", pucharKrotki: "Puchar Małopolski",
    okregi: ["Kraków", "Tarnów", "Nowy Sącz", "Wadowice"], mlodziezowcy: { IV: 1, OKR: 0, A: 0, B: 0 }, spozaUE: { IV: 3, OKR: 3, A: 99, B: 99 }, zmiany: { IV: 7, OKR: 7, A: 7, B: 7 }, dogrywkaPuchar: "final", dogrywkaBaraz: false,
  },
};

// Kolejność sprawdzania ważna: „Zachodniopomorskie" i „Kujawsko-Pomorskie" zawierają „pomor".
const KOLEJNOSC: KodZpn[] = [...(Object.keys(ZPN_GEN) as KodZpnGen[]), "ZZPN", "KP", "WM", "POD", "LUB", "OPO", "DOL", "SLA", "POM", "MZPN"]; // DOL przed SLA („dolnośląsk" zawiera „śląsk")

/** ZPN po nazwie ścieżki (regionu gracza). Domyślnie Małopolski (zachowanie sprzed rejestru). */
export function zpnSciezki(sciezka: string | undefined): DaneZpn {
  const sc = sciezka ?? "";
  for (const k of KOLEJNOSC) if (ZPN[k].prefiksy.some((p) => sc.startsWith(p))) return ZPN[k];
  for (const k of KOLEJNOSC) if (ZPN[k].wzorLigi.test(sc)) return ZPN[k];
  return ZPN.MZPN;
}
/** ZPN tylko, gdy ścieżka należy do znanego województwa (bez domyślnego Małopolskiego). */
export function zpnZnany(sciezka: string | undefined): DaneZpn | undefined {
  const sc = sciezka ?? "";
  for (const k of KOLEJNOSC) if (ZPN[k].prefiksy.some((p) => sc.startsWith(p))) return ZPN[k];
  return undefined;
}
/** ZPN gracza (po ścieżce, a gdy jej brak — po nazwach lig świata). */
export function zpnGracza(s: StanGry): DaneZpn {
  if (s.sciezka) return zpnSciezki(s.sciezka);
  const nazwy = s.ligi.map((l) => l.nazwa).join(" ");
  for (const k of KOLEJNOSC) if (ZPN[k].wzorLigi.test(nazwy)) return ZPN[k];
  return ZPN.MZPN;
}
/** Podokręg gracza z nazwy ścieżki („X — Olsztyn II" → „Olsztyn"). Puste, gdy brak. */
export function podokregSciezki(sciezka: string | undefined): string {
  const r = sciezka ?? ""; const i = r.indexOf(" — ");
  if (i < 0) return "";
  return r.slice(i + 3).replace(/\s+[IVX]+$/, "").split(" / ")[0].trim();
}
/** V liga jako osobny szczebel (nie „V liga pomorska”, która jest klasą okręgową Pomorskiego ZPN). */
export const jestVLiga = (nazwaLigi: string): boolean => /^(V|Piąta|5\.) ?liga\b/i.test(nazwaLigi) && !/pomorsk/i.test(nazwaLigi);
/** Szczebel regionalny ligi z nazwy (IV liga → klasa B). */
/** Wartość zastępcza przy braku regulaminu ZPN: wzór Lubuskiego ZPN (9 rezerwowych, regulamin 2025/26) — oznaczona jako luka. */
export const REZERWOWI_ZPN_ZASTEPCZO = 9;
/** Rezerwowi w protokole meczu ZPN (IV liga i niżej) — jedno źródło prawdy dla zasad zmian i ławki. */
export function rezerwowiZpn(sciezka: string | undefined, klasa: "IV" | "OKR" | "A" | "B"): { liczba: number; luka: boolean; zpn: string } {
  const z = zpnSciezki(sciezka); const r = z.rezerwowi?.[klasa];
  return r != null ? { liczba: r, luka: false, zpn: z.mian } : { liczba: REZERWOWI_ZPN_ZASTEPCZO, luka: true, zpn: z.mian };
}
export function szczebelRegionalny(nazwaLigi: string, poziom: number): "IV" | "OKR" | "A" | "B" {
  if (poziom === 5) return "IV";
  if (/klasa B|B klasa|B-klas|klasa C/i.test(nazwaLigi)) return "B";
  if (/klasa A|A klasa|A-klas/i.test(nazwaLigi)) return "A";
  return "OKR";
}
