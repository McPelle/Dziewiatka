// Reszta ludzi przy boisku (stewardzi, ławki, media, widzowie z bliska, pirotechnicy) powstaje po pierwszej klatce, a nie przed nią: „Graj” jest czynne,
// gdy stoi stadion i obie drużyny. Dopóki na ekranie są składy — osoba za osobą, z przerwą na dotyk po każdej. Gdy obraz już się rusza — po jednej osobie,
// z odstępem co najmniej 12 razy dłuższym niż jej budowa (ubywa najwyżej ok. 8% czasu klatki). Narzędzia na stałym kroku czasu dostają od razu komplet.
let skladyStoja: () => boolean = () => false;
/** Ekran składów zgłasza, czy zasłania scenę (EkranSkladow.tsx). */
export const zaslonaSkladow = (f: () => boolean) => { skladyStoja = f; };

/** Po ludziach: pierwsze rysowanie zawodników z bliska (rozgrzewka.ts). Nowa scena zaczyna od pustej listy. */
export const poLudziach: (() => void)[] = [];

export interface Dobudowa { /** z pętli sceny, co klatkę */ klatka(): void; zostalo(): number; /** wszystko naraz */ dokoncz(): void; stop(): void }
const ODSTEP = 12, NAJMNIEJ_MS = 250;
/** `krok` — następna osoba (false: nie ma już nikogo). */
export function dobudowa(krok: () => boolean, zostalo: () => number): Dobudowa {
  let stoi = false, koniec = false, klatka = -1e9, ost = -1e9, koszt = 20, najdluzszy = 0, osob = 0; const teraz = () => performance.now(), t0 = teraz();
  const W = typeof window !== "undefined" ? (window as unknown as { __czasNaKlatke?: unknown; __dobudowa?: unknown }) : null;
  const jeden = () => { const t = teraz(); if (!krok() && !(poLudziach.length && (poLudziach.shift()!(), true))) { koniec = true; if (W) W.__dobudowa = { osob, najdluzszyMs: Math.round(najdluzszy), poMs: Math.round(teraz() - t0) }; return; } osob++; ost = teraz(); koszt = Math.max(ost - t, koszt * 0.7); najdluzszy = Math.max(najdluzszy, ost - t); };
  const petla = () => { if (koniec) return; const widac = teraz() - klatka < 400 && !skladyStoja(); if (!widac || teraz() - ost >= Math.max(NAJMNIEJ_MS, ODSTEP * koszt)) jeden(); if (!koniec) setTimeout(petla, widac ? 50 : 0); };
  return {
    klatka() { klatka = teraz(); if (koniec || stoi) return; stoi = true; if (W && W.__czasNaKlatke !== undefined && W.__dobudowa !== "tlo") { while (!koniec) jeden(); return; } setTimeout(petla, 60); },
    zostalo: () => (koniec ? 0 : zostalo()), dokoncz() { while (!koniec) jeden(); }, stop() { koniec = true; },
  };
}
