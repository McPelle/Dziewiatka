// three.js dopisuje swoje sprzątanie („dispose”) do każdej rzeczy, którą narysował. Obrazy skóry, włosów i wzorcowy model służą wielu meczom, więc zbierały po jednym takim wpisie na każdy silnik rysowania,
// a wpis trzymał ten silnik po jego zamknięciu: płótno, spisy i przez słuchacza płótna całą scenę. Najwięcej ważyły małe portrety ze składów: ich silnik powstaje w trakcie meczu po kilka razy i za każdym
// razem zostawał z fryzurami (11 na 11: ok. 19 MB na mecz). Tu wpis prowadzi przez pudełko: dopóki silnik żyje, działa jak dotąd, a gdy silnik oddaje kartę, pudełko jest puste i nic go już nie trzyma.
import { EventDispatcher } from "three";

type Sluchacz = (e: { target: EventDispatcher }) => void; interface Pudelko { f: Sluchacz | null } interface Silnik { pudelka: WeakRef<Pudelko>[] }
/** słuchacz three → jego wpis z pudełkiem; słuchacze gry zostają, jakie były */ const wpisy = new WeakMap<Sluchacz, Sluchacz>(), silniki = new WeakMap<object, Silnik>(); /** kto teraz rysuje */ let rysuje: Silnik | null = null, gotowe = false;
/** wpis po zamkniętym silniku: pusty, znika przy najbliższej okazji */ const martwy = (f: Sluchacz): boolean => (f as { pudelko?: Pudelko }).pudelko?.f === null;
const naWpis = (f: Sluchacz): Sluchacz | null => {
  const w = wpisy.get(f); if (w || !rysuje) return w ?? null;
  const p: Pudelko = { f }, g: Sluchacz = (e) => { if (p.f) p.f(e); else e.target.removeEventListener("dispose" as never, g as never); }; Object.defineProperty(g, "pudelko", { value: p }); rysuje.pudelka.push(new WeakRef(p)); wpisy.set(f, g); return g; };
const METODY = ["render", "compile", "compileAsync", "initTexture", "initRenderTarget", "setRenderTarget", "copyTextureToTexture", "copyTextureToTexture3D", "copyFramebufferToTexture"];
/** Dla silnika rysowania zaraz po jego powstaniu, zanim cokolwiek narysuje (sceny: three/renderer/utworzRenderer.ts, portrety i miniatury: twarz3d.ts i obraz3d/renderer.ts — wszystkie przez `__sluchaczeKarty`). Przez pudełko idzie tylko to, co dopisuje sam silnik w trakcie rysowania. */
export function sluchaczeKarty(r: object): void {
  if (silniki.has(r)) return; const s: Silnik = { pudelka: [] }, R = r as Record<string, unknown>; silniki.set(r, s);
  for (const n of METODY) { const m = R[n] as ((...a: unknown[]) => unknown) | undefined; if (typeof m === "function") R[n] = function (this: unknown, ...a: unknown[]) { const byl = rysuje; rysuje = s; try { return m.apply(this, a); } finally { rysuje = byl; } }; }
  const koniec = R.dispose as (...a: unknown[]) => unknown; R.dispose = function (this: unknown, ...a: unknown[]) { try { return koniec.apply(this, a); } finally { for (const q of s.pudelka) { const p = q.deref(); if (p) p.f = null; } s.pudelka = []; } };
  if (gotowe) return; gotowe = true; interface E { addEventListener(t: string, f: Sluchacz): void; removeEventListener(t: string, f: Sluchacz): void; hasEventListener(t: string, f: Sluchacz): boolean; _listeners?: Record<string, Sluchacz[]> }
  const P = EventDispatcher.prototype as unknown as E, dodaj = P.addEventListener, usun = P.removeEventListener, ma = P.hasEventListener;
  P.addEventListener = function (this: E, t, f) { if (t !== "dispose") return dodaj.call(this, t, f); const L = this._listeners?.dispose; if (L) for (let i = L.length - 1; i >= 0; i--) if (martwy(L[i])) L.splice(i, 1); dodaj.call(this, t, naWpis(f) ?? f); };
  P.removeEventListener = function (this: E, t, f) { usun.call(this, t, f); const w = t === "dispose" ? wpisy.get(f) : undefined; if (w) usun.call(this, t, w); };
  P.hasEventListener = function (this: E, t, f) { const w = t === "dispose" ? wpisy.get(f) : undefined; return ma.call(this, t, f) || (!!w && ma.call(this, t, w)); };
}
/* wspólne moduły gry nie znają silnika meczu */ (globalThis as { __sluchaczeKarty?: typeof sluchaczeKarty }).__sluchaczeKarty = sluchaczeKarty;
