#!/usr/bin/env node
// node narzedzia/szczyt-pamieci.mjs [--co=11|futsal|plaza] [--mecze=3] [--min=3] [--hash=…] [--profil=iphone17promax] [--limit=650] [--strona=950] — największe zużycie pamięci od wejścia w mecz (wczytywanie) przez pierwsze
// minuty gry, w wielkości ekranu telefonu (956×440, gęstość 3, najwyższa jakość „4K”), w kilku meczach z rzędu w tej samej karcie przeglądarki (poprzedni zamknięty, następny z innym rywalem).
//   karta  — pamięć grafiki: tekstury + bufory siatek + cele rysowania + płótno (limit 650 MB, także przy wejściu);
//   strona — sterta JavaScriptu i tablice siatek po odśmieceniu, czyli to, czego przeglądarka nie może oddać. W telefonie dochodzi do tego przejściowo to, czego jeszcze nie odśmieciła (kolumna „surowo”).
import { bezObrazu, otworz, pominWyjscie, UA } from "./przegladarka.mjs"; import { licznikKarty } from "./pamiecKarty.mjs";
const arg = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, CO = arg("co", "11"), PR = arg("profil", "iphone17promax"), MIN = Number(arg("min", "3")), ILE = Number(arg("mecze", "1")), LIM = Number(arg("limit", "650")), LIMS = Number(arg("strona", "950")), t0 = Date.now(), T = (...x) => console.log(String(Math.round((Date.now() - t0) / 1000)).padStart(4), ...x), MB = (x) => Math.round(x / 1048576);
const HASH = { 11: "tylko=scena&ziarno=5&noc=1&widzowie=43000&para=Lech Poznań|Śląsk Wrocław", futsal: "tylko=hala&dysc=futsal", plaza: "tylko=hala&dysc=plaza" }[CO], ex = arg("hash", "");
const s = await otworz({ hash: `${ex ? ex + "&" : ""}profil=${PR}&${HASH}`, ua: UA.iphone, okno: { width: 956, height: 440 }, dpr: 3, przed: licznikKarty, start: (p) => p.addInitScript(bezObrazu) }), p = s.p, cdp = await p.context().newCDPSession(p); await p.evaluate(() => { window.__czasNaKlatke = 0.2; });
const stan = () => p.evaluate(() => { const k = window.__karta?.(), o = window.__boisko; return k && { karta: k.tekstury + k.bufory + k.cele + k.plotno, tek: k.tekstury, buf: k.bufory, cele: k.cele, plotno: k.plotno, etap: o?.t > 0.2 ? `gra ${Math.floor(o.o?.m?.min ?? 0)}'` : Object.keys(window.__startSceny ?? {}).at(-1) ?? "start" }; });
const zle = [];
for (let mecz = 1; mecz <= ILE; mecz++) {
  if (mecz > 1) { await p.evaluate((n) => { window.__startSceny = undefined; window.__nastepnyMecz(n); }, mecz - 1); await p.waitForFunction(() => !window.__boisko || window.__boisko.t < 0.2, null, { timeout: 60000 }).catch(() => undefined); }
  let karta = { karta: 0 }, strona = { r: 0 }, surowo = { r: 0 }, koniec = false, nr = 0; const etapy = new Map();
  const probka = async () => { try {
    const q = await stan(); if (!q) return; const h = await cdp.send("Runtime.getHeapUsage"), sur = MB(h.usedSize) + MB(h.backingStorageSize ?? 0); if (q.karta > karta.karta) karta = { ...q, opis: await p.evaluate(() => window.__karta().opis.slice(0, 16)) }; if (sur + q.karta > surowo.r) surowo = { r: Math.round(sur + q.karta), etap: q.etap };
    const e = etapy.get(q.etap) ?? { karta: 0, strona: 0 }; e.karta = Math.max(e.karta, q.karta); etapy.set(q.etap, e);
    if (nr++ % 8 === 7) { for (let i = 0; i < 3; i++) await cdp.send("HeapProfiler.collectGarbage"); const g = await cdp.send("Runtime.getHeapUsage"), w = { js: MB(g.usedSize), dane: MB(g.backingStorageSize ?? 0), etap: q.etap }; w.r = w.js + w.dane; e.strona = Math.max(e.strona, w.r); if (w.r > strona.r) strona = w; }
  } catch { /* strona zajęta albo zmienia mecz */ } };
  const petla = (async () => { while (!koniec) { await probka(); await new Promise((r) => setTimeout(r, 250)); } })();
  if (CO !== "11") await pominWyjscie(p, 900000); await p.waitForFunction((m) => (window.__boisko?.o?.m?.min ?? 0) >= m || window.__boisko?.t > m * 25, MIN, { timeout: 1500000, polling: 1000 }).catch(() => T("czas minął")); koniec = true; await petla;
  for (const [e, w] of etapy) T(`mecz ${mecz} · ${e}`.padEnd(38), `karta ${Math.round(w.karta)} MB${w.strona ? ` · strona ${w.strona} MB` : ""}`);
  T(`MECZ ${mecz} ${CO} ${PR}: karta ${Math.round(karta.karta)} MB w „${karta.etap}” (tekstury ${Math.round(karta.tek)}, bufory ${Math.round(karta.buf)}, cele ${Math.round(karta.cele)}, płótno ${Math.round(karta.plotno)}) · strona ${strona.r} MB w „${strona.etap}” (JS ${strona.js}, dane ${strona.dane}) · surowo razem ${surowo.r} MB w „${surowo.etap}”`);
  if (process.argv.includes("--opis")) for (const [mb, op, zr] of karta.opis ?? []) if (mb >= 2) T(`   ${mb} MB ${op} ${String(zr).slice(0, 110)}`);
  if (karta.karta > LIM) zle.push(`mecz ${mecz}: karta ${Math.round(karta.karta)} > ${LIM} MB`); if (strona.r > LIMS) zle.push(`mecz ${mecz}: strona ${strona.r} > ${LIMS} MB`);
}
if (s.bledy.length) zle.push(`błędy strony ${s.bledy.length}: ${s.bledy[0]}`); console.log(zle.length ? `✗ ${zle.join(" · ")}` : `✓ ${CO}: ${ILE} mecz(e) z rzędu, karta ≤ ${LIM} MB, strona ≤ ${LIMS} MB`); await s.zamknij(); process.exit(zle.length ? 1 : 0);
