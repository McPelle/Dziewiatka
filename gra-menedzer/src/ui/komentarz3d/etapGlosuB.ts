// K12 (etap B głosu): pobrane „Głosy gry” (src/ui/glosy — polskie modele Piper, licencje w glosy/licencje.ts, int8 + gzip,
// offline w Cache Storage) mówią komentarz. Tu tylko decyzja, ILE komentarza czytać głosem neuronowym na danym urządzeniu:
// słaby telefon syntezuje wolno, a komentarz nie może się wlec za meczem. Pomiar: czas do pierwszej frazy (silnik.pomiary).
export type TrybGlosuB = "pelny" | "oszczedny" | "systemowy";
export const PROG_OSZCZEDNY_MS = 1800; // mediana > 1,8 s: głosem neuronowym tylko ważne kwestie, reszta głosem systemowym
export const PROG_SYSTEMOWY_MS = 4000; // mediana > 4 s: komentarz głosem systemowym (neuronowe dalej dla rozmów poza meczem)

/** Tryb z pomiarów (ostatnie czasy pierwszej frazy, ms) i z możliwości urządzenia (rdzenie, pamięć GB). */
export function trybGlosuB(msPierwszej: readonly number[], urz: { rdzenie?: number; pamiecGB?: number } = {}): TrybGlosuB {
  const slabe = (urz.rdzenie !== undefined && urz.rdzenie <= 2) || (urz.pamiecGB !== undefined && urz.pamiecGB <= 2);
  const ost = msPierwszej.slice(-9);
  if (ost.length < 3) return slabe ? "oszczedny" : "pelny";
  const s = [...ost].sort((a, b) => a - b), med = s[Math.floor(s.length / 2)];
  return med > PROG_SYSTEMOWY_MS ? "systemowy" : med > PROG_OSZCZEDNY_MS || slabe ? "oszczedny" : "pelny";
}
/** Czy ta kwestia idzie głosem neuronowym w danym trybie (oszczędny: gol, karny, kartki, zapowiedź, koniec — prio ≥ 6). */
export const neuronowoWTrybie = (tryb: TrybGlosuB, prio: number) => tryb === "pelny" || (tryb === "oszczedny" && prio >= 6);
/** Możliwości urządzenia z przeglądarki (bez odcisku palca — tylko do wyboru trybu, nigdzie nie wysyłane). */
export function urzadzenie(): { rdzenie?: number; pamiecGB?: number } {
  if (typeof navigator === "undefined") return {};
  const n = navigator as Navigator & { deviceMemory?: number };
  return { rdzenie: n.hardwareConcurrency || undefined, pamiecGB: n.deviceMemory };
}
