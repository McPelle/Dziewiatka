/**
 * Duet komentatorów meczu z danych meczu — wspólny dla napisów 3D (NapisyKomentarza)
 * i lektora widoku 2D (MeczNaZywo), żeby w obu widokach mówiły te same osoby
 * swoim głosem z DNA (duet/osoby.ts).
 */
import type { MeczLive } from "../../engine/meczNaZywo";
import type { StanGry } from "../../engine/types";
import { wojKlubu } from "../../engine/regiony";
import { duetMeczu, duetMeczuSwiata, rodzajZMeczu } from "./duet";
import type { DuetKomentatorow } from "./duet/typy";

export function duetZMeczu(s: StanGry, m: MeczLive, o: { uefa?: boolean } = {}): DuetKomentatorow {
  const kD = s.kluby[m.dom.klubId];
  // K2: rodzaj meczu z danych meczu (kadra, UEFA, puchar centralny/wojewódzki, młodzież, sparing) i szczebel z nazwy ligi gospodarza
  const rodzaj = rodzajZMeczu({ dom: m.dom.klubId, gosc: m.gosc.klubId, puchar: m.puchar?.nazwa, uefa: o.uefa, nazwyDruzyn: [kD?.nazwa ?? "", s.kluby[m.gosc.klubId]?.nazwa ?? ""] });
  const mp = { dom: m.dom.klubId, gosc: m.gosc.klubId, poziom: m.poziom ?? 5, ...rodzaj,
    liga: s.ligi.find((l) => l.kluby.includes(m.dom.klubId))?.nazwa, rezerwy: !!kD?.rezerwaDla, woj: kD ? wojKlubu(kD) : undefined };
  // 2.1.19: duet z puli komentatorów świata (s.komentatorzy — jak NapisyKomentarza); awaryjnie osoby z klucza meczu
  try { return duetMeczuSwiata(s, mp); } catch { return duetMeczu(mp); }
}
