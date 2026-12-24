// 2.1.22 (sesja 2): zapis meczu na żywo krok po kroku — obok zapisu silnika (MeczNaZywo: stan minuty co 3 min i przy ważnych
// zdarzeniach) zapisujemy stan SCENY w środku minuty: piłka, siatki, ciała zawodników i sędziów, kolejka zadań, plan minuty,
// liczniki i stan losowania rdzenia meczu 3D (API sesji 4: Odgrywacz.migawkaStanu / przywrocStan, siatkaTkanina.stanTkanin /
// przywrocTkaniny). Scena podpina się jedną linijką (zarejestrujScene); po wznowieniu dostaje migawkę i gra dalej bez różnic.
// Zapis też przy schowaniu karty (pagehide / visibilitychange → hidden: iOS ubija karty w tle) — wtedy bez odroczenia.
// Bez DOM (natywnie, testy) — pamięć podmieniana przez ustawPamiecSceny.

export interface ZrodloSceny { /** JSON-owalna migawka stanu sceny */ migawka(): unknown; /** odtworzenie migawki na scenie tego samego meczu */ przywroc(m: unknown): void }
interface Zapis { klucz: string; min: number; scena: unknown; kiedy: number }

const KLUCZ_PAMIECI = "dz_mecz_scena";
type Pamiec = { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void };
let pamiec: Pamiec | null = (() => { try { return typeof window !== "undefined" ? window.localStorage : null; } catch { return null; } })();
/** Testy: podmiana pamięci (np. obiekt w RAM). */
export function ustawPamiecSceny(p: Pamiec | null) { pamiec = p; zrodla.clear(); oczekujacy = null; }

/** Klucz meczu dla sceny — ten sam po obu stronach (zapis w MeczNaZywo, odtworzenie w scenie): kluby, sezon, kolejka. */
export function kluczSceny(s: { sezon: number; kolejka: number; slotId?: string; mojKlub?: string | null }, m: { dom: { klubId: string }; gosc: { klubId: string } }): string {
  return `${s.slotId ?? s.mojKlub ?? "?"}|${s.sezon}|${s.kolejka}|${m.dom.klubId}|${m.gosc.klubId}`;
}

const zrodla = new Map<string, ZrodloSceny>();
let oczekujacy: Zapis | null = null; // migawka do odtworzenia, gdy scena się podepnie

/** Scena meczu 3D podpina swoje źródło migawki; jeśli czeka migawka tego meczu — od razu ją odtwarza. Zwraca odpięcie. */
export function zarejestrujScene(klucz: string, z: ZrodloSceny): () => void {
  zrodla.set(klucz, z);
  if (oczekujacy && oczekujacy.klucz === klucz) {
    const w = oczekujacy; oczekujacy = null;
    try { z.przywroc(w.scena); diag.przywrocono++; } catch { diag.bledyPrzywrocenia++; } // nieudana: scena gra od początku minuty (jak dotąd)
  }
  return () => { if (zrodla.get(klucz) === z) zrodla.delete(klucz); };
}

/** Zapis migawki sceny meczu (wywoływany razem z zapisem silnika — ta sama minuta). Bez podpiętej sceny (widok 2D) nic nie robi. */
export function zapiszScene(klucz: string, min: number): boolean {
  const z = zrodla.get(klucz); if (!z || !pamiec) return false;
  try { const zapis: Zapis = { klucz, min, scena: z.migawka(), kiedy: Date.now() }; pamiec.setItem(KLUCZ_PAMIECI, JSON.stringify(zapis)); diag.zapisy++; return true; }
  catch { diag.bledyZapisu++; return false; } // brak miejsca / scena w trakcie budowy — zostaje zapis silnika (początek minuty)
}

/** Po wznowieniu zapisanego meczu: przygotuj migawkę sceny do odtworzenia — tylko gdy to ten sam mecz i ta sama minuta co zapis silnika. */
export function przygotujWznowienie(klucz: string, min: number): boolean {
  if (!pamiec) return false;
  try {
    const raw = pamiec.getItem(KLUCZ_PAMIECI); if (!raw) return false;
    const z = JSON.parse(raw) as Zapis;
    if (z.klucz !== klucz || z.min !== min) return false; // inny mecz albo zapis silnika z innej minuty — bez mieszania stanów
    oczekujacy = z;
    const zr = zrodla.get(klucz); if (zr) { zarejestrujScene(klucz, zr); }
    return true;
  } catch { return false; }
}

/** Koniec meczu / rezygnacja: migawka sceny nie jest już potrzebna. */
export function usunZapisSceny() { try { pamiec?.removeItem(KLUCZ_PAMIECI); } catch { /* */ } oczekujacy = null; }

/** Zapis bez odroczenia, gdy karta znika (iOS potrafi ją ubić w tle); zwraca odpięcie słuchaczy. */
export function przySchowaniuKarty(zapisz: () => void): () => void {
  if (typeof window === "undefined" || typeof document === "undefined") return () => undefined;
  const ukryta = () => { if (document.visibilityState === "hidden") zapisz(); };
  window.addEventListener("pagehide", zapisz); document.addEventListener("visibilitychange", ukryta);
  return () => { window.removeEventListener("pagehide", zapisz); document.removeEventListener("visibilitychange", ukryta); };
}

const diag = { zapisy: 0, przywrocono: 0, bledyZapisu: 0, bledyPrzywrocenia: 0 };
if (typeof window !== "undefined") (window as unknown as { __dzZapisSceny: typeof diag }).__dzZapisSceny = diag;
export const stanZapisuSceny = () => ({ ...diag, podpiete: zrodla.size, czeka: !!oczekujacy });
