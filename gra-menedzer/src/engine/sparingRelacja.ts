// Relacja ze sparingu (w trakcie sezonu i w okresie przygotowawczym): wynik z meczu na żywo albo szybkiej symulacji,
// strzelcy, zapis relacji do zakładki Mecze. Sparing nie wpływa na tabele, kartki ani statystyki ligowe (przepisy PZPN).
import type { StanGry, Wynik } from "./types";
import { WAGI_SYM } from "./rozbicieNoty"; // 2.1.22: ta sama nota co w meczu symulowanym
import { detale, IDX } from "./umiejetnosci";
import { los } from "./losuj";

/** Wynik sparingu z meczu oglądanego na żywo (jeśli pasuje para) — [moje, ich]; inaczej null. */
export function wynikLiveSparingu(s: StanGry, rywalId: string): [number, number] | null {
  const m = s.meczLiveSparing; if (!m?.koniec) return null;
  const ja = s.mojKlub; const para = [m.dom.klubId, m.gosc.klubId];
  if (!para.includes(ja) || !para.includes(rywalId)) return null;
  s.meczLiveSparing = undefined;
  return m.dom.klubId === ja ? [m.gd, m.gg] : [m.gg, m.gd];
}

/** Zapisuje relację sparingu (tylko gdy rywal to prawdziwy klub w grze). */
/** `graja` — zawodnicy drużyny gracza w sparingu: trafiają do protokołu (oceny), z którego korzysta rejestr meczów zawodnika
 *  (kariera zawodnika: sparing w dzienniku meczów, bez wliczania do statystyk ligowych). */
export function zapiszRelacjeSparingu(s: StanGry, rywalId: string, uSiebie: boolean, moje: number, ich: number, strzelcy: string[], nazwa = "Sparing", graja: string[] = []) {
  if (!s.kluby[rywalId]) return;
  const dom = uSiebie ? s.mojKlub : rywalId, gosc = uSiebie ? rywalId : s.mojKlub;
  const zdarzenia = strzelcy.slice(0, moje).map((id, i) => ({ min: Math.min(90, 8 + i * Math.floor(80 / Math.max(1, moje)) + Math.floor(Math.random() * 8)), klubId: s.mojKlub, typ: "gol" as const, zawodnikId: id, opis: "" }));
  const w: Wynik = { dom, gosc, gd: uSiebie ? moje : ich, gg: uSiebie ? ich : moje, zdarzenia };
  // 2.1.22: nota jak w meczu symulowanym (mecz.ts → ocenDruzyne; wagi: rozbicieNoty.ts WAGI_SYM, parytet 92) — umiejętności,
  // gole wg pozycji, czyste konto / stracone, wynik, forma i rozrzut dnia zależny od stałości formy. Dotąd 6,2 + forma + gole
  // + wynik: na starcie sezonu (forma 0) cała drużyna miała tę samą notę.
  if (graja.length) w.oceny = graja.filter((id) => s.zawodnicy[id]).map((id) => {
    const z = s.zawodnicy[id], g = strzelcy.filter((x) => x === id).length, W = WAGI_SYM;
    let o = W.baza + (z.umiej - 50) / 100 * W.ovr + g * (z.poz === "OBR" || z.poz === "BR" ? W.golObr : z.poz === "POM" ? W.golPom : W.golNap);
    if (z.poz === "BR" || z.poz === "OBR") o += ich === 0 ? (z.poz === "BR" ? W.czysteBr : W.czysteObr) : -Math.min(W.limitStraconych, ich * (z.poz === "BR" ? W.straconyBr : W.straconyObr));
    o += moje > ich ? W.wygrana : moje < ich ? W.porazka : 0;
    o += (z.forma ?? 0) * W.forma;
    o += los(-0.4, 0.4) * (1.3 - detale(z)[IDX.stal] / 170);
    return { id, ocena: Math.max(1, Math.min(10, Math.round(o * 10) / 10)) };
  });
  s.relacjaPuchar = { w, nazwa: `🤝 ${nazwa}`, licznik: s.licznikDni ?? 0, sezon: s.sezon };
}
