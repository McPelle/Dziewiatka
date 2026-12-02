import { nowaGra, tabelaLigi } from "../src/engine/swiat";
import { rozpocznijKariere, zagrajKolejke, nowySezon, mojaLiga } from "../src/engine/sezon";
for (const tryb of ["odmowa", "zastepczy"]) {
  const s = nowaGra("Test");
  const kid = s.ligi[2].kluby[5]; rozpocznijKariere(s, kid);
  const k = s.kluby[kid]; k.pojemnosc = 600;
  for (const id of k.zawodnicy) { const z = s.zawodnicy[id]; z.umiej = 95; z.potencjal = 99; if (z.atrybuty) for (const a in z.atrybuty) (z.atrybuty as any)[a] = 95; }
  if (tryb === "odmowa") for (const x of Object.values(s.kluby)) if (x.id !== kid && x.pojemnosc >= 2000) x.pojemnosc = 1500; // brak stadionu zastępczego
  while (!s.koniecSezonu && !s.zwolniony) zagrajKolejke(s);
  const t = tabelaLigi(s, mojaLiga(s)); console.log(tryb, "miejsce", t.findIndex(w => w.klubId === kid) + 1, JSON.stringify(s.licencjaAwans));
  nowySezon(s);
  console.log(" poziom po sezonie", s.kluby[kid].poziom, "zastępczy", JSON.stringify(s.kluby[kid].stadionZastepczy));
  console.log(s.wiadomosci.filter(w => /licencj|Licencj|zastępcz|stadionie .* na podstawie/i.test(w.tekst)).map(w => "  " + w.tekst.slice(0, 200)).slice(0, 6).join("\n"));
}
