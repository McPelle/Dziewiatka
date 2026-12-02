// Własne formacje jak w Football Managerze — CIENKI ADAPTER UI ↔ silnik.
// Siatka slotów FM (BR; obrona L/ŚO×3/P; LWA/PWA; ŚPD×3; pomocnicy L/ŚP×3/P; ofensywni L/ŚPO×3/P; NAP×3), nazwa wynikowego
// ustawienia („4-2-3-1”), zapis formacji pod nazwą i ich rejestracja w silniku.
//
// Silnik (src/engine) zna formacje po nazwie: FORMACJE (liczby linii) i FORMACJE_SLOTY (11 pozycji szczegółowych). Dopóki
// nie ma w nim API własnych formacji (ustawSlot / zamien / zapiszFormacje / wczytajFormacje / slotyDostepne — przygotowuje
// je agent od taktyki), własne formacje rejestrujemy tu jako NIEWYLICZALNE wpisy tych map (Object.defineProperty,
// enumerable: false): lookup FORMACJE[nazwa] działa w całym silniku, a Object.keys(FORMACJE) (np. formacjaAI, listy
// formacji) ich nie widzi — AI nie dostaje formacji gracza. Definicje (id slotów siatki) leżą w zapisie gry:
// taktyka.wlasneFormacje. Po dodaniu API w silniku wystarczy podmienić ciała funkcji poniżej.
import { FORMACJE, FORMACJE_SLOTY } from "../engine/mecz";
import { KAT_POZ } from "../data/pozycje";
import type { Pozycja, PozycjaSzczegolowa, StanGry, Taktyka } from "../engine/types";

export interface SlotSiatki { id: string; poz: PozycjaSzczegolowa; x: number; y: number; rzad: number; etykieta: string }
export interface WlasnaFormacja { nazwa: string; sloty: string[]; robocza?: boolean }
type TaktykaZFormacjami = Taktyka & { wlasneFormacje?: WlasnaFormacja[] };

// x, y w % pola gry (y = 0 bramka rywala u góry, 100 — nasza bramka)
const XC = [31, 50, 69];
const rzad = (r: number, y: number, lewa: [string, PozycjaSzczegolowa, string] | null, srodek: [string, PozycjaSzczegolowa, string], prawa: [string, PozycjaSzczegolowa, string] | null, xl = 10, xp = 90): SlotSiatki[] => [
  ...(lewa ? [{ id: lewa[0], poz: lewa[1], x: xl, y, rzad: r, etykieta: lewa[2] }] : []),
  ...XC.map((x, i) => ({ id: `${srodek[0]}${i + 1}`, poz: srodek[1], x, y, rzad: r, etykieta: srodek[2] })),
  ...(prawa ? [{ id: prawa[0], poz: prawa[1], x: xp, y, rzad: r, etykieta: prawa[2] }] : []),
];
/** Wszystkie sloty siatki FM. */
export const SIATKA: SlotSiatki[] = [
  ...rzad(0, 11, null, ["N", "NAP", "NAP"], null),
  ...rzad(1, 27, ["OL", "LS", "LS"], ["O", "OP", "ŚPO"], ["OR", "PS", "PS"]),
  ...rzad(2, 43, ["ML", "LP", "LP"], ["P", "SP", "ŚP"], ["MR", "PP", "PP"]),
  ...rzad(3, 59, ["WL", "LWA", "LWA"], ["D", "DP", "ŚPD"], ["WR", "PWA", "PWA"], 8, 92),
  ...rzad(4, 75, ["DL", "LO", "LO"], ["S", "SO", "ŚO"], ["DR", "PO", "PO"]),
  { id: "BR", poz: "BR", x: 50, y: 91, rzad: 5, etykieta: "BR" },
];
export const SLOT: Record<string, SlotSiatki> = Object.fromEntries(SIATKA.map((s) => [s.id, s]));

/** Sloty siatki dostępne dla danej pozycji w ustawieniu (BR tylko dla indeksu bramkarza; bramkarz nie wychodzi z bramki). */
export function slotyDostepne(siatka: string[], indeks: number): string[] {
  if (siatka[indeks] === "BR") return ["BR"];
  return SIATKA.filter((s) => s.id !== "BR").map((s) => s.id);
}

const CENTRALNE: Partial<Record<PozycjaSzczegolowa, string>> = { NAP: "N", OP: "O", SP: "P", DP: "D", SO: "S" };
const BOK: Partial<Record<PozycjaSzczegolowa, string>> = { LS: "OL", PS: "OR", LP: "ML", PP: "MR", LWA: "WL", PWA: "WR", LO: "DL", PO: "DR", BR: "BR" };
/** Sloty siatki dla formacji standardowej (w kolejności FORMACJE_SLOTY) albo zapisanej własnej. */
export function siatkaFormacji(s: StanGry | null, formacja: string): string[] {
  const wl = s ? ((s.taktyka as TaktykaZFormacjami).wlasneFormacje ?? []).find((f) => f.nazwa === formacja) : undefined;
  if (wl && wl.sloty.length === 11) return [...wl.sloty];
  const sloty = FORMACJE_SLOTY[formacja] ?? FORMACJE_SLOTY["4-4-2"];
  const ile: Record<string, number> = {};
  sloty.forEach((p) => { const p2 = p === "DN" ? "OP" : p; if (CENTRALNE[p2]) ile[p2] = (ile[p2] ?? 0) + 1; });
  const uzyte = new Set<string>();
  const wynik = sloty.map((p) => {
    const p2: PozycjaSzczegolowa = p === "DN" ? "OP" : p;
    if (BOK[p2]) { const id = BOK[p2]!; if (!uzyte.has(id)) { uzyte.add(id); return id; } }
    const pref = CENTRALNE[p2] ?? (KAT_POZ[p2] === "OBR" ? "S" : KAT_POZ[p2] === "NAP" ? "N" : "P");
    const n = ile[p2] ?? 1;
    const kolej = n === 1 ? [2, 1, 3] : n === 2 ? [1, 3, 2] : [1, 2, 3];
    for (const k of kolej) { const id = `${pref}${k}`; if (!uzyte.has(id)) { uzyte.add(id); return id; } }
    const wolny = SIATKA.find((x) => !uzyte.has(x.id) && x.id !== "BR")!.id; uzyte.add(wolny); return wolny;
  });
  return wynik;
}

/** Nazwa ustawienia z siatki, np. „4-2-3-1” (obrona z wahadłowymi, ŚPD, pomocnicy, ofensywni, napastnicy). */
export function nazwaUstawienia(siatka: string[]): string {
  const l = [0, 0, 0, 0, 0];
  for (const id of siatka) {
    const s = SLOT[id]; if (!s || s.id === "BR") continue;
    if (s.rzad === 4 || s.id === "WL" || s.id === "WR") l[0]++;
    else if (s.rzad === 3) l[1]++; else if (s.rzad === 2) l[2]++; else if (s.rzad === 1) l[3]++; else l[4]++;
  }
  return l.filter((x) => x > 0).join("-");
}

/** Czy siatka to (z dokładnością do kolejności) formacja standardowa — zwraca jej nazwę. */
export function standardowaDla(siatka: string[]): string | null {
  const klucz = [...siatka].sort().join(",");
  for (const f of Object.keys(FORMACJE)) if ([...siatkaFormacji(null, f)].sort().join(",") === klucz) return f;
  return null;
}

function zarejestruj(nazwa: string, siatka: string[]) {
  const poz = siatka.map((id) => SLOT[id]?.poz ?? "SP") as PozycjaSzczegolowa[];
  const licz: Record<Pozycja, number> = { BR: 0, OBR: 0, POM: 0, NAP: 0 };
  poz.forEach((p) => { licz[KAT_POZ[p]]++; });
  const def = (obj: object, v: unknown) => Object.defineProperty(obj, nazwa, { value: v, enumerable: false, configurable: true, writable: true });
  if (Object.keys(FORMACJE).includes(nazwa)) return; // nie nadpisujemy standardowych
  def(FORMACJE, licz); def(FORMACJE_SLOTY, poz);
}

/** Rejestruje w silniku wszystkie własne formacje z zapisu (wołane po wczytaniu gry i w edytorze). */
export function zarejestrujWlasneFormacje(s: StanGry): void {
  for (const f of wczytajFormacje(s)) zarejestruj(f.nazwa, f.sloty);
}

/** Lista własnych formacji gracza (zapisane + robocza). */
export function wczytajFormacje(s: StanGry): WlasnaFormacja[] {
  return (s.taktyka as TaktykaZFormacjami).wlasneFormacje ?? [];
}

/** Zapisuje formację pod nazwą (albo jako roboczą „Własna 4-2-3-1”) i rejestruje ją w silniku. Zwraca nazwę klucza. */
export function zapiszFormacje(s: StanGry, siatka: string[], nazwa?: string): string {
  const t = s.taktyka as TaktykaZFormacjami;
  const lista = (t.wlasneFormacje ??= []);
  const klucz = nazwa ? `★ ${nazwa.trim().slice(0, 24)}` : `Własna ${nazwaUstawienia(siatka)}`;
  const i = lista.findIndex((f) => f.nazwa === klucz);
  if (!nazwa) { for (let j = lista.length - 1; j >= 0; j--) if (lista[j].robocza && lista[j].nazwa !== klucz) lista.splice(j, 1); }
  const wpis: WlasnaFormacja = { nazwa: klucz, sloty: [...siatka], ...(nazwa ? {} : { robocza: true }) };
  if (i >= 0) lista[i] = wpis; else lista.push(wpis);
  zarejestruj(klucz, siatka);
  // przerejestruj (zmienione sloty pod tą samą nazwą)
  Object.defineProperty(FORMACJE_SLOTY, klucz, { value: siatka.map((id) => SLOT[id]?.poz ?? "SP"), enumerable: false, configurable: true, writable: true });
  return klucz;
}

export function usunFormacje(s: StanGry, nazwa: string): void {
  const t = s.taktyka as TaktykaZFormacjami;
  t.wlasneFormacje = (t.wlasneFormacje ?? []).filter((f) => f.nazwa !== nazwa);
}

/** Ustawia pozycję (indeks w jedenastce) na slocie siatki — zwraca nową siatkę (bez mutacji). */
export function ustawSlot(siatka: string[], indeks: number, slotId: string): string[] {
  const n = [...siatka]; n[indeks] = slotId; return n;
}
/** Zamiana dwóch zawodników miejscami (ids w kolejności siatki). */
export function zamien<T>(ustaw: T[], a: number, b: number): T[] {
  const n = [...ustaw]; [n[a], n[b]] = [n[b], n[a]]; return n;
}
