// [rozgrywki] 2.1.22: baraże z udziałem klubu gracza (o Ekstraklasę z 1. Ligi). Sezon 1. Ligi rozegrany kolejkami, gracz przejmuje
// klub z miejsc barażowych (3.–6., z licencją), potem cztery scenariusze na kopiach stanu:
//  A) wygrane mecze (wynik jak z meczu na żywo — zapiszBaraz) → awans do Ekstraklasy;
//  B) przegrany półfinał → bez awansu, awans bierze zwycięzca finału AI;
//  C) symulacja (symulujBarazGracza) → awans wtedy i tylko wtedy, gdy gracz wygrał finał;
//  D) prawdziwy mecz na żywo (rozpocznijMeczNaZywo → dograjDoKonca → zapiszBaraz jak w PanelBarazy) → jak C.
// Do tego: dziennik „Baraże sezonu” z meczami gracza, gospodarz = wyżej w tabeli, wynik baraży z poprzedniego sezonu bez wpływu.
//   npx tsx scripts/rozgrywki/barazeGracza.ts [--ziarno 2026]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
import type { StanGry } from "../../src/engine/types";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
async function main() {
  const { nowaGra, tabelaLigi } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const SZ = await import("../../src/engine/sezon");
  const { autoSklad } = await import("../../src/engine/mecz");
  const { rozpocznijMeczNaZywo, dograjDoKonca } = await import("../../src/engine/meczNaZywo");
  let bledy = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };
  ustawZiarno(Number(arg("--ziarno", "2026")));
  const s0 = nowaGra("Baraże gracza", SCIEZKI.find((x) => x.id === "krakow-i")!);
  const start = Object.values(s0.kluby).find((k) => k.poziom === 2 && !k.rezerwaDla)!; SZ.rozpocznijKariere(s0, start.id);
  for (let i = 0; i < 60 && !s0.koniecSezonu; i++) SZ.zagrajKolejke(s0);
  ok(!!s0.koniecSezonu, "sezon 1. Ligi rozegrany");
  const tab = tabelaLigi(s0, s0.ligi[1]).map((w) => w.klubId);
  const klon = (s: StanGry): StanGry => structuredClone(s);
  type BG = NonNullable<StanGry["barazeGracza"]>;
  // gracz na miejscu barażowym z licencją: przejęcie klubu z 3.–6. miejsca, pierwszy, dla którego baraże powstają
  const przygotuj = (): StanGry | null => {
    for (const id of tab.slice(2, 6)) {
      const s = klon(s0); s.mojKlub = id; s.taktyka.sklad = autoSklad(s, id, s.taktyka.formacja); s.barazeGracza = undefined;
      SZ.przygotujBarazeGracza(s);
      if (s.barazeGracza?.mecze.some((m) => m.dom === id || m.gosc === id)) return s;
    }
    return null;
  };
  const s1 = przygotuj();
  ok(!!s1, "klub gracza z miejsca 3.–6. (z licencją) w barażach o Ekstraklasę");
  if (!s1) { console.log("\n✗ brak scenariusza"); process.exit(1); }
  const moj = s1.mojKlub, bg = s1.barazeGracza as BG;
  const pol = bg.mecze.find((m) => m.dom === moj || m.gosc === moj)!;
  ok(pol.runda === "Półfinał baraży" && tab.indexOf(pol.dom) < tab.indexOf(pol.gosc) && tab.indexOf(pol.dom) + tab.indexOf(pol.gosc) === 2 + 5, `półfinał ${tab.indexOf(pol.dom) + 1}–${tab.indexOf(pol.gosc) + 1}, gospodarz wyżej w tabeli`);
  const graj = (s: StanGry, wynik: (m: BG["mecze"][number]) => "wygrana" | "przegrana" | "symulacja" | "na żywo") => {
    for (let i = 0; i < 4; i++) {
      const m = SZ.barazDoRozegrania(s); if (!m) break;
      const w = wynik(m);
      if (w === "symulacja") SZ.symulujBarazGracza(s);
      else if (w === "na żywo") { const ml = rozpocznijMeczNaZywo(s, m.dom, m.gosc); ml.puchar = { nazwa: "Baraż", dogrywka: s.barazeGracza?.dogrywka ?? true }; dograjDoKonca(s, ml);
        SZ.zapiszBaraz(s, ml.gd, ml.gg, ml.polowa >= 3, ml.karne?.zwyciezca ? [ml.karne.d.filter(Boolean).length, ml.karne.g.filter(Boolean).length] : undefined); }
      else { const ja = m.dom === s.mojKlub; const [gd, gg] = (w === "wygrana") === ja ? [2, 0] : [0, 2]; SZ.zapiszBaraz(s, gd, gg, false); }
    }
  };
  const poziomPo = (s: StanGry) => { SZ.nowySezon(s); return s.kluby[moj]?.poziom; };
  const wygralFinal = (s: StanGry) => (s.barazeGracza as BG).mecze.some((m) => m.runda === "Finał baraży" && m.zwyc === moj);
  const { dziennikBarazy } = await import("../../src/engine/generatorAwansowSpadkow/wydarzenia");
  const dziennik = (s: StanGry) => dziennikBarazy(s) as { dom: string; gosc: string; wynik: string; zwyciezca: string; gracza?: boolean }[];
  // A) wygrane
  { const s = klon(s1); graj(s, () => "wygrana");
    const fin = (s.barazeGracza as BG).mecze.find((m) => m.runda === "Finał baraży");
    ok(!!fin && fin.zwyc === moj && tab.indexOf(fin.dom) < tab.indexOf(fin.gosc), `A. finał po wygranym półfinale (gospodarz wyżej w tabeli: ${tab.indexOf(fin?.dom ?? "") + 1}.)`);
    const p = poziomPo(s); ok(p === 1, `A. wygrane baraże → awans do Ekstraklasy (poziom ${p})`);
    ok(s.ligi[0].kluby.includes(moj) && !s.ligi[1].kluby.includes(moj), "A. klub gracza w Ekstraklasie, nie w 1. Lidze");
    const dz = dziennik(s); ok(dz.some((d) => d.gracza && /2:0|0:2/.test(d.wynik)), `A. dziennik baraży: mecze gracza z wynikiem gracza (${dz.length} wpisów)`); }
  // B) przegrany półfinał
  { const s = klon(s1); graj(s, () => "przegrana");
    const b = s.barazeGracza as BG; const fin = b.mecze.find((m) => m.runda === "Finał baraży");
    ok(!fin || (fin.dom !== moj && fin.gosc !== moj), "B. po przegranym półfinale gracz nie gra finału");
    const p = poziomPo(s); ok(p === 2, `B. przegrane baraże → zostaje w 1. Lidze (poziom ${p})`);
    const zw = fin?.zwyc; ok(!zw || s.ligi[0].kluby.includes(zw), `B. awans bierze zwycięzca finału (${zw ? s.kluby[zw]?.nazwa : "—"})`); }
  // C) symulacja
  { const s = klon(s1); graj(s, () => "symulacja"); const w = wygralFinal(s); const p = poziomPo(s);
    ok((p === 1) === w, `C. symulacja: ${w ? "wygrany finał → awans" : "bez wygranego finału → bez awansu"} (poziom ${p})`); }
  // D) mecz na żywo
  { const s = klon(s1); graj(s, () => "na żywo"); const b = s.barazeGracza as BG;
    ok(b.mecze.filter((m) => m.dom === moj || m.gosc === moj).every((m) => !!m.zwyc && !!m.wynik), "D. mecze na żywo zapisane z wynikiem i zwycięzcą (dogrywka/karne gdy remis)");
    const w = wygralFinal(s); const p = poziomPo(s);
    ok((p === 1) === w, `D. na żywo: ${w ? "wygrany finał → awans" : "bez wygranego finału → bez awansu"} (poziom ${p})`); }
  // E) baraże gracza z poprzedniego sezonu nie przenoszą wyniku (meczBarazowy sprawdza sezon)
  { const s = klon(s1); graj(s, () => "wygrana"); const b = s.barazeGracza as BG; b.sezon = s.sezon - 1;
    const p = poziomPo(s); ok(p === 1 || p === 2, `E. stary wpis baraży gracza (poprzedni sezon) — rozstrzyga symulacja, bez błędu (poziom ${p})`); }
  console.log(bledy ? `\n✗ ${bledy}` : "\n✓ baraże z klubem gracza: wygrana, przegrana, symulacja, na żywo");
  process.exit(bledy ? 1 : 0);
}
main();
