// Sesja 7: test prawdziwego składu CLJ z paczki danych (src/data/cljSklad.ts → ligaJuniorow.ts) w obu trybach kariery.
//  A. brak danych → ligi juniorów jak model (bez zmian);  B. dane z klubem gracza → liga gracza = prawdziwa grupa, kluby spoza
//  świata w raporcie, nikt w dwóch ligach tej samej kategorii, druga kategoria bez danych = model;  C. dane bez klubu gracza → model;
//  D. stary zapis: trwająca liga się nie zmienia (wczytanie nie przebudowuje lig juniorów).
//   npx tsx scripts/aktualizacja-swiata/test-clj.ts
import { ustawZiarno } from "../testy-gry/srodowisko";
import type { StanGry } from "../../src/engine/types";
import { startKariery } from "../testy-gry/kariera";
import { inicjujRozgrywkiJun, ustawSkladyCljTestowe, raportClj } from "../../src/engine/ligaJuniorow";
import { przygotujZTekstu } from "../../src/ui/zapis";
let bl = 0; const ok = (w: boolean, o: string) => { console.log(`${w ? "✓" : "✗"} ${o}`); if (!w) bl++; };
const ligiJ = (s: StanGry) => JSON.stringify((s.juniorRozgrywki?.ligi ?? []).map((l) => ({ k: l.kat, p: l.poziom, n: l.nazwa, c: l.kluby })));
async function stany(): Promise<[string, StanGry][]> {
  const log = console.log; console.log = () => {};
  ustawZiarno(1919);
  const m = startKariery({ nr: 0, ziarno: 1919, woj: "", sciezkaId: "krakow-i", poziom: 2, typ: "istniejacy", tryb: "kariera", klubIdx: 7 });
  let z: StanGry | null = null;
  try {
    const kz = await import("../../src/engine/karieraZawodnika") as unknown as { swiatDlaKreatora: (s: string) => StanGry; klubyStartowe: (s: StanGry, t: string) => { klubId: string }[]; stworzKariereZawodnika: (s: StanGry, d: object) => StanGry };
    ustawZiarno(1919); const s0 = kz.swiatDlaKreatora("krakow-i");
    z = kz.stworzKariereZawodnika(s0, { imie: "Jan", nazwisko: "Testowy", dataUr: `01.03.${s0.sezon - 18}`, pozS: "SP", noga: "prawa", wzrost: 180, start: "amator", klubId: kz.klubyStartowe(s0, "amator")[0].klubId });
  } catch { /* */ }
  console.log = log;
  return [["menedżer", m], ...(z ? [["zawodnik", z] as [string, StanGry]] : [])];
}
(async () => {
  const lista = await stany(); ok(lista.length === 2, `obie kariery uruchomione (${lista.map((x) => x[0]).join(", ")})`);
  for (const [tryb, s] of lista) {
    ustawSkladyCljTestowe(null); inicjujRozgrywkiJun(s); const model = ligiJ(s);
    ustawSkladyCljTestowe([]); inicjujRozgrywkiJun(s); ok(ligiJ(s) === model, `${tryb} A: brak danych CLJ → ligi juniorów jak model`);
    // grupa: klub gracza + 15 klubów centralnych świata + 2 nazwy spoza świata
    const moja = s.kluby[s.mojKlub].nazwa;
    const inne = s.ligi.slice(0, 3).flatMap((l) => l.kluby).filter((id) => id !== s.mojKlub).slice(0, 15).map((id) => s.kluby[id].nazwa);
    const grupa = { nazwa: "Grupa A", kluby: [moja, ...inne, "Akademia Spoza Świata", "UKS Nieistniejący"] };
    raportClj.length = 0;
    ustawSkladyCljTestowe([{ sezon: s.sezon, zrodlo: { tytul: "TEST", url: "https://example.invalid/test", data: "2026-07-01" }, U19: [grupa] }]);
    inicjujRozgrywkiJun(s);
    const L = s.juniorRozgrywki!.ligi, mojaU19 = L.find((l) => l.kat === "U19" && l.kluby.includes(s.mojKlub))!;
    ok(!!mojaU19 && mojaU19.kluby.length === 16 && /Centralna Liga Juniorów U-19 — Grupa A/.test(mojaU19.nazwa), `${tryb} B: liga U-19 gracza = prawdziwa grupa (${mojaU19?.kluby.length} klubów, „${mojaU19?.nazwa}”)`);
    ok(raportClj.at(-1)?.brak.length === 2, `${tryb} B: kluby spoza świata gry w raporcie (${raportClj.at(-1)?.brak.join(", ")})`);
    const ileRazy = new Map<string, number>(); for (const l of L.filter((x) => x.kat === "U19")) for (const id of l.kluby) ileRazy.set(id, (ileRazy.get(id) ?? 0) + 1);
    ok([...ileRazy.values()].every((n) => n === 1), `${tryb} B: żaden klub w dwóch ligach U-19`);
    ok(mojaU19.terminarz.length > 0 && mojaU19.terminarz.flat().every(([a, b]) => mojaU19.kluby.includes(a) && mojaU19.kluby.includes(b)), `${tryb} B: terminarz tylko z klubów grupy`);
    ok(JSON.stringify(L.filter((l) => l.kat === "U17").map((l) => l.kluby)) === JSON.stringify(JSON.parse(model).filter((l: { k: string }) => l.k === "U17").map((l: { c: string[] }) => l.c)), `${tryb} B: U-17 bez danych → model`);
    ustawSkladyCljTestowe([{ sezon: s.sezon, zrodlo: { tytul: "TEST", url: "https://example.invalid/test", data: "2026-07-01" }, U19: [{ kluby: inne.slice(0, 6) }] }]);
    inicjujRozgrywkiJun(s); ok(ligiJ(s) === model, `${tryb} C: klub gracza poza listą CLJ → model`);
    // D. stary zapis z trwającą ligą (model) + dane w paczce: wczytanie nie przebudowuje lig
    ustawSkladyCljTestowe(null); inicjujRozgrywkiJun(s);
    ustawSkladyCljTestowe([{ sezon: s.sezon, zrodlo: { tytul: "TEST", url: "https://example.invalid/test", data: "2026-07-01" }, U19: [grupa] }]);
    let w: StanGry | null = null; try { const r = przygotujZTekstu(JSON.stringify(s)) as unknown as { s?: StanGry } | StanGry; w = ((r as { s?: StanGry }).s ?? r) as StanGry; } catch (e) { console.log("   wczytanie:", (e as Error).message); }
    ok(!!w && ligiJ(w) === model, `${tryb} D: stary zapis — trwająca liga juniorów bez zmian po wczytaniu`);
  }
  ustawSkladyCljTestowe(null);
  console.log(bl ? `BŁĘDY: ${bl}` : "OK — CLJ z paczki: model bez danych, prawdziwy skład z danymi"); if (bl) process.exitCode = 1;
})();
