// Dane do mapy klubów: rzut współrzędnych (stożkowe Lamberta, km), lista klubów województwa / Polski z położeniem
// (boisko z OpenStreetMap, a gdy go brak — miejscowość), kategorie lig, rezerwy, derby i grupowanie (klastry) na ekranie.
import { SCIEZKI } from "../data/sciezki";
import { wspolrzedneMiasta } from "../data/miasta";
import { wojKlubu, wojLigi, wojSciezki } from "../engine/regiony";
import type { Klub, StanGry } from "../engine/types";
import { nazwaPierwszejDruzyny } from "./Herb";
import { PROJ, WOJ_GEO, RAMA } from "./zasoby/mapaPolski";
import { GPS_STADIONOW } from "./zasoby/mapaStadiony";

const D = Math.PI / 180;
/** [szer., dł.] → [x, y] w km (oś y w dół), ten sam układ co ścieżki SVG mapy. */
export function rzut(lat: number, lon: number): [number, number] {
  const rho = (PROJ.r * PROJ.ff) / Math.pow(Math.tan(Math.PI / 4 + (lat * D) / 2), PROJ.n);
  const th = PROJ.n * (lon - PROJ.l0) * D;
  return [rho * Math.sin(th), -(PROJ.rho0 - rho * Math.cos(th))];
}
/** Odległość po kuli w km. */
export function km(a: [number, number], b: [number, number]): number {
  const dLat = (b[0] - a[0]) * D, dLon = (b[1] - a[1]) * D;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * D) * Math.cos(b[0] * D) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(s));
}
/** Droga ≈ linia prosta × 1,3 (typowa krętość polskich dróg). */
export const WSP_DROGI = 1.3;

export type Kat = "E" | "1" | "2" | "3" | "4" | "5" | "O" | "A" | "B" | "C";
export const KATEGORIE: { k: Kat; n: string; kolor: string }[] = [
  { k: "E", n: "Ekstraklasa", kolor: "#ffd23f" }, { k: "1", n: "I liga", kolor: "#ff9f43" }, { k: "2", n: "II liga", kolor: "#ff6b6b" },
  { k: "3", n: "III liga", kolor: "#d67cff" }, { k: "4", n: "IV liga", kolor: "#5aa9ff" }, { k: "5", n: "V liga", kolor: "#2fd6c8" },
  { k: "O", n: "Okręgówka", kolor: "#3fd47f" }, { k: "A", n: "Klasa A", kolor: "#b5e86b" }, { k: "B", n: "Klasa B", kolor: "#a9bccf" }, { k: "C", n: "Klasa C", kolor: "#7f8c9b" },
];
export const KOLOR_KAT = Object.fromEntries(KATEGORIE.map((x) => [x.k, x.kolor])) as Record<Kat, string>;
export const NAZWA_KAT = Object.fromEntries(KATEGORIE.map((x) => [x.k, x.n])) as Record<Kat, string>;
export const RANGA_KAT = Object.fromEntries(KATEGORIE.map((x, i) => [x.k, i])) as Record<Kat, number>;
/** Kategoria ligi po szczeblu i nazwie (V liga istnieje tylko w części województw). */
export function kategoria(poziom: number, liga: string): Kat {
  if (poziom <= 4) return (["E", "1", "2", "3"] as Kat[])[Math.max(0, poziom - 1)];
  if (/klasa C|C klasa/i.test(liga)) return "C";
  if (/klasa B|B klasa/i.test(liga)) return "B";
  if (/klasa A|A klasa/i.test(liga)) return "A";
  if (/okręgow/i.test(liga)) return "O";
  if (/\bIV liga|4\. ?liga/i.test(liga)) return "4";
  if (/\bV liga|5\. ?liga/i.test(liga)) return "5";
  return poziom === 5 ? "4" : poziom === 6 ? "O" : poziom === 7 ? "A" : "B";
}

export interface PunktKlubu {
  id: string;            // id w świecie gry albo „map_<nazwa>” dla klubów spoza Twojej piramidy
  k: Klub;
  liga: string;
  kat: Kat;
  ll: [number, number];  // [szer., dł.]
  x: number; y: number;  // km
  dokl: "boisko" | "miejscowość";
  wSwiecie: boolean;     // klub istnieje w Twoim świecie gry (można otworzyć podgląd)
  rodzic?: string;       // nazwa pierwszej drużyny (dla rezerw)
}

/** Województwa z rozgrywkami w danych gry (rośnie samo, gdy dojdą nowe ścieżki). */
export function wojZDanymi(): string[] {
  const w = new Set<string>();
  for (const sc of SCIEZKI) { const x = wojSciezki(sc.nazwa); if (x) w.add(x); }
  return [...w].sort((a, b) => a.localeCompare(b, "pl"));
}

const wojMapy = (s: StanGry, k: Klub): string | undefined => {
  const l = s.ligi[k.poziom - 1];
  return (k.poziom >= 5 && l && l.kluby.includes(k.id) ? wojLigi(l.nazwa)?.[0] : undefined) ?? wojKlubu(k);
};
export { wojMapy };

const W_RAMCE = (x: number, y: number, b: [number, number, number, number], m: number) => x >= b[0] - m && x <= b[2] + m && y >= b[1] - m && y <= b[3] + m;

/** Położenie klubu: boisko z OSM (sprawdzone, czy leży w swoim województwie), inaczej miejscowość. */
export function polozenie(nazwa: string, miasto: string, woj: string | undefined): { ll: [number, number]; dokl: PunktKlubu["dokl"] } | null {
  const b = woj ? WOJ_GEO[woj]?.b : undefined;
  const ok = (ll: [number, number] | undefined) => { if (!ll) return false; const [x, y] = rzut(ll[0], ll[1]); return b ? W_RAMCE(x, y, b, 12) : W_RAMCE(x, y, RAMA, 0); };
  const g = GPS_STADIONOW[nazwa] ?? (nazwaPierwszejDruzyny(nazwa) ? GPS_STADIONOW[nazwaPierwszejDruzyny(nazwa)!] : undefined);
  if (g && ok(g)) return { ll: g, dokl: "boisko" };
  const m = wspolrzedneMiasta(miasto, woj);
  if (m && ok(m)) return { ll: [m[0], m[1]], dokl: "miejscowość" };
  return null;
}

type Surowy = { nazwa: string; miasto: string; poziom: number; liga: string; woj?: string; dane: object };
const _surowe = new Map<string, Surowy[]>();
/** Kluby z danych gry (wszystkie podokręgi): województwo → lista; „polska” → wszystkie (każdy raz, najwyższy szczebel). */
function surowe(woj: string): Surowy[] {
  const c = _surowe.get(woj); if (c) return c;
  const m = new Map<string, Surowy>();
  for (const sc of SCIEZKI) {
    const wsc = wojSciezki(sc.nazwa); if (!wsc) continue;
    if (woj !== "polska" && wsc !== woj) continue;
    sc.ligi.forEach((l, i) => {
      for (const d of l.kluby ?? []) {
        const wk = i < 4 ? wojKlubu(d) : wsc;
        if (woj !== "polska" && i < 4 && wk !== woj) continue; // ligi centralne i III liga — tylko kluby z tego województwa
        const prev = m.get(d.nazwa); if (prev && prev.poziom <= i + 1) continue;
        m.set(d.nazwa, { nazwa: d.nazwa, miasto: d.miasto, poziom: i + 1, liga: l.nazwa, woj: wk, dane: d });
      }
    });
  }
  const out = [...m.values()]; _surowe.set(woj, out); return out;
}

/** Wszystkie kluby mapy (dane + Twój świat gry z aktualnymi szczeblami) i liczba klubów bez znanego położenia. */
export function klubyMapy(s: StanGry, woj: string): { punkty: PunktKlubu[]; bezPolozenia: number } {
  const wpisy = new Map<string, { k: Klub; liga: string; poziom: number; woj?: string; wSwiecie: boolean }>();
  for (const r of surowe(woj)) wpisy.set(r.nazwa, { k: { ...(r.dane as object), id: `map_${r.nazwa}`, nazwa: r.nazwa, miasto: r.miasto, poziom: r.poziom, woj: r.woj } as unknown as Klub, liga: r.liga, poziom: r.poziom, woj: r.woj, wSwiecie: false });
  for (const k of Object.values(s.kluby)) {
    if (k.wycofany) continue;
    const wk = wojMapy(s, k);
    if (woj !== "polska" && wk !== woj && !wpisy.has(k.nazwa)) continue;
    const l = s.ligi[k.poziom - 1];
    const liga = l && l.kluby.includes(k.id) ? l.nazwa : wpisy.get(k.nazwa)?.liga ?? l?.nazwa ?? "";
    wpisy.set(k.nazwa, { k, liga, poziom: k.poziom, woj: wk, wSwiecie: true });
  }
  const punkty: PunktKlubu[] = []; let bez = 0;
  for (const [nazwa, e] of wpisy) {
    const p = polozenie(nazwa, e.k.miasto, e.woj ?? (woj !== "polska" ? woj : undefined));
    if (!p) { bez++; continue; }
    const [x, y] = rzut(p.ll[0], p.ll[1]);
    const rodzic = nazwaPierwszejDruzyny(nazwa) ?? undefined;
    punkty.push({ id: e.k.id, k: e.k, liga: e.liga, kat: kategoria(e.poziom, e.liga), ll: p.ll, x, y, dokl: p.dokl, wSwiecie: e.wSwiecie, rodzic: rodzic && wpisy.has(rodzic) ? rodzic : undefined });
  }
  return { punkty, bezPolozenia: bez };
}

export interface Klaster { x: number; y: number; n: number; czlonkowie: PunktKlubu[]; kat: Kat }
/** Grupowanie w pikselach ekranu (zachłanne, wg rangi ligi): punkty bliżej niż `r` px łączą się w klaster z liczbą. */
export function klastruj(pk: PunktKlubu[], doEkranu: (x: number, y: number) => [number, number], r: number): Klaster[] {
  const posort = [...pk].sort((a, b) => RANGA_KAT[a.kat] - RANGA_KAT[b.kat]);
  const out: (Klaster & { sx: number; sy: number })[] = [];
  const siatka = new Map<string, number[]>();
  const klucz = (gx: number, gy: number) => `${gx}|${gy}`;
  for (const p of posort) {
    const [sx, sy] = doEkranu(p.x, p.y);
    const gx = Math.floor(sx / r), gy = Math.floor(sy / r);
    let cel = -1, bd = r * r;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const i of siatka.get(klucz(gx + dx, gy + dy)) ?? []) {
      const c = out[i]; const d = (c.sx - sx) ** 2 + (c.sy - sy) ** 2; if (d < bd) { bd = d; cel = i; }
    }
    if (cel < 0) { out.push({ x: p.x, y: p.y, sx, sy, n: 1, czlonkowie: [p], kat: p.kat }); const k = klucz(gx, gy); siatka.set(k, [...(siatka.get(k) ?? []), out.length - 1]); }
    else { const c = out[cel]; c.czlonkowie.push(p); c.n++; } // klaster zostaje w miejscu najważniejszego klubu (stabilnie przy przesuwaniu)
  }
  return out;
}
