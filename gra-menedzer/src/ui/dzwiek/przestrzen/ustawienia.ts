// Ustawienia dźwięku przestrzennego (localStorage): głośność warstw, tryb (auto/HRTF/stereo/mono), przyciszanie pod
// komentarz i głos. Mały moduł bez Web Audio — czyta go ekran opcji (paczka startowa) i silnik (ładowany leniwie).
import { zakres } from "../dsp";
import type { Warstwa } from "./typy";

export type TrybUstawien = "auto" | "hrtf" | "stereo" | "mono";
const LS = (k: string, d: string) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const zapisz = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* */ } };
const sluchacze = new Set<() => void>();
export const subskrybujPrzestrzen = (f: () => void) => { sluchacze.add(f); return () => { sluchacze.delete(f); }; };
const powiadom = () => sluchacze.forEach((f) => { try { f(); } catch { /* */ } });

/** Warstwy z własnym suwakiem (trybuny mają suwak w silniku bazowym). */
export const WARSTWY_OPCJI: { w: Warstwa; et: string }[] = [{ w: "doping", et: "Doping" }, { w: "boisko", et: "Boisko" }, { w: "otoczenie", et: "Otoczenie" }, { w: "pogoda", et: "Pogoda" }];
export const glosnoscWarstwy = (w: Warstwa) => (w === "trybuny" ? 1 : zakres(Number(LS(`dz_warstwa_${w}`, "1")) || 0, 0, 1));
export function ustawGlosnoscWarstwy(w: Warstwa, v: number) { zapisz(`dz_warstwa_${w}`, String(zakres(v, 0, 1))); powiadom(); }
export const trybPrzestrzeni = (): TrybUstawien => { const v = LS("dz_przestrzen_tryb", "auto"); return v === "hrtf" || v === "stereo" || v === "mono" ? v : "auto"; };
export function ustawTrybPrzestrzeni(t: TrybUstawien) { zapisz("dz_przestrzen_tryb", t); powiadom(); }
export const przestrzenWlaczona = () => LS("dz_przestrzen", "1") !== "0";
export function ustawPrzestrzen(v: boolean) { zapisz("dz_przestrzen", v ? "1" : "0"); powiadom(); }
export const przyciszanie = () => LS("dz_przycisz", "1") !== "0";
export function ustawPrzyciszanie(v: boolean) { zapisz("dz_przycisz", v ? "1" : "0"); powiadom(); }
