import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
async function main() {
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  ustawZiarno(2026);
  const s: any = nowaGra("Tester Przewijania");
  const klub = Object.values(s.kluby).find((k: any) => k.poziom === 4) as any;
  rozpocznijKariere(s, klub.id);
  let last = ""; let rep = 0;
  for (let d = 0; d < 520 && !s.koniecSezonu; d++) {
    dalejDzien(s);
    const sig = `${s.kolejka}/${s.dzien}/${s.okres ? JSON.stringify([s.okres.rodzaj, s.okres.dzien, s.okres.dni]) : ""}`;
    if (sig === last) { rep++; if (rep === 3) { console.log("STOI", s.kluby[s.mojKlub]?.nazwa, s.zwolniony, d, sig, s.okres, JSON.stringify({tp: s.tydzienPrzerwy, sklad: s.taktyka?.sklad?.length})); console.log(s.wiadomosci.slice(0,15).map((w: any) => w.tekst).join("\n")); break; } } else rep = 0;
    last = sig;
    if (d % 20 === 0) console.log(d, sig, s.zwolniony ? "ZWOLNIONY" : "");
  }
  require("fs").writeFileSync("/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad/sezon-bez-bota/stoi.json", JSON.stringify(s));
}
main();
