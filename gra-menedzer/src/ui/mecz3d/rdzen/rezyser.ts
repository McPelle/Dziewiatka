// Reżyser realizacji TV nowego meczu 3D (czysty TS: scena + testy). Wybiera ujęcie i prowadzi kamerę płynnie:
//  • „tv”       — kamera główna wysoko z boku boiska (jak transmisja: widać ~1/3 boiska), podąża za piłką z wyprzedzeniem
//                 (prędkość piłki), strefą martwą i tłumieniem krytycznym (bez drgań i przestrzeleń),
//  • „bramka”   — przy akcji pod polem karnym: ujęcie zza bramki z bramką na dole kadru (filmy 2, 4),
//  • „zblizenie”— po zdarzeniu (gol, strzał, kartka, kontuzja): kamera „z ręki” blisko zawodnika,
//  • „staly”    — stałe fragmenty: rzut wolny nisko za wykonawcą, rożny wysoko od narożnika, karny za strzelcem.
// Przejścia między ujęciami: mieszanie pozycji i celu z tłumieniem krytycznym (ω), a przy dużej zmianie — cięcie.
import { BOISKO } from "./stale";
import type { V3 } from "./pilka";

export type RodzajUjecia = "tv" | "bramka" | "zblizenie" | "wolny" | "rozny" | "karny";
export interface Ujecie { rodzaj: RodzajUjecia; poz: V3; cel: V3; fov: number }
export interface StanSceny {
  pilka: V3; vPilki: V3;
  /** kierunek ataku drużyny przy piłce (+1 ku +x, −1 ku −x) albo 0 */ atak: 1 | -1 | 0;
  /** pozycja zawodnika do zbliżenia (strzelec, ukarany) */ bohater?: [number, number];
  /** wymuszone ujęcie (stały fragment, zbliżenie po zdarzeniu) i czas jego trwania */ wymus?: { rodzaj: RodzajUjecia; s: number; skad?: [number, number] };
}

const HX = BOISKO.dl / 2, HZ = BOISKO.sz / 2;
const kl = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);

/** Sprężyna krytycznie tłumiona (jeden wymiar) — dokładne rozwiązanie dla stałego dt (bez przestrzeleń). */
export function sprezyna(x: number, v: number, cel: number, omega: number, dt: number): [number, number] {
  const e = 1 / (1 + omega * dt + 0.48 * omega * omega * dt * dt + 0.235 * omega * omega * omega * dt * dt * dt); // przybliżenie exp(−ωdt) (bez funkcji przestępnych)
  const zm = x - cel, tmp = (v + omega * zm) * dt;
  return [cel + (zm + tmp) * e, (v - omega * tmp) * e];
}

export class Rezyser {
  /** aktualne ujęcie (to, co widzi gracz) */ teraz: Ujecie = { rodzaj: "tv", poz: [0, 24, -HZ - 30], cel: [0, 0, 0], fov: 30 };
  private v = { poz: [0, 0, 0] as V3, cel: [0, 0, 0] as V3, fov: 0 };
  private fx = 0; private wymusT = 0; private wymusR: RodzajUjecia | null = null; private ostR: RodzajUjecia = "tv"; private bramkaT = 0;
  /** kamera główna stoi po stronie trybuny głównej (−z); `bok` = +1 odwraca (np. stadion z kamerą po drugiej stronie) */
  constructor(readonly bok: 1 | -1 = -1) { this.teraz = { rodzaj: "tv", poz: [0, 22, bok * (HZ + 36)], cel: [0, 0, 0], fov: 28 }; }

  /** Ujęcie docelowe dla stanu sceny (bez wygładzania). */
  docelowe(s: StanSceny): Ujecie {
    const [bx, , bz] = s.pilka;
    if (this.wymusR) return this.wymuszone(this.wymusR, s);
    // akcja pod polem karnym: piłka ≤ 24 m od linii bramkowej, w szerokości pola karnego + 6 m, w kierunku ataku
    const sx = s.atak || (bx >= 0 ? 1 : -1);
    const podBramka = Math.abs(bx) > HX - 24 && Math.sign(bx) === sx && Math.abs(bz) < 26;
    if (podBramka || this.bramkaT > 0) {
      const xg = sx * HX;
      // kamera za bramką, nad siatką: bramka na dole kadru, cel podąża za piłką (między 6 a 30 m przed bramką)
      const cx = sx > 0 ? kl(bx, xg - 30, xg - 6) : kl(bx, xg + 6, xg + 30);
      return { rodzaj: "bramka", poz: [xg + sx * 13, 8.5, kl(bz * 0.3, -7, 7)], cel: [cx, 0.3, bz * 0.7], fov: 52 };
    }
    // TV: wyprzedzenie = prędkość piłki × 0,7 s, strefa martwa 3 m
    const lead = kl(s.vPilki[0] * 0.7, -9, 9);
    const tx = bx + lead;
    if (Math.abs(tx - this.fx) > 3) this.fx += (tx - this.fx) - Math.sign(tx - this.fx) * 3;
    const cx = kl(this.fx, -HX + 14, HX - 14);
    // kamera główna jak w transmisji: ~22 m nad murawą, ~36 m za linią boczną (kąt ~22°), widać ok. 1/3 boiska
    return { rodzaj: "tv", poz: [cx * 0.82, 22, this.bok * (HZ + 36)], cel: [cx, 0, kl(bz * 0.5, -12, 12)], fov: 28 };
  }

  private wymuszone(r: RodzajUjecia, s: StanSceny): Ujecie {
    const [bx, , bz] = s.pilka, sx = s.atak || (bx >= 0 ? 1 : -1);
    if (r === "zblizenie") {
      const [hx, hz] = s.bohater ?? [bx, bz];
      return { rodzaj: r, poz: [hx - sx * 3.2, 1.8, hz + this.bok * 4.2], cel: [hx, 1.3, hz], fov: 34 };
    }
    if (r === "wolny") { // nisko za wykonawcą, bramka w środku kadru
      const xg = sx * HX, dx = xg - bx, dz = -bz, d = Math.hypot(dx, dz) || 1;
      return { rodzaj: r, poz: [bx - (dx / d) * 6.5, 2.4, bz - (dz / d) * 6.5], cel: [xg, 1.2, 0], fov: 40 };
    }
    if (r === "rozny") return { rodzaj: r, poz: [sx * (HX + 4), 15, Math.sign(bz || 1) * (HZ + 6)], cel: [sx * (HX - 10), 0, 0], fov: 46 };
    if (r === "karny") return { rodzaj: r, poz: [sx * (HX - 11 - 3.5), 1.35, 0], cel: [sx * HX, 1.1, 0], fov: 38 };
    return this.docelowe({ ...s, wymus: undefined });
  }

  /** Wymusza ujęcie na `s` sekund (stały fragment, zbliżenie po zdarzeniu). */
  wymus(r: RodzajUjecia, s: number) { this.wymusR = r; this.wymusT = s; }
  /** Ujęcie zza bramki trzyma się jeszcze chwilę po wyjściu piłki ze strefy (bez „ping-ponga” między ujęciami). */
  krok(s: StanSceny, dt: number): Ujecie {
    if (this.wymusT > 0) { this.wymusT -= dt; if (this.wymusT <= 0) this.wymusR = null; }
    const d = this.docelowe(s);
    if (d.rodzaj === "bramka" && this.ostR !== "bramka") this.bramkaT = 1.5; else if (this.bramkaT > 0) this.bramkaT -= dt;
    const ciecie = d.rodzaj !== this.ostR && (d.rodzaj === "zblizenie" || this.ostR === "zblizenie" || d.rodzaj === "wolny" || d.rodzaj === "rozny" || d.rodzaj === "karny" || dyst(d.poz, this.teraz.poz) > 45);
    this.ostR = d.rodzaj;
    if (ciecie) { this.teraz = { ...d, poz: [...d.poz], cel: [...d.cel] }; this.v = { poz: [0, 0, 0], cel: [0, 0, 0], fov: 0 }; return this.teraz; }
    const om = d.rodzaj === "tv" ? 2.4 : 2.0;
    const t = this.teraz;
    for (let i = 0; i < 3; i++) {
      [t.poz[i], this.v.poz[i]] = sprezyna(t.poz[i], this.v.poz[i], d.poz[i], om, dt);
      [t.cel[i], this.v.cel[i]] = sprezyna(t.cel[i], this.v.cel[i], d.cel[i], om * 1.6, dt);
    }
    [t.fov, this.v.fov] = sprezyna(t.fov, this.v.fov, d.fov, om, dt);
    t.rodzaj = d.rodzaj;
    return t;
  }
}
const dyst = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Napis pod tabelką wyniku dla zdarzenia 3D (polskie napisy oprawy TV). */
export function napisZdarzenia(typ: string, poGolu = false): string | null {
  switch (typ) {
    case "spalony": return "SPALONY";
    case "wolny": return "RZUT WOLNY";
    case "aut": return "AUT";
    case "rozny": return "RZUT ROŻNY";
    case "karny": return "RZUT KARNY";
    case "obok": return "RZUT OD BRAMKI";
    case "gol": return poGolu ? null : "GOL!";
    case "przerwa": return "PRZERWA";
    case "koniec": return "KONIEC MECZU";
    default: return null;
  }
}
