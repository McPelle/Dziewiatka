// EMOCJE W JĘZYKU PÓZ: radość, zawód, pocieszanie i sceny po meczu. Układacz (emocje/ukladacz.ts) mówi, kto, kiedy i co robi całym ciałem, gdzie trzyma każdą rękę i na co patrzy; tu powstaje z tego ruch ciała.
// Każde wykonanie ma własne liczby: głębokość i wysokość wyskoku, ułożenie nóg w locie, rytm tańca, pochylenie na kolanach, chwilę, w której siada. Nic nie jest klipem, więc ta sama cieszynka dwa razy wygląda inaczej.
// Zaczyna się z pozy, w której ciało jest w tej chwili (także z biegu), a stopy, kolana i dłonie mają swoje miejsca na podłożu i na ciele. Kształt póz ze studia ruchu i nagrań (akcjeStudia.ts, akcjeNagrane.ts), wielkości: MODEL.
import type { Odcinek, Reka } from "../emocje/ukladacz";
import { NAGRANE } from "./akcjeNagrane";
import { BIODRO, dlon, drobneCzekania, GRUPY, luzem, naBiodrze, NOGI, przestaw, RECE, st, towarzyszy, zyj, type Sytuacja } from "./czekanie";
import { lustroPozy, Uklad, type Par, type Poza, type Ruch, type Spojrzenie, type Uchwyt } from "./pozy";
import { zloz, type Cechy, type Czesc, type Kladka, type Los } from "./skladacz";
import { KLEK, LEZY } from "./wstawanie";

type K = Kladka<Sytuacja>; type C = Czesc<Sytuacja>; type W3 = [number, number, number];
const zn2 = [1, -1] as const, NS: readonly Par[] = ["px", "py", "pz", "pyaw", "ppitch", "proll", "s_pitch", "s_yaw", "s_roll"], lin = (a: number, b: number, u: number): number => a + (b - a) * u, obie = (o: Record<string, number>, n: Record<string, number> = {}): Poza => ({ ...st(1, o), ...st(-1, o), ...Object.fromEntries(Object.entries(n).flatMap(([q, v]) => [[`L_${q}`, v], [`R_${q}`, -v]])) });
const ust = (k: K, t: number, p: Poza): void => { k.u.daj(t, p); }, wejscie = (k: K): void => { k.u.trzymaj(k.od, k.od + 0.02, NS); };
/** obie stopy na podłożu, po swojemu */ const stoi = (k: K, d = 0): Poza => ({ ...obie({ w: 0, lift: 0, pitch: 0, kpe: 0, gy: -0.13 }, { gx: 0.125 + k.c.rozkrok + d, yaw: k.c.stopy, kp: 4 }) });

/** sama pozycja ciała i nóg: ręce prowadzi układacz */ const bezRak = (p: Poza): Poza => Object.fromEntries(Object.entries(p).filter(([n]) => !/^[LR]_(abd|sw|el|tw|os)$/.test(n))) as Poza;

// ——— CAŁE CIAŁO ———
/** Na kolanach. `styl`: prosto — uda pionowo; piety — siedzi na piętach; jedno — jedno kolano w górze. Zejście trwa tym krócej, im szybciej biegł. */
function klekaj(k: K, o: { zejscie: number; styl: "prosto" | "piety" | "jedno"; tyl: number; glowa: number; szer: number }): number {
  const n = k.zn, a = o.zejscie, t1 = k.od + a, P: Poza = o.styl === "jedno" ? { ...(n > 0 ? KLEK : lustroPozy(KLEK)) } : o.styl === "piety" ? { pz: -0.7, ...obie({ w: 1, by: 0.15, bz: -0.27, pitch: 80, kpe: 0 }, { bx: o.szer, kp: 9 }) } : { pz: -0.5, ...obie({ w: 1, by: 0.44, bz: -0.44, pitch: 76, kpe: 0 }, { bx: o.szer, kp: 7 }) };
  wejscie(k); ust(k, k.od + a * 0.5, { pz: -0.25, ppitch: 11, s_pitch: 8, ...st(n, { w: 1, bx: n * 0.13, by: 0.3, bz: -0.52, pitch: 58, kpe: 0 }), ...st(-n, { w: 0, gy: -0.24, lift: 0, pitch: 0 }) });
  ust(k, t1, { ...P, px: 0, py: 0, pyaw: 0, proll: 0, ppitch: o.styl === "jedno" ? 6 + o.tyl * 0.1 : o.tyl * 0.3, s_pitch: o.tyl * 0.7, s_yaw: k.los.kolo(0, 6), s_roll: k.los.kolo(0, 4), h_pitch: o.glowa, stab: 0.3 }); return t1;
}
/** Ciało na kolanach żyje: kołysze się, oddycha, pochyla mocniej albo prostuje. */
function naKolanachZyje(k: K, t1: number, t2: number, tyl: number, moc = 1): void { for (let t = t1 + k.los.od(0.5, 0.9); t < t2 - 0.2; t += k.los.od(0.5, 1.1)) ust(k, t, { s_pitch: tyl * 0.7 + k.los.kolo(0, 7 * moc), ppitch: tyl * 0.3 + k.los.kolo(0, 3 * moc), s_yaw: k.los.kolo(0, 9 * moc), s_roll: k.los.kolo(0, 5 * moc), h_yaw: k.los.kolo(0, 10 * moc) }); }
type Lot = "kolana" | "piety" | "jedna" | "rozkrok" | "prosto" | "nozyce";
/** Wyskok: ugięcie, wybicie ze stóp, lot jak rzucony kamień, lądowanie na ugięte nogi. Zwraca chwilę, w której znów stoi. */
function wyskok(k: K, t0: number, h: number, styl: Lot, skret: number, ugiecie = 0.24): number {
  const n = k.zn, tz = t0 + ugiecie, to = tz + 0.13, Ta = 2 * Math.sqrt((2 * h) / 9.81), z0 = 0.03, kon = to + Ta, zg = 0.12 + 0.3 * h, noga = (zn: 1 | -1, z: number, u: number): Poza => { const s = styl === "jedna" ? (zn === n ? "kolana" : "prosto") : styl, g = 0.125 + k.c.rozkrok * 0.5, B = (gx: number, gy: number, l: number, pi: number, kpe = 0): Poza => st(zn, { gx: zn * lin(g, gx, u), gy: lin(-0.13, gy, u), lift: z + lin(0.01, l, u), pitch: lin(36, pi, u), kpe: kpe * u }); return s === "kolana" ? B(0.14, -0.24, 0.34, 20, 40) : s === "piety" ? B(0.11, 0.26, 0.3, 74) : s === "rozkrok" ? B(0.42, -0.12, 0.07, 34) : s === "nozyce" ? B(0.12, zn === n ? -0.36 : 0.28, 0.1, zn === n ? 12 : 56) : B(g, -0.12, 0.015, 46); };
  ust(k, tz, { pz: -zg, ppitch: 15, s_pitch: 9, py: 0.02, ...obie({ lift: 0, w: 0, pitch: 7, kpe: 0 }) }); ust(k, to, { pz: z0, ppitch: 0, s_pitch: -4, py: -0.02, ...obie({ lift: 0, pitch: 38 }) });
  for (const [f, u] of [[0.25, 0.75], [0.5, 1], [0.76, 0.62]] as const) { const z = z0 + h * 4 * f * (1 - f); ust(k, to + Ta * f, { pz: z, pyaw: skret * f, s_yaw: skret * 0.3 * Math.sin(Math.PI * f), ...noga(1, z, u), ...noga(-1, z, u) }); }
  ust(k, kon, { pz: -0.035, pyaw: skret, s_yaw: 0, ppitch: 4, s_pitch: 2, ...obie({ lift: 0, pitch: 20, gy: -0.13, kpe: 0 }, { gx: 0.16 }) }); ust(k, kon + 0.14, { pz: -0.13 - 0.2 * h, ppitch: 13, s_pitch: 9, ...obie({ pitch: 0 }) }); ust(k, kon + 0.4, { pz: -0.02, ppitch: 0, s_pitch: 2 + k.c.garb, pyaw: skret * 0.5 }); return kon + 0.4;
}
/** Taniec: kilka taktów jednego kroku, potem inny; tempo i zamach osoby. */
function taniec(k: K): void {
  const P = k.los.od(0.4, 0.6) / k.c.tempo, A = k.los.od(0.75, 1.25) * k.c.zamach, KR = ["kolysze", "dostawia", "skreca", "pieta"] as const; let i = 0, styl = KR[Math.floor(k.los.n() * 4)], ile = 0; wejscie(k);
  for (let t = k.od + P * 0.8; t < k.do - 0.25; t += P, i++) { if (ile-- <= 0) { styl = KR[Math.floor(k.los.n() * 4)]; ile = 3 + Math.floor(k.los.n() * 4); } const n = i % 2 ? 1 : -1, pz = -0.055 - 0.02 * A, rece = (q: number): void => { for (const zn of zn2) ust(k, t, st(zn, { abd: 34 - 26 * A + zn * n * q * 20, sw: zn * n * 26 * A, el: 84 + zn * n * 14, tw: 0 })); };
    ust(k, t - P * 0.5, { pz: -0.02 });
    if (styl === "kolysze") { ust(k, t, { px: n * 0.06 * A, pz, proll: -n * 8 * A, s_roll: n * 10 * A, pyaw: n * 6, ...stoi(k, 0.05), ...st(-n, { pitch: 16 * A }), h_roll: -n * 5 }); rece(1); }
    else if (styl === "dostawia") { const g = 0.13 + 0.1 * A; ust(k, t - P * 0.45, { ...st(n, { lift: 0.06, pitch: 14 }) }); ust(k, t, { px: n * g * 0.8, pz, proll: -n * 5 * A, s_roll: n * 6 * A, pyaw: n * 5, ...st(n, { gx: n * (g + 0.1), gy: -0.13, lift: 0, pitch: 0 }), ...st(-n, { gx: n * (g - 0.16), gy: -0.1, lift: 0, pitch: 18 }) }); rece(0.6); }
    else if (styl === "skreca") { ust(k, t, { px: 0, pz: pz - 0.03, pyaw: n * 20 * A, s_yaw: -n * 26 * A, proll: 0, s_roll: 0, ...obie({ lift: 0, pitch: 13, gy: -0.13 }, { gx: 0.12 }), L_yaw: 6 + n * 22 * A, R_yaw: -6 + n * 22 * A }); rece(-1); }
    else { ust(k, t, { px: -n * 0.05, pz, proll: n * 4, s_roll: -n * 6 * A, pyaw: -n * 6, ...stoi(k), ...st(n, { gy: -0.31, lift: 0.045, pitch: -19 }) }); rece(0.4); } }
  ust(k, k.do, { px: 0, pz: -0.014, proll: 0, s_roll: 0, pyaw: 0, s_yaw: 0, h_roll: 0, ...stoi(k) }); luzem(k, k.do);
}
/** Siada na ziemi: kuca, podpiera się i opuszcza biodra. `plecy` — kładzie się dalej na plecy. */
function naZiemi(k: K, plecy: boolean): void {
  const a = k.prz(0.85, 1.15), n = k.zn, t1 = k.od + a; wejscie(k); ust(k, k.od + a * 0.5, { pz: -0.52, ppitch: 4, s_pitch: 24, py: 0.05, ...obie({ w: 0, lift: 0, gy: -0.24, pitch: 12, kpe: 30 }, { gx: 0.17, kp: 14 }) });
  const proste = k.los.szansa(0.3), siad: Poza = { px: 0, py: 0.12, pz: -0.9, ppitch: -12, proll: 0, pyaw: 0, s_pitch: 24, stab: 0.6, ...st(n, proste ? { w: 0, gx: n * 0.16, gy: -0.72, lift: 0.1, pitch: -62, kpe: 70, kp: n * 6 } : { w: 0, gx: n * 0.16, gy: -0.42, lift: 0, pitch: 0, kpe: 60, kp: n * 10 }), ...st(-n, { w: 0, gx: -n * 0.17, gy: proste ? -0.6 : -0.34 - 0.16 * k.los.n(), lift: 0, pitch: 0, kpe: 60, kp: -n * 12 }) };
  ust(k, t1, siad); if (!plecy) { for (let t = t1 + 0.7; t < k.do - 0.3; t += k.los.od(0.7, 1.5)) ust(k, t, { s_pitch: 24 + k.los.kolo(2, 9), ppitch: -12 + k.los.kolo(0, 4), s_yaw: k.los.kolo(0, 9), s_roll: k.los.kolo(0, 5), h_yaw: k.los.kolo(0, 12) }); return; }
  const t2 = t1 + k.prz(0.35, 0.55); ust(k, t2, { ...bezRak(LEZY.plecy), px: 0, py: 0.12, ...(k.los.szansa(0.5) ? { L_by: -0.5, L_bz: -0.52, L_kpe: 60, L_pitch: 8 } : {}) }); for (let t = t2 + 0.6; t < k.do - 0.3; t += k.los.od(0.6, 1.3)) ust(k, t, { s_pitch: 6 + k.los.kolo(2, 4), h_yaw: k.los.kolo(0, 18), h_pitch: 18 + k.los.kolo(0, 8), ...(k.los.szansa(0.3) ? { R_by: k.los.od(-0.5, -0.15), R_kpe: 50 } : {}) });
}
/** Kładzie się na brzuchu: kolana, dłonie, klatka. Po skoku w piasek od razu leci. */
function naBrzuch(k: K, skok: boolean): void {
  const B = LEZY.brzuch, nogi: Poza = obie({ w: 1 }); wejscie(k); let t1: number; if (skok) { ust(k, k.od + 0.16, { pz: -0.15, ppitch: 24, s_pitch: 12, ...st(k.zn, { pitch: 42 }) }); ust(k, k.od + 0.3, { pz: -0.12, ppitch: 52, s_pitch: 0, ...nogi, ...obie({ by: 0.34, bz: -0.8, pitch: 52, kpe: 0 }, { bx: 0.11 }) }); ust(k, k.od + 0.44, { pz: -0.4, ppitch: 80, s_pitch: -12, ...obie({ by: 0.26, bz: -0.86 }) }); t1 = k.od + 0.6; }
  else { const a = k.prz(0.95, 1.25); ust(k, k.od + a * 0.35, { pz: -0.5, ppitch: 14, s_pitch: 20, ...nogi, ...obie({ by: 0.42, bz: -0.43, pitch: 74 }, { bx: 0.14 }) }); ust(k, k.od + a * 0.68, { pz: -0.6, ppitch: 58, s_pitch: 8, ...obie({ by: 0.2, bz: -0.6, pitch: 66 }) }); t1 = k.od + a; }
  ust(k, t1, { ...bezRak(B), px: 0, py: 0, s_pitch: skok ? -15 : -7, h_pitch: skok ? -30 : -6, h_yaw: skok ? 0 : k.zn * 24 }); for (let t = t1 + 0.5; t < k.do - 0.25; t += k.los.od(0.45, 1)) ust(k, t, { s_pitch: -7 + k.los.kolo(0, 4), h_yaw: k.zn * 22 + k.los.kolo(0, 14), ...(k.los.szansa(0.45) ? st(k.los.szansa(0.5) ? 1 : -1, { by: k.los.od(0.05, 0.4), bz: -0.78 }) : {}) });
}
/** Ruchy całego ciała, które mają własne nogi i tułów (stanie i chód bierze kto inny). */
const CIALO: Record<string, ((k: K, q: Kontekst) => void) | undefined> = {
  slizgKolana: (k, q) => { const tyl = -k.los.od(12, 30), t1 = klekaj(k, { zejscie: 0.34 / k.c.tempo, styl: "prosto", tyl, glowa: -k.los.od(4, 20), szer: k.los.od(0.13, 0.2) }); naKolanachZyje(k, t1, k.do, tyl, 0.7 + q.sila * 0.5); },
  slizgKrotki: (k, q) => CIALO.slizgKolana!(k, q),
  naKolana: (k, q) => { const tyl = -k.los.od(8, 32), t1 = klekaj(k, { zejscie: k.prz(0.5, 0.75), styl: k.los.szansa(0.25) ? "jedno" : k.los.szansa(0.25) ? "piety" : "prosto", tyl, glowa: -k.los.od(6, 34), szer: k.los.od(0.11, 0.18) }); naKolanachZyje(k, t1, k.do, tyl, 0.8 + q.sila * 0.6); },
  klek: (k) => { const tyl = k.los.od(4, 34), t1 = klekaj(k, { zejscie: k.prz(0.75, 1.1), styl: k.los.szansa(0.4) ? "jedno" : k.los.szansa(0.5) ? "piety" : "prosto", tyl, glowa: k.los.od(12, 32), szer: k.los.od(0.11, 0.17) }); naKolanachZyje(k, t1, k.do, tyl, 0.6); },
  wyskok: (k, q) => { wejscie(k); const t = wyskok(k, k.od + 0.04, k.los.od(0.22, 0.34) + 0.16 * q.sila, LOTY[Math.floor(k.los.n() * 6)], k.los.szansa(0.3) ? k.los.kolo(0, 55) : 0); if (k.do > t) zyj(k, t, k.do, ["px", "ppitch", "proll", "s_roll"]); },
  wyskokPiesc: (k, q) => { wejscie(k); const t = wyskok(k, k.od + 0.04, k.los.od(0.16, 0.26) + 0.14 * q.sila, k.los.szansa(0.6) ? "jedna" : "piety", k.los.kolo(0, 30)); if (k.do > t) zyj(k, t, k.do, ["px", "ppitch", "proll", "s_roll"]); },
  podskoki: (k, q) => { wejscie(k); let t = k.od + 0.02, s = LOTY[Math.floor(k.los.n() * 6)]; while (t < k.do - 0.75) { if (k.los.szansa(0.35)) s = LOTY[Math.floor(k.los.n() * 6)]; t = wyskok(k, t, k.los.od(0.07, 0.17) + 0.09 * q.sila, s, k.los.kolo(0, 24), 0.14) - 0.16; } ust(k, k.do, { pz: -0.014, ppitch: 0, pyaw: 0 }); },
  gwiazda: (k) => { const G = NAGRANE.radoscGwiazda, m = k.los.szansa(0.5), ile = Math.max(2.9, k.do - k.od - 0.2); for (const [t, p] of G.p) if (t > 0.12 || t === 0) ust(k, k.od + 0.12 + (t / G.T) * ile, t === 0 ? {} : m ? lustroPozy(p) : p); },
  taniec: (k) => taniec(k),
  kolyska: (k) => { const P = k.los.od(1.1, 1.7), A = k.los.od(0.7, 1.3), g = k.zn; wejscie(k); ust(k, k.od + 0.4, stoi(k, k.los.od(0.03, 0.09))); for (let t = k.od + 0.5, i = 0; t < k.do - 0.3; t += P / 2, i++) { const n = i % 2 ? 1 : -1; ust(k, t, { px: n * 0.035 * A, pz: -0.03, proll: -n * 4 * A, s_roll: n * 6 * A, s_yaw: n * 9 * A, s_pitch: 8, h_pitch: 18 }); } dlon(k, g, "barki", [-0.06, -0.31, 0.27], [0.75, -0.75, -0.1], { roz: 0.01, dlon: "zlozona", palce: [-1, 0.05, 0.2], wnetrze: [0, 1, -0.25], fala: [0.04 * A, 0.03, 0], hz: 1 / P, faza: 0, czym: "dlon" }); dlon(k, -g, "barki", [-0.02, -0.25, 0.3], [0.75, -0.75, -0.1], { roz: 0.01, dlon: "zlozona", palce: [-1, 0.15, 0.1], wnetrze: [0, 1, -0.3], fala: [-0.04 * A, 0.03, 0], hz: 1 / P, faza: 3.14, czym: "dlon" }); },
  padWPiasek: (k) => naBrzuch(k, true), lezyBrzuch: (k) => naBrzuch(k, false), naPlecach: (k) => naZiemi(k, true), lezyPlecy: (k) => naZiemi(k, true), siad: (k) => naZiemi(k, false),
  przysiad: (k) => { const a = k.prz(0.6, 0.9), n = k.zn, g = k.los.od(0, 1); wejscie(k); przestaw(k, k.od, a * 0.7, n, st(n, { gx: n * 0.17, gy: -0.24 })); ust(k, k.od + a, { px: 0, py: 0.02, pz: -0.56 - 0.06 * g, ppitch: 17, s_pitch: 20 + 8 * g, h_pitch: 2, stab: 0.5, ...st(n, { lift: 0, pitch: 5, kp: n * 20, kpe: 20 }), ...st(-n, { gx: -n * 0.17, gy: -0.1, lift: 0, pitch: 40, kp: -n * 20, kpe: 20 }) }); for (let t = k.od + a + 0.6; t < k.do - 0.3; t += k.los.od(0.7, 1.4)) ust(k, t, { px: k.los.kolo(0, 0.02), pz: -0.58 + k.los.kolo(0, 0.02), s_pitch: 22 + k.los.kolo(0, 6), s_yaw: k.los.kolo(0, 8), h_yaw: k.los.kolo(0, 12) }); },
  /** wstaje z tego, w czym jest: z krzesła nad stopy, z klęku przez jedno kolano, z siadu i leżenia przez podparcie */
  wstaje: (k) => {
    const pz = k.u.start("pz"), pp = k.u.start("ppitch"), T = k.do - k.od, n = k.zn, O = (p: Poza): Poza => (n > 0 ? p : lustroPozy(p)), stan: Poza = { px: 0, py: 0, pz: -0.014, ppitch: 0, proll: 0, pyaw: 0, s_pitch: 2 + k.c.garb, s_yaw: 0, s_roll: 0, h_pitch: k.c.glowa, h_yaw: 0, stab: 1, ...stoi(k) }; wejscie(k); ust(k, k.od + 0.02, {});
    if (pz > -0.34) { ust(k, k.od + T * 0.6, stan); luzem(k, k.od + T * 0.6); return; }
    if (pz > -0.64 && k.u.start("L_w") < 0.5 && k.u.start("R_w") < 0.5) { /* z krzesła albo z kucek: ciężar nad stopy i w górę */ const y = (k.u.start("L_gy") + k.u.start("R_gy")) / 2 + 0.13; ust(k, k.od + T * 0.35, { py: lin(k.u.start("py"), y, 0.55), pz: lin(pz, -0.3, 0.35), ppitch: 30, s_pitch: 22, h_pitch: -12, ...obie({ kpe: 20 }) }); ust(k, k.od + T * 0.72, { py: y * 0.9, pz: -0.12, ppitch: 9, s_pitch: 8, h_pitch: 0 }); ust(k, k.do, { ...stan, py: y, L_gy: k.u.start("L_gy"), R_gy: k.u.start("R_gy") }); luzem(k, k.do); return; }
    const lezy = Math.abs(pp) > 45, siedzi = !lezy && pz < -0.74; if (lezy && pp < 0) ust(k, k.od + T * 0.24, O({ py: 0.02, pz: -0.84, ppitch: -38, s_pitch: 30, h_pitch: 6, L_w: 1, L_by: -0.5, L_bz: -0.44, L_kpe: 40, R_w: 1, R_by: -0.42, R_bz: -0.38, R_kpe: 50, L_abd: 14, L_sw: 50, L_el: 16, R_abd: 30, R_sw: -40, R_el: 50 })); if (lezy && pp > 0) ust(k, k.od + T * 0.28, O({ pz: -0.6, ppitch: 62, s_pitch: 0, h_pitch: -16, L_w: 1, L_by: -0.1, L_bz: -0.6, L_pitch: 62, L_kpe: 14, R_w: 1, R_by: 0, R_bz: -0.72, R_pitch: 58, L_abd: 24, L_sw: -76, L_el: 18, R_abd: 24, R_sw: -76, R_el: 18 }));
    if (siedzi || (lezy && pp < 0)) ust(k, k.od + T * (lezy ? 0.42 : 0.28), O({ px: 0.05, pz: -0.66, ppitch: -2, proll: 10, s_pitch: 30, L_w: 1, L_bx: 0.16, L_by: -0.02, L_bz: -0.44, L_pitch: 50, L_kpe: 10, L_kp: 30, R_w: 0, R_gx: -0.14, R_gy: -0.3, R_lift: 0, R_pitch: 0, R_kpe: 20, L_abd: 20, L_sw: 42, L_el: 8, R_abd: 30, R_sw: -34, R_el: 40 }));
    ust(k, k.od + T * 0.58, O({ ...KLEK, L_abd: 38, L_sw: -10, L_el: 30, R_abd: 30, R_sw: -46, R_el: 58 })); ust(k, k.od + T * 0.8, O({ px: 0, py: -0.11, pz: -0.19, ppitch: 20, s_pitch: 16, stab: 0.8, L_w: 0, L_gx: 0.13, L_gy: 0.14, L_lift: 0.02, L_pitch: 44, L_kp: 4, R_kpe: 0, L_sw: 6, R_sw: -14, L_el: 28, R_el: 34 })); ust(k, k.od + T * 0.91, O({ py: -0.08, pz: -0.07, ppitch: 8, s_pitch: 8, L_gy: -0.08, L_lift: 0.05, L_pitch: 18 })); ust(k, k.do, stan); luzem(k, k.do);
  },
  uklon: (k) => { const d = k.do - k.od, g = k.los.od(0.75, 1.15), a = Math.min(0.6, d * 0.33), b = Math.min(d - 0.5, a + k.los.od(0.25, 0.7)); wejscie(k); ust(k, k.od + 0.25, stoi(k, -0.03)); ust(k, k.od + a, { ppitch: 36 * g, s_pitch: 34 * g, py: 0.11, pz: -0.05, h_pitch: 14 }); ust(k, k.od + b, { ppitch: 35 * g, s_pitch: 33 * g, py: 0.11 }); ust(k, k.od + b + 0.45, { ppitch: 0, s_pitch: 0, py: 0, pz: -0.014, h_pitch: -4 }); },
};
/** czynności ludzi przy linii i przy koledze: którym ruchem ciała je pokazać */ const JAK: Record<string, string> = { "obok:skokLawki": "podskoki", "obok:stoiRadosny": "stoiDumnie", "obok:stoiZawiedziony": "stoiZgaszony", "obok:kucaPrzyLinii": "przysiad", "obok:wskazujeUstawienie": "pobudza", "obok:wolaDoDruzyny": "pobudza", "obok:nerwyNaLawce": "stoiZgaszony", "obok:siada": "stoiZgaszony", "z:pociesza": "stoiZgaszony", "z:mowiCos": "pobudza", "z:czekaZRekami": "stoiDumnie", bezRadosci: "stoiZgaszony" };
const LOTY: readonly Lot[] = ["kolana", "piety", "jedna", "rozkrok", "prosto", "nozyce"];
interface Kontekst { sila: number; znak: -1 | 0 | 1 }
/** Stoi: nogi jak w czekaniu, tułów i barki pokazują emocję — wypięta klatka albo opuszczone barki i głowa. */
const POSTAWA: Record<string, (k: K, q: Kontekst, o: Odcinek) => void> = {
  stoiDumnie: (k) => { const a = k.prz(0.4, 0.7); ust(k, k.od + a, { s_pitch: -k.los.od(4, 11), h_pitch: -k.los.od(2, 12), L_bark: -2, R_bark: -2, L_barkp: -8, R_barkp: -8, s_yaw: k.los.kolo(0, 8) }); zyj(k, k.od + a, k.do, ["s_pitch", "s_yaw"]); },
  stoiZgaszony: (k, q) => { const a = k.prz(0.7, 1.2), m = 0.6 + 0.6 * q.sila; ust(k, k.od + a, { s_pitch: k.c.garb + k.los.od(7, 17) * m, h_pitch: k.los.od(12, 30) * m, L_bark: -4, R_bark: -4, L_barkp: 9 * m, R_barkp: 9 * m, s_yaw: k.los.kolo(0, 9) }); zyj(k, k.od + a, k.do, ["s_pitch", "s_yaw"]); for (let t = k.od + a + k.los.od(1, 2); t < k.do - 0.6; t += k.los.od(1.2, 2.6)) ust(k, t, { h_pitch: k.los.od(6, 30) * m, h_yaw: k.los.kolo(0, 20), h_roll: k.los.kolo(0, 6) }); },
  zlosc: (k, q) => { /* tupie, wymachuje ręką, odwraca głowę */ const n = k.zn, m = 0.7 + 0.5 * q.sila; for (let t = k.od + 0.25; t < k.do - 0.5; t += k.los.od(0.8, 1.4)) { ust(k, t, { s_pitch: -3, s_yaw: n * 12 * m, h_pitch: -6 }); ust(k, t + 0.22, { s_pitch: 15 * m, s_yaw: -n * 14 * m, h_pitch: 10 }); } ust(k, k.do, { s_pitch: 4 + k.c.garb, s_yaw: 0, h_pitch: 2 }); },
  pobudza: (k, q) => { const P = k.los.od(0.6, 0.95); for (let t = k.od + 0.3, i = 0; t < k.do - 0.3; t += P / 2, i++) ust(k, t, { s_pitch: i % 2 ? 12 * (0.6 + 0.6 * q.sila) : 1, h_pitch: i % 2 ? 4 : -7, s_yaw: k.los.kolo(0, 12) }); ust(k, k.do, { s_pitch: 2 + k.c.garb, h_pitch: 0 }); },
  odwraca: (k) => { const n = k.zn, a = k.prz(0.5, 0.8); ust(k, k.od + a, { s_yaw: n * k.los.od(22, 40), h_yaw: n * k.los.od(18, 42), s_pitch: k.c.garb + 7, h_pitch: k.los.od(4, 20) }); zyj(k, k.od + a, k.do - 0.3, ["s_pitch", "s_yaw"]); ust(k, k.do, { h_yaw: 0 }); },
  inne: (k, q, o) => { const a = k.prz(0.5, 0.9); ust(k, k.od + a, { s_pitch: k.c.garb * 0.6 + (o.pochyl * 180) / Math.PI, s_yaw: (o.skret * 180) / Math.PI, h_pitch: q.znak < 0 ? k.los.od(4, 16) : k.los.kolo(0, 6) }); zyj(k, k.od + a, k.do, ["s_pitch", "s_yaw"]); },
};

// ——— RĘCE ———
const czesc = (id: string): C => RECE.find((q) => q.id === id)!, PIESC = new Set(["piesc", "piescGora", "muskuly", "lezyPiescGora"]), CHWYT = new Set(["lornetka", "rekawice", "notes", "aparat", "kamera", "butelka", "mikrofon"]);
/** wnętrze dłoni i palce przy rękach wyciągniętych: [palce, wnętrze] w osiach (na zewnątrz, w górę, do przodu) */ const KU: Record<string, [W3, W3]> = { szeroko: [[1, 0.15, 0.2], [0, 0.35, 1]], szerokoWysoko: [[0.55, 0.85, 0.1], [-0.25, 0, 1]], pytanie: [[0.5, 0.1, 0.85], [0, 1, -0.1]], spokojnie: [[0, 0.1, 1], [0, -1, 0.1]], machanie: [[0.1, 1, 0.05], [0, 0, 1]], przepraszam: [[0, 1, 0.15], [0, -0.1, 1]], doPrzodu: [[-0.1, 0.2, 1], [-0.5, 0.6, 0]], serce: [[-0.5, 0.8, 0.15], [-0.7, 0, -0.7]], serceNadGlowa: [[-0.85, 0.35, 0], [0, -1, 0]], niebo: [[0, 1, 0.05], [-0.3, 0, 1]], spalony: [[0, 1, 0.1], [-1, 0, 0]], ziemia: [[0.1, 0, 1], [0, -1, 0]], zaSoba: [[0.3, 0, -1], [0, -1, 0]], lezyRozrzucone: [[1, 0.1, 0], [0, 0, 1]], kamera: [[-0.3, 0.9, 0.3], [-1, 0, 0]] };
/** Jedna ręka z układacza → dłoń na swoim miejscu. Kształt dłoni i ułożenie palców z czekania tam, gdzie dłoń leży na ciele. */
function poloz(k: K, zn: 1 | -1, r: Reka, obieTakie: boolean): void {
  const o = { doj: [r.doj, r.doj * 1.3] as [number, number], ...(r.fala ? { fala: [r.fala[0], r.fala[1], r.fala[2]] as W3, hz: r.fala[3] } : {}) }, cz = (p: W3, lok: W3, palce: W3, x: Parameters<typeof dlon>[5] = {}) => dlon(k, zn, "czaszka", p, lok, { roz: 0.006, czym: "dlon", dlon: "otwarta", palce, ...o, ...x });
  switch (r.id) {
    case "luzno": case "opuszczona": case "lezyPrzyCiele": luzem(k, k.od + 0.25, zn); return;
    case "biodro": naBiodrze(k, zn, k.los.z(BIODRO, (q) => q.w)!); return;
    case "naGlowie": cz([k.los.od(70, 102), k.los.od(1.825, 1.85), 0], [1, 0.35, 0.2], [-0.55, 0.35, -0.75]); towarzyszy(k, zn, { bark: 9 }); return;
    case "czolo": cz([6, 1.805, 0], [0.8, 0, 0.6], [-1, 0.2, 0]); return;
    case "twarz": cz([obieTakie ? 20 : 26, obieTakie ? 1.735 : 1.69, 0], [0.55, -0.9, 0.4], [-0.35, 0.95, 0]); return;
    case "kark": cz([136, 1.683, 0], [0.62, 0.38, 0.68], [-0.9, -0.54, -0.3]); towarzyszy(k, zn, { bark: 9, przechyl: 4 }); return;
    case "ucho": cz([98, 1.735, 0.012], [0.9, 0.1, 0.5], [0.25, 1, 0.25], { dlon: "zlozona" }); ust(k, (k.od + k.do) / 2, { s_roll: zn * k.los.od(4, 11), h_roll: -zn * k.los.od(2, 8) }); return;
    case "palecDoUst": dlon(k, zn, "czaszka", [3, 1.668, 0.004], [0.6, -0.9, 0.35], { roz: 0.003, czym: "palce", dlon: "wskazuje", palce: [-0.12, 1, 0], ...o }); return;
    case "sen": cz([58, 1.66, 0.006], [0.5, -0.9, 0.3], [-0.3, 0.9, -0.3], { dlon: "zlozona" }); ust(k, (k.od + k.do) / 2, { h_roll: zn * 20, h_pitch: 6 }); return;
    case "lezyTwarz": case "lezyPodCzolem": cz([12, 1.76, 0], [1, 0.2, 0.2], [-0.9, 0.35, 0]); return;
    case "lezyNaGlowie": cz([84, 1.835, 0], [1, 0.3, 0.1], [-0.5, 0.4, -0.7]); return;
    case "calus": { const m = k.od + Math.min(0.9, (k.do - k.od) * 0.45), f = (m - k.od) / (k.do - k.od); dlon(k, zn, "czaszka", [8, 1.655, 0.003], [0.6, -0.9, 0.35], { roz: 0.004, czym: "palce", dlon: "zlozona", palce: [-0.4, 0.9, 0], do: f, doj: [0.3, 0.4] }); dlon(k, zn, "barki", [0.32, 0.08, 0.5], [0.5, -0.8, -0.2], { roz: 0.05, dlon: "otwarta", palce: [0.3, 0.5, 0.8], wnetrze: [0, 0.9, 0.4], od: f, doj: [0.28, 0.4] }); return; }
    case "herb": dlon(k, zn, "tulow", [zn > 0 ? k.los.od(18, 30) : -k.los.od(16, 30), 1.35, 0], [0.8, -0.6, 0.15], { roz: 0.01, czym: "dlon", dlon: k.los.szansa(0.3) ? "piesc" : "otwarta", palce: [-1, 0.35, 0], ...o, fala: [0, 0, 0.02], hz: k.los.od(1.6, 3) }); return;
    case "kolana": dlon(k, zn, "udo", [k.los.kolo(12, 12), 0.655, 0], [0.75, 0.25, -0.6], { roz: 0.01, dlon: "otwarta", palce: [-0.55, -0.55, 0.3], ...o }); return;
    case "kieszen": dlon(k, zn, "tulow", [64, 1.05, -0.004], [1, 0.05, -0.6], { roz: 0.006, czym: "dlon", dlon: "zlozona", palce: [-0.1, -0.85, 0.5], ...o }); return;
    case "machniecie": { const t = k.od + k.los.od(0.1, 0.35); ust(k, k.od + 0.02, {}); ust(k, t + 0.28, st(zn, { abd: -8, sw: -52, el: 74, bark: 6 })); ust(k, t + 0.52, st(zn, { abd: 42, sw: 12, el: 10, bark: -2 })); luzem(k, t + 1, zn); return; }
    case "muskuly": dlon(k, zn, "barki", [0.37, 0.24, 0.04], [1, -0.15, 0.05], { roz: 0.02, dlon: "piesc", palce: [-0.35, 1, 0], ...o }); towarzyszy(k, zn, { bark: 5, przod: -5 }); return;
    case "piescGora": dlon(k, zn, "barki", r.p as W3, r.lok as W3, { ...o, dlon: "piesc" }); towarzyszy(k, zn, { bark: 12 }); return;
    case "naBarku": dlon(k, zn, "cel", [0, 0, 0], r.lok as W3, { roz: 0.01, cel: zn > 0 ? "barkL" : "barkP", dlon: "otwarta", czym: "dlon", palce: [-0.4, -0.35, 0.85], wnetrze: [0, -1, -0.2], ...o }); towarzyszy(k, zn, { bark: 6, przod: 10 }); return;
  }
  const q = KU[r.id], cel = r.kotw === "cel"; dlon(k, zn, r.kotw, r.p as W3, r.lok as W3, { roz: 0.004, ...o, ...(r.cel ? { cel: r.cel } : {}), dlon: PIESC.has(r.id) ? "piesc" : CHWYT.has(r.id) ? "chwyt" : r.id === "niebo" || (cel && k.los.szansa(0.75)) ? "wskazuje" : r.id === "serce" ? "zlozona" : "otwarta", ...(q ? { palce: q[0], wnetrze: q[1] } : {}) }); if (r.p[1] > 0.2 && r.kotw === "barki") towarzyszy(k, zn, { bark: 6 + r.p[1] * 12 });
}
/** Obie ręce: pary, które robią coś razem (oklaski, splecione, założone, złożone dłonie), i każda osobno. */
function polozRece(k: K, l: Reka | undefined, p: Reka | undefined): void {
  if (!l || !p) return; const razem = l.id === p.id ? l.id : ""; if (razem === "brawa") { czesc("brawa").daj(k); return; } if (razem === "zaPlecami" || razem === "rekawice") { czesc(razem === "rekawice" ? "opaska" : razem).daj(k); return; } if (razem === "zalozone") { czesc("skrzyzowane").daj(k); return; }
  if (razem === "modlitwa") { const g = k.zn, y = k.los.od(-0.2, -0.08); luzem(k, k.od + 0.01); dlon(k, g, "barki", [0.012, y, 0.23], [0.8, -0.65, -0.1], { roz: 0.004, dlon: "zlozona", palce: [-0.1, 0.96, 0.22], wnetrze: [-1, 0, 0], czym: "dlon" }); dlon(k, -g, "dlon", [180, 0.52, 0.003], [0.8, -0.65, -0.1], { roz: 0.002, dlon: "zlozona", skret: k.los.od(2, 9), czym: "dlon", od: 0.04 }); return; }
  poloz(k, 1, l, !!razem); poloz(k, -1, p, !!razem);
}

// ——— WZROK ———
const ZIEMIA = (l: Los): W3 => [l.kolo(0, 0.5), -l.od(0.7, 1.7), 0], PUNKT: Record<string, (l: Los) => W3> = { ziemia: ZIEMIA, przed: (l) => [l.kolo(0, 3), -12, l.od(1, 2)], niebo: (l) => [l.kolo(0, 3), -5, l.od(9, 16)] };
/** Nie wpatruje się w jeden punkt: główny cel z przerwami na coś innego. */
function patrzy(los: Los, glowny: string, T: number, znak: number): Spojrzenie[] { const L: Spojrzenie[] = [], inne = znak < 0 ? ["ziemia", "przed", "tablica", "kolega"] : ["trybuny", "kolega", "przed", "lawka"]; const daj = (t: number, n: string, s: number): void => { L.push({ od: t, cel: PUNKT[n] ? PUNKT[n](los) : n, sila: s }); }; for (let t = 0, i = 0; t < T - 0.2; i++) { const g = i % 2 === 0; daj(t, g ? glowny : inne[Math.floor(los.n() * inne.length)], los.od(0.75, 1)); t += g ? los.od(1.4, 3.6) : los.od(0.5, 1.2); } return L; }

export interface ZlecenieEmocji { odc: Odcinek; /** ile trwa [s] */ T: number; sila: number; znak: -1 | 0 | 1; syt: Sytuacja; start: Poza; rece?: { l: Uchwyt[]; r: Uchwyt[] } }
/** Ruch ciała na jeden odcinek partytury: stoi, klęczy, skacze, tańczy, siada, kładzie się. */
export function ulozEmocje(z: ZlecenieEmocji, los: Los, c: Cechy): { ruch: Ruch; uklad: string } {
  const o: Odcinek = JAK[z.odc.ruch] ? { ...z.odc, ruch: JAK[z.odc.ruch] } : z.odc, { T } = z, q: Kontekst = { sila: z.sila, znak: z.znak }, cale = CIALO[o.ruch], t: readonly [number, number] = [T, T], pochylony = o.ruch === "pochylony" || o.l?.id === "kolana" || o.pr?.id === "kolana";
  const nogi: C[] = cale ? [{ id: o.ruch, grupa: "nogi", waga: 1, czas: t, daj: (k) => cale(k, q) }] : NOGI.filter((n) => ["ciezar", "rowno", "szeroko", "wykrok", ...(z.znak > 0 ? ["palce", "drepcze"] : ["skrzyznie"])].includes(n.id)).map((n) => ({ ...n, kiedy: undefined }));
  const tulow: C[] = cale ? [] : [{ id: "postawa", grupa: "tulow", waga: 1, czas: t, daj: (k) => { k.u.trzymaj(k.od, k.od + 0.02, ["s_pitch", "s_yaw"]); (POSTAWA[o.ruch] ?? POSTAWA.inne)(k, q, o); if (pochylony) k.dolu(k.od + 0.7, k.do - 0.7, k.do, k.los.od(22, 34), k.los.od(0.06, 0.1)); } }], R: C = { id: `${o.l?.id ?? "-"}+${o.pr?.id ?? "-"}`, grupa: "rece", waga: 1, czas: t, daj: (k) => { const pozno = /slizg|klek|naKolana|siad|lezy|naPlecach|padW|przysiad/.test(o.ruch) ? Math.min(0.55, T * 0.3) : 0; /* najpierw schodzi na ziemię, potem dłonie idą na miejsce */ polozRece(pozno ? { ...k, od: k.od + pozno } : k, o.l, o.pr); } };
  const w = zloz(los.n().toString(36) + o.ruch, T, [...nogi, ...tulow, ...(o.l && o.pr && o.ruch !== "taniec" && o.ruch !== "kolyska" ? [R] : [])], GRUPY, c, z.syt, { start: z.start, rece: z.rece, drobne: drobneCzekania(c, z.syt) }); w.ruch.wzrok = patrzy(los, o.patrz, T, z.znak); if (/lezy|naPlecach|padW/.test(o.ruch)) w.ruch.lezy = true; return { ruch: w.ruch, uklad: `${o.ruch}|${R.id}` };
}
/** Ręce i wzrok na odcinek, na którym ktoś idzie albo biegnie krokami na żywo (chod.ts). Czasy liczone od `t0`. */
export function receWDrodze(o: Odcinek, T: number, t0: number, syt: Sytuacja, los: Los, c: Cechy): { rece: { l: Uchwyt[]; r: Uchwyt[] }; wzrok: Spojrzenie[] } { const rece = { l: [] as Uchwyt[], r: [] as Uchwyt[] }, k: K = { u: new Uklad(), los, c, s: syt, od: 0, do: T, zn: los.szansa(0.5) ? 1 : -1, rece, wzrok: [], prz: (a, b) => los.od(a, b) / c.tempo, dolu: () => undefined }; polozRece(k, o.l, o.pr); for (const s of ["l", "r"] as const) for (const u of rece[s]) { u.od += t0; u.do += t0; } return { rece, wzrok: patrzy(los, o.patrz, T, 0).map((w) => ({ ...w, od: w.od + t0 })) }; }
