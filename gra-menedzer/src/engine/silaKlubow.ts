// Siła klubów wg PRAWDZIWYCH wyników (kalibrator scripts/sila/kalibruj.ts → src/data/silaKlubow.ts).
//
// Przy starcie gry (swiat.ts: nowaGra) każda liga po wygenerowaniu kadr jest „dostrajana”: różnice siły klubów w obrębie
// ligi (średni OVR najlepszej jedenastki) ustawiane są tak, by faworyci i outsiderzy odpowiadali rzeczywistości —
// siła z rankingu (punkty na mecz + bilans bramek z sezonów 2024/25–2026/27, starsze sezony wygasają, szczeble powiązane
// awansami i spadkami). Średnia siła ligi się NIE zmienia (poziomy szczebli to osobna kalibracja: kalibracja.ts, UMIEJ),
// przesuwane są tylko odchylenia klubów od średniej ligi. Kluby bez danych (np. wylosowane) zachowują dotychczasową,
// losową klasę. Deterministycznie z danych; losowość tylko ta, którą i tak ma generator kadr.
import { rozwinAtrybuty } from "./atrybuty";
import type { Liga, StanGry } from "./types";
import { SILA_KLUBOW, SILA_MAPA } from "../data/silaKlubow";

/** Przełącznik (laboratorium / kalibrator porównują świat „przed” i „po”). */
export const USTAWIENIA_SILY = { wlaczona: true };

const srednia = (t: number[]) => (t.length ? t.reduce((a, b) => a + b, 0) / t.length : 0);

/** Średni OVR najlepszej jedenastki (jak swiat.ts: silaKlubu — lokalnie, bez importu swiat.ts: brak cyklu). */
function silaXI(s: StanGry, klubId: string): number {
  const u = (s.kluby[klubId]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]?.umiej ?? 0).sort((a, b) => b - a).slice(0, 11);
  return srednia(u);
}

/** Wpis siły klubu po nazwie w grze: [siła w pkt/mecz względem Ekstraklasy, liczba meczów w danych]. */
export function silaRealna(nazwa: string): readonly [number, number] | undefined {
  return SILA_KLUBOW[nazwa];
}

/** Odchylenie punktów na mecz od średniej ligi → odchylenie OVR jedenastki (odwrotność krzywej silnika meczu,
 *  zmierzonej symulacją: ppm = A · tanh(k · ΔOVR) na każdym szczeblu). */
export function ovrZPpm(ppm: number, poziom: number): number {
  const [A, k] = SILA_MAPA[Math.max(0, Math.min(poziom, SILA_MAPA.length) - 1)] ?? [1.3, 0.09];
  const u = Math.max(-0.93, Math.min(0.93, ppm / A));
  return Math.atanh(u) / k;
}

/** Przesuwa OVR całej kadry klubu o `delta` (zachowuje hierarchię w kadrze; potencjał nie blokuje korekty). */
export function przesunKadre(s: StanGry, klubId: string, delta: number, pensja?: (umiej: number, poziom: number) => number) {
  const k = s.kluby[klubId];
  if (!k || Math.abs(delta) < 0.05) return;
  for (const id of k.zawodnicy) {
    const z = s.zawodnicy[id];
    if (!z) continue;
    const zapas = Math.max(0, z.potencjal - z.umiej);
    if (delta > 0) z.potencjal = Math.max(z.potencjal, z.umiej + delta + 0.01);
    rozwinAtrybuty(z, delta);
    z.potencjal = Math.min(95, Math.max(z.potencjal, z.umiej + (delta < 0 ? Math.min(zapas, 3) : 0)));
    if (pensja) z.pensja = pensja(z.umiej, k.poziom);
  }
}

/** Cel: odchylenie siły jedenastki od średniej ligi (OVR) dla klubów z danymi; undefined = brak danych. */
export function celeLigi(s: StanGry, liga: Liga): (number | undefined)[] {
  const th = liga.kluby.map((id) => SILA_KLUBOW[s.kluby[id]?.nazwa ?? ""]);
  const znane = th.filter((x): x is readonly [number, number] => !!x);
  if (znane.length < Math.max(4, liga.kluby.length * 0.5)) return liga.kluby.map(() => undefined);
  const sr = srednia(znane.map((x) => x[0]));
  const cele = th.map((x) => (x ? ovrZPpm(x[0] - sr, liga.poziom) : undefined));
  const srC = srednia(cele.filter((x): x is number => x !== undefined)); // krzywa nieliniowa — wyśrodkuj
  return cele.map((c) => (c === undefined ? undefined : c - srC));
}

/** Dostraja siłę klubów jednej ligi do prawdziwych wyników (wywołanie: swiat.ts nowaGra, po wygenerowaniu kadr ligi). */
export function dostrojSileLigi(s: StanGry, liga: Liga, pensja?: (umiej: number, poziom: number) => number) {
  if (!USTAWIENIA_SILY.wlaczona || liga.kluby.length < 4) return;
  const cele = celeLigi(s, liga);
  if (cele.every((c) => c === undefined)) return;
  // Kluby z prawdziwymi składami i wyceną rynkową (Ekstraklasa, 1. Liga) mają już siłę „z rynku” — łączymy ją z wynikami
  // wg ilości danych (n / (n + 15)); kluby z kadrą generowaną dostają cel w całości (ich dotychczasowa klasa była losowa).
  const waga = liga.kluby.map((id, i) => {
    if (cele[i] === undefined) return 0;
    const n = SILA_KLUBOW[s.kluby[id].nazwa]?.[1] ?? 0;
    const rynek = s.kluby[id].zawodnicy.some((zid) => (s.zawodnicy[zid]?.wartoscReal ?? 0) > 0);
    return rynek ? n / (n + 15) : 1;
  });
  for (let przebieg = 0; przebieg < 3; przebieg++) {
    const sily = liga.kluby.map((id) => silaXI(s, id));
    const sr = srednia(sily);
    const zmiany = liga.kluby.map((_, i) => (cele[i] === undefined ? 0 : (cele[i]! - (sily[i] - sr)) * waga[i]));
    const korekta = srednia(zmiany); // średnia siła ligi bez zmian
    liga.kluby.forEach((id, i) => przesunKadre(s, id, zmiany[i] - korekta, pensja));
  }
}
