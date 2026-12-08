import "../herby-brakujace/png";
import "../../src/data/sciezki";
import { herbDlaNazwy } from "../../src/ui/herbZNazwy";
import { nowaGra } from "../../src/engine/swiat";
console.warn = () => {}; const cl = console.log; console.log = () => {};
const s = nowaGra("t"); console.log = cl;
for (const n of ["Pogoń Szczecin (tymczasowo)", "Pogoń Szczecin", "AFC Ajax (asystent)", "Śląsk Wrocław U-15 (asystent)", "[[NK Veres Rivne", "NK Veres Rivne", "[[FS Jelgava", "Juventus Turyn", "Inter Mediolan", "RB Salzburg", "Lazio Rzym", "Sparta Rotterdam", "Rapid Wiedeń", "Celtic Glasgow", "Benfica Lizbona"]) {
  const h = herbDlaNazwy(s, n, undefined, undefined); console.error(n, "→", h.typ, h.typ === "plik" ? h.klucz : h.typ === "klub" ? h.klub.nazwa : JSON.stringify(h).slice(0, 80));
}
console.error(Object.values(s.kluby).filter((k) => /Pogoń Szczecin|Śląsk Wrocław/.test(k.nazwa)).map((k) => k.nazwa));
