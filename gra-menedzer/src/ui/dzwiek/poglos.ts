// Odpowiedź impulsowa stadionu (do ConvolverNode i do miksera offline): wczesne odbicia od trybun i ziemi,
// wyraźne echo (ściana budynku klubowego na małym boisku / trybuna naprzeciwko na dużym), gęsty ogon z szybszym
// zanikiem wysokich (beton jaśniej, wał ziemny i drewno ciemniej). Pełne trybuny pochłaniają — krótszy pogłos.
import { Bq, Los, Stereo, nowyStereo, zakres } from "./dsp";
import { rt60Przy, type ProfilStadionu } from "./profil";

export function odpowiedzImpulsowa(p: ProfilStadionu, zapelnienie: number, sr: number): Stereo {
  const los = new Los(`ir:${p.klucz}`);
  const rt = Math.max(0.25, rt60Przy(p, zapelnienie)), rtW = rt * (1 - 0.55 * p.ciemnosc);
  const echoKon = p.echo.t * (p.echo.powt + 1);
  const sek = Math.min(4.5, Math.max(rt * 1.1, echoKon + 0.3) + 0.1), ir = nowyStereo(sek, sr), n = ir.l.length;
  // ogon: szum w dwóch pasmach z różnym zanikiem, narastanie gęstości
  const start = 0.012 + p.skala * 0.03;
  for (const [kan, z] of [[ir.l, "L"], [ir.r, "R"]] as const) {
    const lr = los.pod(z), lp = new Bq(sr, "lp", 1400, 0.6), hp = new Bq(sr, "hp", 1400, 0.6), ciem = new Bq(sr, "lp", 9000 - 5000 * p.ciemnosc, 0.6);
    for (let i = 0; i < n; i++) {
      const t = i / sr; if (t < start) continue;
      const tt = t - start, nar = Math.min(1, tt / (0.02 + p.skala * 0.05));
      const w = lr.z();
      const y = lp.p(w) * Math.exp((-6.9 * tt) / rt) + hp.p(w) * Math.exp((-6.9 * tt) / rtW) * 0.8;
      kan[i] = ciem.p(y) * nar * 0.35;
    }
  }
  // wczesne odbicia (lekko przyciemnione)
  for (const o of p.wczesne) {
    const i = Math.floor(o.t * sr); if (i >= n) continue;
    const a = ((o.pan + 1) * Math.PI) / 4;
    ir.l[i] += o.g * Math.cos(a); ir.r[i] += o.g * Math.sin(a);
    if (i + 1 < n) { ir.l[i + 1] += o.g * 0.5 * Math.cos(a); ir.r[i + 1] += o.g * 0.5 * Math.sin(a); }
  }
  // echo: rozmyty impuls (odbicie od nierównej ściany) — mocniejsze przy pustym obiekcie
  const gEcho = p.echo.g * (1 - 0.6 * zakres(zapelnienie, 0, 1));
  const pan = los.z() * 0.5, a = ((pan + 1) * Math.PI) / 4;
  for (let k = 1; k <= p.echo.powt; k++) {
    const c = Math.floor(p.echo.t * k * sr), roz = Math.floor((0.002 + 0.004 * k) * sr), g = gEcho * Math.pow(0.45, k - 1);
    const lp = new Bq(sr, "lp", 4000 / k, 0.6);
    for (let j = -roz; j <= roz * 3; j++) { const i = c + j; if (i < 0 || i >= n) continue; const env = Math.exp(-Math.abs(j) / Math.max(1, roz)) * los.z(); const v = lp.p(env) * g * 1.5; ir.l[i] += v * Math.cos(a); ir.r[i] += v * Math.sin(a); }
  }
  return ir;
}
