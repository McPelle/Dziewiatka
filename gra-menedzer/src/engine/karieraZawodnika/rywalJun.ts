// Rywal w meczu ligi juniorów na żywo (kariera zawodnika). Liga juniorów liczy rywali siłą szczebla (ligaJuniorow.silaJun) —
// kluby AI nie mają zapisanych akademii. Do meczu na żywo (MeczNaZywo → Mecz3D) potrzeba jednak 11 chłopców na boisku,
// więc na czas meczu powstaje kadra meczowa rywala z jego rocznika, o sile tej samej co w symulacji ligi. To goście jednego
// meczu: nie trafiają do kadr ani akademii klubu i znikają po meczu (albo przy następnym dniu, gdy mecz przerwano).
import type { KatJun, StanGry, Zawodnik } from "../types";
import { KADRA, nowyZawodnik } from "../swiat";
import { skladJun } from "../juniorzy";
import { silaJun } from "../ligaJuniorow";
import { rozwinAtrybuty } from "../atrybuty";
import { losInt } from "../losuj";

/** Kadra juniorów rywala: prawdziwa (gdy klub ją ma) albo kadra meczowa gości tego meczu. */
export function kadraRywalaJun(s: StanGry, rywal: string, kat: KatJun, tworz: boolean): Zawodnik[] {
  const real = skladJun(s, rywal, kat);
  if (real.length >= 11) return real;
  const g = s.goscieJun;
  if (g && g.klubId === rywal && g.kat === kat) return g.ids.map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.umiej - a.umiej);
  if (!tworz) return [];
  usunGosciJun(s);
  const k = s.kluby[rywal]; if (!k) return [];
  const cel = silaJun(s, rywal, kat); // ta sama siła, którą liczy symulacja ligi juniorów
  const ids: string[] = [];
  for (const poz of KADRA) {
    const z = nowyZawodnik(s, Math.min(9, k.poziom + 1), poz, { mlody: true });
    z.wiek = kat === "U17" ? losInt(15, 17) : losInt(17, 19);
    const ovr = Math.round(cel + losInt(-4, 4));
    z.potencjal = Math.max(z.potencjal, ovr + 4);
    rozwinAtrybuty(z, ovr - z.umiej);
    z.klubId = rywal; z.kontraktTyp = "amator"; z.pensja = 0; z.kontuzja = 0; z.zawieszenie = 0;
    z.numer = ids.length + 1;
    z.kariera = [{ klub: k.nazwa, od: s.sezon, do: null, mecze: 0, gole: 0 }];
    z.wychowanek = k.nazwa;
    ids.push(z.id);
  }
  s.goscieJun = { klubId: rywal, kat, ids };
  return ids.map((id) => s.zawodnicy[id]).sort((a, b) => b.umiej - a.umiej);
}

/** Po meczu (albo przy następnym dniu): kadra meczowa gości znika ze świata. */
export function usunGosciJun(s: StanGry) {
  const g = s.goscieJun; if (!g) return;
  for (const id of g.ids) delete s.zawodnicy[id];
  delete s.goscieJun;
}
