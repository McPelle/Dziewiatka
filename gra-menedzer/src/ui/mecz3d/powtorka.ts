// Powtórki w meczu 3D (sesja 4, D11): bufor ostatnich ~10 s (stały krok 1/60 s — każda klatka symulacji), po golu odtworzenie
// w zwolnionym tempie z dwóch ujęć (zza bramki, z boku z bliska — Gra B N1 @1:06). Położenia zapisane w układzie wyświetlania
// (po odbiciu drugiej połowy), więc odtwarzanie nie zależy od strony. Siatki bramek w powtórce liczy tkanina z odtwarzanej
// piłki — worek po golu widać także w zwolnionym tempie. Pominięcie: dotknięcie ekranu.
export interface KlatkaPowtorki { pilka: [number, number, number]; ciala: Map<string, [number, number, number, number, number]> /* x, y, z, obrót y, prędkość */ }

export class BuforPowtorki {
  private klatki: KlatkaPowtorki[] = [];
  constructor(readonly maks = 600) {}
  zapisz(k: KlatkaPowtorki) { this.klatki.push(k); if (this.klatki.length > this.maks) this.klatki.shift(); }
  get dlugosc() { return this.klatki.length; }
  /** ostatnie `n` klatek (kopia tablicy, klatki niezmienne) */
  ostatnie(n: number): KlatkaPowtorki[] { return this.klatki.slice(Math.max(0, this.klatki.length - n)); }
}

export type UjeciePowtorki = "zaBramka" | "zBoku";
export interface Powtorka { klatki: KlatkaPowtorki[]; t: number; tempo: number; xBramki: number; koniec: boolean }

/** Ujęcie kamery powtórki w chwili `u` (0..1): pierwsza połowa zza bramki, druga z boku z bliska — za piłką. */
export function kameraPowtorki(p: Powtorka, pilka: [number, number, number], u: number, bok: number): { poz: [number, number, number]; cel: [number, number, number]; fov: number; rodzaj: UjeciePowtorki } {
  const sx = Math.sign(p.xBramki) || 1, k = Math.max(0.5, Math.min(1, Math.abs(p.xBramki) / 52.5)); // małe boisko (hala, plaża): bliżej, ten sam kadr
  if (u < 0.5) return { rodzaj: "zaBramka", poz: [p.xBramki + sx * 9 * k, 3.2, pilka[2] * 0.25], cel: [pilka[0] - sx * 4 * k, 1.0, pilka[2] * 0.6], fov: 38 };
  return { rodzaj: "zBoku", poz: [pilka[0] - sx * 6 * k, 2.6, pilka[2] + bok * 13 * k], cel: [pilka[0] + sx * 2, 1.0, pilka[2]], fov: 34 };
}
