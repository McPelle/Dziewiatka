// Nowy silnik meczu: stan i przebieg gry. Wynik powstaje na boisku — z fizyki piłki i ciał (rdzeń projektu), umiejętności, decyzji SI
// i poleceń gracza. Bez grafiki i bez domknięć w stanie (zapis w trakcie meczu = zwykły JSON). Przepisy: IFAB 2026/27.
// Decyzje: siBezPilki.ts (ustawienie, krycie, pressing), siPilka.ts (zawodnik z piłką), siBramkarz.ts, gracz.ts (sterowanie).
import { krokPomocy } from "./polecenia";
import { NARUSZENIA_KARNEGO, skutekNaruszenia, type NaruszenieKarnego, type WynikKopniecia } from "../../../../src/engine/przepisyIfab";
import { CEL_NA_MECZ, SYTUACJE_NA_MECZ } from "../../../../src/engine/przepisyIfab/sytuacje";
import { NAMYSL, odlicza, zaDlugo } from "./odliczanie";
import { kolizje, krokCiala, obrocKu, wyskok } from "../../../../src/ui/mecz3d/rdzen/ciala";
import { celuj, kopia, krokPilki, nowaPilka, predkosc, R, type V3, type WarunkiLotu } from "../../../../src/ui/mecz3d/rdzen/pilka";
import { G as GRAW, nawierzchnia } from "../../../../src/ui/mecz3d/rdzen/stale";
import { BY, BZ, bladZagrania, czasDo, czasGora, H, HX, HZ, KARNY, kl, KOLO, lin, Los, podanieZiemia, POLE_KARNE, POLE_KARNE_Z, rampa, STROJ, STYL_ZWYKLY, um, xG, znak, type Cialo, type P2, type Strona, type Styl, type Umiejetnosci } from "./model";
import { doskok, ruchBezPilki } from "./siBezPilki";
import { decyzjaZPilka, kierunekPrzyjecia, wykonawcaSfg, zagranieWznowienia, zPierwszej } from "./siPilka";
import { ruchBramkarza, rekceBramkarza } from "./siBramkarz";
import { krokGracza, type Wejscie } from "./gracz";
import { dlKroku, doNogi, FAZA, krokRuchu, przewidz, zerujRuch } from "./ruch";
import { akcjaSlizgu, leciPoPodcieciu, odLezacego, odLezacegoRywala, ODSTEP_SERII, pozniSlizg, vSlizgu, type Slizg } from "./pomoc";
import { NT, StanMeczu, type Akcja, type LosKarnego, type Plan, type RodzajWzn, type Rozbieg, type Wzn, type Zaw } from "./stan";

export * from "./stan";
export interface OpcjeGry2 { ziarno: number; pogoda?: { mokro?: boolean; snieg?: boolean; mroz?: boolean }; /** minuty prawdziwego czasu na połowę (45 min zegara) */ minuty: number; /** 0..1 — jak dobrze myśli SI rywala gracza */ poziom: number }

const hxx = (c: Cialo) => c.v[0] / (H(c.v[0], c.v[1]) || 1), hzz = (c: Cialo) => c.v[1] / (H(c.v[0], c.v[1]) || 1);
/** kierunek z gałki (cel biegu), a bez niej — tam, gdzie patrzy */
const kierGracza = (z: Zaw): P2 => { const x = z.c.cel[0] - z.c.p[0], y = z.c.cel[1] - z.c.p[1], n = H(x, y); return n > 0.5 && z.c.celV > 0.5 ? [x / n, y / n] : [z.c.h[0] * 0.3, z.c.h[1] * 0.3]; };
const L2 = (a: ArrayLike<number>, b: ArrayLike<number>) => H(a[0] - b[0], a[1] - b[1]);

export class Gra extends StanMeczu {
  private przedZ = new Float64Array(64);
  bezSpalonego = false; W: WarunkiLotu; op: number;
  constructor(readonly o: OpcjeGry2) {
    super(o.ziarno, null, { mecz: 90, okres: 45, minuty: o.minuty }); const naw = nawierzchnia(o.pogoda ?? {}); this.W = { naw, bramki: true }; this.op = naw.crr * GRAW + 0.12;
  }
  /** Przewaga drużyny nad rywalem w skali logarytmicznej (−1…1): pojedynki, przechwyty, zwody. */
  lepsi(sd: Strona) { return kl(Math.log(this.przewaga[sd] / this.przewaga[1 - sd]), -1, 1); }
  /** Siła ataku i obrony drużyny z umiejętności zawodników na boisku (0..1) — do dopasowania goli do modelu wyniku gry. */
  sily(sd: Strona): [number, number] { let a = 0, wa = 0, o = 0, wo = 0; for (const z of this.na(sd)) { const u = z.u; if (z.br) { o += (um(u.ref) * 0.6 + um(u.chwyt) * 0.2 + um(u.jeden) * 0.2) * 3; wo += 3; continue; } const w = [0, 0.4, 1, 1.6][z.linia], v = [0, 1.6, 0.9, 0.3][z.linia]; a += w * (um(u.wyk) * (z.linia === 3 ? 1.4 : 0.6) + um(u.dryb) + um(u.podK) + um(u.przyj) + um(u.wizja) * 0.6 + um(u.szyb) * 0.8 + um(u.dec) * 0.6) / (5 + (z.linia === 3 ? 1.4 : 0.6)); wa += w; o += v * (um(u.odb) + um(u.kryc) + um(u.ust) + um(u.przew) * 0.7 + um(u.szyb) * 0.7 + um(u.dec) * 0.6) / 5; wo += v; } return [a / (wa || 1), o / (wo || 1)]; }
  /** presja na zawodniku 0..1 (najbliższy rywal: 4 m → 0, 1 m → 1) */ presja(z: Zaw): number { const x = z.c.p[0] + z.c.v[0] * 0.2, y = z.c.p[1] + z.c.v[1] * 0.2; let d = 9; for (const q of this.dr[1 - z.sd].z) if (!q.poza && q.stun < 0.15) d = Math.min(d, this.odl(q, x, y)); return 1 - rampa(d, 0.9, 4); }

  // ——— przebieg ———
  krok(dt: number, we?: Wejscie) {
    this.t += dt; this.tFazy += dt; this.n++; const gra = this.faza === "gra";
    if (gra) { if (!this.seria) this.zegar += dt * this.skala; if (this.posiada !== null) this.dr[this.posiada].st.pos += dt; }
    if (gra && this.korzysc) { const q = this.korzysc, o = this.wl ?? this.trzyma; if (o && o.sd !== q.sd) { this.korzysc = null; this.zd.push({ r: "gwizdek" }); this.przerwa("wolny", q.sd, q.x, q.z, 1.1); } else if (this.t > q.do || this.strzal) this.korzysc = null; }
    { const k = 1 - Math.exp(-dt / (gra ? 0.6 : 0.25)); this.bs[0] += (this.b.p[0] - this.bs[0]) * k; this.bs[1] += (this.b.p[2] - this.bs[1]) * k; }
    if (this.n % 6 === 0 || this.torT < 0) { this.policzTor(); this.postrzegaj(); } if (this.n % 30 === 0) this.uczSie(0.5);
    for (const z of this.zaw) { if (z.poza) continue; z.cd -= dt; z.stun -= dt; z.tDec -= dt; z.dotk -= dt; if (z.bieg && this.t > z.bieg.do) z.bieg = null; if (this.wl === z || this.trzyma === z) z.trzymaOd += dt; else z.trzymaOd = 0; }
    this.reczny = false; this.pressing = this.czl !== null && !!we?.odbior; if (this.czl !== null && we) krokGracza(this, we, dt);
    if (this.n % 6 === 3) { for (const D of this.dr) ruchBezPilki(this, D); } if (this.n % 6 === 3 || (gra && this.n % 2 && !this.wl && !this.trzyma && predkosc(this.b) > 7)) for (const D of this.dr) { const b = this.bramkarz(D.sd); if (b && gra && this.seria && D.sd === this.wzn?.sd) this.wSerii(b); else if (b && !this.steruje(b)) ruchBramkarza(this, b, 0.1); } // przy strzale bramkarz reaguje co klatkę
    if (this.pomocO) krokPomocy(this, (z, o) => doskok(this, this.dr[z.sd], z, o, true));
    if (gra && this.wl && !this.steruje(this.wl) && !this.wl.a && this.n % 3 === 0) decyzjaZPilka(this, this.wl);
    for (const z of this.zaw) if (!z.poza) { if (z.a) this.krokAkcji(z, dt); const ak = this.aktorzy.size && !z.a ? this.aktorzy.get(z.id) : undefined; if (ak) { z.c.cel = [ak.x, ak.y]; z.c.celV = H(ak.x - z.c.p[0], ak.y - z.c.p[1]) < 0.35 ? 0 : ak.v; z.pil = 0.2; } const zm = z.c.zmecz, st = this.steruje(z), a0 = z.c.aMax, b0 = z.c.aBok, sam = z.a && /^(wslizg|parada|upadek)$/.test(z.a.r); if (st) { z.c.aMax *= 1.35; z.c.aBok *= 1.3; } const cel0 = z.c.cel, v0 = z.c.celV; if (gra && z === this.wl && !z.a) this.torPrzyPilce(z); else if (!z.a && !st) this.omin(z); if (sam) { krokCiala(z.c, dt); zerujRuch(z); } else krokRuchu(z, dt, z.a?.r === "zwod" ? 1 : z.pil, st); z.c.cel = cel0; z.c.celV = v0; z.c.aMax = a0; z.c.aBok = b0; { const v = H(z.c.v[0], z.c.v[1]), f = (v * dt) / dlKroku(v, z.wzrost); z.fk = (z.fk + f) % 1; z.fD -= f; z.tD += dt; } /* sterowany palcem reaguje żywiej */ if (z.c.zmecz > zm) z.c.zmecz = Math.min(1, zm + (z.c.zmecz - zm) * Math.min(12, this.skala * 0.8)); this.twarz(z, dt); z.c.p[0] = kl(z.c.p[0], -HX - 5, HX + 5); z.c.p[1] = kl(z.c.p[1], -HZ - 4, HZ + 4); }
    if (this.faza !== "wznowienie" && !this.seria) { const l = this.zaw.filter((z) => !z.poza && z.a?.r !== "wslizg").map((z) => z.c), P = this.przedZ; l.forEach((c, i) => { P[i * 2] = c.v[0]; P[i * 2 + 1] = c.v[1]; }); for (const s of kolizje(l, dt)) if (s.dv > 2.4) this.zd.push({ r: "starcie", s });
      l.forEach((c, i) => { const x = c.v[0] - P[i * 2], y = c.v[1] - P[i * 2 + 1], h = H(x, y), m = 17 * dt; if (h > m) { c.v[0] = P[i * 2] + (x * m) / h; c.v[1] = P[i * 2 + 1] + (y * m) / h; } }); } // ciała są miękkie: pchnięcie trwa ~0,1 s, a nie jedną klatkę
    if (gra && this.trzyma?.br && this.trzyma.trzymaOd > 8) { const q = odlicza(this); if (q) zaDlugo(this, q); } // Przepis 12.3: bramkarz trzyma piłkę ponad 8 s — rzut rożny
    if (gra && this.o.pogoda?.mokro && this.n % 6 === 0) for (const z of this.zaw) { const q = z.ruch; if (!q || z.poza || z.a || z.br || this.steruje(z)) continue; const v = H(q.v[0], q.v[1]); if (v > 4.8 && Math.abs(q.v[0] * q.a[1] - q.v[1] * q.a[0]) / v > 5 && this.los.szansa(0.012 * (1.4 - um(z.u.rown)))) { this.upadek(z, 1.5); if (this.wl === z) this.wl = null; } } // mokra murawa: w ostrym zwrocie w biegu ktoś się pośliźnie (raz, dwa razy na mecz)
    if (this.faza === "stop" && this.nast) this.podsunPilke();
    this.krokPilki(dt);
    if (this.faza === "gra") { if (!this.sprawdzKarny()) this.zasady(); } else if (this.faza === "stop" && this.nast && this.tFazy > this.nast.czas) this.ustaw(); else if (this.faza === "wznowienie") this.czekajNaWznowienie(dt);
  }
  /** Rywal uczy się gry gracza: którą stroną atakuje, ile gra prostopadłych, ile drybluje — i przestawia obronę (im wyższy poziom, tym mocniej). Pamięć ~2 minuty. */
  readonly nauka = { l: 0, s: 0, p: 0, prost: 0, zwody: 0 }; readonly adapt = { bok: 0, glebiej: 0, podwaja: 0 };
  private uczSie(dt: number) {
    const c = this.czl; if (c === null) return; const N = this.nauka, z = Math.exp(-dt / 110); for (const k of ["l", "s", "p", "prost", "zwody"] as const) N[k] *= z; if (this.posiada === c && this.faza === "gra" && this.b.p[0] * this.dr[c].kier > 6) N[this.b.p[2] < -11 ? "l" : this.b.p[2] > 11 ? "p" : "s"] += dt;
    const sum = N.l + N.s + N.p, W = this.o.poziom * rampa(sum, 8, 25), A = this.adapt, d = sum > 0 ? (N.p - N.l) / sum : 0, cel = [W * znak(d) * rampa(Math.abs(d), 0.22, 0.6), this.o.poziom * rampa(N.prost, 2.5, 7), this.o.poziom * rampa(N.zwody, 3, 9)], a = 1 - Math.exp(-dt / 12); A.bok += (cel[0] - A.bok) * a; A.glebiej += (cel[1] - A.glebiej) * a; A.podwaja += (cel[2] - A.podwaja) * a;
  }
  /** W wolnym ruchu zawodnik patrzy na piłkę; w biegu — tam, gdzie biegnie (rdzeń). */
  private twarz(z: Zaw, dt: number) { const c = z.c, v = H(c.v[0], c.v[1]), ak = this.aktorzy.size ? this.aktorzy.get(z.id) : undefined; if (ak) { const x = v > 0.5 ? c.v[0] : (ak.patrz?.[0] ?? c.p[0]) - c.p[0], y = v > 0.5 ? c.v[1] : (ak.patrz?.[1] ?? c.p[1]) - c.p[1], n = H(x, y); if (n > 0.2 && !z.a) obrocKu(c, x / n, y / n, kl(6 * dt, 0, 1)); return; } if (z.a && z.a.r !== "zwod") return; if (v < 1.5 || (v < 4 && z !== this.wl && (c.v[0] * (this.b.p[0] - c.p[0]) + c.v[1] * (this.b.p[2] - c.p[1])) < 0 && (z.linia === 1 || z.br))) this.patrz(z, (v < 1.5 ? 5 : 9) * dt); }
  patrz(z: Zaw, k: number) { const x = this.b.p[0] - z.c.p[0], y = this.b.p[2] - z.c.p[1], n = H(x, y); if (n > 0.3) obrocKu(z.c, x / n, y / n, kl(k, 0, 1)); }
  /** Bieg do punktu: v — prędkość albo „ile trzeba” (chód, trucht, bieg wg odległości). */
  idz(z: Zaw, x: number, y: number, v?: number, pil?: number) {
    const c = z.c, d = H(x - c.p[0], y - c.p[1]); c.cel = [kl(x, -HX - 3, HX + 3), kl(y, -HZ - 2, HZ + 2)];
    if (v === undefined) { const stoi = H(c.v[0], c.v[1]) < 0.4; c.celV = d < (stoi ? 1.7 : 0.45) ? 0 : kl(0.5 + d * 0.5, 0.9, 6.8); z.pil = pil ?? (d > 12 ? 0.35 : 0.1); } // na swoje miejsce: spokojnie, a stojąc nie poprawia o krok
    else { c.celV = v; z.pil = pil ?? (v >= 8.6 ? 0.8 : v >= 6.4 ? 0.55 : 0.3); }
  }
  /** Cel ustawienia przesuwa się płynnie — zawodnik reaguje na zmianę gry z opóźnieniem, każdy trochę inaczej. */
  gladko(z: Zaw, x: number, y: number): P2 { const s = z.gl2; if (!s || this.t - s.t > 0.4 || H(s.x - x, s.y - y) > 16) { z.gl2 = { x, y, t: this.t }; return [x, y]; } const k = 1 - Math.exp(-(this.t - s.t) / lin(1, 0.5, um(z.u.ust))); s.x += (x - s.x) * k; s.y += (y - s.y) * k; s.t = this.t; return [s.x, s.y]; }
  policzTor() { this.torT = this.t; const s = kopia(this.b), W = { naw: this.W.naw, bramki: false }, T = this.tor; for (let i = 0; i < NT; i++) { if (i) for (let k = 0; k < 4; k++) krokPilki(s, 0.025, W); T[i * 4] = s.p[0]; T[i * 4 + 1] = s.p[1]; T[i * 4 + 2] = s.p[2]; T[i * 4 + 3] = H(s.v[0], s.v[2]); } }
  /** Najwcześniejsze spotkanie zawodnika z piłką na jej torze (stopa, klatka; głowa — gdy zdąży wyskoczyć). */
  przeciecie(z: Zaw, reakcja: number, maxY = 1.25): Zaw["prz"] { const T = this.tor; for (let i = 0; i < NT; i++) { const y = T[i * 4 + 1]; if (y > maxY) continue; const x = T[i * 4], w = T[i * 4 + 2]; if (Math.abs(x) > HX + 0.4 || Math.abs(w) > HZ + 0.4) break; if (czasDo(z.c, x, w, reakcja) - 0.12 <= i * 0.1) return { t: i * 0.1, x, y, z: w }; } const i = (NT - 1) * 4; return { t: 4 + czasDo(z.c, T[i], T[i + 2]), x: T[i], y: T[i + 1], z: T[i + 2] }; }
  private postrzegaj() {
    for (const D of this.dr) { const k = D.kier, x = this.na((1 - D.sd) as Strona).map((z) => z.c.p[0] * k).sort((a, b) => b - a); D.spal = Math.max(x[1] ?? 0, this.b.p[0] * k, 0); }
    const o = this.wl ?? this.trzyma; if (o) this.ustawPosiadanie(o.sd);
    for (const z of this.zaw) if (!z.poza) z.prz = this.przeciecie(z, z.stun > 0 ? z.stun : 0.05, z.br && this.b.p[0] * -this.dr[z.sd].kier > HX - 24 ? 2.55 : 1.25);
  }
  private ustawPosiadanie(sd: Strona) { if (this.posiada !== sd) { this.posiada = sd; this.posOd = this.t; for (const z of this.dr[1 - sd].z) z.bieg = null; } }
  /** punkt w polu karnym drużyny sd (bronionym) */ wPolu(x: number, z: number, sd: Strona) { return x * -this.dr[sd].kier > HX - POLE_KARNE && Math.abs(z) < POLE_KARNE_Z; }

  // ——— piłka ———
  /** Wolny i spalony: ktoś odgrywa piłkę na miejsce przewinienia — toczy się tam pod koniec przerwy (dotąd przeskakiwała). */
  private podsunPilke() { const n = this.nast!, b = this.b; if (n.typ !== "wolny" && n.typ !== "sedziowski") return; const x = n.x - b.p[0], z = n.z - b.p[2], d = H(x, z), zost = n.czas - this.tFazy; if (d < 0.25 || d > 26 || zost <= 0.02 || zost > kl(d / 13, 0.45, 1.5)) return; b.v[0] = x / zost; b.v[2] = z / zost; if (b.p[1] < 0.3) { b.v[1] = 0; b.p[1] = R; b.ziemia = true; } }
  private tSiatki = -9;
  private krokPilki(dt: number) {
    const b = this.b, h = this.trzyma;
    if (h) { const c = h.c, aut = this.wzn?.typ === "aut"; b.p = aut ? [c.p[0] - c.h[0] * 0.1, h.wzrost / 100 + 0.22, c.p[1] - c.h[1] * 0.1] : [c.p[0] + c.h[0] * 0.33, h.a ? 1 : 1.12, c.p[1] + c.h[1] * 0.33]; b.v = [0, 0, 0]; b.w = [0, 0, 0]; b.ziemia = false; return; }
    if (this.faza === "wznowienie") return;
    if (this.wl && this.faza === "gra") this.prowadz(this.wl);
    const vy = b.v[1]; for (let i = 0; i < 2; i++) { const k = krokPilki(b, dt / 2, this.W); if (k === "slupek" || k === "poprzeczka") { this.zd.push({ r: "slupek", strzelec: this.strzal?.kto ?? null, co: k }); this.nrDotk++; this.torT = -1; } else if (k === "siatka") { if (this.t - this.tSiatki > 0.3 && predkosc(b) > 1) { this.tSiatki = this.t; this.zd.push({ r: "siatka", v: predkosc(b) }); } } else if (k === "murawa" && vy < -1.6) this.zd.push({ r: "koziol", v: -vy }); }
    if (this.faza === "gra") this.kontakty();
  }
  /** W biegu omija innych, zamiast na nich wpadać (oprócz rywala z piłką, na którego naciska). */
  private omin(z: Zaw) {
    const c = z.c, v = H(c.v[0], c.v[1]), dx = c.cel[0] - c.p[0], dz = c.cel[1] - c.p[1], d = H(dx, dz); if (v < 1.2 || d < 0.8 || c.celV < 1) return; const ux = dx / d, uz = dz / d, zas = Math.min(3.2, 1.2 + v * 0.4, d); let naj = zas, s = 0;
    for (const q of this.zaw) { if (q === z || q.poza || (q === this.wl && q.sd !== z.sd)) continue; const px = q.c.p[0] - c.p[0], pz = q.c.p[1] - c.p[1]; if (px > zas || px < -zas || pz > zas || pz < -zas) continue; const wz = px * ux + pz * uz, bok = px * uz - pz * ux; if (wz < 0.05 || wz > naj || Math.abs(bok) > 0.85 || (c.v[0] - q.c.v[0]) * ux + (c.v[1] - q.c.v[1]) * uz < 0.4) continue; naj = wz; s = bok > 0 ? -1 : 1; }
    if (s) { const k = 0.75 * (1 - (0.6 * naj) / zas); c.cel = [c.p[0] + (ux + uz * s * k) * 6, c.p[1] + (uz - ux * s * k) * 6]; }
  }
  /** Z piłką biegnie się do niej, a nie obok: tor do następnego dotknięcia prowadzi za piłkę — na stronę przeciwną do tej, w którą chce ją pchnąć. */
  private torPrzyPilce(z: Zaw) {
    const c = z.c, b = this.b, dx = c.cel[0] - c.p[0], dz = c.cel[1] - c.p[1], td = H(dx, dz), v = H(c.v[0], c.v[1]); if (td < 0.3 || c.celV < 0.8 || b.p[1] > 0.6) return; const ux = dx / td, uz = dz / td, tn = kl((z.fD * dlKroku(v, z.wzrost)) / Math.max(v, 1.4), 0.14, 0.7), le = 0.6 + 0.03 * v; if (this.steruje(z) && (b.v[0] * ux + b.v[2] * uz) < 0.7 * H(b.v[0], b.v[2]) + 0.1) return; // palec: najpierw natychmiastowy zwrot, piłka zaraz pójdzie w stronę gałki
    const ex = b.p[0] + b.v[0] * tn - ux * le - c.p[0], ez = b.p[2] + b.v[2] * tn - uz * le - c.p[1], e = H(ex, ez); if (e < 0.12) return; c.cel = [c.p[0] + (ex / e) * 8, c.p[1] + (ez / e) * 8]; c.celV = kl(e / tn, 0.4 * c.celV, c.celV * 1.12);
  }
  /** Prowadzenie: piłka jest wolna, zawodnik co chwilę ją popycha — im szybciej biegnie i im słabszy drybling, tym dalej ucieka. */
  private prowadz(z: Zaw) {
    const c = z.c, b = this.b, v = H(c.v[0], c.v[1]), dx = b.p[0] - c.p[0], dz = b.p[2] - c.p[1], rd = H(dx, dz), a = z.a;
    if (rd > 2.5 || b.p[1] > 1.1) { this.licz("~zgubiona"); this.podglad?.push(`ZGUBIONA ${z.slot} v ${v.toFixed(1)} rd ${rd.toFixed(1)} y ${b.p[1].toFixed(2)} vPiłki ${H(b.v[0], b.v[2]).toFixed(1)} dotk ${z.dotk.toFixed(2)} trzyma ${z.trzymaOd.toFixed(1)} kąt ${((dx * hxx(c) + dz * hzz(c)) / (rd || 1)).toFixed(2)} cel ${c.celV.toFixed(1)} rywal ${this.najblizszy(c.p[0], c.p[1], (1 - z.sd) as Strona).d.toFixed(1)}`); this.wl = null; this.adresat = z; return; }
    let hx = c.h[0], hz = c.h[1]; if (v > 0.6) { hx = c.v[0] / v; hz = c.v[1] / v; }
    if (a && a.r === "kop" && !a.zrobione) { // zamach: piłka toczy się tak, żeby w chwili kontaktu leżała przed nogą kopiącą
      const za = Math.max(0.05, a.kontakt - a.t), s = a.noga === "l" ? 0.13 : -0.13; let ex = (c.p[0] + c.h[0] * 0.5 + c.h[1] * s - b.p[0]) / za, ez = (c.p[1] + c.h[1] * 0.5 - c.h[0] * s - b.p[2]) / za; const e = H(ex, ez), m = 2.2 + 2.5 * (1 - rampa(za, 0.05, 0.25)); if (e > m) { ex *= m / e; ez *= m / e; }
      b.v = [c.v[0] + ex, 0, c.v[1] + ez]; b.w = [b.v[2] / R, 0, -b.v[0] / R]; return;
    }
    const tx = c.cel[0] - c.p[0], tz = c.cel[1] - c.p[1], td = H(tx, tz); let ux = hx, uz = hz; if (td > 0.3 && c.celV > 0.4) { ux = tx / td; uz = tz / td; }
    if (v < 0.7 && c.celV < 0.5) { const q = 0.46; b.v = [(c.p[0] + c.h[0] * q - b.p[0]) * 6, Math.min(0, b.v[1]), (c.p[1] + c.h[1] * q - b.p[2]) * 6]; b.w = [b.v[2] / R, 0, -b.v[0] / R]; return; }
    // piłkę dotyka się w rytmie kroku: gdy noga jest z przodu (albo od razu, gdy trzeba skręcić)
    const skret = ux * hx + uz * hz, q = um(z.u.dryb), rytm = z.fD <= 0 || (v < 1.2 && z.dotk <= 0), vb = H(b.v[0], b.v[2]), zgodna = vb > 0.6 ? (b.v[0] * ux + b.v[2] * uz) / vb : 1; if (!((rytm && rd < 1.2) || (Math.min(skret, zgodna) < (this.steruje(z) ? 0.78 : 0.68) && z.tD > (this.steruje(z) ? 0.07 : 0.28) && rd < (this.steruje(z) ? 1.15 : 1)))) return;
    // gdzie zawodnik naprawdę będzie przy następnym dotknięciu (zwrot ogranicza hamowanie i skręt ciała) — tam ma czekać piłka
    const vp = Math.min(c.celV, v + 1.5), pr = this.presja(z), cykl = dlKroku(Math.max(v, vp * 0.8), z.wzrost) / Math.max(1.1, v, vp * 0.8), f0 = doNogi(z.fk, (v > 2.4 && pr < 0.55 && skret > 0.9) || (v > 4.6 && skret > 0.93) ? 0.62 : 0.27), tau = kl(f0 * cykl, 0.2, 0.66), { p: p1, v: [v1x, v1z] } = przewidz(z, ux, uz, c.celV, tau, this.steruje(z)), v1 = H(v1x, v1z);
    let qx = v1x + ux * 1.6, qz = v1z + uz * 1.6; const qn = H(qx, qz) || 1; qx /= qn; qz /= qn;
    let osx = 0, osz = 0; { const n = this.najblizszy(c.p[0], c.p[1], (1 - z.sd) as Strona, null, false); if (n.z && n.d < 2.3) { const s = (n.z.c.p[0] - c.p[0]) * -qz + (n.z.c.p[1] - c.p[1]) * qx > 0 ? -1 : 1, o = s * 0.2 * (1 - rampa(n.d, 0.8, 2.3)) * lin(0.6, 1.1, q); osx = -qz * o; osz = qx * o; } } // osłona: piłka po stronie dalszej od rywala
    const le = (0.6 + 0.03 * v1) * lin(1.1, 0.95, q) * (1 + Math.abs(this.los.g()) * lin(0.24, 0.06, q) * rampa(v, 2, 8)), kat = this.los.g() * lin(0.11, 0.03, q) * (0.35 + v / 9), ca = Math.cos(kat), sa = Math.sin(kat), rx = qx * ca - qz * sa, rz = qx * sa + qz * ca;
    let vx = (p1[0] + rx * le + osx - b.p[0]) / tau * 1.04, vz = (p1[1] + rz * le + osz - b.p[2]) / tau * 1.04; const vm = H(vx, vz), mx = Math.max(v, v1) * 1.35 + 2.4; if (vm > mx) { vx *= mx / vm; vz *= mx / vm; }
    b.v = [vx, 0, vz]; b.w = [vz / R, 0, -vx / R]; b.ziemia = true; if (b.p[1] < 0.3) b.p[1] = R; z.dotk = tau; z.fD = f0; z.tD = 0; this.ost = z; this.torT = -1; if (v > 2) this.zd.push({ r: "dotk", v });
  }
  /** Za ile sekund piłka będzie najbliżej zawodnika i jak blisko (przy obecnych prędkościach). */
  spotkanie(z: Zaw): { t: number; d: number } { const b = this.b, c = z.c, rx = b.p[0] - c.p[0], rz = b.p[2] - c.p[1], wx = b.v[0] - c.v[0], wz = b.v[2] - c.v[1], w2 = wx * wx + wz * wz, t = w2 > 0.2 ? Math.max(0, -(rx * wx + rz * wz) / w2) : 0; return { t, d: H(rx + wx * t, rz + wz * t) }; }
  /** Zagranie z pierwszej piłki planuje się, zanim piłka dojdzie — zamach zaczyna się ćwierć sekundy przed kontaktem. */
  private zawczasu() {
    const z = this.adresat; if (!z || z.br || z.a || z.stun > 0 || z.cd > 0 || this.wl || this.trzyma || this.steruje(z) || z.pierwsza === this.nrDotk || this.ost?.sd !== z.sd || this.b.p[1] > 0.7 || this.naSpalonym.includes(z)) return; const s = this.spotkanie(z);
    if (s.t < 0.13 || s.t > 0.3 || s.d > 0.8) return; z.pierwsza = this.nrDotk; zPierwszej(this, z, s.t);
  }
  /** Kto dosięga piłki w tym kroku: przyjęcie, przechwyt, główka, blok strzału, ręce bramkarza. */
  private kontakty() {
    const b = this.b, y = b.p[1], o = this.wl, od = o ? H(b.p[0] - o.c.p[0], b.p[2] - o.c.p[1]) : 9; let naj: Zaw | null = null, nd = 9; if (!o) this.zawczasu();
    for (const z of this.zaw) {
      if (z.poza || z === o || z.cd > 0 || z.stun > 0) continue; const c = z.c; if (z.a?.r === "wslizg") { if (z.a.blok && !o && y < 0.62 && this.ost?.sd !== z.sd && z.blokNr !== this.nrDotk && z.a.t < z.a.stop + 0.1 && odLezacego(b.p[0], b.p[2], c) < 0.36) { z.blokNr = this.nrDotk; if (this.los.szansa(0.9)) { z.a.zrobione = true; this.licz("~wślizg-blok udany"); this.odbij(z); return; } } continue; } // leżące ciało zasłania tor
      const d = H(b.p[0] - c.p[0], b.p[2] - c.p[1]); if (z.br && rekceBramkarza(this, z, d)) return; if (d > 1.3 || (o && z.sd === o.sd)) continue;
      if (z.a && z.a.r !== "zwod" && z.a.r !== "przyjecie" && !(z.a.r === "glowka" && !z.a.zrobione)) continue;
      const swoj = this.ost?.sd === z.sd, rv = H(b.v[0] - c.v[0], b.v[2] - c.v[1]), odKopu = this.t - this.tKop;
      if (o) { if (od > 1.02 && d < 0.6 && d < od - 0.15 && y < 0.6) { this.zabierz(z, o); return; } continue; } // wypuszczona za daleko — zabiera bliższy
      if (this.strzal && this.strzal.kto.sd === z.sd && predkosc(b) > 9) continue; // własny strzał — kolega się uchyla
      if (y >= 0.78 && y < 1.12 && z === this.adresat && swoj && d < 0.75 && !this.steruje(z) && !this.naSpalonym.includes(z) && zPierwszej(this, z)) return; // wolej
      if ((this.strzal || (this.plan?.typ === "dosrodkowanie" && odKopu < 0.6)) && !swoj && !z.br && y < 1.25 && rv > 10 && d < 0.95 && odKopu > 0.05 && z.blokNr !== this.nrDotk && this.spotkanie(z).t < 0.03) { z.blokNr = this.nrDotk; if (d < 0.4 || this.los.szansa(0.12 + 0.4 * (1 - rampa(d, 0.45, 0.95)))) { this.odbij(z); return; } } // obrońca wystawia nogę w tor strzału
      if (y < 0.78) {
        const zas = z === this.adresat ? 0.92 : swoj ? 0.7 : lin(0.44, 0.68 + 0.1 * um(z.u.zwin), rampa(odKopu, 0.15, 0.55)) + (z === this.ster ? 0.14 : 0); if (d > zas) continue; if (d > 0.5 && this.spotkanie(z).t > 0.025) continue; // piłka jeszcze się zbliża — noga czeka na nią, zamiast ją przyciągać
        if (!swoj && odKopu < 3) { if (z.proba === this.nrDotk) continue; const reak = lin(0.3, 0.17, um(z.u.przew)); if (odKopu < reak && d > 0.42) continue; z.proba = this.nrDotk; // przechwyt: zdążyć zareagować i opanować szybką piłkę
          if (!this.los.szansa(kl(1.18 - rv * 0.034 + 0.35 * (um(z.u.przew) - 0.5) - 0.3 * rampa(d, 0.35, 0.75) + 0.25 * this.lepsi(z.sd), 0.06, 0.97))) { if (d < 0.45 && rv > 8) { this.odbij(z); return; } continue; } }
        if (d < nd) { nd = d; naj = z; }
      } else if (y < 1.45) { if (d > 0.5) continue; if (!swoj && rv > 15) { this.odbij(z); return; } if (z.proba === this.nrDotk) continue; z.proba = this.nrDotk; if (this.spalony(z)) return; const q = um(z.u.przyj); z.a = { r: "przyjecie", t: 0, koniec: 0.42, czym: y < 0.95 ? "udo" : "klatka" }; b.p = [c.p[0] + c.h[0] * 0.27, y, c.p[1] + c.h[1] * 0.27]; b.v = [c.v[0] * 0.9 + c.h[0] * lin(2.2, 0.7, q) + this.los.g() * lin(1.2, 0.3, q), 0.4, c.v[1] * 0.9 + c.h[1] * lin(2.2, 0.7, q) + this.los.g() * lin(1.2, 0.3, q)]; b.w = [0, 0, 0]; this.podanieDoszlo(z); this.dotknal(z); z.cd = 0.3; this.adresat = z; this.naSpalonym = []; this.ustawPosiadanie(z.sd); this.zd.push({ r: "przyjecie", kto: z, przejecie: !swoj }); return; }
      else if (this.strzal && !swoj && !z.br && d < 0.3 && y < z.wzrost / 100 + c.y && z.a?.r !== "glowka") { this.odbij(z); return; } // strzał w głowę albo w mur
      else if (z.a?.r === "glowka" && !z.a.zrobione && y < z.wzrost / 100 + 0.1 + c.y && d < 0.6) { // pojedynek w powietrzu: wzrost, skoczność, gra głową i pozycja między piłką a bramką
        const ile = (q: Zaw) => 0.8 * um(q.u.glow) + 0.4 * um(q.u.skocz) + (q.wzrost - 182) * 0.025 + (q.sd !== this.kopnal?.sd ? 0.62 : 0) - this.odl(q, b.p[0], b.p[2]) * 0.4 + this.los.g() * 0.42; let n = z, w = ile(z); for (const q of this.zaw) if (q !== z && !q.poza && !q.br && q.stun <= 0 && this.odl(q, b.p[0], b.p[2]) < 1.05 && (q.a?.r === "glowka" ? !q.a.zrobione && y < q.wzrost / 100 + 0.1 + q.c.y : !q.a && y < q.wzrost / 100 + 0.08)) { const v = ile(q) - (q.a ? 0 : 0.3); if (v > w) { w = v; n = q; } }
        if (n.a?.r !== "glowka") n.a = { r: "glowka", t: 0.02, kontakt: 0.02, koniec: 0.45, plan: null, zrobione: false }; if (n !== z) z.a.zrobione = true; { const r = this.zaw.find((q) => q.sd !== n.sd && !q.poza && !q.br && q.a?.r === "glowka" && this.odl(q, n.c.p[0], n.c.p[1]) < 0.9); if (r && this.los.szansa(0.1 + 0.1 * um(r.u.agr)) && !this.wPolu(n.c.p[0], n.c.p[1], r.sd)) { this.uderzGlowa(n); this.faul(r, n, false); return; } if (r && y < 1.8 && this.los.szansa(0.07)) { this.uderzGlowa(n); if (this.faza === "gra") this.niebezpieczna(r, n); return; } /* rywal podniósł nogę do piłki, której ten sięga głową */ } /* odepchnięcie w powietrzu */ this.uderzGlowa(n); return; }
    }
    if (naj) { if (this.ost?.sd === naj.sd && !naj.br && !this.steruje(naj) && !this.naSpalonym.includes(naj) && zPierwszej(this, naj)) return; this.przyjmij(naj, nd); }
  }
  private dotknal(z: Zaw) { this.ost = z; this.nrDotk++; this.torT = -1; this.strzal = this.strzal && this.strzal.kto === z ? this.strzal : null; }
  podanieDoszlo(z: Zaw) { const p = this.podawal; if (p && p !== z && p.sd === z.sd) { const q = this.plan && this.rodzaje[this.plan.typ]; if (q) q[1]++; p.st.podC++; this.dr[z.sd].st.podC++; this.przedPodaniem = p; } else if (!p || p.sd !== z.sd) this.przedPodaniem = null; this.podawal = null; }
  /** Pierwszy kontakt: im szybsza piłka, większa presja i słabsze przyjęcie, tym dalej odskoczy. */
  private przyjmij(z: Zaw, d: number) {
    if (this.spalony(z)) return; const b = this.b, c = z.c, przejecie = this.posiada !== z.sd, rv = H(b.v[0] - c.v[0], b.v[2] - c.v[1]), q = um(z.u.przyj), pr = this.presja(z); this.podanieDoszlo(z); this.dotknal(z); this.naSpalonym = []; this.strzal = null;
    const res = rv * lin(0.21, 0.07, q) * (0.55 + 0.9 * this.los.n()) * (1 + 0.45 * pr) * (z === this.adresat ? 1 : 1.25), kx = b.v[0] - c.v[0], kz = b.v[2] - c.v[1], n = H(kx, kz) || 1, kat = this.los.g() * lin(0.9, 0.35, q), ca = Math.cos(kat), sa = Math.sin(kat), [ux, uz] = this.steruje(z) ? kierGracza(z) : kierunekPrzyjecia(this, z), do_ = z.br ? 0.4 : 1.1 + 0.25 * H(c.v[0], c.v[1]); // pierwszy kontakt tam, gdzie chce pobiec; błąd odbija piłkę od nogi
    b.v = [c.v[0] * 0.6 + ux * do_ + ((kx * ca - kz * sa) / n) * res * 0.75, 0, c.v[1] * 0.6 + uz * do_ + ((kx * sa + kz * ca) / n) * res * 0.75]; b.ziemia = true; b.p[1] = Math.max(R, Math.min(b.p[1], 0.25)); this.torT = -1; void d;
    if (przejecie) { this.licz("~przechwyt"); z.st.odb++; this.dr[z.sd].st.odb++; } this.zd.push({ r: "przyjecie", kto: z, przejecie }); if (res > 3.4 && !z.br) { this.licz("~złe przyjęcie"); z.cd = 0.22; this.wl = null; this.adresat = z; return; } // złe przyjęcie — piłka odskoczyła
    this.wez(z, przejecie);
  }
  wez(z: Zaw, przejecie: boolean) { this.wl = z; this.adresat = null; z.bieg = null; z.dotk = 0.3; z.fD = doNogi(z.fk, 0.22); z.tD = this.czl === z.sd ? 0.1 : 0; z.trzymaOd = 0; z.tDec = (przejecie ? lin(0.42, 0.22, um(z.u.dec)) : lin(0.34, 0.1, um(z.u.dec)) + this.los.n() * 0.25) * lin(1, 0.45, rampa(this.b.p[0] * this.dr[z.sd].kier, 12, 28)) * (this.czl === null || this.czl === z.sd ? 1 : lin(2.2, 1, this.o.poziom)); this.ustawPosiadanie(z.sd); if (this.czl === z.sd && !this.tylko && !z.br) this.ster = z; }
  private zabierz(z: Zaw, o: Zaw) { this.licz("~uciekła"); this.dotknal(z); o.stun = 0.18; o.cd = 0.4; z.st.odb++; this.dr[z.sd].st.odb++; this.podawal = null; this.przedPodaniem = null; this.zd.push({ r: "odbior", kto: z, komu: o, wslizg: false }); this.wez(z, true); }
  private odbij(z: Zaw) { const b = this.b, nx = b.p[0] - z.c.p[0], nz = b.p[2] - z.c.p[1], n = H(nx, nz) || 1, vn = (b.v[0] * nx + b.v[2] * nz) / n, s = !!this.strzal; if (vn < 0) { b.v[0] -= (1.4 * vn * nx) / n; b.v[2] -= (1.4 * vn * nz) / n; } if (s && this.los.szansa(0.4)) { const u = predkosc(b), k = this.dr[z.sd].kier; b.v = [-k * u * (0.25 + 0.3 * this.los.n()), 1.5 + 3 * this.los.n(), (nz >= 0 ? 1 : -1) * u * (0.15 + 0.35 * this.los.n())]; } else b.v = [b.v[0] * 0.42 + this.los.g() * 1.6, Math.abs(b.v[1]) * 0.4 + this.los.n() * 2.6, b.v[2] * 0.42 + this.los.g() * 1.6]; /* część zablokowanych strzałów to rykoszety, które lecą dalej */ if (!s && -this.dr[z.sd].kier * z.c.p[0] > HX - 20 && this.los.szansa(0.5)) { const k = this.dr[z.sd].kier; b.v = [-k * (5 + 5 * this.los.n()), 1 + 2 * this.los.n(), znak(z.c.p[1]) * (1 + 5 * this.los.n())]; } b.ziemia = false; this.dotknal(z); this.wl = null; this.adresat = null; this.podawal = null; z.cd = 0.3; this.zd.push({ r: "blok", kto: z, strzal: s }); }

  // ——— zagrania ———
  /** Zaczyna kopnięcie: zamach trwa chwilę (kontakt), potem piłka leci wg planu z błędem umiejętności. */
  kopnij(z: Zaw, plan: Plan, za?: number) { if (z.a) return; if (plan.typ === "prostopadle" && z.sd === this.czl) this.nauka.prost++; { const w = this.wzn; if (this.faza === "wznowienie" && w?.kto === z && !this.trzyma && plan.typ !== "aut" && plan.typ !== "wyrzut") { if (!w.rozb && w.typ === "karny" && !this.seria) this.losujNaruszenie(w); w.rozb ??= this.rozbieg(w, plan); return; } } /* ze stojącej piłki: najpierw rozbieg (czekajNaWznowienie) */ const zP = !!plan.zPierwszej, mocne = /strzal|wybicie|wykop|gora|dosrod/.test(plan.typ), lepsza = z.lewa ? "l" as const : "r" as const, { kontakt, noga } = plan.typ === "aut" ? { kontakt: 0.42, noga: lepsza } : plan.typ === "wyrzut" ? { kontakt: 0.4, noga: lepsza } : zP ? { kontakt: Math.max(0.05, za ?? 0.07 + Math.max(0, Math.acos(kl(((plan.cel[0] - z.c.p[0]) * z.c.h[0] + (plan.cel[2] - z.c.p[1]) * z.c.h[1]) / (H(plan.cel[0] - z.c.p[0], plan.cel[2] - z.c.p[1]) || 1), -1, 1)) - 1) / 9), noga: this.nogaDoPilki(z) } : this.faza === "wznowienie" ? { kontakt: 0.34, noga: lepsza } : this.zamach(z, plan, mocne); z.a = { r: "kop", t: 0, kontakt, koniec: kontakt + (mocne ? 0.42 : 0.28), plan, zrobione: false, noga, mocne }; if (plan.odbiorca) { const m = this.po.get(plan.odbiorca); if (m && plan.typ === "prostopadle") m.bieg = { x: plan.cel[0], z: plan.cel[2], do: this.t + 3 }; } if (plan.typ === "dosrodkowanie") for (const m of this.dr[z.sd].z) if (m.pole && m !== z && !m.poza) m.bieg = m.id === plan.odbiorca ? { x: plan.cel[0], z: plan.cel[2], do: this.t + 1.8 } : { x: m.pole[0], z: m.pole[1], do: this.t + 1.8 }; }
  /** Kiedy i którą nogą: kopnięcie wypada w rytmie kroku — wtedy, gdy ta noga i tak idzie do przodu. Słabszą tylko, gdy szkoda czasu; zagranie za siebie wymaga obrotu. */
  private zamach(z: Zaw, plan: Plan, mocne: boolean): { kontakt: number; noga: "l" | "r" } {
    const c = z.c, v = H(c.v[0], c.v[1]), t = um(z.u.tech), lepsza = z.lewa ? "l" as const : "r" as const, palec = this.steruje(z), dx = plan.cel[0] - c.p[0], dz = plan.cel[2] - c.p[1], n = H(dx, dz) || 1, kat = Math.acos(kl((dx * c.h[0] + dz * c.h[1]) / n, -1, 1)), min = (palec ? (mocne ? lin(0.2, 0.14, t) : lin(0.14, 0.09, t)) : mocne ? lin(0.26, 0.17, t) : lin(0.19, 0.12, t)) + (palec ? 0.14 : 0.2) * rampa(kat, 1.1, 2.7), mx = min + (palec ? 0.09 : 0.24); // palec: krótszy zamach, żeby przycisk działał od razu
    if (v < 1.3) return { kontakt: min + (palec ? 0.03 : 0.05), noga: lepsza }; const cykl = dlKroku(v, z.wzrost) / v, kara = z.slaba >= 4 ? 0.04 : 0.1 + 0.05 * (4 - z.slaba); let r = { kontakt: mx, noga: lepsza as "l" | "r" }, w = 9;
    for (const noga of ["l", "r"] as const) { let s = ((FAZA[noga] - z.fk + 1) % 1) * cykl; while (s < min) s += cykl; s = Math.min(s, mx); const q = s + (noga === lepsza ? 0 : kara); if (q < w) { w = q; r = { kontakt: s, noga }; } } return r;
  }
  /** Noga po tej stronie ciała, z której nadchodzi piłka. */
  nogaDoPilki(z: Zaw): "l" | "r" { const c = z.c, s = this.spotkanie(z), x = this.b.p[0] + this.b.v[0] * s.t - c.p[0] - c.v[0] * s.t, y = this.b.p[2] + this.b.v[2] * s.t - c.p[1] - c.v[1] * s.t, lewo = x * c.h[1] - y * c.h[0]; return Math.abs(lewo) < 0.12 ? (z.lewa ? "l" : "r") : lewo > 0 ? "l" : "r"; }
  private maPilke(z: Zaw) { return this.wl === z || this.trzyma === z || (this.faza === "wznowienie" && this.wzn?.kto === z) || (H(this.b.p[0] - z.c.p[0], this.b.p[2] - z.c.p[1]) < 1.25 && this.b.p[1] < 1.2 && (!this.wl || this.wl === z)); }
  private uderz(z: Zaw, plan: Plan) {
    if (!this.maPilke(z)) return; if (plan.zPierwszej) this.podanieDoszlo(z); const b = this.b, c = z.c, D = this.dr[z.sd], k = D.kier, los = this.los, st: V3 = [b.p[0], Math.max(R, b.p[1]), b.p[2]], w = this.faza === "wznowienie" ? this.wzn : null, strz = /^(strzal|technicznie|podcinka)$/.test(plan.typ);
    let [tx, ty, tz] = plan.cel; const m = plan.odbiorca ? this.po.get(plan.odbiorca) : undefined, v = H(c.v[0], c.v[1]);
    const kx = tx - b.p[0], kz = tz - b.p[2], kn = H(kx, kz) || 1, obrot = w ? 0 : kl((1 - (kx * c.h[0] + kz * c.h[1]) / kn) / 2, 0, 1), bok = c.h[0] * kz - c.h[1] * kx, akc = z.a?.r === "kop" ? z.a : null, slabsza = akc ? (akc.noga === "l") !== z.lewa : (bok > 0) === z.lewa && this.los.n() < 0.35;
    const war = { presja: w ? 0 : this.presja(z), v, slabsza: slabsza && z.slaba < 4, zPierwszej: !!plan.zPierwszej, obrot }; let r: { v: V3; w: V3 }, ziemia = false, vk = 0;
    const blad = (u: number, mn = 1) => { const e = bladZagrania(u, strz ? { ...war, presja: war.presja * 0.5, obrot: war.obrot * 0.6, v: war.v * 0.6 } : war); return { kat: los.g() * e.kat * mn, sila: 1 + los.g() * e.sila * mn }; };
    const obroc = (q: V3, a: number, s: number, pion: number): V3 => { const ca = Math.cos(a), sa = Math.sin(a); return [(q[0] * ca - q[2] * sa) * s, q[1] * s + pion, (q[0] * sa + q[2] * ca) * s]; };
    if (strz) {
      const gx = HX * k, dg = H(gx - b.p[0], b.p[2]), kar = w?.typ === "karny", u = kar ? z.u.karne : w ? z.u.wolne : dg > 18 ? z.u.dyst * 0.6 + z.u.wyk * 0.4 : z.u.wyk, sk = 1 + 0.4 * (STROJ.skut * this.przewaga[z.sd] - 1) * lin(1, 0.3, rampa(dg, 13, 24)), e = blad(u, kar ? 1.1 + 1.5 * (plan.ryzyko ?? 0) : (1 + 0.5 * (plan.ryzyko ?? 0)) * (2.7 / sk) * (1 + 0.7 * rampa(12 - dg, 0, 7))), s = plan.sila;
      if (plan.typ === "podcinka") r = celuj({ start: st, cel: [gx, 1.4, tz * 0.6], T: Math.max(0.9, dg * 0.06), rotacja: -28 }, this.W);
      else { const vs = plan.v ? plan.v : plan.typ === "technicznie" ? 16 + 9 * s : 17 + 15 * s * lin(0.85, 1.05, um(z.u.sila * 0.5 + z.u.tech * 0.5)); r = celuj({ start: st, cel: [gx, ty, tz], v: vs, krec: plan.typ === "technicznie" ? (tz * k > 0 ? 1 : -1) * 48 : (plan.krec ?? 0), rotacja: 3 }, this.W); }
      const pion = los.g() * (lin(2.3, 1.05, um(u)) / (kar ? 1 : sk)) * (0.5 + 0.7 * s) * (kar ? 0.6 + 0.9 * (plan.ryzyko ?? 0) : 1) * (1 + 0.35 * war.presja) + (s > 0.88 && !kar ? los.n() * 1.3 : 0); r.v = obroc(r.v, e.kat, 1, pion);
      const ax = b.p[0] * k, xg = kar ? 0.77 : kl(xG(ax, b.p[2]) * (1 - 0.35 * war.presja), 0.01, 0.9); D.st.strz++; D.st.xg += xg; z.st.strz++; vk = H(...r.v); this.wypusc(z, r, false); this.strzal = { kto: z, xg, dg, v: vk * 3.6, glowa: false }; this.plan = plan; this.zd.push({ r: "strzal", kto: z, v: vk * 3.6, dg, xg, glowa: false }); return;
    }
    if (m && plan.typ !== "prostopadle") { const L = H(m.c.p[0] - b.p[0], m.c.p[1] - b.p[2]), T = plan.typ === "podanie" ? podanieZiemia(L, this.op).T : czasGora(L, plan.typ === "dosrodkowanie"); if (plan.typ === "podanie" || plan.typ === "gora" || plan.typ === "aut" || plan.typ === "wyrzut") { tx = m.c.p[0] + m.c.v[0] * T * 0.85; tz = m.c.p[1] + m.c.v[1] * T * 0.85; if (plan.obok) { tx += plan.obok[0]; tz += plan.obok[1]; } } } // odbiorca biegnie — celuj tam, gdzie będzie
    if (plan.typ !== "wybicie") { tx = kl(tx, -HX + 0.6, HX - 0.6); tz = kl(tz, -HZ + 0.6, HZ - 0.6); } let L = Math.max(1, H(tx - b.p[0], tz - b.p[2]));
    if (plan.typ === "aut" || plan.typ === "wyrzut") { const mx = plan.typ === "aut" ? lin(17, 30, um(z.u.sila)) : lin(30, 48, um(z.u.wyrz)); if (L > mx) { tx = b.p[0] + ((tx - b.p[0]) * mx) / L; tz = b.p[2] + ((tz - b.p[2]) * mx) / L; L = mx; } const e = blad(plan.typ === "aut" ? 75 : z.u.wyrz, 0.8); r = celuj({ start: st, cel: [tx, plan.typ === "aut" ? 0.7 : 0.4, tz], T: Math.max(0.5, L * 0.052) }, this.W); r.v = obroc(r.v, e.kat, e.sila, 0); }
    else if (plan.typ === "podanie" || (plan.typ === "prostopadle" && plan.sila < 0.75)) { const e = blad(L > 24 ? z.u.podD * 0.5 + z.u.podK * 0.5 : z.u.podK), s = (plan.typ === "prostopadle" ? plan.v ?? podanieZiemia(L, this.op, -1.5).v : podanieZiemia(L, this.op, (plan.sila - 0.4) * 4).v) * (plan.moc ?? 1) * e.sila; r = { v: obroc([((tx - b.p[0]) / L) * s, 0, ((tz - b.p[2]) / L) * s], e.kat, 1, 0), w: [0, 0, 0] }; ziemia = true; b.p[1] = R; }
    else { const dos = plan.typ === "dosrodkowanie", wyb = plan.typ === "wybicie" || plan.typ === "wykop", e = blad(dos ? (w?.typ === "rozny" ? z.u.rozne : z.u.dosr) : plan.typ === "wykop" ? z.u.wybic : z.u.podD, wyb ? 1.6 : 1.1), krec = dos ? (b.p[2] * k > 0 ? 1 : -1) * 24 * (w?.typ === "rozny" && z.lewa === b.p[2] * k > 0 ? 1 : -1) : 0; r = celuj({ start: st, cel: [tx, dos ? ty : 0.3, tz], T: wyb ? Math.max(1.1, L * 0.056) : czasGora(L, dos), rotacja: dos ? -8 : -22, krec }, this.W); r.v = obroc(r.v, e.kat, 1 + (e.sila - 1) * 0.6, los.g() * lin(0.55, 0.18, um(z.u.podD))); }
    D.st.pod++; z.st.pod++; vk = H(...r.v); this.wypusc(z, r, ziemia); this.podawal = plan.typ === "wybicie" ? null : z; if (plan.typ === "wybicie") { D.st.pod--; z.st.pod--; } this.adresat = m ?? null; this.plan = { ...plan, cel: [tx, ty, tz] }; { const q = (this.rodzaje[plan.typ] ??= [0, 0, 0]); q[0]++; q[2] += plan.p ?? 0; } if (m) { m.prz = this.przeciecie(m, 0.1); if (this.czl === z.sd && !this.tylko && !m.br) this.ster = m; } this.zd.push({ r: "kop", kto: z, plan, v: vk * 3.6, dl: L });
    if (m && !w && plan.typ === "podanie" && z.linia >= 1 && !(z.linia === 1 && Math.abs(z.bok) < 0.5) && !this.steruje(z)) this.klepka(z, m);
  }
  /** Podaj i biegnij: podający wychodzi obok rywala na wolne pole przed sobą. */
  private klepka(z: Zaw, m: Zaw) {
    const k = this.dr[z.sd].kier, c = z.c, ax = c.p[0] * k; if (ax < -8 || ax > HX - 8 || L2(c.p, m.c.p) > 22 || !this.los.szansa(0.25 + 0.4 * um(z.u.prac) * (z.linia === 1 ? 0.5 : 1))) return; let bs = 3.2, cel: P2 | null = null;
    for (const [a, b] of [[11, 0], [10, 4.5], [10, -4.5], [8, 8], [8, -8]]) { const x = c.p[0] + a * k, y = c.p[1] + b; if (Math.abs(y) > HZ - 1.5 || x * k > HX - 3) continue; let d = 9; for (const q of this.dr[1 - z.sd].z) if (!q.poza) { d = Math.min(d, H(q.c.p[0] - x, q.c.p[1] - y)); } const s = d - Math.abs(y) * 0.03; if (s > bs) { bs = s; cel = [x, y]; } } if (cel) { z.bieg = { x: cel[0], z: cel[1], do: this.t + 1.9 }; this.licz("~klepka"); }
  }
  /** Piłka opuszcza stopę / ręce: rotacja, spalony liczony w tej chwili (Przepis 11), koniec wznowienia. */
  private wypusc(z: Zaw, r: { v: V3; w: V3 }, ziemia: boolean) {
    const b = this.b, zRak = this.trzyma === z && z.a?.r === "kop" && z.a.plan?.typ === "wyrzut", w = this.faza === "wznowienie" ? this.wzn : null, D = this.dr[z.sd], k = D.kier; b.v = [r.v[0], r.v[1], r.v[2]]; b.w = ziemia ? [r.v[2] / R, r.w[1], -r.v[0] / R] : [r.w[0], r.w[1], r.w[2]]; b.ziemia = ziemia; if (w?.typ === "aut") b.p[2] = znak(b.p[2]) * (HZ - 0.12); if (w) { this.faza = "gra"; this.tFazy = 0; if (w.typ !== "karny") this.wzn = null; else if (this.narKar) { this.narKar.t = this.t; this.aktorzy.clear(); } if (this.mur.length && r.v[1] > 2 && H(...r.v) > 14) for (const q of this.mur) if (!q.a && this.los.szansa(0.8)) wyskok(q.c, q.u.skocz, lin(1.9, 2.7, this.los.n())); } else this.wzn = null;
    const x = this.na((1 - z.sd) as Strona).map((q) => q.c.p[0] * k).sort((a, c) => c - a), linia = Math.max(x[1] ?? 0, b.p[0] * k, 0); D.spal = linia; this.liniaPod = linia * k; const bez = this.bezSpalonego || (w && /aut|rozny|odBramki/.test(w.typ)); this.naSpalonym = bez ? [] : D.z.filter((q) => q !== z && !q.poza && q.c.p[0] * k > linia + 0.1); for (const q of this.naSpalonym) q.xSpal = q.c.p[0]; // Przepis 11: bez spalonego z autu, rożnego i rzutu od bramki
    this.wl = this.trzyma = null; this.ost = z; this.kopnal = z; this.nrDotk++; this.tKop = this.t; this.zWzn = w && !zRak ? { typ: w.typ, kto: z, t: this.t, posredni: w.posredni } : zRak ? { typ: w?.typ ?? "rekaBr", kto: z, t: this.t } : null; this.torT = -1; this.strzal = null; z.cd = 0.36; this.ustawPosiadanie(z.sd); this.policzTor();
  }
  /** Główka: strzał, podanie albo wybicie — zależnie od miejsca; siła z piłki i wyskoku. */
  private uderzGlowa(z: Zaw) {
    const a = z.a as Extract<Akcja, { r: "glowka" }>; a.zrobione = true; if (this.spalony(z)) return; const b = this.b, D = this.dr[z.sd], k = D.kier, ax = b.p[0] * k, dg = H(HX - ax, b.p[2]), q = um(z.u.glow), los = this.los, swoj = this.ost?.sd === z.sd; this.podanieDoszlo(z); let v: V3;
    const plan = a.plan, strz = plan ? /strzal/.test(plan.typ) : swoj && dg < 13.5 && Math.abs(b.p[2]) < 12;
    if (strz) { const tz = (plan && Math.abs(plan.cel[2]) > 0.3 ? znak(plan.cel[2]) : los.n() < 0.5 ? -1 : 1) * lin(1.6, 2.7, los.n()), dx = HX * k - b.p[0], dz = tz - b.p[2], n = H(dx, dz) || 1, s = lin(11, 16, 0.5 * q + 0.5 * los.n()), T = n / s, tlok = 1 + 0.9 * this.presja(z), kat = los.g() * lin(0.13, 0.05, q) * tlok, ca = Math.cos(kat), sa = Math.sin(kat), ux = dx / n, uz = dz / n; v = [(ux * ca - uz * sa) * s, (lin(0.4, 1.5, los.n()) - b.p[1]) / T + 0.5 * GRAW * T + los.g() * lin(1.3, 0.55, q) * tlok, (ux * sa + uz * ca) * s]; } /* w tłoku główka jest mniej dokładna */
    else { const obrona = ax < -20, zaL = ax < -40 && this.presja(z) > 0.4 && los.szansa(0.35), m = obrona ? null : this.najblizszyDoGlowki(z); let ux = zaL ? -k : k, uz = znak(b.p[2] || 1) * (zaL ? 0.9 : obrona ? 0.5 : 0.1), s = lin(8, 13, 0.4 * q + 0.6 * los.n()), T = 1.1; if (m) { ux = m.c.p[0] + m.c.v[0] * 0.6 - b.p[0]; uz = m.c.p[1] + m.c.v[1] * 0.6 - b.p[2]; const d = H(ux, uz) || 1; s = kl(d / 0.95, 5, 13); T = kl(d / s, 0.5, 1.2); this.adresat = m; this.podawal = z; D.st.pod++; z.st.pod++; } const n = H(ux, uz) || 1, kat = los.g() * lin(0.4, 0.14, q), ca = Math.cos(kat), sa = Math.sin(kat); ux /= n; uz /= n; v = [(ux * ca - uz * sa) * s, obrona ? lin(3, 5.5, los.n()) : (0.4 - b.p[1]) / T + 0.5 * GRAW * T, (ux * sa + uz * ca) * s]; if (!m) this.adresat = null; }
    const xg = strz ? kl(xG(ax, b.p[2], true), 0.01, 0.6) : 0, adr = this.adresat, pod = this.podawal; this.wypusc(z, { v, w: [0, 0, 0] }, false); this.adresat = adr; this.podawal = strz ? null : pod;
    if (strz) { D.st.strz++; D.st.xg += xg; z.st.strz++; this.strzal = { kto: z, xg, dg, v: H(...v) * 3.6, glowa: true }; this.zd.push({ r: "strzal", kto: z, v: H(...v) * 3.6, dg, xg, glowa: true }); } else { (this.rodzaje.glowka ??= [0, 0, 0])[0]++; this.plan = null; this.zd.push({ r: "kop", kto: z, plan: { typ: "gora", cel: [0, 0, 0], sila: 0.5 }, v: H(...v) * 3.6, dl: 12 }); }
  }
  private najblizszyDoGlowki(z: Zaw): Zaw | null { let n: Zaw | null = null, w = -9; const k = this.dr[z.sd].kier; for (const m of this.dr[z.sd].z) { if (m === z || m.poza || m.br) continue; const d = this.odl(m, z.c.p[0], z.c.p[1]); if (d < 4 || d > 16) continue; const q = kl(this.najblizszy(m.c.p[0], m.c.p[1], (1 - z.sd) as Strona).d, 0, 6) * 0.2 + (m.c.p[0] - z.c.p[0]) * k * 0.04 - d * 0.03; if (q > w) { w = q; n = m; } } return n; }

  // ——— pojedynki ———
  /** Jak dobra jest chwila na odbiór: odległość od piłki, czy rywal zasłania ją ciałem i jak daleko ją wypuścił. */
  okazjaOdbioru(z: Zaw, o: Zaw): { d: number; zasl: boolean; odO: number } { const b = this.b, c = z.c, dx = b.p[0] - c.p[0], dz = b.p[2] - c.p[1], d = H(dx, dz), ox = o.c.p[0] - c.p[0], oz = o.c.p[1] - c.p[1], rzut = (ox * dx + oz * dz) / (d || 1), bok = Math.abs(ox * dz - oz * dx) / (d || 1); return { d, zasl: rzut > 0 && rzut < d && bok < 0.36, odO: H(b.p[0] - o.c.p[0], b.p[2] - o.c.p[1]) }; }
  odbierz(z: Zaw) { if (!this.wolny(z)) return; z.a = { r: "odbior", t: 0, kontakt: 0.13, koniec: 0.4, zrobione: false }; }
  /** Ślizg ciała po murawie: sucha 0,57 (pomiary murawy z wypełnieniem), zmarznięta, mokra i zaśnieżona — MODEL. */
  private get slizg(): Slizg { const w = this.o.pogoda; return { mi: w?.snieg ? 0.3 : w?.mokro ? 0.4 : w?.mroz ? 0.5 : 0.57, klad: 0.24, wstaje: 0.62, prog: 1.6, maks: 1.25 }; }
  private kladzie(z: Zaw, dx: number, dz: number, v: number, blok: boolean) { const c = z.c, n = H(dx, dz) || 1, bok = (dz * c.h[0] - dx * c.h[1]) / n; if (n < 8) c.h = [dx / n, dz / n]; z.a = akcjaSlizgu(v, this.slizg, bok, z.lewa, blok); this.zd.push({ r: "wslizg", kto: z }); }
  wslizg(z: Zaw) { if (!this.wolny(z)) return; const c = z.c; this.licz("~wślizg próba"); this.kladzie(z, this.b.p[0] + this.b.v[0] * 0.25 - c.p[0], this.b.p[2] + this.b.v[2] * 0.25 - c.p[1], Math.max(H(c.v[0], c.v[1]) + 0.6, 5.6), false); }
  /** Blok: kładzie się w tor strzału albo dośrodkowania (punkt na torze), zanim piłka ruszy. */
  wslizgBlok(z: Zaw, x: number, y: number) { if (!this.wolny(z)) return; const c = z.c; this.licz("~wślizg-blok próba"); this.kladzie(z, x - c.p[0], y - c.p[1], kl(H(c.v[0], c.v[1]) + 1, 4.2, 6.8), true); }
  zwod(z: Zaw, s: 1 | -1) { if (!this.wolny(z) || this.wl !== z) return; if (z.sd === this.czl) this.nauka.zwody++; const c = z.c, zx = c.v[0] * 0.85 - c.h[1] * 3.2 * s, zz = c.v[1] * 0.85 + c.h[0] * 3.2 * s, zn = H(zx, zz) || 1; z.a = { r: "zwod", t: 0, koniec: 0.62, s, dx: zx / zn, dz: zz / zn }; z.dotk = 0; z.fD = 0; z.tDec = 0.45; this.zd.push({ r: "zwod", kto: z }); const r = this.najblizszy(c.p[0], c.p[1], (1 - z.sd) as Strona, null, false); if (r.z && r.d < 2.5 && r.z.stun <= 0) { this.licz("~zwód"); const p = kl(0.4 + 0.55 * (um(z.u.dryb) - 0.5 * um(r.z.u.zwin) - 0.5 * um(r.z.u.odb)) + (this.steruje(z) ? 0.1 : 0) + 0.25 * this.lepsi(z.sd), 0.08, 0.85); if (this.los.szansa(p)) { this.licz("~minięty"); if (!this.palec(r.z) && this.los.szansa(0.08 + 0.16 * um(r.z.u.agr)) && !this.wPolu(c.p[0], c.p[1], r.z.sd)) { z.a = null; this.faul(r.z, z, false, true); return; } /* faul taktyczny */ r.z.stun = lin(0.35, 0.65, this.los.n()); r.z.c.celV *= 0.3; } } } // nabrany rywal traci krok
  /** Upadek po faulu: lot, leżenie i wstawanie (klipy 0,6 + 0,5 + 1,8 s). */
  upadek(z: Zaw, s = 2.9) { z.a = { r: "upadek", t: 0, koniec: s }; z.c.celV = 0; z.stun = s; if (this.wl === z) this.wl = null; }
  private krokAkcji(z: Zaw, dt: number) {
    const a = z.a!, c = z.c; a.t += dt;
    if (a.r === "kop") { const p = a.plan, dx = p ? p.cel[0] - c.p[0] : 0, dz = p ? p.cel[2] - c.p[1] : 0, n = H(dx, dz) || 1, wprost = p ? (dx * c.h[0] + dz * c.h[1]) / n : 1; c.celV = Math.min(c.celV, wprost < 0.3 && !a.zrobione ? 2.2 : a.mocne ? 4.6 : 6.2); if (!a.zrobione && wprost < 0.64 && this.faza === "gra") { const kat = Math.atan2(c.h[0] * dz - c.h[1] * dx, c.h[0] * dx + c.h[1] * dz), mx = lin(7.6, 9.6, um(z.u.zwin)) * kl(0.3 + a.t / 0.09, 0.3, 1) * dt, q = kl(kat, -mx, mx), co = Math.cos(q), si = Math.sin(q); c.h = [c.h[0] * co - c.h[1] * si, c.h[0] * si + c.h[1] * co]; } /* tułów obraca się w tempie człowieka (do ok. 550°/s), resztę robi stopa */ if (!a.zrobione && a.t >= a.kontakt) { a.zrobione = true; if (a.plan) this.uderz(z, a.plan); } }
    else if (a.r === "zwod") { if (a.t < 0.3) { c.cel = [c.p[0] + a.dx * 6, c.p[1] + a.dz * 6]; c.celV = Math.max(3.4, H(c.v[0], c.v[1])); } }
    else if (a.r === "odbior") { if (!a.zrobione && a.t >= a.kontakt) { a.zrobione = true; this.rozstrzygnijOdbior(z, z === this.ster && this.czl !== null ? 1.3 : 1.02, false); } }
    else if (a.r === "wslizg") { const v = vSlizgu(a); c.v = [c.h[0] * v, c.h[1] * v]; odLezacegoRywala(z, this.zaw); c.cel = [c.p[0] + c.h[0], c.p[1] + c.h[1]]; c.celV = v; if (!a.blok && !a.zrobione && a.t > 0.1 && a.t < a.stop - 0.08 && this.faza === "gra") { const fx = c.p[0] + c.h[0] * 0.8, fz = c.p[1] + c.h[1] * 0.8, o = this.wl; if (H(this.b.p[0] - fx, this.b.p[2] - fz) < 0.7 && this.b.p[1] < 0.6 && !this.trzyma) { a.zrobione = true; this.rozstrzygnijOdbior(z, 2, true); } else if (o && o.sd !== z.sd && H(o.c.p[0] - fx, o.c.p[1] - fz) < 0.5) { a.zrobione = true; if (this.los.szansa(0.6)) this.faul(z, o, true); } } }
    else if (a.r === "parada" && a.noga) { const v = a.v * kl(1 - (a.t - 0.2) / 0.25, 0, 1); c.v = [c.v[0] * 0.9, a.s * v]; c.cel = [c.p[0], c.p[1]]; c.celV = 0; }
    else if (a.r === "parada") { const v = a.t < 0.12 ? a.v * (a.t / 0.12) : a.t < 0.5 ? a.v : a.v * kl(1 - (a.t - 0.5) / 0.35, 0, 1); c.v = [c.v[0] * 0.9, a.s * v]; c.cel = [c.p[0], c.p[1]]; c.celV = 0; }
    else if (a.r === "piastka") c.celV = Math.min(c.celV, 3);
    else if (a.r === "wstaje") { c.celV = 0; const u = kl(a.t / 0.14, 0, 1) * Math.PI * 0.5, x = a.hx * Math.cos(u) + a.dx * Math.sin(u), y = a.hz * Math.cos(u) + a.dz * Math.sin(u); c.h = [x, y]; }
    else if (a.r === "upadek" || a.r === "chwyt") { if (!leciPoPodcieciu(z)) c.celV = Math.min(c.celV, 0.5); }
    if (a.t >= a.koniec && z.a === a) { z.a = null; if (a.r === "wslizg") z.stun = 0.1; else if (a.r === "parada" && (a.przerzut || a.noga)) z.stun = 0.15; else if (a.r === "parada") { const h = c.h, s = -a.s * h[0] >= 0 ? 1 : -1; z.a = { r: "wstaje", t: 0, koniec: 0.75, hx: h[0], hz: h[1], dx: h[1] * s, dz: -h[0] * s }; } /* leży na boku: przetacza się na brzuch i wstaje */ else if (a.r === "odbior") z.stun = Math.max(z.stun, 0); }
  }
  /** Odbiór: noga ma sięgnąć piłki; ciało rywala na drodze = zasłonięcie albo faul. */
  private rozstrzygnijOdbior(z: Zaw, zasieg: number, wsl: boolean) {
    const b = this.b, o = this.wl, c = z.c, dx = b.p[0] - c.p[0], dz = b.p[2] - c.p[1], d = H(dx, dz); if (this.trzyma || b.p[1] > 0.8 || this.faza !== "gra") return; if (d > zasieg + 0.25) { z.stun = Math.max(z.stun, 0.12); return; }
    if (!o) { this.dotknal(z); b.v = [c.h[0] * 4 + this.los.g(), 0.2, c.h[1] * 4 + this.los.g()]; z.cd = 0.15; this.adresat = z; return; } if (o.sd === z.sd) return;
    const ox = o.c.p[0] - c.p[0], oz = o.c.p[1] - c.p[1], rzut = (ox * dx + oz * dz) / (d || 1), bok = Math.abs(ox * dz - oz * dx) / (d || 1), zasl = rzut > 0 && rzut < d && bok < 0.36 ? 1 : 0, odO = H(b.p[0] - o.c.p[0], b.p[2] - o.c.p[1]), od = um(z.u.odb), dr = um(o.u.dryb), ty = (c.h[0] * o.c.h[0] + c.h[1] * o.c.h[1]) > 0.5 && rzut > 0 ? 1 : 0;
    const p = kl(0.4 + 0.5 * (od - dr) + 0.3 * rampa(odO, 0.55, 1.1) - 0.42 * zasl - (o.a?.r === "zwod" ? 0.3 : 0) + (wsl ? 0.22 : 0) + (this.palec(z) ? 0.12 : 0) + 0.22 * this.lepsi(z.sd), 0.05, 0.93);
    this.licz("~próba odbioru"); if (this.los.szansa(p)) { this.licz(wsl ? "~wślizg" : "~odbiór"); this.dotknal(z); o.stun = wsl ? 0.4 : 0.22; o.cd = 0.45; z.st.odb++; this.dr[z.sd].st.odb++; this.podawal = null; this.przedPodaniem = null; this.zd.push({ r: "odbior", kto: z, komu: o, wslizg: wsl }); if (!wsl && this.los.szansa(0.35 + 0.35 * od)) { b.v = [c.v[0] * 0.7 + c.h[0] * 1.5, 0, c.v[1] * 0.7 + c.h[1] * 1.5]; this.wez(z, true); } else { const s = wsl ? 5 : 3.4, kat = this.los.g() * 0.7, ca = Math.cos(kat), sa = Math.sin(kat); b.v = [(c.h[0] * ca - c.h[1] * sa) * s * (0.7 + 0.6 * this.los.n()), 0.3 * this.los.n(), (c.h[0] * sa + c.h[1] * ca) * s * (0.7 + 0.6 * this.los.n())]; this.wl = null; this.adresat = null; z.cd = 0.18; } return; }
    const wzgl = H(c.v[0] - o.c.v[0], c.v[1] - o.c.v[1]); if (this.los.szansa(kl(0.36 + 0.2 * zasl + 0.2 * ty + 0.18 * um(z.u.agr) + 0.03 * wzgl + (wsl ? 0.08 : 0) - (this.wPolu(o.c.p[0], o.c.p[1], z.sd) ? 0.2 : 0), 0.04, 0.85) * (this.palec(z) && !wsl ? 0.4 : 1))) this.faul(z, o, wsl, ty > 0); else z.stun = wsl ? 0.5 : lin(0.45, 0.26, od); // minięty
  }
  faul(z: Zaw, o: Zaw, wsl: boolean, zTylu = false) {
    const D = this.dr[z.sd], x = o.c.p[0], y = o.c.p[1], karny = this.wPolu(x, y, z.sd), dgBr = H(-HX * D.kier - x, y), sam = dgBr < 30 && Math.abs(y) < 22 && this.na(z.sd).filter((q) => !q.br && q !== z && q.c.p[0] * D.kier < x * D.kier + 0.5 && this.odl(q, x, y) < 14).length === 0; D.st.faule++; z.st.fau++; this.licz(`~faul ${this.palec(z) ? "palec" : "si"} ${wsl ? "wślizg" : z.a?.r ?? "bez akcji"}${zTylu ? " z tyłu" : ""}`); this.upadek(o); pozniSlizg(z, o); let kartka: 0 | 1 | 2 = 0;
    if (sam && !karny) kartka = 2; else if (sam || (wsl && this.los.szansa(zTylu ? 0.6 : 0.4)) || this.los.szansa(0.15 + 0.14 * um(z.u.agr) + (x * D.kier < -14 ? 0.08 : 0))) kartka = 1; if (kartka === 1) { z.zolte++; if (z.zolte > 1) kartka = 2; } // Przepis 12: pozbawienie realnej szansy (DOGSO)
    if (!karny && !kartka && !this.korzysc && x * -D.kier > -8 && this.los.szansa(0.75)) { // Przepis 5: korzyść — poszkodowani mają piłkę i miejsce, sędzia pokazuje „graj”
      const b = this.b.p, m = this.dr[o.sd].z.filter((q) => q !== o && !q.poza && q.stun <= 0 && !q.br).map((q) => ({ q, d: this.odl(q, b[0], b[2]) })).sort((p, q) => p.d - q.d)[0], r = this.dr[z.sd].z.filter((q) => q !== z && !q.poza && q.stun <= 0).map((q) => this.odl(q, b[0], b[2])).sort((p, q) => p - q)[0] ?? 9; z.stun = Math.max(z.stun, 0.6);
      if (m && m.d < 7 && m.d < r - 0.8) { this.korzysc = { sd: o.sd, do: this.t + 2.6, typ: "wolny", x: kl(x, -HX + 1, HX - 1), z: kl(y, -HZ + 0.6, HZ - 0.6) }; this.adresat = m.q; this.wl = null; this.zd.push({ r: "korzysc", kto: z, ofiara: o, x, z: y }); return; } }
    this.zd.push({ r: "faul", kto: z, ofiara: o, kartka, karny, x, z: y }, { r: "gwizdek" }); this.przerwa(karny ? "karny" : "wolny", o.sd, karny ? -D.kier * (HX - KARNY) : kl(x, -HX + 1, HX - 1), karny ? 0 : kl(y, -HZ + 0.6, HZ - 0.6), kartka ? 2.4 : 1.3); if (kartka === 2) { z.poza = true; if (this.ster === z) this.ster = null; }
  }

  // ——— zasady ———
  private spalony(z: Zaw): boolean { if (!this.naSpalonym.includes(z)) return false; this.naSpalonym = []; const D = this.dr[z.sd]; D.st.spal++; this.zd.push({ r: "spalony", kto: z, linia: this.liniaPod, nap: z.xSpal ?? z.c.p[0], tPod: this.tKop }, { r: "gwizdek" }); this.przerwa("wolny", (1 - z.sd) as Strona, kl(z.c.p[0], -HX + 2, HX - 2), kl(z.c.p[1], -HZ + 1, HZ - 1), 1.2, true); return true; }
  /** Przepis 12: niebezpieczna gra — noga na wysokości głowy rywala, bez kontaktu. Rzut wolny pośredni; w polu bramkowym z jego linii (Przepis 13). */
  private niebezpieczna(z: Zaw, o: Zaw) { const D = this.dr[z.sd]; let x = o.c.p[0]; const y = o.c.p[1]; D.st.faule++; z.st.fau++; this.licz("~niebezpieczna gra"); if (x * D.kier < -(HX - 5.5) && Math.abs(y) < 9.16) x = -(HX - 5.5) * D.kier; this.zd.push({ r: "faul", kto: z, ofiara: o, kartka: 0, karny: false, x, z: y, posredni: true }, { r: "gwizdek" }); this.przerwa("wolny", o.sd, kl(x, -HX + 1, HX - 1), kl(y, -HZ + 0.6, HZ - 0.6), 1.3, true); }
  private zasady() {
    if (this.trzyma) return; const [x, y, z] = this.b.p, s = znak(x);
    if (this.seria) { if (Math.abs(x) > HX + R) return this.wynikSerii(Math.abs(z) < BZ && y < BY && s > 0); if (Math.abs(z) > HZ || this.t - this.tKop > 3.2) this.wynikSerii(false); return; }
    if (Math.abs(x) > HX + R) { const br: Strona = this.dr[0].kier === -s ? 0 : 1, at = (1 - br) as Strona, strz = this.strzal?.kto ?? null; if (Math.abs(z) < BZ && y < BY && !this.zeWznowienia(at, ["aut", "rekaBr"]) /* Przepisy 10, 15: prosto z autu i z rąk bramkarza gola nie ma */) return this.gol(at);
      if (this.ost?.sd === br) { this.dr[at].st.rozne++; this.zd.push({ r: "roznyDany", sd: at, strzelec: strz }); this.przerwa("rozny", at, s * (HX - 0.25), znak(z) * (HZ - 0.25), 1.6); } else { this.zd.push({ r: "odBramki", sd: br, strzelec: strz }); this.przerwa("odBramki", br, s * (HX - 5.5), znak(z) * 4.5, 1.3); } return; }
    if (Math.abs(z) > HZ + R) { const sd = (this.ost ? 1 - this.ost.sd : 0) as Strona; this.zd.push({ r: "aut", sd, strzelec: null }); this.przerwa("aut", sd, kl(x, -HX + 0.8, HX - 0.8), znak(z) * HZ, 0.7); }
  }
  /** Naruszenie przy rzucie karnym (Przepis 14.2): kto i jak — ustalone przy rozbiegu, więc widać je na boisku; skutek zależy od tego, czy piłka wpadła. Częstości i skutki z modelu gry (engine/przepisyIfab). */
  narKar: { n: NaruszenieKarnego; /** chwila kopnięcia (−1 — jeszcze przed nim) */ t: number; sd: Strona; x: number; z: number; kto: Zaw; strz: StanMeczu["strzal"] } | null = null; private powtKar = 0;
  private losujNaruszenie(w: Wzn) {
    this.narKar = null; if (this.powtKar > 1) return; let r = this.los.n(); const n = (Object.keys(NARUSZENIA_KARNEGO) as NaruszenieKarnego[]).find((k) => (r -= NARUSZENIA_KARNEGO[k]) < 0); if (n) this.naruszenie(w, n);
  }
  /** Winny rusza się przed strzałem: bramkarz wychodzi przed linię, obrońca albo partner strzelca wbiega w pole karne. */
  naruszenie(w: Wzn, n: NaruszenieKarnego) {
    const k = this.dr[w.sd].kier, o = (1 - w.sd) as Strona, br = this.bramkarz(o); this.narKar = { n, t: -1, sd: w.sd, x: w.x, z: w.z, kto: w.kto, strz: null }; if (n === "bramkarzZLinii" && br) this.cele.set(br.id, [k * (HX - 1), 0]);
    for (const sd of n === "wbiegniecieObroncy" ? [o] : n === "wbiegniecieAtak" ? [w.sd] : n === "obieDruzyny" ? [o, w.sd] : []) { const z = this.na(sd).filter((q) => !q.br && q !== w.kto).sort((a, b) => this.odl(a, w.x, w.z) - this.odl(b, w.x, w.z))[0]; if (z) this.aktorzy.set(z.id, { x: k * (HX - 7.5), y: z.c.p[1] * 0.55, v: 6.6 }); }
  }
  /** Wynik kopnięcia znany: gwizdek i powtórka albo rzut wolny pośredni. `false` — gra (albo gol) bez zmian. Powtarzany karny nie liczy się do statystyk. */
  skutekKarnego(wynik: WynikKopniecia): boolean {
    const q = this.narKar; if (!q) return false; this.narKar = null; const sk = skutekNaruszenia(q.n, wynik); if (sk !== "powtorka" && sk !== "posredni") return false; const st = this.dr[q.sd].st, s = q.strz; if (s) { st.strz--; q.kto.st.strz--; st.xg = Math.max(0, st.xg - s.xg); if (s.celny) { st.cel--; q.kto.st.cel--; } }
    let kartka: 0 | 1 | 2 = 0; if (q.n === "zwod") { kartka = 1; if (++q.kto.zolte > 1) { kartka = 2; q.kto.poza = true; if (this.ster === q.kto) this.ster = null; } } this.licz("~karny: przepis 14"); this.zd.push({ r: "karnyPrzepis", kto: q.kto, naruszenie: q.n, wynik, skutek: sk, kartka }, { r: "gwizdek" });
    const n = this.powtKar; if (sk === "powtorka") { this.przerwa("karny", q.sd, q.x, q.z, 2.8); this.powtKar = n + 1; } else this.przerwa("wolny", (1 - q.sd) as Strona, q.x, q.z, 1.8, true); return true;
  }
  private sprawdzKarny(): boolean {
    const q = this.narKar; if (!q || q.t < 0) return false; if (this.strzal) q.strz = this.strzal; const [x, y, z] = this.b.p; if (this.zd.some((e) => e.r === "obrona")) return this.skutekKarnego("obrona");
    return ((Math.abs(x) > HX + R && !(Math.abs(z) < BZ && y < BY)) || Math.abs(z) > HZ + R || this.t - q.t > 2.2) && this.skutekKarnego("pudlo");
  }
  private gol(sd: Strona) { if (this.narKar && this.narKar.t >= 0 && this.wzn?.typ === "karny" && this.skutekKarnego("gol")) return; const D = this.dr[sd], s = this.strzal && this.strzal.kto.sd === sd ? this.strzal : null, l = this.ost!, sam = !s && l.sd !== sd, kto = s?.kto ?? l, karny = this.wzn?.typ === "karny", as = !sam && !karny && this.przedPodaniem && this.przedPodaniem !== kto && this.przedPodaniem.sd === sd ? this.przedPodaniem : null; D.gole++; if (s) this.strzalCelny(s); else if (!sam) this.golBezStrzalu(kto); if (!sam) kto.st.gole++; if (as) as.st.as++; this.golSd = sd; this.golKto = sam ? this.na(sd).find((z) => z.linia === 3) ?? kto : kto; this.wl = this.adresat = null; this.faza = "gol"; this.tFazy = 0; this.wzn = null; this.zd.push({ r: "gol", sd, kto, asysta: as, samoboj: sam, karny, dg: s?.dg ?? 0, v: s?.v ?? predkosc(this.b) * 3.6, glowa: !!s?.glowa }, { r: "gwizdek" }); }
  private wynikSerii(gol: boolean, obrona = false) { const S = this.seria!, kto = this.strzal?.kto ?? this.kopnal!; S.w[S.t].push(gol); this.zd.push({ r: "seria", kto, gol, obrona }); S.t = (1 - S.t) as Strona; this.faza = "stop"; this.tFazy = 0; this.wl = this.trzyma = null; this.nast = null; }
  /** Kolejny rzut karny serii (Przepis 10): wykonawca z listy trenera. */
  karnySerii(sd: Strona, wykonawca?: string, _los?: LosKarnego) { this.seria ??= { t: sd, w: [[], []] }; this.seria.t = sd; this.seria.wykonawca = wykonawca; this.dr[sd].kier = 1; this.dr[1 - sd].kier = -1; this.przerwa("karny", sd, HX - KARNY, 0, 1.4); }
  koniecSerii(obrona: boolean) { if (this.seria && this.faza === "gra") this.wynikSerii(false, obrona); }

  // ——— wznowienia ———
  przerwa(typ: RodzajWzn, sd: Strona, x: number, z: number, czas: number, posredni = false) { this.narKar = null; if (typ !== "karny" || this.nast?.typ !== "karny") this.powtKar = 0; this.faza = "stop"; this.tFazy = 0; this.nast = { typ, sd, x, z, czas, posredni }; this.wl = this.trzyma = null; this.adresat = null; this.bufor = null; this.naSpalonym = []; this.podawal = null; this.korzysc = null; this.ustawPosiadanie(sd); for (const q of this.zaw) q.bieg = null; this.celeWznowienia(); }
  rozpocznij(sd: Strona) { this.przerwa("srodek", sd, 0, 0, 0); this.strzal = null; this.przedPodaniem = null; this.ustaw(true); }
  /** Miejsca zawodników na wznowienie (idą tam już w przerwie). */
  private celeWznowienia() {
    const n = this.nast!, C = this.cele; C.clear(); this.mur = []; if (n.typ === "karny") this.wyborBr = 0; const D = this.dr[n.sd], k = D.kier, gx = HX * k, dg = H(gx - n.x, n.z), kto = wykonawcaSfg(this, n), los = this.los;
    if (n.typ === "srodek") { for (const Q of this.dr) for (const z of Q.z) { let x = z.br ? -HX + 2 : -1.2 - (1 - z.gl) * 23, w = z.bok * 25; if (Q !== D && H(x, w) < KOLO + 0.4) { const s = (KOLO + 0.4) / Math.max(0.1, H(x, w)); x *= s; w *= s; } C.set(z.id, [x * Q.kier, w * Q.kier]); }
      for (let it = 0; it < 8; it++) for (const Q of this.dr) for (const z of Q.z) for (const q of Q.z) { const A = C.get(z.id), B = C.get(q.id); if (z.id >= q.id || !A || !B) continue; let dx = B[0] - A[0], dz = B[1] - A[1], d = H(dx, dz); if (d >= 4) continue; if (d < 0.05) { dx = 0; dz = d = 1; } const s = (4 - d) / 2 / d; for (const [p, w] of [[A, -s], [B, s]] as [P2, number][]) { p[0] += dx * w; p[1] = kl(p[1] + dz * w, -HZ + 1.5, HZ - 1.5); p[0] = Math.min(p[0] * Q.kier, -0.8) * Q.kier; const r = H(p[0], p[1]); if (Q !== D && r < KOLO + 0.4 && r > 0.1) { p[0] *= (KOLO + 0.4) / r; p[1] *= (KOLO + 0.4) / r; } } } // nikt nie stoi na koledze
      C.set(kto.id, [-0.5 * k, 0.1]); return; } // Przepis 8
    const bokMuru = (this.bokMuru = Math.abs(n.z) > 3 ? znak(n.z) : kto.lewa ? k : -k); // słupek zasłaniany przez mur: bliższy, a na wprost ten, nad którym strzelec podkręca
    const at = this.na(n.sd).filter((z) => !z.br && z !== kto), ob = this.na((1 - n.sd) as Strona).filter((z) => !z.br), blisko = (n.typ === "rozny" || (n.typ === "wolny" && dg < 38 && Math.abs(n.z) < 30)) && n.x * k > 12;
    for (const z of this.zaw) if (!z.poza && z.br) C.set(z.id, z.sd === n.sd ? (z === kto ? [n.x, n.z] : [-k * (HX - 12), 0]) : n.typ === "karny" ? [gx - 0.1 * k, 0] : n.typ === "rozny" ? [gx - k * 2.3, -0.6 * znak(n.z)] : dg < 32 ? [gx - k * 0.9, -bokMuru * 0.7 + n.z * 0.04] : dg < 45 ? [gx - k * 0.9, kl(n.z * 0.1, -2.4, 2.4)] : [gx - k * 7, 0]);
    if (this.seria) { // Przepis 10: wszyscy w kole środkowym (drużyny objęte, w dwóch rzędach), bramkarz strzelających na linii bramkowej, przy rogu pola karnego
      for (const Q of this.dr) { let i = 0; for (const z of Q.z) if (!z.poza && z !== kto && !(z.br && Q !== D)) C.set(z.id, z.br ? [gx - k * 0.35, POLE_KARNE_Z + 0.5] : [-1.1 * k, (z.sd ? 1 : -1) * (0.95 + i++ * ODSTEP_SERII)]); } C.set(kto.id, [n.x - k * 2.6, n.z + (kto.lewa ? 1 : -1) * k * 0.9]); return; }
    if (n.typ === "karny") { [...at, ...ob].forEach((z, i) => { const r = i % 2 ? 1 : -1, w = Math.ceil(i / 2), z0 = 3.2 + w * 2.4; C.set(z.id, w < 6 ? [gx - k * Math.max(POLE_KARNE + 0.6 + (w % 3) * 0.7, KARNY + Math.sqrt(Math.max(0, (KOLO + 0.35) ** 2 - z0 * z0))), r * z0] : [gx - k * (26 + w * 3), r * w * 3]); }); C.set(kto.id, [n.x - k * 2.6, n.z + (kto.lewa ? 1 : -1) * k * 0.9]); return; } // Przepis 14: poza polem, 9,15 m od piłki
    if (blisko) { // zawodnicy w polu karnym: atakujący na wolnych pozycjach, obrońcy między nimi a bramką
      const pkt: P2[] = [[6.5, -znak(n.z) * -4.5], [9, 0], [7, znak(n.z) * -3.5], [11.5, znak(n.z) * 5], [12, znak(n.z) * -6], [17, 1], [21, znak(n.z) * -8]], sk = at.slice().sort((a, b) => b.u.glow + b.wzrost * 0.4 + (b.linia === 3 ? 8 : 0) - (a.u.glow + a.wzrost * 0.4 + (a.linia === 3 ? 8 : 0))), ile = n.typ === "rozny" ? 6 : 5, wPolu = sk.slice(0, ile); wPolu.forEach((z, i) => C.set(z.id, [gx - k * (pkt[i][0] + los.n()), pkt[i][1] + los.g() * 0.7]));
      const mur = n.typ === "wolny" && dg < 32 ? ob.slice().sort((a, b) => b.wzrost - a.wzrost).slice(0, Math.abs(n.z) < 14 ? (dg < 21 ? 6 : dg < 25 ? 5 : dg < 30 ? 4 : 2) : dg < 28 ? 3 : 2) : [], ux = (gx - n.x) / dg, uz = -n.z / dg; this.mur = mur; const px = gx - n.x, pz = bokMuru * BZ - n.z, pl = (KOLO * (ux * pz - uz * px)) / (ux * px + uz * pz), bs = znak(ux * bokMuru); /* skrajny w murze stoi na linii piłka–słupek, reszta w stronę środka bramki; drugą połowę bierze bramkarz */ mur.forEach((z, i) => { const s = pl + bs * (0.12 - i * 0.58); C.set(z.id, [n.x + ux * KOLO - uz * s, n.z + uz * KOLO + ux * s]); });
      const kr = ob.filter((z) => !mur.includes(z)).sort((a, b) => b.u.kryc + b.wzrost * 0.3 - a.u.kryc - a.wzrost * 0.3); kr.forEach((z, i) => { const m = wPolu[i]; if (m) { const c = C.get(m.id)!, dx = gx - c[0], dz = -c[1] * 0.6, q = H(dx, dz) || 1; C.set(z.id, [c[0] + (dx / q) * 0.9, c[1] + (dz / q) * 0.9]); } else if (i === wPolu.length) C.set(z.id, [gx - k * 0.8, znak(n.z) * 3]); else C.set(z.id, [gx - k * (16 + (i - wPolu.length) * 5), (i % 2 ? 1 : -1) * 6]); });
      at.filter((z) => !wPolu.includes(z)).forEach((z, i) => C.set(z.id, i === 0 && n.typ === "rozny" ? [n.x - k * 9, n.z - znak(n.z) * 5] : [gx - k * (32 + i * 7), (i % 2 ? 1 : -1) * (6 + i * 3)])); C.set(kto.id, [n.x - ux * 1.4, n.z - uz * 1.4]); return; }
    const a = kto.br ? [k, 0] : n.typ === "aut" ? [0, -znak(n.z)] : [(gx - n.x) / (dg || 1), -n.z / (dg || 1)]; C.set(kto.id, n.typ === "aut" ? [n.x, n.z + 0.3 * znak(n.z)] : [n.x - a[0] * 1.1, n.z - a[1] * 1.1]);
  }
  /** Gra na czas (Przepisy 15.2 i 16.2): drużyna SI, która prowadzi albo broni wyniku w końcówce, czasem przeciąga wrzut i rzut od bramki — częstość jak w modelu gry (przepisyIfab/sytuacje). */
  private zwleka(typ: RodzajWzn, sd: Strona) { if (this.czl === sd || this.seria || (typ !== "aut" && typ !== "odBramki") || (this.dr[sd].gole <= this.dr[1 - sd].gole && this.zegar < 80 * 60)) return false; return this.los.szansa(typ === "aut" ? CEL_NA_MECZ.wrzut5s / SYTUACJE_NA_MECZ.zywo.wrzut : CEL_NA_MECZ.odBramki5s / SYTUACJE_NA_MECZ.zywo.odBramki); }
  private ustaw(bezBiegu = false) {
    const n = this.nast!, kto = wykonawcaSfg(this, n), k = this.dr[n.sd].kier, dg = H(HX * k - n.x, n.z), ciecie = bezBiegu || n.typ === "srodek" || n.typ === "karny" || n.typ === "rozny" || (n.typ === "wolny" && dg < 36);
    this.b = nowaPilka(n.x, n.z); this.faza = "wznowienie"; this.tFazy = 0; this.torT = -1; this.wzn = { typ: n.typ, sd: n.sd, x: n.x, z: n.z, kto, od: this.t, gotowy: false, dg, cel: null, posredni: n.posredni, zwleka: this.zwleka(n.typ, n.sd) };
    for (const z of this.zaw) { if (z.poza) continue; const c = this.cele.get(z.id); if (ciecie && c) { z.c.p = [c[0], c[1]]; z.c.v = [0, 0]; z.c.cel = [c[0], c[1]]; z.c.celV = 0; z.a = null; zerujRuch(z); z.nrC = (z.nrC ?? 0) + 1; z.gl2 = undefined; z.stun = 0; z.c.y = z.c.vy = 0; const x = n.x - c[0], w = n.z - c[1], q = H(x, w); if (q > 0.2) z.c.h = [x / q, w / q]; } else if (z.a?.r === "upadek" && z.a.t > 0.6) { /* wstaje sam */ } }
    this.aktorzy.delete(kto.id); /* wznawiający nie zostaje w scence (np. przy kontuzjowanym) */
    if (n.typ === "aut" && this.odl(kto, n.x, n.z) < 1.2) this.trzyma = kto; this.ost = kto; if (this.czl !== null && !this.tylko) this.ster = n.sd === this.czl ? (kto.br ? this.ster : kto) : this.najblizszy(n.x, n.z, this.czl, null, false).z; this.zd.push({ r: "ustawienie", typ: n.typ, sd: n.sd, kto, x: n.x, z: n.z });
  }
  /** Skąd i jak dobiega: podanie — krok, dwa; długa piłka i strzał — 3–4 kroki, lekko z boku, jak kopie się tą nogą. */
  private rozbieg(w: Wzn, plan: Plan): Rozbieg {
    const z = w.kto, c = z.c, dx = plan.cel[0] - w.x, dz = plan.cel[2] - w.z, n = H(dx, dz) || 1, ux = dx / n, uz = dz / n, mocne = /strzal|technicznie|gora|dosrod|wykop|wybicie/.test(plan.typ), palec = this.czl === w.sd && z === this.ster, noga = z.lewa ? "l" as const : "r" as const, s = noga === "r" ? -1 : 1, kat = mocne ? 0.5 : 0.25;
    let ax = ux * Math.cos(kat) + uz * s * Math.sin(kat), az = uz * Math.cos(kat) - ux * s * Math.sin(kat), d = w.typ === "srodek" ? 0.5 : w.typ === "karny" ? 3.2 : mocne ? 2.7 : 1.1; if (palec) d = Math.min(d, 1.8);
    { const bx = w.x - c.p[0], bz = w.z - c.p[1], q = H(bx, bz); if (palec && q > 0.9 && q < 3.6 && (bx * ux + bz * uz) / q > 0.4) { ax = bx / q; az = bz / q; d = q - 0.5; } } // palec nie czeka: rusza z miejsca, w którym stoi
    const px = w.x - ax * 0.5 - az * s * 0.13, pz = w.z - az * 0.5 + ax * s * 0.13; return { plan, px, pz, sx: px - ax * d, sz: pz - az * d, ax, az, v: w.typ === "karny" ? 4.4 : mocne ? 4.6 : 2.8, noga, mocne, od: this.t, biegnie: false };
  }
  private czekajNaWznowienie(dt: number) {
    const w = this.wzn!, z = w.kto, c = z.c, cel = this.cele.get(z.id) ?? [w.x, w.z]; void dt; if (!w.gotowy) { const d = H(c.p[0] - cel[0], c.p[1] - cel[1]); if (d > 0.45 && this.tFazy < 7) this.idz(z, cel[0], cel[1], d > 6 ? 7 : 3.4); else { if (d > 1.6) { c.p = [cel[0], cel[1]]; z.nrC = (z.nrC ?? 0) + 1; } c.celV = 0; w.gotowy = true; w.od = this.t; if (w.typ === "aut") this.trzyma = z; } return; }
    if (this.aktorzy.size) this.aktorzy.delete(z.id);
    const mój = this.czl === w.sd && z === this.ster, czas = this.t - w.od, ile = w.typ === "karny" ? 1.7 : w.typ === "rozny" ? 1.5 : w.typ === "wolny" && w.dg < 36 ? 1.8 : w.typ === "srodek" ? 1 : w.typ === "aut" ? 0.55 : 0.9, q = w.rozb;
    if (q) { // ma już plan: cofa się na miejsce, patrząc na piłkę, potem dobiega i kopie w biegu
      if (!q.biegnie) { const d = this.odl(z, q.sx, q.sz); if (d > 0.3 && (mój ? this.t - q.od < 0.45 : czas < ile + 1.6)) { this.idz(z, q.sx, q.sz, mój ? 3.6 : d > 2 ? 3 : 1.8, 0.5); this.patrz(z, 0.16); return; } if (!mój && czas < ile) { c.celV = 0; this.patrz(z, 0.12); return; } q.biegnie = true; const dl = H(q.px - c.p[0], q.pz - c.p[1]); z.fk = (FAZA[q.noga] - dl / dlKroku(q.v * 0.75, z.wzrost) + 4) % 1; }
      if (this.t - q.od > 9 && !z.a) { this.aktorzy.delete(z.id); c.p = [q.px - q.ax * 0.6, q.pz - q.az * 0.6]; c.v = [q.ax * 2, q.az * 2]; z.nrC = (z.nrC ?? 0) + 1; q.od = this.t; } // bezpiecznik: coś go trzyma — gra nie może stanąć
      this.idz(z, q.px + q.ax * 1.5, q.pz + q.az * 1.5, q.v, 0.95); const v = Math.max(H(c.v[0], c.v[1]), 1.3), do_ = (q.px - c.p[0]) * q.ax + (q.pz - c.p[1]) * q.az, za = Math.max(0, do_ / v); if (z.a?.r === "kop") { if (!z.a.zrobione) { z.a.kontakt = z.a.t + za; z.a.koniec = z.a.kontakt + (q.mocne ? 0.42 : 0.28); } } else if (!z.a && za < 0.42) z.a = { r: "kop", t: 0, kontakt: za, koniec: za + 0.42, plan: q.plan, zrobione: false, noga: q.noga, mocne: q.mocne }; return;
    }
    if (z.a) return; c.celV = 0; if (!this.steruje(z)) this.patrz(z, w.typ === "aut" ? 0.06 : 0.12); const licz = odlicza(this); if (licz && this.t - licz.od > 5) return zaDlugo(this, licz); if (w.zwleka) return; if (mój ? czas < (this.bezLimitu ? 1e9 : this.seria ? 9 : this.pomoc === 2 ? 14 : licz ? NAMYSL + 4.4 : 14) : czas < (w.typ === "aut" ? ile : ile * 0.3)) return; // sędzia odlicza graczowi 5 s: z pomocą zespół zdąży wznowić sam, w sterowaniu ręcznym piłkę dostaje rywal
    zagranieWznowienia(this, w);
  }
  /** Wyskok do piłki: szczyt wyskoku ma wypaść w chwili kontaktu za `za` sekund na wysokości y. */
  wyskocz(z: Zaw, za: number, y: number, plan: Plan | null) { if (!this.wolny(z)) return; const czolo = z.wzrost * 0.0094, h = kl(y - czolo + 0.05, 0, 0.75), vy = Math.sqrt(2 * 9.81 * h); if (za > vy / 9.81 + 0.05) return; if (h > 0.08) wyskok(z.c, z.u.skocz, vy); z.a = { r: "glowka", t: 0, kontakt: Math.max(0.02, za), koniec: za + 0.45, plan, zrobione: false }; this.zd.push({ r: "wyskok", kto: z }); }
}
