// SILNIK HALI (futsal): własny przebieg gry 5 na 5 — czysta gra z zatrzymywanym zegarem, aut i róg nogą, piłka od bramki ręką, 4 sekundy,
// faule akumulowane (od szóstego rzut z 10 m bez muru), osłabienie 2 minuty albo do gola, bramkarz najwyżej raz bez dotknięcia rywala.
// Przepisy: FIFA Futsal Laws of the Game 2025/26. Fizyka: fizyka.ts · mechanika: mechanika.ts · decyzje i taktyka: si.ts. Z 11 × 11 i plażą
// wspólny jest tylko stan (stan.ts — łącze ze sceną i ligą), szkielet kroku i pomocnicza matematyka.
import { obrocKu, wyskok } from "../../../../../src/ui/mecz3d/rdzen/ciala";
import { kopia, nowaPilka, predkosc, R, type V3 } from "../../../../../src/ui/mecz3d/rdzen/pilka";
import { BY, BZ, H, HX, HZ, KARNY, kl, lin, POLE_KARNE, rampa, um, znak, type P2, type Strona } from "../model";
import { cialoNa, krokTulowia, najblizej, noga, omin, leciPoPodcieciu, odLezacegoRywala, przesun, vSlizgu, zderzenia } from "../pomoc";
import { dlKroku, doNogi, FAZA, zerujRuch } from "../ruch";
import { NT, StanMeczu, type Plan, type RodzajWzn, type Rozbieg, type Wzn, type Zaw } from "../stan";
import type { Polecenie, Wejscie } from "../wejscie";
import { krokGracza, planGracza } from "./gracz";
import { HALA, krokPilki } from "./fizyka";
import { bramkarz, czasDo, klad, kontakty, MH, odbior, prowadz, slizgTrafia, uderz, wslizg, zamach, zwod } from "./mechanika";
import { krokPomocy } from "../polecenia";
import { odlicza, zaDlugo } from "../odliczanie";
import { decyzja, dokad, naciska, lotny, radosc, ruch, szansa, ustawienie, wykonawca, wyrzut, zagranie, zPierwszej } from "./si";

export const PRZEPISY_HALI = { okresy: 2, minut: 20, sekundy: 4, odleglosc: 5, faule: 5, przedluzony: 10, oslabienie: 120 } as const;
export interface OpcjeHali { ziarno: number; minuty: number; /** 0..1 — jak dobrze myśli SI rywala gracza */ poziom: number }

export class GraHali extends StanMeczu {
  /** czy bramkarz może znowu dostać piłkę na własnej połowie (rywal jej dotknął) */ mozeDoBr: [boolean, boolean] = [true, true]; /** rodzaj ostatniego wznowienia */ wznTyp: RodzajWzn | null = null; /** wykluczeni: do kiedy drużyna gra w osłabieniu [s zegara] */ kary: { z: Zaw; do: number }[] = [];
  constructor(readonly o: OpcjeHali) { super(o.ziarno, "futsal", { mecz: 40, okres: PRZEPISY_HALI.minut, minuty: o.minuty }); }
  dodaj(z: Zaw) { super.dodaj(z); cialoNa(z.c, z.u, z.br, HALA.ruch); }
  wslizg(z: Zaw) { wslizg(this, z); } wslizgBlok(z: Zaw, x: number, y: number) { klad(this, z, x, y); }
  lepsi(sd: Strona) { return kl(Math.log(this.przewaga[sd] / this.przewaga[1 - sd]), -1, 1); }
  /** Siła ataku i obrony (0..1): w hali liczą się technika na małej przestrzeni, zwrotność, decyzje i bramkarz. */
  sily(sd: Strona): [number, number] { let a = 0, o = 0, n = 0; for (const z of this.na(sd)) { const u = z.u; if (z.br) { o += 1.6 * (um(u.ref) * 0.6 + um(u.jeden) * 0.4); continue; } n++; a += (um(u.dryb) + um(u.podK) * 1.2 + um(u.przyj) + um(u.wyk) + um(u.dec) + um(u.zwin) * 0.6) / 5.8; o += (um(u.odb) + um(u.kryc) + um(u.przew) + um(u.ust) + um(u.zwin) * 0.6) / 4.6; } return [a / (n || 1), o / (n + 1.6)]; }
  presja(z: Zaw): number { const x = z.c.p[0] + z.c.v[0] * 0.15, y = z.c.p[1] + z.c.v[1] * 0.15; let d = 9; for (const q of this.dr[1 - z.sd].z) if (!q.poza && q.stun < 0.12) d = Math.min(d, this.odl(q, x, y)); return 1 - rampa(d, 0.55, 2.3); }
  /** 0..1 — świeże przejęcie: rywal nie zdążył się ustawić */ kontra(sd: Strona) { return this.posiada === sd ? 1 - rampa(this.t - this.posOd, 0.6, 3.2) : 0; }
  wPolu(x: number, z: number, sd: Strona) { const gx = x * -this.dr[sd].kier; if (gx > HX + 0.3 || gx < HX - POLE_KARNE) return false; const dx = HX - gx, dz = Math.max(0, Math.abs(z) - BZ); return dx * dx + dz * dz < POLE_KARNE * POLE_KARNE; } // łuki 6 m od słupków
  szansaGola(ax: number, z: number, sd: Strona) { void sd; return szansa(ax, z); }
  dokad(z: Zaw): P2 { return dokad(this, z); }
  planGracza(z: Zaw, p: Polecenie, we: Pick<Wejscie, "x" | "z">): Plan | null { return planGracza(this, z, p, we); }
  zPierwszej(z: Zaw, za?: number) { return zPierwszej(this, z, za); }
  spotkanie(z: Zaw) { return najblizej(this.b, z.c); }
  nogaDoPilki(z: Zaw) { return noga(this.b, z.c, z.lewa); }

  // ——— przebieg ———
  krok(dt: number, we?: Wejscie) {
    this.t += dt; this.tFazy += dt; this.n++; const gra = this.faza === "gra"; if (gra) { if (!this.seria) this.zegar += dt * this.skala; if (this.posiada !== null) this.dr[this.posiada].st.pos += dt; } if (this.kary.length) this.osłabienia();
    if (gra && this.korzysc) { const q = this.korzysc, o = this.wl ?? this.trzyma; if (o && o.sd !== q.sd) { this.korzysc = null; this.zd.push({ r: "gwizdek" }); this.przerwa("wolny", q.sd, q.x, q.z, 1); } else if (this.t > q.do || this.strzal) this.korzysc = null; }
    { const k = 1 - Math.exp(-dt / (gra ? 0.9 : 0.25)); this.bs[0] += (this.b.p[0] - this.bs[0]) * k; this.bs[1] += (this.b.p[2] - this.bs[1]) * k; } if (this.n % 5 === 0 || this.torT < 0) { this.policzTor(); this.postrzegaj(); }
    for (const z of this.zaw) { if (z.poza) continue; z.cd -= dt; z.stun -= dt; z.tDec -= dt; z.dotk -= dt; if (z.bieg && this.t > z.bieg.do) z.bieg = null; if (this.wl === z || this.trzyma === z) z.trzymaOd += dt; else z.trzymaOd = 0; } this.reczny = false; this.pressing = this.czl !== null && !!we?.odbior; if (we && this.czl !== null && (gra || this.faza === "wznowienie")) krokGracza(this, we, dt);
    if (this.n % 5 === 2) for (const D of this.dr) ruch(this, D); const leci = gra && !this.wl && !this.trzyma && predkosc(this.b) > 6; if (this.n % 5 === 2 || leci) for (const D of this.dr) { const b = this.bramkarz(D.sd); if (b && !this.steruje(b) && lotny(this, D) !== b) bramkarz(this, b); }
    if (gra && this.wl && !this.steruje(this.wl) && !this.wl.a && this.n % 3 === 0) decyzja(this, this.wl);
    if (this.pomocO) krokPomocy(this, (z, o) => naciska(this, this.dr[z.sd], z, o, true));
    for (const z of this.zaw) if (!z.poza) this.ruszCialo(z, dt, gra);
    if (this.faza !== "wznowienie") for (const s of zderzenia(this.zaw.filter((z) => !z.poza && z.a?.r !== "wslizg").map((z) => z.c), dt, HALA.ruch.promien, 2.2)) if (this.t - (this.starcia.get(s.a + s.b) ?? -9) > 0.7) { this.starcia.set(s.a + s.b, this.t); this.zd.push({ r: "starcie", s }); }
    if (gra) { const q = odlicza(this); if (q && this.t - q.od > q.ile) zaDlugo(this, q); } // 4 sekundy bramkarza na własnej połowie, ręką albo nogą: rzut wolny pośredni
    if (this.faza === "stop" && this.nast) this.podsun(); this.krokPilki(dt); if (this.faza === "gra") this.zasady(); else if (this.faza === "stop" && this.nast && this.tFazy > this.nast.czas) this.ustaw(); else if (this.faza === "wznowienie") this.czekaj();
  }
  private ruszCialo(z: Zaw, dt: number, gra: boolean) {
    const c = z.c; if (z.a) this.krokAkcji(z, dt); const ak = this.aktorzy.size && !z.a ? this.aktorzy.get(z.id) : undefined; if (ak) { c.cel = [ak.x, ak.y]; c.celV = H(ak.x - c.p[0], ak.y - c.p[1]) < 0.35 ? 0 : ak.v; z.pil = 0.2; }
    const st = this.steruje(z), cel = c.cel, cv = c.celV, sam = z.a && /^(wslizg|parada|upadek)$/.test(z.a.r); if (gra && z === this.wl && !z.a) this.doDotkniecia(z); else if (!z.a && !st) omin(c, this.zaw, this.wl && this.wl.sd !== z.sd ? this.wl.c : null, 0.75);
    if (sam) { przesun(c, dt, HALA.ruch, this.skala); zerujRuch(z); } else krokTulowia(z, dt, z.a?.r === "zwod" ? 1 : z.pil, st, HALA.ruch, this.skala); c.cel = cel; c.celV = cv; const v = H(c.v[0], c.v[1]), f = (v * dt) / dlKroku(v, z.wzrost); z.fk = (z.fk + f) % 1; z.fD -= f; z.tD += dt;
    if (ak) { const x = v > 0.5 ? c.v[0] : (ak.patrz?.[0] ?? c.p[0]) - c.p[0], y = v > 0.5 ? c.v[1] : (ak.patrz?.[1] ?? c.p[1]) - c.p[1], n = H(x, y); if (n > 0.2 && !z.a) obrocKu(c, x / n, y / n, kl(6 * dt, 0, 1)); } else if ((!z.a || z.a.r === "zwod") && z !== this.wl && (v < 1.6 || (v < 3.6 && (c.v[0] * (this.b.p[0] - c.p[0]) + c.v[1] * (this.b.p[2] - c.p[1])) < 0))) this.patrz(z, (v < 1.6 ? 6 : 11) * dt); // bokiem i tyłem do kierunku biegu, twarzą do piłki
    c.p[0] = kl(c.p[0], -HX - 2.5, HX + 2.5); c.p[1] = kl(c.p[1], -HZ - 2.5, HZ + 2.5);
  }
  patrz(z: Zaw, k: number) { const x = this.b.p[0] - z.c.p[0], y = this.b.p[2] - z.c.p[1], n = H(x, y); if (n > 0.3) obrocKu(z.c, x / n, y / n, kl(k, 0, 1)); }
  /** Bieg do punktu: v — prędkość albo „ile trzeba”; pil — jak pilnie (0 przesuwa się, 1 pojedynek). */
  idz(z: Zaw, x: number, y: number, v?: number, pil?: number) { const c = z.c, d = H(x - c.p[0], y - c.p[1]); c.cel = [kl(x, -HX - 1.5, HX + 1.5), kl(y, -HZ - 1.5, HZ + 1.5)]; if (v === undefined) { c.celV = d < (H(c.v[0], c.v[1]) < 0.4 ? 0.9 : 0.35) ? 0 : kl(0.5 + d * 0.8, 0.9, 6); z.pil = pil ?? (d > 6 ? 0.5 : 0.2); } else { c.celV = v; z.pil = pil ?? (v >= 7 ? 0.85 : v >= 5 ? 0.6 : 0.35); } }
  policzTor() { this.torT = this.t; const s = kopia(this.b), T = this.tor; for (let i = 0; i < NT; i++) { if (i) for (let k = 0; k < 4; k++) krokPilki(s, 0.025, false); T[i * 4] = s.p[0]; T[i * 4 + 1] = s.p[1]; T[i * 4 + 2] = s.p[2]; T[i * 4 + 3] = H(s.v[0], s.v[2]); } }
  /** Najwcześniejsze spotkanie zawodnika z piłką na jej torze. */
  przeciecie(z: Zaw, reakcja: number, maxY = 1.2): Zaw["prz"] { const T = this.tor; for (let i = 0; i < NT; i++) { const y = T[i * 4 + 1]; if (y > maxY) continue; const x = T[i * 4], w = T[i * 4 + 2]; if (Math.abs(x) > HX + 0.3 || Math.abs(w) > HZ + 0.3) break; if (czasDo(z, x, w, reakcja) - 0.12 <= i * 0.1) return { t: i * 0.1, x, y, z: w }; } const i = (NT - 1) * 4; return { t: 4 + czasDo(z, T[i], T[i + 2]), x: T[i], y: T[i + 1], z: T[i + 2] }; }
  private postrzegaj() { const o = this.wl ?? this.trzyma; if (o) this.posiadanie(o.sd); for (const z of this.zaw) if (!z.poza) z.prz = this.przeciecie(z, z.stun > 0 ? z.stun : 0.04, z.br ? 2.2 : 1.2); }
  posiadanie(sd: Strona) { if (this.posiada !== sd) { this.posiada = sd; this.posOd = this.t; for (const z of this.dr[1 - sd].z) z.bieg = null; } }

  // ——— piłka ———
  private podsun() { const n = this.nast!, b = this.b; if (n.typ !== "wolny" && n.typ !== "aut" && n.typ !== "rozny") return; const x = n.x - b.p[0], z = n.z - b.p[2], d = H(x, z), zost = n.czas - this.tFazy; if (d < 0.15 || d > 14 || zost <= 0.02 || zost > kl(d / 9, 0.35, 1.1)) return; b.v[0] = x / zost; b.v[2] = z / zost; if (b.p[1] < 0.3) { b.v[1] = 0; b.p[1] = R; b.ziemia = true; } }
  private tSiatki = -9; private starcia = new Map<string, number>();
  private krokPilki(dt: number) {
    const b = this.b, h = this.trzyma; if (h) { const c = h.c; b.p = [c.p[0] + c.h[0] * 0.32, h.a ? 0.95 : 1.05, c.p[1] + c.h[1] * 0.32]; b.v = [0, 0, 0]; b.w = [0, 0, 0]; b.ziemia = false; return; } if (this.faza === "wznowienie") return; if (this.wl && this.faza === "gra") prowadz(this, this.wl);
    const vy = b.v[1]; for (let i = 0; i < 2; i++) { const k = krokPilki(b, dt / 2); if (k === "slupek" || k === "poprzeczka") { this.zd.push({ r: "slupek", strzelec: this.strzal?.kto ?? null, co: k }); this.licz("~obramowanie"); this.nrDotk++; this.torT = -1; } else if (k === "siatka") { if (this.t - this.tSiatki > 0.3 && predkosc(b) > 1) { this.tSiatki = this.t; this.zd.push({ r: "siatka", v: predkosc(b) }); } } else if (k === "murawa" && vy < -1.4) this.zd.push({ r: "koziol", v: -vy }); }
    if (this.faza !== "gra") return; if (!this.wl) this.zawczasu(); kontakty(this);
  }
  /** Z piłką biegnie się za nią: tor do następnego dotknięcia prowadzi za piłkę, po stronie przeciwnej do kierunku. */
  private doDotkniecia(z: Zaw) { const c = z.c, b = this.b, dx = c.cel[0] - c.p[0], dz = c.cel[1] - c.p[1], td = H(dx, dz), v = H(c.v[0], c.v[1]); if (td < 0.3 || c.celV < 0.8 || v < MH.podeszwaDo || b.p[1] > 0.6) return; const ux = dx / td, uz = dz / td, tn = kl((z.fD * dlKroku(v, z.wzrost)) / Math.max(v, 1.4), 0.12, 0.55), le = MH.przedBiegiem + 0.024 * v; if (this.steruje(z) && b.v[0] * ux + b.v[2] * uz < 0.7 * H(b.v[0], b.v[2]) + 0.1) return; const ex = b.p[0] + b.v[0] * tn - ux * le - c.p[0], ez = b.p[2] + b.v[2] * tn - uz * le - c.p[1], e = H(ex, ez); if (e < 0.12) return; c.cel = [c.p[0] + (ex / e) * 8, c.p[1] + (ez / e) * 8]; c.celV = kl(e / tn, 0.4 * c.celV, c.celV * 1.12); }
  /** Zagranie z pierwszej piłki zaczyna się, zanim piłka dojdzie. */
  private zawczasu() { const z = this.adresat; if (!z || z.br || z.a || z.stun > 0 || z.cd > 0 || this.trzyma || this.steruje(z) || z.pierwsza === this.nrDotk || this.ost?.sd !== z.sd || this.b.p[1] > 0.7) return; const s = this.spotkanie(z); if (s.t < 0.09 || s.t > 0.24 || s.d > 0.8) return; z.pierwsza = this.nrDotk; zPierwszej(this, z, s.t); }
  dotknal(z: Zaw) { this.ost = z; this.nrDotk++; this.torT = -1; this.mozeDoBr[1 - z.sd] = true; this.strzal = this.strzal && this.strzal.kto === z ? this.strzal : null; }
  podanieDoszlo(z: Zaw) { const p = this.podawal; if (p && p !== z && p.sd === z.sd) { const q = this.plan && this.rodzaje[this.plan.typ]; if (q) q[1]++; p.st.podC++; this.dr[z.sd].st.podC++; this.przedPodaniem = p; } else if (!p || p.sd !== z.sd) this.przedPodaniem = null; this.podawal = null; }
  wez(z: Zaw, przejecie: boolean) { this.wl = z; this.adresat = null; z.bieg = null; z.dotk = 0.2; z.fD = doNogi(z.fk, 0.2); z.tD = 0; z.trzymaOd = 0; z.tDec = (przejecie ? lin(0.3, 0.15, um(z.u.dec)) : (lin(0.36, 0.14, um(z.u.dec)) + this.los.n() * 0.5) * lin(1, 0.35, this.presja(z))) * lin(1, 0.5, rampa(this.b.p[0] * this.dr[z.sd].kier, 4, 12)) * (this.czl === null || this.czl === z.sd ? 1 : lin(2.2, 1, this.o.poziom)); this.posiadanie(z.sd); if (this.czl === z.sd && !this.tylko && !z.br) this.ster = z; }
  chwyta(z: Zaw) { this.trzyma = z; this.wl = this.adresat = null; this.dotknal(z); this.strzal = null; this.podawal = this.przedPodaniem = null; z.trzymaOd = 0; this.posiadanie(z.sd); }
  /** strzał odbity przez bramkarza, który jeszcze może wpaść (gol strzelca, nie samobój) */ poStrzale: { s: NonNullable<StanMeczu["strzal"]>; do: number } | null = null;
  poObronie(z: Zaw) { const s = this.strzal; this.dotknal(z); this.poStrzale = s ? { s, do: this.t + 1.6 } : null; this.strzal = null; this.wl = this.adresat = null; this.podawal = this.przedPodaniem = null; z.cd = 0.3; }
  wyrzuca(z: Zaw) { wyrzut(this, z); }
  maPilke(z: Zaw) { return this.wl === z || this.trzyma === z || (this.faza === "wznowienie" && this.wzn?.kto === z) || (H(this.b.p[0] - z.c.p[0], this.b.p[2] - z.c.p[1]) < 1.15 && this.b.p[1] < 1.1 && (!this.wl || this.wl === z)); }
  kopnij(z: Zaw, plan: Plan, za?: number) { if (z.a) return; const w = this.wzn; if (this.faza === "wznowienie" && w?.kto === z && !this.trzyma) { w.rozb ??= this.rozbieg(w, plan); return; } const k = zamach(this, z, plan, za); z.a = { r: "kop", t: 0, kontakt: k.kontakt, koniec: k.koniec, plan, zrobione: false, noga: k.noga, mocne: k.mocne }; const m = plan.odbiorca && plan.typ === "prostopadle" ? this.po.get(plan.odbiorca) : undefined; if (m) m.bieg = { x: plan.cel[0], z: plan.cel[2], do: this.t + 2 }; }
  wypusc(z: Zaw, r: { v: V3; w: V3 }, ziemia: boolean) {
    const b = this.b, zRak = this.trzyma === z && z.a?.r === "kop" && z.a.plan?.typ === "wyrzut", w = this.faza === "wznowienie" ? this.wzn : null; b.v = [r.v[0], r.v[1], r.v[2]]; b.w = ziemia ? [r.v[2] / R, r.w[1], -r.v[0] / R] : [r.w[0], r.w[1], r.w[2]]; b.ziemia = ziemia; if (w) { this.wznTyp = w.typ; this.faza = "gra"; this.tFazy = 0; if (w.typ === "aut") b.p[2] = znak(b.p[2]) * (HZ - 0.08); if (this.mur.length && r.v[1] > 1.6) for (const q of this.mur) if (!q.a && this.los.szansa(0.4)) wyskok(q.c, q.u.skocz, 1.7); if (w.typ !== "karny") this.wzn = null; } else this.wzn = null;
    this.wl = this.trzyma = null; this.dotknal(z); this.strzal = null; this.kopnal = z; this.tKop = this.t; this.zWzn = w && !zRak ? { typ: w.typ, kto: z, t: this.t, posredni: w.posredni } : zRak ? { typ: w?.typ ?? "rekaBr", kto: z, t: this.t } : null; z.cd = 0.3; if (z.br) this.mozeDoBr[z.sd] = false; this.posiadanie(z.sd); this.policzTor();
  }
  wyskocz(z: Zaw, za: number, y: number) { if (!this.wolny(z)) return; const h = kl(y - z.wzrost * 0.0094 + 0.05, 0, 0.6), vy = Math.sqrt(19.62 * h); if (za > vy / 9.81 + 0.05) return; if (h > 0.08) wyskok(z.c, z.u.skocz, Math.min(vy, lin(HALA.ruch.skok[0], HALA.ruch.skok[1], um(z.u.skocz)))); z.a = { r: "glowka", t: 0, kontakt: Math.max(0.02, za), koniec: za + 0.36, plan: null, zrobione: false }; this.zd.push({ r: "wyskok", kto: z }); }

  // ——— akcje ciała ———
  upadek(z: Zaw, s = HALA.wstaje.upadek) { z.a = { r: "upadek", t: 0, koniec: s }; z.c.celV = 0; z.stun = s; if (this.wl === z) this.wl = null; }
  private krokAkcji(z: Zaw, dt: number) {
    const a = z.a!, c = z.c; a.t += dt; if (a.r === "kop") { const p = a.plan, dx = p ? p.cel[0] - c.p[0] : 0, dz = p ? p.cel[2] - c.p[1] : 0, n = H(dx, dz) || 1, w = p ? (dx * c.h[0] + dz * c.h[1]) / n : 1; c.celV = Math.min(c.celV, w < 0.3 && !a.zrobione ? 1.8 : a.mocne ? 4 : 5.8); if (!a.zrobione && w < 0.66 && this.faza === "gra") { const kat = Math.atan2(c.h[0] * dz - c.h[1] * dx, c.h[0] * dx + c.h[1] * dz), mx = lin(9, 11.5, um(z.u.zwin)) * dt, q = kl(kat, -mx, mx), co = Math.cos(q), si = Math.sin(q); c.h = [c.h[0] * co - c.h[1] * si, c.h[0] * si + c.h[1] * co]; } if (!a.zrobione && a.t >= a.kontakt) { a.zrobione = true; if (p) uderz(this, z, p); } }
    else if (a.r === "zwod") { if (a.t < 0.24) { c.cel = [c.p[0] + a.dx * 5, c.p[1] + a.dz * 5]; c.celV = Math.max(3.4, H(c.v[0], c.v[1])); } } else if (a.r === "odbior") { if (!a.zrobione && a.t >= a.kontakt) { a.zrobione = true; odbior(this, z); } }
    else if (a.r === "wslizg") { const v = vSlizgu(a); c.v = [c.h[0] * v, c.h[1] * v]; odLezacegoRywala(z, this.zaw); c.celV = 0; slizgTrafia(this, z, a); } else if (a.r === "parada") { const T = a.rodzaj === "rzut" ? 0.38 : 0.2, v = a.v * (a.t < 0.05 ? a.t / 0.05 : kl(1 - (a.t - T) / 0.18, 0, 1)); c.v = [c.v[0] * 0.86, a.s * v]; c.cel = [c.p[0], c.p[1]]; c.celV = 0; }
    else if (a.r === "wstaje") { c.celV = 0; const u = kl(a.t / 0.14, 0, 1) * Math.PI * 0.5; c.h = [a.hx * Math.cos(u) + a.dx * Math.sin(u), a.hz * Math.cos(u) + a.dz * Math.sin(u)]; } else if (a.r === "upadek" || a.r === "chwyt") { if (!leciPoPodcieciu(z)) c.celV = Math.min(c.celV, 0.4); }
    if (a.t >= a.koniec && z.a === a) { z.a = null; if (a.r === "wslizg") z.stun = 0.1; else if (a.r === "parada" && a.rodzaj === "rzut" && !a.przerzut) { const h = c.h, s = -a.s * h[0] >= 0 ? 1 : -1; z.a = { r: "wstaje", t: 0, koniec: HALA.wstaje.rzut, hx: h[0], hz: h[1], dx: h[1] * s, dz: -h[0] * s }; } }
  }
  zwod(z: Zaw, s: 1 | -1) { zwod(this, z, s); }
  /** Faul: licznik akumulowanych, od szóstego rzut z 10 m bez muru; kartki tylko poza relacją ligi (tam decyduje liga). */
  faul(z: Zaw, o: Zaw, zTylu = false) {
    const D = this.dr[z.sd], x = o.c.p[0], y = o.c.p[1], karny = this.wPolu(x, y, z.sd), los = this.los, dg = H(-HX * D.kier - x, y), sam = dg < 9 && this.na(z.sd).filter((q) => !q.br && q !== z && q.c.p[0] * D.kier < x * D.kier + 0.4 && this.odl(q, x, y) < 5).length === 0; D.st.faule++; z.st.fau++; this.licz("~faul"); let kartka: 0 | 1 | 2 = 0; if (!this.scen) { if (sam && !karny) kartka = 2; else if (sam || los.szansa(MH.kartka + 0.1 * um(z.u.agr) + (zTylu ? 0.08 : 0))) kartka = 1; if (kartka === 1 && ++z.zolte > 1) kartka = 2; }
    if (los.szansa(0.45)) this.upadek(o); else { o.stun = 0.35; if (this.wl === o) this.wl = null; } const n = ++this.akum[z.sd], b = this.b.p;
    if (!karny && !kartka && n <= 4 && !this.korzysc && los.szansa(0.6)) { const m = this.dr[o.sd].z.filter((q) => q !== o && !q.poza && !q.br && q.stun <= 0).map((q) => ({ q, d: this.odl(q, b[0], b[2]) })).sort((p, q) => p.d - q.d)[0], r = this.dr[z.sd].z.filter((q) => q !== z && !q.poza && q.stun <= 0).map((q) => this.odl(q, b[0], b[2])).sort((p, q) => p - q)[0] ?? 9; z.stun = Math.max(z.stun, 0.5); if (m && m.d < 4 && m.d < r - 0.6) { this.korzysc = { sd: o.sd, do: this.t + 2, typ: "wolny", x: kl(x, -HX + 0.5, HX - 0.5), z: kl(y, -HZ + 0.4, HZ - 0.4) }; this.adresat = m.q; this.wl = null; this.zd.push({ r: "korzysc", kto: z, ofiara: o, x, z: y }); return; } }
    this.zd.push({ r: "faul", kto: z, ofiara: o, kartka, karny, x, z: y }, { r: "gwizdek" }); if (kartka === 2) { z.poza = true; if (this.ster === z) this.ster = null; this.kary.push({ z, do: this.zegar + PRZEPISY_HALI.oslabienie }); }
    if (!karny && n > PRZEPISY_HALI.faule) { this.licz("~rzut z 10 m"); const blizej = dg < PRZEPISY_HALI.przedluzony; this.przerwa("karny", o.sd, blizej ? kl(x, -HX + 1, HX - 1) : -D.kier * (HX - PRZEPISY_HALI.przedluzony), blizej ? y : 0, 1.6); } else this.przerwa(karny ? "karny" : "wolny", o.sd, karny ? -D.kier * (HX - KARNY) : kl(x, -HX + 0.5, HX - 0.5), karny ? 0 : kl(y, -HZ + 0.4, HZ - 0.4), kartka ? 2.2 : 1.1);
  }
  /** Przepis 3: po 2 minutach czystej gry (albo po golu rywala w przewadze) drużyna znowu gra piątką. */
  private osłabienia() { this.kary = this.kary.filter((k) => { if (this.zegar < k.do || this.faza === "gra") return true; k.z.poza = false; k.z.zolte = 0; k.z.a = null; k.z.stun = 0; k.z.c.p = [0, HZ + 0.5]; return false; }); }

  // ——— przepisy ———
  private zasady() {
    if (this.trzyma) return; const [x, y, z] = this.b.p, s = znak(x); if (this.seria) { if (Math.abs(x) > HX + R) return this.wynikSerii(Math.abs(z) < BZ && y < BY && s > 0); if (Math.abs(z) > HZ || this.t - this.tKop > 2.6) this.wynikSerii(false); return; }
    if (Math.abs(x) > HX + R) { const br: Strona = this.dr[0].kier === -s ? 0 : 1, at = (1 - br) as Strona, strz = this.strzal?.kto ?? null; if (Math.abs(z) < BZ && y < BY && !this.zeWznowienia(at, ["aut", "odBramki", "rekaBr"]) /* Przepisy Gry w Futsal FIFA 2025/26, 10, 15, 16: prosto z autu, z rzutu od bramki i z rąk bramkarza gola nie ma; ze środka (Przepis 8) — jest */) { const q = this.scen; if (!q || q.gole[at] > 0) { if (q) { q.gole[at]--; q.kto[at].shift(); q.od[at] = this.t; } return this.gol(at); } this.b.v[0] *= -0.45; this.b.p[0] = s * (HX - 0.12); this.zd.push({ r: "slupek", strzelec: strz, co: "slupek" }); this.nrDotk++; this.torT = -1; return; } /* gol spoza relacji ligi: słupek */
      if (this.ost?.sd === br) { this.dr[at].st.rozne++; this.zd.push({ r: "roznyDany", sd: at, strzelec: strz }); this.przerwa("rozny", at, s * (HX - 0.05), znak(z) * (HZ - 0.05), 1); } else { this.zd.push({ r: "odBramki", sd: br, strzelec: strz }); this.przerwa("odBramki", br, s * (HX - 2), znak(z) * 0.8, 0.8); } return; }
    if (Math.abs(z) > HZ + R) { const sd = (this.ost ? 1 - this.ost.sd : 0) as Strona; this.licz("~aut"); this.zd.push({ r: "aut", sd, strzelec: null }); this.przerwa("aut", sd, kl(x, -HX + 0.4, HX - 0.4), znak(z) * HZ, 0.75); }
  }
  private gol(sd: Strona) { const D = this.dr[sd], q0 = this.poStrzale && this.t < this.poStrzale.do && this.ost?.sd !== sd ? this.poStrzale.s : null, s = this.strzal && this.strzal.kto.sd === sd ? this.strzal : q0?.kto.sd === sd ? q0 : null, l = this.ost!, sam = !s && l.sd !== sd, kto = s?.kto ?? l, karny = this.wznTyp === "karny" && this.t - this.tKop < 1.5, as = !sam && !karny && this.przedPodaniem && this.przedPodaniem !== kto && this.przedPodaniem.sd === sd ? this.przedPodaniem : null; D.gole++; if (s) this.strzalCelny(s); else if (!sam) this.golBezStrzalu(kto); if (!sam) kto.st.gole++; if (as) as.st.as++; this.golSd = sd; this.golKto = sam ? this.na(sd).find((z) => z.linia === 3) ?? kto : kto; this.wl = this.adresat = null; this.faza = "gol"; this.tFazy = 0; this.wzn = null; for (const k of this.kary) if (k.z.sd !== sd && this.na(sd).length > this.na((1 - sd) as Strona).length) { k.do = 0; break; } this.zd.push({ r: "gol", sd, kto, asysta: as, samoboj: sam, karny, dg: s?.dg ?? 0, v: s?.v ?? predkosc(this.b) * 3.6, glowa: !!s?.glowa }, { r: "gwizdek" }); }
  private wynikSerii(gol: boolean, obrona = false) { const S = this.seria!, kto = this.strzal?.kto ?? this.kopnal!; S.w[S.t].push(gol); this.zd.push({ r: "seria", kto, gol, obrona }); S.t = (1 - S.t) as Strona; this.faza = "stop"; this.tFazy = 0; this.wl = this.trzyma = null; this.nast = null; }
  karnySerii(sd: Strona, wykonawca?: string) { this.seria ??= { t: sd, w: [[], []] }; this.seria.t = sd; this.seria.wykonawca = wykonawca; this.dr[sd].kier = 1; this.dr[1 - sd].kier = -1; this.przerwa("karny", sd, HX - KARNY, 0, 1.4); }
  koniecSerii(obrona: boolean) { if (this.seria && this.faza === "gra") this.wynikSerii(false, obrona); }

  // ——— wznowienia ———
  przerwa(typ: RodzajWzn, sd: Strona, x: number, z: number, czas: number) { this.faza = "stop"; this.tFazy = 0; this.nast = { typ, sd, x, z, czas }; this.wl = this.trzyma = this.adresat = null; this.bufor = null; this.podawal = null; this.korzysc = null; this.strzal = null; this.posiadanie(sd); for (const q of this.zaw) q.bieg = null; this.cele.clear(); ustawienie(this, wykonawca(this, this.nast)); if (this.prosiCzas[sd] && !this.seria && typ !== "karny") { this.prosiCzas[sd] = false; this.zd.push({ r: "czas", sd }); } }
  rozpocznij(sd: Strona) { this.przerwa("srodek", sd, 0, 0, 0); this.przedPodaniem = null; this.mozeDoBr = [true, true]; this.ustaw(true); }
  /** Drużyna SI przeciąga wznowienie ponad 4 s (tyle razy, ile w relacji meczu z ligi). */
  private zwleka(typ: RodzajWzn, sd: Strona) { if (this.zwloki[sd] <= 0 || this.czl === sd || (typ !== "aut" && typ !== "rozny" && typ !== "wolny")) return false; this.zwloki[sd]--; return true; }
  private ustaw(bezBiegu = false) {
    const n = this.nast!, kto = wykonawca(this, n), dg = H(HX * this.dr[n.sd].kier - n.x, n.z), ciecie = bezBiegu || n.typ === "srodek" || n.typ === "karny"; this.b = nowaPilka(n.x, n.z); this.faza = "wznowienie"; this.tFazy = 0; this.torT = -1; this.wzn = { typ: n.typ, sd: n.sd, x: n.x, z: n.z, kto, od: this.t, gotowy: false, dg, cel: null, posredni: n.posredni, zwleka: this.zwleka(n.typ, n.sd) };
    for (const z of this.zaw) { const c = this.cele.get(z.id); if (z.poza || !ciecie || !c) continue; z.c.p = [c[0], c[1]]; z.c.v = [0, 0]; z.c.cel = [c[0], c[1]]; z.c.celV = 0; z.a = null; zerujRuch(z); z.nrC = (z.nrC ?? 0) + 1; z.stun = 0; z.c.y = z.c.vy = 0; const x = n.x - c[0], w = n.z - c[1], q = H(x, w); if (q > 0.2) z.c.h = [x / q, w / q]; }
    this.aktorzy.delete(kto.id); if (n.typ === "odBramki" && kto.br) { this.trzyma = kto; kto.c.p = [n.x, n.z]; } this.ost = kto; if (this.czl !== null && !this.tylko) this.ster = n.sd === this.czl ? (kto.br ? this.ster : kto) : this.najblizszy(n.x, n.z, this.czl, null, false).z; this.zd.push({ r: "ustawienie", typ: n.typ, sd: n.sd, kto, x: n.x, z: n.z });
  }
  /** Krótki rozbieg: przy podaniu krok, przy strzale ze stojącej piłki dwa–trzy. */
  private rozbieg(w: Wzn, plan: Plan): Rozbieg { const z = w.kto, dx = plan.cel[0] - w.x, dz = plan.cel[2] - w.z, n = H(dx, dz) || 1, ux = dx / n, uz = dz / n, mocne = plan.typ === "strzal", lewa = z.lewa, s = lewa ? 1 : -1, kat = mocne ? 0.42 : 0.15, ax = ux * Math.cos(kat) + uz * s * Math.sin(kat), az = uz * Math.cos(kat) - ux * s * Math.sin(kat), d = w.typ === "srodek" ? 0.35 : mocne ? (w.typ === "karny" ? 2.4 : 1.8) : 0.55, px = w.x - ax * 0.45 - az * s * 0.12, pz = w.z - az * 0.45 + ax * s * 0.12; return { plan, px, pz, sx: px - ax * d, sz: pz - az * d, ax, az, v: mocne ? 4.4 : 2.4, noga: lewa ? "l" : "r", mocne, od: this.t, biegnie: false }; }
  private czekaj() {
    const w = this.wzn!, z = w.kto, c = z.c, cel = this.cele.get(z.id) ?? [w.x, w.z]; if (!w.gotowy) { const d = H(c.p[0] - cel[0], c.p[1] - cel[1]); if (d > 0.4 && this.tFazy < 5) this.idz(z, cel[0], cel[1], d > 3 ? 6.4 : 3.4, 0.7); else { if (d > 1.4) { c.p = [cel[0], cel[1]]; z.nrC = (z.nrC ?? 0) + 1; } c.celV = 0; w.gotowy = true; w.od = this.t; } return; } if (this.aktorzy.size) this.aktorzy.delete(z.id);
    const moj = this.czl === w.sd && z === this.ster && !this.seria?.wykonawca, czas = this.t - w.od, ile = w.typ === "karny" ? 1.5 : w.typ === "wolny" && w.dg < 13.5 ? 1.7 : w.typ === "rozny" ? 1.1 : w.typ === "srodek" ? 0.8 : 0.55, q = w.rozb;
    if (q) { if (!q.biegnie) { const d = this.odl(z, q.sx, q.sz); if (d > 0.25 && (moj ? this.t - q.od < 0.4 : czas < ile + 1.2)) { this.idz(z, q.sx, q.sz, moj ? 3.4 : 2.2, 0.6); this.patrz(z, 0.2); return; } if (!moj && czas < ile) { c.celV = 0; this.patrz(z, 0.14); return; } q.biegnie = true; const dl = H(q.px - c.p[0], q.pz - c.p[1]); z.fk = (FAZA[q.noga] - dl / dlKroku(q.v * 0.75, z.wzrost) + 4) % 1; } if (this.t - q.od > 6 && !z.a) { c.p = [q.px - q.ax * 0.5, q.pz - q.az * 0.5]; c.v = [q.ax * 2, q.az * 2]; z.nrC = (z.nrC ?? 0) + 1; q.od = this.t; } // bezpiecznik: gra nie może stanąć
      this.idz(z, q.px + q.ax * 1.2, q.pz + q.az * 1.2, q.v, 0.95); const v = Math.max(H(c.v[0], c.v[1]), 1.2), za = Math.max(0, ((q.px - c.p[0]) * q.ax + (q.pz - c.p[1]) * q.az) / v); if (z.a?.r === "kop") { if (!z.a.zrobione) { z.a.kontakt = z.a.t + za; z.a.koniec = z.a.kontakt + (q.mocne ? 0.36 : 0.24); } } else if (!z.a && za < 0.36) z.a = { r: "kop", t: 0, kontakt: za, koniec: za + 0.36, plan: q.plan, zrobione: false, noga: q.noga, mocne: q.mocne }; return; }
    if (z.a) return; c.celV = 0; if (!this.steruje(z)) this.patrz(z, 0.14); if (w.zwleka || (moj && this.pomoc === 2)) { if (czas > PRZEPISY_HALI.sekundy && odlicza(this)) return zaDlugo(this, odlicza(this)!); if (w.zwleka || czas < PRZEPISY_HALI.sekundy) return; } if (moj ? czas < PRZEPISY_HALI.sekundy - 0.35 : czas < ile * 0.35) return; zagranie(this, w); // sterowanie ręczne: po 4 s piłka dla rywala; z pomocą — zespół zdąży wznowić sam
  }
}
