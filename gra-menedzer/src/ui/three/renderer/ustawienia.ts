// Ustawienia wyboru renderera 3D (WebGPU / WebGL) — BEZ importu three.js, żeby ekran ustawień i licznik FPS
// nie wciągały silnika 3D do paczki startowej.
//   localStorage:
//     dz_renderer        "auto" (domyślnie) | "webgpu" | "webgl"  — przełącznik diagnostyczny w Więcej → Ustawienia → Grafika
//     dz_webgpu_awaria   JSON { t, powod, rev } — ostatnia awaria WebGPU (utrata urządzenia, błąd shaderów, błąd startu);
//                        w trybie „auto” przez 3 dni (albo do zmiany wersji three.js) wybieramy WebGL bez próby WebGPU
//     dz_fps             "1" — licznik klatek na ekranie (diagnostyka gracza: FPS, czas klatki, tryb, pamięć)
//     dz_renderer_ost    JSON { tryb, powod, scena, t } — ostatni wybór (diagnostyka w ustawieniach)

export type UstawienieRenderera = "auto" | "webgpu" | "webgl";
export type TrybRenderera = "webgpu" | "webgl";

/** Wersja three.js, dla której zapamiętujemy awarie (nowa wersja = nowa szansa dla WebGPU). */
export const REWIZJA_THREE = "170";
const DNI_KARY = 3;

const ls = (): Storage | null => { try { return typeof window !== "undefined" ? window.localStorage : null; } catch { return null; } };

export function ustawienieRenderera(): UstawienieRenderera {
  const v = ls()?.getItem("dz_renderer");
  return v === "webgpu" || v === "webgl" ? v : "auto";
}
export function ustawUstawienieRenderera(v: UstawienieRenderera) {
  const l = ls(); if (!l) return;
  if (v === "auto") l.removeItem("dz_renderer"); else l.setItem("dz_renderer", v);
  if (v === "webgpu") l.removeItem("dz_webgpu_awaria"); // świadomy wybór gracza = nowa próba
}

export interface AwariaWebGPU { t: number; powod: string; rev: string }
export function ostatniaAwariaWebGPU(): AwariaWebGPU | null {
  try { const v = ls()?.getItem("dz_webgpu_awaria"); if (!v) return null; const a = JSON.parse(v) as AwariaWebGPU; return a && typeof a.t === "number" ? a : null; } catch { return null; }
}
/** Czy w trybie „auto” omijamy WebGPU po niedawnej awarii. */
export function webgpuZablokowanePoAwarii(): boolean {
  const a = ostatniaAwariaWebGPU(); if (!a) return false;
  return a.rev === REWIZJA_THREE && Date.now() - a.t < DNI_KARY * 864e5;
}
export function zapiszAwarieWebGPU(powod: string) {
  try { ls()?.setItem("dz_webgpu_awaria", JSON.stringify({ t: Date.now(), powod: powod.slice(0, 200), rev: REWIZJA_THREE })); } catch { /* */ }
}
export function wyczyscAwarieWebGPU() { try { ls()?.removeItem("dz_webgpu_awaria"); } catch { /* */ } }

export interface OstatniWybor { tryb: TrybRenderera; powod: string; scena: string; t: number }
export function zapiszOstatniWybor(w: OstatniWybor) { try { ls()?.setItem("dz_renderer_ost", JSON.stringify(w)); } catch { /* */ } }
export function ostatniWybor(): OstatniWybor | null { try { const v = ls()?.getItem("dz_renderer_ost"); return v ? JSON.parse(v) as OstatniWybor : null; } catch { return null; } }

/** „Ogranicz błyski” (stroboskopy i race pulsują łagodnie) — wrażliwość na migotanie. */
export const mniejBlyskow = (): boolean => { try { return ls()?.getItem("dz_mniej_blyskow") === "1"; } catch { return false; } };
export function ustawMniejBlyskow(w: boolean) { const l = ls(); if (!l) return; if (w) l.setItem("dz_mniej_blyskow", "1"); else l.removeItem("dz_mniej_blyskow"); }
export const licznikFpsWlaczony = () => ls()?.getItem("dz_fps") === "1";
export function ustawLicznikFps(w: boolean) { const l = ls(); if (!l) return; if (w) l.setItem("dz_fps", "1"); else l.removeItem("dz_fps"); }

/** Czy przeglądarka w ogóle wystawia WebGPU (bez pytania o adapter — to robi sonda w utworzRenderer.ts). */
export const maNavigatorGpu = () => typeof navigator !== "undefined" && !!(navigator as unknown as { gpu?: unknown }).gpu;
