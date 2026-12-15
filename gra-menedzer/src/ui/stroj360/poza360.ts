// Poza spoczynkowa postaci w podglądach stroju (okno 360°, obraz postaci): naturalna poza do zdjęcia stroju zamiast „na baczność”.
import { klatkaRig } from "../three/pilkarzModel";
import type { Postac } from "../three/zawodnik3d";

/** Klip „stoi” trzyma ręce prosto wzdłuż tułowia — dłonie wchodziły w spodenki (zgłoszenie 1.6.6, iPhone). Poza „luzno” rigu
 *  (pilkarzModel.klatkaRig): ramiona odwiedzione ok. 10–15° (szersza budowa — szerzej), łokcie ugięte ~15°, dłonie obok ud na
 *  zewnątrz spodenek. Nakładana CO KLATKĘ po mikserze (oddech klipu „stoi” nie nadpisuje jej jak dawny jednorazowy obrót kości).
 *  Pierwsza klatka od razu w pozie (bez narastania korekt). */
export function rozluznijRece(p: Postac, _seed?: number) {
  const r = p.rig; if (!r) return;
  r.rece = "luzno"; r.korPrev = undefined; r.dtZal = 0;
  klatkaRig(r);
  p.g.updateMatrixWorld(true);
}
