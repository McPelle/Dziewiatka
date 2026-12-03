// Odgłosy otoczenia boisk niższych lig (synteza fizyczna, bez nagrań): pies zza płotu, przejeżdżające auto
// (silnik + opony + Doppler), dzwon kościelny (alikwoty dzwonu: hum, prima, tercja mała, kwinta, nominał…,
// dudnienie par modów, rytm rozkołysanego serca), kosiarka (silnik jednocylindrowy, tłumik, noże, obciążenie trawą),
// pociąg (dudnienie, stukot wózków na złączach), traktor. Mono — przestrzeń daje PannerNode (pozycja z OSM).
import { Bq, Dryf, Formant, Glosnia, Los, Rez, Rozowy, zakres } from "../dsp";

/** Szczekanie: 1–4 szczeknięcia psa (rozmiar 0 = mały, piskliwy; 1 = owczarek, niski). */
export function szczekanie(los: Los, sr: number, rozmiar: number): Float32Array {
  const ile = los.int(1, 4), odstep = los.od(0.28, 0.5), sek = ile * odstep + 0.5, n = Math.ceil(sek * sr), out = new Float32Array(n);
  const R = zakres(rozmiar, 0, 1), f0b = 620 - 380 * R + los.z() * 40, sF = 1.35 - 0.45 * R;
  for (let k = 0; k < ile; k++) {
    const lk = los.pod(k), d = lk.od(0.09, 0.16) * (0.8 + 0.5 * R), m = Math.ceil(d * sr), i0 = Math.floor((k * odstep + lk.od(0, 0.06)) * sr);
    const gl = new Glosnia(sr, lk); gl.oq = 0.45; gl.zam = 0.18; gl.jitter = 0.05; gl.shimmer = 0.2; gl.przydech = 0.35;
    const f1 = new Formant(sr, 850 * sF, 160), f2 = new Formant(sr, 1700 * sF, 220), f3 = new Formant(sr, 2900 * sF, 300), hp = new Bq(sr, "hp", 180, 0.7);
    const A = lk.od(0.7, 1);
    for (let i = 0; i < m && i0 + i < n; i++) {
      const u = i / m; gl.f0 = f0b * (1.12 - 0.3 * u) * (k === ile - 1 ? 0.92 : 1);
      const e = Math.min(1, u / 0.06) * Math.exp(-Math.max(0, u - 0.25) * 5);
      out[i0 + i] += hp.p(f3.p(f2.p(f1.p(gl.p())))) * e * A * 0.9;
    }
  }
  return out;
}

/** Przejazd auta/ciężarówki/traktora: silnik (harmoniczne zapłonów), opony (szum), Doppler v=8–20 m/s. */
export function przejazd(los: Los, sr: number, sek: number, rodzaj: "auto" | "ciezarowka" | "traktor"): Float32Array {
  const n = Math.ceil(sek * sr), out = new Float32Array(n);
  const v = rodzaj === "traktor" ? los.od(5, 8) : rodzaj === "ciezarowka" ? los.od(11, 16) : los.od(12, 20);
  const fZ = rodzaj === "traktor" ? los.od(22, 30) : rodzaj === "ciezarowka" ? los.od(30, 42) : los.od(55, 95); // zapłony/s
  const lr = los.pod("o"), pk = new Rozowy(lr), op = new Bq(sr, "bp", rodzaj === "auto" ? 900 : 600, 0.6), lpS = new Bq(sr, "lp", rodzaj === "auto" ? 600 : 380, 0.7);
  const dr = new Dryf(los.pod("d"), sr, 0.8);
  let faza = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, u = t / sek, x = (u - 0.5) * sek * v; // pozycja względem najbliższego punktu (m)
    const cosT = -x / Math.hypot(x, 12), dop = 343 / (343 - v * cosT); // zbliża się → wyżej
    faza += (fZ * dop * (1 + 0.03 * dr.p())) / sr; if (faza > 1) faza -= 1;
    let sil = 0; for (let h = 1; h <= 7; h++) sil += Math.sin(2 * Math.PI * faza * h + h * 0.7) / h ** (rodzaj === "auto" ? 1.2 : 0.8);
    const e = Math.sin(Math.PI * u) ** 0.6; // narastanie/wybrzmiewanie (resztę robi odległość w panerze)
    const opony = op.p(pk.p()) * (rodzaj === "auto" ? 1.1 : 0.7);
    out[i] = (lpS.p(sil) * (rodzaj === "auto" ? 0.45 : 0.9) + opony) * e * 0.5;
  }
  return out;
}

/** Dzwon kościelny: rozkołysany dzwon (serce uderza raz na okres), alikwoty z dudnieniem; drugi, mniejszy dzwon na zmianę. */
export function dzwon(los: Los, sr: number, sek: number, f: number, dzwonow = 2): Float32Array {
  const n = Math.ceil(sek * sr), out = new Float32Array(n);
  const ALIKWOTY = [[0.5, 9, 0.5], [1, 6, 0.9], [1.19, 4.5, 0.75], [1.5, 3.5, 0.35], [2, 3, 0.8], [2.51, 2, 0.3], [2.66, 1.8, 0.25], [3.01, 1.4, 0.3], [4.16, 0.9, 0.18], [5.4, 0.6, 0.1]];
  for (let b = 0; b < dzwonow; b++) {
    const lb = los.pod(`d${b}`), fb = f * (b ? lb.od(1.2, 1.5) : 1), okres = lb.od(1.15, 1.7) * (b ? 0.85 : 1), start = b * okres * lb.od(0.3, 0.6);
    const mody: Rez[] = [];
    for (const [r, t60, a] of ALIKWOTY) for (const dz of [-1, 1]) mody.push(new Rez(sr, fb * r * (1 + dz * lb.od(0.0002, 0.0012)), t60 * lb.od(0.8, 1.2) * (b ? 0.8 : 1), a * 0.5));
    const uderzenia: number[] = []; for (let t = start; t < sek - 0.5; t += okres * (1 + lb.g() * 0.015)) uderzenia.push(Math.floor(t * sr));
    let u = 0, sila = 0;
    const lp = new Bq(sr, "lp", 2500, 0.6);
    for (let i = 0; i < n; i++) {
      let x = 0;
      if (u < uderzenia.length && i >= uderzenia[u]) { sila = (u % 2 ? 0.85 : 1) * (u === 0 ? 0.6 : 1) * lb.od(0.9, 1.05); u++; }
      if (sila > 0) { x = sila * lp.p(lb.z()) * 2.5; sila *= 0.6; if (sila < 1e-3) sila = 0; } // krótki impuls serca (metal o metal)
      let y = 0; for (const m of mody) y += m.p(x);
      // wybrzmienie na końcu: dzwonnik zatrzymuje dzwon
      out[i] += y * 0.35 * (i / sr > sek - 3 ? Math.max(0, (sek - i / sr) / 3) : 1);
    }
  }
  return out;
}

/** Kosiarka spalinowa: jednocylindrowy silnik (~3000 obr/min → 25 zapłonów/s), tłumik, noże, obciążenie w gęstej trawie. */
export function kosiarka(los: Los, sr: number, sek: number): Float32Array {
  const n = Math.ceil(sek * sr), out = new Float32Array(n);
  const f0 = los.od(23, 30), obc = new Dryf(los.pod("o"), sr, 0.25), obc2 = new Dryf(los.pod("o2"), sr, 2.2);
  const tl1 = new Bq(sr, "bp", los.od(180, 260), 2), tl2 = new Bq(sr, "bp", los.od(700, 1000), 3), noze = new Bq(sr, "bp", 2200, 1.5), lp = new Bq(sr, "lp", 3500, 0.7);
  const lr = los.pod("n"); let faza = 0, impuls = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, L = 0.5 + 0.5 * obc.p(), f = f0 * (1 - 0.12 * Math.max(0, L) - 0.03 * obc2.p());
    faza += f / sr; if (faza >= 1) { faza -= 1; impuls = 1 + lr.z() * 0.15; }
    const wyb = impuls * (lr.z() * 0.4 + 1); impuls *= 0.86;
    const sil = tl1.p(wyb) * 1.6 + tl2.p(wyb) * 0.7;
    const n2 = noze.p(lr.z()) * (0.25 + 0.3 * L) * (0.7 + 0.3 * Math.sin(2 * Math.PI * f * 2 * t));
    const e = Math.min(1, t / 1.5) * Math.min(1, (sek - t) / 1.5);
    out[i] = lp.p(sil + n2) * e * 0.4;
  }
  return out;
}

/** Pociąg towarowy/osobowy w oddali: dudnienie + stukot par kół na złączach szyn. */
export function pociag(los: Los, sr: number, sek: number): Float32Array {
  const n = Math.ceil(sek * sr), out = new Float32Array(n), pk = new Rozowy(los.pod("p")), lp = new Bq(sr, "lp", 260, 0.7), bp = new Bq(sr, "bp", 1800, 1.2);
  const v = los.od(14, 28), wagon = los.od(14, 24), klik = new Rez(sr, los.od(900, 1400), 0.05, 1);
  const klikiNaS = v / wagon; let nast = 0.4, k = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, e = Math.sin(Math.PI * Math.min(1, t / sek)) ** 0.8;
    let x = 0;
    if (t >= nast) { x = 1; k++; nast += k % 2 ? 2.4 / v : 1 / klikiNaS - 2.4 / v; }
    out[i] = (lp.p(pk.p()) * 2.2 + bp.p(pk.p()) * 0.1 + klik.p(x) * 0.6) * e * 0.45;
  }
  return out;
}
