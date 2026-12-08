// Tester bezpiecznej kompilacji shaderów (src/ui/stabilnosc/kompilacja.ts) — bez przeglądarki, na atrapie renderera.
//   npx tsx scripts/stabilnosc/kompilacja.ts
// Sprawdza: brak KHR_parallel_shader_compile (oryginał three.js kręcił się bez końca), gotowość programów, anulowanie przy
// odmontowaniu, zwolniony renderer (currentProgram pusty → dawniej TypeError „isReady”), utratę kontekstu, wyjątki w compile,
// podmianę compileAsync na prototypie WebGLRenderer.
import * as THREE from "three";
import { kompilujWTle } from "../../src/ui/stabilnosc/kompilacja";

type Prog = { isReady: () => boolean };
function atrapa(o: { ext: boolean; gotowyPo?: number; materialow?: number; compileRzuca?: boolean; isReadyRzuca?: boolean }) {
  const mat = Array.from({ length: o.materialow ?? 5 }, () => ({}) as THREE.Material);
  let wywolan = 0, stracony = false, zwolniony = false;
  const programy = new Map<object, Prog>(mat.map((m) => [m, { isReady: () => { wywolan++; if (o.isReadyRzuca) throw new Error("GL"); return wywolan > (o.gotowyPo ?? 0) * mat.length; } }]));
  const r = {
    compile: () => { if (o.compileRzuca) throw new Error("shader"); return new Set(mat); },
    getContext: () => ({ isContextLost: () => stracony }),
    extensions: { has: (n: string) => o.ext && n === "KHR_parallel_shader_compile" },
    properties: { get: (m: object) => (zwolniony ? {} : { currentProgram: programy.get(m) }) },
  };
  return { r: r as unknown as THREE.WebGLRenderer, wywolania: () => wywolan, strac: () => { stracony = true; }, zwolnij: () => { zwolniony = true; } };
}
const scena = new THREE.Scene(), kam = new THREE.PerspectiveCamera();
let bledy = 0;
const ok = (warunek: boolean, opis: string) => { console.log(`${warunek ? "✔" : "✘"} ${opis}`); if (!warunek) bledy++; };
const zaMs = (ms: number) => new Promise((r) => setTimeout(r, ms));
const zCzasem = async (p: Promise<boolean>) => { const t = Date.now(); const w = await p; return { w, ms: Date.now() - t }; };

process.on("uncaughtException", (e) => { console.log("✘ nieprzechwycony wyjątek:", e.message); bledy++; });

(async () => {
  { const a = atrapa({ ext: false }); const { w, ms } = await zCzasem(kompilujWTle(a.r, scena, kam)); await zaMs(200);
    ok(w && ms < 200 && a.wywolania() === 0, `bez KHR_parallel_shader_compile: kończy od razu (${ms} ms), bez odpytywania GL (dawniej pętla co 10 ms bez końca)`); }
  { const a = atrapa({ ext: true, gotowyPo: 3 }); const { w, ms } = await zCzasem(kompilujWTle(a.r, scena, kam));
    ok(w && ms < 1000, `z rozszerzeniem: czeka na gotowość programów (${ms} ms, ${a.wywolania()} zapytań)`); }
  { const a = atrapa({ ext: true, gotowyPo: 1e9 }); let anul = false; const p = zCzasem(kompilujWTle(a.r, scena, kam, () => anul));
    await zaMs(60); anul = true; const { w, ms } = await p; const n = a.wywolania(); await zaMs(100);
    ok(!w && ms < 300 && a.wywolania() === n, `anulowanie przy odmontowaniu: przerwane po ${ms} ms, potem zero zapytań`); }
  { const a = atrapa({ ext: true, gotowyPo: 1e9 }); const p = zCzasem(kompilujWTle(a.r, scena, kam)); await zaMs(50); a.zwolnij();
    const { ms } = await p; ok(ms < 300, `renderer zwolniony w trakcie (currentProgram pusty): koniec bez TypeError „isReady” (${ms} ms)`); }
  { const a = atrapa({ ext: true, gotowyPo: 1e9 }); const p = zCzasem(kompilujWTle(a.r, scena, kam)); await zaMs(50); a.strac();
    const { w, ms } = await p; ok(!w && ms < 300, `utrata kontekstu WebGL: przerwane (${ms} ms)`); }
  { const a = atrapa({ ext: true, compileRzuca: true }); const { w } = await zCzasem(kompilujWTle(a.r, scena, kam)); ok(!w, "wyjątek w compile(): Promise spełniony (false), bez odrzucenia"); }
  { const a = atrapa({ ext: true, isReadyRzuca: true }); const { ms } = await zCzasem(kompilujWTle(a.r, scena, kam)); ok(ms < 300, `wyjątek w isReady(): koniec bez wyjątku (${ms} ms)`); }
  { const a = atrapa({ ext: true }); const { w } = await zCzasem(kompilujWTle(a.r, scena, kam, () => true)); ok(!w, "anulowane przed startem: nic nie kompiluje"); }
  { // limit czasu (8 s) — sprawdzany tylko z --dlugi
    if (process.argv.includes("--dlugi")) { const a = atrapa({ ext: true, gotowyPo: 1e9 }); const { w, ms } = await zCzasem(kompilujWTle(a.r, scena, kam)); ok(!w && ms >= 7900 && ms < 9500, `limit czasu: ${ms} ms`); }
  }
  { // podmiana na prototypie: konstruktor three.js robi `this.compileAsync = function…` — ma trafić do bezpiecznej wersji
    const r = Object.create(THREE.WebGLRenderer.prototype) as THREE.WebGLRenderer & { compileAsync: unknown };
    const oryginal = () => { throw new Error("oryginał three.js"); };
    (r as unknown as { compileAsync: unknown }).compileAsync = oryginal;
    const wlasna = Object.getOwnPropertyDescriptor(r, "compileAsync")?.value;
    ok(typeof wlasna === "function" && wlasna !== oryginal, "WebGLRenderer.prototype: compileAsync każdego renderera podmieniony na bezpieczny");
    Object.assign(r, atrapa({ ext: false }).r);
    const wynik = await (r.compileAsync as (s: THREE.Object3D, c: THREE.Camera) => Promise<unknown>)(scena, kam);
    ok(wynik === scena, "podmieniony compileAsync zwraca scenę (zgodnie z three.js)");
  }
  console.log(bledy ? `BŁĘDY: ${bledy}` : "OK — wszystkie przypadki");
  process.exit(bledy ? 1 : 0);
})();
