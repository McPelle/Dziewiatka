// Tester „własnego herbu” (łatka 2.0.0): silnik src/engine/herbWlasny/silnik.ts na zestawie zepsutych NASZYCH herbów.
//
//   npx tsx scripts/herb-wlasny/tester.ts [--zestaw KATALOG] [--wyniki KATALOG] [--przegladarka] [--tylko id]
//
// 1. zestaw (scripts/herb-wlasny/zestaw.py): oryginały z assets/herby rozmyte, z niskim kontrastem, z JPEG, na bieli,
//    kolorze, gradiencie, „zdjęciu”, szachownicy; też herby już bez tła (mają zostać nietknięte),
// 2. silnik w Node (ten sam kod co w Web Workerze) → miary względem oryginału:
//    IoU alfy (kadr do herbu, 256×256 — rozdzielczość herbów gry), poświata tła (udział pierścienia krawędzi w kolorze tła, ponad oryginał),
//    ostrość i kontrast (wynik vs ten sam wycięty herb bez wzmocnień — „surowy” — i vs oryginał),
// 3. samowystarczalność silnika (tekst funkcji uruchomiony przez new Function — tak jak w workerze; po Babel/Metro bez helperów),
// 4. --przegladarka: scripts/herb-wlasny/przegladarka.mjs (Chromium + Web Worker, spowolnienie CPU ×4, czasy, zgodność z Node).
// Progi: IoU > 0,95 (czyste tła), > 0,90 (zaszumione), herby bez tła: ≥ 99% pikseli z tą samą alfą (±64) co wejście w skali wyniku; poświata ≤ 0,05; ostrość i kontrast ≥ surowy.
// Kod wyjścia 1 = próg niespełniony.
import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import { PNG } from "pngjs";
import { silnikHerbu, type ObrazRGBA } from "../../src/engine/herbWlasny/silnik";

const GRA = path.resolve(__dirname, "../..");
const arg = (n: string, d?: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const TMP = process.env.TMPDIR || "/tmp";
const ZESTAW = arg("--zestaw", path.join(TMP, "herb-wlasny-zestaw"))!;
const WYNIKI = arg("--wyniki");
const TYLKO = arg("--tylko");

const wczytaj = (p: string): ObrazRGBA => { const png = PNG.sync.read(fs.readFileSync(p)); return { w: png.width, h: png.height, d: new Uint8ClampedArray(png.data.buffer, png.data.byteOffset, png.data.length) }; };
const zapisz = (p: string, o: ObrazRGBA) => { const png = new PNG({ width: o.w, height: o.h }); png.data = Buffer.from(o.d.buffer, o.d.byteOffset, o.d.length); fs.writeFileSync(p, PNG.sync.write(png)); };

const S = silnikHerbu();

/** Kadr do alfy > 128 i skalowanie do 256×256 — porównanie kształtu niezależne od marginesu i położenia. */
function znormalizuj(o: ObrazRGBA, bok = 256): ObrazRGBA {
  let x0 = o.w, y0 = o.h, x1 = -1, y1 = -1;
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (o.d[(y * o.w + x) * 4 + 3] > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return { w: bok, h: bok, d: new Uint8ClampedArray(bok * bok * 4) };
  const w = x1 - x0 + 1, h = y1 - y0 + 1, d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) d.set(o.d.subarray(((y0 + y) * o.w + x0) * 4, ((y0 + y) * o.w + x0 + w) * 4), y * w * 4);
  return S.skaluj({ w, h, d }, bok, bok);
}
function iou(a: ObrazRGBA, b: ObrazRGBA): number {
  const A = znormalizuj(a), B = znormalizuj(b); let i = 0, u = 0;
  for (let p = 0; p < A.w * A.h; p++) { const x = A.d[p * 4 + 3] > 128, y = B.d[p * 4 + 3] > 128; if (x && y) i++; if (x || y) u++; }
  return u ? i / u : 1;
}
/** Kadr do alfy > 8. */
function kadr8(o: ObrazRGBA): ObrazRGBA {
  let x0 = o.w, y0 = o.h, x1 = -1, y1 = -1;
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (o.d[(y * o.w + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return { w: 1, h: 1, d: new Uint8ClampedArray(4) };
  const w = x1 - x0 + 1, h = y1 - y0 + 1, d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) d.set(o.d.subarray(((y0 + y) * o.w + x0) * 4, ((y0 + y) * o.w + x0 + w) * 4), y * w * 4);
  return { w, h, d };
}
/** Herb bez tła: wejście przeskalowane tak jak w procesie (kadr alfa > 8 → 256 px dłuższy bok, margines 5 px) i porównane
 *  z wynikiem piksel w piksel — udział pikseli herbu, których alfa NIE zmieniła się o > 64.
 *  (IoU po normalizacji do 256×256 zaniża wynik cienkich obręczy — półprzezroczyste linie przechodzą przez próg 128.) */
function nietkniety(wyn: ObrazRGBA, wej: ObrazRGBA): number {
  const K = kadr8(wej), L = Math.max(K.w, K.h), w = Math.round((K.w * 256) / L), h = Math.round((K.h * 256) / L), A = S.skaluj(K, w, h), m = 5;
  let n = 0, z = 0;
  for (let y = 0; y < wyn.h; y++) for (let x = 0; x < wyn.w; x++) {
    const ax = x - m, ay = y - m, a = ax >= 0 && ay >= 0 && ax < w && ay < h ? A.d[(ay * w + ax) * 4 + 3] : 0, b = wyn.d[(y * wyn.w + x) * 4 + 3];
    if (a <= 8 && b <= 8) continue; n++; if (Math.abs(a - b) > 64) z++;
  }
  return n ? 1 - z / n : 1;
}
/** Udział pikseli pierścienia krawędzi (kryjące przy przezroczystych) w kolorze tła (odległość < 60). */
function pierscienTla(o: ObrazRGBA, tlo: number[]): number {
  let n = 0, t = 0; const A = (x: number, y: number) => (x < 0 || y < 0 || x >= o.w || y >= o.h ? 0 : o.d[(y * o.w + x) * 4 + 3]);
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) {
    if (A(x, y) <= 128) continue;
    if (A(x - 1, y) > 128 && A(x + 1, y) > 128 && A(x, y - 1) > 128 && A(x, y + 1) > 128) continue;
    const p = (y * o.w + x) * 4; n++;
    if (Math.abs(o.d[p] - tlo[0]) + Math.abs(o.d[p + 1] - tlo[1]) + Math.abs(o.d[p + 2] - tlo[2]) < 60) t++;
  }
  return n ? t / n : 0;
}
function kolorRogu(o: ObrazRGBA): number[] { const k = 4, s = [0, 0, 0]; for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) for (let c = 0; c < 3; c++) s[c] += o.d[(y * o.w + x) * 4 + c]; return s.map((v) => v / (k * k)); }

interface Wpis { id: string; plik: string; wej: string; wzor: string; przypadek: string; tlo: string; grupa: string; herb: string; bialaObwodka: number; bok: number }

function samowystarczalnosc(): string[] {
  const bledy: string[] = [];
  const kod = silnikHerbu.toString();
  try {
    // tak jak w workerze: sam tekst funkcji, bez modułu (tsx może dopisać __name — zaślepka jak w praca.ts)
    const f = new Function(`var __name = function (f) { return f; }; return (${kod})();`)() as ReturnType<typeof silnikHerbu>;
    const o = f.sesja({ w: 64, h: 64, d: new Uint8ClampedArray(64 * 64 * 4).fill(255) }).przetworz({});
    if (!o.obraz.w) bledy.push("silnik z tekstu funkcji: pusty wynik");
  } catch (e) { bledy.push(`silnik nie jest samowystarczalny (tekst funkcji): ${(e as Error).message}`); }
  // Babel (preset Expo — ta sama transformacja co w paczce Metro): w ciele fabryki nie może być helperów spoza funkcji
  try {
    const babel = require(path.join(GRA, "node_modules/@babel/core"));
    const wyn = babel.transformFileSync(path.join(GRA, "src/engine/herbWlasny/silnik.ts"), { cwd: GRA, babelrc: false, configFile: false, presets: [[require.resolve("babel-preset-expo", { paths: [GRA, path.join(GRA, "node_modules/expo")] }), { web: { disableImportExportTransform: false } }]], caller: { name: "metro", platform: "web", bundler: "metro" }, filename: "silnik.ts" });
    const kodB: string = wyn.code;
    const ciało = kodB.slice(kodB.indexOf("function silnikHerbu"));
    const helpery = ciało.match(/\b_(interopRequireDefault|toConsumableArray|slicedToArray|objectSpread\d?|defineProperty|createForOfIteratorHelper\w*|classCallCheck|asyncToGenerator|regeneratorRuntime)\b/g);
    if (helpery) bledy.push(`po Babel (Expo) silnik używa helperów spoza funkcji: ${[...new Set(helpery)].join(", ")}`);
  } catch (e) { console.log(`  (Babel/Expo niedostępny w tym środowisku — pominięto: ${(e as Error).message.split("\n")[0]})`); }
  return bledy;
}

function main() {
  if (!fs.existsSync(path.join(ZESTAW, "zestaw.json"))) execFileSync("python3", ["-I", path.join(GRA, "scripts/herb-wlasny/zestaw.py"), ZESTAW], { stdio: "inherit" });
  const zestaw: Wpis[] = JSON.parse(fs.readFileSync(path.join(ZESTAW, "zestaw.json"), "utf8")).filter((w: Wpis) => !TYLKO || w.id.includes(TYLKO));
  if (WYNIKI) fs.mkdirSync(WYNIKI, { recursive: true });
  const bledy: string[] = samowystarczalnosc();
  console.log(`Samowystarczalność silnika (worker/Metro): ${bledy.length ? "BŁĄD — " + bledy.join("; ") : "OK"}`);
  const wiersze: { w: Wpis; iou: number; halo: number | null; ost: number[]; kon: number[]; met: string; ms: number; ostrz: string[] }[] = [];
  for (const w of zestaw) {
    const wej = wczytaj(path.join(ZESTAW, w.wej)), wzor = wczytaj(path.join(ZESTAW, w.wzor));
    const ses = S.sesja(wej);
    const t = performance.now();
    const r = ses.przetworz({});
    const ms = performance.now() - t + r.czasy.przygotowanie;
    const surowy = ses.przetworz({ surowy: true });
    // herb bez tła: ma zostać nietknięty względem WGRANEGO pliku (wzorzec 266 px był powiększony przy budowie zestawu)
    const j = w.grupa === "bez_tla" ? nietkniety(r.obraz, wej) : iou(r.obraz, wzor);
    const tloK = ["biel", "kolor", "szary"].includes(w.tlo) ? kolorRogu(wej) : null;
    const halo = tloK ? Math.max(0, pierscienTla(r.obraz, tloK) - pierscienTla(wzor, tloK)) : null;
    wiersze.push({ w, iou: j, halo, ost: [S.ostrosc(wzor), S.ostrosc(surowy.obraz), S.ostrosc(r.obraz)], kon: [S.kontrast(wzor), S.kontrast(surowy.obraz), S.kontrast(r.obraz)], met: r.metoda, ms, ostrz: r.ostrzezenia });
    if (WYNIKI) zapisz(path.join(WYNIKI, `${w.id}.wynik.png`), r.obraz);
  }
  // tabela
  const f = (x: number, n = 3) => x.toFixed(n);
  console.log("\nid                         tło          metoda       IoU    poświata  ostrość(org/sur/wyn)      kontrast(org/sur/wyn)  ms");
  for (const x of wiersze) console.log(`${x.w.id.padEnd(26)} ${x.w.tlo.padEnd(12)} ${x.met.padEnd(12)} ${f(x.iou)}  ${x.halo == null ? "   —    " : f(x.halo).padStart(8)}  ${x.ost.map((v) => v.toFixed(0).padStart(6)).join(" ")}   ${x.kon.map((v) => v.toFixed(1).padStart(5)).join(" ")}  ${x.ms.toFixed(0).padStart(5)}${x.w.bialaObwodka > 0.5 && x.w.tlo === "biel" ? "  (biała obwódka herbu — niejednoznaczne na bieli)" : ""}`);
  // podsumowanie wg grup
  const grupy: Record<string, number[]> = {};
  const niejedn = (x: (typeof wiersze)[0]) => x.w.bialaObwodka > 0.5 && (x.w.tlo === "biel" || x.w.tlo === "szary");
  for (const x of wiersze) { if (niejedn(x)) (grupy["niejednoznaczne (biała obwódka na bieli)"] ??= []).push(x.iou); else (grupy[x.w.grupa] ??= []).push(x.iou); }
  console.log("\nIoU alfy wg grup (średnia / minimum / n; bez_tla = zgodność alfy z wejściem):");
  for (const [g, v] of Object.entries(grupy)) console.log(`  ${g.padEnd(42)} ${f(v.reduce((a, b) => a + b, 0) / v.length)} / ${f(Math.min(...v))} / ${v.length}`);
  const sr = (g: string) => { const v = grupy[g] ?? []; return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 1; };
  if (sr("czyste") <= 0.95) bledy.push(`IoU czyste tła ${f(sr("czyste"))} ≤ 0,95`);
  if (sr("zaszumione") <= 0.9) bledy.push(`IoU zaszumione tła ${f(sr("zaszumione"))} ≤ 0,90`);
  const bt = wiersze.filter((x) => x.w.grupa === "bez_tla");
  for (const x of bt) if (x.iou < 0.99) bledy.push(`${x.w.id}: herb bez tła zmieniony (zgodność alfy ${f(x.iou)})`);
  const halo = wiersze.filter((x) => x.halo != null && !niejedn(x));
  const haloSr = halo.reduce((a, x) => a + (x.halo ?? 0), 0) / Math.max(1, halo.length), haloMax = Math.max(0, ...halo.map((x) => x.halo ?? 0));
  console.log(`\nPoświata tła na krawędzi (ponad oryginał): średnio ${f(haloSr)}, maks. ${f(haloMax)} (n=${halo.length})`);
  if (haloSr > 0.05) bledy.push(`poświata tła średnio ${f(haloSr)} > 0,05`);
  const zep = wiersze.filter((x) => x.w.grupa === "zaszumione");
  const lepszaOst = zep.filter((x) => x.ost[2] >= x.ost[1]).length, lepszyKon = zep.filter((x) => x.kon[2] >= x.kon[1] - 0.5).length;
  const sOst = zep.reduce((a, x) => a + x.ost[2] / Math.max(1, x.ost[1]), 0) / Math.max(1, zep.length), sKon = zep.reduce((a, x) => a + x.kon[2] / Math.max(1, x.kon[1]), 0) / Math.max(1, zep.length);
  console.log(`Zepsute pliki: ostrość ≥ surowy w ${lepszaOst}/${zep.length} (średnio ×${sOst.toFixed(2)}), kontrast ≥ surowy w ${lepszyKon}/${zep.length} (średnio ×${sKon.toFixed(2)})`);
  if (lepszaOst < zep.length * 0.9) bledy.push("ostrość nie poprawiona w > 10% zepsutych plików");
  if (lepszyKon < zep.length * 0.9) bledy.push("kontrast nie poprawiony w > 10% zepsutych plików");
  const czasy = wiersze.map((x) => x.ms).sort((a, b) => a - b);
  console.log(`Czas silnika w Node (bez dekodowania): mediana ${czasy[Math.floor(czasy.length / 2)].toFixed(0)} ms, maks. ${czasy[czasy.length - 1].toFixed(0)} ms`);
  if (process.argv.includes("--przegladarka")) {
    try { execFileSync("node", [path.join(GRA, "scripts/herb-wlasny/przegladarka.mjs"), "--zestaw", ZESTAW], { stdio: "inherit", cwd: GRA }); }
    catch { bledy.push("test w przeglądarce nie przeszedł"); }
  }
  if (bledy.length) { console.log("\nBŁĘDY:"); for (const b of bledy) console.log("  ✗ " + b); process.exit(1); }
  console.log("\nOK — wszystkie progi spełnione.");
}
main();
