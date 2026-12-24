// Sesja 6 (2.1.21, MODEL): przegląd trenerów klubów AI w przerwach — zarząd ocenia rundę (przerwa zimowa) i cały sezon (lato),
// a nie tylko „gorącą posadę” w trakcie rundy. Odniesienie (scripts/ekonomia-rownowaga/trenerzyDziesiec.ts): Ekstraklasa
// ~14 zmian/sezon bez tymczasowych (tabele Wikipedii 2016/17–2025/26), w tym ~7 w trakcie rundy (Stachnik i Wolak, ZN Pol. Śl.
// OiZ 218, 2025) — reszta w przerwach: latem 1–6 przed sezonem, zimą kilka. Progi i szanse — MODEL; pomiar 10 sezonów
// (trenerzyDziesiec): Ekstraklasa 14,2 / sezon (ziarno 2026) i ~16 (ziarno 7); przed zmianą 10,8 (w trakcie rundy 9,4).
import { obsadzWakat, uwolnijTrenera } from "../../data/trenerzy";
import { szansa } from "../losuj";
import type { Liga, StanGry } from "../types";
import { notujZmianeTrenera } from "../kronikaSwiata/stan";
import { stanKaruzeli, wiad } from "./stan";

type Okno = "zima" | "lato";
/** Przegląd kodu 2.1.22 (MODEL): od poziomu 5 (IV liga, klasy okręgowa–C) renoma klubów jest prawie równa, a „oczekiwane miejsce”
 *  mało mówi — trener amatorskiej drużyny rzadziej traci pracę za tabelę (często społecznik, trudno o następcę). Szansa ×0,4. */
export const mnoznikPoziomuZwolnien = (poziom: number) => (poziom >= 5 ? 0.4 : 1);
/** Szansa zmiany trenera w przerwie (MODEL): rozczarowanie = miejsce w tabeli minus oczekiwane wg renomy. */
export function szansaPrzegladu(okno: Okno, rozczarowanie: number): number {
  if (okno === "zima") return rozczarowanie >= 4 ? Math.min(0.25, 0.08 + (rozczarowanie - 4) * 0.03) : 0;
  // lato: zawiedzione oczekiwania albo „nowe otwarcie” (koniec umowy, inny pomysł zarządu) także przy przeciętnym sezonie
  return rozczarowanie >= 3 ? Math.min(0.4, 0.16 + (rozczarowanie - 3) * 0.04) : rozczarowanie >= 0 ? 0.06 : 0.02;
}

/** Przegląd jednej ligi: zwraca liczbę zmian. `tabela` — kolejność klubów (1. miejsce pierwsze). */
export function przegladTrenerowLigi(s: StanGry, liga: Liga, tabela: string[], okno: Okno, pomin: (klubId: string) => boolean): number {
  const n = tabela.length; if (n < 6) return 0;
  const wgRenomy = [...liga.kluby].sort((a, b) => (s.kluby[b]?.renoma ?? 0) - (s.kluby[a]?.renoma ?? 0));
  const oczek = new Map(wgRenomy.map((id, i) => [id, i + 1]));
  const K = stanKaruzeli(s); const moj = s.kluby[s.mojKlub];
  const limit = Math.max(1, Math.round(n * (okno === "lato" ? 0.4 : 0.2))); // MODEL: lato do 40% ligi, zima do 20%
  let zmian = 0;
  for (let pos = 0; pos < n && zmian < limit; pos++) {
    const kid = tabela[pos]; const k = s.kluby[kid];
    if (!k || kid === s.mojKlub || k.wlasny || pomin(kid) || K.tymczasowi[kid]) continue;
    if (k.trenerOd != null && k.trenerOd >= s.sezon && okno === "zima") continue; // zatrudniony w tym sezonie — dostaje wiosnę
    const rozcz = pos + 1 - (oczek.get(kid) ?? pos + 1);
    if (!szansa(szansaPrzegladu(okno, rozcz) * mnoznikPoziomuZwolnien(k.poziom))) continue;
    const stary = `${k.trenerImie ?? ""} ${k.trenerNazwisko ?? ""}`.trim() || "trener";
    uwolnijTrenera(s, k); obsadzWakat(s, k);
    const nowy = `${k.trenerImie ?? ""} ${k.trenerNazwisko ?? ""}`.trim();
    notujZmianeTrenera(s, k, stary, nowy, rozcz >= 3 ? "wyniki" : "zarzad");
    K.zmiany.push({ klubId: k.id, sezon: s.sezon, kolejka: s.kolejka, kto: nowy, powod: "zwolnienie" });
    if (K.zmiany.length > 400) K.zmiany.splice(0, K.zmiany.length - 400);
    zmian++;
    if (moj && (k.poziom === moj.poziom || k.poziom <= 2))
      wiad(s, okno === "zima"
        ? `🔄 ${k.nazwa} zmienia trenera w przerwie zimowej (${stary}, ${pos + 1}. miejsce po rundzie) — wiosnę zacznie ${nowy} (UEFA ${k.trenerLicencja ?? "—"}).`
        : `🔄 ${k.nazwa} po sezonie ${rozcz >= 3 ? `poniżej oczekiwań (${pos + 1}. miejsce)` : "stawia na nowe otwarcie"} — ${stary} odchodzi, przygotowania poprowadzi ${nowy} (UEFA ${k.trenerLicencja ?? "—"}).`);
  }
  return zmian;
}
