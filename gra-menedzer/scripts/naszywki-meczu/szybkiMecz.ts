// Szybki mecz „towarzyski”: koszulki bez znaku ligi, LOTTO i śliniaka (PK101: partner ligi tylko w meczach ligi); opaska, zasady i przebieg meczu takie same. Ekstraklasa, 1. liga, hala i plaża.
import { readFileSync } from "node:fs";
import { naszywkiFP } from "../../src/engine/futsalPlaza/umowy";
import { rozpocznijMeczNaZywo } from "../../src/engine/meczNaZywo";
import { nowaGra } from "../../src/engine/swiat";
import { strojMeczu } from "../../src/ui/naszywkiObraz";

export function sprawdzSzybkiMecz(ok: (w: boolean, opis: string) => void): string {
  const s = nowaGra("Szybki mecz"), ile = (n: { naszywki: { naszywki: { id: string }[] } }) => n.naszywki.naszywki.map((x) => x.id).join(",");
  for (const [nr, mus] of [[0, /LOTTO/], [1, /^l1/]] as const) { const [a, b] = s.ligi[nr].kluby, liga = rozpocznijMeczNaZywo(s, a, b, { ziarno: 7 }), tow = rozpocznijMeczNaZywo(s, a, b, { ziarno: 7, towarzyski: true });
    for (const id of [a, b]) { const l = strojMeczu(s, liga as never, id), t = strojMeczu(s, tow as never, id), nz = `${s.kluby[id].nazwa} (${s.ligi[nr].nazwa})`;
      ok(mus.test(ile(l)), `${nz}: mecz ligowy bez naszywek ligi (${ile(l)})`); ok(!ile(t) && !t.projekt.sliniak && !t.projekt.prawy.length, `${nz}: szybki mecz towarzyski z naszywką ${ile(t)}`);
      ok(JSON.stringify(l.opaski(true)?.kapitan?.kolor) === JSON.stringify(t.opaski(true)?.kapitan?.kolor) && l.naszywki.rozgrywki.rodzaj === t.naszywki.rozgrywki.rodzaj && JSON.stringify(l.nadruki) === JSON.stringify(t.nadruki), `${nz}: towarzyski zmienił opaskę, rozgrywki albo nadruki`); }
    const { towarzyski: _t, ...bez } = tow; ok(JSON.stringify(bez) === JSON.stringify(liga), `${s.ligi[nr].nazwa}: towarzyski zmienił zasady albo przebieg meczu`); }
  for (const dysc of ["futsal", "plaza"] as const) { const L = (nazwa: string) => ({ dysc, key: "proba", nazwa, poziom: 1, druzyny: [{ nazwa: "A" }, { nazwa: "B" }] }) as never;
    ok(naszywkiFP(s, L("Mecz towarzyski"), "A").naszywki.length === 0, `${dysc}: naszywka w meczu towarzyskim`); const n = naszywkiFP(s, L("Liga"), "A").naszywki; ok(n.length > 0 && !n.some((x) => /LOTTO|ekstraklasa/.test(x.id)), `${dysc}: naszywki ligi ${n.map((x) => x.id).join()}`); }
  ok(/towarzyski: !puchar/.test(readFileSync(new URL("../../src/ui/SzybkiMecz.tsx", import.meta.url), "utf8")), "ekran szybkiego meczu nie oznacza meczu jako towarzyski");
  return "SZYBKI MECZ: Ekstraklasa, 1. liga, hala i plaża";
}
