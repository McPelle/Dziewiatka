// Powtórka gola z 3–4 ujęć (PLAN_MECZ3D, etap D pkt 25–26) dla MeczGrany3D — czysty moduł (bez three.js), odtwarza bufor
// stanów (powtorka.ts), niczego nie krokuje: wynik i losowania meczu bez zmian. Reżyser ujęcia TV (rdzen/rezyser.ts) nietknięty.
//
// 2.1.26 (wzór gracza, scena 26.12): plan to zaStrzelcem → zaBramka → pilkaWSiatce (na wprost bramkarza) — opis w planPowtorki;
// niżej opis z 2.1.24 (ujęcia 1–2 zostają w typie, poza planem).
// Ujęcia (pkt 25), jak u realizatora transmisji — każde odtwarza akcję od nowa, z cięciem między nimi:
//   1. „wysokoZBoku”   — wysoko z boku (~24 m, od strony kamery TV, na wysokości pola karnego), cała akcja, ~0,9×;
//   2. „szerokoStadion” — szeroko ze stadionem: z przeciwnej strony boiska, nisko, za akcją, szeroki obiektyw — trybuna za
//      bramką i dach w kadrze; końcówka akcji (~0,9 s przed strzałem), ~0,75×;
//   3. „zaBramka”       — zza bramki przy słupku z poziomu murawy, siatka w kadrze (Gra B N1 @1:06, N8 @0:48; W8; wzór 26.12): strzał i lot;
//   4. „pilkaWSiatce”   — zbliżenie na piłkę w siatce: nisko przed bramką, z boku, worek siatki za piłką.
// Krótka akcja (strzał < 1,6 s od początku nagrania) — bez ujęcia 2 (trzy ujęcia). Całość ~13 s + 2 × 0,7 s planszy.
// Zwolnienie w kluczowej chwili: tempo każdego ujęcia spada płynnie (krzywa Gaussa, σ ≈ 0,35 s nagrania) do „wolno” wokół
// klatki kluczowej — strzał (ujęcia 1–2) albo przekroczenie linii (3–4). MODEL (tempa i czasy dobrane okiem do N1/N8).
// Przejście (pkt 26): plansza z logo gry przelatuje przez ekran na wejściu i wyjściu; scena przełącza się, gdy plansza
// zakrywa kadr. Pominięcie (dotknięcie): od razu plansza wyjścia (z miejsca, w którym jest).

export type UjecieGola = "zaStrzelcem" | "wysokoZBoku" | "szerokoStadion" | "zaBramka" | "pilkaWSiatce";
export const NAZWY_UJEC: Record<UjecieGola, string> = { zaStrzelcem: "ZZA STRZELCA", wysokoZBoku: "Z GÓRY", szerokoStadion: "SZEROKO", zaBramka: "ZZA BRAMKI", pilkaWSiatce: "NA BRAMKARZA" };

/** odcinek nagrania jednego ujęcia: numery klatek bufora [od, do], tempo bazowe, tempo w kluczowej chwili i jej klatka */
export interface OdcinekUjecia { uj: UjecieGola; od: number; do: number; tempo: number; wolno: number; klucz: number }

/** Plan ujęć z klatek bufora: `pierwszy`/`ostatni` — zakres nagrania (do ostatniej klatki przed ustawieniem do wznowienia —
 *  rdzeń zaraz po golu przenosi piłkę na środek, więc „piłka w siatce” to wpadnięcie za linię), `strzal`/`gol` — klatka strzału i gola. */
export function planPowtorki(k: { pierwszy: number; ostatni: number; strzal: number; gol: number; fps?: number }): OdcinekUjecia[] {
  const f = k.fps ?? 60, s = (x: number) => Math.round(x * f);
  const gol = Math.max(k.pierwszy + 1, Math.min(k.ostatni, k.gol)), strzal = Math.max(k.pierwszy, Math.min(gol - 1, k.strzal));
  const w = (od: number, d: number) => [Math.max(k.pierwszy, od), Math.min(k.ostatni, d)] as const;
  const plan: OdcinekUjecia[] = [];
  // 2.1.26 (wzór gracza, scena 26.12): akcję widać na żywo z kamery TV, więc powtórka zaczyna od ujęć bliskich:
  // 1. nisko zza strzelca, zwolnienie przy kontakcie z piłką; 2. zza siatki (siatka na pierwszym planie i jej ruch);
  // 3. na wprost bramkarza, tłum za bramką w tle. Teleobiektyw, kamera idzie za piłką z opóźnieniem. Z góry / szeroko — w typie, poza planem.
  { const [a, b] = w(strzal - s(0.8), gol + s(0.2)); plan.push({ uj: "zaStrzelcem", od: a, do: b, tempo: 0.85, wolno: 0.25, klucz: strzal }); }
  { const [a, b] = w(strzal - s(0.4), gol + s(0.7)); plan.push({ uj: "zaBramka", od: a, do: b, tempo: 0.6, wolno: 0.3, klucz: gol }); }
  { const [a, b] = w(gol - s(0.6), gol + s(0.8)); plan.push({ uj: "pilkaWSiatce", od: a, do: b, tempo: 0.6, wolno: 0.35, klucz: Math.min(b, gol) }); }
  return plan.filter((o) => o.do - o.od >= s(0.4));
}

/** tempo odtwarzania odcinka w klatce `i` (zwolnienie wokół klatki kluczowej) */
export function tempoOdcinka(o: OdcinekUjecia, i: number, fps = 60): number {
  const x = (i - o.klucz) / (0.35 * fps); return o.tempo - (o.tempo - o.wolno) * Math.exp(-x * x);
}

/** Plansza z logo: `poz` 1 = poza ekranem z prawej, 0 = zakrywa kadr, −1 = poza ekranem z lewej. */
export const CZAS_PLANSZY = { we: 0.26, stoj: 0.2, wy: 0.26 } as const;
const gladko = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
function pozPlanszy(t: number): number {
  const { we, stoj, wy } = CZAS_PLANSZY;
  return t < we ? 1 - gladko(t / we) : t < we + stoj ? 0 : -gladko((t - we - stoj) / wy);
}
const POL_PLANSZY = CZAS_PLANSZY.we + CZAS_PLANSZY.stoj / 2, DL_PLANSZY = CZAS_PLANSZY.we + CZAS_PLANSZY.stoj + CZAS_PLANSZY.wy;

export type FazaPowtorki = "we" | "ujecie" | "wy" | "koniec";

/** Odtwarzacz powtórki: fazy (plansza wejścia → ujęcia z cięciami → plansza wyjścia), klatka bufora, plansza, pominięcie. */
export class OdtwarzaczPowtorki {
  faza: FazaPowtorki = "we"; /** ujęcie (indeks planu) */ ujI = 0; /** klatka bufora (ułamkowa) */ i: number;
  /** czas planszy w fazie „we”/„wy” [s] */ tP = 0; /** cięcie w tej klatce (kamera bez wygładzania, tkaniny z migawki) */ ciecie = true;
  /** tempo bieżącej klatki (animacja postaci, siatki) */ tempo = 0; private tStart = 0; private wyBezKlatek = false;
  constructor(readonly plan: OdcinekUjecia[], readonly fps = 60) { this.i = plan[0]?.od ?? 0; }
  get odcinek(): OdcinekUjecia | undefined { return this.plan[this.ujI]; }
  /** scena pokazuje klatkę z bufora (plansza zakryła kadr na wejściu, a jeszcze nie na wyjściu) */
  get pokazuje() { return (this.faza === "we" && this.tP >= POL_PLANSZY) || this.faza === "ujecie" || (this.faza === "wy" && this.tP < POL_PLANSZY && !this.wyBezKlatek); }
  /** położenie planszy (null — poza ekranem) */ get plansza(): number | null { return this.faza === "we" || this.faza === "wy" ? pozPlanszy(this.tP) : null; }
  /** postęp bieżącego ujęcia 0..1 (diagnostyka i zrzuty) */ get postep() { const o = this.odcinek; return o ? Math.max(0, Math.min(1, (this.i - o.od) / Math.max(1, o.do - o.od))) : 1; }
  /** gra wraca (od połowy planszy wyjścia) */ get naZywo() { return this.faza === "koniec" || (this.faza === "wy" && this.tP >= POL_PLANSZY); }
  /** krok czasu rzeczywistego `dt` [s] */
  krok(dt: number) {
    this.ciecie = false; this.tStart += dt;
    if (this.faza === "we") { const byl = this.pokazuje; this.tP += dt; if (this.pokazuje && !byl) this.ciecie = true; if (this.tP >= DL_PLANSZY) this.faza = "ujecie"; }
    else if (this.faza === "wy") { this.tP += dt; if (this.tP >= DL_PLANSZY) this.faza = "koniec"; return; }
    const o = this.odcinek; if (!o) { this.faza = "wy"; this.tP = 0; return; }
    if (!this.pokazuje) return;
    this.tempo = tempoOdcinka(o, this.i, this.fps); this.i += dt * this.fps * this.tempo;
    if (this.i >= o.do) { // koniec ujęcia: cięcie na następne (od początku jego odcinka) albo plansza wyjścia na ostatniej klatce
      if (this.ujI < this.plan.length - 1) { this.ujI++; this.i = this.plan[this.ujI].od; this.ciecie = true; }
      else { this.i = o.do; this.faza = "wy"; this.tP = 0; }
    }
  }
  /** pominięcie: plansza wyjścia od razu (w fazie „we” — plansza leci dalej, za nią od razu gra; tuż po starcie — ignorowane) */
  pomin() {
    if (this.tStart < 0.25 || this.faza === "wy" || this.faza === "koniec") return;
    if (this.faza === "we") { this.wyBezKlatek = this.tP < POL_PLANSZY; this.faza = "wy"; return; } // plansza leci dalej tym samym torem
    this.faza = "wy"; this.tP = 0;
  }
  get numerKlatki() { const o = this.odcinek; return Math.floor(Math.min(o?.do ?? this.i, this.i)); }
}

export interface KontekstKamery {
  /** piłka w obrazie (rdzeń + przesunięcie osłony), układ wyświetlania */ pilka: readonly [number, number, number];
  /** x linii bramkowej bramki gola (ze znakiem) */ xBramki: number;
  /** z piłki w chwili gola (wybór słupka, kadr zbliżenia) */ zGolu: number;
  /** strona kamery TV (+1/−1 z) */ bok: number;
  /** wymiary: boisko i bramka */ boisko: { dl: number; sz: number }; bramka: { szer: number; wys: number; glebokosc: number };
}
export interface KadrPowtorki { poz: [number, number, number]; cel: [number, number, number]; fov: number }

/** Stan wygładzania kamery ujęcia (jeden na powtórkę; `reset` przy cięciu). */
export interface StanKamery { cel: [number, number, number]; poz: [number, number, number]; ok: boolean }
export const nowyStanKamery = (): StanKamery => ({ cel: [0, 0, 0], poz: [0, 0, 0], ok: false });

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ogr = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Kadr ujęcia `uj` dla bieżącej klatki. `dt` — czas rzeczywisty (wygładzanie celu i pozycji kamery); `ciecie` — bez wygładzania. */
export function kameraUjecia(uj: UjecieGola, k: KontekstKamery, st: StanKamery, dt: number, ciecie: boolean): KadrPowtorki {
  const sx = Math.sign(k.xBramki) || 1, xB = k.xBramki, sk = ogr(k.boisko.dl / 105, 0.4, 1), pol = k.boisko.sz / 2, p = k.pilka;
  const bok = k.bok || 1, zs = (Math.sign(k.zGolu) || 1);
  let celD: [number, number, number], pozD: [number, number, number], fov: number, szyb: number, szybP: number;
  switch (uj) {
    case "zaStrzelcem": { // nisko za strzelcem: kamera ustawiona przy cięciu za piłką na linii do bramki (piłka u nogi strzelca na
      // początku odcinka), potem stoi; teleobiektyw idzie za piłką z opóźnieniem — lot ku bramce w głąb kadru
      const dx = xB - p[0], dz = -p[2], d = Math.hypot(dx, dz) || 1;
      celD = [lerp(p[0], xB, 0.3), ogr(p[1], 0.6, 2.6), lerp(p[2], 0, 0.3)]; // piłka z bramką w kadrze
      pozD = ciecie || !st.ok ? [p[0] - (dx / d) * 9 * sk, 1.15, p[2] - (dz / d) * 9 * sk] : [st.poz[0], st.poz[1], st.poz[2]];
      fov = 22; szyb = 2.6; szybP = 0.05; break; }
    case "wysokoZBoku": { // wysoka kamera po stronie TV, na wysokości pola karnego — patrzy po skosie na akcję i bramkę
      celD = [lerp(p[0], xB - sx * 8 * sk, 0.25), Math.max(0.6, p[1] * 0.5), p[2] * 0.85];
      pozD = [lerp(celD[0], xB - sx * 24 * sk, 0.55), 24 * sk + 4, bok * (pol + 20 * sk)]; fov = 26; szyb = 3; szybP = 1.2; break; }
    case "szerokoStadion": { // przeciwna strona, nisko, szeroki obiektyw — trybuna za bramką i dach w kadrze
      celD = [lerp(p[0], xB, 0.25), Math.max(2.2, p[1] * 0.7), lerp(p[2], 0, 0.3)]; // lob: kadr podnosi się za piłką
      pozD = [ogr(p[0] - sx * 16 * sk, -Math.abs(xB), Math.abs(xB)), 8 * sk + 1.5, -bok * (pol + 6 * sk)]; fov = 44; szyb = 2.4; szybP = 0.6; break; } // za akcją, patrzy ku bramce
    case "zaBramka": { // za bramką przy słupku, z poziomu murawy — siatka na pierwszym planie, bramkarz w locie (N1 @1:06, N8 @0:48, W8;
      // wzór gracza 26.12: Lech nocą, powtórka nisko zza siatki przy słupku). Kamera między tyłem siatki a bandami za bramką
      // (bandy 4,5 m za linią — ODSTEP_BAND.konce), 0,55 m nad murawą, tuż do środka od słupka: patrzy przez tył siatki na strzał
      const zSl = zs * (k.bramka.szer / 2 - 0.35);
      celD = [lerp(p[0], xB, 0.15), ogr(p[1], 0.7, 2.2), lerp(p[2], 0, 0.15)];
      pozD = [xB + sx * Math.min(k.bramka.glebokosc + 1.4, 4.1), 0.55, zSl]; fov = 48; szyb = 5; szybP = 0; break; }
    default: { // „pilkaWSiatce” 2.1.26: na wprost bramkarza — kamera przed bramką (ok. 13 m, nisko), teleobiektyw na bramkarza i
      // bramkę, tłum za bramką w tle; kadr idzie za piłką z opóźnieniem, trzyma się bramki (nie ucieka za piłką w pole)
      const zc = ogr(k.zGolu, -k.bramka.szer / 2 + 0.5, k.bramka.szer / 2 - 0.5);
      celD = [lerp(xB, p[0], 0.15), ogr(p[1], 1.0, k.bramka.wys - 0.6), lerp(zc * 0.5, p[2], 0.15)]; // bramka w kadrze, piłka wpada w jej światło
      pozD = [xB - sx * 13 * sk, 1.3, zc * 0.25]; fov = 20; szyb = 3; szybP = 0; break; }
  }
  if (ciecie || !st.ok) { st.cel = [...celD]; st.poz = [...pozD]; st.ok = true; }
  else { const a = 1 - Math.exp(-dt * szyb), b = szybP > 0 ? 1 - Math.exp(-dt * szybP) : 1;
    for (let j = 0; j < 3; j++) { st.cel[j] += (celD[j] - st.cel[j]) * a; st.poz[j] += (pozD[j] - st.poz[j]) * b; } }
  return { poz: [st.poz[0], st.poz[1], st.poz[2]], cel: [st.cel[0], st.cel[1], st.cel[2]], fov };
}

/** Klatki „dobiegu” piłki do siatki po ostatniej klatce nagrania (powtórka 2.1.24, zgłoszenie koordynatora: piłka w ujęciu 4 nad
 *  poprzeczką). Rdzeń zaraz po golu (środek piłki za linią) ustawia grę do wznowienia — piłka i ciała skaczą na środek, więc
 *  nagranie kończy się ok. 0,1–0,2 s po linii, zanim piłka doleci do siatki. Powtórka dokłada wtedy czysto obrazowy dobieg:
 *  ten sam tor (prędkość z dwóch ostatnich klatek, grawitacja), siatka łapie piłkę (tył: odbicie 0,15 i tłumienie; boki, dach),
 *  potem toczenie po murawie. Tylko obraz powtórki: rdzeń, zdarzenia, wynik i losowania bez zmian. Zwraca x, y, z (środek
 *  piłki, układ wyświetlania) dla `k` klatek po 1/60 s; pusta tablica, gdy piłka nie jest w świetle bramki. */
/** `r` — promień rysowanej piłki (zderzenia z siatką); murawa: y rdzenia ≥ r / 1,6. */
export function dobiegPilki(p0: readonly number[], p1: readonly number[], xB: number, bramka: { szer: number; wys: number; glebokosc: number }, r: number, k = 75, fps = 60): Float64Array {
  const sx = Math.sign(xB) || 1, d1 = sx * (p1[0] - xB);
  if (d1 < -1.5 || Math.abs(p1[2]) > bramka.szer / 2 + 0.3 || p1[1] > bramka.wys + 0.3) return new Float64Array(0);
  const dt = 1 / fps, wy = new Float64Array(k * 3), p = [p1[0], p1[1], p1[2]], v = [(p1[0] - p0[0]) * fps, (p1[1] - p0[1]) * fps, (p1[2] - p0[2]) * fps];
  for (let i = 0; i < k; i++) {
    v[1] -= 9.81 * dt; for (let j = 0; j < 3; j++) p[j] += v[j] * dt;
    const d = sx * (p[0] - xB), tyl = bramka.glebokosc - r - 0.25 - 0.5 * Math.max(0, Math.min(1, p[1] / bramka.wys)); // siatka ukośna: u góry płycej
    if (d > 0) {
      if (d > tyl) { p[0] = xB + sx * tyl; if (sx * v[0] > 0) { v[0] *= -0.15; v[1] *= 0.5; v[2] *= 0.5; } }
      const zb = bramka.szer / 2 - r - 0.05; if (Math.abs(p[2]) > zb) { p[2] = Math.sign(p[2]) * zb; v[2] *= -0.2; v[0] *= 0.7; }
      if (p[1] > bramka.wys - r) { p[1] = bramka.wys - r; if (v[1] > 0) v[1] *= -0.2; }
    }
    if (p[1] < r * 0.62) { p[1] = r * 0.62; if (v[1] < 0) v[1] *= -0.35; v[0] *= 0.9; v[2] *= 0.9; }
    if (d > 0) { v[0] *= 0.985; v[2] *= 0.985; } // siatka hamuje
    wy[i * 3] = p[0]; wy[i * 3 + 1] = p[1]; wy[i * 3 + 2] = p[2];
  }
  return wy;
}
