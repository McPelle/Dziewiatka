// Okrzyki jako krótkie sylabiczne formanty (nie synteza mowy): źródło głośni Rosenberga → kaskada formantów Klatta,
// spółgłoski jako szum (wybuch, szczelina, przydech), polski akcent na przedostatniej sylabie, wydłużone samogłoski
// i podniesiona wysokość przy krzyku. Ten sam silnik śpiewa przyśpiewki trybun (chór: wiele głosów, każdy z własnym
// rozstrojeniem i spóźnieniem, plus „masa” — dziesiątki źródeł przez wspólny trakt). Wejście: dowolny polski tekst
// (np. nazwisko zawodnika czy nazwa klubu), więc okrzyków jest tyle, ile słów.
import { Bq, Formant, Glosnia, Jb, Los, Praca, wykonaj, zakres } from "./dsp";
import type { Glos } from "./profil";

type Rodzaj = "V" | "N" | "L" | "R" | "J" | "F" | "Z" | "P" | "B" | "C" | "H";
interface Fonem { r: Rodzaj; s: string }

/** Formanty samogłosek polskich (głos męski, mowa zwykła) — F1–F4 [Hz]. */
const SAMOG: Record<string, [number, number, number, number]> = {
  a: [720, 1300, 2500, 3500], e: [560, 1750, 2500, 3500], i: [300, 2300, 3000, 3700], y: [420, 1650, 2500, 3500],
  o: [540, 950, 2500, 3400], u: [340, 790, 2350, 3400],
};
/** Cele formantowe spółgłosek dźwięcznych / punkty przejścia. */
const SPOLG: Record<string, [number, number, number, number]> = {
  m: [280, 1100, 2300, 3300], n: [280, 1600, 2600, 3400], ń: [280, 2000, 2800, 3500], l: [360, 1300, 2700, 3500], r: [450, 1400, 2500, 3400],
  j: [280, 2200, 3000, 3600], ł: [320, 700, 2300, 3300], w: [300, 1100, 2300, 3300], z: [300, 1600, 2600, 3500], ż: [300, 1600, 2300, 3300], ź: [300, 2000, 2800, 3500],
  b: [250, 900, 2300, 3300], d: [280, 1600, 2600, 3500], g: [260, 1900, 2400, 3300], p: [300, 900, 2300, 3300], t: [300, 1700, 2600, 3500], k: [300, 1900, 2400, 3300],
  s: [300, 1700, 2600, 3500], sz: [300, 1600, 2300, 3300], ś: [300, 2000, 2800, 3500], f: [300, 1100, 2300, 3300], h: [500, 1500, 2500, 3500], c: [300, 1700, 2600, 3500], cz: [300, 1600, 2300, 3300], ć: [300, 2000, 2800, 3500],
};

/** Polska pisownia → fonemy (uproszczona, wystarcza do barwy okrzyku). */
export function fonemy(tekst: string): Fonem[] {
  const t = tekst.toLowerCase().replace(/ó/g, "u").replace(/ą/g, "oł").replace(/ę/g, "e").replace(/[^a-ząćęłńóśźżv ]/g, " ").replace(/v/g, "w").replace(/x/g, "ks").replace(/q/g, "k");
  const out: Fonem[] = []; const V = "aeiouy";
  let i = 0;
  const nast = (k: number) => t[i + k] ?? "";
  while (i < t.length) {
    const c = t[i], d2 = t.slice(i, i + 2), d3 = t.slice(i, i + 3);
    if (c === " ") { out.push({ r: "H", s: " " }); i++; continue; }
    // zmiękczenia przed samogłoską: si+V → ś, ci → ć, zi → ź, ni → ń, dzi → dź
    if (d3 === "dzi") { out.push({ r: "C", s: "dź" }); i += V.includes(nast(3)) ? 3 : 2; continue; }
    if (d2 === "si" || d2 === "ci" || d2 === "zi" || d2 === "ni") {
      const m = { si: { r: "F", s: "ś" }, ci: { r: "C", s: "ć" }, zi: { r: "Z", s: "ź" }, ni: { r: "N", s: "ń" } }[d2] as Fonem;
      out.push(m); i += V.includes(nast(2)) ? 2 : 1; continue; // przed spółgłoską „i” zostaje samogłoską („siwy”)
    }
    if (d2 === "ch") { out.push({ r: "F", s: "h" }); i += 2; continue; }
    if (d2 === "cz") { out.push({ r: "C", s: "cz" }); i += 2; continue; }
    if (d2 === "sz") { out.push({ r: "F", s: "sz" }); i += 2; continue; }
    if (d2 === "rz") { out.push({ r: "Z", s: "ż" }); i += 2; continue; }
    if (d2 === "dz" || d2 === "dż" || d2 === "dź") { out.push({ r: "C", s: d2 === "dz" ? "c" : d2 === "dż" ? "cz" : "dź" }); i += 2; continue; }
    if (V.includes(c)) out.push({ r: "V", s: c });
    else if ("mnń".includes(c)) out.push({ r: "N", s: c });
    else if (c === "l") out.push({ r: "L", s: "l" });
    else if (c === "r") out.push({ r: "R", s: "r" });
    else if (c === "j" || c === "ł" || c === "w") out.push({ r: c === "w" ? "Z" : "J", s: c });
    else if ("sśf".includes(c) || c === "h") out.push({ r: "F", s: c });
    else if ("zżź".includes(c)) out.push({ r: "Z", s: c });
    else if ("ptk".includes(c)) out.push({ r: "P", s: c });
    else if ("bdg".includes(c)) out.push({ r: "B", s: c });
    else if ("cć".includes(c)) out.push({ r: "C", s: c });
    i++;
  }
  return out;
}

interface Sylaba { fon: Fonem[]; jadro: number }
function sylaby(f: Fonem[]): Sylaba[] {
  const sl: Sylaba[] = []; let biez: Fonem[] = [];
  const idxV = f.map((x, i) => (x.r === "V" ? i : -1)).filter((i) => i >= 0);
  if (!idxV.length) return [{ fon: f.length ? [...f, { r: "V", s: "y" }] : [{ r: "V", s: "e" }], jadro: f.length }];
  let start = 0;
  for (let k = 0; k < idxV.length; k++) {
    const v = idxV[k], nv = idxV[k + 1];
    let koniec: number;
    if (nv == null) koniec = f.length;
    else { const miedzy = nv - v - 1; koniec = v + 1 + (miedzy >= 2 ? 1 : 0); }
    biez = f.slice(start, koniec).filter((x) => x.r !== "H");
    sl.push({ fon: biez, jadro: biez.findIndex((x) => x.r === "V") });
    start = koniec;
  }
  return sl;
}

export interface OpcjeMowy {
  glos: Glos; sr: number; los: Los;
  /** 0 = mowa, 1 = krzyk na całe gardło. */
  wysilek: number;
  /** Mnożnik tempa (1 = zwykłe). */
  tempo?: number;
  /** Rytm przyśpiewki: czas każdej sylaby [s] (spółgłoski skracane, samogłoska wypełnia resztę). */
  czasy?: number[];
  /** Melodia: wysokość [Hz] dla każdej sylaby (nadpisuje intonację). */
  nuty?: number[];
  /** Ile źródeł głośni zasila wspólny trakt („masa” tłumu); 1 = pojedynczy głos. */
  zrodla?: number;
  /** Rozrzut wysokości źródeł masy [centy]. */
  rozrzut?: number;
  /** Wydłużenie ostatniej samogłoski („Dawaaaj!”) [s]. */
  przeciagnij?: number;
  /** Akcent na sylabie (domyślnie przedostatnia). */
  akcent?: number;
}

interface Seg { dur: number; av: number; an: number; szum: "brak" | "asp" | "s" | "sz" | "ś" | "f" | "h" | "wyb"; wybF?: number; F: [number, number, number, number]; tryl?: boolean; f0Mn: number; nuta?: number }

/** Synteza okrzyku/frazy — zwraca mono. */
export const powiedz = (tekst: string, o: OpcjeMowy) => wykonaj(powiedzP(tekst, o));
export function* powiedzP(tekst: string, o: OpcjeMowy): Praca<Float32Array> {
  const sr = o.sr, los = o.los, gl = o.glos, W = zakres(o.wysilek, 0, 1), tempo = o.tempo ?? 1;
  const syl = sylaby(fonemy(tekst));
  const akc = o.akcent ?? Math.max(0, syl.length - 2);
  const segs: Seg[] = [];
  const sk = gl.skalaF, podF1 = 1 + 0.18 * W;
  const fV = (s: string): [number, number, number, number] => { const b = SAMOG[s] ?? SAMOG.a; return [b[0] * sk * podF1, b[1] * sk, b[2] * sk, b[3] * sk]; };
  const fC = (s: string, sasiad: [number, number, number, number]): [number, number, number, number] => { const b = SPOLG[s] ?? sasiad; return [b[0] * sk * 0.5 + sasiad[0] * 0.5, b[1] * sk * 0.6 + sasiad[1] * 0.4, b[2] * sk, b[3] * sk]; };
  syl.forEach((sy, si) => {
    const vS = sy.fon[sy.jadro]?.s ?? "a", Fv = fV(vS);
    const akcent = si === akc, ostatnia = si === syl.length - 1;
    const czas = o.czasy?.[si];
    // czas samogłoski: krzyk wydłuża, akcent wydłuża, ostatnia sylaba przeciągnięta
    let durV = (0.085 + 0.05 * W) * (akcent ? 1.35 + 0.6 * W : 1) / tempo + (ostatnia ? o.przeciagnij ?? 0 : 0);
    const pre: Seg[] = [], post: Seg[] = [];
    sy.fon.forEach((f, fi) => {
      if (f.r === "V") return;
      const przed = fi < sy.jadro, spol = przed ? pre : post;
      const tgt = fC(f.s, Fv);
      const k = (x: number) => x / tempo;
      switch (f.r) {
        case "N": spol.push({ dur: k(0.055), av: 0.45, an: 0, szum: "brak", F: tgt, f0Mn: 0.98 }); break;
        case "L": spol.push({ dur: k(0.05), av: 0.7, an: 0, szum: "brak", F: tgt, f0Mn: 1 }); break;
        case "R": spol.push({ dur: k(0.06), av: 0.65, an: 0.02, szum: "brak", F: tgt, f0Mn: 1, tryl: true }); break;
        case "J": spol.push({ dur: k(0.045), av: 0.75, an: 0, szum: "brak", F: tgt, f0Mn: 1 }); break;
        case "F": spol.push({ dur: k(f.s === "h" ? 0.06 : 0.09), av: 0, an: f.s === "h" ? 0.5 : f.s === "f" ? 0.25 : 0.5, szum: f.s === "h" ? "asp" : f.s === "f" ? "f" : (f.s as Seg["szum"]), F: f.s === "h" ? Fv : tgt, f0Mn: 1 }); break;
        case "Z": spol.push({ dur: k(0.07), av: 0.45, an: f.s === "w" ? 0.08 : 0.3, szum: f.s === "w" ? "f" : f.s === "z" ? "s" : f.s === "ż" ? "sz" : "ś", F: tgt, f0Mn: 0.98 }); break;
        case "P": case "B": {
          const dz = f.r === "B", wybF = f.s === "p" || f.s === "b" ? 900 : f.s === "t" || f.s === "d" ? 3800 : 2000;
          spol.push({ dur: k(dz ? 0.05 : 0.065), av: dz ? 0.12 : 0, an: 0, szum: "brak", F: tgt, f0Mn: 0.95 });
          spol.push({ dur: 0.012, av: dz ? 0.3 : 0, an: 0.9, szum: "wyb", wybF, F: tgt, f0Mn: 1 });
          if (!dz && !przed) break;
          if (!dz) spol.push({ dur: k(0.03 + 0.02 * W), av: 0, an: 0.35, szum: "asp", F: Fv, f0Mn: 1 });
          break;
        }
        case "C": {
          const fr = f.s === "c" ? "s" : f.s === "cz" ? "sz" : "ś";
          spol.push({ dur: k(0.045), av: 0, an: 0, szum: "brak", F: tgt, f0Mn: 1 });
          spol.push({ dur: 0.01, av: 0, an: 0.8, szum: "wyb", wybF: 3800, F: tgt, f0Mn: 1 });
          spol.push({ dur: k(0.06), av: f.s === "dź" ? 0.35 : 0, an: 0.45, szum: fr as Seg["szum"], F: tgt, f0Mn: 1 });
          break;
        }
      }
    });
    const spol = [...pre, ...post];
    if (czas != null) {
      const spT = spol.reduce((a, s) => a + s.dur, 0), maxSp = czas * 0.45;
      const k = spT > maxSp ? maxSp / spT : 1; for (const s of spol) s.dur *= k;
      durV = Math.max(0.04, czas - spT * k - 0.01);
    }
    const f0Mn = akcent ? 1 + 0.12 + 0.18 * W : ostatnia && syl.length > 1 ? 1 - 0.1 * (1 - W * 0.3) : 1;
    segs.push(...pre.map((s) => ({ ...s, nuta: o.nuty?.[si] })));
    segs.push({ dur: durV, av: 1, an: 0.02, szum: "brak", F: Fv, f0Mn, nuta: o.nuty?.[si] });
    segs.push(...post.map((s) => ({ ...s, nuta: o.nuty?.[si] })));
    if (czas != null) segs.push({ dur: 0.01, av: 0, an: 0, szum: "brak", F: Fv, f0Mn: 1, nuta: o.nuty?.[si] });
  });
  const ogon = 0.12 + 0.1 * W;
  const total = segs.reduce((a, s) => a + s.dur, 0) + ogon;
  const n = Math.ceil(total * sr), out = new Float32Array(n);
  // źródła głośni (jedno lub „masa”)
  const ileZ = Math.max(1, Math.round(o.zrodla ?? 1)), rozrzut = o.rozrzut ?? 0;
  const zr: { g: Glosnia; mn: number; v: Jb }[] = [];
  for (let k = 0; k < ileZ; k++) {
    const g = new Glosnia(sr, los.pod(`z${k}`));
    g.oq = 0.62 - 0.2 * W; g.zam = 0.36 - 0.2 * W; g.jitter = 0.008 + gl.chrypka * 0.02 + (ileZ > 1 ? 0.01 : 0); g.shimmer = 0.05 + gl.chrypka * 0.1; g.przydech = gl.przydech * (1 - W * 0.4);
    zr.push({ g, mn: Math.pow(2, (los.g() * rozrzut) / 1200), v: new Jb(sr, los.od(4, 7)) });
  }
  const tr = [new Formant(sr), new Formant(sr), new Formant(sr), new Formant(sr), new Formant(sr)];
  const bw = [70 + 40 * W, 90 + 30 * W, 140, 220, 300];
  const sm = [new Jb(sr, 35), new Jb(sr, 30), new Jb(sr, 30), new Jb(sr, 30)], smAv = new Jb(sr, 120), smAn = new Jb(sr, 300);
  const fS = new Bq(sr, "hp", 4500, 0.9), fSz = new Bq(sr, "bp", 3000, 1.2), fSi = new Bq(sr, "bp", 4200, 1.4), fF = new Bq(sr, "hp", 1800, 0.6), fW = new Bq(sr, "bp", 2000, 1.2);
  const tilt = new Bq(sr, "highshelf", 2500, 0.7, -6 + 8 * W); // krzyk = więcej energii 2–4 kHz
  const f0Baza = gl.f0 * (1 + 0.95 * W);
  const smF0 = new Jb(sr, 18);
  let si = 0, tSeg = 0, seg = segs[0] ?? { dur: total, av: 0, an: 0, szum: "brak", F: SAMOG.a, f0Mn: 1 };
  const vib = new Jb(sr, 6); let fazaV = los.f();
  smF0.p(f0Baza); for (let r = 0; r < 4; r++) { for (let k = 0; k < 2000; k++) sm[r].p(seg.F[r]); }
  for (let i = 0; i < n; i++) {
    if ((i & 4095) === 4095) yield;
    const t = i / sr;
    while (seg && tSeg + seg.dur <= t && si < segs.length - 1) { tSeg += seg.dur; si++; seg = segs[si]; }
    const poKoncu = t > tSeg + seg.dur && si >= segs.length - 1;
    const av = smAv.p(poKoncu ? 0 : seg.av), an = smAn.p(poKoncu ? 0 : seg.an);
    const tgtF0 = seg.nuta ?? f0Baza * seg.f0Mn;
    let f0 = smF0.p(tgtF0);
    // drżenie głosu przy krzyku + opadanie wysokości w wybrzmieniu
    fazaV += (5.2 + W) / sr; f0 *= 1 + Math.sin(2 * Math.PI * fazaV) * (0.006 + 0.012 * W) + vib.p(los.z()) * 0.01;
    if (poKoncu) f0 *= 1 - Math.min(0.25, (t - tSeg - seg.dur) * 1.5);
    if ((i & 31) === 0) for (let r = 0; r < 4; r++) tr[r].ustaw(sm[r].p(seg.F[r]) * (r === 0 ? 1 : 1), bw[r]);
    else for (let r = 0; r < 4; r++) sm[r].p(seg.F[r]);
    if (i === 0) tr[4].ustaw(4300 * gl.skalaF, bw[4]);
    let zrodlo = 0;
    if (av > 0.001) { for (const z of zr) { z.g.f0 = f0 * z.mn; zrodlo += z.g.p(); } zrodlo *= av / Math.sqrt(ileZ); }
    if (seg.tryl) zrodlo *= 0.55 + 0.45 * Math.cos(2 * Math.PI * 26 * (t - tSeg));
    const sz = los.z();
    if (seg.szum === "asp") zrodlo += sz * an * 0.5;
    let y = zrodlo; for (const f of tr) y = f.p(y);
    let fr = 0;
    switch (seg.szum) {
      case "s": fr = fS.p(sz) * an; break; case "sz": fr = fSz.p(sz) * an; break; case "ś": fr = fSi.p(sz) * an; break;
      case "f": fr = fF.p(sz) * an * 0.4; break;
      case "wyb": { fW.ustaw("bp", seg.wybF ?? 2000, 0.9); fr = fW.p(sz) * an * Math.exp(-(t - tSeg) * 180); break; }
    }
    out[i] = tilt.p(y * 0.5) + fr * 0.35;
  }
  // wybrzmienie bez trzasku
  const fade = Math.min(n, Math.floor(0.03 * sr)); for (let i = 0; i < fade; i++) out[n - 1 - i] *= i / fade;
  return out;
}
