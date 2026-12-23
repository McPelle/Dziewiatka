// P33: plan trenera AI na konkretnego rywala — forma rywala (ostatnie wyniki ligi), jego styl (charakter trenera rywala),
// siła (renoma) i miejsce meczu (gospodarz / wyjazd z terminarza kolejki). Jedno źródło nastawienia klubu AI dla meczu
// symulowanego, na żywo, w tle i w pucharze (formacja.ts: nastawienieKlubuAI), więc MS, MG, ZS i ZG grają tym samym planem.
// Deterministycznie (bez losowania): plan zależy tylko od stanu przed meczem. Neutralność goli: gospodarz-faworyt atakuje,
// gość-słabszy się cofa — w tej samej parze mnożniki prawie się znoszą (1,18 × 0,80 ≈ 0,82 × 1,15).
import type { Nastawienie, StanGry } from "../types";
import { tozsamoscTrenera } from "./tozsamosc";

export interface PlanMeczuAI { nastawienie: Nastawienie; miejsce: "dom" | "wyjazd" | "neutralne"; powod: string }

/** Ostatnie wyniki ligowe klubu (najnowszy pierwszy): 3 = wygrana, 1 = remis, 0 = porażka. */
function formaPkt(s: StanGry, id: string, n = 5): number[] {
  const l = s.ligi[(s.kluby[id]?.poziom ?? 0) - 1]; if (!l?.wyniki) return [];
  const out: number[] = [];
  for (let k = l.wyniki.length - 1; k >= 0 && out.length < n; k--) {
    const w = l.wyniki[k]?.find((x) => x && (x.dom === id || x.gosc === id)); if (!w || w.anulowany) continue;
    const a = w.dom === id ? w.gd : w.gg, b = w.dom === id ? w.gg : w.gd; out.push(a > b ? 3 : a === b ? 1 : 0);
  }
  return out;
}

export function miejsceMeczu(s: StanGry, klubId: string, rywalId: string): PlanMeczuAI["miejsce"] {
  const l = s.ligi[(s.kluby[klubId]?.poziom ?? 0) - 1];
  const para = (l?.terminarz?.[s.kolejka] ?? []).find(([d, g]) => (d === klubId && g === rywalId) || (d === rywalId && g === klubId));
  return !para ? "neutralne" : para[0] === klubId ? "dom" : "wyjazd";
}

/** Korekta „zrównoważonego” nastawienia pod rywala (wywoływana, gdy siła i charakter trenera nie przesądziły). */
export function planPodRywala(s: StanGry, klubId: string, rywalId: string): PlanMeczuAI {
  const miejsce = miejsceMeczu(s, klubId, rywalId);
  const a = s.kluby[klubId]?.renoma ?? 0, b = s.kluby[rywalId]?.renoma ?? 0;
  const f = formaPkt(s, rywalId); const sf = f.length >= 3 ? f.reduce((x, y) => x + y, 0) / f.length : null;
  let ryzR = 0.5; try { ryzR = tozsamoscTrenera(s, rywalId).ryzyko; } catch { /* rywal bez trenera */ }
  if (miejsce === "dom") {
    if (a - b > 0.1) return { nastawienie: "ofensywne", miejsce, powod: "u siebie z niżej notowanym rywalem — atak od pierwszej minuty" };
    if (sf != null && sf < 0.9 && b - a < 0.1) return { nastawienie: "ofensywne", miejsce, powod: "rywal bez formy — presja u siebie" };
  } else if (miejsce === "wyjazd") {
    if (b - a > 0.1) return { nastawienie: "obronne", miejsce, powod: "na wyjeździe z mocniejszym — najpierw nie stracić" };
    if (sf != null && sf >= 2.2 && ryzR > 0.6) return { nastawienie: "obronne", miejsce, powod: "rywal w formie i gra ofensywnie — blok i kontry" };
  }
  return { nastawienie: "zrownowazone", miejsce, powod: miejsce === "dom" ? "u siebie — gra swoje" : miejsce === "wyjazd" ? "na wyjeździe — gra swoje" : "gra swoje" };
}
