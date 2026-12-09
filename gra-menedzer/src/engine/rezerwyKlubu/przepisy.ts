// Przepisy o grze zawodników w zespołach jednego klubu (I, II, III) — wg regulaminów rozgrywek ZPN 2026/27.
// Liść: importuje tylko typy i zpn.ts (bez swiat/sezon), żeby mogły go używać swiat.ts, rezerwy.ts i UI.
//
// PRZECZYTANE (tekst regulaminu, 9.12.2026; pliki w scratchpad/rezerwy/zrodla/):
//  • Małopolski ZPN — Regulamin IV ligi i niższych klas 2026/27 (zatw. 27.07.2026), § 11 ust. 1–5, § 20 ust. 16;
//  • Dolnośląski ZPN — Regulamin rozgrywek 2026/27 v1.3, § 15 ust. 2–5 (2/3 meczów: WYŁĄCZNIE mistrzowskie, bez Superpucharu);
//  • Świętokrzyski ZPN — Regulamin rozgrywek IV liga i niższe 2026/27 (ten sam tekst co MZPN);
//  • Lubuski ZPN — Regulamin IV ligi i niższych klas 2025/26, art. 13 § 16 ust. 3–5 (tylko „jedna drużyna klubu w klasie”,
//    nazwy „II”, przesunięcie rezerw przy spadku pierwszego zespołu — limitów minut/meczów w tym tekście NIE ma);
//  • PZPN IX/140 (tekst jednolity 04.11.2020) § 2 ust. 6–8, § 18 — rezerwy tylko w klasach niższych niż pierwszy zespół,
//    dwie drużyny klubu nie w tej samej klasie (tekst jednolity z 2020 r. nie zawiera limitów 450 min — w nowszych
//    regulaminach ZPN ten sam przepis powołuje się na „§ 4 ust. 1 i ust. 2 pkt d uchwały IX/140”).
// Z WCZEŚNIEJSZEGO PRZEGLĄDU (rezerwy.ts, task #21): ZZPN, K-PZPN, Pomorski ZPN 2026/27 — ten sam przepis; Pomorski ZPN —
// zawodnicy do 21 lat zwolnieni z limitu 2/3.
// DO POTWIERDZENIA: pozostałe ZPN (Lubuski 2026/27, Opolski, Śląski, Podlaski, W-M, Łódzki, Lubelski, Mazowiecki,
// Podkarpacki, Wielkopolski) — stosujemy ostrożny wariant: przepis wzorcowy (jak MZPN/DZPN/ŚZPN), bez zwolnień.
// Limit liczby zawodników kadry pierwszego zespołu w jednym meczu rezerw — w żadnym przeczytanym regulaminie go NIE MA;
// w grze to zasada klubowa (zarząd/dyrektor akademii), patrz POLITYKA_KLUBU — opisana graczowi jako decyzja klubu.
import type { StanGry } from "../types";
import { zpnSciezki, type KodZpn } from "../zpn";

export type Pewnosc = "potwierdzone" | "wczesniej" | "do potwierdzenia";

export interface PrzepisyRezerw {
  kod: KodZpn | "WZOR";
  pewnosc: Pewnosc;
  /** Kluby z drużyną w Ekstraklasie / 1. / 2. Lidze (poziom ≤ 3). */
  centralny: {
    /** zawodnik, który w roku kalendarzowym zakończenia sezonu kończy tyle lat lub mniej — gra w niższej drużynie bez limitu */
    wiekBezLimitu: number;
    /** minuty w drużynie wyższej w półroczu (1.07–31.12 / od 1.01), po których starszy traci prawo gry w niższej */
    minutyPolrocze: number;
  };
  /** Kluby, których najwyższa drużyna gra w III lidze lub niżej. */
  regionalny: {
    /** ułamek oficjalnych meczów drużyny wyższej, po którym zawodnik traci prawo gry w niższej */
    ulamekMeczow: number;
    /** czy do limitu liczą się mecze pucharowe (DZPN: nie — tylko mistrzowskie) */
    liczPuchary: boolean;
    /** zawodnicy do tylu lat (w roku zakończenia sezonu) zwolnieni z limitu (Pomorski ZPN: 21) */
    zwolnieniDoWieku?: number;
  };
  /** Po zakończeniu rozgrywek drużyny wyższej: w niższej tylko ci z ponad tym udziałem meczów niższej drużyny. */
  poSezonieUdzial: number;
  /** Zasada 48 godzin: powyżej tylu minut w meczu jednej drużyny — nie zagra w meczu innej drużyny klubu w ciągu 48 h. */
  progMinut48h: number;
  /** Bramkarz grający we wszystkich tych meczach wyłącznie w bramce — zwolniony z zasady 48 h. */
  bramkarz48hZwolniony: boolean;
  /** Najwyższy szczebel, do którego klub może ZGŁOSIĆ rezerwy (MZPN § 20 ust. 16); undefined = tylko „niżej niż pierwszy zespół”. */
  zgloszenieRezerw?: (poziomPierwszej: number) => number;
}

const WZOR: Omit<PrzepisyRezerw, "kod" | "pewnosc"> = {
  centralny: { wiekBezLimitu: 22, minutyPolrocze: 450 },
  regionalny: { ulamekMeczow: 2 / 3, liczPuchary: true },
  poSezonieUdzial: 0.5,
  progMinut48h: 45,
  bramkarz48hZwolniony: true,
};

/** MZPN § 20 ust. 16: Ekstraklasa i 1. Liga → IV liga lub niżej, 2. Liga → V liga, 3. Liga → okręgowa, IV liga → klasa A. */
const ZGLOSZENIE_MZPN = (p: number) => (p <= 2 ? 5 : p + 3);

export const PRZEPISY_REZERW: Partial<Record<KodZpn, PrzepisyRezerw>> = {
  MZPN: { ...WZOR, kod: "MZPN", pewnosc: "potwierdzone", zgloszenieRezerw: ZGLOSZENIE_MZPN },
  DOL: { ...WZOR, kod: "DOL", pewnosc: "potwierdzone", regionalny: { ulamekMeczow: 2 / 3, liczPuchary: false } },
  ZZPN: { ...WZOR, kod: "ZZPN", pewnosc: "wczesniej" },
  KP: { ...WZOR, kod: "KP", pewnosc: "wczesniej" },
  POM: { ...WZOR, kod: "POM", pewnosc: "wczesniej", regionalny: { ulamekMeczow: 2 / 3, liczPuchary: true, zwolnieniDoWieku: 21 } },
  SWK: { ...WZOR, kod: "SWK", pewnosc: "potwierdzone" },
};

/** Przepisy dla świata gry (ZPN ścieżki gracza; nieprzeczytane — wzór, oznaczony „do potwierdzenia”). */
export function przepisyRezerw(s: Pick<StanGry, "sciezka">): PrzepisyRezerw {
  const z = zpnSciezki(s.sciezka);
  const p = PRZEPISY_REZERW[z.kod];
  if (p) return p;
  return { ...WZOR, kod: z.kod, pewnosc: "do potwierdzenia" };
}

/** Zasada klubowa (nie przepis): ilu zawodników kadry pierwszego zespołu w jednym meczu rezerw. Regulaminy limitu nie mają —
 *  to polityka klubu, żeby rezerwy ogrywały młodych (realnie: 2–4 „zejścia” po kontuzji lub po ławce). */
export const POLITYKA_KLUBU = {
  maksZPierwszej: 5,        // łącznie zawodników kadry wyższego zespołu w meczu rezerw
  maksStarszych: 3,         // w tym starszych niż „wiek bez limitu” (seniorzy)
  maksStarszychNaJedenPoziom: 2, // pierwszy zespół tylko o szczebel wyżej — seniorzy rzadziej schodzą (rezerwy niewiele słabsze)
  progPonadLige: 3,         // AI: OVR > mediana samodzielnych klubów ligi rezerw + 4 = „klasa ponad ligę”
  maksPonadLige: 1,         // AI i asystent: najwyżej tylu takich zawodników w jednym meczu rezerw
};

/** Rok kalendarzowy zakończenia sezonu (2026/27 → 2027). */
export const rokKoncaSezonu = (sezon: number) => sezon + 1;
