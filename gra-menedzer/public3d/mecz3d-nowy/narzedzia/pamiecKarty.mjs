// Ile pamięci karty graficznej zamówiła strona: liczone z wywołań WebGL (tekstury z poziomami, bufory, cele rysowania z próbkami). Skrypt startowy dla przegladarka.otworz({ przed: licznikKarty }); odczyt: window.__karta().
export const licznikKarty = () => {
  const P = WebGL2RenderingContext.prototype, T = new Map(), B = new Map(), R = new Map(), akt = new WeakMap(), st = (gl) => { let s = akt.get(gl); if (!s) akt.set(gl, (s = { j: 0, t: {}, b: {}, r: null })); return s; };
  const BPP = { 0x8058: 4, 0x8c43: 4, 0x881a: 8, 0x8814: 16, 0x822d: 2, 0x822f: 4, 0x8229: 1, 0x822b: 2, 0x8c3a: 4, 0x8d62: 2, 0x81a5: 2, 0x81a6: 4, 0x8cac: 4, 0x88f0: 4, 0x8cad: 8, 0x8051: 3, 0x8c41: 3, 0x1908: 4, 0x1907: 3, 0x8230: 8, 0x822e: 4, 0x8d70: 16, 0x8236: 4 }, bpp = (f) => BPP[f] ?? 4;
  const ob = (n, f) => { const s = P[n]; P[n] = function (...a) { f(this, a); return s.apply(this, a); }; };
  ob("activeTexture", (g, [u]) => { st(g).j = u; }); ob("bindTexture", (g, [c, t]) => { st(g).t[st(g).j + "|" + c] = t; }); ob("bindBuffer", (g, [c, b]) => { st(g).b[c] = b; }); ob("bindRenderbuffer", (g, [, r]) => { st(g).r = r; });
  const cel = (c) => (c >= 0x8515 && c <= 0x851a ? 0x8513 : c), tex = (g, c) => st(g).t[st(g).j + "|" + cel(c)];
  ob("texStorage2D", (g, [c, l, f, w, h]) => { const t = tex(g, c); if (!t) return; let s = 0; for (let i = 0; i < l; i++) s += Math.max(1, w >> i) * Math.max(1, h >> i); T.set(t, s * bpp(f) * (c === 0x8513 ? 6 : 1)); });
  ob("texStorage3D", (g, [c, l, f, w, h, d]) => { const t = tex(g, c); if (!t) return; let s = 0; for (let i = 0; i < l; i++) s += Math.max(1, w >> i) * Math.max(1, h >> i) * d; T.set(t, s * bpp(f)); });
  ob("texImage2D", (g, a) => { const t = tex(g, a[0]); if (!t || a[1] !== 0) return; const w = a.length >= 9 ? a[3] : (a[5]?.width ?? 1), h = a.length >= 9 ? a[4] : (a[5]?.height ?? 1); T.set(t, w * h * bpp(a[2])); }); ob("generateMipmap", (g, [c]) => { const t = tex(g, c); if (t && T.has(t) && !t.__mip) { t.__mip = 1; T.set(t, T.get(t) * 1.333); } });
  ob("bufferData", (g, [c, d]) => { const b = st(g).b[c]; if (b) B.set(b, typeof d === "number" ? d : (d?.byteLength ?? 0)); }); ob("renderbufferStorage", (g, [, f, w, h]) => { if (st(g).r) R.set(st(g).r, w * h * bpp(f)); }); ob("renderbufferStorageMultisample", (g, [, n, f, w, h]) => { if (st(g).r) R.set(st(g).r, w * h * bpp(f) * Math.max(1, n)); });
  ob("deleteTexture", (_g, [t]) => T.delete(t)); ob("deleteBuffer", (_g, [b]) => B.delete(b)); ob("deleteRenderbuffer", (_g, [r]) => R.delete(r));
  const MB = (m) => Math.round([...m.values()].reduce((a, b) => a + b, 0) / 1048576); window.__karta = () => ({ tekstury: MB(T), bufory: MB(B), cele: MB(R), najwieksze: [...T.values()].sort((a, b) => b - a).slice(0, 12).map((x) => +(x / 1048576).toFixed(1)), ile: T.size });
};
