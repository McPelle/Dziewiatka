// Realizacja powtórek w meczu: widok z kamery sędziego i licznik prędkości strzału po golu oraz krótkie powtórki w przerwie w grze — wielka
// obrona, groźne pudło i słupek, faul z kartką, spalony z linią. Klatki, kopnięcia i upadki są z zapisu, niczego się tu nie losuje na nowo.
// Realia: linię spalonego, licznik i kamerę sędziego ma tylko pełna realizacja (Ekstraklasa, puchary, kadra); krótkie powtórki także 1. i 2. liga
// i transmisje związku; streamy klubowe i nagrania telefonem pokazują samą powtórkę gola.
import * as THREE from "three";
import { oprawaRozgrywek } from "../../../../src/engine/realizmMeczu/oprawaRozgrywek";
import type { MeczLive } from "../../../../src/engine/meczNaZywo";
import type { StanGry } from "../../../../src/engine/types";
import { nowaKlatka, type BuforPowtorki, type KlatkaPowtorki } from "../../../../src/ui/mecz3d/powtorka";
import type { KadrPowtorki, OdcinekUjecia } from "../../../../src/ui/mecz3d/powtorkaKamery";
import { HX, HZ } from "../gra/model";
import { UJECIE_SEDZIEGO, widokSedziego, type CialoSedziego, type Widok } from "./widokSedziego";

/** Co i kiedy powtórzyć — wybiera silnik (odgrywaczGra), pokazuje scena w najbliższej przerwie w grze. Położenia w układzie boiska silnika. */
export interface ZleceniePowtorki { r: "obrona" | "pudlo" | "slupek" | "faul" | "spalony"; /** chwila kluczowa */ t: number; /** chwila strzału */ tS?: number; kto: string; ofiara?: string; x: number; z: number; kmh?: number; /** spalony: linia przedostatniego obrońcy, miejsce napastnika w chwili podania i różnica */ linia?: number; nap?: number; cm?: number }
type Kadr = KadrPowtorki & { rol?: number };
interface Wejscie { bufor: BuforPowtorki; f: number; ciala: Iterable<string>; sedzia: (t: number) => CialoSedziego | null }
const UJ = { faul: "faulBlisko", spalony: "liniaSpalonego" } as const, FPS = 60;
const gl = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); }, kl = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export class RealizacjaPowtorek {
  private widok: Widok | null = null; private zl: ZleceniePowtorki | null = null; private f = 1; private iStrz = -1; private kmh = 0; /** odległość strzału od środka bramki */ private metry = 0; /** powtórka gola: linia bramki, miejsce strzału, klatka gola, kąt obiektywu */ private xB = HX; private strz: [number, number] = [0, 0]; private iGol = -1; private fovD = 20; private iK = 0; private poz: [number, number, number] = [0, 0, 0]; private cel: [number, number, number] = [0, 0, 0];
  private licznik: HTMLElement | null = null; private linie: { g: THREE.Group; szary: THREE.Mesh; lin: THREE.Mesh; nap: THREE.Mesh } | null = null; private poziom: "tv" | "lekka" | "gol";
  constructor(private s: StanGry, private m: MeczLive, private scena: THREE.Scene, private rodzic: HTMLElement | null) { let r = "telefon"; try { r = oprawaRozgrywek(s, m).realizacja; } catch { /* mecz spoza rozgrywek */ } this.poziom = r === "tv" ? "tv" : r === "tv_lekka" || r === "stream_zpn" ? "lekka" : "gol"; }

  /** Powtórka gola: dokłada widok sędziego i przygotowuje licznik prędkości strzału. */
  gol(plan: OdcinekUjecia[], w: Wejscie & { pierwszy: number; ostatni: number; strzal: number; gol: number; kmh?: number }) {
    this.zl = null; this.f = w.f; this.iStrz = w.strzal; this.kmh = this.poziom === "gol" ? 0 : w.kmh ?? 0; { const a = nowaKlatka(w.bufor); w.bufor.odczyt(Math.min(w.bufor.licznik - 1, w.gol), a); const xB = Math.sign(a.pilka[0] || 1) * HX; w.bufor.odczyt(Math.max(w.bufor.pierwszy, w.strzal), a); this.metry = Math.hypot(xB - a.pilka[0], a.pilka[2]); this.xB = xB; this.strz = [a.pilka[0], a.pilka[2]]; this.iGol = w.gol; } this.widok = widokSedziego(plan, { ...w, s: this.s, m: this.m, zawsze: !!(globalThis as { __widokSedziego?: boolean }).__widokSedziego });
  }
  /** Krótka powtórka ze zlecenia silnika. `null` — ta realizacja jej nie pokazuje albo brakuje nagrania. */
  krotka(zl: ZleceniePowtorki | null | undefined, w: Wejscie): { plan: OdcinekUjecia[]; xBramki: number; zGolu: number; ostatni: number } | null {
    if (!zl || this.poziom === "gol" || (zl.r === "spalony" && this.poziom !== "tv")) return null; const B = w.bufor, ost = B.licznik - 1, nr = (t: number) => { const n = B.numerCzasu(t); return n >= 0 ? n : -1; }, k = nr(zl.t); if (k < 0) return null; const s = zl.tS !== undefined ? nr(zl.tS) : -1, cz = (x: number) => Math.round(x * FPS);
    this.zl = zl; this.f = w.f; this.widok = null; this.iK = k; this.iStrz = s; this.kmh = zl.kmh ?? 0; this.metry = 0; if (s >= 0 && (zl.r === "obrona" || zl.r === "pudlo" || zl.r === "slupek")) { const a = nowaKlatka(B); B.odczyt(s, a); this.metry = Math.hypot(Math.sign(zl.x * w.f || 1) * HX - a.pilka[0], a.pilka[2]); } const xB = Math.sign(zl.x * w.f || 1) * HX, od = (n: number) => Math.max(B.pierwszy + 1, n), d = (n: number) => Math.min(ost, n); let o: OdcinekUjecia;
    if (zl.r === "faul") { o = { uj: UJ.faul as never, od: od(k - cz(1.05)), do: d(k + cz(0.95)), tempo: 0.65, wolno: 0.35, klucz: k }; this.kameraFaulu(k, w); }
    else if (zl.r === "spalony") o = { uj: UJ.spalony as never, od: od(k - cz(0.9)), do: d(k + cz(0.55)), tempo: 0.7, wolno: 0.13, klucz: k };
    else o = { uj: zl.r === "obrona" ? "pilkaWSiatce" : "zaBramka", od: od((s >= 0 ? s : k - cz(0.8)) - cz(0.45)), do: d(k + cz(zl.r === "obrona" ? 0.9 : 0.45)), tempo: 0.7, wolno: 0.32, klucz: k };
    return o.do - o.od < cz(0.5) ? null : { plan: [o], xBramki: xB, zGolu: zl.z * w.f, ostatni: ost };
  }
  /** Faul z bliska: kamera nisko, z tej strony, z której nikt nie zasłania. */
  private kameraFaulu(k: number, w: Wejscie) {
    const kla = nowaKlatka(w.bufor), z = this.zl!, x = z.x * w.f, y = z.z * w.f; w.bufor.odczyt(k, kla); let naj = 1e9; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, px = x + Math.sin(a) * 8.5, pz = y + Math.cos(a) * 8.5; let q = Math.cos(a) > 0 ? 0 : 0.25; if (Math.abs(px) > 54 || Math.abs(pz) > 36) q += 0.8;
      for (const id of w.ciala) { if (id === z.kto || id === z.ofiara) continue; const c = kla.cialo(id); if (!c) continue; const ex = c[0] - px, ez = c[2] - pz, wz = -(ex * Math.sin(a) + ez * Math.cos(a)), bok = Math.abs(ex * Math.cos(a) - ez * Math.sin(a)); if (wz > -0.6 && wz < 8 && bok < 0.9) q += 1.2 - bok; } if (q < naj) { naj = q; this.poz = [px, 1.15, pz]; } }
    this.cel = [x, 0.75, y];
  }
  /** Własny kadr ujęcia albo `null` — zwykła kamera powtórki (powtorkaKamery.ts). */
  kadr(uj: string, i: number, k: KlatkaPowtorki, bok: number, dt: number, ciecie: boolean): Kadr | null {
    if (uj === UJECIE_SEDZIEGO) return this.widok?.kadr(i) ?? null; const z = this.zl; if (!z) return uj === "wysokoZBoku" ? this.dzwig(i, k, bok, dt, ciecie) : null;
    if (uj === UJ.faul) { const a = k.cialo(z.ofiara ?? ""), b = k.cialo(z.kto), x = a && b ? (a[0] * 2 + b[0]) / 3 : a?.[0] ?? this.cel[0], y = a && b ? (a[2] * 2 + b[2]) / 3 : a?.[2] ?? this.cel[2], g = ciecie ? 1 : 1 - Math.exp(-dt * 4); this.cel[0] += (x - this.cel[0]) * g; this.cel[2] += (y - this.cel[2]) * g; return { poz: this.poz, cel: [this.cel[0], 0.75, this.cel[2]], fov: 27 }; }
    if (uj === UJ.spalony) { const x = (z.linia ?? z.x) * this.f, zn = z.z * this.f, y0 = kl(zn * 0.75, -26, 26); return { poz: [x, 10.5, y0 + (bok || 1) * 28], cel: [x + Math.sign(x) * 0.4, 0, y0 + (bok || 1) * 1.5], fov: 25 }; }
    return null;
  }
  /** Pierwsza powtórka gola z dźwigu z boku przy polu karnym: od strzelca do bramki. Kamera jedzie za akcją i opada, a kadr obejmuje piłkę i bramkę, więc zwęża się razem z lotem. Liczby: MODEL. */
  private dzwig(i: number, k: KlatkaPowtorki, bok: number, dt: number, ciecie: boolean): Kadr {
    const q = Math.max(0.42, HX / 52.5), sx = Math.sign(this.xB) || 1, p = k.pilka, w = gl(((i - this.iStrz) / Math.max(20, this.iGol - this.iStrz) + 0.5) / 1.8), d0 = Math.abs(this.xB - this.strz[0]), dX = kl(d0 * (0.75 - 0.4 * w) + 6 * q, 7 * q, 30 * q);
    this.poz = [this.xB - sx * dX, (12.5 - 4.5 * w) * q, this.strz[1] * 0.5 * (1 - 0.6 * w) + (bok || 1) * 25 * q];
    const g = 0.3 + 0.25 * w, c = [p[0] + (this.xB - sx * 1.5 - p[0]) * g, kl(p[1] * 0.6, 0.9, 2.4), p[2] * (1 - g)], a = ciecie ? 1 : 1 - Math.exp(-dt * 4); for (let j = 0; j < 3; j++) this.cel[j] += (c[j] - this.cel[j]) * a;
    const W = kl(2 * Math.max(Math.abs(p[0] - this.cel[0]), Math.abs(this.xB + sx * 2 - this.cel[0])) + 6 * q, 13 * q, 36 * q), D = Math.hypot(this.poz[0] - this.cel[0], this.poz[1] - this.cel[1], this.poz[2] - this.cel[2]), asp = this.rodzic?.clientHeight ? this.rodzic.clientWidth / this.rodzic.clientHeight : 2.1, f = kl((360 / Math.PI) * Math.atan(W / (2 * Math.max(1, asp) * D)), 9, 34); this.fovD += (f - this.fovD) * (ciecie ? 1 : 1 - Math.exp(-dt * 3));
    return { poz: [...this.poz], cel: [...this.cel], fov: this.fovD };
  }
  /** Ujęcie „na bramkarza”: kamera przed bramką stoi tam, skąd widać bramkę — nie za plecami obrońców. */
  naBramke(uj: string, i: number, w: { bufor: BuforPowtorki; xBramki: number; zGolu: number; pilka: readonly [number, number, number]; ciala: Iterable<string> }, dt: number, ciecie: boolean): Kadr | null {
    if (uj !== "pilkaWSiatce") return null; const sx = Math.sign(w.xBramki) || 1, xB = w.xBramki, zc = kl(w.zGolu, -3.1, 3.1);
    if (ciecie || !this.front) { const kla = nowaKlatka(w.bufor), ids = [...w.ciala], n0 = Math.floor(i); let naj = 1e9, p: [number, number, number] = [xB - sx * 13, 1.3, zc * 0.25]; for (const [d, y] of [[13, 1.3], [13, 2.4], [10.5, 1.4], [15, 3.6], [11, 3.2]] as const) for (const bz of [0, 2.5, -2.5, 5, -5, 7.5, -7.5]) { const px = xB - sx * d, pz = zc * 0.25 + bz; let q = Math.abs(bz) * 0.05 + (y - 1.3) * 0.12 + Math.abs(d - 13) * 0.05; for (const k of [0, 20, 40, 60]) { const n = Math.min(w.bufor.licznik - 1, n0 + k); w.bufor.odczyt(n, kla); for (const id of ids) { const c = kla.cialo(id); if (!c || Math.abs(c[0]) > Math.abs(xB) - 2.2) continue; const dx = xB - px, dz = zc * 0.6 - pz, L = Math.hypot(dx, dz), ex = c[0] - px, ez = c[2] - pz, wz = (ex * dx + ez * dz) / L, b = Math.abs(ex * dz - ez * dx) / L, gora = y + ((1.2 - y) * wz) / L; if (wz > -0.4 && wz < L - 2 && b < 0.4 + wz * 0.09 && gora < 1.95) q += (wz < 5 ? 1.4 : 0.5) * (1 - b / (0.4 + wz * 0.09)); } } if (q < naj) { naj = q; p = [px, y, pz]; } } this.front = p; this.cel = [xB, 1.1, zc * 0.45]; }
    const c = [xB + (w.pilka[0] - xB) * 0.15, kl(w.pilka[1], 0.9, 1.9), zc * 0.35 + w.pilka[2] * 0.15], a = ciecie ? 1 : 1 - Math.exp(-dt * 3); for (let j = 0; j < 3; j++) this.cel[j] += (c[j] - this.cel[j]) * a; return { poz: this.front, cel: [this.cel[0], this.cel[1], this.cel[2]], fov: 22 };
  }
  private front: [number, number, number] | null = null;
  podpis(uj: string): string { return uj === UJECIE_SEDZIEGO ? "WIDOK SĘDZIEGO" : uj === UJ.spalony && this.zl?.cm ? `SPALONY · ${this.zl.cm < 100 ? `${this.zl.cm} CM` : `${(this.zl.cm / 100).toFixed(1).replace(".", ",")} M`}` : "POWTÓRKA"; }
  /** Co klatkę: licznik km/h (liczba rośnie od uderzenia) i linia spalonego. `uj` null — nie ma powtórki. */
  klatka(uj: string | null, i: number) {
    const u = uj && uj !== UJECIE_SEDZIEGO && uj !== UJ.spalony && uj !== UJ.faul && this.kmh > 0 && this.iStrz >= 0 && (uj !== "zaBramka" || !!this.zl) && (uj !== "pilkaWSiatce" || !!this.zl) ? (i - this.iStrz) / FPS : -1;
    if (u >= 0) { const L = (this.licznik ??= this.nowyLicznik()); if (L) { L.style.opacity = "1"; (L.firstChild as HTMLElement).textContent = String(Math.round(this.kmh * (1 - Math.pow(1 - Math.min(1, u / 0.3), 3)))); const od = L.lastChild as HTMLElement; od.style.display = this.metry > 0 ? "flex" : "none"; (od.firstChild as HTMLElement).textContent = String(Math.round(this.metry)); } } else if (this.licznik) this.licznik.style.opacity = "0";
    const sp = uj === UJ.spalony && !!this.zl; if (sp) this.linie ??= this.noweLinie(); const G = this.linie; if (!G) return; G.g.visible = sp; if (!sp) return; const z = this.zl!, x = (z.linia ?? z.x) * this.f, xn = (z.nap ?? x / this.f) * this.f, sx = Math.sign(x) || 1, w = gl(1 - (Math.abs(i - this.iK) / FPS - 0.12) / 0.16);
    const L = Math.max(0.5, HX - Math.abs(x)); G.szary.scale.set(L, 1, 1); G.szary.position.set(x + (sx * L) / 2, 0.03, 0); G.lin.position.set(x, 0.045, 0); G.nap.position.set(xn, 0.05, 0); (G.szary.material as THREE.MeshBasicMaterial).opacity = 0.55 * w; (G.lin.material as THREE.MeshBasicMaterial).opacity = 0.95 * w; (G.nap.material as THREE.MeshBasicMaterial).opacity = 0.9 * w;
  }
  private nowyLicznik(): HTMLElement | null {
    if (!this.rodzic || typeof document === "undefined") return null; const e = document.createElement("div"), a = document.createElement("span"), b = document.createElement("span"); e.setAttribute("data-testid", "licznik-strzalu"); a.textContent = "0"; b.textContent = "km/h";
    e.style.cssText = "position:absolute;left:50%;bottom:13%;transform:translateX(-50%);display:flex;align-items:baseline;gap:6px;padding:4px 14px 5px;background:rgba(10,20,34,0.82);border-bottom:3px solid #f4c430;border-radius:5px;color:#fff;font-family:inherit,system-ui,sans-serif;pointer-events:none;opacity:0;transition:opacity .18s;z-index:5"; a.style.cssText = "font-size:26px;font-weight:900;font-variant-numeric:tabular-nums;min-width:48px;text-align:right"; b.style.cssText = "font-size:12px;font-weight:800;letter-spacing:1px;color:#f4c430"; const c = document.createElement("div"), m = document.createElement("span"), n = document.createElement("span"); c.setAttribute("data-testid", "odleglosc-strzalu"); c.style.cssText = "align-items:baseline;gap:6px;margin-left:8px;padding-left:12px;border-left:1px solid rgba(255,255,255,0.3)"; m.style.cssText = a.style.cssText; m.style.minWidth = "30px"; n.style.cssText = b.style.cssText; n.textContent = "m"; c.append(m, n); e.append(a, b, c); this.rodzic.appendChild(e); return e;
  }
  private noweLinie() {
    const g = new THREE.Group(), pl = (w: number, kolor: number) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, 2 * HZ), new THREE.MeshBasicMaterial({ color: kolor, transparent: true, opacity: 0, depthWrite: false, fog: false })); q.rotation.x = -Math.PI / 2; q.frustumCulled = false; g.add(q); return q; };
    const szary = pl(1, 0x5d646c), lin = pl(0.14, 0xf4c430), nap = pl(0.1, 0xe8353f); szary.renderOrder = 6; lin.renderOrder = nap.renderOrder = 7; g.name = "linia-spalonego"; this.scena.add(g); return { g, szary, lin, nap };
  }
}
