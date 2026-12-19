// Studio sędziów w 3D: gesty z klipów STUDIA RUCHU (sygnały IFAB) i rozgrzewka zespołu sędziowskiego przed wyjściem z tunelu.
//
// Gesty: gdy paczka studia ruchu jest wczytana i ma klip (np. "sedziaKartka", "sedziaPosredni", "sedziaVarEkran",
// "asystentWrzutL"), scena ustawia go jako pozę postaci (animujModel → klipStudia); bez paczki — zostaje dotychczasowy gest IK.
//
// Rozgrzewka (realia): zespół sędziowski rozgrzewa się razem na boisku ok. 30–40 min przed meczem — trucht, bieg bokiem
// (krok dostawny, jak w meczu), ćwiczenia dynamiczne (krążenia ramion, skręty, wymachy nóg), przyspieszenia; wzorowane na
// programach rozgrzewki FIFA (11+) i testach kondycyjnych sędziów. W grze — skrócona scenka przed wyjściem z tunelu.
// Asystenci klubowi (klasy A/B/C) i techniczny spoza obsady nie rozgrzewają się z sędzią.
import type { StanGry } from "../../engine/types";
import type { KompletSedziego } from "../../engine/generatorSedziow/stroje";
import { sedziaNaZywo } from "../../engine/generatorSedziow/obsada";
import { budowaSedziego } from "../../engine/budowaGra";
import { klipyStudia, ruchStudioGotowy } from "./ruchStudio";
import { parametrySedziego3d } from "./strojSedziego3d";
import { opcjeSedziego3d, warstwySedziego } from "../ubior3d";
import type { WarunkiUbioru } from "../../engine/generatorUbioru";
import { gest, type Postac, type stworzPostac } from "./zawodnik3d";

let zbior: Set<string> | null = null;
/** Czy studio ruchu ma klip o tej nazwie (paczka wczytana). */
export function maKlipStudia(nazwa: string): boolean {
  if (!ruchStudioGotowy()) return false;
  zbior ??= new Set(klipyStudia());
  return zbior.has(nazwa);
}

/** Gest sędziego/asystenta klipem studia ruchu (do wywołania co klatkę, póki gest trwa). false — brak klipu: użyj gestu IK. */
export function gestStudia(p: Postac, nazwa: string, t = 0.2): boolean {
  if (!p.rig || !maKlipStudia(nazwa)) return false;
  p.poza = nazwa as Postac["poza"]; p.pozaT = Math.max(p.pozaT, t);
  return true;
}

export type RodzajRozgrzewki = "trucht" | "bokiem" | "krazenia" | "skrety" | "wymachy" | "przyspieszenie" | "powrot";
export interface KrokRozgrzewki { rodzaj: RodzajRozgrzewki; od: number; do: number; x0: number; x1: number }
/** Długość scenki rozgrzewki przed wyjściem z tunelu [s]. */
export const CZAS_ROZGRZEWKI = 7;
const KLIP: Partial<Record<RodzajRozgrzewki, string>> = { krazenia: "sedziaRozgrzewkaKrazenia", skrety: "sedziaRozgrzewkaSkrety", wymachy: "sedziaRozgrzewkaWymachy" };

/** Plan rozgrzewki (deterministyczny z DNA sędziego głównego): trucht → bieg bokiem → 2 ćwiczenia w miejscu → przyspieszenie → powrót. */
export function planRozgrzewki(dna: number): KrokRozgrzewki[] {
  const cw: RodzajRozgrzewki[] = ["krazenia", "skrety", "wymachy"];
  const a = cw[(dna >>> 3) % 3], b = cw.filter((x) => x !== a)[(dna >>> 7) % 2];
  const kroki: [RodzajRozgrzewki, number, number, number][] = [["trucht", 1.4, -6, 6], ["bokiem", 1.4, 6, -6], [a, 1.2, -6, -6], [b, 1.2, -6, -6], ["przyspieszenie", 0.9, -6, 10], ["powrot", 0.9, 10, 10]];
  let t = 0;
  return kroki.map(([rodzaj, d, x0, x1]) => { const k = { rodzaj, od: t, do: t + d, x0, x1 }; t += d; return k; });
}

/** Stan postaci w chwili `t` rozgrzewki (0…CZAS_ROZGRZEWKI): cel x (wzdłuż boiska), prędkość, obrót i poza/klip. */
export function stanRozgrzewki(plan: KrokRozgrzewki[], t: number): { k: KrokRozgrzewki; x: number; v: number; rotY: number; klip?: string } {
  const k = plan.find((x) => t < x.do) ?? plan[plan.length - 1];
  const u = Math.max(0, Math.min(1, (t - k.od) / Math.max(1e-3, k.do - k.od)));
  const x = k.x0 + (k.x1 - k.x0) * u, v = Math.abs(k.x1 - k.x0) / Math.max(1e-3, k.do - k.od);
  const rotY = k.rodzaj === "trucht" || k.rodzaj === "przyspieszenie" ? Math.PI / 2 : 0; // bokiem i w miejscu — twarzą do tunelu (kamery)
  return { k, x, v: k.rodzaj === "powrot" ? 0 : Math.min(v, k.rodzaj === "przyspieszenie" ? 7.5 : 3.2), rotY, klip: KLIP[k.rodzaj] ?? (k.rodzaj === "bokiem" ? "BiegBokiemP" : undefined) };
}

/** Gest IK zamiast klipu (paczka studia jeszcze niewczytana): krążenia, skręty (łokcie w bok), wymachy (ręce w bok dla równowagi). */
export function gestRozgrzewkiIK(p: Postac, rodzaj: RodzajRozgrzewki, czas: number) {
  if (rodzaj === "krazenia") { const a = czas * 7; gest(p, 0, [-0.2, Math.sin(a), Math.cos(a)]); gest(p, 1, [0.2, Math.sin(a), Math.cos(a)]); }
  else if (rodzaj === "skrety") { const s = Math.sin(czas * 4) * 0.6; gest(p, 0, [-1, 0.15, s]); gest(p, 1, [1, 0.15, -s]); }
  else if (rodzaj === "wymachy") { gest(p, 0, [-1, 0.1, 0.1]); gest(p, 1, [1, 0.1, 0.1]); }
}

export type OpcjePostaci = Parameters<typeof stworzPostac>[0];
export interface ZespolRozgrzewki { opcje: OpcjePostaci[]; dna: number; /** 2.1.12: warstwy modelu po stworzPostac (getry z krojem, ochraniacz pod getrem, pas) — jak w meczu */ warstwy: ((rig: Postac["rig"]) => void)[] }

/** Zespół sędziowski meczu do sceny rozgrzewki (PrzedMeczem → Cwiczenia3D): obsada z generatora sędziów, stroje rozgrywek
 *  (długi rękaw), budowa ciała z DNA. Asystenci klubowi nie rozgrzewają się z sędzią. null — brak obsady. */
export function zespolRozgrzewki(s: StanGry, m: Parameters<typeof sedziaNaZywo>[1], stroje: unknown, pogoda?: "slonce" | "deszcz" | "snieg" | "mgla"): ZespolRozgrzewki | null {
  let ob: ReturnType<typeof sedziaNaZywo>["obsada"];
  try { ob = sedziaNaZywo(s, m).obsada; } catch { return null; }
  const komplet = (stroje as { kompletSedziow?: KompletSedziego } | undefined)?.kompletSedziow;
  const kS = komplet ? parametrySedziego3d(komplet, true) : { koszulka: "#111111", spodenki: "#111111", getry: "#111111", dlugiRekaw: true };
  const osoby = [ob.glowny, ...(ob.spoleczni ? [] : ob.asystenci), ...(ob.techniczny ? [ob.techniczny] : [])];
  // 2.1.12 (jeden organizm): ten sam ubiór sędziego co w meczu (engine/generatorUbioru/sedzia) — buty, termo/lajkry, getry z krojem
  const w: WarunkiUbioru = { temp: pogoda === "snieg" ? -2 : pogoda === "deszcz" ? 8 : 15, opad: pogoda === "snieg" ? "snieg" : pogoda === "deszcz" ? "deszcz" : null, organizator: "PZPN", klucz: `rozgrzewka-${m.dom.klubId}-${m.gosc.klubId}` };
  const os = osoby.map((o) => ({ id: `rozgrzewka-sedzia-${o.klucz}`, dna: o.dna })), gl = os[0];
  return { dna: ob.glowny.dna, warstwy: os.map((o) => (rig: Postac["rig"]) => warstwySedziego(rig, o, w, kS, gl)), opcje: osoby.map((o, i) => ({ ...kS, ...opcjeSedziego3d(os[i], w, kS, gl), dna: o.dna, budowa: budowaSedziego(o, s.sezon), rola: "sedzia" as const, osoba: `rozgrzewka-sedzia-${o.klucz}`, nr: 0, seed: 5 + i * 6, sedzia: i === 0, model: true, lekka: true })) };
}
