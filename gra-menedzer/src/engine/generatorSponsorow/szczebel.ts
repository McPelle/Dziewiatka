// Realia rynku sponsorskiego wg szczebla: widełki kwot umów (zł/sezon), typowe źródła ofert, widownia TV i internet,
// długość umów. Kwoty — rzędy wielkości z jawnych sprawozdań klubów, wypowiedzi prezesów i lokalnej prasy (2023–2026),
// zaokrąglone; służą do kalibracji i testera, w grze nie pokazujemy źródeł:
//  • Ekstraklasa: sponsor główny ok. 1–15 mln zł (małe kluby 1–3 mln, czołówka kilkanaście), umowy 2–4 lata, często przez agencje;
//  • 1. Liga: sponsor główny ok. 0,2–3 mln; 2. Liga: ok. 60–800 tys.; III liga: ok. 20–300 tys.;
//  • IV liga: kilka–100 tys.; okręgówka: kilka–40 tys. (część klubów żyje z dotacji gminy — konkurs ofert, ustawa o sporcie art. 28);
//  • klasa A: tysiąc – kilkanaście tys.; klasa B/C: od zera (barter: paliwo, kiełbaski, herbata po meczu) do kilku tys.
import type { SponsorTyp } from "../types";
import type { SzczebelSponsorski } from "./typy";

export const SZCZEBLE: SzczebelSponsorski[] = ["ekstraklasa", "liga1", "liga2", "liga3", "liga4", "liga5", "okregowa", "klasaA", "klasaB"];
export const NAZWA_SZCZEBLA: Record<SzczebelSponsorski, string> = {
  ekstraklasa: "Ekstraklasa", liga1: "1. Liga", liga2: "2. Liga", liga3: "III liga", liga4: "IV liga", liga5: "V liga", okregowa: "klasa okręgowa", klasaA: "klasa A", klasaB: "klasa B i C",
};

/** Szczebel z poziomu i nazwy ligi (V liga istnieje tylko w części województw). */
export function szczebelSponsorski(poziom: number, nazwaLigi = ""): SzczebelSponsorski {
  const n = nazwaLigi.toLowerCase();
  if (poziom <= 1) return "ekstraklasa";
  if (poziom === 2) return "liga1";
  if (poziom === 3) return "liga2";
  if (/klasa\s*[bc]\b/.test(n)) return "klasaB";
  if (/klasa\s*a\b/.test(n)) return "klasaA";
  if (/okr[eę]g/.test(n)) return "okregowa";
  if (/\bv liga/.test(n)) return "liga5";
  if (/\biv liga/.test(n)) return "liga4";
  if (/\biii liga/.test(n) || poziom === 4) return "liga3";
  if (poziom === 5) return "liga4";
  if (poziom === 6) return "okregowa";
  if (poziom === 7) return "klasaA";
  return "klasaB";
}

/** Umowa sprzętowa (producent / sponsor techniczny): liczba kompletów dostarczanych w sezonie wg szczebla (wspólna dla 11 × 11 i hali/plaży). */
export const KOMPLETY_SPRZETU: Record<SzczebelSponsorski, number> = { ekstraklasa: 1500, liga1: 800, liga2: 500, liga3: 300, liga4: 150, liga5: 100, okregowa: 80, klasaA: 50, klasaB: 30 };
/** Wartość roczna sprzętu w domyślnej umowie sprzętowej (klub AI / start gry): 8% górnej widełki sponsora głównego. */
export const UDZIAL_SPRZETU_DOMYSLNY = 0.08;

/** Widełki gotówki sponsora GŁÓWNEGO (zł za sezon). */
export const WIDELKI_GLOWNY: Record<SzczebelSponsorski, [number, number]> = {
  ekstraklasa: [1_000_000, 15_000_000], liga1: [200_000, 3_000_000], liga2: [60_000, 800_000], liga3: [20_000, 300_000],
  liga4: [8_000, 100_000], liga5: [4_000, 50_000], okregowa: [3_000, 40_000], klasaA: [1_000, 15_000], klasaB: [0, 6_000],
};

/** Udział typu umowy w kwocie sponsora głównego [min, max] — widełki typu = widełki główne × udział. */
export const UDZIAL_TYPU: Record<SponsorTyp, [number, number]> = {
  glowny: [1, 1], tytularny: [0.5, 1.2], techniczny: [0.25, 0.6], stadionowy: [0.15, 0.7], producent: [0, 0.3],
  rekaw: [0.08, 0.25], plecy: [0.06, 0.2], spodenki: [0.03, 0.1], bandy: [0.02, 0.08], telebim: [0.02, 0.07], trybuna: [0.03, 0.12],
  napoje: [0.02, 0.06], medyczny: [0.01, 0.05], motoryzacyjny: [0.02, 0.08], finansowy: [0.03, 0.12], bukmacher: [0.08, 0.4],
  medialny: [0.01, 0.04], akademia: [0.02, 0.08], treningowy: [0.03, 0.1], przewoznik: [0.01, 0.05],
};

/** Widełki gotówki dla typu umowy na szczeblu [min, max] (zł/sezon). Dolny próg 0 w klasie B (sponsor „za herbatę”). */
export function widelki(sz: SzczebelSponsorski, typ: SponsorTyp): [number, number] {
  const [a, b] = WIDELKI_GLOWNY[sz]; const [u1, u2] = UDZIAL_TYPU[typ];
  const min = sz === "klasaB" || typ === "producent" ? 0 : Math.round(a * u1 / 100) * 100;
  return [min, Math.max(min + 100, Math.round(b * u2 / 100) * 100)];
}

/** Typowa długość umowy (sezony) [min, max]. */
export const DLUGOSC: Record<SzczebelSponsorski, [number, number]> = {
  ekstraklasa: [2, 4], liga1: [1, 3], liga2: [1, 3], liga3: [1, 2], liga4: [1, 2], liga5: [1, 2], okregowa: [1, 2], klasaA: [1, 1], klasaB: [1, 1],
};

/** Średnia widownia TV/internetu meczu ligowego klubu (widzowie) — do ekwiwalentu reklamowego. */
export const WIDOWNIA_TV: Record<SzczebelSponsorski, number> = {
  ekstraklasa: 260_000, liga1: 45_000, liga2: 12_000, liga3: 2_500, liga4: 900, liga5: 400, okregowa: 250, klasaA: 80, klasaB: 30,
};
/** Zasięg jednego posta w mediach klubu (osoby). */
export const ZASIEG_POSTA: Record<SzczebelSponsorski, number> = {
  ekstraklasa: 120_000, liga1: 25_000, liga2: 9_000, liga3: 3_500, liga4: 1_500, liga5: 900, okregowa: 600, klasaA: 300, klasaB: 150,
};
/** Koszt dotarcia do 1000 osób (CPM, zł) — stadion, TV/internet, media społecznościowe. */
export const CPM = { stadion: 45, tv: 28, social: 12 };

/** Kto przynosi oferty na szczeblu (wagi źródeł). */
export function wagiZrodel(sz: SzczebelSponsorski): Partial<Record<"agencja" | "bezposrednio" | "lokalny" | "bylyZawodnik" | "gmina" | "barter", number>> {
  switch (sz) {
    case "ekstraklasa": return { agencja: 0.55, bezposrednio: 0.45 };
    case "liga1": return { agencja: 0.35, bezposrednio: 0.55, lokalny: 0.1 };
    case "liga2": return { agencja: 0.1, bezposrednio: 0.6, lokalny: 0.25, bylyZawodnik: 0.05 };
    case "liga3": return { bezposrednio: 0.45, lokalny: 0.4, bylyZawodnik: 0.1, barter: 0.05 };
    case "liga4": case "liga5": return { bezposrednio: 0.25, lokalny: 0.5, bylyZawodnik: 0.12, barter: 0.13 };
    case "okregowa": return { lokalny: 0.55, bylyZawodnik: 0.15, barter: 0.2, gmina: 0.1 };
    case "klasaA": return { lokalny: 0.5, bylyZawodnik: 0.2, barter: 0.25, gmina: 0.05 };
    default: return { lokalny: 0.4, bylyZawodnik: 0.2, barter: 0.4 };
  }
}

/** Czy szczebel jest „centralny” (organizator: Ekstraklasa S.A. / PZPN) — wzór stroju zgłaszany organizatorowi. */
export const centralny = (sz: SzczebelSponsorski) => sz === "ekstraklasa" || sz === "liga1" || sz === "liga2" || sz === "liga3";
/** Dni na zatwierdzenie zmiany sponsora na stroju w trakcie sezonu (przyjęte w grze; regulamin strojów Ekstraklasy niepubliczny). */
export const DNI_ZGLOSZENIA: Partial<Record<SzczebelSponsorski, number>> = { ekstraklasa: 10, liga1: 7, liga2: 7, liga3: 5 };
