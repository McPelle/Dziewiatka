// Sesja 7 (gracz 25.12, uwaga do arkusza G59): znak rozgrywek na opasce kapitana = DOKŁADNIE naszywka prawego rękawu tego meczu
// (naszywkiObraz.strojMeczu → projekt.prawy[0] → znakiOpaski), i jedne rozgrywki = JEDEN znak u wszystkich drużyn.
//   npx tsx scripts/opaska-kapitana/jedenZnak.ts      (wywołuje go też tester.ts, sekcja 7; kod 1 = błąd)
// Kariery jak w scripts/herby-kadr/tester.ts: menedżer (klub istniejący), własny klub, zawodnik, hala i plaża (futsalPlaza.naszywkiFP →
// naszywkaProjektu → opaskaHali); do tego światy kilku ścieżek (różne województwa: IV liga, okręgówka, klasy A–C, PP ZPN).
// Mecze: liga, STS PP, PP ZPN, Superpuchar, UEFA el. i faza ligowa, sparing. Sprawdza:
//  a) plik znaku na opasce == plik naszywki na rękawie (to samo uri), gdy przepis daje znak rozgrywek; brak znaku, gdy przepis nie daje;
//  b) na rozgrywki (liga = nazwaLigi; PP ZPN = województwo związku; STS PP, Superpuchar; liga hali/plaży) — jeden plik u wszystkich.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import "../naszywki-meczu/atrapaRN";
import type { StanGry } from "../../src/engine/types";

console.warn = () => {};
(async () => {
  const { startKariery } = await import("../testy-gry/kariera");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere } = await import("../../src/engine/sezon");
  const { strojMeczu, naszywkiProjektu, opaskaHali } = await import("../../src/ui/naszywkiObraz");
  const { rozgrywkiMeczu } = await import("../../src/engine/generatorNaszywek");
  const { wojZwiazkuKlubu } = await import("../../src/engine/generatorNaszywek/kluby");
  const { naszywkiFP } = await import("../../src/engine/futsalPlaza/umowy");
  const { ligaFP } = await import("../../src/engine/futsalPlaza/liga");
  const { barwyKlubu } = await import("../../src/data/barwy");
  const bledy: string[] = []; const ok = (w: boolean, t: string) => { if (!w) bledy.push(t); };
  const sc = (typ: "istniejacy" | "wlasny") => ({ nr: 0, ziarno: 4242, woj: "", sciezkaId: SCIEZKI[0].id, poziom: 1, typ, tryb: "kariera" as const, klubIdx: 0 });
  const kariery: [string, StanGry][] = [];
  ustawZiarno(4242); kariery.push(["menedżer", startKariery(sc("istniejacy"))]);
  kariery.push(["własny klub", startKariery({ ...sc("wlasny"), poziom: 99 })]);
  { const { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika } = await import("../../src/engine/karieraZawodnika");
    const { propozycjeTwarzy } = await import("../../src/engine/tworzenieZawodnika");
    ustawZiarno(5151); const sZ = swiatDlaKreatora(SCIEZKI[0].id); const kl = klubyStartowe(sZ, "amator")[0];
    stworzKariereZawodnika(sZ, { imie: "Jan", nazwisko: "Kowalski", dataUr: `01.03.${sZ.sezon - 19}`, pozS: "NAP", noga: "lewa", wzrost: 180, start: "amator", klubId: kl.klubId, dna: propozycjeTwarzy(sZ, 1, "hk")[0] } as never);
    kariery.push(["zawodnik", sZ]); }
  const inneWoj = ["pomorskie-", "slaskie-", "mazowieckie-", "wielkopolskie-", "lubelskie-"].map((p) => SCIEZKI.find((x) => x.id.startsWith(p))).filter((x): x is (typeof SCIEZKI)[number] => !!x);
  for (const sc2 of inneWoj) { try { ustawZiarno(77); const s = nowaGra("Tester", sc2); rozpocznijKariere(s, s.ligi[0].kluby[0]); kariery.push([`ścieżka ${sc2.id}`, s]); } catch { /* ścieżka bez świata */ } }
  const MECZE = [undefined, "STS Puchar Polski — 1/16 finału", "Puchar Polski (ZPN) — 1. runda", "Superpuchar Polski", "Liga Konferencji UEFA — 2. runda eliminacji", "Liga Mistrzów UEFA — Faza ligowa", "Sparing"];
  let nOp = 0, nZnak = 0; const naRozgrywki = new Map<string, Map<string, string[]>>();
  const dodaj = (kl: string, uri: string, kto: string) => { const m = naRozgrywki.get(kl) ?? new Map<string, string[]>(); naRozgrywki.set(kl, m); const l = m.get(uri) ?? []; l.push(kto); m.set(uri, l); };
  const plik = (u: string | undefined) => (u ? (u.startsWith("data:") ? `data:${u.length}:${u.slice(-40)}` : u) : "—");
  for (const [kar, s] of kariery) {
    for (const [id, k] of Object.entries(s.kluby)) for (const mecz of MECZE) {
      let st, r; try { st = strojMeczu(s as never, mecz as never, id); r = rozgrywkiMeczu(s as never, mecz as never, id); } catch { continue; }
      const kap = st.opaski(true)?.kapitan; nOp++;
      const zn = kap?.znaki?.znakR?.uri, rek = st.projekt.prawy[0]?.uri;
      if (st.kapitan.znakRozgrywek) {
        ok(zn === rek, `${kar} / ${k.nazwa} / ${mecz ?? "liga"}: znak opaski ${plik(zn)} ≠ naszywka rękawu ${plik(rek)}`);
        ok(!st.projekt.prawy[0]?.warianty?.length && !kap?.znaki?.znakR?.warianty?.length, `${k.nazwa} / ${mecz ?? "liga"}: naszywka z wariantami kolorystycznymi (wybór pliku wg tkaniny)`);
        if (zn) { nZnak++;
          const woj2 = wojZwiazkuKlubu(s as never, id) ?? "?"; const kl = r.rodzaj === "liga" || r.rodzaj === "baraz" ? `${kar}|liga|${r.nazwaLigi ?? r.poziom}${r.krajKlubu ? `|${r.krajKlubu}` : ""}` : r.rodzaj === "pucharZPN" || r.rodzaj === "superpucharZPN" ? `${kar}|${r.rodzaj}|${woj2}` : `${kar}|${r.rodzaj}|${r.uefa ?? ""}|${r.fazaUefa ?? ""}${r.krajKlubu ? `|${r.krajKlubu}` : ""}`;
          dodaj(kl, zn, k.nazwa); }
      } else ok(!zn, `${k.nazwa} / ${mecz ?? "liga"}: znak rozgrywek na opasce, a przepis go nie daje (${st.kapitan.regula})`);
    }
  }
  // hala i plaża (kariera menedżera): naszywka ligi hali → opaskaHali, każda drużyna ligi
  { const s = JSON.parse(JSON.stringify(kariery[0][1])) as StanGry;
    for (const kod of ["fEkstra", "fI", "fZPN", "pEkstra", "pI"]) { let L; try { L = ligaFP(s, kod, s.sezon, "mazowieckie"); } catch { continue; }
      for (const d of L.druzyny) { const nm = naszywkiFP(s, L, d.nazwa); const pr = naszywkiProjektu(nm);
        const kap = opaskaHali({ dyscyplina: L.dysc === "plaza" ? "plaza" : "futsal", druzyna: { id: d.nazwa, nazwa: d.nazwa }, barwy: barwyKlubu(d.nazwa), naszywki: pr }); nOp++;
        const zn = kap.znaki?.znakR?.uri; ok(zn === pr.prawy[0]?.uri, `hala ${L.nazwa} / ${d.nazwa}: znak opaski ≠ naszywka rękawu`);
        if (zn) { nZnak++; dodaj(`hala|${L.key}`, zn, d.nazwa); } } } }
  let wiele = 0;
  for (const [kl, m] of naRozgrywki) if (m.size > 1) { wiele++; ok(false, `${kl}: ${m.size} różne znaki — ${[...m].map(([u, l]) => `${plik(u)} (${l.length}: ${l.slice(0, 3).join(", ")})`).join(" | ")}`); }
  console.log(`7. jeden znak: ${kariery.length} karier/światów (${kariery.map((x) => x[0]).join(", ")}) + hala/plaża; ${nOp} opasek, ${nZnak} ze znakiem rozgrywek; ${naRozgrywki.size} rozgrywek — z więcej niż jednym znakiem: ${wiele}`);
  for (const b of bledy.slice(0, 25)) console.log(`  ✗ ${b}`);
  console.log(`${bledy.length} błędów`);
  process.exit(bledy.length ? 1 : 0);
})().catch((e) => { console.log("BŁĄD", e?.stack ?? e); process.exit(1); });
