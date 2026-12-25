// G22 (2.1.26): pomiar ciągłości muzyki menu w buildzie — kariera, 12 zakładek, 10× „Dalej”, menu i powrót. Próbkuje co 100 ms
// currentTime elementu audio i plan syntezy; wypisuje zmiany utworu, restarty, przerwy. Strona na http://localhost:8765 (z katalogiem muzyka/).
// node muzyka_ciaglosc.js <katalog_zrzutow>  (AUTOPLAY=1 — bez blokady autoodtwarzania). Kod 1, gdy jest przerwa albo restart.
const E = './';
const L = require(E + 'lib'); const W = require(E + 'wspolne'); const ms = require(E + 'men_start');
(async () => {
  if (process.env.AUTOPLAY) { const pw = require('playwright'); const l0 = pw.chromium.launch.bind(pw.chromium); pw.chromium.launch = (o = {}) => l0({ ...o, args: [...(o.args || []), '--autoplay-policy=no-user-gesture-required'] }); }
  const T = await L.start(process.argv[2]); const { p, ctx } = T;
  await ctx.addInitScript(() => {
    const log = (window.__mz = []); const t0 = performance.now(); const el = (window.__mzEl = new Set());
    const z = (op, x) => log.push([Math.round(performance.now() - t0), op, x]);
    const pl = HTMLMediaElement.prototype.play, pa = HTMLMediaElement.prototype.pause, ld = HTMLMediaElement.prototype.load;
    HTMLMediaElement.prototype.play = function () { el.add(this); z('play', (this.src || '').split('/').pop()); return pl.call(this); };
    HTMLMediaElement.prototype.pause = function () { z('pause', (this.src || '').split('/').pop() + '@' + this.currentTime.toFixed(2)); return pa.call(this); };
    HTMLMediaElement.prototype.load = function () { z('load', (this.src || '').split('/').pop()); return ld.call(this); };
    const AC = window.AudioContext; const su = AC.prototype.suspend, re = AC.prototype.resume;
    AC.prototype.suspend = function () { z('ctx.suspend', this.state); return su.call(this); };
    AC.prototype.resume = function () { if (this.state !== 'running') z('ctx.resume', this.state); return re.call(this); };
    const sn = (window.__mzS = []); const st0 = AudioScheduledSourceNode.prototype.start;
    AudioScheduledSourceNode.prototype.start = function (w) { if (!(this instanceof AudioBufferSourceNode && this.buffer && this.buffer.duration < 0.3)) sn.push([w || this.context.currentTime, Math.round(performance.now() - t0)]); return st0.apply(this, arguments); };
    // próbkowanie co 100 ms: postęp currentTime elementów audio vs czas ścienny
    const prob = (window.__mzP = []); let ost = null;
    setInterval(() => { const a = [...el].find((e) => !e.paused) || [...el][0]; const s = window.__dzMuzyka ? window.__dzMuzyka() : null;
      const now = performance.now() - t0; const r = { t: now, ct: a ? a.currentTime : -1, src: a ? (a.src || '').split('/').pop() : '', paused: a ? a.paused : null, gra: s && s.gra, kont: s && s.kontekst };
      prob.push(r); ost = r; }, 100);
  });
  const ok = await ms(T, () => {}); await W.nakladki(T);
  await p.mouse.click(220, 120); await p.waitForTimeout(3000);
  const etapy = []; const znak = async (n) => { etapy.push([await p.evaluate(() => performance.now()), n]); };
  for (let r = 0; r < 2; r++) for (const z of ['Skład', 'Tabela', 'Mecze', 'Transfery', 'Więcej', 'Klub']) { await p.getByText(z, { exact: true }).last().click().catch(() => {}); await W.nakladki(T); await znak('zakł ' + z); await p.waitForTimeout(500); }
  for (let i = 0; i < 10; i++) { await W.nakladki(T); await p.getByText(/^Dalej ›/).first().click({ timeout: 8000 }).catch(() => {}); await znak('Dalej ' + i); await p.waitForTimeout(1500); }
  // menu główne i powrót
  await p.getByText(/^(‹ Menu|Menu)$/).first().click().catch(() => {}); await p.waitForTimeout(1500); await znak('menu');
  await p.getByText(/Kontynuuj/).first().click().catch(() => {}); await p.waitForTimeout(2000); await W.nakladki(T); await znak('powrót');
  await p.waitForTimeout(2000);
  const { mz, P, S } = await p.evaluate(() => ({ mz: window.__mz, P: window.__mzP, S: window.__mzS }));
  { const w = S.map((x) => x[0]).sort((a, b) => a - b); const dz = []; for (let i = 1; i < w.length; i++) if (w[i] - w[i - 1] > 0.8) dz.push([w[i - 1].toFixed(2), (w[i] - w[i - 1]).toFixed(2)]); console.log('synteza: dźwięków', w.length, 'od', w[0] && w[0].toFixed(1), 'do', w.length && w[w.length - 1].toFixed(1), 'luki >0,8 s w planie (czas ctx, długość):', JSON.stringify(dz)); }
  // analiza: przerwa = kolejne próbki, w których ct nie rośnie (>=300 ms) przy tym samym src; restart = spadek ct / zmiana src
  let przerwy = [], restarty = [], zm = [], start = P.findIndex((x) => x.ct > 0.5); let i0 = null;
  for (let i = Math.max(1, start); i < P.length; i++) { const a = P[i - 1], b = P[i];
    if (b.src !== a.src) zm.push([Math.round(b.t), a.src, '→', b.src]);
    else if (b.ct < a.ct - 0.05) restarty.push([Math.round(b.t), a.ct.toFixed(2), '→', b.ct.toFixed(2)]);
    const stoi = b.src === a.src && b.ct - a.ct < 0.02;
    if (stoi && i0 == null) i0 = i - 1; if (!stoi && i0 != null) { const d = P[i - 1].t - P[i0].t; if (d >= 250) przerwy.push([Math.round(P[i0].t), Math.round(d)]); i0 = null; } }
  if (i0 != null) { const d = P[P.length - 1].t - P[i0].t; if (d >= 250) przerwy.push([Math.round(P[i0].t), Math.round(d), 'do końca']); }
  const czas = (P[P.length - 1].t - P[Math.max(0, start)].t) / 1000, postep = P[P.length - 1].ct;
  console.log('start kariery:', ok, 'próbek', P.length, 'czas pomiaru [s]', czas.toFixed(1));
  console.log('zdarzenia audio:', JSON.stringify(mz));
  console.log('zmiany utworu:', JSON.stringify(zm)); console.log('restarty (spadek currentTime):', JSON.stringify(restarty));
  console.log('przerwy ≥250 ms (start ms, długość ms):', JSON.stringify(przerwy));
  console.log('etapy:', etapy.length, 'ostatnia próbka', JSON.stringify(P[P.length - 1]));
  console.log('błędy JS:', T.bledy.slice(0, 5));
  await T.b.close(); process.exit(przerwy.length || restarty.length ? 1 : 0);
})();
