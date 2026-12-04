// Fizyka zagrań z silnika meczu (dla fizyki piłki w 3D — ui/three/fizykaPilki.ts liczy tor, Magnusa, kozły i toczenie):
// każdemu odcinkowi sekwencji akcji silnik dopisuje rodzaj zagrania, prędkość startową i rotację wynikającą z ATRYBUTÓW
// zagrywającego (technika, podania, dośrodkowania, strzał z dystansu, wolne, siła, słabsza noga) i z sytuacji (dośrodkowanie
// z prawej nogi do środka = „rogal” do bramki, strzał po długim rogu z podkręceniem, przerzut z rotacją wsteczną).
// Realne zakresy: podanie po ziemi 10–18 m/s, długie 18–26 m/s, strzał 22–33 m/s (rekordy ~35+), rotacja do ~10 obr/s.
import type { StanGry, Zawodnik } from "../types";
import { detale, IDX } from "../umiejetnosci";
import type { FizykaZagrania } from "./typy";

/** Minimalny kształt punktu akcji (PunktAkcji z meczNaZywo) — bez importu silnika (unikamy cyklu). */
interface Pkt { x: number; y: number; h?: number; hk?: number; nosnik?: string; zdarzenie?: string; fiz?: FizykaZagrania }

const um = (z: Zawodnik | undefined, k: keyof typeof IDX) => (z ? detale(z)[IDX[k]] : 45);
const r2 = (x: number) => Math.round(x * 100) / 100;

/** Dopisuje `fiz` do punktów sekwencji (od drugiego): fizyka zagrania z poprzedniego punktu do tego. Deterministyczne
 *  z pozycji i id zawodników (powtórka z tej samej sekwencji wygląda tak samo). */
export function uzupelnijFizyke(s: StanGry, sek: Pkt[]): void {
  for (let i = 1; i < sek.length; i++) {
    const a = sek[i - 1], b = sek[i];
    if (b.fiz) continue;
    const z = a.nosnik ? s.zawodnicy[a.nosnik] : undefined;
    const dx = (b.x - a.x) * 1.05, dy = (b.y - a.y) * 0.68, d = Math.hypot(dx, dy); // metry
    const h = Math.max(b.h ?? 0, b.hk ?? 0);
    const strzal = b.zdarzenie === "strzal" || b.zdarzenie === "gol" || b.zdarzenie === "obrona" || b.zdarzenie === "slupek";
    const glowka = strzal && (a.h ?? 0) >= 1.8;
    // pseudolosowość z pozycji (stała dla tej samej sekwencji)
    const ps = Math.abs(Math.sin(a.x * 12.9898 + b.y * 78.233 + i * 3.7)) % 1;
    const tech = um(z, "tech"), sila = um(z, "sila");
    // noga: lewonożny (z.noga) podkręca w przeciwną stronę
    const lewa = (z as { noga?: string } | undefined)?.noga === "lewa";
    const znakNogi = lewa ? -1 : 1;
    let f: FizykaZagrania;
    if (glowka) f = { r: "gl", v: r2(10 + um(z, "glow") / 10 + (sila - 50) / 25), k: 0, t: -0.1 };
    else if (strzal) {
      const dyst = d > 20;
      const moc = dyst ? um(z, "dyst") : um(z, "wyk");
      const v = 21 + moc / 9 + (sila - 50) / 18 + (dyst ? 2 : 0);
      // „rogal” po długim rogu u technicznych, „knuckleball” (bez rotacji) u silnych przy wolnych, płaski z górną rotacją
      const krec = (b.zdarzenie === "gol" || ps < 0.55) && tech > 55 ? znakNogi * Math.sign(dy || 1) * -1 * Math.min(1, (tech - 45) / 55) * (0.4 + ps * 0.6) : 0;
      const knuckle = a.zdarzenie === "wolny" && sila > 65 && ps > 0.7;
      f = { r: "s", v: r2(Math.min(34, v)), k: r2(knuckle ? 0 : krec), t: r2(knuckle ? 0 : 0.3 + ps * 0.4) };
    } else if (a.zdarzenie === "rozny" || (h >= 3 && (a.y < 15 || a.y > 85))) {
      // dośrodkowanie / rożny: dośrodkowanie do środka nogą „z zewnątrz” = do bramki (inswinger), druga noga = od bramki
      const dos = um(z, a.zdarzenie === "rozny" ? "rozne" : "dosr");
      const zLewej = a.y < 50; const inswing = (zLewej && lewa) || (!zLewej && !lewa) ? -1 : 1;
      f = { r: "g", v: r2(17 + dos / 12 + d / 12), k: r2(inswing * (zLewej ? 1 : -1) * Math.min(1, 0.35 + dos / 140)), t: r2(-0.2 - ps * 0.2) };
    } else if (b.zdarzenie === "aut") f = { r: "w", v: r2(12 + sila / 14), k: 0, t: -0.3 };
    else if (h >= 3 || d > 35) {
      // przerzut / długa piłka: rotacja wsteczna (piłka „siada”), lekki boczny efekt u technicznych
      const pd = um(z, "podD");
      f = { r: "g", v: r2(Math.min(28, 15 + d / 4 + pd / 20)), k: r2((ps - 0.5) * 0.5 * (tech / 100) * znakNogi), t: r2(-0.4 - pd / 250) };
    } else {
      // podanie po ziemi: prędkość od odległości i jakości podań, górna rotacja (toczenie)
      const pk = um(z, "podK");
      f = { r: "z", v: r2(Math.min(20, 7 + d / 2.4 + pk / 25)), k: r2((ps - 0.5) * 0.25 * (tech / 100)), t: 0.6 };
    }
    b.fiz = f;
  }
}

/** Parametry dla fizyki 3D: podkręcenie (rad/s wokół osi pionowej) i rotacja w płaszczyźnie lotu z `fiz`. */
export function rotacja3D(f: FizykaZagrania | undefined): { krec: number; gorna: number } {
  if (!f) return { krec: 0, gorna: 0 };
  // ~10 obr/s przy pełnym podkręceniu strzału (62 rad/s) — zgodnie z pomiarami rzutów wolnych
  return { krec: f.k * (f.r === "s" ? 62 : 45), gorna: f.t * 40 };
}
