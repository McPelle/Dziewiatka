// 2.1.25 — kary za trybuny w meczach świata (kluby AI), jeden mechanizm z meczami klubu gracza.
// W meczu klubu gracza (sezon.ts) kary nakładają: pirotechnika w oprawach (planOpraw → karaZaOprawe) i akcje kibiców
// (akcjeKibicow → karaZaAkcje / szkodyZaAkcje). Mecze świata miały tylko incydenty (rozrobySwiata), więc kluby AI płaciły
// za trybuny kilkanaście razy mniej (Ekstraklasa, tester ekonomii 2.1.24: gracz −2 085 tys. zł kar, AI −140 tys.).
// Tu te same sloty opraw (generatorKibicow/slotyOpraw), ta sama szansa pirotechniki (te same wagi rodzajów oprawy), ten sam
// taryfikator kar (bezpieczenstwo: kara z recydywą, organ wg szczebla) i ten sam katalog akcji. Bez projektowania opraw:
// rejestr „oprawyUzyte” i lista opraw trybun się nie zmieniają. Deterministycznie z ziarna meczu (zLosem + losZ) —
// strumień losowy reszty gry bez zmian.
import type { Klub, StanGry } from "./types";
import { pogodaZeStanu, slotyOpraw, szansaPirotechnikiOprawy } from "./generatorKibicow";
import { karaZaOprawe, meczPodwyzszonegoRyzyka, zarejestrujAkcje } from "./bezpieczenstwo";
import { akcjeKibicow, karaZaAkcje, szkodyZaAkcje, zgodaKibicow } from "./kibice";
import { losZ, zLosem } from "./generatorTreningu/los";

export interface KaryTrybun { pirotechnika: number; akcje: number; szkody: number }

/** Kary za oprawy z pirotechniką i akcje kibiców w meczu dwóch klubów AI. Pobiera z kasy klubu, którego kibice zawinili,
 *  i zapisuje zdarzenia oraz kary w rejestrze trybun (jak w meczu gracza). Zwraca sumy (zł). */
export function karyTrybunSwiata(s: StanGry, kd: Klub, kg: Klub, widzowie: number, gosci: number, derby: string | null): KaryTrybun {
  const wynik: KaryTrybun = { pirotechnika: 0, akcje: 0, szkody: 0 };
  if (widzowie <= 0) return wynik;
  return zLosem(losZ("karyTrybunSwiata", s.sezon, s.kolejka, kd.id, kg.id), () => {
    const zg = zgodaKibicow(s, kd, kg);
    const sloty = slotyOpraw(s, kd, kg, { derby, zgoda: zg, gosci, pogoda: pogodaZeStanu(s, kd.miasto) });
    for (const sl of sloty) {
      if (Math.random() >= szansaPirotechnikiOprawy(s, sl.klub, sl.opcje)) continue;
      wynik.pirotechnika += karaZaOprawe(s, kd, kg, sl.klub, sl.min);
    }
    for (const a of akcjeKibicow(s, kd, kg, !!derby, meczPodwyzszonegoRyzyka(s, kd, kg, !!derby), gosci)) {
      const winny = a.sektor === "gospodarzy" ? kd : kg;
      const kara = karaZaAkcje(kd, a), szk = szkodyZaAkcje(kd, a);
      if (!(kara + szk)) continue;
      winny.kasa = Math.max(0, winny.kasa - kara - szk);
      zarejestrujAkcje(s, kd, kg, winny, a.sektor === "gospodarzy" ? "gospodarzy" : "gosci", a.min, kara, szk);
      wynik.akcje += kara; wynik.szkody += szk;
    }
    return wynik;
  });
}
