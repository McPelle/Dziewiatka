// 2.4.0: DŁONIE. Klipy ruchu prawie nigdy nie ruszają palcami (zostają w pozie modelu: rozstawione o 33° i proste), więc ułożenie dłoni liczymy tu, po mikserze.
// Dotąd każda dłoń miała jedno ułożenie, za mocno zgięte (mały palec 70° w środkowym stawie) i z rozstawionymi palcami — wyglądała jak szpony.
// WZÓR: Neff, Seidel, „Modeling Relaxed Hand Shape for Character Animation” (AMDO 2006, tabela 2): dłoń rozluźniona bez ciążenia — nasada ok. 40°, staw środkowy ok. 50°, końcowy ok. 35°;
// ta sama dłoń zwisająca w dół — ok. 20°, 25° i 3–12°, bo ciążenie ją prostuje. Dlatego zgięcie zależy od tego, jak dłoń jest zwrócona: przy udzie palce są prawie proste, w biegu ze zgiętym
// łokciem półzamknięte. Ręka uniesiona nad łokieć to gest — dłoń otwarta. Rozrzut między ludźmi z DNA. Klipy, które same zginają palce (pięść, chwyt szalika), zostają bez zmian.
import * as THREE from "three";
import type { Rig } from "./pilkarzModel";
import type { ReceLawki } from "./receNaLawce";

const PALCE = ["index", "middle", "ring", "pinky"] as const, ST = Math.PI / 180;
/** Jedno ułożenie dłoni. `p`: dla palców od wskazującego do małego — odchylenie od osi dłoni (+ ku kciukowi), zgięcie nasady, stawu środkowego i końcowego [°]; `k`: kierunek śródręcza kciuka
 *  (ku stronie kciuka, ku palcom, ku wnętrzu dłoni), zgięcie jego dwóch dalszych stawów i skręt opuszką ku palcom [°]. Razem 22 liczby. */
export type Uklad = Float32Array;
export const uklad = (p: [number, number, number, number][], k: [number, number, number, number, number, number?]): Uklad => { const u = new Float32Array(22); p.forEach((q, f) => q.forEach((v, j) => { u[f * 4 + j] = v * ST; })); const l = Math.hypot(k[0], k[1], k[2]); u.set([k[0] / l, k[1] / l, k[2] / l, k[3] * ST, k[4] * ST, (k[5] ?? 0) * ST], 16); return u; };
/** rozluźniona bez ciążenia (pomiar) i zwisająca (pomiar; u małego palca między pomiarem a zwykłą kaskadą, w której zgina się najmocniej) */
const LUZNA = uklad([[-4, 40, 50, 35], [0, 42, 50, 38], [2, 42, 50, 38], [4, 34, 47, 40]], [0.52, 0.70, 0.49, 24, 22]), ZWISA = uklad([[-3, 18, 20, 5], [0, 21, 25, 7], [1.5, 23, 28, 8], [2.5, 21, 27, 10]], [0.46, 0.80, 0.39, 18, 16]);
/** MODEL (zdjęcia z meczów): gest uniesioną ręką; dłoń na udzie, ramieniu albo w kieszeni; na biodrze (kciuk w górę, wzdłuż pasa); sygnał sędziego prostą dłonią i palcem wskazującym; brawa; bramkarz w gotowości i w locie; dłonie na piłce (aut) */
const OTWARTA = uklad([[2, 7, 13, 7], [-1, 6, 13, 7], [-5, 7, 14, 7], [-10, 9, 16, 8]], [0.70, 0.64, 0.32, 8, 6]), OPARTA = uklad([[-1, 12, 17, 8], [0, 14, 19, 9], [-1, 15, 20, 9], [-3, 15, 20, 10]], [0.72, 0.62, 0.31, 10, 8]), BIODRO = uklad([[1, 21, 26, 14], [0, 23, 28, 15], [-2, 24, 29, 15], [-5, 24, 29, 16]], [0.88, 0.42, 0.22, 8, 6]),
  UDO = uklad([[-1, 9, 9, 6], [0, 9, 10, 6], [0, 9, 10, 6], [-2, 9, 10, 7]], [0.62, 0.74, 0.26, 8, 6]), KOLANO = uklad([[1, 14, 19, 11], [0, 14, 20, 11], [-2, 15, 21, 12], [-5, 16, 22, 12]], [0.74, 0.60, 0.30, 10, 10]), SYGNAL = uklad([[-2, 4, 7, 4], [0, 4, 7, 4], [1, 4, 7, 4], [1, 5, 8, 5]], [0.52, 0.80, 0.30, 8, 6]), WSKAZUJE = uklad([[0, 4, 7, 4], [1, 50, 66, 36], [2, 58, 74, 40], [3, 60, 74, 40]], [0.34, 0.64, 0.68, 34, 26]), BRAWA = uklad([[-3, 6, 9, 5], [0, 6, 9, 5], [1, 6, 9, 5], [1, 7, 10, 5]], [0.56, 0.78, 0.28, 8, 8]),
  BRAMKARZ = uklad([[6, 9, 17, 10], [-3, 8, 17, 10], [-10, 9, 18, 10], [-18, 12, 20, 11]], [0.80, 0.50, 0.33, 10, 10]), NA_PILCE = uklad([[7, 12, 22, 14], [-4, 12, 22, 14], [-12, 13, 23, 14], [-20, 14, 24, 14]], [0.80, 0.42, 0.43, 10, 14]);

export interface Reka { /** kości palców w układzie dłoni: oś dłoni, ku kciukowi, ku wnętrzu, oś rozstawienia */ dl: THREE.Vector3; kc: THREE.Vector3; wn: THREE.Vector3; osR: THREE.Vector3; /** pozycja modelu: odchylenie i zgięcia palców, kierunek i zgięcia kciuka */ b: Uklad; /** ułożenie z poprzedniej klatki */ st: Uklad; jest: boolean }
export interface DlonieRig { k: THREE.Bone[]; bind: THREE.Quaternion[]; /** wynik miksera */ zap: THREE.Quaternion[]; /** oś zgięcia stawu w jego układzie (chwyty: srodkiPirotechniczne3d) */ os: THREE.Vector3[]; reka: (THREE.Bone | undefined)[]; r: Reka[];
  /** cechy osoby: napięcie palców, kaskada ku małemu [rad], rozstaw [rad], kciuk bliżej dłoni, zamknięcie w sprincie, prostowanie nadgarstka, faza drobnych ruchów */ nap: number; kas: number; roz: number; kc: number; spr: number; nad: number; faza: number; /** czas klatki i czas osoby [s] */ dt: number; t: number; /** na czym leżą dłonie: biodro, kieszeń albo układ rąk siedzącego (pilkarzModel, receNaLawce) */ na?: "biodro" | "kieszen" | ReceLawki; /** przedmiot w dłoni (lewa, prawa): palce na nim zaciśnięte, dopóki jest widoczny (chwyty.ts) */ chwyt: ({ u: Uklad; ob?: THREE.Object3D } | undefined)[] }
/** Kciuk w pięści i w chwycie: w poprzek palców, na ich środkowych członach (klipy go nie ruszają). */
const KCIUK_PIESC = uklad([[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], [0.25, 0.59, 0.77, 56, 48]);
/** Statystyka kosztu (tester / studio): łączny czas [ms] i liczba wywołań. */
export const statDloni = { ms: 0, n: 0 };

const _y = new THREE.Vector3(), _z = new THREE.Vector3(), _g = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _cel = new Float32Array(22);
/** Zgięcie stawu w pozie modelu: o ile oś następnej kości odchyla się ku wnętrzu dłoni (obrót wokół lokalnej osi X). */
const zgiecieBind = (q: THREE.Quaternion) => { _y.set(0, 1, 0).applyQuaternion(q); return Math.atan2(_y.z, _y.y); };
export function przygotujDlonie(korzen: THREE.Object3D, h0: number, kosci: Record<string, THREE.Bone | undefined>): DlonieRig | undefined {
  const k: THREE.Bone[] = [];
  for (const s of ["l", "r"]) for (const f of ["thumb", ...PALCE]) for (const j of [1, 2, 3]) { const b = korzen.getObjectByName(`${f}_0${j}_${s}`) as THREE.Bone | undefined; if (!b) return undefined; k.push(b); }
  const bind = k.map((b) => b.quaternion.clone()), u = (n: number) => (((h0 >>> n) ^ (h0 >>> (n + 11))) % 1000) / 1000, kat = (v: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3) => Math.atan2(v.dot(b), v.dot(a));
  const r = [0, 15].map((b0): Reka => { const wsk = k[b0 + 3].position, sr = k[b0 + 6].position, maly = k[b0 + 12].position, wn = new THREE.Vector3().crossVectors(wsk, maly).normalize(); if (_z.set(0, 0, 1).applyQuaternion(bind[b0 + 6]).dot(wn) < 0) wn.negate(); // oś Z palca wskazuje wnętrze dłoni
    const dl = sr.clone().addScaledVector(wn, -sr.dot(wn)).normalize(), kc = wsk.clone().sub(maly); kc.addScaledVector(wn, -kc.dot(wn)); kc.addScaledVector(dl, -kc.dot(dl)).normalize(); const b = new Float32Array(22);
    for (let f = 0; f < 4; f++) { const i = b0 + 3 + f * 3, v = new THREE.Vector3(0, 1, 0).applyQuaternion(bind[i]); b[f * 4] = kat(v, dl, kc); b[f * 4 + 1] = Math.asin(Math.max(-1, Math.min(1, v.dot(wn)))); b[f * 4 + 2] = zgiecieBind(bind[i + 1]); b[f * 4 + 3] = zgiecieBind(bind[i + 2]); }
    const v = new THREE.Vector3(0, 1, 0).applyQuaternion(bind[b0]); b.set([v.dot(kc), v.dot(dl), v.dot(wn), zgiecieBind(bind[b0 + 1]), zgiecieBind(bind[b0 + 2])], 16);
    return { dl, kc, wn, osR: new THREE.Vector3().crossVectors(dl, kc).normalize(), b, st: new Float32Array(22), jest: false }; });
  return { k, bind, zap: bind.map((q) => q.clone()), os: k.map(() => new THREE.Vector3(1, 0, 0)), reka: [kosci.hand_l, kosci.hand_r], r, nap: 0.86 + u(3) * 0.32, kas: (u(7) - 0.4) * 9 * ST, roz: (u(11) - 0.45) * 6 * ST, kc: u(13), spr: 0.05 + u(15) * 0.4, nad: 0.62 + u(17) * 0.23 /* ręka zwisająca swobodnie: nadgarstek prawie prosty (do ok. 15°) */, faza: u(5) * 6.28, dt: 1, t: 0, chwyt: [] };
}
const waga = (r: Rig, n: string) => r.akcje[n]?.getEffectiveWeight() ?? 0, doLiczby = (c: Uklad, u: Uklad, w: number) => { for (let i = 0; i < 22; i++) c[i] += (u[i] - c[i]) * w; }, plynnie = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function ulozKciuk(d: DlonieRig, R: Reka, b0: number, u: Uklad, w: number): void {
  _y.set(0, 0, 0).addScaledVector(R.kc, u[16]).addScaledVector(R.dl, u[17]).addScaledVector(R.wn, u[18]).normalize(); _z.set(0, 1, 0).applyQuaternion(d.bind[b0]); const t = (b0 ? u[21] : -u[21]) / 2; d.k[b0].quaternion.slerp(_q.setFromUnitVectors(_z, _y).multiply(d.bind[b0]).multiply(_q2.set(0, Math.sin(t), 0, Math.cos(t))), w);
  for (let j = 1; j < 3; j++) { const a = (u[18 + j] - R.b[18 + j]) / 2; d.k[b0 + j].quaternion.slerp(_q.copy(d.bind[b0 + j]).multiply(_q2.set(Math.sin(a), 0, 0, Math.cos(a))), w); }
}
/** Ułożenie dłoni po mikserze. Gdy klip sam zgina palce (środkowe stawy ponad 60° od pozy modelu) — bez zmian, między 40° a 60° płynne przejście. */
export function ulozDlonie(r: Rig, d: DlonieRig): void {
  const jed = r.jednorazowa, wS = jed ? 0 : waga(r, "sprint") + 0.35 * waga(r, "trucht"), wB = jed ? (/^parada/.test(jed) ? 1 : 0) : waga(r, "bramkarzGotowy"), wlasne = !!jed && !d.na && /Skrzyz|Smutny/.test(jed); // skrzyżowane ręce i splecione dłonie ułożył klip
  const styl: Uklad | null = d.na === "biodro" ? BIODRO : d.na === "kieszen" || (jed && /rzyStole|^podpis|^slucha/.test(jed)) ? OPARTA : jed === "klaszcze" ? BRAWA : jed === "aut" ? NA_PILCE : null, gest = !styl && jed && /^(sedzia(?!Gwizdek|Kartka|Bieg|Rozgrzewka)|asystent(?!Bieg)|futsal|trenerDyryguje|wolaPilke)/.test(jed) ? (/Var|^wolaPilke/.test(jed) || (jed.startsWith("trener") && d.kc < 0.55) ? WSKAZUJE : SYGNAL) : null, lawka = d.na && d.na !== "biodro" && d.na !== "kieszen" ? d.na : undefined;
  for (let s = 0; s < 2; s++) {
    const b0 = s * 15, R = d.r[s], rk = d.reka[s]; let suma = 0;
    for (let f = 1; f <= 4; f++) { const i = b0 + f * 3 + 1, a = d.bind[i], b = d.k[i].quaternion; suma += 2 * Math.acos(Math.min(1, Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w))); }
    const ch = d.chwyt[s], trz = ch && (!ch.ob || ch.ob.visible) ? ch.u : undefined, sr = suma / 4, w = trz ? 1 : wlasne && sr > 0.35 ? 0 : Math.max(0, Math.min(1, (1.047 - sr) / 0.349)), wP = plynnie(0.9, 1.2, sr);
    if (wP > 0 && !trz) ulozKciuk(d, R, b0, KCIUK_PIESC, wP);
    if (w <= 0.001) { R.jest = false; continue; }
    const bq = rk ? r.bind?.get(rk) : undefined; if (rk && bq && !r.naBiodrach) rk.quaternion.slerp(bq, d.nad * w); // nadgarstek w osi przedramienia (w staniu i biegu); na biodrach dłoń ułożona do boku (receNaBiodrach)
    // ciążenie w układzie dłoni: 1 — zwisa i ciężar palców je prostuje, 0 — dłoń pozioma, kciukiem do góry, poniżej zera — ciężar palców je zgina
    _q.identity(); for (let o: THREE.Object3D | null = rk ?? null; o; o = o.parent) _q.premultiply(o.quaternion); _g.set(0, -1, 0).applyQuaternion(_q.invert()); const dol = _g.dot(R.dl), c = _cel;
    if (trz) c.set(trz); else if (lawka) c.set(lawka === "kolana" || (lawka === "mieszane" && s === 1) ? KOLANO : UDO); else if (styl) c.set(styl);
    else { c.set(LUZNA); doLiczby(c, ZWISA, Math.max(-0.25, Math.min(1, dol - 1.19 * _g.dot(R.wn)))); // 1,19 = ctg 40° (średnie zgięcie palca)
      const zyw = Math.sin(d.t * 0.63 + d.faza) * 0.03 + Math.sin(d.t * 1.7 + d.faza * 2.3 + s * 1.9) * 0.016; // dłoń żywej osoby nie stoi jak odlew
      for (let f = 0; f < 4; f++) { const q = f * 4, ka = (f - 1.5) * 0.5; c[q] += d.roz * (1.5 - f) * 0.67; for (let j = 1; j < 4; j++) c[q + j] = Math.max(0.02, c[q + j] * d.nap + d.kas * ka * (j === 2 ? 1 : 0.5) + d.spr * wS * (j === 2 ? 1 : 0.65) + zyw * (j === 2 ? 1 : 0.4) * (1 + ka * 0.4)); }
      c[16] += 0.1 * (0.5 - d.kc); c[17] += 0.08 * (d.kc - 0.5); c[19] += d.spr * wS * 0.6; c[20] += d.spr * wS * 0.5;
      doLiczby(c, OTWARTA, plynnie(0.15, 0.65, -dol) * (1 - Math.min(1, wS))); if (gest) doLiczby(c, gest, 1 - plynnie(0.6, 0.9, dol)); /* tylko ręka, która wskazuje — druga wisi swobodnie */ }
    if (wB > 0 && !trz) doLiczby(c, BRAMKARZ, Math.min(1, wB));
    if (R.jest) doLiczby(R.st, c, 1 - Math.exp(-d.dt / 0.11)); else { R.st.set(c); R.jest = true; } const u = R.st; // palce dochodzą do nowego ułożenia w ok. 0,2 s
    for (let f = 0; f < 4; f++) { const i = b0 + 3 + f * 3, q = f * 4; _q.setFromAxisAngle(R.osR, u[q] - R.b[q]).multiply(d.bind[i]); for (let j = 0; j < 3; j++) { const a = (u[q + 1 + j] - R.b[q + 1 + j]) / 2; if (j) _q.copy(d.bind[i + j]); d.k[i + j].quaternion.slerp(_q.multiply(_q2.set(Math.sin(a), 0, 0, Math.cos(a))), w); } }
    ulozKciuk(d, R, b0, u, w);
  }
}
