// Własny herb gracza — SILNIK obróbki (łatka 2.0.0). Ten sam schemat co nasz proces herbów (A→Z), przeniesiony do przeglądarki:
//   scripts/herby-obce/wytnij.py (bez_tla, przetworz) · scripts/wojewodztwa/herby.py (wytnij, _premul_resize)
//   scripts/oryginaly/wytnij_tlo.py (biel, kolor, zalewanie, grabcut, wykoncz) · scripts/herby-audyt-tla/audyt.py (ocena)
//   scripts/herby-audyt-tla/popraw_krawedzie.py · scripts/herby-brakujace/dopisz.py (obrob: kolejność, kadr dużych źródeł)
// Mapa krok po kroku: src/engine/herbWlasny/README.md.
//
// ZASADY TEGO PLIKU (ważne):
//  • `silnikHerbu` jest SAMOWYSTARCZALNĄ funkcją-fabryką: bez importów i bez odwołań do czegokolwiek spoza swojego ciała.
//    Web Worker dostaje jej tekst (`silnikHerbu.toString()`) — dzięki temu działa w paczce Metro bez osobnego pliku workera.
//    Dlatego w środku: bez klas, async, for…of, spread, destrukturyzacji (Babel wstawiłby helpery spoza funkcji).
//  • Czysta arytmetyka na RGBA (Uint8ClampedArray) — ten sam kod w workerze, w wątku głównym (zapas) i w testerze Node.
//  • Prywatność: zero sieci. Obraz nigdy nie opuszcza urządzenia.

export interface ObrazRGBA { w: number; h: number; d: Uint8ClampedArray }
/** Pociągnięcie pędzla: x, y w ułamkach obrazu roboczego (0–1), r w ułamkach dłuższego boku; usun = „usuń obszar”, inaczej „przywróć”. */
export interface PociagniecieHerbu { x: number; y: number; r: number; usun: boolean }
export interface OpcjeHerbu {
  /** 0–100, domyślnie 50: progi tła (biel 226/200, kolor 50, zalewanie 48 — wartości procesu przy 50) */ tolerancja?: number;
  /** obrót w stopniach (po wycięciu tła) */ obrot?: number;
  /** wielkość herbu w kadrze 0,6–1 (1 = jak oryginały: 256 px + 2% marginesu) */ skala?: number;
  pedzel?: PociagniecieHerbu[];
  /** bok docelowy (dłuższy bok herbu bez marginesu) — jak herby.wytnij: 256 */ bok?: number;
  /** wymuszona metoda tła (testy, diagnostyka) */ metoda?: string;
  /** bez wzmocnień (kontrast, wyostrzanie, zwężanie rozmytej krawędzi) — punkt odniesienia w testach */ surowy?: boolean;
}
export interface WynikHerbu {
  obraz: ObrazRGBA; maska: ObrazRGBA; metoda: string; opisMetody: string; ostrzezenia: string[];
  metryki: Record<string, number>; czasy: Record<string, number>;
}
export type PostepHerbu = (etap: string, ulamek: number) => void;
export interface SesjaHerbu { w: number; h: number; przetworz(o: OpcjeHerbu, postep?: PostepHerbu): WynikHerbu }
export interface OcenaHerbu { rogi: number; ramka: number; pokrycie: number; przezroczyste: number; jednolitosc?: number; jasnaGranica?: number; jasnaGlab?: number; wady: string[] }
export interface SilnikHerbu {
  sesja(src: ObrazRGBA): SesjaHerbu;
  ocena(img: ObrazRGBA): OcenaHerbu;
  skaluj(img: ObrazRGBA, nw: number, nh: number): ObrazRGBA;
  ostrosc(img: ObrazRGBA): number;
  kontrast(img: ObrazRGBA): number;
  ETAPY: string[];
}

export function silnikHerbu(): SilnikHerbu {
  var ROB_MAX = 640; // bok roboczy: 2,5× nadpróbkowanie względem 256 px wyniku (proces: render SVG 512 px → 96–256 px)
  var ROB_MIN = 512; // małe źródła powiększane przed wycięciem (logotypy.py: „2× większy przed wycięciem, krawędź miękka”)
  var ETAPY = ["Wczytuję…", "Rozpoznaję tło…", "Wycinam tło…", "Wygładzam krawędzie…", "Wyostrzam…", "Kadruję…", "Gotowe"];

  function teraz(): number { return typeof performance !== "undefined" && performance.now ? performance.now() : Date.now(); }
  function ogr(v: number, a: number, b: number): number { return v < a ? a : v > b ? b : v; }

  // ─────────────── skalowanie z premultiplikacją alfy (herby.py: _premul_resize, Lanczos) ───────────────
  interface ObrazF { w: number; h: number; f: Float32Array } // premultiplikowane RGB + A, 0–255
  function sinc(x: number): number { if (x === 0) return 1; x *= Math.PI; return Math.sin(x) / x; }
  function lanczos3(x: number): number { return x > -3 && x < 3 ? sinc(x) * sinc(x / 3) : 0; }
  function wagi(src: number, dst: number) {
    var sk = dst / src, fs = sk < 1 ? sk : 1, sup = 3 / fs;
    var maxN = Math.ceil(sup) * 2 + 2;
    var start = new Int32Array(dst), ile = new Int32Array(dst), w = new Float32Array(dst * maxN);
    for (var i = 0; i < dst; i++) {
      var c = (i + 0.5) / sk - 0.5;
      var a = Math.max(0, Math.ceil(c - sup)), b = Math.min(src - 1, Math.floor(c + sup));
      var s = 0, k = 0;
      for (var j = a; j <= b && k < maxN; j++) { var v = lanczos3((j - c) * fs); w[i * maxN + k] = v; s += v; k++; }
      if (s !== 0) for (var q = 0; q < k; q++) w[i * maxN + q] /= s;
      start[i] = a; ile[i] = k;
    }
    return { start: start, ile: ile, w: w, maxN: maxN };
  }
  function doF(img: ObrazRGBA): ObrazF {
    var n = img.w * img.h, f = new Float32Array(n * 4), d = img.d;
    for (var i = 0; i < n; i++) {
      var a = d[i * 4 + 3], m = a / 255;
      f[i * 4] = d[i * 4] * m; f[i * 4 + 1] = d[i * 4 + 1] * m; f[i * 4 + 2] = d[i * 4 + 2] * m; f[i * 4 + 3] = a;
    }
    return { w: img.w, h: img.h, f: f };
  }
  function zF(o: ObrazF): ObrazRGBA {
    var n = o.w * o.h, d = new Uint8ClampedArray(n * 4), f = o.f;
    for (var i = 0; i < n; i++) {
      var a = ogr(f[i * 4 + 3], 0, 255);
      if (a > 0.5) { var m = 255 / a; d[i * 4] = f[i * 4] * m + 0.5; d[i * 4 + 1] = f[i * 4 + 1] * m + 0.5; d[i * 4 + 2] = f[i * 4 + 2] * m + 0.5; }
      d[i * 4 + 3] = a + 0.5;
    }
    return { w: o.w, h: o.h, d: d };
  }
  function skalujF(src: ObrazF, nw: number, nh: number): ObrazF {
    var w = src.w, h = src.h, f = src.f, tmp: Float32Array, out: Float32Array, x: number, y: number, k: number, c: number;
    if (nw === w) tmp = f;
    else {
      tmp = new Float32Array(nw * h * 4); var X = wagi(w, nw);
      for (y = 0; y < h; y++) for (x = 0; x < nw; x++) {
        var r = 0, g = 0, b = 0, a = 0, s0 = X.start[x], o0 = x * X.maxN;
        for (k = 0; k < X.ile[x]; k++) { var wt = X.w[o0 + k], p = (y * w + s0 + k) * 4; r += f[p] * wt; g += f[p + 1] * wt; b += f[p + 2] * wt; a += f[p + 3] * wt; }
        c = (y * nw + x) * 4; tmp[c] = r; tmp[c + 1] = g; tmp[c + 2] = b; tmp[c + 3] = a;
      }
    }
    if (nh === h) out = tmp;
    else {
      out = new Float32Array(nw * nh * 4); var Y = wagi(h, nh);
      for (y = 0; y < nh; y++) {
        var s1 = Y.start[y], o1 = y * Y.maxN;
        for (x = 0; x < nw; x++) {
          var r2 = 0, g2 = 0, b2 = 0, a2 = 0;
          for (k = 0; k < Y.ile[y]; k++) { var wt2 = Y.w[o1 + k], p2 = ((s1 + k) * nw + x) * 4; r2 += tmp[p2] * wt2; g2 += tmp[p2 + 1] * wt2; b2 += tmp[p2 + 2] * wt2; a2 += tmp[p2 + 3] * wt2; }
          c = (y * nw + x) * 4; out[c] = r2; out[c + 1] = g2; out[c + 2] = b2; out[c + 3] = a2;
        }
      }
    }
    // Lanczos ma ujemne płaty: alfa w [0,255], kolor premultiplikowany nie większy od alfy
    var n = nw * nh;
    for (var i = 0; i < n; i++) {
      var al = ogr(out[i * 4 + 3], 0, 255); out[i * 4 + 3] = al;
      out[i * 4] = ogr(out[i * 4], 0, al); out[i * 4 + 1] = ogr(out[i * 4 + 1], 0, al); out[i * 4 + 2] = ogr(out[i * 4 + 2], 0, al);
    }
    return { w: nw, h: nh, f: out };
  }
  function skaluj(img: ObrazRGBA, nw: number, nh: number): ObrazRGBA { return zF(skalujF(doF(img), nw, nh)); }

  // ─────────────── rozmycie (Gauss: jądro dla małych σ, 3× okno ruchome dla dużych) ───────────────
  function rozmyj(pl: Float32Array, w: number, h: number, sigma: number): Float32Array {
    if (sigma < 0.3) return pl;
    var tmp = new Float32Array(pl.length), x: number, y: number, k: number;
    if (sigma < 2.2) {
      var R = Math.ceil(sigma * 3), jadro = new Float32Array(R * 2 + 1), s = 0;
      for (k = -R; k <= R; k++) { jadro[k + R] = Math.exp(-(k * k) / (2 * sigma * sigma)); s += jadro[k + R]; }
      for (k = 0; k < jadro.length; k++) jadro[k] /= s;
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        var v = 0; for (k = -R; k <= R; k++) { var xx = x + k; xx = xx < 0 ? 0 : xx >= w ? w - 1 : xx; v += pl[y * w + xx] * jadro[k + R]; }
        tmp[y * w + x] = v;
      }
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        var v2 = 0; for (k = -R; k <= R; k++) { var yy = y + k; yy = yy < 0 ? 0 : yy >= h ? h - 1 : yy; v2 += tmp[yy * w + x] * jadro[k + R]; }
        pl[y * w + x] = v2;
      }
      return pl;
    }
    var n = 3, wI = Math.sqrt((12 * sigma * sigma) / n + 1), wl = Math.floor(wI); if (wl % 2 === 0) wl--;
    var m = Math.round((12 * sigma * sigma - n * wl * wl - 4 * n * wl - 3 * n) / (-4 * wl - 4));
    for (var it = 0; it < n; it++) {
      var r = ((it < m ? wl : wl + 2) - 1) / 2;
      oknoH(pl, tmp, w, h, r); oknoV(tmp, pl, w, h, r);
    }
    return pl;
  }
  function oknoH(src: Float32Array, dst: Float32Array, w: number, h: number, r: number) {
    var inv = 1 / (2 * r + 1);
    for (var y = 0; y < h; y++) {
      var o = y * w, val = 0, k: number;
      for (k = -r; k <= r; k++) val += src[o + (k < 0 ? 0 : k >= w ? w - 1 : k)];
      for (var x = 0; x < w; x++) {
        dst[o + x] = val * inv;
        var p = x + r + 1, q = x - r; p = p >= w ? w - 1 : p; q = q < 0 ? 0 : q;
        val += src[o + p] - src[o + q];
      }
    }
  }
  function oknoV(src: Float32Array, dst: Float32Array, w: number, h: number, r: number) {
    var inv = 1 / (2 * r + 1);
    for (var x = 0; x < w; x++) {
      var val = 0, k: number;
      for (k = -r; k <= r; k++) val += src[(k < 0 ? 0 : k >= h ? h - 1 : k) * w + x];
      for (var y = 0; y < h; y++) {
        dst[y * w + x] = val * inv;
        var p = y + r + 1, q = y - r; p = p >= h ? h - 1 : p; q = q < 0 ? 0 : q;
        val += src[p * w + x] - src[q * w + x];
      }
    }
  }

  // ─────────────── mediana 3×3 (wytnij_tlo.kolor(mediana=3) — PIL MedianFilter) ───────────────
  function mediana3(img: ObrazRGBA): ObrazRGBA {
    var w = img.w, h = img.h, d = img.d, o = new Uint8ClampedArray(d), x: number, y: number, c: number; // brzeg 1 px bez zmian
    var a0: number, a1: number, a2: number, a3: number, a4: number, a5: number, a6: number, a7: number, a8: number, t: number;
    for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) {
      var i = (y * w + x) * 4, up = i - w * 4, dn = i + w * 4;
      for (c = 0; c < 3; c++) {
        a0 = d[up - 4 + c]; a1 = d[up + c]; a2 = d[up + 4 + c]; a3 = d[i - 4 + c]; a4 = d[i + c]; a5 = d[i + 4 + c]; a6 = d[dn - 4 + c]; a7 = d[dn + c]; a8 = d[dn + 4 + c];
        // sieć sortująca mediany z 9 (Paeth / Devillard opt_med9)
        if (a1 > a2) { t = a1; a1 = a2; a2 = t; } if (a4 > a5) { t = a4; a4 = a5; a5 = t; } if (a7 > a8) { t = a7; a7 = a8; a8 = t; }
        if (a0 > a1) { t = a0; a0 = a1; a1 = t; } if (a3 > a4) { t = a3; a3 = a4; a4 = t; } if (a6 > a7) { t = a6; a6 = a7; a7 = t; }
        if (a1 > a2) { t = a1; a1 = a2; a2 = t; } if (a4 > a5) { t = a4; a4 = a5; a5 = t; } if (a7 > a8) { t = a7; a7 = a8; a8 = t; }
        if (a0 > a3) { t = a0; a0 = a3; a3 = t; } if (a5 > a8) { t = a5; a5 = a8; a8 = t; } if (a4 > a7) { t = a4; a4 = a7; a7 = t; }
        if (a3 > a6) { t = a3; a3 = a6; a6 = t; } if (a1 > a4) { t = a1; a1 = a4; a4 = t; } if (a2 > a5) { t = a2; a2 = a5; a5 = t; }
        if (a4 > a7) { t = a4; a4 = a7; a7 = t; } if (a4 > a2) { t = a4; a4 = a2; a2 = t; } if (a6 > a4) { t = a6; a6 = a4; a4 = t; }
        if (a4 > a2) { t = a4; a4 = a2; a2 = t; }
        o[i + c] = a4;
      }
    }
    return { w: w, h: h, d: o };
  }

  // ─────────────── audyt.py: ocena (BRAK_ALFY, PROSTOKAT, SZACHOWNICA, KWADRAT, LINIA, OBWODKA) ───────────────
  function szachownica(rgb: number[][]): boolean {
    if (rgb.length < 40) return false;
    var i: number, ns = 0, v: number[] = [];
    for (i = 0; i < rgb.length; i++) {
      var mx = Math.max(rgb[i][0], rgb[i][1], rgb[i][2]), mn = Math.min(rgb[i][0], rgb[i][1], rgb[i][2]);
      if (mx - mn < 14) ns++;
      v.push((rgb[i][0] + rgb[i][1] + rgb[i][2]) / 3);
    }
    if (ns / rgb.length < 0.9) return false;
    var s = v.slice().sort(function (a, b) { return a - b; });
    var lo = percentyl(s, 10), hi = percentyl(s, 90);
    if (hi - lo < 18 || hi - lo > 110) return false;
    var pr = (lo + hi) / 2, kl = 0, zm = 0;
    for (i = 0; i < v.length; i++) { if (v[i] > pr) kl++; if (i > 0 && (v[i] > pr) !== (v[i - 1] > pr)) zm++; }
    var u = kl / v.length;
    if (!(u > 0.25 && u < 0.75)) return false;
    var sr = v.length / Math.max(1, zm);
    return sr >= 3 && sr <= 24;
  }
  function percentyl(posort: number[] | Float32Array, q: number): number { // jak numpy (interpolacja liniowa)
    if (!posort.length) return 0;
    var pos = (q / 100) * (posort.length - 1), a = Math.floor(pos), b = Math.min(posort.length - 1, a + 1);
    return posort[a] + (posort[b] - posort[a]) * (pos - a);
  }
  function ocena(img: ObrazRGBA): OcenaHerbu {
    var w = img.w, h = img.h, d = img.d, x: number, y: number, i: number;
    var A = function (yy: number, xx: number) { return d[(yy * w + xx) * 4 + 3]; };
    var k = Math.max(2, Math.round(Math.min(h, w) * 0.02));
    var rog = function (y0: number, x0: number) { var s = 0; for (var yy = y0; yy < y0 + k; yy++) for (var xx = x0; xx < x0 + k; xx++) s += A(yy, xx); return s / (k * k); };
    var rogi = [rog(0, 0), rog(0, w - k), rog(h - k, 0), rog(h - k, w - k)], nr = 0;
    for (i = 0; i < 4; i++) if (rogi[i] > 128) nr++;
    var ramkaK = 0, ramkaN = 0;
    for (x = 0; x < w; x++) { ramkaN += 2; if (A(0, x) > 128) ramkaK++; if (A(h - 1, x) > 128) ramkaK++; }
    for (y = 0; y < h; y++) { ramkaN += 2; if (A(y, 0) > 128) ramkaK++; if (A(y, w - 1) > 128) ramkaK++; }
    var pok = 0, prz = 0, n = w * h;
    for (i = 0; i < n; i++) { var a = d[i * 4 + 3]; if (a > 128) pok++; if (a < 16) prz++; }
    var wyn: OcenaHerbu = { rogi: nr, ramka: ramkaK / ramkaN, pokrycie: pok / n, przezroczyste: prz / n, wady: [] };
    var wady: string[] = [];
    if (prz / n < 0.005) wady.push("BRAK_ALFY");
    var r = Math.max(1, Math.round(Math.min(h, w) * 0.01)), obw: number[][] = [];
    var dodaj = function (yy: number, xx: number) { var p = (yy * w + xx) * 4; if (d[p + 3] > 128) obw.push([d[p], d[p + 1], d[p + 2]]); };
    for (x = r; x < w - r; x++) dodaj(r, x);
    for (x = r; x < w - r; x++) dodaj(h - 1 - r, x);
    for (y = r; y < h - r; y++) dodaj(y, w - 1 - r);
    for (x = w - r - 1; x >= r; x--) dodaj(h - 1 - r, x); // 1:1 z audyt.py (czwarty odcinek to dolny wiersz wstecz)
    if (nr >= 3 && ramkaK / ramkaN >= 0.85 && obw.length) {
      var med = [0, 1, 2].map(function (c) { return percentyl(obw.map(function (p) { return p[c]; }).sort(function (a2, b2) { return a2 - b2; }), 50); });
      var jed = 0; for (i = 0; i < obw.length; i++) if (Math.abs(obw[i][0] - med[0]) + Math.abs(obw[i][1] - med[1]) + Math.abs(obw[i][2] - med[2]) < 48) jed++;
      wyn.jednolitosc = jed / obw.length;
      if (szachownica(obw)) wady.push("SZACHOWNICA");
      else if (jed / obw.length >= 0.85 && wady.indexOf("BRAK_ALFY") < 0) wady.push("PROSTOKAT");
      else if (wady.indexOf("BRAK_ALFY") < 0) wady.push("KWADRAT");
    }
    // LINIA: skrajna linia kryjąca, 3 px w głąb — nie
    var linia = function (ax: boolean, s0: number, s3: number) {
      var dl = ax ? w : h, c0 = 0, c3 = 0;
      for (var t = 0; t < dl; t++) { if ((ax ? A(s0, t) : A(t, s0)) > 128) c0++; if ((ax ? A(s3, t) : A(t, s3)) > 128) c3++; }
      return c0 / dl >= 0.6 && c3 / dl < 0.35;
    };
    if (h > 4 && w > 4 && (linia(true, 0, 3) || linia(true, h - 1, h - 4) || linia(false, 0, 3) || linia(false, w - 1, w - 4))) wady.push("LINIA");
    // OBWODKA: jasna granica z przezroczystością (pierścień 0), pierścień 3 px w głąb — nie
    var kryje = new Uint8Array(n), wsz = 0;
    for (i = 0; i < n; i++) { kryje[i] = d[i * 4 + 3] > 128 ? 1 : 0; wsz += kryje[i]; }
    if (wsz > 0 && wsz < n) {
      var er = eroduj(kryje, w, h, 3), er2 = eroduj(er, w, h, 1);
      var g0 = 0, g0j = 0, g3 = 0, g3j = 0;
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        i = y * w + x;
        var p3 = i * 4, mn = Math.min(d[p3], d[p3 + 1], d[p3 + 2]), mx = Math.max(d[p3], d[p3 + 1], d[p3 + 2]);
        var jasny = mn >= 215 && mx - mn < 30;
        if (kryje[i] && ((y > 0 && !kryje[i - w]) || (y < h - 1 && !kryje[i + w]) || (x > 0 && !kryje[i - 1]) || (x < w - 1 && !kryje[i + 1]))) { g0++; if (jasny) g0j++; }
        if (er[i] && !er2[i]) { g3++; if (jasny) g3j++; }
      }
      if (g0 > 30 && g3 > 30) {
        wyn.jasnaGranica = g0j / g0; wyn.jasnaGlab = g3j / g3;
        if (g0j / g0 >= 0.6 && g3j / g3 <= 0.25) wady.push("OBWODKA");
      }
    }
    wyn.wady = wady;
    return wyn;
  }
  function eroduj(m: Uint8Array, w: number, h: number, ile: number): Uint8Array {
    var a = m.slice(), b = new Uint8Array(m.length);
    for (var t = 0; t < ile; t++) {
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var i = y * w + x;
        b[i] = a[i] && (y === 0 || a[i - w]) && (y === h - 1 || a[i + w]) && (x === 0 || a[i - 1]) && (x === w - 1 || a[i + 1]) ? 1 : 0;
      }
      var z = a; a = b; b = z;
    }
    return a;
  }

  // ─────────────── zalewanie od krawędzi (biel, kolor, szachownica — wytnij_tlo.py; nasiona w pasie przy ramce) ───────────────
  // Proces zalewa od skrajnego wiersza/kolumny; tu nasionami są też piksele pasa ~1,5% boku (cienka ramka zrzutu
  // nie blokuje zalewania — resztę ramki usuwa popraw_krawedzie, jak w procesie).
  function zalejOdKrawedzi(mozna: Uint8Array, w: number, h: number, pas: number): Uint8Array {
    var tlo = new Uint8Array(w * h), q = new Int32Array(w * h), qa = 0, qb = 0, x: number, y: number, i: number;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      if (x >= pas && x < w - pas && y >= pas && y < h - pas) continue;
      i = y * w + x; if (mozna[i] && !tlo[i]) { tlo[i] = 1; q[qb++] = i; }
    }
    while (qa < qb) {
      i = q[qa++]; x = i % w; y = (i - x) / w;
      if (x > 0 && mozna[i - 1] && !tlo[i - 1]) { tlo[i - 1] = 1; q[qb++] = i - 1; }
      if (x < w - 1 && mozna[i + 1] && !tlo[i + 1]) { tlo[i + 1] = 1; q[qb++] = i + 1; }
      if (y > 0 && mozna[i - w] && !tlo[i - w]) { tlo[i - w] = 1; q[qb++] = i - w; }
      if (y < h - 1 && mozna[i + w] && !tlo[i + w]) { tlo[i + w] = 1; q[qb++] = i + w; }
    }
    return tlo;
  }
  function biel(img: ObrazRGBA, prog: number, pas: number): Uint8Array {
    var n = img.w * img.h, d = img.d, m = new Uint8Array(n);
    for (var i = 0; i < n; i++) m[i] = (d[i * 4] >= prog && d[i * 4 + 1] >= prog && d[i * 4 + 2] >= prog) || d[i * 4 + 3] < 16 ? 1 : 0;
    return zalejOdKrawedzi(m, img.w, img.h, pas);
  }
  function kolor(img: ObrazRGBA, rgb: number[], tol: number, pas: number): Uint8Array {
    var n = img.w * img.h, d = img.d, m = new Uint8Array(n);
    for (var i = 0; i < n; i++) m[i] = Math.abs(d[i * 4] - rgb[0]) + Math.abs(d[i * 4 + 1] - rgb[1]) + Math.abs(d[i * 4 + 2] - rgb[2]) <= tol || d[i * 4 + 3] < 16 ? 1 : 0;
    return zalejOdKrawedzi(m, img.w, img.h, pas);
  }
  /** Model tła gradientowego: płat Coonsa rozpięty na czterech brzegach obrazu (wygładzonych) — dla gradientu liniowego dokładny. */
  function platCoonsa(img: ObrazRGBA, pas: number): Float32Array {
    var w = img.w, h = img.h, d = img.d, out = new Float32Array(w * h * 3), c: number, x: number, y: number, t: number;
    var gora = new Float32Array(w * 3), dol = new Float32Array(w * 3), lewa = new Float32Array(h * 3), prawa = new Float32Array(h * 3);
    var g = Math.min(pas, Math.max(1, Math.floor(Math.min(w, h) / 20)));
    for (x = 0; x < w; x++) for (c = 0; c < 3; c++) { var s1 = 0, s2 = 0; for (t = 0; t < g; t++) { s1 += d[(t * w + x) * 4 + c]; s2 += d[((h - 1 - t) * w + x) * 4 + c]; } gora[x * 3 + c] = s1 / g; dol[x * 3 + c] = s2 / g; }
    for (y = 0; y < h; y++) for (c = 0; c < 3; c++) { var s3 = 0, s4 = 0; for (t = 0; t < g; t++) { s3 += d[(y * w + t) * 4 + c]; s4 += d[(y * w + w - 1 - t) * 4 + c]; } lewa[y * 3 + c] = s3 / g; prawa[y * 3 + c] = s4 / g; }
    var wygladz = function (a: Float32Array, n: number) { // mediana ruchoma (szum, drobne elementy herbu dotykające brzegu)
      var r = Math.max(2, Math.floor(n / 25)), b = new Float32Array(a.length), tmp: number[] = [];
      for (var i = 0; i < n; i++) for (var cc = 0; cc < 3; cc++) { tmp.length = 0; for (var k = Math.max(0, i - r); k <= Math.min(n - 1, i + r); k++) tmp.push(a[k * 3 + cc]); tmp.sort(function (u, v) { return u - v; }); b[i * 3 + cc] = tmp[tmp.length >> 1]; }
      return b;
    };
    gora = wygladz(gora, w); dol = wygladz(dol, w); lewa = wygladz(lewa, h); prawa = wygladz(prawa, h);
    for (y = 0; y < h; y++) {
      var v = h > 1 ? y / (h - 1) : 0;
      for (x = 0; x < w; x++) {
        var u = w > 1 ? x / (w - 1) : 0;
        for (c = 0; c < 3; c++) {
          var Lc = (1 - v) * gora[x * 3 + c] + v * dol[x * 3 + c] + (1 - u) * lewa[y * 3 + c] + u * prawa[y * 3 + c];
          var Bc = (1 - u) * (1 - v) * gora[c] + u * (1 - v) * gora[(w - 1) * 3 + c] + (1 - u) * v * dol[c] + u * v * dol[(w - 1) * 3 + c];
          out[(y * w + x) * 3 + c] = Lc - Bc;
        }
      }
    }
    return out;
  }
  /** wytnij_tlo.zalewanie: tło = piksele połączone z ramką, podobne do sąsiada (gradient, szum; tol 48). Dodatkowo każdy
   *  piksel tła musi pasować do modelu tła (płat Coonsa z brzegów) — rozmyta krawędź herbu ma małe skoki między sąsiadami,
   *  ale jej kolor odbiega od tła w tym miejscu, więc zalewanie nie wchodzi po łagodnym zboczu w głąb herbu. */
  function zalewanie(img: ObrazRGBA, tol: number, tolModel: number, pas: number, miekkie: { kontr: Float32Array; sig: Float32Array; prog: number } | null): Uint8Array {
    var w = img.w, h = img.h, n = w * h, d = img.d, tlo = new Uint8Array(n), q = new Int32Array(n), qa = 0, qb = 0, x: number, y: number, i: number;
    var B = platCoonsa(img, pas);
    var reszta = function (j: number) { return Math.abs(d[j * 4] - B[j * 3]) + Math.abs(d[j * 4 + 1] - B[j * 3 + 1]) + Math.abs(d[j * 4 + 2] - B[j * 3 + 2]); };
    var krok = function (j: number, k: number) { return Math.abs(d[j * 4] - d[k * 4]) + Math.abs(d[j * 4 + 1] - d[k * 4 + 1]) + Math.abs(d[j * 4 + 2] - d[k * 4 + 2]); };
    // tolerancje uczone z samego tła (pas przy ramce): faktura zdjęcia ma większe skoki i odchyłki od modelu niż gradient
    var rs: number[] = [], ks: number[] = [];
    for (y = 0; y < h; y += 2) for (x = 0; x < w - 1; x += 2) { if (x >= pas && x < w - pas && y >= pas && y < h - pas) continue; i = y * w + x; rs.push(reszta(i)); ks.push(krok(i, i + 1)); }
    rs.sort(function (u, v) { return u - v; }); ks.sort(function (u, v) { return u - v; });
    var tolM = Math.min(Math.max(tolModel, 1.25 * percentyl(rs, 95)), tolModel * 1.75), tolPlaski = Math.min(tol * 0.4, Math.max(4, 1.5 * percentyl(ks, 95)));
    var pasuje = function (j: number) { return reszta(j) <= tolM; };
    var progKontr = 14;
    if (miekkie) { var kk: number[] = []; for (y = 0; y < h; y += 2) for (x = 0; x < w; x += 2) { if (x >= pas && x < w - pas && y >= pas && y < h - pas) continue; kk.push(miekkie.kontr[y * w + x]); } kk.sort(function (u, v) { return u - v; }); progKontr = Math.min(48, Math.max(14, 1.2 * percentyl(kk, 90))); }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      if (x >= pas && x < w - pas && y >= pas && y < h - pas) continue;
      i = y * w + x; if (pasuje(i) || d[i * 4 + 3] < 16) { tlo[i] = 1; q[qb++] = i; }
    }
    var sasiad = function (j: number, i0: number) {
      if (tlo[j]) return;
      if (d[j * 4 + 3] < 16) { tlo[j] = 1; q[qb++] = j; return; }
      var kr = krok(j, i0);
      if (kr > tol) return;
      if (!pasuje(j)) {
        // faktura zdjęcia (tryb „miękki”): płaskie okolice i MIĘKKIE krawędzie (plamy światła, rozmyte tło) przechodzą;
        // krawędź herbu jest ostra (szerokość ~σ źródła) — nawet przy niskim kontraście zostaje barierą
        if (!miekkie) return;
        var plasko = miekkie.kontr[j] < progKontr && kr <= tolPlaski, miekka = miekkie.sig[j] >= miekkie.prog;
        if (!plasko && !miekka) return;
      }
      tlo[j] = 1; q[qb++] = j;
    };
    while (qa < qb) {
      i = q[qa++]; x = i % w; y = (i - x) / w;
      if (x > 0) sasiad(i - 1, i);
      if (x < w - 1) sasiad(i + 1, i);
      if (y > 0) sasiad(i - w, i);
      if (y < h - 1) sasiad(i + w, i);
    }
    return tlo;
  }
  /** Mapy do trybu „miękkiego”: kontrast lokalny (maks − min jasności w oknie 9×9) i szerokość krawędzi σ ≈ Δ/(g·√2π)
   *  (g — maks. gradient w oknie 7×7). Plama światła na zdjęciu ma σ kilka razy większe niż kontur herbu. */
  function mapyKrawedzi(l0: Float32Array, w: number, h: number): { kontr: Float32Array; sig: Float32Array; ostre: number } {
    var n = w * h, g = new Float32Array(n), x: number, y: number, i: number, l = rozmyj(l0.slice(), w, h, 1.5); // σ 1,5: drobne ziarno nie udaje krawędzi
    for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) { i = y * w + x; var gx = (l[i + 1] - l[i - 1]) / 2, gy = (l[i + w] - l[i - w]) / 2; g[i] = Math.sqrt(gx * gx + gy * gy); }
    // maks./min. w oknie (2r+1)² — van Herk / Gil-Werman: stały koszt na piksel niezależnie od r
    var linia = function (src: Float32Array, dst: Float32Array, o0: number, krok: number, dl: number, r: number, maks: boolean, g: Float32Array, hh: Float32Array) {
      var k = 2 * r + 1, j: number, sgn = maks ? 1 : -1;
      for (j = 0; j < dl; j++) { var v = src[o0 + j * krok] * sgn; g[j] = j % k === 0 ? v : Math.max(g[j - 1], v); }
      for (j = dl - 1; j >= 0; j--) { var u = src[o0 + j * krok] * sgn; hh[j] = j === dl - 1 || (j + 1) % k === 0 ? u : Math.max(hh[j + 1], u); }
      for (j = 0; j < dl; j++) {
        var a = j - r, b = j + r;
        if (a >= 0 && b < dl) { dst[o0 + j * krok] = sgn * Math.max(hh[a], g[b]); continue; }
        var m = -1e9; for (var q = Math.max(0, a); q <= Math.min(dl - 1, b); q++) m = Math.max(m, src[o0 + q * krok] * sgn); // brzeg linii
        dst[o0 + j * krok] = sgn * m;
      }
    };
    var okno = function (src: Float32Array, r: number, maks: boolean): Float32Array {
      var t = new Float32Array(n), o = new Float32Array(n), g = new Float32Array(Math.max(w, h)), hh = new Float32Array(Math.max(w, h));
      for (y = 0; y < h; y++) linia(src, t, y * w, 1, w, r, maks, g, hh);
      for (x = 0; x < w; x++) linia(t, o, x, w, h, r, maks, g, hh);
      return o;
    };
    var mx = okno(l0, 4, true), mn = okno(l0, 4, false), mxD = okno(l, 8, true), mnD = okno(l, 8, false), gm = okno(g, 3, true), kontr = new Float32Array(n), sig = new Float32Array(n), ost: number[] = [];
    for (i = 0; i < n; i++) {
      kontr[i] = mx[i] - mn[i];
      sig[i] = gm[i] > 0.5 ? (mxD[i] - mnD[i]) / (gm[i] * 2.5066) : 99;
      if (kontr[i] > 60 && g[i] > 0 && g[i] >= gm[i] * 0.999 && (i & 3) === 0) ost.push(sig[i]);
    }
    ost.sort(function (a2, b2) { return a2 - b2; });
    return { kontr: kontr, sig: sig, ostre: ost.length > 20 ? percentyl(ost, 25) : 1 };
  }
  /** Fałszywa przezroczystość (audyt: SZACHOWNICA): dwie szarości przy ramce — zalewanie po szarościach z tego zakresu. */
  function szachownicaTlo(img: ObrazRGBA, pas: number): Uint8Array {
    var w = img.w, h = img.h, n = w * h, d = img.d, v: number[] = [], x: number, y: number, i: number;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      if (x >= pas && x < w - pas && y >= pas && y < h - pas) continue;
      i = (y * w + x) * 4; v.push((d[i] + d[i + 1] + d[i + 2]) / 3);
    }
    v.sort(function (a, b) { return a - b; });
    var lo = percentyl(v, 3) - 10, hi = percentyl(v, 97) + 10, m = new Uint8Array(n);
    for (i = 0; i < n; i++) {
      var r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], l = (r + g + b) / 3;
      m[i] = (Math.max(r, g, b) - Math.min(r, g, b) < 16 && l >= lo && l <= hi) || d[i * 4 + 3] < 16 ? 1 : 0;
    }
    return zalejOdKrawedzi(m, w, h, pas);
  }

  // ─────────────── wytnij_tlo.grabcut → GMM (5+5 składowych, pełna kowariancja) + wygładzanie ICM (Potts jak n-linki GrabCut) ───────────────
  interface Gmm { k: number; pi: Float64Array; mu: Float64Array; inv: Float64Array; logdet: Float64Array; st: Float64Array }
  function dopasujGmm(px: Float32Array, idx: Int32Array, ile: number, K: number, ziarno: number): Gmm {
    // k-średnie (deterministyczne: nasiona rozłożone wzdłuż jasności), potem parametry
    var mu = new Float64Array(K * 3), przyp = new Int32Array(ile), it: number, i: number, k: number, c: number;
    var jas: number[] = []; for (i = 0; i < ile; i++) { var p = idx[i] * 3; jas.push(px[p] + px[p + 1] + px[p + 2]); }
    var por = new Int32Array(ile); for (i = 0; i < ile; i++) por[i] = i;
    var porA = Array.prototype.slice.call(por) as number[]; porA.sort(function (a, b) { return jas[a] - jas[b]; });
    for (k = 0; k < K; k++) { var j = idx[porA[Math.min(ile - 1, Math.floor(((k + 0.5) / K) * ile + (ziarno % 3)))]] * 3; mu[k * 3] = px[j]; mu[k * 3 + 1] = px[j + 1]; mu[k * 3 + 2] = px[j + 2]; }
    for (it = 0; it < 6; it++) {
      var sum = new Float64Array(K * 3), cnt = new Float64Array(K);
      for (i = 0; i < ile; i++) {
        var q = idx[i] * 3, best = 0, bd = 1e18;
        for (k = 0; k < K; k++) { var dr = px[q] - mu[k * 3], dg = px[q + 1] - mu[k * 3 + 1], db = px[q + 2] - mu[k * 3 + 2], dd = dr * dr + dg * dg + db * db; if (dd < bd) { bd = dd; best = k; } }
        przyp[i] = best; cnt[best]++; sum[best * 3] += px[q]; sum[best * 3 + 1] += px[q + 1]; sum[best * 3 + 2] += px[q + 2];
      }
      for (k = 0; k < K; k++) if (cnt[k] > 0) for (c = 0; c < 3; c++) mu[k * 3 + c] = sum[k * 3 + c] / cnt[k];
    }
    return parametryGmm(px, idx, ile, przyp, K, mu);
  }
  function parametryGmm(px: Float32Array, idx: Int32Array, ile: number, przyp: Int32Array, K: number, mu0: Float64Array): Gmm {
    var mu = new Float64Array(K * 3), cov = new Float64Array(K * 9), cnt = new Float64Array(K), i: number, k: number;
    for (i = 0; i < ile; i++) { k = przyp[i]; var q = idx[i] * 3; cnt[k]++; mu[k * 3] += px[q]; mu[k * 3 + 1] += px[q + 1]; mu[k * 3 + 2] += px[q + 2]; }
    for (k = 0; k < K; k++) if (cnt[k] > 0) { mu[k * 3] /= cnt[k]; mu[k * 3 + 1] /= cnt[k]; mu[k * 3 + 2] /= cnt[k]; } else { mu[k * 3] = mu0[k * 3]; mu[k * 3 + 1] = mu0[k * 3 + 1]; mu[k * 3 + 2] = mu0[k * 3 + 2]; }
    for (i = 0; i < ile; i++) {
      k = przyp[i]; var q2 = idx[i] * 3, e0 = px[q2] - mu[k * 3], e1 = px[q2 + 1] - mu[k * 3 + 1], e2 = px[q2 + 2] - mu[k * 3 + 2], o = k * 9;
      cov[o] += e0 * e0; cov[o + 1] += e0 * e1; cov[o + 2] += e0 * e2; cov[o + 4] += e1 * e1; cov[o + 5] += e1 * e2; cov[o + 8] += e2 * e2;
    }
    var pi = new Float64Array(K), inv = new Float64Array(K * 9), logdet = new Float64Array(K);
    for (k = 0; k < K; k++) {
      var o2 = k * 9, nn = Math.max(1, cnt[k]);
      var a = cov[o2] / nn + 12, b = cov[o2 + 1] / nn, c = cov[o2 + 2] / nn, e = cov[o2 + 4] / nn + 12, f = cov[o2 + 5] / nn, g = cov[o2 + 8] / nn + 12; // + szum JPEG (regularyzacja)
      var A = e * g - f * f, B = -(b * g - f * c), C = b * f - e * c, det = a * A + b * B + c * C;
      if (det <= 1e-9) { det = 1e-9; }
      inv[o2] = A / det; inv[o2 + 1] = B / det; inv[o2 + 2] = C / det;
      inv[o2 + 3] = B / det; inv[o2 + 4] = (a * g - c * c) / det; inv[o2 + 5] = -(a * f - b * c) / det;
      inv[o2 + 6] = C / det; inv[o2 + 7] = inv[o2 + 5]; inv[o2 + 8] = (a * e - b * b) / det;
      logdet[k] = Math.log(det); pi[k] = cnt[k] / Math.max(1, ile);
    }
    var st = new Float64Array(K); for (k = 0; k < K; k++) st[k] = pi[k] > 0 ? Math.log(pi[k]) - 0.5 * logdet[k] : -1e300;
    return { k: K, pi: pi, mu: mu, inv: inv, logdet: logdet, st: st };
  }
  function kosztGmm(g: Gmm, r: number, gg: number, b: number): number { // −log p (z dokładnością do stałej)
    var best = -1e18;
    for (var k = 0; k < g.k; k++) {
      if (g.pi[k] <= 0) continue;
      var e0 = r - g.mu[k * 3], e1 = gg - g.mu[k * 3 + 1], e2 = b - g.mu[k * 3 + 2], o = k * 9;
      var m = e0 * (g.inv[o] * e0 + g.inv[o + 1] * e1 + g.inv[o + 2] * e2) + e1 * (g.inv[o + 3] * e0 + g.inv[o + 4] * e1 + g.inv[o + 5] * e2) + e2 * (g.inv[o + 6] * e0 + g.inv[o + 7] * e1 + g.inv[o + 8] * e2);
      var l = g.st[k] - 0.5 * m;
      if (l > best) best = l;
    }
    return -best;
  }
  function przypiszGmm(g: Gmm, px: Float32Array, idx: Int32Array, ile: number): Int32Array {
    var out = new Int32Array(ile);
    for (var i = 0; i < ile; i++) {
      var q = idx[i] * 3, best = 0, bl = -1e18;
      for (var k = 0; k < g.k; k++) {
        if (g.pi[k] <= 0 && k > 0) continue;
        var e0 = px[q] - g.mu[k * 3], e1 = px[q + 1] - g.mu[k * 3 + 1], e2 = px[q + 2] - g.mu[k * 3 + 2], o = k * 9;
        var m = e0 * (g.inv[o] * e0 + g.inv[o + 1] * e1 + g.inv[o + 2] * e2) + e1 * (g.inv[o + 3] * e0 + g.inv[o + 4] * e1 + g.inv[o + 5] * e2) + e2 * (g.inv[o + 6] * e0 + g.inv[o + 7] * e1 + g.inv[o + 8] * e2);
        var l = Math.log(Math.max(1e-6, g.pi[k])) - 0.5 * g.logdet[k] - 0.5 * m;
        if (l > bl) { bl = l; best = k; }
      }
      out[i] = best;
    }
    return out;
  }
  /** GrabCut (wytnij_tlo.grabcut: ramka = tło, środek = „prawdopodobnie herb”) na obrazie ≤ 160 px; wynik — maska herbu
   *  w rozdzielczości roboczej + modele kolorów (do dopracowania pasa przy krawędzi w pełnej rozdzielczości). */
  function grabcut(img: ObrazRGBA, startTlo: Uint8Array | null, bias: number, pasZmian: number): { maska: Uint8Array; fg: Gmm | null; bg: Gmm | null; skala: number } {
    var W = img.w, H = img.h, s = Math.min(1, 160 / Math.max(W, H)), w = Math.max(8, Math.round(W * s)), h = Math.max(8, Math.round(H * s));
    var mal = skaluj(img, w, h), n = w * h, px = new Float32Array(n * 3), i: number, x: number, y: number, it: number;
    for (i = 0; i < n; i++) { px[i * 3] = mal.d[i * 4]; px[i * 3 + 1] = mal.d[i * 4 + 1]; px[i * 3 + 2] = mal.d[i * 4 + 2]; }
    var pas = Math.max(2, Math.round(Math.max(w, h) * 0.03));
    var twardeTlo = new Uint8Array(n), lab = new Uint8Array(n); // 1 = herb
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      i = y * w + x;
      var brzeg = x < pas || y < pas || x >= w - pas || y >= h - pas || mal.d[i * 4 + 3] < 16;
      twardeTlo[i] = brzeg ? 1 : 0;
      lab[i] = brzeg ? 0 : 1;
      if (!brzeg && startTlo) { var X0 = Math.min(W - 1, Math.floor((x + 0.5) / s)), Y0 = Math.min(H - 1, Math.floor((y + 0.5) / s)); if (startTlo[Y0 * W + X0]) lab[i] = 0; }
    }
    // zmiany tylko w pasie przy krawędzi wstępnej maski (dopracowanie, nie przewrót całego obrazu)
    var zamr = new Uint8Array(n);
    if (startTlo && pasZmian > 0) {
      var dI0 = odleglosc(lab, w, h, 1), dO0 = odleglosc(lab, w, h, 0), pz = pasZmian * Math.max(w, h);
      for (i = 0; i < n; i++) zamr[i] = (lab[i] ? dI0[i] : dO0[i]) > pz ? 1 : 0;
    }
    // β jak w GrabCut: 1 / (2 ⟨|ΔC|²⟩)
    var sd = 0, sn = 0;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      i = y * w + x;
      if (x < w - 1) { var a0 = px[i * 3] - px[i * 3 + 3], a1 = px[i * 3 + 1] - px[i * 3 + 4], a2 = px[i * 3 + 2] - px[i * 3 + 5]; sd += a0 * a0 + a1 * a1 + a2 * a2; sn++; }
      if (y < h - 1) { var b0 = px[i * 3] - px[(i + w) * 3], b1 = px[i * 3 + 1] - px[(i + w) * 3 + 1], b2 = px[i * 3 + 2] - px[(i + w) * 3 + 2]; sd += b0 * b0 + b1 * b1 + b2 * b2; sn++; }
    }
    var beta = 1 / (2 * Math.max(1, sd / Math.max(1, sn))), gamma = 50;
    var wR = new Float32Array(n), wD = new Float32Array(n);
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      i = y * w + x;
      if (x < w - 1) { var c0 = px[i * 3] - px[i * 3 + 3], c1 = px[i * 3 + 1] - px[i * 3 + 4], c2 = px[i * 3 + 2] - px[i * 3 + 5]; wR[i] = gamma * Math.exp(-beta * (c0 * c0 + c1 * c1 + c2 * c2)); }
      if (y < h - 1) { var e0 = px[i * 3] - px[(i + w) * 3], e1 = px[i * 3 + 1] - px[(i + w) * 3 + 1], e2 = px[i * 3 + 2] - px[(i + w) * 3 + 2]; wD[i] = gamma * Math.exp(-beta * (e0 * e0 + e1 * e1 + e2 * e2)); }
    }
    var idxF = new Int32Array(n), idxB = new Int32Array(n), fg: Gmm | null = null, bg: Gmm | null = null, nf = 0, nb = 0;
    var Df = new Float32Array(n), Db = new Float32Array(n);
    for (it = 0; it < 3; it++) {
      nf = 0; nb = 0;
      for (i = 0; i < n; i++) { if (lab[i]) idxF[nf++] = i; else idxB[nb++] = i; }
      if (nf < 10 || nb < 10) break;
      if (!fg || !bg) { fg = dopasujGmm(px, idxF, nf, 5, 1); bg = dopasujGmm(px, idxB, nb, 5, 2); }
      else { fg = parametryGmm(px, idxF, nf, przypiszGmm(fg, px, idxF, nf), 5, fg.mu); bg = parametryGmm(px, idxB, nb, przypiszGmm(bg, px, idxB, nb), 5, bg.mu); }
      for (i = 0; i < n; i++) { Df[i] = kosztGmm(fg, px[i * 3], px[i * 3 + 1], px[i * 3 + 2]); Db[i] = kosztGmm(bg, px[i * 3], px[i * 3 + 1], px[i * 3 + 2]) + bias; }
      for (var sweep = 0; sweep < 4; sweep++) {
        var zm = 0;
        for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
          i = y * w + x; if (twardeTlo[i]) { lab[i] = 0; continue; } if (zamr[i]) continue;
          var Ef = Df[i], Eb = Db[i];
          if (x > 0) { if (lab[i - 1]) Eb += wR[i - 1]; else Ef += wR[i - 1]; }
          if (x < w - 1) { if (lab[i + 1]) Eb += wR[i]; else Ef += wR[i]; }
          if (y > 0) { if (lab[i - w]) Eb += wD[i - w]; else Ef += wD[i - w]; }
          if (y < h - 1) { if (lab[i + w]) Eb += wD[i]; else Ef += wD[i]; }
          var nl = Ef < Eb ? 1 : 0; if (nl !== lab[i]) { lab[i] = nl; zm++; }
        }
        if (!zm) break;
      }
    }
    // maska w rozdzielczości roboczej (próbkowanie najbliższe; krawędź dopracowuje pas w pełnej rozdzielczości)
    var M = new Uint8Array(W * H);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) { var xs = Math.min(w - 1, Math.floor(x * s)), ys = Math.min(h - 1, Math.floor(y * s)); M[y * W + x] = lab[ys * w + xs]; }
    return { maska: M, fg: fg, bg: bg, skala: 1 / s };
  }

  // ─────────────── składowe spójne, dziury, resztki ramki (wytnij_tlo.wykoncz, popraw_krawedzie.py) ───────────────
  function skladowe(m: Uint8Array, w: number, h: number, osiem: boolean): { lab: Int32Array; pola: number[]; brzeg: boolean[]; bb: number[][] } {
    var lab = new Int32Array(w * h), q = new Int32Array(w * h), pola: number[] = [0], brzeg: boolean[] = [false], bb: number[][] = [[0, 0, 0, 0]], n = 0;
    for (var s = 0; s < w * h; s++) {
      if (!m[s] || lab[s]) continue;
      n++; var qa = 0, qb = 0, pole = 0, br = false, x0 = w, y0 = h, x1 = 0, y1 = 0; q[qb++] = s; lab[s] = n;
      while (qa < qb) {
        var i = q[qa++], x = i % w, y = (i - x) / w; pole++;
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1) br = true;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
          if ((!dx && !dy) || (!osiem && dx && dy)) continue;
          var xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          var j = yy * w + xx; if (m[j] && !lab[j]) { lab[j] = n; q[qb++] = j; }
        }
      }
      pola.push(pole); brzeg.push(br); bb.push([x0, y0, x1, y1]);
    }
    return { lab: lab, pola: pola, brzeg: brzeg, bb: bb };
  }
  /** wykoncz: zostają składowe ≥ `prog` × pole maski (wytnij_tlo._najwieksza, 8-spójność). */
  function najwieksze(m: Uint8Array, w: number, h: number, prog: number): Uint8Array {
    var s = skladowe(m, w, h, true), suma = 0, i: number;
    for (i = 1; i < s.pola.length; i++) suma += s.pola[i];
    var zost = new Uint8Array(s.pola.length), mx = 0;
    for (i = 1; i < s.pola.length; i++) { if (s.pola[i] >= prog * suma) zost[i] = 1; if (s.pola[i] > s.pola[mx]) mx = i; }
    if (mx) zost[mx] = 1;
    var o = new Uint8Array(w * h); for (i = 0; i < w * h; i++) o[i] = s.lab[i] && zost[s.lab[i]] ? 1 : 0;
    return o;
  }
  /** Skupisko herbu (tło złożone): największa składowa i składowe ≥ 0,5% jej pola leżące przy niej (gwiazdki, napis pod tarczą);
   *  plamy tła daleko od herbu odpadają — herb to zwarty obiekt (jak „ramka” przepisów grabcut w procesie). */
  function skupisko(m: Uint8Array, w: number, h: number, sig?: Float32Array, progSig?: number): Uint8Array {
    var s = skladowe(m, w, h, true), mx = 0, i: number;
    for (i = 1; i < s.pola.length; i++) if (s.pola[i] > s.pola[mx]) mx = i;
    var o = new Uint8Array(w * h); if (!mx) return o;
    var B = s.bb[mx], z = Math.round(Math.max(w, h) * 0.04), zost = new Uint8Array(s.pola.length); zost[mx] = 1;
    for (i = 1; i < s.pola.length; i++) {
      if (i === mx || s.pola[i] < 0.005 * s.pola[mx]) continue;
      var b = s.bb[i];
      if (b[0] <= B[2] + z && b[2] >= B[0] - z && b[1] <= B[3] + z && b[3] >= B[1] - z && (b[2] - b[0] + 1) * (b[3] - b[1] + 1) < (B[2] - B[0] + 1) * (B[3] - B[1] + 1)) zost[i] = 1;
    }
    if (sig && progSig) { // plamy faktury (miękki brzeg) odpadają, elementy herbu (ostry brzeg) zostają
      var sumS = new Float64Array(s.pola.length), ileS = new Float64Array(s.pola.length);
      for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) {
        i = y * w + x; var L = s.lab[i]; if (!L || !zost[L] || L === mx) continue;
        if (s.lab[i - 1] === L && s.lab[i + 1] === L && s.lab[i - w] === L && s.lab[i + w] === L) continue;
        sumS[L] += Math.min(sig[i], 20); ileS[L]++;
      }
      for (i = 1; i < s.pola.length; i++) if (zost[i] && i !== mx && ileS[i] && sumS[i] / ileS[i] > progSig) zost[i] = 0;
    }
    for (i = 0; i < w * h; i++) o[i] = s.lab[i] && zost[s.lab[i]] ? 1 : 0;
    return o;
  }
  /** Drobinki (szum JPEG, kropki tła): składowe mniejsze niż `minPole` pikseli. */
  function bezDrobinek(m: Uint8Array, w: number, h: number, minPole: number): Uint8Array {
    var s = skladowe(m, w, h, true), o = new Uint8Array(w * h);
    for (var i = 0; i < w * h; i++) o[i] = s.lab[i] && s.pola[s.lab[i]] >= minPole ? 1 : 0;
    return o;
  }
  /** wykoncz(wypelnij=True): dziury całkowicie otoczone herbem wracają (4-spójność tła). */
  function wypelnijDziury(m: Uint8Array, w: number, h: number): Uint8Array {
    var inv = new Uint8Array(w * h), i: number; for (i = 0; i < w * h; i++) inv[i] = m[i] ? 0 : 1;
    var s = skladowe(inv, w, h, false), o = m.slice();
    for (i = 0; i < w * h; i++) if (s.lab[i] && !s.brzeg[s.lab[i]]) o[i] = 1;
    return o;
  }
  /** popraw_krawedzie.py: odcinki poziome/pionowe w pasie przy krawędzi obrazu (≥15% boku), pod którymi pusto, i drobne kropki przy brzegu. */
  function poprawKrawedzie(m: Uint8Array, w: number, h: number, skalaPasa: number): Uint8Array {
    var usun = new Uint8Array(w * h), P = Math.max(4, Math.round(4 * skalaPasa)), r: number, x: number, x0: number, y: number;
    var kr = function (xx: number, yy: number, bok: number) { // bok: 0 góra, 1 dół, 2 lewa, 3 prawa → indeks
      return bok === 0 ? yy * w + xx : bok === 1 ? (h - 1 - yy) * w + xx : bok === 2 ? xx * w + yy : xx * w + (w - 1 - yy);
    };
    for (var bok = 0; bok < 4; bok++) {
      var dl = bok < 2 ? w : h, gl = bok < 2 ? h : w;
      for (r = 0; r < Math.min(P, gl - 1); r++) {
        var rp = Math.min(gl - 1, r + P);
        x = 0;
        while (x < dl) {
          if (!m[kr(x, r, bok)]) { x++; continue; }
          x0 = x; while (x < dl && m[kr(x, r, bok)]) x++;
          if (x - x0 >= 0.15 * dl) {
            var pusto = 0; for (var t = x0; t < x; t++) if (!m[kr(t, rp, bok)]) pusto++;
            if (pusto / (x - x0) >= 0.8) for (var t2 = x0; t2 < x; t2++) if (!m[kr(t2, rp, bok)]) usun[kr(t2, r, bok)] = 1;
          }
        }
      }
    }
    var m2 = new Uint8Array(w * h), i: number; for (i = 0; i < w * h; i++) m2[i] = m[i] && !usun[i] ? 1 : 0;
    var s = skladowe(m2, w, h, true);
    for (i = 1; i < s.pola.length; i++) {
      var b = s.bb[i], bw = b[2] - b[0] + 1, bh = b[3] - b[1] + 1;
      if ((b[0] <= 1 || b[1] <= 1 || b[2] >= w - 2 || b[3] >= h - 2) && s.pola[i] <= 0.0008 * w * h && Math.max(bw, bh) <= 0.04 * Math.max(w, h)) s.pola[i] = -1;
    }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = y * w + x; if (s.lab[i] && s.pola[s.lab[i]] === -1) m2[i] = 0; }
    return m2;
  }

  // ─────────────── odległość od krawędzi maski (fazowanie 3-4, dwa przebiegi) ───────────────
  function odleglosc(m: Uint8Array, w: number, h: number, wartosc: number): Float32Array {
    // odległość każdego piksela o m==wartosc do najbliższego piksela m!=wartosc (w pikselach); pozostałe = 0
    var D = new Float32Array(w * h), INF = 1e9, x: number, y: number, i: number;
    for (i = 0; i < w * h; i++) D[i] = m[i] === wartosc ? INF : 0;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      i = y * w + x; if (!D[i]) continue; var v = D[i];
      if (x > 0) v = Math.min(v, D[i - 1] + 1); else v = Math.min(v, 1);
      if (y > 0) { v = Math.min(v, D[i - w] + 1); if (x > 0) v = Math.min(v, D[i - w - 1] + 1.4142); if (x < w - 1) v = Math.min(v, D[i - w + 1] + 1.4142); } else v = Math.min(v, 1);
      D[i] = v;
    }
    for (y = h - 1; y >= 0; y--) for (x = w - 1; x >= 0; x--) {
      i = y * w + x; if (!D[i]) continue; var u = D[i];
      if (x < w - 1) u = Math.min(u, D[i + 1] + 1); else u = Math.min(u, 1);
      if (y < h - 1) { u = Math.min(u, D[i + w] + 1); if (x < w - 1) u = Math.min(u, D[i + w + 1] + 1.4142); if (x > 0) u = Math.min(u, D[i + w - 1] + 1.4142); } else u = Math.min(u, 1);
      D[i] = u;
    }
    return D;
  }

  // ─────────────── pomiary: szum (Immerkær, mediana), rozmycie krawędzi, ostrość, kontrast ───────────────
  function jasnosc(img: ObrazRGBA): Float32Array {
    var n = img.w * img.h, l = new Float32Array(n), d = img.d;
    for (var i = 0; i < n; i++) l[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
    return l;
  }
  function szum(img: ObrazRGBA): number {
    var w = img.w, h = img.h, l = jasnosc(img), v: number[] = [], krok = Math.max(1, Math.floor((w * h) / 60000));
    for (var i = w + 1; i < w * h - w - 1; i += krok) {
      var x = i % w; if (x === 0 || x === w - 1) continue;
      var c = l[i - w - 1] - 2 * l[i - w] + l[i - w + 1] - 2 * l[i - 1] + 4 * l[i] - 2 * l[i + 1] + l[i + w - 1] - 2 * l[i + w] + l[i + w + 1];
      v.push(Math.abs(c));
    }
    v.sort(function (a, b) { return a - b; });
    return percentyl(v, 50) / (0.6745 * 6);
  }
  /** σ rozmycia krawędzi: dla skoku Δ rozmytego Gaussem σ maks. gradient = Δ/(σ√2π). Ostra krawędź (1 px) daje ~0,8. */
  function rozmycieKrawedzi(l: Float32Array, m: Uint8Array, w: number, h: number): number {
    var ws: number[] = [], krok = 1, licz = 0, x: number, y: number, i: number;
    for (i = 0; i < w * h; i++) if (m[i]) licz++;
    krok = Math.max(1, Math.floor(licz / 40000));
    var c = 0;
    for (y = 5; y < h - 5; y++) for (x = 5; x < w - 5; x++) {
      i = y * w + x;
      if (!m[i] || (m[i - 1] && m[i + 1] && m[i - w] && m[i + w])) continue;
      if (c++ % krok) continue;
      var mn = 1e9, mx = -1e9, gm = 0;
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var j = i + dy * w + dx, v = l[j]; if (v < mn) mn = v; if (v > mx) mx = v;
        if (dx > -4 && dx < 4 && dy > -4 && dy < 4) { var gx = (l[j + 1] - l[j - 1]) / 2, gy = (l[j + w] - l[j - w]) / 2, g = Math.sqrt(gx * gx + gy * gy); if (g > gm) gm = g; }
      }
      if (mx - mn > 60 && gm > 0) ws.push((mx - mn) / (gm * 2.5066));
      if (ws.length > 3000) break;
    }
    if (ws.length < 20) return 0.8;
    ws.sort(function (a, b) { return a - b; });
    return percentyl(ws, 50);
  }
  /** Ostrość: średni kwadrat laplasjanu jasności (premultiplikowanej na czerni) w obrębie herbu. */
  function ostrosc(img: ObrazRGBA): number {
    var w = img.w, h = img.h, d = img.d, s = 0, n = 0;
    var L = function (i: number) { var a = d[i * 4 + 3] / 255; return (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) * a; };
    for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) {
      var i = y * w + x; if (d[i * 4 + 3] < 250 || d[(i - 1) * 4 + 3] < 250 || d[(i + 1) * 4 + 3] < 250 || d[(i - w) * 4 + 3] < 250 || d[(i + w) * 4 + 3] < 250) continue;
      var v = 4 * L(i) - L(i - 1) - L(i + 1) - L(i - w) - L(i + w); s += v * v; n++;
    }
    return n ? s / n : 0;
  }
  /** Kontrast RMS jasności kryjących pikseli herbu. */
  function kontrast(img: ObrazRGBA): number {
    var d = img.d, n = img.w * img.h, s = 0, s2 = 0, c = 0;
    for (var i = 0; i < n; i++) { if (d[i * 4 + 3] < 200) continue; var l = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]; s += l; s2 += l * l; c++; }
    if (!c) return 0; var m = s / c; return Math.sqrt(Math.max(0, s2 / c - m * m));
  }

  // ─────────────── matowanie krawędzi: herby.wytnij „miękka krawędź” + wykoncz „piórko”, uogólnione ───────────────
  // Proces: jasne piksele graniczące z białym tłem → alfa z jasności ((255−jas)·255/55); maska z wykoncz → Gauss 0,8–1 px.
  // Tu: w pasie przy krawędzi alfa z rzutu koloru na odcinek tło→herb (C = αF + (1−α)B), kolor herbu odzyskany
  // (bez poświaty tła — „dekontaminacja”), a rozmycie źródła zwężone (alfa ostrzona o zmierzone σ).
  function matuj(C: ObrazRGBA, M: Uint8Array, tloStale: number[] | null, sigma: number, pas: number, A0: Uint8ClampedArray, zwezaj: boolean) {
    var w = C.w, h = C.h, n = w * h, d = C.d, i: number, c: number;
    var dIn = odleglosc(M, w, h, 1), dOut = odleglosc(M, w, h, 0);
    var r = pas;
    // pole koloru tła B (normalizowany splot pikseli pewnego tła) i herbu F (pewne wnętrze)
    var Bp = [new Float32Array(n), new Float32Array(n), new Float32Array(n)], Bw = new Float32Array(n);
    var Fp = [new Float32Array(n), new Float32Array(n), new Float32Array(n)], Fw = new Float32Array(n);
    for (i = 0; i < n; i++) {
      if (!tloStale && !M[i] && dOut[i] > r) { Bw[i] = 1; for (c = 0; c < 3; c++) Bp[c][i] = d[i * 4 + c]; }
      if (M[i] && dIn[i] > Math.min(r, 2.5)) { var wt = Math.min(1, (dIn[i] - Math.min(r, 2.5)) / 2); Fw[i] = wt; for (c = 0; c < 3; c++) Fp[c][i] = d[i * 4 + c] * wt; }
    }
    if (!tloStale) { for (c = 0; c < 3; c++) rozmyj(Bp[c], w, h, Math.max(4, 2 * r)); rozmyj(Bw, w, h, Math.max(4, 2 * r)); }
    var sF = Math.max(1.5, r * 0.8);
    for (c = 0; c < 3; c++) rozmyj(Fp[c], w, h, sF); rozmyj(Fw, w, h, sF);
    // twarda maska z piórkiem (wykoncz: GaussianBlur(piorko)) — zapas tam, gdzie rzut koloru jest niepewny
    var Mf = new Float32Array(n); for (i = 0; i < n; i++) Mf[i] = M[i];
    rozmyj(Mf, w, h, 0.9);
    var alfa = new Float32Array(n), kol = new Float32Array(n * 3);
    var k = zwezaj ? ogr(sigma / 0.8, 1, 4) : 1; // zwężenie rozmytej krawędzi do ostrej
    for (i = 0; i < n; i++) {
      var a0 = A0[i] / 255;
      kol[i * 3] = d[i * 4]; kol[i * 3 + 1] = d[i * 4 + 1]; kol[i * 3 + 2] = d[i * 4 + 2];
      if (M[i] && dIn[i] > r) { alfa[i] = a0; continue; }
      if (!M[i] && dOut[i] > r) { alfa[i] = 0; continue; }
      var b0: number, b1: number, b2: number;
      if (tloStale) { b0 = tloStale[0]; b1 = tloStale[1]; b2 = tloStale[2]; }
      else if (Bw[i] > 1e-3) { b0 = Bp[0][i] / Bw[i]; b1 = Bp[1][i] / Bw[i]; b2 = Bp[2][i] / Bw[i]; }
      else { alfa[i] = Mf[i] * a0; continue; }
      var e0 = d[i * 4] - b0, e1 = d[i * 4 + 1] - b1, e2 = d[i * 4 + 2] - b2, al: number;
      var maF = Fw[i] > 0.02, f0 = 0, f1 = 0, f2 = 0;
      if (maF) { f0 = Fp[0][i] / Fw[i]; f1 = Fp[1][i] / Fw[i]; f2 = Fp[2][i] / Fw[i]; }
      var g0 = f0 - b0, g1 = f1 - b1, g2 = f2 - b2, gg = g0 * g0 + g1 * g1 + g2 * g2;
      if (maF && gg > 45 * 45) al = (e0 * g0 + e1 * g1 + e2 * g2) / gg;
      else {
        var odl = Math.abs(e0) + Math.abs(e1) + Math.abs(e2);
        al = tloStale ? Math.min(1, odl / 165) : Mf[i]; // herby.wytnij: (255 − jas)/55 na kanał → suma 3 kanałów / 165
        if (!tloStale && odl < 30) al = Math.min(al, odl / 30);
      }
      al = ogr(al, 0, 1);
      // dekontaminacja koloru: F = B + (C − B)/α (przy małej alfie — kolor herbu z sąsiedztwa)
      if (al > 0.02) {
        var o0 = b0 + e0 / Math.max(al, 0.25), o1 = b1 + e1 / Math.max(al, 0.25), o2 = b2 + e2 / Math.max(al, 0.25);
        if (maF && al < 0.6) { var t = (0.6 - al) / 0.6; o0 = o0 * (1 - t) + f0 * t; o1 = o1 * (1 - t) + f1 * t; o2 = o2 * (1 - t) + f2 * t; }
        kol[i * 3] = ogr(o0, 0, 255); kol[i * 3 + 1] = ogr(o1, 0, 255); kol[i * 3 + 2] = ogr(o2, 0, 255);
      }
      alfa[i] = ogr((al - 0.5) * k + 0.5, 0, 1) * a0;
    }
    return { alfa: alfa, kol: kol };
  }

  // ─────────────── obrót (po wycięciu), kontrast, wyostrzanie ───────────────
  function obroc(o: ObrazF, stopnie: number): ObrazF {
    var kat = ((stopnie % 360) + 360) % 360;
    if (!kat) return o;
    var w = o.w, h = o.h, f = o.f, x: number, y: number;
    if (kat % 90 === 0) {
      var nw = kat === 180 ? w : h, nh = kat === 180 ? h : w, g = new Float32Array(nw * nh * 4);
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        var X = kat === 90 ? h - 1 - y : kat === 180 ? w - 1 - x : y, Y = kat === 90 ? x : kat === 180 ? h - 1 - y : w - 1 - x;
        for (var c = 0; c < 4; c++) g[(Y * nw + X) * 4 + c] = f[(y * w + x) * 4 + c];
      }
      return { w: nw, h: nh, f: g };
    }
    var rad = (kat * Math.PI) / 180, cs = Math.cos(rad), sn = Math.sin(rad);
    var W2 = Math.ceil(Math.abs(w * cs) + Math.abs(h * sn)), H2 = Math.ceil(Math.abs(w * sn) + Math.abs(h * cs)), out = new Float32Array(W2 * H2 * 4);
    var cx = w / 2, cy = h / 2, cx2 = W2 / 2, cy2 = H2 / 2;
    for (y = 0; y < H2; y++) for (x = 0; x < W2; x++) {
      var dx = x + 0.5 - cx2, dy = y + 0.5 - cy2, sx = cs * dx + sn * dy + cx - 0.5, sy = -sn * dx + cs * dy + cy - 0.5;
      var x0 = Math.floor(sx), y0 = Math.floor(sy), fx = sx - x0, fy = sy - y0;
      for (var c2 = 0; c2 < 4; c2++) {
        var v = 0;
        for (var t = 0; t < 4; t++) {
          var xx = x0 + (t & 1), yy = y0 + (t >> 1); if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          v += f[(yy * w + xx) * 4 + c2] * ((t & 1) ? fx : 1 - fx) * ((t >> 1) ? fy : 1 - fy);
        }
        out[(y * W2 + x) * 4 + c2] = v;
      }
    }
    return { w: W2, h: H2, f: out };
  }
  /** Rozciągnięcie kontrastu (dodatek na życzenie gracza; proces na oryginałach go nie potrzebował): percentyle 1/99 jasności herbu. */
  function wzmocnijKontrast(kol: Float32Array, alfa: Float32Array, n: number): number {
    var v: number[] = [], krok = Math.max(1, Math.floor(n / 80000)), i: number;
    for (i = 0; i < n; i += krok) if (alfa[i] > 0.8) v.push(0.299 * kol[i * 3] + 0.587 * kol[i * 3 + 1] + 0.114 * kol[i * 3 + 2]);
    if (v.length < 50) return 1;
    v.sort(function (a, b) { return a - b; });
    var lo = percentyl(v, 1), hi = percentyl(v, 99), R = hi - lo;
    if (R >= 205 || R < 8) return 1;
    var g = Math.min(2.4, 235 / R), cel = 10;
    for (i = 0; i < n; i++) for (var c = 0; c < 3; c++) kol[i * 3 + c] = ogr(cel + (kol[i * 3 + c] - lo) * g, 0, 255);
    return g;
  }
  /** Maska wyostrzająca na kolorach (nie premultiplikowanych), rozmycie znormalizowane po alfie — bez ciemnej obwódki na krawędzi. */
  function wyostrz(img: ObrazRGBA, ile: number, sigma: number): ObrazRGBA {
    if (ile <= 0.01) return img;
    var w = img.w, h = img.h, n = w * h, d = img.d, c: number, i: number;
    var A = new Float32Array(n); for (i = 0; i < n; i++) A[i] = d[i * 4 + 3] / 255;
    var Ab = rozmyj(A.slice(), w, h, sigma), out = new Uint8ClampedArray(d);
    for (c = 0; c < 3; c++) {
      var P = new Float32Array(n); for (i = 0; i < n; i++) P[i] = d[i * 4 + c] * A[i];
      rozmyj(P, w, h, sigma);
      for (i = 0; i < n; i++) { if (A[i] <= 0 || Ab[i] < 1e-3) continue; var b = P[i] / Ab[i]; out[i * 4 + c] = ogr(d[i * 4 + c] + ile * (d[i * 4 + c] - b), 0, 255); }
    }
    return { w: w, h: h, d: out };
  }

  // ─────────────── sesja: przygotowanie obrazu roboczego + przetworzenie z poprawkami ───────────────
  function sesja(src0: ObrazRGBA): SesjaHerbu {
    var t0 = teraz();
    var src = src0, L = Math.max(src.w, src.h);
    // dopisz.obrob: bardzo duże źródło (A4) na bieli — kadr do treści przed obróbką (proces: > 1400 px; tu po dekodowaniu ≤ 1024 px)
    if (L > 900) {
      var x0 = src.w, y0 = src.h, x1 = -1, y1 = -1, sd = src.d;
      for (var yy = 0; yy < src.h; yy++) for (var xx = 0; xx < src.w; xx++) { var p = (yy * src.w + xx) * 4; if (sd[p + 3] >= 16 && Math.min(sd[p], sd[p + 1], sd[p + 2]) < 235) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; } }
      if (x1 > x0 && y1 > y0 && (x1 - x0 + 1) * (y1 - y0 + 1) < 0.8 * src.w * src.h) {
        var mg = Math.max(8, Math.round(L * 0.04)); x0 = Math.max(0, x0 - mg); // margines: pas zalewania od ramki musi być tłem
          y0 = Math.max(0, y0 - mg); x1 = Math.min(src.w - 1, x1 + mg); y1 = Math.min(src.h - 1, y1 + mg);
        var cw = x1 - x0 + 1, ch = y1 - y0 + 1, cd = new Uint8ClampedArray(cw * ch * 4);
        for (var y2 = 0; y2 < ch; y2++) cd.set(sd.subarray(((y0 + y2) * src.w + x0) * 4, ((y0 + y2) * src.w + x0 + cw) * 4), y2 * cw * 4);
        src = { w: cw, h: ch, d: cd }; L = Math.max(cw, ch);
      }
    }
    var s = L > ROB_MAX ? ROB_MAX / L : L < ROB_MIN ? ROB_MIN / L : 1;
    var rob = s === 1 ? src : skaluj(src, Math.max(1, Math.round(src.w * s)), Math.max(1, Math.round(src.h * s)));
    var W = rob.w, H = rob.h, N = W * H;
    var A0 = new Uint8ClampedArray(N); for (var i0 = 0; i0 < N; i0++) A0[i0] = rob.d[i0 * 4 + 3];
    var szumN = szum(rob);
    var Cm = szumN > 2.2 ? mediana3(rob) : rob; // maska z obrazu po medianie (wytnij_tlo.kolor: mediana)
    var Ck = szumN > 3.5 ? Cm : rob; // kolory: odszumione tylko przy wyraźnym szumie (JPEG, ziarno)
    var oc0 = ocena(rob), lum = jasnosc(Cm);
    var tPrzyg = teraz() - t0;
    var pamiec: { tol: number; met: string; metoda: string; M: Uint8Array; tlo: number[] | null; opis: string; trudne: boolean; czysta?: Uint8Array; sigma: number } | null = null;

    function rogiMaski(M: Uint8Array): number {
      var k = Math.max(2, Math.round(Math.min(W, H) * 0.02)), nr = 0;
      var rog = function (y0r: number, x0r: number) { var s2 = 0; for (var y = y0r; y < y0r + k; y++) for (var x = x0r; x < x0r + k; x++) s2 += M[y * W + x]; return s2 / (k * k); };
      if (rog(0, 0) > 0.5) nr++; if (rog(0, W - k) > 0.5) nr++; if (rog(H - k, 0) > 0.5) nr++; if (rog(H - k, W - k) > 0.5) nr++;
      return nr;
    }
    function ramkaMaski(M: Uint8Array, pas: number): number { // udział herbu w pasie przy ramce
      var a = 0, b = 0;
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { if (x >= pas && x < W - pas && y >= pas && y < H - pas) continue; b++; if (M[y * W + x]) a++; }
      return a / Math.max(1, b);
    }
    function srednia(M: Uint8Array): number { var s2 = 0; for (var i = 0; i < N; i++) s2 += M[i]; return s2 / N; }
    function kolorTla(tlo: Uint8Array): number[] {
      var r: number[] = [], g: number[] = [], b: number[] = [], krok = Math.max(1, Math.floor(N / 50000));
      for (var i = 0; i < N; i += krok) if (tlo[i] && Cm.d[i * 4 + 3] >= 16) { r.push(Cm.d[i * 4]); g.push(Cm.d[i * 4 + 1]); b.push(Cm.d[i * 4 + 2]); }
      var so = function (a: number[]) { a.sort(function (u, v) { return u - v; }); return percentyl(a, 50); };
      return r.length ? [so(r), so(g), so(b)] : [255, 255, 255];
    }
    var gradL: Float32Array | null = null;
    /** Średni gradient jasności na granicy maski (wygładzenie σ 1) — im wyżej, tym lepiej granica trzyma się konturu herbu. */
    function zgodnoscKrawedzi(M: Uint8Array): number {
      if (!gradL) {
        var l = rozmyj(lum.slice(), W, H, 1), g = new Float32Array(N);
        for (var y = 1; y < H - 1; y++) for (var x = 1; x < W - 1; x++) { var i = y * W + x, gx = (l[i + 1] - l[i - 1]) / 2, gy = (l[i + W] - l[i - W]) / 2; g[i] = Math.sqrt(gx * gx + gy * gy); }
        gradL = g;
      }
      var s2 = 0, c = 0;
      for (var y2 = 1; y2 < H - 1; y2++) for (var x2 = 1; x2 < W - 1; x2++) {
        var j = y2 * W + x2; if (!M[j] || (M[j - 1] && M[j + 1] && M[j - W] && M[j + W])) continue;
        var m = Math.max(gradL[j], gradL[j - 1], gradL[j + 1], gradL[j - W], gradL[j + W]); s2 += m; c++;
      }
      return c ? s2 / c : 0;
    }
    function odwroc(t: Uint8Array): Uint8Array { var m = new Uint8Array(N); for (var i = 0; i < N; i++) m[i] = t[i] ? 0 : 1; return m; }

    /** wytnij.py bez_tla: kolejność procesu (alfa → biel 226 → biel 200 → kolor narożników) + zapasy dla tła,
     *  które proces zostawiał do ręcznego przepisu (szachownica, gradient = zalewanie, zdjęcie = grabcut). */
    function wybierzTlo(tol: number, wymus: string | undefined) {
      var dt = (tol - 50) / 50; // −1…1
      var pas = Math.max(2, Math.round(Math.max(W, H) * 0.015));
      var dobra = function (M: Uint8Array, maxRamka: number) { var m = srednia(M); return m > 0.08 && m < 0.995 && rogiMaski(M) < 3 && ramkaMaski(M, pas) < maxRamka; };
      var chce = function (nazwa: string) { return !wymus || wymus === nazwa; };
      // 1. obraz z przezroczystością zostaje (wytnij.py: przezroczyste ≥ 0,5% i < 3 kryjące rogi)
      if (chce("alfa") && oc0.przezroczyste >= 0.005 && oc0.rogi < 3) {
        var Ma = new Uint8Array(N); for (var i = 0; i < N; i++) Ma[i] = A0[i] > 8 ? 1 : 0;
        return { met: "alfa", M: Ma, tlo: null as number[] | null, opis: "herb już bez tła — zostaje nietknięty", trudne: false };
      }
      // 1a. fałszywa przezroczystość (audyt.py: SZACHOWNICA)
      if (chce("szachownica") && (oc0.wady.indexOf("SZACHOWNICA") >= 0 || wymus === "szachownica")) {
        var Ms = odwroc(szachownicaTlo(Cm, pas));
        if (dobra(Ms, 0.25) || wymus) return { met: "szachownica", M: Ms, tlo: null, opis: "„szachownica” udająca przezroczystość — usunięta", trudne: false };
      }
      // 2. białe tło od krawędzi (herby.wytnij / wytnij_tlo.biel: 226, potem 200)
      var progi = [226 - dt * 18, 200 - dt * 18];
      for (var pi = 0; pi < 2; pi++) {
        if (!chce("biel")) break;
        var tB = biel(Cm, progi[pi], pas), Mb = odwroc(tB);
        if (dobra(Mb, 0.2) || (wymus && pi === 1)) return { met: "biel", M: Mb, tlo: kolorTla(tB), opis: "białe tło", trudne: false };
      }
      // 3. jednolite tło w kolorze narożników (wytnij.py: mediana rogów, 90% w promieniu 40 → kolor(…, 50))
      var k = Math.max(2, Math.floor(Math.min(W, H) / 50)), rg: number[][] = [];
      var dodajRog = function (y0r: number, x0r: number) { for (var y = y0r; y < y0r + k; y++) for (var x = x0r; x < x0r + k; x++) { var p2 = (y * W + x) * 4; rg.push([Cm.d[p2], Cm.d[p2 + 1], Cm.d[p2 + 2]]); } };
      dodajRog(0, 0); dodajRog(0, W - k); dodajRog(H - k, 0); dodajRog(H - k, W - k);
      var med = [0, 1, 2].map(function (c) { return percentyl(rg.map(function (p3) { return p3[c]; }).sort(function (a, b) { return a - b; }), 50); });
      var blisko = 0; for (var j = 0; j < rg.length; j++) if (Math.abs(rg[j][0] - med[0]) + Math.abs(rg[j][1] - med[1]) + Math.abs(rg[j][2] - med[2]) < 40) blisko++;
      if (chce("kolor") && (blisko / rg.length > 0.9 || wymus)) {
        var tK = kolor(Cm, med, 50 * (1 + dt * 0.6), pas), Mk = odwroc(tK);
        if (dobra(Mk, 0.2) || wymus) return { met: "kolor", M: Mk, tlo: kolorTla(tK), opis: "jednolite tło", trudne: false };
      }
      // 4. gradient / szum: wytnij_tlo.zalewanie(tol=48) z pamięcią koloru
      var tZ = zalewanie(Cm, 48 * (1 + dt * 0.6), 80 * (1 + dt * 0.5), pas, null), Mz = odwroc(tZ);
      var Mz1 = najwieksze(Mz, W, H, 0.01), Mz2 = skupisko(Mz1, W, H), plamy = srednia(Mz1) - srednia(Mz2);
      var mk = mapyKrawedzi(lum, W, H), kb: number[] = [];
      for (var yb = 0; yb < H; yb += 2) for (var xb = 0; xb < W; xb += 2) { if (xb >= pas && xb < W - pas && yb >= pas && yb < H - pas) continue; kb.push(mk.kontr[yb * W + xb]); }
      kb.sort(function (u, v) { return u - v; });
      var faktura = percentyl(kb, 75); // ziarno/faktura tła w pasie przy ramce: gradient ~0–8, zdjęcie > 12
      if (chce("zalewanie") && ((dobra(Mz, 0.05) && plamy < 0.01 && faktura < 12) || wymus === "zalewanie")) return { met: "zalewanie", M: Mz1, tlo: null, opis: "tło z gradientem lub szumem", trudne: false };
      // 5. tło złożone (zdjęcie): zalewanie „miękkie” (przez rozmyte plamy faktury, nie przez ostry kontur herbu),
      //    potem wytnij_tlo.grabcut → wykoncz (największe składowe, dziury wypełnione); start: skupisko herbu
      var progM = Math.max(3.5, 2.2 * mk.ostre) * (1 - dt * 0.25);
      tZ = zalewanie(Cm, 48 * (1 + dt * 0.6), 80 * (1 + dt * 0.5), pas, { kontr: mk.kontr, sig: mk.sig, prog: progM });
      Mz = odwroc(tZ); Mz1 = najwieksze(Mz, W, H, 0.01); Mz2 = skupisko(Mz1, W, H, mk.sig, progM);
      var gc = grabcut(Cm, odwroc(Mz2), -dt * 2.5, 0.06);
      if (!gc.fg || !gc.bg) return { met: "grabcut", M: Mz2, tlo: null, opis: "złożone tło (zdjęcie)", trudne: true };
      var Mg = wypelnijDziury(skupisko(najwieksze(gc.maska, W, H, 0.01), W, H), W, H);
      // pas przy krawędzi w pełnej rozdzielczości: piksel wg modeli kolorów (z lekką preferencją wstępnej decyzji)
      var dI = odleglosc(Mg, W, H, 1), dO = odleglosc(Mg, W, H, 0), R = gc.skala * 1.5 + 1, Mr: Uint8Array = Mg.slice();
      for (var q = 0; q < N; q++) {
        if ((Mg[q] ? dI[q] : dO[q]) > R) continue;
        var cf = kosztGmm(gc.fg, Cm.d[q * 4], Cm.d[q * 4 + 1], Cm.d[q * 4 + 2]), cb = kosztGmm(gc.bg, Cm.d[q * 4], Cm.d[q * 4 + 1], Cm.d[q * 4 + 2]) - dt * 2.5;
        Mr[q] = cf + (Mg[q] ? -1 : 1) < cb ? 1 : 0;
      }
      Mr = wypelnijDziury(skupisko(najwieksze(Mr, W, H, 0.01), W, H), W, H);
      // wybór jak przy ocenie wzrokowej przepisów: granica maski ma leżeć na krawędziach obrazu (herb), nie w fakturze tła
      var Mz3 = wypelnijDziury(Mz2, W, H), oG = zgodnoscKrawedzi(Mr), oZ = zgodnoscKrawedzi(Mz3);
      if (wymus !== "grabcut" && oZ >= oG) return { met: "zalewanie", M: Mz3, tlo: null, opis: "złożone tło (zdjęcie)", trudne: !dobra(Mz3, 0.25) || oZ < 12 };
      return { met: "grabcut", M: Mr, tlo: null, opis: "złożone tło (zdjęcie)", trudne: !dobra(Mr, 0.25) || oG < 12 };
    }

    function przetworz(o: OpcjeHerbu, postep?: PostepHerbu): WynikHerbu {
      var cz: Record<string, number> = { przygotowanie: tPrzyg }, t = teraz(), ostrz: string[] = [];
      var P = function (e: number, u: number) { if (postep) postep(ETAPY[e], u); };
      var tol = o.tolerancja == null ? 50 : ogr(o.tolerancja, 0, 100), BOK = o.bok || 256;
      P(1, 0.15);
      if (!pamiec || pamiec.tol !== tol || pamiec.met !== (o.metoda || "")) {
        P(2, 0.25);
        var wy = wybierzTlo(tol, o.metoda);
        pamiec = { tol: tol, met: o.metoda || "", metoda: wy.met, M: wy.M, tlo: wy.tlo, opis: wy.opis, trudne: wy.trudne, sigma: 0.8 };
      }
      var metoda = pamiec.metoda;
      cz.tlo = teraz() - t; t = teraz();
      P(3, 0.5);
      // sprzątanie maski: resztki ramki (popraw_krawedzie), drobinki; potem pędzel gracza (ma ostatnie słowo)
      if (!pamiec.czysta) { // maska po sprzątaniu i σ — liczone raz na wycięcie; pędzel, obrót i wielkość ich nie zmieniają
        var Mc = pamiec.M;
        if (metoda !== "alfa") { Mc = poprawKrawedzie(Mc, W, H, Math.max(W, H) / 266); Mc = bezDrobinek(Mc, W, H, Math.max(12, Math.round(N * 0.0004))); }
        pamiec.czysta = Mc; pamiec.sigma = metoda === "alfa" ? 0.8 : rozmycieKrawedzi(lum, Mc, W, H);
      }
      var M = pamiec.czysta;
      var pd = o.pedzel || [];
      if (pd.length) {
        M = M.slice();
        for (var pi = 0; pi < pd.length; pi++) {
          var pc = pd[pi], cx = pc.x * W, cy = pc.y * H, rr = Math.max(1, pc.r * Math.max(W, H)), r2 = rr * rr;
          for (var y = Math.max(0, Math.floor(cy - rr)); y <= Math.min(H - 1, Math.ceil(cy + rr)); y++)
            for (var x = Math.max(0, Math.floor(cx - rr)); x <= Math.min(W - 1, Math.ceil(cx + rr)); x++)
              if ((x + 0.5 - cx) * (x + 0.5 - cx) + (y + 0.5 - cy) * (y + 0.5 - cy) <= r2) M[y * W + x] = pc.usun ? 0 : A0[y * W + x] > 8 ? 1 : 0;
        }
      }
      // rozmycie źródła (σ) i szerokość pasa matowania
      var sigma = pamiec.sigma;
      var pas = Math.round(ogr(1.5 + 2.2 * sigma, 2, 12)) + (metoda === "grabcut" ? 1 : 0);
      var alfa: Float32Array, kol: Float32Array, i: number;
      if (metoda === "alfa" && !pd.length) {
        alfa = new Float32Array(N); kol = new Float32Array(N * 3);
        for (i = 0; i < N; i++) { alfa[i] = A0[i] / 255; kol[i * 3] = rob.d[i * 4]; kol[i * 3 + 1] = rob.d[i * 4 + 1]; kol[i * 3 + 2] = rob.d[i * 4 + 2]; }
      } else if (metoda === "alfa") {
        alfa = new Float32Array(N); kol = new Float32Array(N * 3);
        for (i = 0; i < N; i++) { alfa[i] = M[i] ? A0[i] / 255 : 0; kol[i * 3] = rob.d[i * 4]; kol[i * 3 + 1] = rob.d[i * 4 + 1]; kol[i * 3 + 2] = rob.d[i * 4 + 2]; }
      } else {
        var mt = matuj(Ck, M, pamiec.tlo, sigma, pas, A0, !o.surowy); alfa = mt.alfa; kol = mt.kol;
      }
      cz.krawedz = teraz() - t; t = teraz();
      P(4, 0.7);
      var zysk = 1;
      if (metoda !== "alfa" && !o.surowy) zysk = wzmocnijKontrast(kol, alfa, N);
      // obraz premultiplikowany → obrót → kadr (alfa > 8, jak wytnij.py: kadr) → skalowanie premul. do BOK (herby.wytnij)
      var F = new Float32Array(N * 4);
      for (i = 0; i < N; i++) { var a = alfa[i] * 255; F[i * 4] = kol[i * 3] * alfa[i]; F[i * 4 + 1] = kol[i * 3 + 1] * alfa[i]; F[i * 4 + 2] = kol[i * 3 + 2] * alfa[i]; F[i * 4 + 3] = a; }
      var fo: ObrazF = { w: W, h: H, f: F };
      if (o.obrot) fo = obroc(fo, o.obrot);
      P(5, 0.85);
      var bx0 = fo.w, by0 = fo.h, bx1 = -1, by1 = -1;
      for (var yy2 = 0; yy2 < fo.h; yy2++) for (var xx2 = 0; xx2 < fo.w; xx2++) if (fo.f[(yy2 * fo.w + xx2) * 4 + 3] > 8) { if (xx2 < bx0) bx0 = xx2; if (xx2 > bx1) bx1 = xx2; if (yy2 < by0) by0 = yy2; if (yy2 > by1) by1 = yy2; }
      if (bx1 < 0) { bx0 = 0; by0 = 0; bx1 = fo.w - 1; by1 = fo.h - 1; ostrz.push("Po wycięciu nic nie zostało — zmniejsz tolerancję albo przywróć herb pędzlem."); }
      var kw = bx1 - bx0 + 1, kh = by1 - by0 + 1, kf = new Float32Array(kw * kh * 4);
      for (var y3 = 0; y3 < kh; y3++) kf.set(fo.f.subarray(((by0 + y3) * fo.w + bx0) * 4, ((by0 + y3) * fo.w + bx0 + kw) * 4), y3 * kw * 4);
      var skala = ogr(o.skala == null ? 1 : o.skala, 0.5, 1), Lb = Math.max(1, Math.round(BOK * skala)), sk = Lb / Math.max(kw, kh);
      var nw = Math.max(1, Math.round(kw * sk)), nh = Math.max(1, Math.round(kh * sk));
      var mal = zF(skalujF({ w: kw, h: kh, f: kf }, nw, nh));
      // wyostrzenie: tyle, ile zostało rozmycia po zmniejszeniu (ostre źródło → 0)
      var sigOut = sigma * sk, ile = ogr((sigOut - 0.45) * 1.6, 0, 1.1);
      if (metoda === "alfa") ile = ogr((sigOut - 0.6) * 1.2, 0, 0.8);
      if (o.surowy) ile = 0;
      var ostrPrzed = ostrosc(mal);
      mal = wyostrz(mal, ile, 0.9);
      // margines 2% (herby.wytnij: m = round(bok·0,02)) + wyśrodkowanie przy pomniejszeniu
      var m = Math.round(BOK * 0.02), padL = Math.round((BOK - Lb) / 2);
      var CW = nw + 2 * m + 2 * padL, CH = nh + 2 * m + 2 * padL;
      var out = new Uint8ClampedArray(CW * CH * 4);
      for (var y4 = 0; y4 < nh; y4++) out.set(mal.d.subarray(y4 * nw * 4, (y4 + 1) * nw * 4), ((y4 + m + padL) * CW + m + padL) * 4);
      var wynik: ObrazRGBA = { w: CW, h: CH, d: out };
      cz.wykonczenie = teraz() - t; t = teraz();
      // kontrola jak w procesie (audyt.ocena): BRAK_ALFY / PROSTOKAT / SZACHOWNICA = źle; „cienki” = sam napis
      var oc = ocena(wynik);
      if (oc.wady.indexOf("BRAK_ALFY") >= 0 || oc.wady.indexOf("PROSTOKAT") >= 0 || oc.wady.indexOf("SZACHOWNICA") >= 0)
        ostrz.push("Wynik wciąż wygląda jak kwadrat z tłem — zwiększ tolerancję albo usuń tło pędzlem.");
      if (oc.pokrycie < 0.12 && bx1 >= 0) ostrz.push("Herb wyszedł bardzo cienki (sam napis?) — sprawdź, czy to właściwy plik.");
      if (pamiec.trudne) ostrz.push("Tło jest złożone — obejrzyj krawędzie i w razie potrzeby popraw pędzlem.");
      // podgląd maski do pędzla: obraz roboczy ≤ 320 px, usunięte tło przyciemnione na czerwono
      var ms = Math.min(1, 320 / Math.max(W, H)), mw = Math.max(1, Math.round(W * ms)), mh = Math.max(1, Math.round(H * ms));
      var pm = new Uint8ClampedArray(mw * mh * 4);
      for (var y5 = 0; y5 < mh; y5++) for (var x5 = 0; x5 < mw; x5++) {
        var xs = Math.min(W - 1, Math.floor((x5 + 0.5) / ms)), ys = Math.min(H - 1, Math.floor((y5 + 0.5) / ms)), si = ys * W + xs, di = (y5 * mw + x5) * 4;
        var al2 = alfa[si], a0 = rob.d[si * 4 + 3] / 255;
        for (var c = 0; c < 3; c++) {
          var v = rob.d[si * 4 + c] * a0 + 40 * (1 - a0); // przezroczyste źródło na ciemnym tle
          var tint = c === 0 ? 150 : 18;
          pm[di + c] = v * (0.3 + 0.7 * al2) + tint * 0.7 * (1 - al2);
        }
        pm[di + 3] = 255;
      }
      P(6, 1);
      cz.razem = cz.przygotowanie + cz.tlo + cz.krawedz + cz.wykonczenie + (teraz() - t);
      return {
        obraz: wynik, maska: { w: mw, h: mh, d: pm }, metoda: metoda, opisMetody: pamiec.opis, ostrzezenia: ostrz,
        metryki: { sigma: sigma, szum: szumN, pas: pas, zyskKontrastu: zysk, wyostrzenie: ile, ostroscPrzedWyostrzeniem: ostrPrzed, ostrosc: ostrosc(mal), kontrast: kontrast(mal), pokrycie: oc.pokrycie },
        czasy: cz,
      };
    }
    return { w: W, h: H, przetworz: przetworz };
  }

  return { sesja: sesja, ocena: ocena, skaluj: skaluj, ostrosc: ostrosc, kontrast: kontrast, ETAPY: ETAPY };
}
