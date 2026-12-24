// P116 (2.1.18): globalne wyszukiwanie z filtrami — zawodnik, klub, sędzia, liga — i zapisane filtry skautingu.
// Tylko odczyt świata (s.zawodnicy, s.kluby, s.sedziowie, s.ligi). Filtry nie ujawniają liczb ukrytych przed graczem:
// zawodnika filtruje się po danych publicznych (pozycja, wiek, klub, szczebel, wolny/z umową do końca sezonu), bez OVR
// i potencjału (te zna tylko skaut — filtr misji skauta). Jedna funkcja dla kariery menedżera i zawodnika.
import type { FiltrSkauta, PozycjaSzczegolowa, StanGry } from "./types";
import { przyNowejGrze } from "./resetModulow";

export type RodzajWyniku = "zawodnik" | "klub" | "sedzia" | "liga";
export const RODZAJE: RodzajWyniku[] = ["zawodnik", "klub", "sedzia", "liga"];
export interface FiltryWyszukiwania {
  rodzaje?: RodzajWyniku[];
  /** zawodnik: kategoria (BR/OBR/POM/NAP) albo szczegółowa pozycja (np. „ŚO”) */
  pozycja?: string;
  wiekOd?: number; wiekDo?: number;
  /** zawodnik i klub: szczebel ligi (1 = Ekstraklasa) — od/do */
  szczebelOd?: number; szczebelDo?: number;
  /** zawodnik: bez klubu / umowa do końca bieżącego sezonu */
  status?: "dowolny" | "wolny" | "koniecUmowy";
}
export interface WynikWyszukiwania { rodzaj: RodzajWyniku; id: string; tytul: string; podtytul: string; trafnosc: number }

/** Bez polskich znaków, małe litery (wyszukiwanie „lodz” znajduje „Łódź”). */
export function normalizuj(t: string): string {
  return t.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
}
/** Trafność: 3 — całość od początku, 2 — słowo od początku, 1 — fragment, 0 — brak. Wszystkie słowa zapytania muszą trafić. */
function trafnosc(pole: string, slowa: string[]): number {
  if (!slowa.length) return 1;
  const p = normalizuj(pole); let min = 3;
  for (const w of slowa) {
    const t = p.startsWith(w) ? 3 : p.split(/[\s\-–.,/()]+/).some((x) => x.startsWith(w)) ? 2 : p.includes(w) ? 1 : 0;
    if (!t) return 0; min = Math.min(min, t);
  }
  return min;
}

const poziomKlubu = (s: StanGry, id?: string | null) => (id ? s.kluby[id]?.poziom ?? null : null);

export function szukaj(s: StanGry, tekst: string, f: FiltryWyszukiwania = {}, limit = 60): WynikWyszukiwania[] {
  const slowa = normalizuj(tekst).split(" ").filter(Boolean);
  const chce = (r: RodzajWyniku) => !f.rodzaje?.length || f.rodzaje.includes(r);
  const wSzczeblu = (p: number | null) => (f.szczebelOd == null || (p != null && p >= f.szczebelOd)) && (f.szczebelDo == null || (p != null && p <= f.szczebelDo));
  const out: WynikWyszukiwania[] = [];
  // bez tekstu i bez filtrów zawodnika — nie zwracamy całego świata
  const filtrZawodnika = !!(f.pozycja || f.wiekOd != null || f.wiekDo != null || (f.status && f.status !== "dowolny") || f.szczebelOd != null || f.szczebelDo != null);
  if (chce("zawodnik") && (slowa.length || filtrZawodnika)) {
    for (const z of Object.values(s.zawodnicy)) {
      if (!z) continue;
      if (f.pozycja && z.poz !== f.pozycja && z.pozS !== (f.pozycja as PozycjaSzczegolowa)) continue;
      if (f.wiekOd != null && z.wiek < f.wiekOd) continue;
      if (f.wiekDo != null && z.wiek > f.wiekDo) continue;
      const kl = z.klubId ? s.kluby[z.klubId] : undefined;
      if (f.status === "wolny" && kl) continue;
      if (f.status === "koniecUmowy" && (!kl || z.kontraktDo !== s.sezon)) continue;
      if ((f.szczebelOd != null || f.szczebelDo != null) && !wSzczeblu(poziomKlubu(s, z.klubId))) continue;
      const t = trafnosc(`${z.imie} ${z.nazwisko}`, slowa) || trafnosc(`${z.nazwisko} ${z.imie}`, slowa);
      if (!t) continue;
      out.push({ rodzaj: "zawodnik", id: z.id, tytul: `${z.imie} ${z.nazwisko}`.trim(), podtytul: `${z.pozS ?? z.poz} · ${z.wiek} l. · ${kl?.nazwa ?? "bez klubu"}`, trafnosc: t });
    }
  }
  if (chce("klub") && slowa.length) {
    for (const k of Object.values(s.kluby)) {
      if (!k || !wSzczeblu(k.poziom)) continue;
      const t = Math.max(trafnosc(k.nazwa, slowa), k.miasto ? trafnosc(k.miasto, slowa) : 0);
      if (!t) continue;
      out.push({ rodzaj: "klub", id: k.id, tytul: k.nazwa, podtytul: `${k.miasto ?? ""}${k.miasto ? " · " : ""}${s.ligi[k.poziom - 1]?.nazwa ?? `szczebel ${k.poziom}`}`, trafnosc: t });
    }
  }
  if (chce("sedzia") && slowa.length && s.sedziowie) {
    const S = s.sedziowie; const widziani = new Set<string>();
    for (const [lista, rola] of [[S.ekstraklasa, "sędzia główny"], [S.iLiga, "sędzia główny"], [S.iiLiga, "sędzia główny"], [S.var, "sędzia VAR"], [S.asystenci, "sędzia asystent"], [S.region, "sędzia"]] as const) {
      for (const x of lista ?? []) {
        const id = `${x.imie}|${x.nazwisko}|${rola}`; if (widziani.has(id)) continue; widziani.add(id);
        const t = trafnosc(`${x.imie} ${x.nazwisko}`, slowa) || trafnosc(`${x.nazwisko} ${x.imie}`, slowa);
        if (!t) continue;
        out.push({ rodzaj: "sedzia", id, tytul: `${x.imie} ${x.nazwisko}`, podtytul: `${rola} · ${x.klasa}${x.fifa ? " · FIFA" : ""}`, trafnosc: t });
      }
    }
  }
  if (chce("liga") && slowa.length) {
    s.ligi.forEach((l, i) => {
      if (!wSzczeblu(i + 1)) return;
      const t = trafnosc(l.nazwa, slowa); if (!t) return;
      out.push({ rodzaj: "liga", id: String(i), tytul: l.nazwa, podtytul: `szczebel ${i + 1} · ${l.kluby.length} drużyn`, trafnosc: t });
    });
  }
  const kol: Record<RodzajWyniku, number> = { klub: 0, liga: 1, zawodnik: 2, sedzia: 3 };
  return out.sort((a, b) => b.trafnosc - a.trafnosc || kol[a.rodzaj] - kol[b.rodzaj] || a.tytul.localeCompare(b.tytul, "pl")).slice(0, limit);
}

// ——— zapisane filtry skautingu (w zapisie gry — StanGry.filtrySkauta, stare zapisy bez pola) ———
export const MAKS_FILTROW = 10;
export interface ZapisanyFiltr { nazwa: string; filtr: FiltrSkauta }
export const zapisaneFiltry = (s: StanGry): ZapisanyFiltr[] => s.filtrySkauta ?? [];
export function zapiszFiltr(s: StanGry, nazwa: string, filtr: FiltrSkauta): string | null {
  const n = nazwa.trim().slice(0, 40); if (!n) return "Podaj nazwę filtra.";
  const l = (s.filtrySkauta ??= []).filter((x) => x.nazwa !== n);
  if (l.length >= MAKS_FILTROW) return `Najwyżej ${MAKS_FILTROW} zapisanych filtrów — usuń któryś.`;
  s.filtrySkauta = [{ nazwa: n, filtr: JSON.parse(JSON.stringify(filtr)) as FiltrSkauta }, ...l];
  return null;
}
export function usunFiltr(s: StanGry, nazwa: string) { if (s.filtrySkauta) s.filtrySkauta = s.filtrySkauta.filter((x) => x.nazwa !== nazwa); }

// ostatnie zapytanie wyszukiwarki (stan ekranu, nie zapisu)
let ostatnie = "";
export const ostatnieZapytanie = () => ostatnie;
export const ustawOstatnie = (t: string) => { ostatnie = t; };
przyNowejGrze(() => { ostatnie = ""; });
