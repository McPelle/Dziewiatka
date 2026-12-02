// Mikser offline (bez Web Audio): renderuje scenę meczu — gwar, pogodę, otoczenie i zdarzenia na osi czasu — z tym
// samym pogłosem stadionu (splot FFT z odpowiedzią impulsową) co ConvolverNode w przeglądarce. Dla testera i podglądu.
import { Bq, Los, Stereo, dodajStereo, miekko, nowyStereo, zakres } from "./dsp";
import { deszcz, otoczenie, wiatr } from "./efekty";
import { wygeneruj, type ParametryZdarzenia, type TypZdarzenia } from "./generator";
import { odpowiedzImpulsowa } from "./poglos";
import type { KodPogody, ProfilStadionu } from "./profil";
import { gwar, skalaTlumu } from "./tlum";

export interface Scena { profil: ProfilStadionu; widzow: number; emocja: number; pogoda?: KodPogody; sek: number; zdarzenia: { t: number; typ: TypZdarzenia; p?: ParametryZdarzenia }[]; bezGwaru?: boolean }

/** Splot FFT (radix-2) — jeden kanał. */
function fft(re: Float64Array, im: Float64Array, odwr: boolean) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = ((odwr ? 2 : -2) * Math.PI) / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr; re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
  }
  if (odwr) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
export function splot(x: Float32Array, h: Float32Array): Float32Array {
  let n = 1; while (n < x.length + h.length) n <<= 1;
  const ar = new Float64Array(n), ai = new Float64Array(n), br = new Float64Array(n), bi = new Float64Array(n);
  ar.set(x); br.set(h); fft(ar, ai, false); fft(br, bi, false);
  for (let i = 0; i < n; i++) { const r = ar[i] * br[i] - ai[i] * bi[i]; ai[i] = ar[i] * bi[i] + ai[i] * br[i]; ar[i] = r; }
  fft(ar, ai, true);
  const out = new Float32Array(x.length); for (let i = 0; i < x.length; i++) out[i] = ar[i]; return out;
}

/** Poziomy warstw — wspólne z silnikiem na żywo (dzwiekMeczu.ts). */
export const POZIOMY = { gwar: 0.45, trybuny: 0.9, boisko: 0.8, pogoda: 0.6, otoczenie: 0.7, poglos: 0.55 };

export function renderujScene(sc: Scena, sr: number): Stereo {
  const p = sc.profil, suchy = nowyStereo(sc.sek, sr), wyslij = nowyStereo(sc.sek, sr);
  const zap = zakres(sc.widzow / p.pojemnosc, 0, 1), sk = skalaTlumu(sc.widzow);
  if (!sc.bezGwaru && sc.widzow > 0) {
    const g = gwar(p, sc.widzow, sc.emocja, Math.min(sc.sek, 14), new Los(`${p.klucz}|gwar|${Math.round(sc.emocja * 10)}`), sr);
    for (let t = 0; t < sc.sek; t += 14) { dodajStereo(suchy, g, Math.floor(t * sr), POZIOMY.gwar * sk.glosnosc); dodajStereo(wyslij, g, Math.floor(t * sr), 0.35 * sk.glosnosc); }
  }
  if (sc.pogoda === "deszcz" || sc.pogoda === "sztorm") dodajStereo(suchy, deszcz(sc.pogoda === "sztorm" ? 1.2 : 0.6, p.dach, sc.sek, new Los(`${p.klucz}|deszcz`), sr), 0, POZIOMY.pogoda);
  if (sc.pogoda === "wiatr" || sc.pogoda === "sztorm" || sc.pogoda === "snieg") dodajStereo(suchy, wiatr(sc.pogoda === "sztorm" ? 1.2 : sc.pogoda === "snieg" ? 0.35 : 0.7, sc.sek, new Los(`${p.klucz}|wiatr`), sr), 0, POZIOMY.pogoda);
  if (p.okolica.ptaki + p.okolica.ruch > 0 && sc.pogoda !== "sztorm") dodajStereo(suchy, otoczenie({ ...p.okolica, ptaki: sc.pogoda === "deszcz" || sc.pogoda === "snieg" ? 0 : p.okolica.ptaki }, sc.sek, new Los(`${p.klucz}|otoczenie`), sr), 0, POZIOMY.otoczenie * (1 - sk.masa * 0.8));
  sc.zdarzenia.forEach((z, i) => {
    const w = wygeneruj(z.typ, z.p ?? {}, p, sc.widzow, i, sr), od = Math.floor(z.t * sr), g = w.trybuny ? POZIOMY.trybuny * sk.glosnosc : POZIOMY.boisko;
    dodajStereo(suchy, w.s, od, g); dodajStereo(wyslij, w.s, od, g * w.poglos);
  });
  const ir = odpowiedzImpulsowa(p, zap, sr);
  const wl = splot(wyslij.l, ir.l), wr = splot(wyslij.r, ir.r);
  const hpL = new Bq(sr, "hp", 45, 0.7), hpR = new Bq(sr, "hp", 45, 0.7);
  for (let i = 0; i < suchy.l.length; i++) { suchy.l[i] = miekko(hpL.p(suchy.l[i] + wl[i] * POZIOMY.poglos) * 0.9); suchy.r[i] = miekko(hpR.p(suchy.r[i] + wr[i] * POZIOMY.poglos) * 0.9); }
  return suchy;
}

/** WAV 16-bit stereo (dla testera i eksportu). */
export function doWav(s: Stereo): Uint8Array {
  const n = s.l.length, buf = new ArrayBuffer(44 + n * 4), v = new DataView(buf);
  const str = (o: number, t: string) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  str(0, "RIFF"); v.setUint32(4, 36 + n * 4, true); str(8, "WAVE"); str(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, s.sr, true); v.setUint32(28, s.sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, Math.round(zakres(s.l[i], -1, 1) * 32767), true); v.setInt16(46 + i * 4, Math.round(zakres(s.r[i], -1, 1) * 32767), true); }
  return new Uint8Array(buf);
}
