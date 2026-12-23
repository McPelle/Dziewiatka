// Próbne źródło minut hali / plaży (kontrole, harness zrzutów) — bez modułów sesji 3; prawdziwe: engine/futsalPlaza/minutaFP.
import type { MinutaFPWejscie, ZrodloFP } from "../../src/ui/mecz3d/mostFP";

/** Źródło minut w kształcie minutaFP sesji 3 (engine/futsalPlaza/minutaFP) — sekwencja 3–6 zagrań z hasza, gole w stałych
 *  minutach, czerwona kartka w 14′ (kontrola mostu bez modułów sesji 3; prawdziwe źródło podaje scena hali). */
export function zrodloProbneFP(dysc: "futsal" | "plaza" = "futsal"): ZrodloFP {
  const h = (t: string) => { let x = 2166136261; for (let i = 0; i < t.length; i++) { x ^= t.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; };
  const sk: [string[], string[]] = [[0, 1, 2, 3, 4].map((n) => `fp:t:0:${n}`), [0, 1, 2, 3, 4].map((n) => `fp:t:1:${n}`)];
  const GOLE: Record<number, 0 | 1> = { 3: 0, 11: 1, 15: 0, 22: 0, 31: 1, 37: 0 }, dl = dysc === "futsal" ? 40 : 36;
  return { klucz: `kontrola|${dysc}`, dyscyplina: dysc, dlugosc: dl, sklady: sk, minuta: (min): MinutaFPWejscie => {
    const g = GOLE[min], kto: 0 | 1 = g ?? (h(`p${min}`) % 2 as 0 | 1), X = (v: number) => (kto === 0 ? v : 100 - v), pole = sk[kto].slice(1), n = 3 + (h(`n${min}`) % 3);
    const sek: MinutaFPWejscie["sek"][number][] = [{ x: X(8), y: 50, nosnik: sk[kto][0] }];
    for (let k = 1; k <= n; k++) sek.push({ x: X(15 + (k / n) * (g !== undefined ? 70 : 50)), y: 15 + (h(`y${min}${k}`) % 70), nosnik: pole[h(`z${min}${k}`) % 4] });
    const dG: [number, number] = [g === 0 ? 1 : 0, g === 1 ? 1 : 0];
    if (g !== undefined) sek.push({ x: X(100), y: 48, h: 0.4, nosnik: sek[sek.length - 1].nosnik, zdarzenie: "gol" });
    const okres = dysc === "futsal" ? (min < 20 ? 1 : 2) : Math.min(3, Math.floor(min / 12) + 1);
    return { sek, delta: { strz: dG, faule: [0, 0], gole: dG }, kartki: min === 14 ? [{ kto: 1, typ: "czerwona", id: "fp:t:1:2" }] : [], fauleAkum: [0, 0], okres };
  } };
}

