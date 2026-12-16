// Szatnia (2.0.1) — decyzja o składzie dotycząca jednego zawodnika: wyjściowa jedenastka / ławka / poza kadrą / niedostępny,
// z powodami, minutami i rotacją. Wspólna dla obu trybów: w karierze menedżera skład ustala gracz albo asystent AUTO,
// w karierze zawodnika — trener AI klubu tym samym asystentem (generatorTaktyki: asystentTaktyki). Tu tylko odczyt i uzasadnienie.
// Powody niedostępności: asystentPrzepisow.dlaczegoNieGra (bez podstawy prawnej — teksty bez źródeł).
import type { StanGry, Zawodnik } from "../types";
import { ocenaNaMecz, przydzielSloty } from "../mecz";
import { dlaczegoNieGra } from "../asystentPrzepisow";
import { statySezonu } from "../statystykiLigowe/odczyt";
import { LZ } from "../statystykiLigowe/typy";
import { ETYKIETA_POZ } from "../../data/pozycje";
import { imieINazwisko } from "../odmiana";
import type { DecyzjaSkladu, MinutyZawodnika, StatusSkladu } from "./typy";
import { kadraKlubu, kolejkaKlucz, PL } from "./stan";

export const GRUPA_POZ: Record<string, string> = { BR: "bramkarzy", OBR: "obrońców", POM: "pomocników", NAP: "napastników" };

/** Mecze ligowe drużyny rozegrane w sezonie. */
export function meczeDruzyny(s: StanGry, klubId: string): number {
  const l = s.ligi.find((x) => x.kluby.includes(klubId));
  if (!l) return 0;
  let n = 0; for (const r of l.wyniki) if (r?.some((w) => w.dom === klubId || w.gosc === klubId)) n++;
  return n;
}

/** Minuty zawodnika w sezonie i jego rola w rotacji (udział w możliwych minutach ligowych). */
export function minutyZawodnika(s: StanGry, z: Zawodnik): MinutyZawodnika {
  const r = statySezonu(s, z).razem;
  const md = z.klubId ? meczeDruzyny(s, z.klubId) : 0;
  const udzial = md ? Math.min(100, Math.round((r[LZ.min] / (md * 90)) * 100)) : 0;
  const rola = !md ? "przed startem rozgrywek" : udzial >= 70 ? "podstawowy" : udzial >= 40 ? "rotacyjny" : udzial >= 12 ? "rezerwowy" : "margines kadry";
  return { mecze: r[LZ.mecze], minuty: r[LZ.min], meczeDruzyny: md, udzial, rola };
}

/** Hierarchia w grupie pozycji (wg oceny na mecz: OVR, forma, kondycja — ta sama, której używa automat składu). */
export function hierarchiaPozycji(s: StanGry, z: Zawodnik): Zawodnik[] {
  return kadraKlubu(s, z.klubId ?? s.mojKlub).filter((x) => x.poz === z.poz).sort((a, b) => ocenaNaMecz(b) - ocenaNaMecz(a) || a.id.localeCompare(b.id));
}

/** Decyzja o składzie na najbliższy mecz dla zawodnika klubu prowadzonego w grze (s.mojKlub). Selektor — nie zmienia stanu. */
export function decyzjaSkladu(s: StanGry, zid: string): DecyzjaSkladu {
  const z = s.zawodnicy[zid];
  const naPoz = hierarchiaPozycji(s, z);
  const miejsce = Math.max(1, naPoz.findIndex((x) => x.id === z.id) + 1);
  const powody: string[] = [];
  const minuty = minutyZawodnika(s, z);
  let status: StatusSkladu;
  const nd = z.kontuzja > 0 || z.zawieszenie > 0 || !!s.niedostepni[z.id] ? dlaczegoNieGra(s, z) : null;
  if (nd) {
    status = z.kontuzja > 0 ? "kontuzja" : z.zawieszenie > 0 ? "zawieszenie" : "niedostepny";
    powody.push(`${nd.tytul}. ${nd.wyjasnienie}`);
  } else if (s.taktyka.sklad.includes(z.id)) status = "XI";
  else if ((s.taktyka.lawka ?? []).includes(z.id)) status = "lawka";
  else status = "pozaKadra";
  let pozycja: string | undefined = ETYKIETA_POZ[z.pozS ?? "SP"];
  if (status === "XI") { try { const slot = przydzielSloty(s, s.taktyka.sklad, s.taktyka.formacja, !!s.taktyka.reczneSloty).find((x) => x.id === z.id); if (slot) pozycja = ETYKIETA_POZ[slot.slot]; } catch { /* sam skład */ } }
  const grupa = GRUPA_POZ[z.poz] ?? z.poz;
  let rotacja: string | null = null;
  if (!nd) {
    powody.push(`Hierarchia wśród ${grupa}: ${miejsce}. z ${naPoz.length} — OVR ${PL(z.umiej)}, forma ${z.forma > 0 ? "+" : ""}${PL(z.forma)}, kondycja ${Math.round(z.kondycja)}%.`);
    const przed = naPoz[0];
    if (status !== "XI" && przed && przed.id !== z.id) powody.push(`Wyżej w hierarchii m.in. ${imieINazwisko(przed)} (OVR ${PL(przed.umiej)}).`);
    if (z.kondycja < 75) rotacja = `Rotacja: kondycja ${Math.round(z.kondycja)}% — trener daje odpocząć przed kolejnymi meczami.`;
    else if (status !== "XI" && miejsce <= 2 && z.forma <= -1) rotacja = "Rotacja: słabsza forma — szansę dostaje zmiennik.";
    if (rotacja) powody.push(rotacja);
    if (z.forma <= -2) powody.push("Słaba forma w ostatnich tygodniach.");
    if (z.forma >= 2) powody.push("Wysoka forma przemawia za nim.");
    if (status === "lawka" && minuty.rola === "podstawowy") powody.push("Mimo ławki to wciąż zawodnik podstawowy w tym sezonie.");
  }
  if (minuty.meczeDruzyny) powody.push(`Minuty w sezonie: ${minuty.minuty} (${minuty.udzial}% możliwych w lidze) — rola: ${minuty.rola}.`);
  const o = z.obietnica;
  const obietnica = o && o.typ === "minuty" ? `Trener obiecał minuty — zostało ${Math.max(0, o.doKolejki - kolejkaKlucz(s))} kolejek, rozegrane od obietnicy: ${Math.max(0, z.mecze - o.mecze)} z 2 meczów.` : null;
  return { status, pozycja, miejsce, rywali: naPoz.length, powody, rotacja, minuty, obietnica };
}
