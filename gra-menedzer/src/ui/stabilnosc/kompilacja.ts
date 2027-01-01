// Bezpieczna kompilacja shaderów w tle (zamiennik WebGLRenderer.compileAsync z three.js 0.170).
//
// Dwa błędy oryginału, które wywracały sceny 3D na telefonach:
//  1. Bez rozszerzenia KHR_parallel_shader_compile (Safari na iOS, część telefonów z Androidem, WebGL programowy)
//     `program.isReady()` pyta GL o nieobsługiwany parametr i NIGDY nie zwraca true — oryginał sprawdzał wtedy wszystkie
//     materiały sceny co 10 ms bez końca: setki wywołań GL na sekundę w głównym wątku („WebGL: too many errors”),
//     trzymanie materiałów i tekstur sceny w pamięci, dławienie dotyku i przycisków (test e2e Pixel 7: „Timeout 10000ms”).
//  2. Po odmontowaniu sceny (zwolnijWidok → renderer.dispose) pętla dalej biegła, a `currentProgram` był już pusty —
//     „TypeError: Cannot read properties of undefined (reading 'isReady')” z setTimeout (Stadion3DWidok, Trofea3D, Mecz3D).
//
// Tu: bez rozszerzenia łączymy programy po jednym w osobnych zadaniach (2.1.8; wcześniej kończyliśmy od razu i całe łączenie szło w pierwszym rysowaniu), z rozszerzeniem
// sprawdzamy co klatkę z limitem czasu, przerywamy po anulowaniu, utracie kontekstu i zwolnieniu renderera; brak programu
// = gotowe (materiał zwolniony). Żadna ścieżka nie rzuca wyjątku.
//
// `zabezpieczCompileAsync()` podmienia compileAsync KAŻDEGO nowego renderera (akcesor na prototypie — konstruktor three.js
// przypisuje `this.compileAsync = …`), więc poprawka obejmuje też sceny, których nie edytujemy (Mecz3D, zdjęcie drużyny, portrety).
// Instalowane przy imporcie tego modułu (importuje go src/ui/three/sprzatanie.ts, z którego korzystają wszystkie sceny).
import * as THREE from "three";

const LIMIT_MS = 8000;
const diag = { kompilacje: 0, bezRozszerzenia: 0, anulowane: 0, poLimicie: 0, wToku: 0 };

/**
 * Kompiluje shadery sceny w tle. Promise zawsze się spełnia (nigdy nie odrzuca): po gotowości, anulowaniu (`czyAnulowano()`),
 * utracie kontekstu, zwolnieniu renderera albo po limicie czasu. Wynik: true = shadery gotowe, false = przerwano.
 */
export function kompilujWTle(renderer: THREE.WebGLRenderer, scena: THREE.Object3D, kamera: THREE.Camera, czyAnulowano?: () => boolean, cel: THREE.Scene | null = null): Promise<boolean> {
  diag.kompilacje++;
  const anul = () => { try { return !!czyAnulowano?.(); } catch { return true; } };
  if (anul()) { diag.anulowane++; return Promise.resolve(false); }
  let materialy: Set<THREE.Material>;
  try { materialy = (renderer.compile as (s: THREE.Object3D, c: THREE.Camera, t?: THREE.Scene | null) => Set<THREE.Material>)(scena, kamera, cel) ?? new Set(); }
  catch { return Promise.resolve(false); } // skompiluje się przy pierwszym rysowaniu
  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null, rownolegle = false;
  try { gl = renderer.getContext(); rownolegle = renderer.extensions.has("KHR_parallel_shader_compile"); } catch { /* jak bez rozszerzenia */ }
  return new Promise<boolean>((gotowe) => {
    if (!rownolegle || !gl) {
      // bez rozszerzenia nie da się zapytać o stan bez blokowania. 2.1.8: łączymy programy PO JEDNYM, każdy w osobnym zadaniu
      // (getUniforms wymusza sprawdzenie łączenia) — wcześniej wszystkie łączyły się przy pierwszym rysowaniu w JEDNYM zadaniu
      // (postać 3D: ~14 ciężkich shaderów = 4 s zacięcia na programowym WebGL / słabym telefonie); teraz najdłuższy krok = jeden shader
      diag.bezRozszerzenia++;
      const kolejka = [...materialy];
      const krok = () => {
        if (anul()) { diag.anulowane++; gotowe(false); return; }
        try { if (gl?.isContextLost()) { gotowe(false); return; } } catch { gotowe(false); return; }
        const m = kolejka.shift();
        if (!m) { gotowe(!anul()); return; }
        try { (renderer.properties.get(m) as { currentProgram?: { getUniforms?: () => unknown } } | undefined)?.currentProgram?.getUniforms?.(); } catch { /* błąd shadera pokaże render */ }
        setTimeout(krok, 0);
      };
      setTimeout(krok, 0);
      return;
    }
    const t0 = Date.now(); diag.wToku++;
    const koniec = (ok: boolean) => { diag.wToku--; gotowe(ok); };
    const sprawdz = () => {
      try {
        if (anul()) { diag.anulowane++; koniec(false); return; }
        if (gl!.isContextLost()) { koniec(false); return; }
        if (Date.now() - t0 > LIMIT_MS) { diag.poLimicie++; koniec(false); return; }
        for (const m of materialy) {
          const p = (renderer.properties.get(m) as { currentProgram?: { isReady?: () => boolean } } | undefined)?.currentProgram;
          if (!p || typeof p.isReady !== "function" || p.isReady()) materialy.delete(m); // brak programu = materiał zwolniony / renderer zwolniony
        }
      } catch { materialy.clear(); }
      if (!materialy.size) { koniec(!anul()); return; }
      setTimeout(sprawdz, 16);
    };
    sprawdz();
  });
}

let zainstalowano = false;
/** Podmienia compileAsync wszystkich przyszłych rendererów WebGL na bezpieczną wersję (raz, tylko web). */
export function zabezpieczCompileAsync() {
  if (zainstalowano) return; zainstalowano = true;
  try {
    const proto = THREE.WebGLRenderer.prototype as unknown as Record<string, unknown>;
    if (Object.getOwnPropertyDescriptor(proto, "compileAsync")) return; // inna wersja three.js — nie ruszamy
    Object.defineProperty(proto, "compileAsync", {
      configurable: true,
      get() { return undefined; },
      set(this: THREE.WebGLRenderer, _oryginal: unknown) {
        const r = this;
        Object.defineProperty(r, "compileAsync", {
          configurable: true, writable: true, enumerable: true,
          value: (s: THREE.Object3D, c: THREE.Camera, t?: THREE.Scene | null) => kompilujWTle(r, s, c, undefined, t ?? null).then(() => s),
        });
      },
    });
    if (typeof window !== "undefined") (window as unknown as { __dzKompilacja?: typeof diag }).__dzKompilacja = diag;
  } catch { /* zostaje oryginał */ }
}

zabezpieczCompileAsync();
