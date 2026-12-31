// Licznik pamięci karty graficznej osobno dla każdego kontekstu WebGL (wstrzykiwany przed startem strony): tekstury (prawdziwy format, mipmapy, tablice morfów), bufory siatek,
// cele rysowania i płótno. window.__gpu.stan() → { razem, szczyt, konteksty: [...] } w MB; window.__gpu.szczytOdNowa(); window.__gpu.najwieksze(nr, ile).
(() => {
  const B = { 0x8058: 4, 0x8C43: 4, 0x8051: 3, 0x8C41: 3, 0x881A: 8, 0x8814: 16, 0x881B: 6, 0x8815: 12, 0x8229: 1, 0x822B: 2, 0x822D: 2, 0x822E: 4, 0x822F: 4, 0x8230: 8, 0x8C3A: 4, 0x8C3D: 4, 0x8059: 4, 0x81A5: 2, 0x81A6: 4, 0x88F0: 4, 0x8CAC: 4, 0x8CAD: 8, 0x8D62: 2, 0x8056: 2, 0x8057: 2, 0x8232: 1, 0x8236: 4, 0x8234: 2, 0x8D7C: 4, 0x8D70: 16, 0x8D76: 8 };
  const bajt = (f) => B[f] ?? (f >= 0x83F0 && f <= 0x83F1 || f >= 0x8C4C && f <= 0x8C4D || f >= 0x9274 && f <= 0x9277 ? 0.5 : f >= 0x83F2 && f <= 0x83F3 || f >= 0x8C4E && f <= 0x8C4F || f >= 0x8E8C && f <= 0x8E8F || f >= 0x9278 && f <= 0x9279 || f === 0x93B0 || f === 0x93D0 ? 1 : 4);
  const P = WebGL2RenderingContext.prototype, K = new Map(), CUBE = 0x8513, MB = 1048576, cel = (t) => (t >= 0x8515 && t <= 0x851A ? CUBE : t); let nr = 0, szczyt = 0, szczytOpis = "", wyslane = 0, programy = 0;
  const kon = (g) => { let k = K.get(g); if (!k) K.set(g, (k = { nr: ++nr, g, t: new Map(), u: new Map(), r: new Map(), w: {}, s: 0, szczyt: 0, ileMaks: 0, od: Math.round(performance.now()), msaa: !!g.getContextAttributes?.()?.antialias })); return k; };
  const zywy = (k) => { try { return !k.martwy && !(k.martwy = k.g.isContextLost()); } catch { return false; } };
  const plotno = (k) => { try { return k.g.drawingBufferWidth * k.g.drawingBufferHeight * 12; } catch { return 0; } };
  const suma = () => { let s = 0; for (const k of K.values()) if (zywy(k)) s += k.s + plotno(k); return s; };
  const zmien = (k, d) => { k.s += d; if (d <= 0) return; const s = k.s + plotno(k); if (s > k.szczyt) { k.szczyt = s; if (window.__gpuMigawka && s > (k.mig ?? 0) + 3 * MB) { k.mig = s; k.lista = grupy(k, 40); } } k.ileMaks = Math.max(k.ileMaks, k.t.size); const r = suma(); if (r > szczyt) { szczyt = r; szczytOpis = [...K.values()].filter(zywy).map((q) => `#${q.nr} ${q.g.drawingBufferWidth}×${q.g.drawingBufferHeight}: ${Math.round((q.s + plotno(q)) / MB)}`).join(", "); } };
  const wpisz = (k, m, o, b, op) => { if (!o) return; if (m !== k.r) wyslane += b; const st = m.get(o); m.set(o, { b, op }); zmien(k, b - (st?.b ?? 0)); }, usun = (k, m, o) => { const st = m.get(o); if (st) { m.delete(o); zmien(k, -st.b); } };
  const opak = (n, f) => { const o = P[n]; if (o) P[n] = function (...a) { try { f(kon(this), a); } catch { /* licznik nie psuje gry */ } return o.apply(this, a); }; };
  const mip = (n) => (n > 1 ? 4 / 3 : 1);
  opak("bindTexture", (k, [t, o]) => { k.w["t" + t] = o; }); opak("bindBuffer", (k, [t, o]) => { k.w["b" + t] = o; }); opak("bindRenderbuffer", (k, [, o]) => { k.w.rb = o; });
  opak("texStorage2D", (k, [t, n, f, x, y]) => wpisz(k, k.t, k.w["t" + t], x * y * bajt(f) * mip(n) * (t === CUBE ? 6 : 1), `${x}×${y} ${f.toString(16)}${n > 1 ? " mip" : ""}`));
  opak("texStorage3D", (k, [t, n, f, x, y, z]) => wpisz(k, k.t, k.w["t" + t], x * y * z * bajt(f) * mip(n), `${x}×${y}×${z} ${f.toString(16)}`));
  opak("texImage2D", (k, a) => { if (a[1]) return; const z = a[5], x = a.length > 6 ? a[3] : z?.videoWidth || z?.width || 0, y = a.length > 6 ? a[4] : z?.videoHeight || z?.height || 0; wpisz(k, k.t, k.w["t" + cel(a[0])], x * y * bajt(a[2]) * (a[0] !== cel(a[0]) ? 6 : 1), `${x}×${y} ${a[2].toString(16)}`); });
  opak("texImage3D", (k, a) => { if (!a[1]) wpisz(k, k.t, k.w["t" + a[0]], a[3] * a[4] * a[5] * bajt(a[2]), `${a[3]}×${a[4]}×${a[5]} ${a[2].toString(16)}`); });
  const zrodlo = (k, a, i) => { const q = k.t.get(k.w["t" + cel(a[0])]); if (q && !q.zr) { const z = a[i]; q.zr = z?.src ? String(z.src).slice(-48) : z?.constructor?.name ?? "?"; } };
  opak("texSubImage2D", (k, a) => zrodlo(k, a, a.length > 7 ? 8 : 6)); opak("compressedTexSubImage2D", (k, a) => { const q = k.t.get(k.w["t" + cel(a[0])]); if (q) q.zr = "skompresowana"; }); opak("texSubImage3D", (k, a) => zrodlo(k, a, 10));
  opak("generateMipmap", (k, [t]) => { const o = k.w["t" + t], q = k.t.get(o); if (q && !/mip/.test(q.op)) { const b = q.b; q.b *= 4 / 3; q.op += " mip"; zmien(k, q.b - b); } });
  opak("deleteTexture", (k, [o]) => usun(k, k.t, o)); opak("deleteBuffer", (k, [o]) => usun(k, k.u, o)); opak("deleteRenderbuffer", (k, [o]) => usun(k, k.r, o));
  opak("bufferData", (k, [t, d]) => wpisz(k, k.u, k.w["b" + t], typeof d === "number" ? d : d?.byteLength ?? 0)); opak("createVertexArray", (k) => { k.vao = (k.vao ?? 0) + 1; }); opak("deleteVertexArray", (k) => { k.vao = (k.vao ?? 0) - 1; });
  opak("linkProgram", () => { programy++; });
  opak("renderbufferStorage", (k, [, f, x, y]) => wpisz(k, k.r, k.w.rb, x * y * bajt(f))); opak("renderbufferStorageMultisample", (k, [, n, f, x, y]) => wpisz(k, k.r, k.w.rb, x * y * bajt(f) * Math.max(1, n)));
  const grupy = (k, ile) => { const g = new Map(); for (const [m, r] of [[k.t, ""], [k.u, "bufory"], [k.r, "cel"]]) for (const v of m.values()) { const kl = r === "bufory" ? r : `${r} ${v.op ?? ""} [${v.zr ?? "-"}]`, q = g.get(kl) ?? [0, 0]; q[0]++; q[1] += v.b / MB; g.set(kl, q); } return [...g].sort((a, b) => b[1][1] - a[1][1]).slice(0, ile).map(([q, v]) => `${v[0]}× ${q} = ${v[1].toFixed(1)}`); };
  const S = (m) => [...m.values()].reduce((a, v) => a + v.b, 0) / MB, z1 = (x) => +x.toFixed(1);
  window.__gpu = {
    stan: () => ({ razem: Math.round(suma() / MB), szczyt: Math.round(szczyt / MB), szczytOpis, konteksty: [...K.values()].filter(zywy).map((k) => ({ nr: k.nr, plotno: `${k.g.drawingBufferWidth}×${k.g.drawingBufferHeight}`, razem: Math.round((k.s + plotno(k)) / MB), tekstur: k.t.size, tekstury: z1(S(k.t)), bufory: z1(S(k.u)), cele: z1(S(k.r) + plotno(k) / MB), szczyt: Math.round(k.szczyt / MB) })), utworzone: nr, /** od startu strony: MB tekstur i siatek wysłanych na kartę, skompilowane programy — miara szybkości niezależna od maszyny */ wyslane: Math.round(wyslane / MB), programy }),
    szczytOdNowa: () => { szczyt = suma(); szczytOpis = ""; for (const k of K.values()) k.szczyt = zywy(k) ? k.s + plotno(k) : 0; },
    /** bufory według rozmiaru: ile sztuk i MB (sztuki tego samego rozmiaru zdradzają siatki wgrane wiele razy) */
    bufory: (ile = 14) => { const g = new Map(); for (const k of K.values()) if (zywy(k)) for (const v of k.u.values()) { const q = g.get(v.b) ?? [0, 0]; q[0]++; q[1] += v.b / MB; g.set(v.b, q); } return [...g].sort((a, b) => b[1][1] - a[1][1]).slice(0, ile).map(([b, v]) => `${v[0]}×${(b / 1024).toFixed(0)}kB=${v[1].toFixed(1)}`).join(" "); },
    najwieksze: (n, ile = 24) => { const k = [...K.values()].filter(zywy).find((q) => !n || q.nr === n); return k ? grupy(k, ile) : []; },
    /** największe rzeczy w chwili szczytu każdego kontekstu (window.__gpuMigawka = true przed pracą) */
    wSzczycie: () => [...K.values()].filter((k) => k.lista).map((k) => ({ nr: k.nr, MB: Math.round(k.mig / MB), lista: k.lista })),
  };
})();
