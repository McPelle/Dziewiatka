import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, nowySezon, przyjmijPropozycjeTrenera } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { ustawAutoBadania } from "../../src/engine/extranet";
const log = console.log; console.log = () => {};
ustawZiarno(Number(process.argv[3] ?? 5));
const sc = SCIEZKI.find(x => x.id === (process.argv[2] ?? "krakow-i"))!;
const s = nowaGra("Bot", sc);
const lv = s.ligi.findIndex(l => /klasa b/i.test(l.nazwa)) + 1;
rozpocznijKariere(s, s.ligi[lv-1].kluby[3]);
const k = () => s.kluby[s.mojKlub];
log("start", k().nazwa, k().kasa);
for (let sz = 0; sz < Number(process.argv[4] ?? 2); sz++) {
  let d = 0;
  while (!s.koniecSezonu && d++ < 900) {
    if (s.propozycjaTrenera?.status === "otwarta") przyjmijPropozycjeTrenera(s);
    const przed = k().kasa; const nw = s.wiadomosci.length; const w0 = s.wiadomosci[0];
    ustawAutoBadania(s, true); dalejDzien(s);
    const dk = k().kasa - przed;
    if (Math.abs(dk) >= 1500) { const nowe = s.wiadomosci.slice(0, Math.max(0, s.wiadomosci.indexOf(w0))).map(w => w.tekst).filter(t => /zł/.test(t)).slice(0, 3); log(`  d${s.licznikDni} kol ${s.kolejka} Δ ${Math.round(dk)} → ${Math.round(k().kasa)} | ${nowe.join(" || ").slice(0, 300)}`); }
  }
  const przed = k().kasa; const w0 = s.wiadomosci[0];
  nowySezon(s);
  log(`KONIEC ${s.historia.at(-1)?.liga} ${s.historia.at(-1)?.miejsce} ${s.historia.at(-1)?.wynik} kasa ${Math.round(przed)} → po nowySezon ${Math.round(k().kasa)}`);
  log("   " + s.wiadomosci.slice(0, Math.max(0, s.wiadomosci.indexOf(w0))).map(w => w.tekst).filter(t => /zł/.test(t)).slice(0, 12).join("\n   "));
}
