// Piłka meczu w scenie 3D. 11 × 11: katalog rozgrywek 2026/27 (engine/pilki) i decyzja sędziego o piłce zimowej (realizmMeczu) — ta sama
// piłka co na postumencie, w relacji i w podglądzie. Hala i plaża: katalog nie ma ich piłek, więc wpisy są tutaj:
//  • hala — rozmiar 4 (Przepisy Gry w Futsal, Przepis 2: 62–64 cm, 400–440 g); liga centralna: piłka zgrzewana z 32 paneli, biel i czerwień
//    (producent wg oferty ligi, stan „prawdopodobne”); niżej — piłka organizatora;
//  • plaża — rozmiar 5 (Przepisy Gry w Piłkę Nożną Plażową, Przepis 2: 68–70 cm, 400–440 g); regulamin PZPN 2026 nie podaje modelu,
//    więc piłka organizatora w barwach widocznych na piasku (MODEL).
// Rozmiar w scenie bierze się z profilu dyscypliny (rdzen/pilka: R), nie stąd.
import { PILKI, markaPilki, pilkaRozgrywek, decyzjaPilkiZimowej, type BarwyPilki, type PilkaMeczu, type ProducentPilki } from "../../../../src/engine/pilkaRozgrywek";
import { pilkaDlaTozsamosci } from "../../../../src/engine/pilki";
import { oprawaRozgrywek, pilkaZimowaMeczu } from "../../../../src/engine/realizmMeczu";
import type { MeczLive } from "../../../../src/engine/meczNaZywo";
import type { StanGry } from "../../../../src/engine/types";

const wpis = (id: string, producent: ProducentPilki, model: string, wzor: PilkaMeczu["wzor"], barwy: BarwyPilki, opis: string, pewnosc: PilkaMeczu["pewnosc"]): PilkaMeczu => { const m = markaPilki(producent);
  return { id, nazwa: `${m.nazwa} ${model} — ${opis}`, marka: { id: m.id, nazwa: m.nazwa }, model, wzor, barwy, zimowa: barwy, zimowaProducenta: false, oficjalna: pewnosc !== "niepotwierdzone", pewnosc, baza: barwy.baza, pas1: barwy.p1, pas2: barwy.p2, szwy: barwy.linia }; };
const B = (baza: string, p1: string, p2: string, p3: string, linia: string, znak = "#111111"): BarwyPilki => ({ baza, p1, p2, p3, linia, znak });

/** Piłka hali albo plaży wg szczebla (1 — najwyższa liga). */
export function pilkaMalejGry(d: "futsal" | "plaza", poziom = 1): PilkaMeczu {
  if (d === "plaza") return wpis("plaza", "neutralna", "Plaża", "klasyczny", B("#fbf6e6", "#f2b705", "#1f6fd1", "#111111", "#b9b2a0"), "piłka organizatora (plaża, rozmiar 5)", "niepotwierdzone");
  if (poziom <= 1) return wpis("futsal", "select", "Szlif Hala", "szlif", B("#f7f7f7", "#d9202c", "#8d1420", "#111111", "#a9a9ad"), "piłka ligi (hala, rozmiar 4)", "prawdopodobne");
  const n = PILKI.neutralna; return wpis("futsalOrg", "neutralna", "Hala", n.wzor, n.barwy, "piłka organizatora (hala, rozmiar 4)", "niepotwierdzone");
}
/** Piłka tego meczu i to, czy jest w wersji zimowej (tylko płyta pod śniegiem — decyzja sędziego, jedna dla całej gry). */
export function pilkaSceny(s: StanGry, m: MeczLive, hala: { dyscyplina: string } | undefined, pogoda: string | undefined): { pilka: PilkaMeczu; zima: boolean } {
  if (hala) return { pilka: pilkaMalejGry(hala.dyscyplina === "plaza" ? "plaza" : "futsal", m.poziom || 1), zima: false };
  const zima = (() => { try { return pilkaZimowaMeczu(s, m); } catch { return undefined; } })() ?? decyzjaPilkiZimowej({ widok3d: pogoda }).zimowa;
  try { const t = oprawaRozgrywek(s, m); if (t) return { pilka: pilkaDlaTozsamosci(s, t, m.dom.klubId), zima }; } catch { /* mecz bez rozgrywek */ }
  return { pilka: pilkaRozgrywek({ klucz: "sparing", rodzaj: "sparing", poziom: m.poziom, zpn: "", nazwa: "" }, {}), zima };
}
