// Tłum: gwar (rozmowy najbliższych, skupiska głosów, szum masy), reakcje (gol, jęk, „uuu”, gwizdy z buczeniem,
// oklaski) i doping (przyśpiewka z nazwy klubu + bęben + klaskanie). Skala zależy od liczby ludzi: na B-klasie słychać
// pojedyncze osoby (kilka rozmów, kaszel, „dawaj!”), na Ekstraklasie — ścianę dźwięku z setek tysięcy harmonicznych.
// Zamiast szumu filtrowanego (brzmi jak wodospad) — źródła głośni z formantami, bo to harmoniczne głosów robią tłum.
import { Bq, Dryf, Formant, Glosnia, Jb, Los, Praca, Rozowy, Stereo, dodajMono, nowyStereo, oddal, wykonaj, zakres } from "./dsp";
import { beben, klask } from "./efekty";
import { powiedzP } from "./mowa";
import { glosOsoby, type ProfilStadionu } from "./profil";

const V: Record<string, [number, number, number, number]> = { a: [720, 1300, 2500, 3500], e: [560, 1750, 2500, 3500], i: [300, 2300, 3000, 3700], o: [540, 950, 2500, 3400], u: [340, 790, 2350, 3400], y: [420, 1650, 2500, 3500] };
const SAM = Object.keys(V);

interface OpcjeMasy {
  sek: number; sr: number; los: Los;
  grup: number; naGrupe: number;
  /** Podstawowa wysokość męskiego głosu w chwili t [Hz]. */
  f0: (t: number) => number;
  rozrzut: number;
  /** Samogłoska w chwili t (stała dla okrzyku) albo null = paplanina (losowe sylaby). */
  samogloska: ((t: number) => string) | null;
  obw: (t: number) => number;
  wysilek: number; meskie: number;
  /** Szerokość bazy stereo 0–1. */
  szer?: number;
  /** Rozrzut startu grup [s] (nie wszyscy krzyczą w tej samej milisekundzie). */
  spoznienie?: number;
}
/** „Masa” — grupy źródeł głośni przez wspólne trakty formantowe. Każda grupa to kilka/kilkanaście osób w jednym miejscu. */
export const masa = (o: OpcjeMasy) => wykonaj(masaP(o));
export function* masaP(o0: OpcjeMasy): Praca<Stereo> {
  // liczone w połowie częstotliwości próbkowania (głosy tłumu i tak kończą się ok. 4–5 kHz), potem interpolacja ×2
  const pol = o0.sr >= 20000, o = pol ? { ...o0, sr: o0.sr / 2 } : o0;
  const s = nowyStereo(o.sek, o.sr), n = s.l.length, W = o.wysilek;
  for (let g = 0; g < o.grup; g++) {
    const lg = o.los.pod(`g${g}`), kobiety = lg.f() > o.meskie, mnK = kobiety ? lg.od(1.6, 1.85) : 1, skF = kobiety ? 1.15 : lg.od(0.95, 1.05);
    const zr: { gl: Glosnia; mn: number }[] = [];
    for (let k = 0; k < o.naGrupe; k++) { const gl = new Glosnia(o.sr, lg.pod(k)); gl.oq = 0.6 - 0.22 * W; gl.zam = 0.34 - 0.2 * W; gl.jitter = 0.02; gl.shimmer = 0.1; gl.przydech = 0; zr.push({ gl, mn: mnK * Math.pow(2, (lg.g() * o.rozrzut) / 1200) }); }
    const tr = [new Formant(o.sr), new Formant(o.sr), new Formant(o.sr), new Formant(o.sr)], bw = [90 + 40 * W, 110, 160, 240];
    const sm = [new Jb(o.sr, 12), new Jb(o.sr, 12), new Jb(o.sr, 12), new Jb(o.sr, 12)], smA = new Jb(o.sr, 25);
    const tilt = new Bq(o.sr, "highshelf", 2200, 0.7, -8 + 9 * W), hp = new Bq(o.sr, "hp", 90, 0.7);
    const dryf = new Dryf(lg.pod("d"), o.sr, 0.6), off = lg.od(0, o.spoznienie ?? 0), pan = lg.z() * (o.szer ?? 0.8);
    const buf = new Float32Array(n);
    let sylT = 0, sylD = lg.od(0.12, 0.28), sylS = lg.wybierz(SAM), sylA = 1, pauza = false;
    for (let i = 0; i < n; i++) {
      if ((i & 4095) === 0) yield;
      const t = i / o.sr, tt = t - off;
      if (tt < 0) continue;
      let vow: string;
      if (o.samogloska) vow = o.samogloska(tt);
      else {
        if (tt - sylT > sylD) { sylT = tt; pauza = lg.f() < 0.22; sylD = pauza ? lg.od(0.15, 0.6) : lg.od(0.1, 0.26); sylS = lg.wybierz(SAM); sylA = lg.od(0.4, 1); }
        vow = sylS;
      }
      const A = smA.p(o.samogloska ? 1 : pauza ? 0 : sylA * Math.sin(Math.PI * Math.min(1, (tt - sylT) / sylD)) ** 0.5);
      if ((i & 63) === 0) { const F = V[vow] ?? V.a; for (let r = 0; r < 4; r++) tr[r].ustaw(sm[r].p(F[r] * skF * (r === 0 ? 1 + 0.2 * W : 1)), bw[r]); }
      else { const F = V[vow] ?? V.a; for (let r = 0; r < 4; r++) sm[r].p(F[r] * skF); }
      const f0 = o.f0(tt) * (1 + 0.012 * dryf.p());
      let x = 0; for (const z of zr) { z.gl.f0 = f0 * z.mn; x += z.gl.p(); }
      x = (x / Math.sqrt(zr.length) + lg.z() * 0.12) * A;
      for (const f of tr) x = f.p(x);
      buf[i] = tilt.p(hp.p(x)) * o.obw(tt) * 0.35;
    }
    dodajMono(s, buf, 0, pan, 1 / Math.sqrt(o.grup));
  }
  return pol ? yield* podwoj(s, o0.sr) : s;
}
/** Interpolacja ×2 (liniowa + łagodny dolnoprzepustowy przeciw obrazom). */
function* podwoj(s: Stereo, sr: number): Praca<Stereo> {
  const out = nowyStereo((s.l.length * 2) / sr, sr);
  for (const [a, b] of [[s.l, out.l], [s.r, out.r]] as const) {
    const lp = new Bq(sr, "lp", sr * 0.22, 0.6);
    for (let i = 0; i < a.length; i++) { if ((i & 16383) === 0) yield; const x0 = a[i], x1 = i + 1 < a.length ? a[i + 1] : x0; if (2 * i < b.length) b[2 * i] = lp.p(x0); if (2 * i + 1 < b.length) b[2 * i + 1] = lp.p((x0 + x1) * 0.5); }
  }
  return out;
}

/** Szum masy (setki/tysiące osób): widmo mowy krzyczanej, falowanie, dekorelacja L/P. */
function* szumMasyP(sek: number, sr: number, los: Los, jasnosc: number, obw: (t: number) => number, falowanie = 0.3): Praca<Stereo> {
  const s = nowyStereo(sek, sr), n = s.l.length;
  const fal = new Dryf(los.pod("f"), sr, 0.35), fal2 = new Dryf(los.pod("f2"), sr, 3.5);
  for (const [kan, z] of [[s.l, "L"], [s.r, "R"]] as const) {
    const lr = los.pod(z), pk = new Rozowy(lr), hp = new Bq(sr, "hp", 140, 0.7), pk1 = new Bq(sr, "peak", 480, 0.8, 6), pk2 = new Bq(sr, "peak", 1500 + 900 * jasnosc, 0.9, -3 + 9 * jasnosc), lp = new Bq(sr, "lp", 2600 + 3500 * jasnosc, 0.6);
    for (let i = 0; i < n; i++) { if ((i & 8191) === 0) yield; const a = 1 + falowanie * 0.5 * fal.p() + 0.08 * fal2.p(); kan[i] = lp.p(pk2.p(pk1.p(hp.p(pk.p())))) * a * obw(i / sr) * 0.9; }
  }
  return s;
}

/** Losowe „słowa” rozmów na trybunie (nie do zrozumienia — dają rytm i barwę polskiej mowy). */
const GADKA = ["no i co", "dawaj", "graj to", "ej", "sędzia", "patrz", "no jasne", "tam", "czemu", "ale", "dobra", "co on robi", "noo", "piłka", "w środek", "jak zwykle", "no nie", "spokojnie", "zobacz", "ten nowy", "z wolnego", "przecież", "no to co", "jeszcze", "do przodu", "mówiłem", "gramy", "kryj", "szybciej", "no weź"];
const OKRZYKI_KIBICA = ["dawaj", "graj", "strzelaj", "do przodu", "sędzia", "no weź", "jazda", "naprzód", "ruszcie się", "walczyć", "kryj go", "faul", "spalony", "na bramkę", "brawo", "dobrze"];

/** Pojedyncza osoba mówi/krzyczy (blisko lub daleko na trybunie). */
function* osoba(tekst: string, klucz: string, wysilek: number, odl: number, sr: number, los: Los, kobieta = false): Praca<Float32Array> {
  const g = glosOsoby(klucz, "kibic", kobieta);
  return oddal(yield* powiedzP(tekst, { glos: g, sr, los, wysilek, tempo: los.od(0.9, 1.2), przeciagnij: wysilek > 0.6 ? los.od(0, 0.3) : 0 }), sr, odl);
}

/** Ilu słychać: liczba rozmówców, skupisk głosów i udział szumu masy przy danej frekwencji. */
export function skalaTlumu(widzow: number) {
  const w = Math.max(0, widzow), lg = Math.log10(w + 1);
  return {
    rozmowcy: w < 1 ? 0 : Math.min(9, Math.max(1, Math.round(w < 30 ? w * 0.25 : 3 + lg * 1.3))),
    grupy: w < 40 ? 0 : Math.min(10, Math.round(2 + (lg - 1.6) * 2.6)),
    naGrupe: w < 300 ? 3 : w < 3000 ? 4 : 5,
    masa: zakres((lg - 2.3) / 2.2, 0, 1), // od ~200 osób, pełna ściana od ~30 tys.
    glosnosc: zakres(0.18 + lg * 0.19, 0.15, 1),
  };
}

/** Pętla gwaru trybun (sek ≈ 8–14 s, potem zapętlana). Emocja 0 = spokój, 1 = wrzenie. */
export const gwar = (p: ProfilStadionu, widzow: number, emocja: number, sek: number, los: Los, sr: number) => wykonaj(gwarP(p, widzow, emocja, sek, los, sr));
export function* gwarP(p: ProfilStadionu, widzow: number, emocja: number, sek: number, los: Los, sr: number): Praca<Stereo> {
  const s = nowyStereo(sek, sr), sk = skalaTlumu(widzow), E = zakres(emocja, 0, 1);
  if (widzow < 1) return s;
  // 1) najbliżsi: rozmowy, pokrzykiwania, kaszel
  for (let k = 0; k < sk.rozmowcy; k++) {
    const lk = los.pod(`r${k}`), odl = lk.od(4, widzow < 100 ? 30 : 18), pan = lk.z() * 0.9, kob = lk.f() > p.meskie;
    let t = lk.od(0, 2.5);
    while (t < sek - 0.8) {
      const krzyk = lk.f() < 0.12 + E * 0.4;
      const tekst = krzyk ? lk.wybierz(OKRZYKI_KIBICA) : lk.wybierz(GADKA);
      const buf = lk.f() < 0.04 ? kaszel(lk, sr) : yield* osoba(tekst, `${p.klucz}:widz${k}`, krzyk ? 0.55 + E * 0.4 : 0.1 + E * 0.25, odl, sr, lk, kob);
      dodajMono(s, buf, Math.floor(t * sr), pan, (krzyk ? 0.9 : 0.45) * (widzow < 300 ? 1 : 0.6));
      t += buf.length / sr + lk.wykl(widzow < 60 ? 2.6 : 1.3);
      yield;
    }
  }
  // 2) skupiska głosów (paplanina), 3) szum masy
  if (sk.grupy > 0) {
    const m = yield* masaP({ sek, sr, los: los.pod("masa"), grup: sk.grupy, naGrupe: sk.naGrupe, f0: () => p.f0 * (1 + 0.5 * E), rozrzut: 300, samogloska: null, obw: () => 1, wysilek: 0.25 + 0.5 * E, meskie: p.meskie, szer: 0.9 });
    const g = 0.55 * (1 - sk.masa * 0.35);
    for (let i = 0; i < s.l.length; i++) { s.l[i] += m.l[i] * g; s.r[i] += m.r[i] * g; }
  }
  if (sk.masa > 0) {
    const sz = yield* szumMasyP(sek, sr, los.pod("szum"), 0.25 + 0.6 * E, () => 1, 0.3 + 0.3 * E);
    const g = sk.masa * (0.035 + 0.05 * E);
    for (let i = 0; i < s.l.length; i++) { s.l[i] += sz.l[i] * g; s.r[i] += sz.r[i] * g; }
  }
  return s;
}

function kaszel(los: Los, sr: number): Float32Array {
  const n = Math.ceil(los.od(0.25, 0.45) * sr), out = new Float32Array(n), f1 = new Formant(sr, los.od(500, 700), 200), f2 = new Formant(sr, los.od(1400, 1800), 300), hp = new Bq(sr, "hp", 200, 0.7);
  const uder = los.int(1, 3); const d = n / uder;
  for (let i = 0; i < n; i++) { const u = (i % d) / d; const e = u < 0.05 ? u / 0.05 : Math.exp(-(u - 0.05) * 9); out[i] = f2.p(f1.p(hp.p(los.z()))) * e * 0.6; }
  return oddal(out, sr, los.od(6, 25));
}

// ——— reakcje ———
export type TypReakcji = "gol" | "jek" | "uuu" | "ooo" | "gwizdy" | "oklaski" | "buczenie" | "okrzyk";
export interface OpcjeReakcji { sila?: number; /** Część trybun reagująca (gol gości: klatka gości ≈ 0,1). */ udzial?: number; pan?: number; sek?: number; buczenie?: number }

/** Reakcja tłumu jako stereo (bez pogłosu — pogłos dokłada mikser/Web Audio). */
export const reakcja = (typ: TypReakcji, p: ProfilStadionu, widzow: number, o: OpcjeReakcji, los: Los, sr: number) => wykonaj(reakcjaP(typ, p, widzow, o, los, sr));
export function* reakcjaP(typ: TypReakcji, p: ProfilStadionu, widzow: number, o: OpcjeReakcji, los: Los, sr: number): Praca<Stereo> {
  const S = zakres(o.sila ?? 1, 0, 1.5), U = zakres(o.udzial ?? 1, 0.01, 1), ludzi = Math.max(1, Math.round(widzow * U)), sk = skalaTlumu(ludzi);
  const pan0 = o.pan ?? 0;
  switch (typ) {
    case "gol": {
      const sek = o.sek ?? 9, s = nowyStereo(sek, sr);
      const obw = (t: number) => (t < 0.18 ? (t / 0.18) ** 0.7 : t < 2.6 ? 1 - 0.12 * (t - 0.18) / 2.4 : 0.88 * Math.exp(-(t - 2.6) * 0.5));
      if (sk.grupy > 0) {
        const m = yield* masaP({ sek, sr, los: los.pod("gm"), grup: Math.max(3, sk.grupy), naGrupe: sk.naGrupe + 1, f0: (t) => p.f0 * (2.0 + 0.25 * Math.min(1, t / 0.5) - 0.35 * Math.max(0, t - 2.5) / 4), rozrzut: 450, samogloska: (t) => (t < 1.6 ? "a" : t < 3 ? "e" : "o"), obw, wysilek: 1, meskie: p.meskie, spoznienie: 0.18, szer: 1 });
        mieszaj(s, m, 0.95 * S);
      }
      if (sk.masa > 0) mieszaj(s, yield* szumMasyP(sek, sr, los.pod("gs"), 0.95, obw, 0.25), sk.masa * 0.11 * S);
      // pojedyncze, najbliższe okrzyki radości
      const ile = Math.min(12, Math.max(1, Math.round(ludzi < 50 ? ludzi * 0.5 : 6 + sk.masa * 6)));
      for (let k = 0; k < ile; k++) {
        const lk = los.pod(`go${k}`), t0 = lk.od(0.05, ludzi < 50 ? 0.6 : 1.2);
        const b = yield* osoba(lk.wybierz(["jest", "gol", "tak", "jeest", "no jest", "brawo", "ale gol", "tak jest", "gooool"]), `${p.klucz}:radosc${k}`, lk.od(0.85, 1), lk.od(4, 28), sr, lk, lk.f() > p.meskie);
        dodajMono(s, b, Math.floor(t0 * sr), lk.z() * 0.9, (ludzi < 300 ? 1.1 : 0.5) * S);
      }
      // oklaski i gwizdy radości
      mieszaj(s, yield* oklaskiP(Math.min(ludzi, 4000), sek, { start: 1.2, narost: 1.2, koniec: sek - 0.5 }, los.pod("ok"), sr), 0.55 * S);
      if (ludzi > 80) mieszaj(s, yield* gwizdyP(Math.min(40, Math.round(ludzi * p.gwizdacze * 0.05) + 2), sek, 0.6, los.pod("gw"), sr, "radosc"), 0.35 * S);
      return s;
    }
    case "jek": case "uuu": case "ooo": {
      const jek = typ === "jek", uuu = typ === "uuu";
      const sek = o.sek ?? (jek ? 2.6 : uuu ? 2.2 : 2.4), s = nowyStereo(sek, sr);
      const obw = jek ? (t: number) => (t < 0.12 ? t / 0.12 : Math.exp(-(t - 0.12) * 1.6)) : uuu ? (t: number) => (t < 1.1 ? (t / 1.1) ** 1.8 : Math.exp(-(t - 1.1) * 3.2)) : (t: number) => (t < 0.35 ? t / 0.35 : Math.exp(-(t - 0.35) * 1.8));
      const f0 = jek ? (t: number) => p.f0 * (1.9 - 0.75 * Math.min(1, t / 1.4)) : uuu ? (t: number) => p.f0 * (1.35 + 0.65 * Math.min(1, t / 1.1)) : (t: number) => p.f0 * (1.6 + 0.3 * Math.sin(Math.min(1, t / 1.2) * Math.PI));
      const sam = jek ? (t: number) => (t < 0.25 ? "o" : t < 0.7 ? "a" : "e") : uuu ? (t: number) => (t < 0.8 ? "u" : "o") : (t: number) => (t < 0.6 ? "o" : "u");
      if (sk.grupy > 0) mieszaj(s, yield* masaP({ sek, sr, los: los.pod("m"), grup: Math.max(3, sk.grupy), naGrupe: sk.naGrupe + 1, f0, rozrzut: 380, samogloska: sam, obw, wysilek: jek ? 0.7 : 0.8, meskie: p.meskie, spoznienie: 0.12, szer: 1 }), 0.9 * S);
      if (sk.masa > 0) mieszaj(s, yield* szumMasyP(sek, sr, los.pod("s"), jek ? 0.35 : 0.5, obw, 0.2), sk.masa * 0.07 * S);
      const ile = Math.min(8, Math.max(1, Math.round(ludzi < 40 ? ludzi * 0.35 : 4)));
      for (let k = 0; k < ile; k++) {
        const lk = los.pod(`o${k}`);
        const tekst = jek ? lk.wybierz(["ooch", "eech", "no nie", "jezu", "aaa", "no co ty", "nooo", "ech"]) : uuu ? lk.wybierz(["uuu", "uuuu", "ooo"]) : lk.wybierz(["ooo", "uuu", "o jaa"]);
        dodajMono(s, yield* osoba(tekst, `${p.klucz}:jek${k}`, lk.od(0.6, 0.95), lk.od(4, 25), sr, lk, lk.f() > p.meskie), Math.floor(lk.od(0, 0.35) * sr), lk.z() * 0.9, (ludzi < 300 ? 0.9 : 0.4) * S);
      }
      if (jek && ludzi > 5) mieszaj(s, yield* oklaskiP(Math.min(ludzi, 600) * 0.3, sek, { start: 1.0, narost: 0.4, koniec: sek - 0.2 }, los.pod("ok"), sr), 0.25 * S); // oklaski na zachętę
      return s;
    }
    case "gwizdy": case "buczenie": {
      const sek = o.sek ?? 3.5, s = nowyStereo(sek, sr);
      const bu = typ === "buczenie" ? 1 : o.buczenie ?? 0.45;
      const ile = Math.min(32, Math.max(1, Math.round(ludzi * p.gwizdacze * (typ === "gwizdy" ? 1 : 0.2))));
      if (typ === "gwizdy" || ile > 0) mieszaj(s, yield* gwizdyP(ile, sek, S, los.pod("w"), sr, "zlosc"), typ === "gwizdy" ? 0.9 : 0.3);
      if (bu > 0 && sk.grupy > 0) {
        const obw = (t: number) => (t < 0.5 ? t / 0.5 : t < sek - 1 ? 1 : Math.max(0, (sek - t)));
        mieszaj(s, yield* masaP({ sek, sr, los: los.pod("bu"), grup: Math.max(3, sk.grupy), naGrupe: sk.naGrupe, f0: () => p.f0 * 1.15, rozrzut: 250, samogloska: () => "u", obw, wysilek: 0.55, meskie: Math.min(1, p.meskie + 0.05), spoznienie: 0.3 }), 0.8 * bu * S);
      }
      if (sk.masa > 0) mieszaj(s, yield* szumMasyP(sek, sr, los.pod("ms"), 0.5, (t) => Math.min(1, t * 2) * Math.max(0, Math.min(1, sek - t)), 0.3), sk.masa * 0.05 * S);
      return s;
    }
    case "oklaski": {
      const sek = o.sek ?? 3.5;
      return yield* oklaskiP(ludzi, sek, { start: 0, narost: 0.35, koniec: sek - 0.4 }, los, sr, S);
    }
    case "okrzyk": default: {
      const lk = los.pod("ok"), s = nowyStereo(1.6, sr);
      dodajMono(s, yield* osoba(lk.wybierz(OKRZYKI_KIBICA), `${p.klucz}:okrzyk${lk.int(0, 999)}`, lk.od(0.7, 1), lk.od(5, widzow < 200 ? 35 : 20), sr, lk, lk.f() > p.meskie), 0, pan0 || lk.z() * 0.9, S);
      return s;
    }
  }
}
function mieszaj(cel: Stereo, src: Stereo, g: number) { const n = Math.min(cel.l.length, src.l.length); for (let i = 0; i < n; i++) { cel.l[i] += src.l[i] * g; cel.r[i] += src.r[i] * g; } }

/** Oklaski: do ~150 osób każde klaśnięcie osobno (słychać dłonie), powyżej — gęsty „deszcz” z rozkładem klaśnięć. */
export const oklaski = (ludzi: number, sek: number, ob: { start: number; narost: number; koniec: number }, los: Los, sr: number, sila = 1) => wykonaj(oklaskiP(ludzi, sek, ob, los, sr, sila));
export function* oklaskiP(ludzi: number, sek: number, ob: { start: number; narost: number; koniec: number }, los: Los, sr: number, sila = 1): Praca<Stereo> {
  const s = nowyStereo(sek, sr), osob = Math.min(150, Math.max(1, Math.round(ludzi)));
  const env = (t: number) => (t < ob.start ? 0 : t < ob.start + ob.narost ? (t - ob.start) / ob.narost : t < ob.koniec ? 1 - 0.25 * (t - ob.start - ob.narost) / Math.max(0.1, ob.koniec - ob.start - ob.narost) : Math.max(0, 0.75 - (t - ob.koniec) * 1.8));
  // dalsze osoby zlewają się (więcej osób = mniejsza głośność pojedynczej)
  const gOs = 1 / Math.sqrt(Math.max(1, osob / 3));
  for (let k = 0; k < osob; k++) {
    const lk = los.pod(`k${k}`), tempo = lk.od(3.4, 5.6), odl = lk.od(3, 40), pan = lk.z() * 0.95, g0 = lk.od(0.5, 1) * gOs;
    if ((k & 7) === 0) yield;
    const wzor = klask(lk, sr, 1); oddal(wzor, sr, odl);
    let t = ob.start + lk.od(0, 0.5);
    while (t < sek) {
      const e = env(t); if (e <= 0.01 && t > ob.koniec) break;
      if (lk.f() < 0.93) dodajMono(s, wzor, Math.floor(t * sr), pan, g0 * e * lk.od(0.6, 1.1) * sila);
      t += (1 / tempo) * (1 + lk.g() * 0.06);
    }
  }
  if (ludzi > 150) { // reszta stadionu: gęste oklaski statystycznie (szum z drobnym ziarnem)
    const g = Math.min(1, Math.log10(ludzi / 150) / 2) * 0.22 * sila;
    for (const [kan, z] of [[s.l, "L"], [s.r, "R"]] as const) {
      const lr = los.pod(z), bp = new Bq(sr, "bp", 1500, 0.6), hp = new Bq(sr, "hp", 500, 0.7), lp = new Bq(sr, "lp", 5500, 0.7);
      for (let i = 0; i < kan.length; i++) { if ((i & 8191) === 0) yield; const w = lr.z(), ziarno = lr.f() < 0.15 ? 1.8 : 0.6; kan[i] += lp.p(hp.p(bp.p(w))) * ziarno * g * env(i / sr); }
    }
  }
  return s;
}

/** Gwizdy na palcach: każdy gwizdacz ma swój ton 1,5–3,8 kHz, zjazd/podjazd, wibrato i świst powietrza. */
export function* gwizdyP(ile: number, sek: number, sila: number, los: Los, sr: number, nastroj: "zlosc" | "radosc"): Praca<Stereo> {
  const s = nowyStereo(sek, sr);
  for (let k = 0; k < ile; k++) {
    const lk = los.pod(k); let t = lk.od(0, 0.5);
    const f = lk.od(1600, 3800), odl = lk.od(5, 60), pan = lk.z() * 0.95;
    while (t < sek - 0.3) {
      const d = lk.od(0.35, nastroj === "zlosc" ? 1.6 : 0.9), m = Math.ceil(d * sr), buf = new Float32Array(m);
      const ksz = lk.int(0, 3), wib = lk.od(4, 8), glWib = lk.od(0.004, 0.02), bp = new Bq(sr, "bp", f, 6);
      let faza = 0;
      for (let i = 0; i < m; i++) {
        const u = i / m, kontur = ksz === 0 ? 1 + 0.12 * u : ksz === 1 ? 1.1 - 0.2 * u : ksz === 2 ? 1 + 0.15 * Math.sin(Math.PI * u) : u < 0.5 ? 0.9 + 0.2 * u : 1.15 - 0.3 * (u - 0.5);
        faza += (f * kontur * (1 + glWib * Math.sin(2 * Math.PI * wib * i / sr))) / sr;
        const e = Math.min(1, u * 25) * Math.min(1, (1 - u) * 12);
        buf[i] = (Math.sin(2 * Math.PI * faza) * 0.8 + bp.p(lk.z()) * 0.35) * e * 0.12 * sila;
      }
      dodajMono(s, oddal(buf, sr, odl), Math.floor(t * sr), pan); yield;
      t += d + lk.wykl(nastroj === "zlosc" ? 0.25 : 0.6);
    }
  }
  return s;
}

// ——— doping ———
const SLUZBOWE = /^(KS|MKS|GKS|LKS|LZS|TS|SKS|KP|MZKS|ZKS|FC|UKS|GLKS|MLKS|KKS|RKS|WKS|OKS|AKS|CKS|PKS|II|III|Sp|SA|S\.A\.)$/i;
/** Krótka nazwa klubu do śpiewu („Wisła”, „Pogoń”, „Unia”). */
export function nazwaDoSpiewu(nazwa: string): string {
  const w = nazwa.replace(/[„”"().,]/g, " ").split(/\s+/).filter((x) => x.length > 2 && !SLUZBOWE.test(x) && !/^\d+$/.test(x));
  return (w[0] ?? nazwa.split(" ")[0] ?? "Hej").replace(/-.*/, "");
}
/** Szablony przyśpiewek: słowa + rytm (ćwierćnuty na sylabę) + klaśnięcia/bęben. `{K}` = nazwa klubu. */
const SZABLONY: { tekst: string; rytm: string; melodia: number[] }[] = [
  { tekst: "{K}! {K}! {K}!", rytm: "rownie", melodia: [0, 0] },
  { tekst: "Dawaj, dawaj, {K} dawaj!", rytm: "rownie", melodia: [0, 0, 0, 0, 2, 2, 0, 0] },
  { tekst: "Jazda, jazda, {K} jazda!", rytm: "rownie", melodia: [0, 0, 0, 0, 2, 2, 0, 0] },
  { tekst: "Hej {K}, hej {K}, hej, hej, hej!", rytm: "rownie", melodia: [0, 2, 2, 0, 2, 2, 4, 2, 0] },
  { tekst: "Tylko {K}! Tylko {K}!", rytm: "rownie", melodia: [0, 0, 2, 2, 0, 0, 2, 2] },
  { tekst: "Ole, ole, ole, ole! {K}, ole!", rytm: "ole", melodia: [0, 2, 4, 2, 0, 2, 4, 2, 0, 0, 2, 0] },
  { tekst: "{K} gola! {K} gola!", rytm: "rownie", melodia: [0, 0, 2, 0, 0, 0, 2, 0] },
  { tekst: "Walczyć, {K}, walczyć!", rytm: "rownie", melodia: [0, 0, 2, 2, 0, 0] },
  { tekst: "Cała {M} śpiewa z nami!", rytm: "rownie", melodia: [0, 0, 2, 2, 4, 2, 0, 0, 0] },
  { tekst: "Jeszcze jeden, jeszcze jeden!", rytm: "rownie", melodia: [0, 0, 2, 2, 0, 0, 2, 2] },
];
export interface OpcjeDopingu { nazwa?: string; miasto?: string; sila?: number; powtorzen?: number; szablon?: number; /** Prawdziwa przyśpiewka klubu (krótki fragment z data/przyspiewki). */ przyspiewka?: string }
/** Przyśpiewka młyna: chór (pojedynczy śpiewacy + masa) z rytmem, bęben i klaskanie. Zwraca stereo i tempo. */
export const doping = (p: ProfilStadionu, widzow: number, o: OpcjeDopingu, los: Los, sr: number) => wykonaj(dopingP(p, widzow, o, los, sr));
export function* dopingP(p: ProfilStadionu, widzow: number, o: OpcjeDopingu, los: Los, sr: number): Praca<Stereo> {
  const K = nazwaDoSpiewu(o.nazwa || p.nazwaKlubu || "Hej"), M = o.miasto ?? K;
  const sz = o.przyspiewka ? { tekst: o.przyspiewka, rytm: "rownie", melodia: [0, 0, 2, 2, 4, 2, 0, 0, 2, 2, 0, 0] } : SZABLONY[(o.szablon ?? los.int(0, SZABLONY.length - 1)) % SZABLONY.length];
  const tekst = sz.tekst.replace(/\{K\}/g, K).replace(/\{M\}/g, M);
  const beat = 60 / p.tempo, sila = zakres(o.sila ?? 1, 0.1, 1.5), powt = o.powtorzen ?? 2;
  // rytm: słowa → sylaby; każde słowo zajmuje 1 ćwierćnutę na sylabę (wykrzyknik = pauza ćwierćnuty)
  const slowa = tekst.split(/\s+/);
  const sylabyS: { slowo: string; t: number; d: number }[] = []; let t = 0;
  for (const s of slowa) {
    const ns = Math.max(1, (s.toLowerCase().match(/[aeiouyąęó]/g) ?? []).length);
    const d = sz.rytm === "ole" ? beat * 0.75 : ns >= 3 ? beat * 0.66 : beat;
    sylabyS.push({ slowo: s.replace(/[!,]/g, ""), t, d: d * ns });
    t += d * ns + (/[!]$/.test(s) ? beat : /,$/.test(s) ? beat * 0.5 : 0);
  }
  const fraza = Math.ceil(t / (beat * 4)) * beat * 4, sek = fraza * powt + 1.5;
  const s = nowyStereo(sek, sr), sk = skalaTlumu(widzow * (0.35 + p.mlyn * 0.5));
  const ton = p.f0 * 1.75; // śpiew krzykiem — ok. kwinta–oktawa nad mową
  const st = [0, 2, 4, 5, 7];
  // śpiewacy (pojedynczo, z własnym rozstrojeniem i spóźnieniem) + masa (wspólny trakt, dziesiątki źródeł)
  const spiewacy = Math.min(8, Math.max(2, sk.rozmowcy));
  for (let r = 0; r < powt; r++) for (let k = 0; k < spiewacy + 1; k++) {
    const lk = los.pod(`s${r}:${k}`), masaG = k === spiewacy, g = glosOsoby(`${p.klucz}:spiewak${k}`, "kibic", lk.f() > p.meskie + 0.03);
    const rozstr = Math.pow(2, (lk.g() * 35) / 1200), opozn = masaG ? 0.02 : lk.od(-0.02, 0.07);
    let mi = 0;
    for (const sy of sylabyS) {
      const ns = Math.max(1, (sy.slowo.toLowerCase().match(/[aeiouyąęó]/g) ?? []).length), czasy = Array(ns).fill(sy.d / ns);
      const nuty = czasy.map(() => ton * Math.pow(2, st[sz.melodia[mi++ % sz.melodia.length] % st.length] / 12) * rozstr * (g.kobieta ? 1.5 : 1));
      const buf = yield* powiedzP(sy.slowo, { glos: g, sr, los: lk.pod(sy.t), wysilek: 0.85, czasy, nuty, zrodla: masaG ? Math.min(16, 4 + sk.naGrupe * 2) : 1, rozrzut: masaG ? 45 : 0 });
      yield;
      dodajMono(s, oddal(buf, sr, masaG ? 30 : lk.od(8, 35)), Math.floor((r * fraza + sy.t + opozn + 0.3) * sr), masaG ? 0 : lk.z() * 0.9, (masaG ? 0.9 + sk.masa * 0.6 : 0.6) * sila);
    }
  }
  // tysiące gardeł: gęsta „ściana” śpiewu idąca za obwiednią chóru (widmo śpiewu krzykiem, dekorelacja L/P)
  if (sk.masa > 0) {
    const n = s.l.length, ob = new Float32Array(n), sl = new Jb(sr, 12);
    for (let i = 0; i < n; i++) ob[i] = sl.p(Math.abs(s.l[i] + s.r[i]));
    for (const [kan, z] of [[s.l, "L"], [s.r, "R"]] as const) {
      const lr = los.pod(`sciana${z}`), pk = new Rozowy(lr), hp = new Bq(sr, "hp", 220, 0.7), f1 = new Bq(sr, "peak", 650, 1.2, 9), f2 = new Bq(sr, "peak", 1700, 1.4, 6), lp = new Bq(sr, "lp", 4200, 0.6);
      for (let i = 0; i < n; i++) { if ((i & 8191) === 0) yield; kan[i] += lp.p(f2.p(f1.p(hp.p(pk.p())))) * ob[i] * sk.masa * 1.6 * sila; }
    }
  }
  // bęben: na każde „mocne” — sylaby na raz, plus przejście na koniec frazy
  if (p.beben && p.bebny > 0) {
    for (let r = 0; r < powt; r++) for (let b = 0; b < fraza / beat; b++) {
      const lb = los.pod(`b${r}:${b}`), tb = r * fraza + b * beat + 0.3, ostatni = b >= fraza / beat - 1;
      const g = (b % 2 === 0 ? 1 : 0.7) * sila;
      dodajMono(s, oddal(beben(p.bebenF, g, lb, sr), sr, 25), Math.floor(tb * sr), -0.2, 0.75);
      if (ostatni) for (const d of [0.5, 0.75]) dodajMono(s, oddal(beben(p.bebenF, 0.6 * sila, lb.pod(d), sr), sr, 25), Math.floor((tb + d * beat) * sr), -0.2, 0.6);
    }
  }
  // klaskanie w rytm (w pauzach po okrzyku — „Wisła! klap-klap-klap”)
  const klaszczacy = Math.min(60, Math.max(2, Math.round(sk.rozmowcy * 4)));
  for (let r = 0; r < powt; r++) for (let b = 0; b < fraza / beat; b++) {
    const tb = r * fraza + b * beat + 0.3;
    for (let k = 0; k < klaszczacy; k++) { const lk = los.pod(`k${r}:${b}:${k}`); if (lk.f() < 0.25) continue; dodajMono(s, oddal(klask(lk, sr), sr, lk.od(5, 40)), Math.floor((tb + lk.g() * 0.012) * sr), lk.z() * 0.95, 0.5 / Math.sqrt(klaszczacy / 4) * sila); }
  }
  return s;
}
