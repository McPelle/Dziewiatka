// Proces roboczy balansera: dostaje scenariusze kariery przez IPC, odsyła wyniki. Losowość z ziarna kariery
// (scripts/testy-gry/srodowisko.ts: Math.random i Date.now deterministyczne), więc każdą karierę da się odtworzyć.
import { ustawZiarno } from "../testy-gry/srodowisko";
import { symulujKariere, type ScenariuszKariery } from "./kariera";

console.log = () => {}; console.warn = () => {}; console.info = () => {};
process.on("message", (m: { sc?: ScenariuszKariery; koniec?: boolean }) => {
  if (m.koniec || !m.sc) { process.exit(0); }
  ustawZiarno(m.sc.ziarno);
  const w = symulujKariere(m.sc);
  process.send!({ wynik: w });
});
process.send!({ gotowy: true });
