// Szatnia (2.0.1) — kamizelka GPS i dane z monitoringu jednego zawodnika. Poziom monitoringu klubu, obciążenia (ostre/przewlekłe,
// ACWR), wellness i sen pochodzą ze wspólnego treningu (generatorTreningu: poziomMonitoringu, stanTreningu.obc, acwr). GPS
// (kamizelka pod koszulką) jest tylko tam, gdzie klub ma system — w niższych ligach obciążenie zna ankieta albo pulsometr.
// Wartości dystansu/sprintów/prędkości wynikają z obciążenia dnia i umiejętności zawodnika, z ziarnem (bez Math.random). Oba tryby.
import type { StanGry } from "../types";
import { poziomMonitoringu, NAZWA_MONITORINGU } from "../generatorTreningu/obciazenia";
import { acwr, stanTreninguOdczyt } from "../generatorTreningu/stan";
import { um } from "../umiejetnosci";
import { dzienGry, los, PL } from "./stan";

/** Opis kamizelki GPS (wygląd — do ekranów i przyszłej szatni/treningu 3D). */
export const KAMIZELKA_GPS = {
  nazwa: "Kamizelka GPS",
  wyglad: "Czarna, obcisła kamizelka kompresyjna z kieszonką na moduł GPS między łopatkami. Zakładana pod koszulkę na trening i na mecz — pod koszulką meczową widać tylko lekkie wybrzuszenie na plecach. Po zajęciach moduł trafia do skrzyni ładującej w szatni, a kamizelka do prania.",
  przepisy: "Przepisy gry dopuszczają elektroniczne systemy monitorowania zawodników, jeśli nie są niebezpieczne i spełniają normy organizatora.",
};

export interface DaneGps {
  kamizelka: boolean;            // czy zawodnik trenuje w kamizelce GPS
  monitoring: string;            // nazwa poziomu monitoringu klubu
  poziom: 0 | 1 | 2 | 3;
  dzien?: { obciazenie: number; dystansKm?: number; sprinty?: number; hsrM?: number; vmax?: number };
  tydzien?: { obciazenie: number; acwr: number; strefa: string };
  wellness?: number; sen?: number;
  wpisy: string[];
}

/** Dane z monitoringu zawodnika klubu prowadzonego w grze (selektor). */
export function daneGps(s: StanGry, zid: string): DaneGps {
  const z = s.zawodnicy[zid];
  const poziom = z?.klubId === s.mojKlub ? poziomMonitoringu(s) : 0;
  const rek = stanTreninguOdczyt(s)?.obc?.[zid];
  const wynik: DaneGps = { kamizelka: poziom >= 3, monitoring: NAZWA_MONITORINGU[poziom], poziom, wpisy: [] };
  if (!rek || poziom === 0) { wynik.wpisy.push(poziom === 0 ? "Klub nie mierzy obciążeń — trener ocenia zmęczenie na oko." : "Brak danych z ostatnich zajęć."); return wynik; }
  const h = rek.h ?? [];
  const dzienAu = Math.round(rek.d > 0 ? rek.d : (h[h.length - 1] ?? 0) * 10);
  const tydzAu = Math.round(h.slice(-7).reduce((a, b) => a + b, 0) * 10);
  const a = acwr(rek);
  const strefa = a > 1.5 ? "przeciążenie — ryzyko urazu" : a > 1.3 ? "na granicy — ostrożnie" : a < 0.8 ? "niedociążenie" : "optymalnie";
  wynik.tydzien = { obciazenie: tydzAu, acwr: Math.round(a * 100) / 100, strefa };
  wynik.dzien = { obciazenie: dzienAu };
  if (poziom >= 2) { wynik.wellness = Math.round(rek.w); wynik.sen = Math.round(rek.sen) / 10; }
  if (poziom >= 3 && dzienAu > 0) {
    const r = los("gps", zid, dzienGry(s));
    const br = z.poz === "BR";
    const wytrz = (um(z, "wytrz") + um(z, "prac")) / 2, szyb = (um(z, "szyb") + um(z, "przysp")) / 2;
    const km = dzienAu / 70 * (0.85 + wytrz / 330) * (br ? 0.55 : 1) * (0.95 + r() * 0.1);
    wynik.dzien.dystansKm = Math.round(km * 10) / 10;
    wynik.dzien.sprinty = br ? Math.round(dzienAu / 200) : Math.round(dzienAu / 38 * (0.6 + szyb / 160) * (0.9 + r() * 0.2));
    wynik.dzien.hsrM = Math.round(km * 1000 * (br ? 0.02 : 0.06 + szyb / 2500));
    wynik.dzien.vmax = Math.round((25 + szyb * 0.09 - (br ? 3 : 0) + r() * 0.8) * 10) / 10;
  }
  if (wynik.kamizelka && wynik.dzien.dystansKm != null) wynik.wpisy.push(`📡 Kamizelka GPS: ${PL(wynik.dzien.dystansKm)} km, ${wynik.dzien.sprinty} sprintów, ${wynik.dzien.hsrM} m szybkiego biegu, maks. ${PL(wynik.dzien.vmax ?? 0)} km/h.`);
  wynik.wpisy.push(`Obciążenie tygodnia: ${tydzAu.toLocaleString("pl-PL")} j.u. · stosunek obciążeń ostrych do przewlekłych ${PL(a, 2)} (${strefa}).`);
  if (wynik.wellness != null) wynik.wpisy.push(`Ankieta poranna: samopoczucie ${wynik.wellness}/100, sen ${PL(wynik.sen ?? 0)} h.`);
  return wynik;
}

/** Linijka do raportu dnia treningowego (tylko gdy zawodnik trenuje w kamizelce GPS). */
export function wpisGpsDnia(s: StanGry, zid: string): string | null {
  const g = daneGps(s, zid);
  return g.kamizelka && g.dzien?.dystansKm ? g.wpisy[0] : null;
}
