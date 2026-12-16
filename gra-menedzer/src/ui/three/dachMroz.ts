// Dach rozsuwany (Narodowy, Bernabéu…) zasuwa się w deszcz, śnieg i mróz — mróz z pogody meczu (bez three.js: testery, silnik).
/** Mróz dla dachu rozsuwanego w meczu 3D: temperatura z planu pogody transmisji, a bez niego pogoda meczu (kod „mroz” albo ≤ 0 °C). */
export function mrozDachu(tempPlanu: number | undefined, pogodaMeczu?: { kod?: string; temp?: number } | null): boolean {
  if (tempPlanu != null) return tempPlanu <= 0;
  return pogodaMeczu?.kod === "mroz" || (pogodaMeczu?.temp ?? 10) <= 0;
}
