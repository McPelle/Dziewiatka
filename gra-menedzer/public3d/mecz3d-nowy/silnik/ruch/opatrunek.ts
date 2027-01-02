// OPATRYWANIE: fizjoterapeuta albo lekarz klęka przy rannym, kładzie dłonie na bolącym miejscu (kolano, łydka, kostka, głowa), rozciera, przykłada zimny okład albo psika sprayem, patrzy mu w twarz i wstaje.
// Dłonie idą za prawdziwym miejscem na ciele rannego w każdej klatce (punkty `rana`, `ranaDruga`, `twarz` podaje obraz). Kolejność i tempo inne za każdym razem. Wielkości: MODEL.
import { Uklad, type Poza, type Ruch, type Uchwyt } from "./pozy";
import type { Cechy, Los } from "./skladacz";
import { KLEK } from "./wstawanie";

type V3 = [number, number, number]; type Rece = { l: Uchwyt[]; r: Uchwyt[] };
export interface ZlecOpatrunku { /** ile trwa razem z klęknięciem i wstaniem [s] */ T: number; start: Poza; rece?: Rece; /** gdzie leży rana, gdy klęka [w lewo, do tyłu, w górę] */ cel: V3; glowa: boolean }
export function ulozOpatruje(z: ZlecOpatrunku, los: Los, c: Cechy): { ruch: Ruch; uklad: string } {
  const u = new Uklad(z.start), T = Math.max(2.4, z.T), t1 = Math.min(0.9, T * 0.3) / Math.min(1.15, c.tempo), t2 = T - Math.min(1, T * 0.32), piety = los.szansa(0.6), szer = los.od(0.12, 0.19), L: Uchwyt[] = [...(z.rece?.l ?? [])], R: Uchwyt[] = [...(z.rece?.r ?? [])], dal = Math.hypot(z.cel[0], z.cel[1]), pochyl = Math.max(38, Math.min(78, 30 + (dal - 0.35) * 70 + (0.3 - z.cel[2]) * 40)), obr = Math.max(-26, Math.min(26, (-Math.atan2(z.cel[0], -z.cel[1]) * 180) / Math.PI)), K = (t: number, p: Poza): void => { u.daj(t, p); };
  const dol: Poza = piety ? { pz: -0.7, py: 0.02, L_w: 1, R_w: 1, L_bx: szer, R_bx: -szer, L_by: 0.15, R_by: 0.15, L_bz: -0.27, R_bz: -0.27, L_pitch: 80, R_pitch: 80, L_kpe: 0, R_kpe: 0, L_kp: 9, R_kp: -9 } : { ...KLEK, pz: -0.52 };
  K(0.02, {}); K(t1 * 0.5, { pz: piety ? -0.36 : -0.28, ppitch: 20, s_pitch: 18, py: 0.03, ...(piety ? { L_w: 1, L_bx: szer, L_by: 0.3, L_bz: -0.5, L_pitch: 58 } : {}) }); K(t1, { ...dol, pyaw: obr * 0.5, s_yaw: obr * 0.5, ppitch: pochyl * 0.38, s_pitch: pochyl * 0.62, h_pitch: -6, h_yaw: 0, stab: 0.6 });
  /* pracuje: nad raną, co jakiś czas prostuje się trochę i patrzy rannemu w twarz */ let t = t1 + los.od(0.4, 0.9), i = 0; const wzrok: { od: number; cel: string; sila: number }[] = [{ od: 0, cel: "rana", sila: 0.8 }]; const czyn: string[] = [];
  const trzyma = (q: Uchwyt[], od: number, do_: number, cel: "rana" | "ranaDruga", o: Partial<Uchwyt> = {}): void => { q.push({ od, do: do_, doj: 0.34, odj: 0.3, kotw: "cel", cel, p: [0, 0, 0], lok: [0.8, 0.15, -0.5], czym: "dlon", dlon: "otwarta", palce: [-0.35, -0.3, 0.9], wnetrze: [0, -1, -0.1], ...o }); };
  trzyma(L, t1 * 0.72, t2 + 0.1, "ranaDruga"); let od = t1 * 0.72; while (t < t2 - 0.5) {
    const ile = Math.min(t2 - t, los.od(0.9, 2)), co = z.glowa ? los.z(["bada", "swieci"] as const, () => 1)! : los.z(["rozciera", "spray", "uciska"] as const, (q) => (q === "spray" ? (i ? 0.7 : 1.4) : 1))!; czyn.push(co);
    if (co === "spray" || co === "swieci") { trzyma(R, od, t + 0.05, "rana"); R.push({ od: t, do: t + ile, doj: 0.3, odj: 0.3, kotw: "cel", cel: "rana", p: [0.02, 0.2, -0.08], lok: [0.85, -0.1, -0.4], dlon: "chwyt", fala: [0.02, 0.005, 0.02, 1.4, los.n()] }); od = t + ile - 0.05; }
    else if (co === "rozciera") { trzyma(R, od, t + ile, "rana", { fala: [los.od(0.015, 0.035), 0, los.od(0.02, 0.045), los.od(1.3, 2.1), los.n()] }); od = t + ile - 0.05; }
    if (los.szansa(0.5)) { wzrok.push({ od: t, cel: "twarz", sila: 0.9 }, { od: t + Math.min(ile, los.od(0.6, 1.2)), cel: "rana", sila: 0.85 }); K(t + 0.35, { s_pitch: pochyl * 0.5, h_pitch: -14 }); K(t + ile, { s_pitch: pochyl * 0.62, h_pitch: -4 }); } else { K(t + ile * 0.5, { s_pitch: pochyl * los.od(0.56, 0.68), s_roll: los.kolo(0, 4), py: los.kolo(0.02, 0.02) }); }
    t += ile; i++;
  }
  trzyma(R, od, t2 + 0.1, "rana"); wzrok.push({ od: t2, cel: "twarz", sila: 0.8 }); u.trzymaj(t2 - 0.02, t2, ["pz", "ppitch", "s_pitch"]);
  /* wstaje: z pięt najpierw na jedno kolano */ const W = T - t2; if (piety) K(t2 + W * 0.4, { ...KLEK, ppitch: 20, s_pitch: 26, pyaw: 0, s_yaw: 0 }); K(t2 + W * 0.72, { pz: -0.24, ppitch: 20, s_pitch: 18, py: -0.1, pyaw: 0, s_yaw: 0, L_w: 0, L_gx: 0.13, L_gy: 0.08, L_lift: 0.02, L_pitch: 42, R_w: 0, R_kpe: 4 }); K(T, { px: 0, py: 0, pz: -0.03, pyaw: 0, ppitch: 4, proll: 0, s_pitch: 5 + c.garb, s_yaw: 0, s_roll: 0, h_pitch: 0, h_yaw: 0, stab: 1, L_w: 0, R_w: 0, L_gx: 0.13, R_gx: -0.13, L_gy: -0.02, R_gy: -0.22, L_lift: 0, R_lift: 0, L_pitch: 0, R_pitch: 0, L_kp: 4, R_kp: -4, L_kpe: 0, R_kpe: 0 }); u.stopaStoi("L", T); u.stopaStoi("R", T);
  return { ruch: u.ruch(T, { zwis: 1, rece: { l: L, r: R }, wzrok, drobne: { oddech: [0.9, c.oddech], faza: los.od(0, 6) } }), uklad: `opatruje|${z.glowa ? "glowa" : "noga"}|${piety ? "piety" : "kolano"}|${czyn.join("")}` };
}
