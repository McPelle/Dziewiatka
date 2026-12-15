// Wybór portretu z puli (zasoby/portrety.ts) zgodnego z DNA osoby — czysty TypeScript (testowalny w node: scripts/wyglad/tester.ts).
import { kluczWygladu } from "../engine/wygladOsoby"; // 2.0.0: edytor wyglądu w kluczu pamięci
import { kluczHistorii } from "../engine/generatorStarzenia";
import { PORTRETY_RASY, PORTRETY_WIEK } from "./zasoby/portrety";
import { PORTRETY_CECHY } from "./zasoby/portretyCechy";
import { parametryTwarzy, type OsobaTwarzy, type ParametryTwarzy } from "./three/twarzParametry";

// ——— portret z puli dobrany do cech osoby (DNA) ———
// Pula (Blender) to 96 gotowych twarzy; zanim powstanie portret 3D tej osoby (albo gdy brak WebGL), pokazujemy z puli twarz
// o tych samych cechach co DNA: karnacja, kolor włosów (czarne/brąz/blond/rude/siwe) i broda — nie losową.
export function klasaWlosow(p: ParametryTwarzy): number {
  if (p.siwizna > 0.5) return 5;
  const [r, g, b] = p.wlosy, mx = Math.max(r, g, b), mn = Math.min(r, g, b), L = (mx + mn) / 2, S = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * L - 1));
  if (r > g * 1.6 && S > 0.45 && L > 0.2) return 4;
  return L < 0.12 ? 0 : L < 0.22 ? 1 : L < 0.4 ? 2 : 3;
}
const pamiecPuli = new Map<string, number>();
export function idPortretuPuli(o: OsobaTwarzy, wiekP: number, h: number): number {
  const k = `${kluczWygladu(o.dna)}${kluczHistorii(o.dna)}${o.dna ?? ""}|${o.seed}|${wiekP}|${o.kraj ?? ""}|${o.rola ?? ""}|${o.cechy?.skora},${o.cechy?.wlosy},${o.cechy?.zarost}`;
  const z = pamiecPuli.get(k); if (z != null) return z;
  const p = parametryTwarzy(o);
  const L = p.skora[0] * 0.3 + p.skora[1] * 0.59 + p.skora[2] * 0.11;
  const rasa = L < 0.56 ? "a" : L < 0.72 ? "s" : "c";
  const kw = klasaWlosow(p), broda = p.zarost >= 2 && p.zarost <= 4 ? 1 : p.zarost === 1 || p.zarost === 5 ? 0.5 : 0;
  const w = Math.max(0, PORTRETY_WIEK.indexOf(wiekP));
  let naj = 0, najK = Infinity;
  for (let i = 0; i < PORTRETY_RASY.length; i++) {
    const r = PORTRETY_RASY[i]; if (r === "-") continue;
    const c = 2 * (5 * i + w), pw = +PORTRETY_CECHY[c], pb = +PORTRETY_CECHY[c + 1];
    const kRasa = r === rasa ? 0 : (r === "s" || rasa === "s") && r !== "a" && rasa !== "a" ? 30 : 100;
    const kWl = pw === kw ? 0 : pw >= 4 || kw >= 4 ? 7 : Math.abs(pw - kw) * 4;
    const koszt = kRasa + kWl + Math.abs(pb - broda) * 6 + (((h >>> 3) + i * 2654435761) >>> 0) % 997 / 997; // remis: stały wybór z hasza
    if (koszt < najK) { najK = koszt; naj = i; }
  }
  pamiecPuli.set(k, naj); if (pamiecPuli.size > 3000) pamiecPuli.delete(pamiecPuli.keys().next().value as string);
  return naj;
}

/** Cechy portretu z puli (do testów): kolor włosów 0–5 i broda 0/1. */
export function cechyPortretuPuli(id: number, wiekP: number): { wlosy: number; broda: number; rasa: string } {
  const c = 2 * (5 * id + Math.max(0, PORTRETY_WIEK.indexOf(wiekP)));
  return { wlosy: +PORTRETY_CECHY[c], broda: +PORTRETY_CECHY[c + 1], rasa: PORTRETY_RASY[id] };
}
