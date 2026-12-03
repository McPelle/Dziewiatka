// Katalog przepisów dyscyplinarnych używanych przez generator — JEDNO miejsce na liczby i źródła.
// Zasada: każda wartość ma pole `zrodlo`; gdy nie udało się jej potwierdzić w publicznym dokumencie, `pewne: false`
// i opis „PRZYJĘTO — brak źródła / do weryfikacji”. Teksty w grze NIE podają numerów artykułów, których nie
// zweryfikowano (piszemy „Regulamin Dyscyplinarny PZPN — przepis o …”), żeby nie wymyślać podstaw prawnych.
//
// Źródła (publiczne, sprawdzone przez wyszukiwarkę 12.2026 — treść PDF-ów pzpn.pl i stron ZPN nieosiągalna z serwera,
// więc wartości pochodzą z fragmentów wyszukiwania; patrz README):
//  [RD26] Regulamin Dyscyplinarny PZPN — tekst jednolity po zmianach, styczeń 2026 (PDF na slzpn.pl; ZWERYFIKOWANY
//         w scripts/zgodnosc/zrodla.ts): art. 58 § 1 — napomnienia w lidze 4→1, 8→1, 12→2, 16→2 (każde kolejne czwarte → 2);
//         art. 58 § 1 zd. 2 — od IV ligi w dół o stosowaniu automatycznej dyskwalifikacji decyduje wojewódzki ZPN;
//         art. 60 § 1 — puchar: 2→1, 4→2, 6→2.
//  [RD]   Regulamin Dyscyplinarny PZPN, tekst jednolity obow. od 18.02.2025 i od 1.07.2025 (pzpn.pl, site_content/635).
//  [RD23] Regulamin Dyscyplinarny PZPN obow. od 1.10.2023 (pzpn.pl).
//  [RD20] Regulamin Dyscyplinarny PZPN akt. 24.07.2020 (pzpn.pl) — m.in. kary zasadnicze dla osób prawnych.
//  [POM]  Taryfikator sankcji finansowych Pomorskiego ZPN 2025/26 (uchw. 140/Z/2025) i regulamin rozgrywek 2026/27.
//  [SLA]  Śląski ZPN: regulamin klasy A 2025/26, tabela opłat Podokręgu Katowice 2025/26.
//  [ZZPN] Regulamin Rozgrywek Mistrzowskich ZZPN 2025/26 (v3.1) — kary za nieodbycie zawodów.
//  [DOL]  Regulamin rozgrywek DZPN 2025/26 v1.0 — automatyczne kary pieniężne za napomnienia.
//  [ODW]  Komentarze prawnicze do RD PZPN (prawopilkinoznej.pl, prawosportowe.pl) — termin i opłaty od odwołań.
import type { TypLigi } from "../regulyZpn";

export interface Zrodlo { zrodlo: string; pewne: boolean }

// ——— Napomnienia (żółte kartki) w rozgrywkach mistrzowskich ———
/** [RD26] art. 58 § 1: 4. napomnienie — 1 mecz, 8. — 1 mecz, 12. — 2 mecze, 16. i każde kolejne czwarte — 2 mecze.
 *  Dotyczy zawodnika i osoby uprawnionej do przebywania na ławce rezerwowych (także trenera). Bieg kary od następnego meczu. */
export const PAUZA_ZA_NAPOMNIENIA: Zrodlo & { pauza: (n: number) => number } = {
  pauza: (n) => (n > 0 && n % 4 === 0 ? (n >= 12 ? 2 : 1) : 0),
  zrodlo: "Regulamin Dyscyplinarny PZPN (tekst jednolity, styczeń 2026), art. 58 § 1",
  pewne: true,
};
/** [RD26] art. 60 § 1 — puchar: 2. napomnienie — 1 mecz, 4. — 2, 6. — 2 (engine/puchar.ts ma własną ewidencję — tu opis). */
export const PAUZA_PUCHAR: Zrodlo & { progi: [number, number][] } = { progi: [[2, 1], [4, 2], [6, 2]], zrodlo: "Regulamin Dyscyplinarny PZPN (styczeń 2026), art. 60 § 1", pewne: true };
/** Podstawa do tekstów w grze (zweryfikowana) — kary za napomnienia. */
export const PODSTAWA_ZOLTE = "Regulamin Dyscyplinarny PZPN — kary za napomnienia"; // [RD26] art. 58 § 1

/** Odstępstwa wojewódzkie od pauz za żółte (klucz `KOD:typLigi`) — dopuszczalne, bo wg [RD26] art. 58 § 1 zd. 2 od IV ligi
 *  w dół o stosowaniu automatycznej dyskwalifikacji decyduje wojewódzki ZPN. Brak wpisu = progi 4/8/12/16 (np. DZPN, K-PZPN). */
export const BEZ_PAUZY_ZA_ZOLTE: Record<string, Zrodlo> = {
  "SLA:OKR": { zrodlo: "Śl. ZPN, Podokręg Katowice — tabela opłat 2025/26: w klasie okręgowej brak dyskwalifikacji za napomnienia (kary pieniężne co 3. ŻK)", pewne: true },
  "SLA:A": { zrodlo: "Śl. ZPN — regulamin klasy A 2025/26: brak kary dyskwalifikacji za napomnienia (kary pieniężne)", pewne: true },
  "SLA:B": { zrodlo: "Śl. ZPN — klasa B: PRZYJĘTO jak klasa A (regulamin klasy B 2025/26 nieodczytany)", pewne: false },
};
export function bezPauzyZaZolte(kod: string, typ: TypLigi | null): Zrodlo | undefined {
  return typ ? BEZ_PAUZY_ZA_ZOLTE[`${kod}:${typ}`] : undefined;
}

/** Kary pieniężne za napomnienia (co 3. ŻK), [IV, OKR, A, B] dla 3./6./9. napomnienia — tylko tam, gdzie znaleziono taryfikator. */
export const TARYFA_ZOLTYCH: Record<string, Zrodlo & { prog: number; kwoty: Partial<Record<TypLigi, number[]>> }> = {
  POM: { prog: 3, kwoty: { IV: [60, 120, 180], OKR: [40, 80, 120], A: [20, 40], B: [20, 40] }, zrodlo: "Taryfikator Pomorskiego ZPN (3., 6., 9. ŻK)", pewne: true },
  SLA: { prog: 3, kwoty: { OKR: [90, 120, 180, 210, 250, 300], A: [60] }, zrodlo: "Śl. ZPN, Podokręg Katowice — tabela opłat 2025/26 (dalej 300 zł co 3. ŻK)", pewne: true },
  DOL: { prog: 3, kwoty: { IV: [25], OKR: [25], A: [25], B: [25] }, zrodlo: "Regulamin DZPN 2025/26 — 25 zł przy 3. ŻK (szczebel w wyciągu nieczytelny — przyjęto wszystkie klasy)", pewne: false },
};
/** Kwota za n-te napomnienie (0, gdy brak taryfy albo n nie jest progiem). Silnik meczu (mecz.ts) pobiera już drobną opłatę
 *  za każdą kartkę — generator NIE dolicza tej kwoty do kasy, tylko pokazuje ją w komunikacie (żeby nie dublować kar). */
export function kwotaZaNapomnienie(kod: string, typ: TypLigi | null, n: number): number {
  const t = TARYFA_ZOLTYCH[kod]; if (!t || !typ || n % t.prog !== 0) return 0;
  const k = t.kwoty[typ]; if (!k?.length) return 0;
  return k[Math.min(k.length - 1, n / t.prog - 1)];
}

// ——— Wykluczenia (czerwone kartki) wg przewinienia ———
export type Przewinienie = "druga_zolta" | "dogso" | "powazny_faul" | "gwaltowne" | "obelzywe" | "zniewazenie_sedziego" | "nietykalnosc_sedziego" | "plucie";
export interface OpisPrzewinienia extends Zrodlo { nazwa: string; min: number; max: number; komisja: boolean }
/** Wymiar dyskwalifikacji (mecze). `komisja` = sprawa na posiedzeniu (nie tylko kara automatyczna). */
export const PRZEWINIENIA: Record<Przewinienie, OpisPrzewinienia> = {
  druga_zolta: { nazwa: "wykluczenie w następstwie dwóch napomnień", min: 1, max: 1, komisja: false, zrodlo: "RD PZPN — automatyczna dyskwalifikacja 1 meczu; napomnienia z tego meczu nie wliczają się do sumy", pewne: true },
  dogso: { nazwa: "pozbawienie przeciwnika realnej szansy zdobycia bramki", min: 1, max: 1, komisja: false, zrodlo: "RD PZPN — odrębna kategoria samoistnej czerwonej kartki (wymiar 1 mecz wg komentarzy; tekst aktualny do weryfikacji)", pewne: false },
  powazny_faul: { nazwa: "poważny rażąco nieczysty faul", min: 2, max: 2, komisja: false, zrodlo: "RD PZPN — samoistna czerwona kartka: automatycznie 2 mecze dyskwalifikacji", pewne: true },
  gwaltowne: { nazwa: "gwałtowne (brutalne) zachowanie", min: 3, max: 5, komisja: true, zrodlo: "RD PZPN 2014 — wysoce niesportowe zachowanie: nie mniej niż 3 mecze (wymiar w tekście 2025 do weryfikacji)", pewne: false },
  obelzywe: { nazwa: "użycie obraźliwych lub obelżywych słów albo gestów", min: 2, max: 4, komisja: true, zrodlo: "PRZYJĘTO — kategoria z Przepisów Gry (art. 12); wymiar w RD PZPN nie potwierdzony", pewne: false },
  plucie: { nazwa: "plucie na przeciwnika", min: 3, max: 6, komisja: true, zrodlo: "PRZYJĘTO — brak potwierdzonego wymiaru w RD PZPN (wyszukiwanie bez wyniku)", pewne: false },
  zniewazenie_sedziego: { nazwa: "znieważenie sędziego", min: 5, max: 8, komisja: true, zrodlo: "RD PZPN (2023, 2025) — znieważenie lub zniesławienie sędziego: dyskwalifikacja nie niższa niż 5 meczów", pewne: true },
  nietykalnosc_sedziego: { nazwa: "naruszenie nietykalności cielesnej sędziego", min: 99, max: 99, komisja: true, zrodlo: "RD PZPN — naruszenie nietykalności sędziego: dyskwalifikacja nie niższa niż 1 rok", pewne: true },
};

// ——— Kary dla klubów ———
/** [RD20, RD 2025] kary zasadnicze wobec osób prawnych: walkower, mecz bez publiczności, zakaz udziału kibiców gospodarzy,
 *  zakaz zorganizowanych wyjazdów kibiców; ponadto kara pieniężna. Walkower = 0:3 na niekorzyść ukaranego. */
export const KARY_KLUBOWE: Zrodlo = { zrodlo: "RD PZPN — kary zasadnicze dla osób prawnych: walkower (0:3), mecz bez udziału publiczności, zakaz udziału kibiców gospodarzy, zakaz zorganizowanych wyjazdów kibiców", pewne: true };
/** Odjęcie punktów: przewidywały je starsze wersje RD (do 1/3 punktów możliwych do zdobycia); w tekście 2025 nie potwierdzono. */
export const ODJECIE_PUNKTOW: Zrodlo = { zrodlo: "RD PZPN (starsze wersje) — odjęcie punktów; w tekście jednolitym 2025 NIE potwierdzono — użycie oznaczone jako przyjęte", pewne: false };
/** Nieuprawniony / zawieszony zawodnik — kara pieniężna, walkower, (zawieszenie/pozbawienie licencji). */
export const NIEUPRAWNIONY: Zrodlo = { zrodlo: "RD PZPN (wersje 2014–2021) — za wystawienie zawodnika nieuprawnionego lub zawieszonego: kara pieniężna, walkower", pewne: true };

/** Kara za niestawienie się drużyny (nieodbycie zawodów z winy klubu), zł — [IV, OKR, A, B]. */
export const NIESTAWIENIE: Record<string, Zrodlo & { kwoty: Partial<Record<TypLigi, number>> }> = {
  ZZPN: { kwoty: { IV: 3000, OKR: 2000, A: 1500, B: 1000, C: 300 }, zrodlo: "Regulamin Rozgrywek Mistrzowskich ZZPN 2025/26 — kary za nieodbycie zawodów", pewne: true },
};
/** Domyślna (orientacyjna) kara za niestawienie — gdy ZPN nie ma potwierdzonego taryfikatora. */
export function karaNiestawienia(kod: string, typ: TypLigi | null, poziom: number): { kwota: number } & Zrodlo {
  const t = NIESTAWIENIE[kod]; const k = typ ? t?.kwoty[typ] : undefined;
  if (k != null) return { kwota: k, zrodlo: t.zrodlo, pewne: true };
  const kw = poziom <= 2 ? 20000 : poziom <= 4 ? 6000 : typ === "IV" ? 2500 : typ === "V" || typ === "OKR" ? 1500 : typ === "A" ? 1000 : 600;
  return { kwota: kw, zrodlo: "PRZYJĘTO — kwota orientacyjna (taryfikator tego ZPN nieodnaleziony)", pewne: false };
}

// ——— Postępowanie odwoławcze ———
/** [ODW] Odwołanie: 7 dni od doręczenia orzeczenia z uzasadnieniem; nieopłacone — odrzucone. W grze: 7 dni ≈ do następnej kolejki. */
export const TERMIN_ODWOLANIA: Zrodlo & { dni: number } = { dni: 7, zrodlo: "RD PZPN (2022, 2025) — odwołanie w terminie 7 dni od doręczenia odpisu decyzji wraz z uzasadnieniem", pewne: true };
/** Opłata od odwołania wg szczebla (komentarz prawniczy — kwoty do weryfikacji w aktualnym RD). */
export function oplataOdwolania(poziom: number): { kwota: number } & Zrodlo {
  const kwota = poziom <= 1 ? 2000 : poziom === 2 ? 1000 : poziom === 3 ? 750 : poziom === 4 ? 500 : 150;
  return { kwota, zrodlo: "Komentarz do RD PZPN (prawopilkinoznej.pl): Ekstraklasa 2000, I liga 1000, II liga 750, III liga 500, IV liga i niżej 150 zł — do weryfikacji", pewne: false };
}
/** Kara pieniężna za zachowanie kibiców / wykroczenia klubu — skala gry (zgodna z engine/bezpieczenstwo.ts). */
export const SKALA_KAR = [40000, 20000, 9000, 4000, 2000, 1200, 700, 500, 400];
export const skalaKar = (poziom: number) => SKALA_KAR[Math.min(8, Math.max(0, poziom - 1))];
