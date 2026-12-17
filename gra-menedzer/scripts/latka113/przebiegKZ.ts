// Łatka 1.13 — przebieg kariery zawodnika z ustalonym ziarnem (kreator → stworzKariereZawodnika → dni przez dalejDzienZawodnika)
// i hasz CAŁEGO stanu gry po każdym dniu. Używany przez scripts/latka113/tester.ts (sekcja E): ten sam przebieg w świeżym procesie
// i w procesie, w którym wcześniej grała inna kariera (jak §16 testera parytetu: mecz na żywo, sparingi, kadry) — wynik nie może
// zależeć od tego, co wcześniej działo się w procesie (gracz zaczyna nową grę po poprzedniej w tej samej sesji aplikacji).
// Start jak w aplikacji: wczytajDaneGry() przed nową grą (silnik i kadry UEFA, flagi, przynależność).
//   npx tsx scripts/latka113/przebiegKZ.ts [--ziarno 4242] [--dni 40]   → wypisuje „HASZ {...}”
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { createHash } from "node:crypto";
import type { StanGry } from "../../src/engine/types";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, dalejDzienZawodnika } from "../../src/engine/karieraZawodnika";
import { wczytajDaneGry } from "../../src/ui/zapis";

const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const h = (x: unknown) => createHash("sha1").update(JSON.stringify(x) ?? "").digest("hex").slice(0, 12);

/** Przebieg: hasz całego stanu na starcie i po każdym dniu; `pola` — pola stanu różne od wzorca (do opisu błędu). */
export async function przebiegKZ(ziarno: number, dni: number): Promise<{ hasz: string; dni: string[]; pola: Record<string, string>[] }> {
  await wczytajDaneGry();
  ustawZiarno(ziarno);
  const s0 = cisza(() => swiatDlaKreatora("krakow-i"));
  const s: StanGry = cisza(() => stworzKariereZawodnika(s0, { imie: "Jan", nazwisko: "Parytetowy", dataUr: `01.03.${s0.sezon - 18}`, pozS: "SP", noga: "prawa", wzrost: 180, start: "amator", klubId: klubyStartowe(s0, "amator")[0].klubId }));
  ustawZiarno(ziarno + 1);
  const zrzut = () => Object.fromEntries(Object.keys(s).sort().map((k) => [k, h((s as unknown as Record<string, unknown>)[k])]));
  const pola = [zrzut()];
  for (let d = 0; d < dni; d++) { cisza(() => dalejDzienZawodnika(s)); pola.push(zrzut()); }
  const dz = pola.map((p) => h(p));
  return { hasz: h(dz), dni: dz, pola };
}

if (require.main === module) {
  const argv = process.argv.slice(2);
  const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
  void przebiegKZ(+arg("ziarno", "4242"), +arg("dni", "40")).then((w) => { process.stdout.write(`HASZ ${JSON.stringify(w)}\n`, () => process.exit(0)); }); // 2.1.3: exit dopiero po opróżnieniu potoku (duży stan > 64 KB był ucinany)
}
