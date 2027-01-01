// ZLECENIE RUCHU: co silnik gry mówi obrazowi o jednym wykonaniu — rodzaj, którą nogą, kiedy i gdzie kontakt, skąd wstaje. Obraz układa z tego ruch (uderzenia.ts, wstawanie.ts). Ten sam numer = ten sam ruch, także w powtórce.
import type { StanMeczu, Akcja, Zaw } from "../gra/stan";

export interface ZlecRuchu { /** numer wykonania */ nr: string; co: "uderzenie" | "wstaje"; rodzaj: string; noga: "l" | "r"; /** chwila kontaktu i teraz [s od początku akcji] */ tK: number; t: number; /** jak długo trwa całość (wstawanie) */ T: number; /** ciało w chwili kontaktu albo po wstaniu: miejsce i kierunek (układ boiska) */ x: number; z: number; hx: number; hz: number; /** środek piłki w chwili kontaktu i kierunek odlotu (układ boiska) */ pilka: [number, number, number]; kier: [number, number, number]; sila: number; /** prędkość ciała przed kontaktem [m/s] */ v: number; zmecz: number }
const pam = new WeakMap<object, ZlecRuchu>(), H = Math.hypot;
/** Gdzie będzie piłka za `za` s: u nogi zawodnika (silnik ją tam prowadzi) albo na swoim torze. */
function pilkaZa(g: StanMeczu, z: Zaw, a: Extract<Akcja, { kontakt: number }>, za: number, x: number, zz: number): [number, number, number] { const b = g.b, c = z.c; if (a.r === "kop" && g.wl === z && b.p[1] < 0.35) { const s = a.noga === "l" ? 0.13 : -0.13, le = 0.46; return [x + c.h[0] * le + c.h[1] * s, Math.max(0.11, b.p[1]), zz + c.h[1] * le - c.h[0] * s]; } return [b.p[0] + b.v[0] * za, Math.max(0.11, b.p[1] + b.v[1] * za - 4.9 * za * za), b.p[2] + b.v[2] * za]; }
/** Rodzaj uderzenia: to, co wybrał silnik, a gdy nie wybrał — z wysokości i miejsca piłki. null: gra klip (wyrzut z autu, wykop, zwykłe podbicie i podanie). */
function rodzaj(a: Extract<Akcja, { kontakt: number }>, p: [number, number, number], bok: number, nrv: number): string | null {
  if (a.r === "glowka") return p[1] > 1.96 ? "glowaWyskok" : p[1] < 1.35 && nrv > 2.5 ? "szczupak" : "glowaMiejsce"; if (a.r !== "kop" || !a.plan) return null; const q = a.plan, r = (q as { rodzaj?: string }).rodzaj; if (r) return r === "klip" ? null : r; if (/^(aut|wyrzut|wykop)$/.test(q.typ)) return null;
  if (q.styl === "przewrotka") return "przewrotka"; if (p[1] > 0.82) return "nozyceMiejsce"; if (p[1] > 0.34) return bok > 0.34 && p[1] > 0.6 ? "nozyceMiejsce" : "wolejWprost"; if (p[1] > 0.17) return "polwolej"; if (q.typ === "podcinka") return "podcinka"; if (q.styl === "szpic") return "szpic"; return null;
}
/** Zlecenie dla zawodnika w tej chwili albo null (zwykły bieg albo klip). */
export function zlecRuchu(g: StanMeczu, z: Zaw): ZlecRuchu | null {
  const a = z.a, c = z.c; if (!a) return null; const zm = Math.min(1, Math.max(0, (c.zmecz - 0.4) / 0.35));
  if (a.r === "upadek" && a.plecy) { let q = pam.get(a); if (!q) pam.set(a, (q = { nr: `${z.id}|w|${g.nrDotk}|${Math.round(g.t * 100)}`, co: "wstaje", rodzaj: "plecy", noga: z.lewa ? "l" : "r", tK: 0, t: 0, T: a.koniec, x: c.p[0], z: c.p[1], hx: c.h[0], hz: c.h[1], pilka: [0, 0, 0], kier: [0, 0, 1], sila: 0, v: 0, zmecz: zm })); return { ...q, t: a.t, x: c.p[0], z: c.p[1], hx: c.h[0], hz: c.h[1] }; }
  if (a.r !== "kop" && a.r !== "glowka") return null; let q = pam.get(a); if (q && a.zrobione) return { ...q, t: a.t }; if (!a.plan && a.r === "kop") return q ? { ...q, t: a.t } : null;
  const za = Math.max(0, a.kontakt - a.t), v = H(c.v[0], c.v[1]), x = c.p[0] + c.v[0] * za, zz = c.p[1] + c.v[1] * za, p = pilkaZa(g, z, a, za, x, zz), plan = a.plan; let hx = c.h[0], hz = c.h[1];
  if (!q) { const bok = Math.abs((p[0] - x) * c.h[1] - (p[2] - zz) * c.h[0]), r = rodzaj(a, p, bok, v); if (!r) return null; q = { nr: `${z.id}|${g.nrDotk}|${Math.round(g.t * 100)}`, co: "uderzenie", rodzaj: r, noga: a.r === "kop" ? a.noga : z.lewa ? "l" : "r", tK: a.kontakt, t: a.t, T: a.koniec, x, z: zz, hx, hz, pilka: p, kier: [0, 0, 0], sila: plan?.sila ?? 0.5, v, zmecz: zm }; pam.set(a, q); }
  const cel = plan?.cel ?? [x + hx * 10, 1, zz + hz * 10], dx = cel[0] - p[0], dy = cel[1] - p[1], dz = cel[2] - p[2], n = H(dx, dy, dz) || 1; q.x = x; q.z = zz; q.hx = hx; q.hz = hz; q.pilka = p; q.tK = a.kontakt; q.kier = [dx / n, Math.min(0.6, Math.max(-0.5, dy / n + 0.04)), dz / n]; return { ...q, t: a.t };
}
