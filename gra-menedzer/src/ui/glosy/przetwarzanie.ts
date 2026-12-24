// Przekształcanie głosu bazowego (wyjście modelu VITS) w głos konkretnej osoby — czysty TypeScript (Web Worker gry
// i tester w Node liczą identycznie). Etapy:
//  1. analiza wysokości (YIN na sygnale zdecymowanym do 11 kHz) i znaczniki okresów (epoki),
//  2. TD-PSOLA z przepróbkowaniem ziaren: wysokość (β), barwa/formanty (α — niezależnie od wysokości!),
//     zakres intonacji (κ — rozciąganie konturu F0 wokół średniej), melodia regionalna, jitter/shimmer (wiek, chrypka),
//     drżenie (starsi), zmienne tempo (wydłużenie końcówki: „Gooool!”),
//  3. barwa: chrypka (nasycenie + jitter/shimmer — bez dodawanego szumu), oddech (spadek widma), nosowość, EQ,
//     potem usunięcie DC, dolnoprzepustowy 9,5 kHz i bramka szumów (cisza między słowami = cyfrowa cisza),
//  4. charakter roli: nagłośnienie stadionowe (pasmo głośnika + przester + pogłos z echem od trybun), chór kibiców
//     (wiele rozstrojonych kopii z opóźnieniami), studio,
//  5. poziom: RMS do celu i limiter szczytów (bez przesterowania cyfrowego), łagodne wejście/wyjście frazy,
//  6. przepróbkowanie (sinc) do częstotliwości AudioContext urządzenia.
import { Bq, Los, miekko } from "../dzwiek/dsp";

export interface ParametryDsp {
  /** mnożnik wysokości (1 = jak model) */ ton: number;
  /** mnożnik formantów (barwa; >1 = krótszy trakt głosowy, jaśniej/młodziej) */ formant: number;
  /** zakres intonacji (1 = jak model; >1 żywiej, <1 monotonnie) */ intonacja: number;
  /** jitter (zmienność okresu, 0–0.04) */ jitter: number;
  /** shimmer (zmienność amplitudy okresów, 0–0.3) */ shimmer: number;
  /** drżenie głosu (głębokość 0–0.05, starsi) */ drzenie: number;
  chrypka: number; oddech: number; nosowosc: number;
  /** półki EQ w dB */ cialo: number; jasnosc: number; obecnosc: number;
  /** melodia regionalna */ melodia: "brak" | "slaska" | "kresowa" | "podhalanska" | "kaszubska";
  /** wydłużenie końcówki (krzyk „gooool”), 0–1 */ przeciaganie: number;
  /** charakter akustyczny */ akustyka: "zwykla" | "studio" | "stadion" | "chor" | "telefon";
  /** liczba głosów chóru (kibice) */ chor: number;
  /** krzyk (podniesienie, kompresja, nasycenie) 0–1 */ krzyk: number;
  /** ziarno (deterministyczne losowania: jitter, szum, chór) */ ziarno: number;
  /** poziom wyjściowy (RMS dBFS) */ poziomDb: number;
  /** sesja 7: nagłośnienie spikera na meczu — barwa głośników wg rodzaju i opóźnione kopie z dalszych głośników (geometria obiektu);
   *  pogłos dokłada splot z odpowiedzią impulsową obiektu w silniku (bez stałego pogłosu w DSP — inaczej pogłos liczony dwa razy) */
  pa?: { rodzaj: "pelne" | "skromne" | "megafon"; echo: { t: number; g: number }[] };
}

// ———————————————————————————— analiza wysokości ————————————————————————————
export interface Analiza { f0: Float32Array; hop: number; srednieF0: number }
/** F0 na ramkach co `hop` próbek (0 = bezdźwięczne). YIN na sygnale zdecymowanym ×2. */
export function analizaF0(x: Float32Array, sr: number): Analiza {
  const dec = 2, sr2 = sr / dec, n2 = Math.floor(x.length / dec);
  const y = new Float32Array(n2);
  const lp = new Bq(sr, "lp", sr2 * 0.42, 0.7);
  for (let i = 0, j = 0; j < n2; i++) { const v = lp.p(x[i]); if (i % dec === dec - 1) y[j++] = v; }
  const hop2 = 128, W = 384, minL = Math.floor(sr2 / 420), maxL = Math.floor(sr2 / 65);
  const ramek = Math.max(1, Math.floor((n2 - W - maxL) / hop2) + 1);
  const f0 = new Float32Array(Math.max(1, ramek));
  const d = new Float32Array(maxL + 1);
  let emax = 0; const en = new Float32Array(ramek);
  for (let r = 0; r < ramek; r++) { let e = 0; const o = r * hop2; for (let k = 0; k < W; k++) e += y[o + k] * y[o + k]; en[r] = e; if (e > emax) emax = e; }
  for (let r = 0; r < ramek; r++) {
    if (en[r] < emax * 0.002) continue;
    const o = r * hop2;
    let suma = 0; d[0] = 1;
    let najl = -1;
    for (let L = 1; L <= maxL; L++) {
      let s = 0;
      for (let k = 0; k < W; k += 2) { const t = y[o + k] - y[o + k + L]; s += t * t; } // co druga próbka — 2× szybciej, wystarcza
      suma += s; d[L] = suma > 0 ? (s * L) / suma : 1;
      if (L >= minL && d[L] < 0.18 && najl < 0) {
        // pierwszy dołek poniżej progu: zejdź do minimum lokalnego
        let LL = L; while (LL + 1 <= maxL) { let s2 = 0; for (let k = 0; k < W; k += 2) { const t = y[o + k] - y[o + k + LL + 1]; s2 += t * t; } const d2 = (s2 * (LL + 1)) / (suma + s2); if (d2 >= d[LL]) break; LL++; d[LL] = d2; suma += s2; }
        najl = LL; break;
      }
    }
    if (najl > 0) {
      // interpolacja paraboliczna
      const a = d[najl - 1] ?? d[najl], b = d[najl], c = d[najl + 1] ?? d[najl];
      const p = najl + (a - c) / (2 * (a - 2 * b + c) || 1e9);
      f0[r] = sr2 / p;
    }
  }
  // mediana 5 + usunięcie skoków oktawowych względem mediany wypowiedzi
  const v = [...f0].filter((q) => q > 0).sort((a, b) => a - b);
  const med = v.length ? v[Math.floor(v.length / 2)] : 0;
  const g = new Float32Array(f0.length);
  for (let r = 0; r < f0.length; r++) {
    const okno = [f0[r - 2], f0[r - 1], f0[r], f0[r + 1], f0[r + 2]].filter((q) => q !== undefined && q > 0) as number[];
    if (!f0[r] || okno.length < 3) { g[r] = 0; continue; }
    okno.sort((a, b) => a - b); let q = okno[Math.floor(okno.length / 2)];
    if (med && q > med * 1.7) q /= 2; else if (med && q < med / 1.7) q *= 2;
    g[r] = q;
  }
  let sl = 0, sn = 0; for (const q of g) if (q > 0) { sl += Math.log(q); sn++; }
  return { f0: g, hop: hop2 * dec, srednieF0: sn ? Math.exp(sl / sn) : 0 };
}

// ———————————————————————————— PSOLA ————————————————————————————
interface Znaczniki { poz: Int32Array; okres: Float32Array; f0: Float32Array }
function znaczniki(x: Float32Array, sr: number, a: Analiza): Znaczniki {
  const poz: number[] = [], okres: number[] = [], f0s: number[] = [];
  const bezdzw = Math.round(sr * 0.008);
  const f0w = (t: number) => { const r = Math.min(a.f0.length - 1, Math.max(0, Math.round(t / a.hop - 0.5))); return a.f0[r]; };
  let t = 0, poprzDzw = false;
  while (t < x.length) {
    const f = f0w(t);
    if (f > 0) {
      const P = sr / f;
      let c = Math.round(t);
      if (!poprzDzw) { // pierwsza epoka odcinka dźwięcznego: najsilniejszy szczyt w pierwszym okresie
        let m = -1; for (let i = c, k = Math.min(x.length - 1, Math.floor(t + P)); i <= k; i++) { const q = Math.abs(x[i]); if (q > m) { m = q; c = i; } }
      }
      poz.push(c); okres.push(P); f0s.push(f);
      // następna epoka: szczyt tego samego znaku w oknie [0.8P, 1.2P]
      const zn = x[c] >= 0 ? 1 : -1, a0 = Math.floor(c + P * 0.8), a1 = Math.min(x.length - 1, Math.floor(c + P * 1.2));
      let nn = c + P, m = -Infinity;
      for (let i = a0; i <= a1; i++) { const q = x[i] * zn; if (q > m) { m = q; nn = i; } }
      t = nn > c ? nn : c + P; poprzDzw = true;
    } else { poz.push(Math.round(t)); okres.push(bezdzw); f0s.push(0); t += bezdzw; poprzDzw = false; }
  }
  return { poz: Int32Array.from(poz), okres: Float32Array.from(okres), f0: Float32Array.from(f0s) };
}

/** Kontur melodii regionalnej: mnożnik wysokości w funkcji położenia w wypowiedzi u∈[0,1]. */
function melodia(rodz: ParametryDsp["melodia"], u: number): number {
  switch (rodz) {
    case "slaska": return 1 + 0.07 * Math.sin(Math.PI * u * 3) + (u > 0.8 ? 0.1 * Math.sin((Math.PI * (u - 0.8)) / 0.2) : 0); // śpiewna, podniesienie przed końcem
    case "kresowa": return 1 + 0.09 * Math.sin(Math.PI * u * 4.5) - 0.04 * u; // zaciąganie, falujący kontur
    case "podhalanska": return 1 + (u < 0.25 ? 0.12 * (1 - u / 0.25) : 0) - 0.05 * u; // mocne wejście (akcent inicjalny), opadanie
    case "kaszubska": return 1 + 0.05 * Math.sin(Math.PI * u * 2) + (u > 0.85 ? 0.08 : 0);
    default: return 1 - 0.06 * u; // naturalna deklinacja (opadanie wysokości ku końcowi)
  }
}

/** TD-PSOLA z przepróbkowaniem ziaren (formanty niezależnie od wysokości) i zmiennym tempem. */
export function psola(x: Float32Array, sr: number, a: Analiza, p: { ton: number; formant: number; intonacja: number; jitter: number; shimmer: number; drzenie: number; melodia: ParametryDsp["melodia"]; przeciaganie: number; ziarno: number; tempo?: number; opoznienie?: number }): Float32Array {
  const z = znaczniki(x, sr, a);
  const los = new Los(p.ziarno >>> 0);
  const n = x.length, M = z.poz.length;
  if (!M) return x.slice();
  const sred = a.srednieF0 || 120;
  const tempo = p.tempo ?? 1;
  // rozciąganie czasu: 1/tempo, a w końcówce (ostatnie 30% fonacji) dodatkowe przeciąganie
  let ostatniDzw = n; for (let i = M - 1; i >= 0; i--) if (z.f0[i] > 0) { ostatniDzw = z.poz[i]; break; }
  const rozc = (ta: number) => {
    let s = 1 / tempo;
    if (p.przeciaganie > 0 && ta > ostatniDzw - sr * 0.45 && ta <= ostatniDzw) s *= 1 + p.przeciaganie * 2.2;
    return s;
  };
  const maxOut = Math.ceil(n * (1 / tempo) * (1 + p.przeciaganie * 2.5) + sr * 0.3 + (p.opoznienie ?? 0));
  const y = new Float32Array(maxOut), w = new Float32Array(maxOut);
  let ts = Math.max(0, p.opoznienie ?? 0), ta = 0, i = 0;
  const fazaDrz = los.f() * 6.28, drzHz = 4.5 + los.f() * 2;
  const alfa = p.formant;
  while (ta < n && ts < maxOut - 1) {
    while (i + 1 < M && Math.abs(z.poz[i + 1] - ta) < Math.abs(z.poz[i] - ta)) i++;
    const c = z.poz[i], P = z.okres[i], f = z.f0[i];
    let Pp = P;
    let g = 1;
    if (f > 0) {
      const u = c / n;
      let cel = sred * p.ton * Math.pow(f / sred, p.intonacja) * melodia(p.melodia, u);
      cel *= 1 + p.jitter * los.g() + p.drzenie * Math.sin(fazaDrz + (2 * Math.PI * drzHz * ts) / sr);
      Pp = sr / Math.max(50, Math.min(600, cel));
      g = 1 + p.shimmer * los.g();
    }
    // ziarno: okno Hanna o połowie długości L w dziedzinie wyjścia; wejście czytane z krokiem α (przesunięcie formantów)
    const L = Math.max(8, Math.round(Math.max(Pp, Math.min(P, Pp * 1.6)))) ;
    const t0 = Math.round(ts);
    for (let k = -L; k <= L; k++) {
      const o = t0 + k; if (o < 0 || o >= maxOut) continue;
      const pos = c + k * alfa; const i0 = Math.floor(pos); if (i0 < 0 || i0 + 1 >= n) continue;
      const fr = pos - i0, v = x[i0] + (x[i0 + 1] - x[i0]) * fr;
      const okn = 0.5 + 0.5 * Math.cos((Math.PI * k) / (L + 1));
      y[o] += v * okn * g; w[o] += okn;
    }
    ts += Pp;
    ta += Pp / rozc(ta) * (f > 0 ? 1 : 1);
  }
  const dl = Math.min(maxOut, Math.round(ts) + 1);
  const out = new Float32Array(dl);
  for (let k = 0; k < dl; k++) out[k] = w[k] > 0.15 ? y[k] / w[k] : y[k] / 0.15 * (w[k] / 0.15);
  return out;
}

// ———————————————————————————— barwa i akustyka ————————————————————————————
function obwiednia(x: Float32Array, sr: number, ms = 12): Float32Array {
  const e = new Float32Array(x.length), k = 1 - Math.exp(-1 / ((ms / 1000) * sr)); let s = 0;
  for (let i = 0; i < x.length; i++) { s += k * (Math.abs(x[i]) - s); e[i] = s; }
  return e;
}
function barwa(x: Float32Array, sr: number, p: ParametryDsp): Float32Array {
  // ŻADNEGO dodawanego szumu (szelest słychać na telefonie w każdej pauzie). Chrypka = barwa: miękkie nasycenie
  // (szorstkie wyższe harmoniczne), przygaszone pasmo obecności, więcej jittera/shimmera (w PSOLA). Oddech = barwa:
  // słabsze wyższe harmoniczne (łagodny spadek widma), lekko więcej dołu.
  const nPeak = new Bq(sr, "peak", 260, 1.4, 7 * p.nosowosc), nNotch = new Bq(sr, "peak", 950, 1.3, -9 * p.nosowosc), nWys = new Bq(sr, "highshelf", 3200, 0.7, -4 * p.nosowosc);
  const cialo = new Bq(sr, "lowshelf", 220, 0.7, p.cialo + 1.5 * p.oddech), jasn = new Bq(sr, "highshelf", 4200, 0.7, p.jasnosc - 4 * p.oddech), obec = new Bq(sr, "peak", 2900, 1.1, p.obecnosc - 2 * p.chrypka);
  const chrPk = new Bq(sr, "peak", 1300, 0.9, 2.5 * p.chrypka);
  const przester = 1 + p.chrypka * 2.2;
  for (let i = 0; i < x.length; i++) {
    let v = x[i];
    if (p.chrypka > 0.01) v = chrPk.p(miekko(v * przester) / przester * (1 + p.chrypka * 0.4));
    if (p.nosowosc > 0.01) v = nWys.p(nNotch.p(nPeak.p(v)));
    v = obec.p(jasn.p(cialo.p(v)));
    x[i] = v;
  }
  return x;
}

/** Usunięcie składowej stałej i infradźwięków (filtr 1. rzędu ~30 Hz) — bez stuków na granicach fraz. */
function bezDC(x: Float32Array, sr: number): Float32Array {
  const R = Math.exp(-2 * Math.PI * 30 / sr); let px = 0, py = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i] - px + R * py; px = x[i]; py = v; x[i] = v; }
  return x;
}
/** Dolnoprzepustowy 4. rzędu (model 22 kHz nie ma treści powyżej ~9–10 kHz, wyżej byłby tylko syk). */
function dolnoprzepustowy(x: Float32Array, sr: number, f: number): Float32Array {
  if (f >= sr * 0.49) return x;
  const a = new Bq(sr, "lp", f, 0.54), b = new Bq(sr, "lp", f, 1.31);
  for (let i = 0; i < x.length; i++) x[i] = b.p(a.p(x[i]));
  return x;
}
/** Bramka szumów / ekspander: poziom RMS (5 ms) względem poziomu mowy frazy; poniżej progu wzmocnienie
 *  spada stromo (1:5), 12 dB niżej do zera. Z wyprzedzeniem 6 ms (nie ucina nagłosów) i podtrzymaniem 40 ms
 *  (nie ucina wygłosów „s”, „ś”, „f”). */
export function bramka(x: Float32Array, sr: number, progDb = -38): Float32Array {
  const n = x.length; if (!n) return x;
  let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(x[i]));
  let s = 0, c = 0; for (let i = 0; i < n; i++) if (Math.abs(x[i]) > m * 0.05) { s += x[i] * x[i]; c++; }
  const mowa = Math.sqrt(s / Math.max(1, c)) || 1e-9;
  const prog = mowa * Math.pow(10, progDb / 20), zero = prog * Math.pow(10, -12 / 20);
  const kr = 1 - Math.exp(-1 / (sr * 0.005));
  const e = new Float32Array(n); let a = 0;
  for (let i = 0; i < n; i++) { a += kr * (x[i] * x[i] - a); e[i] = Math.sqrt(a); }
  const wyp = Math.round(sr * 0.006), trzym = Math.round(sr * 0.04);
  const atak = 1 - Math.exp(-1 / (sr * 0.002)), zw = 1 - Math.exp(-1 / (sr * 0.025));
  // cel wzmocnienia w każdej próbce (maksimum poziomu w oknie [i − podtrzymanie, i + wyprzedzenie])
  const cel = new Float32Array(n);
  let ost = -1e9;
  for (let i = 0; i < n; i++) {
    const j = Math.min(n - 1, i + wyp);
    if (e[j] >= prog) ost = j;
    let lv = e[j]; if (j - ost <= trzym + wyp) lv = Math.max(lv, prog);
    cel[i] = lv >= prog ? 1 : lv <= zero ? 0 : Math.pow(lv / prog, 4); // ekspansja 1:5 między progiem a zerem
  }
  let g = 0;
  for (let i = 0; i < n; i++) { const t = cel[i]; g += (t > g ? atak : zw) * (t - g); x[i] *= g; }
  return x;
}

/** Przepróbkowanie wysokiej jakości (okienkowany sinc, okno Kaisera β=8, 24 przejścia przez zero na stronę) —
 *  odtwarzacz dostaje bufor w częstotliwości AudioContext (Safari przepróbkowuje liniowo → aliasy = syk). */
export function przeprobkuj(x: Float32Array, srWe: number, srWy: number): Float32Array {
  if (!srWy || Math.abs(srWe - srWy) < 1) return x;
  const r = srWy / srWe, fc = Math.min(1, r) * 0.94, ZC = 24, OS = 256;
  const pol = Math.ceil(ZC / fc);
  const I0 = (v: number) => { let s = 1, t = 1; for (let k = 1; k < 30; k++) { t *= (v / (2 * k)) ** 2; s += t; } return s; };
  const beta = 8, i0b = I0(beta);
  const tab = new Float32Array(pol * OS + 2);
  for (let k = 0; k < tab.length; k++) {
    const t = k / OS; // odległość w próbkach wejścia
    const u = t / pol; const w = u >= 1 ? 0 : I0(beta * Math.sqrt(1 - u * u)) / i0b;
    const a = Math.PI * fc * t; tab[k] = (t === 0 ? 1 : Math.sin(a) / a) * fc * w;
  }
  const n = Math.floor(x.length * r), y = new Float32Array(n);
  for (let j = 0; j < n; j++) {
    const t = j / r, c = Math.floor(t);
    let s = 0;
    for (let i = c - pol + 1; i <= c + pol; i++) {
      if (i < 0 || i >= x.length) continue;
      const d = Math.abs(t - i) * OS, k = d | 0; if (k >= tab.length - 1) continue;
      const fr = d - k; s += x[i] * (tab[k] + (tab[k + 1] - tab[k]) * fr);
    }
    y[j] = s;
  }
  return y;
}

/** Pogłos Schroedera/Freeverb (8 grzebieni + 4 wszechprzepustowe) z echem od trybun; część „mokra” skalowana
 *  względem suchej (mokro = stosunek RMS), więc pogłos nigdy nie zagłusza słów. */
function poglos(x: Float32Array, sr: number, rt60: number, mokro: number, echo: { t: number; g: number }[], ogon = 1.0): Float32Array {
  const dodatek = Math.ceil(sr * (rt60 * 0.8 * ogon + (echo.length ? echo[echo.length - 1].t : 0)));
  const n = x.length + dodatek;
  const skala = sr / 44100;
  const grz = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map((d) => Math.round(d * skala * 1.6));
  const wsz = [556, 441, 341, 225].map((d) => Math.round(d * skala));
  const bufG = grz.map((d) => new Float32Array(d)), idxG = grz.map(() => 0), lpG = grz.map(() => 0);
  const bufW = wsz.map((d) => new Float32Array(d)), idxW = wsz.map(() => 0);
  const fb = grz.map((d) => Math.pow(10, (-3 * d) / (sr * rt60)));
  const tl = 0.4; // tłumienie wysokich w ogonie
  const pred = Math.round(sr * 0.025); // opóźnienie wstępne (odległość do najbliższych trybun)
  const mok = new Float32Array(n), ech = new Float32Array(n);
  for (const e of echo) { const d = Math.round(e.t * sr), lp = new Bq(sr, "lp", 3000, 0.7); for (let i = 0; i < x.length && i + d < n; i++) ech[i + d] += lp.p(x[i]) * e.g; }
  for (let i = 0; i < n; i++) {
    const wej = (i >= pred && i - pred < x.length ? x[i - pred] : 0) + ech[i] * 0.5;
    let s = 0;
    for (let c = 0; c < grz.length; c++) {
      const b = bufG[c], j = idxG[c], o = b[j];
      lpG[c] = o * (1 - tl) + lpG[c] * tl;
      b[j] = wej + lpG[c] * fb[c]; idxG[c] = j + 1 === b.length ? 0 : j + 1; s += o;
    }
    for (let c = 0; c < wsz.length; c++) {
      const b = bufW[c], j = idxW[c], o = b[j];
      const v = -s + o; b[j] = s + o * 0.5; idxW[c] = j + 1 === b.length ? 0 : j + 1; s = v;
    }
    mok[i] = s;
  }
  let rs = 0, rm = 0; for (let i = 0; i < x.length; i++) rs += x[i] * x[i]; for (let i = 0; i < n; i++) rm += mok[i] * mok[i];
  const g = rm > 0 ? mokro * Math.sqrt(rs / rm * (n / Math.max(1, x.length))) : 0;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = (i < x.length ? x[i] : 0) + mok[i] * g + ech[i];
  return out;
}

function glosnik(x: Float32Array, sr: number, naped: number): Float32Array {
  // nagłośnienie stadionowe: tuba głośnika (pasmo 280–5500 Hz, rezonans ~1.8 kHz), lekki przester końcówki mocy
  const hp = new Bq(sr, "hp", 280, 0.8), hp2 = new Bq(sr, "hp", 280, 0.8), lp = new Bq(sr, "lp", 5500, 0.8), lp2 = new Bq(sr, "lp", 5500, 0.8), rez = new Bq(sr, "peak", 1800, 1.5, 5);
  for (let i = 0; i < x.length; i++) x[i] = miekko(rez.p(lp2.p(lp.p(hp2.p(hp.p(x[i]))))) * naped) / Math.min(naped, 2);
  return x;
}
/** Barwa nagłośnienia (MODEL — typowe pasma przetworników, nie pomiar konkretnego obiektu):
 *  pełne — kolumny / zestawy szerokopasmowe ~120 Hz–9 kHz, lekko; skromne — głośniki tubowe na słupach ~400 Hz–4,5 kHz z rezonansem tuby
 *  ~2,2 kHz i przesterem taniej końcówki; megafon — ręczna tuba ~500 Hz–3,2 kHz, mocny przester. Plus opóźnione kopie z dalszych głośników. */
function naglosnienie(x: Float32Array, sr: number, pa: NonNullable<ParametryDsp["pa"]>): Float32Array {
  const [fh, fl, fr, gr, naped] = pa.rodzaj === "pelne" ? [120, 9000, 2500, 2, 1.05] : pa.rodzaj === "skromne" ? [400, 4500, 2200, 7, 1.5] : [500, 3200, 1800, 6, 2.2];
  const hp = new Bq(sr, "hp", fh, 0.8), hp2 = new Bq(sr, "hp", fh, 0.8), lp = new Bq(sr, "lp", fl, 0.8), lp2 = new Bq(sr, "lp", fl, 0.8), rez = new Bq(sr, "peak", fr, 1.4, gr);
  for (let i = 0; i < x.length; i++) x[i] = miekko(rez.p(lp2.p(lp.p(hp2.p(hp.p(x[i]))))) * naped) / Math.min(naped, 2);
  if (!pa.echo.length) return x;
  const ost = pa.echo[pa.echo.length - 1].t, y = new Float32Array(x.length + Math.ceil(sr * (ost + 0.05)));
  y.set(x);
  for (const e of pa.echo) { const d = Math.round(e.t * sr), lpe = new Bq(sr, "lp", 3500, 0.7); for (let i = 0; i < x.length; i++) y[i + d] += lpe.p(x[i]) * e.g; } // dalszy głośnik: ciszej i ciemniej (powietrze)
  return y;
}
function telefon(x: Float32Array, sr: number): Float32Array {
  const hp = new Bq(sr, "hp", 320, 0.8), lp = new Bq(sr, "lp", 3400, 0.8), lp2 = new Bq(sr, "lp", 3400, 0.8);
  for (let i = 0; i < x.length; i++) x[i] = miekko(lp2.p(lp.p(hp.p(x[i]))) * 1.4);
  return x;
}

/** Krzyk: kompresja (więcej energii w samogłoskach), nasycenie, podbicie 1–3 kHz. */
function krzyk(x: Float32Array, sr: number, k: number): Float32Array {
  const env = obwiednia(x, sr, 30); let m = 0; for (const e of env) if (e > m) m = e;
  const pk = new Bq(sr, "peak", 2000, 0.9, 5 * k);
  for (let i = 0; i < x.length; i++) {
    // kompresja ~1:1.4 przy k=1 — tylko w mowie: poniżej 10% obwiedni wzmocnienie wraca do 1 (cisza nie jest podbijana)
    const rel = env[i] / (m || 1), gk = Math.min(3, Math.pow(Math.max(0.1, rel), -0.3 * k));
    const gain = 1 + (gk - 1) * Math.min(1, rel / 0.1);
    x[i] = pk.p(miekko(x[i] * gain * (1 + 0.6 * k)) * 0.8);
  }
  return x;
}

/** Poziom: RMS części dźwięcznej do celu, potem limiter szczytów (−1 dBFS) z wygładzaniem wzmocnienia. */
export function poziom(x: Float32Array, sr: number, rmsDb: number): Float32Array {
  let s = 0, c = 0; let m = 0;
  for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > m) m = a; }
  for (let i = 0; i < x.length; i++) if (Math.abs(x[i]) > m * 0.05) { s += x[i] * x[i]; c++; }
  const r = Math.sqrt(s / Math.max(1, c)) || 1e-6;
  const g = Math.pow(10, rmsDb / 20) / r;
  const lim = 0.891, atak = Math.round(sr * 0.002), zw = Math.exp(-1 / (sr * 0.06));
  // wzmocnienie potrzebne w każdej próbce, potem minimum w oknie wyprzedzenia i wygładzenie
  const pot = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i] * g); pot[i] = a > lim ? lim / a : 1; }
  let gw = 1; const out = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) {
    let mi = 1; for (let k = 0; k <= atak && i + k < x.length; k += 4) mi = Math.min(mi, pot[i + k]);
    gw = mi < gw ? mi : 1 - (1 - gw) * zw + 0 * mi; if (gw > 1) gw = 1;
    let v = x[i] * g * gw; if (v > lim) v = lim; else if (v < -lim) v = -lim; // twarde zabezpieczenie (rzadko działa)
    out[i] = v;
  }
  // łagodne wejście/wyjście (bez trzasków)
  const f = Math.min(out.length >> 1, Math.round(sr * 0.006));
  for (let i = 0; i < f; i++) { const u = i / f; out[i] *= u; out[out.length - 1 - i] *= u; }
  return out;
}

/** Pełny łańcuch: wyjście modelu → głos osoby (mono, ta sama częstotliwość próbkowania).
 *  `sucha` = długość bez ogona pogłosu (następna fraza może zacząć się, gdy ogon jeszcze wybrzmiewa). */
export function przetworzGlos(x: Float32Array, sr: number, p: ParametryDsp, srWy = sr): { pcm: Float32Array; sucha: number } {
  x = bezDC(x.slice(), sr);
  const a = analizaF0(x, sr);
  let y: Float32Array;
  if (p.akustyka === "chor" && p.chor > 1) {
    // chór: N kopii z własną wysokością, barwą, opóźnieniem i głośnością (różni ludzie na trybunie)
    const los = new Los((p.ziarno ^ 0x2545f491) >>> 0);
    const kopie: Float32Array[] = [];
    for (let v = 0; v < p.chor; v++) {
      const wyzszy = v % 4 === 3; // co czwarty wyżej (młodzi, kobiety na trybunie)
      const ton = p.ton * (wyzszy ? 1.4 + los.f() * 0.1 : 0.94 + los.f() * 0.12);
      kopie.push(psola(x, sr, a, { ...p, ton, formant: p.formant * (wyzszy ? 1.1 : 0.94 + los.f() * 0.1), intonacja: 0.55, jitter: 0.015, shimmer: 0.1, przeciaganie: p.przeciaganie, ziarno: p.ziarno + v * 7919, tempo: 1, opoznienie: v === 0 ? 0 : Math.round(los.f() * sr * 0.03) }));
    }
    const dl = Math.max(...kopie.map((k) => k.length));
    y = new Float32Array(dl);
    kopie.forEach((k, v) => { const g = v === 0 ? 1 : 0.45 + 0.4 * ((v * 0.6180339) % 1); for (let i = 0; i < k.length; i++) y[i] += k[i] * g; });
  } else {
    y = psola(x, sr, a, p);
  }
  if (p.krzyk > 0.02) y = krzyk(y, sr, p.krzyk);
  y = barwa(y, sr, p);
  y = bramka(dolnoprzepustowy(bezDC(y, sr), sr, 9500), sr); // sucha mowa: cisza między słowami = cyfrowa cisza
  const sucha = y.length;
  switch (p.akustyka) {
    case "stadion": y = p.pa ? naglosnienie(y, sr, p.pa) : poglos(glosnik(y, sr, 1.2), sr, 2.2, 0.35, [{ t: 0.21, g: 0.2 }, { t: 0.47, g: 0.08 }]); break; // bez obiektu (test, menu): stały pogłos i echo od trybuny naprzeciw
    case "chor": y = poglos(y, sr, 1.6, 0.3, [{ t: 0.23, g: 0.1 }]); break;
    case "studio": y = poglos(y, sr, 0.3, 0.06, [], 0.5); break;
    case "telefon": y = telefon(y, sr); break;
    default: break;
  }
  if (p.akustyka !== "stadion" && p.akustyka !== "chor") y = bramka(y, sr, -46); // ogon studia też do zera
  const pcm = poziom(y, sr, p.poziomDb);
  if (srWy === sr) return { pcm, sucha };
  return { pcm: przeprobkuj(pcm, sr, srWy), sucha: Math.round(sucha * srWy / sr) };
}

/** WAV (PCM 16 bit, mono) — do testera i diagnostyki. */
export function doWav(x: Float32Array, sr: number): Uint8Array {
  const b = new ArrayBuffer(44 + x.length * 2), v = new DataView(b);
  const s = (o: number, t: string) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  s(0, "RIFF"); v.setUint32(4, 36 + x.length * 2, true); s(8, "WAVE"); s(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, "data"); v.setUint32(40, x.length * 2, true);
  for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, Math.max(-32767, Math.min(32767, Math.round(x[i] * 32767))), true);
  return new Uint8Array(b);
}
