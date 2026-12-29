// P63 (sesja 2): obciążenie podróżą na mecze pucharów europejskich — JEDEN mechanizm dla klubu gracza (kariera menedżera,
// zawodnika, własny klub) i polskich klubów AI. Dawniej podróż liczyła się tylko w lidze i tylko dla klubu gracza
// (zywySwiat.wyjazdBusem — od III ligi w dół); wyjazdy europejskie (do 4000 km) nie kosztowały nikogo nic.
// Kolejność: mecz dnia rozegrany (gra.przetworzDo), potem podróż tam i z powrotem drużyny przyjezdnej (w finale — obu drużyn)
// zabiera kondycję podróżującej kadrze — skutek widać w najbliższym meczu ligowym (te same reguły regeneracji dla wszystkich).
// Odległość: lot po kole wielkim między stadionami — polskie kluby z data/miasta (siedziba klubu), zagraniczne z położenia
// stadionów (data/kluby-europejskie/polozenie, Wikidane P625). Przepisy UEFA nie określają zmęczenia podróżą — wszystkie
// liczby poniżej to MODEL gry. Kadra podróżująca: do 23 zawodników (protokół meczu UEFA: 11 + 12 rezerwowych — zasadyZmianUefa).
import type { StanGry } from "../types";
import type { MeczU, SezonUefa } from "./typy";
import { odlegloscDrogowa, wspolrzedneMiasta } from "../../data/miasta";
import { POLOZENIE_EURO } from "../../data/kluby-europejskie/polozenie";
import { ALIASY_DANYCH } from "../../data/kluby-europejskie";
import { zgloszony, type KadraUefa } from "./kadra";

/** MODEL: parametry obciążenia podróżą (nie ma przepisu UEFA — kalibracja gry). */
export const PODROZ_UEFA = {
  /** do tej odległości (autokar / krótki lot w dniu meczu) — bez straty kondycji */
  progKm: 400,
  /** dalej: 1 pkt kondycji na każde rozpoczęte X km (tam i z powrotem w jednym koszcie) */
  kmNaPunkt: 700,
  /** najwięcej punktów za jeden wyjazd (Kazachstan, Azerbejdżan, Islandia, Portugalia) */
  maxPkt: 5,
  /** dolna granica kondycji po podróży (jak wyjazd busem w lidze — zywySwiat.wyjazdBusem) */
  minKondycja: 40,
  /** kadra meczowa UEFA w protokole: 23 (11 + 12 rezerwowych) */
  kadra: 23,
  /** okno dni: mecz rozegrany najwyżej tyle dni temu (nadrabianie dni po załadowaniu silnika) — starsze wyjazdy bez skutku */
  oknoDni: 3,
} as const;

const idGry = (k: string) => (k.startsWith("pl:") ? k.slice(3) : undefined);
const kolo = (p: [number, number], q: [number, number]) => {
  const R = 6371, rad = Math.PI / 180; const dLat = (q[0] - p[0]) * rad, dLon = (q[1] - p[1]) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(p[0] * rad) * Math.cos(q[0] * rad) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
};
let SRODKI: Record<string, [number, number]> | null = null;
/** MODEL: środek stadionów klubów federacji z danymi — dla klubu bez położenia w Wikidanych. */
function srodekFederacji(kraj: string): [number, number] | undefined {
  if (!SRODKI) { const sum: Record<string, [number, number, number]> = {};
    for (const [id, [la, lo]] of Object.entries(POLOZENIE_EURO)) { const k = id.slice(0, 3); const x = (sum[k] ??= [0, 0, 0]); x[0] += la; x[1] += lo; x[2]++; }
    SRODKI = Object.fromEntries(Object.entries(sum).map(([k, [la, lo, n]]) => [k, [la / n, lo / n] as [number, number]])); }
  return SRODKI[kraj];
}

/** Położenie stadionu uczestnika (polski klub: siedziba z data/miasta; zagraniczny: Wikidane albo środek federacji). */
export function polozenieUczestnika(s: StanGry, sz: SezonUefa, k: string): [number, number] | undefined {
  const id = idGry(k);
  if (id) { const kl = s.kluby[id]; return kl ? wspolrzedneMiasta(kl.miasto, kl.woj) : undefined; }
  return POLOZENIE_EURO[k] ?? POLOZENIE_EURO[ALIASY_DANYCH[k] ?? ""] ?? srodekFederacji(sz.uczestnicy[k]?.kraj ?? k.slice(0, 3));
}

/** Odległość podróży drużyny `k` na mecz `m` (km; 0 — u siebie). Mecz dwóch polskich klubów — drogą (autokar). Finał na neutralnym
 *  stadionie: miasto gospodarza finału (polskie — z data/miasta), inaczej środek federacji gospodarza (MODEL). */
export function odlegloscPodrozy(s: StanGry, sz: SezonUefa, m: MeczU, k: string): number {
  if (!m.neutr && m.d === k) return 0;
  const skad = polozenieUczestnika(s, sz, k); if (!skad) return 0;
  let dokad: [number, number] | undefined;
  if (m.neutr) { const f = sz.finaly?.[m.r]; dokad = f ? (wspolrzedneMiasta(f.miasto) ?? srodekFederacji(f.kraj)) : undefined; }
  else { const a = idGry(k), b = idGry(m.d);
    if (a && b && s.kluby[a] && s.kluby[b]) return odlegloscDrogowa(s.kluby[a].miasto, s.kluby[b].miasto, s.kluby[a].woj, s.kluby[b].woj);
    dokad = polozenieUczestnika(s, sz, m.d); }
  return dokad ? kolo(skad, dokad) : 0;
}

/** MODEL: punkty kondycji za wyjazd (tam i z powrotem). */
export function punktyPodrozy(km: number): number {
  if (km <= PODROZ_UEFA.progKm) return 0;
  return Math.min(PODROZ_UEFA.maxPkt, Math.ceil((km - PODROZ_UEFA.progKm) / PODROZ_UEFA.kmNaPunkt));
}

/** Podróżująca kadra klubu (gracz i AI tak samo): zgłoszeni do UEFA (lista A/B), zdrowi, najlepsi do 23 osób. */
export function kadraPodrozy(s: StanGry, kd: KadraUefa | undefined, klubId: string): string[] {
  const k = s.kluby[klubId]; if (!k) return [];
  return k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => !!z && zgloszony(kd, z.id) && !(z.kontuzja > 0) && !z.uraz)
    .sort((a, b) => b.umiej - a.umiej || (a.id < b.id ? -1 : 1)).slice(0, PODROZ_UEFA.kadra).map((z) => z.id);
}

/** Po rozegraniu meczów dnia: podróż drużyn przyjezdnych (polskie kluby — gracz i AI). Idempotentne: mecz z flagą `pdr`. */
export function podrozeUefa(s: StanGry, sz: SezonUefa, dzis: string, kadra: (id: string) => KadraUefa | undefined, wiad: (t: string) => void): void {
  const od = (() => { const [y, mm, d] = dzis.split("-").map(Number); const t = new Date(y, mm - 1, d - PODROZ_UEFA.oknoDni); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; })();
  for (const m of Object.values(sz.mecze)) {
    if (m.gd == null || m.pdr || m.data > dzis || !(m.d.startsWith("pl:") || m.g.startsWith("pl:"))) continue;
    m.pdr = 1; if (m.data < od) continue; // stary wyjazd (np. zapis sprzed P63) — bez skutku wstecz
    for (const k of m.neutr ? [m.d, m.g] : [m.g]) {
      const id = idGry(k); if (!id || !s.kluby[id]) continue;
      const km = odlegloscPodrozy(s, sz, m, k), pkt = punktyPodrozy(km); if (!pkt) continue;
      const ludzie = kadraPodrozy(s, kadra(id), id);
      for (const zid of ludzie) { const z = s.zawodnicy[zid]; z.kondycja = Math.max(PODROZ_UEFA.minKondycja, z.kondycja - pkt); }
      if (id === s.mojKlub) wiad(`🧳 Podróż na mecz ${m.neutr ? "finałowy" : `z ${sz.uczestnicy[m.d]?.nazwa ?? "rywalem"}`} (${km.toLocaleString("pl")} km w jedną stronę): ${ludzie.length} zawodników kadry meczowej traci po ${pkt} pkt kondycji — lot, hotel i powrót po meczu. Regeneracja przed najbliższym meczem ligowym.`);
    }
  }
}
