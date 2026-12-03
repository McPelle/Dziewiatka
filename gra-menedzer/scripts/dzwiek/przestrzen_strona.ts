// Strona testowa dźwięku przestrzennego (pakowana esbuildem przez tester.przestrzen.ts, uruchamiana w Chromium przez
// Playwright). Buduje TEN SAM graf co gra (GrafPrzestrzenny + łańcuch silnika bazowego: szyny, cisza trybun,
// przytłumienie, kompresor, pogłos z ConvolverNode) na OfflineAudioContext i renderuje scenę do bufora — potem liczy
// poziomy RMS, szczyt, przestery, balans L/P i skrót (determinizm).
import { Los, wykonaj } from "../../src/ui/dzwiek/dsp";
import { wygeneruj, type ParametryZdarzenia, type TypZdarzenia } from "../../src/ui/dzwiek/generator";
import { POZIOMY } from "../../src/ui/dzwiek/mikser";
import { odpowiedzImpulsowa } from "../../src/ui/dzwiek/poglos";
import { profilStadionu, type KodPogody } from "../../src/ui/dzwiek/profil";
import { gwar, skalaTlumu } from "../../src/ui/dzwiek/tlum";
import { deszcz, wiatr } from "../../src/ui/dzwiek/efekty";
import { jedenOdglos } from "../../src/ui/dzwiek/zlecenia";
import { akustykaMeczu, profilPogody } from "../../src/ui/dzwiek/przestrzen/akustyka";
import { kameraTV, refObszaru, pozycjaBramki, pozycjaSedziego, ukladStadionu } from "../../src/ui/dzwiek/przestrzen/geometria";
import { GrafPrzestrzenny, type TrybPrzestrzeni } from "../../src/ui/dzwiek/przestrzen/graf";
import { warstwyTlumu, reakcjaNaAkcje, type RodzajAkcji } from "../../src/ui/dzwiek/przestrzen/reakcje";
import { dopingRytmP, planDopingu } from "../../src/ui/dzwiek/przestrzen/dopingRytm";
import { stylGwizdka } from "../../src/ui/dzwiek/przestrzen/sedzia";
import type { RodzajOtoczenia, Wektor } from "../../src/ui/dzwiek/przestrzen/typy";

const SR = 22050;
type Gdzie = "pilka" | "sedzia" | "bramka" | "dom" | "gosci" | "mlyn" | "lawka" | Wektor;
export interface OpisSceny {
  nazwa: string; klucz: string; pojemnosc: number; poziom: number; widzow: number; gosci?: number; zadaszenie?: "brak" | "czesciowe" | "pelne";
  pogoda?: { kod: KodPogody; wiatrKmh: number; porywyKmh: number; opadMm: number; temp: number; mgla: number };
  tryb: TrybPrzestrzeni; maxZrodel?: number; sek: number; emocja?: number; bezGwaru?: boolean;
  pilka?: Wektor; kamera?: { poz: Wektor; cel: Wektor };
  zdarzenia?: { t: number; typ: TypZdarzenia; par?: ParametryZdarzenia; gdzie: Gdzie }[];
  akcje?: { t: number; rodzaj: RodzajAkcji; nasi: boolean }[];
  doping?: boolean; otoczenie?: { t: number; rodzaj: RodzajOtoczenia; poz: Wektor; do?: Wektor; sek: number }[];
  przycisz?: [number, number]; wzmocnienie?: number; bezPoglosu?: boolean; okna?: [number, number][];
}

let hS = 2166136261;
function bufor(ctx: BaseAudioContext, l: Float32Array, r: Float32Array, sr: number) {
  for (let i = 0; i < l.length; i += 7) { hS = Math.imul(hS ^ (Math.round(l[i] * 1e6) | 0), 16777619); hS = Math.imul(hS ^ (Math.round(r[i] * 1e6) | 0), 16777619); } const b = ctx.createBuffer(2, l.length, sr); b.copyToChannel(l as Float32Array<ArrayBuffer>, 0); b.copyToChannel(r as Float32Array<ArrayBuffer>, 1); return b; }

async function scena(o: OpisSceny) {
  const t0 = performance.now(); hS = 2166136261;
  const ctx = new OfflineAudioContext(2, Math.ceil(o.sek * SR), SR);
  const pogoda = o.pogoda ?? { kod: "slonce" as KodPogody, wiatrKmh: 8, porywyKmh: 15, opadMm: 0, temp: 15, mgla: 0 };
  const p = profilStadionu({ klucz: o.klucz, pojemnosc: o.pojemnosc, poziom: o.poziom, zadaszenie: o.zadaszenie });
  const u = ukladStadionu({ klucz: o.klucz, pojemnosc: o.pojemnosc, poziom: o.poziom, gosci: o.gosci });
  const tl = warstwyTlumu(o.widzow, u), ak = akustykaMeczu(p, o.widzow, pogoda), sk = skalaTlumu(o.widzow);
  // łańcuch silnika bazowego (jak dzwiekMeczu.start)
  const g = () => ctx.createGain();
  const trybuny = g(), boisko = g(), ciszaT = g(), wyj = g(), wysylka = g();
  const przytl = ctx.createBiquadFilter(); przytl.type = "lowpass"; przytl.frequency.value = pogoda.kod === "snieg" ? 6000 : pogoda.kod === "mgla" ? 9000 : 18000;
  const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 45;
  const komp = ctx.createDynamicsCompressor(); komp.threshold.value = -14; komp.ratio.value = 3; komp.attack.value = 0.01; komp.release.value = 0.25;
  trybuny.connect(ciszaT); ciszaT.connect(przytl); boisko.connect(przytl); przytl.connect(hp); hp.connect(komp); komp.connect(wyj);
  trybuny.gain.value = 0.8 * 1.25 * (o.wzmocnienie ?? 1); boisko.gain.value = o.wzmocnienie ?? 1; wyj.gain.value = 0.8;
  const zap = o.widzow / p.pojemnosc, ir = odpowiedzImpulsowa(profilPogody(p, ak, zap), zap, SR);
  const conv = ctx.createConvolver(); conv.normalize = false; conv.buffer = bufor(ctx, ir.l, ir.r, SR);
  wysylka.gain.value = o.bezPoglosu ? 0 : POZIOMY.poglos * ak.mokro; wysylka.connect(conv);
  const lpP = ctx.createBiquadFilter(); lpP.type = "lowpass"; lpP.frequency.value = ak.lpPoglosu; conv.connect(lpP); lpP.connect(przytl);
  const graf = new GrafPrzestrzenny(ctx, { trybuny, boisko, wyjscie: ctx.destination }, { tryb: o.tryb, maxZrodel: o.maxZrodel ?? 24, powietrze: true, wspPowietrza: ak.powietrze });
  wyj.connect(graf.wejscie);
  const pilka: Wektor = o.pilka ?? [10, 0.2, 0];
  graf.ustawSluchacza(o.kamera ?? kameraTV(u, pilka), false);
  const obszar = (k: "dom" | "gosci" | "mlyn", w: "trybuny" | "doping") => k === "mlyn" ? graf.kotwica("mlyn", u.mlyn, w, refObszaru(u, u.mlyn)) : k === "gosci" && u.gosci ? graf.kotwica("gosci", u.gosci, w, refObszaru(u, u.gosci))
    : graf.powierzchnia(u.sektory.filter((s) => s.udzial > 0.04).map((s) => ({ id: `sektor:${s.id}`, poz: s.poz, w: s.udzial, ref: refObszaru(u, s.poz) })), w, false);
  // gwar (pętla rozłożona na sektory)
  if (!o.bezGwaru && o.widzow > 0) {
    const gw = gwar(p, o.widzow, o.emocja ?? 0.3, 6, new Los(`${p.klucz}|gwar`), SR);
    const src = ctx.createBufferSource(), gg = g(); src.buffer = bufor(ctx, gw.l, gw.r, SR); src.loop = true;
    gg.gain.value = POZIOMY.gwar * sk.glosnosc;
    const sekt = u.sektory.map((s, i) => ({ id: `sektor:${s.id}`, poz: s.poz, w: tl.sektory[i].g + 1e-3, ref: refObszaru(u, s.poz) }));
    src.connect(gg); gg.connect(graf.powierzchnia(sekt, "trybuny", true)); const sw = g(); sw.gain.value = 0.35; gg.connect(sw); sw.connect(wysylka); src.start(0);
  }
  if (pogoda.kod === "deszcz" || pogoda.kod === "sztorm") { const d = deszcz(pogoda.kod === "sztorm" ? 1.2 : 0.6, p.dach, 6, new Los(`${p.klucz}|d`), SR); const s = ctx.createBufferSource(); s.buffer = bufor(ctx, d.l, d.r, SR); s.loop = true; const gg = g(); gg.gain.value = POZIOMY.pogoda; s.connect(gg); gg.connect(graf.warstwy.pogoda); s.start(0); }
  if (pogoda.wiatrKmh > 25) { const d = wiatr(Math.min(1.2, pogoda.wiatrKmh / 45), 6, new Los(`${p.klucz}|w`), SR); const s = ctx.createBufferSource(); s.buffer = bufor(ctx, d.l, d.r, SR); s.loop = true; const gg = g(); gg.gain.value = POZIOMY.pogoda; s.connect(gg); gg.connect(graf.warstwy.pogoda); s.start(0); }
  // zdarzenia (+ scenariusze reakcji na akcje)
  const zd = [...(o.zdarzenia ?? [])];
  for (const a of o.akcje ?? []) for (const k of reakcjaNaAkcje(a.rodzaj, { nasi: a.nasi, widzow: o.widzow, gosci: o.gosci ?? 0 }, `${o.klucz}|${a.t}`).kroki)
    zd.push({ t: a.t + k.t, typ: k.typ, par: k.par, gdzie: k.skad === "gosci" ? "gosci" : k.skad === "sedzia" ? "sedzia" : k.skad === "boisko" ? "pilka" : "dom" });
  const styl = stylGwizdka(`${o.klucz}:sedzia`, { surowosc: 0.6, komunikacja: 0.5 });
  zd.forEach((z, i) => {
    const punkt: Wektor | null = Array.isArray(z.gdzie) ? z.gdzie : z.gdzie === "pilka" ? pilka : z.gdzie === "sedzia" ? pozycjaSedziego(pilka) : z.gdzie === "bramka" ? pozycjaBramki(pilka[0]) : z.gdzie === "lawka" ? u.laweczki.dom : null;
    const par: ParametryZdarzenia = { ...(z.par ?? {}), ...(punkt ? { x: 0, odleglosc: 3 } : {}), ...(z.typ === "gwizdek" ? { styl } : {}) };
    const w = wygeneruj(z.typ, par, p, o.widzow, i, SR);
    const src = ctx.createBufferSource(), gg = g(); src.buffer = bufor(ctx, w.s.l, w.s.r, SR);
    gg.gain.value = (w.trybuny ? POZIOMY.trybuny * sk.glosnosc : POZIOMY.boisko) * Math.min(1.5, Math.max(0.1, par.sila ?? 1));
    const cel = punkt ? graf.zrodlo(punkt, w.trybuny ? "trybuny" : "boisko").wezel : obszar(z.gdzie === "gosci" ? "gosci" : z.gdzie === "mlyn" ? "mlyn" : "dom", z.typ === "doping" ? "doping" : "trybuny");
    src.connect(gg); gg.connect(cel); const sw = g(); sw.gain.value = w.poglos * (punkt ? 0.2 : 1); gg.connect(sw); sw.connect(wysylka);
    src.start(z.t); if (par.ucin) gg.gain.setTargetAtTime(0, z.t + par.ucin, 0.22);
  });
  // rytmiczny doping młyna
  let opisDop = "";
  if (o.doping) {
    const pl = planDopingu({ klucz: o.klucz, nazwa: "Test", tempo: p.tempo, mlyn: Math.max(0.3, p.mlyn), beben: true, bebny: 2, widzow: o.widzow, gosci: o.gosci ?? 0, nastroj: "wsparcie", glosnosc: 70 });
    const d = pl.sektory[0];
    if (d) {
      const b = wykonaj(dopingRytmP(d, { f0: p.f0, bebenF: p.bebenF, meskie: p.meskie }, new Los(`${o.klucz}|dop`), SR));
      const s = ctx.createBufferSource(), gg = g(); s.buffer = bufor(ctx, b.l, b.r, SR); s.loop = true; gg.gain.value = 0.8;
      s.connect(gg); gg.connect(graf.kotwica("mlyn", u.mlyn, "doping", refObszaru(u, u.mlyn))); s.start(0.5);
      opisDop = `${d.tempo} BPM, ${d.takty} takty, ${d.fraza.length} nut, pętla ${(b.l.length / SR).toFixed(2)} s`;
    }
  }
  for (const [i, x] of (o.otoczenie ?? []).entries()) {
    const m = jedenOdglos(x.rodzaj, new Los(`${o.klucz}|ot${i}`), x.sek, SR);
    const s = ctx.createBufferSource(), gg = g(); s.buffer = bufor(ctx, m, m, SR); gg.gain.value = 0.8;
    const z = graf.zrodlo(x.poz, "otoczenie", x.rodzaj === "dzwon" ? 60 : 15); s.connect(gg); gg.connect(z.wezel); s.start(x.t);
    if (x.do) z.tor(x.poz, x.do, x.t, x.sek);
  }
  if (o.przycisz) { graf.przycisz(true, -9, o.przycisz[0]); graf.przycisz(false, -9, o.przycisz[1]); }
  const synteza = performance.now() - t0;
  const out = await ctx.startRendering();
  const L = out.getChannelData(0), R = out.getChannelData(1);
  const rmsDb = (a: Float32Array, od = 0, do_ = a.length) => { let s = 0; for (let i = od; i < do_; i++) s += a[i] * a[i]; return 10 * Math.log10(s / Math.max(1, do_ - od) + 1e-20); };
  let szczyt = 0, przester = 0, h = 2166136261;
  for (let i = 0; i < L.length; i++) {
    const a = Math.abs(L[i]), b = Math.abs(R[i]); if (a > szczyt) szczyt = a; if (b > szczyt) szczyt = b; if (a >= 0.999 || b >= 0.999) przester++;
    h = Math.imul(h ^ (Math.round(L[i] * 32767) & 0xffff), 16777619); h = Math.imul(h ^ (Math.round(R[i] * 32767) & 0xffff), 16777619);
  }
  const okna = (o.okna ?? []).map(([a, b]) => ({ od: a, do: b, L: rmsDb(L, Math.floor(a * SR), Math.floor(b * SR)), R: rmsDb(R, Math.floor(a * SR), Math.floor(b * SR)) }));
  const roznicaLR = (() => { let d = 0; for (let i = 0; i < L.length; i++) d = Math.max(d, Math.abs(L[i] - R[i])); return d; })();
  return {
    nazwa: o.nazwa, skrotSyntezy: (hS >>> 0).toString(16), rmsL: rmsDb(L), rmsR: rmsDb(R), szczyt, przester, skrot: (h >>> 0).toString(16), okna, roznicaLR,
    stat: { ...graf.stat, kotwic: graf.liczbaKotwic }, tlum: tl.opis, akustyka: `RT60 ${ak.rt60.toFixed(2)} s, mokro ${ak.mokro.toFixed(2)}, LP ${Math.round(ak.lpPoglosu)} Hz — ${ak.opis}`,
    doping: opisDop, msSyntezy: Math.round(synteza), msRenderu: Math.round(performance.now() - t0 - synteza),
    wav: (window as any).__wav ? doBase64(L, R) : undefined,
  };
}
function doBase64(L: Float32Array, R: Float32Array) {
  const n = L.length, b = new Uint8Array(n * 4), v = new DataView(b.buffer);
  for (let i = 0; i < n; i++) { v.setInt16(i * 4, Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), true); v.setInt16(i * 4 + 2, Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), true); }
  let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}
(window as any).scena = scena;
(window as any).gotowe = true;
