// Łatka 1.10 — stan trybun w zapisie (s.trybunyKibicow): hasze projektów opraw (strażnik unikalności), rejestr zdarzeń i kar
// (każda kara wskazuje zdarzenie), sankcje UEFA, ostatnie oprawy. Tworzony leniwie; stary zapis → czysty stan,
// uszkodzony kształt → naprawa (ui/zapis.ts). Migracja dawnej wędrującej oprawy (trasa jako lista nazw) do wersji 2.
import type { StanGry } from "../types";
import type { KaraTrybun, StanTrybun, WedrujacaOprawa, ZdarzenieTrybun } from "./typy";

const LIMIT_REJESTRU = 1500;
const LIMIT_OPRAW = 60;
const czysteLicz = () => ({ mecze: 0, incydenty: 0, kary: 0, sumaZl: 0, sumaEuro: 0, oprawy: 0, pirotechnika: 0 });

export function zapewnijTrybuny(s: StanGry): StanTrybun {
  let t = s.trybunyKibicow as StanTrybun | undefined;
  if (!t || typeof t !== "object" || t.wersja !== 1) t = s.trybunyKibicow = { wersja: 1, hasze: [], zdarzenia: [], kary: [], nr: 0, sezon: s.sezon, licz: czysteLicz(), uefa: {}, oprawy: [] };
  if (!Array.isArray(t.hasze)) t.hasze = [];
  t.hasze = t.hasze.filter((h) => typeof h === "string");
  if (!Array.isArray(t.zdarzenia)) t.zdarzenia = [];
  t.zdarzenia = t.zdarzenia.filter((z) => z && typeof z.id === "string" && typeof z.klubId === "string");
  if (!Array.isArray(t.kary)) t.kary = [];
  t.kary = t.kary.filter((k) => k && typeof k.id === "string" && typeof k.zdarzenie === "string" && typeof k.kwota === "number");
  if (typeof t.nr !== "number" || !isFinite(t.nr)) t.nr = t.zdarzenia.length + t.kary.length;
  if (!t.licz || typeof t.licz !== "object" || typeof t.licz.mecze !== "number") t.licz = czysteLicz();
  if (!t.uefa || typeof t.uefa !== "object" || Array.isArray(t.uefa)) t.uefa = {};
  if (!Array.isArray(t.oprawy)) t.oprawy = [];
  if (typeof t.sezon !== "number") t.sezon = s.sezon;
  if (t.sezon !== s.sezon) { t.sezon = s.sezon; t.licz = czysteLicz(); }
  migrujWedrujaca(s);
  return t;
}

/** Dawny kształt (łatka 1.x): { klub, odKolejki, sezon, trasa: string[], pokazana } → wersja 2 z historią przystanków. */
function migrujWedrujaca(s: StanGry): void {
  const w = s.wedrujacaOprawa as unknown as Record<string, unknown> | undefined;
  if (!w || typeof w !== "object") return;
  if (w.wersja === 2 && Array.isArray(w.trasa)) return;
  const trasa = Array.isArray(w.trasa) ? (w.trasa as unknown[]).filter((x): x is string => typeof x === "string") : [];
  const sezon = typeof w.sezon === "number" ? w.sezon : s.sezon, kolejka = typeof w.odKolejki === "number" ? w.odKolejki : 0;
  if (!trasa.length) { s.wedrujacaOprawa = undefined; return; }
  const nowa: WedrujacaOprawa = {
    wersja: 2, klub: trasa[trasa.length - 1], sezon, kolejka, pokazana: !!w.pokazana,
    trasa: trasa.map((k, i) => ({ klub: k, sezon, kolejka, przez: i === 0 ? "start" : "zgoda", od: i ? trasa[i - 1] : undefined })),
  };
  s.wedrujacaOprawa = nowa;
}

const nastepnyId = (t: StanTrybun, p: string) => `${p}${(++t.nr).toString(36)}`;

/** Zapis zdarzenia (incydentu) — zwraca identyfikator, na który muszą wskazywać kary. */
export function zarejestrujZdarzenie(s: StanGry, z: Omit<ZdarzenieTrybun, "id" | "sezon" | "kolejka"> & { kolejka?: number }): string {
  const t = zapewnijTrybuny(s);
  const id = nastepnyId(t, "z");
  t.zdarzenia.push({ ...z, id, sezon: s.sezon, kolejka: z.kolejka ?? s.kolejka });
  if (z.typ !== "obsada_ponizej_minimum" && z.typ !== "sektor_gosci_zamkniety") t.licz.incydenty++;
  if (z.typ === "pirotechnika") t.licz.pirotechnika++;
  if (t.zdarzenia.length > LIMIT_REJESTRU) przytnij(t);
  return id;
}

/** Zapis kary — TYLKO z identyfikatorem zdarzenia (bez zdarzenia kary nie ma). Zwraca id kary albo null. */
export function zarejestrujKare(s: StanGry, k: Omit<KaraTrybun, "id" | "sezon" | "kolejka">): string | null {
  const t = zapewnijTrybuny(s);
  if (!k.zdarzenie || !t.zdarzenia.some((z) => z.id === k.zdarzenie)) return null;
  const id = nastepnyId(t, "k");
  t.kary.push({ ...k, id, sezon: s.sezon, kolejka: s.kolejka, kwota: Math.max(0, Math.round(k.kwota)) });
  t.licz.kary++; t.licz.sumaZl += Math.max(0, Math.round(k.kwota)); if (k.euro) t.licz.sumaEuro += k.euro;
  if (t.kary.length > LIMIT_REJESTRU) przytnij(t);
  return id;
}

/** Przycięcie rejestru: najstarsze zdarzenia odchodzą razem z ich karami (spójność: każda kara ma swoje zdarzenie). */
function przytnij(t: StanTrybun): void {
  const zostaw = t.zdarzenia.slice(-Math.round(LIMIT_REJESTRU * 0.8));
  const ids = new Set(zostaw.map((z) => z.id));
  t.zdarzenia = zostaw; t.kary = t.kary.filter((k) => ids.has(k.zdarzenie));
}

export function dopiszOprawe(s: StanGry, o: StanTrybun["oprawy"][number]): void {
  const t = zapewnijTrybuny(s);
  t.oprawy.unshift(o); if (t.oprawy.length > LIMIT_OPRAW) t.oprawy.length = LIMIT_OPRAW;
}

/** Kary i zdarzenia klubu w bieżącym sezonie (widok Bezpieczeństwo). */
export function rejestrKlubu(s: StanGry, klubId: string): { z: ZdarzenieTrybun; kary: KaraTrybun[] }[] {
  const t = zapewnijTrybuny(s);
  const kary = new Map<string, KaraTrybun[]>();
  for (const k of t.kary) if (k.sezon === s.sezon && k.klubId === klubId) (kary.get(k.zdarzenie) ?? kary.set(k.zdarzenie, []).get(k.zdarzenie)!).push(k);
  return t.zdarzenia.filter((z) => z.sezon === s.sezon && (z.klubId === klubId || kary.has(z.id))).map((z) => ({ z, kary: kary.get(z.id) ?? [] })).reverse();
}
