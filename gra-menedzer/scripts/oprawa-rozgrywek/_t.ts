import { tozsamoscLigi, tozsamoscPucharuPolski, tozsamoscUefa, tozsamoscPucharuZpn, tozsamoscPucharuOkregowego } from "../../src/engine/realizmMeczu/oprawaRozgrywek";
import { ZPN } from "../../src/engine/zpn";
for (const [n,p] of [["PKO BP Ekstraklasa",1],["Betclic 3. Liga, gr. II",4],["IV liga śląska",5],["Klasa A — śląska (Tychy)",8],["Klasa B (Bochnia)",9],["IV liga mazowiecka",5],["Klasa okręgowa — podlaska",6]] as [string,number][]) { const t = tozsamoscLigi(n,p); console.log(t.klucz, "|", t.nazwa, "|", t.znak, "|", t.plikLogo, t.zrodloBarw, t.paleta.tlo, t.paleta.akcent); }
console.log(tozsamoscPucharuPolski("final").znak, tozsamoscUefa("LM","eliminacje").plikLogo);
for (const z of Object.values(ZPN)) { const a = tozsamoscPucharuZpn(z, "Finał"); const b = tozsamoscPucharuOkregowego(z, z.okregi[0] ?? ""); console.log(z.kod, a.nazwa, a.plikLogo, a.zrodloBarw, "|", b.plikLogo, b.zrodloBarw, b.znak); }
