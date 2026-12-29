// Małe gry: futsal (5 na 5, parkiet 40 × 20) i piłka plażowa (5 na 5, piasek 36 × 27). Ciało, piłka, pojedynki, bramkarz i sterowanie są te same co w 11 × 11;
// tu jest to, co w małej grze inne: rotacja ustawienia, krycie każdy swego, decyzje na krótkim dystansie, stałe fragmenty i przepisy
// (FIFA Futsal Laws of the Game 2025/26, FIFA Beach Soccer Laws of the Game 2024/25). Liczby strojenia — MODEL.
import type { Dru, Gra, Plan, Wzn, Zaw } from "./gra";
import { BY, BZ, czasDo, czasGora, H, HX, HZ, KARNY, kl, lin, podanieZiemia, POLE_KARNE, rampa, sig, um, znak, type P2, type Strona } from "./model";
import { doPilki, radosc, wyborDoskoku } from "./siBezPilki";
import { szansaDojscia } from "./siPilka";

export type MalaGra = "futsal" | "plaza";
/** Przepisy, które zmieniają przebieg gry: minuty okresu, sekundy na wznowienie i dla bramkarza (4 s), odległość rywali, faule akumulowane (futsal: od szóstego rzut z 10 m bez muru). */
export const PRZEPISY = { futsal: { okresy: 2, minut: 20, sekundy: 4, odleglosc: 5, faule: 5, przedluzony: 10 }, plaza: { okresy: 3, minut: 12, sekundy: 4, odleglosc: 5, faule: Infinity, przedluzony: 9 } } as const;
/** Strojenie do skróconego meczu: chęć strzału, wartość samego utrzymania piłki, ile miejsca zostawia krycie. */
export const STROJ_M = { futsal: { strzal: 1.4, utrzymanie: 0.02, luz: 1, zasieg: 5.2, bieg: 1 }, plaza: { strzal: 1.45, utrzymanie: 0.016, luz: 1.15, zasieg: 7, bieg: 0.82 } };
interface Opcja { w: number; p: number; plan: Plan }

/** Szansa gola ze strzału z (ax, z): mała bramka, więc spada szybko z odległością i kątem. */
export function xgM(g: Gra, ax: number, z: number): number { const dx = Math.max(0.3, HX - ax), d = H(dx, z), S = STROJ_M[g.mala!]; return kl((0.52 * Math.exp(-d / S.zasieg) + 0.012) * (0.3 + 0.7 * (dx / d)), 0.003, 0.8); }
const wart = (g: Gra, ax: number, z: number) => STROJ_M[g.mala!].utrzymanie + 0.19 * Math.exp(-H(Math.max(0, HX - ax), z * 0.75) / 6.8);

// ——— bez piłki ———
export function ruchMaly(g: Gra, D: Dru) {
  if (g.faza === "gol") return radosc(g, D); if (g.faza === "koniec") { for (const z of D.z) if (!z.poza) z.c.celV = Math.min(z.c.celV, 1.2); return; }
  const ma = g.posiada === D.sd, pola = D.z.filter((z) => !z.poza && !z.br && !g.steruje(z) && z !== g.wl && z !== g.trzyma && z.stun <= 0 && (!z.a || z.a.r === "zwod")); if (g.faza !== "gra") return naWznowienie(g, D, pola);
  wyborDoskoku(g, D, ma); const o = g.wl ?? g.trzyma; if (o) return ma ? atak(g, D, pola, o) : obrona(g, D, pola, o);
  const adr = g.adresat?.sd === D.sd ? g.adresat : null; for (const z of pola) if (z === adr || (z === D.press && (!adr || z.prz.t < adr.prz.t - 0.2 || !ma))) doPilki(g, z);
  const reszta = pola.filter((z) => z !== adr && z !== D.press); if (ma) atak(g, D, reszta, adr); else obrona(g, D, reszta, null);
}
/** Trzy miejsca wokół piłki w układzie ataku: asekuracja, skrzydło po drugiej stronie, zawodnik z przodu (pivot). Im bliżej bramki, tym ktoś bliżej dalszego słupka. */
function miejsca(bx: number, bz: number): P2[] {
  const s = bz >= 0 ? 1 : -1, bok = Math.abs(bz) > HZ * 0.34, L = HX, W = HZ - 1.1;
  if (bx < -L * 0.35) return bok ? [[bx + L * 0.04, -s * W * 0.5], [bx + L * 0.42, s * W * 0.88], [Math.min(bx + L * 0.9, L * 0.55), -s * W * 0.15]] : [[bx + L * 0.2, W * 0.88], [bx + L * 0.2, -W * 0.88], [bx + L * 0.85, s * W * 0.2]];
  if (bx < L * 0.38) return bok ? [[bx - L * 0.3, -s * W * 0.2], [bx + L * 0.16, -s * W * 0.82], [kl(bx + L * 0.5, 0, L * 0.76), s * W * 0.32]] : [[bx + L * 0.1, W * 0.86], [bx + L * 0.1, -W * 0.86], [kl(bx + L * 0.5, 0, L * 0.76), s * W * 0.14]];
  return bok ? [[bx - L * 0.38, -s * W * 0.08], [L - 2, -s * BZ * 1.1], [L - 7, -s * W * 0.22]] : [[bx - L * 0.34, 0], [kl(bx + L * 0.06, 0, L - 3), W * 0.78], [L - 2.6, -s * W * 0.42]];
}
function atak(g: Gra, D: Dru, pola: Zaw[], o: Zaw | null) {
  const k = D.kier, bx = (o ? o.c.p[0] : g.b.p[0]) * k, bz = o ? o.c.p[1] : g.b.p[2], M = miejsca(bx, bz), S = STROJ_M[g.mala!];
  if (g.strzal && !g.wl && g.strzal.kto.sd === D.sd) { for (const [i, z] of pola.entries()) g.idz(z, (HX - 1.8) * k, (i - 1) * BZ * 1.1, 6.8 * S.bieg, 0.7); return; } // dobitka
  // każdy bierze najbliższe wolne miejsce (z lekkim przywiązaniem do poprzedniego) — stąd rotacja zamiast stania na pozycjach
  const wolni = pola.filter((z) => !z.bieg), zaj = new Set<number>(), kolej = M.map((m, i) => ({ m, i })); for (const { m, i } of kolej) { let naj: Zaw | null = null, nd = 1e9; for (const z of wolni) { if ([...zaj].includes(D.z.indexOf(z))) continue; const d = g.odl(z, m[0] * k, m[1]) - (z.miejsceM === i ? 1.6 : 0) + (i === 2 && z.linia === 3 ? -1.5 : 0) + (i === 0 && z.linia === 1 ? -1.2 : 0); if (d < nd) { nd = d; naj = z; } } if (!naj) break; zaj.add(D.z.indexOf(naj)); naj.miejsceM = i; }
  const cel = g.strzelecScen(D.sd);
  for (const z of pola) {
    const c = z.c; if (z.id === cel && !z.bieg && g.wl && g.los.szansa(0.25)) z.bieg = { x: (HX - 6 - g.los.n() * 3) * k, z: kl(-znak(bz || 1) * (1 + g.los.n() * 4), -HZ + 1.5, HZ - 1.5), do: g.t + 1.6 }; if (z.bieg) { g.idz(z, z.bieg.x, z.bieg.z, 7 * S.bieg, 0.9); if (g.odl(z, z.bieg.x, z.bieg.z) < 0.7) z.bieg = null; continue; }
    const m = M[z.miejsceM ?? 1] ?? M[1]; let x = m[0], w = m[1]; if (g.t > z.szuka.do) z.szuka = szukaj(g, D, z, x, w, o); x += z.szuka.dx * k; w += z.szuka.dz; x = kl(x, -HX + 1.5, HX - 1.2); w = kl(w, -HZ + 0.8, HZ - 0.8); const d = H(x * k - c.p[0], w - c.p[1]);
    // zerwanie krycia: krótki sprint za plecy obrońcy, gdy kolega z piłką ma czas i patrzy do przodu
    if (g.wl && g.wl.sd === D.sd && z.miejsceM !== 0 && g.presja(g.wl) < 0.75 && g.los.szansa((0.035 + 0.05 * um(z.u.ust)) * (bx > -HX * 0.3 ? 1 : 0.5))) { const s = znak(c.p[1] || 1); z.bieg = { x: kl(c.p[0] * k + 5 + g.los.n() * 4, 0, HX - 1.8) * k, z: g.los.szansa(0.6) ? kl(-s * (1 + g.los.n() * 3), -HZ + 1, HZ - 1) : kl(c.p[1] * 0.9, -HZ + 1, HZ - 1), do: g.t + 1.5 }; continue; }
    g.idz(z, x * k, w, d > 4.5 ? 6 * S.bieg : d > 1.4 ? 3.8 * S.bieg : d > 0.5 ? 1.7 : 0, d > 4.5 ? 0.6 : 0.4);
  }
}
/** Wyjście na pozycję: kilka punktów wokół miejsca — z dala od rywala i z czystą linią podania. */
function szukaj(g: Gra, D: Dru, z: Zaw, ax: number, w: number, o: Zaw | null): Zaw["szuka"] {
  const k = D.kier, R = g.dr[1 - D.sd], r = 2.1; let naj = -9, dx = 0, dz = 0; for (const [a, b] of [[z.szuka.dx, z.szuka.dz], [0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * 0.8, r * 0.8], [r * 0.8, -r * 0.8]] as P2[]) {
    const X = kl(ax * k + a, -HX + 1.2, HX - 1.2), W = kl(w + b, -HZ + 0.8, HZ - 0.8); let wol = 4, lp = 1; for (const q of R.z) { if (q.poza) continue; wol = Math.min(wol, H(q.c.p[0] + q.c.v[0] * 0.3 - X, q.c.p[1] + q.c.v[1] * 0.3 - W)); if (o) { const vx = X - o.c.p[0], vz = W - o.c.p[1], L = H(vx, vz) || 1, t = kl(((q.c.p[0] - o.c.p[0]) * vx + (q.c.p[1] - o.c.p[1]) * vz) / (L * L), 0.08, 1); lp = Math.min(lp, H(q.c.p[0] - o.c.p[0] - vx * t, q.c.p[1] - o.c.p[1] - vz * t) / (0.55 + L * t * 0.1)); } }
    const s = wol * 0.12 + kl(lp, 0, 1) * 0.5 + wart(g, X * k, W) * 1.4 - H(a, b) * 0.02 + (a === z.szuka.dx && b === z.szuka.dz ? 0.12 : 0) + g.los.n() * 0.06; if (s > naj) { naj = s; dx = a; dz = b; } }
  return { dx, dz, do: g.t + 0.7 + g.los.n() * 0.6 };
}

// ——— obrona: każdy swego, od strony własnej bramki ———
/** Jak wysoko drużyna wychodzi: domyślnie od połowy; wysoko, gdy przegrywa albo tak gra. */
export const wysoko = (g: Gra, D: Dru) => { const r = D.gole - g.dr[1 - D.sd].gole, kon = rampa(g.zegar / 60, 0.7 * g.minutMeczu, g.minutMeczu); return kl(0.35 + D.styl.tempo * 0.25 - r * 0.12 - r * 0.25 * kon, 0, 1); };
function obrona(g: Gra, D: Dru, pola: Zaw[], o: Zaw | null) {
  const k = D.kier, R = g.dr[1 - D.sd], bx = g.b.p[0] * k, wys = wysoko(g, D), S = STROJ_M[g.mala!], pole = bx < lin(HX * 0.15, HX * 0.85, wys), ryw = R.z.filter((q) => !q.poza && !q.br && q !== o).sort((a, b) => wart(g, b.c.p[0] * R.kier, b.c.p[1]) - wart(g, a.c.p[0] * R.kier, a.c.p[1])), wolni = pola.filter((z) => !(o && z === D.press));
  if (o && D.press && pola.includes(D.press)) doskok(g, D, D.press, o, pole);
  const para = new Map<Zaw, Zaw>(); for (const q of ryw) { let naj: Zaw | null = null, nd = 1e9; for (const z of wolni) { if (para.has(z)) continue; const d = g.odl(z, q.c.p[0], q.c.p[1]) - (z.kryje === q.id ? 1.5 : 0); if (d < nd) { nd = d; naj = z; } } if (naj) para.set(naj, q); }
  for (const z of wolni) {
    const q = para.get(z), c = z.c; z.kryje = q?.id ?? null; if (!q) { g.idz(z, -k * HX * 0.6, g.b.p[2] * 0.3, 4); continue; }
    let m = z.widzi; if (!m || m.id !== q.id || g.t >= m.do) m = z.widzi = { id: q.id, x: q.c.p[0], z: q.c.p[1], vx: q.c.v[0], vz: q.c.v[1], t: g.t, do: g.t + lin(0.5, 0.2, um(z.u.kryc) * 0.6 + um(z.u.ust) * 0.4) * (0.6 + 0.8 * g.los.n()) * S.luz * Math.min(1.8, g.przewaga[1 - D.sd]) };
    const px = m.x + m.vx * (g.t - m.t), pz = m.z + m.vz * (g.t - m.t), ux = -HX * k - px, uz = -pz, n = H(ux, uz) || 1, dal = o ? g.odl(q, o.c.p[0], o.c.p[1]) : 8, T = wart(g, px * R.kier, pz), s = lin(2.6, 1, rampa(T, 0.03, 0.09)) * S.luz * (pole ? 1 : 1.35) + rampa(dal, 6, 14) * 1.1;
    let X = px + m.vx * 0.25 + (ux / n) * s, W = pz + m.vz * 0.25 + (uz / n) * s; if (o && dal > 5) { X = lin(X, o.c.p[0], 0.1); W = lin(W, o.c.p[1], 0.16); } if (!pole) X = Math.min(X * k, lin(HX * 0.05, HX * 0.4, wys)) * k; // cofnięty blok na własnej połowie
    const d = H(X - c.p[0], W - c.p[1]), vq = H(m.vx, m.vz); g.idz(z, X, W, d < 0.35 ? 0 : kl(vq * 0.8 + d * 1.3, 1.2, 7 * S.bieg), vq > 3 || d > 2.5 ? 0.8 : 0.45);
  }
}
/** Doskok do zawodnika z piłką: na wyciągnięcie nogi, odbiór, gdy piłka ucieknie mu od stopy. */
function doskok(g: Gra, D: Dru, z: Zaw, o: Zaw, ostro: boolean) {
  const k = D.kier, c = z.c, od = g.odl(z, o.c.p[0], o.c.p[1]), ux = -HX * k - o.c.p[0], uz = -o.c.p[1], n = H(ux, uz) || 1, S = STROJ_M[g.mala!], I = g.czl === D.sd ? 0.75 : lin(0.55, 1, g.o.poziom); if (!ostro) { const s = kl(H(o.c.p[0] + HX * k, o.c.p[1]) * 0.28, 2.6, 7); g.idz(z, o.c.p[0] + (ux / n) * s, o.c.p[1] + (uz / n) * s, undefined, 0.4); return; }
  const dpb = H(g.b.p[0] - c.p[0], g.b.p[2] - c.p[1]), odO = H(g.b.p[0] - o.c.p[0], g.b.p[2] - o.c.p[1]), ods = rampa(odO, 0.45, 0.9), vo = H(o.c.v[0], o.c.v[1]), st = od > 3 ? 1.5 : ods > 0.5 || o.trzymaOd > 1.6 ? 0.8 : 1.15 * S.luz - (g.t % 3 < 0.8 ? 0.35 : 0);
  g.idz(z, o.c.p[0] + o.c.v[0] * 0.2 + (ux / n) * st, o.c.p[1] + o.c.v[1] * 0.2 + (uz / n) * st, od > 2.6 ? 7 * S.bieg : vo + 0.9 + od * 0.5, od > 4 ? 0.8 : 1); if (z.tDec > 0 || !g.wolny(z)) return;
  if (dpb < 1.2) { const p = 0.2 + 0.45 * ods + 0.3 * (um(z.u.odb) - um(o.u.dryb)) + 0.1 * um(z.u.agr) - (o.a?.r === "zwod" ? 0.12 : 0) - (g.wPolu(o.c.p[0], o.c.p[1], D.sd) ? 0.08 : 0); z.tDec = 0.3; const chce = g.scen ? (g.scen.gole[D.sd] > 0 ? 0.22 : g.scen.gole[1 - D.sd] > 0 ? -0.1 : 0) : 0; if (g.los.szansa(kl(p * I + chce, 0.03, 0.8))) { g.odbierz(z); z.tDec = lin(1, 0.55, um(z.u.dec)); } }
}

// ——— z piłką ———
/** Ile miejsca przed zawodnikiem w danym kierunku. */
function swobodnie(g: Gra, z: Zaw): { ux: number; uz: number; d: number } {
  const k = g.dr[z.sd].kier, c = z.c, ax = c.p[0] * k, gz = -c.p[1] * (ax > HX * 0.4 ? 0.9 : 0.25), gx = HX - ax, gn = H(gx, gz) || 1; let bs = -1e9, r: { ux: number; uz: number; d: number } = { ux: k, uz: 0, d: 1.5 };
  for (let i = -7; i <= 7; i++) { const a = i * 0.42, ux = (Math.cos(a) * gx - Math.sin(a) * gz) / gn, uz = (Math.sin(a) * gx + Math.cos(a) * gz) / gn; let d = 6; for (const q of g.dr[1 - z.sd].z) { if (q.poza || q.stun > 0.2) continue; const px = q.c.p[0] + q.c.v[0] * 0.25 - c.p[0], pz = q.c.p[1] + q.c.v[1] * 0.25 - c.p[1], wz = px * ux * k + pz * uz, bok = Math.abs(px * uz - pz * ux * k); if (wz > -0.4) d = Math.min(d, Math.max(0.2, wz * 0.6 + bok * 0.85 - 0.35)); }
    const X = ax + ux * 1.6, Z = c.p[1] + uz * 1.6; if (Math.abs(Z) > HZ - 0.5 || X > HX - 0.4 || X < -HX + 0.8) continue; const s = d * (0.8 + 0.35 * ux) + (ux * c.h[0] * k + uz * c.h[1]) * 0.7 + wart(g, ax + ux * 2.5, c.p[1] + uz * 2.5) * 6 + (z.kierP && z.kierP.x * ux * k + z.kierP.y * uz > 0.8 ? 0.5 : 0); if (s > bs) { bs = s; r = { ux: ux * k, uz, d }; } } return r;
}
/** Dokąd przyjąć piłkę. */ export const kierunekMaly = (g: Gra, z: Zaw): P2 => { const w = swobodnie(g, z); return [w.ux, w.uz]; };
function podania(g: Gra, z: Zaw, pr: number): Opcja[] {
  const k = g.dr[z.sd].kier, bx = g.b.p[0], bz = g.b.p[2], ax = bx * k, R: Opcja[] = [], nie = (1 - z.sd) as Strona, plaza = g.mala === "plaza"; for (const m of g.dr[z.sd].z) {
    if (m === z || m.poza || m.stun > 0.2) continue; const L0 = H(m.c.p[0] - bx, m.c.p[1] - bz); if (L0 < 2.2 || (m.br && (pr < 0.5 || ax > 0 || L0 > 14))) continue; const strata = (X: number, Z: number) => 0.85 * wart(g, -X, Z) + 0.006, w = (p: number, X: number, Z: number, wol: number) => p * (wart(g, X, Z) + xgM(g, X, Z) * 0.4 * rampa(wol, 0.4, 2)) * lin(0.8, 1.12, rampa(wol, 0.6, 3)) - (1 - p) * strata(X, Z) - (g.przedPodaniem === m ? 0.0015 : 0);
    const cele: [number, number, boolean][] = [[m.c.p[0] + m.c.v[0] * 0.4, m.c.p[1] + m.c.v[1] * 0.4, false]]; if (m.bieg) cele.push([lin(m.c.p[0], m.bieg.x, 0.75), lin(m.c.p[1], m.bieg.z, 0.75), true]);
    for (const [X, Z, dob] of cele) { if (Math.abs(X) > HX - 0.4 || Math.abs(Z) > HZ - 0.4) continue; const L = H(X - bx, Z - bz), wol = g.najblizszy(X, Z, nie).d; if (!plaza || L < 5) { const T = podanieZiemia(L, g.op).T, p = szansaDojscia(g, z.sd, bx, bz, X, Z, T) * lin(0.88, 0.985, um(z.u.podK)) * (1 - 0.1 * pr) * (dob ? sig(T - czasDo(m.c, X, Z, 0.08) + 0.3, 0.16) : 1); R.push({ p, w: w(p, X * k, Z, wol), plan: { typ: "podanie", cel: [X, 0.11, Z], odbiorca: m.id, sila: L > 9 ? 0.55 : 0.38 } }); }
      if (L > (plaza ? 4 : 9)) { const T = czasGora(L), tm = czasDo(m.c, X, Z, 0.08); let tr = 9; for (const q of g.dr[nie].z) if (!q.poza) tr = Math.min(tr, czasDo(q.c, X, Z, 0.12) - (q.br ? 0.2 : 0)); const p = lin(0.12, 0.92, sig(Math.max(tr - Math.max(tm, T), (tr - tm) * 0.6 - 0.2), 0.22)) * lin(0.62, 0.92, um(z.u.podD)) * (1 - 0.2 * pr); R.push({ p, w: w(p, X * k, Z, wol) - (plaza ? 0 : 0.004), plan: { typ: "gora", cel: [X, plaza ? 1.1 : 0.3, Z], odbiorca: m.id, sila: 0.4 } }); } } }
  return R;
}
/** 0..1 — ile bramki zasłaniają obrońcy. */
function zaslona(g: Gra, z: Zaw): number { const k = g.dr[z.sd].kier, x = g.b.p[0], y = g.b.p[2], dx = HX * k - x, dz = -y, L = H(dx, dz) || 1; let s = 0; for (const q of g.dr[1 - z.sd].z) { if (q.poza || q.br) continue; const px = q.c.p[0] - x, pz = q.c.p[1] - y, t = (px * dx + pz * dz) / (L * L); if (t < 0.03 || t > 0.97) continue; s += rampa(BZ * t * 0.75 + 0.4 - Math.abs(px * dz - pz * dx) / L, 0, 0.6) * (t * L < 3 ? 0.55 : 0.35); } return kl(s, 0, 1); }
export function planStrzaluM(g: Gra, z: Zaw, dg: number): Plan {
  const br = g.bramkarz((1 - z.sd) as Strona), k = g.dr[z.sd].kier, los = g.los, wol = (br ? br.c.p[1] : 0) > z.c.p[1] * 0.06 ? -1 : 1, rog = los.szansa(0.7) ? wol : -wol, tz = rog * lin(0.45, 0.88, 0.35 + 0.65 * um(z.u.wyk) * (0.6 + 0.4 * los.n())) * BZ, wych = br ? H(br.c.p[0] - HX * k, br.c.p[1]) : 0;
  if (br && wych > 3 && dg < 12 && dg > 4 && los.szansa(0.2 + 0.3 * um(z.u.tech))) return { typ: "podcinka", cel: [HX * k, BY * 0.6, tz * 0.5], sila: 0.4 };
  return { typ: "strzal", cel: [HX * k, los.szansa(0.6) ? 0.2 + los.n() * 0.4 : BY * (0.4 + 0.42 * los.n()), tz], sila: kl(0.22 + dg * 0.045 + los.g() * 0.1, 0.2, 0.92) };
}
export function decyzjaMala(g: Gra, z: Zaw) {
  if (z.br) { if (z.trzymaOd > 0.6 || (g.trzyma !== z && g.presja(z) > 0.5)) wyrzut(g, z); return; } if (z.tDec > 0) return prowadz(g, z);
  const D = g.dr[z.sd], k = D.kier, c = z.c, S = STROJ_M[g.mala!], ax = c.p[0] * k, az = c.p[1], pr = g.presja(z), los = g.los, moj = g.czl === z.sd, I = lin(0.45, 1, um(z.u.dec)), szum = (s: number) => 1 + los.g() * s * (1.15 - I); z.tDec = lin(0.3, 0.14, um(z.u.dec)) * (0.8 + 0.5 * los.n()) * (g.czl === null || moj ? 1 : lin(1.9, 0.95, g.o.poziom));
  const dg = H(HX - ax, az), naj = podania(g, z, pr), chce = g.chceGola(z), cel = g.strzelecScen(z.sd); for (const q of naj) { q.w *= szum(0.35); if (cel && q.plan.odbiorca === cel && q.p > 0.35) q.w += 0.05 + 0.12 * rampa(H(HX - q.plan.cel[0] * k, q.plan.cel[2]), 16, 7); } // z relacji ma strzelić właśnie on — koledzy go szukają
  if (dg < HX * 0.95) { const bl = zaslona(g, z), w = xgM(g, ax, az) * lin(0.75, 1.3, um(dg > 9 ? z.u.dyst : z.u.wyk)) * (1 - 0.6 * bl) * (1 - 0.2 * pr) * g.przewaga[z.sd]; naj.push({ w: (w + 0.012 * rampa(12 - dg, 0, 5) * (1 - bl)) * S.strzal * szum(0.3) * (g.scen ? (chce ? 2.4 : 0.7) : 1) + (chce && dg < 15 && (bl < 0.75 || g.t - g.scen!.od[z.sd] > 15) ? 0.3 * rampa(15.5 - dg, 0, 5) : 0), p: 1, plan: planStrzaluM(g, z, dg) }); }
  const wol = swobodnie(g, z), dryb = um(z.u.dryb), traci = kl((g.scen && g.scen.gole[1 - z.sd] > 0 ? 0.12 : 0.03) + 0.34 * pr * (1 - 0.55 * dryb) + 0.35 * rampa(z.trzymaOd, 1.2, 3.4), 0, 0.75), wP = (wart(g, ax + wol.d * 0.6 * wol.ux * k, az + wol.d * 0.6 * wol.uz) * (1 - traci) - (0.85 * wart(g, -ax, az) + 0.006) * traci) * szum(0.2) + (z.trzymaOd < 0.35 ? 0.004 : 0);
  let n: Opcja | null = null; for (const o of naj) if (!n || o.w > n.w) n = o;
  if (n && n.w > wP) { z.tDec = 0.35; n.plan.p = n.p; g.kopnij(z, n.plan); if (n.plan.odbiorca && los.szansa(0.35 + 0.35 * um(z.u.dec))) z.bieg = { x: kl(ax + 5 + los.n() * 4, -HX + 2, HX - 1.8) * k, z: kl(az * 0.6 + los.g() * 2, -HZ + 1, HZ - 1), do: g.t + 1.5 }; return; } // podaj i biegnij
  if (pr > 0.55 && dryb > 0.3 && los.szansa(0.12 + 0.3 * dryb)) { const r = g.najblizszy(c.p[0], c.p[1], (1 - z.sd) as Strona).z; if (r) { const s = (r.c.p[0] - c.p[0]) * -c.h[1] + (r.c.p[1] - c.p[1]) * c.h[0] > 0 ? -1 as const : 1 as const; g.zwod(z, s); } }
  prowadz(g, z, wol);
}
function prowadz(g: Gra, z: Zaw, w = swobodnie(g, z)) { const c = z.c, pr = g.presja(z), S = STROJ_M[g.mala!]; const q = z.kierP; if (!q || g.t - q.t > 0.5 || q.x * w.ux + q.y * w.uz < 0.5) z.kierP = { x: w.ux, y: w.uz, t: g.t, od: g.t }; else { q.x = w.ux; q.y = w.uz; q.t = g.t; } g.idz(z, c.p[0] + w.ux * 4, c.p[1] + w.uz * 4, (w.d > 4 && pr < 0.4 ? 6.4 : pr > 0.6 && w.d < 1.2 ? 2.2 : kl(2.6 + w.d * 0.7, 2.6, 5.4)) * S.bieg, 0.6 + 0.4 * pr); }
/** Z pierwszej piłki: strzał, gdy piłka przychodzi w dobre miejsce; na plaży także z powietrza (wolej, przewrotka). */
export function pierwszaMala(g: Gra, z: Zaw, za?: number): boolean {
  const k = g.dr[z.sd].kier, ax = g.b.p[0] * k, dg = H(HX - ax, g.b.p[2]), v = H(g.b.v[0], g.b.v[2]), wys = g.b.p[1]; if (z.a || dg > (g.mala === "plaza" ? 14 : 10) || v > 20) return false; const w = xgM(g, ax, g.b.p[2]) * (1 - 0.6 * zaslona(g, z)) * lin(0.6, 1.15, um(z.u.wyk)); if (w < 0.045 || !g.los.szansa(0.3 + 0.45 * g.presja(z) + (wys > 0.5 ? 0.15 : 0))) return false; g.kopnij(z, { ...planStrzaluM(g, z, dg), typ: "strzal", zPierwszej: true, wolej: wys > 0.42 }, za); return true;
}

// ——— bramkarz i stałe fragmenty ———
/** Bramkarz wznawia ręką: do wolnego skrzydłowego albo długo na pivota. */
export function wyrzut(g: Gra, z: Zaw) {
  const k = g.dr[z.sd].kier; let naj: Zaw | null = null, w0 = -9; for (const m of g.dr[z.sd].z) { if (m === z || m.poza) continue; const d = g.odl(m, z.c.p[0], z.c.p[1]), wol = g.najblizszy(m.c.p[0], m.c.p[1], (1 - z.sd) as Strona).d, w = rampa(wol, 0.8, 4) + szansaDojscia(g, z.sd, z.c.p[0], z.c.p[1], m.c.p[0], m.c.p[1], d / 11) * 0.9 + 0.012 * (m.c.p[0] - z.c.p[0]) * k + g.los.n() * 0.15; if (d > 2.5 && w > w0) { w0 = w; naj = m; } }
  if (!naj) return; const d = g.odl(naj, z.c.p[0], z.c.p[1]); g.kopnij(z, { typ: g.trzyma === z ? "wyrzut" : "podanie", cel: [naj.c.p[0] + naj.c.v[0] * 0.4, d > 11 ? 0.9 : 0.11, naj.c.p[1] + naj.c.v[1] * 0.4], odbiorca: naj.id, sila: 0.45 });
}
/** Miejsca na wznowienie: rywale 5 m od piłki, krycie od strony bramki, przy rogu i aucie ktoś na dalszym słupku. */
export function celeMale(g: Gra, kto: Zaw) {
  const n = g.nast!, C = g.cele, k = g.dr[n.sd].kier, gx = HX * k, at = g.na(n.sd).filter((z) => !z.br && z !== kto), ob = g.na((1 - n.sd) as Strona).filter((z) => !z.br), OD = PRZEPISY[g.mala!].odleglosc, s = znak(n.z || 1); g.mur = [];
  for (const z of g.zaw) if (!z.poza && z.br && z !== kto) C.set(z.id, z.sd === n.sd ? [-k * (HX - 2), 0] : [gx - k * (n.typ === "karny" ? 0.1 : 0.7), n.typ === "karny" ? 0 : kl(n.z * 0.14, -BZ * 0.7, BZ * 0.7)]);
  if (n.typ === "srodek") { for (const z of g.zaw) if (!z.poza && !z.br && z !== kto) { const kk = g.dr[z.sd].kier, i = (z.sd === n.sd ? at : ob).indexOf(z); C.set(z.id, z.sd === n.sd ? [[-kk * 2, 3.4], [-kk * 2, -3.4], [-kk * 8, 0], [-kk * 5, 5]][i] as P2 ?? [-kk * 6, 0] : [[-kk * 3.4, 0], [-kk * 4.5, 4], [-kk * 4.5, -4], [-kk * 9, 0]][i] as P2 ?? [-kk * 8, 0]); } C.set(kto.id, [-0.3 * k, 0.4]); return; }
  C.set(kto.id, kto.br ? [n.x, n.z] : n.typ === "karny" ? [n.x - k * 2, n.z + (kto.lewa ? 0.6 : -0.6)] : [n.x - k * 0.7, n.z + (n.typ === "aut" || n.typ === "rozny" ? s * 0.5 : 0)]);
  if (n.typ === "karny") { [...at, ...ob].forEach((z, i) => C.set(z.id, [n.x - k * (OD + 0.4 + (i % 2) * 0.8), (i % 2 ? 1 : -1) * (1.2 + Math.floor(i / 2) * 2.2)])); return; }
  const bx = n.x * k, M = n.typ === "rozny" ? [[HX - 6.5, -s * 1], [HX - 9, s * HZ * 0.5], [HX - 2, -s * BZ * 1.15]] : n.typ === "odBramki" ? [[-HX + 6, HZ - 1.5], [-HX + 6, -HZ + 1.5], [HX * 0.05, 0], [-HX + 9, 0]] : miejsca(bx, n.z), wz = at.slice(); for (const m of M) { const z = wz.sort((a, b) => g.odl(a, m[0] * k, m[1]) - g.odl(b, m[0] * k, m[1])).shift(); if (z) C.set(z.id, [kl(m[0], -HX + 1, HX - 1) * k, kl(m[1], -HZ + 0.8, HZ - 0.8)]); }
  const dg = H(gx - n.x, n.z), wob = ob.slice(); if (n.typ === "wolny" && dg < 14 && wob.length > 2) { const mur = wob.splice(0, 2), ux = (gx - n.x) / dg, uz = -n.z / dg; g.mur = mur; mur.forEach((z, i) => C.set(z.id, [n.x + ux * OD - uz * (i - 0.5) * 0.55, n.z + uz * OD + ux * (i - 0.5) * 0.55])); }
  for (const z of wob) { const cel = at.map((q) => ({ q, c: C.get(q.id)! })).filter((o) => ![...wob].some((y) => y !== z && y.kryje === o.q.id)).sort((a, b) => wart(g, b.c[0] * k, b.c[1]) - wart(g, a.c[0] * k, a.c[1]))[0]; if (!cel) { C.set(z.id, [gx - k * 5, n.z * 0.3]); continue; } z.kryje = cel.q.id; let x = cel.c[0] + (gx - cel.c[0]) * 0.18, y = cel.c[1] * 0.82; const d = H(x - n.x, y - n.z); if (d < OD) { x = n.x + ((x - n.x) / (d || 1)) * OD; y = kl(n.z + ((y - n.z) / (d || 1)) * OD, -HZ + 0.6, HZ - 0.6); } if (n.typ === "odBramki") x = Math.max(x * k, -HX + POLE_KARNE + 1) * k; C.set(z.id, [kl(x, -HX + 0.8, HX - 0.8), y]); }
}
function naWznowienie(g: Gra, D: Dru, pola: Zaw[]) { const w = g.wzn; for (const z of pola) { if (z === w?.kto) continue; const c = g.cele.get(z.id); if (!c) { z.c.celV = 0; continue; } const d = H(c[0] - z.c.p[0], c[1] - z.c.p[1]), zywo = w && w.typ !== "srodek" && w.typ !== "karny" && g.t - w.od > 0.4; g.idz(z, c[0] + (zywo ? Math.sin(g.t * 2.3 + z.wzrost) * 0.9 : 0), c[1] + (zywo ? Math.cos(g.t * 1.9 + z.u.agr) * 0.9 : 0), d > 4 ? 5.6 : d > 0.7 ? 2.8 : zywo ? 1.7 : 0); } void D; }
/** SI gra stały fragment (4 sekundy): autu i rogu nie wrzuca się w tłum — krótko, na dalszy słupek albo pod strzał z dystansu. */
export function zagranieMale(g: Gra, w: Wzn) {
  const z = w.kto, k = g.dr[w.sd].kier, los = g.los; if (w.typ === "odBramki") return wyrzut(g, z); if (w.typ === "karny") { const s = los.n() < 0.5 ? -1 : 1, dal = w.dg > KARNY + 1; g.kopnij(z, { typ: "strzal", cel: [HX * k, los.n() < 0.6 ? 0.2 + los.n() * 0.4 : BY * (0.45 + 0.35 * los.n()), los.n() < 0.08 ? 0 : s * BZ * lin(0.6, 0.86, um(z.u.karne) * (0.7 + 0.3 * los.n()))], sila: (dal ? 0.62 : 0.5) + 0.25 * los.n() }); return; }
  if (w.typ === "wolny" && w.dg < 13 && los.szansa(w.dg < 9 ? 0.75 : 0.5)) { g.kopnij(z, { ...planStrzaluM(g, z, w.dg), typ: "strzal", sila: kl(0.45 + w.dg * 0.035, 0.45, 0.95) }); return; }
  const P = podania(g, z, 0.1).map((o) => ({ ...o, w: o.w * (1 + los.g() * 0.3) })).sort((a, b) => b.w - a.w)[0]; if (P) { g.kopnij(z, P.plan); return; } const m = g.na(w.sd).filter((q) => q !== z && !q.br).sort((a, b) => g.odl(a, w.x, w.z) - g.odl(b, w.x, w.z))[0]; if (m) g.kopnij(z, { typ: "podanie", cel: [m.c.p[0], 0.11, m.c.p[1]], odbiorca: m.id, sila: 0.35 });
}
