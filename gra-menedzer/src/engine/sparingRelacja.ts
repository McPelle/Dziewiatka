// Relacja ze sparingu (w trakcie sezonu i w okresie przygotowawczym): wynik z meczu na żywo albo szybkiej symulacji,
// strzelcy, zapis relacji do zakładki Mecze. Sparing nie wpływa na tabele, kartki ani statystyki ligowe (przepisy PZPN).
import type { StanGry, Wynik } from "./types";

/** Wynik sparingu z meczu oglądanego na żywo (jeśli pasuje para) — [moje, ich]; inaczej null. */
export function wynikLiveSparingu(s: StanGry, rywalId: string): [number, number] | null {
  const m = s.meczLiveSparing; if (!m?.koniec) return null;
  const ja = s.mojKlub; const para = [m.dom.klubId, m.gosc.klubId];
  if (!para.includes(ja) || !para.includes(rywalId)) return null;
  s.meczLiveSparing = undefined;
  return m.dom.klubId === ja ? [m.gd, m.gg] : [m.gg, m.gd];
}

/** Zapisuje relację sparingu (tylko gdy rywal to prawdziwy klub w grze). */
export function zapiszRelacjeSparingu(s: StanGry, rywalId: string, uSiebie: boolean, moje: number, ich: number, strzelcy: string[], nazwa = "Sparing") {
  if (!s.kluby[rywalId]) return;
  const dom = uSiebie ? s.mojKlub : rywalId, gosc = uSiebie ? rywalId : s.mojKlub;
  const zdarzenia = strzelcy.slice(0, moje).map((id, i) => ({ min: Math.min(90, 8 + i * Math.floor(80 / Math.max(1, moje)) + Math.floor(Math.random() * 8)), klubId: s.mojKlub, typ: "gol" as const, zawodnikId: id, opis: "" }));
  const w: Wynik = { dom, gosc, gd: uSiebie ? moje : ich, gg: uSiebie ? ich : moje, zdarzenia };
  s.relacjaPuchar = { w, nazwa: `🤝 ${nazwa}`, licznik: s.licznikDni ?? 0, sezon: s.sezon };
}
