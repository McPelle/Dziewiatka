// B5 (2.1.x): sonda — kluby AI (pierwsze zespoły w piramidzie) bez bramkarza. Symuluje N sezonów (domyślnie 2) „Dalej”
// w karierze menedżera i/lub zawodnika i co dzień liczy kluby z 0 bramkarzy (oraz z < 2); przy pierwszym zejściu
// klubu do 0 wypisuje wpisy rejestru transferów (odejścia bramkarzy z tego klubu) — skąd znika ostatni bramkarz.
// --bot: decyzje gracza jak w łowcy błędów (scripts/testy-gry/bot — kupno, oferty, sprzedaż); --poziom: szczebel klubu gracza.
//   npx tsx scripts/ekonomia-rownowaga/bramkarzeAI.ts [--sezony 2] [--ziarno 2120] [--kariery m,z] [--sciezka krakow-i] [--poziom 4] [--bot]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
async function main() {
  const { nowaGra } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { rozpocznijKariere, nowySezon, przejmijKlub, wolneKlubyDlaZwolnionego } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const KZ = await import("../../src/engine/karieraZawodnika");
  const { wpisyTransferow } = await import("../../src/engine/rejestrTransferow");
  const { Bot } = await import("../testy-gry/bot");
  const zBotem = process.argv.includes("--bot"), poziom = Number(arg("--poziom", "4"));
  const N = Number(arg("--sezony", "2")), ziarno = Number(arg("--ziarno", "2120"));
  const sc = SCIEZKI.find((x) => x.id === arg("--sciezka", "krakow-i"))!;
  let bledy = 0;
  for (const kariera of arg("--kariery", "m,z").split(",").filter((x) => x === "m" || x === "z")) {
    ustawZiarno(ziarno);
    let s = nowaGra("Bramkarze", sc);
    if (kariera === "m") { const kl = Object.values(s.kluby).find((k) => k.poziom === poziom && !k.rezerwaDla && !k.pozaPiramida)!; rozpocznijKariere(s, kl.id); }
    else { const kl = KZ.klubyStartowe(s, "amator")[0]; s = KZ.stworzKariereZawodnika(s, { imie: "Jan", nazwisko: "Bramkowy", dataUr: "01.03.2006", pozS: "SP", noga: "prawa", wzrost: 180, start: "amator", klubId: kl.klubId }); }
    const bot = new Bot(ziarno);
    const dzien = () => { if (zBotem && kariera === "m") bot.dzien(s); return kariera === "z" ? KZ.dalejDzienZawodnika(s) : dalejDzien(s); };
    const zgloszone = new Set<string>();
    const policz = (tag: string) => {
      const ai = Object.values(s.kluby).filter((k) => (k.id !== s.mojKlub || !!s.karieraZawodnika) && !k.rezerwaDla && !k.pozaLiga && !k.pozaPiramida && !k.wycofany);
      const br = (k: (typeof ai)[0]) => k.zawodnicy.filter((id) => s.zawodnicy[id]?.poz === "BR").length;
      const zero = ai.filter((k) => br(k) === 0), jeden = ai.filter((k) => br(k) === 1);
      for (const k of zero) {
        if (zgloszone.has(k.id)) continue; zgloszone.add(k.id); bledy++;
        const odejscia = wpisyTransferow(s).filter((w) => w.p === "BR" && w.od === k.nazwa).slice(-4);
        console.log(`    ✗ ${tag}: ${k.nazwa} (poziom ${k.poziom}) bez bramkarza · kadra ${k.zawodnicy.length}${odejscia.length ? " · ostatnie odejścia BR: " + odejscia.map((w) => `${w.n} → ${w.do ?? "—"} (${w.t}, ${w.s}/${w.d})`).join("; ") : " · brak odejść BR w rejestrze"}`);
      }
      return { zero: zero.length, jeden: jeden.length };
    };
    console.log(`— kariera ${kariera === "m" ? "menedżera" : "zawodnika"} (ziarno ${ziarno})`);
    let maxZero = 0, maxJeden = 0;
    for (let n = 0; n < N; n++) {
      for (let d = 0; d < 600 && !s.koniecSezonu; d++) {
        if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s)[0]; if (w) przejmijKlub(s, w); else break; }
        dzien();
        const c = policz(`sezon ${s.sezon} kol. ${s.kolejka}`); maxZero = Math.max(maxZero, c.zero); maxJeden = Math.max(maxJeden, c.jeden);
      }
      console.log(`  sezon ${s.sezon}: maks. klubów bez bramkarza ${maxZero} · z jednym bramkarzem ${maxJeden}`);
      if (s.koniecSezonu) { nowySezon(s); const c = policz(`po przełomie ${s.sezon}`); maxZero = c.zero; maxJeden = c.jeden; } else break;
    }
  }
  // --wymus: kontrola siatki bezpieczeństwa — po 1. kolejce trzem klubom AI (Ekstraklasa, II liga, najniższa liga) zabieramy
  // wszystkich bramkarzy (do wolnych); przed najbliższą kolejką każdy z nich musi mieć bramkarza
  if (process.argv.includes("--wymus")) {
    ustawZiarno(ziarno);
    const s = nowaGra("Bramkarze", sc);
    const kl = Object.values(s.kluby).find((k) => k.poziom === 4 && !k.rezerwaDla && !k.pozaPiramida)!; rozpocznijKariere(s, kl.id);
    for (let d = 0; d < 200 && s.kolejka < 1; d++) dalejDzien(s);
    const ofiary = [1, 3, s.ligi.length].map((p) => s.ligi[p - 1].kluby.map((id) => s.kluby[id]).find((k) => k.id !== s.mojKlub && !k.rezerwaDla)!);
    for (const k of ofiary) for (const id of [...k.zawodnicy]) { const z = s.zawodnicy[id]; if (z?.poz !== "BR") continue; k.zawodnicy = k.zawodnicy.filter((x) => x !== id); z.klubId = null; s.wolni.push(id); }
    const k0 = s.kolejka; for (let d = 0; d < 30 && s.kolejka === k0; d++) dalejDzien(s);
    for (const k of ofiary) {
      const brk = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z?.poz === "BR"), br = brk.length;
      const gral = s.ligi[k.poziom - 1].wyniki[k0]?.length ?? 0;
      const wBramce = brk.some((z) => z.mecze > 0); // nowy bramkarz zagrał już w tej kolejce = dobrany PRZED meczem
      console.log(`  wymuszenie: ${k.nazwa} (poziom ${k.poziom}) po kolejce ${k0 + 1}: bramkarzy ${br}, w meczu kolejki ${wBramce ? "tak" : "nie"}${gral ? "" : " (liga nie grała)"}`);
      if (br < 1 || (gral && !wBramce)) bledy++;
    }
  }
  console.log(bledy ? `BŁĘDY: ${bledy} klubów AI bez bramkarza` : "OK — każdy klub AI ma bramkarza");
  process.exit(bledy ? 1 : 0);
}
main();
