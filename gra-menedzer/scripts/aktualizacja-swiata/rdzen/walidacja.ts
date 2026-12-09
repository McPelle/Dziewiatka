// Walidacja spójności danych gry po zmianach (działa też na kopii danych — czyta pliki, nie importuje drzewa gry).
import { czytajLigiCentralne, czytajRostery, czytajTrenerow } from "./dane";
import { sprawdzKadry } from "./przepisy";
import { kluczOsoby } from "./nazwy";
import { konfigSezonu } from "./konfigSezonu";
import { SEZON } from "./sciezki";

export const ROZMIAR_CENTRALNYCH: Record<1 | 2 | 3, number> = { 1: 18, 2: 18, 3: 18 };

export function walidujCentralne(sezon = SEZON()): string[] {
  const bledy: string[] = [];
  // liczebność lig z konfiguracji sezonu (reforma rozgrywek = zmiana w konfig/sezony/RRRR-RR.json, nie w kodzie)
  const lk = sezon ? (() => { try { return konfigSezonu(sezon).ligi.liczebnosc; } catch { return undefined; } })() : undefined;
  const ROZMIAR: Record<1 | 2 | 3, number> = { 1: lk?.E ?? ROZMIAR_CENTRALNYCH[1], 2: lk?.["1L"] ?? ROZMIAR_CENTRALNYCH[2], 3: lk?.["2L"] ?? ROZMIAR_CENTRALNYCH[3] };
  const ligi = czytajLigiCentralne();
  const r = czytajRostery();
  const tr = czytajTrenerow();
  const poziom = new Map<string, 1 | 2 | 3>();
  for (const p of [1, 2, 3] as const) {
    if (ligi[p].length !== ROZMIAR[p]) bledy.push(`liga poziomu ${p}: ${ligi[p].length} drużyn zamiast ${ROZMIAR[p]} (konfiguracja sezonu ${sezon || "—"})`);
    for (const k of ligi[p]) {
      if (poziom.has(k.nazwa)) bledy.push(`klub ${k.nazwa} w dwóch ligach centralnych`);
      poziom.set(k.nazwa, p);
    }
  }
  // 1) zawodnik w jednym klubie (imię+nazwisko+data ur.; bez daty — tylko imię+nazwisko w obrębie E–II ligi)
  const gdzie = new Map<string, string[]>();
  for (const [klub, kadra] of Object.entries(r)) for (const w of kadra) {
    const kl = kluczOsoby(w[0], w[1]) + "|" + (w[3] || "");
    gdzie.set(kl, [...(gdzie.get(kl) ?? []), klub]);
  }
  const rezerwy = (a: string, b: string) => { const n = (x: string) => x.replace(/\s+II\b|\s+II$/, "").trim(); return a !== b && n(a) === n(b); };
  for (const [kl, kluby] of gdzie) if (kluby.length === 2 && rezerwy(kluby[0], kluby[1])) bledy.push(`UWAGA: zawodnik ${kl.split("|")[0]} w pierwszej drużynie i rezerwach: ${kluby.join(", ")} (gra dopuszcza; do przeglądu)`);
  else if (kluby.length > 1) bledy.push(`zawodnik ${kl.split("|")[0]} w ${kluby.length} klubach: ${kluby.join(", ")}`);
  // 2) każdy klub ligi centralnej ma kadrę ≥ 11 (inaczej gra dolosuje generowanych — dopuszczalne, ale to uwaga)
  for (const [n, p] of poziom) if (!r[n] || r[n].length < 11) bledy.push(`UWAGA: ${n} (poziom ${p}) bez prawdziwej kadry w rostery-pelne (${r[n]?.length ?? 0}) — gra użyje zawodników generowanych`);
  for (const n of Object.keys(r)) if (!poziom.has(n)) bledy.push(`UWAGA: kadra „${n}” w rostery-pelne, ale klubu nie ma w E–II lidze (spadek do III ligi = osoby generowane; kadrę można usunąć)`);
  // 3) limity kadr, bramkarze, numery
  bledy.push(...sprawdzKadry(r, (k) => poziom.get(k), sezon || undefined));
  // 4) realni trenerzy tylko do II ligi
  for (const t of Object.values(tr)) if (!poziom.has(t.klub) && !/\(|II$/.test(t.klub)) bledy.push(`UWAGA: realny trener ${t.imie} ${t.nazwisko} przy klubie spoza E–II ligi („${t.klub}”) — od III ligi trenerzy są generowani`);
  return bledy;
}

/** Porównanie walidacji przed i po zmianach: błędem jest tylko to, co zmiany WPROWADZIŁY. Problemy istniejące wcześniej
 *  (np. kadry ponad limit w danych bazowych) zostają w raporcie jako uwagi „stan sprzed aktualizacji”. */
export function porownajWalidacje(przed: string[], po: string[]): string[] {
  const klucz = (w: string) => w.replace(/\d+/g, "#"); // „kadra 30 > 28” → „kadra 29 > 28” to ten sam (stary) problem
  const p = new Set(przed.map(klucz));
  const nowe = po.filter((w) => !p.has(klucz(w))).map((w) => (w.startsWith("UWAGA") ? w : `NOWE: ${w}`));
  const stare = po.filter((w) => p.has(klucz(w))).map((w) => (w.startsWith("UWAGA") ? w : `UWAGA (stan sprzed aktualizacji): ${w}`));
  const poK = new Set(po.map(klucz));
  const naprawione = przed.filter((w) => !poK.has(klucz(w)) && !w.startsWith("UWAGA")).map((w) => `UWAGA (naprawione przez aktualizację): ${w}`);
  return [...nowe, ...naprawione, ...stare];
}
