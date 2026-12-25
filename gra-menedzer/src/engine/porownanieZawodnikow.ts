// P115 (2.1.18): porównanie 2–3 zawodników obok siebie (skauting, transfery, kadra) — atrybuty, statystyki na 90 minut,
// kontrakt, wycena. Bez nowej mechaniki, tylko odczyt: atrybuty (grupy umiejętności z silnika), statystyki sezonu
// (statystykiLigowe: statySezonu — publiczne liczby rozgrywek), wycena (swiat: wartosc — ten sam szacunek rynkowy co
// w profilu), kontrakt. Wiedza jak w reszcie gry: zawodnik własnego klubu — dokładnie; obcy — tylko to, co dał raport
// skauta (OVR/potencjał jako przedział, profil umiejętności dopiero po ≥ 2 obserwacjach albo przy przedziale ≤ 8 —
// ta sama reguła co pajęczyna w SkautPanel), szacunek pensji z raportu; bez raportu — atrybuty i OVR ukryte.
// Jedna funkcja dla kariery menedżera i zawodnika (tryb nie jest sprawdzany).
import type { StanGry, Zawodnik } from "./types";
import { ETYKIETA_ATRYB, SKILL } from "./atrybuty";
import { kartkiRazem, modelNa90, na90, statySezonu } from "./statystykiLigowe/odczyt";
import { LZ } from "./statystykiLigowe/typy";
import { wartosc } from "./swiat";
import { przyNowejGrze } from "./resetModulow";

export const MAKS_POROWNANIA = 3;
/** Minimum minut, od którego liczymy statystyki na 90 minut (mniej — próbka za mała, „—”). */
export { MIN_MINUT_NA_90 } from "./statystykiLigowe/odczyt"; // P49: jedno źródło progu

export type Wiedza = "pelna" | "raport" | "brak";
export interface KolumnaPorownania {
  id: string; nazwa: string; klub: string; wiek: number; poz: string; wiedza: Wiedza;
  ovr: [number, number] | null; potencjal: [number, number] | null;
  atrybuty: Record<string, number | null>;
  mecze: number; minuty: number; gole90: number | null; asysty90: number | null; kartki90: number | null; srOcena: number | null;
  /** P49 (sesja 2): z modelu meczu na żywo, na 90 minut tego modelu */ xg90: number | null; kluczowe90: number | null; strzaly90: number | null;
  kontraktDo: number | null; pensja: number | null; pensjaSzacunek: boolean; wartosc: number;
}
export interface WierszPorownania { klucz: string; etykieta: string; wartosci: (number | null)[]; tekst: string[]; lepiej: "wiecej" | "mniej" | null; najlepsi: number[] }

const r2 = (x: number) => Math.round(x * 100) / 100;

/** Co gracz wie o zawodniku (ta sama zasada co karta i raport skauta). */
export function wiedzaOZawodniku(s: StanGry, z: Zawodnik): Wiedza {
  if (z.klubId && z.klubId === s.mojKlub) return "pelna";
  if (s.karieraZawodnika?.zawodnikId === z.id) return "pelna";
  return s.raportySkauta?.[z.id] ? "raport" : "brak";
}

export function kolumnaPorownania(s: StanGry, z: Zawodnik): KolumnaPorownania {
  const w = wiedzaOZawodniku(s, z); const r = s.raportySkauta?.[z.id];
  const profil = w === "pelna" || (!!r && (r.obs >= 2 || r.ovrMax - r.ovrMin <= 8));
  const atrybuty: Record<string, number | null> = {};
  for (const k of [...SKILL, "prz" as const]) atrybuty[k] = profil ? Math.round((z.atrybuty?.[k] ?? 0) * 10) / 10 : null;
  const st = statySezonu(s, z).razem; const min = st[LZ.min];
  const n90 = (x: number) => na90(x, min); // P49: wspólny wskaźnik (statystykiLigowe/odczyt)
  return {
    id: z.id, nazwa: `${z.imie} ${z.nazwisko}`.trim(), klub: z.klubId ? s.kluby[z.klubId]?.nazwa ?? "—" : "bez klubu", wiek: z.wiek, poz: z.pozS ?? z.poz, wiedza: w,
    ovr: w === "pelna" ? [Math.floor(z.umiej), Math.floor(z.umiej)] : r ? [r.ovrMin, r.ovrMax] : null,
    potencjal: w === "pelna" ? null : r ? [r.potMin, r.potMax] : null, // potencjał własnego zawodnika — jak w karcie (osobny opis), tu bez liczby
    atrybuty, mecze: st[LZ.mecze], minuty: min,
    gole90: n90(st[LZ.gole]), asysty90: n90(st[LZ.asysty]), kartki90: n90(kartkiRazem(st)),
    ...(() => { const q = modelNa90(st); return { xg90: q.xgNa90, kluczowe90: q.kluczoweNa90, strzaly90: q.strzalyNa90 }; })(), // P49 (sesja 2)
    srOcena: st[LZ.ileOcen] > 0 ? Math.round(st[LZ.sumaOcen] / st[LZ.ileOcen]) / 10 : null,
    kontraktDo: z.klubId ? z.kontraktDo ?? null : null,
    pensja: w === "pelna" ? z.pensja : r ? r.pensja : null, pensjaSzacunek: w !== "pelna",
    wartosc: wartosc(z),
  };
}

const sezonTxt = (x: number) => `${x}/${String((x + 1) % 100).padStart(2, "0")}`;
const pl = (x: number, d = 2) => x.toFixed(d).replace(".", ",");

/** Tabela porównania: wiersze z wartościami i indeksami najlepszych (null = nieznane, nie wygrywa). */
export function porownajZawodnikow(s: StanGry, ids: string[]): { kolumny: KolumnaPorownania[]; wiersze: WierszPorownania[] } {
  const kolumny = [...new Set(ids)].slice(0, MAKS_POROWNANIA).map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z).map((z) => kolumnaPorownania(s, z));
  const wiersze: WierszPorownania[] = [];
  const dodaj = (klucz: string, etykieta: string, v: (k: KolumnaPorownania) => number | null, f: (x: number, k: KolumnaPorownania) => string, lepiej: "wiecej" | "mniej" | null) => {
    const wartosci = kolumny.map(v);
    const znane = wartosci.filter((x): x is number => x != null);
    const cel = !lepiej || znane.length < 2 ? null : lepiej === "wiecej" ? Math.max(...znane) : Math.min(...znane);
    const najlepsi = cel == null || znane.every((x) => x === cel) ? [] : wartosci.map((x, i) => (x === cel ? i : -1)).filter((i) => i >= 0);
    wiersze.push({ klucz, etykieta, wartosci, tekst: wartosci.map((x, i) => (x == null ? "?" : f(x, kolumny[i]))), lepiej, najlepsi });
  };
  dodaj("wiek", "Wiek", (k) => k.wiek, (x) => `${x} l.`, null);
  dodaj("ovr", "OVR", (k) => (k.ovr ? (k.ovr[0] + k.ovr[1]) / 2 : null), (_x, k) => (k.ovr![0] === k.ovr![1] ? `${k.ovr![0]}` : `${k.ovr![0]}–${k.ovr![1]}`), "wiecej");
  dodaj("pot", "Potencjał (raport skauta)", (k) => (k.potencjal ? (k.potencjal[0] + k.potencjal[1]) / 2 : null), (_x, k) => `${k.potencjal![0]}–${k.potencjal![1]}`, "wiecej");
  for (const a of [...SKILL, "prz" as const]) dodaj(`at:${a}`, ETYKIETA_ATRYB[a], (k) => k.atrybuty[a], (x) => pl(x, 1), "wiecej");
  dodaj("mecze", `Mecze ${sezonTxt(s.sezon)}`, (k) => k.mecze, (x) => `${x}`, "wiecej");
  dodaj("min", "Minuty", (k) => k.minuty, (x) => `${x}`, "wiecej");
  dodaj("g90", "Gole / 90 min", (k) => k.gole90, (x) => pl(x), "wiecej");
  dodaj("a90", "Asysty / 90 min", (k) => k.asysty90, (x) => pl(x), "wiecej");
  dodaj("k90", "Kartki / 90 min", (k) => k.kartki90, (x) => pl(x), "mniej");
  dodaj("xg90", "xG / 90 min", (k) => k.xg90, (x) => pl(x), "wiecej"); // P49 (sesja 2)
  dodaj("kp90", "Kluczowe podania / 90 min", (k) => k.kluczowe90, (x) => pl(x), "wiecej");
  dodaj("s90", "Strzały / 90 min", (k) => k.strzaly90, (x) => pl(x), "wiecej");
  dodaj("nota", "Średnia nota", (k) => k.srOcena, (x) => pl(x, 2), "wiecej");
  dodaj("kontrakt", "Kontrakt do", (k) => k.kontraktDo, (x) => `koniec sezonu ${sezonTxt(x)}`, null);
  dodaj("pensja", "Pensja / kolejkę", (k) => k.pensja, (x, k) => `${k.pensjaSzacunek ? "~" : ""}${Math.round(x).toLocaleString("pl")} zł`, null);
  dodaj("wart", "Wartość rynkowa (szacunek)", (k) => k.wartosc, (x) => `${Math.round(x).toLocaleString("pl")} zł`, null);
  return { kolumny, wiersze };
}

// ——— lista „do porównania” (stan ekranu, nie zapisu): jedna dla skautingu, transferów i kadry ———
let lista: string[] = [];
const sluchacze = new Set<() => void>();
export const listaPorownania = (): string[] => lista;
export function przelaczPorownanie(id: string): string | null {
  if (lista.includes(id)) lista = lista.filter((x) => x !== id);
  else if (lista.length >= MAKS_POROWNANIA) return `Porównasz najwyżej ${MAKS_POROWNANIA} zawodników — usuń kogoś z listy.`;
  else lista = [...lista, id];
  for (const f of sluchacze) f();
  return null;
}
export function wyczyscPorownanie() { lista = []; for (const f of sluchacze) f(); }
przyNowejGrze(() => { lista = []; }); // nowa gra / wczytanie zapisu — lista nie przechodzi między grami
export function sluchajPorownania(f: () => void): () => void { sluchacze.add(f); return () => { sluchacze.delete(f); }; }
