// Łatka 1.6.6 — projektant 3 strojów bramkarskich w kreatorze własnego klubu: zapis w klubie, wczytanie zapisu, użycie w meczu.
//   npx tsx scripts/latka166/test_bramkarze.ts
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { STROJE_BRAMKARZY } from "../../src/data/strojeBramkarzy";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { ligaOtwarta, stworzWlasnyKlub } from "../../src/engine/wlasnyKlub";
import { zapisZTekstu } from "../../src/ui/zapis";
import { dobierzStroje, kity } from "../../src/ui/strojeDane";
import type { StrojBramkarskiWlasny } from "../../src/engine/types";

let bledy = 0;
const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };
ustawZiarno(166);
const BR: StrojBramkarskiWlasny[] = [{ baza: "#ff4081", dodatek: "#111111", wzor: "jednolity" }, { baza: "#c6ff00", dodatek: "#5e35b1", wzor: "rekaw" }, { baza: "#26c6da", dodatek: "#111111", wzor: "pasy" }];
for (const [sciezka, poziom] of [[SCIEZKI[0], 1], [SCIEZKI[0], 3], [SCIEZKI[SCIEZKI.length - 1], 9]] as const) {
  const s = nowaGra("Test", sciezka);
  const liga = s.ligi[Math.min(poziom, s.ligi.length) - 1];
  const id = stworzWlasnyKlub(s, { nazwa: `KS Bramkarze ${poziom}`, skrot: "BRM", miasto: "Zalesie", rokZalozenia: 2026, barwy: ["#1a7f3c", "#ffffff"], stadion: "", pojemnosc: 500,
    wlasciciel: "stowarzyszenie", budzet: "sredni", zastepujeId: liga.kluby[0], dolacz: ligaOtwarta(liga.nazwa), strojeBramkarskie: BR });
  rozpocznijKariere(s, id);
  const k = s.kluby[id];
  ok(k.strojeBramkarskie?.length === 3, `${liga.nazwa}: 3 komplety bramkarskie zapisane w klubie`);
  const zgodne = (br: { baza: string; dodatek: string; wzor: string }[]) => BR.every((x, i) => br[i]?.baza === x.baza && br[i]?.dodatek === x.dodatek && br[i]?.wzor === x.wzor);
  ok(zgodne(kity(k).bramkarz), `${liga.nazwa}: kity() → bramkarskie z projektu (${kity(k).bramkarz.map((x) => x.baza).join(", ")})`);
  // wczytanie zapisu po restarcie aplikacji (pusta rejestracja)
  const tekst = JSON.stringify(s); delete STROJE_BRAMKARZY[k.nazwa];
  const s2 = zapisZTekstu(tekst); const k2 = s2.kluby[id];
  ok(zgodne(kity(k2).bramkarz), `${liga.nazwa}: po wczytaniu zapisu bramkarskie nadal z projektu`);
  // mecz: dobór kompletów (u siebie i na wyjeździe) — bramkarz gracza w jednym z zaprojektowanych kompletów
  const rywal = s2.kluby[liga.kluby.find((x) => x !== id)!];
  for (const strona of ["dom", "gosc"] as const) {
    const sm = strona === "dom" ? dobierzStroje(k2, rywal, "dom") : dobierzStroje(rywal, k2, "gosc");
    const br = strona === "dom" ? sm.dom.br : sm.gosc.br;
    ok(BR.some((x) => x.baza === br.baza), `${liga.nazwa}: mecz ${strona === "dom" ? "u siebie" : "na wyjeździe"} z ${rywal.nazwa} — bramkarz gracza w ${br.baza}`);
  }
}
// bez projektu: komplety generowane jak dotąd
{
  const s = nowaGra("Test", SCIEZKI[0]); const liga = s.ligi[2];
  const id = stworzWlasnyKlub(s, { nazwa: "KS Automat", skrot: "AUT", miasto: "Zalesie", rokZalozenia: 2026, barwy: ["#1a7f3c", "#ffffff"], stadion: "", pojemnosc: 500, wlasciciel: "stowarzyszenie", budzet: "sredni", zastepujeId: liga.kluby[0] });
  ok(!s.kluby[id].strojeBramkarskie && kity(s.kluby[id]).bramkarz.length === 3, "bez projektu: 3 generowane komplety bramkarskie");
}
console.log(bledy ? `BŁĘDY: ${bledy}` : "OK — wszystkie testy przeszły");
process.exit(bledy ? 1 : 0);
