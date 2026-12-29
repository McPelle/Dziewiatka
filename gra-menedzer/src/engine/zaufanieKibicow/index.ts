// Zaufanie kibiców i sondaże — publiczne API (README: scripts/kibice-zaufanie/README.md).
//
//   kibiceDzien(s)                       — raz dziennie (dzien.ts): pochłanianie zmian innych modułów, ceny, transfery,
//                                          wygasanie pamięci, powrót do punktu równowagi
//   kibiceKolejka(s, wynik)              — po meczu ligowym (sezon.ts → tydzien): niespodzianka względem oczekiwań, derby
//   rozliczSezonKibicow(s, {...})        — koniec sezonu (sezon.ts): cel zarządu, awans/spadek → zaufanie i pamięć
//   zmienZaufanie(s, d, kat, opis)       — zmiana z opisem i malejącym zwrotem (dla innych modułów; zamiast `s.zaufanieKibicow +=`)
//   wyjasnienieZaufania(s)               — dla UI: nastrój, punkt równowagi, składniki, ostatnie zmiany, sezony
//   zlecSondaz(s, temat) / tematyDostepne(s) / sondazeKlubu(s) — sondaże (łańcuch reżysera „sondazKibicow”)
//   zgodaSondazu(s, temat, klucz?)       — czy kibice zgodzili się w ważnym sondażu (hak: naming, transfer z obozu rywala)
import { rozpocznijLancuch } from "../generatorWydarzen/rezyser";
import { zarejestrujSzablon } from "../generatorWydarzen/szablony";
import { sondazKibicow } from "./szablon";
import type { StanGry } from "../types";
import { nastroj, przeliczRownowage, stanZaufania } from "./model";
import { NAZWA_TEMATU, ofertaNaming, tematyDostepne } from "./sondaze";
import type { Skladnik, Sondaz, SezonZaufania, TematSondazu, WpisZaufania } from "./typy";

zarejestrujSzablon(sondazKibicow); // sondaż kibiców w reżyserze (łańcuch z decyzjami) — rejestracja stąd, bez cyklu importów

export { kibiceDzien, kibiceKolejka, rozliczSezonKibicow, zmienZaufanie, zgodaSondazu, nastroj, stanZaufania, oczekiwaneMiejsce, zwrot, bazaSzczebla, type RozliczenieSezonu } from "./model";
export { tematyDostepne, NAZWA_TEMATU, IKONA_TEMATU, opisWynikow, kanalSondazu } from "./sondaze";
export { segmentyKibicow, bazaKibicow } from "./segmenty";
export type * from "./typy";

export interface Wyjasnienie {
  wartosc: number; rownowaga: number; nastroj: string; trend7: number;
  oczekiwane: number; miejsce?: number;
  podsumowanie: string;
  skladniki: Skladnik[];
  ostatnie: WpisZaufania[];
  sezon: SezonZaufania; historia: SezonZaufania[];
}

/** Wyjaśnienie dla gracza: dlaczego kibice są tam, gdzie są, i dokąd zmierzają. */
export function wyjasnienieZaufania(s: StanGry): Wyjasnienie {
  const st = stanZaufania(s);
  if (!st.skladniki.length) przeliczRownowage(s, st, true);
  const z = s.zaufanieKibicow ?? 60; const dz = s.licznikDni ?? 0;
  const trend7 = st.dziennik.filter((x) => dz - x.dz < 7).reduce((a, x) => a + x.d, 0);
  const E = st.rownowaga;
  const glowne = [...st.skladniki].filter((x) => Math.abs(x.v) >= 1).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 2);
  const kier = E - z > 3 ? "Nastroje będą się poprawiać" : z - E > 3 ? "Nastroje będą opadać" : "Nastroje są stabilne";
  const pods = `${kier}${kier.endsWith("stabilne") ? ", wokół" : " w stronę"} ok. ${Math.round(E)}/100${glowne.length ? ` — najwięcej waży: ${glowne.map((x) => `${x.t} (${x.v > 0 ? "+" : "−"}${Math.abs(Math.round(x.v))})`).join(", ")}` : ""}.`;
  const tab = st.skladniki.find((x) => x.kat === "tabela");
  const m = tab ? Number((tab.t.match(/^(\d+)\./) ?? [])[1]) : NaN;
  return {
    wartosc: z, rownowaga: E, nastroj: nastroj(z), trend7, oczekiwane: st.oczekiwane, miejsce: Number.isFinite(m) ? m : undefined,
    podsumowanie: pods, skladniki: [...st.skladniki].sort((a, b) => b.v - a.v), ostatnie: st.dziennik.slice(0, 25), sezon: st.sez, historia: st.historia,
  };
}

/** Krótka linijka (Pulpit, raport zarządu). */
export function linijkaZaufania(s: StanGry): string {
  const w = wyjasnienieZaufania(s);
  const t = w.trend7 >= 1 ? "↑" : w.trend7 <= -1 ? "↓" : "→";
  return `${w.nastroj} ${t} · równowaga ok. ${Math.round(w.rownowaga)}`;
}

/** Zleca sondaż na żądanie gracza. Zwraca komunikat błędu albo null. */
export function zlecSondaz(s: StanGry, temat: TematSondazu): string | null {
  const t = tematyDostepne(s).find((x) => x.temat === temat);
  if (!t) return "Nieznany temat.";
  if (!t.ok) return t.powod ?? "Teraz nie można.";
  const dane: Record<string, string | number> = { temat, gracz: 1, ...(t.dane ?? {}) };
  if (temat === "naming") {
    const of = ofertaNaming(s); // oferta naming rights z generatora sponsorów
      if (!of) return "Żadna firma nie jest teraz zainteresowana nazwą stadionu.";
    Object.assign(dane, of);
  }
  const l = rozpocznijLancuch(s, "sondazKibicow", dane);
  return l ? null : "Nie udało się ogłosić sondażu.";
}

export function sondazeKlubu(s: StanGry): Sondaz[] { return stanZaufania(s).sondaze.filter((x) => !x.dane?.szkic); }
export const nazwaTematu = (t: TematSondazu) => NAZWA_TEMATU[t];
