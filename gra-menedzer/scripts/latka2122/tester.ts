// Łatka 21.22: dwa błędy z raportu łowcy błędów.
//  B1 — odejście decyzją Izby PZPN / amatora z powodu zaległości (wydzialGier.ts, odejdz): zawodnik nie może „zniknąć”
//       (klubId=null poza kadrą i poza wolnymi); wypożyczony wraca do klubu macierzystego, reszta to rozwiązanie umowy.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import type { StanGry, Zawodnik } from "../../src/engine/types";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { tydzienWydzialu, wydzial } from "../../src/engine/wydzialGier";
import { wpisyTransferow } from "../../src/engine/rejestrTransferow";
import { SCIEZKI } from "../../src/data/sciezki";

const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };

function gra(): StanGry {
  ustawZiarno(2122);
  const s = nowaGra("Trener Testowy", SCIEZKI.find((x) => x.id === "tarnow-i")!);
  rozpocznijKariere(s, s.ligi[0].kluby[0]);
  return s;
}
/** Wypożycza zawodnika z klubu `zKlubu` do `doKlubu` (stan jak po wypozyczDoKlubu/wypozycz AI: macierzysty, termin, pensja). */
function wypozycz(s: StanGry, z: Zawodnik, doKlubu: string) {
  const m = s.kluby[z.klubId!];
  m.zawodnicy = m.zawodnicy.filter((x) => x !== z.id);
  z.macierzysty = m.id; z.wypozyczenieDo = s.sezon; z.klubId = doKlubu;
  s.kluby[doKlubu].zawodnicy.push(z.id);
}
const wKadrze = (s: StanGry, id: string) => Object.values(s.kluby).filter((k) => k.zawodnicy.includes(id)).map((k) => k.id);
/** Wywołanie z wymuszonym losowaniem (Math.random → stała): ścieżka Izby/amatora zachodzi deterministycznie. */
function zLosem<T>(v: number, f: () => T): T { const r = Math.random; Math.random = () => v; try { return f(); } finally { Math.random = r; } }

// ——— B1: decyzja Izby (spór przegrany przez klub) ———
console.log("B1. Wydział Gier — odejście decyzją Izby i amatora (zaległości)");
{
  const s = gra(); const mk = s.kluby[s.mojKlub];
  const lech = s.kluby[s.ligi[0].kluby.find((id) => id !== s.mojKlub)!];
  const wyp = s.zawodnicy[lech.zawodnicy[0]]; wypozycz(s, wyp, mk.id); // np. Kozubal wypożyczony z Lecha
  const zw = s.zawodnicy[mk.zawodnicy.find((id) => id !== wyp.id && !s.zawodnicy[id].macierzysty)!];
  const W = wydzial(s); W.zaleglosci = 1; mk.kasa = -50_000_000; // zaległości trwają (brak spłaty)
  s.kontrakty ??= {} as NonNullable<StanGry["kontrakty"]>; (s.kontrakty as { spory?: unknown[] }).spory ??= [];
  for (const z of [wyp, zw]) s.kontrakty!.spory!.push({ id: `sp-${z.id}`, zid: z.id, klubId: mk.id, powod: "zaleglosci", kwota: 1000, zasadny: true, oplata: 0, zlozony: 0, decyzja: 0, st: "uwzgledniony" });
  const przed = wpisyTransferow(s).length;
  zLosem(0.1, () => tydzienWydzialu(s));
  ok(!mk.zawodnicy.includes(wyp.id) && !mk.zawodnicy.includes(zw.id), "obaj zawodnicy opuścili kadrę klubu gracza");
  ok(wyp.klubId === lech.id && lech.zawodnicy.includes(wyp.id) && wKadrze(s, wyp.id).length === 1, `wypożyczony wraca do klubu macierzystego (${lech.nazwa}) — w jednej kadrze`);
  ok(wyp.macierzysty == null && wyp.wypozyczenieDo == null && !s.wolni.includes(wyp.id), "wypożyczenie zamknięte (bez klubu macierzystego), nie trafia do wolnych");
  ok(zw.klubId == null && s.wolni.includes(zw.id) && zw.kontraktDo === s.sezon && wKadrze(s, zw.id).length === 0, "zwykły zawodnik: rozwiązanie umowy — wolny zawodnik, kontrakt do bieżącego sezonu");
  const nowe = wpisyTransferow(s).slice(przed);
  ok(nowe.some((w) => w.z === wyp.id && w.t === "powrot" && w.do === lech.nazwa), "rejestr transferów: powrót wypożyczonego");
  ok(nowe.some((w) => w.z === zw.id && w.t === "rozwiazanie" && w.od === mk.nazwa), "rejestr transferów: rozwiązanie umowy");
  ok(!s.taktyka.sklad.includes(wyp.id) && !s.taktyka.sklad.includes(zw.id), "żaden z nich nie zostaje w składzie");
}
// ——— B1: amator odchodzi po > 2 miesiącach zaległości ———
{
  const s = gra(); const mk = s.kluby[s.mojKlub];
  for (const id of mk.zawodnicy) s.zawodnicy[id].kontraktTyp = "zawodowy" as Zawodnik["kontraktTyp"];
  const am = s.zawodnicy[mk.zawodnicy[mk.zawodnicy.length - 1]]; am.kontraktTyp = "amator" as Zawodnik["kontraktTyp"];
  const W = wydzial(s); W.zaleglosci = 8; mk.kasa = -50_000_000;
  zLosem(0.1, () => tydzienWydzialu(s));
  ok(!mk.zawodnicy.includes(am.id) && am.klubId == null && s.wolni.includes(am.id) && wKadrze(s, am.id).length === 0, "amator odchodzi z klubu jako wolny zawodnik (nie znika ze świata)");
  ok(wpisyTransferow(s).some((w) => w.z === am.id && w.t === "rozwiazanie"), "rejestr transferów: odejście amatora");
}

if (bledy.length) { console.log(`\n✗ ${bledy.length} błędów`); process.exit(1); }
console.log("\nOK — łatka 21.22: odejście decyzją Izby nie gubi zawodników");
