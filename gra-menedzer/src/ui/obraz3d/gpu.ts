// Obrazy 3D — czekanie na GPU bez blokowania wątku gry (bez three.js). Render (gl.draw*) tylko kolejkuje polecenia; dopiero
// odczyt klatki (readPixels, drawImage z płótna WebGL, toDataURL) czeka SYNCHRONICZNIE, aż GPU je wykona — na słabym telefonie
// i w programowym WebGL to setki ms–sekundy jednego zadania (P19: zacięcie przy starcie kariery przez pierwsze portrety).
// Płot (WebGL2 fenceSync) wstawiony po renderze i sprawdzany w kolejnych zadaniach: wątek wolny, gdy GPU rysuje; potem odczyt
// jest już tylko kopią gotowych pikseli. WebGL1 / brak płotu: flush + jedno oddanie wątku (zachowanie jak dotąd, bez gwarancji).

// Wszystkie konteksty (portrety twarzy, wspólny renderer obrazów, zdjęcie drużyny) dzielą jeden proces GPU, który wykonuje
// polecenia po kolei: odczyt z kontekstu A czeka też na render kontekstu B wysłany chwilę wcześniej (pomiar P19: kopia 80×80 px
// herbu stała 1,5 s za pierwszym portretem twarzy). Dlatego odczyt czeka na płoty WSZYSTKICH kontekstów (każdy render w grze
// obrazów woła poGpu w tym samym zadaniu, więc jest tu zarejestrowany, zanim ktokolwiek zacznie odczyt).
const wToku = new Set<Promise<void>>();

/** Spełnia się, gdy GPU wykonało wszystkie polecenia wysłane do `gl` i do innych kontekstów obrazów (najpóźniej po `limitMs`
 *  na płot, także po utracie kontekstu). Po nim odczyt klatki (readPixels, drawImage, toDataURL) nie czeka na GPU. */
export async function poGpu(gl: WebGLRenderingContext | WebGL2RenderingContext, limitMs = 4000): Promise<void> {
  const p = plot(gl, limitMs); wToku.add(p);
  try { await p; } finally { wToku.delete(p); }
  while (wToku.size) await Promise.all([...wToku]); // płoty innych kontekstów (bez cykli: czekamy na same płoty, nie na poGpu)
}

function plot(gl: WebGLRenderingContext | WebGL2RenderingContext, limitMs: number): Promise<void> {
  const g2 = gl as WebGL2RenderingContext;
  let plot: WebGLSync | null = null;
  try { if (typeof g2.fenceSync === "function" && !gl.isContextLost()) plot = g2.fenceSync(g2.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); } catch { plot = null; }
  return new Promise<void>((ok) => {
    if (!plot) { setTimeout(ok, 0); return; }
    const p = plot, t0 = Date.now();
    const sprawdz = () => {
      let gotowe = true;
      try {
        if (!gl.isContextLost()) { const st = g2.clientWaitSync(p, 0, 0); gotowe = st === g2.ALREADY_SIGNALED || st === g2.CONDITION_SATISFIED || st === g2.WAIT_FAILED; }
      } catch { gotowe = true; }
      if (gotowe || Date.now() - t0 > limitMs) { try { g2.deleteSync(p); } catch { /* */ } ok(); } else setTimeout(sprawdz, 4);
    };
    setTimeout(sprawdz, 0); // stan płotu odświeża się dopiero po oddaniu wątku (WebGL2)
  });
}

/** 2.1.8: czy GPU wykonuje teraz pracę obrazów (portret, herb, zdjęcie drużyny — od wysłania renderu do płotu). Sceny na ekranie
 *  (pasek nagłówka) nie wysyłają wtedy nowych klatek: kompozytor czekałby na odczyt ich płótna za całą pracą portretu (zacięcie
 *  przy wejściu w Skład/Klub, programowy WebGL i słabe telefony). */
export const gpuObrazowZajete = (): boolean => wToku.size > 0;
/** Spełnia się, gdy GPU skończy bieżącą pracę obrazów (od razu, gdy wolne). */
export async function poPracyObrazow(): Promise<void> { while (wToku.size) await Promise.all([...wToku]); }
