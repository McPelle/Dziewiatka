// Smaczki (2.0.6) — stałe z przepisów i zaleceń (sezon 2026/27). Pochodzenie każdej wartości opisano w komentarzu i w README.md
// (sekcja „Przepisy i liczby”); wartości oznaczone „model” to założenia gry (luki opisane w README). Teksty dla gracza
// nie zawierają przypisów ani nazw dokumentów (strażnik bez-źródeł).

/** Matura 2027 (harmonogram CKE ogłoszony 20.08.2026): część pisemna 4–24 maja, ustna 6–31 maja; termin dodatkowy 1–16 czerwca;
 *  poprawka w sierpniu. Wyniki — początek lipca (model: 3 lipca). Przedmioty obowiązkowe: polski, matematyka, język obcy
 *  nowożytny (poziom podstawowy) + jeden przedmiot rozszerzony; zdany przy ≥ 30% z każdego obowiązkowego. */
export const MATURA = { pisemnaOd: "05-04", pisemnaDo: "05-24", wyniki: "07-03", poprawka: "08-24", prog: 30 } as const;
export const PRZEDMIOTY_MATURY = ["polski", "matematyka", "angielski"] as const;
export const ROZSZERZENIA = ["biologia", "geografia", "angielski rozszerzony", "matematyka rozszerzona", "historia", "WOS", "chemia", "informatyka", "fizyka"] as const;
/** Rok szkolny: start 1 września (2026: wtorek 1.09), ferie zimowe wg województw (styczeń–luty), koniec — ostatni piątek czerwca (model: 25.06). */
export const ROK_SZKOLNY = { start: "09-01", koniec: "06-25" } as const;
/** Liczba klas: liceum 4, technikum 5, branżowa I st. 3 (reforma 2017/2019). SMS — szkoła mistrzostwa sportowego (zwykle LO, 4 lata). */
export const KLAS: Record<string, number> = { sms: 4, liceumSport: 4, liceum: 4, technikum: 5, branzowa: 3, studia: 0, brak: 0 };

/** Sen — zalecenia akademii medycyny snu (AASM 2016 dla nastolatków 13–18 l.: 8–10 h; dorośli: ≥ 7 h, AASM/SRS 2015). */
export const SEN = { nastolatekMin: 8, nastolatekMax: 10, doroslyMin: 7, doroslyOpt: 8.5 } as const;
/** Żywienie sportowców (stanowisko ACSM/AND/DC 2016): węglowodany 5–7 g/kg przy umiarkowanym, 6–10 g/kg przy dużym obciążeniu;
 *  białko 1,2–2,0 g/kg/dzień. W grze — plany diety jako poziomy zgodności z tymi zaleceniami (model). */
export const DIETA = { weglowodanyUmiark: [5, 7], weglowodanyDuze: [6, 10], bialko: [1.2, 2.0] } as const;

/** Kodeks pracy: urlop wypoczynkowy 20 dni (staż < 10 lat) albo 26 dni (≥ 10 lat, wliczając lata nauki); urlop na żądanie —
 *  do 4 dni w roku kalendarzowym (w ramach puli urlopu). */
export const URLOP = { krotki: 20, dlugi: 26, stazDlugi: 10, naZadanie: 4 } as const;
/** Minimalne wynagrodzenie (rozporządzenie RM z 14.09.2026): 2027 — 4950 zł brutto, stawka godzinowa zlecenia 32,30 zł;
 *  2026 — 4806 zł i 31,40 zł. */
export function placaMinimalna(rok: number): { mies: number; godz: number } { return rok >= 2027 ? { mies: 4950, godz: 32.3 } : { mies: 4806, godz: 31.4 }; }
/** Kilometrówka — górny limit zwrotu za 1 km prywatnym autem (stawki od 17.01.2023, bez zmian w 2026): >900 cm³ 1,15 zł; ≤900 cm³ 0,89 zł. */
export const KILOMETROWKA = { duze: 1.15, male: 0.89 } as const;
/** Koszt paliwa — model: 6,5 l/100 km × ok. 6 zł/l ≈ 0,39 zł/km. Bilet kolei regionalnej — model 0,28 zł/km, min. 6 zł. */
export const PALIWO_ZL_KM = 0.39;
export const BILET_ZL_KM = 0.28;

/** Podatek (uproszczony, 2026/27): skala 12% po kwocie wolnej 30 000 zł/rok; „zerowy PIT” dla osób do 26. r.ż. przy pracy
 *  i zleceniu do 85 528 zł rocznie. Student do 26 l. na zleceniu — bez składek ZUS. Pełne rozliczenia — punkt 20 łatki. */
export const PODATEK = { stawka: 0.12, kwotaWolna: 30000, limitMlodych: 85528, wiekMlodych: 26 } as const;
/** Netto z brutto — uproszczenie gry (umowa o pracę: ok. 72%; zlecenie studenta < 26: 100%; zlecenie: ok. 78%; do 26 l. bez PIT +5 pkt). */
export function netto(brutto: number, forma: "oPrace" | "zlecenie" | "kontrakt" | "zaMecz" | "amatorska", wiek: number, student: boolean): number {
  if (brutto <= 0) return 0;
  if (forma === "zlecenie" && student && wiek < PODATEK.wiekMlodych) return brutto;
  const baza = forma === "oPrace" ? 0.72 : forma === "zlecenie" ? 0.78 : forma === "kontrakt" ? 0.8 : 0.88;
  return Math.round(brutto * Math.min(0.95, baza + (wiek < PODATEK.wiekMlodych ? 0.05 : 0)));
}
/** Stypendium sportowe gminy — ustawa o sporcie pozwala jednostkom samorządu przyznawać stypendia za wyniki; wysokość ustala
 *  uchwała rady gminy (model gry: 300–1200 zł/mies. przez 10 miesięcy). */
export const STYPENDIUM = { min: 300, max: 1200, miesiecy: 10 } as const;

/** Antydoping: Kodeks WADA 2027 i Lista zabroniona 2027 obowiązują od 1.01.2027 (w Polsce kontrole prowadzi krajowa agencja
 *  antydopingowa). Struktura kar: 4 lata przy umyślnym stosowaniu, 2 lata przy nieumyślnym, możliwe skrócenie przy
 *  skażonym suplemencie. Wyłączenie dla celów terapeutycznych (TUE) — wniosek przed użyciem leku. Częstość kontroli wg
 *  szczebla — model gry. */
export const ANTYDOPING = { lataUmyslne: 4, lataNieumyslne: 2, odRoku: 2027 } as const;
/** Szansa kontroli po meczu (na zawodnika kadry meczowej) — model: Ekstraklasa 2,5%, I liga 1,5%, II 1%, III 0,4%, niżej 0,05%. */
export const SZANSA_KONTROLI = [0, 0.025, 0.015, 0.01, 0.004, 0.0015, 0.0005, 0.0005, 0.0005, 0.0005] as const;
/** Orzeczenie o zdolności do uprawiania sportu: ważne 12 miesięcy, do 16 l. część badań co 6 miesięcy (engine/extranet.ts). */
export const ORZECZENIE = { mies: 12, miesMlodzi: 6 } as const;

/** Kolejka do poradni (NFZ) na fizjoterapię — model: 14–45 dni; prywatna wizyta — model 140–220 zł. */
export const FIZJO = { nfzMin: 14, nfzMax: 45, prywatnieMin: 140, prywatnieMax: 220 } as const;
/** Programy rehabilitacji: mnożnik czasu przerwy i ryzyka nawrotu (model). */
export const PROGRAMY: Record<string, { czas: number; nawrot: number; koszt: number; nazwa: string; opis: string }> = {
  szybki: { czas: 0.82, nawrot: 1.6, koszt: 0, nazwa: "Szybki powrót", opis: "Krótsza przerwa, większe ryzyko nawrotu." },
  standard: { czas: 1, nawrot: 1, koszt: 0, nazwa: "Standardowa rehabilitacja", opis: "Plan sztabu: leczenie, trening indywidualny, pełny trening." },
  pelny: { czas: 1.08, nawrot: 0.55, koszt: 900, nazwa: "Pełna rehabilitacja z prywatnym fizjoterapeutą", opis: "Dłużej, ale zdrowiej; dodatkowe sesje płatne z własnej kieszeni." },
};
