// Rzut mapy Polski (osobno od mapaKlubow, żeby skrypty danych nie wczytywały ekranów).
import { PROJ } from "./zasoby/mapaPolski";
const D = Math.PI / 180;
/** [szer., dł.] → [x, y] w km (oś y w dół), ten sam układ co ścieżki SVG mapy. */
export function rzut(lat: number, lon: number): [number, number] {
  const rho = (PROJ.r * PROJ.ff) / Math.pow(Math.tan(Math.PI / 4 + (lat * D) / 2), PROJ.n);
  const th = PROJ.n * (lon - PROJ.l0) * D;
  return [rho * Math.sin(th), -(PROJ.rho0 - rho * Math.cos(th))];
}
