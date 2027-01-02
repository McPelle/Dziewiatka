// FAULE DRUŻYN NA TABLICY W HALI (Futsal Laws of the Game 2025/26, art. 6: stolik pokazuje faule obu drużyn). Tablicę maluje gra (ui/futsalPlaza/tablicaFP), stąd bierze liczby i dorysowuje je obok wyniku. Na plaży fauli drużyn się nie liczy.
/** To, co jest teraz na belce: faule w tej połowie i wykorzystany czas dla drużyny; null — bez fauli. */ export const naTablicy: { faule: [number, number] | null; czas: [boolean, boolean] } = { faule: null, czas: [false, false] };
/** Klucz do sprawdzenia, czy tablicę trzeba odmalować. */ export const kluczTablicy = (f?: readonly number[], c?: readonly boolean[]): string => `${f?.join("-") ?? ""}|${c?.join("-") ?? ""}`;
export function wpiszNaTablice(f?: readonly [number, number], c?: readonly [boolean, boolean]): void { naTablicy.faule = f ? [f[0], f[1]] : null; naTablicy.czas = c ? [c[0], c[1]] : [false, false]; }
/** Dorysowanie: między wynikami a numerem okresu. Przy pięciu faulach liczba jest czerwona — następny faul to rzut z 10 m bez muru. */
export function malujFaule(x: CanvasRenderingContext2D): void {
  const F = naTablicy.faule; if (!F) return; x.textAlign = "center";
  for (const [i, px] of [[0, 342], [1, 682]] as const) { x.fillStyle = "#8b93a1"; x.font = "bold 30px monospace"; x.fillText("FAULE", px, 246); x.fillStyle = F[i] >= 5 ? "#ff3b30" : "#ffb000"; x.font = "bold 84px monospace"; x.fillText(String(Math.min(9, F[i])), px, 326); x.fillStyle = naTablicy.czas[i] ? "#9fe870" : "#1c222b"; x.beginPath(); x.arc(px, 354, 10, 0, 7); x.fill(); }
}
