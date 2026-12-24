// Ustawienie i nastawienie klubu AI — JEDNO źródło dla ligi (sezon.ts formacjaAI / nastawienieAI), meczu na żywo, pucharu,
// karty meczu i analizy asystenta (punkt 43, ocalone moduły). Bez importu sezon.ts (puchar.ts i meczNaZywo.ts nie mogą).
//  • baza: tożsamość taktyczna trenera (DNA osoby — ulubione, kryzys, plan na faworyta; tozsamosc.ts);
//  • z rywalem: N33 (rownowaga/formacjaAI) — wybór pod rywala jak asystent AUTO gracza, z premią za znane ustawienie;
//  • na klub gracza: kontra taktyczna wg poziomu trudności (trudnosc/taktykaRywala, #1159).
import type { Nastawienie, StanGry } from "../types";
import { formacjaAIPodRywala, formacjaBazowaAI } from "../rownowaga/formacjaAI";
import { formacjaPrzeciwGraczowi } from "../trudnosc/taktykaRywala";
import { formacjaTrenera, korektaNastawienia } from "./tozsamosc";
import { planPodRywala } from "./planMeczu";

export function formacjaKlubuAI(s: StanGry | undefined, klubId: string, rywalId?: string): string {
  if (!s || !s.kluby?.[klubId]) return formacjaBazowaAI(klubId);
  let baza: string; try { baza = formacjaTrenera(s, klubId, rywalId); } catch { baza = formacjaBazowaAI(klubId); }
  if (!rywalId) return baza;
  const f = formacjaAIPodRywala(s, klubId, rywalId, baza);
  return rywalId === s.mojKlub ? formacjaPrzeciwGraczowi(s, klubId, rywalId, f) : f;
}

export function nastawienieKlubuAI(s: StanGry, klubId: string, rywalId: string): Nastawienie {
  const a = s.kluby[klubId]?.renoma ?? 0, b = s.kluby[rywalId]?.renoma ?? 0;
  if (a - b > 0.25) return "ofensywne";
  if (b - a > 0.25) return "obronne";
  let n: Nastawienie = "zrownowazone"; try { n = korektaNastawienia(s, klubId, "zrownowazone"); } catch { /* bez tożsamości */ }
  if (n !== "zrownowazone") return n;
  try { return planPodRywala(s, klubId, rywalId).nastawienie; } catch { return n; } // P33: plan na rywala (forma, styl, dom/wyjazd)
}
