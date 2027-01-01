// Wymiary z Przepisów Gry IFAB 2026/27 — JEDNO źródło liczb przepisowych dla wszystkich działów (WSPOLNE_ZASADY §3, D12).
// Źródło: IFAB, Laws of the Game 2026/27 — Przepis 1 (pole gry), Przepis 2 (piłka): https://www.theifab.com/laws/latest/
// Ten moduł tylko udostępnia liczby; logika przepisów — index.ts / sytuacje.ts (właściciel: sesja 1).

/** Przepis 1 — pole gry (wartości w metrach). */
export const PRZEPIS_1 = {
  /** długość linii bocznej: mecze międzynarodowe 100–110 m (ogólnie 90–120 m) */ dlugosc: { min: 90, max: 120, miedzynarodowe: [100, 110] as const },
  /** długość linii bramkowej: mecze międzynarodowe 64–75 m (ogólnie 45–90 m) */ szerokosc: { min: 45, max: 90, miedzynarodowe: [64, 75] as const },
  /** linie tej samej szerokości, nie szersze niż 12 cm */ szerLiniiMax: 0.12,
  /** pole bramkowe: 5,5 m od wewnętrznej strony słupków i w głąb boiska */ poleBramkowe: { odSlupka: 5.5, glebokosc: 5.5 },
  /** pole karne: 16,5 m od wewnętrznej strony słupków i w głąb boiska */ poleKarne: { odSlupka: 16.5, glebokosc: 16.5 },
  /** punkt karny 11 m od środka linii między słupkami; łuk i koło środkowe r = 9,15 m; łuk rożny r = 1 m */
  punktKarny: 11, kolo: 9.15, lukRozny: 1,
  /** bramka: 7,32 m między wewnętrznymi krawędziami słupków, 2,44 m od podłoża do spodu poprzeczki; słupki i poprzeczka tej samej
   *  szerokości i grubości, nie większej niż 12 cm */ bramka: { szer: 7.32, wys: 2.44, slupekMax: 0.12 },
  /** chorągiewki narożne: wysokość co najmniej 1,5 m */ choragiewkaMin: 1.5,
  /** wymiary pola gry sprzed rozszerzonej szerokości: pole bramkowe i karne mierzone od słupków → szerokość pól */
  get szerPolaKarnego() { return this.bramka.szer + 2 * this.poleKarne.odSlupka; },
  get szerPolaBramkowego() { return this.bramka.szer + 2 * this.poleBramkowe.odSlupka; },
} as const;

/** PIŁKI WEDŁUG PRZEPISÓW — jedyne miejsce tych liczb: rozmiar w obrazie, fizyka lotu i odbicia, testy. Przedziały [od, do]: obwód [m], masa na początku meczu [kg], ciśnienie [atm, poziom morza],
 *  wysokość pierwszego odbicia po spadku z 2 m [m] (n5, n4, plaża: stalowa płyta, 20 °C). Dokumenty sprawdzone 31.12.2026.
 *  n5 — 11 × 11: seniorzy, kobiety, junior, junior młodszy, trampkarz. IFAB, Laws of the Game 2026/27, Przepis 2 pkt 1 (68–70 cm, 410–450 g, 0,6–1,1 atm). FIFA i UEFA odsyłają do tego samego przepisu (np. regulamin
 *       ME U-19 2026/27, art. 46.01); odstępstwa wolno robić tylko dla dzieci, młodzieży, weteranów, osób z niepełnosprawnościami i amatorów (IFAB, „General modifications”), nie dla kobiet. Odbicie: FIFA Quality
 *       Programme for Footballs, Testing Manual (luty 2018), tabela 4.1, badanie 03.
 *  n4 — młodzik, orlik i żak (U-13…U-8): regulamin rozgrywek K-PZPN 2025/26, załącznik nr 5, poz. 19; wymiary: FIFA Testing Manual, tabela 4.1, rozmiar 4 (63,5–66 cm, 350–390 g).
 *  n3 — skrzat (U-7, U-6): tamże; wymiary: FIFA, Youth Football Specification Recommendations (luty 2016), tabela 1 (60–62 cm, 280–310 g).
 *  futsal — FIFA, Futsal Laws of the Game 2025/26, Przepis 2 pkt 1 (62–64 cm, 400–440 g, 0,6–0,9 atm; po spadku z 2 m odbija się na 50–65 cm).
 *  plaza — FIFA, Beach Soccer Laws of the Game 2024/25, Przepis 2 pkt 1 (68–70 cm, 400–440 g, 0,4–0,6 atm); odbicie: FIFA Testing Manual, tabela 4.3. */
export interface PilkaPrzepisowa { rozmiar: 3 | 4 | 5; obwod: readonly [number, number]; masa: readonly [number, number]; cisnienieAtm?: readonly [number, number]; odbicieZ2m?: readonly [number, number] }
export const PILKI_PRZEPISOWE: Readonly<Record<"n5" | "n4" | "n3" | "futsal" | "plaza", PilkaPrzepisowa>> = {
  n5: { rozmiar: 5, obwod: [0.68, 0.7], masa: [0.41, 0.45], cisnienieAtm: [0.6, 1.1], odbicieZ2m: [1.25, 1.55] },
  n4: { rozmiar: 4, obwod: [0.635, 0.66], masa: [0.35, 0.39], odbicieZ2m: [1.1, 1.6] },
  n3: { rozmiar: 3, obwod: [0.6, 0.62], masa: [0.28, 0.31] },
  futsal: { rozmiar: 4, obwod: [0.62, 0.64], masa: [0.4, 0.44], cisnienieAtm: [0.6, 0.9], odbicieZ2m: [0.5, 0.65] },
  plaza: { rozmiar: 5, obwod: [0.68, 0.7], masa: [0.4, 0.44], cisnienieAtm: [0.4, 0.6], odbicieZ2m: [1, 1.5] },
};
/** Piłka meczu: dyscyplina i wiek kategorii (U-15 → 15; seniorzy bez wieku). Hala i plaża mają jeden rozmiar. */
export const pilkaMeczowa = (dysc: "11x11" | "futsal" | "plaza" = "11x11", wiek?: number): PilkaPrzepisowa => (dysc !== "11x11" ? PILKI_PRZEPISOWE[dysc] : wiek === undefined || wiek > 13 ? PILKI_PRZEPISOWE.n5 : wiek > 7 ? PILKI_PRZEPISOWE.n4 : PILKI_PRZEPISOWE.n3);
/** Rozmiar i masa, które rysuje i liczy gra: środek przedziału z przepisu. */
export const wymiaryPilki = (p: PilkaPrzepisowa): { obwod: number; masa: number; srednica: number } => { const obwod = (p.obwod[0] + p.obwod[1]) / 2; return { obwod, masa: (p.masa[0] + p.masa[1]) / 2, srednica: obwod / Math.PI }; };

/** Przepis 2 — piłka rozmiaru 5 (dawny układ pól; liczby z PILKI_PRZEPISOWE.n5). */
export const PRZEPIS_2 = { obwod: { min: PILKI_PRZEPISOWE.n5.obwod[0], max: PILKI_PRZEPISOWE.n5.obwod[1] }, masa: { min: PILKI_PRZEPISOWE.n5.masa[0], max: PILKI_PRZEPISOWE.n5.masa[1] }, cisnienieAtm: { min: 0.6, max: 1.1 } } as const;
