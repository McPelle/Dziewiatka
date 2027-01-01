// ZLECENIE RUCHU: co silnik gry mówi obrazowi o jednym wykonaniu — rodzaj, którą nogą, kiedy i gdzie kontakt, skąd wstaje. Obraz układa z tego ruch (uderzenia.ts, wstawanie.ts). Ten sam numer = ten sam ruch, także w powtórce.
import type { StanMeczu, Zaw } from "../gra/stan";
import { wTorze } from "./triki";
import { pilkaZa } from "./wybor";

export interface ZlecRuchu { /** numer wykonania */ nr: string; co: "uderzenie" | "wstaje" | "trik"; /** trik: wspólny plan ciała i piłki; x, z, hx, hz — miejsce i kierunek na starcie */ plan?: import("./triki").PlanTriku; rodzaj: string; noga: "l" | "r"; /** chwila kontaktu i teraz [s od początku akcji] */ tK: number; t: number; /** jak długo trwa całość (wstawanie) */ T: number; /** ciało w chwili kontaktu albo po wstaniu: miejsce i kierunek (układ boiska) */ x: number; z: number; hx: number; hz: number; /** środek piłki w chwili kontaktu i kierunek odlotu (układ boiska) */ pilka: [number, number, number]; kier: [number, number, number]; sila: number; /** prędkość ciała przed kontaktem [m/s] */ v: number; zmecz: number }
const pam = new WeakMap<object, ZlecRuchu>(), H = Math.hypot;
/** Zlecenie dla zawodnika w tej chwili albo null (zwykły bieg albo klip). */
export function zlecRuchu(g: StanMeczu, z: Zaw): ZlecRuchu | null {
  const a = z.a, c = z.c; if (!a) return null; const zm = Math.min(1, Math.max(0, (c.zmecz - 0.4) / 0.35));
  if (a.r === "upadek" && (a.lezy || a.plecy)) { let q = pam.get(a); if (!q) pam.set(a, (q = { nr: `${z.id}|w|${g.nrDotk}|${Math.round(g.t * 100)}`, co: "wstaje", rodzaj: a.lezy ?? "plecy", noga: z.lewa ? "l" : "r", tK: 0, t: 0, T: a.koniec, x: c.p[0], z: c.p[1], hx: c.h[0], hz: c.h[1], pilka: [0, 0, 0], kier: [0, 0, 1], sila: 0, v: 0, zmecz: zm })); return { ...q, t: a.t, x: c.p[0], z: c.p[1], hx: c.h[0], hz: c.h[1] }; }
  if (a.r === "zwod" && a.plan) { let q = pam.get(a); if (!q) { const w = wTorze(a.plan, a.t), hx = a.hx!, hz = a.hz!; pam.set(a, (q = { nr: `${z.id}|t|${g.nrDotk}|${Math.round((g.t - a.t) * 100)}`, co: "trik", plan: a.plan, rodzaj: a.plan.id, noga: a.plan.odb ? "l" : "r", tK: a.plan.T, t: a.t, T: a.plan.T, x: c.p[0] - hz * w[0] - hx * w[1], z: c.p[1] + hx * w[0] - hz * w[1], hx, hz, pilka: [0, 0, 0], kier: [0, 0, 1], sila: 0, v: a.plan.v, zmecz: zm })); } return { ...q, t: a.t }; }
  if (a.r !== "kop" && a.r !== "glowka") return null; let q = pam.get(a); if (q && a.zrobione) return { ...q, t: a.t }; if (!a.plan && a.r === "kop") return q ? { ...q, t: a.t } : null;
  const za = Math.max(0, a.kontakt - a.t), v = H(c.v[0], c.v[1]), x = c.p[0] + c.v[0] * za, zz = c.p[1] + c.v[1] * za, p = pilkaZa(g, z, a, za, x, zz), plan = a.plan; let hx = c.h[0], hz = c.h[1];
  if (!q) { const r = a.rodzaj; if (!r) return null; q = { nr: `${z.id}|${g.nrDotk}|${Math.round(g.t * 100)}`, co: "uderzenie", rodzaj: r, noga: a.r === "kop" ? a.noga : z.lewa ? "l" : "r", tK: a.kontakt, t: a.t, T: a.koniec, x, z: zz, hx, hz, pilka: p, kier: [0, 0, 0], sila: plan?.sila ?? 0.5, v, zmecz: zm }; pam.set(a, q); }
  const cel = plan?.cel ?? [x + hx * 10, 1, zz + hz * 10], dx = cel[0] - p[0], dy = cel[1] - p[1], dz = cel[2] - p[2], n = H(dx, dy, dz) || 1; q.x = x; q.z = zz; q.hx = hx; q.hz = hz; q.pilka = p; q.tK = a.kontakt; q.kier = [dx / n, Math.min(0.6, Math.max(-0.5, dy / n + 0.04)), dz / n]; return { ...q, t: a.t };
}
