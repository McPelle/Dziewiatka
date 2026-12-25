// Pora powitania komentatora (2.1.27, zgłoszenie z 2.1.26: „Dobry wieczór!” w pełnym słońcu). Podział gry dzień / wieczór już
// istnieje: warunki meczu na żywo (MeczNaZywo.warunki → Ustawienia3D: `noc` — pod reflektorami, `wieczor` — zachód słońca,
// z jednego źródła pory dnia mecz3d/poraMeczu: data gry + godzina + miasto → słońce). Tu nic nie liczymy od nowa:
// „Dobry wieczór” ⇔ noc || wieczor (jak etykieta „🌙 pod reflektorami” / „🌇 zachód słońca” w panelu meczu), inaczej „Dzień dobry”.
import type { MeczLive } from "../../engine/meczNaZywo";
import type { StanGry } from "../../engine/types";
import { dzisiaj } from "../../engine/dzien";
import { godzinaMeczu } from "../../engine/zywySwiat";
import { poraMeczu } from "../mecz3d/poraMeczu";

let biezaca: { klucz: string; wieczor: boolean } | null = null;
const kluczMeczu = (dom: string, gosc: string) => `${dom}|${gosc}`;
/** Warunki meczu na żywo podają porę sceny (MeczNaZywo — ta sama godzina, noc i wieczór co scena 3D i panel meczu). */
export function ustawPorePowitania(dom: string, gosc: string, w: { noc?: boolean; wieczor?: boolean }) {
  biezaca = { klucz: kluczMeczu(dom, gosc), wieczor: !!(w.noc || w.wieczor) };
}
/** Pora powitania meczu `m`: podana wprost → z warunków meczu na żywo → z poraMeczu dla godziny z terminarza (jak warunki). */
export function wieczorPowitania(s: StanGry, m: Pick<MeczLive, "dom" | "gosc">, podana?: boolean): boolean | undefined {
  if (podana !== undefined) return podana;
  if (biezaca && biezaca.klucz === kluczMeczu(m.dom.klubId, m.gosc.klubId)) return biezaca.wieczor;
  try {
    const k = s.kluby[m.dom.klubId]; if (!k) return undefined;
    const d = dzisiaj(s).data, pm = poraMeczu(s, k, { data: d, godz: godzinaMeczu(s, k.id, s.kolejka, d).godz });
    return pm.noc || pm.wieczor;
  } catch { return undefined; }
}
