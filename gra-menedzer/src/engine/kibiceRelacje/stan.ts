// Łatka 1.9 — stan relacji kibiców w zapisie (s.kibiceRelacje): recydywa kar w sezonie, transfery do klubów z kosą,
// liczniki meczów. Tworzony leniwie; stary zapis (brak pola) i uszkodzony kształt → czysty stan (migracja w ui/zapis.ts).
import type { StanGry } from "../types";
import type { StanKibiceRelacji } from "./typy";

type S = StanGry;
const czysty = (sezon: number): StanKibiceRelacji => ({ wersja: 1, sezon, kary: {}, transfery: [], mecze: { kosy: 0, zgody: 0 } });

/** Stan (naprawia kształt; nowy sezon zeruje liczniki kar i meczów — transfery zostają). */
export function zapewnijKibiceRelacji(s: StanGry): StanKibiceRelacji {
  const x = s as S; let st = x.kibiceRelacje;
  if (!st || typeof st !== "object" || st.wersja !== 1) st = x.kibiceRelacje = czysty(s.sezon);
  if (!st.kary || typeof st.kary !== "object" || Array.isArray(st.kary)) st.kary = {};
  if (!Array.isArray(st.transfery)) st.transfery = [];
  st.transfery = st.transfery.filter((t) => t && typeof t.z === "string" && typeof t.od === "string" && typeof t.do === "string" && typeof t.sezon === "number");
  if (!st.mecze || typeof st.mecze.kosy !== "number" || typeof st.mecze.zgody !== "number") st.mecze = { kosy: 0, zgody: 0 };
  if (typeof st.sezon !== "number") st.sezon = s.sezon;
  if (st.sezon !== s.sezon) { st.sezon = s.sezon; st.kary = {}; st.mecze = { kosy: 0, zgody: 0 }; }
  if (st.transfery.length > 400) st.transfery = st.transfery.slice(-400);
  return st;
}

/** Mnożnik kary za zachowanie kibiców wg recydywy w sezonie (Regulamin Dyscyplinarny PZPN: powrót do przewinienia
 *  jest okolicznością obciążającą) — +25% za każde wcześniejsze ukarane zdarzenie, najwyżej ×2. */
export function mnoznikRecydywy(s: StanGry, klubId: string): number {
  const n = (s as S).kibiceRelacje?.kary?.[klubId]?.n ?? 0;
  return 1 + 0.25 * Math.min(4, n);
}
export function zapiszKareKibicow(s: StanGry, klubId: string, kwota: number): void {
  if (!(kwota > 0)) return;
  const st = zapewnijKibiceRelacji(s); const k = (st.kary[klubId] ??= { n: 0, suma: 0 });
  k.n++; k.suma += Math.round(kwota);
}
