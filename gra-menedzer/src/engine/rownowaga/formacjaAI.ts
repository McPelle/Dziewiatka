// Formacja klubu AI pod rywala (N33, łatka 1.6). Asystent AUTO gracza przed każdym meczem ocenia ustawienia modelem
// wyniku (generatorTaktyki/modelMeczu) i wybiera to, które daje najwięcej oczekiwanych punktów z TYM rywalem, a kluby AI
// grały jedną formacją z hasza id klubu — bez względu na kadrę i przeciwnika. To była przewaga gracza „za darmo”.
// Teraz trener AI też analizuje rywala: te same składniki silnika (autoSklad → silaSkladu, starcie kształtów, xgSil
// szczebla, atut boiska, Poisson z modelMeczu), ale lżej i bez instrukcji — kilka formacji-kandydatów, wynik liczony RAZ
// na mecz (pamięć na kolejkę). Deterministycznie (bez losowania), więc symulacja i jej ziarna się nie rozjeżdżają.
// Rywal widziany „z zewnątrz”: klub gracza — jego ostatnie ustawienie (s.taktyka.formacja), klub AI — jego bazowa formacja.
// Dzięki temu analiza AUTO gracza (rywal.ts) i mecz dostają tę samą formację rywala, a wybór nie zapętla się.
// Realia szczebli: trener w klasie A/B nie przestawia drużyny co tydzień — im niższa liga, tym mniej kandydatów.
import type { StanGry } from "../types";
import { autoSklad, FORMACJE, silaSkladu } from "../mecz";
import { starcieKsztaltow } from "../taktyka";
import { atutSzczebla, xgSil } from "../modelWyniku";
import { punktyPoissona } from "../generatorTaktyki/modelMeczu";

/** Dawna stała reguła: ulubione ustawienie trenera klubu (hasz id) — punkt wyjścia i „znane” ustawienie drużyny. */
export function formacjaBazowaAI(klubId: string): string {
  const f = Object.keys(FORMACJE);
  return f[klubId.charCodeAt(klubId.length - 1) % f.length];
}

/** Kandydaci wg szczebla (licencja i sztab trenera AI — jak ograniczenia narzędzi gracza). */
const KANDYDACI: Record<"centralne" | "regionalne" | "okregowe", string[]> = {
  centralne: ["4-2-3-1", "4-3-3", "4-4-2", "4-1-4-1", "3-5-2", "5-3-2"],
  regionalne: ["4-4-2", "4-2-3-1", "4-3-3"],
  okregowe: ["4-4-2"],
};
/** Premia (oczekiwane punkty) za ustawienie, które drużyna zna — zmiana tylko przy wyraźnym zysku. */
const PREMIA_ZNANEJ = 0.05;
/** Dopuszczalna zmiana łącznej liczby oczekiwanych goli meczu względem ulubionego ustawienia (neutralność kalibracji). */
const TOLERANCJA_GOLI = 0.03;

// Sesja 2 (zapis = gra bez przerwy): pamięć kolejki w stanie gry (s.formacjeAI), nie w pamięci modułu — wybór trenera
// z dnia przed zapisem obowiązuje po wczytaniu (wcześniej po wczytaniu formacja liczyła się od nowa z innego stanu kadry)
const pamiec = (s: StanGry): { klucz: string; m: Record<string, string> } => {
  const klucz = `${s.sezon}|${s.kolejka}`;
  if (!s.formacjeAI || s.formacjeAI.klucz !== klucz) s.formacjeAI = { klucz, m: {} };
  return s.formacjeAI;
};
/** Kopia pamięci kolejki na kopię stanu (structuredClone gubi WeakMap): kopia stanu gra tą samą formacją AI, którą trener
 *  rywala już wybrał w tej kolejce w oryginale (testy „krok w krok”, scripts/parytet-trybow/krokWKrok.ts). */
export function kopiujPamiecFormacji(z: StanGry, kopia: StanGry): void {
  const p = z.formacjeAI; if (p) kopia.formacjeAI = { klucz: p.klucz, m: { ...p.m } };
}

/** Formacja klubu AI na mecz z rywalem (liczona raz na kolejkę dla pary klub–rywal). */
export function formacjaAIPodRywala(s: StanGry, klubId: string, rywalId: string, bazaTrenera?: string): string {
  const baza = bazaTrenera ?? formacjaBazowaAI(klubId); // punkt 43: ulubione ustawienie z tożsamości trenera (karuzelaTrenerska)
  const k = s.kluby[klubId], r = s.kluby[rywalId];
  if (!k || !r || klubId === s.mojKlub || !k.zawodnicy?.length || !r.zawodnicy?.length) return baza;
  const p = pamiec(s);
  const id = `${klubId}>${rywalId}`;
  const zap = p.m[id];
  if (zap) return zap;
  let wynik = baza;
  try { wynik = wybierz(s, klubId, rywalId, baza); } catch { /* awaryjnie: stała formacja */ }
  p.m[id] = wynik;
  return wynik;
}

function wybierz(s: StanGry, klubId: string, rywalId: string, baza: string): string {
  const k = s.kluby[klubId];
  const lista = k.poziom <= 4 ? KANDYDACI.centralne : k.poziom <= 6 ? KANDYDACI.regionalne : KANDYDACI.okregowe;
  const kandydaci = [baza, ...lista.filter((f) => f !== baza && FORMACJE[f])];
  if (kandydaci.length < 2) return baza;
  // rywal tak, jak go widać przed meczem: gracz — jego ostatnie ustawienie, AI — formacja bazowa
  const fR = rywalId === s.mojKlub && FORMACJE[s.taktyka?.formacja] ? s.taktyka.formacja : formacjaBazowaAI(rywalId);
  const silaR = silaSkladu(s, autoSklad(s, rywalId, fR), fR, false);
  const poziom = k.poziom;
  // gospodarz: najbliższy mecz ligowy tej pary (terminarz kolejki); brak — liczymy jak na neutralnym
  const kol = s.ligi[poziom - 1]?.terminarz?.[s.kolejka] ?? [];
  const para = kol.find(([d, g]) => (d === klubId && g === rywalId) || (d === rywalId && g === klubId));
  const atut = atutSzczebla(poziom) * 1.12;
  const [mojeB, ichB] = !para ? [1, 1] : para[0] === klubId ? [atut, 0.92] : [0.92, atut];
  let best = baza, bestPkt = -Infinity, sumaBazy = 0;
  for (const f of kandydaci) {
    const sm = silaSkladu(s, autoSklad(s, klubId, f), f, false);
    const kM = starcieKsztaltow(f, fR), kR = starcieKsztaltow(fR, f);
    const my = xgSil(sm.atak, silaR.obrona, poziom) * mojeB * kM.atak * kR.przeciek;
    const oni = xgSil(silaR.atak, sm.obrona, poziom) * ichB * kR.atak * kM.przeciek;
    // kalibracja lig bez zmian: ustawienie, które podbija/dusi łączną liczbę goli meczu o > 3% względem ulubionego, odpada
    // (inaczej cała liga przeszłaby na ofensywne formacje i średnia goli wzrosłaby o 6–8% — pomiar n33.ts, łatka 1.6)
    if (f === baza) sumaBazy = my + oni; else if (Math.abs(my + oni - sumaBazy) > TOLERANCJA_GOLI * sumaBazy) continue;
    const pkt = punktyPoissona(my, oni).pkt + (f === baza ? PREMIA_ZNANEJ : 0);
    if (pkt > bestPkt + 1e-9) { best = f; bestPkt = pkt; }
  }
  return best;
}
