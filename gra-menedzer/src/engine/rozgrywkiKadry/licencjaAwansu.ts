// P101 (2.1.22) — licencja na awans dla KAŻDEGO klubu (gracza i AI), ta sama reguła co procedura licencyjna klubu gracza
// (licencjaKlubu.ts → proceduraLicencyjna): System licencyjny PZPN 2026/27 / podręczniki licencyjne Ekstraklasy, 1. i 2. Ligi
// — klub ubiega się o licencję na szczebel, na którym może grać po awansie; kryterium infrastrukturalne: minimalna liczba
// miejsc siedzących (ESA 4500, 1. Liga 2000, 2. Liga 900, 3. Liga 500) na własnym obiekcie albo na stadionie, z którego klub
// korzysta na podstawie umowy (wtedy licencja z nadzorem infrastrukturalnym). Klub bez licencji nie awansuje i nie przystępuje
// do baraży o awans — miejsce zajmuje kolejna drużyna tabeli (regulaminy rozgrywek 2026/27).
// Kryterium finansowe: upadłość likwidacyjna → licencja wygasa (Podręcznik Licencyjny Ekstraklasy pkt 4.3.4 lit. d); stan
// czytany wyłącznie z kształtu s.nadzorFin (moduł nadzorFinansowy — tylko odczyt, gdy jest w świecie).
import type { StanGry } from "../types";
import { brakLicencjiNaAwans, minPojemnoscLicencji, znajdzStadionZastepczy } from "../licencjaKlubu";

const upadlosc = (s: StanGry, id: string) =>
  (s as unknown as { nadzorFin?: { kluby?: Record<string, { upad?: { etap?: string } }> } }).nadzorFin?.kluby?.[id]?.upad?.etap === "upadlosc";

/** Czy klub nie dostaje licencji na szczebel `poziomCel` (1 = Ekstraklasa). Szczeble niższe niż 3. Liga — bez licencji PZPN. */
export function odmowaLicencjiNaAwans(s: StanGry, klubId: string, poziomCel: number): boolean {
  if (poziomCel < 1 || poziomCel > 4) return false;
  const k = s.kluby[klubId]; if (!k) return false;
  if (upadlosc(s, klubId)) return true;
  if (klubId === s.mojKlub && s.licencjaAwans?.sezon === s.sezon) return brakLicencjiNaAwans(s); // decyzja komisji z procedury (ta sama reguła)
  const min = minPojemnoscLicencji(poziomCel);
  if ((k.pojemnosc ?? 0) >= min) return false;
  return !znajdzStadionZastepczy(s, k, min);
}
