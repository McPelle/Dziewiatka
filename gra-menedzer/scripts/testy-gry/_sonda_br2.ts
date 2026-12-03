import { ustawZiarno } from "./srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { sciezkaDlaKlubu } from "../../src/engine/regiony";
import { dostepny } from "../../src/engine/mecz";
const nazwa = process.argv[2] ?? "Bałtyk II Gdynia";
for (const sc of SCIEZKI) {
  ustawZiarno(1);
  let s = nowaGra("T", sc);
  let k = Object.values(s.kluby).find((x) => x.nazwa === nazwa);
  if (!k) continue;
  const sc2 = sciezkaDlaKlubu(k, k.poziom - 1);
  if (sc2 && sc2.id !== sc.id) { s = nowaGra("T", sc2); k = Object.values(s.kluby).find((x) => x.nazwa === nazwa)!; }
  console.log("sciezka", sc2?.id ?? sc.id, "poziom", k.poziom);
  const br0 = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z.poz === "BR").map((z) => `${z.nazwisko}#${z.numer} w${z.wiek} k${z.kontuzja}`);
  console.log("BR przed:", br0);
  rozpocznijKariere(s, k.id);
  const br = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z.poz === "BR").map((z) => `${z.nazwisko}#${z.numer} w${z.wiek} k${z.kontuzja} dost${dostepny(s, z)} nd=${s.niedostepni[z.id] ?? ""}`);
  console.log("BR po:", br, "kadra", k.zawodnicy.length);
  console.log("XI:", s.taktyka.sklad.map((id) => `${s.zawodnicy[id].nazwisko}:${s.zawodnicy[id].poz}`).join(", "), s.taktyka.formacja);
  break;
}
