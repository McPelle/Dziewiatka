// Paczka P7, punkt 37 — audyt całości 2.1.x w JEDNEJ karierze (headless, ≥ 2 pełne sezony, kilka trybów).
//   npx tsx scripts/paczka-p7/audyt37.ts                 — wszystkie tryby po kolei (każdy w osobnym procesie)
//   npx tsx scripts/paczka-p7/audyt37.ts --tryb ekstraklasa [--sezony 2] [--zapis <plik.json>]
// Tryby: ekstraklasa (menedżer, AUTO A–Z włączone), nizsza (menedżer w lidze regionalnej), wlasny (własny klub od dołu),
//        runda (tryb „runda”), zawodnik (kariera zawodnika 2.0 — trener AI).
// Każdy tryb sprawdza razem: AUTO A–Z (kontrolaDruzynyAZ co tydzień), Superpuchar UEFA (sierpień, archiwum, trofeum),
// Superpuchar Polski, trofea końca sezonu (bez duplikatów, mistrz ligi), naszywki „debiut w LM” (wystepyLM), transfery AI
// w trakcie sezonu (tylko w otwartym oknie szczebla klubu przyjmującego), nowy sezon 2027/28 i 2028/29, obsady sędziowskie
// (realni na szczeblu centralnym, generowani niżej — zawsze komplet), filtr treści kibiców (oprawy/hasła), zapis → wczytanie.
// Wynik: ✓/✗; kod wyjścia 0 = brak niespójności.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";

const arg = (n: string, d?: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const TRYBY = ["ekstraklasa", "nizsza", "wlasny", "runda", "zawodnik"] as const;
type Tryb37 = (typeof TRYBY)[number];

interface Wynik37 { tryb: string; opis: string; ok: string[]; zle: string[]; ms: number }

async function audyt(tryb: Tryb37, sezony: number, plikZapisu?: string): Promise<Wynik37> {
  const t0 = performance.now();
  const ok: string[] = [], zle: string[] = [];
  const sprawdz = (w: boolean, opis: string) => (w ? ok : zle).push(opis);
  const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn, e = console.error; console.log = () => {}; console.warn = () => {}; console.error = () => {}; try { return f(); } finally { console.log = l; console.warn = w; console.error = e; } };
  const { wczytajDaneGry, zapisZTekstu } = await import("../../src/ui/zapis");
  await wczytajDaneGry();
  await import("../testy-gry/leniwe").then((m) => m.zaladujLeniwe()).catch(() => false);
  const { startKariery } = await import("../testy-gry/kariera");
  const { Bot } = await import("../testy-gry/bot");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { nowySezon } = await import("../../src/engine/sezon");
  const { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, dalejDzienZawodnika } = await import("../../src/engine/karieraZawodnika");
  const { ustawDruzyneAZ, kontrolaDruzynyAZ } = await import("../../src/engine/generatorTaktyki");
  const { superpucharUefa, archiwumSuperpucharuUefa, KOD_TROFEUM_SUPERPUCHARU_UEFA } = await import("../../src/engine/superpucharUefa");
  const { wpisyTransferow, ileTransferow } = await import("../../src/engine/rejestrTransferow");
  const { oknoWDniu } = await import("../../src/engine/generatorRynku/okna");
  const { dataGry } = await import("../../src/engine/extranet");
  const { maWulgaryzm, powodOdrzucenia } = await import("../../src/engine/generatorKibicow/tekst");
  const { filtrPrzyspiewek } = await import("../../src/engine/generatorKibicow/doping");
  const { naszywkaMeczu } = await import("../../src/engine/generatorNaszywek/naszywki");
  const { tabelaLigi } = await import("../../src/engine/swiat");
  type S = import("../../src/engine/types").StanGry;

  // ——— start ———
  let s: S;
  const ziarno = 3700 + TRYBY.indexOf(tryb);
  const najnizszy = (id: string) => SCIEZKI.find((x) => x.id === id)!.ligi.length;
  const sciezka = "krakow-i";
  if (tryb === "zawodnik") {
    ustawZiarno(ziarno);
    const b = swiatDlaKreatora(sciezka); const kl = klubyStartowe(b, "amator");
    s = cisza(() => stworzKariereZawodnika(b, { imie: "Audyt", nazwisko: "Siódmy", dataUr: `07.07.${b.sezon - 21}`, pozS: "SP", noga: "prawa", wzrost: 181, start: "amator", klubId: kl[0].klubId }));
  } else {
    const poziom = tryb === "ekstraklasa" ? 1 : tryb === "nizsza" ? 6 : tryb === "runda" ? 3 : najnizszy(sciezka);
    s = cisza(() => startKariery({ nr: 0, ziarno, woj: "", sciezkaId: sciezka, poziom, typ: tryb === "wlasny" ? "wlasny" : "istniejacy", tryb: tryb === "runda" ? "runda" : "kariera", klubIdx: 3 }));
    if (tryb === "ekstraklasa" && s.taktyka) s.taktyka.auto = true; // AUTO A–Z przez cały sezon
  }
  const sezon0 = s.sezon;
  const opis = `${tryb}: ${s.kluby[s.mojKlub].nazwa} (${s.ligi[s.kluby[s.mojKlub].poziom - 1]?.nazwa}), sezon ${sezon0}/${String(sezon0 + 1).slice(2)}`;
  const bot = new Bot(ziarno);

  // ——— liczniki w trakcie gry ———
  const azZle = new Map<string, number>(); let azKontroli = 0, azPrzyklad = "";
  const transferyPozaOknem: string[] = []; let transferowAI = 0;
  const sedziowieZle: string[] = []; let obsad = 0, obsadReal = 0;
  const wyjatki: string[] = [];
  const DEFINITYWNE = new Set(["kupno", "wypozyczenie", "klauzula", "transfer", "wymiana", "odkup"]);
  const poziomKlubu = { get: (nazwa: string) => Object.values(s.kluby).find((k) => k.nazwa === nazwa)?.poziom }; // bieżący szczebel (awanse/spadki)
  let _centralni: Set<string> | null = null;
  const centralni = () => (_centralni ??= new Set([...(s.sedziowie?.ekstraklasa ?? []), ...(s.sedziowie?.iLiga ?? [])].map((o) => `${o.imie} ${o.nazwisko}`)));
  const sprawdzObsady = () => {
    s.ligi.forEach((L, i) => {
      for (const kol of L.wyniki ?? []) for (const w of kol ?? []) {
        if (!w || !w.sedzia) continue; obsad++;
        const sd = w.sedzia;
        // klasa okręgowa i niżej: asystenci społeczni (klubowi) są dopuszczalni — obsada.ts / oceny.ts
        if (!sd.glowny || (i < 4 && !sd.asystenci?.length)) sedziowieZle.push(`${L.nazwa}: niepełna obsada (${JSON.stringify(sd).slice(0, 80)})`);
        if (i < 3 && !sd.real) sedziowieZle.push(`${L.nazwa}: sędzia ${sd.glowny} nie jest realny (szczebel centralny)`);
        if (i >= 4 && sd.real && centralni().has(sd.glowny)) sedziowieZle.push(`${L.nazwa}: sędzia szczebla centralnego ${sd.glowny} w lidze regionalnej`); // realni z list ZPN — tak
        if (sd.real) obsadReal++;
      }
    });
  };
  const sezonyStart: number[] = [];
  const zakonczoneSezony: { sezon: number; mistrz?: string }[] = [];
  let dni = 0, kontrolaTydz = 0;
  const kz = tryb === "zawodnik";
  while (s.sezon < sezon0 + sezony && dni < 470 * sezony) {
    // AUTO A–Z — co tydzień (menedżer: asystent; KZ: trener AI)
    if (++kontrolaTydz % 7 === 0 && !s.koniecSezonu && !s.zwolniony) {
      try {
        const d = cisza(() => ustawDruzyneAZ(s)).druzyna; azKontroli++;
        const bl = kontrolaDruzynyAZ(s, d);
        for (const b of bl) azZle.set(b, (azZle.get(b) ?? 0) + 1);
        if (bl.length && !azPrzyklad) azPrzyklad = ` [przykład: ${s.sezon} kol. ${s.kolejka}, ${d.formacja}, XI ${d.xi.map((m) => `${m.slot}/${m.poz}/${m.rola}`).join(" ")}; zdolnych ${d.zdolnych}]`;
      } catch (e) { wyjatki.push(`ustawDruzyneAZ: ${(e as Error).message}`); }
    }
    const ileT = ileTransferow(s);
    let przed: Date | null = null; try { przed = dataGry(s); } catch { /* okres */ }
    const sezonPrzed = s.sezon, koniec = s.koniecSezonu;
    if (koniec) {
      sprawdzObsady();
      zakonczoneSezony.push({ sezon: s.sezon, mistrz: s.kluby[tabelaLigi(s, s.ligi[0])[0]?.klubId]?.nazwa });
    }
    try {
      if (kz) cisza(() => dalejDzienZawodnika(s));
      else if (koniec) { bot.koniecSezonu(s); cisza(() => nowySezon(s)); }
      else { bot.dzien(s); for (const b of bot.bledy.splice(0)) wyjatki.push(`bot ${b.akcja}: ${b.komunikat}`); cisza(() => dalejDzien(s)); }
    } catch (e) { wyjatki.push(`${(e as Error).message} @ sezon ${s.sezon} kol. ${s.kolejka}`); if (wyjatki.length > 20) break; s.dzien = Math.min(6, (s.dzien ?? 0) + 1); }
    if (s.sezon !== sezonPrzed) sezonyStart.push(s.sezon);
    // transfery AI zarejestrowane tego dnia (oba kluby istnieją): tylko w otwartym oknie szczebla klubu przyjmującego
    if (!koniec && ileTransferow(s) > ileT && s.sezon === sezonPrzed) {
      let po: Date | null = null; try { po = dataGry(s); } catch { /* okres */ }
      for (const w of wpisyTransferow(s).slice(ileT)) {
        if (!DEFINITYWNE.has(w.t) || !w.od || !w.do || w.do === s.kluby[s.mojKlub]?.nazwa) continue;
        transferowAI++;
        const p = poziomKlubu.get(w.do) ?? 9;
        const okno = (przed && oknoWDniu(przed, p)) || (po && oknoWDniu(po, p));
        if (!okno && (przed || po) && transferyPozaOknem.length < 12) transferyPozaOknem.push(`${w.n}: ${w.od} → ${w.do} (${w.t}, ${(po ?? przed)!.toISOString().slice(0, 10)}, szczebel ${p})`);
      }
    }
    dni++;
  }

  // ——— kontrole ———
  sprawdz(!wyjatki.length, `${sezony} sezony bez wyjątków silnika${wyjatki.length ? ` (${wyjatki.length}: ${wyjatki.slice(0, 3).join(" | ")})` : ""}`);
  sprawdz(s.sezon === sezon0 + sezony && sezonyStart.includes(sezon0 + 1), `nowe sezony ${sezon0 + 1}/${String(sezon0 + 2).slice(2)}${sezony > 1 ? ` i ${sezon0 + 2}/${String(sezon0 + 3).slice(2)}` : ""} wystartowały (${dni} dni gry, teraz ${s.sezon})`);
  sprawdz(azKontroli > 20 && azZle.size === 0, `AUTO A–Z: ${azKontroli} kontroli drużyny, ${azZle.size ? [...azZle].map(([b, n]) => `${b} ×${n}`).join("; ") + azPrzyklad : "0 naruszeń"}`);
  // Superpuchar UEFA: po każdym sierpniu wpis w archiwum (zwycięzca ≠ finalista), plan na bieżący sezon
  const arch = archiwumSuperpucharuUefa(s);
  const lata = arch.map((a) => a.rok);
  sprawdz(lata.includes(sezon0) && (sezony < 2 || lata.includes(sezon0 + 1)) && arch.every((a) => a.zw && a.fin && a.zw !== a.fin && /^\d+:\d+/.test(a.wynik)), `Superpuchar UEFA rozegrany co sezon (${arch.map((a) => `${a.rok}: ${a.zw}–${a.fin} ${a.wynik}`).join("; ") || "brak"})`);
  const spU = superpucharUefa(s);
  sprawdz(!spU || spU.rok === s.sezon || (spU.rok === s.sezon - 1 && !!spU.wynik), `Superpuchar UEFA bieżącego sezonu spójny z kalendarzem (${spU ? JSON.stringify(spU).slice(0, 90) : "—"})`);
  const trofKlubow = s.trofeaKlubow ?? {};
  const wszystkieTrof = Object.values(trofKlubow).flat();
  const spuTrof = wszystkieTrof.filter((t) => t.kod === KOD_TROFEUM_SUPERPUCHARU_UEFA);
  sprawdz(spuTrof.length <= arch.length && new Set(spuTrof.map((t) => t.sezon)).size === spuTrof.length, `trofeum Superpucharu UEFA najwyżej raz na sezon (${spuTrof.length} w gablotach świata, ${arch.length} edycji)`);
  // Superpuchar Polski
  // s.superpuchar.sezon = sezon zakończony przed meczem (lipiec); z klubem gracza mecz czeka na żywo (s.superpucharMecz)
  const spP = s.superpuchar, spM = s.superpucharMecz;
  sprawdz(!!spP && spP.zwyciezca !== spP.przegrany && (spP.sezon === s.sezon - 1 || spM?.sezon === s.sezon - 1), `Superpuchar Polski po każdym sezonie (${spP ? `za ${spP.sezon}/${String(spP.sezon + 1).slice(2)}: ${spP.zwyciezca} – ${spP.przegrany} ${spP.wynik}` : "brak"}${spM ? `; czeka na żywo: ${s.kluby[spM.dom]?.nazwa} – ${s.kluby[spM.gosc]?.nazwa}, ${spM.data}` : ""})`);
  // trofea końca sezonu: bez duplikatów, mistrz Ekstraklasy każdego zakończonego sezonu ma tytuł
  const dupl: string[] = [];
  for (const [kid, lista] of Object.entries(trofKlubow)) { const w = new Set<string>(); for (const t of lista) { const k = `${t.sezon}|${t.kod}|${t.nazwa}`; if (w.has(k)) dupl.push(`${s.kluby[kid]?.nazwa ?? kid}: ${t.nazwa} ${t.sezon}`); w.add(k); } }
  sprawdz(!dupl.length, `trofea klubów bez duplikatów (${wszystkieTrof.length} wpisów${dupl.length ? `; duplikaty: ${dupl.slice(0, 4).join(", ")}` : ""})`);
  const brakTytulu = zakonczoneSezony.filter((z) => !wszystkieTrof.some((t) => t.sezon === z.sezon && t.klub === z.mistrz && /ekstraklas/i.test(`${t.rozgrywki} ${t.kod}`) && (t.miejsce === 1 || /mistrz/i.test(t.nazwa))));
  sprawdz(zakonczoneSezony.length >= sezony && !brakTytulu.length, `mistrz Ekstraklasy w gablocie po każdym sezonie (${zakonczoneSezony.map((z) => `${z.sezon}: ${z.mistrz}`).join("; ")}${brakTytulu.length ? ` — BRAK dla ${brakTytulu.map((z) => z.sezon).join(", ")}` : ""})`);
  const tt = s.trofeaTrenera ?? [];
  sprawdz(tt.every((t) => wszystkieTrof.some((x) => x.sezon === t.sezon && x.kod === t.kod && x.klub === t.klub)), `gablota trenera ⊂ trofea klubów (${tt.length} trofeów trenera)`);
  // naszywki: debiut w LM — zawodnik istnieje, data w sezonach gry, nie przed startem
  const wl = Object.entries(s.wystepyLM ?? {});
  const zleLM = wl.filter(([id, d]) => !s.zawodnicy[id] && !/^\d{4}-\d{2}-\d{2}/.test(d));
  sprawdz(!zleLM.length, `naszywka „debiut w LM”: ${wl.length} debiutantów, daty poprawne${zleLM.length ? ` (złe: ${zleLM.slice(0, 3).join(", ")})` : ""}`);
  try {
    const L = s.ligi[s.kluby[s.mojKlub].poziom - 1];
    const n = naszywkaMeczu(s as never, L.nazwa as never, s.mojKlub, { data: new Date(s.sezon, 8, 1) }).naszywki;
    const e1 = naszywkaMeczu(s as never, s.ligi[0].nazwa as never, s.ligi[0].kluby[0], { data: new Date(s.sezon, 8, 1) }).naszywki;
    sprawdz(Array.isArray(n) && e1.length > 0, `naszywki meczu po ${sezony} sezonach: klub gracza ${n.length}, Ekstraklasa ${e1.length} (${e1.map((x) => x.miejsce).join(", ")})`);
  } catch (e) { sprawdz(false, `naszywki okolicznościowe: wyjątek ${(e as Error).message}`); }
  // transfery w trakcie sezonu
  sprawdz(!transferyPozaOknem.length, `transfery AI w trakcie sezonu tylko w otwartych oknach (${transferowAI} sprawdzonych${transferyPozaOknem.length ? `; poza oknem: ${transferyPozaOknem.slice(0, 4).join("; ")}` : ""})`);
  // sędziowie
  sprawdz(!sedziowieZle.length && obsad > 0, `obsady sędziowskie: ${obsad} meczów, ${obsadReal} z realnymi sędziami centralnymi${sedziowieZle.length ? `; błędy: ${[...new Set(sedziowieZle)].slice(0, 3).join("; ")}` : ""}`);
  // kibice: oprawy i hasła po filtrze treści
  const teksty: string[] = [];
  const zbierz = (o: unknown, d = 0) => { if (d > 7 || o == null) return; if (typeof o === "string") { if (o.length > 6 && /\s/.test(o)) teksty.push(o); return; } if (Array.isArray(o)) { for (const x of o) zbierz(x, d + 1); return; } if (typeof o === "object") for (const v of Object.values(o as object)) zbierz(v, d + 1); };
  const sx = s as unknown as Record<string, unknown>;
  for (const k of ["oprawyUzyte", "wedrujacaOprawa", "kibiceRelacje", "kibiceZaufanie"]) zbierz(sx[k]);
  // wulgaryzmy w żadnym tekście; narkotyki/alkohol/religia — w tekstach kibiców nie występują (obelgi/polityka: filtr napisów użytkownika)
  const brudne = teksty.filter((t) => maWulgaryzm(t) || ["narkotyki", "alkohol", "religia"].includes(powodOdrzucenia(t) ?? ""));
  sprawdz(!brudne.length, `teksty kibiców (oprawy, hasła, relacje): ${teksty.length} po filtrze treści${brudne.length ? ` — odrzucone: ${brudne.slice(0, 3).join(" | ")}` : ""}`);
  const fp = filtrPrzyspiewek();
  sprawdz(fp.dopuszczone > 0 && fp.dopuszczone <= fp.wszystkie, `przyśpiewki: ${fp.dopuszczone}/${fp.wszystkie} dopuszczone przez filtr`);
  // zapis → wczytanie
  try {
    const tekst = JSON.stringify(s);
    const w = cisza(() => zapisZTekstu(tekst));
    sprawdz(w.sezon === s.sezon && w.mojKlub === s.mojKlub && Object.keys(w.zawodnicy).length === Object.keys(s.zawodnicy).length && (w.superpucharUefaHist ? Object.keys(w.superpucharUefaHist).length : 0) === (s.superpucharUefaHist ? Object.keys(s.superpucharUefaHist).length : 0), `zapis (${Math.round(tekst.length / 1024)} KB) → wczytanie: ten sam stan (sezon, klub, zawodnicy, archiwum Superpucharu UEFA)`);
    for (let i = 0; i < 5 && !w.koniecSezonu; i++) cisza(() => (kz ? dalejDzienZawodnika(w) : dalejDzien(w)));
    sprawdz(true, "po wczytaniu gra toczy się dalej (5 dni)");
    if (plikZapisu) { fs.mkdirSync(path.dirname(plikZapisu), { recursive: true }); fs.writeFileSync(plikZapisu, tekst); }
  } catch (e) { sprawdz(false, `zapis/wczytanie: ${(e as Error).message}`); }
  return { tryb, opis, ok, zle, ms: performance.now() - t0 };
}

async function main() {
  const tryb = arg("tryb") as Tryb37 | undefined;
  const sezony = Number(arg("sezony", "2"));
  if (tryb) {
    const w = await audyt(tryb, sezony, arg("zapis"));
    process.stdout.write("@@" + JSON.stringify(w) + "\n");
    process.exit(0);
  }
  const lista = (arg("tryby")?.split(",") as Tryb37[] | undefined) ?? [...TRYBY];
  let blad = 0;
  for (const t of lista) {
    const zap = arg("zapisy") ? path.join(arg("zapisy")!, `${t}.json`) : undefined;
    const r = spawnSync(process.execPath, [...process.execArgv, __filename, "--tryb", t, "--sezony", String(sezony), ...(zap ? ["--zapis", zap] : [])], { encoding: "utf8", maxBuffer: 64 << 20, env: { ...process.env, NODE_OPTIONS: "--max-old-space-size=3000" } });
    const linia = (r.stdout ?? "").split("\n").find((l) => l.startsWith("@@"));
    if (!linia) { console.log(`✗ ${t}: proces nie zwrócił wyniku (kod ${r.status})\n${(r.stderr ?? "").split("\n").slice(-8).join("\n")}`); blad++; continue; }
    const w = JSON.parse(linia.slice(2)) as Wynik37;
    console.log(`\n— ${w.opis} (${Math.round(w.ms / 1000)} s)`);
    for (const o of w.ok) console.log(`  ✓ ${o}`);
    for (const z of w.zle) console.log(`  ✗ ${z}`);
    blad += w.zle.length;
  }
  console.log(blad ? `\nNIESPÓJNOŚCI: ${blad}` : "\nOK — audyt 37: wszystkie funkcje 2.1.x działają razem");
  process.exit(blad ? 1 : 0);
}
void main();
