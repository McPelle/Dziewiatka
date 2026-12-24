// Sesja 7: test narzędzia paczki z oficjalnych komunikatów (komunikaty.ts) na danych PRÓBNYCH (nie do gry, url test.invalid).
// Obie kariery: walidacja (https, okno zimowe, powtórka), transfer / wypożyczenie / odejście / trener w grze, odłożenie do daty,
// klub gracza pominięty, idempotencja, zapis → wczytanie.   npx tsx scripts/aktualizacja-swiata/test-komunikaty.ts
import { ustawZiarno } from "../testy-gry/srodowisko";
import type { StanGry } from "../../src/engine/types";
import { startKariery } from "../testy-gry/kariera";
import { czytajCsv, paczkaZKomunikatow } from "./komunikaty";
import { zastosujPaczkiSwiata } from "../../src/engine/aktualizacjaSwiata/rocznik";
import { przygotujZTekstu } from "../../src/ui/zapis";
let bl = 0; const ok = (w: boolean, o: string) => { console.log(`${w ? "✓" : "✗"} ${o}`); if (!w) bl++; };
const U = "https://test.invalid/PROBNE";
async function stany(): Promise<[string, StanGry][]> {
  const log = console.log; console.log = () => {};
  ustawZiarno(1919); const m = startKariery({ nr: 0, ziarno: 1919, woj: "", sciezkaId: "krakow-i", poziom: 4, typ: "istniejacy", tryb: "kariera", klubIdx: 7 });
  let z: StanGry | null = null;
  try {
    const kz = await import("../../src/engine/karieraZawodnika") as unknown as { swiatDlaKreatora: (s: string) => StanGry; klubyStartowe: (s: StanGry, t: string) => { klubId: string }[]; stworzKariereZawodnika: (s: StanGry, d: object) => StanGry };
    ustawZiarno(1919); const s0 = kz.swiatDlaKreatora("krakow-i");
    z = kz.stworzKariereZawodnika(s0, { imie: "Jan", nazwisko: "Testowy", dataUr: `01.03.${s0.sezon - 18}`, pozS: "SP", noga: "prawa", wzrost: 180, start: "amator", klubId: kz.klubyStartowe(s0, "amator")[0].klubId });
  } catch { /* */ }
  console.log = log; return [["menedżer", m], ...(z ? [["zawodnik", z] as [string, StanGry]] : [])];
}
const imie = (s: StanGry, id: string) => `${s.zawodnicy[id].imie} ${s.zawodnicy[id].nazwisko}`.trim();
(async () => {
  const lista = await stany(); ok(lista.length === 2, "obie kariery uruchomione");
  for (const [tryb, s] of lista) {
    const ai = s.ligi.slice(0, 2).flatMap((l) => l.kluby).filter((id) => id !== s.mojKlub).map((id) => s.kluby[id]);
    const [A, B, C, D] = ai; const pole = (k: typeof A, i: number) => k.zawodnicy.filter((x) => s.zawodnicy[x]?.poz !== "BR")[i];
    const pT = pole(A, 0), pW = pole(A, 1), pO = pole(B, 0), pP = pole(C, 0), mojZ = s.kluby[s.mojKlub].zawodnicy[0];
    const csv = [
      "data;typ;osoba;z;do;kraj;organ;tytul;url;opublikowano",
      `2027-02-10;transfer;${imie(s, pT)};${A.nazwa};${B.nazwa};;${B.nazwa};PRÓBNE transfer;${U}/1;2027-02-10`,
      `2027-02-12;wypozyczenie;${imie(s, pW)};${A.nazwa};${C.nazwa};;${C.nazwa};PRÓBNE wypożyczenie;${U}/2;2027-02-12`,
      `2027-02-14;odejscie;${imie(s, pO)};${B.nazwa};za granicę (próbne);;${B.nazwa};PRÓBNE odejście;${U}/3;2027-02-14`,
      `2027-02-20;trener;Testowy Trenerski;;${D.nazwa};Słowacja;${D.nazwa};PRÓBNE trener;${U}/4;2027-02-20`,
      `2027-02-24;transfer;${imie(s, pP)};${C.nazwa};${D.nazwa};;${D.nazwa};PRÓBNE transfer 2;${U}/5;2027-02-24`,
      `2027-02-11;transfer;${imie(s, mojZ)};${s.kluby[s.mojKlub].nazwa};${A.nazwa};;${A.nazwa};PRÓBNE klub gracza;${U}/6;2027-02-11`,
      `2027-02-10;transfer;Bez Zrodla;${A.nazwa};${B.nazwa};;${B.nazwa};PRÓBNE bez https;http://test.invalid/x;2027-02-10`,
      `2027-03-15;transfer;Po Oknie;${A.nazwa};${B.nazwa};;${B.nazwa};PRÓBNE po oknie;${U}/7;2027-03-15`,
      `2027-02-10;transfer;${imie(s, pT)};${A.nazwa};${B.nazwa};;${B.nazwa};PRÓBNE powtórka;${U}/1;2027-02-10`,
    ].join("\n");
    const swiat = { kluby: new Map(Object.values(s.kluby).map((k) => [k.nazwa, { poziom: k.poziom, zawodnicy: new Set(k.zawodnicy.map((id) => imie(s, id))) }])) };
    const w = paczkaZKomunikatow(czytajCsv(csv), { numer: 901, sezon: 2026, opis: "PRÓBNE — nie do gry", okno: "zima", swiat });
    ok(w.paczka.zmiany.length === 6 && w.bledy.length === 3, `${tryb}: walidacja — 6 zmian, 3 odrzucone (bez https, po oknie, powtórka): ${w.bledy.map((b) => b.split(": ")[1].slice(0, 30)).join(" | ")}`);
    // odłożenie: dzień gry 2027-02-13 → 3 pierwsze wchodzą, reszta czeka do swojej daty
    const staryD = [D.trenerImie, D.trenerNazwisko];
    const r1 = zastosujPaczkiSwiata(s, [w.paczka], new Date(2027, 1, 13));
    ok(r1.zastosowane.length === 2 && r1.odlozone.length === 3 && r1.pominiete.length === 1, `${tryb}: 13.02 — zastosowane ${r1.zastosowane.length}, odłożone ${r1.odlozone.length}, pominięte ${r1.pominiete.length} (${r1.pominiete[0]?.powod})`);
    ok(B.zawodnicy.includes(pT) && !A.zawodnicy.includes(pT) && s.zawodnicy[pT].klubId === B.id, `${tryb}: transfer w grze`);
    ok(C.zawodnicy.includes(pW) && s.zawodnicy[pW].macierzysty === A.id && s.zawodnicy[pW].wypozyczenieDo === s.sezon, `${tryb}: wypożyczenie — klub macierzysty i powrót po sezonie`);
    const r2 = zastosujPaczkiSwiata(s, [w.paczka], new Date(2027, 2, 1));
    if (r2.zastosowane.length !== 3) console.log("   r2:", JSON.stringify(r2.pominiete), JSON.stringify(r2.zastosowane));
    ok(r2.zastosowane.length === 3 && !s.aktualizacjaSwiata?.oczekujace?.length, `${tryb}: 01.03 — odłożone weszły (${r2.zastosowane.length}), nic nie czeka`);
    ok(!B.zawodnicy.includes(pO) && s.zawodnicy[pO].klubId === null && s.wolni.includes(pO), `${tryb}: odejście za granicę → wolni`);
    ok((s.trenerzyWolni ?? []).some((t) => t.imie === staryD[0] && t.nazwisko === staryD[1] && t.historia[0]?.klub === D.nazwa), `${tryb}: poprzedni trener (${staryD.join(" ")}) na rynku wolnych trenerów z wpisem ${D.nazwa}`);
    ok(D.trenerImie === "Testowy" && D.trenerNazwisko === "Trenerski" && D.trenerReal === true && D.trenerKraj === "Słowacja", `${tryb}: nowy trener klubu`);
    ok(s.kluby[s.mojKlub].zawodnicy.includes(mojZ), `${tryb}: klub gracza bez zmian`);
    const r3 = zastosujPaczkiSwiata(s, [w.paczka], new Date(2027, 2, 2));
    ok(r3.zastosowane.length === 0 && r3.paczki.length === 0, `${tryb}: idempotencja — drugi raz nic`);
    let wcz: StanGry | null = null; try { const x = przygotujZTekstu(JSON.stringify(s)) as unknown as { s?: StanGry }; wcz = (x.s ?? x) as StanGry; } catch (e) { console.log("   wczytanie:", (e as Error).message); }
    ok(!!wcz && wcz.kluby[B.id].zawodnicy.includes(pT) && wcz.kluby[D.id].trenerNazwisko === "Trenerski" && wcz.aktualizacjaSwiata?.paczka === 901, `${tryb}: zapis → wczytanie zachowuje zmiany i numer paczki`);
  }
  console.log(bl ? `BŁĘDY: ${bl}` : "OK — narzędzie komunikatów (dane PRÓBNE)"); if (bl) process.exitCode = 1;
})();
