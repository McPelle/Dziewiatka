// P34 (łatka 2.1.22) — rotacja składu w tygodniu z dwoma meczami (liga + Puchar Polski / puchary UEFA) z planem minut
// i ochrona zawodników zagrożonych pauzą za kartki przed ważnym meczem. JEDNA funkcja dla każdego klubu: kluby AI
// (sezon.ts autoSkladAI, puchar.ts) i asystent gracza (autoSklad w trybie AUTO — menedżer symulowany i kariera zawodnika),
// więc 4 kariery mają te same decyzje. Deterministycznie ze stanu gry (bez losowań — nie przesuwa strumienia silnika).
// Progi pauz: generatorDyscypliny/przepisy PAUZA_ZA_NAPOMNIENIA (Regulamin Dyscyplinarny PZPN, art. 58 § 1) — tu nic nie
// liczymy od nowa. Kartki ligowe dają pauzę w lidze, dlatego ochrona działa tylko liga → liga. Opis: README.md.
import { PAUZA_ZA_NAPOMNIENIA } from "../generatorDyscypliny/przepisy";
import { KAT_POZ } from "../../data/pozycje";
import { jestDerby } from "../derby";
import { tabelaLigi } from "../swiat";
import { dataGry } from "../extranet";
import type { Pozycja, PozycjaSzczegolowa, StanGry, Zawodnik } from "../types";

export type RodzajMeczuAI = "liga" | "puchar" | "uefa";
export interface MeczTygodnia { rodzaj: RodzajMeczuAI; rywalId?: string; waga: number; dni: number }
export interface PlanRotacji { odpoczywa: string[]; ochronaKartek: string[]; plan60: string[]; powod: string | null; inny?: MeczTygodnia }

/** Model gry: progi rotacji (brak źródła — zwyczaj trenerski, nie przepis). */
export const ROTACJA = { roznicaWagi: 0.15, kondycjaOdpoczynku: 88, kondycjaPlanu60: 94, maxOdpoczynek: 3, maxOchrona: 2, wagaWaznego: 0.65, dniTygodnia: 4 } as const;

const DZIEN = 86400000;
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const ligaKlubu = (s: StanGry, id: string) => s.ligi.find((l) => l.kluby.includes(id));

/** Waga meczu 0–1 dla DOWOLNEGO klubu (ta sama skala co generatorTaktyki/kontekst.wagaMeczu gracza). */
export function wagaMeczuKlubu(s: StanGry, klubId: string, rywalId: string | undefined, rodzaj: RodzajMeczuAI): number {
  let w = rodzaj === "uefa" ? 0.85 : rodzaj === "puchar" ? 0.58 : 0.45;
  const k = s.kluby[klubId], r = rywalId ? s.kluby[rywalId] : undefined;
  if (!k || !r) return w;
  if (rodzaj === "puchar" && r.poziom > k.poziom) w -= Math.min(0.3, (r.poziom - k.poziom) * 0.12); // rywal z niższej ligi
  try { if (jestDerby(s, klubId, rywalId!)) w += 0.2; } catch { /* brak danych derbów */ }
  if (rodzaj === "liga") {
    const liga = ligaKlubu(s, klubId);
    if (liga?.kluby.includes(rywalId!)) {
      try {
        const t = tabelaLigi(s, liga); const a = t.findIndex((x) => x.klubId === klubId) + 1, b = t.findIndex((x) => x.klubId === rywalId) + 1, n = t.length;
        if (a > 0 && b > 0 && t.some((x) => x.m > 0)) {
          const gora = Math.max(2, Math.round(n * 0.2)), dol = n - gora + 1;
          if (a <= gora && b <= gora) w += 0.25; else if (a >= dol && b >= dol) w += 0.2;
          else if (Math.abs(a - b) <= 1 && a <= gora + 2) w += 0.12; else if (b - a >= Math.round(n * 0.5)) w -= 0.1;
        }
      } catch { /* tabela niedostępna */ }
    }
  }
  return Math.max(0, Math.min(1, Math.round(w * 100) / 100));
}

/** Para ligowa klubu w kolejce `kol` (rywal), o ile kolejka nierozegrana. */
function ligowyW(s: StanGry, klubId: string, kol: number): string | undefined {
  const liga = ligaKlubu(s, klubId); if (!liga || kol < 0 || kol >= liga.terminarz.length || liga.wyniki[kol]?.length) return undefined;
  const p = liga.terminarz[kol]?.find(([a, b]) => a === klubId || b === klubId); return p ? (p[0] === klubId ? p[1] : p[0]) : undefined;
}

/** Drugi mecz klubu w tym samym tygodniu (≤ 4 dni od bieżącego): puchar w tej kolejce, mecz UEFA, liga po meczu pucharowym. */
export function innyMeczTygodnia(s: StanGry, klubId: string, teraz: RodzajMeczuAI): MeczTygodnia | undefined {
  const out: MeczTygodnia[] = [];
  const p = s.puchar;
  if (teraz !== "puchar" && p && p.harmonogram?.includes(s.kolejka) && p.pole?.includes(klubId)) {
    const para = p.najblizszy && p.najblizszy.sezon === s.sezon && p.najblizszy.kolejka === s.kolejka && klubId === s.mojKlub ? p.najblizszy.rywal : undefined;
    out.push({ rodzaj: "puchar", rywalId: para, waga: wagaMeczuKlubu(s, klubId, para, "puchar"), dni: 3 });
  }
  if (teraz !== "liga") {
    const r = ligowyW(s, klubId, s.kolejka) ?? ligowyW(s, klubId, s.kolejka + 1);
    if (r) out.push({ rodzaj: "liga", rywalId: r, waga: wagaMeczuKlubu(s, klubId, r, "liga"), dni: 3 });
  }
  const u = s.uefa;
  if (teraz !== "uefa" && u?.mecze && u.uczestnicy) {
    const klucze = new Set(Object.values(u.uczestnicy).filter((x) => x.idGry === klubId).map((x) => x.k));
    if (klucze.size) {
      let d0: Date; try { d0 = dataGry(s); } catch { d0 = new Date(Date.UTC(s.sezon, 7, 1)); }
      const sob = new Date(d0.getTime() + 5 * DZIEN); // dzień meczu ligowego tygodnia (sobota)
      const od = iso(new Date(sob.getTime() - ROTACJA.dniTygodnia * DZIEN)), doD = iso(new Date(sob.getTime() + ROTACJA.dniTygodnia * DZIEN));
      const m = Object.values(u.mecze).find((x) => (klucze.has(x.d) || klucze.has(x.g)) && x.gd == null && x.data >= od && x.data <= doD);
      if (m) out.push({ rodzaj: "uefa", waga: 0.85, dni: Math.max(1, Math.round(Math.abs(Date.parse(m.data) - sob.getTime()) / DZIEN)) });
    }
  }
  return out.sort((a, b) => b.waga - a.waga)[0];
}

/** Liczba miejsc na pozycję (BR/OBR/POM/NAP) w ustawieniu. */
function miejscaFormacji(sloty: readonly PozycjaSzczegolowa[]): Record<Pozycja, number> {
  const m: Record<Pozycja, number> = { BR: 0, OBR: 0, POM: 0, NAP: 0 };
  for (const x of sloty) m[KAT_POZ[x] ?? "POM"]++;
  return m;
}

/** Plan rotacji klubu na bieżący mecz. `kadra` — dostępni zawodnicy (po kontuzjach, kartkach, nieobecnościach). */
export function planRotacji(s: StanGry, klubId: string, kadra: readonly Zawodnik[], sloty: readonly PozycjaSzczegolowa[], rodzaj: RodzajMeczuAI = "liga"): PlanRotacji {
  const pusty: PlanRotacji = { odpoczywa: [], ochronaKartek: [], plan60: [], powod: null };
  if (s.okres || kadra.length < 14) return pusty; // sparing / okres przygotowawczy, za wąska kadra
  const miejsca = miejscaFormacji(sloty);
  // przewidywana „pierwsza jedenastka” wg pozycji (najlepsi OVR) i zapas na pozycji
  const wgPoz: Record<Pozycja, Zawodnik[]> = { BR: [], OBR: [], POM: [], NAP: [] };
  for (const z of kadra) wgPoz[z.poz]?.push(z);
  for (const p of Object.keys(wgPoz) as Pozycja[]) wgPoz[p].sort((a, b) => b.umiej - a.umiej || (a.id < b.id ? -1 : 1));
  const xi = new Set<string>(); for (const p of Object.keys(wgPoz) as Pozycja[]) for (const z of wgPoz[p].slice(0, miejsca[p])) xi.add(z.id);
  const zapas: Record<Pozycja, number> = { BR: 0, OBR: 0, POM: 0, NAP: 0 };
  for (const p of Object.keys(wgPoz) as Pozycja[]) zapas[p] = Math.max(0, wgPoz[p].length - miejsca[p]);
  const wolne = (z: Zawodnik) => z.poz !== "BR" && zapas[z.poz] > 0;
  const odp = new Set<string>(); const ochrona: string[] = [];
  const zdejmij = (z: Zawodnik) => { odp.add(z.id); zapas[z.poz]--; };
  let powod: string | null = null;
  let tw: number | undefined; const teraz = () => (tw ??= wagaMeczuKlubuTeraz(s, klubId, rodzaj)); // liczona tylko w razie potrzeby (tabela)
  // 1) tydzień z dwoma meczami: odpoczywają najbardziej zmęczeni z XI przed WAŻNIEJSZYM meczem
  const inny = innyMeczTygodnia(s, klubId, rodzaj);
  if (inny && inny.waga >= teraz() + ROTACJA.roznicaWagi) {
    const ile = inny.waga - teraz() >= 0.3 ? ROTACJA.maxOdpoczynek : 2;
    const zmeczeni = kadra.filter((z) => xi.has(z.id) && z.kondycja < ROTACJA.kondycjaOdpoczynku).sort((a, b) => a.kondycja - b.kondycja || (a.id < b.id ? -1 : 1));
    for (const z of zmeczeni) { if (odp.size >= ile) break; if (wolne(z)) zdejmij(z); }
    if (odp.size) powod = `${inny.rodzaj === "uefa" ? "mecz w pucharach UEFA" : inny.rodzaj === "puchar" ? "mecz pucharowy" : "mecz ligowy"} za ${inny.dni} dni`;
  }
  // 2) ochrona przed pauzą: liga → następna kolejka ligi ważna (mecz na szczycie, derby, o utrzymanie)
  if (rodzaj === "liga") {
    const nast = kadra.some((x) => xi.has(x.id) && PAUZA_ZA_NAPOMNIENIA.pauza((x.kartki ?? 0) + 1) > 0) ? ligowyW(s, klubId, s.kolejka + 1) : undefined;
    const wN = nast ? wagaMeczuKlubu(s, klubId, nast, "liga") : 0;
    if (nast && wN >= ROTACJA.wagaWaznego && wN >= teraz() + ROTACJA.roznicaWagi) {
      for (const z of kadra.filter((x) => xi.has(x.id) && !odp.has(x.id) && PAUZA_ZA_NAPOMNIENIA.pauza((x.kartki ?? 0) + 1) > 0).sort((a, b) => b.umiej - a.umiej)) {
        if (ochrona.length >= ROTACJA.maxOchrona) break;
        if (wolne(z)) { zdejmij(z); ochrona.push(z.id); }
      }
      if (ochrona.length) powod = (powod ? `${powod}; ` : "") + "ochrona przed pauzą za kartki przed ważnym meczem";
    }
  }
  // 3) plan minut: grający z XI, którzy w tygodniu z dwoma meczami schodzą ok. 60. minuty (kolejność zmian ze zmęczenia)
  const plan60 = inny && inny.waga >= teraz() ? kadra.filter((z) => xi.has(z.id) && !odp.has(z.id) && z.poz !== "BR" && z.kondycja < ROTACJA.kondycjaPlanu60).map((z) => z.id) : [];
  return { odpoczywa: [...odp], ochronaKartek: ochrona, plan60, powod, inny };
}

/** Waga bieżącego meczu (liga — rywal z terminarza bieżącej kolejki). */
function wagaMeczuKlubuTeraz(s: StanGry, klubId: string, rodzaj: RodzajMeczuAI): number {
  if (rodzaj === "uefa") return 0.85;
  if (rodzaj === "puchar") { const p = s.puchar?.najblizszy; return wagaMeczuKlubu(s, klubId, p && (klubId === s.mojKlub || p.rywal === klubId) ? (klubId === s.mojKlub ? p.rywal : s.mojKlub) : undefined, "puchar"); }
  return wagaMeczuKlubu(s, klubId, ligowyW(s, klubId, s.kolejka), "liga");
}

/** Hak dla mecz.ts autoSklad: zawodnicy, którzy w tym meczu odpoczywają (zostają w kadrze meczowej / na ławce). */
export function odpoczywajacy(s: StanGry, klubId: string, kadra: readonly Zawodnik[], sloty: readonly PozycjaSzczegolowa[], rodzaj?: RodzajMeczuAI): Set<string> {
  try { return new Set(planRotacji(s, klubId, kadra, sloty, rodzaj ?? "liga").odpoczywa); } catch { return new Set(); }
}

/** Hak dla mecz.ts (zmiany ze zmęczenia): kto z XI ma plan ok. 60 minut. */
export function planMinut60(s: StanGry, klubId: string, sklad: readonly string[], rodzaj?: RodzajMeczuAI): Set<string> {
  try {
    const r = rodzaj ?? "liga", inny = innyMeczTygodnia(s, klubId, r);
    if (!inny || inny.waga < wagaMeczuKlubuTeraz(s, klubId, r)) return new Set();
    const kadra = sklad.map((id) => s.zawodnicy[id]).filter(Boolean);
    return new Set(kadra.filter((z) => z.poz !== "BR" && z.kondycja < ROTACJA.kondycjaPlanu60).map((z) => z.id));
  } catch { return new Set(); }
}

/** Hak dla mecz.ts autoSklad: kadra bez odpoczywających (P34). Pusta zmiana, gdy nie ma powodu do rotacji. */
export function bezOdpoczywajacych(s: StanGry, klubId: string, kadra: Zawodnik[], sloty: readonly PozycjaSzczegolowa[], rodzaj?: RodzajMeczuAI): Zawodnik[] {
  const odp = odpoczywajacy(s, klubId, kadra, sloty, rodzaj);
  return odp.size ? kadra.filter((z) => !odp.has(z.id)) : kadra;
}
