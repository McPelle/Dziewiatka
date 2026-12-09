// Gwiazdki raportu (#1158): obecne umiejętności i potencjał w skali 0,5–5 (co pół gwiazdki), ZAWSZE względem naszej kadry
// i ligi — 3 gwiazdki to „gra u nas w podstawie”, 5 — wyraźnie ponad naszego najlepszego na tej pozycji, 1 — poniżej
// rezerwowych. Liczone wyłącznie z przedziałów raportu (mgła wiedzy), nie z prawdziwych liczb zawodnika: szeroki
// przedział = szerokie widełki gwiazdek i niska pewność. Projekt własny (nie kopia żadnej gry).
import { KAT_POZ } from "../../data/pozycje";
import { SLOT, siatkaAktualna } from "../taktyka";
import { zakresUmiej } from "../zakresUmiej";
import type { Pozycja, RaportSkauta, StanGry, Zawodnik } from "../types";
import type { OcenaGwiazdek, Rekomendacja } from "./typy";

export const polGwiazdki = (x: number) => Math.max(0.5, Math.min(5, Math.round(x * 2) / 2));

/** Punkty odniesienia na pozycji: najsłabszy podstawowy i najlepszy w naszej kadrze. */
export function odniesieniePozycji(s: StanGry, poz: Pozycja): { podstawa: number; najlepszy: number; ileWSkladzie: number } {
  const k = s.kluby[s.mojKlub];
  let ile = 0;
  try { for (const id of siatkaAktualna(s)) if (KAT_POZ[SLOT[id]?.poz] === poz) ile++; } catch { /* brak taktyki */ }
  if (!ile) ile = poz === "BR" ? 1 : poz === "NAP" ? 2 : 4;
  const lista = (k?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter((z) => z && z.poz === poz).map((z) => z.umiej).sort((a, b) => b - a);
  const [lo, hi] = zakresUmiej(k?.poziom ?? 9);
  const domysl = (lo + hi) / 2;
  return { podstawa: lista[ile - 1] ?? lista[lista.length - 1] ?? domysl, najlepszy: lista[0] ?? domysl, ileWSkladzie: ile };
}

const skala = (x: number, podstawa: number, najlepszy: number) => {
  // 3★ = poziom najsłabszego podstawowego, 4★ = nasz najlepszy, 5★ = wyraźnie ponad (+5), poniżej podstawy 4,5 pkt na gwiazdkę
  const rozp = Math.max(2.5, najlepszy - podstawa);
  return x >= podstawa ? 3 + Math.min(1, (x - podstawa) / rozp) + Math.max(0, (x - Math.max(najlepszy, podstawa + rozp)) / 5) : 3 - (podstawa - x) / 4.5;
};

/** Ocena gwiazdkowa raportu (do list, krótkiej listy, wyników wyszukiwania i karty raportu). */
export function ocenaGwiazdek(s: StanGry, r: RaportSkauta, z?: Zawodnik): OcenaGwiazdek {
  const zz = z ?? s.zawodnicy[r.zId];
  const poz = (zz?.poz ?? "POM") as Pozycja;
  const { podstawa, najlepszy } = odniesieniePozycji(s, poz);
  const sr = (r.ovrMin + r.ovrMax) / 2, ps = (r.potMin + r.potMax) / 2;
  const wiek = zz?.wiek ?? 24;
  const potEf = (p: number, o: number) => (wiek >= 28 ? o + (p - o) * 0.3 : wiek >= 24 ? o + (p - o) * 0.7 : p); // potencjał dorosłego ≈ jego poziom
  const teraz = polGwiazdki(skala(sr, podstawa, najlepszy));
  const potencjal = Math.max(teraz, polGwiazdki(skala(potEf(ps, sr), podstawa, najlepszy)));
  const pewnosc = Math.round(Math.max(5, Math.min(98, 100 - (r.ovrMax - r.ovrMin) * 4.5 - (r.potMax - r.potMin) * 1.8 + (r.obs - 1) * 4)));
  const mlody = wiek <= 21;
  const rekomendacja: Rekomendacja =
    teraz >= 4.5 ? "wyraźne wzmocnienie" : teraz >= 3.5 ? "wzmocnienie"
    : teraz >= 2.5 ? (mlody && potencjal >= 4.5 ? "wzmocnienie" : "poziom składu")
    : teraz >= 1.5 ? (mlody && potencjal >= 4 ? "poziom składu" : "rezerwa")
    : mlody && potencjal >= 4 ? "rezerwa" : "nie dla nas";
  const odniesienie = teraz >= 4 ? "lepszy od naszego najlepszego na tej pozycji" : teraz >= 3 ? "na poziomie naszej podstawy" : teraz >= 2 ? "na poziomie naszych rezerwowych" : "poniżej naszej kadry";
  return {
    teraz, terazMin: polGwiazdki(skala(r.ovrMin, podstawa, najlepszy)), terazMax: polGwiazdki(skala(r.ovrMax, podstawa, najlepszy)),
    potencjal, potMin: Math.max(polGwiazdki(skala(r.ovrMin, podstawa, najlepszy)), polGwiazdki(skala(potEf(r.potMin, r.ovrMin), podstawa, najlepszy))),
    potMax: Math.max(polGwiazdki(skala(r.ovrMax, podstawa, najlepszy)), polGwiazdki(skala(potEf(r.potMax, r.ovrMax), podstawa, najlepszy))),
    rekomendacja, pewnosc, odniesienie,
  };
}

/** Gwiazdki jako tekst (dla wiadomości): „★★★½”. */
export function gwiazdkiTekst(x: number): string {
  const p = Math.floor(x); return "★".repeat(p) + (x - p >= 0.5 ? "½" : "");
}
