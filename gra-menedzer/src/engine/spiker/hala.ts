// S8 (2.1.18) — spiker w hali (futsal) i na plaży, wersja streszczona: mecze hali i plaży są zawsze symulowane, więc spiker
// pojawia się jednym zdaniem w raporcie meczu osoby. Tylko zdarzenia, które liczy silnik (futsalPlaza/liga.ts) i ich zasady
// z przepisów FIFA opisanych w futsalPlaza/README.md: faule akumulowane (od 6. faulu w połowie — rzut z drugiego punktu karnego,
// 10 m), czerwona kartka (2 minuty gry w osłabieniu; futsal — albo do straconego gola), plaża — remis rozstrzyga dogrywka
// i rzuty karne. Przerw na żądanie silnik nie liczy, więc spiker o nich nie mówi (luka w README).
import type { Dyscyplina, MeczFP } from "../futsalPlaza/typy";

/** Zdanie spikera do raportu meczu (idx — drużyna osoby w lidze); brak zdarzenia → undefined. */
export function spikerHaliPlazy(dysc: Dyscyplina, m: MeczFP, idx: number): string | undefined {
  const my = m.a === idx ? 0 : 1, oni = 1 - my;
  const cz: string[] = [];
  if (dysc === "futsal" && m.z10m && (m.z10m[0] || m.z10m[1])) cz.push(`ogłaszał faule akumulowane (od 6. faulu w połowie rzut z 10 m) — rzuty z 10 m dla nas: ${m.z10m[oni]}, dla rywali: ${m.z10m[my]}`); // z10m[i] — rzuty po faulach drużyny i (liga.ts)
  if (m.czerw && (m.czerw[0] || m.czerw[1])) cz.push(`zapowiadał grę w osłabieniu (2 minuty${dysc === "futsal" ? " albo do straconego gola" : ", potem zmiennik"}) po czerwonej kartce ${m.czerw[my] ? "dla nas" : "dla rywali"}`);
  if (dysc === "plaza" && (m.dk || m.roz)) cz.push("po remisie zapowiedział dogrywkę i rzuty karne");
  if (!cz.length) return undefined;
  return `📢 Spiker ${dysc === "futsal" ? "w hali" : "na plaży"} ${cz.join("; ")}.`;
}
