// Sesja 7: spiker przez nagłośnienie konkretnego obiektu — barwa głośników wg szczebla i echo z geometrii (343 m/s).
// Sprawdza: opóźnienia = geometria, pasmo wg rodzaju (megafon/skromne bez basu), bez przesteru, ten sam obiekt → ten sam klucz pamięci.
// Zapisuje próbki WAV (sucha ścieżka DSP + przybliżony splot z wykładniczym ogonem RT60 obiektu — w grze splot robi IR z dźwięku meczu).
//   npx tsx scripts/glosy/spiker_obiekty.ts [katalog]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { paSpikera, parametryWypowiedzi, profilGlosu, type Emocje, type ModelGlosu } from "../../src/ui/glosy/generator";
import { syntezuj, SR_MODELU, type OrtSesja } from "../../src/ui/glosy/synteza";
import { doWav } from "../../src/ui/glosy/przetwarzanie";
const REPO = join(dirname(fileURLToPath(import.meta.url)), "../..");
const KAT = process.argv[2] ?? join(REPO, "../../glosy-probki/spiker"); mkdirSync(KAT, { recursive: true });
const bledy: string[] = []; const sprawdz = (w: boolean, o: string) => { if (!w) bledy.push(o); console.log(`${w ? "✔" : "✘"} ${o}`); };
const OBIEKTY: { plik: string; n: "pelne" | "skromne" | "megafon"; o: NonNullable<Emocje["obiekt"]> }[] = [
  { plik: "1_ekstraklasa_31k", n: "pelne", o: { rt60: 1.6, odleglosc: 52, pojemnosc: 31000 } },
  { plik: "2_ii_liga_5k", n: "pelne", o: { rt60: 0.9, odleglosc: 34, pojemnosc: 5000 } },
  { plik: "3_iv_liga_2k_slupy", n: "skromne", o: { rt60: 0.6, odleglosc: 26, pojemnosc: 2000 } },
  { plik: "4_klasa_c_megafon", n: "megafon", o: { rt60: 0.4, odleglosc: 18, pojemnosc: 300 } },
  { plik: "5_hala_2k", n: "pelne", o: { rt60: 2.2, odleglosc: 20, pojemnosc: 2000, hala: true, otwarte: true } },
  { plik: "6_plaza", n: "skromne", o: { rt60: 0.36, odleglosc: 16, pojemnosc: 800, otwarte: true } },
];
function pasmo(x: Float32Array, sr: number) { // udział energii < 250 Hz (prosty filtr 1. rzędu)
  const a = Math.exp(-2 * Math.PI * 250 / sr); let lp = 0, eL = 0, e = 0;
  for (const v of x) { lp = a * lp + (1 - a) * v; eL += lp * lp; e += v * v; } return e ? eL / e : 0;
}
(async () => {
  const MOD = join(REPO, "glosy-modele");
  const ort = await import(pathToFileURL(join(MOD, "ort/ort.wasm.bundle.min.mjs")).href);
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = gunzipSync(readFileSync(join(MOD, "ort/ort-wasm-simd-threaded.wasm.gz")));
  const sesje = {} as Record<ModelGlosu, OrtSesja>;
  for (const m of ["darkman", "gosia"] as ModelGlosu[]) sesje[m] = await ort.InferenceSession.create(gunzipSync(readFileSync(join(MOD, `${m}.onnx.gz`))));
  const p = profilGlosu("spiker", { kto: "spiker-test", plec: "M", wiek: 45 }); p.model = "darkman";
  const tekst = "Bramkę zdobył zawodnik z numerem dziewięć!";
  const niskie: Record<string, number> = {};
  for (const x of OBIEKTY) {
    const pa = paSpikera(x.n, x.o);
    const od = x.o.odleglosc ?? 30;
    if (x.o.hala || x.o.otwarte || x.n === "megafon") sprawdz(pa.echo.length === 0, `${x.plik}: bez echa trybun (${x.o.hala ? "hala — robi to IR" : x.n === "megafon" ? "jedna tuba" : "plener bez trybun"})`);
    else if (x.n === "skromne") sprawdz(Math.abs(pa.echo[0].t - (40 + od) / 343) < 0.006, `${x.plik}: echo słupów ${pa.echo.map((e) => (e.t * 1000).toFixed(0) + " ms").join(", ")} = (40…95 m + ${od} m) / 343 m/s`);
    else sprawdz(Math.abs(pa.echo[pa.echo.length - 1].t - 2 * od / 343) < 0.006, `${x.plik}: echo trybuny naprzeciw ${(pa.echo[pa.echo.length - 1].t * 1000).toFixed(0)} ms = 2 × ${od} m / 343 m/s, poziom ${pa.echo[pa.echo.length - 1].g}`);
    const w = parametryWypowiedzi(p, "spiker", { emocje: 0.6, naglosnienie: x.n, obiekt: x.o });
    sprawdz(JSON.stringify(w) === JSON.stringify(parametryWypowiedzi(p, "spiker", { emocje: 0.6, naglosnienie: x.n, obiekt: { ...x.o } })), `${x.plik}: ten sam obiekt → ten sam klucz pamięci kwestii`);
    const cz: { pcm: Float32Array; od: number }[] = []; let k = 0;
    for await (const z of syntezuj(ort, sesje, tekst, w)) { cz.push({ pcm: z.pcm, od: k }); k += z.sucha + Math.round(z.pauza * z.sr); }
    const dl = Math.max(...cz.map((c) => c.od + c.pcm.length)); const sucha = new Float32Array(dl);
    for (const c of cz) for (let i = 0; i < c.pcm.length; i++) sucha[c.od + i] += c.pcm[i];
    let m = 0; for (const v of sucha) m = Math.max(m, Math.abs(v));
    sprawdz(m < 0.999, `${x.plik}: bez przesteru cyfrowego (szczyt ${(20 * Math.log10(m)).toFixed(1)} dBFS)`);
    niskie[x.n] = Math.max(niskie[x.n] ?? 0, pasmo(sucha, SR_MODELU));
    // odsłuch: + przybliżony ogon obiektu (szum wykładniczy RT60, wysyłka jak w silniku); megafon bez trybun
    const sr = SR_MODELU, nT = Math.round(sr * x.o.rt60), wys = x.n === "megafon" ? 0 : Math.min(0.55, 0.12 + x.o.rt60 * 0.14);
    const y = new Float32Array(dl + nT); y.set(sucha);
    if (wys > 0) { let h = 12345; const ir = new Float32Array(nT); for (let i = 0; i < nT; i++) { h = (h * 1103515245 + 12345) >>> 0; ir[i] = ((h / 4294967296) * 2 - 1) * Math.pow(10, -3 * i / nT) * 0.02; }
      for (let i = 0; i < dl; i += 2) { const v = sucha[i]; if (!v) continue; for (let j = 0; j < nT; j += 2) y[i + j] += v * ir[j] * wys; } }
    let my = 0; for (const v of y) my = Math.max(my, Math.abs(v)); if (my > 0.891) for (let i = 0; i < y.length; i++) y[i] *= 0.891 / my;
    writeFileSync(join(KAT, x.plik + ".wav"), doWav(y, sr));
  }
  sprawdz(niskie.megafon < niskie.pelne && niskie.skromne < niskie.pelne, `pasmo: mniej basu przez głośniki tubowe i megafon (< 250 Hz: pełne ${(niskie.pelne * 100).toFixed(1)}%, skromne ${(niskie.skromne * 100).toFixed(1)}%, megafon ${(niskie.megafon * 100).toFixed(1)}%)`);
  console.log(bledy.length ? `BŁĘDY: ${bledy.length}` : "Wszystko OK."); if (bledy.length) process.exitCode = 1;
})();
