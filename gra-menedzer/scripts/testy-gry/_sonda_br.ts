import { ustawZiarno } from "./srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { autoSklad, dostepny } from "../../src/engine/mecz";
const filtr = process.argv[2];
for (const sc of SCIEZKI) {
  if (filtr && !sc.id.includes(filtr)) continue;
  ustawZiarno(1);
  const s = nowaGra("T", sc);
  for (const k of Object.values(s.kluby)) {
    const br = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z?.poz === "BR");
    const brD = br.filter((z) => dostepny(s, z));
    const xi = autoSklad(s, k.id, "4-4-2");
    const g = s.zawodnicy[xi[0]];
    if (g?.poz !== "BR" || brD.length < 1) console.log(sc.id, k.poziom, k.nazwa, "BR:", br.map((z) => `${z.nazwisko}(${z.wiek},kon${z.kontuzja},niedost=${s.niedostepni[z.id] ?? ""})`).join(" "), "XI[0]", g?.nazwisko, g?.poz);
  }
}
