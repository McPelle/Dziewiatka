// Generator taktyki — katalog formacji (standardowe silnika + warianty generatora) i ich charakterystyka.
// Warianty rejestrujemy w FORMACJE / FORMACJE_SLOTY jako wpisy NIEWYLICZALNE (jak własne formacje gracza): AI ich nie
// losuje (formacjaAI = Object.keys), więc kalibracja ligi się nie zmienia; silnik, edytor boiska i zgranie działają jak zwykle.
import { FORMACJE, FORMACJE_SLOTY } from "../mecz";
import { KAT_POZ } from "../../data/pozycje";
import type { Pozycja, PozycjaSzczegolowa } from "../types";
import type { OpisFormacji } from "./typy";
import { FORMACJE_ZESPOLU, formacjeGry } from "../taktykaZespolu/formacje"; // sesja 6: P30

/** Warianty generatora: nazwa → 11 pozycji szczegółowych (kolejność slotów). 4-3-1-2, 4-2-2-2 i 3-4-2-1 są od sesji 6
 *  pełnymi formacjami gry (taktykaZespolu/formacje.ts — rejestruje je silnik), tu zostają tylko warianty asystenta. */
export const WARIANTY: Record<string, PozycjaSzczegolowa[]> = {
  "4-3-3 z dwiema szóstkami": ["BR", "LO", "SO", "SO", "PO", "DP", "DP", "SP", "LS", "NAP", "PS"],
  "3-5-2 z wahadłowymi": ["BR", "SO", "SO", "SO", "LWA", "DP", "SP", "SP", "PWA", "NAP", "NAP"],
  "3-4-3 z wahadłowymi": ["BR", "SO", "SO", "SO", "LWA", "SP", "SP", "PWA", "LS", "NAP", "PS"],
};

let zarejestrowane = false;
/** Rejestruje warianty w mapach silnika (idempotentne; wołane przy wczytaniu gry i przed każdym planem). */
export function zarejestrujWarianty(): void {
  if (zarejestrowane && Object.prototype.hasOwnProperty.call(FORMACJE, "3-5-2 z wahadłowymi")) return;
  for (const [nazwa, sloty] of Object.entries(WARIANTY)) {
    if (Object.keys(FORMACJE).includes(nazwa)) continue;
    const licz: Record<Pozycja, number> = { BR: 0, OBR: 0, POM: 0, NAP: 0 };
    sloty.forEach((p) => { licz[KAT_POZ[p]]++; });
    Object.defineProperty(FORMACJE, nazwa, { value: licz, enumerable: false, configurable: true, writable: true });
    Object.defineProperty(FORMACJE_SLOTY, nazwa, { value: [...sloty], enumerable: false, configurable: true, writable: true });
  }
  zarejestrowane = true;
}

/** Opis każdej formacji (standardowej i wariantu). */
export const OPISY: Record<string, OpisFormacji> = {
  "4-4-2": { nazwa: "4-4-2", rodzina: "czwórka z tyłu", opis: "Klasyka polskich boisk: dwie linie po czterech i dwóch napastników — proste zasady, dobra asekuracja skrzydeł.", styl: ["skrzydla", "dlugie", "obrona"] },
  "4-4-2 diament": { nazwa: "4-4-2 diament", rodzina: "czwórka z tyłu", opis: "Romb w środku pola: przewaga w środku, ale boki zostają na bocznych obrońcach.", styl: ["srodek", "posiadanie"] },
  "4-4-1-1": { nazwa: "4-4-1-1", rodzina: "czwórka z tyłu", opis: "Drugi napastnik za plecami „dziewiątki” łączy pomoc z atakiem i pomaga w obronie.", styl: ["obrona", "kontra"] },
  "4-3-3": { nazwa: "4-3-3", rodzina: "czwórka z tyłu", opis: "Trzech z przodu i trójka w środku — szerokość, pressing i dużo graczy pod bramką rywala.", styl: ["pressing", "skrzydla", "posiadanie"] },
  "4-2-3-1": { nazwa: "4-2-3-1", rodzina: "czwórka z tyłu", opis: "Dwie „szóstki” zabezpieczają, trójka ofensywnych kreuje za jedynym napastnikiem — najpopularniejsze ustawienie w Polsce.", styl: ["posiadanie", "srodek", "obrona"] },
  "4-5-1": { nazwa: "4-5-1", rodzina: "czwórka z tyłu", opis: "Pięciu w środku pola zamyka przestrzeń — na trudny wyjazd i gdy rywal jest silniejszy.", styl: ["obrona", "kontra"] },
  "4-1-4-1": { nazwa: "4-1-4-1", rodzina: "czwórka z tyłu", opis: "Kotwica przed obroną i czwórka pomocników — zwarta, ale z wejściami pomocników w pole karne.", styl: ["obrona", "posiadanie", "pressing"] },
  "4-3-2-1": { nazwa: "4-3-2-1", rodzina: "czwórka z tyłu", opis: "„Choinka”: dwie dziesiątki pod napastnikiem, gra środkiem i kombinacyjna.", styl: ["srodek", "posiadanie"] },
  "3-5-2": { nazwa: "3-5-2", rodzina: "trójka z tyłu", opis: "Trzech stoperów, przewaga w środku i dwóch napastników — skrzydłowi muszą biegać za dwóch.", styl: ["srodek", "kontra"] },
  "3-4-1-2": { nazwa: "3-4-1-2", rodzina: "trójka z tyłu", opis: "Dziesiątka za dwójką napastników — dużo ludzi w ataku, ryzyko na bokach.", styl: ["srodek", "pressing"] },
  "5-3-2": { nazwa: "5-3-2", rodzina: "piątka z tyłu", opis: "Pięciu obrońców i szybkie wyjścia dwójką napastników — pewna obrona pola karnego.", styl: ["obrona", "kontra", "dlugie"] },
  "5-4-1": { nazwa: "5-4-1", rodzina: "piątka z tyłu", opis: "„Autobus” z wahadłowymi: dwie zwarte linie, jeden napastnik do przytrzymania piłki.", styl: ["obrona", "kontra"] },
  "5-2-3": { nazwa: "5-2-3", rodzina: "piątka z tyłu", opis: "Wahadłowi i trójka z przodu — obrona piątką, atak szybkim przejściem.", styl: ["kontra", "skrzydla"] },
  "3-4-3": { nazwa: "3-4-3", rodzina: "trójka z tyłu", opis: "Ofensywna trójka z tyłu: szerokość daje czwórka pomocników, z przodu trzech.", styl: ["pressing", "skrzydla"] },
  "4-3-1-2": { nazwa: "4-3-1-2", rodzina: "czwórka z tyłu", opis: "Wąski romb z „dziesiątką” za dwójką napastników — gra środkiem, boki zostają bocznym obrońcom.", styl: ["srodek", "posiadanie"] },
  "4-2-2-2": { nazwa: "4-2-2-2", rodzina: "czwórka z tyłu", opis: "Dwie szóstki, dwie dziesiątki w półprzestrzeniach i dwóch napastników — pressing i szybki atak środkiem.", styl: ["pressing", "srodek", "kontra"] },
  "4-3-3 z dwiema szóstkami": { nazwa: "4-3-3 z dwiema szóstkami", rodzina: "czwórka z tyłu", opis: "Ostrożne 4-3-3 (4-2-1-3): dwóch defensywnych pomocników trzyma środek, skrzydłowi wracają do obrony.", styl: ["obrona", "skrzydla", "kontra"], wariant: true },
  "3-4-2-1": { nazwa: "3-4-2-1", rodzina: "trójka z tyłu", opis: "Dwie dziesiątki między liniami za napastnikiem — kombinacyjny atak pozycyjny przy trójce stoperów.", styl: ["posiadanie", "srodek"] },
  "3-2-4-1": { nazwa: "3-2-4-1", rodzina: "trójka z tyłu", opis: FORMACJE_ZESPOLU["3-2-4-1"].opis, styl: ["posiadanie", "pressing", "srodek"] },
  "3-5-2 z wahadłowymi": { nazwa: "3-5-2 z wahadłowymi", rodzina: "trójka z tyłu", opis: "Wahadłowi od linii do linii: w ataku pięciu w pomocy, w obronie piątka z tyłu.", styl: ["obrona", "kontra", "skrzydla"], wariant: true },
  "3-4-3 z wahadłowymi": { nazwa: "3-4-3 z wahadłowymi", rodzina: "trójka z tyłu", opis: "Trójka stoperów, wahadłowi i trzech napastników — wysoki pressing i szerokość.", styl: ["pressing", "skrzydla"], wariant: true },
};

/** Wszystkie formacje rozważane przez asystenta (standardowe silnika + nowe formacje gry + warianty). */
export function formacjeAsystenta(): string[] {
  zarejestrujWarianty();
  return [...formacjeGry(Object.keys(FORMACJE)), ...Object.keys(WARIANTY)];
}
export function opisFormacji(nazwa: string): OpisFormacji {
  return OPISY[nazwa] ?? { nazwa, rodzina: "własna", opis: "Własne ustawienie trenera.", styl: [] };
}
/** Liczba stoperów / wahadłowych / napastników formacji (do analizy starcia ustawień). */
export function profilFormacji(nazwa: string): { stoperzy: number; boki: number; wahadla: number; srodek: number; nap: number; skrzydla: number } {
  zarejestrujWarianty();
  const p = FORMACJE_SLOTY[nazwa] ?? FORMACJE_SLOTY["4-4-2"];
  const c = (f: (x: PozycjaSzczegolowa) => boolean) => p.filter(f).length;
  return {
    stoperzy: c((x) => x === "SO"), boki: c((x) => x === "LO" || x === "PO"), wahadla: c((x) => x === "LWA" || x === "PWA"),
    srodek: c((x) => x === "DP" || x === "SP" || x === "OP"), nap: c((x) => x === "NAP" || x === "DN"), skrzydla: c((x) => ["LP", "PP", "LS", "PS"].includes(x)),
  };
}

/** Krótka etykieta formacji do ciasnych miejsc (kafel, belka meczu): sam układ liczbowy + krótki dopisek wariantu
 *  („4-3-3 z dwiema szóstkami” → 4-3-3 / „2 szóstki”, „4-4-2 diament” → 4-4-2 / „diament”). Działa też dla formacji
 *  własnych gracza o dowolnej nazwie. */
export function etykietaFormacji(nazwa: string): { uklad: string; dopisek?: string; krotka: string } {
  const m = /^(\d(?:-\d){2,4})\s*(.*)$/.exec(nazwa.trim());
  if (!m) { const k = nazwa.length > 9 ? `${nazwa.slice(0, 8)}…` : nazwa; return { uklad: k, krotka: k }; }
  const reszta = m[2].replace(/^[-–—·,(]\s*|\)$/g, "").trim();
  const dopisek = !reszta ? undefined : /diament/i.test(reszta) ? "diament" : /sz[oó]st/i.test(reszta) ? "2 szóstki" : /wahad/i.test(reszta) ? "wahadłowi"
    : reszta.replace(/^z\s+/i, "").slice(0, 12);
  const znak = !dopisek ? "" : dopisek === "diament" ? "◆" : dopisek === "2 szóstki" ? " (2×6)" : dopisek === "wahadłowi" ? " (wah.)" : "*";
  return { uklad: m[1], dopisek, krotka: m[1] + znak };
}
