// AUTO-JAKOŚĆ GRAFIKI 3D — wybiera „lekką grafikę” (localStorage dz_lekka, czytane przez leniwe/grafika.ts i sceny 3D) na słabszych
// urządzeniach, dopóki gracz sam nie zdecyduje w Więcej → Ustawienia → Grafika.
//   • start: profil urządzenia — rdzenie (hardwareConcurrency), pamięć (deviceMemory, Chrome/Android), renderer WebGL
//     (programowy SwiftShader/llvmpipe = lekka), krótki test procesora (~3 ms na typowym telefonie, ×4 wolniej = słaby);
//   • w trakcie gry: czuwanie nad płynnością scen 3D — gdy przy otwartym płótnie WebGL przez ~6 s mediana klatki > 28 ms
//     (poniżej ~35 kl./s), przełącza na lekką grafikę dla następnych scen (bieżący mecz ma własną auto-jakość w Mecz3D).
// iPhone: lekka domyślnie (jak dotąd, leniwe/grafika.ts). Wybór gracza (dz_lekka bez znacznika dz_lekka_auto) jest nietykalny.
// Diagnostyka: window.__dzAutoJakosc (powód decyzji). Na natywnych nic nie robi.
import { Platform } from "react-native";
import { sondaWebgl } from "../sondaWebgl";
import { ustawSondeGpu } from "../jakosc4k/profil"; // 2.1.18: fundament 4K — profile słaby/średni/wysoki/4K
import { zainstalujRozgrzewkeProfilu } from "../jakosc4k/rozgrzewka";

const WEB = Platform.OS === "web" && typeof window !== "undefined" && typeof document !== "undefined";
const ls = () => { try { return window.localStorage; } catch { return null; } };
const jestIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && (navigator as { maxTouchPoints?: number }).maxTouchPoints! > 1);

/** Czy auto-jakość może zmieniać ustawienie (gracz nie wybrał sam). */
const wolnoZmieniac = () => { const l = ls(); if (!l) return false; const v = l.getItem("dz_lekka"); return v === null || l.getItem("dz_lekka_auto") === "1"; };
function ustawLekka(powod: string) {
  const l = ls(); if (!l || !wolnoZmieniac()) return;
  if (l.getItem("dz_lekka") !== "1") { l.setItem("dz_lekka", "1"); l.setItem("dz_lekka_auto", "1"); }
  diag.decyzja = "lekka"; diag.powod = powod;
}
const diag: { decyzja: string; powod: string; testCpuMs?: number; renderer?: string; rdzenie?: number; pamiecGB?: number; klatkaMs?: number } = { decyzja: "pelna", powod: "" };

function rendererWebgl(): string { return sondaWebgl().renderer; } // wspólna próba (sondaWebgl.ts)
function testCpu(): number { // stała praca arytmetyczna + alokacje (jak silnik gry), mediana z 3 prób
  const proby: number[] = [];
  for (let p = 0; p < 3; p++) { const t0 = performance.now(); let x = 0; const a: number[] = []; for (let i = 0; i < 60000; i++) { x += Math.sqrt(i * 1.7) * Math.sin(i); if (i % 60 === 0) a.push(x); } if (a.length < 0) console.log(x); proby.push(performance.now() - t0); }
  return proby.sort((a, b) => a - b)[1];
}

let zainstalowano = false;
export function zainstalujAutoJakosc() {
  if (!WEB || zainstalowano) return; zainstalowano = true;
  (window as unknown as { __dzAutoJakosc: typeof diag }).__dzAutoJakosc = diag;
  ustawSondeGpu(() => sondaWebgl()); zainstalujRozgrzewkeProfilu(); // profil 4K: GPU z wspólnej sondy, pomiar klatek na rozgrzewce scen 3D
  if (!wolnoZmieniac()) { diag.decyzja = "wybor gracza"; return; }
  // profil po starcie (w wolnej chwili — nie opóźnia pierwszego obrazu menu)
  const profil = () => {
    try {
      if (jestIOS()) { diag.powod = "iPhone/iPad — lekka domyślnie"; return; }
      const n = (navigator as { hardwareConcurrency?: number }).hardwareConcurrency ?? 8, pam = (navigator as { deviceMemory?: number }).deviceMemory;
      diag.rdzenie = n; diag.pamiecGB = pam;
      const r = rendererWebgl(); diag.renderer = r;
      const cpu = testCpu(); diag.testCpuMs = +cpu.toFixed(1);
      const android = /Android/i.test(navigator.userAgent);
      if (/SwiftShader|llvmpipe|Software|Microsoft Basic Render/i.test(r)) ustawLekka("programowy renderer WebGL (brak akceleracji GPU)");
      else if (pam != null && pam <= 3) ustawLekka(`mało pamięci (${pam} GB)`);
      else if (n <= 4 && android) ustawLekka(`słaby procesor (${n} rdzenie)`);
      else if (cpu > 14) ustawLekka(`wolny procesor (test ${cpu.toFixed(1)} ms)`);
    } catch { /* bez auto-jakości */ }
  };
  const ric = (window as { requestIdleCallback?: (f: () => void, o?: object) => void }).requestIdleCallback;
  // 2.1.22 (c): dopiero PO pierwszym obrazie gry (#root ma treść — menu z „Kontynuuj karierę”). Sama bezczynność nie wystarczała:
  // między uruchomieniem skryptu gry a pierwszym renderem React wątek bywa chwilę wolny i próba WebGL (nowy kontekst) + test
  // procesora wchodziły przed menu (ok. 0,1 s na słabym Androidzie). Tło 3D menu i tak rusza później (dane gry + spokój wątku).
  const poBezczynnosci = () => { if (ric) ric(profil, { timeout: 4000 }); else setTimeout(profil, 1500); };
  const korzen = document.getElementById("root");
  if (!korzen || korzen.childElementCount || typeof MutationObserver === "undefined") poBezczynnosci();
  else { const obs = new MutationObserver(() => { if (korzen.childElementCount) { obs.disconnect(); setTimeout(poBezczynnosci, 0); } }); obs.observe(korzen, { childList: true }); }
  // czuwanie nad płynnością scen 3D: próbkowanie co 10 s, 6 s pomiaru tylko gdy na ekranie jest duże płótno WebGL
  const straz = setInterval(() => {
    if (!wolnoZmieniac() || ls()?.getItem("dz_lekka") === "1") { clearInterval(straz); return; }
    if (document.hidden) return;
    const plotno = [...document.querySelectorAll("canvas")].some((c) => { const r = c.getBoundingClientRect(); return r.width * r.height > 200 * 150 && r.bottom > 0 && r.top < innerHeight; });
    if (!plotno) return;
    const t: number[] = []; let o = performance.now(); const t0 = o;
    const f = (n: number) => { t.push(n - o); o = n; if (n - t0 < 6000 && !document.hidden) requestAnimationFrame(f); else {
      t.shift(); if (t.length < 20) return; const med = [...t].sort((a, b) => a - b)[Math.floor(t.length / 2)]; diag.klatkaMs = +med.toFixed(1);
      if (med > 28) { ustawLekka(`sceny 3D poniżej 35 kl./s (mediana klatki ${med.toFixed(0)} ms)`); clearInterval(straz); }
    } };
    requestAnimationFrame(f);
  }, 10000);
}
