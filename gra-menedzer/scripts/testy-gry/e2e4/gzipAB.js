// G2-F (sesja 2): A/B czasu zapisu i odczytu w IndexedDB — zwykły napis vs gzip (CompressionStream), Chromium z 4-krotnym
// spowolnieniem procesora (CDP Emulation.setCPUThrottlingRate — przybliżenie słabego telefonu, np. iPhone SE 2).
// NODE_PATH=$(npm root -g) node gzipAB.js <zapis.json> [powtórzeń=5]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const tekst = fs.readFileSync(process.argv[2], 'utf8'), N = Number(process.argv[3] || 5);
  const b = await chromium.launch(); const p = await (await b.newContext()).newPage();
  await p.goto(process.env.DZ_URL || 'http://localhost:8774/'); // IndexedDB wymaga strony http (nie data:)
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const w = await p.evaluate(async ({ tekst, N }) => {
    const db = await new Promise((ok, zle) => { const r = indexedDB.open('ab', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = zle; });
    const put = (k, v) => new Promise((ok, zle) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = ok; t.onerror = zle; });
    const get = (k) => new Promise((ok, zle) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = zle; });
    const gz = async (t) => ({ f: 'gz1', b: await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(), n: t.length });
    const un = (v) => new Response(new Blob([v.b]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    const m = { zapisA: [], zapisB: [], odczytA: [], odczytB: [], rozmiarB: 0, klatkaA: [], klatkaB: [] };
    // najdłuższa przerwa między klatkami (rAF) w czasie operacji — czy gra „staje” (główny wątek zablokowany)
    const klatki = async (f) => { let ost = performance.now(), max = 0, dziala = true; const tik = () => { const n = performance.now(); max = Math.max(max, n - ost); ost = n; if (dziala) requestAnimationFrame(tik); }; requestAnimationFrame(tik); await f(); dziala = false; await new Promise((r) => requestAnimationFrame(r)); return max; };
    for (let i = 0; i < N; i++) {
      let t = performance.now(); await put('a', tekst); m.zapisA.push(performance.now() - t);
      t = performance.now(); const v = await gz(tekst); await put('b', v); m.zapisB.push(performance.now() - t); m.rozmiarB = v.b.byteLength;
      t = performance.now(); const ra = await get('a'); m.odczytA.push(performance.now() - t); if (ra.length !== tekst.length) throw new Error('A');
      t = performance.now(); const rb = await un(await get('b')); m.odczytB.push(performance.now() - t); if (rb !== tekst) throw new Error('B');
    }
    // C: ten sam gzip w Web Workerze (jak ui/zapisGzip.ts)
    const KOD = `self.onmessage = async (e) => { const b = await new Response(new Blob([e.data]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer(); self.postMessage(b, [b]); };`;
    const wk = new Worker(URL.createObjectURL(new Blob([KOD], { type: 'text/javascript' })));
    const gzW = (t) => new Promise((ok) => { wk.onmessage = (e) => ok({ f: 'gz1', b: e.data, n: t.length }); wk.postMessage(t); });
    m.zapisC = []; m.klatkaC = [];
    for (let i = 0; i < N; i++) {
      m.klatkaA.push(await klatki(() => put('a', tekst))); m.klatkaB.push(await klatki(async () => put('b', await gz(tekst))));
      const t0 = performance.now(); m.klatkaC.push(await klatki(async () => put('c', await gzW(tekst)))); m.zapisC.push(performance.now() - t0);
    }
    if ((await un(await get('c'))) !== tekst) throw new Error('C');
    return m;
  }, { tekst, N });
  const med = (a) => { const s = [...a].sort((x, y) => x - y); return Math.round(s[Math.floor(s.length / 2)]); };
  console.log(`zapis ${(tekst.length / 1048576).toFixed(2)} MB, CPU ×4, mediana z ${N}:`);
  console.log(`  A napis: zapis ${med(w.zapisA)} ms (najdłuższa klatka ${med(w.klatkaA)} ms), odczyt ${med(w.odczytA)} ms, rozmiar ${(tekst.length * 2 / 1048576).toFixed(1)} MB (UTF-16 w IndexedDB)`);
  console.log(`  B gzip : zapis ${med(w.zapisB)} ms (najdłuższa klatka ${med(w.klatkaB)} ms), odczyt ${med(w.odczytB)} ms, rozmiar ${(w.rozmiarB / 1048576).toFixed(2)} MB`);
  console.log(`  C gzip w workerze: zapis ${med(w.zapisC)} ms (najdłuższa klatka ${med(w.klatkaC)} ms), rozmiar ${(w.rozmiarB / 1048576).toFixed(2)} MB`);
  await b.close();
})().catch((e) => { console.error('BŁĄD', e.message); process.exit(1); });
