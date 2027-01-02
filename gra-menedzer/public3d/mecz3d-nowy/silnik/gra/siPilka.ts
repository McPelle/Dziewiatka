// SI z piłką: porównuje strzał, podania (do nogi, w uliczkę, górą, dośrodkowanie), prowadzenie i wybicie jedną miarą — szansą gola
// (wartość miejsca × prawdopodobieństwo, że piłka tam dojdzie − strata). Umiejętności decydują, jak dobrze to widzi i wykona.
import { planRogu } from "./rogi";
import { jakiPodStrzal, type Chwila } from "../ruch/dojazd";
import { chcePodniesc, podniesSobie } from "../ruch/zwody";
import type { Gra, Plan, Wzn, Zaw } from "./gra";
import { BZ, czasDo, czasGora, H, HX, HZ, kl, lin, podanieNaCzas, podanieZiemia, rampa, sig, STROJ, um, wartosc, xG, znak, type P2, type Strona } from "./model";

/** Szansa, że piłka z A dojdzie do B, zanim przetnie ją rywal (piłka jedzie v→, rywal startuje po reakcji). */
export function szansaDojscia(g: Gra, sd: Strona, ax: number, az: number, bx: number, bz: number, T: number, dolem = true): number {
  const dx = bx - ax, dz = bz - az, L = H(dx, dz) || 1; let p = 1;
  for (const q of g.dr[1 - sd].z) { if (q.poza || q.stun > 0.4) continue; const px = q.c.p[0] - ax, pz = q.c.p[1] - az, s0 = (px * dx + pz * dz) / (L * L); if (s0 < -0.15 || (dolem && Math.abs(px * dz - pz * dx) / L > 13)) continue;
    if (dolem && s0 > 0 && s0 < 1) { const qx = px + q.c.v[0] * 0.15, qz = pz + q.c.v[1] * 0.15, bok = Math.abs(qx * dz - qz * dx) / L; if (bok < 1.05) p *= lin(0.25, 1, rampa(bok, 0.3, 1.05)); } // stoi na linii podania
    let m = 9; for (const s of dolem ? [0.18, 0.34, 0.5, 0.66, 0.82, 1] : [1]) { const X = ax + dx * s, Z = az + dz * s, tb = T * (dolem ? s * (0.86 + 0.14 * s) : s); m = Math.min(m, czasDo(q.c, X, Z, 0.2) - (q.br ? 0.2 : 0.14) - tb); } p *= 1 - sig(-m - 0.02, 0.13) * (dolem ? 0.93 : 0.62); }
  return p;
}
interface Opcja { w: number; plan: Plan; p: number }

export function decyzjaZPilka(g: Gra, z: Zaw) {
  if (z.br) { if (z.trzymaOd > 0.5) wprowadzenie(g, z); return; } if (z.tDec > 0) return prowadz(g, z);
  const D = g.dr[z.sd], k = D.kier, c = z.c, ax = c.p[0] * k, az = c.p[1], pr = g.presja(z), los = g.los, moj = g.czl === z.sd, I = lin(0.45, 1, um(z.u.dec)) * (g.czl === null || moj ? 1 : lin(0.62, 1.05, g.o.poziom)), szum = (s: number) => 1 + los.g() * s * (1.15 - I), pilne = D.kier * 0 + rampa(g.zegar / 60, 80, 93) * (g.dr[1 - z.sd].gole >= D.gole ? 1 : 0);
  z.tDec = lin(0.36, 0.17, um(z.u.dec)) * (0.8 + 0.5 * los.n()) * (pr > 0.6 ? 0.7 : 1) * (g.czl === null || moj ? 1 : lin(2.1, 0.95, g.o.poziom)); /* słabszy poziom rywala: wolniejsze decyzje */
  { const ile = g.scen ? 0 : chcePodniesc(g, z, "11", pr); if (ile && podniesSobie(g, z, "11", ile, (x, y) => Math.abs(x) < HX - 1 && Math.abs(y) < HZ - 0.6)) return; }
  const V0 = wartosc(ax, az), dg = H(HX - ax, az), strata = (x: number, w: number) => 0.75 * wartosc(-x, w) + 0.0035, naj: Opcja[] = [];
  // strzał
  if (dg < 32 && ax < HX - 0.5) { const uS = dg > 18 ? z.u.dyst * 0.65 + z.u.wyk * 0.35 : z.u.wyk, bl = blokada(g, z), x0 = xG(ax, az), w = x0 * lin(0.72, 1.32, um(uS)) * (1 - 0.62 * bl) * (1 - 0.28 * pr) * lin(STROJ.skut * g.przewaga[z.sd], 1, rampa(dg, 11, 19)) * (1 + 0.5 * pilne); // z dystansu: gdy jest miejsce i umiejętność
    const chec = dg > 14 && bl < 0.5 && pr < 0.8 ? (0.008 + 0.045 * um(z.u.dyst)) * STROJ.dystans * rampa(26 - dg, 0, 6) : 0; naj.push({ w: (w + chec) * STROJ.strzal * lin(1.15, 0.6, rampa(dg, 15, 25)) * szum(0.35), p: 1, plan: planStrzalu(g, z, dg, pr) }); }
  // podania
  for (const m of D.z) { if (m === z || m.poza || m.stun > 0.2) continue; const mx = m.c.p[0] * k; if (mx > D.spal + los.g() * 1.5 * (1.2 - um(z.u.wizja)) + 0.35 && mx > 0) continue; /* ocenia spalonego na oko */ const o = podanieDo(g, z, m, ax, az, V0, pr); for (const q of o) { q.w *= szum(0.4 * (1.05 - 0.7 * um(z.u.wizja))); naj.push(q); } }
  if (Math.abs(az) > 12 - 2 * STROJ.skrzydla && ax > HX - 27 - 6 * STROJ.skrzydla) { const d = dosrodkowanie(g, z, ax, az); if (d) { d.w *= szum(0.35); naj.push(d); } }
  { // styl drużyny przesuwa wybór między podobnie dobrymi zagraniami — nie każe grać głupio
    const S = D.styl, kon = S.kontra * (1 - rampa(g.t - g.posOd, 3.5, 7)), tem = S.tempo + 1.6 * kon; if (S.dlugie || S.skrzydla || tem) for (const o of naj) { const q = o.plan, dx = q.cel[0] * k - ax; if (/^(strzal|technicznie|podcinka)$/.test(q.typ)) continue; const dal = H(q.cel[0] - c.p[0], q.cel[2] - az), gora = q.typ === "gora" || (q.typ === "prostopadle" && q.sila > 0.8); o.w += o.p * (S.dlugie * (gora ? 0.0115 : dal < 17 ? -0.0028 : 0) + tem * 0.00034 * kl(dx, -12, 26) + S.skrzydla * 0.0026 * (rampa(Math.abs(q.cel[2]), 12, 24) * 2 - 1) + (q.typ === "dosrodkowanie" ? S.skrzydla * 0.004 : 0)); } }
  // prowadzenie / utrzymanie: ile zyska biegnąc dalej i jak łatwo straci
  const wol = wolnePole(g, z), dryb = um(z.u.dryb), traci = kl(0.03 + 0.42 * pr * (1 - 0.55 * dryb) + 0.3 * rampa(z.trzymaOd, 1.6, 4.5), 0, 0.7), dalej = wartosc(ax + wol.d * 0.55 * wol.ux * k, az + wol.d * 0.55 * wol.uz) + 0.00085 * STROJ.postep * wol.d * 0.55 * wol.ux * k; const stoi = pr * (1 - rampa(wol.d, 1, 4)), wP = (dalej * (1 - traci) * (1 - 0.38 * stoi) - strata(ax, az) * traci) * szum(0.22) + (z.trzymaOd < 0.45 ? 0.0035 : 0);
  let n: Opcja | null = null; for (const o of naj) if (!n || o.w > n.w) n = o;
  if (g.podglad && ax > 25) g.podglad.push(`              pole: ${D.z.filter((q) => q.linia > 1 && !q.poza && q !== z).map((q) => `${q.slot}(${(q.c.p[0] * k).toFixed(0)},${q.c.p[1].toFixed(0)} v${H(q.c.v[0], q.c.v[1]).toFixed(1)}${q.pole ? ` P${(q.pole[0] * k).toFixed(0)}` : ""}${q.bieg ? ` B${(q.bieg.x * k).toFixed(0)}` : ""}${q.pomoc && q.pomoc.do > g.t ? " W" : ""} c${(q.c.cel[0] * k).toFixed(0)}/${q.c.celV.toFixed(1)})`).join(" ")} spal ${D.spal.toFixed(0)}`);
  if (g.podglad && naj.some((o) => o.plan.odbiorca && g.po.get(o.plan.odbiorca)!.bieg)) g.podglad.push(`   …biegną: ${naj.filter((o) => o.plan.odbiorca && g.po.get(o.plan.odbiorca)!.bieg).map((o) => { const m = g.po.get(o.plan.odbiorca!)!; return `${m.slot} ax ${(m.c.p[0] * k).toFixed(0)} v${H(m.c.v[0], m.c.v[1]).toFixed(1)} ${o.plan.typ}${o.plan.sila > 0.8 ? "↑" : ""} →${(o.plan.cel[0] * k).toFixed(0)} p${o.p.toFixed(2)} w${(o.w * 1000).toFixed(0)}`; }).join(" | ")} · linia ${D.spal.toFixed(0)}`);
  if (g.podglad) g.podglad.push(`${g.t.toFixed(1)}        ? ${z.sd ? "G" : "D"} ${z.slot} ax ${ax.toFixed(0)} z ${az.toFixed(0)} pr ${pr.toFixed(2)} · prowadzi ${(wP * 1000).toFixed(0)} (traci ${traci.toFixed(2)}, wolne ${wol.d.toFixed(1)}) · ${naj.slice().sort((a, b) => b.w - a.w).slice(0, 4).map((o) => `${o.plan.typ} ${o.plan.odbiorca ? g.po.get(o.plan.odbiorca)?.slot : ""} ${(o.w * 1000).toFixed(0)}/p${o.p.toFixed(2)}→${(o.plan.cel[0] * k).toFixed(0)}`).join(" · ")}`);
  if (ax < -39 && pr > 0.7 && (!n || n.p < 0.8) && los.szansa(0.4)) { const s = znak(az || 1); g.kopnij(z, { typ: "wybicie", cel: Math.abs(az) < 9 ? [-k * (HX + 5), 0.3, s * (BZ + 6 + los.n() * 6)] : [c.p[0] + k * (4 + los.n() * 8), 0.3, s * (HZ + 6)], sila: 0.3 }); return; } // w opałach: byle za linię
  if (ax < -26 && pr > 0.55 && (!n || n.p < 0.72)) { g.kopnij(z, { typ: "wybicie", cel: [kl(c.p[0] + k * (30 + los.n() * 14), -HX + 4, HX - 4), 0.3, kl(az + znak(az || 1) * (6 + los.n() * 10), -HZ + 1, HZ - 1)], sila: 0.8 }); return; } // własne pole karne: bezpiecznie
  if (n && n.w > wP) { z.tDec = 0.4; n.plan.p = n.p; g.kopnij(z, n.plan); return; }
  if (pr > 0.6 && dryb > 0.3 && ax > -15 && los.szansa((0.1 + 0.28 * dryb) * STROJ.zwody * lin(0.8, 1.6, rampa(ax, 5, 30)))) { const r = g.najblizszy(c.p[0], c.p[1], (1 - z.sd) as Strona).z; if (r) { const s = (r.c.p[0] - c.p[0]) * -c.h[1] + (r.c.p[1] - c.p[1]) * c.h[0] > 0 ? -1 as const : 1 as const; g.zwod(z, s); } }
  prowadz(g, z, wol);
}
/** W ŻONGLERCE (trawa: kilka dotknięć na luzie albo po przyjęciu): dokąd iść i czym skończyć. Pod naciskiem następne dotknięcie kładzie piłkę na murawie, blisko bramki może ją sobie wystawić do strzału z powietrza. */
export function wZonglerce(g: Gra, z: Zaw) {
  if (z.chce && g.t >= z.chce.do) z.chce = null; if (z.tDec > 0 || z.chce) return prowadz(g, z); z.tDec = 0.25; const k = g.dr[z.sd].kier, c = z.c, pr = g.presja(z), dg = H(HX - c.p[0] * k, c.p[1]); if (pr > 0.45) z.zg = 1;
  else if (dg < 24 && dg > 6 && !g.scen && g.los.szansa(0.3 * rampa(dg, 28, 14))) z.chce = { rodzaj: jakiPodStrzal(g, z, "11"), plan: planStrzalu(g, z, dg, pr), do: g.t + 1.5 }; prowadz(g, z);
}
export function planStrzalu(g: Gra, z: Zaw, dg: number, pr: number): Plan {
  const br = g.bramkarz((1 - z.sd) as Strona), k = g.dr[z.sd].kier, c = z.c, los = g.los, bz = br ? br.c.p[1] : 0, wol = bz > c.p[1] * 0.08 ? -1 : 1, rog = los.szansa(0.68) ? wol : -wol, tz = rog * lin(1.7, 3.15, 0.35 + 0.65 * um(z.u.wyk) * (0.6 + 0.4 * los.n())), wych = br ? H(br.c.p[0] - HX * k, br.c.p[1]) : 0;
  if (br && wych > 5.5 && dg < 20 && dg > 8 && los.szansa(0.25 + 0.3 * um(z.u.tech))) return { typ: "podcinka", cel: [HX * k, 1.4, tz * 0.5], sila: 0.5 };
  if (dg > 11 && dg < 24 && pr < 0.6 && los.szansa(0.28 * um(z.u.tech))) return { typ: "technicznie", cel: [HX * k, 0.7 + los.n() * 1.2, tz], sila: 0.55 + 0.3 * los.n() };
  return { typ: "strzal", cel: [HX * k, los.szansa(0.62) ? 0.25 + los.n() * 0.5 : 0.9 + los.n() * 1.1, tz], sila: kl(0.08 + dg * 0.027 + los.g() * 0.1, 0.08, 0.95) };
}
/** 0..1 — ile bramki zasłaniają obrońcy między piłką a słupkami. */
function blokada(g: Gra, z: Zaw): number { const k = g.dr[z.sd].kier, x = g.b.p[0], y = g.b.p[2], dx = HX * k - x, dz = -y, L = H(dx, dz) || 1; let s = 0; for (const q of g.dr[1 - z.sd].z) { if (q.poza || q.br) continue; const px = q.c.p[0] - x, pz = q.c.p[1] - y, t = (px * dx + pz * dz) / (L * L); if (t < 0.03 || t > 0.97) continue; const bok = Math.abs(px * dz - pz * dx) / L, szer = BZ * (1 - t) * 0 + BZ * t; s += rampa(szer * 0.75 + 0.45 - bok, 0, 0.7) * (t * L < 6 ? 0.6 : 0.35); } return kl(s, 0, 1); }

function podanieDo(g: Gra, z: Zaw, m: Zaw, ax: number, az: number, V0: number, pr: number): Opcja[] {
  const k = g.dr[z.sd].kier, bx = g.b.p[0], bz = g.b.p[2], nieprz = (1 - z.sd) as Strona, R: Opcja[] = [], L0 = H(m.c.p[0] - bx, m.c.p[1] - bz); if (L0 < 3.5 || L0 > 58) return R; if (m.br && (pr < 0.35 || ax > 5)) return R;
  const strata = (x: number, w: number) => 0.75 * wartosc(-x, w) + 0.0035, zysk = (x: number, w: number) => wartosc(x, w) + 0.00085 * STROJ.postep * (x - ax), koszt = 0.0016 + (z.trzymaOd < 0.35 ? 0.002 : 0) + (g.przedPodaniem === m ? 0.0012 : 0);
  if (L0 < 38) { const p1 = podanieZiemia(L0, g.op), X = m.c.p[0] + m.c.v[0] * p1.T * 0.85, Z = m.c.p[1] + m.c.v[1] * p1.T * 0.85, L = H(X - bx, Z - bz), T = podanieZiemia(L, g.op).T; if (Math.abs(X) < HX - 0.5 && Math.abs(Z) < HZ - 0.5) { const p = szansaDojscia(g, z.sd, bx, bz, X, Z, T) * lin(0.86, 0.985, um(z.u.podK)) * (1 - 0.12 * pr) * (1 - 0.06 * rampa(L, 18, 36)), wol = kl(g.najblizszy(X, Z, nieprz).d, 0, 8); R.push({ p, w: p * zysk(X * k, Z) * lin(0.72, 1.12, rampa(wol, 1, 6.5)) - (1 - p) * strata(X * k, Z) - koszt, plan: { typ: "podanie", cel: [X, 0.11, Z], odbiorca: m.id, sila: L > 20 ? 0.6 : 0.35 } }); } }
  if (m.linia >= 2 || m.bieg || Math.abs(m.bok) > 0.5) { // w uliczkę / na dobieg
    if (m.bieg && m.linia >= 2 && L0 > 9) { const X = kl(m.bieg.x * k, -HX + 5, HX - 6) * k, Z = m.bieg.z, L = H(X - bx, Z - bz), T = 0.2 + czasGora(L), tm = czasDo(m.c, X, Z, 0.1); if (L > 18 && L < 52) { let tr = 9; for (const q of g.dr[1 - z.sd].z) if (!q.poza) tr = Math.min(tr, czasDo(q.c, X, Z, 0.3) - (q.br ? 0.25 : 0)); const p = sig(tr - Math.max(tm, T) + 0.1, 0.25) * sig(T - tm + 0.35, 0.2) * lin(0.45, 0.85, 0.5 * um(z.u.podD) + 0.5 * um(z.u.wizja)) * (1 - 0.25 * pr); R.push({ p, w: p * zysk(X * k, Z) * 1.1 - (1 - p) * strata(X * k, Z) * 0.8 - koszt - 0.002, plan: { typ: "prostopadle", cel: [X, 0.3, Z], odbiorca: m.id, sila: 0.9 } }); } } // górą za plecy obrony
    const D = g.dr[z.sd], x0 = Math.max(m.c.p[0] * k, 0 * 1), kr = m.bieg ? [m.bieg.x * k] : [x0 + 9, x0 + 15]; for (const xx of kr) { const X = kl(xx, -HX + 4, HX - 3.5) * k, Z = m.bieg ? m.bieg.z : kl(m.c.p[1] * 0.9, -HZ + 2, HZ - 2), L = H(X - bx, Z - bz); if (L < 8 || L > 44 || X * k < ax - 2) continue; const tm = czasDo(m.c, X, Z, 0.12), v = podanieNaCzas(L, g.op, Math.max(0.35, tm * 0.95 - 0.12)), T = L / Math.max(3, v - g.op * 0.5 * (L / v)); let tr = 9; for (const q of g.dr[1 - z.sd].z) if (!q.poza) tr = Math.min(tr, czasDo(q.c, X, Z, 0.25) - (q.br ? 0.3 : 0)); const p = sig(tr - tm - 0.12, 0.24) * szansaDojscia(g, z.sd, bx, bz, X, Z, T) * lin(0.62, 0.95, 0.6 * um(z.u.podK) + 0.4 * um(z.u.wizja)) * (1 - 0.15 * pr) * STROJ.dobieg; R.push({ p, w: p * zysk(X * k, Z) * lin(0.72, 1.2, rampa(tr - tm, 0.05, 0.9)) - (1 - p) * strata(X * k, Z) * 0.85 - koszt, plan: { typ: "prostopadle", cel: [X, 0.11, Z], odbiorca: m.id, sila: 0.5, v } }); } void D; }
  if (L0 > 23) { const T = czasGora(L0), X = m.c.p[0] + m.c.v[0] * T * 0.8, Z = m.c.p[1] + m.c.v[1] * T * 0.8, tm = czasDo(m.c, X, Z, 0.1); let tr = 9; for (const q of g.dr[1 - z.sd].z) if (!q.poza) tr = Math.min(tr, czasDo(q.c, X, Z, 0.15)); if (Math.abs(X) < HX - 1 && Math.abs(Z) < HZ - 1) { const p = lin(0.12, 0.94, sig(Math.max(tr - Math.max(tm, T) + 0.05, (tr - tm) * 0.55 - 0.35), 0.28)) * lin(0.6, 0.93, um(z.u.podD)) * (1 - 0.22 * pr) * (1 - 0.18 * rampa(L0, 38, 58)), wol = kl(g.najblizszy(X, Z, nieprz).d, 0, 9); R.push({ p, w: p * zysk(X * k, Z) * lin(0.72, 1.12, rampa(wol, 1, 7)) - (1 - p) * strata(X * k, Z) - koszt - 0.002, plan: { typ: "gora", cel: [X, 0.3, Z], odbiorca: m.id, sila: 0.5 } }); } }
  void V0; void az; return R;
}
/** Dośrodkowanie na nabiegającego: piłka i zawodnik mają się spotkać w wyznaczonym miejscu pola karnego. */
function dosrodkowanie(g: Gra, z: Zaw, ax: number, az: number): Opcja | null {
  const k = g.dr[z.sd].kier, bx = g.b.p[0], bz = g.b.p[2]; let naj: Opcja | null = null;
  for (const m of g.dr[z.sd].z) {
    if (m === z || m.poza || m.br || m.c.p[0] * k < HX - 26 || Math.abs(m.c.p[1]) > 15) continue; const X = m.pole ? m.pole[0] * k : kl((m.c.p[0] + m.c.v[0] * 0.7) * k + 1.2, HX - 14, HX - 4.5), Z = m.pole ? m.pole[1] : m.c.p[1] + m.c.v[1] * 0.7, T = 0.2 + czasGora(H(X * k - bx, Z - bz), true), tm = czasDo(m.c, X * k, Z, 0.1); if (Math.abs(X - ax) < 1 && Math.abs(Z - az) < 4) continue;
    let ob = 0; for (const q of g.dr[1 - z.sd].z) if (!q.poza) { const t = czasDo(q.c, X * k, Z, 0.25); ob += sig(T - t, 0.2) * (q.br ? 0.9 * rampa(X, HX - 10, HX - 5) : 0.55 * (0.5 + um(q.u.glow))); }
    const p = kl(lin(0.42, 0.78, um(z.u.dosr)) * sig(T - tm + 0.25, 0.18) * (0.75 + 0.5 * um(m.u.glow)) / (1 + 0.6 * ob), 0.02, 0.8), w = p * (xG(X, Z, true) * 1.35 + 0.012) - (1 - p) * 0.006; if (!naj || w > naj.w) naj = { p, w, plan: { typ: "dosrodkowanie", cel: [X * k, 1.95, Z], odbiorca: m.id, sila: 0.6 } }; }
  return naj;
}
/** cosinus kąta między ustawieniem ciała a kierunkiem zagrania (−1: za plecy) */
const zwrot = (z: Zaw, dx: number, dz: number) => (z.c.h[0] * dx + z.c.h[1] * dz) / (H(dx, dz) || 1);
/** Odegranie bez przyjęcia do kolegi w biegu („klepka”). */
function klepka(g: Gra, z: Zaw, K: Chwila): boolean {
  const D = g.dr[z.sd], k = D.kier, ax = K.p[0] * k, v = H(g.b.v[0], g.b.v[2]); if (z.a || ax < -10 || v > 18 || K.p[1] > 0.5 || !g.los.szansa(0.45 + 0.5 * um(z.u.przyj))) return false; const pr = g.presja(z); let n: Opcja | null = null;
  for (const m of D.z) { if (m === z || m.poza || !m.bieg || m.stun > 0 || m.c.p[0] * k > D.spal + 0.1) continue; for (const o of podanieDo(g, z, m, ax, K.p[2], 0, pr)) if (o.p > 0.58 && o.plan.cel[0] * k > ax - 3 && zwrot(z, o.plan.cel[0] - K.p[0], o.plan.cel[2] - K.p[2]) > -0.35 && (!n || o.w > n.w)) n = o; }
  if (!n || n.w < 0.6 * wartosc(ax, K.p[2])) return false; g.licz("~klepka oddana"); n.plan.p = n.p; g.kopnij(z, { ...n.plan, zPierwszej: true, noga: K.noga }, K.za); return true;
}
/** Zagranie z pierwszej piłki: strzał z pola karnego, gdy przyjęcie zabrałoby okazję. true — uderza bez przyjęcia. */
export function zPierwszej(g: Gra, z: Zaw, K: Chwila): boolean {
  if (klepka(g, z, K)) return true;
  const k = g.dr[z.sd].kier, ax = K.p[0] * k, dg = H(HX - ax, K.p[2]), v = H(g.b.v[0], g.b.v[2]); if (dg > 17 || ax > HX - 0.8 || v > 21 || z.a) return false; const x0 = xG(ax, K.p[2]), bl = blokada(g, z), pr = g.presja(z), w = x0 * (1 - 0.6 * bl) * lin(0.6, 1.1, um(z.u.wyk)); if (w < 0.055 || zwrot(z, HX * k - K.p[0], -K.p[2]) < -0.5 || !g.los.szansa(0.35 + 0.5 * pr)) return false;
  const plan = planStrzalu(g, z, dg, pr); g.kopnij(z, { ...plan, typ: "strzal", zPierwszej: true, noga: K.noga, wolej: K.p[1] > 0.34 }, K.za); return true;
}

/** Dokąd przyjąć piłkę: w wolne miejsce, z dala od rywala. */
export const kierunekPrzyjecia = (g: Gra, z: Zaw): P2 => { if (z.br) return [z.c.h[0], z.c.h[1]]; const w = wolnePole(g, z); return [w.ux, w.uz]; };
/** Kierunek z największą swobodą (9 kierunków): ile metrów można biec, zanim rywal zdąży. */
function wolnePole(g: Gra, z: Zaw): { ux: number; uz: number; d: number } {
  const k = g.dr[z.sd].kier, c = z.c, ax = c.p[0] * k, gz = -c.p[1] * (ax > 22 ? 1 : 0.3), gx = HX - ax, gn = H(gx, gz) || 1; const st = z.kierP && g.t - z.kierP.t < 0.5 ? z.kierP : null, sw = st ? lin(3, 1.2, rampa(g.t - st.od, 0.5, 1.6)) : 0; let bs = -1e9, r: { ux: number; uz: number; d: number } = { ux: k, uz: 0, d: 3 };
  for (let i = -6; i <= 6; i++) { const a = i * 0.42, ux = (Math.cos(a) * gx - Math.sin(a) * gz) / gn, uz = (Math.sin(a) * gx + Math.cos(a) * gz) / gn; let d = 11; for (const q of g.dr[1 - z.sd].z) { if (q.poza || q.stun > 0.2) continue; const px = q.c.p[0] + q.c.v[0] * 0.3 - c.p[0], pz = q.c.p[1] + q.c.v[1] * 0.3 - c.p[1], wz = px * ux * k + pz * uz, bok = Math.abs(px * uz - pz * ux * k); if (wz > -0.5) d = Math.min(d, Math.max(0.3, wz * 0.62 + bok * 0.75 - 0.4)); } const X = ax + ux * 5, Z = c.p[1] + uz * 5; if (Math.abs(c.p[1] + uz * 3) > HZ - 0.9 || ax + ux * 3 > HX - 0.7) continue; if (Math.abs(Z) > HZ - 1.2) d = Math.min(d, 1.5); if (X > HX - 1) d = Math.min(d, 1.5); const s = d * (0.75 + 0.45 * ux) + (ux * c.h[0] * k + uz * c.h[1]) * 1.3 + wartosc(kl(X, -HX, HX - 1), Z) * STROJ.bramka + (st ? (st.x * ux * k + st.y * uz) * sw : 0); if (s > bs) { bs = s; r = { ux: ux * k, uz, d }; } }
  return r;
}
function prowadz(g: Gra, z: Zaw, w = wolnePole(g, z)) { const c = z.c, pr = g.presja(z); { const q = z.kierP; if (!q || g.t - q.t > 0.5 || q.x * w.ux + q.y * w.uz < 0.5) z.kierP = { x: w.ux, y: w.uz, t: g.t, od: g.t }; else { q.x = w.ux; q.y = w.uz; q.t = g.t; } } const nawrot = c.h[0] * w.ux + c.h[1] * w.uz < 0.3; g.idz(z, c.p[0] + w.ux * 7, c.p[1] + w.uz * 7, w.d > 7.5 && pr < 0.4 ? 9.4 : pr > 0.65 && w.d < 2 ? 3 : kl(3.6 + w.d * 0.42, 3.6, 7.6), nawrot ? 0.95 : 0.55 + 0.45 * pr); }

/** Bramkarz: krótko do wolnego obrońcy albo długo na napastnika. */
export function wprowadzenie(g: Gra, z: Zaw) {
  const k = g.dr[z.sd].kier, rekami = g.trzyma === z; let naj: Zaw | null = null, w0 = 0.0; for (const m of g.dr[z.sd].z) { if (m === z || m.poza) continue; const d = g.odl(m, z.c.p[0], z.c.p[1]); if (d < 7 || d > 36) continue; const wol = g.najblizszy(m.c.p[0], m.c.p[1], (1 - z.sd) as Strona).d, p = szansaDojscia(g, z.sd, z.c.p[0], z.c.p[1], m.c.p[0], m.c.p[1], d / 13), w = rampa(wol, 4, 11) * 0.7 + p * 0.5 - 0.62 + 0.004 * (m.c.p[0] - z.c.p[0]) * k; if (w > w0) { w0 = w; naj = m; } }
  if (naj && g.los.szansa(0.86)) { g.kopnij(z, { typ: rekami && g.odl(naj, z.c.p[0], z.c.p[1]) < 30 ? "wyrzut" : "podanie", cel: [naj.c.p[0], 0.11, naj.c.p[1]], odbiorca: naj.id, sila: 0.5 }); return; }
  const nap = g.na(z.sd).filter((m) => m.linia === 3 || (m.linia === 2 && Math.abs(m.bok) > 0.5)).sort((a, b) => b.u.glow + b.wzrost * 0.5 - a.u.glow - a.wzrost * 0.5)[0]; const L = lin(42, 58, um(z.u.wybic)), x = kl(z.c.p[0] + k * L, -HX + 5, HX - 8), y = nap ? kl(nap.c.p[1], -26, 26) : g.los.g() * 9; g.kopnij(z, { typ: "wykop", cel: [x, 0.3, y], sila: 0.9 }); if (nap) nap.bieg = { x: x - k * 1.5, z: y, do: g.t + 3.2 };
}

export function wykonawcaSfg(g: Gra, n: NonNullable<Gra["nast"]>): Zaw {
  if (n.kto && !n.kto.poza) return n.kto; const z = g.na(n.sd), pole = z.filter((q) => !q.br), k = g.dr[n.sd].kier, dg = H(HX * k - n.x, n.z), max = (f: (q: Zaw) => number, l = pole) => l.slice().sort((a, b) => f(b) - f(a))[0]; let r: Zaw;
  if (n.typ === "sedziowski") r = max((q) => -g.odl(q, n.x, n.z)); else if (n.typ === "odBramki") r = z.find((q) => q.br) ?? pole[0]; else if (n.typ === "srodek") r = max((q) => q.linia * 10 + q.gl - Math.abs(q.bok)); else if (n.typ === "aut") r = max((q) => -g.odl(q, n.x, n.z) - (q.linia === 3 ? 3 : 0)); else if (n.typ === "rozny") r = max((q) => q.u.rozne + (q.linia === 1 && Math.abs(q.bok) < 0.5 ? -30 : 0) - q.wzrost * 0.15); else if (n.typ === "karny") r = (g.seria?.wykonawca && g.po.get(g.seria.wykonawca)) || max((q) => q.u.karne);
  else r = dg < 31 && Math.abs(n.z) < 22 ? max((q) => q.u.wolne) : dg < 48 ? max((q) => q.u.dosr + (q.linia === 1 && Math.abs(q.bok) < 0.5 ? -25 : 0)) : max((q) => -g.odl(q, n.x, n.z) - (q.linia === 3 ? 6 : 0)); n.kto = r ?? z[0]; return n.kto;
}
/** SI wykonuje stały fragment. */
export function zagranieWznowienia(g: Gra, w: Wzn) {
  const z = w.kto, D = g.dr[w.sd], k = D.kier, los = g.los, nieprz = (1 - w.sd) as Strona, wolny = (min: number, max: number, f: (m: Zaw) => number = () => 0) => D.z.filter((m) => m !== z && !m.poza && !m.br).map((m) => ({ m, d: g.odl(m, w.x, w.z) })).filter((q) => q.d > min && q.d < max).map((q) => ({ m: q.m, w: kl(g.najblizszy(q.m.c.p[0], q.m.c.p[1], nieprz).d, 0, 9) - q.d * 0.12 + f(q.m) + szansaDojscia(g, w.sd, w.x, w.z, q.m.c.p[0], q.m.c.p[1], q.d / 12) * 5 })).sort((a, b) => b.w - a.w)[0]?.m, do_ = (m: Zaw | undefined, typ: Plan["typ"], sila = 0.4): boolean => { if (!m) return false; g.kopnij(z, { typ, cel: [m.c.p[0], 0.11, m.c.p[1]], odbiorca: m.id, sila }); return true; };
  if (w.typ === "karny") { const s = los.n() < 0.5 ? -1 : 1, sr = los.n() < 0.07; g.kopnij(z, { typ: "strzal", cel: [HX * k, los.n() < 0.7 ? 0.2 + los.n() * 0.5 : 1.2 + los.n() * 0.7, sr ? 0 : s * lin(2.5, 3.3, um(z.u.karne) * (0.7 + 0.3 * los.n()))], sila: 0.45 + 0.35 * los.n() }); return; }
  if (w.typ === "sedziowski") { if (!do_(wolny(4, 30), "podanie", 0.35)) g.kopnij(z, { typ: "gora", cel: [kl(w.x - k * 14, -HX + 6, HX - 6), 0.3, w.z * 0.7], sila: 0.5 }); return; } // Przepis 8: rzut sędziowski — piłka wraca do drużyny, która ją miała
  if (w.typ === "srodek") { do_(wolny(4, 32, (m) => (m.linia === 2 ? 3 : m.linia === 1 ? 1 : 0)), "podanie", 0.3); return; }
  if (w.typ === "aut") { if (!do_(wolny(3, 24, (m) => (m.c.p[0] - w.x) * k * 0.05), "aut")) g.kopnij(z, { typ: "aut", cel: [w.x + k * 12, 0.5, w.z - znak(w.z) * 9], sila: 0.5 }); if (g.szansaZlegoAutu > 0 && w.sd !== g.czl && z.a?.r === "kop" && z.a.plan && los.szansa(g.szansaZlegoAutu)) { z.a.plan.zly = true; g.zlyAut = { kto: z, sd: w.sd, x: w.x, z: w.z, t: g.t + z.a.kontakt + 0.45 }; } return; }
  if (w.typ === "odBramki") { const m = wolny(8, 34, (q) => (q.linia === 1 ? 2.5 : 0)); if (m && g.najblizszy(m.c.p[0], m.c.p[1], nieprz).d > 6.5 && los.szansa(0.72)) { do_(m, "podanie", 0.45); return; } wprowadzenie(g, z); return; }
  const wPolu = D.z.filter((m) => m !== z && !m.poza && !m.br && m.c.p[0] * k > HX - 19 && Math.abs(m.c.p[1]) < 14), cel = wPolu.map((m) => ({ m, w: m.u.glow + m.wzrost * 0.35 + los.g() * 11 })).sort((a, b) => b.w - a.w)[0]?.m;
  if (w.typ === "rozny") { const P = planRogu(g, w, um(z.u.rozne)); if (P) { g.kopnij(z, P); return; } const kr = wolny(4, 15); if (!cel || (kr && los.szansa(0.14))) { if (do_(kr, "podanie", 0.35)) return; } const c = cel ?? kr!, roz = lin(2.6, 1.1, um(z.u.rozne)); g.kopnij(z, { typ: "dosrodkowanie", cel: [kl(c.c.p[0] * k + los.g() * roz + 0.8, HX - 13, HX - 2.8) * k, 2.05, kl(c.c.p[1] + los.g() * roz, -7, 7)], odbiorca: c.id, sila: 0.6 }); return; } /* wrzutka w strefę, nie na centymetr */
  if (w.posredni && w.dg < 32 && do_(wolny(2.5, 14, (m) => (m.c.p[0] - w.x) * k * 0.04), "podanie", 0.25)) return; // pośredni: krótkie zagranie do kolegi, dopiero on strzela
  if (!w.posredni && w.dg < 28 && Math.abs(w.z) < 17 && los.szansa(w.dg < 24 ? 0.8 : 0.35)) { const nad = los.szansa(0.6), s = nad ? g.bokMuru : -g.bokMuru; /* nad murem albo w róg pilnowany przez bramkarza */ g.kopnij(z, { typ: "technicznie", cel: [HX * k, (nad ? 1.45 : 0.6) + los.n() * (nad ? 0.7 : 1.4), s * lin(2, 3.1, um(z.u.wolne))], sila: kl(0.45 + (w.dg - 17) * 0.03, 0.45, 0.95) }); return; }
  if (w.dg < 46 && cel) { g.kopnij(z, { typ: "dosrodkowanie", cel: [kl(cel.c.p[0] * k + 1, HX - 14, HX - 5) * k, 2, kl(cel.c.p[1], -8, 8)], odbiorca: cel.id, sila: 0.6 }); return; }
  if (!do_(wolny(5, 30), "podanie", 0.4)) g.kopnij(z, { typ: "gora", cel: [kl(w.x + k * 32, -HX + 5, HX - 6), 0.3, w.z * 0.6], sila: 0.6 }); void (0 as unknown as P2);
}
