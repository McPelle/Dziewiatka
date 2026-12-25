// B5 (2.1.22, sesja 2): zadanie do wykonania przed pierwszym dniem gry (przygotowanie nowej kariery odroczone za pierwszy
// obraz — ui/zapis.ts przygotujNowaGrePozniej). Moduł bez importów; dalejDzien i dalejDzienZawodnika wołają przedDniem().
let zadanie: (() => void) | null = null;
export function ustawPrzedDniem(f: (() => void) | null): void { zadanie = f; }
export function przedDniem(): void { const f = zadanie; if (!f) return; zadanie = null; try { f(); } catch { /* zadanie nie zatrzymuje dnia */ } }

// 2.1.25: strażnik dnia liczonego etapami (ui/dzienEtapami.ts) — dalejDzien / dalejDzienEtapami wołają go na starcie:
// jeśli poprzedni dzień jeszcze trwa (zawieszony między etapami), najpierw kończy się do końca — dni nigdy się nie przeplatają.
let straz: (() => void) | null = null;
export function ustawStrazDnia(f: (() => void) | null): void { straz = f; }
export function strazDnia(): void { if (straz) straz(); }
