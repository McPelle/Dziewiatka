// Rytmiczny doping sektorów: bębny, klaskanie i śpiew jako syntetyczna fraza BEZ SŁÓW (samogłoski „o-o-o”, „a-le-o”)
// — tło między przyśpiewkami ze słowami (tlum.ts → dopingP). Plan z DNA klubu i stanu trybun (generatorKibicow:
// atmosfera — nastrój, głośność; relacja — zgoda = wspólny doping; liczba kibiców gości), synteza deterministyczna.
// Kompozycyjnie (nie z listy): komórki rytmu × wariacje × melodia z błądzenia po skali pentatonicznej × samogłoski
// × tempo z DNA — każdy klub ma inne „swoje” granie, a każdy mecz inną kolejność.
import { Bq, Jb, Los, Praca, Rozowy, Stereo, dodajMono, nowyStereo, oddal, zakres } from "../dsp";
import { beben, klask } from "../efekty";
import { masaP, skalaTlumu } from "../tlum";
import type { DopingSektora, NutaFrazy, PlanDopingu, Wzor16 } from "./typy";

const W = (s: string): Wzor16 => [...s].map((c) => (c === "X" ? 1 : c === "x" ? 0.6 : c === "o" ? 0.35 : 0));
/** Komórki bębna (16 szesnastek): marsz, galop, półnuty, „trójka”, synkopa, rozpęd, „ole”. */
const BEBEN = ["X...x...X...x...", "X..xX..xX..xX...", "X.......X.......", "X...X...X.......", "X..x..X...X.....", "X.x.X.x.XxXxX...", "X.....X...X.....", "X...x.x.X...x.x."].map(W);
const PRZEJSCIE = ["X.x.X.x.XxXxXxXx", "X...X...XxXxX.X.", "XxXxXxXxX.X.X..."].map(W);
const KLASK = ["X...X...X...X...", "....X.......X...", "X.X.X...........", "........X...X.X.", "X..X..X.X.......", "..X...X...X...X."].map(W);
/** Rytmy taktu śpiewu: [krok, długość] (szesnastki). */
const RYTMY_FRAZY: [number, number][][] = [
  [[0, 4], [4, 4], [8, 8]], [[0, 4], [4, 4], [8, 4], [12, 4]], [[0, 6], [6, 2], [8, 8]], [[0, 2], [2, 2], [4, 4], [8, 8]],
  [[0, 4], [4, 2], [6, 2], [8, 4], [12, 4]], [[0, 8], [8, 8]], [[0, 3], [3, 3], [6, 2], [8, 8]],
];
const SKALA = [0, 2, 4, 7, 9, 12];
const SAMOGLOSKI: NutaFrazy["sam"][][] = [["o", "o", "o"], ["a", "e", "o"], ["o", "e", "o"], ["e", "o", "e"], ["a", "o", "a"], ["o", "a", "o"]];

export interface WejscieDopingu {
  klucz: string; nazwa: string; tempo: number; mlyn: number; beben: boolean; bebny: number; widzow: number; gosci: number;
  kluczGosci?: string; nazwaGosci?: string;
  nastroj?: string; glosnosc?: number; relacja?: string;
}

function frazaZDna(L: Los, takty: number, spiewane: boolean[]): NutaFrazy[] {
  const out: NutaFrazy[] = [], sam = L.wybierz(SAMOGLOSKI);
  let st = L.wybierz([0, 2, 4]);
  const motyw = L.int(0, RYTMY_FRAZY.length - 1);
  for (let b = 0; b < takty; b++) {
    if (!spiewane[b]) continue;
    // wołanie–odpowiedź: takty 0 i 2 ten sam rytm, 1 i 3 odmiana (A A' A B)
    const ost = b === takty - 1 || !spiewane[b + 1];
    const rytm = RYTMY_FRAZY[(b % 2 === 0 ? motyw : (motyw + 1 + L.int(0, 2)) % RYTMY_FRAZY.length)];
    rytm.forEach(([k, d], i) => {
      const koniec = ost && i === rytm.length - 1;
      // błądzenie po skali — śpiew trybun trzyma się wąsko (tercja–kwinta), koniec frazy na toniku
      const ix = SKALA.indexOf(st); st = koniec ? 0 : SKALA[zakres(ix + L.wybierz([-1, 0, 0, 1, 1, 2, -2]), 0, 4)];
      out.push({ krok: b * 16 + k, dl: d, st, sam: sam[i % sam.length] });
    });
  }
  return out;
}

function sektor(L: Los, o: { sektor: "mlyn" | "gosci"; nazwa: string; tempo: number; ludzi: number; sila: number; beben: boolean; nastroj?: string }): DopingSektora {
  const takty = L.szansa(0.65) ? 4 : 2;
  const spiewane = Array.from({ length: takty }, (_, b) => !(takty === 4 && b === 3 && L.szansa(0.6)));
  const baza = L.int(0, BEBEN.length - 1), druga = L.szansa(0.4) ? L.int(0, BEBEN.length - 1) : baza;
  const piknik = o.nastroj === "piknik" || o.nastroj === "cisza";
  const beben = Array.from({ length: takty }, (_, b) => (!o.beben || piknik ? W("................") : b === takty - 1 ? L.wybierz(PRZEJSCIE) : b % 2 ? BEBEN[druga] : BEBEN[baza]));
  const kl = L.int(0, KLASK.length - 1);
  // klaskanie: w taktach bez śpiewu „klap-klap-klap”, pod śpiewem na raz albo z przesunięciem
  const klaskanie = Array.from({ length: takty }, (_, b) => (spiewane[b] ? KLASK[kl] : W("X...X...X.X.X...")));
  return { sektor: o.sektor, tempo: o.tempo, takty, beben, klaskanie, fraza: frazaZDna(L, takty, spiewane), sila: o.sila, ludzi: o.ludzi, co: zakres(55 - o.sila * 30, 18, 70), nazwa: o.nazwa };
}

/** Plan rytmicznego dopingu meczu (młyn gospodarzy + klatka gości, przy zgodzie — wspólnie). */
export function planDopingu(w: WejscieDopingu): PlanDopingu {
  const n = w.nastroj ?? "wsparcie", gl = zakres((w.glosnosc ?? 50) / 100, 0, 1);
  const stop = n === "protest" || w.widzow < 40;
  const dT = n === "euforia" ? 8 : n === "nerwy" || n === "swieto" ? 4 : n === "gwizdy" || n === "zniecierpliwienie" ? -4 : 0;
  const sektory: DopingSektora[] = [];
  const wspolny = w.relacja === "zgoda";
  if (!stop && w.mlyn > 0.08) {
    const L = new Los(`doping-rytm:${w.klucz}`);
    const sila = zakres(w.mlyn * (0.55 + 0.6 * gl) * (n === "gwizdy" ? 0.55 : n === "cisza" ? 0.3 : 1), 0.05, 1.2);
    const ludzi = Math.round(Math.min(w.widzow * 0.6, Math.max(25, w.widzow * (0.08 + 0.3 * w.mlyn))));
    sektory.push(sektor(L, { sektor: "mlyn", nazwa: w.nazwa, tempo: zakres(w.tempo + dT, 84, 150), ludzi, sila, beben: w.beben, nastroj: n }));
  }
  if (!stop && w.gosci >= 15) {
    const L = new Los(`doping-rytm:${w.kluczGosci ?? `${w.klucz}:gosci`}`);
    const sila = zakres(0.35 + Math.log10(w.gosci) * 0.2 + (w.relacja === "kosa" || w.relacja === "derby" ? 0.2 : 0), 0.2, 1.1);
    sektory.push(sektor(L, { sektor: "gosci", nazwa: w.nazwaGosci ?? "goście", tempo: Math.round(L.od(96, 136)), ludzi: w.gosci, sila, beben: w.gosci >= 60 && L.szansa(0.7) }));
  }
  return { sektory, wspolny };
}

/** Synteza pętli rytmicznego dopingu jednego sektora (bezszwowa: ogon zawinięty na początek). */
export function* dopingRytmP(d: DopingSektora, glos: { f0: number; bebenF: number; meskie: number }, los: Los, sr: number): Praca<Stereo> {
  const s16 = 60 / d.tempo / 4, sek = d.takty * 16 * s16, ogon = 1.2;
  const s = nowyStereo(sek + ogon, sr), n = Math.ceil(sek * sr);
  const sk = skalaTlumu(d.ludzi), luz = d.ludzi < 150 ? 0.028 : d.ludzi < 1500 ? 0.016 : 0.009; // garstka klaszcze „po swojemu”
  const S = zakres(d.sila, 0.05, 1.2);
  // bębny (1–3 bębniarzy, każdy swój naciąg i spóźnienie)
  const bebniarzy = d.beben.some((t) => t.some((v) => v > 0)) ? (d.ludzi > 3000 ? 3 : d.ludzi > 400 ? 2 : 1) : 0;
  for (let b = 0; b < d.takty; b++) for (let k = 0; k < 16; k++) {
    const v = d.beben[b][k]; if (!v) continue;
    for (let j = 0; j < bebniarzy; j++) {
      const lb = los.pod(`b${b}:${k}:${j}`), t = (b * 16 + k) * s16 + lb.g() * 0.004 + j * 0.006;
      dodajMono(s, oddal(beben(glos.bebenF * (1 + j * 0.07), v * S, lb, sr), sr, 18 + j * 4), Math.max(0, Math.floor(t * sr)), (j - 1) * 0.25, 0.55 / Math.sqrt(bebniarzy));
    }
  }
  yield;
  // klaskanie: do ~40 par dłoni osobno, większy tłum — statystycznie (gęsty szum w rytm)
  const klaszczacy = Math.min(40, Math.max(3, Math.round(sk.rozmowcy * 4)));
  for (let b = 0; b < d.takty; b++) {
    yield;
    for (let k = 0; k < 16; k++) {
      const v = d.klaskanie[b][k]; if (!v) continue;
      const t0 = (b * 16 + k) * s16;
      for (let q = 0; q < klaszczacy; q++) {
        const lk = los.pod(`k${b}:${k}:${q}`); if (lk.f() < 0.2) continue;
        dodajMono(s, oddal(klask(lk, sr), sr, lk.od(4, 40)), Math.max(0, Math.floor((t0 + lk.g() * luz) * sr)), lk.z() * 0.95, (0.5 / Math.sqrt(klaszczacy / 4)) * v * S);
      }
    }
  }
  if (d.ludzi > 150) {
    const g = Math.min(1, Math.log10(d.ludzi / 150) / 2) * 0.35 * S;
    for (const [kan, z] of [[s.l, "L"], [s.r, "R"]] as const) {
      const lr = los.pod(`kl${z}`), bp = new Bq(sr, "bp", 1400, 0.7), hp = new Bq(sr, "hp", 600, 0.7);
      for (let b = 0; b < d.takty; b++) for (let k = 0; k < 16; k++) {
        const v = d.klaskanie[b][k]; if (!v) continue;
        const i0 = Math.floor((b * 16 + k) * s16 * sr), m = Math.floor(0.09 * sr);
        for (let i = 0; i < m && i0 + i < kan.length; i++) { const u = i / m; kan[i0 + i] += hp.p(bp.p(lr.z())) * g * v * Math.min(1, u * 30) * Math.exp(-u * 5); }
      }
      yield;
    }
  }
  // śpiew bez słów: masa głosów (wspólne trakty formantowe) prowadzona frazą — wysokość, samogłoska, obwiednia nut
  if (d.fraza.length) {
    const ton = glos.f0 * 1.7, nuty = d.fraza.map((x) => ({ t0: x.krok * s16, t1: (x.krok + x.dl) * s16, f: ton * Math.pow(2, x.st / 12), sam: x.sam }));
    const nuta = (t: number) => { const tt = t % sek; for (const x of nuty) if (tt >= x.t0 && tt < x.t1) return x; return null; };
    const obw = (t: number) => { const x = nuta(t); if (!x) return 0; const u = t % sek - x.t0, r = x.t1 - (t % sek); return Math.min(1, u / 0.04) * Math.min(1, r / 0.07) * (0.85 + 0.15 * Math.exp(-u * 4)); };
    const grup = Math.max(3, Math.min(9, sk.grupy || 3)), naGrupe = Math.min(7, sk.naGrupe + 2);
    let ostF = ton;
    const m = yield* masaP({ sek: sek + ogon, sr, los: los.pod("spiew"), grup, naGrupe, f0: (t) => { const x = nuta(t); if (x) ostF = x.f; return ostF; }, rozrzut: d.ludzi < 150 ? 70 : 40, samogloska: (t) => nuta(t)?.sam ?? "o", obw, wysilek: 0.85, meskie: glos.meskie, spoznienie: luz * 2, szer: 0.8 });
    const gS = (d.ludzi < 150 ? 0.9 : 1.05) * S;
    for (let i = 0; i < s.l.length; i++) { s.l[i] += m.l[i] * gS; s.r[i] += m.r[i] * gS; }
    // „ściana” tysięcy gardeł za obwiednią frazy
    if (sk.masa > 0) {
      for (const [kan, z] of [[s.l, "L"], [s.r, "R"]] as const) {
        const lr = los.pod(`sc${z}`), pk = new Rozowy(lr), hp = new Bq(sr, "hp", 220, 0.7), f1 = new Bq(sr, "peak", 620, 1.2, 9), lp = new Bq(sr, "lp", 3800, 0.6), gl = new Jb(sr, 18);
        for (let i = 0; i < kan.length; i++) { if ((i & 8191) === 0) yield; kan[i] += lp.p(f1.p(hp.p(pk.p()))) * gl.p(obw(i / sr)) * sk.masa * 0.5 * S; }
      }
    }
  }
  // pętla: ogon po końcu taktu zawinięty na początek (bezszwowo)
  const out: Stereo = { l: s.l.slice(0, n), r: s.r.slice(0, n), sr };
  for (let i = n; i < s.l.length; i++) { out.l[i - n] += s.l[i]; out.r[i - n] += s.r[i]; }
  return out;
}

/** Opis do testera i raportu („galop 4/4, 118 BPM, o-e-o”). */
export function opisDopingu(d: DopingSektora): string {
  const sam = [...new Set(d.fraza.map((x) => x.sam))].join("-");
  const bebny = d.beben.some((t) => t.some((v) => v > 0)) ? "bęben" : "bez bębna";
  return `${d.sektor === "mlyn" ? "młyn" : "goście"} (${d.nazwa}): ${d.tempo} BPM, ${d.takty} takty, ${bebny}, ${d.fraza.length} nut „${sam}”, ${d.ludzi} osób, siła ${d.sila.toFixed(2)}`;
}
