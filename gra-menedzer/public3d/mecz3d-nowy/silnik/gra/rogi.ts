// ROZEGRANIE RZUTÓW ROŻNYCH: każda dyscyplina ma kilka schematów, w których koledzy stoją gdzie indziej, biegną gdzie indziej i piłka leci w inne miejsce. Ten sam zespół nie gra dwa razy z rzędu tego samego.
// Miejsca: [metry od linii bramkowej, metry w stronę rogu, z którego leci piłka (minus — dalszy słupek)]. Schematy: bliższy i dalszy słupek, tłok przed bramkarzem, pociąg, skraj pola pod woleja (trawa);
// do strzelca przed polem, wzdłuż bramki na dalszy słupek, zasłona, lob pod woleja (hala); głowa na bliższym, przewrotka tyłem do bramki, wolej z 9 m, dalszy słupek (plaża). Częstości i miejsca: MODEL.
import { Los } from "../ruch/skladacz";
import { H, HX, HZ, kl, um, znak, type P2, type Strona } from "./model";
import type { Plan, StanMeczu, Zaw } from "./stan";

type Dys = "11" | "futsal" | "plaza";
interface Schemat { id: string; waga: number; start: readonly P2[]; /** dokąd rusza, gdy wykonawca dobiega do piłki; null — zostaje */ bieg: readonly (P2 | null)[]; cel: P2; /** który z nich ma dostać piłkę */ kto: number; y: number; typ: Plan["typ"]; sila: number; moc?: number }
const SCHEMATY: Record<Dys, readonly Schemat[]> = {
  "11": [
    { id: "srodek", waga: 24, start: [[11, -2], [12.5, 2.5], [9, -5], [13.5, -5.5], [6, 1.5], [18, 1]], bieg: [[6.5, 0], [7, 3.5], [5.5, -4.5], [8.5, -4], [3.5, 0.5], [14, 0]], cel: [6.8, 0.2], kto: 0, y: 2.1, typ: "dosrodkowanie", sila: 0.6 },
    { id: "blizszy", waga: 20, start: [[11, -1], [12, -3.5], [9.5, -6], [13, 1.5], [6, -1], [18, 2]], bieg: [[4.6, 4], [5.5, 0.5], [5, -4.5], [8, 2], [3.2, -1.2], [13.5, 0]], cel: [4.8, 3.9], kto: 0, y: 1.95, typ: "dosrodkowanie", sila: 0.62 },
    { id: "dalszy", waga: 20, start: [[10, 2], [12, 0], [11, 4], [8, -1], [5.5, 1], [18, -4]], bieg: [[6.2, -5.4], [8, -7], [7, 0.5], [4.2, -2.5], [3.2, 1.6], [13, -6]], cel: [6.2, -5.4], kto: 0, y: 2.2, typ: "dosrodkowanie", sila: 0.66 },
    { id: "tlok", waga: 9, start: [[3.6, 0.8], [4, -1], [12, -0.5], [10, -3.5], [11, 3], [17, 0]], bieg: [[3, 1.6], [3.2, -2], [6, -0.6], [5.5, -4.6], [6.5, 3.2], [12.5, 0.5]], cel: [5.9, -0.5], kto: 2, y: 2.15, typ: "dosrodkowanie", sila: 0.6 },
    { id: "pociag", waga: 14, start: [[11.5, -0.5], [12.7, -0.7], [13.9, -0.9], [15.1, -1.1], [5.5, 2], [19, -5]], bieg: [[5, 3.6], [6.2, -4.8], [6.4, -0.4], [9, 2.4], [3.2, 0], [13.5, -3]], cel: [6.3, -0.5], kto: 2, y: 2.1, typ: "dosrodkowanie", sila: 0.62 },
    { id: "skraj", waga: 8, start: [[21, -3], [9, 1], [8, -2.5], [10, -5], [5, 1.5], [12, 3]], bieg: [[16.8, 1.8], [4, 2.5], [4.5, -2], [5.5, -5.5], [3, 0], [7, 4]], cel: [16.6, 1.8], kto: 0, y: 0.95, typ: "gora", sila: 0.5 },
  ],
  futsal: [
    { id: "strzelec", waga: 30, start: [[10.5, -1.5], [3.2, -1.8], [5.5, 3]], bieg: [[8.3, 1.6], [1.6, -1.6], [4, 0.4]], cel: [8.4, 1.6], kto: 0, y: 0.1, typ: "podanie", sila: 0.32, moc: 0.85 },
    { id: "wzdluz", waga: 24, start: [[6, -4], [8.5, 1], [4, 1.5]], bieg: [[2.3, -1.9], [9, -1], [3.4, 1]], cel: [2.5, -2], kto: 0, y: 0.1, typ: "podanie", sila: 0.5, moc: 1 },
    { id: "zaslona", waga: 22, start: [[8, -3.5], [7.4, 0.6], [3, -1.6]], bieg: [[7.6, 2.6], null, [1.7, -1.4]], cel: [7.6, 2.7], kto: 0, y: 0.1, typ: "podanie", sila: 0.3, moc: 0.85 },
    { id: "lob", waga: 11, start: [[11.5, -4], [4, -1.2], [6.5, 2.4]], bieg: [[9.4, -2], [1.8, -1.5], [3.5, 2.8]], cel: [9.3, -1.9], kto: 0, y: 1, typ: "gora", sila: 0.42 },
  ],
  plaza: [
    { id: "blizszy", waga: 22, start: [[8, 1], [5, -3], [11, 2]], bieg: [[3.8, 2.4], [3, -2.4], [9, 0]], cel: [3.9, 2.4], kto: 0, y: 1.85, typ: "gora", sila: 0.5 },
    { id: "przewrotka", waga: 30, start: [[6.5, -3.5], [4, 1.5], [11, 3]], bieg: [[6, -0.8], [2.8, -2], [9.5, 2]], cel: [6, -0.8], kto: 0, y: 1.55, typ: "gora", sila: 0.52 },
    { id: "wolej9", waga: 22, start: [[12, -2], [4, 1.2], [4.5, -2.6]], bieg: [[9.2, 0.8], [2.6, 1.6], [2.8, -2]], cel: [9.2, 0.9], kto: 0, y: 0.8, typ: "gora", sila: 0.45 },
    { id: "dalszy", waga: 18, start: [[7, -1], [4.5, 2], [10.5, 1]], bieg: [[3.8, -3.4], [3, 1.2], [8.5, -1]], cel: [3.9, -3.3], kto: 0, y: 1.5, typ: "gora", sila: 0.56 },
  ],
};
/** Ile wrzutek idzie krótko do najbliższego albo po swojemu (SI wybiera podanie jak dotąd). */ const PO_SWOJEMU: Record<Dys, number> = { "11": 0.16, futsal: 0.14, plaza: 0.1 };
interface Rog { dys: Dys; s: Schemat; k: number; bok: number; kto: Zaw[]; ruszyli: boolean }
const rogi = new WeakMap<object, Rog>(), ostatni = new WeakMap<StanMeczu, [string, string]>();
const miejsce = (r: Rog, p: P2): P2 => [kl(HX - p[0], -HX + 1, HX - 0.9) * r.k, kl(p[1] * r.bok, -HZ + 0.8, HZ - 0.8)];

/** Przy ustawianiu rogu: wybiera schemat i mówi, gdzie kto staje. Zwraca tych, którzy dostali miejsce; null — ten róg idzie po swojemu. */
export function ustawRog(g: StanMeczu, dys: Dys, n: { sd: Strona; x: number; z: number }, koledzy: readonly Zaw[], C: Map<string, P2>): Zaw[] | null {
  const los = new Los(`rog|${n.sd}|${g.nrDotk}|${Math.round(g.t)}`), byly = ostatni.get(g) ?? ["", ""]; if (los.n() < ((globalThis as { __rogiPoSwojemu?: number }).__rogiPoSwojemu ?? PO_SWOJEMU[dys]) || koledzy.length < 3) return null;
  const s = los.z(SCHEMATY[dys], (q) => (q.id === byly[n.sd] || q.kto >= koledzy.length ? 0 : q.waga)); if (!s) return null; byly[n.sd] = s.id; ostatni.set(g, byly);
  const k = g.dr[n.sd].kier, r: Rog = { dys, s, k, bok: znak(n.z || 1), kto: [], ruszyli: false }, wolni = [...koledzy], strzal = s.y < 1.2 || s.typ === "podanie"; /* adresat: przy głowie najwyższy i najlepszy w powietrzu, przy strzale z dalszej odległości najlepszy strzelec */ const ocena = (z: Zaw): number => (strzal ? z.u.dyst + z.u.wyk * 0.6 : z.u.glow + z.wzrost * 0.4) + (z.linia === 3 ? 8 : 0) + los.od(0, 12), rola: number[] = [s.kto, ...s.start.map((_, i) => i).filter((i) => i !== s.kto)].slice(0, koledzy.length);
  for (const i of rola) { wolni.sort((a, b) => (i === s.kto ? ocena(b) - ocena(a) : b.u.glow + b.wzrost * 0.4 - a.u.glow - a.wzrost * 0.4)); const z = wolni.shift(); if (!z) break; r.kto[i] = z; const p = miejsce(r, s.start[i]); C.set(z.id, [p[0] + los.kolo(0, 0.5), p[1] + los.kolo(0, 0.5)]); }
  rogi.set(n, r); return r.kto.filter(Boolean);
}
/** Wznowienie powstaje z zapowiedzi: schemat przechodzi na nie. */ export const przeniesRog = (n: object, w: object): void => { const r = rogi.get(n); if (r) rogi.set(w, r); };
interface Trwa { r: Rog; od: number; /** numer dotknięcia, którym poszła wrzutka; −1, dopóki stoi */ dotk: number; t: number; /** kto pilnuje którego i gdzie go ostatnio widzi */ kryje: Map<Zaw, { kogo: Zaw; x: number; z: number }> }
const trwa = new WeakMap<StanMeczu, Trwa>(); /** Piłka z rogu jest w drodze (do pierwszego dotknięcia). */ export const trwaRog = (g: StanMeczu): boolean => trwa.has(g);
const kiedy = new WeakMap<StanMeczu, number>();
/** Ścisk po rożnym (7 s od rozbiegu wykonawcy): obrońca, w którego trafi strzał z tego miejsca w tę stronę; null — droga wolna. Im więcej ludzi na drodze piłki, tym częściej. */
export function wKogoTrafi(g: StanMeczu, z: Zaw, cel: P2): Zaw | null {
  if (g.t - (kiedy.get(g) ?? -99) > 7 || g.scen) return null; const b = g.b.p, dx = cel[0] - b[0], dz = cel[1] - b[2], n = H(dx, dz) || 1, ux = dx / n, uz = dz / n, S = g.dr[1 - z.sd].z.flatMap((q) => { if (q.poza || q.br) return []; const x = q.c.p[0] - b[0], y = q.c.p[1] - b[2], a = x * ux + y * uz; return a > 0.5 && a < 9 && Math.abs(y * ux - x * uz) < 0.9 + 0.09 * a ? [{ q, a }] : []; }).sort((p, q) => p.a - q.a); return S.length && g.los.szansa(Math.min(0.86, 0.3 + 0.2 * S.length)) ? S[0].q : null;
}
/** Wykonawca zaczyna rozbieg: koledzy ruszają na swoje miejsca, a rywale, którzy przy nich stali, za nimi. */
export function ruszRog(g: StanMeczu, w: object): void {
  const r = rogi.get(w); if ((w as { typ?: string }).typ === "rozny") kiedy.set(g, g.t); if (!r || r.ruszyli) return; r.ruszyli = true; const q: Trwa = { r, od: g.t, dotk: -1, t: g.t, kryje: new Map() }, sd = r.kto.find(Boolean)?.sd ?? 0, ob = g.dr[1 - sd].z.filter((z) => !z.poza && !z.br); for (const a of r.kto) { if (!a || a.poza) continue; let naj: Zaw | null = null, d0 = 3.6; for (const z of ob) { if (q.kryje.has(z)) continue; const d = H(z.c.p[0] - a.c.p[0], z.c.p[1] - a.c.p[1]); if (d < d0) { d0 = d; naj = z; } } if (naj) q.kryje.set(naj, { kogo: a, x: a.c.p[0], z: a.c.p[1] }); } trwa.set(g, q);
}
/** Druga piłka: jak długo [s] i jak daleko od bramki [m] obrona zostaje zwarta po wrzutce; ilu staje na drodze strzału. MODEL. */
const DRUGA: Record<Dys, { czas: number; zasieg: number; zaslona: number }> = { "11": { czas: 6, zasieg: 24, zaslona: 2 }, futsal: { czas: 3, zasieg: 12, zaslona: 1 }, plaza: { czas: 4, zasieg: 12, zaslona: 1 } };
const druga = new WeakMap<StanMeczu, { dys: Dys; at: Strona; od: number }>();
/** Po pierwszym dotknięciu nikt z obrońców nie wraca jeszcze na swoją pozycję: najbliżsi stają między piłką a bramką, pozostali pilnują rywali od strony bramki. Bez tego co drugi strzał z dobitki miał przed sobą tylko bramkarza. */
function drugaPilka(g: StanMeczu & { idz(z: Zaw, x: number, y: number, v?: number, pil?: number): void }, sd: Strona, pola: Zaw[]): Zaw[] {
  const q = druga.get(g); if (!q || sd === q.at || (globalThis as { __bezDrugiej?: boolean }).__bezDrugiej /* próby: porównanie */) return pola; const P = DRUGA[q.dys], D = g.dr[sd], gx = -HX * D.kier, b = g.b.p, dB = H(gx - b[0], b[2]); if (g.t - q.od > P.czas || g.faza !== "gra" || dB > P.zasieg) { druga.delete(g); return pola; } if (g.wl?.sd === sd) return pola;
  const wolni = new Set(pola.filter((z) => z !== D.press && z !== g.adresat && H(z.c.p[0] - gx, z.c.p[1]) < P.zasieg + 3)), idz = (z: Zaw, x: number, y: number) => { wolni.delete(z); const d = H(x - z.c.p[0], y - z.c.p[1]); g.idz(z, x, y, d > 0.35 ? 2.4 + 4.6 * Math.min(1, d / 3) : 0, 1); }, najblizszy = (x: number, y: number): Zaw | null => { let n: Zaw | null = null, d = 9; for (const z of wolni) { const e = H(z.c.p[0] - x, z.c.p[1] - y); if (e < d) { d = e; n = z; } } return n; };
  for (let i = 0; i < P.zaslona; i++) { const u = i ? 0.72 : Math.min(0.5, 3 / Math.max(1, dB)), bok = (i ? 1 : -0.35) * znak(b[2] || 1) * 0.9, x = b[0] + (gx - b[0]) * u, y = b[2] * (1 - u) - bok * (1 - u), z = najblizszy(x, y); if (z) idz(z, x, y); }
  for (const a of g.dr[q.at].z.filter((a) => !a.poza && !a.br && a !== g.wl && H(a.c.p[0] - gx, a.c.p[1]) < P.zasieg - 5).sort((a, c) => H(a.c.p[0] - gx, a.c.p[1]) - H(c.c.p[0] - gx, c.c.p[1]))) { const dx = gx - a.c.p[0], dz = -a.c.p[1], n = H(dx, dz) || 1, x = a.c.p[0] + a.c.v[0] * 0.2 + (dx / n) * 0.9, y = a.c.p[1] + a.c.v[1] * 0.2 + (dz / n) * 0.9, z = najblizszy(x, y); if (!z) break; idz(z, x, y); }
  return pola.filter((z) => wolni.has(z) || z === D.press || z === g.adresat || H(z.c.p[0] - gx, z.c.p[1]) >= P.zasieg + 3);
}
/** Co krok: prowadzi biegi ze schematu i krycie; oddaje tych, którymi dalej rządzi zwykła gra (adresat, kto idzie do piłki, reszta). Kończy się z pierwszym dotknięciem wrzutki. */
export function krokRogu(g: StanMeczu & { idz(z: Zaw, x: number, y: number, v?: number, pil?: number): void }, sd: Strona, pola: Zaw[]): Zaw[] {
  const q = trwa.get(g); if (!q) return drugaPilka(g, sd, pola); if (q.dotk < 0 && g.faza === "gra") q.dotk = g.nrDotk; /* samo kopnięcie bywa liczone jako dwa dotknięcia */ if (g.t - q.od > 4.5 || (g.faza !== "wznowienie" && g.faza !== "gra") || (g.faza === "gra" && (!!g.wl || g.nrDotk > q.dotk))) { trwa.delete(g); if (g.faza === "gra") druga.set(g, { dys: q.r.dys, at: q.r.kto.find(Boolean)?.sd ?? 0, od: g.t }); return pola; } const D = g.dr[sd], dt = Math.max(0, g.t - q.t), W: Zaw[] = []; if (sd === 1) q.t = g.t;
  for (const z of pola) { if (z === g.adresat || (g.faza === "gra" && z === D.press)) { W.push(z); continue; } const i = q.r.kto.indexOf(z); if (i >= 0) { const m = miejsce(q.r, q.r.s.bieg[i] ?? q.r.s.start[i]), d = H(m[0] - z.c.p[0], m[1] - z.c.p[1]); g.idz(z, m[0], m[1], d > 0.5 ? 6.6 : 0, 0.9); continue; }
    const k = q.kryje.get(z); if (!k) { W.push(z); continue; } /* reaguje z opóźnieniem: lepszy w kryciu prędzej widzi, że jego rywal ruszył; staje między nim a bramką */ const a = 1 - Math.exp(-dt / (0.08 + 0.2 * (1 - um(z.u.kryc)))), c = k.kogo.c; k.x += (c.p[0] + c.v[0] * 0.12 - k.x) * a; k.z += (c.p[1] + c.v[1] * 0.12 - k.z) * a; const gx = -D.kier * HX - k.x, gz = -k.z * 0.8, n = H(gx, gz) || 1, x = k.x + (gx / n) * 0.55, y = k.z + (gz / n) * 0.55, d = H(x - z.c.p[0], y - z.c.p[1]); g.idz(z, x, y, d > 0.3 ? 2 + 5 * Math.min(1, d / 1.2) : 0, 0.9); }
  return W;
}
/** Dokąd SI posyła piłkę w tym schemacie. `celnosc` 0..1 — im gorsza, tym większy rozrzut. */
export function planRogu(g: StanMeczu, w: object, celnosc: number): Plan | null {
  const r = rogi.get(w), z = r?.kto[r.s.kto]; if (!r || !z || z.poza) return null; const m = miejsce(r, r.s.cel), ro = (r.dys === "11" ? 2.4 : r.dys === "plaza" ? 2.9 /* kopnięcie z kopczyka piasku, 14 m górą i wiatr: rzadko spada dokładnie tam, gdzie miało */ : 1) * (1.15 - celnosc), los = new Los(`rogcel|${z.id}|${g.nrDotk}|${Math.round(g.t * 10)}`); (g as StanMeczu & { licz?(k: string): void }).licz?.(`~róg ${r.s.id}`);
  return { typ: r.s.typ, cel: [m[0] + los.kolo(0, ro), r.s.y, kl(m[1] + los.kolo(0, ro), -HZ + 1, HZ - 1)], odbiorca: z.id, sila: r.s.sila, ...(r.s.moc ? { moc: r.s.moc } : {}), ...(r.dys === "futsal" && r.s.id === "lob" ? { naStrzal: true } : {}) };
}
/** Który schemat jest teraz grany (próby i komentarz). */ export const schematRogu = (w: object | null): string | null => (w ? rogi.get(w)?.s.id ?? null : null); void H;
