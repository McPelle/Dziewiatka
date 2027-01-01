// Efekty boiska syntezowane fizycznie: gwizdek z kulką (strumień + kulka modulująca szczelinę), piłka jako impuls siły
// kontaktu (czas styku 6–16 ms) pobudzający rezonanse powłoki i wnęki powietrza (~1 kHz), słupek jako zestaw modów
// rury aluminiowej/stalowej z dudnieniem, siatka jako szum sznurków, bęben jako membrana z modami Bessela.
// Pogoda: deszcz (krople = rezonanse pęcherzyków Minnaerta, bębnienie po dachu), wiatr (porywy, świst masztów, flagi).
import { Bq, Dryf, Los, Praca, Rez, Rozowy, Stereo, dodajMono, nowyStereo, wykonaj, zakres } from "./dsp";

// ——— gwizdek sędziego ———
export type RodzajGwizdka = "krotki" | "przewinienie" | "dlugi" | "podwojny" | "potrojny" | "karny" | "przerywany";
/** Wzór dmuchnięć [start s, czas s, siła 0–1]. */
function wzorGwizdka(r: RodzajGwizdka, los: Los): [number, number, number][] {
  switch (r) {
    case "krotki": return [[0, los.od(0.16, 0.26), los.od(0.7, 0.85)]];
    case "przewinienie": return [[0, los.od(0.32, 0.5), los.od(0.85, 1)]];
    case "dlugi": return [[0, los.od(0.85, 1.25), los.od(0.8, 0.95)]];
    case "karny": return [[0, los.od(0.6, 0.8), 1]];
    case "podwojny": { const a = los.od(0.4, 0.55); return [[0, a, 0.85], [a + los.od(0.22, 0.32), los.od(0.9, 1.2), 0.9]]; }
    case "potrojny": { const a = los.od(0.26, 0.36), p = los.od(0.2, 0.28), b = los.od(0.26, 0.36); return [[0, a, 0.85], [a + p, b, 0.88], [a + p + b + los.od(0.22, 0.3), los.od(1.1, 1.5), 0.95]]; }
    case "przerywany": { const out: [number, number, number][] = []; let t = 0; for (let i = 0; i < 4; i++) { const d = los.od(0.09, 0.14); out.push([t, d, 0.8]); t += d + los.od(0.07, 0.11); } return out; }
  }
}
/** Gwizdek z kulką (typu „Thunderer”): ton ~2,6–3,4 kHz, kulka daje nieregularny warkot 25–50 Hz (AM+FM), oddech i „chuch” ataku. */
export function gwizdek(rodzaj: RodzajGwizdka, los: Los, sr: number, fSedziego?: number, styl?: { dl: number; sila: number; atak: number; drobne: number }): Float32Array {
  // styl sędziego (przestrzen/sedzia.ts): dłuższe dmuchnięcia u surowych, krótkie „pyk” u puszczających grę, siła, atak
  const mnD = styl ? styl.dl * (rodzaj === "krotki" ? styl.drobne : 1) : 1, mnS = styl?.sila ?? 1;
  const surowy = wzorGwizdka(rodzaj, los), wz: [number, number, number][] = [];
  for (let i = 0; i < surowy.length; i++) {
    const [t0, d, sl] = surowy[i], przerwa = i ? t0 - surowy[i - 1][0] - surowy[i - 1][1] : 0;
    wz.push([i ? wz[i - 1][0] + wz[i - 1][1] + przerwa : 0, d * mnD, Math.min(1.15, sl * mnS)]);
  }
  const f0 = fSedziego ?? los.od(2650, 3300);
  const end = wz[wz.length - 1][0] + wz[wz.length - 1][1] + 0.15;
  const n = Math.ceil(end * sr), out = new Float32Array(n);
  const oddech = new Bq(sr, "bp", f0, 3), szum = new Bq(sr, "hp", 1500, 0.7), chuch = new Bq(sr, "bp", 1200, 0.8);
  for (const [t0, dur, sila] of wz) {
    const s0 = Math.floor(t0 * sr), sN = Math.ceil((dur + 0.08) * sr);
    const dK = new Dryf(los.pod(`k${t0}`), sr, 9), dP = new Dryf(los.pod(`p${t0}`), sr, 3);
    const at = los.od(0.012, 0.03) / (styl?.atak ?? 1), rel = los.od(0.03, 0.06);
    let faza = 0, fazaK = los.f(), glebK = los.od(0.5, 0.9);
    const kulkaHz = los.od(28, 44);
    for (let i = 0; i < sN && s0 + i < n; i++) {
      const t = i / sr;
      // ciśnienie: narastanie, lekkie falowanie płuc, zdjęcie oddechu
      let P = t < at ? Math.sin(((t / at) * Math.PI) / 2) : t < dur ? 1 - 0.06 * (t / dur) + 0.04 * dP.p() : Math.max(0, 1 - (t - dur) / rel);
      P *= sila;
      if (P <= 0 && t > dur) break;
      // kulka: nieregularny obrót (częstotliwość i głębokość dryfują) — to odróżnia prawdziwy gwizdek od pisku
      fazaK += (kulkaHz * (1 + 0.25 * dK.p())) / sr; if (fazaK >= 1) { fazaK -= 1; glebK = zakres(glebK + los.z() * 0.25, 0.35, 1); }
      const k = 0.5 + 0.5 * Math.sin(2 * Math.PI * fazaK) + 0.18 * Math.sin(4 * Math.PI * fazaK + 1.3);
      const fi = f0 * (0.86 + 0.14 * Math.min(1, P / Math.max(0.3, sila))) * (1 + 0.04 * glebK * (k - 0.5));
      faza += fi / sr; if (faza > 1) faza -= 1;
      const ton = Math.sin(2 * Math.PI * faza) + 0.13 * Math.sin(4 * Math.PI * faza + 0.4) + 0.045 * Math.sin(6 * Math.PI * faza + 1.1);
      const am = 1 - 0.5 * glebK * k;
      const w = los.z();
      const atakSzum = t < at * 2.5 ? chuch.p(w) * 0.5 * (1 - t / (at * 2.5)) : 0;
      out[s0 + i] += (ton * am * P * 0.55 + oddech.p(w) * P * 0.09 + szum.p(w) * P * 0.004 + atakSzum * sila) * (P > 0.02 ? 1 : P / 0.02);
    }
  }
  return out;
}

// ——— piłka ———
export type RodzajKopniecia = "podanie" | "strzal" | "wybicie" | "glowka" | "przyjecie" | "rzut";
/** Uderzenie piłki: impuls siły kontaktu → pochodna (promieniowanie) + mody powłoki i wnęki. */
export function kopniecie(sila: number, rodzaj: RodzajKopniecia, los: Los, sr: number, cisnienie = 1): Float32Array {
  const tau = { strzal: 0.0068, wybicie: 0.0075, podanie: 0.0092, glowka: 0.014, przyjecie: 0.016, rzut: 0.02 }[rodzaj] * los.od(0.9, 1.12);
  const S = zakres(sila, 0.05, 1.2);
  const n = Math.ceil(0.22 * sr), out = new Float32Array(n);
  const wneka = new Rez(sr, los.od(980, 1080) * (0.97 + 0.03 * cisnienie), los.od(0.04, 0.07), 1);
  const powl1 = new Rez(sr, los.od(300, 380), 0.025, 1), powl2 = new Rez(sr, los.od(560, 700), 0.02, 1), but = new Rez(sr, los.od(110, 150), 0.02, 1);
  const skora = new Bq(sr, "bp", los.od(2200, 3200), 0.8), jasn = new Bq(sr, "lp", 2500 + 6000 * S * (0.008 / tau), 0.7), hp = new Bq(sr, "hp", 120, 0.7);
  const miekki = rodzaj === "glowka" || rodzaj === "przyjecie" || rodzaj === "rzut";
  const nT = Math.ceil(tau * sr); let prev = 0;
  for (let i = 0; i < n; i++) {
    const F = i < nT ? Math.sin((Math.PI * i) / nT) * S : 0;
    const dF = (F - prev) * (nT / Math.PI); prev = F; // pochodna siły ~ ciśnienie promieniowane (szerokopasmowe)
    const w = los.z();
    const klik = i < nT * 1.2 ? skora.p(w) * S * 0.5 * (1 - i / (nT * 1.2)) : skora.p(0);
    const y = dF * 0.2 + wneka.p(dF) * (miekki ? 1.2 : 3.2) + powl1.p(dF) * 1.6 + powl2.p(dF) * 1.3 + but.p(F) * (miekki ? 0.2 : 0.35) + klik * (miekki ? 0.6 : 1.6);
    out[i] = hp.p(jasn.p(y)) * 0.5;
  }
  return out;
}

export type Powierzchnia = "murawa" | "sztuczna" | "slupek" | "poprzeczka" | "siatka" | "banda" | "rekawice" | "cialo";
/** Odbicie/kontakt piłki z powierzchnią. */
export function odbicie(pow: Powierzchnia, sila: number, los: Los, sr: number, stal = false): Float32Array {
  const S = zakres(sila, 0.05, 1.2);
  if (pow === "slupek" || pow === "poprzeczka") {
    // rura bramki: mody (stosunki belki swobodnej) z bliźniaczymi parami (przekrój eliptyczny → dudnienie), stal dźwięczy dłużej
    const f1 = (stal ? los.od(300, 380) : los.od(410, 520)) * (pow === "poprzeczka" ? 1.12 : 1);
    const st = [1, 2.71, 5.2, 8.55, 12.7], t60 = (stal ? [2.4, 1.5, 0.95, 0.55, 0.3] : [1.5, 0.95, 0.6, 0.38, 0.22]);
    const amp = [1, 0.75, 0.55, 0.35, 0.2];
    const mody: Rez[] = [];
    st.forEach((r, i) => { const f = f1 * r * (1 + los.z() * 0.01); mody.push(new Rez(sr, f, t60[i] * los.od(0.8, 1.2), amp[i])); mody.push(new Rez(sr, f * (1 + los.od(0.004, 0.012)), t60[i] * los.od(0.7, 1.1), amp[i] * los.od(0.4, 0.8))); });
    const n = Math.ceil((t60[0] + 0.1) * sr), out = new Float32Array(n);
    const pilka = kopniecie(S * 0.8, "strzal", los.pod("p"), sr);
    let pF = 0; const nT = Math.ceil(0.0055 * sr), klang = new Bq(sr, "bp", los.od(4500, 7000), 1.5);
    for (let i = 0; i < n; i++) {
      const F = i < nT ? Math.sin((Math.PI * i) / nT) * S : 0, dF = (F - pF) * (nT / Math.PI); pF = F;
      let y = 0; for (const m of mody) y += m.p(dF);
      out[i] = y * 2.2 + (i < pilka.length ? pilka[i] * 0.6 : 0) + (i < nT * 3 ? klang.p(los.z()) * S * 0.12 * (1 - i / (nT * 3)) : 0);
    }
    return out;
  }
  if (pow === "siatka") {
    // piłka w siatce: szelest i „chlast” sznurków (rozciąganie), drobne trzaski węzłów, miękki łup piłki, cichy brzęk haczyków
    const dur = los.od(0.55, 0.85), n = Math.ceil(dur * sr), out = new Float32Array(n);
    const bp = new Bq(sr, "bp", 2400, 0.8), bp2 = new Bq(sr, "bp", 900, 1.1), hp = new Bq(sr, "hp", 3000, 0.7);
    const lup = kopniecie(S * 0.5, "przyjecie", los.pod("l"), sr);
    let nast = 0; const ziarna: [number, number, number][] = [];
    while (nast < dur * 0.7) { nast += los.wykl(0.006 + nast * 0.03); ziarna.push([Math.floor(nast * sr), los.od(0.2, 1), los.od(1500, 6000)]); }
    const zr = ziarna.map(([, , f]) => new Rez(sr, f, 0.006, 1));
    const haczyk = new Rez(sr, los.od(3200, 4200), 0.12, 1), haczyk2 = new Rez(sr, los.od(5200, 6400), 0.08, 1);
    for (let i = 0; i < n; i++) {
      const t = i / sr, w = los.z();
      const env = (t < 0.025 ? t / 0.025 : Math.exp(-(t - 0.025) * 7)) * S;
      bp.ustaw("bp", 2600 - 1400 * Math.min(1, t / 0.4), 0.8);
      let y = bp.p(w) * env * 0.7 + bp2.p(w) * env * 0.35 + hp.p(w) * env * 0.1;
      for (let k = 0; k < ziarna.length; k++) { const d = i - ziarna[k][0]; if (d >= 0 && d < 400) y += zr[k].p(d === 0 ? ziarna[k][1] * S * Math.exp(-t * 4) : 0) * 0.8; }
      const hIn = i === Math.floor(0.04 * sr) ? S * 0.25 : 0;
      y += (haczyk.p(hIn) + haczyk2.p(hIn)) * 0.4;
      out[i] = y + (i < lup.length ? lup[i] * 0.8 : 0);
    }
    return out;
  }
  if (pow === "banda") {
    const n = Math.ceil(0.3 * sr), out = new Float32Array(n), m1 = new Rez(sr, los.od(140, 210), 0.12, 1), m2 = new Rez(sr, los.od(380, 520), 0.07, 1), m3 = new Rez(sr, los.od(900, 1300), 0.04, 1);
    const p = kopniecie(S * 0.7, "przyjecie", los.pod("p"), sr), nT = Math.ceil(0.009 * sr);
    for (let i = 0; i < n; i++) { const F = i < nT ? Math.sin((Math.PI * i) / nT) * S : 0; out[i] = (m1.p(F) + m2.p(F) * 0.6 + m3.p(F) * 0.4) * 1.2 + (i < p.length ? p[i] * 0.6 : 0); }
    return out;
  }
  if (pow === "rekawice" || pow === "cialo") {
    const n = Math.ceil(0.18 * sr), out = new Float32Array(n);
    const lap = new Bq(sr, "bp", pow === "rekawice" ? 1400 : 700, 0.9), cial = new Rez(sr, pow === "rekawice" ? 230 : 150, 0.035, 1);
    const p = kopniecie(S * 0.6, "przyjecie", los.pod("p"), sr), nT = Math.ceil((pow === "rekawice" ? 0.008 : 0.018) * sr);
    for (let i = 0; i < n; i++) { const F = i < nT ? Math.sin((Math.PI * i) / nT) * S : 0; out[i] = lap.p(los.z()) * S * Math.exp(-i / (0.012 * sr)) * 0.6 + cial.p(F) * 1.2 + (i < p.length ? p[i] * 0.7 : 0); }
    return out;
  }
  // murawa (naturalna / sztuczna): głuchy łup, szelest trawy, na sztucznej grysik gumowy
  const sztuczna = pow === "sztuczna";
  const p = kopniecie(S * 0.55, "przyjecie", los.pod("m"), sr, 0.97);
  const n = Math.ceil(0.2 * sr), out = new Float32Array(n), trawa = new Bq(sr, "bp", sztuczna ? 2000 : 2600, 0.7), dol = new Rez(sr, los.od(70, 100), 0.04, 1);
  const nT = Math.ceil(0.013 * sr);
  const granulki: number[] = []; if (sztuczna) { let t = 0; while (t < 0.07) { t += los.wykl(0.003); granulki.push(Math.floor(t * sr)); } }
  const gr = new Rez(sr, los.od(3000, 5000), 0.003, 1); let gi = 0;
  for (let i = 0; i < n; i++) {
    const F = i < nT ? Math.sin((Math.PI * i) / nT) * S : 0;
    let y = p[i] * 0.6 + dol.p(F) * 1.3 + trawa.p(los.z()) * S * 0.1 * Math.exp(-i / (0.03 * sr));
    if (sztuczna) { let imp = 0; while (gi < granulki.length && granulki[gi] === i) { imp += los.od(0.1, 0.4) * S; gi++; } y += gr.p(imp) * 0.5; }
    out[i] = y;
  }
  return out;
}

// ——— bęben dopingu ———
/** Duży bęben (membrana: mody Bessela 1 : 1,59 : 2,14 : 2,30 : 2,65 …), filcowa pałka, opadająca wysokość przy uderzeniu. */
export function beben(f: number, sila: number, los: Los, sr: number): Float32Array {
  const S = zakres(sila, 0.1, 1.2), n = Math.ceil(0.9 * sr), out = new Float32Array(n);
  const st = [1.59, 2.14, 2.3, 2.65, 2.92, 3.16, 3.5], t6 = [0.32, 0.24, 0.2, 0.15, 0.12, 0.1, 0.08], am = [0.55, 0.45, 0.3, 0.28, 0.2, 0.16, 0.12];
  const mody = st.map((r, i) => new Rez(sr, f * r * (1 + los.z() * 0.01), t6[i] * los.od(0.8, 1.2), am[i]));
  const pal = new Bq(sr, "lp", 2500, 0.7), nT = Math.ceil(los.od(0.004, 0.006) * sr);
  const t60_1 = los.od(0.45, 0.7); let faza = 0, pF = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, F = i < nT ? Math.sin((Math.PI * i) / nT) * S : 0;
    faza += (f * (1 + 0.35 * S * Math.exp(-t / 0.035))) / sr;
    const pod = Math.sin(2 * Math.PI * faza) * Math.exp((-t * 6.9) / t60_1) * Math.min(1, t / 0.002) * S;
    const dF = (F - pF) * (nT / Math.PI); pF = F;
    let y = pod * 1.1; for (const m of mody) y += m.p(dF) * 1.4;
    out[i] = y + pal.p(los.z()) * S * 0.12 * Math.exp(-t / 0.008);
  }
  return out;
}
/** Klaśnięcie jednej pary dłoni (różna konfiguracja dłoni = inny rezonans 0,8–2,5 kHz). */
export function klask(los: Los, sr: number, g = 1): Float32Array {
  const n = Math.ceil(los.od(0.02, 0.05) * sr), out = new Float32Array(n);
  const f = los.od(800, 2600), bp = new Bq(sr, "bp", f, los.od(1.2, 3)), hp = new Bq(sr, "hp", 600, 0.7), tau = los.od(0.004, 0.012) * sr;
  for (let i = 0; i < n; i++) { const w = los.z(); out[i] = (bp.p(w) * 1.6 + hp.p(w) * 0.25) * Math.exp(-i / tau) * g * Math.min(1, i / 8); }
  return out;
}

/** SW4: wystrzał petardy albo rakiety — trzask, niski „dół” i ogon odbić od trybun. MODEL. */
export function huk(sila: number, los: Los, sr: number): Float32Array {
  const S = zakres(sila, 0.1, 1.2), n = Math.ceil(1.6 * sr), out = new Float32Array(n), lp = new Bq(sr, "lp", 420, 0.7), hp = new Bq(sr, "hp", 900, 0.7), f = los.od(48, 66); let faza = 0;
  const odb = [0.07, 0.13, 0.21, 0.34].map((t) => t * los.od(0.85, 1.2));
  for (let i = 0; i < n; i++) { const t = i / sr, w = los.z(); faza += (f * (1 + 1.6 * Math.exp(-t / 0.03))) / sr; let ob = Math.exp(-t / 0.05); for (const [j, o] of odb.entries()) if (t > o) ob += (0.34 / (j + 1)) * Math.exp(-(t - o) / 0.12); out[i] = S * Math.min(1, t / 0.0008) * (hp.p(w) * Math.exp(-t / 0.012) * 0.8 + lp.p(w) * ob * 1.5 + Math.sin(2 * Math.PI * faza) * Math.exp(-t / 0.11) * 0.7); }
  return out;
}
/** SW4: syk palącej się racy albo świecy tuż po upadku. */
export function syk(sek: number, sila: number, los: Los, sr: number): Float32Array {
  const n = Math.ceil(zakres(sek, 0.4, 5) * sr), out = new Float32Array(n), bp = new Bq(sr, "bp", los.od(3200, 4600), 0.8); let fal = 1;
  for (let i = 0; i < n; i++) { const u = i / n; if (i % 400 === 0) fal = 0.75 + 0.25 * los.f(); out[i] = bp.p(los.z()) * 0.5 * sila * fal * Math.min(1, u * 12) * Math.min(1, (1 - u) * 3); }
  return out;
}

// ——— pogoda i otoczenie (pętle stereo) ———
export const deszcz = (intensywnosc: number, dach: number, sek: number, los: Los, sr: number) => wykonaj(deszczP(intensywnosc, dach, sek, los, sr));
export function* deszczP(intensywnosc: number, dach: number, sek: number, los: Los, sr: number): Praca<Stereo> {
  const I = zakres(intensywnosc, 0.05, 1.5), s = nowyStereo(sek, sr), n = s.l.length;
  for (const [kan, ziarno] of [[s.l, "L"], [s.r, "R"]] as const) {
    const lr = los.pod(ziarno), pk = new Rozowy(lr), hp = new Bq(sr, "hp", 500, 0.6), lp = new Bq(sr, "lp", 8500, 0.6), por = new Dryf(lr.pod("d"), sr, 0.3), bul = new Bq(sr, "lp", 250, 0.7);
    for (let i = 0; i < n; i++) { if ((i & 8191) === 0) yield; const w = pk.p(); kan[i] = lp.p(hp.p(w)) * 0.5 * I * (0.85 + 0.15 * por.p()) + bul.p(w) * 0.25 * I * I; }
  }
  // krople: rezonans pęcherzyka (Minnaert) z ćwierknięciem w górę; na dachu blaszanym niższe, dzwoniące „bębnienie”
  const naS = 250 + 2600 * I, ile = Math.floor(naS * sek);
  for (let k = 0; k < ile; k++) {
    if ((k & 127) === 0) yield;
    const t0 = los.f() * sek, dachowa = los.f() < dach * 0.6, f = dachowa ? los.od(700, 2200) : los.od(1800, 7500), d = dachowa ? los.od(0.02, 0.06) : los.od(0.004, 0.018);
    const m = Math.ceil(d * 1.6 * sr), buf = new Float32Array(m), a = Math.exp(los.g() * 0.7) * 0.03 * (dachowa ? 1.4 : 1);
    let faza = 0; for (let i = 0; i < m; i++) { const t = i / sr; faza += (f * (1 + (dachowa ? 0 : 0.4 * t / d))) / sr; buf[i] = Math.sin(2 * Math.PI * faza) * Math.exp((-t * 6.9) / d) * a; }
    dodajMono(s, buf, Math.floor(t0 * sr), los.z() * 0.9);
  }
  return s;
}
export const wiatr = (sila: number, sek: number, los: Los, sr: number, flagi = 0.5) => wykonaj(wiatrP(sila, sek, los, sr, flagi));
export function* wiatrP(sila: number, sek: number, los: Los, sr: number, flagi = 0.5): Praca<Stereo> {
  const W = zakres(sila, 0.05, 1.5), s = nowyStereo(sek, sr), n = s.l.length;
  const por1 = new Dryf(los.pod("p1"), sr, 0.12), por2 = new Dryf(los.pod("p2"), sr, 0.45);
  const g = new Float32Array(n); for (let i = 0; i < n; i++) { const v = 0.55 + 0.35 * por1.p() + 0.15 * por2.p(); g[i] = Math.max(0, v) * W; }
  for (const [kan, z] of [[s.l, "L"], [s.r, "R"]] as const) {
    const lr = los.pod(z), pk = new Rozowy(lr), lp = new Bq(sr, "lp", 420, 0.6), sw1 = new Bq(sr, "bp", 600, 18), sw2 = new Bq(sr, "bp", 1100, 25), fl = new Bq(sr, "bp", 900, 0.7);
    const f1 = lr.od(450, 750), f2 = lr.od(950, 1500); let flF = lr.f(); const flHz = lr.od(7, 13);
    for (let i = 0; i < n; i++) {
      if ((i & 8191) === 0) yield;
      const w = pk.p(), gi = g[i];
      if ((i & 63) === 0) { lp.ustaw("lp", 200 + 500 * gi, 0.6); sw1.ustaw("bp", f1 * (0.7 + 0.6 * gi), 18); sw2.ustaw("bp", f2 * (0.75 + 0.5 * gi), 25); }
      let y = lp.p(w) * gi * gi * 1.6 + (sw1.p(w) + sw2.p(w) * 0.7) * Math.pow(gi, 3) * 1.2;
      // flagi na płocie i masztach: łopot w porywach
      flF += flHz * (0.8 + 0.4 * gi) / sr; if (flF > 1) flF -= 1;
      const lopot = Math.max(0, gi - 0.55) * flagi;
      if (lopot > 0) y += fl.p(lr.z()) * lopot * Math.pow(Math.max(0, Math.sin(2 * Math.PI * flF)), 6) * 1.4;
      kan[i] = y * 0.6;
    }
  }
  return s;
}
/** Otoczenie małego boiska: ptaki (dzień, ciepła pora), daleki ruch uliczny, czasem pies zza płotu. */
export const otoczenie = (o: { ptaki: number; ruch: number; pies: number }, sek: number, los: Los, sr: number) => wykonaj(otoczenieP(o, sek, los, sr));
export function* otoczenieP(o: { ptaki: number; ruch: number; pies: number }, sek: number, los: Los, sr: number): Praca<Stereo> {
  const s = nowyStereo(sek, sr), n = s.l.length;
  if (o.ruch > 0) for (const [kan, z] of [[s.l, "L"], [s.r, "R"]] as const) {
    const lr = los.pod(z), pk = new Rozowy(lr), lp = new Bq(sr, "lp", 180, 0.6), lp2 = new Bq(sr, "bp", 700, 0.6), d = new Dryf(lr, sr, 0.07);
    for (let i = 0; i < n; i++) { if ((i & 8191) === 0) yield; const w = pk.p(), dd = 0.6 + 0.4 * d.p(); kan[i] += (lp.p(w) * 0.2 + lp2.p(w) * 0.02 * dd) * o.ruch * dd; }
  }
  if (o.ptaki > 0) {
    let t = los.od(0, 2);
    while (t < sek - 1) {
      const pan = los.z() * 0.9, f = los.od(2800, 5200), nut = los.int(2, 7), odl = los.od(0.3, 1);
      let tt = t;
      for (let k = 0; k < nut; k++) {
        const d = los.od(0.04, 0.14), m = Math.ceil(d * sr), buf = new Float32Array(m), sw = los.od(-0.35, 0.45), fm = los.od(0, 40);
        let faza = 0; for (let i = 0; i < m; i++) { const u = i / m; faza += (f * (1 + sw * u) + fm * 30 * Math.sin(2 * Math.PI * fm * u * d)) / sr; buf[i] = Math.sin(2 * Math.PI * faza) * Math.sin(Math.PI * u) * 0.02 * o.ptaki * odl; }
        dodajMono(s, buf, Math.floor(tt * sr), pan); tt += d + los.od(0.03, 0.12);
      }
      t = tt + los.wykl(2.5 / Math.max(0.2, o.ptaki));
    }
  }
  return s;
}
