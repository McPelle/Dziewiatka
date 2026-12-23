// Księga operacji finansowych klubów (gracz i AI) — lekka: sumy kategorii, nie pojedyncze pozycje.
//
// Jak działa:
//  • `ksieguj(s, klubId, kwota, kat)` — operacja znanej kategorii (kasa zmieniona przez wołającego; `wplac` robi oba kroki);
//  • `uzgodnij(s, kat)` — wszystko, co zmieniło kasę śledzonych klubów od poprzedniego uzgodnienia, a nie zostało
//    zaksięgowane wprost, trafia do kategorii `kat` (wołane po każdym etapie dnia: sklep, sponsorzy, sztab, mecz…).
//    Dzięki temu księga ZAWSZE zgadza się z kasą (suma kategorii = zmiana kasy), a nie trzeba przerabiać setek miejsc
//    w silniku, które zmieniają `k.kasa` — kategorie przypisuje etap dnia, a precyzyjne pozycje — wywołania `ksieguj`.
//  • Śledzone są: klub gracza i kluby jego ligi (porównanie gracz–AI). Inne kluby — bez zapisu (zapis lekki).
//  • Klub gracza ma dodatkowo saldo kategorii w każdej kolejce i kasę co tydzień (wykres).
//  • Koniec sezonu: `zamknijSezonKsiegi` — sumy sezonu i kasa na koniec miesięcy idą do historii (15 sezonów),
//    szczegóły kolejek i tygodni są kasowane.
import type { StanGry } from "../types";
import { korektaWplywu } from "../trudnosc/haki";
import { KATEGORIE, type KategoriaKsiegi, type KsiegaKlubu, type SezonKsiegi, type StanKsiegi, type Sumy } from "./typy";

const HISTORIA_MAX = 15;

type SK = StanGry;

/** Kluby śledzone przez księgę: klub gracza + jego liga. */
function sledzone(s: StanGry): string[] {
  const mk = s.kluby[s.mojKlub];
  if (!mk) return [];
  const liga = s.ligi?.[mk.poziom - 1];
  const ids = liga?.kluby?.includes(mk.id) ? [...liga.kluby] : [mk.id, ...(liga?.kluby ?? [])];
  return ids.filter((id) => !!s.kluby[id]);
}

const nowyKlub = (kasa: number): KsiegaKlubu => ({ ost: kasa, zaks: 0, start: kasa, sumy: {} });

/** Stan księgi (tworzony leniwie; stary zapis — pusta księga od bieżącego dnia). Zmiana sezonu bez haka → domknięcie. */
export function stanKsiegi(s: StanGry): StanKsiegi {
  const g = s as SK;
  if (!g.ksiega) g.ksiega = { w: 1, sezon: s.sezon, kluby: {}, kolejki: [], kasa: [], historia: [] };
  else if (g.ksiega.sezon < s.sezon) zamknijSezonKsiegi(s, s.sezon);
  return g.ksiega;
}

function dodaj(sumy: Sumy, kat: KategoriaKsiegi, kwota: number) {
  const t = (sumy[kat] ??= [0, 0]);
  if (kwota >= 0) t[0] += kwota; else t[1] -= kwota;
}

/** Wpis kolejki `i` w tablicy sum kolejek — bez dziur: brakujące wcześniejsze kolejki dostają puste wpisy (po zmianie
 *  sezonu kolejka bywa > 0 przy dogrywanych ligach / pucharach UEFA; dziura po JSON to null). */
function wpisKolejki(kolejki: Sumy[], kolejka: number): Sumy {
  const i = Math.max(0, Math.floor(Number.isFinite(kolejka) ? kolejka : 0));
  for (let j = 0; j <= i; j++) if (!kolejki[j]) kolejki[j] = {};
  return kolejki[i];
}

/** Operacja znanej kategorii (kasa już zmieniona przez wołającego). Kluby nieśledzone — bez zapisu. */
export function ksieguj(s: StanGry, klubId: string, kwota: number, kat: KategoriaKsiegi): void {
  if (!kwota || !Number.isFinite(kwota)) return;
  const g = s as SK; if (!g.ksiega) return; // księga powstaje przy pierwszym uzgodnieniu dnia
  const kk = g.ksiega.kluby[klubId]; if (!kk) return;
  kwota = Math.round(kwota);
  dodaj(kk.sumy, kat, kwota);
  kk.zaks += kwota;
  if (klubId === s.mojKlub) dodaj(wpisKolejki(g.ksiega.kolejki, s.kolejka), kat, kwota);
}

/** Wpłata/wydatek z księgowaniem: zmienia kasę klubu i zapisuje kategorię. */
export function wplac(s: StanGry, klubId: string, kwota: number, kat: KategoriaKsiegi): void {
  const k = s.kluby[klubId]; if (!k || !kwota || !Number.isFinite(kwota)) return;
  kwota = korektaWplywu(s, klubId, kwota, kat); // engine/trudnosc (#1159): sponsorzy i dotacje klubu gracza wg poziomu trudności
  k.kasa += kwota;
  ksieguj(s, klubId, kwota, kat);
}

/** Diagnostyka (tester ekonomii): suma niezaksięgowanych zmian kasy klubu gracza i klubów AI wg etykiety etapu. */
let DIAG: { gracz: Map<string, number>; ai: Map<string, number> } | null = null;
export function wlaczDiagnostykeKsiegi(): { gracz: Map<string, number>; ai: Map<string, number> } { DIAG = { gracz: new Map(), ai: new Map() }; return DIAG; }

/** Niezaksięgowana zmiana kasy śledzonych klubów od ostatniego uzgodnienia → kategoria `kat` (`etykieta` — diagnostyka). */
export function uzgodnij(s: StanGry, kat: KategoriaKsiegi = "inne", etykieta?: string): void {
  const ks = stanKsiegi(s);
  for (const id of sledzone(s)) {
    const k = s.kluby[id]; const kasa = Number.isFinite(k.kasa) ? k.kasa : 0;
    const kk = ks.kluby[id];
    if (!kk) { ks.kluby[id] = nowyKlub(kasa); continue; }
    const reszta = Math.round(kasa - kk.ost - kk.zaks);
    if (reszta) {
      if (DIAG) { const m = id === s.mojKlub ? DIAG.gracz : DIAG.ai; const e = `${kat}:${etykieta ?? "?"}`; m.set(e, (m.get(e) ?? 0) + reszta); }
      dodaj(kk.sumy, kat, reszta);
      if (id === s.mojKlub) dodaj(wpisKolejki(ks.kolejki, s.kolejka), kat, reszta);
    }
    kk.ost = kasa; kk.zaks = 0;
  }
}

/** Etap dnia z kategorią: to, co było przed nim, idzie do „inne”, zmiana kasy w trakcie — do `kat`. */
export function etap<T>(s: StanGry, kat: KategoriaKsiegi, fn: () => T, etykieta?: string): T {
  uzgodnij(s, "inne", etykieta ? `przed ${etykieta}` : undefined);
  try { return fn(); } finally { uzgodnij(s, kat, etykieta); }
}

/** Próbka kasy klubu gracza (raz w tygodniu gry) do wykresu. `dzien` = numer dnia (dni od 1970). */
export function probkaKasy(s: StanGry, dzien: number): void {
  const ks = stanKsiegi(s); const k = s.kluby[s.mojKlub]; if (!k) return;
  const ost = ks.kasa[ks.kasa.length - 1];
  if (ost && dzien - ost[0] < 7) { if (dzien < ost[0]) ost[0] = dzien; return; }
  ks.kasa.push([dzien, Math.round(k.kasa)]);
}

/** Suma przychodów i kosztów z sum kategorii. */
export function razem(sumy: Sumy): { przychody: number; koszty: number; wynik: number } {
  let p = 0, c = 0;
  for (const kat of KATEGORIE) { const t = sumy[kat]; if (t) { p += t[0]; c += t[1]; } }
  return { przychody: p, koszty: c, wynik: p - c };
}

/** Kasa na koniec każdego miesiąca (z próbek tygodniowych). */
function miesiecznie(kasa: [number, number][]): [number, number][] {
  const out: [number, number][] = [];
  for (const [d, v] of kasa) {
    const m = new Date(d * 86400000); const klucz = m.getUTCFullYear() * 12 + m.getUTCMonth();
    const ost = out[out.length - 1];
    if (ost && (() => { const o = new Date(ost[0] * 86400000); return o.getUTCFullYear() * 12 + o.getUTCMonth() === klucz; })()) { ost[0] = d; ost[1] = v; }
    else out.push([d, v]);
  }
  return out;
}

/** Domknięcie sezonu: sumy klubu gracza (i średnia AI jego ligi) do historii, szczegóły kasowane.
 *  Wołane tuż przed `s.sezon++` (hak w sezon.ts) albo leniwie przy pierwszym dniu nowego sezonu. */
export function zamknijSezonKsiegi(s: StanGry, nowySezon = s.sezon + 1): void {
  const g = s as SK; const ks = g.ksiega; if (!ks) return;
  if (ks.sezon >= nowySezon) return;
  const mk = s.kluby[s.mojKlub];
  const kk = ks.kluby[s.mojKlub];
  if (kk && mk) {
    const liga = s.ligi?.[mk.poziom - 1];
    const ai = Object.entries(ks.kluby).filter(([id]) => id !== s.mojKlub).map(([, x]) => razem(x.sumy));
    const ligaAI = ai.length ? { przychody: Math.round(ai.reduce((a, x) => a + x.przychody, 0) / ai.length), koszty: Math.round(ai.reduce((a, x) => a + x.koszty, 0) / ai.length), n: ai.length } : undefined;
    const sumy: Sumy = {};
    for (const kat of KATEGORIE) { const t = kk.sumy[kat]; if (t && (t[0] || t[1])) sumy[kat] = [Math.round(t[0]), Math.round(t[1])]; }
    const wpis: SezonKsiegi = {
      sezon: ks.sezon, klubId: s.mojKlub, nazwa: mk.nazwa, liga: liga?.nazwa ?? "", poziom: mk.poziom,
      start: Math.round(kk.start), koniec: Math.round(mk.kasa), sumy, kasa: miesiecznie(ks.kasa), ligaAI,
    };
    const uefa = s.uefaKoszty?.find((x) => x.sezon === ks.sezon && (x.klubId ?? s.mojKlub) === s.mojKlub);
    if (uefa) wpis.wskaznikKadry = uefa.wskaznik;
    ks.historia = [...ks.historia.filter((h) => h.sezon !== ks.sezon), wpis].slice(-HISTORIA_MAX);
  }
  ks.sezon = nowySezon; ks.kolejki = []; ks.kasa = [];
  const nowe: Record<string, KsiegaKlubu> = {};
  for (const id of sledzone(s)) { const k = s.kluby[id]; if (k) nowe[id] = nowyKlub(Number.isFinite(k.kasa) ? k.kasa : 0); }
  ks.kluby = nowe;
}

/** Hak przed `s.sezon++`: domyka niezaksięgowane zmiany starego sezonu i zamyka sezon w księdze. */
export function przelomSezonuKsiegi(s: StanGry): void {
  try { uzgodnij(s, "inne", "przelom"); zamknijSezonKsiegi(s, s.sezon + 1); } catch { /* księga nie może zatrzymać zmiany sezonu */ }
}

/** Sumy bieżącego sezonu klubu (gracz albo klub jego ligi). */
export function sumySezonu(s: StanGry, klubId = s.mojKlub): { sumy: Sumy; start: number } | null {
  const kk = (s as SK).ksiega?.kluby[klubId];
  return kk ? { sumy: kk.sumy, start: kk.start } : null;
}

/** Migracja zapisu: brak księgi — pusta, zaczyna od bieżącej kasy; uszkodzone pola — naprawione. */
export function migrujKsiege(s: StanGry): void {
  const g = s as SK;
  if (!g.ksiega) return; // powstanie leniwie przy pierwszym dniu
  const ks = g.ksiega as Partial<StanKsiegi>;
  if (typeof ks.sezon !== "number") ks.sezon = s.sezon;
  if (!ks.kluby || typeof ks.kluby !== "object") ks.kluby = {};
  if (!Array.isArray(ks.kolejki)) ks.kolejki = [];
  for (let i = 0; i < ks.kolejki.length; i++) if (!ks.kolejki[i] || typeof ks.kolejki[i] !== "object") ks.kolejki[i] = {}; // dziury (null po JSON) z wersji sprzed wpisKolejki
  if (!Array.isArray(ks.kasa)) ks.kasa = [];
  if (!Array.isArray(ks.historia)) ks.historia = [];
  ks.historia = ks.historia.slice(-HISTORIA_MAX);
  ks.w = 1;
}

/** Dotacja celowa na obiekt (budżet obywatelski, „Sportowa Polska”, LGD): w księdze wpływ i wydatek „inwestycje”
 *  (saldo 0) — pieniądze są rozliczane fakturami za modernizację, nie zasilają bieżącej kasy klubu. */
export function dotacjaInwestycyjna(s: StanGry, klubId: string, kwota: number): void {
  ksieguj(s, klubId, kwota, "inwestycje"); ksieguj(s, klubId, -kwota, "inwestycje");
}
