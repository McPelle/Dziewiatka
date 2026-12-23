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

/** Przepis 2 — piłka: kulista, obwód 68–70 cm, masa 410–450 g (na początku meczu), ciśnienie 0,6–1,1 atm (600–1100 g/cm²)
 *  na poziomie morza. Rozmiar 5. */
export const PRZEPIS_2 = { obwod: { min: 0.68, max: 0.70 }, masa: { min: 0.41, max: 0.45 }, cisnienieAtm: { min: 0.6, max: 1.1 } } as const;
