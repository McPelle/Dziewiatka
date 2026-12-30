// 2.2.0 UBIÓR: lotny bramkarz futsalu w scenie (mostFP) — zmiana osób na boisku bez zmiany przebiegu minut i wyniku.
// FIFA Futsal Laws of the Game 2025-26, Law 3 (zawodnik zastępujący bramkarza) i Law 4 (koszulka bramkarska z własnym numerem).
import { ustawDyscypline } from "../../src/ui/mecz3d/rdzen/stale";
import { MeczFP3D, odgrywaczFP, type ZrodloFP } from "../../src/ui/mecz3d/mostFP";
import { zrodloProbneFP } from "../mecz3d/zrodloProbneFP";

export function testLotny(ok: (w: boolean, opis: string) => void) {
  const baza = zrodloProbneFP("futsal"), lawka: [string[], string[]] = [["rA1", "rA2", "rA3"], ["rB1", "rB2", "rB3"]];
  const zrodlo = (lotny: (min: number) => [boolean, boolean], dysc: ZrodloFP["dyscyplina"] = "futsal"): ZrodloFP => ({ ...baza, dyscyplina: dysc, lawka, lotnyBramkarz: (sd) => lawka[sd][2], minuta: (min) => ({ ...baza.minuta(min), lotny: lotny(min) }) });
  const flaga = (min: number): [boolean, boolean] => [min >= 34 && min < 37, min === 38];
  const zwykly = new MeczFP3D(zrodlo(() => [false, false])), M = new MeczFP3D(zrodlo(flaga)), pl = new MeczFP3D(zrodlo(flaga, "plaza"));
  for (let min = 0; min < baza.dlugosc; min++) {
    const a = zwykly.nastepna(), b = M.nastepna(), f = flaga(min); pl.nastepna();
    const ten = (id: string | undefined) => (id === M.lotni[0] ? baza.sklady[0][0] : id === M.lotni[1] ? baza.sklady[1][0] : id);
    ok(JSON.stringify(a.delta) === JSON.stringify(b.delta) && JSON.stringify(a.kartki) === JSON.stringify(b.kartki) && a.klucz === b.klucz, `lotny ${min}': te same strzały, faule, gole i kartki`);
    ok(JSON.stringify(a.sek) === JSON.stringify(b.sek.map((p) => (p.nosnik ? { ...p, nosnik: ten(p.nosnik) } : p))), `lotny ${min}': ta sama sekwencja (bramkarz ↔ lotny)`);
    ok(a.naBoisku!.size === b.naBoisku!.size, `lotny ${min}': ta sama liczba zawodników`);
    for (const sd of [0, 1] as const) { const br = baza.sklady[sd][0], l = lawka[sd][2];
      ok(b.naBoisku!.has(l) === f[sd] && b.naBoisku!.has(br) === !f[sd], `lotny ${min}' drużyna ${sd}: w bramce dokładnie jeden — ${f[sd] ? "zawodnik z pola" : "bramkarz"}`); }
  }
  ok(M.gole.join() === zwykly.gole.join(), "lotny: wynik meczu bez zmian");
  ok(!pl.lotni[0] && !pl.lotni[1] && pl.naBoisku.has(baza.sklady[0][0]), "plaża: bez lotnego bramkarza");
  // odgrywacz: wchodzi w miejsce bramkarza i wraca bramkarz
  ustawDyscypline({ boisko: { dl: 40, sz: 20 }, bramka: { szer: 3, wys: 2, slupek: 0.08, glebokosc: 1 }, pilka: { obwod: 0.63, masa: 0.42 } });
  try { const z = zrodlo((min) => [min === 1, false]), m = new MeczFP3D(z), o = odgrywaczFP(z); const stan: string[] = [];
    for (let i = 0; i < 3; i++) { o.minuta(m.nastepna()); let n = 0; while (!o.gotowa && n++ < 60 * 240) o.krok(1 / 60); stan.push([...o.ciala.values()].filter((c) => c.sd === 0 && c.bramkarz && !o.sedziowie.has(c.id)).map((c) => c.id).join()); }
    ok(stan.join("|") === [baza.sklady[0][0], lawka[0][2], baza.sklady[0][0]].join("|"), `lotny w odgrywaczu: ${stan.join(" → ")}`);
  } finally { ustawDyscypline(null); }
}
