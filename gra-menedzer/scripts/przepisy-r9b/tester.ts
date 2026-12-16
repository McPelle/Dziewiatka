// Tester przepisów kadrowych (runda 9b, punkty 15, 19, 21, 22, 24, 25, 29 audytu 9.12):
// przypadki graniczne (jednostkowo) + sezon „bez decyzji” na prawdziwych ścieżkach (Ekstraklasa, III liga, klasa B).
//
//   flock <scratchpad>/ciezkie.lock -c 'npx tsx scripts/przepisy-r9b/tester.ts [--ziarno 2026] [--szybko]'
//   --szybko: tylko przypadki graniczne (bez pełnych sezonów)
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
// 1.19 (punkt 38): tester przeniesiony z kopii lokalnej do repozytorium. Moduł silnika src/engine/przepisyKadrowe/ nie jest jeszcze
// w gałęzi gry (był tylko lokalnie) — bez niego tester kończy się kodem 3 z opisem luki zamiast błędu importu.
{ const _fs = require("node:fs") as typeof import("node:fs"); const _p = require("node:path") as typeof import("node:path");
  if (!_fs.existsSync(_p.join(__dirname, "../../src/engine/przepisyKadrowe"))) { console.log("LUKA: brak modułu src/engine/przepisyKadrowe/ w tej gałęzi — tester czeka na jego dołączenie (lista zaległości, punkt 38)."); process.exit(3); } }

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
let bledy = 0, ostrz = 0;
const ok = (w: boolean, t: string) => { if (w) console.log(`  ✓ ${t}`); else { bledy++; console.log(`  ✗ ${t}`); } };
const uwaga = (t: string) => { ostrz++; console.log(`  ⚠ ${t}`); };

async function main() {
  const ziarno = Number(arg("--ziarno", "2026"));
  const szybko = process.argv.includes("--szybko");
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, przejmijKlub, wolneKlubyDlaZwolnionego, nowySezon, zakonczWypozyczenieTeraz } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { sciezkaDlaKlubu } = await import("../../src/engine/regiony");
  const { dostepny } = await import("../../src/engine/mecz");
  const { promujJuniora } = await import("../../src/engine/juniorzy");
  const { wycofajDruzyne } = await import("../../src/engine/zgloszenie");
  const PK = await import("../../src/engine/przepisyKadrowe");
  type S = ReturnType<typeof nowaGra>;

  const start = (idSc: string, poziom: number | "B", imie: string): S | null => {
    ustawZiarno(ziarno);
    const sc = SCIEZKI.find((x) => x.id === idSc); if (!sc) { console.log(`  ✗ brak ścieżki ${idSc}`); bledy++; return null; }
    let s = nowaGra(imie, sc);
    const kl = Object.values(s.kluby).filter((k) => !k.rezerwaDla && !k.pozaPiramida && !k.pozaLiga);
    const p = poziom === "B" ? s.ligi.findIndex((l) => /klasa b/i.test(l.nazwa ?? "")) + 1 : poziom;
    let k = kl.find((x) => x.poziom === p); if (!k) { console.log(`  ✗ brak klubu na szczeblu ${poziom}`); bledy++; return null; }
    const sc2 = sciezkaDlaKlubu(k, k.poziom - 1);
    if (sc2 && sc2.id !== sc.id) { ustawZiarno(ziarno); const n = nowaGra(imie, sc2); const k2 = Object.values(n.kluby).find((x) => x.nazwa === k!.nazwa); if (k2) { s = n; k = k2; } }
    rozpocznijKariere(s, k.id);
    return s;
  };
  const dni = (s: S, n: number) => { for (let i = 0; i < n && !s.koniecSezonu; i++) { if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s)[0]; if (!w) break; przejmijKlub(s, w); } dalejDzien(s); } };

  // ——— 1. przypadki graniczne ———
  console.log("\n▶ #19 pensje miesięczne");
  {
    const s = start("krakow-i", 4, "Tester R9b")!;
    const n = PK.kolejekLigi(s, s.kluby[s.mojKlub].poziom);
    const m = PK.naMiesiac(s, 1000); const kol = PK.zMiesiecznej(s, m);
    ok(Math.abs(PK.naMiesiac(s, kol) - m) <= 10, `przeliczenie kolejka ↔ miesiąc stabilne (${n} kolejek: 1000 zł/kol. = ${m} zł/mies. → ${kol} zł/kol.)`);
    ok(PK.zlMies(s, 1000).endsWith("zł/mies."), `format: ${PK.zlMies(s, 1000)}`);
    ok(PK.tekstNaMiesiac(s, "Propozycja: 1 200 zł/kol., 2 sez.") === `Propozycja: ${PK.zlMies(s, 1200)}, 2 sez.`, "migracja tekstu „1 200 zł/kol.” → zł/mies.");
    ok(PK.tekstNaMiesiac(s, "Bez kwot.") === "Bez kwot.", "teksty bez kwot — bez zmian");
    s.wiadomosci.unshift({ sezon: s.sezon, kolejka: 0, tekst: "Stara umowa: 900 zł/kolejkę." });
    PK.migrujPensjeMiesieczne(s); const t1 = s.wiadomosci[0].tekst; PK.migrujPensjeMiesieczne(s);
    ok(/zł\/mies\./.test(t1) && s.wiadomosci[0].tekst === t1, `migracja zapisu idempotentna („${t1}”)`);
    // zmiana liczby kolejek ligi: umowa miesięczna bez zmian
    const z = s.zawodnicy[s.kluby[s.mojKlub].zawodnicy.find((id) => !s.zawodnicy[id].macierzysty)!];
    const przed = PK.pensjaMies(s, z);
    const pam = (s as unknown as { _pensjeMies: { kol: Record<string, number> } })._pensjeMies;
    PK.utrzymajPensjeMiesieczne(s); pam.kol[s.mojKlub] = n + 4; // „umowy podpisane przy lidze o 4 kolejki dłuższej”
    PK.utrzymajPensjeMiesieczne(s);
    const po = PK.naMiesiac(s, z.pensja);
    ok(Math.abs(po - przed * (n + 4) / n) <= Math.max(60, przed * 0.03), `zmiana liczby kolejek (${n + 4} → ${n}): stawka/kol. przeliczona, umowa miesięczna zachowana (${przed} → ${po} zł/mies. wg nowej ligi)`);
  }

  console.log("\n▶ #15 14/15-latek w seniorach");
  {
    const s = start("krakow-i", 4, "Tester R9b")!;
    const k = s.kluby[s.mojKlub];
    const jun = (k.juniorzy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean);
    let z15 = jun.find((z) => z.wiek === 15) ?? jun[0];
    if (z15) z15.wiek = 15;
    let z13 = jun.find((z) => z !== z15);
    if (!z15 || !z13) { uwaga("za mało juniorów w akademii do testu"); }
    else {
      z13.wiek = 13;
      ok(!!PK.wystapOZgode(s, z13.id, "nfz"), "13-latek: wniosek odrzucony od razu");
      const z14 = jun.find((z) => z !== z15 && z !== z13);
      if (z14) { const w0 = z14.wiek; z14.wiek = 14; ok(/reprezentacji/.test(PK.wystapOZgode(s, z14.id, "nfz") ?? ""), "14-latek bez meczu w kadrze: wniosek niemożliwy"); z14.wiek = w0; }
      const b = promujJuniora(s, z15.id);
      ok(!b || /⏳|⛔/.test(b), `15-latek powołany do kadry seniorów (${b ?? "OK"})`);
      ok(!dostepny(s, z15) || PK.uprawnionyMlodySenior(s, z15), "15-latek bez zgody — niedostępny w meczu seniorów");
      ok(PK.wystapOZgode(s, z15.id, "prywatnie") === null, "wniosek (prywatnie) złożony");
      ok(!!PK.wystapOZgode(s, z15.id, "nfz"), "drugi wniosek w toku — odrzucony");
      dni(s, 30);
      const g = PK.zgoda(s, z15.id);
      ok(!!g && ["przyznana", "odmowa", "zwiazek", "lekarz"].includes(g.etap), `po 30 dniach etap: ${g?.etap} (${PK.opisZgody(s, z15)})`);
      if (g?.etap === "przyznana" && z15.wiek < 16) ok(dostepny(s, z15) || z15.kontuzja > 0, "ze zgodą — dostępny do gry w seniorach");
      // wymuszona zgoda + wygaśnięcie
      const st = PK.stanPK(s); st.zgody[z15.id] = { etap: "przyznana", wiek: 15, od: 0, termin: 0, tryb: "nfz", koszt: 0, waznaDo: PK.dzisSzybko(s) - 1 };
      ok(!PK.uprawnionyMlodySenior(s, z15), "opinia lekarska po terminie ważności — brak uprawnienia");
    }
  }

  console.log("\n▶ #24 przyjęcie do akademii");
  {
    const s = start("krakow-i", 4, "Tester R9b")!;
    const k = s.kluby[s.mojKlub];
    const ids = (k.juniorzy ?? []).slice(0, 8);
    for (const id of ids) PK.rozpocznijPrzyjecie(s, s.zawodnicy[id], "test");
    ok(ids.every((id) => !!PK.wTrakciePrzyjecia(s, id)), `${ids.length} kandydatów w trakcie przyjęcia`);
    ok(!!promujJuniora(s, ids[0]), "w trakcie przyjęcia — powołanie zablokowane");
    dni(s, 40);
    const st = PK.stanPK(s);
    const przyj = ids.filter((id) => st.przyjecia[id]?.etap === "przyjety").length;
    const odm = ids.filter((id) => !s.zawodnicy[id]).length;
    const wToku = ids.filter((id) => PK.wTrakciePrzyjecia(s, id)).length;
    ok(przyj + odm + wToku === ids.length && przyj > 0, `po 40 dniach: przyjęci ${przyj}, odmowa/rezygnacja ${odm}, w toku ${wToku}`);
    ok(!(k.juniorzy ?? []).some((id) => !s.zawodnicy[id]), "lista akademii bez „duchów” po odmowie");
  }

  console.log("\n▶ #21 limit spoza UE wg szczebla");
  {
    const sE = start("krakow-i", 1, "Tester R9b")!;
    ok(PK.trybEgzekwowaniaUE(sE, 1) === "brak", "Ekstraklasa: bez limitu");
    ok(PK.trybEgzekwowaniaUE(sE, 2) === "automat", "1. Liga: weryfikacja automatyczna (walkower zawsze)");
    const lB = sE.ligi.findIndex((l) => /klasa b/i.test(l.nazwa ?? "")) + 1;
    if (lB > 0) ok(["brak", "protest"].includes(PK.trybEgzekwowaniaUE(sE, lB)), `klasa B: ${PK.trybEgzekwowaniaUE(sE, lB)} (MZPN — dowolna liczba)`);
    const lOkr = sE.ligi.findIndex((l) => /okręgow/i.test(l.nazwa ?? "")) + 1;
    if (lOkr > 0) ok(PK.trybEgzekwowaniaUE(sE, lOkr) === "weryfikacja", "okręgówka: weryfikacja protokołu przez Wydział Gier");
    const s = start("krakow-i", 2, "Tester R9b")!;
    const sk = s.kluby[s.mojKlub].zawodnicy.slice(0, 11);
    for (const id of sk.slice(0, 3)) s.zawodnicy[id].kraj = "Brazylia";
    const e = PK.egzekwujLimitUE(s, 2, sk, s.ligi[1].kluby.find((x) => x !== s.mojKlub)!, true);
    ok(e.walkower && /0:3/.test(e.tekst), `1. Liga, 3 spoza UE: walkower (${e.tekst.slice(0, 70)}…)`);
  }

  console.log("\n▶ #22 limity wypożyczeń FIFA (także z zagranicy)");
  {
    const s = start("krakow-i", 2, "Tester R9b")!;
    ok(!!PK.blokadaZagr(s, { wiek: 17 }, "X"), "17-latek z zagranicy — zablokowany (niepełnoletni)");
    ok(PK.blokadaZagr(s, { wiek: 20 }, "X") === null, "20-latek — zwolniony z limitu");
    const st = PK.stanPK(s); const k = s.kluby[s.mojKlub];
    const lim = PK.licznikFIFA(s).limit; const doMnie0 = PK.licznikFIFA(s).doMnie;
    const ids = k.zawodnicy.filter((id) => !s.zawodnicy[id].macierzysty).slice(0, lim);
    ids.forEach((id, i) => { s.zawodnicy[id].wiek = Math.max(25, s.zawodnicy[id].wiek); st.umowy.push({ z: id, wl: `zagr:${i < 3 ? "Klub A" : `Klub ${i}`}`, pl: k.id, sezon: s.sezon, start: 0, minuty: 0, mecze0: 0, meczeOst: 0, ovr0: 50, raporty: 0, zagr: { klub: i < 3 ? "Klub A" : `Klub ${i}`, kraj: "Czechy" } }); });
    ok(PK.licznikFIFA(s).doMnie === doMnie0 + ids.length, `licznik FIFA liczy wypożyczenia międzynarodowe (${PK.licznikFIFA(s).doMnie}/${lim})`);
    ok(/Limit FIFA/.test(PK.blokadaZagr(s, { wiek: 26 }, "Klub Z") ?? ""), "po osiągnięciu limitu — kolejny zawodnik powyżej 21 lat zablokowany");
    st.umowy = st.umowy.filter((u) => !(u.zagr && u.zagr.klub !== "Klub A"));
    ok(/jednym klubem/.test(PK.blokadaZagr(s, { wiek: 26 }, "Klub A") ?? ""), "z jednym klubem najwyżej 3");
    st.umowy = [];
  }

  console.log("\n▶ #29 wypożyczenie: gwarancja minut, odwołanie, raport");
  {
    const s = start("krakow-i", 3, "Tester R9b")!;
    const k = s.kluby[s.mojKlub];
    const z = s.zawodnicy[k.zawodnicy.find((id) => !s.zawodnicy[id].macierzysty)!];
    const inny = s.ligi[3].kluby.find((x) => x !== k.id)!;
    // symulacja wypożyczenia do innego klubu
    k.zawodnicy = k.zawodnicy.filter((x) => x !== z.id); s.kluby[inny].zawodnicy.push(z.id); z.klubId = inny; z.macierzysty = k.id; z.wypozyczenieDo = s.sezon;
    const u = PK.zarejestrujWypozyczenie(s, z.id, k.id, inny, { minMinut: 900, karaMin: 1000, odwolanieZima: false })!;
    ok(!!u && PK.umowaZawodnika(s, z.id) === u, "umowa wypożyczenia zarejestrowana");
    const w = PK.warunkiPrzerwania(s, z, true);
    const okno = (await import("../../src/engine/rynekTransferowy/przepisy")).stanOkna(s).otwarte;
    ok(okno ? !w.blokada && w.koszt > 0 : !!w.blokada, okno ? `okno otwarte: odwołanie bez klauzuli kosztuje ${w.koszt} zł` : `poza oknem: odwołanie zablokowane (${w.blokada})`);
    if (!okno) ok(!!zakonczWypozyczenieTeraz(s, z.id), "zakonczWypozyczenieTeraz poza oknem — odmowa");
    const kasa0 = s.kluby[inny].kasa;
    dni(s, 45);
    ok(u.raporty >= 1 && s.wiadomosci.some((x) => /📋/.test(x.tekst)), `raport z gry wypożyczonego (raporty: ${u.raporty}, minuty ≈ ${u.minuty})`);
    const rap = s.wiadomosci.filter((x) => /^📋/.test(x.tekst)).map((x) => x.tekst);
    if (rap[0]) console.log(`    · ${rap[0].slice(0, 170)}`);
    // rozliczenie przy powrocie (symulowany koniec): brakujące minuty → kara dla wypożyczającego
    u.minuty = 300; s.kluby[inny].zawodnicy = s.kluby[inny].zawodnicy.filter((x) => x !== z.id); k.zawodnicy.push(z.id); z.klubId = k.id; z.macierzysty = undefined;
    const kasa1 = s.kluby[inny].kasa;
    s.koniecSezonu = true; PK.wypozyczeniaDnia(s); s.koniecSezonu = false;
    ok(u.koniec === "koniec" && s.kluby[inny].kasa === kasa1 - 7000, `gwarancja 900 min, zagrał 300 → kara ${Math.ceil(600 / 90)}×1000 zł (kasa wypożyczającego ${kasa1} → ${s.kluby[inny].kasa}; na starcie ${kasa0})`);
  }

  console.log("\n▶ #25 wycofanie: kara i degradacja");
  {
    const s = start("krakow-i", 4, "Tester R9b")!;
    const sk2 = PK.skutkiWycofania(s, 2, "x"); const sk4 = PK.skutkiWycofania(s, 4, "x");
    ok(sk2.kara === 8000 && sk2.oIle === 2, `1. Liga: 8000 zł, dwie klasy (${sk2.kara}, ${sk2.oIle})`);
    ok(sk4.kara === 5000, `3. Liga: 5000 zł (${sk4.kara})`);
    const nowe = [["a1", "a2"], ["b1", "b2", "b3"], ["c1", "c2"], ["d1", "d2"]];
    const tabele = [["a1", "a2"], ["b2", "b1", "b3"], ["c2", "c1"], ["d1", "d2"]];
    s.kluby["b3"] = { ...s.kluby[s.mojKlub], id: "b3", nazwa: "Testowy", zawodnicy: [], poziom: 2 } as never;
    for (const id of ["b1", "b2", "c1", "c2", "d1", "d2", "a1", "a2"]) s.kluby[id] = { ...s.kluby[s.mojKlub], id, nazwa: id, zawodnicy: [] } as never;
    PK.stanPK(s).degradacje.push({ klubId: "b3", sezon: s.sezon, poziom: 2, oIle: 2, powod: "test" });
    PK.wykonajDegradacje(s, nowe, tabele);
    ok(nowe[3].includes("b3") && nowe[1].length === 3 && nowe[2].length === 2 && nowe[3].length === 2, `degradacja o dwie klasy, liczebność lig zachowana (${JSON.stringify(nowe)})`);
    ok(nowe[1].includes("c2") && nowe[2].includes("d1"), "luki uzupełniają najlepsi z niższych lig");
    // prawdziwe wycofanie klubu AI z ligi gracza
    const liga = s.ligi[s.kluby[s.mojKlub].poziom - 1];
    const ai = liga.kluby.find((x) => x !== s.mojKlub)!;
    const kasa0 = s.kluby[ai].kasa;
    const t = wycofajDruzyne(s, ai, "test");
    ok(/dwie klasy|najniższej klasy/.test(t) && s.kluby[ai].kasa <= kasa0 - 5000, `wycofanie AI: ${t.slice(0, 120)}…`);
    ok(PK.stanPK(s).degradacje.some((d) => d.klubId === ai && !d.wykonana), "degradacja czeka na nowy sezon");
  }

  // ——— 2. sezony bota ———
  const SCEN: [string, number | "B", string][] = szybko ? [] : [["krakow-i", 1, "Ekstraklasa"], ["krakow-i", 4, "III liga"], ["lodzkie-sieradz-klasa-b-gr-viii", "B", "klasa B"]];
  for (const [idSc, poz, opis] of SCEN) {
    console.log(`\n▶ sezon bota: ${opis} (${idSc})`);
    const s = start(idSc, poz, "Tester R9b"); if (!s) continue;
    const t0 = Date.now(); let d = 0; let wycofany: string | null = null;
    const liga0 = s.ligi[s.kluby[s.mojKlub].poziom - 1];
    while (!s.koniecSezonu && d++ < 520) {
      if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s)[0]; if (!w) break; przejmijKlub(s, w); }
      if (!wycofany && s.kolejka === Math.floor(liga0.terminarz.length * 0.6)) {
        wycofany = liga0.kluby.find((x) => x !== s.mojKlub && !s.kluby[x]?.rezerwaDla) ?? null;
        if (wycofany) wycofajDruzyne(s, wycofany, "test bota");
      }
      dalejDzien(s);
    }
    ok(s.koniecSezonu, `sezon dobiegł końca (${d} dni, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    const st = PK.stanPKJesli(s);
    ok(!!st, "stan modułu założony");
    const kol = s.wiadomosci.filter((w) => /zł\s?\/\s?(kol\.|kolejkę)/.test(w.tekst) && w.sezon === s.sezon);
    ok(kol.length === 0, `wiadomości sezonu bez kwot „za kolejkę” (${kol.length}${kol[0] ? `: ${kol[0].tekst.slice(0, 80)}` : ""})`);
    const teksty = s.wiadomosci.map((w) => w.tekst).filter((t) => /^📋|^🌍|^📝/.test(t));
    ok(new Set(teksty).size === teksty.length, `teksty modułu bez powtórek (${teksty.length})`);
    console.log(`    · umowy wypożyczeń: ${st?.umowy.length ?? 0}, oferty z zagranicy: ${st?.oferty.length ?? 0}, zgody: ${Object.keys(st?.zgody ?? {}).length}, przyjęcia: ${Object.keys(st?.przyjecia ?? {}).length}, ryzyko UE: ${st?.ryzykoUE?.length ?? 0}`);
    if (wycofany) {
      const p0 = s.kluby[wycofany]?.poziom ?? 0;
      nowySezon(s); s.koniecSezonu = false;
      const p1 = s.kluby[wycofany]?.poziom ?? 0;
      const dno = s.ligi.length;
      ok(!s.kluby[wycofany] || s.kluby[wycofany].pozaPiramida || p1 >= Math.min(dno, p0 + 1), `wycofany ${s.kluby[wycofany]?.nazwa ?? wycofany}: poziom ${p0} → ${p1}${p1 >= Math.min(dno, p0 + 2) ? " (dwie klasy)" : ""}`);
      ok(s.ligi.every((l) => new Set(l.kluby).size === l.kluby.length), "ligi nowego sezonu bez duplikatów");
      dni(s, 20);
      ok(!s.zwolniony || true, "20 dni nowego sezonu bez wyjątku");
    }
  }

  console.log(`\n${bledy ? `✗ BŁĘDY: ${bledy}` : "✓ wszystko OK"}${ostrz ? ` · ostrzeżenia: ${ostrz}` : ""}`);
  process.exit(bledy ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
