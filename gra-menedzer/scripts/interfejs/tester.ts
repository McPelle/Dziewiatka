// Tester paczki 6 „Interfejs” — część silnikowa (audyt 2026, uwagi 307–309), symulacja kilku sezonów na trzech szczeblach.
//   npx tsx scripts/interfejs/tester.ts [--ziarna 2026,7] [--sezony 2] [--szczeble 1,4,B] [--przyklady 12]
// Sprawdza po każdym dniu (dalejDzien):
//   307 — w skrzynce wiadomości nie ma WEWNĘTRZNYCH nazw lig (np. „IV liga TEXOM małopolska”, „V liga (zachód)”), gdy liga ma
//         nazwę oficjalną; nazwy idą przez jedną funkcję (engine/nazwaLigiTekst). Wypisuje przykładowe zdania z nazwami lig
//         (do przeczytania „okiem kibica”): oficjalne w komunikatach/nagrodach/awansach, zwykłe w celach zarządu;
//   308 — linie raportu treningu (🗓 ⏰ • 🔁 👥 🩹) zaczynają się wielką literą;
//   309 — cel sezonu w najniższej klasie (bez spadku) nie jest „Utrzymaniem”, tylko celem sportowym („Miejsce w pierwszej ósemce”),
//         a rozliczenie po sezonie ocenia go wg miejsca (zarząd rozczarowany poza ósemką).
// Kod wyjścia 1 przy błędach.
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };

async function main() {
  const { nowaGra, celSezonu, progCeluMiejsca, tabelaLigi } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, przejmijKlub, wolneKlubyDlaZwolnionego, nowySezon } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { nazwaLigi } = await import("../../src/data/nazwyLigOficjalne");
  const { nazwaLigiTekst, wLidzeTekst } = await import("../../src/engine/nazwaLigiTekst");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { sciezkaDlaKlubu } = await import("../../src/engine/regiony");
  const ziarna = arg("--ziarna", "2026").split(",").map(Number);
  const sezony = Number(arg("--sezony", "2"));
  const szczeble = arg("--szczeble", "1,4,B").split(",");
  const ileP = Number(arg("--przyklady", "12"));
  const sciezki = arg("--sciezki", "krakow-i,lubelskie-chelm,lodzkie-sieradz-klasa-b-gr-viii").split(",");
  let bledy = 0, przebieg = 0;
  const blad = (t: string) => { bledy++; if (bledy <= 60) console.log("  ✗ " + t); };

  // ——— jednostkowo: jedna funkcja nazw lig ———
  console.log("== nazwy lig (engine/nazwaLigiTekst) ==");
  for (const [n, m, p, ocz] of [
    ["IV liga TEXOM małopolska", "awans", "D", "TEXOM Małopolskiej 4. Ligi"], ["IV liga TEXOM małopolska", "cel", "D", "IV ligi"],
    ["V liga (zachód)", "nagroda", "Ms", "Małopolskiej 5. Lidze Zachód"], ["IV liga lubelska", "awans", "D", "Macron 4. Ligi"],
    ["PKO BP Ekstraklasa", "nagroda", "Ms", "PKO BP Ekstraklasie"], ["Klasa A (Kraków I)", "awans", "D", "Klasy A „Keeza Grupa 1” (Kraków)"],
    ["Klasa okręgowa — łódzka (Łódź)", "cel", "Ms", "klasie okręgowej"],
  ] as const) { const w = nazwaLigiTekst(n, m, p); if (w !== ocz) blad(`nazwaLigiTekst(${n}, ${m}, ${p}) = „${w}”, oczekiwano „${ocz}”`); }
  console.log(`  przykład: nagroda ${wLidzeTekst("Betclic 3. Liga, gr. II", "nagroda")} · cel „awans do ${nazwaLigiTekst("Betclic 3. Liga, gr. II", "cel", "D")}”`);

  for (const ziarno of ziarna) for (const sz of szczeble) {
    ustawZiarno(ziarno);
    const idSc = sciezki[przebieg++ % sciezki.length];
    const sc = SCIEZKI.find((x) => x.id === idSc);
    let s = nowaGra("Tester Interfejsu", sc);
    const kluby = Object.values(s.kluby).filter((k) => !k.rezerwaDla && !k.pozaPiramida);
    const poziom = sz === "B" ? Math.max(...kluby.map((k) => k.poziom)) : Number(sz);
    let klub = poziom === 1 ? (kluby.find((k) => k.nazwa === "Lech Poznań") ?? kluby.find((k) => k.poziom === 1)) : kluby.find((k) => k.poziom === poziom);
    if (!klub) { blad(`[${ziarno}] szczebel ${sz}: brak klubu`); continue; }
    const sc2 = sciezkaDlaKlubu(klub, klub.poziom - 1);
    if (sc2 && sc2.id !== sc?.id) { ustawZiarno(ziarno); const nowy = nowaGra("Tester Interfejsu", sc2); const k2 = Object.values(nowy.kluby).find((x) => x.nazwa === klub!.nazwa); if (k2) { s = nowy; klub = k2; } }
    rozpocznijKariere(s, klub.id);
    const ligaStart = s.ligi[s.kluby[s.mojKlub].poziom - 1].nazwa;
    console.log(`\n== [${ziarno}] ${klub.nazwa} — ${nazwaLigi(ligaStart)} (wewn. „${ligaStart}”), cel: ${s.cel} ==`);
    // 309: najniższa klasa — żaden klub nie dostaje „Utrzymania”
    const najn = s.ligi[s.ligi.length - 1];
    const celeNajn = najn.kluby.map((id) => celSezonu(s, id));
    if (celeNajn.includes("Utrzymanie")) blad(`najniższa klasa (${najn.nazwa}): cel „Utrzymanie” dla ${celeNajn.filter((c) => c === "Utrzymanie").length} klubów`);
    console.log(`  cele w najniższej klasie: ${[...new Set(celeNajn)].join(" · ")}`);
    const widziane = new WeakSet<object>(); for (const w of s.wiadomosci) widziane.add(w);
    const przyklady: string[] = []; const zKlasy = new Set<string>();
    let sezon = s.sezon, dni = 0, stoi = 0, treningLinii = 0, malych = 0;
    const startSezonu = s.sezon;
    while (s.sezon < startSezonu + sezony && dni < 420 * sezony) {
      if (s.koniecSezonu) { try { nowySezon(s); } catch (e) { blad(`nowySezon: ${String((e as Error).message).slice(0, 140)}`); break; } continue; } // przejście sezonu jak w testy-gry/kariera.ts
      const przed = `${s.sezon}|${s.kolejka}|${s.okres?.dzien ?? ""}|${(s as { dzien?: number }).dzien ?? ""}`;
      try { dalejDzien(s); } catch (e) { blad(`dalejDzien: ${String((e as Error).message).slice(0, 140)}`); break; }
      dni++;
      if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s)[0]; if (w) przejmijKlub(s, w); else break; }
      const po = `${s.sezon}|${s.kolejka}|${s.okres?.dzien ?? ""}|${(s as { dzien?: number }).dzien ?? ""}`;
      stoi = po === przed ? stoi + 1 : 0; if (stoi > 40) { blad("kalendarz stoi"); break; }
      // 307: nowe wiadomości
      const ligi = s.ligi.filter((l) => nazwaLigi(l.nazwa) !== l.nazwa);
      for (const w of s.wiadomosci.slice(0, 40)) {
        if (widziane.has(w)) continue; widziane.add(w);
        for (const l of ligi) {
          const i = w.tekst.indexOf(l.nazwa); if (i < 0) continue;
          const o = nazwaLigi(l.nazwa), off = o.indexOf(l.nazwa);
          if (off >= 0 && w.tekst.slice(i - off, i - off + o.length) === o) continue;
          blad(`wewnętrzna nazwa ligi w wiadomości: „${w.tekst.slice(0, 160)}”`);
        }
        if (przyklady.length < ileP && s.ligi.some((l) => w.tekst.includes(nazwaLigi(l.nazwa)) || /\b(lig[iae]|lidze|klas[iy]e?)\b/i.test(w.tekst)) && !zKlasy.has(w.tekst.slice(0, 30))) { zKlasy.add(w.tekst.slice(0, 30)); przyklady.push(w.tekst.slice(0, 200)); }
      }
      // 308: raport dnia — linie generatora treningu
      const r = (s as { raportyDni?: { wpisy?: string[] }[] }).raportyDni?.[0];
      for (const l of r?.wpisy ?? []) {
        if (!/^\s*(🗓|⏰|•|🔁|👥|🩹)/u.test(l)) continue;
        treningLinii++;
        const m = /^[^\p{L}\p{N}]*(\p{L})/u.exec(l);
        if (m && m[1] !== m[1].toLocaleUpperCase("pl-PL")) { malych++; if (malych <= 5) blad(`linia treningu małą literą: „${l.slice(0, 100)}”`); }
      }
      if (s.sezon !== sezon) {
        sezon = s.sezon;
        const k = s.kluby[s.mojKlub]; const lg = s.ligi[k.poziom - 1];
        console.log(`  sezon ${s.sezon}: ${nazwaLigi(lg.nazwa)} · cel „${s.cel}”${progCeluMiejsca(s.cel) ? ` (próg ${progCeluMiejsca(s.cel)}. miejsce z ${tabelaLigi(s, lg).length})` : ""}`);
        if (k.poziom >= s.ligi.length && s.cel === "Utrzymanie") blad(`najniższa klasa: cel „Utrzymanie” w sezonie ${s.sezon}`);
      }
    }
    // rozliczenie celu po sezonie (wiadomość zarządu)
    const rozl = s.wiadomosci.map((w) => w.tekst).filter((t) => /Cel zarządu „|cel „.*” niezrealizowany/.test(t)).slice(0, 3);
    console.log(`  dni: ${dni} · linie treningu: ${treningLinii} (małą literą: ${malych})`);
    for (const t of rozl) console.log(`  rozliczenie: ${t.slice(0, 160)}`);
    console.log("  przykładowe zdania z nazwami lig:"); for (const t of przyklady) console.log(`   · ${t}`);
  }
  console.log(`\n${bledy ? `✗ błędów: ${bledy}` : "✓ bez błędów"}`);
  process.exit(bledy ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
