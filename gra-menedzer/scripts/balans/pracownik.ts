// Proces roboczy balansera: dostaje scenariusze kariery przez IPC, odsyła wyniki. Losowość z ziarna kariery
// (scripts/testy-gry/srodowisko.ts: Math.random i Date.now deterministyczne), więc każdą karierę da się odtworzyć.
import { ustawZiarno } from "../testy-gry/srodowisko";
import { symulujKariere, type ScenariuszKariery } from "./kariera";
import { KALIBRACJA } from "../../src/engine/kalibracja";

/** Wariant „po”: nadpisanie stałych kalibracji W PAMIĘCI procesu (plik kalibracja.ts zostaje nietknięty). */
function nadpisz(cel: Record<string, unknown>, zmiany: Record<string, unknown>) {
  for (const [k, v] of Object.entries(zmiany)) {
    if (v && typeof v === "object" && !Array.isArray(v) && cel[k] && typeof cel[k] === "object") nadpisz(cel[k] as Record<string, unknown>, v as Record<string, unknown>);
    else cel[k] = v;
  }
}
if (process.env.BALANS_KALIBRACJA) nadpisz(KALIBRACJA as unknown as Record<string, unknown>, JSON.parse(process.env.BALANS_KALIBRACJA));

console.log = () => {}; console.warn = () => {}; console.info = () => {};
process.on("message", (m: { sc?: ScenariuszKariery; koniec?: boolean }) => {
  if (m.koniec || !m.sc) { process.exit(0); }
  ustawZiarno(m.sc.ziarno);
  const w = symulujKariere(m.sc);
  process.send!({ wynik: w });
});
process.send!({ gotowy: true });
