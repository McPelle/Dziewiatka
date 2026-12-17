// Jakość taktyczna trenerów AI wg poziomu trudności (#1159): trener rywala przygotowuje się pod Twoje ustawienie —
// wybiera ze SWOJEGO repertuaru (ulubione, plan na faworyta, plan kryzysowy z karuzelaTrenerska/tozsamosc) ustawienie, które
// najlepiej wypada w starciu kształtów (taktyka.ts: starcieKsztaltow — ten sam wzór, którym gra silnik). Bez dodatków do
// atrybutów i siły: to tylko lepsze dopasowanie, jak analiza wideo rywala u trenera, który ją robi.
// Decyzja deterministyczna (hasz: klub, sezon, kolejka) — podgląd meczu, raport skauta i mecz widzą to samo ustawienie,
// ale przewidywania asystenta (robione pod Twoje ustawienie sprzed zmiany) na trudniejszych poziomach częściej się mylą.
import type { StanGry } from "../types";
import { starcieKsztaltow } from "../taktyka";
import { tozsamoscTrenera } from "../karuzelaTrenerska/tozsamosc";
import { hasz01 } from "./haki";
import { parametryTrudnosci } from "./poziomy";

/** Ocena ustawienia `c` trenera AI przeciw ustawieniu gracza `g` (z perspektywy AI). */
function ocena(c: string, g: string): number {
  const my = starcieKsztaltow(c, g), oni = starcieKsztaltow(g, c);
  return my.atak - my.przeciek * 0.8 - oni.atak * 0.9 + my.posiadanie * 0.002;
}

/** Ustawienie trenera AI przeciw graczowi po uwzględnieniu poziomu (albo `baza`, gdy trener nie kombinuje). */
export function formacjaPrzeciwGraczowi(s: StanGry, klubId: string, rywalId: string | undefined, baza: string): string {
  if (!s.mojKlub || rywalId !== s.mojKlub || klubId === s.mojKlub) return baza;
  const p = parametryTrudnosci(s).kontraTaktyczna;
  if (p <= 0) return baza;
  const g = s.taktyka?.formacja; if (!g) return baza;
  let t: ReturnType<typeof tozsamoscTrenera>;
  try { t = tozsamoscTrenera(s, klubId); } catch { return baza; }
  if (t.elastycznosc < 0.3) return baza; // uparty — gra swoje niezależnie od rywala
  if (hasz01(klubId, s.sezon, s.kolejka, "kontra") >= p) return baza;
  const kand = [...new Set([baza, t.ulubiona, t.naFaworyta, t.kryzys])];
  let best = baza, bw = -Infinity;
  try {
    for (const c of kand) { const w = ocena(c, g) + (c === baza ? 0.004 : 0); if (w > bw) { bw = w; best = c; } }
  } catch { return baza; }
  return best;
}
