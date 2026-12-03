// Motyw przedmeczowy pucharów europejskich — WŁASNA, oryginalna kompozycja gry (nie prawdziwy hymn UEFA ani jego aranżacja).
// Każde rozgrywki mają własny motyw: LM — chór na czterech głosach z pedałem w D-dur (3/4, uroczyście), LE — blacha
// w B-dur (4/4, marszowo), LK — smyczki w G-dur (6/8, lekko). Grany przy wyjściu drużyn (ekran „Rozpocznij mecz”).
// Synteza offline na wspólnym DSP gry (ui/dzwiek/dsp: Formant, Bq, Los, Stereo) + pogłos stadionu, odtwarzanie przez Web Audio.
// Moduł leniwy: MeczNaZywo ładuje go przez import() tylko przy meczu UEFA.
import { Bq, Formant, Los, doRms, miekko, nowyStereo, type Stereo } from "./dzwiek/dsp";

type Rozg = "LM" | "LE" | "LK";
/** Nuta: [półton względem toniki (0 = tonika), długość w ćwierćnutach]; null — pauza. */
type Nuta = [number | null, number];
interface Motyw { tonika: number; tempo: number; melodia: Nuta[]; akordy: [number[], number][]; barwa: "chor" | "blacha" | "smyczki" }

const MOTYWY: Record<Rozg, Motyw> = {
  // D-dur 3/4, ♩ = 72 — wznoszące się kwinty i zawieszenie na dominancie, zakończenie na wysokiej tonice
  LM: { tonika: 62, tempo: 72, barwa: "chor",
    melodia: [[0, 1], [4, 1], [7, 1], [9, 2], [7, 1], [5, 1], [9, 1], [12, 1], [11, 3], [12, 1], [11, 1], [9, 1], [7, 2], [4, 1], [2, 1], [5, 1], [9, 1], [7, 3], [7, 1], [9, 1], [11, 1], [12, 1], [14, 1], [16, 1], [14, 3], [12, 6]],
    akordy: [[[0, 4, 7], 3], [[5, 9, 12], 3], [[2, 5, 9], 3], [[7, 11, 14], 3], [[4, 7, 11], 3], [[0, 4, 9], 3], [[2, 5, 9], 3], [[7, 11, 14], 3], [[0, 4, 7], 3], [[9, 12, 16], 3], [[7, 11, 14], 3], [[0, 4, 7, 12], 6]] },
  // B-dur 4/4, ♩ = 104 — fanfara z punktowanym rytmem
  LE: { tonika: 58, tempo: 104, barwa: "blacha",
    melodia: [[0, 1.5], [0, 0.5], [7, 2], [5, 1], [4, 1], [2, 1], [4, 1], [7, 4], [9, 1.5], [9, 0.5], [12, 2], [11, 1], [9, 1], [7, 2], [5, 1], [4, 1], [2, 2], [null, 1], [7, 1], [12, 3], [14, 1], [12, 4]],
    akordy: [[[0, 4, 7], 4], [[-3, 0, 4], 4], [[5, 9, 12], 4], [[7, 11, 14], 4], [[0, 4, 7], 4], [[5, 9, 12], 4], [[0, 4, 7, 12], 4]] },
  // G-dur 6/8 (ósemka jako 0,5), ♩. = 66 — kołysząca fraza smyczków
  LK: { tonika: 55, tempo: 132, barwa: "smyczki",
    melodia: [[7, 1], [9, 0.5], [11, 1], [12, 0.5], [14, 1.5], [12, 1.5], [11, 1], [9, 0.5], [7, 1.5], [4, 1], [5, 0.5], [7, 1.5], [9, 1.5], [11, 1], [12, 0.5], [14, 1], [16, 0.5], [19, 1.5], [17, 1.5], [16, 1], [14, 0.5], [12, 3]],
    akordy: [[[0, 4, 7], 3], [[5, 9, 12], 3], [[-3, 0, 4], 3], [[2, 7, 11], 3], [[0, 4, 7], 3], [[5, 9, 12], 3], [[0, 4, 7, 12], 3]] },
};

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

/** Jeden głos: piła z vibrato → barwa (formanty chóru / filtr blachy / smyczki) → obwiednia. */
function glos(o: Float32Array, sr: number, f: number, t0: number, dl: number, g: number, barwa: Motyw["barwa"], los: Los, pan: number, R: Float32Array) {
  const n0 = Math.floor(t0 * sr), n = Math.floor(dl * sr);
  const atak = barwa === "blacha" ? 0.04 : barwa === "smyczki" ? 0.12 : 0.18, zanik = Math.min(0.5, dl * 0.35);
  const fm = barwa === "chor" ? [new Formant(sr, 780, 110), new Formant(sr, 1150, 120), new Formant(sr, 2750, 180)] : null;
  const filtr = new Bq("lp", sr, barwa === "blacha" ? 2400 : barwa === "smyczki" ? 3200 : 5000, 0.8);
  let faza = los.n() ;
  const vib = 4.6 + los.n() * 1.2, glebia = barwa === "blacha" ? 0.0015 : 0.004, odstr = 1 + (los.n() - 0.5) * 0.004;
  for (let i = 0; i < n; i++) {
    const t = i / sr; const fi = f * odstr * (1 + glebia * Math.sin(2 * Math.PI * vib * t) * Math.min(1, t / 0.4));
    faza += fi / sr; faza -= Math.floor(faza);
    let x = 2 * faza - 1; // piła
    if (barwa === "blacha") x = miekko(x * 2.2) * 0.8;
    if (fm) x = fm[0].p(x) * 0.6 + fm[1].p(x) * 0.35 + fm[2].p(x) * 0.12;
    x = filtr.p(x);
    const env = Math.min(1, t / atak) * (t > dl - zanik ? Math.max(0, (dl - t) / zanik) : 1);
    const k = n0 + i; if (k >= o.length) break;
    o[k] += x * env * g * (1 - pan); R[k] += x * env * g * (1 + pan);
  }
}

/** Prosty pogłos (4 linie z grzebieniowym sprzężeniem + rozproszenie) — duży stadion pod dachem. */
function poglos(s: Stereo, mokro = 0.32) {
  const sr = s.sr; const dl = [0.0297, 0.0371, 0.0411, 0.0437].map((x) => Math.floor(x * sr * 2.2));
  for (const [kan, przes] of [[s.l, 0], [s.r, 7]] as const) {
    const sucho = Float32Array.from(kan);
    for (const d0 of dl) {
      const d = d0 + przes; const buf = new Float32Array(d); let j = 0;
      for (let i = 0; i < kan.length; i++) { const y = buf[j]; buf[j] = sucho[i] + y * 0.78; j = (j + 1) % d; kan[i] += y * mokro * 0.25; }
    }
  }
}

/** Renderuje motyw rozgrywek (deterministycznie — ten sam motyw zawsze brzmi tak samo). */
export function renderujMotyw(r: Rozg, sr = 22050): Stereo {
  const m = MOTYWY[r]; const cw = 60 / m.tempo; const los = new Los(r === "LM" ? 1955 : r === "LE" ? 1971 : 2021);
  const dlug = m.melodia.reduce((a, [, d]) => a + d, 0) * cw + 2.5;
  const s = nowyStereo(dlug, sr);
  // melodia (głos górny, zdwojony oktawą niżej w chórze)
  let t = 0;
  for (const [p, d] of m.melodia) {
    if (p != null) {
      glos(s.l, sr, hz(m.tonika + 12 + p), t, d * cw * 1.04, 0.32, m.barwa, los, -0.1, s.r);
      if (m.barwa !== "smyczki") glos(s.l, sr, hz(m.tonika + p), t, d * cw * 1.04, 0.16, m.barwa, los, 0.15, s.r);
    }
    t += d * cw;
  }
  // harmonia: akordy w średnicy + pedał basu na prymie akordu
  t = 0;
  for (const [ak, d] of m.akordy) {
    ak.forEach((p, i) => glos(s.l, sr, hz(m.tonika + p), t, d * cw * 1.02, 0.1, m.barwa, los, (i - 1) * 0.3, s.r));
    glos(s.l, sr, hz(m.tonika - 12 + ak[0]), t, d * cw * 1.02, 0.14, m.barwa === "chor" ? "smyczki" : m.barwa, los, 0, s.r);
    t += d * cw;
  }
  // kotły na mocnych częściach akordów (tylko LM i LE)
  if (m.barwa !== "smyczki") { t = 0; for (const [ak, d] of m.akordy) { const rz = new Bq("lp", sr, 180, 1.5); const f = hz(m.tonika - 24 + ak[0]); const n0 = Math.floor(t * sr); for (let i = 0; i < sr * 0.8 && n0 + i < s.l.length; i++) { const x = rz.p(Math.sin(2 * Math.PI * f * i / sr) * Math.exp(-i / (sr * 0.22)) + (los.n() - 0.5) * Math.exp(-i / (sr * 0.01))) * 0.35; s.l[n0 + i] += x; s.r[n0 + i] += x; } t += d * cw; } }
  poglos(s);
  return doRms(s, 0.12);
}

let grany: { stop: () => void } | null = null;
/** Odtwarza motyw przed meczem (Web Audio). Zwraca funkcję zatrzymania; bez Web Audio — nic nie robi. */
export function zagrajMotyw(r: Rozg, glosnosc = 0.8): () => void {
  try {
    grany?.stop();
    const AC = (globalThis as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext ?? (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return () => {};
    const ctx = new AC(); const s = renderujMotyw(r, 22050);
    const buf = ctx.createBuffer(2, s.l.length, s.sr); buf.copyToChannel(s.l as Float32Array<ArrayBuffer>, 0); buf.copyToChannel(s.r as Float32Array<ArrayBuffer>, 1);
    const src = ctx.createBufferSource(); src.buffer = buf; const g = ctx.createGain(); g.gain.value = glosnosc;
    src.connect(g).connect(ctx.destination); src.start();
    const stop = () => { try { g.gain.setTargetAtTime(0, ctx.currentTime, 0.4); setTimeout(() => { try { src.stop(); void ctx.close(); } catch { /* */ } }, 1500); } catch { /* */ } if (grany?.stop === stop) grany = null; };
    src.onended = () => { try { void ctx.close(); } catch { /* */ } };
    grany = { stop }; return stop;
  } catch { return () => {}; }
}

/** Rozgrywki z nazwy pucharu w meczu na żywo („Liga Mistrzów — …”). */
export function rozgZNazwy(nazwa?: string): Rozg | null {
  if (!nazwa) return null;
  return /^Liga Mistrzów/.test(nazwa) ? "LM" : /^Liga Europy/.test(nazwa) ? "LE" : /^Liga Konferencji/.test(nazwa) ? "LK" : null;
}
