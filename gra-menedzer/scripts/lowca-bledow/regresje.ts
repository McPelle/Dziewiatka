// Testy regresji poprawek łowcy błędów (9.12) — wołane z kariery.ts po każdym dniu, na koniec sezonu i po zmianie sezonu.
// Każda kontrola ma identyfikator błędu z $S/lowca/bledy.md (B1, B2, N24, N28 …), żeby powrót błędu był od razu widoczny.
import type { StanGry } from "../../src/engine/types";
import { dataGry, nrDnia } from "../../src/engine/extranet";
import { stanReprezentacji } from "../../src/engine/generatorReprezentacji/studio";

type Dodaj = (rodzaj: string, waga: "blad" | "ostrzezenie", opis: string) => void;
const MIES = (d: Date) => d.getMonth(); // 0 = styczeń

const prowadzone = new Set<string>(); // kluby prowadzone przez gracza (bota) — jego własne transfery to decyzja gracza, nie błąd AI
export function naprawyLowcy(s: StanGry, kiedy: "dzien" | "koniec" | "przejscie", dodaj: Dodaj, nowe: string[]): void {
  if (s.kluby[s.mojKlub]) prowadzone.add(s.kluby[s.mojKlub].nazwa);
  if (kiedy === "dzien") {
    let dzis: Date | null = null; try { dzis = dataGry(s); } catch { /* */ }
    if (dzis) {
      // B1: świat reprezentacji nie może wyprzedzić kalendarza gry (listopad → powołania na marzec)
      try {
        const st = stanReprezentacji(s);
        const roz = (st?.dzien ?? 0) - nrDnia(dzis);
        if (st?.dzien && roz > 45 && s.okres?.rodzaj !== "lato") dodaj("regresja:B1-reprezentacje", "blad", `kalendarz kadr ${roz} dni przed datą gry (${dzis.toISOString().slice(0, 10)})`);
      } catch { /* moduł kadr nieaktywny */ }
      // N17: junior miesiąca U-17 i U-19 to nie może być ta sama osoba tego samego dnia
      const jm = nowe.map((t) => /Junior miesiąca (U1[79]): ([^(]+)\(/.exec(t)).filter(Boolean) as RegExpExecArray[];
      if (jm.length > 1 && new Set(jm.map((m) => m[2].trim())).size < jm.length) dodaj("regresja:N17-junior", "blad", jm.map((m) => m[0]).join(" | "));
      // B3: opłatek klubowy tylko w grudniu
      if (nowe.some((t) => t.startsWith("🎄 Opłatek klubowy")) && MIES(dzis) !== 11) dodaj("regresja:B3-oplatek", "blad", `opłatek ${dzis.toISOString().slice(0, 10)}`);
      // B2: komunikat o starcie okna zgodny z miesiącem (letnie VII–IX, zimowe II–IV; ±koniec sezonu w czerwcu)
      for (const t of nowe) {
        const m = /Rusza (letnie|zimowe) okno transferowe/.exec(t); if (!m) continue;
        const mi = MIES(dzis);
        const ok = m[1] === "letnie" ? (mi >= 4 && mi <= 8) : (mi >= 1 && mi <= 3);
        if (!ok) dodaj("regresja:B2-okno", "blad", `„${m[0]}” w dniu ${dzis.toISOString().slice(0, 10)}`);
      }
    }
  }
  if (kiedy === "koniec" || kiedy === "przejscie") {
    // N24: prawdziwe osoby tylko na szczeblu centralnym (Ekstraklasa, 1. i 2. Liga); rezerwy klubów centralnych dozwolone
    let ile = 0; const przyk: string[] = [];
    for (const k of Object.values(s.kluby)) {
      if (k.poziom < 5 || k.rezerwaDla) continue;
      if (prowadzone.has(k.nazwa)) continue;
      for (const id of k.zawodnicy) { const z = s.zawodnicy[id]; const kar = z?.kariera ?? []; if (z?.realny && !prowadzone.has(kar[kar.length - 2]?.klub ?? "")) { ile++; if (przyk.length < 4) przyk.push(`${z.imie} ${z.nazwisko} → ${k.nazwa}`); } }
    }
    if (ile) dodaj("regresja:N24-realni-nisko", "blad", `${ile} prawdziwych zawodników w IV lidze i niżej (${przyk.join("; ")})`);
    // N28: księga finansów bez dziur w kolejkach
    const kol = (s as { ksiega?: { kolejki?: unknown[] } }).ksiega?.kolejki;
    if (kol) { let dz = 0; for (let i = 0; i < kol.length; i++) if (!kol[i] || typeof kol[i] !== "object") dz++; if (dz) dodaj("regresja:N28-ksiega", "blad", `ksiega.kolejki: ${dz} pustych wpisów z ${kol.length}`); }
  }
}
