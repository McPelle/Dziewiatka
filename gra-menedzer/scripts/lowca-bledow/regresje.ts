// Testy regresji poprawek łowcy błędów (9.12) — wołane z kariery.ts po każdym dniu, na koniec sezonu i po zmianie sezonu.
// Każda kontrola ma identyfikator błędu z $S/lowca/bledy.md (B1, B2, N24, N28 …), żeby powrót błędu był od razu widoczny.
import type { StanGry } from "../../src/engine/types";
import { dataGry, nrDnia } from "../../src/engine/extranet";
import { stanReprezentacji } from "../../src/engine/generatorReprezentacji/studio";

type Dodaj = (rodzaj: string, waga: "blad" | "ostrzezenie", opis: string) => void;
const MIES = (d: Date) => d.getMonth(); // 0 = styczeń

const prowadzone = new Set<string>(); // kluby prowadzone przez gracza (bota) — jego własne transfery to decyzja gracza, nie błąd AI
export function naprawyLowcy(s: StanGry, kiedy: "dzien" | "koniec" | "przejscie", dodaj: Dodaj, nowe: string[]): void {
  if (s.kluby[s.mojKlub]) prowadzone.add(s.kluby[s.mojKlub].nazwa);
  if (kiedy === "dzien") {
    let dzis: Date | null = null; try { dzis = dataGry(s); } catch { /* */ }
    if (dzis) {
      // B1: świat reprezentacji nie może wyprzedzić kalendarza gry (listopad → powołania na marzec)
      try {
        const st = stanReprezentacji(s);
        const roz = (st?.dzien ?? 0) - nrDnia(dzis);
        if (st?.dzien && roz > 45 && s.okres?.rodzaj !== "lato") dodaj("regresja:B1-reprezentacje", "blad", `kalendarz kadr ${roz} dni przed datą gry (${dzis.toISOString().slice(0, 10)})`);
      } catch { /* moduł kadr nieaktywny */ }
      // N17: junior miesiąca U-17 i U-19 to nie może być ta sama osoba tego samego dnia
      const jm = nowe.map((t) => /Junior miesiąca (U1[79]): ([^(]+)\(/.exec(t)).filter(Boolean) as RegExpExecArray[];
      if (jm.length > 1 && new Set(jm.map((m) => m[2].trim())).size < jm.length) dodaj("regresja:N17-junior", "blad", jm.map((m) => m[0]).join(" | "));
      // N13: nagroda „miesiąca” za samotną końcówkę rundy (grudzień ≤ 10., czerwiec) — ma być „listopad–grudzień” / „maj–czerwiec”
      for (const t of nowe) { const m = /^📅 .*Miesiąca[^(]*\((grudzień|czerwiec) \d{4}\)/.exec(t); if (m) dodaj("regresja:N13-miesiac", "blad", t.slice(0, 120)); }
      // B3: opłatek klubowy tylko w grudniu
      if (nowe.some((t) => t.startsWith("🎄 Opłatek klubowy")) && MIES(dzis) !== 11) dodaj("regresja:B3-oplatek", "blad", `opłatek ${dzis.toISOString().slice(0, 10)}`);
      // B2: komunikat o starcie okna zgodny z miesiącem (letnie VII–IX, zimowe II–IV; ±koniec sezonu w czerwcu)
      for (const t of nowe) {
        const m = /Rusza (letnie|zimowe) okno transferowe/.exec(t); if (!m) continue;
        const mi = MIES(dzis);
        const ok = m[1] === "letnie" ? (mi >= 4 && mi <= 8) : (mi >= 1 && mi <= 3);
        if (!ok) dodaj("regresja:B2-okno", "blad", `„${m[0]}” w dniu ${dzis.toISOString().slice(0, 10)}`);
      }
    }
  }
  if (kiedy === "koniec" || kiedy === "przejscie") {
    // N24: prawdziwe osoby tylko na szczeblu centralnym (Ekstraklasa, 1. i 2. Liga); rezerwy klubów centralnych dozwolone
    let ile = 0; const przyk: string[] = [];
    for (const k of Object.values(s.kluby)) {
      if (k.poziom < 5 || k.rezerwaDla) continue;
      if (prowadzone.has(k.nazwa)) continue;
      for (const id of k.zawodnicy) { const z = s.zawodnicy[id]; const kar = z?.kariera ?? []; if (z?.realny && !prowadzone.has(kar[kar.length - 2]?.klub ?? "")) { ile++; if (przyk.length < 4) przyk.push(`${z.imie} ${z.nazwisko} → ${k.nazwa}`); } }
    }
    if (ile) dodaj("regresja:N24-realni-nisko", "blad", `${ile} prawdziwych zawodników w IV lidze i niżej (${przyk.join("; ")})`);
    // N23: przy końcu sezonu gracza dłuższe ligi są już dograne (tabele innych lig końcowe)
    if (kiedy === "koniec") {
      const niedograne = s.ligi.filter((l) => l.terminarz.filter((k) => k?.length).length > (l.wyniki ?? []).filter((k) => k?.length).length).map((l) => `${l.nazwa} ${(l.wyniki ?? []).filter((k) => k?.length).length}/${l.terminarz.length}`);
      if (niedograne.length) dodaj("regresja:N23-dlugie-ligi", "blad", `niedograne kolejki na koniec sezonu: ${niedograne.slice(0, 4).join("; ")}`);
    }
    // N28: księga finansów bez dziur w kolejkach
    const kol = (s as { ksiega?: { kolejki?: unknown[] } }).ksiega?.kolejki;
    if (kol) { let dz = 0; for (let i = 0; i < kol.length; i++) if (!kol[i] || typeof kol[i] !== "object") dz++; if (dz) dodaj("regresja:N28-ksiega", "blad", `ksiega.kolejki: ${dz} pustych wpisów z ${kol.length}`); }
  }
}

// ——— Samodzielnie: `npx tsx scripts/lowca-bledow/regresje.ts` — testy jednostkowe łatki 1.6 (bez symulacji sezonu) ———
// N13: okresy nagrody „miesiąca” w kalendarzach Ekstraklasy i 1. Ligi (kilka sezonów) + przypadki syntetyczne;
// N33: formacja AI pod rywala — deterministyczna, liczona raz na kolejkę, realnie zmienia ustawienie części klubów,
//      w klasach okręgowych tylko proste ustawienia; analiza rywala AUTO widzi tę samą formację, którą AI zagra.
async function testy16(): Promise<number> {
  const { miesiaceKolejek } = await import("../../src/engine/nagrody");
  const { dateKolejki, kalendarzSzczebla } = await import("../../src/engine/kalendarz");
  let bl = 0; const ok = (w: boolean, opis: string) => { if (!w) { bl++; console.log(`  ✗ ${opis}`); } };
  for (const [nazwa, poz] of [["PKO BP Ekstraklasa", 1], ["Betclic 1. Liga", 2]] as const) for (const sez of [2026, 2027, 2028, 2030]) {
    const kal = kalendarzSzczebla(nazwa, poz); const n = 34;
    const daty = Array.from({ length: n }, (_, r) => dateKolejki(sez, n, r, kal));
    const g = miesiaceKolejek(daty);
    ok(g.length === n && g.every(Boolean), `${nazwa} ${sez}: każda kolejka ma okres`);
    for (let i = 1; i < n; i++) if (g[i] !== g[i - 1]) ok(!g.slice(i).includes(g[i - 1]), `${nazwa} ${sez}: okres „${g[i - 1]}” nieciągły`);
    for (const o of new Set(g)) { const ile = g.filter((x) => x === o).length; ok(ile >= 2, `${nazwa} ${sez}: okres „${o}” ma tylko ${ile} kolejkę`); }
    ok(!g.some((x) => /^grudzień/.test(x)), `${nazwa} ${sez}: osobny „grudzień” (${[...new Set(g)].join(", ")})`);
  }
  const D = (t: string) => new Date(`${t}T12:00:00`);
  const syn = miesiaceKolejek(["2026-10-03", "2026-10-24", "2026-11-07", "2026-11-14", "2026-11-28", "2026-12-05", "2027-02-27", "2027-03-06", "2027-05-29", "2027-06-05"].map(D));
  ok(syn[5] === "listopad–grudzień 2026" && syn[2] === syn[5], `syntetyczne: 5.12 dołącza do listopada (${syn[5]})`);
  ok(syn[6] === "luty–marzec 2027", `syntetyczne: samotny 27.02 po przerwie dołącza do marca (${syn[6]})`);
  ok(syn[9] === "maj–czerwiec 2027", `syntetyczne: 5.06 na koniec sezonu dołącza do maja (${syn[9]})`);
  const zwykly = miesiaceKolejek(["2026-11-07", "2026-11-21", "2026-11-28", "2026-12-12", "2027-02-13", "2027-02-20"].map(D));
  ok(zwykly[3] === "grudzień 2026", `syntetyczne: 12.12 (po 10.) zostaje grudniem (${zwykly[3]})`);

  // N33
  await import("../testy-gry/srodowisko");
  const { ustawZiarno } = await import("../testy-gry/srodowisko");
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, formacjaAI } = await import("../../src/engine/sezon");
  const { formacjaBazowaAI } = await import("../../src/engine/rownowaga/formacjaAI");
  const { przewidywanaXI } = await import("../../src/engine/generatorTaktyki/rywal");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  console.warn = () => {};
  ustawZiarno(7);
  const s = nowaGra("Test 1.6", SCIEZKI.find((x) => x.id === "krakow-i"));
  const mk = Object.values(s.kluby).find((k) => k.poziom === 1 && !k.rezerwaDla)!;
  rozpocznijKariere(s, mk.id);
  let par = 0, inne = 0, zlyProsty = 0; const t0 = Date.now();
  for (const l of s.ligi) for (const [a, b] of l.terminarz[s.kolejka] ?? []) for (const [x, y] of [[a, b], [b, a]]) {
    if (x === s.mojKlub) continue;
    const f = formacjaAI(x, s, y); par++;
    if (f !== formacjaBazowaAI(x)) inne++;
    if (l.poziom >= 7 && f !== formacjaBazowaAI(x) && f !== "4-4-2") zlyProsty++;
    ok(formacjaAI(x, s, y) === f, `N33: ${x} vs ${y} — druga odpowiedź inna (pamięć kolejki)`);
  }
  const ms = Date.now() - t0;
  ok(inne > 0 && inne < par, `N33: AI dobiera formację pod rywala w części meczów (${inne}/${par})`);
  ok(zlyProsty === 0, `N33: klasy okręgowe — tylko proste ustawienia (${zlyProsty} wyjątków)`);
  const rywalGracza = (s.ligi[mk.poziom - 1].terminarz[s.kolejka] ?? []).flat().find((id, _i, p) => p.includes(s.mojKlub) && id !== s.mojKlub);
  if (rywalGracza) ok(przewidywanaXI(s, rywalGracza).formacja === formacjaAI(rywalGracza, s, s.mojKlub), "N33: analiza rywala (AUTO) = formacja, którą AI zagra");
  ok(ms < 8000, `N33: koszt doboru formacji w całej kolejce świata ${ms} ms (< 8 s)`);
  console.log(`  N33: ${inne}/${par} klubów AI zmienia ustawienie pod rywala, ${ms} ms na kolejkę świata (z pamięcią)`);
  return bl;
}
if (/regresje\.ts$/.test(process.argv[1] ?? "")) {
  testy16().then((bl) => { console.log(bl ? `✗ błędów: ${bl}` : "✓ regresje 1.6 (N13, N33): wszystko w porządku"); process.exit(bl ? 1 : 0); })
    .catch((e) => { console.error(e); process.exit(1); });
}
