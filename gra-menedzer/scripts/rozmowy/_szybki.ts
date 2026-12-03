import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, zagrajKolejke } from "../../src/engine/sezon";
import { rozmowcaZawodnik, rozpocznijRozmowe, odpowiedzWRozmowie, tematyDostepne, kartaRozmowcy, rozmowcaPrezes, rozmowcaKierownik, rozmowcaLekarz } from "../../src/engine/generatorRozmow";
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const s = cisza(() => { const s = nowaGra("Jan Kowalski"); rozpocznijKariere(s, s.ligi[6].kluby[3]); for (let i = 0; i < 4; i++) zagrajKolejke(s); s.konferencja = undefined; return s; });
const k = s.kluby[s.mojKlub];
for (const id of k.zawodnicy.slice(2, 9)) {
  const z = s.zawodnicy[id]; const r = rozmowcaZawodnik(s, z);
  console.log("\n##", z.imie, z.nazwisko, JSON.stringify(kartaRozmowcy(s, r)));
  const t = tematyDostepne(s, r);
  console.log(t.map((x) => `${x.ikona} ${x.etykieta} [${x.grupa}]`).join(" | "));
  const osL = t.filter((x) => x.grupa !== "sport"); const os = osL[(Number(id.replace(/\D/g, "")) || 0) % Math.max(1, osL.length)];
  if (!os) continue;
  const ses = rozpocznijRozmowe(s, r, { temat: os.id });
  for (const q of ses.wezel.kwestie) console.log("  ", q.kto, q.emocja, q.tekst);
  let g = 0;
  while (!ses.zakonczona && g++ < 6) { const op = ses.wezel.opcje[g % ses.wezel.opcje.length]; console.log("   >> [" + op.ton + "] " + op.tekst); for (const q of odpowiedzWRozmowie(s, ses, op.id)) console.log("  ", q.kto, q.emocja, q.tekst); }
}
for (const f of [rozmowcaPrezes, rozmowcaKierownik, rozmowcaLekarz]) { const r = f(s); console.log("\n##", r.rola, r.imie, r.nazwisko, tematyDostepne(s, r).map((x) => x.etykieta).join(" | ")); }
