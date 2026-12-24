// Powtórki w meczu 3D (sesja 4, D11): bufor ostatnich ~10 s (stały krok 1/60 s — każda klatka symulacji). Położenia zapisane
// w układzie wyświetlania (po odbiciu drugiej połowy), więc odtwarzanie nie zależy od strony. Siatki bramek w powtórce liczy
// tkanina z odtwarzanej piłki (pozycja rdzenia) — worek po golu widać także w zwolnionym tempie. Ujęcia kamer: powtorkaKamery.ts.
//
// Piłka w obrazie = piłka na żywo: obok pozycji rdzenia bufor trzyma przesunięcie w obrazie (osłona przy prowadzeniu —
// kontaktPrzyPilce.oslonaPilki, wygładzone w scenie), dopisywane po klatce rysowania do klatek symulacji tej klatki. Odtworzenie
// rysuje piłkę w rdzeń + przesunięcie — dokładnie tam, gdzie była na ekranie w grze (pomiar: scripts/mecz3d/zrzuty.mjs --powtorka-ujecia).
//
// Pamięć (stała, bez śmieci na stercie): pierścień Float32 na ciała (MAKS_CIAL × 5 liczb na klatkę) + Float64 na piłkę
// (x, y, z, przesunięcie x/z, czas rdzenia). 600 klatek × (32 × 5 × 4 B + 6 × 8 B) ≈ 413 KB — także na profilu „slaby”
// (wcześniej: nowa Map + 25 tablic na każdą klatkę 1/60 s ≈ 2 MB żywych obiektów i ~1500 alokacji na sekundę gry).

/** ciała w buforze (11 + 11 + rezerwa na zmiany w trakcie 10 s) */
export const MAKS_CIAL = 32;
const NA_CIALO = 5, NA_PILKE = 6;

/** Klatka do odczytu (wielokrotnego użytku — odczyt nadpisuje ten sam obiekt). */
export interface KlatkaPowtorki {
  /** piłka: pozycja rdzenia (układ wyświetlania) */ pilka: [number, number, number];
  /** przesunięcie piłki w obrazie (x, z; układ wyświetlania) — dodać do `pilka`, by dostać piłkę z ekranu gry */ osl: [number, number];
  /** czas rdzenia [s] */ t: number;
  /** ciało: x, y, z, obrót y, prędkość — `undefined`, gdy nie było go na boisku */ cialo(id: string): readonly [number, number, number, number, number] | undefined;
}

export class BuforPowtorki {
  private readonly ciala: Float32Array; private readonly pilki: Float64Array; private readonly obecne: Uint8Array;
  private readonly sloty = new Map<string, number>(); private nr = 0; // liczba zapisanych klatek od początku meczu
  constructor(readonly maks = 600) {
    this.ciala = new Float32Array(maks * MAKS_CIAL * NA_CIALO); this.pilki = new Float64Array(maks * NA_PILKE); this.obecne = new Uint8Array(maks * MAKS_CIAL);
  }
  /** bajty pierścienia (raport pamięci) */ get bajty() { return this.ciala.byteLength + this.pilki.byteLength + this.obecne.byteLength; }
  /** numer następnej klatki (rośnie przez cały mecz) */ get licznik() { return this.nr; }
  get dlugosc() { return Math.min(this.nr, this.maks); }
  /** najstarszy numer klatki w buforze */ get pierwszy() { return this.nr - this.dlugosc; }
  private slot(id: string): number {
    let s = this.sloty.get(id); if (s !== undefined) return s;
    s = this.sloty.size; if (s >= MAKS_CIAL) { // pełno: zwolnij slot ciała nieobecnego w całym buforze (zmiany zawodników)
      for (const [k, v] of this.sloty) { let byl = false; for (let i = 0; i < this.maks && !byl; i++) byl = this.obecne[i * MAKS_CIAL + v] === 1; if (!byl) { this.sloty.delete(k); s = v; break; } }
      if (s >= MAKS_CIAL) return -1;
    }
    this.sloty.set(id, s); return s;
  }
  /** początek klatki: piłka (rdzeń, układ wyświetlania) i czas; ciała dopisuje `cialo` — bez alokacji */
  zacznij(px: number, py: number, pz: number, t: number) {
    const k = this.nr % this.maks; this.obecne.fill(0, k * MAKS_CIAL, (k + 1) * MAKS_CIAL);
    const b = k * NA_PILKE; this.pilki[b] = px; this.pilki[b + 1] = py; this.pilki[b + 2] = pz; this.pilki[b + 3] = 0; this.pilki[b + 4] = 0; this.pilki[b + 5] = t;
    this.nr++;
  }
  /** ciało w bieżącej (ostatnio zaczętej) klatce */
  cialo(id: string, x: number, y: number, z: number, oy: number, v: number) {
    const s = this.slot(id); if (s < 0) return; const k = (this.nr - 1) % this.maks, b = (k * MAKS_CIAL + s) * NA_CIALO;
    this.ciala[b] = x; this.ciala[b + 1] = y; this.ciala[b + 2] = z; this.ciala[b + 3] = oy; this.ciala[b + 4] = v; this.obecne[k * MAKS_CIAL + s] = 1;
  }
  /** przesunięcie piłki w obrazie dla klatek o numerach [od, licznik) — te, które scena narysowała w tej klatce rysowania */
  przesuniecie(od: number, ox: number, oz: number) {
    for (let n = Math.max(od, this.pierwszy); n < this.nr; n++) { const b = (n % this.maks) * NA_PILKE; this.pilki[b + 3] = ox; this.pilki[b + 4] = oz; }
  }
  /** odczyt klatki o numerze `n` (z zakresu [pierwszy, licznik)) do wspólnego obiektu `out` */
  odczyt(n: number, out: KlatkaPowtorki = nowaKlatka(this)): KlatkaPowtorki {
    const k = ((n % this.maks) + this.maks) % this.maks, b = k * NA_PILKE, p = this.pilki;
    out.pilka[0] = p[b]; out.pilka[1] = p[b + 1]; out.pilka[2] = p[b + 2]; out.osl[0] = p[b + 3]; out.osl[1] = p[b + 4]; out.t = p[b + 5];
    (out as KlatkaWew).k = k; return out;
  }
  /** czas rdzenia klatki `n` */ czas(n: number) { return this.pilki[(n % this.maks) * NA_PILKE + 5]; }
  /** numer klatki najbliższej czasowi rdzenia `t` (w buforze), albo -1 */
  numerCzasu(t: number): number { let naj = -1, nd = 1 / 30; for (let n = this.pierwszy; n < this.nr; n++) { const d = Math.abs(this.czas(n) - t); if (d <= nd) { nd = d; naj = n; } } return naj; }
  /** @internal */ _cialo(k: number, id: string, wy: [number, number, number, number, number]) {
    const s = this.sloty.get(id); if (s === undefined || !this.obecne[k * MAKS_CIAL + s]) return undefined; const b = (k * MAKS_CIAL + s) * NA_CIALO, c = this.ciala;
    wy[0] = c[b]; wy[1] = c[b + 1]; wy[2] = c[b + 2]; wy[3] = c[b + 3]; wy[4] = c[b + 4]; return wy;
  }
}
interface KlatkaWew extends KlatkaPowtorki { k: number }
/** obiekt klatki do wielokrotnego odczytu (jeden na odtwarzanie) */
export function nowaKlatka(b: BuforPowtorki): KlatkaPowtorki {
  const wy: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  const o: KlatkaWew = { pilka: [0, 0, 0], osl: [0, 0], t: 0, k: 0, cialo: (id) => b._cialo(o.k, id, wy) };
  return o;
}

export type UjeciePowtorki = "zaBramka" | "zBoku";
/** odtwarzana powtórka: klatki [od, od + n) bufora */
export interface Powtorka { od: number; n: number; t: number; tempo: number; xBramki: number; koniec: boolean }

/** Ujęcie kamery powtórki w chwili `u` (0..1): pierwsza połowa zza bramki, druga z boku z bliska — za piłką. */
export function kameraPowtorki(p: Powtorka, pilka: readonly [number, number, number], u: number, bok: number): { poz: [number, number, number]; cel: [number, number, number]; fov: number; rodzaj: UjeciePowtorki } {
  const sx = Math.sign(p.xBramki) || 1, k = Math.max(0.5, Math.min(1, Math.abs(p.xBramki) / 52.5)); // małe boisko (hala, plaża): bliżej, ten sam kadr
  if (u < 0.5) return { rodzaj: "zaBramka", poz: [p.xBramki + sx * 9 * k, 3.2, pilka[2] * 0.25], cel: [pilka[0] - sx * 4 * k, 1.0, pilka[2] * 0.6], fov: 38 };
  return { rodzaj: "zBoku", poz: [pilka[0] - sx * 6 * k, 2.6, pilka[2] + bok * 13 * k], cel: [pilka[0] + sx * 2, 1.0, pilka[2]], fov: 34 };
}
