// Minuty i mecze zawodników klubów wielozespołowych — podstawa przepisów o grze w niższej drużynie klubu:
//  • 450 minut w drużynie wyższej w półroczu (1.07–31.12 / od 1.01) — kluby z drużyną w Ekstraklasie / 1. / 2. Lidze;
//  • zasada 48 godzin — ponad 45 minut w meczu jednej drużyny = brak gry w meczu innej drużyny klubu w ciągu 48 h
//    (w grze: w tej samej kolejce), bramkarz grający tylko w bramce — zwolniony;
//  • mecze w drużynie wyższej zawodnika powołanego „w górę” (limit 2/3 w klubach z III ligi i niżej).
// Liczone ze słuchacza meczów (engine/mecz.ts → sluchaczeMeczu): szybka symulacja i mecz na żywo, liga i puchar.
import { sluchaczeMeczu } from "./sluchacze";
import { dateKolejki, kalendarzSzczebla } from "../kalendarz";
import type { StanGry, Zdarzenie } from "../types";
import type { StanRezerwKlubu } from "./typy";

export function stanRezerw(s: StanGry): StanRezerwKlubu {
  const st = (s.rezerwyKlubu ??= { pol: "", min: {} });
  st.min ??= {};
  return st;
}

/** Półrocze liczenia minut wg daty „dziś” w kalendarzu gry (styczeń–czerwiec = „W”, lipiec–grudzień = „J”).
 *  Jedna data dla całego świata (kalendarz ligi klubu gracza, jak extranet.dataGry) — klucz NIE zależy od szczebla
 *  drużyny, bo jeden licznik `st.pol` obsługuje wszystkie kluby; różne kalendarze szczebli zerowały go naprzemiennie. */
export function kluczPolrocza(s: StanGry, _poziom = 1): string {
  if (s.okres?.rodzaj === "lato" || (s.kolejka === 0 && !s.koniecSezonu)) return `${s.sezon}J`;
  if (s.koniecSezonu) return `${s.sezon}W`;
  const lg = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1] ?? s.ligi[0];
  const n = Math.max(1, lg?.terminarz.length ?? 30);
  const d = dateKolejki(s.sezon, n, Math.min(s.kolejka, n - 1), kalendarzSzczebla(lg?.nazwa ?? "", lg?.poziom ?? 1));
  return `${s.sezon}${d.getMonth() < 6 ? "W" : "J"}`;
}

/** Nowe półrocze → zerowanie minut; nowy sezon → zerowanie meczów „w górę”. */
export function odswiezLiczniki(s: StanGry, poziom = 1): StanRezerwKlubu {
  const st = stanRezerw(s);
  const k = kluczPolrocza(s, poziom);
  if (st.pol !== k) { st.pol = k; st.min = {}; }
  if (st.sezonLicz !== s.sezon) { st.sezonLicz = s.sezon; st.mWyz = {}; st.mWyzLiga = {}; }
  return st;
}

// ——— bieżąca kolejka: kto ile minut zagrał w której drużynie (2.1.23, sesja 2: W STANIE GRY — s.rezerwyKlubu.kol) ———
// Dawniej w pamięci modułu: zapis i wczytanie między meczem pierwszej drużyny a rezerw gubiły minuty, więc zasada 48 h po
// wczytaniu nie działała (gra bez przerwy ≠ zapis). Teraz tylko bieżąca kolejka (token sezon:kolejka); stary zapis bez pola —
// pusta lista, jak dotąd po wczytaniu.
const token = (s: StanGry) => `${s.sezon}:${s.kolejka}`;
function kolejkaStanu(s: StanGry): Record<string, { klubId: string; min: number; br: boolean }[]> {
  const st = stanRezerw(s); const t = token(s);
  if (!st.kol || st.kol.t !== t) st.kol = { t, z: {} };
  return st.kol.z;
}
/** Występy zawodnika w bieżącej kolejce (drużyna, minuty, czy w bramce) — do zasady 48 h. */
export function wystepyWKolejce(s: StanGry, zId: string): { klubId: string; min: number; br: boolean }[] {
  const k = s.rezerwyKlubu?.kol; return k && k.t === token(s) ? k.z[zId] ?? [] : []; // tylko odczyt (ekrany nie zmieniają stanu)
}

/** Minuty każdego zawodnika z meczu: wyjściowi 90 (lub do zejścia / czerwonej kartki), wchodzący od minuty zmiany. */
export function minutyZMeczu(naBoisku: Set<string>, zdarzenia: Zdarzenie[], klubId: string): Map<string, number> {
  const wszedl = new Map<string, number>(), zszedl = new Map<string, number>();
  for (const e of zdarzenia) {
    if (e.klubId !== klubId) continue;
    if (e.typ === "zmiana") { wszedl.set(e.zawodnikId, e.min); if (e.za) zszedl.set(e.za, e.min); }
    else if (e.typ === "czerwona") zszedl.set(e.zawodnikId, Math.min(zszedl.get(e.zawodnikId) ?? 90, e.min));
  }
  const out = new Map<string, number>();
  for (const id of naBoisku) {
    const od = wszedl.get(id) ?? 0, doM = zszedl.get(id) ?? 90;
    out.set(id, Math.max(1, Math.min(90, doM) - Math.min(89, od)));
  }
  return out;
}

/** Drużyna „wyższa” klubu wielozespołowego (ma zespół rezerw w grze). */
const wyzsza = (s: StanGry, klubId: string) => !!s.kluby[klubId]?.rezerwaId && !!s.kluby[s.kluby[klubId].rezerwaId!];
const wielozespolowa = (s: StanGry, klubId: string) => { const k = s.kluby[klubId]; return !!k && (!!k.rezerwaId || !!k.rezerwaDla); };

function poMeczu(m: Parameters<(typeof sluchaczeMeczu)[number]>[0]) {
  const s = m.s; if (!s) return;
  for (const klubId of [m.dom, m.gosc]) {
    if (!wielozespolowa(s, klubId)) continue;
    const nb = m.naBoisku[klubId]; if (!nb?.size) continue;
    const minuty = minutyZMeczu(nb, m.zdarzenia, klubId);
    const kol = kolejkaStanu(s);
    const k = s.kluby[klubId];
    const st = wyzsza(s, klubId) ? odswiezLiczniki(s, k.poziom) : undefined;
    for (const [id, min] of minuty) {
      const z = s.zawodnicy[id]; if (!z) continue;
      const l = kol[id]; const wpis = { klubId, min, br: z.poz === "BR" };
      if (l) l.push(wpis); else kol[id] = [wpis];
      if (!st) continue;
      st.min[id] = (st.min[id] ?? 0) + min; // minuty w drużynie wyższej (półrocze)
      if (z.klubId !== klubId) { // powołany „w górę” z niższej drużyny — mecze w drużynie wyższej liczymy osobno (z.mecze ich nie ma)
        st.mWyz![id] = (st.mWyz![id] ?? 0) + 1;
        if (!m.puchar) st.mWyzLiga![id] = (st.mWyzLiga![id] ?? 0) + 1;
      }
    }
  }
}
sluchaczeMeczu.push(poMeczu);

/** Minuty zawodnika w drużynie wyższej w bieżącym półroczu. */
export function minutyWPolroczu(s: StanGry, zId: string, poziomWyzszej = 1): number {
  return odswiezLiczniki(s, poziomWyzszej).min[zId] ?? 0;
}

/** Porządki zapisu: minuty tylko obecnych zawodników klubów wielozespołowych (przy przełomie sezonu / wczytaniu). */
export function przytnijLiczniki(s: StanGry) {
  const st = s.rezerwyKlubu; if (!st) return;
  for (const pole of [st.min, st.mWyz, st.mWyzLiga]) if (pole) for (const id of Object.keys(pole)) {
    const z = s.zawodnicy[id]; if (!z?.klubId || !wielozespolowa(s, z.klubId)) delete pole[id];
  }
  if (st.mecze && st.mecze.length > 40) st.mecze = st.mecze.slice(-40);
  if (st.ruchy && st.ruchy.length > 30) st.ruchy = st.ruchy.slice(-30);
}
