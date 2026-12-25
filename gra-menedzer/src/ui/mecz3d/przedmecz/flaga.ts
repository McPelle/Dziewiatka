// 2.1.25 (przedmecz: cisza nakładek): JEDNA flaga „trwa przedmecz” nowej sceny meczu (mecz3d/przedmecz) — w stylu
// transmisja/most3d.mostOprawyAktywny(). Nakładki oprawy TV (belka rozgrywek, WarstwaOprawyTV, plansze, napisy komentarza)
// sprawdzają ją i milczą, póki trwa sekwencja przedmeczowa (tunel → wyjście → szpaler → losowanie). Osobny, lekki plik bez
// three.js: nakładki importują go statycznie, a cały przedmecz (index.ts) ładuje się leniwie z MeczGrany3D. Eksport
// `trwaPrzedmecz` jest też w przedmecz/index.ts.
import { useSyncExternalStore } from "react";

let trwa = 0;
const sluchacze = new Set<() => void>();
const powiadom = () => { for (const f of sluchacze) try { f(); } catch { /* nakładka nie zatrzymuje sceny */ } };

/** Czy trwa sekwencja przedmeczowa nowej sceny 3D — wtedy nakładki oprawy TV i komentarza milczą. */
export const trwaPrzedmecz = (): boolean => trwa > 0;

/** Początek sekwencji; zwraca zakończenie (idempotentne). */
export function zacznijPrzedmecz(): () => void {
  trwa++; powiadom(); let ok = false;
  return () => { if (ok) return; ok = true; trwa = Math.max(0, trwa - 1); powiadom(); };
}

export function subskrybujPrzedmecz(f: () => void): () => void { sluchacze.add(f); return () => { sluchacze.delete(f); }; }

/** Hak Reacta: nakładka przerysowuje się przy zmianie flagi. */
export const useTrwaPrzedmecz = (): boolean => useSyncExternalStore(subskrybujPrzedmecz, trwaPrzedmecz, trwaPrzedmecz);

/** 2.1.25: czy powitanie spikera mówi przedmecz nowej sceny (11 × 11, początek meczu, przedmecz nie wyłączony dz_przedmecz = 0) —
 *  spiker zawodów nad sceną (ui/spiker/spikerZawodow: bezPowitania) wtedy milczy przy powitaniu, bez dwóch powitań. `trwa` — flaga
 *  sekwencji (scena zbudowana pod ekranem przedmeczowym); sam początek meczu wystarcza, gdy scena jeszcze się buduje. */
export function przedmeczNadaPowitanie(m: { min: number; polowa: number; koniec?: boolean }, trwa = trwaPrzedmecz()): boolean {
  if (trwa) return true;
  let lk: string | null = null; try { lk = typeof localStorage !== "undefined" ? localStorage.getItem("dz_przedmecz") : null; } catch { lk = null; }
  return lk !== "0" && m.min === 0 && m.polowa === 1 && !m.koniec;
}
/** 2.1.25: wyjście drużyn czeka na dłuższy korytarz (kamera ujęcia „tunel” startowała za jego końcem) — mecz zaczyna się od razu, jak w 2.1.24.
 *  Narzędzia i testy włączają je kluczem dz_przedmecz="1"; w 2.1.26 wraca na stałe (true). */
const WYJSCIE_GOTOWE = true; // 2.1.26 (S3): tunel na całą drogę kamery (plan.brylaTunelu) — wyjście z powrotem w grze
export const wyjscieWGrze = (): boolean => { if (WYJSCIE_GOTOWE) return true; try { return typeof localStorage !== "undefined" && localStorage.getItem("dz_przedmecz") === "1"; } catch { return false; } };
