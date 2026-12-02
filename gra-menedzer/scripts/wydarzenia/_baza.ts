import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, nowySezon } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { ustawAutoBadania } from "../../src/engine/extranet";
for (const poz of [0, 4, 7]) {
  const s = nowaGra("Bot"); rozpocznijKariere(s, s.ligi[poz].kluby[3]);
  const t0 = Date.now(); let dni = 0; let wiad = 0; let ost = s.wiadomosci[0];
  while (!s.koniecSezonu && !s.zwolniony && dni++ < 700) { ustawAutoBadania(s, true); dalejDzien(s); const i = ost ? s.wiadomosci.indexOf(ost) : s.wiadomosci.length; wiad += i < 0 ? 10 : i; ost = s.wiadomosci[0]; }
  console.log(poz + 1, s.ligi[poz].nazwa, "dni", dni, "wiad", wiad, "ms", Date.now() - t0, "kolejek", s.ligi[poz].terminarz.length);
  console.log(s.wiadomosci.slice(0, 15).map(w => " - " + w.tekst.slice(0, 140)).join("\n"));
}
