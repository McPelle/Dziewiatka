// WARSTWA PÓZ: ruch złożony na żywo (silnik/ruch) na postaci z meczu. Zaczyna się z pozy, w której ciało jest w tej klatce, stoi w miejscu kontaktu z piłką (a nie jedzie z postacią), a na końcu oddaje ciało biegowi.
// Działa po mikserze animacji, po stylu biegu i przed stopami na podłożu (stopyNaPodlozu), więc but, piasek i nierówności liczą się tak samo jak w klipach.
import * as THREE from "three";
import type { Postac } from "../../../../src/ui/three/zawodnik3d";
import type { Rig } from "../../../../src/ui/three/pilkarzModel";
import { CialoPoz, pustaPoza, type Gdzie } from "../ruch/cialoPoz";
import { kopiaRuchu, L0, NR, poza, R0, ST, type Poza, type Ruch } from "../ruch/pozy";
import { cechy, Los, type Cechy } from "../ruch/skladacz";
import { ulozUderzenie, type Uderzenie } from "../ruch/uderzenia";
import { ulozWstawanie } from "../ruch/wstawanie";
import { planPostaci, ulozTrik, wTorze } from "../ruch/triki";
import type { ZlecRuchu } from "../ruch/zlecenie";
import { przyZapomnieniu } from "./koniecSceny";
import { powierzchniaOsoby } from "./powierzchniaOsoby";
import type { RigZPoz } from "./stopyNaPodlozu";

interface Stan { cialo: CialoPoz; c: Cechy; nr: string; zl: ZlecRuchu | null; ruch: Ruch | null; /** ruch uderzenia przed dosunięciem do piłki: każda nowa zapowiedź piłki liczy się od niego, więc przesunięcia się nie sumują */ wzor: Ruch | null; ud: Uderzenie | null; /** gdzie według ruchu jest teraz ciało [w lewo, do tyłu] względem miejsca ruchu; null — jedzie z postacią */ droga: ((t: number) => [number, number]) | null; /** miejsce ruchu w świecie */ ax: number; az: number; ak: number; t: number; w: number; koniec: number; pilka: THREE.Vector3; f: number; /** do czego ostatnio dosunięto stopę */ dop: THREE.Vector3; g0: [number, number, number] }
const stany = new WeakMap<Rig, Stan>(), W = pustaPoza(), V = new THREE.Vector3(), M = new THREE.Matrix4(), TAU = Math.PI * 2; /** pomiar i porównania (narzędzia) */ export const statWarstwy = { wlaczona: true, n: 0, ms: 0, ostatni: "", brak: 0 }; if (typeof window !== "undefined") (window as unknown as { __statWarstwy?: typeof statWarstwy }).__statWarstwy = statWarstwy;
przyZapomnieniu((p) => { const r = (p as Postac).rig; if (r) stany.delete(r); });
/** promień piłki [m] */ const R_PILKI = 0.11, kat = (x: number) => x - TAU * Math.round(x / TAU), ODEJSCIE = 0.2, gladko = (x: number) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };

/** Poza w układzie postaci → w układzie miejsca ruchu (x w lewo, y do tyłu). `dx`, `dy` — gdzie postać stoi względem tego miejsca, `k` — o ile jest obrócona [°]. */
function przenies(p: Poza, dx: number, dy: number, k: number, y: number): Poza { const C = Math.cos((k * Math.PI) / 180), S = Math.sin((k * Math.PI) / 180), q: Poza = { ...p }, obr = (x: number, b: number): [number, number] => { /* y studia do tyłu: obrót w lewo */ const z = -b; return [x * C + z * S + dx, -(-x * S + z * C) + dy]; }; [q.px, q.py] = obr(p.px ?? 0, p.py ?? 0); q.pz = (p.pz ?? 0) + y; q.pyaw = (p.pyaw ?? 0) + k; q.h_yaw = (p.h_yaw ?? 0) + k; for (const s of ["L", "R"] as const) if ((p[`${s}_w`] ?? 0) < 0.5) { [q[`${s}_gx`], q[`${s}_gy`]] = obr(p[`${s}_gx`] ?? 0, p[`${s}_gy`] ?? 0); q[`${s}_yaw`] = (p[`${s}_yaw`] ?? 0) + k; q[`${s}_lift`] = Math.max(0, (p[`${s}_lift`] ?? 0) + y); } return q; }

function zacznij(p: Postac, r: Rig, s: Stan, zl: ZlecRuchu, f: number): void {
  const g = p.g, sk = g.scale.y || 1, start = s.cialo.odczytaj(0.16); s.nr = zl.nr; s.zl = zl; s.koniec = -1; s.w = 1; s.ax = zl.x * f; s.az = zl.z * f; s.ak = Math.atan2(zl.hx * f, zl.hz * f); if (!start) { s.ruch = null; return; }
  const D = doMiejsca(s, g.position.x, g.position.z, sk), p0 = przenies(start.poza, D[0], D[1], (kat(g.rotation.y - s.ak) * 180) / Math.PI, g.position.y / sk - (p.g.userData.podloze3d ?? 0)), los = new Los(zl.nr);
  if (zl.co === "wstaje") { const w = ulozWstawanie(zl.rodzaj as "plecy", zl.T, los, s.c, { start: p0, rece: start.rece, zmecz: zl.zmecz }); s.ruch = w.ruch; s.ud = null; s.droga = null; statWarstwy.ostatni = w.uklad; }
  else if (zl.co === "trik" && zl.plan) { const P = planPostaci(zl.plan, sk), u = ulozTrik(P, los, s.c, { start: p0, rece: start.rece, R: R_PILKI / sk }); s.ruch = u.ruch; s.ud = null; s.droga = (t) => { const q = wTorze(P, t); return [q[0], -q[1]]; }; let b = 0; for (const d of u.dotyki) if (d.d.t > zl.t + 0.02) b = Math.max(b, s.cialo.dopasuj(u.ruch, d.d, V.set(d.cel[0], d.cel[2], -d.cel[1]), { okno: 0.09 })); statWarstwy.brak = b; statWarstwy.ostatni = u.uklad; }
  else { const b = pilkaMiejsca(s, zl, f, sk), u = ulozUderzenie({ rodzaj: zl.rodzaj, noga: zl.noga, t: zl.tK, pilka: b.p, kier: b.k, sila: zl.sila, v: zl.v / sk, start: p0, rece: start.rece }, los, s.c); s.wzor = u.ruch; s.ruch = u.ruch; s.ud = u; s.droga = (t) => [0, u.tor(t)]; s.dop.set(9, 9, 9); dosunStope(s); statWarstwy.ostatni = u.uklad; }
}
/** Punkt boiska w układzie miejsca ruchu: [w lewo, do tyłu] w metrach modelu. */
const doMiejsca = (s: Stan, x: number, z: number, sk: number): [number, number] => { const dx = (x - s.ax) / sk, dz = (z - s.az) / sk, C = Math.cos(s.ak), S = Math.sin(s.ak); return [dx * C - dz * S, -(dx * S + dz * C)]; };
function pilkaMiejsca(s: Stan, zl: ZlecRuchu, f: number, sk: number): { p: [number, number, number]; k: [number, number, number] } { const q = doMiejsca(s, zl.pilka[0] * f, zl.pilka[2] * f, sk), C = Math.cos(s.ak), S = Math.sin(s.ak), kx = zl.kier[0] * f, kz = zl.kier[2] * f; return { p: [q[0], q[1], zl.pilka[1] / sk], k: [kx * C - kz * S, -(kx * S + kz * C), zl.kier[1]] }; }
function dosunStope(s: Stan): void { const u = s.ud; if (!u) return; V.set(u.cel[0], u.cel[2], -u.cel[1]); if (V.distanceTo(s.dop) < 0.008) return; s.dop.copy(V); if (s.wzor) s.ruch = u.ruch = kopiaRuchu(s.wzor); statWarstwy.brak = s.cialo.dopasuj(u.ruch, u.dotyk, V); }

/** Co klatkę, po ustawieniu miejsca postaci. Zwraca true, gdy ciało prowadzi ta warstwa (klipu nie trzeba). `f` — odbicie układu boiska w obrazie. */
export function ruchZPoz(p: Postac, zl: ZlecRuchu | null, f: number, dt: number, pilka: THREE.Vector3): boolean {
  const r = p.rig; if (!r || !statWarstwy.wlaczona) return false; let s = stany.get(r);
  if (!s) { if (!zl) return false; const d = p as unknown as { d?: { id?: string; wzrost?: number; waga?: number; wiek?: number } }, cialo = new CialoPoz(r, powierzchniaOsoby(r)); if (!cialo.gotowe) return false; s = { cialo, c: cechy({ id: zl.nr.split("|")[0], wzrost: d.d?.wzrost ? d.d.wzrost / 100 : undefined, waga: d.d?.waga, wiek: d.d?.wiek }), nr: "", zl: null, ruch: null, wzor: null, ud: null, droga: null, ax: 0, az: 0, ak: 0, t: 0, w: 0, koniec: -1, pilka: new THREE.Vector3(), f: 1, dop: new THREE.Vector3(9, 9, 9), g0: [0, 0, 0] }; stany.set(r, s); const prev = r.poMikserze, st = s; r.poMikserze = (q) => { prev?.(q); if (st.w > 0 && st.ruch) naloz(q, p, st); }; }
  s.pilka.copy(pilka); s.f = f; const sk = p.g.scale.y || 1;
  if (zl) { if (zl.nr !== s.nr) zacznij(p, r, s, zl, f); else if (s.ud && zl.t < zl.tK - 0.02) { /* piłka i ciało lecą trochę inaczej, niż zapowiadały: miejsce ruchu zostaje, stopa idzie za piłką */ s.zl = zl; const b = pilkaMiejsca(s, zl, f, sk), k = b.k, R = 0.11; s.ud.cel = [b.p[0] - k[0] * R, b.p[1] - k[1] * R, b.p[2] - k[2] * R]; dosunStope(s); } s.t = zl.t; s.zl = zl; s.koniec = -1; s.w = 1; return !!s.ruch; }
  if (s.w > 0 && s.ruch) { /* oddaje ciało biegowi: miejsce ruchu jedzie z postacią */ if (s.koniec < 0) { s.koniec = 0; s.g0 = [p.g.position.x, p.g.position.z, p.g.rotation.y]; } else { s.ax += p.g.position.x - s.g0[0]; s.az += p.g.position.z - s.g0[1]; s.g0 = [p.g.position.x, p.g.position.z, p.g.rotation.y]; } s.koniec += dt; s.t += dt; s.w = 1 - gladko(s.koniec / ODEJSCIE); if (s.w <= 0.001) { s.w = 0; s.ruch = null; s.ud = null; s.droga = null; s.nr = ""; (r as RigZPoz).stopyZPoz = undefined; } } return false;
}
const gdzie = (p: Postac, s: Stan): Gdzie => (n, out) => { const zl = s.zl; if (n === "pilka") out.copy(s.pilka); else if (zl?.co === "trik") { const d = n === "przed" ? 12 : 2.5; if (n !== "przed" && n !== "rywal") return null; const k = zl.plan?.kat ?? 0, C = Math.cos(k), S = Math.sin(k); out.set((zl.x + (zl.hx * C + zl.hz * S) * d) * s.f, 1.3, (zl.z + (zl.hz * C - zl.hx * S) * d) * s.f); } else if (n === "cel" && zl) out.set((zl.pilka[0] + zl.kier[0] * 20) * s.f, 1.2, (zl.pilka[2] + zl.kier[2] * 20) * s.f); else return null; return out.applyMatrix4(M); };
function naloz(r: Rig, p: Postac, s: Stan): void {
  const t0 = performance.now(), g = p.g, sk = g.scale.y || 1; g.updateWorldMatrix(true, false); r.korzen.updateWorldMatrix(true, false); M.copy(r.korzen.matrixWorld).invert(); const a = g.rotation.y, C = Math.cos(a), S = Math.sin(a), dx = (s.ax - g.position.x) / sk, dz = (s.az - g.position.z) / sk; poza(s.ruch!, Math.min(s.t, s.ruch!.T), W);
  /* ciało jedzie z silnikiem: o ile odjechało od zapowiedzi, o tyle przesuwa się tułów i noga w powietrzu; stopa na podłożu zostaje */ if (s.droga && s.koniec < 0 && s.zl && !s.ruch!.lezy) { const D = doMiejsca(s, g.position.x, g.position.z, sk), q = s.droga(s.t), ex = Math.max(-0.4, Math.min(0.4, D[0] - q[0])), ey = Math.max(-0.6, Math.min(0.6, D[1] - q[1])), u = s.ud && s.t < s.ud.t ? gladko(Math.min(1, (s.ud.t - s.t) / 0.12)) : 1; W[NR.px] += ex * u; W[NR.py] += ey * u; for (const o of [L0, R0]) { const f = Math.min(1, W[o + ST.lift] / 0.05) * u; W[o + ST.gx] += ex * f; W[o + ST.gy] += ey * f; } }
  s.cialo.uloz(W, { waga: s.w, ruch: s.ruch!, t: s.t, gdzie: gdzie(p, s), miejsce: { x: dx * C - dz * S, z: dx * S + dz * C, kat: kat(s.ak - a), y: -(g.position.y / sk - (p.g.userData.podloze3d ?? 0)) } }); const st = (r as RigZPoz).stopyZPoz ?? [null, null], h = (o: number) => (W[o + ST.w] < 0.4 ? Math.max(0, W[o + ST.lift]) : null); st[0] = h(L0); st[1] = h(R0); (r as RigZPoz).stopyZPoz = s.w > 0.5 ? st : undefined; statWarstwy.n++; statWarstwy.ms += performance.now() - t0;
}
