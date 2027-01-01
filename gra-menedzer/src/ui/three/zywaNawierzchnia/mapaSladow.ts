// Żywa nawierzchnia (grafika 4K) — jedna mapa śladów na całe boisko, wspólna dla trawy, sztucznej murawy, piasku i parkietu.
// Każdy odcisk (but, bosa stopa, piłka, ciało) maluje mały prostokąt tekseli; nic nie jest liczone co klatkę dla całej mapy, więc koszt nie
// zależy od rozdzielczości. Zanikanie (trawa wstaje, piasek i parkiet schną) liczy shader z czasu odcisku zapisanego w teksturze.
// Kanały (8 bitów):            R                 G                 B                       A
//   trawa, sztuczna    ugięcie x         ugięcie z         ślad trwały (do końca)   czas odcisku
//   piasek             wysokość ±8 cm    wzdłuż stopy      w poprzek stopy         czas odcisku   (G, B: położenie w ostatnim śladzie stopy; 0, 255 — inny ślad)
//   parkiet            mokro (pot)       smugi gumy        starty połysk            czas odcisku
// Powtórka: dziennik ostatnich odcisków z zawartością „przed” i „po” — cofnij(t) i odtworz(t) dają dokładnie ten sam obraz co na żywo.
// Moduł czysty (bez three i DOM, bez losowania) — test: scripts/grafika4k/nawierzchnia.ts.

const kl = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export type RodzajMapy = "trawa" | "piasek" | "parkiet";
/** Jednostka czasu w kanale A [s] (256 jednostek = jeden obrót zegara) i wiek, po którym zanikająca część jest czyszczona. */
export const ZEGAR: Record<RodzajMapy, { jedn: number; koniec: number }> = { trawa: { jedn: 0.15, koniec: 16 }, piasek: { jedn: 0.5, koniec: 85 }, parkiet: { jedn: 0.5, koniec: 85 } };
/** Tyle sekund wstecz sięga dziennik (powtórka ok. 9 s). Koniec + dziennik + czas porządków < obrót zegara, więc stary ślad oddany z dziennika nigdy nie udaje świeżego. */
export const DZIENNIK_S = 16;
/** Piasek: zakres wysokości w kanale R [m] (krok 0,6 mm). */
export const PIASEK_ZAKRES = 0.08;
/** Piasek: położenie w śladzie stopy w kanałach G (wzdłuż: początek, zakres [m]) i B (w poprzek). Liniowe, więc filtrowanie tekstury oddaje je dokładnie i shader rysuje obrys i palce ostro, choć piksel mapy ma 2–3 cm. */
export const STOPA_KOD = { u0: -0.07, du: 0.42, v0: -0.095, dv: 0.19 } as const;
/** Zanik ugięcia trawy: połowa wraca od razu (sprężystość), reszta w `tau` sekund (sucha ok. 2,5 s, mokra ok. 6 s). Ten sam wzór w GLSL (glslNacisk.ts). */
export const zanikTrawy = (wiek: number, tau: number): number => (0.5 * Math.exp(-wiek / 0.45) + 0.5 * Math.exp(-wiek / tau)) * kl((16 - wiek) / 5, 0, 1);

export interface Odcisk {
  /** odcinek (pięta → nosek, droga piłki, droga wślizgu) w metrach sceny (x, z) i promień w obu końcach */ x0: number; z0: number; x1: number; z1: number; r0: number; r1: number;
  /** kierunek ugięcia (wektor jednostkowy); 0,0 — na zewnątrz od osi odcisku */ kx: number; kz: number;
  /** trawa: siła ugięcia 0–1; piasek: głębokość [m]; parkiet: ilość potu 0–1 */ sila: number;
  /** ślad trwały 0–1 (dodawany) i jego granica (same kroki nie zrobią łysiny) */ trwale: number; granica: number;
  /** poszarpanie brzegu i smugi wzdłuż ruchu 0–1 (wślizg, starcie gumy) */ szarp?: number;
  /** piasek: bosa stopa od końca pięty (x0, z0) do czubka palców (x1, z1); 1 — lewa, −1 — prawa */ stopa?: 1 | -1; /** tylko przód stopy (bieg na palcach) */ przod?: boolean;
}

interface Wpis { t: number; x: number; y: number; w: number; h: number; o: number }
export interface Prostokat { x: number; y: number; w: number; h: number }
/** Szum stały w miejscu boiska (nie losowanie): ten sam ślad w grze i w powtórce. */
const szum = (i: number, j: number) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const szumGl = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (szum(i, j) * (1 - u) + szum(i + 1, j) * u) * (1 - v) + (szum(i, j + 1) * (1 - u) + szum(i + 1, j + 1) * u) * v; };

/** Bosa stopa 26,5 cm: [od końca pięty, do wewnątrz, drugi koniec, promień, promień na końcu, od jakiego do jakiego miejsca na długości liczyć]. Pięta, zewnętrzny brzeg śródstopia, przodostopie, duży palec, pozostałe palce. MODEL (proporcje odcisku stopy). */
const STOPA = [[0.034, 0, 0.044, -0.001, 0.031, 0.031, -1, 0.12], [0.070, -0.013, 0.150, -0.020, 0.019, 0.020, 0.03, 0.19], [0.188, 0.021, 0.172, -0.028, 0.029, 0.023, 0.11, 1], [0.236, 0.029, 0.247, 0.028, 0.014, 0.014, 0.19, 1], [0.240, 0.005, 0.216, -0.034, 0.011, 0.010, 0.17, 1]] as const;
const gladko = (v: number, a: number, b: number) => { const q = kl((v - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
/** Ściana dołka w piasku się osypuje (po wygładzeniu najwyżej ok. 40°): szerokość zbocza rośnie z głębokością. WZÓR: kąt zsypu suchego piasku 34° (wikipedia.org/wiki/Angle_of_repose), ściany krateru 35–39° (cushman.host.dartmouth.edu, rozdz. 16). */
const zbocze = (g: number) => 1.25 * g + 0.010;

export class MapaSladow {
  readonly d: Uint8Array<ArrayBuffer>; readonly H: number; /** m na teksel */ readonly mx: number; readonly my: number;
  /** prostokąty zmienione od ostatniego odbioru (do wysłania na kartę) */ readonly brudne: Prostokat[] = [];
  private readonly dz: Uint8Array; private glowa = 0; private readonly wpisy: Wpis[] = []; /** ile wpisów jest nałożonych na mapę (mniej niż wszystkie = trwa powtórka) */ private nal = 0;
  /** zmiana wysokości w prostokącie odcisku (piasek), używana ponownie */ private del = new Float32Array(1024);
  private wiersz = 0; private ulamek = 0; private readonly jedn: number; private readonly koniec: number;
  constructor(readonly rodzaj: RodzajMapy, /** półzasięg mapy [m] */ readonly zx: number, readonly zz: number, readonly W: number, o: { tau?: number; dziennikB?: number } = {}) {
    this.H = Math.max(4, Math.round((W * zz) / zx)); this.mx = (2 * zx) / W; this.my = (2 * zz) / this.H; this.d = new Uint8Array(W * this.H * 4); this.dz = new Uint8Array(o.dziennikB ?? 3_000_000);
    this.tau = o.tau ?? 2.5; this.jedn = ZEGAR[rodzaj].jedn; this.koniec = ZEGAR[rodzaj].koniec;
    const d = this.d; if (rodzaj === "trawa") for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = 128; else if (rodzaj === "piasek") for (let i = 0; i < d.length; i += 4) d[i] = 128;
  }
  /** czas powrotu trawy [s] (mokra wolniej) */ tau: number;
  get bajty(): number { return this.d.byteLength + this.dz.byteLength; }
  /** liczba odcisków w dzienniku i ile z nich leży teraz na mapie */ get stan(): { wpisy: number; nalozone: number; od: number } { return { wpisy: this.wpisy.length, nalozone: this.nal, od: this.wpisy[0]?.t ?? Infinity }; }
  private zegar(t: number): number { return Math.floor(t / this.jedn) & 255; }

  /** Odcisk w chwili `t` [s czasu meczu]. W trakcie powtórki nic nie dopisuje (ślady przychodzą z dziennika). */
  odcisk(o: Odcisk, t: number): boolean {
    if (this.nal !== this.wpisy.length) return false; if (this.rodzaj === "piasek") return this.odciskPiasku(o, t);
    const { W, H, mx, my, d } = this, z = Math.max(o.r0, o.r1) + mx;
    const x0 = kl(Math.floor((Math.min(o.x0, o.x1) - z + this.zx) / mx), 0, W), x1 = kl(Math.ceil((Math.max(o.x0, o.x1) + z + this.zx) / mx), 0, W), y0 = kl(Math.floor((Math.min(o.z0, o.z1) - z + this.zz) / my), 0, H), y1 = kl(Math.ceil((Math.max(o.z0, o.z1) + z + this.zz) / my), 0, H), w = x1 - x0, h = y1 - y0;
    if (w <= 0 || h <= 0 || w * h * 8 > this.dz.length / 4) return false;
    const wp = this.dopisz(t, x0, y0, w, h), tq = this.zegar(t), ax = o.x1 - o.x0, az = o.z1 - o.z0, l2 = ax * ax + az * az, dl = Math.sqrt(l2) || 1, ux = ax / dl, uz = az / dl, sz = o.szarp ?? 0;
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
      const px = (i + 0.5) * mx - this.zx, pz = (j + 0.5) * my - this.zz, bx = px - o.x0, bz = pz - o.z0, s = l2 > 1e-9 ? kl((bx * ax + bz * az) / l2, 0, 1) : 0, ex = bx - ax * s, ez = bz - az * s, od = Math.sqrt(ex * ex + ez * ez); let r = o.r0 + (o.r1 - o.r0) * s;
      if (sz > 0) r *= 1 - sz * 0.55 * szumGl(px * 9 + 40, pz * 9 + 40);
      let p = kl((r - od) / mx + 0.5, 0, 1); const k = (j * W + i) * 4;
      if (p <= 0) { if (d[k] === 128 && d[k + 1] === 128 && this.rodzaj === "trawa") d[k + 3] = tq; continue; } // sąsiedztwo bez ugięcia dostaje ten sam czas: gładki brzeg po filtrowaniu tekstury
      if (sz > 0) { const wp2 = -(bx - ax * s) * uz + (bz - az * s) * ux; p *= 1 - sz * 0.75 * szumGl(wp2 * 17 + 90, (px * ux + pz * uz) * 1.7 + 7); } // smugi po kołkach i gumie wzdłuż ruchu
      if (this.rodzaj === "trawa") {
        const wiek = ((tq - d[k + 3]) & 255) * this.jedn, zan = zanikTrawy(wiek, this.tau), sx = ((d[k] - 128) / 127) * zan, sy = ((d[k + 1] - 128) / 127) * zan; let nx = o.kx, nz = o.kz; if (nx === 0 && nz === 0) { const q = od || 1; nx = ex / q; nz = ez / q; }
        const m = p * kl(o.sila * 1.4, 0, 1); d[k] = Math.round(128 + 127 * kl(sx + (nx * o.sila - sx) * m, -1, 1)); d[k + 1] = Math.round(128 + 127 * kl(sy + (nz * o.sila - sy) * m, -1, 1)); d[k + 3] = tq;
        if (o.trwale > 0) { const b = d[k + 2] / 255; if (b < o.granica) d[k + 2] = Math.round(255 * Math.min(o.granica, b + o.trwale * p)); }
      } else { // parkiet
        const wiek = ((tq - d[k + 3]) & 255) * this.jedn, mok = (d[k] / 255) * Math.exp(-wiek / 28); d[k] = Math.round(255 * kl(Math.max(mok, o.sila * p), 0, 1)); d[k + 3] = tq;
        if (o.trwale > 0) { const b = d[k + 1] / 255; if (b < o.granica) d[k + 1] = Math.round(255 * Math.min(o.granica, b + o.trwale * p)); }
      }
    }
    this.domknij(wp); return true;
  }
  /** Piasek: dołek o osypanych ścianach i nieregularny wał wyrzuconego piasku; świeże dno wilgotne (ciemniejsze). Głębokość w `sila` [m]. Mapa ma 2,4–3,2 cm na piksel, więc zbocze zajmuje
   *  zawsze kilka pikseli — pionowa ściana dawała prostokąty. Ten sam ślad odciśnięty drugi raz nie pogłębia dołka (bruzda po ślizgu nie ma „paciorków”). */
  private odciskPiasku(o: Odcisk, t: number): boolean {
    const { W, H, mx, my, d } = this, g = o.sila, st = o.stopa ?? 0, ax = o.x1 - o.x0, az = o.z1 - o.z0, l2 = ax * ax + az * az, dl = Math.sqrt(l2) || 1, ux = ax / dl, uz = az / dl, zb = Math.max(zbocze(g), 1.9 * mx), zew = zb * 0.4, sk = st ? kl(dl / 0.265, 0.6, 1.5) : 1, sz = o.szarp ?? 0, rM = st ? 0.050 * sk : Math.max(o.r0, o.r1), zas = zew + 0.072;
    const z = rM + zas + mx, x0 = kl(Math.floor((Math.min(o.x0, o.x1) - z + this.zx) / mx), 0, W), x1 = kl(Math.ceil((Math.max(o.x0, o.x1) + z + this.zx) / mx), 0, W), y0 = kl(Math.floor((Math.min(o.z0, o.z1) - z + this.zz) / my), 0, H), y1 = kl(Math.ceil((Math.max(o.z0, o.z1) + z + this.zz) / my), 0, H), w = x1 - x0, h = y1 - y0;
    if (w <= 0 || h <= 0 || w * h * 8 > this.dz.length / 4) return false; const wp = this.dopisz(t, x0, y0, w, h), tq = this.zegar(t), walMax = 0.4 * g + 0.006, kod = Math.max(zew, 1.7 * mx), Z127 = 127 / PIASEK_ZAKRES, n = w * h; if (this.del.length < n) this.del = new Float32Array(n * 2); const D = this.del.fill(0, 0, n);
    for (let j = y0; j < y1; j++) for (let i = x0, k = (j * W + x0) * 4; i < x1; i++, k += 4) { if (d[k + 2] === 0) d[k + 3] = tq; // bez śladu czas nic nie znaczy, a sąsiednie piksele z jednym czasem dają gładki brzeg
      const px = (i + 0.5) * mx - this.zx, pz = (j + 0.5) * my - this.zz, bx = px - o.x0, bz = pz - o.z0, wz = bx * ux + bz * uz, wp2 = bz * ux - bx * uz, s0 = wz < 0 ? wz : wz > dl ? wz - dl : 0; if (s0 * s0 + wp2 * wp2 > (rM + zas) * (rM + zas)) continue; // poza zasięgiem wału
      let sd = 1, gl = 1; const u = wz / sk, v = (st * wp2) / sk; // sd: odległość od brzegu odcisku (w środku ujemna); u — wzdłuż, v — do wewnątrz stopy
      if (st) { for (let q = o.przod ? 2 : 0; q < 5; q++) { const c = STOPA[q]; if (u < c[6] || u > c[7]) continue; const cu = c[2] - c[0], cv = c[3] - c[1], eu = u - c[0], ev = v - c[1], f = kl((eu * cu + ev * cv) / (cu * cu + cv * cv), 0, 1), fu = eu - cu * f, fv = ev - cv * f, e = (Math.sqrt(fu * fu + fv * fv) - c[4] - (c[5] - c[4]) * f) * sk, m = Math.max(0, 0.02 - Math.abs(sd - e)); sd = Math.min(sd, e) - m * m * 12.5; } // gładkie połączenie części stopy
        gl = 1 - 0.45 * gladko(u, 0.06, 0.09) * (1 - gladko(u, 0.13, 0.16)); } // śródstopie płycej
      else { const e = Math.sqrt(s0 * s0 + wp2 * wp2); let r = o.r0 + (o.r1 - o.r0) * kl(wz / dl, 0, 1); if (sz > 0) r *= 1 - sz * 0.4 * szumGl(px * 7 + 40, pz * 7 + 40); sd = e - r; }
      if (sd > zas) continue; if (sd < kod) { d[k + 3] = tq; if (st) { d[k + 1] = Math.round(kl(1 + ((u - STOPA_KOD.u0) / STOPA_KOD.du) * 254, 1, 255)); d[k + 2] = Math.round(kl(1 + ((v - STOPA_KOD.v0) / STOPA_KOD.dv) * 253, 1, 254)); } else { d[k + 1] = 0; d[k + 2] = 255; } }
      sd += (szumGl(px * 24 + 7, pz * 24 + 7) - 0.5) * 0.010; const a = kl((zew - sd) / zb, 0, 1), m = a * a * (3 - 2 * a), stary = (d[k] - 128) / Z127, qw = (sd - zew - 0.020) / (sd < zew + 0.020 ? 0.022 : 0.026); let wys = stary + (Math.min(-g * gl, stary) - stary) * m;
      if (m < 1) { const tyl = Math.max(0, 0.55 * dl - wz) / (0.06 + Math.abs(sd)), wal = Math.exp(-qw * qw) * (1 - m); wys += g * (0.07 + 0.3 * szumGl(px * 10 + 3, pz * 10 + 3)) * (1 + 0.5 * Math.min(1, tyl)) * wal * (stary > 0 ? kl(1 - wys / walMax, 0, 1) : kl(1 + stary / (0.4 * g), 0, 1)); } // wał wyższy za stopą (odbicie wyrzuca piasek do tyłu), nie rośnie bez końca i nie usypuje się na dnie dawnego dołka
      D[(j - y0) * w + i - x0] = kl(wys, -PIASEK_ZAKRES, PIASEK_ZAKRES) - stary; }
    for (let j = 0, q = 0; j < h; j++) for (let i = 0; i < w; i++, q++) { const c = D[q], su = (i ? D[q - 1] : c) + (i < w - 1 ? D[q + 1] : c) + (j ? D[q - w] : c) + (j < h - 1 ? D[q + w] : c) - 4 * c; if (Math.abs(c) < 2e-4 && Math.abs(su) < 1e-3) continue; // gładki odczyt w shaderze rozmywa o ok. 1,4 cm — tu z góry wyostrzone o tyle samo
      const k = ((y0 + j) * W + x0 + i) * 4; d[k] = Math.round(kl(d[k] + Z127 * (c - su / 6) + (szum(x0 + i, y0 + j) - 0.5) * 0.8, 1, 255)); } // rozsianie zaokrąglenia: bez tarasów co 0,6 mm
    this.domknij(wp); return true;
  }
  /** Parkiet: wytarcie mokrego miejsca (mop, ręcznik) — pas wzdłuż odcinka. */
  wytrzyj(x0: number, z0: number, x1: number, z1: number, r: number, t: number): boolean {
    if (this.nal !== this.wpisy.length) return false;
    const { W, H, mx, my, d } = this, a = kl(Math.floor((Math.min(x0, x1) - r + this.zx) / mx), 0, W), b = kl(Math.ceil((Math.max(x0, x1) + r + this.zx) / mx), 0, W), c = kl(Math.floor((Math.min(z0, z1) - r + this.zz) / my), 0, H), e = kl(Math.ceil((Math.max(z0, z1) + r + this.zz) / my), 0, H); if (b <= a || e <= c) return false;
    const wp = this.dopisz(t, a, c, b - a, e - c), dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz;
    for (let j = c; j < e; j++) for (let i = a; i < b; i++) { const px = (i + 0.5) * mx - this.zx - x0, pz = (j + 0.5) * my - this.zz - z0, s = l2 > 1e-9 ? kl((px * dx + pz * dz) / l2, 0, 1) : 0; if (Math.hypot(px - dx * s, pz - dz * s) < r) d[(j * W + i) * 4] = 0; }
    this.domknij(wp); return true;
  }

  // —— dziennik ——
  private dopisz(t: number, x: number, y: number, w: number, h: number): Wpis {
    const n = w * h * 8; if (this.glowa + n > this.dz.length) this.glowa = 0; const o = this.glowa, kon = o + n; this.glowa = kon;
    while (this.wpisy.length) { const q = this.wpisy[0], q1 = q.o + q.w * q.h * 8; if (q.t < t - DZIENNIK_S || (q.o < kon && q1 > o)) { this.wpisy.shift(); this.nal--; } else break; } // najstarsze wpisy ustępują miejsca
    const wp: Wpis = { t, x, y, w, h, o }; this.kopiuj(wp, o, false); this.wpisy.push(wp); this.nal++; return wp;
  }
  private domknij(w: Wpis): void { this.kopiuj(w, w.o + w.w * w.h * 4, false); this.brudny(w); }
  private kopiuj(w: Wpis, o: number, naMape: boolean): void { const { W, d, dz } = this, n = w.w * 4; for (let j = 0; j < w.h; j++) { const a = ((w.y + j) * W + w.x) * 4, b = o + j * n; if (naMape) d.set(dz.subarray(b, b + n), a); else dz.set(d.subarray(a, a + n), b); } }
  private brudny(w: Prostokat): void { this.brudne.push({ x: w.x, y: w.y, w: w.w, h: w.h }); }
  /** Powtórka: zdejmuje odciski młodsze niż `t`. */ cofnij(t: number): void { while (this.nal > 0 && this.wpisy[this.nal - 1].t > t) { const w = this.wpisy[--this.nal]; this.kopiuj(w, w.o, true); this.brudny(w); } }
  /** Powtórka: nakłada odciski do chwili `t`; `Infinity` — powrót do gry. */ odtworz(t: number): void { while (this.nal < this.wpisy.length && this.wpisy[this.nal].t <= t) { const w = this.wpisy[this.nal++]; this.kopiuj(w, w.o + w.w * w.h * 4, true); this.brudny(w); } }

  /** Porządki: mapa przeglądana w 4 s czasu gry; to, co już zanikło, wraca do zera, zanim zegar (256 jednostek) zrobi pełny obrót. */
  sprzataj(t: number, dt: number): void {
    const { W, H, d } = this; this.ulamek += (H * dt) / (this.rodzaj === "trawa" ? 4 : 20); let n = Math.min(H, Math.floor(this.ulamek)); this.ulamek -= n; const tq = this.zegar(t), gran = this.koniec / this.jedn, tr = this.rodzaj === "trawa", kan = this.rodzaj === "piasek" ? 2 : 0;
    for (; n > 0; n--) { const y = this.wiersz; this.wiersz = (y + 1) % H; let a = W, b = -1;
      for (let i = 0, k = y * W * 4; i < W; i++, k += 4) { if (tr ? d[k] === 128 && d[k + 1] === 128 : d[k + kan] === 0) continue; if (((tq - d[k + 3]) & 255) < gran) continue; if (tr) d[k] = d[k + 1] = 128; else { d[k + kan] = 0; if (kan === 2) d[k + 1] = 0; } if (i < a) a = i; b = i; }
      if (b >= 0) { const p = this.brudne[this.brudne.length - 1]; if (p && p.y + p.h === y && p.h < 32) { const x1 = Math.max(p.x + p.w, b + 1); p.x = Math.min(p.x, a); p.w = x1 - p.x; p.h++; } else this.brudne.push({ x: a, y, w: b - a + 1, h: 1 }); } }
  }

  /** Odczyt w miejscu boiska (testy): ugięcie z zanikiem w chwili `t`, ślad trwały. */
  czytaj(x: number, z: number, t: number): { kx: number; kz: number; sila: number; trwale: number; r: number; g: number } {
    const i = kl(Math.floor((x + this.zx) / this.mx), 0, this.W - 1), j = kl(Math.floor((z + this.zz) / this.my), 0, this.H - 1), k = (j * this.W + i) * 4, d = this.d, wiek = ((this.zegar(t) - d[k + 3]) & 255) * this.jedn, q = zanikTrawy(wiek, this.tau), kx = ((d[k] - 128) / 127) * q, kz = ((d[k + 1] - 128) / 127) * q;
    return { kx, kz, sila: Math.hypot(kx, kz), trwale: d[k + 2] / 255, r: d[k], g: d[k + 1] };
  }
}
