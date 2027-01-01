// Reżyser realizacji TV nowego meczu 3D (czysty TS: scena + testy). Wybiera ujęcie i prowadzi kamerę płynnie:
//  • „tv”       — kamera główna wysoko z boku boiska (jak transmisja: widać ~1/3 boiska), podąża za piłką z wyprzedzeniem
//                 (punkty toru piłki: po ziemi za 0,5 s, w locie wierzchołek i lądowanie), kaskadą sprężyn krytycznie tłumionych
//                 (bez skoków przy kopnięciu, drgań i przestrzeleń) i chwilowo szerszym kadrem przy długim locie,
//  • „bramka”   — ujęcie zza bramki (3–4 m nad ziemią, 6–10 m za linią) — tylko wymuszone (rzut od bramki, powtórki);
//                 w otwartej grze kamera główna zostaje z boku i przy polu karnym przestaje gonić piłkę (Gra B, FILMY_ANALIZA §1.1),
//  • „zblizenie”— po zdarzeniu (gol, strzał, kartka, kontuzja): kamera „z ręki” blisko zawodnika,
//  • „staly”    — stałe fragmenty: rzut wolny nisko za wykonawcą, rożny wysoko od narożnika, karny za strzelcem.
// Przejścia między ujęciami: mieszanie pozycji i celu z tłumieniem krytycznym (ω), a przy dużej zmianie — cięcie.
import { BOISKO, G, LINIE, zmianaBoiska } from "./stale";
import type { V3 } from "./pilka";

export type RodzajUjecia = "tv" | "bramka" | "zblizenie" | "wolny" | "rozny" | "karny";
/** mnożnik szerokości kadru TV przy wznowieniu ze środka (2.1.26, wzór gracza: 18–20 zawodników w kadrze). MODEL. */
const SZEROKI_SRODEK = 1.45; // 2.1.27: 1,6 → 1,45 — dolna krawędź kadru wchodziła w trybunę (koordynator, 27 s)
/** Kąty zbliżenia (kierunek kamery od bohatera: wzdłuż jego patrzenia (przód) i w bok, jednostkowe): przód, 3/4, bok, tył z boku —
 *  ostateczność. Wybór: wolny (nikt między kamerą a bohaterem) o najwyższej ocenie (przód + słońce za kamerą). MODEL. */
const KATY_ZBL: readonly (readonly [number, number])[] = [[0.97, 0.24], [0.97, -0.24], [0.7, 0.71], [0.7, -0.71], [0.2, 0.98], [0.2, -0.98], [-0.6, 0.8], [-0.6, -0.8]];
export interface Ujecie { rodzaj: RodzajUjecia; poz: V3; cel: V3; fov: number }
export interface StanSceny {
  pilka: V3; vPilki: V3;
  /** kierunek ataku drużyny przy piłce (+1 ku +x, −1 ku −x) albo 0 */ atak: 1 | -1 | 0;
  /** pozycja zawodnika do zbliżenia (strzelec, ukarany) */ bohater?: [number, number];
  /** pozostali zawodnicy (x, z) — zbliżenie wybiera kąt bez zasłony (2.1.26) */ inni?: readonly (readonly [number, number])[];
  /** kierunek, w który patrzy bohater (x, z) — zbliżenie przodem / z 3/4 */ bohaterKier?: readonly [number, number];
  /** poziomy kierunek ku słońcu (x, z); brak — noc (jupitery) */ slonce?: readonly [number, number];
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
  /** filtr wstępny celu kamery głównej (pierwszy stopień kaskady) */ private f: Ujecie = { rodzaj: "tv", poz: [0, 0, 0], cel: [0, 0, 0], fov: 0 };
  private vf = { poz: [0, 0, 0] as V3, cel: [0, 0, 0] as V3, fov: 0 };
  private byPop: number | null = null; private vyEst = 0; private vyOk = false;
  /** pierwsza klatka sceny — cięcie od razu na ujęcie (bez dojazdu z położenia startowego) */ private pierwszy = true;
  private fx = 0; private wymusT = 0; private wymusR: RodzajUjecia | null = null; private ostR: RodzajUjecia = "tv";
  /** kamera główna stoi po stronie trybuny głównej (−z); `bok` = +1 odwraca (np. stadion z kamerą po drugiej stronie) */
  /** `mala` — kamera TV małego boiska z profilu dyscypliny (futsal / plaża, sesja 3: profilDyscypliny3d.kamera): wysokość i odległość od
   *  osi boiska [m], pionowy FOV [°] w środku i przy bramce — ten sam reżyser, inne liczby; brak = kamera 11 × 11 (FILMY_ANALIZA §1.1) */
  constructor(readonly bok: 1 | -1 = -1, readonly mala?: { wys: number; odl: number; fovPoz: number; wysPrzyBramce: number; odlPrzyBramce: number; fovPrzyBramce: number }) { this.teraz = { rodzaj: "tv", poz: [0, 40, bok * (HZ + 95)], cel: [0, 0, 0], fov: 7.5 }; this.f = { ...this.teraz, poz: [...this.teraz.poz], cel: [0, 0, 0] }; }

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
      const k = this.mala, H = k.wys + (k.wysPrzyBramce - k.wys) * b, D = k.odl + (k.odlPrzyBramce - k.odl) * b, blL = gladko((this.bok * bz - HZ * 0.3) / (HZ * 0.55)), fov = (k.fovPoz + (k.fovPrzyBramce - k.fovPoz) * b) * (1 + 0.3 * blL);
      const polSzer = Math.tan((fov * Math.PI) / 360) * this.aspekt * Math.hypot(D, H);
      const pr = this.bok > 0 ? 1 : -1, gr = (f: number) => Math.max(0, HX - polSzer * f), cx = kl(bx + pr * 0.14 * polSzer + kl(s.vPilki[0] * 0.4, -3, 3), -gr(pr > 0 ? 0.6 : 0.36), gr(pr > 0 ? 0.36 : 0.6)); this.fx = cx;
      const kz = this.bok * D, cz = -this.bok * 1.5 + kl(bz * 0.25, -3, 3) + this.bok * 1.7 * blL, L = Math.abs(cz - kz), pv = (fov * Math.PI) / 360, by = s.pilka[1], kat = (y: number, z: number) => Math.atan2(H - y, Math.max(0.5, Math.abs(kl(z, -HZ - 1, HZ + 1) - kz)));
      const aT = kat(by, bz), aP = kat(Math.max(0.11, by + s.vPilki[1] * 0.3), bz + s.vPilki[2] * 0.3), ac = kl(kl(Math.atan2(H, L), Math.max(aT, aP) - 0.66 * pv, Math.min(aT, aP) + 0.85 * pv), aT - 0.72 * pv, aT + 0.9 * pv); // nachylenie: nominalne, przesunięte tylko tyle, ile trzeba piłce
      const hb = Math.tan(pv) * this.aspekt * (Math.abs(bz - kz) * Math.cos(ac) + (H - by) * Math.sin(ac)), px = pr > 0 ? kl(cx, bx - 0.44 * hb, bx + 0.84 * hb) : kl(cx, bx - 0.84 * hb, bx + 0.44 * hb); this.fx = px; // blisko kamery kadr jest węższy: bliższy narożnik też ma być widoczny, a po prawej przed przyciskami
      return { rodzaj: "tv", poz: [px, H, kz], cel: [px, H - L * Math.tan(ac), cz], fov };
    }
    // N2 @0:24: kamera bliżej i niżej, szerszy obiektyw (perspektywa pola karnego, daleka linia i trybuna w kadrze), nachylenie ok. 25°
    const H = 42 - 15 * b, D = HZ + 95 - 63 * b, FOV_H0 = 13.4 + 14 * b, camZ = this.bok * D;
    // WYPRZEDZENIE ZGODNE Z LOTEM (piłka zawsze w kadrze): punkty toru piłki teraz i za τ s (rzut ukośny, do lądowania) — po ziemi
    // τ = 0,5 s (środek odcinka = dawne wyprzedzenie 0,25·v), w locie do 1,1 s z wierzchołkiem lotu; kadr obejmuje wszystkie punkty
    // z marginesem, a przy długim locie (przerzut, dośrodkowanie, wybicie) chwilowo się poszerza. Skoki celu przy kopnięciu wygładza
    // filtr wstępny w krok() (kaskada sprężyn — bez nowych szarpnięć).
    const [vx, vy0, vz] = s.vPilki, by = s.pilka[1];
    const vy = vy0 !== 0 || !this.vyOk ? vy0 : this.vyEst; // stan bez pionowej prędkości (np. pomiar): prędkość pionowa z różnicy klatek
    const wLocie = by > 0.45 || vy > 1.5;
    const tl = wLocie ? (vy + Math.sqrt(Math.max(0, vy * vy + 2 * G * Math.max(0, by - 0.11)))) / G : Infinity; // czas do lądowania
    const tor = (t: number): V3 => { const u = Math.min(t, tl); return [bx + vx * u, wLocie ? Math.max(0.11, by + vy * u - 0.5 * G * u * u) : by, bz + vz * u]; };
    const tMax = wLocie ? Math.min(1.1, tl) : 0.5, pkt: V3[] = [s.pilka, tor(tMax * 0.5), tor(tMax)];
    let xMin = bx, xMax = bx; for (const q of pkt) { xMin = Math.min(xMin, q[0]); xMax = Math.max(xMax, q[0]); }
    // pion (nachylenie) obejmuje cały pozostały lot do T_PION s: wierzchołek i miejsce lądowania znane od kopnięcia, więc cel nachylenia
    // ustala się raz na lot (bez rampy i opóźnienia filtru), a kurczy się płynnie, gdy piłka leci
    if (wLocie) { const tk = Math.min(tl, T_PION); for (const u of [0.25, 0.5, 0.75, 1]) pkt.push(tor(tk * u)); if (vy > 0 && vy / G < tk) pkt.push(tor(vy / G)); }
    const tx = bx + kl((xMin + xMax) / 2 - bx, -14, 14);
    // chwilowo szerszy kadr przy długim lub wysokim locie (W2 / Gra B: realizator „odjeżdża” przy przerzucie i wybiciu)
    const lot = wLocie ? gladko((Math.min(tl, 3) - 0.6) / 1.4) * gladko((by + (vy > 0 ? (vy * vy) / (2 * G) : 0) - 1.2) / 4) : 0;
    const tanH0 = Math.tan((FOV_H0 * Math.PI) / 360), dist = Math.hypot(D, H);
    let k = 1 + LOT * lot; // mnożnik tangensa połowy poziomego FOV
    k = Math.max(k, ((xMax - xMin) / 2 + 5) / (tanH0 * dist * 0.82)); // punkty toru w 82% szerokości kadru
    // pion: kąty depresji punktów z miejsca kamery (większy = niżej w kadrze); wszystkie w środkowych 76% wysokości kadru
    const Mg = 0.8, Md = 0.5, M = (Mg + Md) / 2; let aMin = 9, aMax = -9; for (const q of pkt) { const a = Math.atan2(H - q[1], Math.abs(q[2] - camZ)); aMin = Math.min(aMin, a); aMax = Math.max(aMax, a); }
    const pV = (kk: number) => Math.atan((kk * tanH0) / this.aspekt); // połowa pionowego FOV [rad] dla mnożnika kk
    if (aMax - aMin > 2 * M * pV(k)) k = Math.max(k, (Math.tan((aMax - aMin) / (2 * M)) * this.aspekt) / tanH0);
    // 2.1.26 (wzór gracza, noc 26.12): wznowienie ze środka (piłka stoi na środku boiska) — szeroki plan, w kadrze 18–20 zawodników
    // (ok. 1,6 × szerokości kadru gry, ~60 m); w otwartej grze stały zoom jak dotąd (~35–40 m). Przejście wygładza kaskada w krok().
    const srodek = Math.hypot(bx, bz) < 1.5 && Math.hypot(vx, vz) < 0.3 && by < 0.35;
    if (srodek) k = Math.max(k, SZEROKI_SRODEK);
    k = Math.min(k, srodek ? SZEROKI_SRODEK : 1.75);
    const blL = gladko((this.bok * bz - HZ * 0.45) / (HZ * 0.42)); k *= 1 + 0.3 * blL;
    const FOV_H = (360 / Math.PI) * Math.atan(k * tanH0), polSzer = k * tanH0 * dist; // połowa szerokości kadru na wysokości celu
    // położenie linii bramkowej w kadrze (ułamek połowy szerokości od środka): w otwartej grze 0,5 (75% kadru); przy polu karnym
    // bramka po stronie przycisków → 0,24 (ok. 62% kadru), po stronie gałki → 0,4 (ok. 30% kadru). Prawa strona ekranu = +x·bok.
    const fP = 0.5 - 0.1 * b, fL = 0.5 - 0.08 * b; // zmierzone na zrzutach: strona przycisków — linia bramkowa ok. 62–68% kadru
    const xMaxP = HX - (this.bok > 0 ? fP : fL) * polSzer, xMaxM = HX - (this.bok > 0 ? fL : fP) * polSzer;
    const cx = kl(tx, -xMaxM, xMaxP);
    this.fx = cx;
    // czysta panorama wzdłuż linii bocznej (kamera równoległa do linii, bez obrotu w poziomie — FILMY_ANALIZA §1.1 / W2);
    // cel przesunięty ku dalszej linii: u góry kadru widać daleką linię boczną z bandami; przy polu karnym — środek pola karnego
    const cz0 = (1 - b) * (-this.bok + kl(bz * 0.65, -20, 20)) + b * (-this.bok * 2 + kl(bz * 0.55, -15, 15));
    const cz0s = srodek ? cz0 - this.bok * 12 : cz0 + this.bok * 2 * blL; // szeroki plan ze środka: cel dalej — dolna trybuna poza kadrem (uwaga koordynatora 28 s)
    // nachylenie: nominalne, przesunięte tylko tyle, ile trzeba, by punkty toru zmieściły się w pionie (piłka przy bliższej linii,
    // wysoka piłka przy przerzucie / wybiciu)
    const pv = pV(k) * M, a0 = Math.atan2(H, Math.abs(cz0s - camZ));
    const aB = Math.atan2(H - by, Math.abs(bz - camZ)); // piłka teraz ma pierwszeństwo, gdy cały tor się nie mieści
    const pd = pV(k) * Md, pg = pV(k) * Mg, ac = aMax - aMin > 2 * pv ? kl((aMax - pd + aMin + pg) / 2, aB - pd, aB + pg) : kl(a0, aMax - pd, aMin + pg);
    const cz = camZ - this.bok * (H / Math.tan(ac)), hb = (polSzer * Math.hypot(H, bz - camZ)) / dist, px = this.bok > 0 ? kl(cx, bx - 0.45 * hb, bx + 0.86 * hb) : kl(cx, bx - 0.86 * hb, bx + 0.45 * hb); this.fx = px;
    return { rodzaj: "tv", poz: [px, H, camZ], cel: [px, 0, cz], fov: this.fovPion(FOV_H) };
  }

  private wymuszone(r: RodzajUjecia, s: StanSceny): Ujecie {
    const [bx, , bz] = s.pilka, sx = s.atak || (bx >= 0 ? 1 : -1);
    if (r === "zblizenie") {
      // za plecami bohatera, od strony środka boiska, kadr na bandy (wzór gracza 26.12: po golu bieg wzdłuż bandy z LED w tle,
      // plecy z nazwiskiem z bliska) — zawodnik biegnie do narożnika / ławki / trybun, więc kierunek „od środka” to jego bieg
      const [hx, hz] = s.bohater ?? [bx, bz]; const d = Math.hypot(hx, hz * 1.4);
      const ux = d > 3 ? hx / d : sx, uz = d > 3 ? (hz * 1.4) / d : 0;
      // 2.1.26: od dołu (wzór gracza — strzelec z dołu), 5,6 m od niego; kąt bez zasłony (uwaga koordynatora: strzelec w kadrze, nikt
      // między kamerą a nim, rywale nie na pierwszym planie): kolejno za plecami z boku, drugi bok, z boku, z przodu — pierwszy wolny;
      // wybór trzyma się, dopóki kąt jest wolny (bez skakania kamery)
      // 2.1.26 (koordynator): strzelec przodem albo z 3/4 (twarz, nie plecy) i słońce za kamerą (twarz w świetle, nie pod słońce);
      // kąty względem kierunku patrzenia bohatera (bez niego — względem biegu „od środka”), ocena: przód + słońce, pierwszy wolny wg oceny
      // kierunek bohatera zamrożony przy wyborze kąta — obrót w cieszynce nie kręci kamerą
      if (this.katZbl < 0) this.kierZbl = s.bohaterKier && Math.hypot(s.bohaterKier[0], s.bohaterKier[1]) > 0.1 ? [s.bohaterKier[0] / Math.hypot(...s.bohaterKier), s.bohaterKier[1] / Math.hypot(...s.bohaterKier)] : [ux, uz];
      const [fx, fz] = this.kierZbl;
      const kat = (i: number): [number, number] => { const [a, b] = KATY_ZBL[i]; return [a * fx - b * fz, a * fz + b * fx]; }; // (przód, w bok) → (x, z)
      const wolny = (i: number) => { const [kx, kz] = kat(i), cx = hx + kx * 5.6, cz = hz + kz * 5.6;
        for (const [px, pz] of s.inni ?? []) { const vx = hx - cx, vz = hz - cz, L2 = vx * vx + vz * vz, t = ((px - cx) * vx + (pz - cz) * vz) / L2;
          if (t < 0.03 || t > 0.9) continue; const qx = cx + vx * t - px, qz = cz + vz * t - pz; if (qx * qx + qz * qz < 0.75 * 0.75) return false; }
        return true; };
      const ocena = (i: number) => { const [kx, kz] = kat(i); return KATY_ZBL[i][0] + (s.slonce ? 0.8 * (kx * s.slonce[0] + kz * s.slonce[1]) : 0); };
      if (this.katZbl < 0 || !wolny(this.katZbl)) { let naj = -1, nO = -9; for (let j = 0; j < KATY_ZBL.length; j++) if (wolny(j) && ocena(j) > nO) { nO = ocena(j); naj = j; } this.katZbl = naj >= 0 ? naj : Math.max(0, this.katZbl); }
      const [kx, kz] = kat(this.katZbl);
      return { rodzaj: r, poz: [hx + kx * 5.6, 0.95, hz + kz * 5.6], cel: [hx - kx * 2, 1.55, hz - kz * 2], fov: 30 };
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
    if (r === "karny") { if (this.xKar < 0) { const d = Math.hypot(sx * HX - bx, bz); this.xKar = d > 4 && d < 13 ? d : LINIE.punktKarny; } const xk = sx * (HX - this.xKar), m = HX < 30; /* kamera po stronie rozbiegu i metr dalej: strzelec (także lewonożny) cały w kadrze, bramka i bramkarz odsłonięci */ return { rodzaj: r, poz: [xk - sx * (m ? 6.9 : 8), 1.5, this.bokKar * sx * 0.8], cel: [sx * HX, 0.6, 0], fov: 28 }; }
    return this.docelowe({ ...s, wymus: undefined });
  }

  /** Wymusza ujęcie na `s` sekund (stały fragment, zbliżenie po zdarzeniu). */
  private xKar = -1; /** strona rozbiegu: -1 prawonożny, 1 lewonożny */ bokKar = -1;
  wymus(r: RodzajUjecia, s: number) { if (r === "karny") this.xKar = -1; this.wymusR = r; this.wymusT = s; if (r === "zblizenie") this.katZbl = -1; }
  private katZbl = -1; private kierZbl: [number, number] = [1, 0];
  /** wymuszone ujęcie w toku (stały fragment, zbliżenie) — HUD chowa minimapę przy wolnym i karnym */ get wymuszoneTeraz(): RodzajUjecia | null { return this.wymusR; }
  /** Ujęcie zza bramki trzyma się jeszcze chwilę po wyjściu piłki ze strefy (bez „ping-ponga” między ujęciami). */
  krok(s: StanSceny, dt: number): Ujecie {
    if (this.wymusT > 0) { this.wymusT -= dt; if (this.wymusT <= 0) this.wymusR = null; }
    if (dt > 0) { this.vyOk = this.byPop !== null; if (this.byPop !== null) this.vyEst = (s.pilka[1] - this.byPop) / dt; this.byPop = s.pilka[1]; }
    let d = this.docelowe(s);
    // każda zmiana ujęcia poza kamerą główną to cięcie (powrót z rogu/wolnego do kamery głównej ≈ 0,5 s — FILMY_ANALIZA §7.8),
    // bez przelotu kamery przez boisko
    // (kamera główna: tylko skok wzdłuż linii — dojazd do pola karnego zmienia odległość kamery płynnie, bez cięcia)
    const ciecie = this.pierwszy || d.rodzaj !== this.ostR || (d.rodzaj === "tv" && !this.mala ? Math.abs(d.poz[0] - this.teraz.poz[0]) : dyst(d.poz, this.teraz.poz)) > 45;
    this.ostR = d.rodzaj; this.pierwszy = false;
    if (ciecie) { this.teraz = { ...d, poz: [...d.poz], cel: [...d.cel] }; this.v = { poz: [0, 0, 0], cel: [0, 0, 0], fov: 0 };
      this.f = { ...d, poz: [...d.poz], cel: [...d.cel] }; this.vf = { poz: [0, 0, 0], cel: [0, 0, 0], fov: 0 }; return this.teraz; }
    const om = d.rodzaj === "tv" ? 1 / 0.35 : 2.0; // τ = 0,35 s dla panoramy kamery głównej (FILMY_ANALIZA §1.1)
    const t = this.teraz;
    if (d.rodzaj === "tv" && !this.mala) { // filtr wstępny kamery głównej: skok celu (kopnięcie, start lotu) → płynne przyspieszenie
      const f = this.f;
      for (let i = 0; i < 3; i++) {
        const o = i === 0 ? OM_F : OM_FZ;
        [f.poz[i], this.vf.poz[i]] = sprezyna(f.poz[i], this.vf.poz[i], d.poz[i], o, dt);
        [f.cel[i], this.vf.cel[i]] = sprezyna(f.cel[i], this.vf.cel[i], d.cel[i], o, dt);
      }
      [f.fov, this.vf.fov] = sprezyna(f.fov, this.vf.fov, d.fov, OM_FV, dt);
      // drugi stopień dostaje cel filtru z jego prędkością (c/ω): opóźnienie na rampie mniejsze, cel wciąż ciągły (bez skoku)
      const ff = (x: V3, v: V3): V3 => [x[0] + (0.95 / OM_F) * v[0], x[1] + (FF / OM_FZ) * v[1], x[2] + (FF / OM_FZ) * v[2]];
      d = { rodzaj: "tv", poz: ff(f.poz, this.vf.poz), cel: ff(f.cel, this.vf.cel), fov: f.fov + (FF / OM_FV) * this.vf.fov };
    } else { this.f = { ...d, poz: [...d.poz], cel: [...d.cel] }; this.vf = { poz: [0, 0, 0], cel: [0, 0, 0], fov: 0 }; }
    for (let i = 0; i < 3; i++) {
      [t.poz[i], this.v.poz[i]] = sprezyna(t.poz[i], this.v.poz[i], d.poz[i], om, dt);
      [t.cel[i], this.v.cel[i]] = sprezyna(t.cel[i], this.v.cel[i], d.cel[i], om * (d.rodzaj === "tv" && !this.mala ? C2 : 1.6), dt);
    }
    [t.fov, this.v.fov] = sprezyna(t.fov, this.v.fov, d.fov, om, dt);
    t.rodzaj = d.rodzaj;
    return t;
  }
}
// kamera główna (dobrane pomiarem faz: piłka w kadrze z marginesem, jerk kadru nie większy niż przed zmianą): horyzont toru w pionie [s],
// ω filtra wstępnego [1/s] — panorama wzdłuż linii / nachylenie i odległość / zoom, poszerzenie kadru w długim locie, wyprzedzenie c filtru
// C2 — ω drugiego stopnia celu względem pozycji: w kamerze głównej cel ma już filtr wstępny, więc drugi stopień nie musi być
// szybszy (1,3 zamiast 1,6: mniej przyspieszenia i jerku przy przerzucie/dośrodkowaniu); zoom wolniej (OM_FV 1,8) — skok FOV przy
// starcie lotu nie szarpie krawędziami kadru. Dolna granica (QP: min Σa² przy piłce w 90% kadru, kamera w spoczynku przed kopnięciem
// i na końcu) dla dośrodkowania spod bliższej linii: σ a_z ≥ 6,4 m/s² — poziomu sprzed wyprzedzenia (piłka poza kadrem) nie da się osiągnąć.
const T_PION = 3, OM_F = 4, OM_FZ = 2.3, OM_FV = 1.8, LOT = 0.22, FF = 0.3, C2 = 1.3;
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
