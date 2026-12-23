// Punkt 108 (lista 2): podatek od nieruchomości za własny obiekt klubu. KROK 0 — źródła (w UI tylko nazwy aktów, bez linków):
//  • ustawa z dnia 12 stycznia 1991 r. o podatkach i opłatach lokalnych (Dz. U. z 2025 r. poz. 707): art. 5 ust. 1 pkt 3 —
//    od budowli 2% ich wartości (stawka ustawowa, rada gminy może uchwalić niższą); art. 6 ust. 2 — obowiązek od 1 stycznia
//    roku po roku zakończenia budowy; art. 6 ust. 9 pkt 3 — osoba prawna wpłaca raty do 15. dnia każdego miesiąca, za
//    styczeń do 31 stycznia; art. 7 ust. 1 pkt 5 — zwolnienie obiektów stowarzyszeń zajętych WYŁĄCZNIE na sport dzieci
//    i młodzieży; art. 7 ust. 3 — rada gminy może wprowadzić inne zwolnienia (gra nie zna uchwał gmin → bez zwolnienia).
//  • obwieszczenie Ministra Finansów i Gospodarki z dnia 1 sierpnia 2025 r. (M.P. poz. 726) — górne granice stawek
//    kwotowych na 2026 (grunty działalności gospodarczej 1,45 zł/m², budynki działalności 35,53 zł/m² — stałe niżej).
// Zakres gry: tylko klub z WŁASNYM obiektem (zakładanie klubu: „budowa nowego boiska”) — o własności stadionów prawdziwych
// klubów gra nie ma danych (większość to obiekty gmin/MOSiR w użyczeniu lub dzierżawie, podatek płaci właściciel), więc ich
// nie opodatkowuje. Podstawa: budowla = boisko z trybuną, wartość = koszt budowy z procesu zakładania (MODEL gry).
// Grunty i budynki (szatnie) — luka: gra nie zna ich powierzchni. UKS (ustawa o sporcie, art. 4 ust. 1–3: działa na zasadach Prawa o
// stowarzyszeniach, członkami w szczególności uczniowie) — zwolniony z art. 7 ust. 1 pkt 5 (MODEL: cały obiekt zajęty na sport młodzieży).
import { wplac } from "./ksiegaFinansow";
import { dataGry } from "./extranet";
import type { Klub, StanGry } from "./types";

export const PODATEK_NIERUCHOMOSCI = {
  budowle: 0.02, // art. 5 ust. 1 pkt 3 — stawka ustawowa (górna)
  rokStawek: 2026,
  gruntyDzialalnosc: 1.45, budynkiDzialalnosc: 35.53, // M.P. 2025 poz. 726 — górne granice na 2026 (zł/m², poza modelem: brak powierzchni)
  dzienRaty: 15, dzienRatyStyczen: 31, // art. 6 ust. 9 pkt 3
} as const;

export interface PodatekKlubu { naliczany: boolean; powod: string; wartosc: number; roczny: number; rata: number; odRoku: number }

/** Stan podatku klubu: czy naliczany (własny obiekt, bez zwolnienia), podstawa, kwota roczna i miesięczna rata. */
export function podatekKlubu(k: Klub | undefined): PodatekKlubu {
  const z = k?.zakladanie;
  const wartosc = z?.obiekt === "budowa" ? Math.max(0, z.wartoscObiektu ?? 0) : 0, odRoku = (z?.rokObiektu ?? 0) + 1;
  if (!k || !z || z.obiekt !== "budowa") return { naliczany: false, powod: "obiekt nie jest własnością klubu (podatek płaci właściciel obiektu)", wartosc: 0, roczny: 0, rata: 0, odRoku: 0 };
  if (z.forma === "uks") return { naliczany: false, powod: "zwolnienie: obiekt stowarzyszenia zajęty na sport dzieci i młodzieży", wartosc, roczny: 0, rata: 0, odRoku };
  const roczny = Math.round(wartosc * PODATEK_NIERUCHOMOSCI.budowle);
  return { naliczany: roczny > 0, powod: "", wartosc, roczny, rata: Math.round(roczny / 12), odRoku };
}

/** Raty za miesiące, których termin minął (catch-up przy przerwie w rozgrywkach). Wołane co kolejkę (sezon.ts). */
export function rozliczPodatekNieruchomosci(s: StanGry): string[] {
  const k = s.kluby[s.mojKlub]; const p = podatekKlubu(k); if (!k || !p.naliczany) return [];
  const d = dataGry(s), rok = d.getFullYear(), mies = d.getMonth(), dz = d.getDate();
  const z = k.zakladanie!; const out: string[] = [];
  // ostatni zapłacony miesiąc jako rok*12+mies (−1 = przed pierwszym terminem)
  let ost = z.podatekDo ?? p.odRoku * 12 - 1;
  const teraz = rok * 12 + mies - (dz >= (mies === 0 ? PODATEK_NIERUCHOMOSCI.dzienRatyStyczen : PODATEK_NIERUCHOMOSCI.dzienRaty) ? 0 : 1);
  let ile = 0;
  while (ost < teraz && ile < 24) { ost++; ile++; wplac(s, k.id, -p.rata, "obiekt"); }
  if (ile) { z.podatekDo = ost; out.push(`🏛 Podatek od nieruchomości (budowla — własny stadion): ${ile > 1 ? `${ile} raty` : "rata"} ${(p.rata * ile).toLocaleString("pl-PL")} zł na rachunek gminy (2% wartości obiektu rocznie, raty do 15. dnia miesiąca).`); }
  return out;
}
