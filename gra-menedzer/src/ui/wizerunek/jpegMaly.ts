// Generator wizerunku — natywny odczyt kolorów zdjęcia BEZ canvasu i bez nowych natywnych zależności:
// mały dekoder JPEG (baseline, Huffman) liczący tylko współczynniki DC — każdy blok 8×8 daje jeden piksel (obraz 1/8),
// co w zupełności wystarcza do średniej karnacji, koloru włosów i obrysu fryzury. Czysty TypeScript (Hermes, Node, web).
// Progresywny JPEG/PNG → null (wtedy zostają kolory domyślne, jak dotąd).

function zBase64(b64: string): Uint8Array {
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const map = new Int16Array(128).fill(-1); for (let i = 0; i < 64; i++) map[A.charCodeAt(i)] = i;
  map["-".charCodeAt(0)] = 62; map["_".charCodeAt(0)] = 63;
  const out = new Uint8Array(Math.floor((b64.length * 3) / 4)); let n = 0, buf = 0, bits = 0;
  for (let i = 0; i < b64.length; i++) { const c = b64.charCodeAt(i); const v = c < 128 ? map[c] : -1; if (v < 0) continue; buf = (buf << 6) | v; bits += 6; if (bits >= 8) { bits -= 8; out[n++] = (buf >> bits) & 255; } }
  return out.subarray(0, n);
}

interface Huff { kody: Map<number, number>[] } // dla długości 1..16: kod → wartość
function budujHuff(dl: Uint8Array, wart: Uint8Array): Huff {
  const kody: Map<number, number>[] = []; let kod = 0, k = 0;
  for (let l = 1; l <= 16; l++) { const m = new Map<number, number>(); for (let i = 0; i < dl[l - 1]; i++) m.set(kod++, wart[k++]); kody[l] = m; kod <<= 1; }
  return { kody };
}

/** Obraz w skali 1/8 (RGBA) z JPEG-a baseline; null, gdy format nieobsługiwany. */
export function jpegDoMalego(dane: Uint8Array | string): { w: number; h: number; px: Uint8ClampedArray } | null {
  try {
    const d = typeof dane === "string" ? zBase64(dane.replace(/^data:[^,]*,/, "")) : dane;
    if (d[0] !== 0xff || d[1] !== 0xd8) return null;
    const kwant: number[][] = [], dcT: Huff[] = [], acT: Huff[] = [];
    let W = 0, H = 0, dri = 0; let kompo: { id: number; h: number; v: number; q: number; td?: number; ta?: number }[] = [];
    let p = 2;
    while (p < d.length) {
      if (d[p] !== 0xff) { p++; continue; }
      const mk = d[p + 1]; p += 2;
      if (mk === 0xd8 || (mk >= 0xd0 && mk <= 0xd7) || mk === 0x01) continue;
      const len = (d[p] << 8) | d[p + 1]; const seg = d.subarray(p + 2, p + len);
      if (mk === 0xdb) { let i = 0; while (i < seg.length) { const pq = seg[i] >> 4, tq = seg[i] & 15; i++; const t: number[] = []; for (let j = 0; j < 64; j++) { t.push(pq ? (seg[i] << 8) | seg[i + 1] : seg[i]); i += pq ? 2 : 1; } kwant[tq] = t; } }
      else if (mk === 0xc0 || mk === 0xc1) { H = (seg[1] << 8) | seg[2]; W = (seg[3] << 8) | seg[4]; kompo = []; for (let i = 0; i < seg[5]; i++) kompo.push({ id: seg[6 + i * 3], h: seg[7 + i * 3] >> 4, v: seg[7 + i * 3] & 15, q: seg[8 + i * 3] }); }
      else if (mk === 0xc2 || mk === 0xc3) return null; // progresywny / bezstratny
      else if (mk === 0xc4) { let i = 0; while (i < seg.length) { const tc = seg[i] >> 4, th = seg[i] & 15; const dl = seg.subarray(i + 1, i + 17); let n = 0; for (const x of dl) n += x; const h = budujHuff(dl, seg.subarray(i + 17, i + 17 + n)); (tc ? acT : dcT)[th] = h; i += 17 + n; } }
      else if (mk === 0xdd) dri = (seg[0] << 8) | seg[1];
      else if (mk === 0xda) {
        for (let i = 0; i < seg[0]; i++) { const c = kompo.find((k) => k.id === seg[1 + i * 2]); if (c) { c.td = seg[2 + i * 2] >> 4; c.ta = seg[2 + i * 2] & 15; } }
        return dekoduj(d, p + len, W, H, kompo, kwant, dcT, acT, dri);
      }
      p += len;
    }
    return null;
  } catch { return null; }
}

function dekoduj(d: Uint8Array, start: number, W: number, H: number, kompo: { h: number; v: number; q: number; td?: number; ta?: number }[], kwant: number[][], dcT: Huff[], acT: Huff[], dri: number) {
  const hMax = Math.max(...kompo.map((c) => c.h)), vMax = Math.max(...kompo.map((c) => c.v));
  const mcuX = Math.ceil(W / (8 * hMax)), mcuY = Math.ceil(H / (8 * vMax));
  const bw = mcuX * hMax, bh = mcuY * vMax; // siatka bloków luminancji
  const plany = kompo.map((c) => ({ c, w: mcuX * c.h, dane: new Float32Array(mcuX * c.h * mcuY * c.v), pred: 0 }));
  let p = start, bufor = 0, bity = 0;
  const bit = () => {
    if (bity === 0) { if (p >= d.length) return 0; let b = d[p++]; if (b === 0xff) { const n = d[p]; if (n === 0) p++; else if (n >= 0xd0 && n <= 0xd7) { b = 0; } } bufor = b; bity = 8; }
    bity--; return (bufor >> bity) & 1;
  };
  const odbierz = (n: number) => { let v = 0; for (let i = 0; i < n; i++) v = (v << 1) | bit(); return v; };
  const rozszerz = (v: number, n: number) => (n && v < 1 << (n - 1) ? v - (1 << n) + 1 : v);
  const huff = (h: Huff) => { let kod = 0; for (let l = 1; l <= 16; l++) { kod = (kod << 1) | bit(); const v = h.kody[l].get(kod); if (v !== undefined) return v; } throw new Error("huffman"); };
  const restart = () => { bity = 0; while (p < d.length - 1 && !(d[p] === 0xff && d[p + 1] >= 0xd0 && d[p + 1] <= 0xd7)) p++; if (p < d.length - 1) p += 2; for (const pl of plany) pl.pred = 0; };
  let mcu = 0;
  for (let my = 0; my < mcuY; my++) for (let mx = 0; mx < mcuX; mx++) {
    if (dri && mcu > 0 && mcu % dri === 0) restart();
    mcu++;
    for (const pl of plany) for (let by = 0; by < pl.c.v; by++) for (let bx = 0; bx < pl.c.h; bx++) {
      const s = huff(dcT[pl.c.td ?? 0]); pl.pred += rozszerz(odbierz(s), s);
      for (let k = 1; k < 64;) { const rs = huff(acT[pl.c.ta ?? 0]); const r = rs >> 4, sz = rs & 15; if (sz === 0) { if (r === 15) { k += 16; continue; } break; } k += r; odbierz(sz); k++; }
      pl.dane[(my * pl.c.v + by) * pl.w + mx * pl.c.h + bx] = (pl.pred * (kwant[pl.c.q]?.[0] ?? 1)) / 8 + 128;
    }
  }
  const w = Math.ceil(W / 8), h = Math.ceil(H / 8), px = new Uint8ClampedArray(w * h * 4);
  const wartosc = (i: number, x: number, y: number) => { const pl = plany[i]; if (!pl) return 128; const sx = Math.min(pl.w - 1, Math.floor((x * pl.c.h) / hMax)), sy = Math.floor((y * pl.c.v) / vMax); return pl.dane[sy * pl.w + sx]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const Y = wartosc(0, x, y), Cb = plany.length >= 3 ? wartosc(1, x, y) - 128 : 0, Cr = plany.length >= 3 ? wartosc(2, x, y) - 128 : 0;
    const o = (y * w + x) * 4; px[o] = Y + 1.402 * Cr; px[o + 1] = Y - 0.344136 * Cb - 0.714136 * Cr; px[o + 2] = Y + 1.772 * Cb; px[o + 3] = 255;
  }
  void bw; void bh;
  return { w, h, px };
}

/** Przeskalowanie (najbliższy sąsiad) do N×N — wejście analizy kolorów (kadr 1:1 z systemowego wyboru zdjęcia). */
export function doKwadratu(o: { w: number; h: number; px: Uint8ClampedArray }, N = 64): Uint8ClampedArray {
  const out = new Uint8ClampedArray(N * N * 4), bok = Math.min(o.w, o.h), x0 = (o.w - bok) / 2, y0 = (o.h - bok) / 2;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const sx = Math.min(o.w - 1, Math.floor(x0 + (x + 0.5) * bok / N)), sy = Math.min(o.h - 1, Math.floor(y0 + (y + 0.5) * bok / N));
    const i = (sy * o.w + sx) * 4, j = (y * N + x) * 4; out[j] = o.px[i]; out[j + 1] = o.px[i + 1]; out[j + 2] = o.px[i + 2]; out[j + 3] = 255;
  }
  return out;
}
