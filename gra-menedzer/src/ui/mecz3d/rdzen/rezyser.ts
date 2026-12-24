// Reżyser realizacji TV nowego meczu 3D (czysty TS: scena + testy). Wybiera ujęcie i prowadzi kamerę płynnie:
//  • „tv”       — kamera główna wysoko z boku boiska (jak transmisja: widać ~1/3 boiska), podąża za piłką z wyprzedzeniem
//                 (prędkość piłki), strefą martwą i tłumieniem krytycznym (bez drgań i przestrzeleń),
//  • „bramka”   — ujęcie zza bramki (3–4 m nad ziemią, 6–10 m za linią) — tylko wymuszone (rzut od bramki, powtórki);
//                 w otwartej grze kamera główna zostaje z boku i przy polu karnym przestaje gonić piłkę (Gra B, FILMY_ANALIZA §1.1),
//  • „zblizenie”— po zdarzeniu (gol, strzał, kartka, kontuzja): kamera „z ręki” blisko zawodnika,
//  • „staly”    — stałe fragmenty: rzut wolny nisko za wykonawcą, rożny wysoko od narożnika, karny za strzelcem.
// Przejścia między ujęciami: mieszanie pozycji i celu z tłumieniem krytycznym (ω), a przy dużej zmianie — cięcie.
import { BOISKO, zmianaBoiska } from "./stale";
import type { V3 } from "./pilka";

export type RodzajUjecia = "tv" | "bramka" | "zblizenie" | "wolny" | "rozny" | "karny";
export interface Ujecie { rodzaj: RodzajUjecia; poz: V3; cel: V3; fov: number }
export interface StanSceny {
  pilka: V3; vPilki: V3;
  /** kierunek ataku drużyny przy piłce (+1 ku +x, −1 ku −x) albo 0 */ atak: 1 | -1 | 0;
  /** pozycja zawodnika do zbliżenia (strzelec, ukarany) */ bohater?: [number, number];
  /** wymuszone ujęcie (stały fragment, zbliżenie po zdarzeniu) i czas jego trwania */ wymus?: { rodzaj: RodzajUjecia; s: number; skad?: [number, number] };
}

let HX = 0, HZ = 0;
zmianaBoiska(() => { HX = BOISKO.dl / 2; HZ = BOISKO.sz / 2; });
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
  private fx = 0; private wymusT = 0; private wymusR: RodzajUjecia | null = null; private ostR: RodzajUjecia = "tv";
  /** kamera główna stoi po stronie trybuny głównej (−z); `bok` = +1 odwraca (np. stadion z kamerą po drugiej stronie) */
  /** `mala` — kamera TV małego boiska z profilu dyscypliny (futsal / plaża, sesja 3: profilDyscypliny3d.kamera): wysokość i odległość od
   *  osi boiska [m], pionowy FOV [°] w środku i przy bramce — ten sam reżyser, inne liczby; brak = kamera 11 × 11 (FILMY_ANALIZA §1.1) */
  constructor(readonly bok: 1 | -1 = -1, readonly mala?: { wys: number; odl: number; fovPoz: number; wysPrzyBramce: number; odlPrzyBramce: number; fovPrzyBramce: number }) { this.teraz = { rodzaj: "tv", poz: [0, 40, bok * (HZ + 95)], cel: [0, 0, 0], fov: 7.5 }; }

  /** proporcje kadru (szer./wys.) — scena ustawia przy każdej zmianie rozmiaru; poziomy kadr telefonu ≈ 2,18 */
  aspekt = 2.18;
  /** 0 — kamera główna w środku pola, 1 — ujęcie pola karnego (bliżej, szerszy obiektyw): scena dobiera do tego obraz (noc: niebo w kadrze) */
  blizBramki = 0;
  /** Pionowy FOV [°] dla zadanego poziomego (kamera TV trzyma szerokość kadru niezależnie od proporcji ekranu). */
  fovPion(poziomy: number) { return (2 * Math.atan(Math.tan((poziomy * Math.PI) / 360) / this.aspekt) * 180) / Math.PI; }

  /** Ujęcie docelowe dla stanu sceny (bez wygładzania). */
  docelowe(s: StanSceny): Ujecie {
    const [bx, , bz] = s.pilka;
    if (this.wymusR) return this.wymuszone(this.wymusR, s);
    // KAMERA GŁÓWNA wg pomiarów Gry B (docs/FILMY_ANALIZA.md §1.1): z boku, na wysokości ok. 40 m, ok. 95 m za linią boczną
    // (z ≈ −129 m od osi), nachylenie ok. 17–20°, długi obiektyw: poziomy FOV ≈ 15,5° (pion. 7–8° przy 2,18:1) → ok. 35–40 m
    // szerokości boiska w kadrze, zawodnik ≈ 9–11% wysokości kadru. Stały zoom w otwartej grze.
    // Przy polu karnym (Gra B, N1 @0:48, N2 @0:18–0:36): kamera BLIŻEJ i nieco wyżej, nachylenie ok. 26° (nie z góry), ten sam
    // długi obiektyw — perspektywa z głębią, zawodnicy większi (ok. 7–9% wysokości kadru); bramka po stronie przycisków przed
    // strefą HUD (po stronie gałki — przed gałką). b: 0 w środku pola → 1 od ok. 18 m od linii.
    const b = this.blizBramki = this.mala ? gladko((Math.abs(bx) - HX * 0.4) / (HX * 0.35)) : gladko((Math.abs(bx) - (HX - 32)) / 14);
    if (this.mala) { // małe boisko: kamera z galerii / podestu po stronie ławek, panorama wzdłuż linii, kadr dociągnięty przy bramce
      const k = this.mala, H = k.wys + (k.wysPrzyBramce - k.wys) * b, D = k.odl + (k.odlPrzyBramce - k.odl) * b, fov = k.fovPoz + (k.fovPrzyBramce - k.fovPoz) * b;
      const polSzer = Math.tan((fov * Math.PI) / 360) * this.aspekt * Math.hypot(D, H);
      const cx = kl(bx + kl(s.vPilki[0] * 0.2, -2, 2), -Math.max(0, HX - polSzer * 0.6), Math.max(0, HX - polSzer * 0.6)); this.fx = cx;
      return { rodzaj: "tv", poz: [cx, H, this.bok * D], cel: [cx, 0, -this.bok * 1.5 + kl(bz * 0.25, -3, 3)], fov };
    }
    // N2 @0:24: kamera bliżej i niżej, szerszy obiektyw (perspektywa pola karnego, daleka linia i trybuna w kadrze), nachylenie ok. 25°
    const H = 40 - 12 * b, D = HZ + 95 - 63 * b, FOV_H = 15.5 + 18.5 * b;
    const polSzer = Math.tan((FOV_H * Math.PI) / 360) * Math.hypot(D, H); // połowa szerokości kadru na wysokości celu
    const tx = bx + kl(s.vPilki[0] * 0.25, -4, 4); // lekkie wyprzedzenie; opóźnienie daje sprężyna (τ ≈ 0,35 s)
    // położenie linii bramkowej w kadrze (ułamek połowy szerokości od środka): w otwartej grze 0,5 (75% kadru); przy polu karnym
    // bramka po stronie przycisków → 0,24 (ok. 62% kadru), po stronie gałki → 0,4 (ok. 30% kadru). Prawa strona ekranu = +x·bok.
    const fP = 0.5 - 0.4 * b, fL = 0.5 - 0.08 * b; // zmierzone na zrzutach: strona przycisków — linia bramkowa ok. 62–68% kadru
    const xMaxP = HX - (this.bok > 0 ? fP : fL) * polSzer, xMaxM = HX - (this.bok > 0 ? fL : fP) * polSzer;
    const cx = kl(tx, -xMaxM, xMaxP);
    this.fx = cx;
    // czysta panorama wzdłuż linii bocznej (kamera równoległa do linii, bez obrotu w poziomie — FILMY_ANALIZA §1.1 / W2);
    // cel przesunięty ku dalszej linii: u góry kadru widać daleką linię boczną z bandami; przy polu karnym — środek pola karnego
    const cz = (1 - b) * (-this.bok * 6 + kl(bz * 0.25, -8, 8)) + b * (-this.bok * 4 + kl(bz * 0.3, -8, 8));
    return { rodzaj: "tv", poz: [cx, H, this.bok * D], cel: [cx, 0, cz], fov: this.fovPion(FOV_H) };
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
    if (r === "bramka") { const xg = sx * HX; return { rodzaj: r, poz: [xg + sx * 8, 3.5, kl(bz * 0.2, -3, 3)], cel: [xg - sx * 20, 0.8, bz * 0.5], fov: 34 }; }
    // rzut rożny (Gra B, FILMY_ANALIZA §7.8): kamera wysoko (~15 m) nad narożnikiem boiska, po przekątnej na pole karne
    if (r === "rozny") { const zr = Math.sign(bz || 1); return { rodzaj: r, poz: [sx * (HX - 2), 15, zr * (HZ - 2)], cel: [sx * (HX - 11), 0, -zr * 4], fov: 40 }; }
    // karny (PLAN_MECZ3D pkt 20, film 6): za strzelcem na wysokości bioder, bramka i bramkarz w środku kadru — kamera 7,2 m za
    // punktem i 0,8 m na bok od rozbiegu (strzelec po prawej, nie zasłania bramkarza)
    if (r === "karny") { const xk = sx * (HX - 11); return { rodzaj: r, poz: [xk - sx * 7.2, 1.45, -sx * 0.8], cel: [sx * HX, 0.55, 0], fov: 30 }; }
    return this.docelowe({ ...s, wymus: undefined });
  }

  /** Wymusza ujęcie na `s` sekund (stały fragment, zbliżenie po zdarzeniu). */
  wymus(r: RodzajUjecia, s: number) { this.wymusR = r; this.wymusT = s; }
  /** wymuszone ujęcie w toku (stały fragment, zbliżenie) — HUD chowa minimapę przy wolnym i karnym */ get wymuszoneTeraz(): RodzajUjecia | null { return this.wymusR; }
  /** Ujęcie zza bramki trzyma się jeszcze chwilę po wyjściu piłki ze strefy (bez „ping-ponga” między ujęciami). */
  krok(s: StanSceny, dt: number): Ujecie {
    if (this.wymusT > 0) { this.wymusT -= dt; if (this.wymusT <= 0) this.wymusR = null; }
    const d = this.docelowe(s);
    // każda zmiana ujęcia poza kamerą główną to cięcie (powrót z rogu/wolnego do kamery głównej ≈ 0,5 s — FILMY_ANALIZA §7.8),
    // bez przelotu kamery przez boisko
    const ciecie = d.rodzaj !== this.ostR || dyst(d.poz, this.teraz.poz) > 45;
    this.ostR = d.rodzaj;
    if (ciecie) { this.teraz = { ...d, poz: [...d.poz], cel: [...d.cel] }; this.v = { poz: [0, 0, 0], cel: [0, 0, 0], fov: 0 }; return this.teraz; }
    const om = d.rodzaj === "tv" ? 1 / 0.35 : 2.0; // τ = 0,35 s dla panoramy kamery głównej (FILMY_ANALIZA §1.1)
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
const gladko = (u: number) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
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
