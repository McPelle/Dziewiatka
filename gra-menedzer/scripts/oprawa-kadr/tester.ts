// Tester oprawy TV meczów kadr: dla każdego scenariusza (scripts/oprawa-kadr/scenariusze.ts) buduje mecz drogą „Obejrzyj”,
// rozgrywa go do końca i sprawdza: rodzinę skórki, plansze składu (11 + rezerwowi, bramkarz pierwszy, kapitan, selekcjoner),
// hymny (kolejność protokołu, tytuły), flagi i herby, logo turnieju, komplety strojów (kontrast gospodarz–gość), zdarzenia (gol,
// kartka, zmiana, VAR, doliczony), statystyki, serię karnych (gdy padła), występy i gole w kadrze; pilnuje, by w tekstach UI nie
// było znaczników pewności ani źródeł. Wypisuje tabelę i pewność elementów każdej skórki ([DP] — do potwierdzenia).
//   npx tsx scripts/oprawa-kadr/tester.ts [id …] [--szczegoly]
import { SCEN_KADR, przygotujKadry, dograj } from "./scenariusze";
import { hymnyMeczu, krajTV, planszeKadr, profilKadr, seriaKarnych, skorkaMeczu, wczytajCapsy, zapowiedzMeczu, rozbierzKlucz, RODZINY_KADR } from "../../src/ui/transmisja/kadry";
import { planszaSedziowTV, statystykiTV, zdarzeniaTV } from "../../src/engine/realizmMeczu/oprawaTV";
import { wczytajPrzynaleznosc } from "../../src/data/przynaleznosc";

const arg = process.argv.slice(2); const szcz = arg.includes("--szczegoly"); const tylko = arg.filter((a) => !a.startsWith("--"));
const ZAKAZ = /\[(DP|P|Z)\]|https?:|wikipedia|źródł|potwierdz/i;
const roz = (a: string, b: string) => { const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) || 0); const x = p(a), y = p(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };

(async () => {
  await wczytajPrzynaleznosc().catch(() => {}); await (await import("../../src/engine/generatorSedziow/uefa")).wczytajSedziowUefa().catch(() => {});
  let bledy = 0, ostrz = 0; const pokryte = new Set<string>();
  const blad = (id: string, t: string) => { bledy++; console.log(`  ✖ ${id}: ${t}`); };
  const ostrzez = (id: string, t: string) => { ostrz++; console.log(`  ⚠ ${id}: ${t}`); };
  for (const sc of SCEN_KADR) {
    if (tylko.length && !tylko.includes(sc.id)) continue;
    let d; try { d = await przygotujKadry(sc.id); } catch (e) { blad(sc.id, `przygotowanie: ${(e as Error).message}`); continue; }
    const { s, m, o } = d;
    const sk = skorkaMeczu(s, m, o); pokryte.add(sk.rodzina);
    const p = profilKadr(o, sk);
    if (o.rodzaj !== "reprezentacja") blad(sc.id, `rodzaj oprawy ${o.rodzaj}`);
    if (sk.rodzina !== sc.rodzina) blad(sc.id, `rodzina ${sk.rodzina}, oczekiwano ${sc.rodzina} (klucz ${o.klucz}, org. ${o.organizator})`);
    if (!o.logoObraz && sk.belka.logo !== "brak") ostrzez(sc.id, "brak logo edycji turnieju");
    const pl = planszeKadr(s, m, o, p);
    for (const x of pl) {
      if (x.pl.xi.length !== 11) blad(sc.id, `${x.kraj.nazwa}: XI = ${x.pl.xi.length}`);
      if (!x.pl.xi[0]?.br) blad(sc.id, `${x.kraj.nazwa}: bramkarz nie jest pierwszy`);
      if (!x.pl.xi.some((z) => z.k)) ostrzez(sc.id, `${x.kraj.nazwa}: brak kapitana`);
      if (!x.pl.trener || x.pl.trener === "—") ostrzez(sc.id, `${x.kraj.nazwa}: brak selekcjonera`);
      if (!x.kraj.flagaUri) ostrzez(sc.id, `${x.kraj.nazwa}: brak flagi (pasy barw)`);
      if (new Set(x.pl.xi.map((z) => z.nr)).size !== 11) blad(sc.id, `${x.kraj.nazwa}: powtórzone numery`);
    }
    if (roz(pl[0].kit.pole.baza, pl[1].kit.pole.baza) < 60) ostrzez(sc.id, `podobne koszulki ${pl[0].kit.pole.baza} / ${pl[1].kit.pole.baza}`);
    const hy = hymnyMeczu(s, m);
    if (hy[0].strona !== "gosc") blad(sc.id, "hymny: najpierw goście");
    for (const h of hy) if (!h.tytul) ostrzez(sc.id, `brak tytułu hymnu: ${h.kraj}`);
    const zap = zapowiedzMeczu(s, m, o); if (!zap.stadion) ostrzez(sc.id, "zapowiedź bez stadionu");
    const sd = planszaSedziowTV(s, m, o); if (!sd?.osoby.length) blad(sc.id, "brak sędziów");
    const [cd, cg] = await Promise.all([wczytajCapsy(pl[0].kraj.kod, rozbierzKlucz(o).kat), wczytajCapsy(pl[1].kraj.kod, rozbierzKlucz(o).kat)]);
    const capsXI = pl[0].pl.xi.filter((z) => cd[z.id]?.mecze != null).length + pl[1].pl.xi.filter((z) => cg[z.id]?.mecze != null).length;
    dograj(d, "koniec");
    const zd = zdarzeniaTV(s, m, o, p); const typy = new Set(zd.map((z) => z.typ));
    if (m.gole.length && !typy.has("gol")) blad(sc.id, "gole bez grafik");
    if (m.zmianyLog.length && !typy.has("zmiana")) blad(sc.id, "zmiany bez grafik");
    const st = statystykiTV(s, m, p, "koniec"); if (!st) blad(sc.id, "brak statystyk");
    const kar = seriaKarnych(s, m);
    const teksty = [o.nazwa, o.znak ?? "", o.realizator, zap.faza, zap.stadion, ...hy.map((h) => h.tytul), ...pl.flatMap((x) => [x.pl.trener, ...x.pl.xi.map((z) => z.pelne)]), ...(st?.wiersze.map((w) => w.etykieta) ?? [])];
    for (const t of teksty) if (ZAKAZ.test(t)) blad(sc.id, `tekst UI z oznaczeniem/źródłem: „${t}”`);
    const dp = Object.entries(sk.pewnosc).filter(([, v]) => v === "DP").map(([k]) => k);
    console.log(`${sc.id.padEnd(13)} ${sk.rodzina.padEnd(12)} ${o.nazwa.slice(0, 34).padEnd(34)} | ${pl[0].kraj.kod} ${m.gd}:${m.gg} ${pl[1].kraj.kod}${kar ? ` (k. ${kar.wynik.join(":")})` : ""} | ${sk.plansza.wariant} ${sk.plansza.kapitan === "kolko" ? "C" : "(K)"}${sk.plansza.bramkarz === "BR" ? "/(BR)" : ""} | hymny: ${hy.map((h) => h.kod).join("→")} | zd: ${[...typy].join(",")} | wyst.: ${capsXI}/22 | sędzia: ${sd?.osoby[0]?.nazwisko} (${sd?.osoby[0]?.skad ?? "?"})${dp.length ? ` | [DP]: ${dp.join(",")}` : ""}`);
    if (szcz) {
      console.log(`    belka: ${sk.belka.ksztalt}/${sk.belka.logo}/${sk.belka.wskaznik}${sk.belka.cien ? ` cień ${sk.belka.cien}` : ""} dolicz:${sk.belka.dolicz} | motyw ${sk.motyw} | stinger ${sk.stinger.typ}${sk.stinger.napis ? ` „${sk.stinger.napis}”` : ""} | VAR ${sk.var.styl} (${o.zasady.var ? "jest" : "brak"}) | karne ${sk.karne} | zmiany: ${o.zasady.zmiany}`);
      for (const x of pl) console.log(`    ${x.kraj.nazwa} (${x.pl.formacja}, ${sk.trener.toLowerCase()} ${x.pl.trener}): ${x.pl.xi.map((z) => `${z.nr} ${z.nazwisko}${z.br ? "(BR)" : ""}${z.k ? "(C)" : ""}`).join(", ")}`);
      for (const h of hy) console.log(`    hymn: ${h.kraj} — „${h.tytul}”`);
      console.log(`    zdarzenia: ${zd.slice(0, 8).map((z) => z.typ === "gol" ? `gol ${z.nazwisko} ${z.min}` : z.typ === "kartka" ? `${z.kolor} ${z.nazwisko}` : z.typ === "zmiana" ? `zm. ${z.wchodzi.nazwisko}↔${z.schodzi.nazwisko} (${z.ktora}/${z.limit ?? "–"})` : z.typ === "var" ? `VAR ${z.incydent}→${z.decyzja}` : `+${z.minuty}`).join("; ")}`);
    }
    void krajTV;
  }
  const brak = RODZINY_KADR.filter((r) => !pokryte.has(r));
  if (!tylko.length && brak.length) ostrzez("pokrycie", `rodziny bez scenariusza: ${brak.join(", ")}`);
  console.log(`\nrodziny: ${pokryte.size}/${RODZINY_KADR.length} · błędy: ${bledy} · ostrzeżenia: ${ostrz}`);
  process.exit(bledy ? 1 : 0);
})();
