// PISK PODESZEW w hali: gumowa, płaska podeszwa (Przepisy Gry w Futsal FIFA, art. 4) piszczy na parkiecie, gdy ktoś nagle hamuje albo skręca. Dźwięk liczony w przeglądarce (tarcie skokowe: ton z alikwotami, drżenie i odrobina szumu),
// bez plików; kilka brzmień policzonych raz, każde zagrane z inną wysokością. Słychać tylko mocne postawienie stopy, a im dalej od kamery, tym ciszej. Progi i barwa: MODEL.
import type * as THREE from "three";
import { dzwiekMeczu } from "../../../../src/ui/dzwiek/dzwiekMeczu";
import { czyWyciszony } from "../../../../src/ui/three/dzwiek";
import { Los } from "../ruch/skladacz";

interface Kto { id: string; poza: boolean; c: { p: readonly number[]; v: readonly number[]; y: number } }
interface Stan { brzmienia: AudioBuffer[]; ctx: BaseAudioContext; los: Los; v: Map<string, [number, number, number]>; ost: number; t: number }
let stan: Stan | null = null; const ILE = 7, PROG = 6.5;

function brzmienie(ctx: BaseAudioContext, los: Los): AudioBuffer {
  const sr = ctx.sampleRate, T = los.od(0.05, 0.16), n = Math.ceil(T * sr), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), f0 = los.od(1050, 2250), slizg = los.od(-0.22, 0.4), drz = los.od(38, 95), gl = los.od(0.2, 0.5), h2 = los.od(0.25, 0.6), h3 = los.od(0.1, 0.35), fa = los.n() * 6; let fi = 0;
  for (let i = 0; i < n; i++) { const u = i / n, t = i / sr; fi += (2 * Math.PI * f0 * (1 + slizg * u + 0.025 * Math.sin(2 * Math.PI * 31 * t + fa))) / sr; const o = Math.min(1, t / 0.006) * Math.pow(1 - u, 0.8), am = 1 - gl * (0.5 + 0.5 * Math.sin(2 * Math.PI * drz * t)); d[i] = Math.tanh(1.5 * (Math.sin(fi) + h2 * Math.sin(2 * fi + 1) + h3 * Math.sin(3 * fi + 2) + (los.n() - 0.5) * 0.25)) * o * am * 0.6; } return b;
}
/** Co klatkę w hali. `t` — czas silnika, `f` — odbicie układu boiska w obrazie. */
export function piskPodeszew(zaw: readonly Kto[], t: number, f: number, kam: THREE.PerspectiveCamera): void {
  const c = dzwiekMeczu.kontekst; if (!c || c.state !== "running" || czyWyciszony()) return; if (stan?.ctx !== c) stan = { brzmienia: [], ctx: c, los: new Los(`pisk|${Math.round(t)}`), v: new Map(), ost: 0, t };
  const s = stan; if (s.brzmienia.length < ILE) { s.brzmienia.push(brzmienie(c, s.los)); return; } /* po jednym na klatkę */ const dt = t - s.t; s.t = t; if (dt <= 0 || dt > 0.2) { s.v.clear(); return; } const e = kam.matrixWorld.elements;
  for (const z of zaw) { const q = s.v.get(z.id), v = z.c.v; if (!q) { s.v.set(z.id, [v[0], v[1], -1]); continue; } const a = Math.hypot(v[0] - q[0], v[1] - q[1]) / dt, szybko = Math.hypot(q[0], q[1]); q[0] = v[0]; q[1] = v[1]; if (z.poza || z.c.y > 0.02 || a < PROG || a > 60 || szybko < 1.6 || t - q[2] < 0.5 || c.currentTime - s.ost < 0.11 || !s.los.szansa(Math.min(0.9, (a - PROG) * 0.9 * dt * 2.2))) continue;
    q[2] = t; s.ost = c.currentTime; const d = Math.hypot(e[12] - z.c.p[0] * f, e[13], e[14] - z.c.p[1] * f), g = c.createGain(), zr = c.createBufferSource(), fl = c.createBiquadFilter(); g.gain.value = Math.min(1, 8 / d) * Math.min(1, 0.35 + (a - PROG) * 0.07) * s.los.od(0.07, 0.13); fl.type = "lowpass"; fl.frequency.value = Math.max(2600, 9000 - d * 170); zr.buffer = s.brzmienia[Math.floor(s.los.n() * s.brzmienia.length)]; zr.playbackRate.value = s.los.od(0.86, 1.2); zr.connect(fl).connect(g).connect(dzwiekMeczu.szyny?.boisko ?? c.destination); zr.start(); zr.onended = () => { zr.disconnect(); fl.disconnect(); g.disconnect(); }; }
}
