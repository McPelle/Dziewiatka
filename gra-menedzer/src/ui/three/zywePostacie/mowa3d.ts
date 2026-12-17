// MOWA 3D — ruch ust zsynchronizowany z tekstem wypowiedzi (polska fonetyka uproszczona do wizemów).
// Tekst → oś czasu głosek (samogłoski otwierają szczękę: a najszerzej, e/i rozciągają kąciki, o/u/ó zaokrąglają usta;
// m/b/p zamykają wargi, f/w przykładają wargę do zębów; przecinek i kropka to pauzy z oddechem) → wagi morfów mimiki
// modelu (e_szczeka, e_rozciag, e_zacisk, e_usmL/P — twarzModelu.ustawMowe). Współartykulacja: płynne przejścia między
// głoskami, bez „kłapania”. Tempo z głosu (sygnalMowy: tempo, granice słów — korekta rozjazdu z prawdziwym głosem).
// Czysty moduł (bez THREE) — tester: npx tsx scripts/zywe-postacie/tester.ts.

export interface Wizem { /** otwarcie szczęki 0..1 */ szczeka: number; /** rozciągnięcie kącików (i, e, s) */ rozciag: number; /** zaokrąglenie / zaciśnięcie warg (o, u, m, b, p) */ zacisk: number }
export interface Glosek extends Wizem { /** start [s] */ t: number; /** czas trwania [s] */ d: number; /** pauza (spacja, interpunkcja) */ pauza?: boolean; /** indeks znaku w tekście */ i: number }
export interface OsCzasu { glos: Glosek[]; dlugosc: number; tekst: string }

const W = (szczeka: number, rozciag: number, zacisk: number): Wizem => ({ szczeka, rozciag, zacisk });
const CISZA = W(0, 0, 0);
// samogłoski i grupy spółgłosek (polski: dwuznaki cz, sz, rz, ch, dz, dż, dź traktowane jako jedna głoska)
const SAMOGL: Record<string, Wizem> = {
  a: W(0.78, 0.18, 0), e: W(0.5, 0.48, 0), ę: W(0.45, 0.35, 0.1), i: W(0.22, 0.72, 0), y: W(0.3, 0.55, 0),
  o: W(0.5, 0, 0.55), ó: W(0.3, 0, 0.75), u: W(0.28, 0, 0.8), ą: W(0.45, 0, 0.5),
};
const SPOLGL: [RegExp, Wizem][] = [
  [/^(m|b|p)/, W(0, 0, 0.85)], // wargi zwarte
  [/^(f|w)/, W(0.08, 0.15, 0.45)], // warga dolna do zębów
  [/^(sz|cz|rz|ż|dż)/, W(0.18, 0, 0.55)], // szumiące — wargi wysunięte
  [/^(ś|ć|ź|dź|s|c|z|dz)/, W(0.12, 0.5, 0.1)], // syczące — zęby blisko, kąciki rozciągnięte
  [/^(l|n|t|d|r)/, W(0.25, 0.2, 0)], // język przy dziąsłach, szczęka lekko otwarta
  [/^(k|g|ch|h|j|ł|ń)/, W(0.3, 0.1, 0.15)],
];
const DWUZNAKI = ["dż", "dź", "dz", "sz", "cz", "rz", "ch"];

/** Oś czasu głosek wypowiedzi. `tempo` — mnożnik (1 ≈ 13 znaków/s, jak spokojna mowa na konferencji). */
export function osCzasu(tekst: string, tempo = 1): OsCzasu {
  const s = tekst.toLowerCase();
  const glos: Glosek[] = [];
  const zn = 1 / (13 * Math.max(0.4, Math.min(2.2, tempo))); // czas znaku [s]
  let t = 0, i = 0;
  const dodaj = (w: Wizem, d: number, idx: number, pauza = false) => { glos.push({ ...w, t, d, i: idx, pauza }); t += d; };
  while (i < s.length) {
    const c = s[i];
    if (/[.!?…]/.test(c)) { dodaj(CISZA, 0.34 / Math.max(0.6, tempo), i, true); i++; continue; }
    if (/[,;:—–-]/.test(c)) { dodaj(CISZA, 0.17 / Math.max(0.6, tempo), i, true); i++; continue; }
    if (/\s/.test(c)) { dodaj(W(0.05, 0, 0), zn * 0.6, i, true); i++; continue; }
    if (SAMOGL[c]) { dodaj(SAMOGL[c], zn * 1.35, i); i++; continue; }
    const dw = DWUZNAKI.find((d) => s.startsWith(d, i)); const g = dw ?? c;
    const w = SPOLGL.find(([r]) => r.test(g))?.[1];
    if (w) { dodaj(w, zn * (dw ? 1.1 : 0.85), i); i += g.length; continue; }
    if (/[0-9]/.test(c)) { dodaj(W(0.4, 0.3, 0.1), zn * 2.2, i); i++; continue; } // cyfra czytana jak słowo
    i++; // inne znaki (cudzysłowy, emoji) — bez czasu
  }
  return { glos, dlugosc: t, tekst };
}

const gladko = (x: number) => x * x * (3 - 2 * x);
/** Wizem w chwili `t` [s] z płynnym przejściem (współartykulacja: ~40% głoski na przejście do następnej). */
export function probka(os: OsCzasu, t: number): Wizem & { aktywna: boolean; glosnosc: number } {
  const g = os.glos; if (!g.length || t < 0 || t >= os.dlugosc) return { ...CISZA, aktywna: false, glosnosc: 0 };
  // wyszukiwanie binarne głoski
  let lo = 0, hi = g.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (g[m].t <= t) lo = m; else hi = m - 1; }
  const a = g[lo], b = g[lo + 1] ?? { ...CISZA };
  const u = (t - a.t) / Math.max(1e-3, a.d), k = u < 0.6 ? 0 : gladko((u - 0.6) / 0.4);
  const szczeka = a.szczeka + (b.szczeka - a.szczeka) * k, rozciag = a.rozciag + (b.rozciag - a.rozciag) * k, zacisk = a.zacisk + (b.zacisk - a.zacisk) * k;
  return { szczeka, rozciag, zacisk, aktywna: true, glosnosc: a.pauza ? 0 : Math.min(1, szczeka * 1.4 + 0.2) };
}

/** Czas w osi odpowiadający znakowi tekstu (korekta z granic słów prawdziwego głosu). */
export function czasZnaku(os: OsCzasu, znak: number): number {
  for (const g of os.glos) if (g.i >= znak) return g.t;
  return os.dlugosc;
}

/** Wagi morfów mimiki modelu (twarzModelu.ustawMowe) z wizemu; `sila` — temperament mówcy (0,7 spokojny … 1,2 ekspresyjny). */
export function morfyMowy(w: Wizem, sila = 1): Record<string, number> {
  const k = Math.max(0.5, Math.min(1.3, sila));
  return { e_szczeka: Math.min(1, w.szczeka * 0.62 * k), e_rozciag: Math.min(1, w.rozciag * 0.55 * k), e_zacisk: Math.min(1, w.zacisk * 0.6) };
}

/** Stan mówiącej postaci: start/koniec z sygnału mowy, korekta tempa z granic słów, wagi ust na klatkę. */
export class Mowca {
  private os: OsCzasu | null = null; private t0 = 0; private skala = 1; private koniecT = 0;
  /** czy postać mówi w tej chwili */ mowi = false;
  /** „głośność” sylaby 0..1 — rytm gestów i kiwania głową */ glosnosc = 0;
  /** P9: licznik granic fraz (przecinek, kropka) — scena mruga i bierze oddech na granicy, jak żywy mówca */ frazy = 0;
  private wPauzie = false;
  start(tekst: string, tempo: number, teraz: number) { this.os = osCzasu(tekst, tempo); this.t0 = teraz; this.skala = 1; this.koniecT = 0; this.mowi = true; }
  /** granica słowa z prawdziwego głosu: przesuwa oś tak, by znak `znak` przypadał na `teraz` (bez skoków > 0,4 s) */
  slowo(znak: number, teraz: number) {
    if (!this.os) return; const oczek = czasZnaku(this.os, znak), jest = (teraz - this.t0) / 1000 * this.skala;
    const roz = oczek - jest; if (Math.abs(roz) < 0.4) this.t0 -= roz * 1000 * 0.5;
  }
  koniec(teraz: number) { this.koniecT = teraz; }
  /** wagi ust na chwilę `teraz` (performance.now) */
  klatka(teraz: number): Wizem {
    if (!this.os) { this.mowi = false; this.glosnosc = 0; return CISZA; }
    const t = (teraz - this.t0) / 1000 * this.skala;
    if ((this.koniecT && teraz > this.koniecT + 120) || t > this.os.dlugosc + 0.2) { this.os = null; this.mowi = false; this.glosnosc = 0; return CISZA; }
    const p = probka(this.os, t); this.mowi = p.aktywna; this.glosnosc = p.glosnosc;
    const pauzaFrazy = p.aktywna && p.glosnosc === 0 && p.szczeka === 0 && p.rozciag === 0 && p.zacisk === 0; // przecinek/kropka (CISZA)
    if (pauzaFrazy && !this.wPauzie) this.frazy++; this.wPauzie = pauzaFrazy;
    return p;
  }
  przerwij() { this.os = null; this.mowi = false; this.glosnosc = 0; }
}
